import test from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import {
  constantTimeStringEqual,
  decryptPII,
  encryptPII,
  hashPassword,
  newMerchantReference,
  validChapaSignature,
  verifyPassword,
} from '../src/security.js';
import { checkoutFingerprint, issueOrderReturnToken, verifyOrderReturnToken } from '../src/order-token.js';

process.env.PII_ENCRYPTION_KEY = crypto.randomBytes(32).toString('base64');
process.env.ORDER_RETURN_TOKEN_SECRET = crypto.randomBytes(32).toString('base64url');
process.env.CHAPA_WEBHOOK_SECRET = 'test-webhook-secret';

test('PII encryption round-trips and detects tampering', () => {
  const source = { name: 'Example Customer', phone: '+251900000000' };
  const encrypted = encryptPII(source);
  assert.deepEqual(decryptPII(encrypted), source);
  encrypted[encrypted.length - 1] ^= 1;
  assert.throws(() => decryptPII(encrypted));
});

test('admin password hashes verify only the matching password', async () => {
  const encoded = await hashPassword('correct horse battery staple');
  assert.equal(await verifyPassword('correct horse battery staple', encoded), true);
  assert.equal(await verifyPassword('wrong password', encoded), false);
  assert.equal(await verifyPassword('password', 'invalid'), false);
});

test('webhook HMAC validates the exact request bytes', () => {
  const body = Buffer.from('{"webhook_type":"payment","status":"success"}');
  const signature = crypto.createHmac('sha256', process.env.CHAPA_WEBHOOK_SECRET).update(body).digest('hex');
  assert.equal(validChapaSignature(body, signature), true);
  assert.equal(validChapaSignature(Buffer.from(`${body.toString()} `), signature), false);
  assert.equal(validChapaSignature(body, 'not-a-signature'), false);
});

test('guest return tokens are scoped to an order and checkout fingerprints are stable', () => {
  const orderId = '0db0d688-0631-4e3f-9fb0-06a88f1cd62f';
  const token = issueOrderReturnToken(orderId);
  assert.equal(verifyOrderReturnToken(token, orderId), true);
  assert.equal(verifyOrderReturnToken(token, '10000000-0000-4000-8000-000000000000'), false);

  const checkout = { items: [{ productId: orderId, quantity: 1 }], customer: { name: 'A', phone: '1' } };
  assert.equal(checkoutFingerprint(checkout), checkoutFingerprint(checkout));
  assert.notEqual(checkoutFingerprint(checkout), checkoutFingerprint({ ...checkout, customer: { name: 'B', phone: '1' } }));
});

test('merchant references fit Chapa’s 20-character limit and string comparison rejects type mismatches', () => {
  const reference = newMerchantReference();
  assert.match(reference, /^BF[a-f0-9]{18}$/);
  assert.equal(reference.length, 20);
  assert.equal(constantTimeStringEqual('same', 'same'), true);
  assert.equal(constantTimeStringEqual('same', 'different'), false);
  assert.equal(constantTimeStringEqual(null, 'null'), false);
});
