const CACHE = "zj-ridas-v3";
const FILES = ["./", "index.html", "manifest.json", "icon-192.png", "icon-512.png"];
const FONTS = ["https://fonts.googleapis.com", "https://fonts.gstatic.com"];
self.addEventListener("install", e => {
  self.skipWaiting();
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES)).catch(() => {}));
});
self.addEventListener("activate", e => {
  e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
const save = (req, res) => { const copy = res.clone(); caches.open(CACHE).then(c => c.put(req, copy)).catch(() => {}); return res; };
self.addEventListener("fetch", e => {
  const req = e.request, origin = new URL(req.url).origin;
  if (req.method !== "GET") return;
  // Fonts: use the saved copy, so the app looks right without internet
  if (FONTS.includes(origin)) {
    e.respondWith(caches.match(req).then(m => m || fetch(req).then(res => (res.ok || res.type === "opaque") ? save(req, res) : res)));
    return;
  }
  if (origin !== self.location.origin) return;
  // App files: newest first; the saved copy if there is no internet, an error page, or no answer in 5 seconds
  const saved = () => caches.match(req).then(m => m || (req.mode === "navigate" ? caches.match("index.html") : undefined));
  const net = fetch(req).then(res => { if (!res.ok) throw new Error("bad answer"); return save(req, res); });
  const slow = new Promise(r => setTimeout(r, 5000)).then(saved).then(m => m || net);
  e.respondWith(Promise.race([net, slow]).catch(() => saved().then(m => m || Response.error())));
});
