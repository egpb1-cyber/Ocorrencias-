const crypto = require('crypto');
const { query, transaction } = require('../config/database');
const { camelizeRows } = require('../utils/db');
const ErroApp = require('../utils/ErroApp');

const hash = (s) => crypto.createHash('sha256').update(s).digest('hex');
const msg = (m) => ({ id: m.id, autor: m.autor, autorNome: m.autorNome, texto: m.texto, em: m.createdAt });

async function abrirConversa({ nome, matricula, mensagem }) {
  const chave = crypto.randomBytes(24).toString('hex');
  const conversa = await transaction(async (client) => {
    const created = await client.query(
      'INSERT INTO conversas (nome, matricula, chave_hash) VALUES ($1, $2, $3) RETURNING id',
      [nome, matricula || null, hash(chave)],
    );
    const id = created.rows[0].id;
    await client.query(
      "INSERT INTO mensagens (conversa_id, autor, autor_nome, texto) VALUES ($1, 'aluno', $2, $3)",
      [id, nome, mensagem],
    );
    return id;
  });
  return { conversaId: conversa, chave };
}

async function autorizar({ usuario, chave }, conversaId) {
  const result = await query('SELECT * FROM conversas WHERE id = $1', [conversaId]);
  const conversa = camelizeRows(result.rows)[0];
  if (!conversa) throw new ErroApp(404, 'NAO_ENCONTRADO', 'Conversa não encontrada.');
  if (usuario && ['secretaria', 'coordenador'].includes(usuario.perfil)) {
    const userResult = await query('SELECT nome FROM usuarios WHERE id = $1', [usuario.id]);
    const u = camelizeRows(userResult.rows)[0];
    if (!u) throw new ErroApp(401, 'NAO_AUTENTICADO', 'Sessão inválida ou expirada.');
    return { conversa, papel: 'secretaria', nome: u.nome };
  }
  if (chave && hash(chave) === conversa.chaveHash) return { conversa, papel: 'aluno', nome: conversa.nome };
  throw new ErroApp(403, 'ACESSO_NEGADO', 'Acesso negado.');
}

async function listarMensagens(ctx, conversaId, depois) {
  const { conversa } = await autorizar(ctx, conversaId);
  const values = [conversaId];
  const condition = depois ? ' AND created_at > $2' : '';
  if (depois) values.push(new Date(depois));
  const result = await query(
    `SELECT * FROM mensagens WHERE conversa_id = $1${condition} ORDER BY created_at ASC`,
    values,
  );
  return { status: conversa.status, mensagens: camelizeRows(result.rows).map(msg) };
}

async function enviarMensagem(ctx, conversaId, texto) {
  const { conversa, papel, nome } = await autorizar(ctx, conversaId);
  if (conversa.status === 'encerrada') throw new ErroApp(409, 'CONFLITO', 'Esta conversa foi encerrada.');
  const result = await query(
    'INSERT INTO mensagens (conversa_id, autor, autor_nome, texto) VALUES ($1, $2, $3, $4) RETURNING *',
    [conversaId, papel, nome, texto],
  );
  await query('UPDATE conversas SET updated_at = NOW() WHERE id = $1', [conversaId]);
  return msg(camelizeRows(result.rows)[0]);
}

async function listarConversas() {
  const result = await query(
    `SELECT c.*, m.texto AS ultima_texto, m.autor AS ultima_autor, m.created_at AS ultima_em
     FROM conversas c
     LEFT JOIN LATERAL (
       SELECT texto, autor, created_at FROM mensagens
       WHERE conversa_id = c.id ORDER BY created_at DESC LIMIT 1
     ) m ON TRUE
     ORDER BY c.updated_at DESC LIMIT 100`,
  );
  return camelizeRows(result.rows).map((c) => ({
    id: c.id, nome: c.nome, matricula: c.matricula, status: c.status, atualizadaEm: c.updatedAt,
    ultimaMensagem: c.ultimaTexto ? { texto: c.ultimaTexto, autor: c.ultimaAutor, em: c.ultimaEm } : null,
    aguardandoResposta: c.ultimaAutor === 'aluno' && c.status === 'aberta',
  }));
}

async function encerrar(conversaId) {
  const result = await query(
    "UPDATE conversas SET status = 'encerrada', updated_at = NOW() WHERE id = $1 RETURNING id, status",
    [conversaId],
  );
  const c = camelizeRows(result.rows)[0];
  if (!c) throw new ErroApp(404, 'NAO_ENCONTRADO', 'Conversa não encontrada.');
  return { id: c.id, status: c.status };
}

module.exports = { abrirConversa, listarMensagens, enviarMensagem, listarConversas, encerrar };
