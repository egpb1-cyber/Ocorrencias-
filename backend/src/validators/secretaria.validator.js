const Joi = require('joi');

const texto = Joi.string().trim().min(1).max(1000).required();

module.exports = {
  esquemaNovaConversa: Joi.object({
    nome: Joi.string().trim().min(3).max(120).required(),
    matricula: Joi.string().trim().allow('').max(20),
    mensagem: texto,
  }),
  esquemaMensagem: Joi.object({ texto }),
  esquemaDepois: Joi.object({ depois: Joi.date().iso() }),
};
