const { query } = require('../config/database');
const { camelizeRows } = require('../utils/db');

async function turmasPermitidas(usuario) {
  if (usuario.perfil === 'coordenador') return null;
  if (usuario.perfil === 'professor') {
    const result = await query('SELECT turma_id FROM professores_turmas WHERE professor_id = $1', [usuario.id]);
    return camelizeRows(result.rows).map((v) => v.turmaId);
  }
  return [];
}

async function podeAgirNaTurma(usuario, turmaId) {
  const permitidas = await turmasPermitidas(usuario);
  return permitidas === null || permitidas.includes(turmaId);
}

async function alunoDoUsuario(usuarioId) {
  const result = await query('SELECT * FROM alunos WHERE usuario_id = $1', [usuarioId]);
  return camelizeRows(result.rows)[0] || null;
}

async function podeVerAluno(usuario, aluno) {
  if (usuario.perfil === 'coordenador') return true;
  if (usuario.perfil === 'aluno') return aluno.usuarioId === usuario.id;
  if (usuario.perfil !== 'professor') return false;
  const permitidas = await turmasPermitidas(usuario);
  if (permitidas.includes(aluno.turmaId)) return true;
  if (!permitidas.length) return false;
  const result = await query(
    'SELECT 1 FROM ocorrencias WHERE aluno_id = $1 AND turma_id = ANY($2::uuid[]) LIMIT 1',
    [aluno.id, permitidas],
  );
  return result.rowCount > 0;
}

module.exports = { turmasPermitidas, podeAgirNaTurma, alunoDoUsuario, podeVerAluno };
