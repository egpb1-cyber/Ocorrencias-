const svc = require('../services/painel.service');

module.exports = {
  resumo: async (req, res) => res.json(await svc.resumo(req.usuario, req.consulta)),
  turmas: async (req, res) => res.json(await svc.turmasEmAtencao(req.usuario, req.consulta)),
  alunosEmAtencao: async (req, res) => res.json(await svc.alunosEmAtencao(req.usuario, req.consulta)),
};
