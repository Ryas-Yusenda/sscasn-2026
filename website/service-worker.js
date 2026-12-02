const CACHE_NAME = 'formasi-informatika-v20';
const APP_ASSETS = [
  './',
  './index.html',
  './styles.css',
  './app.js',
  './manifest.webmanifest',
  './icon.svg',
  './clean.json',
  './last-updated.json',
];
const APP_SHELL_URL = new URL('./index.html', self.location.href);
const DATA_PATHS = new Set([
  new URL('./clean.json', self.location.href).pathname,
  new URL('./last-updated.json', self.location.href).pathname,
]);

self.addEventListener('install', (event) => {
  event.waitUntil(cacheAppAssets().then(() => self.skipWaiting()));
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((key) => key !== CACHE_NAME).map((key) => caches.delete(key))))
      .then(() => self.clients.claim()),
  );
});

self.addEventListener('fetch', (event) => {
  const request = event.request;
  if (request.method !== 'GET' || new URL(request.url).origin !== self.location.origin) return;

  if (DATA_PATHS.has(new URL(request.url).pathname)) {
    event.respondWith(networkFirst(request));
    return;
  }

  if (request.mode === 'navigate') {
    event.respondWith(networkFirstNavigation(request));
    return;
  }

  event.respondWith(caches.match(request).then((cached) => cached || fetch(request)));
});

async function networkFirstNavigation(request) {
  const cached = await caches.match(APP_SHELL_URL);
  if (!self.navigator.onLine && cached) return cached;

  try {
    const response = await fetch(request);
    if (response.ok) return response;
  } catch {
    if (!cached) return getOfflineAppShell();
  }

  return cached || getOfflineAppShell();
}

async function getOfflineAppShell() {
  const cached = await caches.match(APP_SHELL_URL);
  if (cached) return cached;

  return new Response(
    'Aplikasi belum tersimpan untuk akses offline. Sambungkan ke internet lalu buka ulang situs.',
    {
      status: 503,
      headers: { 'Content-Type': 'text/plain; charset=utf-8' },
    },
  );
}

async function networkFirst(request) {
  try {
    const response = await fetch(request);
    if (response.ok) {
      const cache = await caches.open(CACHE_NAME);
      await cache.put(request, response.clone());
    }
    return response;
  } catch (error) {
    const cached = await caches.match(request);
    if (cached) return cached;
    throw error;
  }
}

async function cacheAppAssets() {
  const cache = await caches.open(CACHE_NAME);
  for (const asset of APP_ASSETS) {
    const url = new URL(asset, self.location.href);
    const freshUrl = new URL(url);
    freshUrl.searchParams.set('precache', CACHE_NAME);

    const response = await fetch(freshUrl);
    if (!response.ok) {
      throw new Error(`Failed to cache app asset: ${asset} (${response.status})`);
    }

    await cache.put(url, response);
  }
}
