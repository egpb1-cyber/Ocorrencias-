const Joi = require('joi');
const { TIPOS, GRAVIDADES } = require('../utils/constantes');

const esquemaRegistro = Joi.object({
  alunoId: Joi.string().uuid().required(),
  tipo: Joi.string().valid(...TIPOS).required(),
  gravidade: Joi.string().valid(...GRAVIDADES).required(),
  descricao: Joi.string().trim().min(1).max(500).required(),
  data: Joi.date().iso().max('now').required(),
  referenciaId: Joi.string().uuid().allow(null),
});

const esquemaArquivamento = Joi.object({
  motivo: Joi.string().trim().min(1).max(500).required(),
});

const filtrosComuns = {
  situacao: Joi.string().valid('ativas', 'arquivadas', 'todas').default('ativas'),
  tipo: Joi.string().valid(...TIPOS),
  gravidade: Joi.string().valid(...GRAVIDADES),
  dataInicio: Joi.date().iso(),
  dataFim: Joi.date().iso(),
  page: Joi.number().integer().min(1).default(1),
  pageSize: Joi.number().integer().min(1).max(50).default(10),
};

const esquemaListagem = Joi.object({
  ...filtrosComuns,
  q: Joi.string().trim().allow('').max(120),
  turmaId: Joi.string().uuid(),
});

const esquemaHistorico = Joi.object(filtrosComuns);

module.exports = { esquemaRegistro, esquemaArquivamento, esquemaListagem, esquemaHistorico };
