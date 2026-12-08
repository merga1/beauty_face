# Beauty Face

Beauty Face is an Ethiopia-focused cosmetics storefront and skin-safety platform. This repository starts the web MVP with **React**, **Node.js/Express**, and **PostgreSQL**. The interface is responsive and designed for mobile-first use.

## What is in the first build

- Browse and filter a sample cosmetics catalog.
- Add items to a browser-session cart and submit an order.
- Initiate Chapa hosted checkout from the server when a Chapa test key is configured.
- Verify payment server-side and accept signed, idempotent Chapa payment webhooks.
- Request a consultation callback using encrypted contact details. This is a pilot waitlist, not a live medical service.
- Manage products, suppliers, clinicians, riders, orders, customers, callback requests, safety reports, articles, delivery settings, and administrator accounts from a protected `/admin` workspace.
- Review administrator actions in an audit log. Customer contact, delivery details, rider phone numbers, license numbers, callback contacts, and safety reports are encrypted before storage.
- Review the product requirements, system design, API list, AI plan, MVP roadmap, safety risks, and Addis Ababa/Adama launch plan in `docs/`.

The catalog rows are illustrative demo listings. They are not endorsements, EFDA approvals, or verified stock. Camera analysis, diagnosis, prescription, live chat/video, and a rider-facing app are not implemented. Customer sign-in is available through Supabase Auth; the API verifies the access token and links signed-in users to their orders (see `docs/auth-policy.md`). Admin order fulfillment and rider assignment are available in the admin workspace.

## Requirements

- Node.js 22.12 or newer (or 20.19 or newer) and npm.
- PostgreSQL 15 or newer.
- A 32-byte base64 key for encrypting customer contact and delivery details.
- A Supabase project for Auth, using the transaction pooler (port 6543) for PostgreSQL.
- Optional Chapa **test** private key and webhook secret for checkout integration.

## Local setup (PowerShell)

1. Create a local PostgreSQL database named `beauty_face`.
2. Copy `.env.example` to the root `.env` for **server** settings, and `frontend/.env.example` to `frontend/.env` for **client** settings. Server settings include `DATABASE_URL` (transaction pooler, `postgres.<project-ref>` user, port 6543), `PGSSL=true`, `PII_ENCRYPTION_KEY`, `WEB_ORIGIN`, `SUPABASE_URL`, and `ORDER_RETURN_TOKEN_SECRET`. Client settings are only `VITE_SUPABASE_URL` (project base URL — no `/rest/v1/`, no trailing slash) and `VITE_SUPABASE_ANON_KEY` from the same project. Never put a service-role key in a `VITE_` variable. Keep both `.env` files out of source control.
3. Apply the database migrations with the tracked runner, then run it again to confirm it reports nothing pending:

   ```powershell
   node .\backend\check-db.js
   npm run migrate
   npm run migrate
   ```

   The runner applies `001`–`004` in order and records each in `schema_migrations`. `004` adds `customers.auth_user_id` for Supabase identity linkage.

4. Set `ADMIN_BOOTSTRAP_EMAIL`, `ADMIN_BOOTSTRAP_NAME`, and a unique `ADMIN_BOOTSTRAP_PASSWORD` of at least 14 characters in the server environment. Create the first administrator once, then remove the bootstrap password from that environment:

   ```powershell
   npm run admin:bootstrap
   ```

   Sign in at `http://localhost:5173/admin`. Every active administrator has full access. Existing administrators can add or deactivate other admin accounts from the dashboard.

5. In Supabase → Authentication → URL Configuration, set the Site URL to your deployed Vercel domain and allow-list both Vercel and local development:

   ```text
   https://<your-vercel-project>.vercel.app
   https://<your-vercel-project>.vercel.app/**
   http://localhost:5173/**
   ```

   For Vercel deployment, `vercel.json` builds `frontend/dist` and routes `/api/*` to `api/index.mjs` on the same origin. Configure all server and `VITE_*` environment variables in Vercel Project Settings (leave `VITE_API_BASE` unset so frontend calls `/api/*` on the same origin).

6. Install dependencies, rebuild the frontend (Vite inlines `VITE_*` values at build time), and run the app:

   ```powershell
   npm install
   npm run build
   npm run dev
   ```

The React app is served on `http://localhost:5173` and the API on `http://localhost:4000`. Keep the app and API on the same origin, or put them behind a same-origin reverse proxy, so the secure admin session cookie works. Configure a valid public HTTPS webhook URL ending in `/api/webhooks/chapa` in Chapa before relying on payment notifications. The app also checks payment status after the hosted checkout redirects back.

Generate a local encryption key with Node.js:

```powershell
node -e "console.log(require('node:crypto').randomBytes(32).toString('base64'))"
```

Use a managed secret store and a managed PostgreSQL service configured for encryption at rest and TLS before handling real users. Never put a live Chapa key in the frontend.

## MVP status

This is a scaffold for product review and integration work, not a production-ready medical or commerce service. Admin accounts currently share full privileges; there are no fine-grained roles. Payment state remains read-only and must come from Chapa verification. Refund processing, rider self-service, and clinical workflows are not implemented. Chapa test credentials, the Supabase redirect allow-list, and a single deployment target must be confirmed before a closed pilot. Consult `docs/product-plan.md` and `docs/system-design.md` before enabling live orders, medical consultations, image collection, or real payments.
