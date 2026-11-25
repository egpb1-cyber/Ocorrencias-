const { Op, where, fn, col } = require('sequelize');
const { Ocorrencia, Aluno, Turma, Usuario } = require('../models');
const ErroApp = require('../utils/ErroApp');
const { paginar } = require('../utils/paginacao');
const { turmasPermitidas, podeAgirNaTurma, alunoDoUsuario, podeVerAluno } = require('./escopo.service');

const INCLUDES = [
  { model: Aluno, as: 'aluno', attributes: ['id', 'nome', 'matricula', 'turmaId'] },
  { model: Turma, as: 'turma', attributes: ['id', 'nome'] },
  { model: Usuario, as: 'autor', attributes: ['id', 'nome'] },
  { model: Usuario, as: 'arquivador', attributes: ['id', 'nome'] },
];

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
  return Ocorrencia.findByPk(id, { include: INCLUDES });
}

/** Monta o `where` comum às listagens (situação, tipo, gravidade, período). */
function filtrosBase(q) {
  const w = {};
  if (q.situacao === 'ativas') w.arquivada = false;
  if (q.situacao === 'arquivadas') w.arquivada = true;
  if (q.tipo) w.tipo = q.tipo;
  if (q.gravidade) w.gravidade = q.gravidade;
  if (q.dataInicio || q.dataFim) {
    w.dataOcorrencia = {};
    if (q.dataInicio) w.dataOcorrencia[Op.gte] = new Date(q.dataInicio).toISOString().slice(0, 10);
    if (q.dataFim) w.dataOcorrencia[Op.lte] = new Date(q.dataFim).toISOString().slice(0, 10);
  }
  return w;
}

const ORDEM = [['dataOcorrencia', 'DESC'], ['criadoEm', 'DESC']];

async function registrar(usuario, dados) {
  const aluno = await Aluno.findByPk(dados.alunoId);
  if (!aluno) throw new ErroApp(404, 'NAO_ENCONTRADO', 'Aluno não encontrado.');

  if (!(await podeAgirNaTurma(usuario, aluno.turmaId))) {
    throw new ErroApp(403, 'ACESSO_NEGADO', 'Acesso restrito às turmas em que você leciona.');
  }

  if (dados.referenciaId) {
    const ref = await Ocorrencia.findByPk(dados.referenciaId);
    if (!ref) throw new ErroApp(404, 'NAO_ENCONTRADO', 'Ocorrência de referência não encontrada.');
    if (ref.alunoId !== aluno.id) {
      throw new ErroApp(400, 'VALIDACAO', 'Dados inválidos.', [{ campo: 'referenciaId', mensagem: 'A referência deve ser do mesmo aluno.' }]);
    }
  }

  const criada = await Ocorrencia.create({
    alunoId: aluno.id,
    turmaId: aluno.turmaId, // RN5: captura a turma atual do aluno
    tipo: dados.tipo,
    gravidade: dados.gravidade,
    descricao: dados.descricao,
    dataOcorrencia: new Date(dados.data).toISOString().slice(0, 10),
    criadoPor: usuario.id, // sempre do token, nunca do body
    referenciaId: dados.referenciaId ?? null,
  });
  return serializar(await carregar(criada.id));
}

async function listar(usuario, q) {
  const { page, pageSize, limit, offset } = paginar(q);
  const w = filtrosBase(q);
  const permitidas = await turmasPermitidas(usuario);

  if (q.turmaId) {
    if (permitidas !== null && !permitidas.includes(q.turmaId)) {
      throw new ErroApp(403, 'ACESSO_NEGADO', 'Acesso restrito às turmas em que você leciona.');
    }
    w.turmaId = q.turmaId;
  } else if (permitidas !== null) {
    w.turmaId = permitidas;
  }

  const condicoes = [w];
  if (q.q) {
    const padrao = `%${q.q.toLowerCase()}%`;
    condicoes.push({
      [Op.or]: [where(fn('lower', col('aluno.nome')), { [Op.like]: padrao }), where(fn('lower', col('aluno.matricula')), { [Op.like]: padrao })],
    });
  }

  const { rows, count } = await Ocorrencia.findAndCountAll({
    where: { [Op.and]: condicoes },
    include: INCLUDES,
    order: ORDEM,
    limit,
    offset,
    distinct: true,
  });
  return { itens: rows.map(serializar), total: count, page, pageSize };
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
  const o = await Ocorrencia.findByPk(id);
  if (!o) throw new ErroApp(404, 'NAO_ENCONTRADO', 'Ocorrência não encontrada.');
  if (!(await podeAgirNaTurma(usuario, o.turmaId))) {
    throw new ErroApp(403, 'ACESSO_NEGADO', 'Acesso restrito às turmas em que você leciona.');
  }
  if (o.arquivada) throw new ErroApp(409, 'CONFLITO', 'Esta ocorrência já está arquivada.');

  o.arquivada = true;
  o.motivoArquivamento = motivo;
  o.arquivadoPor = usuario.id;
  o.arquivadoEm = new Date();
  await o.save(); // o hook beforeUpdate garante que nada além do arquivamento mudou
  return serializar(await carregar(id));
}

/** Histórico de um aluno (R09/R10). Cada item traz a turma REGISTRADA (RN5). */
async function historicoAluno(usuario, alunoId, q) {
  const aluno = await Aluno.findByPk(alunoId, { include: [{ model: Turma, as: 'turma', attributes: ['id', 'nome'] }] });
  if (!aluno) throw new ErroApp(404, 'NAO_ENCONTRADO', 'Aluno não encontrado.');
  if (!(await podeVerAluno(usuario, aluno))) throw new ErroApp(403, 'ACESSO_NEGADO', 'Acesso negado.');

  const { page, pageSize, limit, offset } = paginar(q);
  const w = { ...filtrosBase(q), alunoId };
  if (usuario.perfil === 'professor') w.turmaId = await turmasPermitidas(usuario);

  const { rows, count } = await Ocorrencia.findAndCountAll({ where: w, include: INCLUDES, order: ORDEM, limit, offset, distinct: true });
  return {
    aluno: { id: aluno.id, nome: aluno.nome, matricula: aluno.matricula, turmaAtual: { id: aluno.turma.id, nome: aluno.turma.nome } },
    itens: rows.map(serializar),
    total: count,
    page,
    pageSize,
  };
}

async function meuHistorico(usuario, q) {
  const aluno = await alunoDoUsuario(usuario.id);
  if (!aluno) throw new ErroApp(404, 'NAO_ENCONTRADO', 'Cadastro de aluno não encontrado.');
  return historicoAluno(usuario, aluno.id, q);
}

module.exports = { registrar, listar, detalhar, arquivar, historicoAluno, meuHistorico, serializar, INCLUDES };
