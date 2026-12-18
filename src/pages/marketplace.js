import { CATEGORIES, formatTZS, formatNum, escapeHtml } from '../lib/utils.js';
import { fetchMarketListings, fetchRegions } from '../lib/api.js';

function productCard(p){
  return `<article class="product-card">
    <a class="product-media" href="#/bidhaa?id=${encodeURIComponent(p.id)}">
      <img src="${escapeHtml(p.image)}" alt="${escapeHtml(p.name)}" loading="lazy">
      <span class="product-badge ${p.verified?'badge-verified':'badge-pending'}">${p.verified?'✓ Imethibitishwa':'Inakaguliwa'}</span>
    </a>
    <div class="product-body">
      <div class="product-meta">
        <span class="product-category">${escapeHtml(p.sub || p.category)}</span>
        <span class="product-region">${escapeHtml([p.district,p.region].filter(Boolean).join(', ') || 'Tanzania')}</span>
      </div>
      <h3 class="product-title"><a href="#/bidhaa?id=${encodeURIComponent(p.id)}" style="color:inherit">${escapeHtml(p.name)}</a></h3>
      <p class="product-desc">${escapeHtml(p.desc || 'Bidhaa iliyothibitishwa na DarajaMavuno.')}</p>
      <div class="product-footer">
        <div class="product-price">${formatTZS(p.price)}<small>kwa ${escapeHtml(p.unit||'kg')}</small></div>
        <div class="product-qty"><strong>${formatNum(p.quantity)} ${escapeHtml(p.unit||'kg')}</strong>Inapatikana</div>
      </div>
    </div>
  </article>`;
}

