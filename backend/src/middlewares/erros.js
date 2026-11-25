module.exports = (erro, req, res, next) => { // eslint-disable-line no-unused-vars
  if (erro.status && erro.codigo) {
    return res.status(erro.status).json({ codigo: erro.codigo, mensagem: erro.message, detalhes: erro.detalhes });
  }
  if (erro.type === 'entity.parse.failed') {
    return res.status(400).json({ codigo: 'VALIDACAO', mensagem: 'JSON inválido.' });
  }
  if (erro.name === 'MulterError') {
    const mensagem = erro.code === 'LIMIT_FILE_SIZE' ? 'Arquivo maior que o limite de 10 MB.' : 'Falha no envio do arquivo.';
    return res.status(400).json({ codigo: 'VALIDACAO', mensagem });
  }
  if (erro.name === 'SequelizeUniqueConstraintError') {
    return res.status(409).json({ codigo: 'CONFLITO', mensagem: 'Registro duplicado.' });
  }
  if (String(erro.message).startsWith('OCORRENCIA_') || /Ocorrências? (arquivada )?não pode/.test(String(erro.message))) {
    return res.status(405).json({ codigo: 'METODO_NAO_PERMITIDO', mensagem: 'Ocorrências não podem ser editadas ou excluídas.' });
  }
  console.error(erro);
  return res.status(500).json({ codigo: 'ERRO_INTERNO', mensagem: 'Erro inesperado.' });
};
