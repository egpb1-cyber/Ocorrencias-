const { ProfessorTurma, Aluno, Ocorrencia } = require('../models');

/** Turmas em que o usuário pode agir. `null` = todas (coordenador). */
async function turmasPermitidas(usuario) {
  if (usuario.perfil === 'coordenador') return null;
  if (usuario.perfil === 'professor') {
    const vinculos = await ProfessorTurma.findAll({ where: { professorId: usuario.id }, attributes: ['turmaId'] });
    return vinculos.map((v) => v.turmaId);
  }
  return [];
}

async function podeAgirNaTurma(usuario, turmaId) {
  const permitidas = await turmasPermitidas(usuario);
  return permitidas === null || permitidas.includes(turmaId);
}

async function alunoDoUsuario(usuarioId) {
  return Aluno.findOne({ where: { usuarioId } });
}

/** Professor vê o aluno se ele está hoje em turma vinculada OU tem ocorrência registrada em turma vinculada. */
async function podeVerAluno(usuario, aluno) {
  if (usuario.perfil === 'coordenador') return true;
  if (usuario.perfil === 'aluno') return aluno.usuarioId === usuario.id;
  if (usuario.perfil !== 'professor') return false;
  const permitidas = await turmasPermitidas(usuario);
  if (permitidas.includes(aluno.turmaId)) return true;
  if (!permitidas.length) return false;
  const existe = await Ocorrencia.count({ where: { alunoId: aluno.id, turmaId: permitidas } });
  return existe > 0;
}

module.exports = { turmasPermitidas, podeAgirNaTurma, alunoDoUsuario, podeVerAluno };
