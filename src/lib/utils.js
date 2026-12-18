export const CATEGORIES = [
  { id: 'mazao', label: 'Mazao', icon: '🌾', subs: ['Mahindi','Maharage','Mpunga','Mchele','Karanga','Soya'] },
  { id: 'mifugo', label: 'Mifugo', icon: '🐄', subs: ["Ng'ombe",'Mbuzi','Nguruwe','Kuku'] },
  { id: 'samaki', label: 'Samaki', icon: '🐟', subs: ['Tilapia','Kambale'] },
  { id: 'nyama', label: 'Nyama', icon: '🥩', subs: ["Nyama ya ng'ombe",'Nyama ya mbuzi','Nyama ya kuku','Nyama ya nguruwe'] },
];

export const UNITS = ['kg','tani','debe','gunia','moja','lita'];

export const ORDER_STATUSES = {
  pending: 'Inasubiri',
  approved: 'Imeidhinishwa',
  allocated: 'Imepangwa',
  paid: 'Imelipwa',
  in_transit: 'Inasafirishwa',
  delivered: 'Imewasilishwa',
  completed: 'Imekamilika',
  cancelled: 'Imeghairiwa',
};

export const PAYMENT_STATUSES = {
  unpaid: 'Haijalipwa',
  pending: 'Inasubiri uthibitisho',
  paid: 'Imelipwa',
  refunded: 'Imerejeshwa',
};

export const ROLE_LABELS = {
  admin: 'Msimamizi Mkuu',
  company_admin: 'Msimamizi wa Kampuni',
  seller: 'Mkulima / Muuzaji',
  buyer: 'Mnunuzi',
  carrier: 'Msafirishaji',
  agent: 'Wakala',
  warehouse: 'Ghala',
  inspector: 'Mkaguzi',
};

export const REVIEW_LABELS = { pending:'Inasubiri', approved:'Imeidhinishwa', returned:'Imerudishwa', suspended:'Imesitishwa' };

export function formatTZS(n){ return 'TSh ' + new Intl.NumberFormat('sw-TZ').format(Number(n||0)); }
export function formatNum(n){ return new Intl.NumberFormat('sw-TZ').format(Number(n||0)); }
export function formatDate(iso){
  if(!iso) return '-';
  try { return new Intl.DateTimeFormat('sw-TZ',{dateStyle:'medium',timeZone:'Africa/Dar_es_Salaam'}).format(new Date(iso)); }
  catch { return String(iso); }
}
export function formatDateTime(iso){
  if(!iso) return '-';
  try { return new Intl.DateTimeFormat('sw-TZ',{dateStyle:'medium',timeStyle:'short',timeZone:'Africa/Dar_es_Salaam'}).format(new Date(iso)); }
  catch { return String(iso); }
}
export function escapeHtml(value){
  return String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
}
export function uid(){ return Math.random().toString(36).slice(2,10); }
export function todayISO(){ return new Date().toISOString().slice(0,10); }
