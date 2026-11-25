const router = require('express').Router();
const { rateLimit } = require('express-rate-limit');
const env = require('../config/env');
const autenticar = require('../middlewares/autenticar');
const { lerToken, verificar } = require('../middlewares/autenticar');
const autorizarPerfil = require('../middlewares/autorizarPerfil');
const validar = require('../middlewares/validar');
const ctrl = require('../controllers/secretaria.controller');
const { esquemaNovaConversa, esquemaMensagem, esquemaDepois } = require('../validators/secretaria.validator');

const abrirLimite = rateLimit({
  windowMs: 60 * 60 * 1000, limit: 20, skip: () => env.isTest,
  handler: (req, res) => res.status(429).json({ codigo: 'MUITAS_TENTATIVAS', mensagem: 'Muitas conversas abertas. Tente mais tarde.' }),
});

/** Identificação opcional: com token válido, req.usuario é preenchido; sem token, o aluno usa a chave da conversa. */
const identificarOpcional = (req, res, next) => {
  const token = lerToken(req);
  if (token) {
    try { req.usuario = verificar(token); } catch { return res.status(401).json({ codigo: 'NAO_AUTENTICADO', mensagem: 'Sessão inválida ou expirada.' }); }
  }
  return next();
};

const staff = [autenticar, autorizarPerfil('secretaria', 'coordenador')];

router.post('/conversas', abrirLimite, validar(esquemaNovaConversa), ctrl.abrir); // público
router.get('/conversas', ...staff, ctrl.listar);
router.get('/conversas/:id/mensagens', identificarOpcional, validar(esquemaDepois, 'query'), ctrl.mensagens);
router.post('/conversas/:id/mensagens', identificarOpcional, validar(esquemaMensagem), ctrl.enviar);
router.post('/conversas/:id/encerramento', ...staff, ctrl.encerrar);

module.exports = router;
