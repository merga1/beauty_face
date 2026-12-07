BEGIN;

-- Link a Supabase user (the JWT `sub`) to a local customer record.
-- Guest checkout remains allowed (see docs/auth-policy.md), so this stays NULL
-- for guests. PostgreSQL UNIQUE permits multiple NULLs, so no partial index is
-- needed; phone_lookup_hash keeps its own UNIQUE constraint as a merge signal.
ALTER TABLE customers ADD COLUMN IF NOT EXISTS auth_user_id UUID UNIQUE;

-- Explicit lookup index for owner-scoped order queries.
CREATE INDEX IF NOT EXISTS customers_auth_user_idx ON customers (auth_user_id);

COMMIT;
