import { supabase, supabaseReady, getDemoMode } from './supabase.js';
import { DEMO } from '../data/demo.js';
import { CATEGORIES } from './utils.js';

export function useDemo(){ return getDemoMode() || !supabaseReady; }

export async function fetchMarketListings(filters={}){
  if(useDemo()){
    let items = DEMO.products.map(p=>({...p}));
    if(filters.q){ const q=filters.q.toLowerCase(); items = items.filter(p=>[p.name,p.sub,p.region,p.district,p.seller,p.desc].join(' ').toLowerCase().includes(q)); }
    if(filters.category) items = items.filter(p=>p.category===filters.category);
    if(filters.sub) items = items.filter(p=>p.sub===filters.sub);
    if(filters.region) items = items.filter(p=>p.region===filters.region);
    if(filters.district) items = items.filter(p=>p.district===filters.district);
    if(filters.minPrice) items = items.filter(p=>Number(p.price)>=Number(filters.minPrice));
    if(filters.maxPrice) items = items.filter(p=>Number(p.price)<=Number(filters.maxPrice));
    if(filters.minQty) items = items.filter(p=>Number(p.quantity)>=Number(filters.minQty));
    if(filters.available==='1') items = items.filter(p=>p.available);
    if(filters.verified==='1') items = items.filter(p=>p.verified);
    if(filters.sort==='price_asc') items.sort((a,b)=>a.price-b.price);
    if(filters.sort==='price_desc') items.sort((a,b)=>b.price-a.price);
    if(filters.sort==='qty_desc') items.sort((a,b)=>b.quantity-a.quantity);
    return { data: items, error: null, demo:true };
  }
  // Real: use dm_market RPC (public) then enrich where possible
  let q = supabase.rpc('dm_market', { p_limit: 100, p_after: null });
  const { data, error } = await q;
  if(error) return { data: [], error };
  // map to UI shape
  let items = (data||[]).map(r=>({
    id: r.id,
    name: r.product,
    category: r.category === 'crops' ? 'mazao' : r.category === 'livestock' ? 'mifugo' : r.category === 'fish' ? 'samaki' : 'mazao',
    sub: r.product,
    region: r.region || '',
    district: '',
    ward: '',
    quantity: Number(r.quantity_kg||0),
    unit: 'kg',
    price: Number(r.asking_tzs_per_kg||0),
    seller: 'Muuzaji aliyeidhinishwa',
    verified: true,
    available: true,
    harvest: null,
    image: categoryImage(r.category, r.product),
    desc: 'Bidhaa iliyothibitishwa na DarajaMavuno.',
  }));
  // client-side filters for RPC result
  if(filters.q){ const qq=filters.q.toLowerCase(); items = items.filter(p=>[p.name,p.sub,p.region].join(' ').toLowerCase().includes(qq)); }
  if(filters.category) items = items.filter(p=>p.category===filters.category);
  if(filters.region) items = items.filter(p=>p.region===filters.region);
  if(filters.minPrice) items = items.filter(p=>Number(p.price)>=Number(filters.minPrice));
  if(filters.maxPrice) items = items.filter(p=>Number(p.price)<=Number(filters.maxPrice));
  if(filters.minQty) items = items.filter(p=>Number(p.quantity)>=Number(filters.minQty));
  if(filters.sort==='price_asc') items.sort((a,b)=>a.price-b.price);
  if(filters.sort==='price_desc') items.sort((a,b)=>b.price-a.price);
  if(filters.sort==='qty_desc') items.sort((a,b)=>b.quantity-a.quantity);
  return { data: items, error: null, demo:false };
}

