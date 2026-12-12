/* Gradovia Academy service worker — db-v47.
   App shell + Supabase content: stale-while-revalidate.
   First open after a level is picked downloads that level once (see
   warmOfflinePack() in index.html / next.html); later opens show the
   phone's saved copy instantly, even offline, and refresh in the
   background when the net is there. POSTs are never cached.
   Bump VERSION on every release so old caches are dropped. */
const VERSION = 'db-v47';
/* Only the app shell is tied to VERSION. Content the student already downloaded
   (Supabase data, Class XI chapters, PYQ books, theory books) lives in caches that a
   release does NOT wipe — before db-v47 every release threw all of it away and the
   phone downloaded every book again ("loading" each time). */
const SHELL = 'shell-' + VERSION + '-gradovia-link', DATA = 'data-v1', BOOKS = 'books-v1';
const KEEP = [SHELL, DATA, BOOKS];
const SHELL_FILES = ['./', './index.html', './next.html', './book.html', './level-book.html', './edition.html', './solve.html', './manifest.webmanifest', './privacy.html', './terms.html', './delete-data.html',
  './icons/icon-32.png', './icons/icon-192.png', './icons/icon-512.png', './icons/icon-512-maskable.png', './icons/apple-touch-icon.png',
  './library/school-reader.html', './library/reader.html', './library/manifest.json'];

const RAILWAY_MATHS = './library/railway-maths/';

// Only the small app shell is saved at install. The Railway PYQ books (about 22 MB together)
// are NOT downloaded up front any more: each book is saved on the phone the first time the
// student opens it (stale-while-revalidate below), so a student only stores the books they read.
async function cacheAppShell() {
  const cache = await caches.open(SHELL);
  await cache.addAll([
    ...SHELL_FILES,
    RAILWAY_MATHS + 'catalog.json',
    RAILWAY_MATHS + 'exam-shelves.js',
    RAILWAY_MATHS + 'reader-exams.js',
    RAILWAY_MATHS + 'book-shelf.js',
    RAILWAY_MATHS + 'math-format.js',
    RAILWAY_MATHS + 'book-record.js',
  ]);
}

self.addEventListener('install', e => {
  e.waitUntil(cacheAppShell().then(() => self.skipWaiting()));
});

// One-time move: content saved under the old per-release names is kept, not downloaded again.
async function keepOldContent(keys) {
  const data = await caches.open(DATA), books = await caches.open(BOOKS);
  for (const k of keys.filter(k => !KEEP.includes(k) && /^(data|shell)-db-v\d+/.test(k))) {
    const old = await caches.open(k);
    for (const req of await old.keys()) {
      const u = new URL(req.url), isData = u.hostname.endsWith('.supabase.co'), isBook = isBookPath(u.pathname);
      if (!isData && !isBook) continue;
      const target = isData ? data : books;
      if (await target.match(req, { ignoreVary: true })) continue;
      const res = await old.match(req, { ignoreVary: true });
      if (res) await target.put(req, res);
    }
  }
}

self.addEventListener('activate', e => {
  e.waitUntil(caches.keys()
    .then(keys => keepOldContent(keys).catch(() => {}).then(() => keys))
    .then(keys => Promise.all(keys.filter(k => !KEEP.includes(k)).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});

const isBookPath = p => /\/library\/railway-maths\/[^/]+\.html$/.test(p) || /\/library\/theory\/[^/]+\.html$/.test(p);

// A Class XI chapter key carries its version (xi-phy-03-v3): the same key never changes, so a saved
// copy is served as is — no 0.5–3 MB download again in the background on every open.
async function cacheFirst(req, cacheName) {
  const cache = await caches.open(cacheName);
  const hit = await cache.match(req, { ignoreVary: true });
  if (hit) return hit;
  const res = await fetch(req);
  if (res && res.ok) cache.put(req, res.clone());
  return res;
}

async function staleWhileRevalidate(req, cacheName, fallbackUrl, cacheKey = req) {
  const cache = await caches.open(cacheName);
  const cached = await cache.match(cacheKey, { ignoreVary: true });
  const network = fetch(req).then(res => {
    if (res && res.ok) cache.put(cacheKey, res.clone());
    return res;
  }).catch(() => null);
  if (cached) { network.catch(() => {}); return cached; }
  const res = await network;
  if (res) return res;
  const fb = fallbackUrl && await cache.match(fallbackUrl);
  if (fb) return fb;
  throw new Error('offline and nothing cached');
}

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.hostname.endsWith('.supabase.co') && url.pathname === '/rest/v1/rpc/get_school_asset' && /-v\d+$/.test(url.searchParams.get('p_asset_key') || '')) {
    e.respondWith(cacheFirst(req, DATA));
    return;
  }
  if (url.hostname.endsWith('.supabase.co') && url.pathname.startsWith('/rest/v1/')) {
    e.respondWith(staleWhileRevalidate(req, DATA));
    return;
  }
  if (url.hostname.endsWith('.supabase.co') && url.pathname.startsWith('/storage/v1/object/public/')) {
    e.respondWith(staleWhileRevalidate(req, DATA));
    return;
  }
  if (url.origin === self.location.origin) {
    // Exam query parameters only change client-side filtering. A downloaded book serves every exam.
    if (isBookPath(url.pathname)) {
      e.respondWith(staleWhileRevalidate(req, BOOKS, null, url.origin + url.pathname));
      return;
    }
    // a page's query (?asset=…, ?ch=…) only tells the page what to show: one saved copy serves them all offline
    const pageKey = /\.html$|\/$/.test(url.pathname) ? url.origin + url.pathname : req;
    e.respondWith(staleWhileRevalidate(req, SHELL, req.mode === 'navigate' ? './index.html' : null, pageKey));
    return;
  }
  if (url.hostname === 'fonts.googleapis.com' || url.hostname === 'fonts.gstatic.com') {
    e.respondWith(staleWhileRevalidate(req, SHELL));
  }
});
