const router = require('express').Router();
const autenticar = require('../middlewares/autenticar');
const autorizarPerfil = require('../middlewares/autorizarPerfil');
const validar = require('../middlewares/validar');
const ctrl = require('../controllers/cadastro.controller');
const { esquemaTurma, esquemaVinculo } = require('../validators/cadastro.validator');

router.use(autenticar);

router.get('/', autorizarPerfil('professor', 'coordenador'), ctrl.listarTurmas); // R11
router.post('/', autorizarPerfil('coordenador'), validar(esquemaTurma), ctrl.criarTurma); // R14
router.get('/:id/professores', autorizarPerfil('coordenador'), ctrl.professoresDaTurma); // R18
router.post('/:id/professores', autorizarPerfil('coordenador'), validar(esquemaVinculo), ctrl.vincularProfessor); // R19

module.exports = router;
