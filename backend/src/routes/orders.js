import { Router } from 'express';
import { pool } from '../db.js';
import { initializeHostedPayment, verifyHostedPayment } from '../chapa.js';
import { contactLookupHash, encryptPII, newMerchantReference } from '../security.js';
import { deliveryConfig } from '../config.js';
import { optionalUser, requireUser } from '../supabase-auth.js';
import { checkoutFingerprint, issueOrderReturnToken, verifyOrderReturnToken } from '../order-token.js';

export const ordersRouter = Router();

// A signed-in browser sends its Supabase access token as a Bearer header.
// Invalid or absent tokens leave req.user unset, so those requests stay guests.
ordersRouter.use(optionalUser);

/**
 * Resolve the customer inside the order transaction.
 * Signed-in users are identified by their Supabase `sub`; phone hash is only a
 * merge signal. A phone already owned by a *different* auth user is a 409 so
 * nobody can take over another person's order history by entering their phone.
 */
async function resolveCustomer(client, { authUserId, phoneHash, nameCiphertext, phoneCiphertext }) {
  if (!authUserId) {
    const { rows } = await client.query(
      `INSERT INTO customers (phone_lookup_hash, name_ciphertext, phone_ciphertext)
       VALUES ($1, $2, $3)
       ON CONFLICT (phone_lookup_hash) DO UPDATE SET
         name_ciphertext = EXCLUDED.name_ciphertext,
         phone_ciphertext = EXCLUDED.phone_ciphertext,
         updated_at = now()
       RETURNING id, status`,
      [phoneHash, nameCiphertext, phoneCiphertext],
    );
    return rows[0];
  }

  const { rows: byAuthRows } = await client.query(
    'SELECT id FROM customers WHERE auth_user_id = $1', [authUserId],
  );
  const { rows: byPhoneRows } = await client.query(
    'SELECT id, auth_user_id FROM customers WHERE phone_lookup_hash = $1', [phoneHash],
  );
  const byPhone = byPhoneRows[0];
  if (byPhone?.auth_user_id && byPhone.auth_user_id !== authUserId) {
    throw Object.assign(new Error(
      'This phone number is linked to another account. Confirm the merge before ordering.',
    ), { status: 409 });
  }

  if (byAuthRows[0]) {
    const { rows } = await client.query(
      `UPDATE customers SET phone_lookup_hash = $1, name_ciphertext = $2,
         phone_ciphertext = $3, updated_at = now()
       WHERE id = $4 RETURNING id, status`,
      [phoneHash, nameCiphertext, phoneCiphertext, byAuthRows[0].id],
    );
    return rows[0];
  }
  if (byPhone) {
    // Existing guest record with this phone: link it rather than duplicating it.
    const { rows } = await client.query(
      `UPDATE customers SET auth_user_id = $1, name_ciphertext = $2,
         phone_ciphertext = $3, updated_at = now()
       WHERE id = $4 RETURNING id, status`,
      [authUserId, nameCiphertext, phoneCiphertext, byPhone.id],
    );
    return rows[0];
  }
  const { rows } = await client.query(
    `INSERT INTO customers (auth_user_id, phone_lookup_hash, name_ciphertext, phone_ciphertext)
     VALUES ($1, $2, $3, $4)
     ON CONFLICT (auth_user_id) DO UPDATE SET
       phone_lookup_hash = EXCLUDED.phone_lookup_hash,
       name_ciphertext = EXCLUDED.name_ciphertext,
       phone_ciphertext = EXCLUDED.phone_ciphertext,
       updated_at = now()
     RETURNING id, status`,
    [authUserId, phoneHash, nameCiphertext, phoneCiphertext],
  );
  return rows[0];
}

// Order history: only the rows linked to the verified Supabase user are visible.
// Never return decrypted addresses or phone numbers in a list response.
ordersRouter.get('/', requireUser, async (req, res, next) => {
  try {
    const { rows } = await pool.query(
      `SELECT o.id, o.status, o.currency, o.total_cents, o.created_at,
              COALESCE(json_agg(
                json_build_object(
                  'productName', oi.product_name_snapshot,
                  'quantity', oi.quantity,
                  'unitPriceCents', oi.unit_price_cents
                ) ORDER BY oi.id
              ) FILTER (WHERE oi.id IS NOT NULL), '[]') AS items
       FROM orders o
       JOIN customers c ON c.id = o.customer_id
       LEFT JOIN order_items oi ON oi.order_id = o.id
       WHERE c.auth_user_id = $1
       GROUP BY o.id
       ORDER BY o.created_at DESC
       LIMIT 100`,
      [req.user.sub],
    );
    res.json({ orders: rows.map((row) => ({
      id: row.id,
      status: row.status,
      currency: row.currency,
      totalCents: Number(row.total_cents),
      createdAt: row.created_at,
      items: row.items,
    })) });
  } catch (error) {
    next(error);
  }
});

