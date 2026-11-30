const { query } = require('../config/database');
const { camelizeRows } = require('../utils/db');
const ErroApp = require('../utils/ErroApp');
const { paginar } = require('../utils/paginacao');
const { turmasPermitidas, podeAgirNaTurma, alunoDoUsuario, podeVerAluno } = require('./escopo.service');

const JOINED_SELECT = `
  SELECT o.*,
    a.id AS aluno_ref_id, a.nome AS aluno_nome, a.matricula AS aluno_matricula, a.turma_id AS aluno_turma_id, a.usuario_id AS aluno_usuario_id,
    t.id AS turma_ref_id, t.nome AS turma_nome,
    autor.id AS autor_id, autor.nome AS autor_nome,
    arquivador.id AS arquivador_id, arquivador.nome AS arquivador_nome
  FROM ocorrencias o
  JOIN alunos a ON a.id = o.aluno_id
  JOIN turmas t ON t.id = o.turma_id
  JOIN usuarios autor ON autor.id = o.criado_por
  LEFT JOIN usuarios arquivador ON arquivador.id = o.arquivado_por`;

function estruturar(row) {
  if (!row) return null;
  const o = camelizeRows([row])[0];
  return {
    ...o,
    aluno: { id: o.alunoRefId, nome: o.alunoNome, matricula: o.alunoMatricula, turmaId: o.alunoTurmaId, usuarioId: o.alunoUsuarioId },
    turma: { id: o.turmaRefId, nome: o.turmaNome },
    autor: { id: o.autorId, nome: o.autorNome },
    arquivador: o.arquivadorId ? { id: o.arquivadorId, nome: o.arquivadorNome } : null,
  };
}

function serializar(o) {
  return {
    id: o.id,
    aluno: { id: o.aluno.id, nome: o.aluno.nome, matricula: o.aluno.matricula },
    turma: { id: o.turma.id, nome: o.turma.nome },
    tipo: o.tipo,
    gravidade: o.gravidade,
    descricao: o.descricao,
    data: o.dataOcorrencia,
    arquivada: o.arquivada,
    arquivamento: o.arquivada
      ? { motivo: o.motivoArquivamento, por: o.arquivador ? { id: o.arquivador.id, nome: o.arquivador.nome } : null, em: o.arquivadoEm }
      : null,
    referenciaId: o.referenciaId,
    criadoPor: { id: o.autor.id, nome: o.autor.nome },
    criadoEm: o.criadoEm,
  };
}

async function carregar(id) {
  const result = await query(`${JOINED_SELECT} WHERE o.id = $1`, [id]);
  return estruturar(result.rows[0]);
}

function filtrosBase(q) {
  const conditions = [];
  const values = [];
  if (q.situacao === 'ativas') conditions.push('o.arquivada = FALSE');
  if (q.situacao === 'arquivadas') conditions.push('o.arquivada = TRUE');
  if (q.tipo) {
    values.push(q.tipo);
    conditions.push(`o.tipo = $${values.length}`);
  }
  if (q.gravidade) {
    values.push(q.gravidade);
    conditions.push(`o.gravidade = $${values.length}`);
  }
  if (q.dataInicio) {
    values.push(new Date(q.dataInicio).toISOString().slice(0, 10));
    conditions.push(`o.data_ocorrencia >= $${values.length}`);
  }
  if (q.dataFim) {
    values.push(new Date(q.dataFim).toISOString().slice(0, 10));
    conditions.push(`o.data_ocorrencia <= $${values.length}`);
  }
  return { conditions, values };
}

const ORDEM = 'o.data_ocorrencia DESC, o.criado_em DESC';

async function registrar(usuario, dados) {
  const alunoResult = await query('SELECT * FROM alunos WHERE id = $1', [dados.alunoId]);
  const aluno = camelizeRows(alunoResult.rows)[0];
  if (!aluno) throw new ErroApp(404, 'NAO_ENCONTRADO', 'Aluno não encontrado.');
  if (!(await podeAgirNaTurma(usuario, aluno.turmaId))) {
    throw new ErroApp(403, 'ACESSO_NEGADO', 'Acesso restrito às turmas em que você leciona.');
  }
  if (dados.referenciaId) {
    const refResult = await query('SELECT aluno_id FROM ocorrencias WHERE id = $1', [dados.referenciaId]);
    const ref = camelizeRows(refResult.rows)[0];
    if (!ref) throw new ErroApp(404, 'NAO_ENCONTRADO', 'Ocorrência de referência não encontrada.');
    if (ref.alunoId !== aluno.id) {
      throw new ErroApp(400, 'VALIDACAO', 'Dados inválidos.', [{ campo: 'referenciaId', mensagem: 'A referência deve ser do mesmo aluno.' }]);
    }
  }
  const created = await query(
    `INSERT INTO ocorrencias
      (aluno_id, turma_id, tipo, gravidade, descricao, data_ocorrencia, criado_por, referencia_id)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8) RETURNING id`,
    [aluno.id, aluno.turmaId, dados.tipo, dados.gravidade, dados.descricao,
      new Date(dados.data).toISOString().slice(0, 10), usuario.id, dados.referenciaId ?? null],
  );
  return serializar(await carregar(created.rows[0].id));
}

