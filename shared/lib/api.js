import { normalizeApiBase } from './format.js';

export function createApiClient(rawBase = '') {
  const baseUrl = normalizeApiBase(rawBase);

  const url = (path) => `${baseUrl}${path}`;

  async function requestJson(path, options = {}, fallbackError = 'The request could not be completed.') {
    const response = await fetch(url(path), options);
    const body = await response.json().catch(() => ({}));
    if (!response.ok) {
      const error = new Error(body.error || fallbackError);
      error.status = response.status;
      error.code = body.code;
      throw error;
    }
    return body;
  }

  return { baseUrl, url, requestJson };
}
