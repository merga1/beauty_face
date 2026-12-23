import { createApp } from './app.js';
import { pool } from './db.js';

const port = Number(process.env.PORT || 4000);
const app = createApp({ serveStatic: true });

const server = app.listen(port, '0.0.0.0', () => {
  console.log(`Beauty Face API listening on ${port}`);
  pool.query('SELECT 1')
    .then(() => console.log('PostgreSQL connection verified.'))
    .catch((error) => console.error('PostgreSQL connection failed:', error.code || '', error.message));
});
const shutdown = () => server.close(() => pool.end().finally(() => process.exit(0)));
process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);
