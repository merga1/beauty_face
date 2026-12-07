# Customer identity and order ownership

Decision required by the audit slide "Connect customer auth to orders" (step 6).

## Decision

**Guest checkout stays enabled.** A signed-in user can also check out; their
Supabase access token links the order to a local customer record. Guests are
identified only by a short-lived signed return token.

This keeps the existing checkout flow working while closing the enumeration
gap: an order UUID by itself can no longer reveal payment state.

## Consequences

- `customers.auth_user_id` is **nullable**. PostgreSQL `UNIQUE` already permits
  multiple NULL values, so no partial index is required. `phone_lookup_hash`
  keeps its own UNIQUE constraint and acts as the merge signal.
- A signed-in checkout upserts by `auth_user_id`. If that phone hash already
  belongs to a *different* auth user, the API returns **409** and asks the user
  to confirm the merge with support. It never silently reassigns the record.
- A guest checkout keeps the original phone-hash upsert. If that guest record
  later signs in, it is linked to the Supabase user rather than duplicated.
- `GET /api/orders/:id/payment-status` requires either (a) a verified Supabase
  token whose `sub` owns the order, or (b) the HMAC return token issued with the
  order and carried in the Chapa return URL as `?token=` / `X-Order-Token`.
  The token expires after 24 hours and is scoped to one order ID.
- `GET /api/orders` returns only the signed-in user's orders, with status,
  totals, and item snapshots. It never returns decrypted addresses or phones.
- Suspending a customer (admin `PATCH /api/admin/customers/:id`) still blocks
  new orders; for signed-in checkouts the status check now runs against the
  auth-linked record. Erasing a customer also revokes the Supabase user through
  the Admin API, so "deleted" means deleted in both systems.

## Trust boundary

Supabase proves identity. Express verifies the token (signature, `iss`, `exp`)
against the project JWKS and owns all authorization. Database connections use
the `postgres` role directly, so Supabase row-level security does not protect
these tables — all ownership checks live in the API.

## Configuration

Server only (root `.env`, never `VITE_*`):

| Variable | Purpose |
| --- | --- |
| `SUPABASE_URL` | Project base URL; locates JWKS and validates `iss` |
| `SUPABASE_JWT_SECRET` | Legacy HS256 projects only; leave empty for JWKS |
| `SUPABASE_SERVICE_ROLE_KEY` | Admin API user revocation on account deletion |
| `ORDER_RETURN_TOKEN_SECRET` | HMAC secret for guest return tokens |

Client only (`frontend/.env`): `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY`.
The service-role key must never appear in any `VITE_` variable — everything
prefixed `VITE_` is inlined into the browser bundle at build time.
