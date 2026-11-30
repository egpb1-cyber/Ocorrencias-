const app = require('./app');
const env = require('./config/env');
const { pool } = require('./config/database');

(async () => {
  try {
    await pool.query('SELECT 1');
  } catch (e) {
    console.error(`✖ Não foi possível conectar ao PostgreSQL: ${e.message}`);
    console.error('  Confira DATABASE_URL e execute "npm run db:setup".');
    process.exit(1);
  }
  const port = Number(process.env.PORT) || env.port;
  app.listen(port, () => console.log(`✔ API Ocorrência+ em http://localhost:${port}/api (banco: PostgreSQL)`));
})();
