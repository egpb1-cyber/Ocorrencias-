const { query } = require('../config/database');
const { camelizeRows } = require('../utils/db');
const ErroApp = require('../utils/ErroApp');
const { turmasPermitidas } = require('./escopo.service');

async function listar(usuario) {
  const permitidas = await turmasPermitidas(usuario);
  if (permitidas !== null && !permitidas.length) return [];
  const values = [];
  const where = permitidas === null ? '' : 'WHERE t.id = ANY($1::uuid[])';
  if (permitidas !== null) values.push(permitidas);
  const result = await query(
    `SELECT t.*, COUNT(a.id)::INTEGER AS total_alunos
     FROM turmas t LEFT JOIN alunos a ON a.turma_id = t.id
     ${where} GROUP BY t.id ORDER BY t.ano ASC, t.nome ASC`,
    values,
  );
  return camelizeRows(result.rows).map((t) => ({
    id: t.id, nome: t.nome, ano: t.ano, anoLetivo: t.anoLetivo, status: t.status,
    turno: t.turno, totalAlunos: Number(t.totalAlunos),
  }));
}

async function criar({ nome, ano, anoLetivo, status, turno }) {
  const existing = await query('SELECT 1 FROM turmas WHERE nome = $1', [nome]);
  if (existing.rowCount) throw new ErroApp(409, 'CONFLITO', 'Já existe uma turma com este nome.');
  const result = await query(
    `INSERT INTO turmas (nome, ano, ano_letivo, status, turno)
     VALUES ($1, $2, COALESCE($3, EXTRACT(YEAR FROM CURRENT_DATE)::INTEGER), COALESCE($4, 'ativo'), COALESCE($5, 'manha'))
     RETURNING *`,
    [nome, ano, anoLetivo ?? null, status ?? null, turno ?? null],
  );
  const t = camelizeRows(result.rows)[0];
  return { id: t.id, nome: t.nome, ano: t.ano, anoLetivo: t.anoLetivo, status: t.status, turno: t.turno, totalAlunos: 0 };
}

async function listarProfessoresDaTurma(turmaId) {
  const turmaResult = await query('SELECT id FROM turmas WHERE id = $1', [turmaId]);
  if (!turmaResult.rowCount) throw new ErroApp(404, 'NAO_ENCONTRADO', 'Turma não encontrada.');
  const result = await query(
    `SELECT u.id, u.nome, u.matricula
     FROM usuarios u JOIN professores_turmas pt ON pt.professor_id = u.id
     WHERE pt.turma_id = $1 ORDER BY u.nome`,
    [turmaId],
  );
  return camelizeRows(result.rows);
}

async function vincularProfessor(turmaId, professorId) {
  const turma = await query('SELECT id FROM turmas WHERE id = $1', [turmaId]);
  if (!turma.rowCount) throw new ErroApp(404, 'NAO_ENCONTRADO', 'Turma não encontrada.');
  const professor = await query("SELECT id FROM usuarios WHERE id = $1 AND perfil = 'professor'", [professorId]);
  if (!professor.rowCount) throw new ErroApp(404, 'NAO_ENCONTRADO', 'Professor não encontrado.');
  const existing = await query(
    'SELECT 1 FROM professores_turmas WHERE turma_id = $1 AND professor_id = $2',
    [turmaId, professorId],
  );
  if (existing.rowCount) throw new ErroApp(409, 'CONFLITO', 'Professor já vinculado a esta turma.');
  await query('INSERT INTO professores_turmas (turma_id, professor_id) VALUES ($1, $2)', [turmaId, professorId]);
  return { turmaId, professorId };
}

async function listarProfessores() {
  const result = await query(
    "SELECT id, nome, matricula FROM usuarios WHERE perfil = 'professor' ORDER BY nome ASC",
  );
  return camelizeRows(result.rows);
}

module.exports = { listar, criar, listarProfessoresDaTurma, vincularProfessor, listarProfessores };
