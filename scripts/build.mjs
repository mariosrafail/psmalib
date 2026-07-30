import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import zlib from 'node:zlib';
import os from 'node:os';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(__dirname, '..');
const remoteSourceDir = path.join(os.tmpdir(), 'psmalib-remote-psma');
const sourceDir = fs.existsSync(remoteSourceDir) ? remoteSourceDir : path.join(root, 'psma');
const siteDir = path.join(root, 'site');
const outputSetting = process.env.PSMA_OUTPUT_DIR;
const distDir = outputSetting ? path.resolve(root, outputSetting) : path.join(os.tmpdir(), 'psmalib-dist');
const distPsma = path.join(distDir, 'psma');
const folderOutput = path.join(distPsma, 'folders');
const zipOutput = path.join(distPsma, 'zips');

const CATEGORIES = [
  { id: 'logotexnia-b', folder: '01-logotexnia-b', subject: 'Νεοελληνική Λογοτεχνία', grade: 'Β΄ Λυκείου' },
  { id: 'logotexnia-g', folder: '02-logotexnia-g', subject: 'Νεοελληνική Λογοτεχνία', grade: 'Γ΄ Λυκείου' },
  { id: 'glossa-b', folder: '03-glossa-b', subject: 'Νεοελληνική Γλώσσα', grade: 'Β΄ Λυκείου' },
  { id: 'glossa-g', folder: '04-glossa-g', subject: 'Νεοελληνική Γλώσσα', grade: 'Γ΄ Λυκείου' },
  { id: 'thriskeftika-b', folder: '05-thriskeftika-b', subject: 'Θρησκευτικά', grade: 'Β΄ Λυκείου' },
  { id: 'thriskeftika-g', folder: '06-thriskeftika-g', subject: 'Θρησκευτικά', grade: 'Γ΄ Λυκείου' }
];

const IGNORE = new Set(['.DS_Store', 'Thumbs.db', '__MACOSX']);

function findEndOfCentralDirectory(buffer) {
  const signature = 0x06054b50;
  const minimum = Math.max(0, buffer.length - 0xffff - 22);
  for (let offset = buffer.length - 22; offset >= minimum; offset -= 1) {
    if (buffer.readUInt32LE(offset) === signature) return offset;
  }
  throw new Error('Δεν βρέθηκε έγκυρο End of Central Directory record.');
}

function decodeZipName(bytes, flags) {
  // Τα σύγχρονα ZIP με ελληνικά ονόματα χρησιμοποιούν σχεδόν πάντα UTF-8 (bit 11).
  // Ακόμη και χωρίς τη σημαία, επιχειρούμε UTF-8 ώστε να παραμένει σωστή η πλειονότητα των αρχείων.
  const fatal = Boolean(flags & 0x0800);
  try { return new TextDecoder('utf-8', { fatal }).decode(bytes); }
  catch { return new TextDecoder('utf-8').decode(bytes); }
}

function safeZipPath(destination, entryName) {
  const normalized = entryName.replace(/\\/g, '/').replace(/^\/+/, '');
  const resolved = path.resolve(destination, normalized);
  const rootResolved = path.resolve(destination) + path.sep;
  if (resolved !== path.resolve(destination) && !resolved.startsWith(rootResolved)) {
    throw new Error(`Μη ασφαλής διαδρομή ZIP: ${entryName}`);
  }
  return resolved;
}

