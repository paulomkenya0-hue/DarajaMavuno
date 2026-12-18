export async function renderStatic(kind){
  const pages = {
    about: {
      title: 'Kuhusu DarajaMavuno',
      eyebrow: 'Kuhusu Sisi',
      lead: 'DarajaMavuno ni jukwaa la soko la kilimo lililojengwa kwa ajili ya Tanzania, likiwaunganisha wazalishaji, wanunuzi na wasafirishaji katika mfumo mmoja salama.',
      body: `
        <div class="grid-2" style="gap:32px; align-items:start;">
          <div>
            <div class="card card-pad" style="margin-bottom:24px;">
              <h2 style="color:var(--green-900); margin-bottom:12px; font-size:1.4rem;">Dhamira Yetu</h2>
              <p style="color:var(--ink-muted); line-height:1.85; margin-bottom:14px;">Kuwezesha wakulima, wafugaji na wavuvi wa Tanzania kufikia soko la uhakika, na kuwawezesha wanunuzi kupata bidhaa bora kwa bei ya uwazi na usafirishaji ulioratibiwa.</p>
              <p style="color:var(--ink-muted); line-height:1.85;">Tunaamini kuwa kilimo kinaweza kuwa na faida zaidi pale ambapo taarifa, uaminifu na uratibu vinakutana katika mfumo mmoja rahisi kutumia.</p>
            </div>
            <div class="card card-pad">
              <h2 style="color:var(--green-900); margin-bottom:12px; font-size:1.4rem;">Tunachofanya</h2>
              <ul style="display:grid; gap:12px; color:var(--ink-muted); line-height:1.75;">
                <li style="display:flex; gap:10px;"><span style="color:var(--green-700); font-weight:700;">✓</span><span>Kuunganisha wauzaji na wanunuzi wa mazao, mifugo, samaki na nyama.</span></li>
                <li style="display:flex; gap:10px;"><span style="color:var(--green-700); font-weight:700;">✓</span><span>Kuthibitisha akaunti na bidhaa kwa usalama wa biashara.</span></li>
                <li style="display:flex; gap:10px;"><span style="color:var(--green-700); font-weight:700;">✓</span><span>Kuratibu mawasiliano, oda, malipo na usafirishaji.</span></li>
                <li style="display:flex; gap:10px;"><span style="color:var(--green-700); font-weight:700;">✓</span><span>Kutoa takwimu za soko kwa ajili ya maamuzi bora.</span></li>
              </ul>
            </div>
          </div>
          <div>
            <div class="card" style="overflow:hidden; margin-bottom:24px;">
              <img src="https://images.unsplash.com/photo-1574323347407-f5e1ad6d020b?auto=format&fit=crop&w=1000&q=70" alt="Mazao ya kilimo" style="width:100%; aspect-ratio:4/3; object-fit:cover;">
            </div>
            <div class="notice notice-warn">
              <strong>Ujumbe kwa washirika:</strong> Mfumo huu unaendelea kuboreshwa. Kwa mawasilishaji rasmi kwa serikali, wawekezaji au washirika, tumia hali ya onyesho kuona mwonekano kamili wa jukwaa.
            </div>
          </div>
        </div>`
    },
    contact: {
      title: 'Mawasiliano',
      eyebrow: 'Wasiliana Nasi',
      lead: 'Tupo tayari kusikiliza. Wasiliana na timu ya DarajaMavuno kwa maswali, ushirikiano, au msaada wa kutumia jukwaa.',
      body: `
        <div class="grid-2" style="gap:32px; align-items:start;">
          <div class="card card-pad">
            <h2 style="color:var(--green-900); margin-bottom:18px; font-size:1.3rem;">Tuma ujumbe</h2>
            <form id="contactForm">
              <div class="input-row">
                <div class="form-group"><label for="cname">Jina kamili</label><input class="input" id="cname" name="name" required placeholder="Jina lako"></div>
                <div class="form-group"><label for="cphone">Namba ya simu</label><input class="input" id="cphone" name="phone" placeholder="+255..."></div>
              </div>
              <div class="form-group"><label for="cemail">Barua pepe (hiari)</label><input class="input" id="cemail" name="email" type="email" placeholder="jina@mfano.co.tz"></div>
              <div class="form-group"><label for="csubject">Mada</label>
                <select class="input" id="csubject" name="subject">
                  <option>Nataka kununua bidhaa</option>
                  <option>Nataka kuuza bidhaa</option>
                  <option>Usafirishaji</option>
                  <option>Ushirikiano / Uwekezaji</option>
                  <option>Msaada wa kiufundi</option>
                  <option>Nyingine</option>
                </select>
              </div>
              <div class="form-group"><label for="cmsg">Ujumbe</label><textarea class="input" id="cmsg" name="message" rows="5" required placeholder="Andika ujumbe wako hapa..."></textarea></div>
              <div id="contactMsg"></div>
              <button class="btn btn-primary" type="submit">Tuma Ujumbe</button>
            </form>
          </div>
          <div>
            <div class="card card-pad" style="margin-bottom:24px;">
              <h2 style="color:var(--green-900); margin-bottom:18px; font-size:1.3rem;">Taarifa za mawasiliano</h2>
              <div style="display:grid; gap:18px;">
                <div><div style="font-size:0.78rem; font-weight:700; text-transform:uppercase; letter-spacing:0.05em; color:var(--ink-light); margin-bottom:4px;">Ofisi</div><div style="color:var(--ink);">Dar es Salaam, Tanzania</div></div>
                <div><div style="font-size:0.78rem; font-weight:700; text-transform:uppercase; letter-spacing:0.05em; color:var(--ink-light); margin-bottom:4px;">Simu</div><div style="color:var(--ink);">+255 700 000 000</div></div>
                <div><div style="font-size:0.78rem; font-weight:700; text-transform:uppercase; letter-spacing:0.05em; color:var(--ink-light); margin-bottom:4px;">Barua pepe</div><div style="color:var(--ink);">info@darajamavuno.co.tz</div></div>
                <div><div style="font-size:0.78rem; font-weight:700; text-transform:uppercase; letter-spacing:0.05em; color:var(--ink-light); margin-bottom:4px;">Muda wa kazi</div><div style="color:var(--ink);">Jumatatu - Jumamosi, 08:00 - 17:00</div></div>
              </div>
            </div>
            <div class="notice notice-info">
              Kwa usalama wa biashara, DarajaMavuno inashauri mawasiliano na miamala kufanyika kupitia mfumo rasmi wa kampuni.
            </div>
          </div>
        </div>`
    },
    faq: {
      title: 'Maswali Yanayoulizwa',
      eyebrow: 'Maswali (FAQ)',
      lead: 'Majibu ya maswali ya kawaida kuhusu jinsi DarajaMavuno inavyofanya kazi.',
      body: `
        <div style="max-width:860px;">
          ${[
            ['DarajaMavuno ni nini?','DarajaMavuno ni jukwaa la soko la kilimo linalowaunganisha wakulima/wauzaji, wanunuzi na wasafirishaji Tanzania. Kampuni inasimamia uthibitisho na uratibu wa biashara.'],
            ['Je, nitahitaji kulipa kujisajili?','Usajili wa awali unaweza kufanyika bure. Ada ya huduma/kamisheni inaweza kutumika kwenye miamala kulingana na mpangilio wa kampuni.'],
            ['Ninawezaje kuuza bidhaa?','Jisajili kama Mkulima/Muuzaji, kamilisha taarifa zako, kisha weka bidhaa. Baada ya ukaguzi wa kampuni, bidhaa itaonekana sokoni.'],
            ['Ninawezaje kununua?','Unaweza kuvinjari soko bila akaunti. Ili kuomba au kuagiza bidhaa, jisajili kama mnunuzi au wasiliana na kampuni.'],
            ['Je, namba yangu ya simu itaonekana kwa wote?','Hapana. Mawasiliano binafsi yanahifadhiwa. Kampuni inaratibu mawasiliano ya biashara ili kulinda pande zote.'],
            ['Malipo yanafanywaje?','Malipo yanathibitishwa kupitia mchakato unaosimamiwa na kampuni. Mfumo utaonyesha hali ya malipo kwenye oda. Muunganisho wa malipo ya moja kwa moja utawezeshwa katika awamu ya uzinduzi (sandbox/rasmi).'],
            ['Je, bidhaa zinatoka mikoa gani?','Mfumo unalenga mikoa yote ya Tanzania. Wauzaji wanaweka eneo lao la mkoa, wilaya, kata na kijiji/mtaa.'],
            ['Nifanye nini kama nina tatizo?','Tumia ukurasa wa Mawasiliano au wasiliana na timu ya msaada ya DarajaMavuno.'],
          ].map(([q,a])=>`
            <details class="card" style="margin-bottom:12px; padding:0; overflow:hidden;">
              <summary style="padding:18px 22px; font-weight:700; color:var(--green-900); cursor:pointer; list-style:none; display:flex; justify-content:space-between; gap:16px; align-items:center;">
                <span>${q}</span><span aria-hidden="true" style="color:var(--green-700); font-size:1.2rem;">+</span>
              </summary>
              <div style="padding:0 22px 20px; color:var(--ink-muted); line-height:1.8;">${a}</div>
            </details>`).join('')}
        </div>`
    },
    how: {
      title: 'Jinsi Inavyofanya Kazi',
      eyebrow: 'Mwongozo',
      lead: 'Hatua rahisi za kutumia DarajaMavuno, kwa muuzaji, mnunuzi na msafirishaji.',
      body: `
        <div class="grid-3" style="margin-bottom:28px;">
          <div class="card card-pad">
            <span class="pill pill-green" style="margin-bottom:14px;">Kwa Muuzaji</span>
            <ol style="padding-left:18px; color:var(--ink-muted); line-height:1.9; display:grid; gap:8px;">
              <li>Jisajili kama mkulima/muuzaji.</li>
              <li>Kamilisha taarifa na eneo lako.</li>
              <li>Weka bidhaa, kiasi, bei na picha.</li>
              <li>Subiri uthibitisho wa kampuni.</li>
              <li>Pokea oda na malipo kupitia mfumo.</li>
            </ol>
          </div>
          <div class="card card-pad">
            <span class="pill pill-gold" style="margin-bottom:14px;">Kwa Mnunuzi</span>
            <ol style="padding-left:18px; color:var(--ink-muted); line-height:1.9; display:grid; gap:8px;">
              <li>Vinjari soko au weka ombi la bidhaa.</li>
              <li>Jisajili na kuthibitishwa.</li>
              <li>Kampuni inakuunganisha na wauzaji.</li>
              <li>Thibitisha oda na malipo.</li>
              <li>Pokea mzigo na thibitisha kupokea.</li>
            </ol>
          </div>
          <div class="card card-pad">
            <span class="pill pill-blue" style="margin-bottom:14px;">Kwa Msafirishaji</span>
            <ol style="padding-left:18px; color:var(--ink-muted); line-height:1.9; display:grid; gap:8px;">
              <li>Jisajili kama msafirishaji.</li>
              <li>Weka taarifa za chombo na uwezo.</li>
              <li>Pokea kazi za usafirishaji.</li>
              <li>Wasafirisha na weka uthibitisho.</li>
              <li>Pokea malipo ya usafiri.</li>
            </ol>
          </div>
        </div>
        <div class="cta-band" style="border-radius:var(--radius); padding:40px;">
          <div class="cta-inner">
            <div><h2 style="font-size:1.8rem;">Tayari kuanza?</h2><p>Fungua akaunti yako leo na ujiunge na mtandao wa DarajaMavuno.</p></div>
            <div class="cta-actions"><a class="btn btn-gold" href="#/jisajili">Jisajili</a><a class="btn btn-outline-white" href="#/soko">Angalia Soko</a></div>
          </div>
        </div>`
    }
  };
  const p = pages[kind] || pages.about;
  const html = `
  <section class="section" style="padding-top:32px;">
    <div class="container">
      <div class="breadcrumb"><a href="#/">Nyumbani</a><span class="sep">/</span><span>${p.title}</span></div>
      <div class="section-header">
        <p class="eyebrow">${p.eyebrow}</p>
        <h1 class="section-title">${p.title}</h1>
        <p class="section-lead">${p.lead}</p>
      </div>
      ${p.body}
    </div>
  </section>`;

  return { html, afterMount(){
    const form = document.getElementById('contactForm');
    form?.addEventListener('submit', (e)=>{
      e.preventDefault();
      const msg = document.getElementById('contactMsg');
      msg.innerHTML = '<div class="form-message success">Asante! Ujumbe wako umepokelewa kwenye muundo huu. Kwa uzinduzi rasmi, ujumbe utatumwa moja kwa moja kwa timu ya DarajaMavuno.</div>';
      form.reset();
    });
  }};
}
