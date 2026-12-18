import { supabase, supabaseReady, getDemoMode } from '../lib/supabase.js';
import { store, loadSession, loadProfile, activeRole, isAdmin, hasRole, signOut } from '../lib/store.js';
import { escapeHtml, formatTZS, formatNum, formatDate, formatDateTime, CATEGORIES, UNITS, ORDER_STATUSES, PAYMENT_STATUSES, ROLE_LABELS, REVIEW_LABELS } from '../lib/utils.js';
import { demoStats, demoUsers, demoOrders, demoNotifications, demoProducts, fetchRequests, fetchRequestBoard, fetchRequestMatches, requestOffer, requestStep, fetchCompanyThreads, sendCompanyMessage, submitMarketRequest, fetchMyListings } from '../lib/api.js';
import { DEMO } from '../data/demo.js';
import { loadCompanyThread, renderMatchBuilderDemo, renderMatchBuilder, wireMatchBuilderDemo, wireMatchBuilder } from './dashboard-helpers.js';

const TABS_BY_ROLE = {
  admin: [
    { id:'overview', label:'Muhtasari' },
    { id:'members', label:'Uthibitisho' },
    { id:'listings', label:'Matangazo' },
    { id:'requests', label:'Maombi ya Wanunuzi' },
    { id:'orders', label:'Oda' },
    { id:'transport', label:'Usafirishaji' },
    { id:'messages', label:'Ujumbe wa Kampuni' },
    { id:'finance', label:'Fedha (Majaribio)' },
    { id:'audit', label:'Kumbukumbu' },
  ],
  company_admin: [
    { id:'overview', label:'Muhtasari' },
    { id:'members', label:'Uthibitisho' },
    { id:'listings', label:'Matangazo' },
    { id:'requests', label:'Maombi ya Wanunuzi' },
    { id:'orders', label:'Oda' },
    { id:'transport', label:'Usafirishaji' },
    { id:'messages', label:'Ujumbe wa Kampuni' },
    { id:'finance', label:'Fedha (Majaribio)' },
    { id:'audit', label:'Kumbukumbu' },
  ],
  seller: [
    { id:'overview', label:'Muhtasari' },
    { id:'myproducts', label:'Bidhaa Zangu' },
    { id:'newproduct', label:'Weka Bidhaa' },
    { id:'orders', label:'Oda & Mgawanyo' },
    { id:'messages', label:'Ujumbe kwa Kampuni' },
    { id:'notifications', label:'Arifa' },
    { id:'profile', label:'Wasifu' },
  ],
  buyer: [
    { id:'overview', label:'Muhtasari' },
    { id:'market', label:'Tafuta Bidhaa' },
    { id:'requests', label:'Maombi Yangu' },
    { id:'orders', label:'Oda Zangu' },
    { id:'messages', label:'Ujumbe kwa Kampuni' },
    { id:'notifications', label:'Arifa' },
    { id:'profile', label:'Wasifu' },
  ],
  carrier: [
    { id:'overview', label:'Muhtasari' },
    { id:'assignments', label:'Kazi za Usafiri' },
    { id:'vehicle', label:'Chombo' },
    { id:'messages', label:'Ujumbe kwa Kampuni' },
    { id:'profile', label:'Wasifu' },
  ],
};

function tabsForRole(role){ return TABS_BY_ROLE[role] || TABS_BY_ROLE.buyer; }

export async function renderDashboard(route, ctx){
  if(!store.user && !getDemoMode()){
    return `
    <div class="container page-pad">
      <div class="card empty-state" style="max-width:620px; margin:20px auto;">
        <div class="empty-icon">🔐</div>
        <h3>Ingia ili kuona dashibodi</h3>
        <p>Dashibodi inapatikana kwa watumiaji waliojisajili. Ingia au jisajili kuendelea.</p>
        <div style="display:flex; gap:12px; justify-content:center; margin-top:20px; flex-wrap:wrap;">
          <a class="btn btn-primary" href="#/ingia">Ingia</a>
          <a class="btn btn-outline" href="#/jisajili">Jisajili</a>
          <button class="btn btn-ghost" id="demoDashBtn">Angalia kwa Onyesho</button>
        </div>
        ${!supabaseReady ? '<p style="margin-top:16px;font-size:0.84rem;color:var(--ink-light);">Supabase haijaunganishwa. Unaweza kutumia hali ya onyesho.</p>' : ''}
      </div>
    </div>`;
  }

  // Determine role/tab
  const role = route.params.get('role') || activeRole() || (getDemoMode() ? 'admin' : 'buyer');
  const tabs = tabsForRole(role);
  const tab = route.params.get('tab') || tabs[0].id;
  const demo = getDemoMode() || !supabaseReady;
  const name = store.profile?.display_name || store.user?.email || 'Mtumiaji';

  const content = await renderTab(tab, role, { demo, name, route, ctx });

  const html = `
  <div class="dash-layout">
    <aside class="dash-sidebar">
      <div class="dash-side-title">Akaunti</div>
      <div style="padding:10px 14px 16px;">
        <div style="font-weight:750; color:var(--green-900);">${escapeHtml(name)}</div>
        <div style="font-size:0.8rem; color:var(--ink-muted); margin-top:3px;">${escapeHtml(ROLE_LABELS[role]||role)}</div>
        ${demo ? '<span class="pill pill-gold" style="margin-top:10px;">Hali ya onyesho</span>' : ''}
      </div>
      <div class="dash-side-title">Menyu</div>
      <nav class="dash-nav" aria-label="Dashibodi">
        ${tabs.map(t=>`<button data-tab="${t.id}" class="${tab===t.id?'active':''}"><span class="nav-icon">${tabIcon(t.id)}</span><span>${t.label}</span></button>`).join('')}
      </nav>
      <div class="dash-side-title">Badili jukumu</div>
      <div style="padding:0 10px;">
        <select class="input" id="roleSwitch" style="min-height:40px; font-size:0.86rem;">
          ${['admin','seller','buyer','carrier'].map(r=>`<option value="${r}" ${role===r?'selected':''}>${ROLE_LABELS[r]}</option>`).join('')}
        </select>
        <p style="font-size:0.74rem; color:var(--ink-light); margin-top:8px; line-height:1.6;">${demo?'Onyesho: unaweza kuona dashibodi za majukumu yote.':'Inaonyesha majukumu yaliyoidhinishwa.'}</p>
      </div>
    </aside>
    <div class="dash-main">
      ${content}
    </div>
  </div>`;

  return { html, afterMount(){
    document.getElementById('demoDashBtn')?.addEventListener('click', ()=>{
      localStorage.setItem('dm_demo','1');
      ctx.render();
    });
    document.querySelectorAll('[data-tab]').forEach(btn=>{
      btn.addEventListener('click', ()=>{
        const p = new URLSearchParams(route.params);
        p.set('tab', btn.dataset.tab);
        p.set('role', role);
        location.hash = '#/dashibodi?' + p.toString();
      });
    });
    document.getElementById('roleSwitch')?.addEventListener('change', (e)=>{
      const p = new URLSearchParams(route.params);
      p.set('role', e.target.value);
      p.delete('tab');
      location.hash = '#/dashibodi?' + p.toString();
    });
    bindTabActions(tab, role, { demo, route, ctx });
  }};
}
function tabIcon(id){
  const icons = {
    overview:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" width="20" height="20"><rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/></svg>',
    members:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" width="20" height="20"><path d="M16 21v-2a4 4 0 00-4-4H6a4 4 0 00-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 00-3-3.87M16 3.13a4 4 0 010 7.75"/></svg>',
    listings:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" width="20" height="20"><path d="M12 2l9 4.5v11L12 22l-9-4.5v-11L12 2z"/><path d="M12 22v-11M21 6.5l-9 5-9-5"/></svg>',
    orders:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" width="20" height="20"><path d="M6 7V5a2 2 0 012-2h8a2 2 0 012 2v2"/><rect x="3" y="7" width="18" height="14" rx="2"/><path d="M16 11a4 4 0 01-8 0"/></svg>',
    transport:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" width="20" height="20"><path d="M3 7h11v8H3zM14 10h4l3 3v2h-7v-5z"/><circle cx="7.5" cy="17.5" r="1.5"/><circle cx="17.5" cy="17.5" r="1.5"/></svg>',
    messages:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" width="20" height="20"><path d="M21 15a2 2 0 01-2 2H7l-4 4V5a2 2 0 012-2h14a2 2 0 012 2z"/></svg>',
    finance:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" width="20" height="20"><path d="M12 2v20M17 5H9.5a3.5 3.5 0 000 7h5a3.5 3.5 0 010 7H6"/></svg>',
    settings:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" width="20" height="20"><circle cx="12" cy="12" r="3"/><path d="M19 12a7 7 0 00-.1-1l2.1-1.6-2-3.4-2.4 1a7 7 0 00-1.7-1l-.3-2.6h-4l-.3 2.6a7 7 0 00-1.7 1l-2.4-1-2 3.4L5.1 11a7 7 0 000 2l-2.1 1.6 2 3.4 2.4-1a7 7 0 001.7 1l.3 2.6h4l.3-2.6a7 7 0 001.7-1l2.4 1 2-3.4L18.9 13a7 7 0 00.1-1z"/></svg>',
    audit:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" width="20" height="20"><path d="M14 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V8z"/><path d="M14 2v6h6M16 13H8M16 17H8M10 9H8"/></svg>',
    myproducts:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" width="20" height="20"><path d="M20 7l-8 4-8-4 8-4 8 4z"/><path d="M4 7v10l8 4 8-4V7"/></svg>',
    newproduct:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" width="20" height="20"><circle cx="12" cy="12" r="9"/><path d="M12 8v8M8 12h8"/></svg>',
    notifications:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" width="20" height="20"><path d="M18 8A6 6 0 006 8c0 7-3 7-3 7h18s-3 0-3-7M13.7 21a2 2 0 01-3.4 0"/></svg>',
    profile:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" width="20" height="20"><path d="M20 21v-2a4 4 0 00-4-4H8a4 4 0 00-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>',
    market:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" width="20" height="20"><circle cx="11" cy="11" r="7"/><path d="M20 20l-3.5-3.5"/></svg>',
    requests:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" width="20" height="20"><path d="M9 11l2 2 4-4"/><path d="M20 12a8 8 0 11-16 0 8 8 0 0116 0z"/></svg>',
    assignments:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" width="20" height="20"><path d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2"/><rect x="9" y="3" width="6" height="4" rx="1"/></svg>',
    vehicle:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" width="20" height="20"><path d="M3 7h11v8H3zM14 10h4l3 3v2h-7v-5z"/><circle cx="7.5" cy="17.5" r="1.5"/><circle cx="17.5" cy="17.5" r="1.5"/></svg>',
    earnings:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" width="20" height="20"><path d="M12 2v20M17 5H9.5a3.5 3.5 0 000 7h5a3.5 3.5 0 010 7H6"/></svg>',
  };
  return icons[id] || icons.overview;
}