export async function renderMarketplace(route){
  const params = route.params;
  const filters = {
    q: params.get('q') || '',
    category: params.get('category') || '',
    sub: params.get('sub') || '',
    region: params.get('region') || '',
    minPrice: params.get('minPrice') || '',
    maxPrice: params.get('maxPrice') || '',
    minQty: params.get('minQty') || '',
    available: params.get('available') || '',
    verified: params.get('verified') || '',
    sort: params.get('sort') || 'newest',
  };
  const [listRes, regionsRes] = await Promise.all([fetchMarketListings(filters), fetchRegions()]);
  const items = listRes.data || [];
  const regions = (regionsRes.data || []).map(r=>r.name);
  const cat = CATEGORIES.find(c=>c.id===filters.category);
  const subOptions = cat ? cat.subs : CATEGORIES.flatMap(c=>c.subs);

  const html = `
  <section class="section" style="padding-top:32px;">
    <div class="container">
      <div class="breadcrumb"><a href="#/">Nyumbani</a><span class="sep">/</span><span>Soko</span></div>
      <div class="section-header row">
        <div>
          <p class="eyebrow">Soko la Bidhaa</p>
          <h1 class="section-title" style="margin-bottom:8px;">Tafuta mavuno kwa urahisi.</h1>
          <p class="section-lead">Vinjari bidhaa kutoka kwa wakulima na wafanyabiashara waliohakikiwa. Tumia vichujio kupata unachohitaji.</p>
        </div>
      </div>

      <div class="market-layout">
        <aside class="filters-panel" aria-label="Vichujio">
          <h3>Chuja Bidhaa</h3>
          <form id="filterForm">
            <div class="filter-group">
              <label for="f-q">Tafuta</label>
              <input class="input" id="f-q" name="q" type="search" placeholder="Mf. mahindi, Mbeya..." value="${escapeHtml(filters.q)}">
            </div>
            <div class="filter-group">
              <label for="f-category">Kundi</label>
              <select class="input" id="f-category" name="category">
                <option value="">Makundi yote</option>
                ${CATEGORIES.map(c=>`<option value="${c.id}" ${filters.category===c.id?'selected':''}>${c.icon} ${c.label}</option>`).join('')}
              </select>
            </div>
            <div class="filter-group">
              <label for="f-sub">Aina ya bidhaa</label>
              <select class="input" id="f-sub" name="sub">
                <option value="">Aina zote</option>
                ${subOptions.map(s=>`<option value="${escapeHtml(s)}" ${filters.sub===s?'selected':''}>${escapeHtml(s)}</option>`).join('')}
              </select>
            </div>
            <div class="filter-group">
              <label for="f-region">Mkoa</label>
              <select class="input" id="f-region" name="region">
                <option value="">Mikoa yote</option>
                ${regions.map(r=>`<option value="${escapeHtml(r)}" ${filters.region===r?'selected':''}>${escapeHtml(r)}</option>`).join('')}
              </select>
            </div>
            <div class="filter-group">
              <label>Bei (TSh / kg)</label>
              <div class="input-row">
                <input class="input" name="minPrice" type="number" min="0" placeholder="Chini" value="${escapeHtml(filters.minPrice)}">
                <input class="input" name="maxPrice" type="number" min="0" placeholder="Juu" value="${escapeHtml(filters.maxPrice)}">
              </div>
            </div>
            <div class="filter-group">
              <label for="f-minQty">Kiasi cha chini</label>
              <input class="input" id="f-minQty" name="minQty" type="number" min="0" placeholder="Mf. 100" value="${escapeHtml(filters.minQty)}">
            </div>
            <div class="filter-group">
              <label for="f-verified">Uthibitisho</label>
              <select class="input" id="f-verified" name="verified">
                <option value="">Zote</option>
                <option value="1" ${filters.verified==='1'?'selected':''}>Zilizothibitishwa tu</option>
              </select>
            </div>
            <input type="hidden" name="sort" id="f-sort-hidden" value="${escapeHtml(filters.sort)}">
            <div style="display:flex; gap:10px; margin-top:8px;">
              <button class="btn btn-primary btn-small" type="submit" style="flex:1;">Tafuta</button>
              <a class="btn btn-ghost btn-small" href="#/soko">Safisha</a>
            </div>
          </form>
        </aside>

        <div>
          <div class="results-bar">
            <p class="results-count">Bidhaa <strong>${items.length}</strong> zimepatikana ${listRes.demo?'<span class="pill pill-gold" style="margin-left:8px;">Data ya onyesho</span>':''}</p>
            <div class="market-toolbar">
              <label for="f-sort" style="font-size:0.84rem;color:var(--ink-muted);font-weight:600;">Panga:</label>
              <select class="input" id="f-sort" style="min-width:170px;">
                <option value="newest" ${filters.sort==='newest'?'selected':''}>Mpya kwanza</option>
                <option value="price_asc" ${filters.sort==='price_asc'?'selected':''}>Bei: Chini kwenda juu</option>
                <option value="price_desc" ${filters.sort==='price_desc'?'selected':''}>Bei: Juu kwenda chini</option>
                <option value="qty_desc" ${filters.sort==='qty_desc'?'selected':''}>Kiasi kikubwa</option>
              </select>
            </div>
          </div>

          ${listRes.error && !listRes.demo ? `
            <div class="card empty-state">
              <div class="empty-icon">⚠️</div>
              <h3>Imeshindikana kupakia soko</h3>
              <p>${escapeHtml(listRes.error.message || 'Hakuna muunganisho wa mfumo kwa sasa. Jaribu tena au washa hali ya onyesho.')}</p>
            </div>
          ` : items.length ? `
            <div class="grid-3" style="grid-template-columns:repeat(3,1fr);">
              ${items.map(productCard).join('')}
            </div>
          ` : `
            <div class="card empty-state">
              <div class="empty-icon">🌾</div>
              <h3>Hakuna bidhaa zilizopatikana</h3>
              <p>Jaribu kubadilisha vichujio au tafuta kwa jina tofauti. Unaweza pia kuangalia maombi ya wanunuzi.</p>
              <div style="margin-top:18px;"><a class="btn btn-outline btn-small" href="#/soko">Ondoa vichujio</a></div>
            </div>
          `}
        </div>
      </div>
    </div>
  </section>`;

  return { html, afterMount(){
    const form = document.getElementById('filterForm');
    form?.addEventListener('submit', (e)=>{
      e.preventDefault();
      const fd = new FormData(form);
      const p = new URLSearchParams();
      for(const [k,v] of fd.entries()){ if(String(v).trim()) p.set(k, String(v).trim()); }
      location.hash = '#/soko' + (p.toString() ? '?' + p.toString() : '');
    });
    document.getElementById('f-sort')?.addEventListener('change', (e)=>{
      document.getElementById('f-sort-hidden').value = e.target.value;
      form.requestSubmit();
    });
    // when category changes, reset sub
    document.getElementById('f-category')?.addEventListener('change', ()=>{
      document.getElementById('f-sub').value = '';
    });
  }};
}
