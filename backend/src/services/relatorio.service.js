const fs = require('fs');
const path = require('path');
const { Relatorio, Usuario } = require('../models');
const ErroApp = require('../utils/ErroApp');
const { PASTA } = require('../middlewares/upload');

const serializar = (r) => ({
  id: r.id, nome: r.nomeOriginal, tamanho: r.tamanho, descricao: r.descricao,
  enviadoPor: r.autor ? { id: r.autor.id, nome: r.autor.nome } : null, enviadoEm: r.createdAt,
});

async function registrar(usuario, arquivo, { descricao }) {
  if (!arquivo) throw new ErroApp(400, 'VALIDACAO', 'Dados inválidos.', [{ campo: 'arquivo', mensagem: 'Anexe um arquivo.' }]);
  const nomeOriginal = Buffer.from(arquivo.originalname, 'latin1').toString('utf8'); // multer entrega latin1
  const r = await Relatorio.create({
    nomeOriginal, arquivo: arquivo.filename, mimetype: arquivo.mimetype, tamanho: arquivo.size,
    descricao: descricao || null, enviadoPor: usuario.id,
  });
  return serializar(await Relatorio.findByPk(r.id, { include: [{ model: Usuario, as: 'autor', attributes: ['id', 'nome'] }] }));
}

async function listar(usuario) {
  const where = usuario.perfil === 'coordenador' ? {} : { enviadoPor: usuario.id };
  const lista = await Relatorio.findAll({ where, include: [{ model: Usuario, as: 'autor', attributes: ['id', 'nome'] }], order: [['createdAt', 'DESC']], limit: 20 });
  return lista.map(serializar);
}

async function arquivoParaDownload(usuario, id) {
  const r = await Relatorio.findByPk(id);
  if (!r) throw new ErroApp(404, 'NAO_ENCONTRADO', 'Relatório não encontrado.');
  if (usuario.perfil !== 'coordenador' && r.enviadoPor !== usuario.id) throw new ErroApp(403, 'ACESSO_NEGADO', 'Acesso negado.');
  const caminho = path.join(PASTA, path.basename(r.arquivo));
  if (!fs.existsSync(caminho)) throw new ErroApp(404, 'NAO_ENCONTRADO', 'Arquivo não encontrado no servidor.');
  return { caminho, nome: r.nomeOriginal };
}

module.exports = { registrar, listar, arquivoParaDownload };
