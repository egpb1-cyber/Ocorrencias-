const Joi = require('joi');

module.exports = {
  esquemaLogin: Joi.object({
    matricula: Joi.string().trim().min(1).max(20).required(),
    senha: Joi.string().min(1).max(100).required(),
    manterConectado: Joi.boolean().default(false),
  }),
  esquemaEsqueciSenha: Joi.object({ matricula: Joi.string().trim().min(1).max(20).required() }),
  esquemaAlterarSenha: Joi.object({
    senhaAtual: Joi.string().required(),
    novaSenha: Joi.string().min(6).max(100).required(),
  }),
};