function statCard(label, value, meta='', gold=false){
  return `<div class="stat-card"><span class="stat-card-label">${escapeHtml(label)}</span><div class="stat-card-value ${gold?'gold':''}">${value}</div>${meta?`<div class="stat-card-meta">${escapeHtml(meta)}</div>`:''}</div>`;
}

async function renderTab(tab, role, ctx){
  // Admin/Company tabs
  if(tab === 'overview') return renderOverview(role, ctx);
  if(tab === 'members') return renderMembers(role, ctx);
  if(tab === 'listings') return renderListingsAdmin(role, ctx);
  if(tab === 'requests') return renderRequestsAdmin(role, ctx);
  if(tab === 'orders') return (role==='seller'||role==='buyer'||role==='company_admin') ? renderRequestsAdmin(role, ctx) : renderOrders(role, ctx);
  if(tab === 'transport') return renderTransport(role, ctx);
  if(tab === 'messages') return renderMessages(role, ctx);
  if(tab === 'finance') return renderFinance(role, ctx);
  if(tab === 'audit') return renderAudit(role, ctx);
  // Seller
  if(tab === 'myproducts') return renderMyProducts(role, ctx);
  if(tab === 'newproduct') return renderNewProduct(role, ctx);
  // Buyer
  if(tab === 'market') return `<div class="dash-header"><div><h1>Tafuta Bidhaa</h1><p>Vinjari soko la DarajaMavuno.</p></div><a class="btn btn-primary" href="#/soko">Fungua Soko</a></div><div class="panel"><div class="panel-body"><p class="list-meta">Tumia ukurasa wa Soko kupata bidhaa zilizoidhinishwa, kuchuja kwa mkoa, bei na kiasi.</p><div style="margin-top:16px;"><a class="btn btn-outline" href="#/soko">Nenda Sokoni</a></div></div></div>`;
  if(tab === 'requests') return (role==='buyer') ? renderBuyerRequests(role, ctx) : renderRequestsAdmin(role, ctx);
  // Carrier
  if(tab === 'assignments') return renderRequestsAdmin(role, ctx);
  if(tab === 'vehicle') return renderVehicle(role, ctx);
  // Shared
  if(tab === 'notifications') return renderNotifications(role, ctx);
  if(tab === 'profile') return renderProfile(role, ctx);
  return renderOverview(role, ctx);
}
async function renderOverview(role, ctx){
  const { demo } = ctx;
  const stats = demo ? demoStats() : await fetchRealStats();
  const commonHead = `<div class="dash-header"><div><p class="eyebrow">Muhtasari</p><h1>Karibu, ${escapeHtml(ctx.name.split(' ')[0])}</h1><p>${escapeHtml(roleGreeting(role))}</p></div>${demo?'<span class="pill pill-gold">Data ya onyesho</span>':''}</div>`;

  if(role==='admin' || role==='company_admin'){
    return commonHead + `
      <div class="stat-cards">
        ${statCard('Wakulima/Wauzaji', formatNum(stats.farmers||0), 'Waliojiunga')}
        ${statCard('Wanunuzi', formatNum(stats.buyers||0), 'Waliojiunga')}
        ${statCard('Oda Zinazoendelea', formatNum(stats.activeOrders||0), 'Zinahitaji ufuatiliaji')}
        ${statCard('Mapato ya Kampuni', formatTZS(stats.revenue||0), 'Kamisheni', true)}
      </div>
      <div class="grid-2">
        <div class="panel">
          <div class="panel-header"><div><h2>Muhtasari wa biashara</h2><p>Takwimu muhimu za mfumo</p></div></div>
          <div class="panel-body">
            <div class="list-row"><div><div class="list-title">Jumla ya thamani ya miamala</div><div class="list-meta">Miamala yote iliyorekodiwa</div></div><div style="font-weight:800;color:var(--green-900);">${formatTZS(stats.totalValue||0)}</div></div>
            <div class="list-row"><div><div class="list-title">Malipo yanayosubiri</div><div class="list-meta">Yanahitaji uthibitisho/ulipaji</div></div><div style="font-weight:800;color:#a06a10;">${formatTZS(stats.outstanding||0)}</div></div>
            <div class="list-row"><div><div class="list-title">Wauzaji wasafirishaji</div><div class="list-meta">Waliosajiliwa</div></div><div style="font-weight:800;color:var(--green-900);">${formatNum(stats.transporters||0)}</div></div>
            <div class="list-row"><div><div class="list-title">Maombi ya uthibitisho</div><div class="list-meta">Akaunti/bidhaa zinazongoja</div></div><div style="font-weight:800;color:#a06a10;">${formatNum(stats.pending||0)}</div></div>
          </div>
        </div>
        <div class="panel">
          <div class="panel-header"><div><h2>Oda za hivi karibuni</h2><p>Ufuatiliaji wa haraka</p></div><button class="btn btn-ghost btn-small" data-tab-jump="orders">Zote</button></div>
          <div class="panel-body">
            ${(demo?demoOrders():[]).slice(0,4).map(o=>`
              <div class="list-row">
                <div><div class="list-title">${escapeHtml(o.id)} — ${escapeHtml(o.product)}</div><div class="list-meta">${escapeHtml(o.buyer)} • ${formatDate(o.date)}</div></div>
                <div style="text-align:right;"><div style="font-weight:700; color:var(--green-900);">${formatTZS(o.total)}</div><span class="status-badge status-${escapeHtml(o.status)}">${ORDER_STATUSES[o.status]||o.status}</span></div>
              </div>`).join('') || '<p class="list-meta">Hakuna oda bado.</p>'}
          </div>
        </div>
      </div>
      <div class="panel">
        <div class="panel-header"><div><h2>Takwimu za mikoa (mfano)</h2><p>Muhtasari wa usambazaji wa bidhaa sokoni</p></div></div>
        <div class="panel-body">
          ${renderRegionBars(demo)}
        </div>
      </div>`;
  }

  if(role==='seller'){
    const my = demo ? DEMO.products.slice(0,5) : [];
    return commonHead + `
      <div class="stat-cards">
        ${statCard('Bidhaa Zangu', formatNum(demo?12:0), 'Jumla')}
        ${statCard('Zilizoidhinishwa', formatNum(demo?9:0), 'Zinaonekana sokoni')}
        ${statCard('Oda', formatNum(demo?7:0), 'Zinazohusu bidhaa zako')}
        ${statCard('Mapato', formatTZS(demo?2450000:0), 'Yaliyokamilika', true)}
      </div>
      <div class="panel">
        <div class="panel-header"><div><h2>Bidhaa zangu</h2><p>Muhtasari wa bidhaa ulizoweka</p></div><button class="btn btn-primary btn-small" data-tab-jump="newproduct">Weka bidhaa</button></div>
        <div class="panel-body no-pad">
          ${my.length?`<div class="table-wrap"><table class="data-table"><thead><tr><th>Bidhaa</th><th>Eneo</th><th>Kiasi</th><th>Bei</th><th>Hali</th></tr></thead><tbody>
            ${my.map(p=>`<tr><td><div class="list-title">${escapeHtml(p.name)}</div><div class="list-meta">${escapeHtml(p.sub)}</div></td><td>${escapeHtml(p.region)}</td><td>${formatNum(p.quantity)} ${escapeHtml(p.unit)}</td><td>${formatTZS(p.price)}</td><td><span class="status-badge ${p.verified?'status-approved':'status-pending'}">${p.verified?'Imeidhinishwa':'Inasubiri'}</span></td></tr>`).join('')}
          </tbody></table></div>`:`<div class="empty-state"><div class="empty-icon">🌾</div><h3>Bado hujaweka bidhaa</h3><p>Anza kwa kuweka bidhaa yako ya kwanza ili wanunuzi waione.</p></div>`}
        </div>
      </div>`;
  }

  if(role==='buyer'){
    const orders = demo ? demoOrders().slice(0,4) : [];
    return commonHead + `
      <div class="stat-cards">
        ${statCard('Oda Zangu', formatNum(demo?5:0), 'Jumla')}
        ${statCard('Zinazoendelea', formatNum(demo?2:0), 'Zinasubiri/uafirishaji')}
        ${statCard('Maombi', formatNum(demo?3:0), 'Maombi ya bidhaa')}
        ${statCard('Jumla ya Manunuzi', formatTZS(demo?4140000:0), 'Thamani', true)}
      </div>
      <div class="grid-2">
        <div class="panel"><div class="panel-header"><div><h2>Oda za hivi karibuni</h2><p>Fuatilia manunuzi yako</p></div></div><div class="panel-body">
          ${orders.length?orders.map(o=>`<div class="list-row"><div><div class="list-title">${escapeHtml(o.id)} — ${escapeHtml(o.product)}</div><div class="list-meta">${formatNum(o.quantity)} ${escapeHtml(o.unit)} • ${formatDate(o.date)}</div></div><div style="text-align:right;"><div style="font-weight:700;color:var(--green-900);">${formatTZS(o.total)}</div><span class="status-badge status-${escapeHtml(o.status)}">${ORDER_STATUSES[o.status]||o.status}</span></div></div>`).join(''):'<p class="list-meta">Bado hakuna oda. Anza kwa kuvinjari soko.</p>'}
        </div></div>
        <div class="panel"><div class="panel-header"><div><h2>Hatua inayofuata</h2><p>Anza kununua kwa urahisi</p></div></div><div class="panel-body">
          <div class="list-row"><div><div class="list-title">1. Vinjari soko</div><div class="list-meta">Tafuta bidhaa kutoka kwa wauzaji walioidhinishwa.</div></div><a class="btn btn-small btn-outline" href="#/soko">Soko</a></div>
          <div class="list-row"><div><div class="list-title">2. Weka ombi la bidhaa</div><div class="list-meta">Taja kiasi na eneo la upokeaji.</div></div><button class="btn btn-small btn-outline" data-tab-jump="requests">Ombi</button></div>
          <div class="list-row"><div><div class="list-title">3. Fuatilia oda</div><div class="list-meta">Kampuni itakujulisha maendeleo ya oda yako.</div></div><button class="btn btn-small btn-outline" data-tab-jump="orders">Oda</button></div>
        </div></div>
      </div>`;
  }

  // carrier
  return commonHead + `
    <div class="stat-cards">
      ${statCard('Kazi zilizopangwa', formatNum(demo?3:0), 'Usafirishaji')}
      ${statCard('Zilizokamilika', formatNum(demo?18:0), 'Jumla')}
      ${statCard('Njiani', formatNum(demo?1:0), 'Sasa')}
      ${statCard('Mapato', formatTZS(demo?860000:0), 'Yaliyolipwa', true)}
    </div>
    <div class="panel"><div class="panel-header"><div><h2>Kazi za usafirishaji</h2><p>Oda zinazohitaji usafiri</p></div></div><div class="panel-body">
      ${(demo?demoOrders().slice(0,3):[]).map(o=>`<div class="list-row"><div><div class="list-title">${escapeHtml(o.id)} — ${escapeHtml(o.product)}</div><div class="list-meta">Kwenda: ${escapeHtml(o.region)} • ${formatNum(o.quantity)} ${escapeHtml(o.unit)}</div></div><div style="text-align:right;"><div style="font-weight:700;color:var(--green-900);">${formatTZS(o.transportPay||0)}</div><span class="status-badge status-${escapeHtml(o.status)}">${ORDER_STATUSES[o.status]||o.status}</span></div></div>`).join('') || '<p class="list-meta">Hakuna kazi kwa sasa.</p>'}
    </div></div>`;
}

