export default async () => {
  const buildHookUrl = process.env.NETLIFY_BUILD_HOOK_URL;
  if (!buildHookUrl) {
    console.warn('Δεν έχει οριστεί η μεταβλητή NETLIFY_BUILD_HOOK_URL.');
    return new Response('Missing NETLIFY_BUILD_HOOK_URL', { status: 503 });
  }

  const response = await fetch(buildHookUrl, { method: 'POST' });
  if (!response.ok) {
    throw new Error(`Το Netlify build hook επέστρεψε ${response.status}.`);
  }

  return new Response('Scheduled rebuild requested.', { status: 200 });
};
