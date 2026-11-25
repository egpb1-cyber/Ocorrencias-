const router = require('express').Router();
const { rateLimit } = require('express-rate-limit');
const env = require('../config/env');
const autenticar = require('../middlewares/autenticar');
const validar = require('../middlewares/validar');
const ctrl = require('../controllers/auth.controller');
const { esquemaLogin, esquemaEsqueciSenha, esquemaAlterarSenha } = require('../validators/auth.validator');

const limitar = (max, janelaMin, mensagem) =>
  rateLimit({
    windowMs: janelaMin * 60 * 1000, limit: max, standardHeaders: true, legacyHeaders: false,
    skip: () => env.isTest,
    handler: (req, res) => res.status(429).json({ codigo: 'MUITAS_TENTATIVAS', mensagem }),
  });

router.post('/login', limitar(10, 15, 'Muitas tentativas. Tente novamente em alguns minutos.'), validar(esquemaLogin), ctrl.login);
router.post('/esqueci-senha', limitar(5, 60, 'Muitos pedidos de nova senha. Tente novamente mais tarde.'), validar(esquemaEsqueciSenha), ctrl.esqueciSenha);
router.get('/me', autenticar, ctrl.me);
router.post('/alterar-senha', autenticar, validar(esquemaAlterarSenha), ctrl.alterarSenha);

module.exports = router;
