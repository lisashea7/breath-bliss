const CACHE = 'breath-bliss-v0.4.4';
const ASSETS = ['./','./index.html','./app.js','./style.css','./manifest.json','./icons/icon-192.png','./icons/icon-512.png','./icons/apple-touch-icon.png'];
self.addEventListener('install', e => e.waitUntil(caches.open(CACHE).then(c => c.addAll(ASSETS))));
self.addEventListener('activate', e => e.waitUntil((async()=>{for(const k of await caches.keys()) if(k.startsWith('breath-bliss-') && k!==CACHE) await caches.delete(k); await self.clients.claim();})()));
self.addEventListener('fetch', e => {if(e.request.method!=='GET' || !e.request.url.startsWith(self.registration.scope)) return; const u=new URL(e.request.url); const asset=ASSETS.find(a=>new URL(a,self.registration.scope).href===u.href); if(e.request.mode==='navigate') e.respondWith(caches.open(CACHE).then(c=>c.match('./index.html')).then(r=>r||fetch(e.request))); else if(asset) e.respondWith(caches.open(CACHE).then(c=>c.match(asset)).then(r=>r||fetch(e.request)));});
