BEGIN;

ALTER TABLE orders
  ADD COLUMN IF NOT EXISTS checkout_idempotency_key TEXT,
  ADD COLUMN IF NOT EXISTS checkout_fingerprint CHAR(64),
  ADD COLUMN IF NOT EXISTS reservation_expires_at TIMESTAMPTZ;

CREATE UNIQUE INDEX IF NOT EXISTS orders_checkout_idempotency_key_idx
  ON orders (checkout_idempotency_key)
  WHERE checkout_idempotency_key IS NOT NULL;
CREATE INDEX IF NOT EXISTS orders_payment_reservation_expiry_idx
  ON orders (reservation_expires_at)
  WHERE status = 'payment_pending';

ALTER TABLE payment_attempts
  ADD COLUMN IF NOT EXISTS checkout_url TEXT,
  ADD COLUMN IF NOT EXISTS checkout_expires_at TIMESTAMPTZ;

CREATE INDEX IF NOT EXISTS payment_attempts_checkout_expiry_idx
  ON payment_attempts (checkout_expires_at)
  WHERE status IN ('initializing', 'pending');

UPDATE orders
SET reservation_expires_at = created_at + interval '24 hours'
WHERE status = 'payment_pending' AND reservation_expires_at IS NULL;

UPDATE payment_attempts
SET checkout_expires_at = created_at + interval '24 hours'
WHERE status IN ('initializing', 'pending') AND checkout_expires_at IS NULL;

COMMIT;
