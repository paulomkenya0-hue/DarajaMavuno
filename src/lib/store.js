import { supabase, supabaseReady } from './supabase.js';

export const store = {
  user: null,
  profile: null,
  memberships: [], // {role,state}
  demo: false,
  route: null,
};

export function activeRole(){
  // priority for dashboard default
  const order = ['admin','company_admin','seller','buyer','carrier','agent','warehouse','inspector'];
  const approved = store.memberships.filter(m=>m.state==='approved').map(m=>m.role);
  for(const r of order) if(approved.includes(r)) return r;
  return store.memberships[0]?.role || null;
}
export function hasRole(role, approvedOnly=true){
  return store.memberships.some(m=>m.role===role && (!approvedOnly || m.state==='approved'));
}
export function isAdmin(){ return hasRole('admin') || hasRole('company_admin'); }
export function isCompanyStaff(){ return hasRole('admin') || hasRole('company_admin') || hasRole('agent'); }

export async function loadSession(){
  if(!supabaseReady) return null;
  const { data } = await supabase.auth.getSession();
  store.user = data?.session?.user || null;
  if(store.user) await loadProfile();
  else { store.profile=null; store.memberships=[]; }
  return store.user;
}

export async function loadProfile(){
  if(!supabaseReady || !store.user) return;
  const [p, m] = await Promise.all([
    supabase.from('dm_profiles').select('id,display_name').eq('id', store.user.id).maybeSingle(),
    supabase.from('dm_memberships').select('role,state').eq('user_id', store.user.id),
  ]);
  store.profile = p.data || { id: store.user.id, display_name: store.user.email };
  store.memberships = m.data || [];
}

export async function signOut(){
  if(!supabaseReady) return;
  await supabase.auth.signOut({ scope: 'local' });
  store.user=null; store.profile=null; store.memberships=[];
}

export function requireAuth(){
  return !!store.user;
}