function extractZip(zipFile, destination) {
  const buffer = fs.readFileSync(zipFile);
  const eocd = findEndOfCentralDirectory(buffer);
  const diskNumber = buffer.readUInt16LE(eocd + 4);
  const centralDisk = buffer.readUInt16LE(eocd + 6);
  const entriesCount = buffer.readUInt16LE(eocd + 10);
  const centralSize = buffer.readUInt32LE(eocd + 12);
  const centralOffset = buffer.readUInt32LE(eocd + 16);

  if (diskNumber !== 0 || centralDisk !== 0) throw new Error('Δεν υποστηρίζονται multi-disk ZIP.');
  if (entriesCount === 0xffff || centralSize === 0xffffffff || centralOffset === 0xffffffff) {
    throw new Error('Δεν υποστηρίζονται ZIP64 αρχεία.');
  }

  fs.mkdirSync(destination, { recursive: true });
  let cursor = centralOffset;
  for (let index = 0; index < entriesCount; index += 1) {
    if (buffer.readUInt32LE(cursor) !== 0x02014b50) throw new Error(`Κατεστραμμένο central directory στην εγγραφή ${index + 1}.`);
    const flags = buffer.readUInt16LE(cursor + 8);
    const compression = buffer.readUInt16LE(cursor + 10);
    const compressedSize = buffer.readUInt32LE(cursor + 20);
    const uncompressedSize = buffer.readUInt32LE(cursor + 24);
    const nameLength = buffer.readUInt16LE(cursor + 28);
    const extraLength = buffer.readUInt16LE(cursor + 30);
    const commentLength = buffer.readUInt16LE(cursor + 32);
    const localOffset = buffer.readUInt32LE(cursor + 42);
    const nameBytes = buffer.subarray(cursor + 46, cursor + 46 + nameLength);
    const entryName = decodeZipName(nameBytes, flags);
    cursor += 46 + nameLength + extraLength + commentLength;

    if (flags & 0x0001) throw new Error(`Το κρυπτογραφημένο αρχείο «${entryName}» δεν υποστηρίζεται.`);
    if (!entryName || entryName.startsWith('__MACOSX/')) continue;

    const outputPath = safeZipPath(destination, entryName);
    if (entryName.endsWith('/')) {
      fs.mkdirSync(outputPath, { recursive: true });
      continue;
    }
    if (buffer.readUInt32LE(localOffset) !== 0x04034b50) throw new Error(`Λείπει local header για «${entryName}».`);
    const localNameLength = buffer.readUInt16LE(localOffset + 26);
    const localExtraLength = buffer.readUInt16LE(localOffset + 28);
    const dataStart = localOffset + 30 + localNameLength + localExtraLength;
    const compressed = buffer.subarray(dataStart, dataStart + compressedSize);
    let output;
    if (compression === 0) output = compressed;
    else if (compression === 8) output = zlib.inflateRawSync(compressed);
    else throw new Error(`Μη υποστηριζόμενη μέθοδος συμπίεσης ${compression} για «${entryName}».`);

    if (output.length !== uncompressedSize) {
      throw new Error(`Λανθασμένο μέγεθος μετά την αποσυμπίεση του «${entryName}».`);
    }
    fs.mkdirSync(path.dirname(outputPath), { recursive: true });
    fs.writeFileSync(outputPath, output);
  }
}

function cleanDir(dir) {
  fs.rmSync(dir, { recursive: true, force: true });
  fs.mkdirSync(dir, { recursive: true });
}

function copyRecursive(source, destination, filter = () => true) {
  if (!fs.existsSync(source)) return;
  fs.mkdirSync(destination, { recursive: true });
  for (const entry of fs.readdirSync(source, { withFileTypes: true })) {
    if (IGNORE.has(entry.name) || !filter(entry, source)) continue;
    const src = path.join(source, entry.name);
    const dst = path.join(destination, entry.name);
    if (entry.isDirectory()) copyRecursive(src, dst, filter);
    else fs.copyFileSync(src, dst);
  }
}

function walk(dir, predicate) {
  const results = [];
  if (!fs.existsSync(dir)) return results;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (IGNORE.has(entry.name)) continue;
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) results.push(...walk(full, predicate));
    else if (predicate(full)) results.push(full);
  }
  return results;
}

function slug(value) {
  return String(value)
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9\u0370-\u03ff]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 80) || 'psma';
}

