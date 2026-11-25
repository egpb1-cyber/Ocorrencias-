const auth = require('../services/auth.service');

module.exports = {
  login: async (req, res) => res.json(await auth.login(req.body)),
  me: async (req, res) => res.json(await auth.me(req.usuario.id)),
  esqueciSenha: async (req, res) => res.json(await auth.esqueciSenha(req.body)),
  alterarSenha: async (req, res) => res.json(await auth.alterarSenha(req.usuario.id, req.body)),
};
