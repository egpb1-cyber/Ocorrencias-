const ErroApp = require('../utils/ErroApp');

const MENSAGENS = {
  'any.required': 'Campo obrigatório.',
  'string.empty': 'Campo obrigatório.',
  'string.base': 'Valor inválido.',
  'string.min': 'Mínimo de {#limit} caracteres.',
  'string.max': 'Máximo de {#limit} caracteres.',
  'string.guid': 'Identificador inválido.',
  'string.email': 'E-mail inválido.',
  'any.only': 'Valor inválido.',
  'date.base': 'Data inválida.',
  'date.format': 'Data inválida (use AAAA-MM-DD).',
  'date.max': 'A data não pode ser futura.',
  'number.base': 'Número inválido.',
  'number.min': 'Valor abaixo do mínimo.',
  'number.max': 'Valor acima do máximo.',
};

/** Valida body (padrão) ou query. O resultado da query fica em req.consulta (req.query é somente leitura no Express 5). */
module.exports = (esquema, alvo = 'body') => (req, res, next) => {
  const { value, error } = esquema.validate(req[alvo] ?? {}, { abortEarly: false, stripUnknown: true, convert: true, messages: MENSAGENS });
  if (error) {
    const detalhes = error.details.map((d) => ({ campo: d.path.join('.'), mensagem: d.message }));
    throw new ErroApp(400, 'VALIDACAO', 'Dados inválidos.', detalhes);
  }
  if (alvo === 'query') req.consulta = value;
  else req[alvo] = value;
  next();
};
