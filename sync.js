(()=>{
const start=()=>{
const LS=localStorage, URL_=(window.SB_URL||'').replace(/\/+$/,''), KEY=window.SB_KEY||'';
const get=k=>{try{return JSON.parse(LS.getItem(k))}catch(e){return null}};
const put=(k,v)=>LS.setItem(k,JSON.stringify(v));
const skip=k=>k.startsWith('sync_')||k==='adm_trcache_v1';
const keys=()=>Object.keys(LS).filter(k=>!skip(k));
const hash=s=>{let h=5381;for(let i=0;i<s.length;i++)h=(h*33^s.charCodeAt(i))>>>0;return h+':'+s.length};

const card=document.createElement('div');card.className='stc';
card.id='acCard';
const st=document.createElement('style');
st.textContent=`
#stp #acCard{grid-column:1/-1;text-align:left}
#acCard h2{margin:0 0 14px;font-weight:700;font-size:1.05rem;line-height:1.4}
#acCard .ac-head{display:flex;flex-wrap:wrap;align-items:center;gap:12px;margin-bottom:14px}
#acCard .ac-av{width:44px;height:44px;flex:none;border-radius:50%;display:grid;place-items:center;background:var(--line);font-weight:700;text-transform:uppercase}
#acCard .ac-id{flex:1;min-width:0;display:flex;flex-direction:column;line-height:1.4;overflow-wrap:anywhere}
#acCard .ac-id span,#acCard #acMsg{color:var(--mut);font-size:.85rem}
#acCard #acMsg{margin:0}
#acCard #acMsg:empty{display:none}
#acCard .ac-row{display:flex;flex-wrap:wrap;gap:10px;margin-top:10px}
#acCard input{flex:1 1 220px;min-width:0;box-sizing:border-box;min-height:44px;padding:10px 14px;border-radius:12px;border:1px solid var(--line);background:transparent;color:inherit;font:inherit}
#stp #acCard .ac-row .ex-b{width:auto;flex:1 1 140px}
#stp #acCard .ac-row input+.ex-b{flex:0 1 160px}
#stp #acCard .ac-actions .ex-b{flex:0 1 180px}
#stp #acCard .ex-b.del{color:#ef6b73}
#acCard .ac-form{max-width:480px}
#acCard .ac-form input{display:block;width:100%;margin-top:10px}
@media(max-width:520px){#stp #acCard .ac-row .ex-b,#stp #acCard .ac-row input+.ex-b,#stp #acCard .ac-actions .ex-b{flex:1 1 100%}}
`;
document.head.appendChild(st);
const page=document.getElementById('stp');if(page)page.appendChild(card);
const css='width:100%;box-sizing:border-box;margin:6px 0;padding:12px;border-radius:12px;border:1px solid #8886;background:transparent;color:inherit;font:inherit';
let note='';
function draw(){
  const typed=[...card.querySelectorAll('input')].map(i=>[i.id,i.value]);
  render();
  typed.forEach(([id,v])=>{const i=card.querySelector('#'+id);if(i)i.value=v});
}
function render(){
  const s=get('sync_auth');
  if(!URL_||!KEY){card.innerHTML='<h2>অ্যাকাউন্ট</h2><p>config.js এ Supabase URL ও key বসানো হয়নি।</p>';return}
  card.innerHTML='<h2>অ্যাকাউন্ট</h2>'+(s
    ?'<div class="ac-head"><div class="ac-av" id="acAv" aria-hidden="true"></div><div class="ac-id"><b id="acWho"></b><span id="acUser"></span></div><p id="acMsg" role="status"></p></div>'
     +'<div class="ac-row"><input id="acName" placeholder="আপনার নাম" aria-label="আপনার নাম"><button class="ex-b" id="acSave">নাম সেভ</button></div>'
     +'<div class="ac-row ac-actions"><button class="ex-b" id="acSync">এখনই সিঙ্ক</button><button class="ex-b del" id="acOut">লগআউট</button></div>'
    :'<div class="ac-form"><input id="acName" placeholder="আপনার নাম (নতুন অ্যাকাউন্টের জন্য)"><input id="acMail" type="text" autocapitalize="none" placeholder="Username" autocomplete="username"><input id="acPass" type="password" placeholder="পাসওয়ার্ড (কমপক্ষে ৬ অক্ষর)" autocomplete="current-password"><div class="ac-row"><button class="ex-b pri" id="acIn">লগইন</button><button class="ex-b" id="acUp">নতুন অ্যাকাউন্ট</button></div><p id="acMsg" role="status"></p></div>');
  card.querySelector('#acMsg').textContent=note;
  if(s){const user=s.email.replace('@users.admitgo.app','');
    card.querySelector('#acWho').textContent=s.name||user;
    card.querySelector('#acUser').textContent=user;
    card.querySelector('#acAv').textContent=Array.from(s.name||user)[0]||'';
    card.querySelector('#acName').value=s.name||'';
    card.querySelector('#acSave').onclick=async()=>{const name=card.querySelector('#acName').value.trim();
      if(!await sync())return;
      try{await api('/auth/v1/user',{method:'PUT',body:JSON.stringify({data:{name}})},get('sync_auth').token);
        put('sync_auth',{...get('sync_auth'),name});say('নাম সেভ হয়েছে')}catch(e){say('হয়নি: '+e.message)}};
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
const keep=(j)=>put('sync_auth',{token:j.access_token,refresh:j.refresh_token,exp:Date.now()+j.expires_in*1000,uid:j.user.id,email:j.user.email,name:(j.user.user_metadata||{}).name||''});

async function sign(path,box=card){
  const id=box.querySelector('#acMail').value.trim().toLowerCase(),password=box.querySelector('#acPass').value;
  const say=m=>{note=m;draw();const g=box!==card&&box.querySelector('#gMsg');if(g)g.textContent=m};
  if(!id.includes('@')&&!/^[a-z0-9._-]{3,30}$/.test(id))return say('Username এ ইংরেজি অক্ষর বা সংখ্যা দিন (কমপক্ষে ৩টি, ফাঁকা ছাড়া)');
  const email=id.includes('@')?id:id+'@users.admitgo.app';
  try{
    const j=await api('/auth/v1/'+path,{method:'POST',body:JSON.stringify({email,password,data:{name:(box.querySelector('#acName')||{}).value||id.split('@')[0]}})});
    if(!j.access_token)return say('ইমেইল কনফার্ম করে তারপর লগইন করুন');
    const last=LS.getItem('sync_uid');
    if(last&&last!==j.user.id){
      if(!confirm('এই ফোনে অন্য অ্যাকাউন্টের ডেটা আছে। সেটা সরিয়ে এই অ্যাকাউন্টের ডেটা আনা হবে।'))return;
      keys().forEach(k=>LS.removeItem(k));LS.removeItem('sync_base');
    }
    if(last!==j.user.id)LS.removeItem('sync_base');
    keep(j);LS.setItem('sync_uid',j.user.id);if(box!==card)box.remove();say('লগইন হয়েছে');sync();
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

// প্রথমবার খুললে অ্যাকাউন্ট খুলতে বলা
if(URL_&&KEY&&!get('sync_auth')&&navigator.onLine){
  const w=document.createElement('div');
  w.setAttribute('role','dialog');w.setAttribute('aria-label','অ্যাকাউন্ট');
  w.style.cssText='position:fixed;inset:0;z-index:2147483000;background:#0c101c;color:#e8ecf5;display:flex;overflow:auto;padding:24px';
  const btn='width:100%;margin:6px 0;padding:13px;border-radius:12px;border:0;font:inherit;cursor:pointer';
  w.innerHTML='<div style="margin:auto;width:100%;max-width:360px;text-align:center"><img src="icon-192.png" alt="" width="84" height="84" style="border-radius:20px"><h2>AdmitGo</h2><p>অ্যাকাউন্ট খুলুন, আপনার প্রোগ্রেস সেভ থাকবে</p>'
   +'<input id="acMail" type="text" autocapitalize="none" placeholder="Username" autocomplete="username" style="'+css+'"><input id="acPass" type="password" placeholder="পাসওয়ার্ড (কমপক্ষে ৬ অক্ষর)" autocomplete="current-password" style="'+css+'">'
   +'<button id="gUp" style="'+btn+';background:#2fb56a;color:#06210f;font-weight:700">নতুন অ্যাকাউন্ট খুলুন</button><button id="gIn" style="'+btn+';background:#232b45;color:#e8ecf5">লগইন করুন</button>'
   +'<p id="gMsg" role="status"></p></div>';
  document.body.appendChild(w);
  w.querySelector('#gUp').onclick=()=>sign('signup',w);
  w.querySelector('#gIn').onclick=()=>sign('token?grant_type=password',w);
}
addEventListener('online',sync);
addEventListener('hashchange',()=>idle()&&sync());
document.addEventListener('visibilitychange',sync);
setInterval(()=>{if(!document.hidden)sync()},60000);
};
document.readyState==='loading'?addEventListener('DOMContentLoaded',start):start();
})();
