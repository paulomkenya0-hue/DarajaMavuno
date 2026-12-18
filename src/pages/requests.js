import { CATEGORIES, formatTZS, formatNum, escapeHtml } from '../lib/utils.js';
import { fetchRequests, fetchRegions } from '../lib/api.js';

export async function renderRequests(route){
  const params = route.params;
  const filters = { q: params.get('q')||'', category: params.get('category')||'', region: params.get('region')||'' };
  const [res, regionsRes] = await Promise.all([fetchRequests(filters), fetchRegions()]);
  const items = res.data || [];
  const regions = (regionsRes.data||[]).map(r=>r.name);

  const html = `
  <section class="section" style="padding-top:32px;">
    <div class="container">
      <div class="breadcrumb"><a href="#/">Nyumbani</a><span class="sep">/</span><span>Maombi ya Wanunuzi</span></div>
      <div class="section-header row">
        <div>
          <p class="eyebrow">Mahitaji ya Soko</p>
          <h1 class="section-title" style="margin-bottom:8px;">Maombi ya wanunuzi.</h1>
          <p class="section-lead">Angalia bidhaa zinazohitajika na wanunuzi. Wakulima wanaweza kutumia maombi haya kupanga mavuno na mauzo.</p>
        </div>
        <a class="btn btn-primary" href="#/jisajili?role=buyer">Weka Ombi</a>
      </div>

      <div class="card card-pad" style="margin-bottom:24px;">
        <form id="reqFilter" style="display:grid; grid-template-columns: 2fr 1fr 1fr auto; gap:14px; align-items:end;">
          <div class="form-group" style="margin:0;">
            <label for="rq">Tafuta ombi</label>
            <input class="input" id="rq" name="q" placeholder="Bidhaa au eneo..." value="${escapeHtml(filters.q)}">
          </div>
          <div class="form-group" style="margin:0;">
            <label for="rc">Kundi</label>
            <select class="input" id="rc" name="category">
              <option value="">Yote</option>
              ${CATEGORIES.map(c=>`<option value="${c.id}" ${filters.category===c.id?'selected':''}>${c.label}</option>`).join('')}
            </select>
          </div>
          <div class="form-group" style="margin:0;">
            <label for="rr">Mkoa</label>
            <select class="input" id="rr" name="region">
              <option value="">Mikoa yote</option>
              ${regions.map(r=>`<option value="${escapeHtml(r)}" ${filters.region===r?'selected':''}>${escapeHtml(r)}</option>`).join('')}
            </select>
          </div>
          <button class="btn btn-primary" type="submit">Chuja</button>
        </form>
      </div>

      ${res.missing ? `
        <div class="notice notice-warn" style="margin-bottom:20px;">
          <strong>Jedwali la maombi halijapatikana kwenye mfumo huu wa sasa.</strong> Mfumo unaonyesha muundo wa maombi; endesha SQL migration mpya kuwezesha kuhifadhi maombi halisi.
        </div>` : ''}

      <div class="panel">
        <div class="panel-header">
          <div><h2>Maombi yaliyopo</h2><p>Maombi ${items.length} ${res.demo?'<span class="pill pill-gold" style="margin-left:6px;">Data ya onyesho</span>':''}</p></div>
        </div>
        <div class="panel-body no-pad">
          ${items.length ? `
          <div class="table-wrap">
            <table class="data-table">
              <thead><tr>
                <th>Bidhaa</th><th>Kiasi</th><th>Bei inayolengwa</th><th>Eneo</th><th>Hali</th><th></th>
              </tr></thead>
              <tbody>
                ${items.map(r=>`
                  <tr>
                    <td>
                      <div class="list-title">${escapeHtml(r.product)}</div>
                      <div class="list-meta">${escapeHtml(r.buyer||'Mnunuzi aliyeidhinishwa')}</div>
                    </td>
                    <td>${formatNum(r.quantity)} ${escapeHtml(r.unit||'kg')}</td>
                    <td>${r.price ? formatTZS(r.price) : '-'}</td>
                    <td>${escapeHtml([r.district,r.region].filter(Boolean).join(', ')||'Tanzania')}</td>
                    <td><span class="status-badge status-${escapeHtml(r.status||'pending')}">${r.status==='open'?'Wazi':r.status==='matching'?'Inalinganishwa':escapeHtml(r.status)}</span></td>
                    <td><a class="btn btn-small btn-outline" href="#/mawasiliano?ombi=${encodeURIComponent(r.product)}">Nina Bidhaa</a></td>
                  </tr>`).join('')}
              </tbody>
            </table>
          </div>` : `
          <div class="empty-state">
            <div class="empty-icon">📋</div>
            <h3>Hakuna maombi kwa sasa</h3>
            <p>Maombi ya wanunuzi yataonekana hapa. Kama wewe ni mnunuzi, fungua akaunti uweke ombi lako.</p>
          </div>`}
        </div>
      </div>
    </div>
  </section>`;

  return { html, afterMount(){
    document.getElementById('reqFilter')?.addEventListener('submit', (e)=>{
      e.preventDefault();
      const fd = new FormData(e.target);
      const p = new URLSearchParams();
      for(const [k,v] of fd.entries()) if(String(v).trim()) p.set(k,String(v).trim());
      location.hash = '#/maombi' + (p.toString()?'?'+p.toString():'');
    });
  }};
}
