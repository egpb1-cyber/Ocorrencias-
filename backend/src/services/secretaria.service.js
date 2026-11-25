const crypto = require('crypto');
const { Op } = require('sequelize');
const { Conversa, Mensagem, Usuario } = require('../models');
const ErroApp = require('../utils/ErroApp');

const hash = (s) => crypto.createHash('sha256').update(s).digest('hex');
const msg = (m) => ({ id: m.id, autor: m.autor, autorNome: m.autorNome, texto: m.texto, em: m.createdAt });

/** Aluno (ou visitante) abre uma conversa sem login; recebe uma chave para continuar nela. */
async function abrirConversa({ nome, matricula, mensagem }) {
  const chave = crypto.randomBytes(24).toString('hex');
  const conversa = await Conversa.create({ nome, matricula: matricula || null, chaveHash: hash(chave) });
  await Mensagem.create({ conversaId: conversa.id, autor: 'aluno', autorNome: nome, texto: mensagem });
  return { conversaId: conversa.id, chave };
}

/** Resolve quem está falando: secretaria/coordenador (JWT) ou o aluno dono da conversa (chave). */
async function autorizar({ usuario, chave }, conversaId) {
  const conversa = await Conversa.findByPk(conversaId);
  if (!conversa) throw new ErroApp(404, 'NAO_ENCONTRADO', 'Conversa não encontrada.');
  if (usuario && ['secretaria', 'coordenador'].includes(usuario.perfil)) {
    const u = await Usuario.findByPk(usuario.id);
    return { conversa, papel: 'secretaria', nome: u.nome };
  }
  if (chave && hash(chave) === conversa.chaveHash) return { conversa, papel: 'aluno', nome: conversa.nome };
  throw new ErroApp(403, 'ACESSO_NEGADO', 'Acesso negado.');
}

async function listarMensagens(ctx, conversaId, depois) {
  const { conversa } = await autorizar(ctx, conversaId);
  const where = { conversaId };
  if (depois) where.createdAt = { [Op.gt]: new Date(depois) };
  const mensagens = await Mensagem.findAll({ where, order: [['createdAt', 'ASC']] });
  return { status: conversa.status, mensagens: mensagens.map(msg) };
}

async function enviarMensagem(ctx, conversaId, texto) {
  const { conversa, papel, nome } = await autorizar(ctx, conversaId);
  if (conversa.status === 'encerrada') throw new ErroApp(409, 'CONFLITO', 'Esta conversa foi encerrada.');
  const m = await Mensagem.create({ conversaId, autor: papel, autorNome: nome, texto });
  conversa.changed('updatedAt', true);
  await conversa.save();
  return msg(m);
}

async function listarConversas() {
  const conversas = await Conversa.findAll({ order: [['updatedAt', 'DESC']], limit: 100 });
  const ultimas = await Promise.all(conversas.map((c) => Mensagem.findOne({ where: { conversaId: c.id }, order: [['createdAt', 'DESC']] })));
  return conversas.map((c, i) => ({
    id: c.id, nome: c.nome, matricula: c.matricula, status: c.status, atualizadaEm: c.updatedAt,
    ultimaMensagem: ultimas[i] ? { texto: ultimas[i].texto, autor: ultimas[i].autor, em: ultimas[i].createdAt } : null,
    aguardandoResposta: !!ultimas[i] && ultimas[i].autor === 'aluno' && c.status === 'aberta',
  }));
}

async function encerrar(conversaId) {
  const c = await Conversa.findByPk(conversaId);
  if (!c) throw new ErroApp(404, 'NAO_ENCONTRADO', 'Conversa não encontrada.');
  c.status = 'encerrada';
  await c.save();
  return { id: c.id, status: c.status };
}

module.exports = { abrirConversa, listarMensagens, enviarMensagem, listarConversas, encerrar };
