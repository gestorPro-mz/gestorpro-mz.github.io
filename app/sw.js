// GestorPro offline (/app/). A cache partilha a origem com o GestorPro original e o /salao/:
// só apagamos caches com o nosso prefixo.
const PREFIX = 'gestorpro-app-';
const CACHE = PREFIX + 'v1';
const PAGE = './usar.html';
const CORE = [PAGE, './manifest.json', './icon-192.png', './icon-512.png'];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE)
    .then((c) => c.addAll(CORE.map((u) => new Request(u, { cache: 'no-cache' }))))
    .then(() => self.skipWaiting()));
});

self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys()
    .then((ks) => Promise.all(ks.filter((k) => k.startsWith(PREFIX) && k !== CACHE).map((k) => caches.delete(k))))
    .then(() => self.clients.claim()));
});

const save = async (key, r) => {
  if (r.ok) await (await caches.open(CACHE)).put(key, r.clone());
  return r;
};

self.addEventListener('fetch', (e) => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET' || url.origin !== location.origin) return;
  const nav = e.request.mode === 'navigate';
  if (nav && !url.pathname.endsWith('/usar.html')) {
    // Página de apresentação: rede primeiro; sem internet, abre a app.
    e.respondWith(fetch(e.request).catch(async () => (await caches.open(CACHE)).match(PAGE)));
    return;
  }
  // App: abre logo da cache (funciona sem internet) e atualiza em segundo plano.
  const key = nav ? PAGE : e.request;
  const network = fetch(nav ? new Request(PAGE, { cache: 'no-cache' }) : e.request).then((r) => save(key, r));
  e.respondWith(caches.open(CACHE).then((c) => c.match(key)).then((hit) => hit || network));
  e.waitUntil(network.catch(() => {}));
});
