const { query } = require('../config/database');
const { camelizeRows } = require('../utils/db');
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
  if (turmas !== null && !turmas.length) return [];
  const values = [];
  const conditions = [];
  if (turmas !== null) {
    values.push(turmas);
    conditions.push(`turma_id = ANY($${values.length}::uuid[])`);
  }
  if (desde) {
    values.push(desde);
    conditions.push(`data_ocorrencia >= $${values.length}`);
  }
  if (extra.arquivada !== undefined) {
    values.push(extra.arquivada);
    conditions.push(`arquivada = $${values.length}`);
  }
  const where = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';
  const result = await query(
    `SELECT id, aluno_id, turma_id, tipo, gravidade, data_ocorrencia, arquivada
     FROM ocorrencias ${where}`,
    values,
  );
  return camelizeRows(result.rows);
}

const contar = (lista, campo) => lista.reduce((acc, o) => ({ ...acc, [o[campo]]: (acc[o[campo]] || 0) + 1 }), {});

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
      tipo, total: porTipo[tipo] || 0,
      percentual: totalPeriodo ? Math.round(((porTipo[tipo] || 0) / totalPeriodo) * 100) : 0,
    })),
    totalPeriodo,
  };
}

async function turmasEmAtencao(usuario, { periodoDias }) {
  const turmasIds = await escopoTurmas(usuario);
  if (turmasIds !== null && !turmasIds.length) return [];
  const values = [];
  const filter = ['status = $1'];
  values.push('ativo');
  if (turmasIds !== null) {
    values.push(turmasIds);
    filter.push(`id = ANY($${values.length}::uuid[])`);
  }
  const result = await query(
    `SELECT * FROM turmas WHERE ${filter.join(' AND ')} ORDER BY ano, nome`,
    values,
  );
  const turmas = camelizeRows(result.rows);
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
      porTipo: contar(a, 'tipo'), variacao: a.length - ant,
    };
  });
  return lista.sort((x, y) => y.porGravidade.grave - x.porGravidade.grave || y.totalAtivas - x.totalAtivas || x.nome.localeCompare(y.nome, 'pt-BR'));
}

async function alunosEmAtencao(usuario, { periodoDias, turmaId }) {
  const turmas = await escopoTurmas(usuario, turmaId);
  const ocs = (await buscar(turmas, diasAtrasISO(periodoDias), { arquivada: false }))
    .filter((o) => o.tipo !== 'destaque_positivo');
  const porAluno = new Map();
  ocs.forEach((o) => porAluno.set(o.alunoId, [...(porAluno.get(o.alunoId) || []), o]));
  const ids = [...porAluno.entries()]
    .filter(([, list]) => list.filter((o) => o.gravidade === 'grave').length >= ATENCAO_GRAVES || list.length >= ATENCAO_TOTAL)
    .map(([id]) => id);
  if (!ids.length) return [];
  const result = await query(
    `SELECT a.id, a.nome, a.matricula, t.id AS turma_id, t.nome AS turma_nome
     FROM alunos a JOIN turmas t ON t.id = a.turma_id
     WHERE a.id = ANY($1::uuid[])`,
    [ids],
  );
  return camelizeRows(result.rows).map((a) => {
    const list = porAluno.get(a.id);
    const recente = [...list].sort((x, y) => (x.dataOcorrencia < y.dataOcorrencia ? 1 : -1))[0];
    return {
      alunoId: a.id, nome: a.nome, matricula: a.matricula, turma: { id: a.turmaId, nome: a.turmaNome },
      totalAtivas: list.length, graves: list.filter((o) => o.gravidade === 'grave').length,
      ultimaOcorrenciaEm: recente.dataOcorrencia,
    };
  }).sort((x, y) => y.graves - x.graves || y.totalAtivas - x.totalAtivas);
}

module.exports = { resumo, turmasEmAtencao, alunosEmAtencao };
