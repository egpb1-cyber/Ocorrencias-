process.env.NODE_ENV = 'test';
process.env.DB_DIALECT = process.env.DB_DIALECT || 'sqlite';
process.env.DB_STORAGE = process.env.DB_STORAGE || './storage/test.sqlite';

const request = require('supertest');
const app = require('../src/app');
const { sequelize, Aluno, Turma, Ocorrencia } = require('../src/models');
const { semear } = require('../src/database/seed');

const SENHA = 'senha123';
const api = () => request(app);

async function loginComo(matricula, senha = SENHA) {
  const r = await api().post('/api/auth/login').send({ matricula, senha });
  return r.body.token;
}
const auth = (token) => ({ Authorization: `Bearer ${token}` });
const alunoPorMatricula = (m) => Aluno.findOne({ where: { matricula: m } });

const dados = (alunoId, extra = {}) => ({
  alunoId, tipo: 'atraso', gravidade: 'leve', descricao: 'Chegou atrasado.', data: '2026-11-01', ...extra,
});

module.exports = { api, auth, loginComo, semear, sequelize, Aluno, Turma, Ocorrencia, alunoPorMatricula, dados, SENHA };
