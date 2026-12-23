import cors from 'cors';
import express from 'express';
import rateLimit from 'express-rate-limit';
import helmet from 'helmet';
import path from 'node:path';
import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { pool } from './db.js';
import { publicConfig } from './config.js';
import { getAllowedOrigins } from './admin-auth.js';
import { productsRouter } from './routes/products.js';
import { consultationsRouter } from './routes/consultations.js';
import { ordersRouter } from './routes/orders.js';
import { webhooksRouter } from './routes/webhooks.js';
import { adminRouter } from './routes/admin.js';
import { articlesRouter } from './routes/articles.js';
import { safetyReportsRouter } from './routes/safety-reports.js';
import { orderReconciliationRouter } from './routes/order-reconciliation.js';

/** Build the Express application for either Vercel Serverless or standalone Node execution. */
export function createApp({ serveStatic = false } = {}) {
  const app = express();
  const allowedOrigins = getAllowedOrigins();

  app.disable('x-powered-by');
  // Vercel and reverse proxies terminate TLS; trust one hop so rate limits and client IPs are correct.
  app.set('trust proxy', 1);
  app.use(helmet({
    contentSecurityPolicy: false, // Allow inline styles and external scripts like Vite builds
  }));
  app.use(cors({
    origin(origin, callback) {
      if (!origin || allowedOrigins.includes(origin)) return callback(null, true);
      return callback(Object.assign(new Error('This request origin is not allowed.'), { status: 403 }));
    },
    credentials: true,
    methods: ['GET', 'POST', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'X-CSRF-Token', 'Authorization', 'X-Order-Token', 'Idempotency-Key'],
  }));
  app.use('/api', rateLimit({ windowMs: 60_000, limit: 120, standardHeaders: 'draft-7', legacyHeaders: false }));
  app.use('/api/webhooks', express.raw({ type: 'application/json', limit: '64kb' }), webhooksRouter);

  const jsonParser = express.json({ limit: '32kb' });
  // Product create/update can include a base64-encoded image, so those routes get
  // a larger body limit while every other endpoint keeps the tight default.
  // A 3 MiB image expands to about 4 MiB in a base64 JSON body, staying below
  // Vercel Functions' default 4.5 MB request payload limit.
  const imageParser = express.json({ limit: '4.25mb' });
  app.use((req, res, next) => (
    req.path.startsWith('/api/admin/products') ? imageParser(req, res, next) : jsonParser(req, res, next)
  ));

  app.use('/api/admin/auth/login', rateLimit({ windowMs: 15 * 60_000, limit: 8, standardHeaders: 'draft-7', legacyHeaders: false }));
  app.use('/api/admin', adminRouter);
  app.use('/api/consultation-requests', rateLimit({ windowMs: 60 * 60_000, limit: 8, standardHeaders: 'draft-7', legacyHeaders: false }));
  app.post('/api/orders', rateLimit({ windowMs: 60 * 60_000, limit: 10, standardHeaders: 'draft-7', legacyHeaders: false }));
  app.use('/api/safety-reports', rateLimit({ windowMs: 60 * 60_000, limit: 5, standardHeaders: 'draft-7', legacyHeaders: false }));

  app.get('/api/health', async (_req, res) => {
    try {
      await pool.query('SELECT 1');
      res.json({ status: 'ok', database: 'connected' });
    } catch (error) {
      console.error('Health check failed:', error.code || '', error.message);
      res.status(503).json({ status: 'unavailable', database: 'disconnected' });
    }
  });
  app.get('/api/config/public', async (_req, res, next) => {
    try { res.json(await publicConfig()); } catch (error) { next(error); }
  });
  app.use('/api/products', productsRouter);
  app.use('/api/articles', articlesRouter);
  app.use('/api/safety-reports', safetyReportsRouter);
  app.use('/api/cron/reconcile-orders', orderReconciliationRouter);
  app.use('/api/consultation-requests', consultationsRouter);
  app.use('/api/orders', ordersRouter);
  app.use('/api', (_req, res) => res.status(404).json({ error: 'Not found.' }));

  // In standalone Node mode, serve the built public storefront. The admin site
  // is a separate frontend deployment that calls this same API.
  // On Vercel, static assets and SPA rewrites are served directly by the CDN.
  if (serveStatic) {
    const webDist = fileURLToPath(new URL('../../frontend/dist/', import.meta.url));
    if (existsSync(path.join(webDist, 'index.html'))) {
      app.use(express.static(webDist, { index: false, maxAge: '1h' }));
      app.get('/{*splat}', (_req, res) => res.sendFile(path.join(webDist, 'index.html')));
    }
  }

  app.use((_req, res) => res.status(404).json({ error: 'Not found.' }));
  app.use((error, _req, res, _next) => {
    if (error.code === '23505') {
      return res.status(409).json({ error: 'A record with that unique value already exists.' });
    }
    if (error.code === '23503') {
      return res.status(409).json({ error: 'This record is still referenced by other data.' });
    }
    if (error.code === '22P02') {
      return res.status(400).json({ error: 'Invalid identifier or value format.' });
    }
    if (error.type === 'entity.too.large' || Number(error.status) === 413) {
      return res.status(413).json({ error: 'The request payload is too large. Product images must be 3 MB or smaller.' });
    }
    const status = Number(error.status) || 500;
    if (status >= 500) console.error('Request failed:', error.message);
    res.status(status).json({ error: error.publicMessage || (status >= 500 ? 'The request could not be completed.' : error.message) });
  });

  return app;
}
