(()=>{
const LS=localStorage, URL_=(window.SB_URL||'').replace(/\/+$/,''), KEY=window.SB_KEY||'';
const get=k=>{try{return JSON.parse(LS.getItem(k))}catch(e){return null}};
const put=(k,v)=>LS.setItem(k,JSON.stringify(v));
const skip=k=>k.startsWith('sync_')||k==='adm_trcache_v1';
const keys=()=>Object.keys(LS).filter(k=>!skip(k));
const hash=s=>{let h=5381;for(let i=0;i<s.length;i++)h=(h*33^s.charCodeAt(i))>>>0;return h+':'+s.length};

const card=document.createElement('div');card.className='stc';
card.style.cssText='margin:0 auto 16px;max-width:520px;width:100%;text-align:center';
const page=document.getElementById('stp');if(!page)return;page.appendChild(card);
const css='width:100%;box-sizing:border-box;margin:6px 0;padding:12px;border-radius:12px;border:1px solid #8886;background:transparent;color:inherit;font:inherit';
let note='';
function draw(){
  const s=get('sync_auth');
  if(!URL_||!KEY){card.innerHTML='<h2>অ্যাকাউন্ট</h2><p>config.js এ Supabase URL ও key বসানো হয়নি।</p>';return}
  card.innerHTML='<h2>অ্যাকাউন্ট</h2>'+(s
    ?'<p id="acWho"></p><button class="ex-b" id="acSync">এখনই সিঙ্ক</button> <button class="ex-b" id="acOut">লগআউট</button>'
    :'<input id="acMail" type="email" placeholder="ইমেইল" autocomplete="username" style="'+css+'"><input id="acPass" type="password" placeholder="পাসওয়ার্ড (কমপক্ষে ৬ অক্ষর)" autocomplete="current-password" style="'+css+'"><button class="ex-b" id="acIn">লগইন</button> <button class="ex-b" id="acUp">নতুন অ্যাকাউন্ট</button>')
    +'<p id="acMsg" role="status"></p>';
  card.querySelector('#acMsg').textContent=note;
  if(s){card.querySelector('#acWho').textContent=s.email;
    card.querySelector('#acSync').onclick=()=>sync();
    card.querySelector('#acOut').onclick=async()=>{
      if(!await sync()&&!confirm('সিঙ্ক হয়নি। তবুও লগআউট করবেন?'))return;
      LS.removeItem('sync_auth');say('লগআউট হয়েছে')}}
  else{card.querySelector('#acIn').onclick=()=>sign('token?grant_type=password');
    card.querySelector('#acUp').onclick=()=>sign('signup')}
}
const say=m=>{note=m;draw()};

async function api(path,opt={},token){
  const r=await fetch(URL_+path,{...opt,cache:'no-store',headers:{apikey:KEY,'Content-Type':'application/json',...(token&&{Authorization:'Bearer '+token}),...opt.headers}});
  const t=await r.text(),j=t?JSON.parse(t):null;
  if(!r.ok)throw new Error((j&&(j.msg||j.error_description||j.message))||r.status);
  return j;
}
const keep=(j)=>put('sync_auth',{token:j.access_token,refresh:j.refresh_token,exp:Date.now()+j.expires_in*1000,uid:j.user.id,email:j.user.email});

async function sign(path){
  const email=card.querySelector('#acMail').value.trim(),password=card.querySelector('#acPass').value;
  try{
    const j=await api('/auth/v1/'+path,{method:'POST',body:JSON.stringify({email,password})});
    if(!j.access_token)return say('ইমেইল কনফার্ম করে তারপর লগইন করুন');
    const last=LS.getItem('sync_uid');
    if(last&&last!==j.user.id){
      if(!confirm('এই ফোনে অন্য অ্যাকাউন্টের ডেটা আছে। সেটা সরিয়ে এই অ্যাকাউন্টের ডেটা আনা হবে।'))return;
      keys().forEach(k=>LS.removeItem(k));LS.removeItem('sync_base');
    }
    if(last!==j.user.id)LS.removeItem('sync_base');
    keep(j);LS.setItem('sync_uid',j.user.id);say('লগইন হয়েছে');sync();
  }catch(e){say('হয়নি: '+e.message)}
}

// পরীক্ষা বা কুইজ খোলা থাকলে ক্লাউডের ডেটা বসানো হবে না
const idle=()=>['','#','#settings'].includes(location.hash);
let busy=false;
async function sync(){
  let s=get('sync_auth');
  if(!s||busy||!navigator.onLine||!URL_)return false;
  busy=true;
  try{
    if(Date.now()>s.exp-60000){
      keep(await api('/auth/v1/token?grant_type=refresh_token',{method:'POST',body:JSON.stringify({refresh_token:s.refresh})}));
      s=get('sync_auth');
    }
    const rows=await api('/rest/v1/app_data?select=data',{},s.token);
    const cloud=(rows[0]&&rows[0].data)||{},base=get('sync_base')||{},out={},apply=[];
    for(const k of new Set([...keys(),...Object.keys(cloud),...Object.keys(base)])){
      if(skip(k))continue;
      const l=LS.getItem(k),c=k in cloud?cloud[k]:null,b=base[k];
      // এই ফোনে বদলেছে => ফোনেরটা থাকবে, না হলে ক্লাউডেরটা
      const localChanged=b===undefined?(l!==null&&c===null):(l===null||hash(l)!==b);
      const v=localChanged?l:c;
      if(v!==null)out[k]=v;
      if(v!==l)apply.push([k,v]);
    }
    if(apply.length&&!idle()){busy=false;return false}
    await api('/rest/v1/app_data?on_conflict=user_id',{method:'POST',headers:{Prefer:'resolution=merge-duplicates'},
      body:JSON.stringify({user_id:s.uid,data:out,updated_at:new Date().toISOString()})},s.token);
    apply.forEach(([k,v])=>v===null?LS.removeItem(k):LS.setItem(k,v));
    const nb={};for(const k in out)nb[k]=hash(out[k]);put('sync_base',nb);
    busy=false;
    if(apply.length){location.reload();return true}
    say('সিঙ্ক হয়েছে '+new Date().toLocaleTimeString('bn-BD'));return true;
  }catch(e){busy=false;say('সিঙ্ক হয়নি: '+e.message);return false}
}
draw();sync();
addEventListener('online',sync);
addEventListener('hashchange',()=>idle()&&sync());
document.addEventListener('visibilitychange',sync);
setInterval(()=>{if(!document.hidden)sync()},60000);
})();
