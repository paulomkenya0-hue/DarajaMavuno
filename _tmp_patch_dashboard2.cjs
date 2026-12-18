const fs=require('fs');
const p='D:/Mkenya-Projects/DarajaMavuno/src/pages/dashboard.js';
let s=fs.readFileSync(p,'utf8');
const old = `function val(id){ const el=document.getElementById(id); return el?el.value:''; }
function alertDemo(){ alert('Hii ni hali ya onyesho. Unganisha Supabase na ingia kama admin ili kufanya hatua halisi.'); }`;
const neu = `function val(id){ const el=document.getElementById(id); return el?el.value:''; }
function alertDemo(){ alert('Hali ya onyesho: hatua hii ingeendeshwa na Supabase RPC/RLS kwenye mfumo halisi.'); }

async function loadCompanyThread(requestId, box, demo, ctx){
  if(demo){
    box.innerHTML = \`<div class="notice notice-info"><strong>DarajaMavuno (kampuni) ndiyo mpatanishi.</strong> Hakuna mawasiliano ya moja kwa moja ya simu/namba kati ya wahusika.</div>
      <div class="list-row"><div><div class="list-title">Muuzaji A (Shamba la Mbarali)</div><div class="list-meta">Mazungumzo ya faragha kati ya kampuni na muuzaji huyu pekee.</div></div><span class="pill pill-green">Mfano</span></div>
      <div class="list-row"><div><div class="list-title">Muuzaji B</div><div class="list-meta">Mazungumzo tofauti, hayaonekani kwa Muuzaji A.</div></div><span class="pill pill-green">Mfano</span></div>
      <div style="margin-top:10px"><textarea class="input" rows="2" placeholder="Andika ujumbe kwa DarajaMavuno..." disabled></textarea><div class="form-hint">Katika mfumo halisi, ujumbe hutumwa kwa RPC ya dm_company_send na kuonekana kwa kampuni + mhusika husika pekee.</div></div>\`;
    return;
  }
  const { data, error } = await fetchCompanyThreads(requestId);
  if(error){ box.innerHTML = \`<div class="form-message error">\${escapeHtml(error.message)}</div>\`; return; }
  const threads = data||[];
  box.innerHTML = \`<div class="notice notice-info"><strong>Mawasiliano kupitia DarajaMavuno pekee.</strong> Kila muuzaji/mnunuzi/msafirishaji anaona mazungumzo yake na kampuni tu (RLS/RPC).</div>
    \${threads.length ? threads.map(t=>\`
      <div style="border:1px solid var(--line);border-radius:12px;padding:12px;margin-bottom:10px">
        <div class="list-title">\${escapeHtml(t.name||'Mazungumzo')} \${t.role?\`<span class="pill">\${escapeHtml(t.role)}</span>\`:''}</div>
        <div style="margin:8px 0;max-height:220px;overflow:auto">
          \${(t.messages||[]).map(m=>\`<div style="margin-bottom:8px"><div class="list-meta"><strong>\${m.company?'DarajaMavuno':'Mhusika'}</strong> · \${escapeHtml(formatDateTime(m.at))}</div><div style="white-space:pre-wrap">\${escapeHtml(m.body||'')}</div></div>\`).join('') || '<div class="list-meta">Bado hakuna ujumbe.</div>'}
        </div>
        <form data-thread-send data-request="\${escapeHtml(String(requestId))}" data-participant="\${escapeHtml(String(t.participant||''))}">
          <div style="display:flex;gap:8px"><input class="input" name="body" maxlength="1000" placeholder="Andika ujumbe..." style="min-height:40px"><button class="btn btn-small btn-primary" type="submit">Tuma</button></div>
        </form>
      </div>\`).join('') : '<div class="list-meta">Hakuna mazungumzo yaliyopatikana.</div>'}\`;
  box.querySelectorAll('[data-thread-send]').forEach(form=>{
    form.addEventListener('submit', async (e)=>{
      e.preventDefault();
      const fd=new FormData(form);
      const body=(fd.get('body')||'').toString().trim();
      const participant = form.dataset.participant || null;
      if(!body) return;
      const { error } = await sendCompanyMessage(requestId, body, participant || null);
      if(error) alert(error.message); else loadCompanyThread(requestId, box, demo, ctx);
    });
  });
}

function renderMatchBuilderDemo(requestId){
  const matches = (DEMO.requestMatches && (DEMO.requestMatches[requestId] || DEMO.requestMatches.default)) || [];
  return \`<div class="notice notice-info"><strong>Mfano halisi wa mgawanyo:</strong> ombi la kilo 1000 linaweza kugawiwa wauzaji 3 (400 + 500 + 100) kabla ya kutuma ofa.</div>\${renderMatchBuilder(requestId, matches, true)}\`;
}
function renderMatchBuilder(requestId, matches, demo=false){
  const rows = matches.length ? matches : [];
  return \`
    <div class="list-title" style="margin-bottom:8px">Panga mgawanyo wa wauzaji (kila mstari = tangazo la muuzaji)</div>
    <div class="list-meta" style="margin-bottom:10px">Weka kiasi na bei kwa kila muuzaji. Jumla lazima ilingane na ombi. Mfumo halisi utahakikisha stock, hadhi ya muuzaji, na kuzuia mgongano wa stock (transaction/RPC).</div>
    <div class="table-wrap"><table class="data-table"><thead><tr><th>Chagua</th><th>Tangazo</th><th>Mkoa</th><th>Inapatikana (kg)</th><th>Bei/kg</th><th>Kiasi cha kumpa (kg)</th></tr></thead><tbody>
      \${rows.map((m,i)=>\`<tr>
        <td><input type="checkbox" class="match-pick" data-idx="\${i}" \${i<3?'checked':''}></td>
        <td>\${escapeHtml(String(m.seller||'-'))}<div class="list-meta">#\${escapeHtml(String(m.id))}</div></td>
        <td>\${escapeHtml(String(m.region||'-'))}</td>
        <td>\${formatNum(m.available||0)}</td>
        <td><input class="input match-price" data-idx="\${i}" type="number" min="1" value="\${escapeHtml(String(m.price||0))}" style="min-height:36px;width:120px"></td>
        <td><input class="input match-qty" data-idx="\${i}" type="number" min="0" step="0.001" value="\${i===0?400:i===1?500:i===2?100:0}" style="min-height:36px;width:120px"></td>
      </tr>\`).join('') || \`<tr><td colspan="6" class="list-meta">Hakuna matangazo yanayolingana.</td></tr>\`}
    </tbody></table></div>
    <div class="input-row" style="margin-top:10px">
      <div class="form-group"><label>Gharama ya usafiri (TZS)</label><input class="input" id="match-carrier-tzs-\${escapeHtml(String(requestId))}" type="number" min="0" value="70000"></div>
      <div class="form-group"><label>Kamisheni (bps, 500=5%)</label><input class="input" id="match-commission-\${escapeHtml(String(requestId))}" type="number" min="0" max="10000" value="500"></div>
      <div class="form-group"><label>ID ya msafirishaji aliyeidhinishwa (UUID)</label><input class="input" id="match-carrier-\${escapeHtml(String(requestId))}" placeholder="weka UUID ya carrier" \${demo?'disabled value="(demo-carrier-uuid)"':''}></div>
    </div>
    <div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap">
      <button class="btn btn-primary btn-small" data-submit-offer="\${escapeHtml(String(requestId))}" \${demo?'data-demo-offer="1"':''}>Hifadhi ofa/mgawanyo</button>
      <span class="list-meta" id="match-msg-\${escapeHtml(String(requestId))}"></span>
    </div>
    <input type="hidden" id="match-data-\${escapeHtml(String(requestId))}" value="\${escapeHtml(JSON.stringify(rows))}">
  \`;
}
function wireMatchBuilderDemo(box){
  box.querySelector('[data-submit-offer]')?.addEventListener('click', ()=>{
    const msg = box.querySelector('[id^="match-msg-"]');
    msg.textContent = 'Hali ya onyesho: ofa ingeandaliwa kwa RPC dm_request_offer (400+500+100 kg) na kuhifadhiwa kwa usalama.';
    msg.style.color = 'var(--green-700)';
  });
}
function wireMatchBuilder(box, requestId, ctx){
  box.querySelector('[data-submit-offer]')?.addEventListener('click', async (e)=>{
    const btn=e.currentTarget; const msg = document.getElementById(\`match-msg-\${requestId}\`);
    const raw = document.getElementById(\`match-data-\${requestId}\`)?.value || '[]';
    let matches=[]; try{ matches=JSON.parse(raw);}catch{matches=[];}
    const lines = [];
    box.querySelectorAll('.match-pick').forEach(ch=>{
      if(!ch.checked) return;
      const idx = Number(ch.dataset.idx);
      const m = matches[idx];
      const qty = Number(box.querySelector(\`.match-qty[data-idx="\${idx}"]\`)?.value||0);
      const price = Math.round(Number(box.querySelector(\`.match-price[data-idx="\${idx}"]\`)?.value||0));
      if(m && qty>0) lines.push({ listing_id: m.id, quantity: qty, price });
    });
    const carrier = document.getElementById(\`match-carrier-\${requestId}\`)?.value?.trim();
    const carrierTzs = Math.round(Number(document.getElementById(\`match-carrier-tzs-\${requestId}\`)?.value||0));
    const commission = Math.round(Number(document.getElementById(\`match-commission-\${requestId}\`)?.value||500));
    if(!carrier){ msg.textContent='Weka UUID ya msafirishaji aliyeidhinishwa.'; msg.style.color='var(--danger)'; return; }
    if(!lines.length){ msg.textContent='Chagua angalau muuzaji mmoja na kiasi.'; msg.style.color='var(--danger)'; return; }
    const total = lines.reduce((s,l)=>s+Number(l.quantity||0),0);
    msg.textContent = \`Inatuma ofa... Jumla ya mgawanyo: \${total} kg\`;
    msg.style.color='var(--ink-light)';
    btn.disabled=true;
    const { error } = await requestOffer(requestId, lines, carrier, carrierTzs, commission);
    btn.disabled=false;
    if(error){ msg.textContent = error.message; msg.style.color='var(--danger)'; return; }
    msg.textContent = 'Ofa imehifadhiwa. Wauzaji wataombwa kuthibitisha stock.'; msg.style.color='var(--green-700)';
    setTimeout(()=>ctx.render(), 700);
  });
}`;
if(!s.includes(old)){ console.error('NOT FOUND'); process.exit(1); }
fs.writeFileSync(p, s.replace(old, neu), 'utf8');
console.log('ok');