function roleGreeting(role){
  const m = {admin:'Dhibiti mfumo, watumiaji na miamala ya DarajaMavuno.', company_admin:'Simamia shughuli za kampuni na uratibu wa soko.', seller:'Simamia bidhaa zako, oda na mapato.', buyer:'Tafuta bidhaa, weka maombi na fuatilia oda zako.', carrier:'Angalia kazi za usafirishaji na mapato yako.'};
  return m[role] || 'Karibu kwenye dashibodi yako.';
}

function renderRegionBars(demo){
  const data = demo ? [
    {name:'Mbeya', value:28},{name:'Morogoro',value:22},{name:'Dar es Salaam',value:18},{name:'Arusha',value:14},{name:'Dodoma',value:10},{name:'Mwanza',value:8}
  ] : [];
  if(!data.length) return '<p class="list-meta">Takwimu za mikoa zitaonekana baada ya data kuwepo.</p>';
  const max = Math.max(...data.map(d=>d.value),1);
  return `<div style="display:grid; gap:12px;">${data.map(d=>`
    <div style="display:grid; grid-template-columns:120px 1fr 42px; gap:12px; align-items:center;">
      <div style="font-size:0.88rem; color:var(--ink); font-weight:600;">${escapeHtml(d.name)}</div>
      <div style="background:#edf3ee; border-radius:99px; height:10px; overflow:hidden;"><div style="width:${(d.value/max*100).toFixed(1)}%; height:100%; background:linear-gradient(90deg,var(--green-700),#6aa06f); border-radius:99px;"></div></div>
      <div style="font-size:0.82rem; color:var(--ink-muted); text-align:right;">${d.value}%</div>
    </div>`).join('')}</div>`;
}

async function fetchRealStats(){
  // Best-effort from existing tables; fall back safely.
  const stats = { farmers:0,buyers:0,transporters:0,pending:0,activeOrders:0,completedOrders:0,totalValue:0,revenue:0,outstanding:0 };
  try {
    const [m, l] = await Promise.all([
      supabase.from('dm_memberships').select('role,state'),
      supabase.from('dm_listings').select('state'),
    ]);
    const members = m.data||[];
    stats.farmers = members.filter(x=>x.role==='seller' && x.state==='approved').length;
    stats.buyers = members.filter(x=>x.role==='buyer' && x.state==='approved').length;
    stats.transporters = members.filter(x=>x.role==='carrier' && x.state==='approved').length;
    stats.pending = members.filter(x=>x.state==='pending').length + (l.data||[]).filter(x=>x.state==='pending').length;
  } catch(e) {}
  return stats;
}
async function renderMembers(role, ctx){
  const { demo } = ctx;
  let rows = [];
  let error = null;
  if(demo){
    rows = demoUsers().map((u,i)=>({ id:'u'+i, name:u.name, role:u.role, state:u.status, region:u.region, phone:u.phone }));
  } else {
    const { data, error: e } = await supabase.from('dm_memberships').select('user_id,role,state,review_reason,dm_profiles(display_name,phone,region)').neq('role','admin').order('state').order('user_id').limit(300);
    error = e;
    rows = (data||[]).map(r=>({ id:r.user_id, name:r.dm_profiles?.display_name||r.user_id, role:r.role, state:r.state, reason:r.review_reason, region:r.dm_profiles?.region||'-', phone:'Imehifadhiwa (faragha)' }));
  }
  const totalPending = rows.filter(r=>r.state==='pending').length;
  return `
    <div class="dash-header"><div><p class="eyebrow">Usimamizi</p><h1>Akaunti na Uthibitisho</h1><p>Thibitisha akaunti. Nyaraka za utambulisho za mnunuzi/msafirishaji ni za faragha (admin pekee kupitia Storage/RPC inayodhibitiwa).</p></div>${demo?'<span class="pill pill-gold">Data ya onyesho</span>':`<span class="pill ${totalPending?'pill-gold':'pill-green'}">${totalPending} zinasubiri</span>`}</div>
    ${!demo?`<div class="notice notice-info" style="margin-bottom:16px;"><strong>Faragha:</strong> Mawasiliano binafsi na nyaraka za uthibitisho haziwezi kuonekana na watumiaji wengine. Mfumo unaruhusu admin pekee kuthibitisha kupitia RPC zenye ukaguzi wa jukumu/MFA.</div>`:''}
    <div class="panel">
      <div class="panel-header"><div><h2>Orodha ya akaunti</h2><p>${rows.length} akaunti</p></div>
        <div style="display:flex;gap:10px;flex-wrap:wrap;"><select class="input" id="memberFilter" style="min-height:40px;width:auto;"><option value="all">Zote</option><option value="pending">Zinasubiri</option><option value="approved">Zilizoidhinishwa</option><option value="returned">Zilizorudishwa</option><option value="suspended">Zilizosimamishwa</option></select></div>
      </div>
      <div class="panel-body no-pad">
        ${error ? `<div class="empty-state"><div class="empty-icon">⚠️</div><h3>Imeshindikana kupakia</h3><p>${escapeHtml(error.message)}</p></div>` :
        rows.length ? `<div class="table-wrap"><table class="data-table" id="membersTable"><thead><tr><th>Jina</th><th>Jukumu</th><th>Eneo</th><th>Mawasiliano</th><th>Hali</th><th>Hatua</th></tr></thead><tbody>
          ${rows.map(r=>`<tr data-state="${escapeHtml(r.state)}"><td><div class="list-title">${escapeHtml(r.name)}</div>${r.reason?`<div class="list-meta">Sababu: ${escapeHtml(r.reason)}</div>`:''}</td><td>${escapeHtml(ROLE_LABELS[r.role]||r.role)}</td><td>${escapeHtml(r.region||'-')}</td><td>${escapeHtml(r.phone||'Imehifadhiwa')}</td><td><span class="status-badge status-${escapeHtml(r.state)}">${REVIEW_LABELS[r.state]||r.state}</span></td><td class="table-actions">${(r.state==='pending'||r.state==='returned')?`<div style="display:flex;gap:6px;flex-wrap:wrap;align-items:flex-start"><button class="btn btn-small btn-primary" data-approve-member="${escapeHtml(r.id)}" data-role="${escapeHtml(r.role)}">Idhinisha</button><div style="display:flex;gap:6px"><input class="input" id="reason-member-${escapeHtml(r.id)}-${escapeHtml(r.role)}" placeholder="Sababu (ikirudishwa)" style="min-height:36px;padding:6px 8px;max-width:220px"><button class="btn btn-small btn-ghost" data-reject-member="${escapeHtml(r.id)}" data-role="${escapeHtml(r.role)}">Rudisha</button></div></div>`:`<span class="list-meta">-</span>`}</td></tr>`).join('')}
        </tbody></table></div>` : `<div class="empty-state"><div class="empty-icon">👥</div><h3>Hakuna akaunti</h3><p>Akaunti mpya zitaonekana hapa.</p></div>`}
      </div>
    </div>`;
}

