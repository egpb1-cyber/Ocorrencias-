const svc = require('../services/secretaria.service');

const contexto = (req) => ({ usuario: req.usuario, chave: req.headers['x-chat-key'] });

module.exports = {
  abrir: async (req, res) => res.status(201).json(await svc.abrirConversa(req.body)),
  listar: async (req, res) => res.json(await svc.listarConversas()),
  mensagens: async (req, res) => res.json(await svc.listarMensagens(contexto(req), req.params.id, req.consulta.depois)),
  enviar: async (req, res) => res.status(201).json(await svc.enviarMensagem(contexto(req), req.params.id, req.body.texto)),
  encerrar: async (req, res) => res.json(await svc.encerrar(req.params.id)),
};
