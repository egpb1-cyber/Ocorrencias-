const { Op, where, fn, col } = require('sequelize');
const bcrypt = require('bcryptjs');
const { sequelize, Aluno, Turma, Usuario, Ocorrencia } = require('../models');
const env = require('../config/env');
const ErroApp = require('../utils/ErroApp');
const { paginar } = require('../utils/paginacao');
const { diasAtrasISO } = require('../utils/datas');
const { ATENCAO_GRAVES, ATENCAO_TOTAL, PERIODO_ATENCAO_DIAS } = require('../utils/constantes');
const { turmasPermitidas, podeVerAluno } = require('./escopo.service');

/** Critério "em atenção" (Req. 7): 3+ graves OU 5+ ativas no período; "Destaque positivo" não conta. */
function emAtencao(ocorrencias) {
  const corte = diasAtrasISO(PERIODO_ATENCAO_DIAS);
  const rel = ocorrencias.filter((o) => !o.arquivada && o.tipo !== 'destaque_positivo' && o.dataOcorrencia >= corte);
  const graves = rel.filter((o) => o.gravidade === 'grave').length;
  return graves >= ATENCAO_GRAVES || rel.length >= ATENCAO_TOTAL;
}

/** Ocorrências usadas nos contadores — para professor, só de turmas vinculadas (Req. 4.6). */
async function ocorrenciasDeAlunos(alunoIds, permitidas) {
  if (!alunoIds.length) return [];
  const w = { alunoId: alunoIds };
  if (permitidas !== null) w.turmaId = permitidas;
  return Ocorrencia.findAll({ where: w, attributes: ['alunoId', 'gravidade', 'tipo', 'dataOcorrencia', 'arquivada', 'turmaId'], raw: true });
}

function resumir(ocorrencias) {
  const ativas = ocorrencias.filter((o) => !o.arquivada);
  const datas = ativas.map((o) => o.dataOcorrencia).sort();
  return {
    totalAtivas: ativas.length,
    graves: ativas.filter((o) => o.gravidade === 'grave').length,
    arquivadas: ocorrencias.length - ativas.length,
    ultimaOcorrenciaEm: datas.length ? datas[datas.length - 1] : null,
    emAtencao: emAtencao(ocorrencias),
  };
}

const INCLUDE_TURMA = [{ model: Turma, as: 'turma', attributes: ['id', 'nome', 'ano', 'turno'] }];

async function resolverTurmas(usuario, { turmaId, turmaIds }) {
  const permitidas = await turmasPermitidas(usuario);
  const pedidas = [...(turmaId ? [turmaId] : []), ...(turmaIds ? turmaIds.split(',').map((s) => s.trim()).filter(Boolean) : [])];
  if (pedidas.length) {
    if (permitidas !== null && pedidas.some((id) => !permitidas.includes(id))) {
      throw new ErroApp(403, 'ACESSO_NEGADO', 'Acesso restrito às turmas em que você leciona.');
    }
    return { filtro: pedidas, permitidas };
  }
  return { filtro: permitidas, permitidas };
}

/** Carrega TODOS os alunos que atendem ao filtro, já com contadores (volume escolar pequeno). */
async function carregarAlunos(usuario, q) {
  const { filtro, permitidas } = await resolverTurmas(usuario, q);
  const w = {};
  if (filtro !== null) w.turmaId = filtro;
  if (q.q) {
    const p = `%${q.q.toLowerCase()}%`;
    w[Op.or] = [where(fn('lower', col('Aluno.nome')), { [Op.like]: p }), where(fn('lower', col('Aluno.matricula')), { [Op.like]: p })];
  }
  const alunos = await Aluno.findAll({ where: w, include: INCLUDE_TURMA });
  const ocs = await ocorrenciasDeAlunos(alunos.map((a) => a.id), permitidas);
  const porAluno = new Map();
  ocs.forEach((o) => porAluno.set(o.alunoId, [...(porAluno.get(o.alunoId) || []), o]));

  return alunos.map((a) => {
    const r = resumir(porAluno.get(a.id) || []);
    return {
      id: a.id,
      nome: a.nome,
      matricula: a.matricula,
      turma: { id: a.turma.id, nome: a.turma.nome },
      totalOcorrenciasAtivas: r.totalAtivas,
      graves: r.graves,
      ultimaOcorrenciaEm: r.ultimaOcorrenciaEm,
      situacao: r.emAtencao ? 'atencao' : 'regular',
    };
  });
}

function ordenar(lista, ordem) {
  const porNome = (a, b) => a.nome.localeCompare(b.nome, 'pt-BR');
  if (ordem === 'nome_desc') return lista.sort((a, b) => porNome(b, a));
  if (ordem === 'ocorrencias') return lista.sort((a, b) => b.totalOcorrenciasAtivas - a.totalOcorrenciasAtivas || porNome(a, b));
  return lista.sort(porNome);
}