function decodeEntities(text) {
  const map = { '&amp;': '&', '&lt;': '<', '&gt;': '>', '&quot;': '"', '&#39;': "'", '&nbsp;': ' ' };
  return text.replace(/&(amp|lt|gt|quot|#39|nbsp);/g, match => map[match] || match).replace(/&#(\d+);/g, (_, code) => String.fromCodePoint(Number(code)));
}

function textFromHtml(html, fallback) {
  const h1 = html.match(/<h1\b[^>]*>([\s\S]*?)<\/h1>/i)?.[1];
  const title = html.match(/<title\b[^>]*>([\s\S]*?)<\/title>/i)?.[1];
  const raw = h1 || title || fallback;
  return decodeEntities(raw.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim()) || fallback;
}

function readJson(file) {
  if (!file || !fs.existsSync(file)) return {};
  try { return JSON.parse(fs.readFileSync(file, 'utf8')); }
  catch (error) {
    console.warn(`⚠ Αγνοήθηκε μη έγκυρο JSON: ${path.relative(root, file)} (${error.message})`);
    return {};
  }
}

function categoryFromParts(parts, metadata = {}) {
  if (metadata.categoryId) {
    const exact = CATEGORIES.find(category => category.id === metadata.categoryId);
    if (exact) return exact;
  }
  if (metadata.subject && metadata.grade) {
    const exact = CATEGORIES.find(category => category.subject === metadata.subject && category.grade === metadata.grade);
    if (exact) return exact;
  }
  const joined = parts.join(' ').toLowerCase();
  return CATEGORIES.find(category => parts.includes(category.folder))
    || CATEGORIES.find(category => {
      const subjectHint = category.id.startsWith('logotexnia') ? /λογοτεχν|logotexn|literature/.test(joined)
        : category.id.startsWith('glossa') ? /γλωσσ|glossa|language/.test(joined)
        : /θρησκευ|thriske|religion/.test(joined);
      const gradeHint = category.grade.startsWith('Β') ? /(^|[^a-zα-ω])(β|b|2)([^a-zα-ω]|$)/i.test(joined)
        : /(^|[^a-zα-ω])(γ|g|3)([^a-zα-ω]|$)/i.test(joined);
      return subjectHint && gradeHint;
    });
}

function categoryFolderIndex(parts) {
  return parts.findIndex(part => CATEGORIES.some(category => category.folder === part));
}

function makeItem({ indexFile, baseOutput, publicBase, sourceHintParts = [], sidecar = {} }) {
  const activityDir = path.dirname(indexFile);
  const localMeta = readJson(path.join(activityDir, 'psma.json'));
  const metadata = { ...sidecar, ...localMeta };
  const relativeIndex = path.relative(baseOutput, indexFile).split(path.sep).join('/');
  const allParts = [...sourceHintParts, ...path.relative(baseOutput, activityDir).split(path.sep).filter(Boolean)];
  const category = categoryFromParts(allParts, metadata);
  const sourceCategoryIndex = categoryFolderIndex(sourceHintParts);
  const relativeParts = sourceCategoryIndex >= 0 ? sourceHintParts.slice(sourceCategoryIndex + 1) : sourceHintParts;
  const inferredBook = relativeParts.length > 1 ? relativeParts[0] : '';
  const html = fs.readFileSync(indexFile, 'utf8');
  const fallbackTitle = path.basename(activityDir) === '.' ? path.basename(indexFile, '.html') : path.basename(activityDir);
  const title = metadata.title || textFromHtml(html, fallbackTitle);
  const url = `${publicBase}/${encodeURI(relativeIndex).replace(/%2F/g, '/')}`;
  const hash = crypto.createHash('sha1').update(`${url}|${title}`).digest('hex').slice(0, 12);
  const stats = fs.statSync(indexFile);

  return {
    id: metadata.id || `${slug(title)}-${hash}`,
    title,
    description: metadata.description || '',
    categoryId: category?.id || metadata.categoryId || 'other',
    subject: metadata.subject || category?.subject || 'Χωρίς μάθημα',
    grade: metadata.grade || category?.grade || 'Χωρίς τάξη',
    book: metadata.book || inferredBook || 'Γενικό υλικό',
    tags: Array.isArray(metadata.tags) ? metadata.tags.map(String) : [],
    version: metadata.version || '',
    updatedAt: metadata.updatedAt || stats.mtime.toISOString(),
    url
  };
}

cleanDir(distDir);
copyRecursive(siteDir, distDir);
fs.mkdirSync(folderOutput, { recursive: true });
fs.mkdirSync(zipOutput, { recursive: true });
fs.mkdirSync(sourceDir, { recursive: true });

// Αντιγραφή φακέλων ΨΜΑ, χωρίς τα ZIP. Διατηρούνται οι σχετικές διαδρομές assets.
copyRecursive(sourceDir, folderOutput, entry => !(entry.isFile() && entry.name.toLowerCase().endsWith('.zip')));

const items = [];
const folderIndexes = walk(folderOutput, file => path.basename(file).toLowerCase() === 'index.html');
for (const indexFile of folderIndexes) {
  const relativeToFolders = path.relative(folderOutput, indexFile).split(path.sep);
  items.push(makeItem({
    indexFile,
    baseOutput: folderOutput,
    publicBase: 'psma/folders',
    sourceHintParts: relativeToFolders.slice(0, -1)
  }));
}

// Κάθε ZIP εξάγεται στο dist. Υποστηρίζονται και ZIP με περισσότερα από ένα index.html.
const zipFiles = walk(sourceDir, file => file.toLowerCase().endsWith('.zip'));
const usedZipSlugs = new Map();
for (const zipFile of zipFiles) {
  const sourceRelative = path.relative(sourceDir, zipFile);
  const sourceParts = sourceRelative.split(path.sep);
  const baseName = path.basename(zipFile, path.extname(zipFile));
  const rawSlug = slug(baseName);
  const occurrence = (usedZipSlugs.get(rawSlug) || 0) + 1;
  usedZipSlugs.set(rawSlug, occurrence);
  const outputSlug = occurrence === 1 ? rawSlug : `${rawSlug}-${occurrence}`;
  const extractDir = path.join(zipOutput, outputSlug);
  fs.mkdirSync(extractDir, { recursive: true });

  try {
    extractZip(zipFile, extractDir);
  } catch (error) {
    console.error(`✖ Αποτυχία αποσυμπίεσης: ${sourceRelative}\n  ${error.message}`);
    process.exitCode = 1;
    continue;
  }

  const sidecar = readJson(zipFile.replace(/\.zip$/i, '.json'));
  const indexes = walk(extractDir, file => path.basename(file).toLowerCase() === 'index.html');
  if (!indexes.length) {
    console.warn(`⚠ Δεν βρέθηκε index.html μέσα στο ${sourceRelative}`);
    continue;
  }
  for (const indexFile of indexes) {
    items.push(makeItem({
      indexFile,
      baseOutput: extractDir,
      publicBase: `psma/zips/${outputSlug}`,
      sourceHintParts: [...sourceParts.slice(0, -1), baseName],
      sidecar
    }));
  }
}

const deduped = [];
const seenUrls = new Set();
for (const item of items) {
  if (seenUrls.has(item.url)) continue;
  seenUrls.add(item.url);
  deduped.push(item);
}

deduped.sort((a, b) => a.title.localeCompare(b.title, 'el', { sensitivity: 'base', numeric: true }));
const catalog = {
  generatedAt: new Date().toISOString(),
  count: deduped.length,
  categories: CATEGORIES,
  items: deduped
};
fs.writeFileSync(path.join(distDir, 'catalog.json'), JSON.stringify(catalog, null, 2));
console.log(`✓ Δημιουργήθηκε κατάλογος με ${deduped.length} ΨΜΑ (${folderIndexes.length} από φακέλους, ${zipFiles.length} ZIP).`);
