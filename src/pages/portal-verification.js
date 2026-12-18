import { supabase } from '../lib/supabase.js';
import { store } from '../lib/store.js';
import { escapeHtml, formatTZS } from '../lib/utils.js';

const documents = {
  passport: 'Picha ya pasipoti',
  business: 'Leseni au nyaraka za biashara',
  nida: 'Kitambulisho cha NIDA',
  license: 'Leseni ya udereva',
};
const bucket = () => supabase.storage.from('dm-verification');
const requiredDocs = role => Object.keys(documents).filter(key => key !== 'license' || role === 'carrier');

export async function renderDocuments(role, demo) {
  const membership = store.memberships.find(item => item.role === role);
  const editable = demo || ['pending', 'returned'].includes(membership?.state);
  const folder = store.user?.id + '/' + role;
  const { data, error } = demo ? {} : await bucket().list(folder);
  const uploaded = new Set((data || []).map(file => file.name));
  return `<div class="dash-header"><div><h1>Nyaraka za uthibitisho</h1>
    <p>Pakia nyaraka zako ili kampuni ihakiki akaunti yako.</p></div></div>
    <div class="panel"><div class="panel-body">
    <p class="notice notice-info">${demo ? 'Tumia faili ya mfano. Faili inabaki kwenye kifaa chako.' : 'Nyaraka ni za faragha. Zinapatikana kwako na kwa admin aliyeidhinishwa.'}</p>
    ${error ? `<p class="notice notice-warn">${escapeHtml(error.message)}</p>` : ''}
    ${requiredDocs(role).map(key => `<form data-document="${key}" class="form-group">
      <label for="kyc-${key}">${documents[key]}</label>
      <p class="form-hint">${uploaded.has(key) ? 'Imepakiwa' : 'Inahitajika'} · Hadi MB 5</p>
      ${editable ? `<input class="input" type="file" name="document" id="kyc-${key}" required
        accept="image/jpeg,image/png${key === 'passport' ? '' : ',application/pdf'}">
        <button class="btn btn-primary btn-small" type="submit">Pakia</button>` : ''}
      <p role="status"></p></form>`).join('')}
    </div></div>`;
}

export function documentReviewButtons(uid, role) {
  if (!['buyer', 'seller', 'carrier'].includes(role)) return '';
  return requiredDocs(role).map(key =>
    `<button type="button" class="btn btn-small btn-outline" data-open-document="${escapeHtml(uid + '/' + role + '/' + key)}">${documents[key]}</button>`
  ).join(' ');
}

const demoKey = 'dm_demo_payment_example';
function demoPayment() {
  const recorded = JSON.parse(localStorage.getItem(demoKey) || 'null');
  return { id: 'demo-mahindi', product: 'Mahindi', status: 'reserved',
    goods: 1000000, carrier: 100000, rate: 500, fee: 50000, ...recorded };
}

export async function renderPayments(role, demo) {
  const admin = role === 'admin' || role === 'company_admin';
  const example = demo ? demoPayment() : null;
  const dataForDemo = example && (role === 'buyer' || (admin && example.reference) || example.paid) ? [example] : [];
  const { data, error } = demo ? { data: dataForDemo } : await supabase.rpc('dm_payment_board');
  const rows = data || [];
  const companyTotal = rows.reduce((total, row) => total + (row.paid ? Number(row.fee) : 0), 0);
  return `<div class="dash-header"><div><h1>Malipo ya oda</h1><p>${demo ? 'Takwimu za mfano kwa ajili ya uwasilishaji.' :
    'Mnunuzi anawasilisha rejea ya malipo. Kampuni inahakiki kabla ya kuidhinisha.'}</p></div></div>
    ${admin ? `<p class="notice notice-info">Jumla ya kamisheni iliyoidhinishwa ${formatTZS(companyTotal)}</p>` : ''}
    ${error ? `<p class="notice notice-warn">${escapeHtml(error.message)}</p>` : ''}
    ${rows.length ? rows.map(row => `<div class="panel"><div class="panel-body">
      <h2>${escapeHtml(row.product)}</h2><p>Oda ${escapeHtml(row.id)}</p>
      <p><strong>${row.paid ? 'Malipo yameidhinishwa' : row.reference ? 'Inasubiri uhakiki wa kampuni' : 'Rejea ya malipo inahitajika'}</strong></p>
      ${(admin || role === 'buyer') && row.goods != null ? `<dl>
        <dt>Thamani ya bidhaa</dt><dd>${formatTZS(row.goods)}</dd>
        <dt>Usafiri</dt><dd>${formatTZS(row.carrier)}</dd>
        <dt>Jumla anayolipa mnunuzi</dt><dd>${formatTZS(Number(row.goods) + Number(row.carrier))}</dd>
        <dt>Kamisheni ya kampuni (${Number(row.rate) / 100}% ya bidhaa)</dt><dd>${formatTZS(row.fee)}</dd>
        <dt>Salio la wauzaji baada ya kamisheni</dt><dd>${formatTZS(Number(row.goods) - Number(row.fee))}</dd>
      </dl>` : ''}
      ${(admin || role === 'buyer') && row.reference ? `<p>Rejea <strong>${escapeHtml(row.reference)}</strong></p>` : ''}
      ${role === 'buyer' && !row.reference && row.status === 'reserved' ? `<form data-report-payment="${escapeHtml(row.id)}">
        <label for="pay-${escapeHtml(row.id)}">Rejea ya muamala</label>
        <input class="input" id="pay-${escapeHtml(row.id)}" name="reference" required minlength="3" maxlength="100" ${demo ? 'value="DEMO-001"' : ''}>
        <button class="btn btn-primary" type="submit">Wasilisha kwa kampuni</button><p role="status"></p></form>` : ''}
      ${admin && row.reference && !row.paid && row.status === 'reserved' ? `<form data-approve-payment="${escapeHtml(row.id)}">
        <button class="btn btn-primary" type="submit">Idhinisha baada ya kuhakiki</button><p role="status"></p></form>` : ''}
    </div></div>`).join('') : '<div class="panel"><div class="panel-body">Hakuna malipo ya kuonyesha kwa sasa.</div></div>'}
    ${demo && admin && example.paid ? '<button class="btn btn-outline" type="button" id="resetPaymentDemo">Anza onyesho upya</button>' : ''}`;
}

