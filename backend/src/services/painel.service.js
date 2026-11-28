const { Op } = require('sequelize');
const { Ocorrencia, Aluno, Turma } = require('../models');
const ErroApp = require('../utils/ErroApp');
const { diasAtrasISO } = require('../utils/datas');
const { TIPOS, ATENCAO_GRAVES, ATENCAO_TOTAL } = require('../utils/constantes');
const { turmasPermitidas } = require('./escopo.service');

async function escopoTurmas(usuario, turmaId) {
  const permitidas = await turmasPermitidas(usuario);
  if (turmaId) {
    if (permitidas !== null && !permitidas.includes(turmaId)) {
      throw new ErroApp(403, 'ACESSO_NEGADO', 'Acesso restrito às turmas em que você leciona.');
    }
    return [turmaId];
  }
  return permitidas;
}

async function buscar(turmas, desde, extra = {}) {
  const w = { ...extra };
  if (turmas !== null) w.turmaId = turmas;
  if (desde) w.dataOcorrencia = { [Op.gte]: desde };
  return Ocorrencia.findAll({ where: w, attributes: ['id', 'alunoId', 'turmaId', 'tipo', 'gravidade', 'dataOcorrencia', 'arquivada'], raw: true });
}

const contar = (lista, campo) => lista.reduce((acc, o) => ({ ...acc, [o[campo]]: (acc[o[campo]] || 0) + 1 }), {});

/** R22 — KPIs e distribuição por tipo. */
async function resumo(usuario, { periodoDias, turmaId }) {
  const turmas = await escopoTurmas(usuario, turmaId);
  const todas = await buscar(turmas, null);
  const periodo = todas.filter((o) => o.dataOcorrencia >= diasAtrasISO(periodoDias));
  const ativas = todas.filter((o) => !o.arquivada);
  const ativasPeriodo = periodo.filter((o) => !o.arquivada);
  const porTipo = contar(ativasPeriodo, 'tipo');
  const totalPeriodo = ativasPeriodo.length;

  const atencao = await alunosEmAtencao(usuario, { periodoDias, turmaId });
  return {
    periodoDias,
    kpis: {
      totalRegistrado: todas.length,
      novasNoPeriodo: periodo.length,
      ativas: ativas.length,
      arquivadas: todas.length - ativas.length,
      gravesAtivas: ativas.filter((o) => o.gravidade === 'grave').length,
      alunosEmAtencao: atencao.length,
    },
    porTipo: TIPOS.map((tipo) => ({
      tipo,
      total: porTipo[tipo] || 0,
      percentual: totalPeriodo ? Math.round(((porTipo[tipo] || 0) / totalPeriodo) * 100) : 0,
    })),
    totalPeriodo,
  };
}

/** R20 — cartões de turma (ativas no período, por gravidade e por tipo, variação vs. período anterior). */
async function turmasEmAtencao(usuario, { periodoDias }) {
  const turmasIds = await escopoTurmas(usuario);
  const turmas = await Turma.findAll({
    where: turmasIds === null ? { status: 'ativo' } : { id: turmasIds, status: 'ativo' },
    attributes: ['id', 'nome', 'ano', 'anoLetivo', 'status', 'turno'],
  });
  const atual = await buscar(turmasIds, diasAtrasISO(periodoDias), { arquivada: false });
  const anterior = (await buscar(turmasIds, diasAtrasISO(periodoDias * 2), { arquivada: false }))
    .filter((o) => o.dataOcorrencia < diasAtrasISO(periodoDias));

  const lista = turmas.map((t) => {
    const a = atual.filter((o) => o.turmaId === t.id);
    const ant = anterior.filter((o) => o.turmaId === t.id).length;
    const g = contar(a, 'gravidade');
    return {
      turmaId: t.id, nome: t.nome, ano: t.ano, anoLetivo: t.anoLetivo, status: t.status, turno: t.turno,
      totalAtivas: a.length,
      porGravidade: { leve: g.leve || 0, media: g.media || 0, grave: g.grave || 0 },
      porTipo: contar(a, 'tipo'),
      variacao: a.length - ant,
    };
  });
  return lista.sort((x, y) => y.porGravidade.grave - x.porGravidade.grave || y.totalAtivas - x.totalAtivas || x.nome.localeCompare(y.nome, 'pt-BR'));
}

/** R21 — alunos em atenção: graves >= 3 OU ativas >= 5 no período; arquivadas e "Destaque positivo" não contam. */
async function alunosEmAtencao(usuario, { periodoDias, turmaId }) {
  const turmas = await escopoTurmas(usuario, turmaId);
  const ocs = (await buscar(turmas, diasAtrasISO(periodoDias), { arquivada: false })).filter((o) => o.tipo !== 'destaque_positivo');
  const porAluno = new Map();
  ocs.forEach((o) => porAluno.set(o.alunoId, [...(porAluno.get(o.alunoId) || []), o]));

  const ids = [...porAluno.entries()].filter(([, l]) => l.filter((o) => o.gravidade === 'grave').length >= ATENCAO_GRAVES || l.length >= ATENCAO_TOTAL).map(([id]) => id);
  if (!ids.length) return [];
  const alunos = await Aluno.findAll({ where: { id: ids }, include: [{ model: Turma, as: 'turma', attributes: ['id', 'nome'] }] });
  return alunos
    .map((a) => {
      const l = porAluno.get(a.id);
      const recente = [...l].sort((x, y) => (x.dataOcorrencia < y.dataOcorrencia ? 1 : -1))[0];
      return {
        alunoId: a.id, nome: a.nome, matricula: a.matricula, turma: { id: a.turma.id, nome: a.turma.nome },
        totalAtivas: l.length, graves: l.filter((o) => o.gravidade === 'grave').length,
        ultimaOcorrenciaEm: recente.dataOcorrencia,
      };
    })
    .sort((x, y) => y.graves - x.graves || y.totalAtivas - x.totalAtivas);
}

module.exports = { resumo, turmasEmAtencao, alunosEmAtencao };
