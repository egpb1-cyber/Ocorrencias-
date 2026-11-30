const fs = require('fs');
const path = require('path');
const { pool } = require('../config/database');

const schemaPath = path.resolve(__dirname, '../../schema.sql');
const tables = [
  'mensagens',
  'conversas',
  'relatorios',
  'ocorrencias',
  'professores_turmas',
  'alunos',
  'turmas',
  'usuarios',
];

async function preparar({ force = false } = {}) {
  if (force) {
    await pool.query(`DROP TABLE IF EXISTS ${tables.join(', ')} CASCADE`);
    await pool.query('DROP FUNCTION IF EXISTS bloquear_exclusao_ocorrencia() CASCADE');
    await pool.query('DROP FUNCTION IF EXISTS bloquear_alteracao_ocorrencia() CASCADE');
  }
  await pool.query(fs.readFileSync(schemaPath, 'utf8'));
}

module.exports = { preparar };

if (require.main === module) {
  const force = process.argv.includes('--force');
  preparar({ force })
    .then(() => { console.log(`✔ Banco PostgreSQL pronto${force ? ' — recriado do zero' : ''}.`); return pool.end(); })
    .catch((error) => { console.error('✖ Falha ao preparar o banco:', error.message); process.exit(1); });
}
