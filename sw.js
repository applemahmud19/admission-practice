const C='adm-v2';
const FILES=['./','./config.js','./sync.js','./manifest.webmanifest','./icon-192.png','./icon-512.png','./favicon.ico',
  './data/bangla.json','./data/english.json','./data/gk.json','./data/ict.json','./data/math.json','./data/iq.json'];
self.addEventListener('install',e=>e.waitUntil(caches.open(C).then(c=>c.addAll(FILES)).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(n=>n!==C).map(n=>caches.delete(n)))).then(()=>self.clients.claim())));
// আগে cache থেকে দেখাও (offline), পেছনে নতুন ভার্সন আছে কিনা দেখো
self.addEventListener('fetch',e=>{
  const u=new URL(e.request.url);
  if(e.request.method!=='GET'||u.origin!==location.origin||u.pathname.includes('admin'))return;
  const key=e.request.mode==='navigate'?'./':e.request;
  const cached=caches.open(C).then(c=>c.match(key,{ignoreSearch:true}));
  const fresh=(async()=>{
    const old=await cached;
    const r=await fetch(key,{cache:'no-cache'});
    if(r.ok){
      const tag=x=>x.headers.get('etag')||x.headers.get('last-modified');
      const changed=old&&tag(old)!==tag(r);
      await (await caches.open(C)).put(key,r.clone());
      if(changed)(await self.clients.matchAll()).forEach(w=>w.postMessage('updated'));
    }
    return r;
  })();
  e.respondWith(cached.then(r=>r||fresh));
  e.waitUntil(fresh.catch(()=>{}));
});
