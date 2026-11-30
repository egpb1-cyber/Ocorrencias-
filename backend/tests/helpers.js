process.env.NODE_ENV = 'test';

const request = require('supertest');
const app = require('../src/app');
const { pool, query } = require('../src/config/database');
const { camelizeRows } = require('../src/utils/db');
const { semear } = require('../src/database/seed');

const SENHA = 'senha123';
const api = () => request(app);

async function loginComo(matricula, senha = SENHA) {
  const r = await api().post('/api/auth/login').send({ matricula, senha });
  return r.body.token;
}
const auth = (token) => ({ Authorization: `Bearer ${token}` });
const alunoPorMatricula = async (matricula) => {
  const result = await query('SELECT * FROM alunos WHERE matricula = $1', [matricula]);
  return camelizeRows(result.rows)[0];
};

const dados = (alunoId, extra = {}) => ({
  alunoId, tipo: 'atraso', gravidade: 'leve', descricao: 'Chegou atrasado.', data: '2026-11-01', ...extra,
});

module.exports = { api, auth, loginComo, semear, pool, query, alunoPorMatricula, dados, SENHA };
