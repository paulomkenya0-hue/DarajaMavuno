import { createRouter } from './lib/router.js';
import { store, loadSession, signOut, activeRole } from './lib/store.js';
import { supabaseReady, getDemoMode, setDemoMode } from './lib/supabase.js';
import { renderHome } from './pages/home.js';
import { renderMarketplace } from './pages/marketplace.js';
import { renderProduct } from './pages/product.js';
import { renderRequests } from './pages/requests.js';
import { renderAuth } from './pages/auth.js';
import { renderDashboard } from './pages/dashboard.js';
import { renderStatic } from './pages/static.js';
import { initIcons } from './ui/icons.js';
import './styles.css';

const app = document.getElementById('app');

const ROUTES = {
  '/': renderHome,
  '/soko': renderMarketplace,
  '/bidhaa': renderProduct,
  '/maombi': renderRequests,
  '/ingia': renderAuth,
  '/jisajili': renderAuth,
  '/dashibodi': renderDashboard,
  '/kuhusu': () => renderStatic('about'),
  '/mawasiliano': () => renderStatic('contact'),
  '/maswali': () => renderStatic('faq'),
  '/jinsi-inavyofanya-kazi': () => renderStatic('how'),
};

function navLink(path, label, current){
  const active = current === path ? ' aria-current="page"' : '';
  return `<a href="#${path}"${active}>${label}</a>`;
}

function shell(content, route){
  const path = route?.path || '/';
  const logged = !!store.user;
  const role = activeRole();
  const dashLabel = logged ? 'Dashibodi' : 'Ingia';
  const dashPath = logged ? '/dashibodi' : '/ingia';
  const demo = getDemoMode();
  app.innerHTML = `
  <a class="skip-link" href="#main">Ruka kwenda maudhui</a>
  <header class="site-header">
    <div class="container nav-wrap">
      <a class="brand" href="#/" aria-label="DarajaMavuno nyumbani">
        <span class="brand-mark" aria-hidden="true">
          <svg width="28" height="28" viewBox="0 0 24 24" fill="none"><path d="M12 3v18M7 8c0-2.8 2.2-5 5-5s5 2.2 5 5c0 4-5 4-5 9" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/><path d="M7 14c1.5-1 3.2-1.5 5-1.5s3.5.5 5 1.5" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/></svg>
        </span>
        <span class="brand-name">Daraja<span class="brand-accent">Mavuno</span></span>
      </a>
      <button class="nav-toggle" id="navToggle" aria-expanded="false" aria-controls="mainNav" aria-label="Fungua menyu">
        <span></span><span></span><span></span>
      </button>
      <nav class="main-nav" id="mainNav" aria-label="Menyu kuu">
        ${navLink('/', 'Nyumbani', path)}
        ${navLink('/soko', 'Soko', path)}
        ${navLink('/maombi', 'Maombi ya Wanunuzi', path)}
        ${navLink('/jinsi-inavyofanya-kazi', 'Jinsi Inavyofanya Kazi', path)}
        ${navLink('/kuhusu', 'Kuhusu', path)}
        ${navLink('/mawasiliano', 'Mawasiliano', path)}
      </nav>
      <div class="nav-actions">
        <button class="demo-pill ${demo?'on':''}" id="demoToggle" title="Washa/Zima hali ya onyesho" aria-pressed="${demo}">
          <span class="demo-dot"></span>${demo?'Onyesho':'Onyesho'}
        </button>
        ${logged ? `<div class="user-chip" title="${store.profile?.display_name||store.user.email||''}">
            <span class="user-avatar">${(store.profile?.display_name||'U').slice(0,1).toUpperCase()}</span>
            <span class="user-name">${(store.profile?.display_name||'Akaunti').split(' ')[0]}</span>
          </div>` : ''}
        <a class="btn ${logged?'btn-primary':'btn-primary'} btn-small" href="#${dashPath}">${dashLabel}</a>
        ${logged ? '<button class="btn btn-ghost btn-small" id="logoutBtn">Toka</button>' : ''}
      </div>
    </div>
  </header>
  ${demo ? '<div class="demo-banner" role="status"><div class="container"><strong>Hali ya Onyesho:</strong> Unaona data za mfano kwa ajili ya uwasilishaji. Data hizi hazijahifadhiwa kwenye mfumo halisi. <button class="link-btn" id="demoOff">Zima onyesho</button></div></div>' : ''}
  <main id="main" class="main-content" tabindex="-1">
    ${content}
  </main>
  <footer class="site-footer">
    <div class="container footer-grid">
      <div class="footer-brand">
        <div class="brand brand-footer"><span class="brand-mark" aria-hidden="true"><svg width="28" height="28" viewBox="0 0 24 24" fill="none"><path d="M12 3v18M7 8c0-2.8 2.2-5 5-5s5 2.2 5 5c0 4-5 4-5 9" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/><path d="M7 14c1.5-1 3.2-1.5 5-1.5s3.5.5 5 1.5" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/></svg></span><span class="brand-name">Daraja<span class="brand-accent">Mavuno</span></span></div>
        <p>Soko la kidijitali linalowaunganisha wakulima, wafugaji, wavuvi, wanunuzi na wasafirishaji Tanzania. Kwa pamoja, tunajenga daraja la mavuno.</p>
        <p class="footer-note">🇹🇿 Imejengwa kwa ajili ya sekta ya kilimo Tanzania.</p>
      </div>
      <div>
        <h4>Jukwaa</h4>
        <ul>
          <li><a href="#/soko">Soko la Bidhaa</a></li>
          <li><a href="#/maombi">Maombi ya Wanunuzi</a></li>
          <li><a href="#/jinsi-inavyofanya-kazi">Jinsi Inavyofanya Kazi</a></li>
          <li><a href="#/jisajili">Jisajili</a></li>
        </ul>
      </div>
      <div>
        <h4>Kampuni</h4>
        <ul>
          <li><a href="#/kuhusu">Kuhusu Sisi</a></li>
          <li><a href="#/mawasiliano">Mawasiliano</a></li>
          <li><a href="#/maswali">Maswali Yanayoulizwa</a></li>
        </ul>
      </div>
      <div>
        <h4>Mawasiliano</h4>
        <ul class="footer-contact">
          <li>Dar es Salaam, Tanzania</li>
          <li>Barua pepe: info@darajamavuno.co.tz</li>
          <li>Simu: +255 700 000 000</li>
        </ul>
        <p class="footer-small">Mawasiliano ya biashara yanaratibiwa kupitia jukwaa kwa usalama wa pande zote.</p>
      </div>
    </div>
    <div class="container footer-bottom">
      <span>© ${new Date().getFullYear()} DarajaMavuno. Haki zote zimehifadhiwa.</span>
      <span class="footer-lang">Kiswahili • English (inayokuja)</span>
    </div>
  </footer>
  <div id="toast" class="toast" role="status" aria-live="polite" aria-atomic="true"></div>
  `;
  bindShellEvents();
}

