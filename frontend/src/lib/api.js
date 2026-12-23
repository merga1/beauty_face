const API = (import.meta.env.VITE_API_BASE ?? '').replace(/\/+$/, '');

/** Fetch from the Express API using the configured API base URL. */
export function apiFetch(path, options = {}) {
  return fetch(`${API}${path}`, options);
}