ordersRouter.post('/', async (req, res, next) => {
  const { items, customer, delivery } = req.body || {};
  if (!process.env.CHAPA_PRIVATE_KEY) {
    return res.status(503).json({ error: 'Chapa checkout is not configured. Add a Chapa test private key on the server.' });
  }
  const idempotencyKey = req.get('Idempotency-Key');
  if (typeof idempotencyKey !== 'string' || !/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(idempotencyKey)) {
    return res.status(400).json({ error: 'A valid checkout idempotency key is required.' });
  }
  const siteDelivery = await deliveryConfig();
  const allowedCities = siteDelivery.deliveryCities;
  if (!Array.isArray(items) || items.length < 1 || items.length > 30) {
    return res.status(400).json({ error: 'Add between 1 and 30 different items.' });
  }
  if (!customer || typeof customer.name !== 'string' || customer.name.trim().length < 2 || customer.name.length > 120 ||
      typeof customer.phone !== 'string' || !/^\+?[0-9 ()-]{9,20}$/.test(customer.phone)) {
    return res.status(400).json({ error: 'Enter a valid name and phone number.' });
  }
  if (!delivery || !allowedCities.includes(delivery.city) ||
      !['subcity', 'woreda', 'landmark'].every((key) => typeof delivery[key] === 'string' && delivery[key].trim().length > 0 && delivery[key].length <= 160)) {
    return res.status(400).json({ error: 'Enter a supported city, sub-city, woreda, and landmark.' });
  }
  if (items.some((item) => !item || typeof item !== 'object' || Array.isArray(item))) {
    return res.status(400).json({ error: 'Each item must include a product ID and quantity.' });
  }
  const normalizedItems = items.map(({ productId, quantity }) => ({ productId, quantity: Number(quantity) }));
  if (normalizedItems.some((item) => typeof item.productId !== 'string' || !/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(item.productId) || !Number.isInteger(item.quantity) || item.quantity < 1 || item.quantity > 20) ||
      new Set(normalizedItems.map((item) => item.productId)).size !== normalizedItems.length) {
    return res.status(400).json({ error: 'Each product needs a valid ID and a quantity between 1 and 20.' });
  }

  const normalizedCustomer = { name: customer.name.trim(), phone: customer.phone.trim() };
  const normalizedDelivery = {
    city: delivery.city,
    subcity: delivery.subcity.trim(),
    woreda: delivery.woreda.trim(),
    landmark: delivery.landmark.trim(),
  };
  const fingerprint = checkoutFingerprint({ items: normalizedItems, customer: normalizedCustomer, delivery: normalizedDelivery });
  const authUserId = req.user?.sub ?? null;
  const client = await pool.connect();
  let order;
  let reference;
  let returnToken;
  let reusedOrder = false;
  let existingCheckoutUrl = null;
  try {
    await client.query('BEGIN');
    // Serialize retries using the same key, including requests arriving on
    // different serverless instances.
    await client.query('SELECT pg_advisory_xact_lock(hashtext($1))', [idempotencyKey]);
    const existing = await client.query(
      `SELECT o.id, o.status, o.total_cents, o.currency, o.checkout_fingerprint,
              p.merchant_reference, p.status AS payment_status, p.checkout_url, p.checkout_expires_at
       FROM orders o JOIN payment_attempts p ON p.order_id=o.id
       WHERE o.checkout_idempotency_key=$1
       ORDER BY p.created_at DESC LIMIT 1 FOR UPDATE OF o,p`,
      [idempotencyKey],
    );
    if (existing.rows[0]) {
      const previous = existing.rows[0];
      if (previous.checkout_fingerprint !== fingerprint) {
        await client.query('ROLLBACK');
        client.release();
        return res.status(409).json({ error: 'This checkout key was already used for different order details.', code: 'IDEMPOTENCY_KEY_REUSED' });
      }
      if (previous.status !== 'payment_pending' || !['initializing', 'pending'].includes(previous.payment_status) ||
          (previous.checkout_expires_at && new Date(previous.checkout_expires_at).getTime() <= Date.now())) {
        await client.query('ROLLBACK');
        client.release();
        return res.status(409).json({ error: 'This checkout has expired. Submit again to start a new checkout.', code: 'IDEMPOTENCY_KEY_CLOSED' });
      }
      order = { id: previous.id, status: previous.status, total_cents: previous.total_cents, currency: previous.currency };
      reference = previous.merchant_reference;
      returnToken = issueOrderReturnToken(order.id);
      existingCheckoutUrl = previous.checkout_url;
      reusedOrder = true;
      await client.query('COMMIT');
    } else {
    const ids = normalizedItems.map((item) => item.productId);
    const { rows: products } = await client.query(
      `SELECT id, name, price_cents, stock_count FROM products
       WHERE id = ANY($1::uuid[]) AND published = true ORDER BY id FOR UPDATE`, [ids],
    );
    if (products.length !== ids.length) throw Object.assign(new Error('One or more products are no longer available.'), { status: 409 });
    const byId = new Map(products.map((product) => [product.id, product]));
    let subtotal = 0;
    for (const item of normalizedItems) {
      const product = byId.get(item.productId);
      if (product.stock_count < item.quantity) throw Object.assign(new Error(`${product.name} does not have enough stock.`), { status: 409 });
      subtotal += Number(product.price_cents) * item.quantity;
    }
    const fee = siteDelivery.deliveryFeesCents[delivery.city] ?? 50000;
    const total = subtotal + fee;
    const contact = encryptPII(normalizedCustomer);
    const customerRecord = await resolveCustomer(client, {
      authUserId,
      phoneHash: contactLookupHash(normalizedCustomer.phone),
      nameCiphertext: encryptPII({ name: normalizedCustomer.name }),
      phoneCiphertext: encryptPII({ phone: normalizedCustomer.phone }),
    });
    if (!customerRecord || customerRecord.status !== 'active') {
      throw Object.assign(new Error('This customer account cannot place orders. Contact support for help.'), { status: 403 });
    }
    const address = encryptPII(normalizedDelivery);
    const inserted = await client.query(
      `INSERT INTO orders (customer_id, customer_ciphertext, delivery_ciphertext, currency, subtotal_cents, delivery_fee_cents, total_cents, status,
         checkout_idempotency_key, checkout_fingerprint, reservation_expires_at)
       VALUES ($1, $2, $3, 'ETB', $4, $5, $6, 'payment_pending', $7, $8, now() + interval '24 hours')
       RETURNING id, status, total_cents, currency`,
      [customerRecord.id, contact, address, subtotal, fee, total, idempotencyKey, fingerprint],
    );
    order = inserted.rows[0];
    // A guest cannot use the order UUID alone to read payment status; this
    // short-lived HMAC token travels in the Chapa return URL instead.
    returnToken = issueOrderReturnToken(order.id);
    for (const item of normalizedItems) {
      const product = byId.get(item.productId);
      await client.query(
        `INSERT INTO order_items (order_id, product_id, product_name_snapshot, quantity, unit_price_cents)
         VALUES ($1, $2, $3, $4, $5)`,
        [order.id, product.id, product.name, item.quantity, product.price_cents],
      );
      await client.query('UPDATE products SET stock_count = stock_count - $1 WHERE id = $2', [item.quantity, product.id]);
    }
    reference = newMerchantReference();
    await client.query(
      `INSERT INTO payment_attempts (order_id, provider, merchant_reference, amount_cents, currency, status)
       VALUES ($1, 'chapa', $2, $3, 'ETB', 'initializing')`,
      [order.id, reference, total],
    );
    await client.query('COMMIT');
    }
  } catch (error) {
    await client.query('ROLLBACK').catch(() => {});
    client.release();
    return next(error);
  }
  client.release();

  if (existingCheckoutUrl) {
    return res.status(200).json({ order: { ...order, total_cents: Number(order.total_cents) }, checkoutUrl: existingCheckoutUrl, returnToken });
  }

  try {
    const payment = await initializeHostedPayment({
      amountCents: Number(order.total_cents),
      merchantReference: reference,
      orderId: order.id,
      returnToken,
    });
    const client = await pool.connect();
    try {
      await client.query('BEGIN');
      await client.query(
        `UPDATE payment_attempts SET status='pending',checkout_url=$1,checkout_expires_at=$2
         WHERE merchant_reference=$3 AND status IN ('initializing','pending')`,
        [payment.checkoutUrl, payment.expiresAt, reference],
      );
      await client.query('UPDATE orders SET reservation_expires_at=$1 WHERE id=$2 AND status=\'payment_pending\'', [payment.expiresAt, order.id]);
      await client.query('COMMIT');
    } catch (saveError) {
      await client.query('ROLLBACK').catch(() => {});
      saveError.retryable = true;
      throw saveError;
    } finally { client.release(); }
    res.status(reusedOrder ? 200 : 201).json({
      order: { ...order, total_cents: Number(order.total_cents) },
      checkoutUrl: payment.checkoutUrl,
      returnToken,
    });
  } catch (error) {
    // Network and provider failures may happen after Chapa accepted the
    // idempotent operation. Keep the reservation; the same client key can retry.
    if (error.retryable) {
      return next(error);
    }
    const releaseClient = await pool.connect();
    try {
      await releaseClient.query('BEGIN');
      const failedAttempt = await releaseClient.query(
        `UPDATE payment_attempts SET status = 'initialization_failed'
         WHERE merchant_reference = $1 AND status = 'initializing' RETURNING order_id`, [reference],
      );
      if (failedAttempt.rowCount) {
        await releaseClient.query("UPDATE orders SET status = 'payment_failed' WHERE id = $1 AND status = 'payment_pending'", [order.id]);
        await releaseClient.query(
          `UPDATE products p SET stock_count = p.stock_count + oi.quantity
           FROM order_items oi WHERE oi.order_id = $1 AND oi.product_id = p.id`, [order.id],
        );
      }
      await releaseClient.query('COMMIT');
    } catch (releaseError) {
      await releaseClient.query('ROLLBACK').catch(() => {});
      console.error('Failed to release stock after checkout initialization error:', releaseError.message);
    } finally {
      releaseClient.release();
    }
    next(error);
  }
});

