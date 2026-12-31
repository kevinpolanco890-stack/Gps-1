const CACHE_NAME = 'gpson-rt-v6';
const STATIC_ASSETS = ['./', './index.html', './manifest.json', './icon-192.png'];
const BYPASS_HOSTS = ['firebaseapp.com','googleapis.com','gstatic.com','google.com','recaptcha.net','firebaseio.com'];

self.addEventListener('install', e => {
  self.skipWaiting();
  e.waitUntil(caches.open(CACHE_NAME).then(c => Promise.allSettled(STATIC_ASSETS.map(u => c.add(new Request(u, {cache:'reload'}))))));
});

self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.map(k => k !== CACHE_NAME ? caches.delete(k) : Promise.resolve())))
      .then(() => self.clients.claim())
  );
});

function bypass(req){
  const u = new URL(req.url);
  if(req.method !== 'GET') return true;
  if(u.pathname.startsWith('/__/') || u.pathname.includes('/__/auth')) return true;
  if(BYPASS_HOSTS.some(h => u.hostname.includes(h))) return true;
  if(u.origin !== self.location.origin) return true;
  return false;
}

self.addEventListener('fetch', e => {
  const req = e.request;
  if(bypass(req)) return;
  const u = new URL(req.url);
  if(req.mode === 'navigate' || u.pathname === '/' || u.pathname.endsWith('.html')){
    e.respondWith(fetch(req).then(r => {
      if(r && r.ok){const cp = r.clone(); caches.open(CACHE_NAME).then(c => c.put('./index.html', cp)).catch(()=>{});}
      return r;
    }).catch(() => caches.match('./index.html')));
    return;
  }
  e.respondWith(caches.match(req).then(cached => cached || fetch(req).then(r => {
    if(r && r.ok && r.type === 'basic'){const cp = r.clone(); caches.open(CACHE_NAME).then(c => c.put(req, cp)).catch(()=>{});}
    return r;
  })));
});

self.addEventListener('message', e => {
  if(e.data?.type === 'SKIP_WAITING') self.skipWaiting();
});