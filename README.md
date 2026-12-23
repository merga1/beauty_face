# Beauty Face

Beauty Face is an Ethiopia-focused cosmetics storefront and skin-safety platform. This repository starts the web MVP with **React**, **Node.js/Express**, and **PostgreSQL**. The interface is responsive and designed for mobile-first use.

## What is in the first build

- Browse and filter a sample cosmetics catalog.
- Add items to a browser-session cart and submit an order.
- Initiate Chapa hosted checkout from the server when a Chapa test key is configured.
- Verify payment server-side and accept signed, idempotent Chapa payment webhooks.
- Request a consultation callback using encrypted contact details. This is a pilot waitlist, not a live medical service.
- Manage products, suppliers, clinicians, riders, orders, customers, callback requests, safety reports, articles, delivery settings, and administrator accounts from a separately hosted admin website.
- Review administrator actions in an audit log. Customer contact, delivery details, rider phone numbers, license numbers, callback contacts, and safety reports are encrypted before storage.
- Review the product requirements, system design, API list, AI plan, MVP roadmap, safety risks, and Addis Ababa/Adama launch plan in `docs/`.

The catalog rows are illustrative demo listings. They are not endorsements, EFDA approvals, or verified stock. Camera analysis, diagnosis, prescription, live chat/video, customer accounts, and a rider-facing app are not implemented. Checkout uses guest checkout with encrypted contact and delivery details. Admin order fulfillment and rider assignment are available in the admin workspace.

## Requirements

- Node.js 22.12 or newer (or 20.19 or newer) and npm.
- PostgreSQL 15 or newer.
- A 32-byte base64 key for encrypting customer contact and delivery details.
- Optional Chapa **test** private key and webhook secret for checkout integration.

## Local setup (PowerShell)

1. Set `DATABASE_URL` to your PostgreSQL connection string (for local PostgreSQL, create a `beauty_face` database and set `PGSSL=false`). For remote PostgreSQL with TLS, download the provider CA certificate and set `PGSSL_CA_FILE` locally or `PGSSL_CA_CERT` in your deployed API environment.
2. Copy `.env.example` to the root `.env` for **server** settings, `frontend/.env.example` to `frontend/.env` for the storefront, and `admin-site/.env.example` to `admin-site/.env` for the admin frontend. Server settings include `DATABASE_URL`, `PGSSL`, certificate verification, `PII_ENCRYPTION_KEY`, `WEB_ORIGIN`, `ADMIN_ORIGIN`, `ORDER_RETURN_TOKEN_SECRET`, and `CRON_SECRET`. Keep all `.env` files out of source control.
3. Apply the database migrations with the tracked runner, then run it again to confirm it reports nothing pending:

   ```powershell
   node .\backend\check-db.js
   npm run migrate
   npm run migrate
   ```

   The runner applies the SQL migrations in `database/migrations/` in order and records each in `schema_migrations` (`005` adds checkout idempotency and payment reservation expiry fields).

4. Set `ADMIN_BOOTSTRAP_EMAIL`, `ADMIN_BOOTSTRAP_NAME`, and a unique `ADMIN_BOOTSTRAP_PASSWORD` of at least 14 characters in the server environment. Create the first administrator once, then remove the bootstrap password from that environment:

   ```powershell
   npm run admin:bootstrap
   ```

   Sign in to the separate admin website at `http://localhost:5174`. Every active administrator has full access. Existing administrators can add or deactivate other admin accounts from the dashboard.

5. For free production deployment (**Neon + Render + Cloudflare Pages**):

   - **Database (Neon):** Create a free Neon PostgreSQL project (1 GB, no expiry). Copy its **pooled** `DATABASE_URL` and run migrations once from your terminal with that URL:
     ```powershell
     $env:DATABASE_URL="postgresql://..."
     $env:PGSSL="true"
     npm run migrate
     npm run admin:bootstrap
     ```
     *(Remove `ADMIN_BOOTSTRAP_PASSWORD` from the production environment afterward.)*
   - **Backend API (Render):** Create a Blueprint or Web Service from this repo using [`render.yaml`](render.yaml) (Frankfurt region, free plan, Node 22+, health check `/api/health`). Set `DATABASE_URL`, `WEB_ORIGIN`, `ADMIN_ORIGIN`, and `PII_ENCRYPTION_KEY` (a 32-byte base64 key). Keep `ADMIN_COOKIE_SAME_SITE=none` so cross-origin admin cookies and images work securely over HTTPS.
   - **Storefront (Cloudflare Pages):** Connect this repo with **Root directory** left empty (repo root so `shared/` resolves):
     - Build command: `npm run build`
     - Output directory: `frontend/dist`
     - Environment variable: `VITE_API_BASE=https://<your-api>.onrender.com`
   - **Admin Site (Cloudflare Pages — 2nd project):** Connect the same repo with **Root directory** left empty:
     - Build command: `npm run build:admin`
     - Output directory: `admin-site/dist`
     - Environment variable: `VITE_API_BASE=https://<your-api>.onrender.com`
   - **Daily Order Reconciliation (GitHub Actions):** In GitHub → Settings → Secrets and variables → Actions, add `API_BASE_URL` (`https://<your-api>.onrender.com`) and `CRON_SECRET` (matching Render). [`.github/workflows/reconcile-orders.yml`](.github/workflows/reconcile-orders.yml) runs daily at `00:00 UTC`.
   - Both `frontend/public/_redirects` and `admin-site/public/_redirects` route SPA paths (including Chapa's `/checkout/return`) to `index.html`.

6. Install dependencies, rebuild the frontend (Vite inlines `VITE_*` values at build time), and run the app:

   ```powershell
   npm install
   npm run build
   npm run dev
   ```

`npm run dev` starts the storefront on `http://localhost:5173`, the standalone admin site on `http://localhost:5174`, and the shared API on `http://localhost:4000`. The admin site uses the API’s credentialed CORS and CSRF-protected session endpoints. Configure a valid public HTTPS webhook URL ending in `/api/webhooks/chapa` in Chapa before relying on payment notifications. The storefront also checks payment status after hosted checkout redirects back.

To exercise checkout, set `CHAPA_PRIVATE_KEY` and `CHAPA_WEBHOOK_SECRET` to Chapa test credentials on the server and configure the webhook URL. Checkout returns `503` until the private key is set. The admin product image upload limit is 3 MB so its base64 JSON request stays under Vercel's default request limit.

Generate a local encryption key with Node.js:

```powershell
node -e "console.log(require('node:crypto').randomBytes(32).toString('base64'))"
```

Use a managed secret store and a managed PostgreSQL service configured for encryption at rest and TLS before handling real users. Never put a live Chapa key in the frontend.

## MVP status

This is a scaffold for product review and integration work, not a production-ready medical or commerce service. Admin accounts currently share full privileges; there are no fine-grained roles. Payment state remains read-only and must come from Chapa verification. Refund processing, rider self-service, and clinical workflows are not implemented. Chapa test credentials and a single deployment target must be confirmed before a closed pilot. Consult `docs/product-plan.md` and `docs/system-design.md` before enabling live orders, medical consultations, image collection, or real payments.

Run the automated unit tests with `npm test`. These cover security helpers; the database, Chapa, webhook, and admin flows still require configured integration testing before launch.
