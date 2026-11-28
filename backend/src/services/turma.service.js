const { fn, col } = require('sequelize');
const { Turma, Aluno, Usuario, ProfessorTurma } = require('../models');
const ErroApp = require('../utils/ErroApp');
const { turmasPermitidas } = require('./escopo.service');

async function listar(usuario) {
  const permitidas = await turmasPermitidas(usuario);
  const turmas = await Turma.findAll({
    where: permitidas === null ? {} : { id: permitidas },
    attributes: { include: [[fn('count', col('alunos.id')), 'totalAlunos']] },
    include: [{ model: Aluno, as: 'alunos', attributes: [] }],
    group: ['Turma.id'],
    order: [['ano', 'ASC'], ['nome', 'ASC']],
    raw: true,
  });
  return turmas.map((t) => ({
    id: t.id, nome: t.nome, ano: t.ano, anoLetivo: t.anoLetivo, status: t.status,
    turno: t.turno, totalAlunos: Number(t.totalAlunos),
  }));
}

async function criar({ nome, ano, anoLetivo, status, turno }) {
  if (await Turma.findOne({ where: { nome } })) throw new ErroApp(409, 'CONFLITO', 'Já existe uma turma com este nome.');
  const t = await Turma.create({ nome, ano, anoLetivo, status, turno });
  return {
    id: t.id, nome: t.nome, ano: t.ano, anoLetivo: t.anoLetivo, status: t.status,
    turno: t.turno, totalAlunos: 0,
  };
}

async function listarProfessoresDaTurma(turmaId) {
  const turma = await Turma.findByPk(turmaId, { include: [{ model: Usuario, as: 'professores', attributes: ['id', 'nome', 'matricula'], through: { attributes: [] } }] });
  if (!turma) throw new ErroApp(404, 'NAO_ENCONTRADO', 'Turma não encontrada.');
  return turma.professores.map((p) => ({ id: p.id, nome: p.nome, matricula: p.matricula }));
}

async function vincularProfessor(turmaId, professorId) {
  const turma = await Turma.findByPk(turmaId);
  if (!turma) throw new ErroApp(404, 'NAO_ENCONTRADO', 'Turma não encontrada.');
  const prof = await Usuario.findOne({ where: { id: professorId, perfil: 'professor' } });
  if (!prof) throw new ErroApp(404, 'NAO_ENCONTRADO', 'Professor não encontrado.');
  if (await ProfessorTurma.findOne({ where: { turmaId, professorId } })) {
    throw new ErroApp(409, 'CONFLITO', 'Professor já vinculado a esta turma.');
  }
  await ProfessorTurma.create({ turmaId, professorId });
  return { turmaId, professorId };
}

async function listarProfessores() {
  const profs = await Usuario.findAll({ where: { perfil: 'professor' }, attributes: ['id', 'nome', 'matricula'], order: [['nome', 'ASC']] });
  return profs.map((p) => ({ id: p.id, nome: p.nome, matricula: p.matricula }));
}

module.exports = { listar, criar, listarProfessoresDaTurma, vincularProfessor, listarProfessores };