async function renderListingsAdmin(role, ctx){
  const { demo } = ctx;
  let rows = [];
  let error = null;
  if(demo){
    rows = demoProducts().map(p=>({ id:p.id, name:p.name, seller:p.seller, region:p.region, qty:p.quantity, unit:p.unit, price:p.price, state:p.verified?'approved':'pending', reason:p.review_reason||'' }));
  } else {
    const { data, error: e } = await supabase.from('dm_listings').select('id,state,quantity_kg,reserved_kg,collected_kg,asking_tzs_per_kg,review_reason,dm_profiles(display_name),dm_products(name),dm_wards(name,dm_councils(name,dm_districts(name,dm_regions(name))))').order('id',{ascending:false}).limit(300);
    error = e;
    rows = (data||[]).map(r=>({ id:r.id, name:r.dm_products?.name||'-', seller:r.dm_profiles?.display_name||'-', region:r.dm_wards?.dm_councils?.dm_districts?.dm_regions?.name || r.dm_wards?.name||'-', qty:r.quantity_kg, reserved:r.reserved_kg||0, collected:r.collected_kg||0, unit:'kg', price:r.asking_tzs_per_kg, state:r.state, reason:r.review_reason }));
  }
  const pending = rows.filter(r=>r.state==='pending').length;
  return `
    <div class="dash-header"><div><p class="eyebrow">Bidhaa</p><h1>Bidhaa na Matangazo</h1><p>Kagua bidhaa kabla ya kuonekana sokoni. Picha ya bidhaa (ikiwa ipo) lazima ikaguliwe kabla ya kuonekana.</p></div>${demo?'<span class="pill pill-gold">Data ya onyesho</span>':`<span class="pill ${pending?'pill-gold':'pill-green'}">${pending} zinasubiri</span>`}</div>
    <div class="panel">
      <div class="panel-header"><div><h2>Orodha ya bidhaa</h2><p>${rows.length} bidhaa</p></div>
        <select class="input" id="listingFilter" style="min-height:40px;width:auto;"><option value="all">Zote</option><option value="pending">Zinasubiri</option><option value="approved">Zilizoidhinishwa</option><option value="returned">Zilizorudishwa</option></select>
      </div>
      <div class="panel-body no-pad">
        ${error ? `<div class="empty-state"><div class="empty-icon">⚠️</div><h3>Imeshindikana kupakia</h3><p>${escapeHtml(error.message)}</p><p class="list-meta" style="margin-top:8px;">Ikiwa ni tatizo la migration/ RPC, hakikisha migration zote zimekimbia kwa mpangilio.</p></div>` :
        rows.length ? `<div class="table-wrap"><table class="data-table" id="listingsTable"><thead><tr><th>Bidhaa</th><th>Muuzaji</th><th>Eneo</th><th>Kiasi</th><th>Bei</th><th>Hali</th><th>Hatua</th></tr></thead><tbody>
          ${rows.map(r=>`<tr data-state="${escapeHtml(r.state)}"><td><div class="list-title">${escapeHtml(r.name)}</div>${r.reason?`<div class="list-meta">Sababu: ${escapeHtml(r.reason)}</div>`:''}${r.reserved?`<div class="list-meta">Imetengwa: ${formatNum(r.reserved)} kg · Imechukuliwa: ${formatNum(r.collected||0)} kg</div>`:''}</td><td>${escapeHtml(r.seller)}</td><td>${escapeHtml(r.region)}</td><td>${formatNum(r.qty)} ${escapeHtml(r.unit||'kg')}</td><td>${formatTZS(r.price)}</td><td><span class="status-badge status-${escapeHtml(r.state)}">${REVIEW_LABELS[r.state]||r.state}</span></td><td class="table-actions">${r.state==='pending'?`<div style="display:flex;gap:6px;flex-wrap:wrap"><button class="btn btn-small btn-primary" data-approve-listing="${escapeHtml(r.id)}">Idhinisha</button><input class="input" id="reason-listing-${escapeHtml(r.id)}" placeholder="Sababu ya kurudisha" style="min-height:36px;padding:6px 8px;max-width:200px"><button class="btn btn-small btn-ghost" data-return-listing="${escapeHtml(r.id)}">Rudisha</button></div>`:'<span class="list-meta">-</span>'}</td></tr>`).join('')}
        </tbody></table></div>` : `<div class="empty-state"><div class="empty-icon">📦</div><h3>Hakuna bidhaa</h3><p>Bidhaa zitakazoletwa na wauzaji zitaonekana hapa.</p></div>`}
      </div>
    </div>`;
}
async function renderRequestsAdmin(role, ctx){
  const { demo } = ctx;
  let rows = []; let err = null;
  if(demo){
    rows = DEMO.requestBoard || [];
  } else {
    const res = await fetchRequestBoard();
    err = res.error; rows = res.data || [];
  }
  const counts = {
    all: rows.length,
    pending: rows.filter(r=>r.status==='pending').length,
    offered: rows.filter(r=>r.status==='offered').length,
    active: rows.filter(r=>['reserved','collected','delivered'].includes(r.status)).length,
    issue: rows.filter(r=>r.status==='disputed').length,
  };
  return `
    <div class="dash-header"><div><p class="eyebrow">Maombi</p><h1>Maombi ya Wanunuzi</h1><p>Panga ugavi kutoka kwa wakulima zaidi ya mmoja, weka bei/kiasi kwa kila mkulima, chagua msafirishaji, na fuatilia hatua.</p></div>${demo?'<span class="pill pill-gold">Data ya onyesho</span>':''}</div>
    <div class="stat-cards">
      ${statCard('Yote', counts.all, 'maombi')}
      ${statCard('Mapya', counts.pending, 'yanasubiri upangaji')}
      ${statCard('Ofa', counts.offered, 'zimeshapangwa', true)}
      ${statCard('Yanaendelea', counts.active, 'reserved/collected/delivered')}
    </div>
    ${err ? `<div class="notice notice-warn"><strong>Imeshindikana kupakia maombi halisi.</strong> ${escapeHtml(err.message||'Hitilafu isiyojulikana')}. Ikiwa jedwali/RPC haipo, endesha migration ya marekebisho ya workflows (20261216091000_reference_workflows_reconcile.sql).</div>` : ''}
    <div class="panel"><div class="panel-header"><div><h2>Foleni ya maombi</h2><p>Chagua ombi ili kupanga mgawanyo.</p></div>
      <div style="display:flex;gap:10px;flex-wrap:wrap">
        ${isAdmin(activeRole())?`<button class="btn btn-small btn-outline" id="exportRequestsCsv"> Pakua CSV (admin)</button>`:''}
        <select class="input" id="reqStatusFilter" style="min-height:40px;width:auto"><option value="all">Zote (${counts.all})</option><option value="pending">Mapya (${counts.pending})</option><option value="offered">Ofa (${counts.offered})</option><option value="active">Yanaendelea (${counts.active})</option><option value="disputed">Matatizo (${counts.issue})</option></select>
      </div></div>
      <div class="panel-body" id="requestQueueBody">
        ${rows.length? rows.map(r=>renderRequestCard(r, role, demo)).join('') : `<div class="empty-state"><div class="empty-icon">📥</div><h3>Hakuna maombi</h3><p>Maombi ya wanunuzi yataonekana hapa.</p></div>`}
      </div>
    </div>`;
}

function statusLabel(status){
  const m={pending:'Inasubiri kampuni',offered:'Ofa imeandaliwa',reserved:'Stock imetengwa',collected:'Imechukuliwa',delivered:'Imefikishwa',received:'Imethibitishwa kupokelewa',disputed:'Tatizo limeripotiwa',cancelled:'Imeghairiwa'};
  return m[status]||status;
}
function canAdminMatch(r){ return (r.role==='admin' || isAdmin(activeRole())) && ['pending','offered'].includes(r.status); }
function renderRequestCard(r, role, demo){
  const lines = r.lines||[];
  const goods = Number(r.goods_tzs||lines.reduce((s,l)=>s + (Number(l.quantity||0)*Number(l.price||0)),0));
  const carrierTzs = Number(r.carrier_tzs||0);
  const commissionBps = Number(r.commission_bps||500);
  const commission = Math.round(goods * commissionBps/10000);
  const total = goods + carrierTzs;
  return `
  <div class="card" style="padding:16px;margin-bottom:14px;border:1px solid var(--line);border-radius:14px;background:#fff" data-request-card data-status="${escapeHtml(r.status||'pending')}">
    <div style="display:flex;justify-content:space-between;gap:12px;flex-wrap:wrap">
      <div>
        <div class="list-title">${escapeHtml(r.product||'-')} · ${formatNum(r.quantity||0)} kg</div>
        <div class="list-meta">Ombi: ${escapeHtml(String(r.id||''))} ${r.buyer?`· Mnunuzi: ${escapeHtml(r.buyer)}`:''} ${r.region?`· ${escapeHtml(r.region)}`:''} ${r.needed_on?`· Inahitajika: ${escapeHtml(r.needed_on)}`:''}</div>
        ${r.notes?`<div class="list-meta">Maelezo: ${escapeHtml(r.notes)}</div>`:''}
      </div>
      <div style="text-align:right"><span class="status-badge status-${escapeHtml(r.status||'pending')}">${escapeHtml(statusLabel(r.status))}</span>
        <div class="list-meta" style="margin-top:6px">Toleo la ofa: ${escapeHtml(String(r.version||'-'))}</div></div>
    </div>
    <div style="margin-top:10px;display:grid;grid-template-columns:repeat(auto-fit,minmax(160px,1fr));gap:10px">
      <div class="mini-stat"><div class="mini-label">Bidhaa</div><div class="mini-value">${formatTZS(goods)}</div></div>
      <div class="mini-stat"><div class="mini-label">Usafiri</div><div class="mini-value">${formatTZS(carrierTzs)}</div></div>
      <div class="mini-stat"><div class="mini-label">Kamisheni (${(commissionBps/100).toFixed(2)}%)</div><div class="mini-value">${formatTZS(commission)}</div></div>
      <div class="mini-stat"><div class="mini-label">Jumla ya mnunuzi</div><div class="mini-value">${formatTZS(total)}</div></div>
    </div>
    <div style="margin-top:12px">
      <div class="list-title" style="margin-bottom:8px">Mgawanyo wa wauzaji</div>
      ${lines.length ? `<div class="table-wrap"><table class="data-table"><thead><tr><th>Muuzaji</th><th>Kiasi (kg)</th><th>Bei/kg</th><th>Jumla</th><th>Uthibitisho</th></tr></thead><tbody>
        ${lines.map(l=>{ const qty=Number(l.quantity||0); const pr=Number(l.price||0); return `<tr><td>${escapeHtml(l.seller || l.seller_label || 'Muuzaji')}</td><td>${formatNum(qty)}</td><td>${formatTZS(pr)}</td><td>${formatTZS(qty*pr)}</td><td>${l.confirmed?'<span class="status-badge status-approved">Amethibitisha</span>':'<span class="status-badge status-pending">Anasubiri</span>'}</td></tr>`; }).join('')}
      </tbody></table></div>` : `<div class="list-meta">Bado hakuna mgawanyo. Admin atapanga wauzaji.</div>`}
    </div>
    ${r.issue?`<div class="notice notice-warn" style="margin-top:10px"><strong>Tatizo lililoripotiwa:</strong> ${escapeHtml(r.issue)}</div>`:''}
    <div style="margin-top:12px;display:flex;gap:8px;flex-wrap:wrap;align-items:flex-end">
      ${canAdminMatch(r)?`<button class="btn btn-small btn-primary" data-match-request="${escapeHtml(String(r.id))}">Panga/hariri mgawanyo</button>`:''}
      ${r.role==='seller' && r.status==='offered' ? `<button class="btn btn-small btn-primary" data-request-step="confirm_stock" data-id="${escapeHtml(String(r.id))}" ${demo?'data-demo-action="1"':''}>Thibitisha nina stock</button>`:''}
      ${r.role==='buyer' && r.status==='offered' ? `<button class="btn btn-small btn-primary" data-request-step="accept" data-id="${escapeHtml(String(r.id))}" data-version="${escapeHtml(String(r.version||''))}" ${demo?'data-demo-action="1"':''} ${r.all_confirmed?'':'disabled title="Subiri wauzaji wote wathibitishe"'}>Kubali ofa</button>`:''}
      ${(r.role==='buyer' || r.role==='admin') && ['pending','offered','reserved'].includes(r.status) ? `<button class="btn btn-small btn-ghost" data-request-step="cancel" data-id="${escapeHtml(String(r.id))}" ${demo?'data-demo-action="1"':''}>Ghairi</button>`:''}
      ${r.role==='carrier' && r.status==='reserved' ? `<button class="btn btn-small btn-primary" data-request-step="collect" data-id="${escapeHtml(String(r.id))}" ${demo?'data-demo-action="1"':''}>Nimechukua mzigo</button>`:''}
      ${r.role==='carrier' && r.status==='collected' ? `<button class="btn btn-small btn-primary" data-request-step="deliver" data-id="${escapeHtml(String(r.id))}" ${demo?'data-demo-action="1"':''}>Nimefikisha</button>`:''}
      ${r.role==='buyer' && r.status==='delivered' ? `<button class="btn btn-small btn-primary" data-request-step="receive" data-id="${escapeHtml(String(r.id))}" ${demo?'data-demo-action="1"':''}>Nimepokea</button>`:''}
      ${r.role==='buyer' && r.status==='delivered' ? `<span style="display:flex;gap:6px"><input class="input" id="issue-${escapeHtml(String(r.id))}" placeholder="Eleza tatizo" style="min-height:36px;padding:6px 8px;max-width:220px"><button class="btn btn-small btn-ghost" data-request-step="dispute" data-id="${escapeHtml(String(r.id))}" ${demo?'data-demo-action="1"':''}>Ripoti tatizo</button></span>`:''}
      <button class="btn btn-small btn-outline" data-open-thread="${escapeHtml(String(r.id))}">Ujumbe wa DarajaMavuno</button>
    </div>
    <div id="thread-${escapeHtml(String(r.id))}" style="display:none;margin-top:12px;padding-top:12px;border-top:1px solid var(--line)"></div>
    ${canAdminMatch(r)?`<div id="match-${escapeHtml(String(r.id))}" style="display:none;margin-top:12px;padding-top:12px;border-top:1px solid var(--line)"></div>`:''}
  </div>`;
}

