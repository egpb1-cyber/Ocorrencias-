const Joi = require('joi');
module.exports = { esquemaRelatorio: Joi.object({ descricao: Joi.string().trim().allow('').max(300) }) };
