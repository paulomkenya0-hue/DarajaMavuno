import {createClient} from '@supabase/supabase-js';
import './style.css';

const app=document.querySelector('#app');
const url=import.meta.env.VITE_SUPABASE_URL;
const key=import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY;
const escape=value=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const dates=new Intl.DateTimeFormat('sw-TZ',{dateStyle:'medium',timeStyle:'short',timeZone:'Africa/Dar_es_Salaam'});
const number=new Intl.NumberFormat('sw-TZ');
const states={pending:'Inasubiri',approved:'Imeidhinishwa',returned:'Imerudishwa',suspended:'Imesitishwa'};
const roles={admin:'Admin',seller:'Muuzaji',buyer:'Mnunuzi',agent:'Wakala',carrier:'Msafirishaji',warehouse:'Ghala',inspector:'Mkaguzi'};
const tabs={members:'Akaunti',listings:'Matangazo',history:'Historia'};
const size=20;
let client,tab='members',page=0,filter='pending',screen='login',factorId=null,working=false,loadVersion=0;

function shell(content, dashboard=false){
  app.innerHTML=`<header><div class="top"><span class="brand"><span class="mark" aria-hidden="true">DM</span> DarajaMavuno</span>
    ${screen!=='login'&&screen!=='setup'?'<button type="button" class="exit" data-action="logout">Toka</button>':''}</div></header>
    <main class="${dashboard?'dashboard':'access'}"><div id="message" role="status" hidden></div>${content}</main>`;
}
function notify(message,error=false){
  const status=document.querySelector('#message');
  if(!status)return;
  status.hidden=!message;
  status.className=error?'error':'notice';
  status.textContent=message;
}
function login(){
  screen='login';factorId=null;
  shell(`<section class="gate"><p class="eyebrow">Usimamizi wa soko</p><h1>Ingia kama Admin</h1>
    <form data-action="login"><label>Barua pepe<input name="email" type="email" autocomplete="username" required></label>
    <label>Nenosiri<input name="password" type="password" autocomplete="current-password" required></label><button>Ingia</button></form></section>`);
}
function checked(result){
  if(result.error)throw result.error;
  return result.data;
}
function totp(enrollment){
  screen='mfa';
  let setup='';
  if(enrollment){
    const {qr_code,secret}=enrollment.totp;
    const image=qr_code.startsWith('data:image/svg+xml;utf-8,')
      ?'data:image/svg+xml;charset=utf-8,'+encodeURIComponent(qr_code.slice('data:image/svg+xml;utf-8,'.length))
      :qr_code.startsWith('data:image/svg+xml;base64,')?qr_code:'';
    setup=`<p>Scan QR kwa app ya uthibitishaji au ingiza ufunguo huu kwenye app hiyo.</p>
    ${image?`<img class="qr" alt="QR ya kusajili uthibitishaji" src="${escape(image)}">`:''}
    <p class="secret"><code>${escape(secret)}</code></p>`;
  }
  shell(`<section class="gate"><p class="eyebrow">Ulinzi wa akaunti</p><h1>Thibitisha kuingia</h1>
    ${setup||'<p>Fungua app yako ya uthibitishaji upate namba sita.</p>'}
    <form data-action="verify"><label>Namba sita<input name="code" inputmode="numeric" autocomplete="one-time-code" pattern="[0-9]{6}" maxlength="6" required></label><button>Thibitisha</button></form></section>`);
}
async function access(){
  const {session}=checked(await client.auth.getSession());
  if(!session){login();return}
  screen='checking';
  shell('<section class="gate"><h1>Inakagua ruhusa</h1></section>');
  const membership=checked(await client.from('dm_memberships').select('role,state').eq('user_id',session.user.id).eq('role','admin').maybeSingle());
  if(membership?.state!=='approved'){
    shell('<section class="gate"><h1>Ruhusa ya Admin inahitajika</h1><p>Akaunti hii haijaidhinishwa kwa usimamizi wa DarajaMavuno.</p></section>');
    return;
  }
  const {currentLevel}=checked(await client.auth.mfa.getAuthenticatorAssuranceLevel());
  if(currentLevel==='aal2'){factorId=null;await dashboard();return}
  const {totp:factors}=checked(await client.auth.mfa.listFactors());
  const existing=factors.find(factor=>factor.status==='verified');
  if(existing){factorId=existing.id;totp();return}
  screen='mfa';
  shell('<section class="gate"><h1>Weka uthibitishaji wa hatua mbili</h1><p>Andaa app ya uthibitishaji kwenye simu yako.</p><button data-action="enroll">Sajili MFA</button></section>');
}
function badge(state){
  return `<span class="badge ${escape(state)}">${escape(states[state]||state)}</span>`;
}
function adminDecision(entity,id,role,state){
  const options=Object.entries(states).filter(([value])=>value!=='pending'&&value!==state)
    .map(([value,label])=>`<option value="${value}">${label}</option>`).join('');
  return `<details><summary>Fanya uamuzi</summary>
    <form class="decision" data-action="review" data-entity="${entity}" data-id="${escape(id)}" data-role="${escape(role)}" data-state="${escape(state)}">
      <label>Uamuzi<select name="next" required><option value="">Chagua uamuzi</option>${options}</select></label>
      <label>Sababu<input name="reason" maxlength="300" placeholder="Lazima ukirudisha au kusitisha"></label>
      <button>Hifadhi uamuzi</button>
    </form></details>`;
}
function renderRows(items){
  if(!items.length)return '<p class="empty">Hakuna rekodi katika sehemu hii.</p>';
  if(tab==='members')return items.map(item=>`<article class="record">
    <div><h2>${escape(item.dm_profiles?.display_name||item.user_id)}</h2><p>${escape(roles[item.role])}</p></div>
    <div>${badge(item.state)}${adminDecision('membership',item.user_id,item.role,item.state)}</div></article>`).join('');
  if(tab==='listings')return items.map(item=>`<article class="record">
    <div><h2>${escape(item.dm_products?.name||item.product_id)}</h2><p>${escape(item.dm_profiles?.display_name)} · ${escape(item.dm_wards?.name)} · ${number.format(item.quantity_kg)} kg</p>
    <p>TSh ${number.format(item.asking_tzs_per_kg)} / kg${item.review_reason?' · '+escape(item.review_reason):''}</p></div>
    <div>${badge(item.state)}${adminDecision('listing',item.id,'',item.state)}</div></article>`).join('');
  return items.map(item=>`<article class="record"><div><h2>${item.entity==='listing'?'Tangazo':'Jukumu la akaunti'}</h2>
    <p>${escape(item.entity_id)}</p><p>${escape(item.dm_actor_name||item.actor_id||'Admin')} · ${dates.format(new Date(item.recorded_at))}</p>
    ${item.reason?`<p>${escape(item.reason)}</p>`:''}</div><div>${badge(item.previous_state)} ${badge(item.new_state)}</div></article>`).join('');
}
async function dashboard(){
  screen='dashboard';
  const version=++loadVersion;
  shell(`<section class="intro"><p class="eyebrow">DarajaMavuno</p><h1>Dashibodi ya Admin</h1><p>Kagua akaunti na matangazo kabla ya kuchapishwa sokoni.</p></section>
    <nav aria-label="Sehemu za usimamizi">${Object.entries(tabs).map(([value,label])=>`<button data-tab="${value}" aria-current="${tab===value?'page':'false'}">${label}</button>`).join('')}</nav>
    <section class="panel"><div class="panel-head"><h2>${tabs[tab]}</h2>${tab==='history'?'':`<label>Hali<select id="filter"><option value="all" ${filter==='all'?'selected':''}>Hali zote</option>${Object.entries(states).map(([value,label])=>`<option value="${value}" ${filter===value?'selected':''}>${label}</option>`).join('')}</select></label>`}</div><div id="records" aria-live="polite"><p>Inapakia…</p></div></section>`,true);
  let query;
  if(tab==='members')query=client.from('dm_memberships').select('user_id,role,state,dm_profiles(display_name)',{count:'exact'}).neq('role','admin').order('user_id').order('role');
  if(tab==='listings')query=client.from('dm_listings').select('id,state,product_id,quantity_kg,asking_tzs_per_kg,review_reason,dm_profiles(display_name),dm_products(name),dm_wards(name)',{count:'exact'}).order('id',{ascending:false});
  if(tab==='history')query=client.from('dm_audit').select('id,actor_id,entity,entity_id,previous_state,new_state,reason,recorded_at',{count:'exact'}).order('id',{ascending:false});
  if(tab!=='history'&&filter!=='all')query=query.eq('state',filter);
  const result=await query.range(page*size,page*size+size-1);
  const items=checked(result);
  if(version!==loadVersion||screen!=='dashboard')return;
  if(!items.length&&page>0){page--;return dashboard()}
  document.querySelector('#records').innerHTML=renderRows(items)+`<div class="pagination"><span>Ukurasa ${page+1} · Rekodi ${result.count??items.length}</span>
    <button data-action="prev" ${page===0?'disabled':''}>Nyuma</button>
    <button data-action="next" ${(page+1)*size>=(result.count??0)?'disabled':''}>Mbele</button></div>`;
}
async function perform(button,action){
  if(working)return;
  working=true;
  if(button)button.disabled=true;
  try{await action()}catch(error){notify(error.message||'Hatua imeshindikana.',true)}
  finally{working=false;if(button)button.disabled=false}
}
app.addEventListener('submit',event=>{
  const form=event.target;
  if(!form.matches('form[data-action]'))return;
  event.preventDefault();
  const data=new FormData(form);
  perform(form.querySelector('button'),async()=>{
    if(form.dataset.action==='login'){
      checked(await client.auth.signInWithPassword({email:String(data.get('email')).trim(),password:String(data.get('password'))}));
      await access();
    }
    if(form.dataset.action==='verify'){
      checked(await client.auth.mfa.challengeAndVerify({factorId,code:String(data.get('code'))}));
      await access();
    }
    if(form.dataset.action==='review'){
      const reason=String(data.get('reason')).trim();
      if(data.get('next')!=='approved'&&!reason)throw new Error('Andika sababu ya kurudisha au kusitisha.');
      checked(await client.rpc('dm_review_item',{p_entity:form.dataset.entity,p_id:form.dataset.id,p_role:form.dataset.role||null,
        p_expected:form.dataset.state,p_next:data.get('next'),p_reason:reason||null}));
      await dashboard();notify('Uamuzi umehifadhiwa.');
    }
  });
});
app.addEventListener('click',event=>{
  const button=event.target.closest('button[data-action],button[data-tab]');
  if(!button)return;
  perform(button,async()=>{
    if(button.dataset.tab){tab=button.dataset.tab;page=0;await dashboard();return}
    if(button.dataset.action==='logout'){checked(await client.auth.signOut({scope:'local'}));loadVersion++;login()}
    if(button.dataset.action==='enroll'){
      const enrolled=checked(await client.auth.mfa.enroll({factorType:'totp'}));
      factorId=enrolled.id;totp(enrolled);
    }
    if(button.dataset.action==='next'||button.dataset.action==='prev'){
      page+=button.dataset.action==='next'?1:-1;await dashboard();
    }
  });
});
app.addEventListener('change',event=>{
  if(event.target.id==='filter'){filter=event.target.value;page=0;perform(null,dashboard)}
});

if(!url||!key||url.includes('YOUR_PROJECT_REF')||key.includes('REPLACE_ME')){
  screen='setup';
  shell('<section class="gate"><h1>Unganisha Supabase</h1><p>Weka URL ya project na publishable key kwenye <code>.env.local</code>, kisha washa Vite upya.</p></section>');
}else{
  try{
    client=createClient(url,key);
    access().catch(error=>notify(error.message,true));
  }catch(error){
    screen='setup';shell('<section class="gate"><h1>Kagua mipangilio ya Supabase</h1></section>');notify(error.message,true);
  }
}
