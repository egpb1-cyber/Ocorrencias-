const svc = require('../services/relatorio.service');

module.exports = {
  enviar: async (req, res) => res.status(201).json(await svc.registrar(req.usuario, req.file, req.body)),
  listar: async (req, res) => res.json(await svc.listar(req.usuario)),
  baixar: async (req, res) => {
    const { caminho, nome } = await svc.arquivoParaDownload(req.usuario, req.params.id);
    res.download(caminho, nome);
  },
};
