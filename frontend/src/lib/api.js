import { supabase } from './supabase.js';

const API = (import.meta.env.VITE_API_BASE ?? '').replace(/\/+$/, '');

/**
 * Fetch from the Express API with the current Supabase access token attached.
 * Without this header the API cannot link a checkout to the signed-in customer,
 * no matter how valid the browser session is.
 */
export async function apiFetch(path, options = {}) {
  const headers = new Headers(options.headers || {});
  try {
    const { data } = await supabase.auth.getSession();
    if (data?.session?.access_token) {
      headers.set('Authorization', `Bearer ${data.session.access_token}`);
    }
  } catch {
    // Continue as guest if Supabase client session lookup fails.
  }
  return fetch(`${API}${path}`, { ...options, headers });
}
