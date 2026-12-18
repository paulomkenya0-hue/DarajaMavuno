import { DEMO } from '../data/demo.js';
import { CATEGORIES, formatTZS, formatNum, escapeHtml } from '../lib/utils.js';
import { demoStats } from '../lib/api.js';
import { getDemoMode } from '../lib/supabase.js';

function productCard(p){
  return `<article class="product-card">
    <a class="product-media" href="#/bidhaa?id=${encodeURIComponent(p.id)}">
      <img src="${escapeHtml(p.image)}" alt="${escapeHtml(p.name)}" loading="lazy">
      <span class="product-badge ${p.verified?'badge-verified':'badge-pending'}">${p.verified?'✓ Imethibitishwa':'Inakaguliwa'}</span>
    </a>
    <div class="product-body">
      <div class="product-meta">
        <span class="product-category">${escapeHtml(p.sub || p.category)}</span>
        <span class="product-region">${escapeHtml([p.district,p.region].filter(Boolean).join(', '))}</span>
      </div>
      <h3 class="product-title"><a href="#/bidhaa?id=${encodeURIComponent(p.id)}" style="color:inherit">${escapeHtml(p.name)}</a></h3>
      <p class="product-desc">${escapeHtml(p.desc || 'Bidhaa safi kutoka kwa muuzaji aliyeidhinishwa.')}</p>
      <div class="product-footer">
        <div class="product-price">${formatTZS(p.price)}<small>kwa ${escapeHtml(p.unit||'kg')}</small></div>
        <div class="product-qty"><strong>${formatNum(p.quantity)} ${escapeHtml(p.unit||'kg')}</strong>Inapatikana</div>
      </div>
    </div>
  </article>`;
}

