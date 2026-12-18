import { formatTZS, formatNum, escapeHtml, formatDate } from '../lib/utils.js';
import { fetchProductById } from '../lib/api.js';

export async function renderProduct(route){
  const id = route.params.get('id');
  const { data: p, error } = await fetchProductById(id);
  if(error || !p){
    return `<div class="container page-pad"><div class="card empty-state"><div class="empty-icon">🔎</div><h3>Bidhaa haikupatikana</h3><p>Bidhaa uliyochagua haipo au haijaidhinishwa. Rudi sokoni uangalie bidhaa nyingine.</p><div style="margin-top:18px;"><a class="btn btn-primary" href="#/soko">Rudi sokoni</a></div></div></div>`;
  }
  return `
  <section class="section" style="padding-top:32px;">
    <div class="container">
      <div class="breadcrumb">
        <a href="#/">Nyumbani</a><span class="sep">/</span>
        <a href="#/soko">Soko</a><span class="sep">/</span>
        <a href="#/soko?category=${encodeURIComponent(p.category)}">${escapeHtml(p.category)}</a><span class="sep">/</span>
        <span>${escapeHtml(p.name)}</span>
      </div>

      <div class="detail-layout">
        <div class="detail-media">
          <img src="${escapeHtml(p.image)}" alt="${escapeHtml(p.name)}">
        </div>
        <div class="detail-info">
          <span class="pill ${p.verified?'pill-green':'pill-gold'}">${p.verified?'✓ Bidhaa Iliyothibitishwa':'Inakaguliwa na kampuni'}</span>
          <h1 style="margin-top:14px;">${escapeHtml(p.name)}</h1>
          <p style="color:var(--ink-muted); font-size:0.95rem;">${escapeHtml(p.sub||p.category)} • ${escapeHtml([p.ward,p.district,p.region].filter(Boolean).join(', '))}</p>
          <div class="detail-price">${formatTZS(p.price)} <small>/ ${escapeHtml(p.unit||'kg')}</small></div>
          <p class="detail-desc">${escapeHtml(p.desc || 'Bidhaa hii imewekwa na muuzaji aliyeidhinishwa kupitia DarajaMavuno. Kwa usalama, mawasiliano na malipo yanaratibiwa na kampuni.')}</p>

          <div class="detail-meta-grid">
            <div class="meta-item"><span class="label">Kiasi kinachopatikana</span><span class="value">${formatNum(p.quantity)} ${escapeHtml(p.unit||'kg')}</span></div>
            <div class="meta-item"><span class="label">Eneo</span><span class="value">${escapeHtml([p.region,p.district].filter(Boolean).join(', ')||'Tanzania')}</span></div>
            <div class="meta-item"><span class="label">Muuzaji</span><span class="value">${escapeHtml(p.seller||'Muuzaji aliyeidhinishwa')}</span></div>
            <div class="meta-item"><span class="label">Upatikanaji</span><span class="value">${p.available?'Inapatikana sasa':'Haipatikani sasa'}</span></div>
          </div>

          <div class="notice notice-info">
            <strong>Unahitaji bidhaa hii?</strong> Wasiliana na timu ya DarajaMavuno kupitia ukurasa wa mawasiliano au fungua akaunti ya mnunuzi. Mawasiliano ya moja kwa moja ya muuzaji yanahifadhiwa kwa usalama.
          </div>

          <div class="detail-actions">
            <a class="btn btn-primary" href="#/mawasiliano?bidhaa=${encodeURIComponent(p.name)}&id=${encodeURIComponent(p.id)}">Omba Bidhaa Hii</a>
            <a class="btn btn-outline" href="#/jisajili?role=buyer">Jisajili kama Mnunuzi</a>
          </div>
        </div>
      </div>
    </div>
  </section>

  <section class="section section-alt">
    <div class="container">
      <div class="panel">
        <div class="panel-header"><div><h2>Jinsi ya kununua kwa usalama</h2><p>DarajaMavuno inasimamia mchakato wa oda kwa niaba ya pande zote.</p></div></div>
        <div class="panel-body">
          <div class="grid-3">
            <div class="step-card" style="padding:8px;"><div class="step-num">1</div><h3>Weka ombi</h3><p>Tuma ombi lako kupitia jukwaa au wasiliana na kampuni. Eleza kiasi na eneo la upokeaji.</p></div>
            <div class="step-card" style="padding:8px;"><div class="step-num">2</div><h3>Thibitisho na malipo</h3><p>Kampuni inathibitisha upatikanaji, bei na usafirishaji. Malipo yanathibitishwa kabla ya uwasilishaji.</p></div>
            <div class="step-card" style="padding:8px;"><div class="step-num">3</div><h3>Upokeaji</h3><p>Mzigo unasafirishwa hadi eneo lako. Oda inakamilika baada ya uthibitisho wa upokeaji.</p></div>
          </div>
        </div>
      </div>
    </div>
  </section>`;
}