async function listar(usuario, q) {
  const { page, pageSize, limit, offset } = paginar(q);
  const { conditions, values } = filtrosBase(q);
  const permitidas = await turmasPermitidas(usuario);
  if (q.turmaId) {
    if (permitidas !== null && !permitidas.includes(q.turmaId)) {
      throw new ErroApp(403, 'ACESSO_NEGADO', 'Acesso restrito às turmas em que você leciona.');
    }
    values.push(q.turmaId);
    conditions.push(`o.turma_id = $${values.length}`);
  } else if (permitidas !== null) {
    if (!permitidas.length) return { itens: [], total: 0, page, pageSize };
    values.push(permitidas);
    conditions.push(`o.turma_id = ANY($${values.length}::uuid[])`);
  }
  if (q.q) {
    values.push(`%${q.q}%`);
    conditions.push(`(a.nome ILIKE $${values.length} OR a.matricula ILIKE $${values.length})`);
  }
  const where = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';
  const count = await query(
    `SELECT COUNT(*)::INTEGER AS total FROM ocorrencias o JOIN alunos a ON a.id = o.aluno_id ${where}`,
    values,
  );
  const pageValues = [...values, limit, offset];
  const rows = await query(
    `${JOINED_SELECT} ${where} ORDER BY ${ORDEM} LIMIT $${pageValues.length - 1} OFFSET $${pageValues.length}`,
    pageValues,
  );
  return { itens: rows.rows.map(estruturar).map(serializar), total: count.rows[0].total, page, pageSize };
}

async function detalhar(usuario, id) {
  const o = await carregar(id);
  if (!o) throw new ErroApp(404, 'NAO_ENCONTRADO', 'Ocorrência não encontrada.');
  let pode = false;
  if (usuario.perfil === 'coordenador') pode = true;
  else if (usuario.perfil === 'professor') pode = await podeAgirNaTurma(usuario, o.turmaId);
  else if (usuario.perfil === 'aluno') {
    const a = await alunoDoUsuario(usuario.id);
    pode = !!a && a.id === o.alunoId;
  }
  if (!pode) throw new ErroApp(403, 'ACESSO_NEGADO', 'Acesso negado.');
  return serializar(o);
}

async function arquivar(usuario, id, motivo) {
  const result = await query('SELECT id, turma_id, arquivada FROM ocorrencias WHERE id = $1', [id]);
  const o = camelizeRows(result.rows)[0];
  if (!o) throw new ErroApp(404, 'NAO_ENCONTRADO', 'Ocorrência não encontrada.');
  if (!(await podeAgirNaTurma(usuario, o.turmaId))) {
    throw new ErroApp(403, 'ACESSO_NEGADO', 'Acesso restrito às turmas em que você leciona.');
  }
  if (o.arquivada) throw new ErroApp(409, 'CONFLITO', 'Esta ocorrência já está arquivada.');
  await query(
    'UPDATE ocorrencias SET arquivada = TRUE, motivo_arquivamento = $1, arquivado_por = $2, arquivado_em = NOW() WHERE id = $3',
    [motivo, usuario.id, id],
  );
  return serializar(await carregar(id));
}

async function buscarAluno(id) {
  const result = await query(
    `SELECT a.*, t.id AS turma_ref_id, t.nome AS turma_nome
     FROM alunos a JOIN turmas t ON t.id = a.turma_id WHERE a.id = $1`,
    [id],
  );
  const aluno = camelizeRows(result.rows)[0];
  return aluno ? { ...aluno, turma: { id: aluno.turmaRefId, nome: aluno.turmaNome } } : null;
}

async function historicoAluno(usuario, alunoId, q) {
  const aluno = await buscarAluno(alunoId);
  if (!aluno) throw new ErroApp(404, 'NAO_ENCONTRADO', 'Aluno não encontrado.');
  if (!(await podeVerAluno(usuario, aluno))) throw new ErroApp(403, 'ACESSO_NEGADO', 'Acesso negado.');
  const { page, pageSize, limit, offset } = paginar(q);
  const { conditions, values } = filtrosBase(q);
  values.push(alunoId);
  conditions.push(`o.aluno_id = $${values.length}`);
  if (usuario.perfil === 'professor') {
    const permitidas = await turmasPermitidas(usuario);
    if (!permitidas.length) return { aluno: { id: aluno.id, nome: aluno.nome, matricula: aluno.matricula, turmaAtual: aluno.turma }, itens: [], total: 0, page, pageSize };
    values.push(permitidas);
    conditions.push(`o.turma_id = ANY($${values.length}::uuid[])`);
  }
  const where = `WHERE ${conditions.join(' AND ')}`;
  const count = await query(`SELECT COUNT(*)::INTEGER AS total FROM ocorrencias o ${where}`, values);
  const pageValues = [...values, limit, offset];
  const result = await query(
    `${JOINED_SELECT} ${where} ORDER BY ${ORDEM} LIMIT $${pageValues.length - 1} OFFSET $${pageValues.length}`,
    pageValues,
  );
  return {
    aluno: { id: aluno.id, nome: aluno.nome, matricula: aluno.matricula, turmaAtual: aluno.turma },
    itens: result.rows.map(estruturar).map(serializar), total: count.rows[0].total, page, pageSize,
  };
}

async function meuHistorico(usuario, q) {
  const aluno = await alunoDoUsuario(usuario.id);
  if (!aluno) throw new ErroApp(404, 'NAO_ENCONTRADO', 'Cadastro de aluno não encontrado.');
  return historicoAluno(usuario, aluno.id, q);
}

module.exports = { registrar, listar, detalhar, arquivar, historicoAluno, meuHistorico, serializar };
