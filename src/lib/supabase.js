import { createClient } from '@supabase/supabase-js';

const url = import.meta.env.VITE_SUPABASE_URL;
const key = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY;

export const supabaseReady = !!(url && key && !url.includes('YOUR_PROJECT_REF') && !key.includes('REPLACE_ME'));
export const supabase = supabaseReady ? createClient(url, key, { auth: { persistSession: true, autoRefreshToken: true } }) : null;

export function getDemoMode(){ return localStorage.getItem('dm_demo') === '1'; }
export function setDemoMode(v){ localStorage.setItem('dm_demo', v ? '1' : '0'); }

export async function safe(fn){
  try { const r = await fn(); return { data: r.data ?? r, error: r.error ?? null }; }
  catch(e){ return { data: null, error: e }; }
}

export function checked(result){
  if(result?.error) throw result.error;
  return result?.data;
}