async function renderOrders(role, ctx){
  const { demo } = ctx;
  const rows = demo ? demoOrders() : [];
  return `
    <div class="dash-header"><div><p class="eyebrow">Oda</p><h1>${role==='buyer'?'Oda Zangu':'Usimamizi wa Oda'}</h1><p>Fuatilia oda, malipo na hali ya usafirishaji.</p></div>${demo?'<span class="pill pill-gold">Data ya onyesho</span>':''}</div>
    <div class="panel">
      <div class="panel-header"><div><h2>Orodha ya oda</h2><p>${rows.length} oda</p></div></div>
      <div class="panel-body no-pad">
        ${rows.length?`<div class="table-wrap"><table class="data-table"><thead><tr><th>Oda</th><th>Mnunuzi</th><th>Bidhaa</th><th>Kiasi</th><th>Jumla</th><th>Malipo</th><th>Hali</th></tr></thead><tbody>
          ${rows.map(o=>`<tr>
            <td><div class="list-title">${escapeHtml(o.id)}</div><div class="list-meta">${formatDate(o.date)}</div></td>
            <td>${escapeHtml(o.buyer||'-')}</td>
            <td>${escapeHtml(o.product)}</td>
            <td>${formatNum(o.quantity)} ${escapeHtml(o.unit||'kg')}</td>
            <td>${formatTZS(o.total)}</td>
            <td><span class="status-badge status-${escapeHtml(o.payment||'unpaid')}">${PAYMENT_STATUSES[o.payment]||o.payment||'-'}</span></td>
            <td><span class="status-badge status-${escapeHtml(o.status)}">${ORDER_STATUSES[o.status]||o.status}</span></td>
          </tr>`).join('')}
        </tbody></table></div>`:`<div class="empty-state"><div class="empty-icon">🧾</div><h3>Hakuna oda bado</h3><p>${demo?'':'Oda halisi zitaonekana hapa baada ya mfumo wa oda kuwezeshwa kwenye database (angalia migration ya upanuzi).'} ${!demo?'<br><span style="font-size:0.84rem;">Kwa sasa, tumia hali ya onyesho kuona mfano wa mtiririko wa oda.</span>':''}</p></div>`}
      </div>
    </div>
    ${!demo?`<div class="notice notice-info"><strong>Hatua ya database:</strong> Mfumo wa oda kamili (dm_orders, dm_order_items, dm_payments, dm_allocations) upo kwenye migration ya upanuzi. Endesha migration kwenye Supabase SQL Editor kabla ya kutumia oda halisi.</div>`:''}
  `;
}

async function renderTransport(role, ctx){
  const { demo } = ctx;
  const rows = demo ? [
    { id:'TR-01', order:'DM-10022', carrier:'Juma Logistics', route:'Mbeya → Mwanza', vehicle:'Lori 5T', status:'in_transit', amount:60000 },
    { id:'TR-02', order:'DM-10021', carrier:'Juma Logistics', route:'Mbarali → Dar es Salaam', vehicle:'Lori 10T', status:'delivered', amount:35000 },
  ] : [];
  return `
    <div class="dash-header"><div><p class="eyebrow">Usafirishaji</p><h1>Usafirishaji</h1><p>Panga na fuatilia usafiri wa bidhaa kutoka kwa muuzaji hadi mnunuzi.</p></div>${demo?'<span class="pill pill-gold">Data ya onyesho</span>':''}</div>
    <div class="panel">
      <div class="panel-header"><div><h2>Kazi za usafirishaji</h2><p>${rows.length} rekodi</p></div></div>
      <div class="panel-body no-pad">
        ${rows.length?`<div class="table-wrap"><table class="data-table"><thead><tr><th>ID</th><th>Oda</th><th>Msafirishaji</th><th>Njia</th><th>Chombo</th><th>Kiasi</th><th>Hali</th></tr></thead><tbody>
          ${rows.map(r=>`<tr><td>${escapeHtml(r.id)}</td><td>${escapeHtml(r.order)}</td><td>${escapeHtml(r.carrier)}</td><td>${escapeHtml(r.route)}</td><td>${escapeHtml(r.vehicle)}</td><td>${formatTZS(r.amount)}</td><td><span class="status-badge status-${escapeHtml(r.status)}">${ORDER_STATUSES[r.status]||r.status}</span></td></tr>`).join('')}
        </tbody></table></div>`:`<div class="empty-state"><div class="empty-icon">🚚</div><h3>Hakuna usafirishaji bado</h3><p>Kazi za usafirishaji zitaonekana hapa baada ya oda kupanga.</p></div>`}
      </div>
    </div>`;
}

async function renderMessages(role, ctx){
  const { demo } = ctx;
  const threads = demo ? [
    { id:'t1', subject:'Oda DM-10022 - Tilapia', last:'Mzigo umepakiwa na utaondoka kesho asubuhi.', who:'Mratibu wa Kampuni', time:'Leo' },
    { id:'t2', subject:'Ombi la Mahindi 1000kg', last:'Tunaweza kupata 400kg kutoka Mbeya na 600kg kutoka Morogoro.', who:'Mratibu wa Kampuni', time:'Jana' },
  ] : [];
  return `
    <div class="dash-header"><div><p class="eyebrow">Mawasiliano</p><h1>Ujumbe</h1><p>Mawasiliano yanaratibiwa na kampuni. Namba binafsi hazionyeshwi.</p></div></div>
    <div class="notice notice-info" style="margin-bottom:20px;"><strong>Usalama:</strong> Mawasiliano yote ya biashara hufanyika ndani ya mfumo huu. DarajaMavuno inasimamia mazungumzo kati ya muuzaji, mnunuzi na msafirishaji.</div>
    <div class="panel">
      <div class="panel-header"><div><h2>Mazungumzo</h2><p>${threads.length} mazungumzo</p></div></div>
      <div class="panel-body">
        ${threads.length?threads.map(t=>`
          <div class="list-row">
            <div><div class="list-title">${escapeHtml(t.subject)}</div><div class="list-meta">${escapeHtml(t.who)}: ${escapeHtml(t.last)}</div></div>
            <div style="font-size:0.8rem;color:var(--ink-light); white-space:nowrap;">${escapeHtml(t.time)}</div>
          </div>`).join(''):`<div class="empty-state"><div class="empty-icon">💬</div><h3>Hakuna ujumbe</h3><p>Ujumbe kuhusu oda na uratibu utaonekana hapa.</p></div>`}
      </div>
    </div>`;
}

async function renderFinance(role, ctx){
  const { demo } = ctx;
  const s = demo ? demoStats() : { totalValue:0,revenue:0,outstanding:0 };
  const orders = demo ? demoOrders() : [];
  return `
    <div class="dash-header"><div><p class="eyebrow">Fedha</p><h1>Fedha na Malipo</h1><p>Muhtasari wa miamala, kamisheni na malipo. Mfumo wa malipo halisi uko sandbox/unasubiri uwezeshaji.</p></div>${demo?'<span class="pill pill-gold">Data ya onyesho</span>':''}</div>
    <div class="stat-cards">
      ${statCard('Thamani ya miamala', formatTZS(s.totalValue||0), 'Jumla')}
      ${statCard('Kamisheni ya kampuni', formatTZS(s.revenue||0), 'Mapato', true)}
      ${statCard('Inayosubiri', formatTZS(s.outstanding||0), 'Malipo/miamala')}
      ${statCard('Kiwango cha kamisheni', '5%', 'Inaweza kubadilishwa')}
    </div>
    <div class="panel">
      <div class="panel-header"><div><h2>Miamala</h2><p>Rekodi za oda na mgawanyo wa fedha</p></div></div>
      <div class="panel-body no-pad">
        ${orders.length?`<div class="table-wrap"><table class="data-table"><thead><tr><th>Oda</th><th>Jumla</th><th>Kamisheni</th><th>Muuzaji</th><th>Usafiri</th><th>Malipo</th></tr></thead><tbody>
          ${orders.map(o=>`<tr><td>${escapeHtml(o.id)}</td><td>${formatTZS(o.total)}</td><td>${formatTZS(o.commission)}</td><td>${formatTZS(o.farmerPay)}</td><td>${formatTZS(o.transportPay)}</td><td><span class="status-badge status-${escapeHtml(o.payment)}">${PAYMENT_STATUSES[o.payment]||o.payment}</span></td></tr>`).join('')}
        </tbody></table></div>`:`<div class="empty-state"><div class="empty-icon">💰</div><h3>Hakuna rekodi za fedha</h3><p>Rekodi zitaonekana baada ya oda na malipo kurekodiwa.</p></div>`}
      </div>
    </div>
    <div class="notice notice-warn"><strong>Tahadhari:</strong> Mfumo huu haujaanzisha malipo halisi. Muunganisho wa malipo (mf. simu/pesa) lazima uwe sandbox na uidhinishwe kabla ya matumizi halisi.</div>`;
}

