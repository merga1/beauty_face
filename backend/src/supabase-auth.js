import { createLocalJWKSet, decodeProtectedHeader, jwtVerify } from 'jose';

const JWKS_TTL_MS = 10 * 60 * 1000;
let cachedJwks = null;
let cachedAt = 0;

function supabaseBaseUrl() {
  return process.env.SUPABASE_URL?.trim().replace(/\/+$/, '') || '';
}

function authIssuer() {
  return `${supabaseBaseUrl()}/auth/v1`;
}

async function getJwks(forceRefresh = false) {
  if (!forceRefresh && cachedJwks && Date.now() - cachedAt < JWKS_TTL_MS) return cachedJwks;
  const url = `${supabaseBaseUrl()}/auth/v1/.well-known/jwks.json`;
  let response;
  try {
    response = await fetch(url, { signal: AbortSignal.timeout(8_000) });
  } catch (cause) {
    throw Object.assign(new Error('Supabase Auth signing keys could not be reached.'), { status: 503, cause });
  }
  if (!response.ok) {
    throw Object.assign(new Error(`Supabase JWKS request failed (${response.status})`), { status: 503 });
  }
  let jwks;
  try { jwks = await response.json(); } catch (cause) {
    throw Object.assign(new Error('Supabase Auth returned invalid signing keys.'), { status: 503, cause });
  }
  if (!Array.isArray(jwks?.keys) || jwks.keys.length === 0) {
    throw Object.assign(new Error('Supabase JWKS is empty'), { status: 503 });
  }
  cachedJwks = jwks;
  cachedAt = Date.now();
  return jwks;
}

/**
 * Verify a Supabase access token and return its payload.
 * Current projects use asymmetric JWKS; legacy HS256 projects use SUPABASE_JWT_SECRET.
 * Signature, issuer and expiry are all enforced by jwtVerify.
 */
export async function verifySupabaseToken(token) {
  if (!supabaseBaseUrl()) throw Object.assign(new Error('SUPABASE_URL is not set'), { status: 503, code: 'SUPABASE_AUTH_NOT_CONFIGURED' });
  const header = decodeProtectedHeader(token);
  const options = {
    issuer: authIssuer(),
    algorithms: header.alg === 'HS256' ? ['HS256'] : ['RS256', 'ES256'],
  };

  if (header.alg === 'HS256') {
    const secret = process.env.SUPABASE_JWT_SECRET;
    if (!secret) throw Object.assign(new Error('SUPABASE_JWT_SECRET is not set'), { status: 503, code: 'SUPABASE_AUTH_NOT_CONFIGURED' });
    const { payload } = await jwtVerify(token, new TextEncoder().encode(secret), options);
    return payload;
  }

  try {
    const { payload } = await jwtVerify(token, createLocalJWKSet(await getJwks()), options);
    return payload;
  } catch (error) {
    // A rotated signing key appears as an unknown kid: refresh once and retry.
    if (error.code !== 'ERR_JWKS_NO_MATCHING_KEY') throw error;
    const { payload } = await jwtVerify(token, createLocalJWKSet(await getJwks(true)), options);
    return payload;
  }
}

function bearerToken(req) {
  const match = /^Bearer\s+(.+)$/i.exec(req.headers.authorization || '');
  return match ? match[1].trim() : null;
}

function userFromPayload(payload) {
  if (typeof payload.sub !== 'string' || !payload.sub) throw new Error('Token has no subject');
  return {
    id: payload.sub,
    sub: payload.sub,
    email: typeof payload.email === 'string' ? payload.email : null,
    role: typeof payload.role === 'string' ? payload.role : null,
  };
}

function authUnavailable(res, error) {
  const message = error.code === 'SUPABASE_AUTH_NOT_CONFIGURED'
    ? 'Supabase Auth is not configured on the server.'
    : 'Supabase Auth is temporarily unavailable. Please retry.';
  return res.status(503).json({ error: message });
}

/** Reject requests without a valid Supabase access token (401). */
export const requireUser = async (req, res, next) => {
  const token = bearerToken(req);
  if (!token) return res.status(401).json({ error: 'Sign in to continue.' });
  try {
    req.user = userFromPayload(await verifySupabaseToken(token));
    return next();
  } catch (error) {
    if (error.status === 503) return authUnavailable(res, error);
    return res.status(401).json({ error: 'Your session is invalid or has expired. Sign in again.' });
  }
};

/** Attach the verified user when a token is present; otherwise continue as a guest. */
export const optionalUser = async (req, res, next) => {
  const token = bearerToken(req);
  if (!token) return next();
  try {
    req.user = userFromPayload(await verifySupabaseToken(token));
  } catch (error) {
    if (error.status === 503) return authUnavailable(res, error);
    // A missing, malformed or expired token simply means this request is a guest
    // request. A provider outage is different: continuing would silently create
    // a guest order that the signed-in customer cannot see in their history.
  }
  return next();
};

/** Revoke the Supabase user after an administrator erases the local customer PII. */
export async function revokeSupabaseUser(userId) {
  const base = supabaseBaseUrl();
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!base || !key) {
    throw Object.assign(new Error('SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY are required to delete a Supabase user'), {
      status: 503,
      publicMessage: 'Customer account erasure is unavailable until SUPABASE_SERVICE_ROLE_KEY is configured on the server.',
    });
  }
  const response = await fetch(`${base}/auth/v1/admin/users/${encodeURIComponent(userId)}`, {
    method: 'DELETE',
    headers: { apikey: key, Authorization: `Bearer ${key}` },
    signal: AbortSignal.timeout(10_000),
  });
  if (!response.ok && response.status !== 404) {
    throw new Error(`Supabase user deletion failed (${response.status})`);
  }
  return { revoked: response.ok };
}
