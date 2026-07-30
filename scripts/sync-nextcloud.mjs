import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(__dirname, '..');
const destination = path.join(os.tmpdir(), 'psmalib-remote-psma');
const staging = path.join(os.tmpdir(), `psmalib-remote-psma.tmp-${process.pid}`);
const defaultShareUrl = 'https://nextcloud.stinis.ddns.net/s/xByqJcNorN4fyef';
const shareUrl = new URL(process.env.NEXTCLOUD_SHARE_URL || defaultShareUrl);
const shareToken = shareUrl.pathname.split('/').filter(Boolean).at(-1);
const webdavRoot = new URL('/public.php/webdav/', shareUrl.origin);
const authorization = `Basic ${Buffer.from(`${shareToken}:`).toString('base64')}`;
const ignoredNames = new Set(['.DS_Store', 'Thumbs.db', '__MACOSX', '.gitkeep']);

let downloadedFiles = 0;
let downloadedBytes = 0;
let activeRequests = 0;
const requestWaiters = [];
const maxConcurrentRequests = 6;

function xmlDecode(value) {
  return value
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'");
}

function parseResponses(xml) {
  const results = [];
  const responsePattern = /<d:response>([\s\S]*?)<\/d:response>/g;
  for (const match of xml.matchAll(responsePattern)) {
    const block = match[1];
    const href = block.match(/<d:href>([\s\S]*?)<\/d:href>/)?.[1];
    if (!href || !block.includes('HTTP/1.1 200 OK')) continue;
    const modified = block.match(/<d:getlastmodified>([\s\S]*?)<\/d:getlastmodified>/)?.[1];
    results.push({
      href: xmlDecode(href),
      isDirectory: /<d:collection\s*\/>/.test(block),
      modifiedAt: modified ? new Date(xmlDecode(modified)) : null
    });
  }
  return results;
}

function encodeRemotePath(relativePath, isDirectory = false) {
  const encoded = relativePath
    .split('/')
    .filter(Boolean)
    .map(encodeURIComponent)
    .join('/');
  return `${encoded}${isDirectory && encoded ? '/' : ''}`;
}

function safeLocalPath(relativePath) {
  const resolved = path.resolve(staging, ...relativePath.split('/').filter(Boolean));
  const stagingRoot = `${path.resolve(staging)}${path.sep}`;
  if (resolved !== path.resolve(staging) && !resolved.startsWith(stagingRoot)) {
    throw new Error(`Μη ασφαλής διαδρομή από το Nextcloud: ${relativePath}`);
  }
  return resolved;
}

async function withRequestSlot(callback) {
  if (activeRequests >= maxConcurrentRequests) {
    await new Promise(resolve => requestWaiters.push(resolve));
  }
  activeRequests += 1;
  try {
    return await callback();
  } finally {
    activeRequests -= 1;
    requestWaiters.shift()?.();
  }
}

async function request(remotePath, options = {}) {
  const url = new URL(encodeRemotePath(remotePath, options.directory), webdavRoot);
  return withRequestSlot(async () => {
    const response = await fetch(url, {
      method: options.method || 'GET',
      headers: {
        Authorization: authorization,
        ...(options.headers || {})
      },
      signal: AbortSignal.timeout(60_000)
    });
    if (!response.ok && response.status !== 207) {
      throw new Error(`${response.status} ${response.statusText} για ${url.pathname}`);
    }
    return response;
  });
}

function relativePathFromHref(href) {
  const hrefUrl = new URL(href, webdavRoot);
  const basePath = webdavRoot.pathname;
  if (!hrefUrl.pathname.startsWith(basePath)) {
    throw new Error(`Απρόσμενη WebDAV διαδρομή: ${href}`);
  }
  return decodeURIComponent(hrefUrl.pathname.slice(basePath.length))
    .replace(/^\/+|\/+$/g, '');
}

async function downloadFile(remotePath, modifiedAt) {
  const response = await request(remotePath);
  const buffer = Buffer.from(await response.arrayBuffer());
  const output = safeLocalPath(remotePath);
  fs.mkdirSync(path.dirname(output), { recursive: true });
  fs.writeFileSync(output, buffer);
  if (modifiedAt && !Number.isNaN(modifiedAt.valueOf())) {
    fs.utimesSync(output, modifiedAt, modifiedAt);
  }
  downloadedFiles += 1;
  downloadedBytes += buffer.length;
}

async function syncDirectory(remotePath = '') {
  const response = await request(remotePath, {
    directory: true,
    method: 'PROPFIND',
    headers: {
      Depth: '1',
      'Content-Type': 'application/xml; charset=utf-8'
    }
  });
  const entries = parseResponses(await response.text())
    .map(entry => ({ ...entry, relativePath: relativePathFromHref(entry.href) }))
    .filter(entry => entry.relativePath !== remotePath.replace(/\/+$/g, ''));

  await Promise.all(entries.map(async entry => {
    const name = entry.relativePath.split('/').at(-1);
    if (!name || ignoredNames.has(name)) return;
    if (entry.isDirectory) {
      fs.mkdirSync(safeLocalPath(entry.relativePath), { recursive: true });
      await syncDirectory(entry.relativePath);
    } else {
      await downloadFile(entry.relativePath, entry.modifiedAt);
    }
  }));
}

if (!shareToken) {
  throw new Error('Δεν βρέθηκε token στο NEXTCLOUD_SHARE_URL.');
}

fs.rmSync(staging, { recursive: true, force: true });
fs.mkdirSync(staging, { recursive: true });

try {
  await syncDirectory();
  fs.rmSync(destination, { recursive: true, force: true });
  fs.renameSync(staging, destination);
  const megabytes = (downloadedBytes / 1024 / 1024).toFixed(1);
  console.log(`✓ Συγχρονίστηκαν ${downloadedFiles} αρχεία (${megabytes} MB) από το Nextcloud.`);
} catch (error) {
  fs.rmSync(staging, { recursive: true, force: true });
  console.error(`✖ Αποτυχία συγχρονισμού από το Nextcloud: ${error.message}`);
  process.exitCode = 1;
}