export function bindVerification(demo, role, render) {
  document.querySelectorAll('[data-document], [data-report-payment], [data-approve-payment]').forEach(form => {
    form.addEventListener('submit', async event => {
      event.preventDefault();
      const button = form.querySelector('button');
      const status = form.querySelector('[role=status]');
      button.disabled = true;
      try {
        if (form.dataset.document) {
          const key = form.dataset.document;
          const file = form.elements.document.files[0];
          const types = ['image/jpeg', 'image/png', ...(key === 'passport' ? [] : ['application/pdf'])];
          if (!file || !types.includes(file.type) || file.size > 5000000) {
            throw new Error('Chagua faili la aina inayoruhusiwa lenye ukubwa wa hadi MB 5.');
          }
          if (demo) {
            status.textContent = 'Faili ya mfano imechaguliwa.';
            return;
          }
          const { error } = await bucket().upload(store.user.id + '/' + role + '/' + key, file, { upsert: true });
          if (error) throw error;
        } else if (form.dataset.reportPayment) {
          const reference = form.elements.reference.value.trim();
          if (reference.length < 3) throw new Error('Andika rejea yenye angalau herufi tatu.');
          if (demo) localStorage.setItem(demoKey, JSON.stringify({ reference, paid: false }));
          else {
            const { error } = await supabase.rpc('dm_report_payment', { p_id: form.dataset.reportPayment, p_reference: reference });
            if (error) throw error;
          }
        } else if (demo) {
          localStorage.setItem(demoKey, JSON.stringify({ reference: demoPayment().reference, paid: true }));
        } else {
          const { error } = await supabase.rpc('dm_approve_payment', { p_id: form.dataset.approvePayment });
          if (error) throw error;
        }
        render();
      } catch (error) {
        status.textContent = error.message;
      } finally {
        button.disabled = false;
      }
    });
  });

  document.getElementById('resetPaymentDemo')?.addEventListener('click', () => {
    localStorage.removeItem(demoKey);
    render();
  });

  document.querySelectorAll('[data-open-document]').forEach(button => {
    button.addEventListener('click', async () => {
      button.disabled = true;
      try {
        const { data, error } = await bucket().download(button.dataset.openDocument);
        if (error) throw error;
        const url = URL.createObjectURL(data);
        const link = document.createElement('a');
        link.href = url;
        link.download = button.dataset.openDocument.split('/').pop() + ({'application/pdf': '.pdf', 'image/png': '.png', 'image/jpeg': '.jpg'}[data.type] || '');
        link.click();
        setTimeout(() => URL.revokeObjectURL(url), 30000);
      } catch (error) {
        alert('Faili halijapatikana: ' + error.message);
      } finally {
        button.disabled = false;
      }
    });
  });
}

export function renderAdminMfa(render) {
  return {
    html: `<div class="container page-pad"><div class="panel"><div class="panel-body">
      <h1>Uthibitisho wa msimamizi</h1>
      <p>Tumia msimbo wa tarakimu sita kutoka kwenye programu yako ya Authenticator.</p>
      <form id="adminMfaForm">
        <div id="adminMfaSetup" class="form-group"></div>
        <div class="form-group"><label for="adminMfaCode">Msimbo wa Authenticator</label>
          <input id="adminMfaCode" class="input" name="code" inputmode="numeric" autocomplete="one-time-code" pattern="[0-9]{6}" required></div>
        <button class="btn btn-primary" type="submit" disabled>Thibitisha</button>
        <p role="status"></p>
      </form></div></div></div>`,
    async afterMount() {
      const form = document.getElementById('adminMfaForm');
      const button = form.querySelector('button');
      const status = form.querySelector('[role=status]');
      try {
        const { data, error } = await supabase.auth.mfa.listFactors();
        if (error) throw error;
        let factor = data.totp[0]?.id;
        if (!factor) {
          const previous = data.all.find(item => item.factor_type === 'totp' && item.status === 'unverified');
          if (previous) {
            const { error } = await supabase.auth.mfa.unenroll({ factorId: previous.id });
            if (error) throw error;
          }
          const { data: enrollment, error } = await supabase.auth.mfa.enroll({ factorType: 'totp' });
          if (error) throw error;
          factor = enrollment.id;
          const setup = form.querySelector('#adminMfaSetup');
          const instructions = document.createElement('p');
          instructions.textContent = 'Ongeza akaunti hii kwenye Authenticator kwa kutumia ufunguo huu, kisha andika msimbo wake.';
          const secret = document.createElement('code');
          secret.textContent = enrollment.totp.secret;
          setup.append(instructions, secret);
        }
        form.addEventListener('submit', async event => {
          event.preventDefault();
          button.disabled = true;
          const { error } = await supabase.auth.mfa.challengeAndVerify({ factorId: factor, code: form.elements.code.value });
          if (error) {
            status.textContent = 'Msimbo haujakubaliwa. Jaribu msimbo mpya.';
            button.disabled = false;
          } else render();
        });
        button.disabled = false;
      } catch (error) {
        status.textContent = error.message;
      }
    },
  };
}
