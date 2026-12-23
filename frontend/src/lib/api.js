import { createApiClient } from '@shared/lib/api.js';

export const apiClient = createApiClient(import.meta.env.VITE_API_BASE ?? '');
export const API = apiClient.baseUrl;

export function apiFetch(path, options = {}) {
  return fetch(apiClient.url(path), options);
}
