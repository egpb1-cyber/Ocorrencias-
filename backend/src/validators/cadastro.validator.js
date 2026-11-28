const Joi = require('joi');
const { TURNOS } = require('../utils/constantes');

const uuid = Joi.string().uuid();

module.exports = {
  esquemaTurma: Joi.object({
    nome: Joi.string().trim().min(1).max(30).required(),
    ano: Joi.number().integer().min(1).max(12).required(),
    anoLetivo: Joi.number().integer().min(1).max(9999).default(new Date().getFullYear()),
    status: Joi.string().valid('ativo', 'inativo').default('ativo'),
    turno: Joi.string().valid(...TURNOS).default('manha'),
  }),
  esquemaAluno: Joi.object({
    nome: Joi.string().trim().min(3).max(120).required(),
    matricula: Joi.string().trim().pattern(/^[0-9A-Za-z]{4,20}$/).required().messages({ 'string.pattern.base': 'Use de 4 a 20 letras ou números.' }),
    turmaId: uuid.required(),
    email: Joi.string().trim().email().max(160),
  }),
  esquemaTransferencia: Joi.object({ turmaId: uuid.required() }),
  esquemaVinculo: Joi.object({ professorId: uuid.required() }),
  esquemaListagemAlunos: Joi.object({
    q: Joi.string().trim().allow('').max(120),
    turmaId: uuid,
    turmaIds: Joi.string().trim().max(600), // lista separada por vírgulas
    situacao: Joi.string().valid('todas', 'regular', 'atencao').default('todas'),
    ordenar: Joi.string().valid('nome_asc', 'nome_desc', 'ocorrencias').default('nome_asc'),
    page: Joi.number().integer().min(1).default(1),
    pageSize: Joi.number().integer().min(1).max(50).default(10),
  }),
  esquemaPainel: Joi.object({
    periodoDias: Joi.number().valid(30, 60, 90).default(30),
    turmaId: uuid,
  }),
};
