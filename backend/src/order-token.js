import { createHmac, timingSafeEqual } from 'node:crypto';

const TOKEN_TTL_MS = 24 * 60 * 60 * 1000;

function key() {
  const secret = process.env.ORDER_RETURN_TOKEN_SECRET;
  if (!secret) throw Object.assign(new Error('ORDER_RETURN_TOKEN_SECRET is not set'), { status: 503 });
  return secret;
}

function signature(payload) {
  return createHmac('sha256', key()).update(payload).digest('base64url');
}

/** Short-lived proof that the bearer of this token created the given guest order. */
export function issueOrderReturnToken(orderId) {
  const expiresAt = Date.now() + TOKEN_TTL_MS;
  const payload = `${orderId}.${expiresAt}`;
  return `${payload}.${signature(payload)}`;
}

/** HMAC a normalized checkout request so a reused idempotency key can't change orders. */
export function checkoutFingerprint(value) {
  return createHmac('sha256', key()).update(JSON.stringify(value)).digest('hex');
}

export function verifyOrderReturnToken(token, orderId) {
  if (typeof token !== 'string' || typeof orderId !== 'string') return false;
  const parts = token.split('.');
  if (parts.length !== 3) return false;
  const [id, rawExpiry, receivedSignature] = parts;
  if (id !== orderId) return false;
  const expiresAt = Number(rawExpiry);
  if (!Number.isSafeInteger(expiresAt) || Date.now() > expiresAt) return false;

  let expected;
  try {
    expected = signature(`${id}.${rawExpiry}`);
  } catch {
    return false;
  }
  const a = Buffer.from(receivedSignature);
  const b = Buffer.from(expected);
  return a.length === b.length && timingSafeEqual(a, b);
}
