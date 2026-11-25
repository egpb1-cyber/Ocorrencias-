module.exports = (...perfis) => (req, res, next) =>
  perfis.includes(req.usuario.perfil)
    ? next()
    : res.status(403).json({ codigo: 'ACESSO_NEGADO', mensagem: 'Acesso negado.' });
