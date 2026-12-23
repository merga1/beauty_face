import { Router } from 'express';
import { pool } from '../db.js';
import { verifyHostedPayment } from '../chapa.js';
import { constantTimeStringEqual } from '../security.js';

export const orderReconciliationRouter = Router();
const TERMINAL_FAILURES = new Set(['FAILED', 'CANCELLED', 'INCOMPLETE', 'BLOCKED']);

orderReconciliationRouter.get('/', async (req, res, next) => {
  const secret = process.env.CRON_SECRET;
  if (!secret) return res.status(503).json({ error: 'Order reconciliation is not configured.' });
  if (!constantTimeStringEqual(req.get('authorization') || '', `Bearer ${secret}`)) {
    return res.status(401).json({ error: 'Unauthorized.' });
  }

  try {
    const { rows } = await pool.query(
      `SELECT o.id AS order_id,o.status AS order_status,o.total_cents,o.currency,
              p.id AS attempt_id,p.merchant_reference,p.amount_cents,p.currency AS attempt_currency
       FROM orders o JOIN payment_attempts p ON p.order_id=o.id
       WHERE o.status='payment_pending' AND p.status IN ('initializing','pending')
         AND COALESCE(p.checkout_expires_at,o.reservation_expires_at,p.created_at + interval '24 hours') <= now()
       ORDER BY p.checkout_expires_at NULLS FIRST LIMIT 5`,
    );
    const outcomes = await Promise.all(rows.map(async (attempt) => {
      let verified;
      try {
        verified = await verifyHostedPayment(attempt.merchant_reference);
      } catch (error) {
        if (!error.notFound) return { type: 'retry', orderId: attempt.order_id };
        verified = { status: 'FAILED' };
      }

      const matches = verified.status === 'SUCCESS' &&
        verified.merchant_reference === attempt.merchant_reference &&
        verified.currency === attempt.attempt_currency &&
        Number(verified.amount) === Number(attempt.amount_cents) &&
        Number(attempt.amount_cents) === Number(attempt.total_cents);

      if (matches) {
        const client = await pool.connect();
        try {
          await client.query('BEGIN');
          const changed = await client.query(
            `UPDATE payment_attempts SET status='success',chapa_reference=$1,verified_at=now()
             WHERE id=$2 AND status IN ('initializing','pending') RETURNING order_id`,
            [verified.chapa_reference, attempt.attempt_id],
          );
          if (changed.rowCount) {
            await client.query("UPDATE orders SET status='paid',paid_at=COALESCE(paid_at,now()) WHERE id=$1 AND status='payment_pending'", [attempt.order_id]);
          }
          await client.query('COMMIT');
          return { type: changed.rowCount ? 'paid' : 'unchanged', orderId: attempt.order_id };
        } catch (error) {
          await client.query('ROLLBACK').catch(() => {});
          throw error;
        } finally { client.release(); }
      }

      if (TERMINAL_FAILURES.has(verified.status)) {
        const client = await pool.connect();
        try {
          await client.query('BEGIN');
          const changed = await client.query(
            `UPDATE payment_attempts SET status='failed',verified_at=now()
             WHERE id=$1 AND status IN ('initializing','pending') RETURNING id`,
            [attempt.attempt_id],
          );
          if (changed.rowCount) {
            const failed = await client.query(
              "UPDATE orders SET status='payment_failed' WHERE id=$1 AND status='payment_pending' RETURNING id",
              [attempt.order_id],
            );
            if (failed.rowCount) {
              await client.query(
                `UPDATE products p SET stock_count=p.stock_count+oi.quantity
                 FROM order_items oi WHERE oi.order_id=$1 AND oi.product_id=p.id`,
                [attempt.order_id],
              );
            }
          }
          await client.query('COMMIT');
          return { type: changed.rowCount ? 'failed' : 'unchanged', orderId: attempt.order_id };
        } catch (error) {
          await client.query('ROLLBACK').catch(() => {});
          throw error;
        } finally { client.release(); }
      }

      // Keep stock reserved while Chapa still reports a non-final state.
      return { type: 'pending', orderId: attempt.order_id };
    }));

    res.json({
      checked: rows.length,
      paid: outcomes.filter((item) => item.type === 'paid').length,
      failed: outcomes.filter((item) => item.type === 'failed').length,
      stillPending: outcomes.filter((item) => item.type === 'pending').length,
      retry: outcomes.filter((item) => item.type === 'retry').length,
    });
  } catch (error) { next(error); }
});
