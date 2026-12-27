const C='adm-v3';
const DATA=['bangla','english','gk','ict','math','iq'];
const FILES=['./','./config.js','./sync.js','./manifest.webmanifest','./icon-192.png','./icon-512.png','./favicon.ico',
  './data/bangla.json','./data/english.json','./data/gk.json','./data/ict.json','./data/math.json','./data/iq.json','./data/question-bank.json'];
self.addEventListener('install',e=>e.waitUntil(caches.open(C).then(c=>c.addAll(FILES.map(f=>new Request(f,{cache:'reload'})))).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(n=>n!==C&&n!=='adm-other').map(n=>caches.delete(n)))).then(()=>self.clients.claim())));
// আগে cache থেকে দেখাও (offline), পেছনে নতুন ভার্সন আছে কিনা দেখো
self.addEventListener('fetch',e=>{
  const u=new URL(e.request.url);
  if(e.request.method!=='GET'||u.origin!==location.origin)return;
  // other ফোল্ডার: ফাইল খুললে আগে cache (সাথে সাথে খোলে), পেছনে নতুন কপি নামে; sync-এর সময় আগে নেটওয়ার্ক
  if(u.pathname.includes('/other/')){
    const store=caches.open('adm-other');
    const fresh=(async()=>{const r=await fetch(e.request,{cache:'no-cache'});if(r.ok)await (await store).put(e.request,r.clone());return r})();
    const saved=store.then(c=>c.match(e.request,{ignoreSearch:true}));
    e.respondWith(e.request.mode==='navigate'
      ?saved.then(r=>r||fresh)
      :fresh.catch(async()=>(await saved)||Response.error()));
    e.waitUntil(fresh.catch(()=>{}));
    return;
  }
  if(u.pathname.includes('admin'))return;
  // অফলাইনে প্রশ্ন দেখাতে: cache-এর সব data একটা script হিসেবে দাও
  if(u.pathname.endsWith('/data-bundle.js')){
    const all=DATA.map(n=>swr(new Request('./data/'+n+'.json')));
    e.respondWith(Promise.all(all.map(a=>a.res.then(r=>r.ok?r.text():'null').catch(()=>'null'))).then(t=>
      new Response('window.__DATA={'+DATA.map((n,i)=>n+':'+t[i]).join(',')+'};',{headers:{'Content-Type':'application/javascript; charset=utf-8'}})));
    e.waitUntil(Promise.all(all.map(a=>a.done)));
    return;
  }
  const a=swr(e.request.mode==='navigate'?'./':e.request);
  e.respondWith(a.res);
  e.waitUntil(a.done);
});
function swr(key){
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
  return {res:cached.then(r=>r||fresh),done:fresh.catch(()=>{})};
}
