// FitPlan servis çalışanı: çevrimdışı çalışma + bildirime tıklayınca uygulamayı açma
const CACHE = 'fitplan-v45';
const IMG_CACHE = 'fitplan-img-v1';
const MEDYA = 'fitplan-medya'; // hareket videoları ve resimleri (cevrimdisi.js indirir)
const HEDEF = 'fitplan-hedef'; // dokunulan bildirimin açacağı ekran; uygulama açılınca okur (app.js, hedefOku)
const FILES = ['./', 'index.html', 'styles.css', 'library.js', 'yeni_liste.js', 'anim.js', 'app.js', 'programlar.js', 'yemekler.js', 'beslenme.js', 'egzersiz.js', 'basla.js', 'cevrimdisi.js', 'bildirimler.js', 'uyelik.js', 'manifest.webmanifest', 'giris.jpg', 'icon-192.png', 'icon-512.png', 'badge.png'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES.map(f => new Request(f, { cache: 'reload' })))).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => ![CACHE, IMG_CACHE, MEDYA, HEDEF].includes(k)).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
// tarayıcı videoyu parça parça ister; telefondaki dosyadan istenen parçayı keser
async function parca(istek, r) {
  const m = /^bytes=(\d*)-(\d*)$/.exec(istek.headers.get('range') || '');
  if (!m || (!m[1] && !m[2])) return r;
  const b = await r.blob(), bas = m[1] ? +m[1] : Math.max(0, b.size - m[2]), son = m[1] && m[2] ? Math.min(+m[2], b.size - 1) : b.size - 1;
  if (bas > son) return new Response(null, { status: 416, headers: { 'Content-Range': `bytes */${b.size}` } });
  return new Response(b.slice(bas, son + 1), { status: 206, headers: { 'Content-Type': r.headers.get('Content-Type') || 'video/mp4', 'Content-Range': `bytes ${bas}-${son}/${b.size}`, 'Content-Length': String(son - bas + 1), 'Accept-Ranges': 'bytes' } });
}
// önce telefondaki kopya, yoksa ağ; ikisi de olmazsa eski sürüm
async function medya(istek) {
  const c = await caches.open(MEDYA), hazir = await c.match(istek.url, { ignoreVary: true });
  if (hazir) return parca(istek, hazir);
  try {
    const r = await fetch(istek);
    if (r.status === 200 && /\.jpg$/.test(new URL(istek.url).pathname)) c.put(istek.url, r.clone()).catch(() => {});
    return r;
  } catch (h) { const eski = await c.match(istek.url, { ignoreSearch: true, ignoreVary: true }); return eski ? parca(istek, eski) : Response.error(); }
}
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET') return;
  const url = new URL(e.request.url);
  // hareket çizimleri: bir kez indirilince telefonda saklanır, internetsiz de görünür
  if (url.hostname === 'raw.githubusercontent.com' && url.pathname.startsWith('/everkinetic/')) {
    e.respondWith(caches.open(IMG_CACHE).then(c => c.match(e.request).then(hit => hit || fetch(e.request).then(res => { if (res.ok || res.type === 'opaque') c.put(e.request, res.clone()); return res; }))));
    return;
  }
  if (url.origin !== location.origin) return;
  if (url.pathname.includes('/video/')) { e.respondWith(medya(e.request)); return; }
  // uygulama dosyaları: önce ağ; ağ yoksa ya da 2,5 saniyede yanıt vermezse telefondaki kopya
  const ag = fetch(e.request).then(res => { if (res.ok) { const k = res.clone(); caches.open(CACHE).then(c => c.put(e.request, k)).catch(() => {}); } return res; });
  const kopya = () => caches.match(e.request, { ignoreSearch: true }).then(r => r || (e.request.mode === 'navigate' ? caches.match('index.html') : undefined));
  e.waitUntil(ag.catch(() => {}));
  e.respondWith(Promise.race([ag.catch(() => null), new Promise(r => setTimeout(r, 2500, null))]).then(res => res || kopya()).then(res => res || ag));
});
// yöneticinin gönderdiği bildirim (sunucu/bildirim.ts): uygulama kapalıyken de gösterilir
self.addEventListener('push', e => {
  let d = {}; try { d = e.data.json(); } catch (h) { /* boş bildirim */ }
  e.waitUntil(self.registration.showNotification(d.baslik || 'FitPlan', { body: d.metin || 'Yeni bir duyuru var.', icon: 'icon-192.png', badge: 'badge.png', tag: `fp-${d.id || Date.now()}`, vibrate: [200, 100, 200], lang: 'tr', data: { ekran: d.ekran || '' } }));
});
// telefona kurulu uygulamanın penceresi kendini tanıtır; bildirime dokununca tarayıcı sekmesi değil o öne gelir
self.addEventListener('message', e => {
  if (e.data?.uygulama && e.source?.id) e.waitUntil(caches.open(HEDEF).then(c => c.put('uygulama', new Response(e.source.id))));
});
self.addEventListener('notificationclick', e => {
  e.notification.close();
  e.waitUntil((async () => {
    // ekran adresle değil buradan aktarılır: bazı telefonlar uygulamayı verilen adresle değil hep baştan açar
    const kutu = await caches.open(HEDEF), ekran = e.notification.data?.ekran;
    if (ekran) await kutu.put('hedef', new Response(JSON.stringify({ ekran, zaman: Date.now() }))); else await kutu.delete('hedef');
    const l = await self.clients.matchAll({ type: 'window', includeUncontrolled: true }), kurulu = await (await kutu.match('uygulama'))?.text();
    const c = l.find(x => x.id === kurulu) || l.find(x => x.visibilityState === 'visible') || (kurulu ? null : l[0]);
    if (c) try { await c.focus(); c.postMessage({ hedef: true }); return; } catch (h) { /* pencere öne gelmedi, yenisi açılır */ }
    await self.clients.openWindow('./');
  })());
});