function bindShellEvents(){
  const toggle = document.getElementById('navToggle');
  const nav = document.getElementById('mainNav');
  toggle?.addEventListener('click', ()=>{
    const open = nav.classList.toggle('open');
    toggle.setAttribute('aria-expanded', String(open));
  });
  nav?.querySelectorAll('a').forEach(a=>a.addEventListener('click', ()=>{ nav.classList.remove('open'); toggle?.setAttribute('aria-expanded','false'); }));
  document.getElementById('logoutBtn')?.addEventListener('click', async ()=>{ await signOut(); location.hash='#/'; render(); });
  document.getElementById('demoToggle')?.addEventListener('click', ()=>{ setDemoMode(!getDemoMode()); render(); showToast(getDemoMode()?'Hali ya onyesho imewashwa.':'Hali ya onyesho imezimwa.'); });
  document.getElementById('demoOff')?.addEventListener('click', ()=>{ setDemoMode(false); render(); });
}

export function showToast(msg, type='info'){
  const t = document.getElementById('toast');
  if(!t) return;
  t.textContent = msg;
  t.className = `toast show ${type}`;
  clearTimeout(t._timer);
  t._timer = setTimeout(()=>{ t.className='toast'; }, 3200);
}

export function setPageLoading(target){
  target.innerHTML = `<div class="container page-pad"><div class="skeleton-hero"></div><div class="skeleton-grid">${'<div class="skeleton-card"></div>'.repeat(4)}</div></div>`;
}

async function render(route){
  store.route = route;
  const path = route.path;
  const handler = ROUTES[path] || renderHome;
  // Render shell with a loading placeholder first for async pages
  shell('<div class="container page-pad"><div class="loading-state"><div class="spinner" aria-hidden="true"></div><p>Inapakia...</p></div></div>', route);
  try {
    const html = await handler(route, { showToast, render: () => render(store.route || router.parse()) });
    // handler may return html string or {html, afterMount}
    if(typeof html === 'string'){
      shell(html, route);
    } else if(html && typeof html.html === 'string'){
      shell(html.html, route);
      if(typeof html.afterMount === 'function') html.afterMount();
    }
  } catch (err) {
    console.error(err);
    shell(`<div class="container page-pad"><div class="error-state card"><h2>Kuna hitilafu</h2><p>${(err && err.message) ? err.message : 'Imeshindikana kupakia ukurasa.'}</p><a class="btn btn-primary" href="#/">Rudi nyumbani</a></div></div>`, route);
  }
  window.scrollTo({top:0, behavior:'instant'});
}

const router = createRouter(render);

async function start(){
  initIcons();
  await loadSession().catch(()=>{});
  // default demo mode on when no supabase configured, so the site is presentable
  if(!supabaseReady && localStorage.getItem('dm_demo') === null) setDemoMode(true);
  router.start();
}

start();
