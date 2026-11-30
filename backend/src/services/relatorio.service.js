const fs = require('fs');
const path = require('path');
const { query } = require('../config/database');
const { camelizeRows } = require('../utils/db');
const ErroApp = require('../utils/ErroApp');
const { PASTA } = require('../middlewares/upload');

const serializar = (r) => ({
  id: r.id, nome: r.nomeOriginal, tamanho: r.tamanho, descricao: r.descricao,
  enviadoPor: r.autorId ? { id: r.autorId, nome: r.autorNome } : null, enviadoEm: r.createdAt,
});

async function registrar(usuario, arquivo, { descricao }) {
  if (!arquivo) throw new ErroApp(400, 'VALIDACAO', 'Dados inválidos.', [{ campo: 'arquivo', mensagem: 'Anexe um arquivo.' }]);
  const nomeOriginal = Buffer.from(arquivo.originalname, 'latin1').toString('utf8');
  const result = await query(
    `INSERT INTO relatorios (nome_original, arquivo, mimetype, tamanho, descricao, enviado_por)
     VALUES ($1, $2, $3, $4, $5, $6) RETURNING id`,
    [nomeOriginal, arquivo.filename, arquivo.mimetype, arquivo.size, descricao || null, usuario.id],
  );
  const saved = await query(
    `SELECT r.*, u.id AS autor_id, u.nome AS autor_nome FROM relatorios r
     JOIN usuarios u ON u.id = r.enviado_por WHERE r.id = $1`,
    [result.rows[0].id],
  );
  return serializar(camelizeRows(saved.rows)[0]);
}

async function listar(usuario) {
  const values = [];
  const where = usuario.perfil === 'coordenador' ? '' : 'WHERE r.enviado_por = $1';
  if (where) values.push(usuario.id);
  const result = await query(
    `SELECT r.*, u.id AS autor_id, u.nome AS autor_nome
     FROM relatorios r JOIN usuarios u ON u.id = r.enviado_por
     ${where} ORDER BY r.created_at DESC LIMIT 20`,
    values,
  );
  return camelizeRows(result.rows).map(serializar);
}

async function arquivoParaDownload(usuario, id) {
  const result = await query('SELECT * FROM relatorios WHERE id = $1', [id]);
  const r = camelizeRows(result.rows)[0];
  if (!r) throw new ErroApp(404, 'NAO_ENCONTRADO', 'Relatório não encontrado.');
  if (usuario.perfil !== 'coordenador' && r.enviadoPor !== usuario.id) throw new ErroApp(403, 'ACESSO_NEGADO', 'Acesso negado.');
  const caminho = path.join(PASTA, path.basename(r.arquivo));
  if (!fs.existsSync(caminho)) throw new ErroApp(404, 'NAO_ENCONTRADO', 'Arquivo não encontrado no servidor.');
  return { caminho, nome: r.nomeOriginal };
}

module.exports = { registrar, listar, arquivoParaDownload };
