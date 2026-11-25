const router = require('express').Router();
const autenticar = require('../middlewares/autenticar');
const autorizarPerfil = require('../middlewares/autorizarPerfil');
const validar = require('../middlewares/validar');
const ctrl = require('../controllers/ocorrencia.controller');
const { esquemaRegistro, esquemaListagem, esquemaArquivamento } = require('../validators/ocorrencia.validator');

router.use(autenticar);

router.post('/', autorizarPerfil('professor', 'coordenador'), validar(esquemaRegistro), ctrl.registrar); // R04
router.get('/', autorizarPerfil('professor', 'coordenador'), validar(esquemaListagem, 'query'), ctrl.listar); // R05
router.get('/:id', ctrl.detalhar); // R06 (escopo no service)
router.post('/:id/arquivamento', autorizarPerfil('professor', 'coordenador'), validar(esquemaArquivamento), ctrl.arquivar); // R07

router.all('/:id', (req, res) => // R08 — rotas que existem apenas para recusar
  res.status(405).json({
    codigo: 'METODO_NAO_PERMITIDO',
    mensagem: 'Ocorrências não podem ser editadas ou excluídas. Registre uma nova ocorrência ou arquive esta.',
  }));

module.exports = router;