export function categoryImage(category, name){
  const n=(name||'').toLowerCase();
  const map = {
    'mahindi':'photo-1551754655-cd27e38d2076','maharage':'photo-1599579436573-6a2f9a36b5e5','mpunga':'photo-1536304993881-ff6e9eefa2a6','mchele':'photo-1586201375761-83865001e31c','karanga':'photo-1567892737950-30c4db37cd89','soya':'photo-1594900799266-0c37e18a1d45',
    "ng'ombe":'photo-1527153857715-3908f2bae5e8','mbuzi':'photo-1524024973431-2ad916746881','nguruwe':'photo-1516467508483-a7212febe31a','kuku':'photo-1548550023-2bdb3c5beed7',
    'tilapia':'photo-1534043464124-3be32fe000c9','kambale':'photo-1510130387422-82bed34b37e9',
    'nyama':'photo-1607623814075-e51df1bdc82f'
  };
  for(const k of Object.keys(map)){ if(n.includes(k)) return `https://images.unsplash.com/${map[k]}?auto=format&fit=crop&w=800&q=70`; }
  const byCat = {crops:'photo-1574323347407-f5e1ad6d020b',livestock:'photo-1527153857715-3908f2bae5e8',fish:'photo-1534043464124-3be32fe000c9',mazao:'photo-1574323347407-f5e1ad6d020b',mifugo:'photo-1527153857715-3908f2bae5e8',samaki:'photo-1534043464124-3be32fe000c9',nyama:'photo-1607623814075-e51df1bdc82f'};
  const id = byCat[category] || 'photo-1500937386664-56d1dfef3854';
  return `https://images.unsplash.com/${id}?auto=format&fit=crop&w=800&q=70`;
}

export async function fetchProductById(id){
  if(useDemo()){
    const p = DEMO.products.find(x=>String(x.id)===String(id));
    return { data: p || null, error: p?null:new Error('Bidhaa haikupatikana.') , demo:true };
  }
  // No single-product RPC in existing schema; fetch market and find.
  const { data, error } = await fetchMarketListings({});
  if(error) return {data:null,error};
  const p = (data||[]).find(x=>String(x.id)===String(id));
  return { data: p||null, error: p?null:new Error('Bidhaa haikupatikana.'), demo:false };
}

export async function fetchRequests(filters={}){
  if(useDemo()){
    let items = DEMO.requests.map(r=>({...r}));
    if(filters.q){ const q=filters.q.toLowerCase(); items=items.filter(r=>[r.product,r.buyer,r.region,r.district].join(' ').toLowerCase().includes(q)); }
    if(filters.category) items=items.filter(r=>r.category===filters.category);
    if(filters.region) items=items.filter(r=>r.region===filters.region);
    return { data: items, error:null, demo:true };
  }
  // Prefer reference workflow (dm_market_requests + dm_request_board) if present.
  const board = await supabase.rpc('dm_request_board');
  if(!board.error){
    let items = (board.data||[]).map(r=>({
      id:r.id, buyer: r.buyer || 'Mnunuzi aliyeidhinishwa', product:r.product, category: guessCategory(r.product),
      quantity:Number(r.quantity||0), unit:'kg', price:r.target_price||null, region:r.region||'', district:'',
      status:r.status, needed:r.needed_on,
    }));
    if(filters.q){ const q=filters.q.toLowerCase(); items=items.filter(r=>[r.product,r.buyer,r.region,r.district,r.status].join(' ').toLowerCase().includes(q)); }
    if(filters.category) items=items.filter(r=>r.category===filters.category);
    if(filters.region) items=items.filter(r=>r.region===filters.region);
    return { data: items, error:null, demo:false, source:'request_board' };
  }
  // fallback to simple table
  const { data, error } = await supabase.from('dm_buyer_requests').select('id,product_name,category,quantity,unit,preferred_price,region_name,district_name,status,needed_by,created_at').eq('status','open').order('created_at',{ascending:false}).limit(100);
  if(error) return { data: [], error, demo:false, missing:true };
  const items = (data||[]).map(r=>({ id:r.id, buyer:'Mnunuzi aliyeidhinishwa', product:r.product_name, category:r.category, quantity:r.quantity, unit:r.unit||'kg', price:r.preferred_price, region:r.region_name, district:r.district_name, status:r.status, needed:r.needed_by }));
  return { data: items, error:null, demo:false, source:'buyer_requests' };
}

function guessCategory(name=''){
  const n=name.toLowerCase();
  if(['ngombe','mbuzi','nguruwe','kuku'].some(x=>n.includes(x.replace("'","")))) return 'mifugo';
  if(['tilapia','kambale','samaki'].some(x=>n.includes(x))) return 'samaki';
  if(['nyama'].some(x=>n.includes(x))) return 'nyama';
  return 'mazao';
}