export async function renderHome(){
  const stats = demoStats();
  const featured = DEMO.products.slice(0, 4);
  return `
  <section class="hero">
    <div class="hero-bg">
      <img src="https://images.unsplash.com/photo-1500937386664-56d1dfef3854?auto=format&fit=crop&w=1600&q=70" alt="" fetchpriority="high" decoding="async">
      <div class="hero-overlay"></div>
    </div>
    <div class="container">
      <div class="hero-content">
        <p class="eyebrow">Soko la Kilimo Tanzania</p>
        <h1>Tunajenga <span class="highlight">Daraja</span> Kati ya Mavuno na Soko.</h1>
        <p class="hero-lead">DarajaMavuno ni jukwaa la kuaminika linalowaunganisha wakulima, wafugaji, wavuvi, wanunuzi na wasafirishaji kote Tanzania. Tunafanya biashara ya kilimo kuwa salama, rahisi na yenye uwazi.</p>
        <div class="hero-actions">
          <a class="btn btn-gold" href="#/soko">Tazama Soko</a>
          <a class="btn btn-outline-white" href="#/jisajili">Jisajili Sasa</a>
        </div>
        <div class="hero-trust">
          <div class="hero-trust-item"><svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M9 12l2 2 4-5"/><circle cx="12" cy="12" r="8"/></svg><span>Wauzaji wanaothibitishwa</span></div>
          <div class="hero-trust-item"><svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M12 3l7 3v5c0 5-3 7.5-7 9-4-1.5-7-4-7-9V6l7-3z"/></svg><span>Malipo salama kupitia kampuni</span></div>
          <div class="hero-trust-item"><svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M3 7h11v8H3zM14 10h4l3 3v2h-7v-5z"/><circle cx="7.5" cy="17.5" r="1.5"/><circle cx="17.5" cy="17.5" r="1.5"/></svg><span>Usafirishaji unaoratibiwa</span></div>
        </div>
      </div>
    </div>
  </section>

  <div class="stats-strip">
    <div class="container">
      <div class="stats-grid">
        <div class="stat-item"><span class="stat-value">${formatNum(stats.farmers)}+</span><span class="stat-label">Wakulima & Wauzaji</span></div>
        <div class="stat-item"><span class="stat-value">${formatNum(stats.buyers)}+</span><span class="stat-label">Wanunuzi Waliojiunga</span></div>
        <div class="stat-item"><span class="stat-value">${formatNum(stats.completedOrders)}+</span><span class="stat-label">Oda Zilizokamilika</span></div>
        <div class="stat-item"><span class="stat-value gold">${formatNum(25)}</span><span class="stat-label">Mikoa Inayofikiwa</span></div>
      </div>
    </div>
  </div>

  <section class="section">
    <div class="container">
      <div class="section-header row">
        <div>
          <p class="eyebrow">Makundi ya Bidhaa</p>
          <h2 class="section-title">Kila zao lina soko lake.</h2>
          <p class="section-lead">Vinza mazao, mifugo, samaki na nyama kutoka kwa wauzaji waliohakikiwa kote Tanzania.</p>
        </div>
        <a class="link-arrow" href="#/soko">Tazama zote</a>
      </div>
      <div class="grid-4">
        ${CATEGORIES.map(c=>`
          <a class="category-card" href="#/soko?category=${encodeURIComponent(c.id)}">
            <div class="category-icon">${c.icon}</div>
            <h3>${c.label}</h3>
            <p>${c.subs.slice(0,3).join(', ')}${c.subs.length>3?' na zaidi':''}</p>
            <span class="category-count">${c.subs.length} aina</span>
          </a>`).join('')}
      </div>
    </div>
  </section>

  <section class="section section-alt">
    <div class="container">
      <div class="section-header row">
        <div>
          <p class="eyebrow">Bidhaa Zilizoidhinishwa</p>
          <h2 class="section-title">Mavuno yaliyopo sokoni sasa.</h2>
          <p class="section-lead">Bidhaa kutoka kwa wakulima na wafanyabiashara waliohakikiwa. Bei kwa Tsh.</p>
        </div>
        <a class="link-arrow" href="#/soko">Fungua soko lote</a>
      </div>
      <div class="grid-4">
        ${featured.map(productCard).join('')}
      </div>
    </div>
  </section>

  <section class="section">
    <div class="container">
      <div class="section-header center">
        <p class="eyebrow center">Jinsi Inavyofanya Kazi</p>
        <h2 class="section-title">Rahisi, salama, na yenye uwazi.</h2>
        <p class="section-lead">DarajaMavuno inaratibu hatua zote muhimu ili muuzaji, mnunuzi na msafirishaji wafanye biashara kwa amani.</p>
      </div>
      <div class="grid-4">
        <div class="card step-card">
          <div class="step-num">1</div>
          <h3>Jisajili & Thibitishwa</h3>
          <p>Fungua akaunti yako kama muuzaji, mnunuzi au msafirishaji. Kampuni inathibitisha taarifa zako.</p>
        </div>
        <div class="card step-card">
          <div class="step-num">2</div>
          <h3>Weka au Tafuta Bidhaa</h3>
          <p>Wakulima wanaweka bidhaa zao. Wanunuzi wanatafuta au kuweka maombi ya wanayohitaji.</p>
        </div>
        <div class="card step-card">
          <div class="step-num">3</div>
          <h3>Kampuni Inaratibu</h3>
          <p>DarajaMavuno inaunganisha pande, inathibitisha oda, na kuratibu malipo na usafirishaji.</p>
        </div>
        <div class="card step-card">
          <div class="step-num">4</div>
          <h3>Pokea kwa Usalama</h3>
          <p>Mzigo unasafirishwa hadi mnunuzi. Malipo yanakamilishwa kwa uwazi baada ya uthibitisho.</p>
        </div>
      </div>
    </div>
  </section>

  <section class="section section-alt">
    <div class="container">
      <div class="section-header center">
        <p class="eyebrow center">Kwa Nini DarajaMavuno</p>
        <h2 class="section-title">Imetengenezwa kwa muktadha wa Tanzania.</h2>
        <p class="section-lead">Tunaelewa changamoto za soko la kilimo na kujenga suluhisho linalofaa kwa wakulima na wafanyabiashara.</p>
      </div>
      <div class="grid-3">
        <div class="card feature-card">
          <div class="feature-icon"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M12 3l7 3v5c0 5-3 7.5-7 9-4-1.5-7-4-7-9V6l7-3z"/><path d="M9 12l2 2 4-5"/></svg></div>
          <h3>Uaminifu na Uthibitisho</h3>
          <p>Kila muuzaji na bidhaa hupitia ukaguzi wa kampuni kabla ya kuonekana sokoni. Hii inalinda wanunuzi na kuinua ubora.</p>
        </div>
        <div class="card feature-card">
          <div class="feature-icon"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M3 6h18M3 12h18M3 18h18"/><circle cx="8" cy="6" r="2" fill="currentColor" stroke="none"/><circle cx="16" cy="12" r="2" fill="currentColor" stroke="none"/><circle cx="10" cy="18" r="2" fill="currentColor" stroke="none"/></svg></div>
          <h3>Ulinganishaji wa Mahitaji</h3>
          <p>Mfumo unaunganisha ombi la mnunuzi na wakulima waliopo, hata kama mzigo unahitajika kutoka vyanzo zaidi ya kimoja.</p>
        </div>
        <div class="card feature-card">
          <div class="feature-icon"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M17 9V7a5 5 0 00-10 0v2"/><rect x="5" y="9" width="14" height="11" rx="2"/><circle cx="12" cy="15" r="1"/></svg></div>
          <h3>Mawasiliano Salama</h3>
          <p>Namba za simu binafsi hazionyeshwi hadharani. Mawasiliano ya biashara yanapitia kampuni kwa usalama wa pande zote.</p>
        </div>
      </div>
    </div>
  </section>

  <section class="cta-band">
    <div class="container cta-inner">
      <div>
        <p class="eyebrow" style="color:#c8e6d4">Anza Leo</p>
        <h2>Uko tayari kuuza au kununua?</h2>
        <p>Jiunge na DarajaMavuno na uwe sehemu ya soko la kilimo linalokua Tanzania. Usajili ni bure na mchakato ni rahisi.</p>
      </div>
      <div class="cta-actions">
        <a class="btn btn-gold" href="#/jisajili">Fungua Akaunti</a>
        <a class="btn btn-outline-white" href="#/mawasiliano">Wasiliana Nasi</a>
      </div>
    </div>
  </section>
  `;
}
