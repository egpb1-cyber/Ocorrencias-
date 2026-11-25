const router = require('express').Router();
const autenticar = require('../middlewares/autenticar');
const autorizarPerfil = require('../middlewares/autorizarPerfil');
const validar = require('../middlewares/validar');
const upload = require('../middlewares/upload');
const ctrl = require('../controllers/relatorio.controller');
const { esquemaRelatorio } = require('../validators/relatorio.validator');

router.use(autenticar, autorizarPerfil('professor', 'coordenador'));

router.post('/', upload.single('arquivo'), validar(esquemaRelatorio), ctrl.enviar);
router.get('/', ctrl.listar);
router.get('/:id/download', ctrl.baixar);

module.exports = router;
