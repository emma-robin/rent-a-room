import env from './env.js';
import { Pool } from 'pg';

const pool = new Pool({
  host: env.db.host,
  port: env.db.port,
  user: env.db.user,
  password: env.db.password,
  database: env.db.database,
});

pool.on('connect', () => {
  console.log(`Connection successful for the ${env.db.database} database`);
});

pool.on('error', (err) => {
  console.error(`Error on client for ${env.db.database}`, err);
  process.exit(-1);
});

export default pool;