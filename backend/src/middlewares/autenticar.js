const jwt = require('jsonwebtoken');
const env = require('../config/env');

function lerToken(req) {
  const [esquema, token] = (req.headers.authorization || '').split(' ');
  return esquema === 'Bearer' && token ? token : null;
}

function verificar(token) {
  const { sub, perfil } = jwt.verify(token, env.jwt.secret);
  return { id: sub, perfil };
}

const autenticar = (req, res, next) => {
  const token = lerToken(req);
  if (!token) return res.status(401).json({ codigo: 'NAO_AUTENTICADO', mensagem: 'Faça login para continuar.' });
  try {
    req.usuario = verificar(token);
    return next();
  } catch {
    return res.status(401).json({ codigo: 'NAO_AUTENTICADO', mensagem: 'Sessão inválida ou expirada.' });
  }
};

module.exports = autenticar;
module.exports.lerToken = lerToken;
module.exports.verificar = verificar;
