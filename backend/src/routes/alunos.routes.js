const router = require('express').Router();
const autenticar = require('../middlewares/autenticar');
const autorizarPerfil = require('../middlewares/autorizarPerfil');
const validar = require('../middlewares/validar');
const cadastro = require('../controllers/cadastro.controller');
const ocorrencias = require('../controllers/ocorrencia.controller');
const { esquemaAluno, esquemaTransferencia, esquemaListagemAlunos } = require('../validators/cadastro.validator');
const { esquemaHistorico } = require('../validators/ocorrencia.validator');

router.use(autenticar);
const equipe = autorizarPerfil('professor', 'coordenador');

router.get('/', equipe, validar(esquemaListagemAlunos, 'query'), cadastro.listarAlunos); // R12
router.get('/exportar', equipe, validar(esquemaListagemAlunos, 'query'), cadastro.exportarAlunos);
router.post('/', autorizarPerfil('coordenador'), validar(esquemaAluno), cadastro.criarAluno); // R15
router.get('/:id', cadastro.detalharAluno); // R13
router.get('/:id/ocorrencias', validar(esquemaHistorico, 'query'), ocorrencias.historicoAluno); // R09
router.patch('/:id/turma', autorizarPerfil('coordenador'), validar(esquemaTransferencia), cadastro.transferirAluno); // R16

module.exports = router;
