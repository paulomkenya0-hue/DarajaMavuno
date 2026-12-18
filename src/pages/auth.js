import { supabase, supabaseReady } from '../lib/supabase.js';
import { loadSession } from '../lib/store.js';
import { escapeHtml } from '../lib/utils.js';
import { bindRegistrationLocation } from '../lib/registration-location.js';

export async function renderAuth(route, ctx){
  const mode = route.path === '/jisajili' ? 'register' : 'login';
  const presetRole = route.params.get('role') || 'seller';

  const html = `
  <div class="auth-wrap">
    <div class="auth-side">
      <p class="eyebrow" style="color:#d7ebc2;">DarajaMavuno</p>
      <h2>Soko la kilimo linalokuunganisha na fursa.</h2>
      <p>Jiunge na mtandao wa wauzaji, wanunuzi na wasafirishaji wanaoaminika Tanzania. Biashara salama, bei wazi, uratibu wa kitaalamu.</p>
      <div class="auth-side-points">
        <div class="auth-side-point"><span class="check">✓</span><span>Wauzaji na bidhaa zinathibitishwa</span></div>
        <div class="auth-side-point"><span class="check">✓</span><span>Malipo na usafirishaji vinasimamiwa</span></div>
        <div class="auth-side-point"><span class="check">✓</span><span>Fikia wanunuzi kutoka mikoa mbalimbali</span></div>
        <div class="auth-side-point"><span class="check">✓</span><span>Taarifa zako binafsi zinalindwa</span></div>
      </div>
    </div>
    <div class="auth-main">
      <div class="auth-card">
        <div class="auth-tabs">
          <a class="auth-tab ${mode==='login'?'active':''}" href="#/ingia">Ingia</a>
          <a class="auth-tab ${mode==='register'?'active':''}" href="#/jisajili">Jisajili</a>
        </div>

        ${mode==='login' ? `
          <h1>Karibu tena</h1>
          <p class="auth-lead">Ingia kwenye akaunti yako ili kuendelea na DarajaMavuno.</p>
          <div id="authMsg"></div>
          <form id="loginForm" novalidate>
            <div class="form-group">
              <label for="loginEmail">Barua pepe</label>
              <input class="input" id="loginEmail" name="email" type="email" autocomplete="username" required placeholder="jina@mfano.co.tz">
            </div>
            <div class="form-group">
              <label for="loginPassword">Nenosiri</label>
              <input class="input" id="loginPassword" name="password" type="password" autocomplete="current-password" required placeholder="Nenosiri lako">
            </div>
            <button class="btn btn-primary btn-block" type="submit" id="loginBtn">Ingia</button>
          </form>
          <p class="auth-footer">Huna akaunti? <a href="#/jisajili">Jisajili hapa</a></p>
        ` : `
          <h1>Fungua akaunti</h1>
          <p class="auth-lead">Jaza taarifa chache kuanza. Akaunti yako itathibitishwa na kampuni.</p>
          <div id="authMsg"></div>
          <form id="registerForm">
            <div class="form-group">
              <label for="regName">Jina kamili / Jina la biashara</label>
              <input class="input" id="regName" name="name" required maxlength="100" placeholder="Mf. Asha Juma / Asha Agro">
            </div>
            <div class="form-group">
              <label for="regEmail">Barua pepe</label>
              <input class="input" id="regEmail" name="email" type="email" autocomplete="email" required placeholder="jina@mfano.co.tz">
            </div>
            <div class="form-group">
              <label for="regPhone">Namba ya simu</label>
              <input class="input" id="regPhone" name="phone" type="tel" autocomplete="tel" maxlength="30" placeholder="+255 7XX XXX XXX">
              <span class="form-hint">Itatumika na kampuni kwa uratibu. Haitaonyeshwa hadharani.</span>
            </div>
            <div class="form-group">
              <label for="regRole">Aina ya akaunti</label>
              <select class="input" id="regRole" name="role" required>
                <option value="seller" ${presetRole==='seller'?'selected':''}>Mkulima / Muuzaji</option>
                <option value="buyer" ${presetRole==='buyer'?'selected':''}>Mnunuzi</option>
                <option value="carrier" ${presetRole==='carrier'?'selected':''}>Msafirishaji</option>
              </select>
            </div>
            <div class="form-group">
              <label for="regRegion">Mkoa</label>
              <select class="input" id="regRegion" name="region" required></select>
            </div>
            <div class="form-group">
              <label for="regDistrict">Wilaya</label>
              <select class="input" id="regDistrict" name="district" required></select>
            </div>
            <div class="form-group">
              <label for="regCouncil">Halmashauri</label>
              <select class="input" id="regCouncil" name="council" required></select>
            </div>
            <div class="form-group">
              <label for="regWard">Kata / Shehia</label>
              <select class="input" id="regWard" name="ward" required></select>
            </div>
            <div class="form-group">
              <label for="regVillage">Kijiji / Mtaa</label>
              <input class="input" id="regVillage" name="village" required maxlength="100" placeholder="Andika jina la kijiji au mtaa">
            </div>
            <div class="form-group">
              <label for="regPassword">Nenosiri</label>
              <input class="input" id="regPassword" name="password" type="password" autocomplete="new-password" required minlength="8" placeholder="Angalau herufi 8">
            </div>
            <div class="form-group">
              <label for="regPassword2">Thibitisha nenosiri</label>
              <input class="input" id="regPassword2" name="password2" type="password" autocomplete="new-password" required placeholder="Rudia nenosiri">
            </div>
            <button class="btn btn-primary btn-block" type="submit" id="regBtn">Jisajili</button>
          </form>
          <p class="auth-footer">Una akaunti tayari? <a href="#/ingia">Ingia hapa</a></p>
        `}
        ${!supabaseReady ? `<div class="notice notice-warn" style="margin-top:18px;"><strong>Mfumo haujaunganishwa.</strong> Weka <code>VITE_SUPABASE_URL</code> na <code>VITE_SUPABASE_PUBLISHABLE_KEY</code> kwenye <code>.env.local</code> ili kuwezesha usajili/kuingia halisi.</div>` : ''}
      </div>
    </div>
  </div>`;

  return { html, afterMount(){
    const msg = document.getElementById('authMsg');
    const showMsg = (text, type='error') => { msg.innerHTML = `<div class="form-message ${type}">${escapeHtml(text)}</div>`; };

    document.getElementById('loginForm')?.addEventListener('submit', async (e)=>{
      e.preventDefault();
      if(!supabaseReady) return showMsg('Mfumo wa Supabase haujaunganishwa. Angalia .env.local.');
      const btn = document.getElementById('loginBtn');
      btn.disabled = true; btn.textContent = 'Inaingia...';
      const email = document.getElementById('loginEmail').value.trim();
      const password = document.getElementById('loginPassword').value;
      const { error } = await supabase.auth.signInWithPassword({ email, password });
      if(error){ showMsg(mapAuthError(error.message)); btn.disabled=false; btn.textContent='Ingia'; return; }
      await loadSession();
      location.hash = '#/dashibodi';
    });

    const registerForm = document.getElementById('registerForm');
    if (!registerForm) return;
    const readLocation = bindRegistrationLocation(registerForm);

    registerForm.addEventListener('submit', async (e)=>{
      e.preventDefault();
      if(!supabaseReady) return showMsg('Mfumo wa Supabase haujaunganishwa. Angalia .env.local.');
      const name = document.getElementById('regName').value.trim();
      const email = document.getElementById('regEmail').value.trim();
      const phone = document.getElementById('regPhone').value.trim();
      const role = document.getElementById('regRole').value;
      const password = document.getElementById('regPassword').value;
      const password2 = document.getElementById('regPassword2').value;
      const registrationLocation = readLocation();
      if (!name) return showMsg('Andika jina lako au jina la biashara.');
      if (Object.values(registrationLocation).some(value => !value)) {
        return showMsg('Jaza taarifa zote za eneo lako.');
      }
      if(password.length < 8) return showMsg('Nenosiri lazima liwe na angalau herufi 8.');
      if(password !== password2) return showMsg('Nenosiri hazifanani.');
      const btn = document.getElementById('regBtn');
      btn.disabled = true; btn.textContent = 'Inasajili...';

      const { data, error } = await supabase.auth.signUp({
        email, password,
        options: { data: { display_name: name, phone, requested_role: role, registration_location: registrationLocation } }
      });
      if(error){ showMsg(mapAuthError(error.message)); btn.disabled=false; btn.textContent='Jisajili'; return; }

      if(data?.session){
        await loadSession();
        location.hash = '#/dashibodi';
        return;
      }

      // Email confirmation flow
      showMsg('Akaunti imetengenezwa. Tafadhali thibitisha barua pepe yako kisha ingia.', 'success');
      btn.disabled=false; btn.textContent='Jisajili';
    });
  }};
}

function mapAuthError(message=''){
  const m = message.toLowerCase();
  if(m.includes('invalid login credentials')) return 'Barua pepe au nenosiri si sahihi.';
  if(m.includes('email not confirmed')) return 'Barua pepe haijathibitishwa. Tafadhali angalia barua pepe yako.';
  if(m.includes('user already registered')) return 'Akaunti yenye barua pepe hii tayari ipo. Jaribu kuingia.';
  if(m.includes('password')) return 'Nenosiri halikidhi masharti. Tumia angalau herufi 8.';
  if(m.includes('network') || m.includes('fetch')) return 'Imeshindikana kuwasiliana na mfumo. Angalia intaneti yako.';
  return 'Imeshindikana. ' + message;
}
