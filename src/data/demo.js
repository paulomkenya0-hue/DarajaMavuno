import { todayISO } from '../lib/utils.js';

// Demo data is isolated and clearly labeled in UI. It never writes to DB.
const img = (q) => `https://images.unsplash.com/${q}?auto=format&fit=crop&w=800&q=70`;

export const DEMO = {
  products: [
    { id:'d1', name:'Mahindi', category:'mazao', sub:'Mahindi', region:'Mbeya', district:'Mbarali', ward:'Ubaruku', quantity:1200, unit:'kg', price:850, seller:'Shamba la Mbarali', verified:true, available:true, harvest: todayISO(), image: img('photo-1551754655-cd27e38d2076'), desc:'Mahindi mazuri yaliyokaushwa vizuri, tayari kwa usafirishaji.' },
    { id:'d2', name:'Maharage', category:'mazao', sub:'Maharage', region:'Kagera', district:'Missenyi', ward:'Kakunyu', quantity:600, unit:'kg', price:2400, seller:'Kikundi cha Kakulunga', verified:true, available:true, harvest: todayISO(), image: img('photo-1599579436573-6a2f9a36b5e5'), desc:'Maharage ya njano, safi na yaliyopimwa.' },
    { id:'d3', name:'Mpunga', category:'mazao', sub:'Mpunga', region:'Morogoro', district:'Kilombero', ward:'Ifakara', quantity:2500, unit:'kg', price:1800, seller:'Wakulima Ifakara', verified:true, available:true, harvest: todayISO(), image: img('photo-1536304993881-ff6e9eefa2a6'), desc:'Mpunga wa Kilombero, ubora wa juu.' },
    { id:'d4', name:'Mchele', category:'mazao', sub:'Mchele', region:'Mbeya', district:'Kyela', ward:'Kyela', quantity:800, unit:'kg', price:2600, seller:'Kyela Rice Co.', verified:true, available:true, harvest: todayISO(), image: img('photo-1586201375761-83865001e31c'), desc:'Mchele msafi ulioandaliwa vizuri.' },
    { id:'d5', name:'Karanga', category:'mazao', sub:'Karanga', region:'Dodoma', district:'Kongwa', ward:'Mlali', quantity:400, unit:'kg', price:3200, seller:'Mama Asha', verified:false, available:true, harvest: todayISO(), image: img('photo-1567892737950-30c4db37cd89'), desc:'Karanga nzuri za Dodoma.' },
    { id:'d6', name:'Soya', category:'mazao', sub:'Soya', region:'Ruvuma', district:'Songea', ward:'Matogoro', quantity:1500, unit:'kg', price:1700, seller:'Songea Agro', verified:true, available:true, harvest: todayISO(), image: img('photo-1594900799266-0c37e18a1d45'), desc:'Soya kwa matumizi ya chakula na viwanda.' },
    { id:'d7', name:"Ng'ombe", category:'mifugo', sub:"Ng'ombe", region:'Shinyanga', district:'Kahama', ward:'Mhunze', quantity:25, unit:'moja', price:850000, seller:'Mfugo Kahama', verified:true, available:true, harvest: todayISO(), image: img('photo-1527153857715-3908f2bae5e8'), desc:"Ng'ombe wa afya nzuri, wana vipimo." },
    { id:'d8', name:'Mbuzi', category:'mifugo', sub:'Mbuzi', region:'Arusha', district:'Monduli', ward:'Monduli Mjini', quantity:60, unit:'moja', price:120000, seller:'Monduli Livestock', verified:true, available:true, harvest: todayISO(), image: img('photo-1524024973431-2ad916746881'), desc:'Mbuzi wa kienyeji, wamechanjwa.' },
    { id:'d9', name:'Kuku', category:'mifugo', sub:'Kuku', region:'Pwani', district:'Kibaha', ward:'Maili Moja', quantity:300, unit:'moja', price:12000, seller:'Kuku Kibaha', verified:true, available:true, harvest: todayISO(), image: img('photo-1548550023-2bdb3c5beed7'), desc:'Kuku wa nyama na mayai.' },
    { id:'d10', name:'Tilapia', category:'samaki', sub:'Tilapia', region:'Mwanza', district:'Ilemela', ward:'Kayenze', quantity:500, unit:'kg', price:9000, seller:'Ziwa Fish', verified:true, available:true, harvest: todayISO(), image: img('photo-1534043464124-3be32fe000c9'), desc:'Tilapia fresh kutoka Ziwa Victoria.' },
    { id:'d11', name:'Kambale', category:'samaki', sub:'Kambale', region:'Kigoma', district:'Kigoma', ward:'Kibirizi', quantity:200, unit:'kg', price:15000, seller:'Tanganyika Supply', verified:false, available:true, harvest: todayISO(), image: img('photo-1510130387422-82bed34b37e9'), desc:'Kambale safi.' },
    { id:'d12', name:"Nyama ya ng'ombe", category:'nyama', sub:"Nyama ya ng'ombe", region:'Dodoma', district:'Dodoma', ward:'Nzuguni', quantity:350, unit:'kg', price:11000, seller:'Dodoma Meat', verified:true, available:true, harvest: todayISO(), image: img('photo-1607623814075-e51df1bdc82f'), desc:'Nyama safi iliyokaguliwa.' },
  ],
  requests: [
    { id:'r1', buyer:'Biashara ya Chakula DSM', product:'Mahindi', category:'mazao', quantity:1000, unit:'kg', price:900, region:'Dar es Salaam', district:'Ilala', status:'open', needed: todayISO() },
    { id:'r2', buyer:'Hoteli Arusha', product:'Tilapia', category:'samaki', quantity:200, unit:'kg', price:9500, region:'Arusha', district:'Arusha', status:'open', needed: todayISO() },
    { id:'r3', buyer:'Soko la Kariakoo', product:'Maharage', category:'mazao', quantity:800, unit:'kg', price:2300, region:'Dar es Salaam', district:'Ilala', status:'matching', needed: todayISO() },
  ],
  requestBoard: [
    { id:'req-1000-maize', status:'offered', product:'Mahindi', quantity:1000, needed_on: todayISO(), region:'Dar es Salaam', version:'v1', role:'admin',
      goods_tzs:880000, carrier_tzs:70000, commission_bps:500, all_confirmed:false, issue:null, buyer:'Biashara ya Chakula DSM', notes:'Ombi la kilo 1000 za mahindi.', target_price:900,
      lines:[
        { listing_id:'d1', seller:'Shamba la Mbarali', quantity:400, price:850, confirmed:true, commission_bps:500, seller_label:'Muuzaji A' },
        { listing_id:'d2m', seller:'Kikundi cha Morogoro', quantity:500, price:900, confirmed:false, commission_bps:500, seller_label:'Muuzaji B' },
        { listing_id:'d3m', seller:'Songea Agro', quantity:100, price:900, confirmed:false, commission_bps:500, seller_label:'Muuzaji C' },
      ],
      history:[{action:'offered', at: new Date().toISOString()}], destination:'Dar es Salaam · Ilala · Kariakoo'
    }
  ],
  requestMatches: {
    default: [
      { id: 101, seller:'Shamba la Mbarali', region:'Mbeya', available: 400, price:850 },
      { id: 102, seller:'Wakulima Ifakara', region:'Morogoro', available: 500, price:900 },
      { id: 103, seller:'Songea Agro', region:'Ruvuma', available: 700, price:900 },
    ]
  },
  orders: [
    { id:'DM-10021', buyer:'Biashara ya Chakula DSM', product:'Mahindi', quantity:1000, unit:'kg', total:900000, commission:45000, farmerPay:820000, transportPay:35000, status:'paid', payment:'paid', region:'Dar es Salaam', date: '2026-05-10' },
    { id:'DM-10022', buyer:'Mama Lishe Mwanza', product:'Tilapia', quantity:200, unit:'kg', total:1800000, commission:90000, farmerPay:1650000, transportPay:60000, status:'in_transit', payment:'paid', region:'Mwanza', date: '2026-05-12' },
    { id:'DM-10023', buyer:'Soko la Kariakoo', product:'Maharage', quantity:600, unit:'kg', total:1440000, commission:72000, farmerPay:1320000, transportPay:48000, status:'pending', payment:'unpaid', region:'Dar es Salaam', date: '2026-05-14' },
  ],
  users: [
    { name:'Asha Mbarali', role:'seller', region:'Mbeya', status:'approved', phone:'Imehifadhiwa' },
    { name:'Juma Logistics', role:'carrier', region:'Dar es Salaam', status:'approved', phone:'Imehifadhiwa' },
    { name:'Biashara ya Chakula DSM', role:'buyer', region:'Dar es Salaam', status:'pending', phone:'Imehifadhiwa' },
    { name:'Neema Agro', role:'seller', region:'Morogoro', status:'approved', phone:'Imehifadhiwa' },
  ],
  stats: { farmers: 128, buyers: 54, transporters: 23, pending: 9, activeOrders: 17, completedOrders: 86, totalValue: 58400000, revenue: 2920000, outstanding: 740000 },
  notifications: [
    { id:'n1', text:'Oda DM-10022 iko njiani kuelekea Mwanza.', time:'Leo', read:false },
    { id:'n2', text:'Bidhaa yako "Mahindi" imeidhinishwa na kampuni.', time:'Jana', read:false },
    { id:'n3', text:'Malipo ya TSh 820,000 yamethibitishwa.', time:'Mei 10', read:true },
  ],
};