async function renderSettings(role, ctx){
  return `
    <div class="dash-header"><div><p class="eyebrow">Mipangilio</p><h1>Mipangilio ya Mfumo</h1><p>Badilisha mipangilio ya biashara. (Baadhi ya mipangilio huhifadhiwa kwenye DB baada ya migration.)</p></div></div>
    <div class="grid-2">
      <div class="panel"><div class="panel-header"><div><h2>Kamisheni</h2><p>Kiwango cha kamisheni ya kampuni</p></div></div><div class="panel-body">
        <form id="settingsCommission">
          <div class="form-group"><label for="commissionRate">Asilimia ya kamisheni (%)</label><input class="input" id="commissionRate" type="number" min="0" max="100" step="0.1" value="5"></div>
          <div class="form-group"><label for="platformName">Jina la jukwaa</label><input class="input" id="platformName" value="DarajaMavuno"></div>
          <button class="btn btn-primary" type="submit">Hifadhi</button>
          <p class="form-hint" id="settingsMsg" style="margin-top:10px;"></p>
        </form>
      </div></div>
      <div class="panel"><div class="panel-header"><div><h2>Kanuni za mfumo</h2><p>Mipangilio ya uendeshaji</p></div></div><div class="panel-body">
        <div class="list-row"><div><div class="list-title">Uthibitisho wa bidhaa</div><div class="list-meta">Bidhaa lazima ziidhinishwe kabla ya kuonekana sokoni.</div></div><span class="pill pill-green">Washa</span></div>
        <div class="list-row"><div><div class="list-title">Ficha mawasiliano binafsi</div><div class="list-meta">Namba za simu hazionyeshwi hadharani.</div></div><span class="pill pill-green">Washa</span></div>
        <div class="list-row"><div><div class="list-title">Hali ya malipo halisi</div><div class="list-meta">Malipo halisi hayajawezeshwa.</div></div><span class="pill pill-gold">Sandbox</span></div>
      </div></div>
    </div>`;
}
async function renderAudit(role, ctx){
  const { demo } = ctx;
  let rows = [];
  let error = null;
  if(demo){
    rows = [
      { id:1, entity:'membership', entity_id:'u1:seller', prev:'pending', next:'approved', reason:'Nyaraka zimehakikiwa', actor:'Admin', at:'2026-05-10T09:20:00Z' },
      { id:2, entity:'listing', entity_id:'12', prev:'pending', next:'approved', reason:'Bidhaa iko sawa', actor:'Admin', at:'2026-05-11T08:10:00Z' },
      { id:3, entity:'listing', entity_id:'15', prev:'pending', next:'returned', reason:'Picha haionekani vizuri', actor:'Company Admin', at:'2026-05-12T13:05:00Z' },
    ];
  } else {
    const { data, error: e } = await supabase.from('dm_audit').select('id,actor_id,entity,entity_id,previous_state,new_state,reason,recorded_at').order('id',{ascending:false}).limit(200);
    error = e;
    rows = (data||[]).map(r=>({ id:r.id, entity:r.entity, entity_id:r.entity_id, prev:r.previous_state, next:r.new_state, reason:r.reason, actor:r.actor_id||'Admin', at:r.recorded_at }));
  }
  return `
    <div class="dash-header"><div><p class="eyebrow">Kumbukumbu</p><h1>Kumbukumbu za Mfumo</h1><p>Historia ya maamuzi na mabadiliko muhimu.</p></div>${demo?'<span class="pill pill-gold">Data ya onyesho</span>':''}</div>
    <div class="panel"><div class="panel-header"><div><h2>Audit log</h2><p>${rows.length} rekodi</p></div></div>
      <div class="panel-body no-pad">
        ${error ? `<div class="empty-state"><div class="empty-icon">⚠️</div><h3>Imeshindikana kupakia</h3><p>${escapeHtml(error.message)}</p></div>` :
        rows.length ? `<div class="table-wrap"><table class="data-table"><thead><tr><th>Muda</th><th>Aina</th><th>Rekodi</th><th>Kabla</th><th>Baada</th><th>Sababu</th></tr></thead><tbody>
          ${rows.map(r=>`<tr><td>${formatDateTime(r.at)}</td><td>${escapeHtml(r.entity)}</td><td>${escapeHtml(String(r.entity_id))}</td><td><span class="status-badge status-${escapeHtml(r.prev)}">${REVIEW_LABELS[r.prev]||r.prev}</span></td><td><span class="status-badge status-${escapeHtml(r.next)}">${REVIEW_LABELS[r.next]||r.next}</span></td><td>${escapeHtml(r.reason||'-')}</td></tr>`).join('')}
        </tbody></table></div>` : `<div class="empty-state"><div class="empty-icon">📜</div><h3>Hakuna kumbukumbu</h3><p>Maamuzi yataonekana hapa.</p></div>`}
      </div>
    </div>`;
}

function getLocalProducts(){
  try { return JSON.parse(localStorage.getItem('dm_my_products')||'[]'); } catch { return []; }
}
function saveLocalProducts(items){ localStorage.setItem('dm_my_products', JSON.stringify(items)); }

async function renderMyProducts(role, ctx){
  const { demo } = ctx;
  let rows = [];
  if(demo){
    const local = getLocalProducts();
    rows = [...local, ...DEMO.products.slice(0,4).map(p=>({ ...p, state: p.verified?'approved':'pending', mine:true }))];
  } else {
    // try real listings for current user
    const { data } = await supabase.from('dm_listings').select('id,state,quantity_kg,asking_tzs_per_kg,review_reason,created_at,dm_products(name),dm_wards(name)').eq('seller_id', store.user.id).order('id',{ascending:false}).limit(100);
    rows = (data||[]).map(r=>({ id:r.id, name:r.dm_products?.name||'Bidhaa', region:r.dm_wards?.name||'-', quantity:r.quantity_kg, unit:'kg', price:r.asking_tzs_per_kg, state:r.state, desc:r.review_reason||'' }));
    const local = getLocalProducts();
    rows = [...local, ...rows];
  }
  return `
    <div class="dash-header"><div><p class="eyebrow">Bidhaa Zangu</p><h1>Bidhaa Zangu</h1><p>Simamia bidhaa ulizoweka sokoni.</p></div><button class="btn btn-primary" data-tab-jump="newproduct">Weka bidhaa mpya</button></div>
    <div class="panel"><div class="panel-header"><div><h2>Orodha</h2><p>${rows.length} bidhaa</p></div></div>
      <div class="panel-body no-pad">
        ${rows.length?`<div class="table-wrap"><table class="data-table"><thead><tr><th>Bidhaa</th><th>Eneo</th><th>Kiasi</th><th>Bei</th><th>Hali</th></tr></thead><tbody>
          ${rows.map(p=>`<tr><td><div class="list-title">${escapeHtml(p.name)}</div><div class="list-meta">${escapeHtml(p.sub||p.desc||'')}</div></td><td>${escapeHtml(p.region||'-')}</td><td>${formatNum(p.quantity)} ${escapeHtml(p.unit||'kg')}</td><td>${formatTZS(p.price)}</td><td><span class="status-badge status-${escapeHtml(p.state||'pending')}">${REVIEW_LABELS[p.state]||p.state||'Inasubiri'}</span></td></tr>`).join('')}
        </tbody></table></div>`:`<div class="empty-state"><div class="empty-icon">🌾</div><h3>Bado hujaweka bidhaa</h3><p>Weka bidhaa yako ya kwanza ili wanunuzi waione baada ya kuidhinishwa.</p><div style="margin-top:16px;"><button class="btn btn-primary" data-tab-jump="newproduct">Weka bidhaa</button></div></div>`}
      </div>
    </div>`;
}

async function renderNewProduct(role, ctx){
  const { demo } = ctx;
  return `
    <div class="dash-header"><div><p class="eyebrow">Bidhaa Mpya</p><h1>Weka Bidhaa</h1><p>Jaza taarifa za bidhaa. Itakaguliwa na kampuni kabla ya kuonekana sokoni.</p></div></div>
    <div class="grid-2">
      <div class="panel"><div class="panel-header"><div><h2>Taarifa za bidhaa</h2><p>Sehemu zote muhimu</p></div></div><div class="panel-body">
        <form id="newProductForm">
          <div class="form-group"><label for="pCategory">Kundi</label>
            <select class="input" id="pCategory" name="category" required>
              <option value="">Chagua kundi</option>
              ${CATEGORIES.map(c=>`<option value="${c.id}">${c.label}</option>`).join('')}
            </select>
          </div>
          <div class="form-group"><label for="pSub">Aina ya bidhaa</label>
            <select class="input" id="pSub" name="sub" required><option value="">Chagua kundi kwanza</option></select>
          </div>
          <div class="input-row">
            <div class="form-group"><label for="pQty">Kiasi</label><input class="input" id="pQty" name="quantity" type="number" min="1" required placeholder="Mf. 500"></div>
            <div class="form-group"><label for="pUnit">Kipimo</label><select class="input" id="pUnit" name="unit">${UNITS.map(u=>`<option value="${u}">${u}</option>`).join('')}</select></div>
          </div>
          <div class="form-group"><label for="pPrice">Bei kwa kipimo (TSh)</label><input class="input" id="pPrice" name="price" type="number" min="1" required placeholder="Mf. 1800"></div>
          <div class="input-row">
            <div class="form-group"><label for="pRegion">Mkoa</label><input class="input" id="pRegion" name="region" placeholder="Mf. Mbeya" required></div>
            <div class="form-group"><label for="pDistrict">Wilaya</label><input class="input" id="pDistrict" name="district" placeholder="Mf. Mbarali"></div>
          </div>
          <div class="form-group"><label for="pWard">Kata / Kijiji / Mtaa</label><input class="input" id="pWard" name="ward" placeholder="Mf. Ubaruku"></div>
          <div class="form-group"><label for="pHarvest">Tarehe ya kuvuna / upatikanaji</label><input class="input" id="pHarvest" name="harvest" type="date"></div>
          <div class="form-group"><label for="pDesc">Maelezo</label><textarea class="input" id="pDesc" name="desc" rows="4" placeholder="Eleza ubora, hali ya bidhaa, n.k."></textarea></div>
          <div class="form-group"><label for="pImage">Picha ya bidhaa (max 1MB)</label><input class="input" id="pImage" name="image" type="file" accept="image/*"><span class="form-hint">Picha itahifadhiwa kwa usalama na kuonekana baada ya idhini ya kampuni. Mfumo wa sasa unaweka kumbukumbu ya picha kwenye hali ya onyesho/placeholder hadi Storage policies ziwezeshwe.</span></div>
          <div id="newProductMsg"></div>
          <button class="btn btn-primary" type="submit">Wasilisha bidhaa</button>
        </form>
      </div></div>
      <div>
        <div class="panel"><div class="panel-header"><div><h2>Mwongozo</h2></div></div><div class="panel-body">
          <div class="list-row"><div><div class="list-title">Bei wazi</div><div class="list-meta">Weka bei halisi kwa kipimo (mf. kwa kg au kwa moja).</div></div></div>
          <div class="list-row"><div><div class="list-title">Kiasi sahihi</div><div class="list-meta">Weka kiasi kinachopatikana sasa. Mfumo utazuia kuuza kupita kiasi.</div></div></div>
          <div class="list-row"><div><div class="list-title">Picha nzuri</div><div class="list-meta">Tumia picha inayoonyesha bidhaa vizuri. Max 1MB.</div></div></div>
          <div class="list-row"><div><div class="list-title">Uthibitisho</div><div class="list-meta">Bidhaa itaonekana sokoni baada ya kukaguliwa na kampuni.</div></div></div>
        </div></div>
        ${!demo ? '<div class="notice notice-info">Ikiwa jedwali la bidhaa/mipangilio ya Storage bado halijawekwa kikamilifu, bidhaa itaokolewa kama rasimu ya ndani (local) na utaona ujumbe wa mwongozo.</div>' : '<div class="notice notice-warn">Hali ya onyesho: bidhaa utakayoweka itaonekana kwenye kifaa hiki tu (local) kwa ajili ya maonyesho.</div>'}
      </div>
    </div>`;
}
async function renderBuyerRequests(role, ctx){
  const { demo } = ctx;
  const local = getLocalRequests();
  const rows = demo ? [...local, ...DEMO.requests] : local;
  return `
    <div class="dash-header"><div><p class="eyebrow">Maombi</p><h1>Maombi Yangu</h1><p>Weka ombi la bidhaa unayohitaji. Kampuni itaunganisha na wauzaji waliopo.</p></div></div>
    <div class="grid-2">
      <div class="panel"><div class="panel-header"><div><h2>Weka ombi jipya</h2></div></div><div class="panel-body">
        <form id="newRequestForm">
          <div class="form-group"><label for="rProduct">Bidhaa unayohitaji</label><input class="input" id="rProduct" name="product" required placeholder="Mf. Mahindi"></div>
          <div class="input-row">
            <div class="form-group"><label for="rQty">Kiasi</label><input class="input" id="rQty" name="quantity" type="number" min="1" required placeholder="Mf. 1000"></div>
            <div class="form-group"><label for="rUnit">Kipimo</label><select class="input" id="rUnit" name="unit">${UNITS.map(u=>`<option value="${u}">${u}</option>`).join('')}</select></div>
          </div>
          <div class="form-group"><label for="rPrice">Bei unayolenga (TSh, hiari)</label><input class="input" id="rPrice" name="price" type="number" min="0" placeholder="Mf. 850"></div>
          <div class="input-row">
            <div class="form-group"><label for="rRegion">Mkoa wa upokeaji</label><input class="input" id="rRegion" name="region" placeholder="Mf. Dar es Salaam"></div>
            <div class="form-group"><label for="rDistrict">Wilaya</label><input class="input" id="rDistrict" name="district" placeholder="Mf. Ilala"></div>
          </div>
          <div class="form-group"><label for="rNeeded">Tarehe unayohitaji</label><input class="input" id="rNeeded" name="needed" type="date"></div>
          <div id="newRequestMsg"></div>
          <button class="btn btn-primary" type="submit">Tuma ombi</button>
        </form>
      </div></div>
      <div class="panel"><div class="panel-header"><div><h2>Maombi yangu</h2><p>${rows.length} maombi</p></div></div><div class="panel-body">
        ${rows.length?rows.map(r=>`<div class="list-row"><div><div class="list-title">${escapeHtml(r.product)}</div><div class="list-meta">${formatNum(r.quantity)} ${escapeHtml(r.unit||'kg')} • ${escapeHtml([r.district,r.region].filter(Boolean).join(', ')||'Tanzania')}</div></div><span class="status-badge status-${escapeHtml(r.status||'pending')}">${r.status==='open'?'Wazi':r.status==='matching'?'Inalinganishwa':'Inasubiri'}</span></div>`).join(''):'<p class="list-meta">Bado hujaweka ombi.</p>'}
      </div></div>
    </div>`;
}
function getLocalRequests(){ try { return JSON.parse(localStorage.getItem('dm_my_requests')||'[]'); } catch { return []; } }
function saveLocalRequests(items){ localStorage.setItem('dm_my_requests', JSON.stringify(items)); }

