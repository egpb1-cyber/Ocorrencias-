const { sequelize } = require('../models');
const { criarTriggers } = require('./triggers');

async function preparar({ force = false } = {}) {
  await sequelize.sync({ force });
  await criarTriggers(sequelize);
}

module.exports = { preparar };

if (require.main === module) {
  const force = process.argv.includes('--force');
  preparar({ force })
    .then(() => { console.log(`✔ Banco pronto (${sequelize.getDialect()})${force ? ' — recriado do zero' : ''}.`); return sequelize.close(); })
    .catch((e) => { console.error('✖ Falha ao preparar o banco:', e.message); process.exit(1); });
}