ordersRouter.get('/:id/payment-status', async (req, res, next) => {
  const orderId = req.params.id;
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(orderId)) {
    return res.status(400).json({ error: 'Invalid order ID.' });
  }
  // An order UUID alone must never reveal payment state. Signed-in users must
  // own the order; guests must present the short-lived token from their return URL.
  const returnToken = req.headers['x-order-token'] || req.query.token;
  const hasValidReturnToken = verifyOrderReturnToken(returnToken, orderId);
  const params = [orderId];
  let ownerClause = '';
  if (!hasValidReturnToken) {
    if (!req.user) {
      return res.status(401).json({ error: 'Sign in or use your checkout return link to view this payment.' });
    }
    ownerClause = 'AND c.auth_user_id = $2';
    params.push(req.user.sub);
  }
  try {
    const { rows } = await pool.query(
      `SELECT o.id AS order_id, o.status AS order_status, o.total_cents, o.currency,
              p.merchant_reference, p.status AS payment_status
       FROM orders o
       JOIN customers c ON c.id = o.customer_id
       JOIN payment_attempts p ON p.order_id = o.id
       WHERE o.id = $1 ${ownerClause}
       ORDER BY p.created_at DESC LIMIT 1`, params,
    );
    if (!rows[0]) return res.status(404).json({ error: 'Order not found.' });
    const attempt = rows[0];
    if (attempt.payment_status === 'pending' || attempt.payment_status === 'initializing') {
      const verified = await verifyHostedPayment(attempt.merchant_reference);
      const matches = verified.status === 'SUCCESS' && verified.merchant_reference === attempt.merchant_reference &&
        verified.currency === attempt.currency && Number(verified.amount) === Number(attempt.total_cents);
      if (matches) {
        const client = await pool.connect();
        try {
          await client.query('BEGIN');
          await client.query("UPDATE payment_attempts SET status = 'success', chapa_reference = $1, verified_at = now() WHERE merchant_reference = $2 AND status <> 'success'", [verified.chapa_reference, attempt.merchant_reference]);
          await client.query("UPDATE orders SET status = 'paid', paid_at = COALESCE(paid_at, now()) WHERE id = $1 AND status = 'payment_pending'", [attempt.order_id]);
          await client.query('COMMIT');
        } catch (error) {
          await client.query('ROLLBACK').catch(() => {});
          throw error;
        } finally {
          client.release();
        }
        attempt.order_status = 'paid';
        attempt.payment_status = 'success';
      } else if (['FAILED', 'CANCELLED', 'INCOMPLETE', 'BLOCKED'].includes(verified.status)) {
        const client = await pool.connect();
        try {
          await client.query('BEGIN');
          const failedAttempt = await client.query("UPDATE payment_attempts SET status = 'failed', verified_at = now() WHERE merchant_reference = $1 AND status NOT IN ('success','failed') RETURNING id", [attempt.merchant_reference]);
          if (failedAttempt.rowCount) {
            const failed = await client.query("UPDATE orders SET status = 'payment_failed' WHERE id = $1 AND status = 'payment_pending' RETURNING id", [attempt.order_id]);
            if (failed.rowCount) {
              await client.query(
                `UPDATE products p SET stock_count = p.stock_count + oi.quantity
                 FROM order_items oi WHERE oi.order_id = $1 AND oi.product_id = p.id`, [attempt.order_id],
              );
            }
            attempt.order_status = 'payment_failed';
            attempt.payment_status = 'failed';
          }
          await client.query('COMMIT');
        } catch (error) {
          await client.query('ROLLBACK').catch(() => {});
          throw error;
        } finally {
          client.release();
        }
      }
    }
    res.json({ orderId: attempt.order_id, orderStatus: attempt.order_status, paymentStatus: attempt.payment_status, totalCents: Number(attempt.total_cents), currency: attempt.currency });
  } catch (error) {
    next(error);
  }
});
