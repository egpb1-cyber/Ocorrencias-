const { sequelize } = require('../models');
const { criarTriggers } = require('./triggers');
const { DataTypes } = require('sequelize');

async function atualizarCamposTurma() {
  const queryInterface = sequelize.getQueryInterface();
  const colunas = await queryInterface.describeTable('turmas');
  if (!colunas.ano_letivo) {
    await queryInterface.addColumn('turmas', 'ano_letivo', {
      type: DataTypes.INTEGER,
      allowNull: false,
      defaultValue: new Date().getFullYear(),
    });
  }
  if (!colunas.status) {
    await queryInterface.addColumn('turmas', 'status', {
      type: DataTypes.ENUM('ativo', 'inativo'),
      allowNull: false,
      defaultValue: 'ativo',
    });
  }
}

async function preparar({ force = false } = {}) {
  await sequelize.sync({ force });
  await atualizarCamposTurma();
  await criarTriggers(sequelize);
}

module.exports = { preparar };

if (require.main === module) {
  const force = process.argv.includes('--force');
  preparar({ force })
    .then(() => { console.log(`✔ Banco pronto (${sequelize.getDialect()})${force ? ' — recriado do zero' : ''}.`); return sequelize.close(); })
    .catch((e) => { console.error('✖ Falha ao preparar o banco:', e.message); process.exit(1); });
}
