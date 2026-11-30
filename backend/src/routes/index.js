const router = require('express').Router();
const { pool } = require('../config/database');
const autenticar = require('../middlewares/autenticar');
const autorizarPerfil = require('../middlewares/autorizarPerfil');
const validar = require('../middlewares/validar');
const ctrlOcorrencia = require('../controllers/ocorrencia.controller');
const ctrlCadastro = require('../controllers/cadastro.controller');
const { esquemaHistorico } = require('../validators/ocorrencia.validator');

router.get('/health', async (req, res) => { // R01
  let banco = 'desconectado';
  try { await pool.query('SELECT 1'); banco = 'conectado'; } catch { /* mantém desconectado */ }
  res.json({ status: 'ok', banco });
});

router.use('/auth', require('./auth.routes')); // R02, R03
router.use('/ocorrencias', require('./ocorrencias.routes')); // R04–R08
router.use('/alunos', require('./alunos.routes')); // R09, R12, R13, R15, R16
router.use('/turmas', require('./turmas.routes')); // R11, R14, R18, R19
router.get('/professores', autenticar, autorizarPerfil('coordenador'), ctrlCadastro.listarProfessores); // R17
router.get('/me/ocorrencias', autenticar, autorizarPerfil('aluno'), validar(esquemaHistorico, 'query'), ctrlOcorrencia.meuHistorico); // R10
router.use('/painel', require('./painel.routes')); // R20–R22
router.use('/secretaria', require('./secretaria.routes'));
router.use('/relatorios', require('./relatorios.routes'));

module.exports = router;