async function renderAssignments(role, ctx){
  return renderTransport(role, ctx);
}
async function renderVehicle(role, ctx){
  return `
    <div class="dash-header"><div><p class="eyebrow">Chombo</p><h1>Taarifa za Chombo</h1><p>Weka taarifa za usafiri ili kupangwa kazi.</p></div></div>
    <div class="panel"><div class="panel-body">
      <form id="vehicleForm">
        <div class="input-row">
          <div class="form-group"><label for="vType">Aina ya chombo</label><select class="input" id="vType"><option>Lori</option><option>Pickup</option><option>Pikipiki</option><option>Gari ndogo</option><option>Nyingine</option></select></div>
          <div class="form-group"><label for="vPlate">Namba ya usajili</label><input class="input" id="vPlate" placeholder="Mf. T 123 ABC"></div>
        </div>
        <div class="input-row">
          <div class="form-group"><label for="vCapacity">Uwezo (kg/tani)</label><input class="input" id="vCapacity" placeholder="Mf. 5000 kg"></div>
          <div class="form-group"><label for="vArea">Maeneo ya kazi</label><input class="input" id="vArea" placeholder="Mf. Mbeya, Dar es Salaam"></div>
        </div>
        <div id="vehicleMsg"></div>
        <button class="btn btn-primary" type="submit">Hifadhi taarifa</button>
      </form>
    </div></div>`;
}
async function renderCarrierEarnings(role, ctx){
  const { demo } = ctx;
  const rows = demo ? demoOrders().map(o=>({id:o.id, route:o.region, amount:o.transportPay, status:o.payment, date:o.date})) : [];
  return `
    <div class="dash-header"><div><p class="eyebrow">Mapato</p><h1>Mapato ya Usafirishaji</h1><p>Fuatilia malipo ya kazi ulizokamilisha.</p></div></div>
    <div class="panel"><div class="panel-body no-pad">
      ${rows.length?`<div class="table-wrap"><table class="data-table"><thead><tr><th>Oda</th><th>Eneo</th><th>Kiasi</th><th>Hali ya malipo</th><th>Tarehe</th></tr></thead><tbody>
        ${rows.map(r=>`<tr><td>${escapeHtml(r.id)}</td><td>${escapeHtml(r.route)}</td><td>${formatTZS(r.amount)}</td><td><span class="status-badge status-${escapeHtml(r.status)}">${PAYMENT_STATUSES[r.status]||r.status}</span></td><td>${formatDate(r.date)}</td></tr>`).join('')}
      </tbody></table></div>`:`<div class="empty-state"><div class="empty-icon">💰</div><h3>Hakuna mapato bado</h3><p>Mapato yataonekana baada ya kukamilisha kazi za usafirishaji.</p></div>`}
    </div></div>`;
}

async function renderNotifications(role, ctx){
  const { demo } = ctx;
  const rows = demo ? demoNotifications() : [];
  return `
    <div class="dash-header"><div><p class="eyebrow">Arifa</p><h1>Arifa</h1><p>Taarifa muhimu kuhusu akaunti na shughuli zako.</p></div></div>
    <div class="panel"><div class="panel-body">
      ${rows.length?rows.map(n=>`<div class="list-row"><div><div class="list-title" style="${n.read?'font-weight:600;':''}">${escapeHtml(n.text)}</div><div class="list-meta">${escapeHtml(n.time)}</div></div>${!n.read?'<span class="pill pill-green">Mpya</span>':''}</div>`).join(''):'<div class="empty-state"><div class="empty-icon">🔔</div><h3>Hakuna arifa</h3><p>Arifa mpya zitaonekana hapa.</p></div>'}
    </div></div>`;
}

