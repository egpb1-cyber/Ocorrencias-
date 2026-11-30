const bcrypt = require('bcryptjs');
const { query, transaction } = require('../config/database');
const { camelizeRows } = require('../utils/db');
const env = require('../config/env');
const ErroApp = require('../utils/ErroApp');
const { paginar } = require('../utils/paginacao');
const { diasAtrasISO } = require('../utils/datas');
const { ATENCAO_GRAVES, ATENCAO_TOTAL, PERIODO_ATENCAO_DIAS } = require('../utils/constantes');
const { turmasPermitidas, podeVerAluno } = require('./escopo.service');

function emAtencao(ocorrencias) {
  const corte = diasAtrasISO(PERIODO_ATENCAO_DIAS);
  const rel = ocorrencias.filter((o) => !o.arquivada && o.tipo !== 'destaque_positivo' && o.dataOcorrencia >= corte);
  const graves = rel.filter((o) => o.gravidade === 'grave').length;
  return graves >= ATENCAO_GRAVES || rel.length >= ATENCAO_TOTAL;
}

async function ocorrenciasDeAlunos(alunoIds, permitidas) {
  if (!alunoIds.length || (permitidas !== null && !permitidas.length)) return [];
  const values = [alunoIds];
  let where = 'aluno_id = ANY($1::uuid[])';
  if (permitidas !== null) {
    values.push(permitidas);
    where += ' AND turma_id = ANY($2::uuid[])';
  }
  const result = await query(
    `SELECT aluno_id, gravidade, tipo, data_ocorrencia, arquivada, turma_id FROM ocorrencias WHERE ${where}`,
    values,
  );
  return camelizeRows(result.rows);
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

async function carregarAlunos(usuario, q) {
  const { filtro, permitidas } = await resolverTurmas(usuario, q);
  if (filtro !== null && !filtro.length) return [];
  const values = [];
  const conditions = [];
  if (filtro !== null) {
    values.push(filtro);
    conditions.push(`a.turma_id = ANY($${values.length}::uuid[])`);
  }
  if (q.q) {
    values.push(`%${q.q}%`);
    conditions.push(`(a.nome ILIKE $${values.length} OR a.matricula ILIKE $${values.length})`);
  }
  const where = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';
  const result = await query(
    `SELECT a.*, t.id AS turma_ref_id, t.nome AS turma_nome, t.ano AS turma_ano, t.turno AS turma_turno
     FROM alunos a JOIN turmas t ON t.id = a.turma_id ${where} ORDER BY a.nome`,
    values,
  );
  const alunos = camelizeRows(result.rows);
  const ocs = await ocorrenciasDeAlunos(alunos.map((a) => a.id), permitidas);
  const porAluno = new Map();
  ocs.forEach((o) => porAluno.set(o.alunoId, [...(porAluno.get(o.alunoId) || []), o]));

  return alunos.map((a) => {
    const r = resumir(porAluno.get(a.id) || []);
    return {
      id: a.id,
      nome: a.nome,
      matricula: a.matricula,
      turma: { id: a.turmaRefId, nome: a.turmaNome },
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

async function buscarAluno(id) {
  const result = await query(
    `SELECT a.*, t.id AS turma_ref_id, t.nome AS turma_nome
     FROM alunos a JOIN turmas t ON t.id = a.turma_id WHERE a.id = $1`,
    [id],
  );
  const a = camelizeRows(result.rows)[0];
  return a ? { ...a, turma: { id: a.turmaRefId, nome: a.turmaNome } } : null;
}

async function detalhar(usuario, id) {
  const aluno = await buscarAluno(id);
  if (!aluno) throw new ErroApp(404, 'NAO_ENCONTRADO', 'Aluno não encontrado.');
  if (!(await podeVerAluno(usuario, aluno))) throw new ErroApp(403, 'ACESSO_NEGADO', 'Acesso negado.');
  const permitidas = await turmasPermitidas(usuario);
  const ocs = await ocorrenciasDeAlunos([aluno.id], usuario.perfil === 'aluno' ? null : permitidas);
  const r = resumir(ocs);
  return {
    id: aluno.id, nome: aluno.nome, matricula: aluno.matricula, turma: aluno.turma,
    situacao: r.emAtencao ? 'atencao' : 'regular',
    resumo: { totalAtivas: r.totalAtivas, graves: r.graves, arquivadas: r.arquivadas, ultimaOcorrenciaEm: r.ultimaOcorrenciaEm },
  };
}

async function criar({ nome, matricula, turmaId, email }) {
  const turmaResult = await query('SELECT id, nome FROM turmas WHERE id = $1', [turmaId]);
  const turma = camelizeRows(turmaResult.rows)[0];
  if (!turma) throw new ErroApp(404, 'NAO_ENCONTRADO', 'Turma não encontrada.');

  const existenteResult = await query(
    `SELECT a.id, a.nome, a.matricula, t.id AS turma_ref_id, t.nome AS turma_nome
     FROM alunos a JOIN turmas t ON t.id = a.turma_id WHERE a.matricula = $1`,
    [matricula],
  );
  const existente = camelizeRows(existenteResult.rows)[0];
  const usuarioResult = await query('SELECT id FROM usuarios WHERE matricula = $1', [matricula]);
  if (existente || usuarioResult.rowCount) {
    throw new ErroApp(409, 'CONFLITO', 'Já existe um cadastro com esta matrícula.',
      existente ? [{ campo: 'matricula', mensagem: 'Matrícula já cadastrada.', aluno: { id: existente.id, nome: existente.nome, turma: { id: existente.turmaRefId, nome: existente.turmaNome } } }] : undefined);
  }

  const senhaHash = await bcrypt.hash(matricula, 10);
  const aluno = await transaction(async (client) => {
    const usuario = await client.query(
      `INSERT INTO usuarios (nome, matricula, perfil, email, senha_hash)
       VALUES ($1, $2, 'aluno', $3, $4) RETURNING id`,
      [nome, matricula, email || `${matricula}@${env.email.dominio}`, senhaHash],
    );
    const created = await client.query(
      'INSERT INTO alunos (nome, matricula, turma_id, usuario_id) VALUES ($1, $2, $3, $4) RETURNING id, nome, matricula',
      [nome, matricula, turmaId, usuario.rows[0].id],
    );
    return created.rows[0];
  });
  return { ...camelizeRows([aluno])[0], turma: { id: turma.id, nome: turma.nome } };
}

async function transferir(id, turmaId) {
  const alunoResult = await query('SELECT id, nome, matricula, turma_id FROM alunos WHERE id = $1', [id]);
  const aluno = camelizeRows(alunoResult.rows)[0];
  if (!aluno) throw new ErroApp(404, 'NAO_ENCONTRADO', 'Aluno não encontrado.');
  const turmaResult = await query('SELECT id, nome FROM turmas WHERE id = $1', [turmaId]);
  const turma = camelizeRows(turmaResult.rows)[0];
  if (!turma) throw new ErroApp(404, 'NAO_ENCONTRADO', 'Turma não encontrada.');
  if (aluno.turmaId === turmaId) throw new ErroApp(409, 'CONFLITO', 'O aluno já está nesta turma.');
  await query('UPDATE alunos SET turma_id = $1, updated_at = NOW() WHERE id = $2', [turmaId, id]);
  return { id: aluno.id, nome: aluno.nome, matricula: aluno.matricula, turma: { id: turma.id, nome: turma.nome } };
}

const csv = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`;

async function exportarCsv(usuario, q) {
  const lista = ordenar(await carregarAlunos(usuario, q), 'nome_asc');
  const cab = ['Aluno', 'Matrícula', 'Turma', 'Ocorrências ativas', 'Ocorrências graves', 'Última ocorrência', 'Situação'];
  const linhas = lista.map((a) => [a.nome, a.matricula, a.turma.nome, a.totalOcorrenciasAtivas, a.graves, a.ultimaOcorrenciaEm || '', a.situacao === 'atencao' ? 'Em atenção' : 'Regular']);
  return `\uFEFF${[cab, ...linhas].map((l) => l.map(csv).join(';')).join('\r\n')}\r\n`;
}

module.exports = { listar, detalhar, criar, transferir, exportarCsv, emAtencao };
