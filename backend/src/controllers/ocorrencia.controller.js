const svc = require('../services/ocorrencia.service');

module.exports = {
  registrar: async (req, res) => res.status(201).json(await svc.registrar(req.usuario, req.body)),
  listar: async (req, res) => res.json(await svc.listar(req.usuario, req.consulta)),
  detalhar: async (req, res) => res.json(await svc.detalhar(req.usuario, req.params.id)),
  arquivar: async (req, res) => res.json(await svc.arquivar(req.usuario, req.params.id, req.body.motivo)),
  historicoAluno: async (req, res) => res.json(await svc.historicoAluno(req.usuario, req.params.id, req.consulta)),
  meuHistorico: async (req, res) => res.json(await svc.meuHistorico(req.usuario, req.consulta)),
};