async function renderProfile(role, ctx){
  const p = store.profile || {};
  const user = store.user || {};
  return `
    <div class="dash-header"><div><p class="eyebrow">Wasifu</p><h1>Wasifu Wangu</h1><p>Taarifa za akaunti yako.</p></div></div>
    <div class="grid-2">
      <div class="panel"><div class="panel-header"><div><h2>Taarifa binafsi</h2></div></div><div class="panel-body">
        <form id="profileForm">
          <div class="form-group"><label for="profName">Jina</label><input class="input" id="profName" value="${escapeHtml(p.display_name||'')}" placeholder="Jina lako"></div>
          <div class="form-group"><label for="profPhone">Simu</label><input class="input" id="profPhone" value="${escapeHtml(p.phone||'')}" placeholder="+255..."></div>
          <div class="form-group"><label for="profRegion">Mkoa</label><input class="input" id="profRegion" value="${escapeHtml(p.region||'')}" placeholder="Mkoa"></div>
          <div id="profileMsg"></div>
          <button class="btn btn-primary" type="submit">Hifadhi wasifu</button>
        </form>
      </div></div>
      <div class="panel"><div class="panel-header"><div><h2>Akaunti</h2></div></div><div class="panel-body">
        <div class="list-row"><div><div class="list-title">Barua pepe</div><div class="list-meta">${escapeHtml(user.email||'-')}</div></div></div>
        <div class="list-row"><div><div class="list-title">Jukumu</div><div class="list-meta">${escapeHtml(ROLE_LABELS[role]||role)}</div></div></div>
        <div class="list-row"><div><div class="list-title">Hali</div><div class="list-meta">${store.user ? 'Imeingia' : 'Hali ya onyesho'}</div></div></div>
        <div class="notice notice-info" style="margin-top:14px;">Nyaraka za utambulisho (picha ya pasipoti, kitambulisho, usajili wa biashara) zinapaswa kupakiwa kwenye sehemu salama ya mfumo. Sehemu hii itahifadhi nyaraka kwenye Storage ya kibinafsi baada ya migration ya storage kuwezeshwa.</div>
      </div></div>
    </div>`;
}
function bindTabActions(tab, role, ctx){
  const { demo, route } = ctx;
  // jump buttons
  document.querySelectorAll('[data-tab-jump]').forEach(btn=>{
    btn.addEventListener('click', ()=>{
      const p = new URLSearchParams(route.params);
      p.set('tab', btn.dataset.tabJump);
      p.set('role', role);
      location.hash = '#/dashibodi?' + p.toString();
    });
  });

  // settings
  document.getElementById('settingsCommission')?.addEventListener('submit', (e)=>{
    e.preventDefault();
    const val = document.getElementById('commissionRate').value;
    localStorage.setItem('dm_commission', val);
    const msg = document.getElementById('settingsMsg');
    msg.textContent = 'Mipangilio imehifadhiwa kwenye kifaa hiki (mfano). Kuhifadhi DB kutatumika baada ya migration ya settings.';
    msg.style.color = 'var(--green-700)';
  });

  // member filter
  document.getElementById('memberFilter')?.addEventListener('change', (e)=>{
    const v = e.target.value;
    document.querySelectorAll('#membersTable tbody tr').forEach(tr=>{ tr.style.display = (v==='all'||tr.dataset.state===v)?'':'none'; });
  });
  document.getElementById('listingFilter')?.addEventListener('change', (e)=>{
    const v = e.target.value;
    document.querySelectorAll('#listingsTable tbody tr').forEach(tr=>{ tr.style.display = (v==='all'||tr.dataset.state===v)?'':'none'; });
  });

  // approvals (real only)
  document.querySelectorAll('[data-approve-member]').forEach(btn=>{
    btn.addEventListener('click', async ()=>{
      if(demo) return alertDemo();
      btn.disabled=true;
      const { error } = await supabase.rpc('dm_review_item', { p_entity:'membership', p_id: btn.dataset.approveMember, p_role: btn.dataset.role, p_expected:'pending', p_next:'approved', p_reason:null });
      if(error) { alert(error.message); btn.disabled=false; } else { ctx.render(); }
    });
  });
  document.querySelectorAll('[data-reject-member]').forEach(btn=>{
    btn.addEventListener('click', async ()=>{
      if(demo) return alertDemo();
      const uid = btn.dataset.rejectMember; const role = btn.dataset.role;
      const reason = document.getElementById(`reason-member-${uid}-${role}`)?.value?.trim() || window.prompt('Sababu ya kurudisha:');
      if(!reason) return;
      btn.disabled=true;
      const { error } = await supabase.rpc('dm_review_item', { p_entity:'membership', p_id: uid, p_role: role, p_expected:'pending', p_next:'returned', p_reason:reason });
      if(error) { alert(error.message); btn.disabled=false; } else { ctx.render(); }
    });
  });
  document.querySelectorAll('[data-approve-listing]').forEach(btn=>{
    btn.addEventListener('click', async ()=>{
      if(demo) return alertDemo();
      btn.disabled=true;
      const { error } = await supabase.rpc('dm_review_item', { p_entity:'listing', p_id: String(btn.dataset.approveListing), p_role:null, p_expected:'pending', p_next:'approved', p_reason:null });
      if(error) { alert(error.message); btn.disabled=false; } else { ctx.render(); }
    });
  });
  document.querySelectorAll('[data-return-listing]').forEach(btn=>{
    btn.addEventListener('click', async ()=>{
      if(demo) return alertDemo();
      const id = String(btn.dataset.returnListing);
      const reason = document.getElementById(`reason-listing-${id}`)?.value?.trim() || window.prompt('Sababu ya kurudisha:');
      if(!reason) return;
      btn.disabled=true;
      const { error } = await supabase.rpc('dm_review_item', { p_entity:'listing', p_id: id, p_role:null, p_expected:'pending', p_next:'returned', p_reason:reason });
      if(error) { alert(error.message); btn.disabled=false; } else { ctx.render(); }
    });
  });

  // admin-only CSV export (no private docs/contacts included)
  document.getElementById('exportRequestsCsv')?.addEventListener('click', ()=>{
    if(!isAdmin(activeRole())){ alert('Ruhusa ya admin inahitajika.'); return; }
    const cards = [...document.querySelectorAll('[data-request-card]')].filter(c=>c.style.display!=='none');
    const rows = cards.map(c=>{
      const id = c.querySelector('[data-open-thread]')?.dataset.openThread || '';
      const title = c.querySelector('.list-title')?.textContent?.trim() || '';
      const meta = c.querySelector('.list-meta')?.textContent?.trim() || '';
      const goods = c.querySelectorAll('.mini-value')[0]?.textContent?.trim() || '';
      const carrier = c.querySelectorAll('.mini-value')[1]?.textContent?.trim() || '';
      return [id, title, meta, goods, carrier];
    });
    const csv = ['﻿ID,Bidhaa/Maelezo,Maelezo ya ombi,Bidhaa (TZS),Usafiri (TZS)', ...rows.map(r=>r.map(v=>'"'+String(v).replace(/"/g,'""')+'"').join(','))].join(String.fromCharCode(10));
    const url=URL.createObjectURL(new Blob([csv],{type:'text/csv;charset=utf-8'}));
    const a=document.createElement('a'); a.href=url; a.download='darajamavuno-maombi.csv'; a.click(); URL.revokeObjectURL(url);
  });

  // request queue filter
  document.getElementById('reqStatusFilter')?.addEventListener('change', (e)=>{
    const v=e.target.value;
    document.querySelectorAll('[data-request-card]').forEach(card=>{
      const st=card.dataset.status;
      const show = v==='all' || (v==='active' ? ['reserved','collected','delivered'].includes(st) : st===v);
      card.style.display = show ? '' : 'none';
    });
  });

  // request step actions
  document.querySelectorAll('[data-request-step]').forEach(btn=>btn.addEventListener('click', async ()=>{
    if(btn.dataset.demoAction){ alert('Hali ya onyesho: hatua hii ingeendeshwa na RPC ya dm_request_step (inayolinda stock/hatua).'); return; }
    const id = btn.dataset.id; const action = btn.dataset.requestStep;
    let issue = null;
    if(action==='dispute') issue = document.getElementById(`issue-${id}`)?.value?.trim() || prompt('Eleza tatizo:');
    if(action==='accept') issue = btn.dataset.version || null;
    const { error } = await requestStep(id, action, issue);
    if(error) alert(error.message); else ctx.render();
  }));

  // company thread
  document.querySelectorAll('[data-open-thread]').forEach(btn=>btn.addEventListener('click', async ()=>{
    const id = btn.dataset.openThread;
    const box = document.getElementById(`thread-${id}`);
    if(!box) return;
    const open = box.style.display !== 'none';
    if(open){ box.style.display='none'; return; }
    box.style.display='block';
    await loadCompanyThread(id, box, demo, ctx, { fetchCompanyThreads, sendCompanyMessage, escapeHtml, formatDateTime });
  }));

  // match/allocation builder
  document.querySelectorAll('[data-match-request]').forEach(btn=>btn.addEventListener('click', async ()=>{
    const id = btn.dataset.matchRequest;
    const box = document.getElementById(`match-${id}`);
    if(!box) return;
    const open = box.style.display !== 'none';
    if(open){ box.style.display='none'; return; }
    box.style.display='block';
    if(demo){ box.innerHTML = renderMatchBuilderDemo(id, DEMO.requestMatches); wireMatchBuilderDemo(box); return; }
    box.innerHTML = '<div class="list-meta">Inapakia wauzaji wanaofaa...</div>';
    const { data, error } = await fetchRequestMatches(id);
    if(error){ box.innerHTML = `<div class="form-message error">${escapeHtml(error.message)}</div>`; return; }
    box.innerHTML = renderMatchBuilder(id, data||[]);
    wireMatchBuilder(box, id, ctx, { requestOffer });
  }));

  // new product
  const pCat = document.getElementById('pCategory');
  const pSub = document.getElementById('pSub');
  pCat?.addEventListener('change', ()=>{
    const cat = CATEGORIES.find(c=>c.id===pCat.value);
    pSub.innerHTML = `<option value="">Chagua aina</option>` + (cat?cat.subs.map(s=>`<option value="${escapeHtml(s)}">${escapeHtml(s)}</option>`).join(''):'');
  });
  document.getElementById('newProductForm')?.addEventListener('submit', async (e)=>{
    e.preventDefault();
    const msg = document.getElementById('newProductMsg');
    const fd = new FormData(e.target);
    const file = fd.get('image');
    if(file && file.size > 1024*1024){
      msg.innerHTML = '<div class="form-message error">Picha ni kubwa. Tafadhali tumia picha isiyozidi 1MB.</div>';
      return;
    }
    const item = {
      id: 'local-' + Date.now(),
      name: fd.get('sub') || 'Bidhaa',
      sub: fd.get('sub'),
      category: fd.get('category'),
      quantity: Number(fd.get('quantity')||0),
      unit: fd.get('unit') || 'kg',
      price: Number(fd.get('price')||0),
      region: fd.get('region') || '',
      district: fd.get('district') || '',
      ward: fd.get('ward') || '',
      harvest: fd.get('harvest') || '',
      desc: fd.get('desc') || '',
      state: 'pending',
      image: 'https://images.unsplash.com/photo-1574323347407-f5e1ad6d020b?auto=format&fit=crop&w=800&q=70',
      mine: true,
    };

    // If real + supabase ready, try to insert listing via existing RPC shape (limited)
    if(!demo && supabaseReady && store.user){
      try {
        // find or create product id not available; fallback to local + notice
        // Existing RPC requires product_id + ward_id (NBS). We keep local draft and show guidance.
      } catch(err) {}
    }
    const items = getLocalProducts();
    items.unshift(item);
    saveLocalProducts(items);
    msg.innerHTML = '<div class="form-message success">Bidhaa imehifadhiwa kama rasimu/ombi la ukaguzi. Katika mfumo kamili wa DB, itaonekana kwenye orodha ya admin baada ya kuwasilishwa kwenye jedwali la matangazo.</div>';
    e.target.reset();
  });

  // new request
  document.getElementById('newRequestForm')?.addEventListener('submit', (e)=>{
    e.preventDefault();
    const fd = new FormData(e.target);
    const items = getLocalRequests();
    items.unshift({ id:'lr-'+Date.now(), product: fd.get('product'), quantity:Number(fd.get('quantity')||0), unit:fd.get('unit'), price:fd.get('price'), region:fd.get('region'), district:fd.get('district'), needed: fd.get('needed'), status:'open', buyer:'Ombi langu' });
    saveLocalRequests(items);
    document.getElementById('newRequestMsg').innerHTML = '<div class="form-message success">Ombi limehifadhiwa. Katika toleo lililounganishwa na DB, ombi litaonekana kwa kampuni na wauzaji husika.</div>';
    e.target.reset();
    setTimeout(()=>ctx.render(), 500);
  });

  // profile
  document.getElementById('profileForm')?.addEventListener('submit', async (e)=>{
    e.preventDefault();
    const name = document.getElementById('profName').value.trim();
    const phone = document.getElementById('profPhone').value.trim();
    const region = document.getElementById('profRegion').value.trim();
    const msg = document.getElementById('profileMsg');
    if(!store.user || !supabaseReady){ msg.innerHTML = '<div class="form-message info">Hali ya onyesho: wasifu haujahifadhiwa kwenye DB.</div>'; return; }
    const { error } = await supabase.from('dm_profiles').upsert({ id: store.user.id, display_name: name, phone, region }, { onConflict:'id' });
    if(error) msg.innerHTML = `<div class="form-message error">${escapeHtml(error.message)}</div>`;
    else { msg.innerHTML = '<div class="form-message success">Wasifu umehifadhiwa.</div>'; await loadProfile(); }
  });

  // vehicle
  document.getElementById('vehicleForm')?.addEventListener('submit', (e)=>{
    e.preventDefault();
    localStorage.setItem('dm_vehicle', JSON.stringify({ type:val('vType'), plate:val('vPlate'), capacity:val('vCapacity'), area:val('vArea') }));
    document.getElementById('vehicleMsg').innerHTML = '<div class="form-message success">Taarifa za chombo zimehifadhiwa (local demo). Muunganisho wa DB utawezesha kuhifadhi rasmi.</div>';
  });
}

function val(id){ const el=document.getElementById(id); return el?el.value:''; }
function alertDemo(){ alert('Hii ni hali ya onyesho. Unganisha Supabase na ingia kama admin ili kufanya hatua halisi.'); }