async function listar(usuario, q) {
  const { page, pageSize, offset } = paginar(q);
  let lista = await carregarAlunos(usuario, q);
  const resumo = {
    totalAlunos: lista.length,
    totalOcorrenciasAtivas: lista.reduce((s, a) => s + a.totalOcorrenciasAtivas, 0),
    totalEmAtencao: lista.filter((a) => a.situacao === 'atencao').length,
  };
  if (q.situacao !== 'todas') lista = lista.filter((a) => a.situacao === q.situacao);
  ordenar(lista, q.ordenar);
  return { itens: lista.slice(offset, offset + pageSize), total: lista.length, page, pageSize, resumo };
}

async function detalhar(usuario, id) {
  const aluno = await Aluno.findByPk(id, { include: INCLUDE_TURMA });
  if (!aluno) throw new ErroApp(404, 'NAO_ENCONTRADO', 'Aluno não encontrado.');
  if (!(await podeVerAluno(usuario, aluno))) throw new ErroApp(403, 'ACESSO_NEGADO', 'Acesso negado.');
  const permitidas = await turmasPermitidas(usuario);
  const ocs = await ocorrenciasDeAlunos([aluno.id], usuario.perfil === 'aluno' ? null : permitidas);
  const r = resumir(ocs);
  return {
    id: aluno.id,
    nome: aluno.nome,
    matricula: aluno.matricula,
    turma: { id: aluno.turma.id, nome: aluno.turma.nome },
    situacao: r.emAtencao ? 'atencao' : 'regular',
    resumo: { totalAtivas: r.totalAtivas, graves: r.graves, arquivadas: r.arquivadas, ultimaOcorrenciaEm: r.ultimaOcorrenciaEm },
  };
}

/** R15 — cria o aluno e o seu acesso (senha inicial = matrícula) numa transação. */
async function criar({ nome, matricula, turmaId, email }) {
  const turma = await Turma.findByPk(turmaId);
  if (!turma) throw new ErroApp(404, 'NAO_ENCONTRADO', 'Turma não encontrada.');

  const existente = await Aluno.findOne({ where: { matricula }, include: INCLUDE_TURMA });
  if (existente || (await Usuario.findOne({ where: { matricula } }))) {
    throw new ErroApp(409, 'CONFLITO', 'Já existe um cadastro com esta matrícula.',
      existente ? [{ campo: 'matricula', mensagem: 'Matrícula já cadastrada.', aluno: { id: existente.id, nome: existente.nome, turma: { id: existente.turma.id, nome: existente.turma.nome } } }] : undefined);
  }

  const aluno = await sequelize.transaction(async (transaction) => {
    const usuario = await Usuario.create({
      nome, matricula, perfil: 'aluno',
      email: email || `${matricula}@${env.email.dominio}`,
      senhaHash: await bcrypt.hash(matricula, 10),
    }, { transaction });
    return Aluno.create({ nome, matricula, turmaId, usuarioId: usuario.id }, { transaction });
  });
  return { id: aluno.id, nome: aluno.nome, matricula: aluno.matricula, turma: { id: turma.id, nome: turma.nome } };
}

/** R16 — altera SOMENTE alunos.turma_id; as ocorrências antigas mantêm a turma registrada (RN5). */
async function transferir(id, turmaId) {
  const aluno = await Aluno.findByPk(id);
  if (!aluno) throw new ErroApp(404, 'NAO_ENCONTRADO', 'Aluno não encontrado.');
  const turma = await Turma.findByPk(turmaId);
  if (!turma) throw new ErroApp(404, 'NAO_ENCONTRADO', 'Turma não encontrada.');
  if (aluno.turmaId === turmaId) throw new ErroApp(409, 'CONFLITO', 'O aluno já está nesta turma.');
  aluno.turmaId = turmaId;
  await aluno.save();
  return { id: aluno.id, nome: aluno.nome, matricula: aluno.matricula, turma: { id: turma.id, nome: turma.nome } };
}

const csv = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`;

/** Exporta a lista (CSV com ";" e BOM para abrir direto no Excel em pt-BR). */
async function exportarCsv(usuario, q) {
  const lista = ordenar(await carregarAlunos(usuario, q), 'nome_asc');
  const cab = ['Aluno', 'Matrícula', 'Turma', 'Ocorrências ativas', 'Ocorrências graves', 'Última ocorrência', 'Situação'];
  const linhas = lista.map((a) => [a.nome, a.matricula, a.turma.nome, a.totalOcorrenciasAtivas, a.graves, a.ultimaOcorrenciaEm || '', a.situacao === 'atencao' ? 'Em atenção' : 'Regular']);
  return `\uFEFF${[cab, ...linhas].map((l) => l.map(csv).join(';')).join('\r\n')}\r\n`;
}

module.exports = { listar, detalhar, criar, transferir, exportarCsv, emAtencao };
