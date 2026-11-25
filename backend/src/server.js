const app = require('./app');
const env = require('./config/env');
const { sequelize } = require('./models');

(async () => {
  try {
    await sequelize.authenticate();
  } catch (e) {
    console.error(`✖ Não foi possível conectar ao banco (${env.db.dialect}): ${e.message}`);
    console.error('  Confira o arquivo .env e rode "npm run db:setup" e "npm run db:seed".');
    process.exit(1);
  }
  app.listen(env.port, () => console.log(`✔ API Ocorrência+ em http://localhost:${env.port}/api (banco: ${env.db.dialect})`));
})();
