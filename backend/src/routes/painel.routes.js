const router = require('express').Router();
const autenticar = require('../middlewares/autenticar');
const autorizarPerfil = require('../middlewares/autorizarPerfil');
const validar = require('../middlewares/validar');
const ctrl = require('../controllers/painel.controller');
const { esquemaPainel } = require('../validators/cadastro.validator');

router.use(autenticar, autorizarPerfil('professor', 'coordenador'), validar(esquemaPainel, 'query'));

router.get('/resumo', ctrl.resumo); // R22
router.get('/turmas', ctrl.turmas); // R20
router.get('/alunos-em-atencao', ctrl.alunosEmAtencao); // R21

module.exports = router;