export async function fetchRequestBoard(){
  if(useDemo()) return { data: DEMO.requestBoard || [], error:null, demo:true };
  const { data, error } = await supabase.rpc('dm_request_board');
  if(error) return { data: [], error, demo:false };
  return { data: data||[], error:null, demo:false };
}
export async function fetchRequestMatches(id){
  if(useDemo()) return { data: DEMO.requestMatches?.[id] || DEMO.requestMatches?.default || [], error:null, demo:true };
  const { data, error } = await supabase.rpc('dm_request_matches', { p_id: id });
  return { data: data||[], error, demo:false };
}
export async function submitMarketRequest(payload){
  if(useDemo()) return { data: {demo:true}, error:null, demo:true };
  const { data, error } = await supabase.rpc('dm_submit_market_record', { p_record: payload, p_kind:'nunua', p_key: crypto.randomUUID() });
  return { data, error, demo:false };
}
export async function submitMarketListing(payload){
  if(useDemo()) return { data: {demo:true}, error:null, demo:true };
  const { data, error } = await supabase.rpc('dm_submit_market_record', { p_record: payload, p_kind:'uza', p_key: crypto.randomUUID() });
  return { data, error, demo:false };
}
export async function requestOffer(id, lines, carrier, carrierTzs, commissionBps){
  const { data, error } = await supabase.rpc('dm_request_offer', { p_id:id, p_lines:lines, p_carrier:carrier, p_carrier_tzs:carrierTzs, p_commission:commissionBps });
  return { data, error };
}
export async function requestStep(id, action, issue=null){
  const { data, error } = await supabase.rpc('dm_request_step', { p_id:id, p_action:action, p_issue:issue });
  return { data, error };
}
export async function fetchCompanyThreads(requestId){
  const { data, error } = await supabase.rpc('dm_company_threads', { p_request: requestId });
  return { data: data||[], error };
}
export async function sendCompanyMessage(requestId, body, participant=null){
  const { data, error } = await supabase.rpc('dm_company_send', { p_request: requestId, p_body: body, p_participant: participant });
  return { data, error };
}
export async function fetchMyListings(userId){
  if(useDemo()) return { data: DEMO.products.slice(0,4).map(p=>({id:p.id,name:p.name,quantity_kg:p.quantity,reserved_kg:p.reserved||0,collected_kg:p.collected||0,state:p.verified?'approved':'pending',review_reason:p.review_reason||null,expires_on:p.harvest||null,asking_tzs_per_kg:p.price})), error:null, demo:true };
  const { data, error } = await supabase.from('dm_listings').select('id,quantity_kg,reserved_kg,collected_kg,state,review_reason,expires_on,asking_tzs_per_kg,dm_products(name),dm_wards(name)').eq('seller_id', userId).order('id',{ascending:false}).limit(100);
  return { data:(data||[]).map(r=>({id:r.id,name:r.dm_products?.name||'Bidhaa',quantity_kg:Number(r.quantity_kg||0),reserved_kg:Number(r.reserved_kg||0),collected_kg:Number(r.collected_kg||0),state:r.state,review_reason:r.review_reason,expires_on:r.expires_on,asking_tzs_per_kg:r.asking_tzs_per_kg,region:r.dm_wards?.name||'-'})), error, demo:false };
}

export async function fetchRegions(){
  if(useDemo()){
    const regions = [...new Set(DEMO.products.map(p=>p.region))].sort();
    return { data: regions.map((name,i)=>({id:String(i+1), name})), error:null };
  }
  const { data, error } = await supabase.from('dm_regions').select('id,name').order('name');
  return { data: data||[], error };
}

export async function fetchDistricts(regionId){
  if(useDemo() || !regionId) return { data: [], error:null };
  const { data, error } = await supabase.from('dm_districts').select('id,name').eq('region_id', regionId).order('name');
  return { data: data||[], error };
}

export async function fetchWards(councilOrDistrictId, by='district'){
  if(useDemo() || !councilOrDistrictId) return { data: [], error:null };
  // wards link to councils; for simplicity fetch by joining through councils when district given
  if(by==='district'){
    // get councils then wards
    const { data: councils } = await supabase.from('dm_councils').select('id').eq('district_id', councilOrDistrictId);
    const ids = (councils||[]).map(c=>c.id);
    if(!ids.length) return { data:[], error:null };
    const { data, error } = await supabase.from('dm_wards').select('id,name,council_id').in('council_id', ids).order('name').limit(500);
    return { data:data||[], error };
  }
  const { data, error } = await supabase.from('dm_wards').select('id,name').eq('council_id', councilOrDistrictId).order('name');
  return { data:data||[], error };
}

export function demoStats(){ return DEMO.stats; }
export function demoUsers(){ return DEMO.users; }
export function demoOrders(){ return DEMO.orders; }
export function demoNotifications(){ return DEMO.notifications; }
export function demoProducts(){ return DEMO.products; }
