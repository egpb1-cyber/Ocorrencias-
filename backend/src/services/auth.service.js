const crypto = require('crypto');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const env = require('../config/env');
const { Usuario } = require('../models');
const ErroApp = require('../utils/ErroApp');
const { enviarEmail } = require('../utils/email');

const publico = (u) => ({ id: u.id, nome: u.nome, matricula: u.matricula, perfil: u.perfil });

async function login({ matricula, senha, manterConectado }) {
  const usuario = await Usuario.findOne({ where: { matricula } });
  const ok = usuario && (await bcrypt.compare(senha, usuario.senhaHash));
  // Mensagem genérica: não revela se a matrícula existe (Req. 5.2)
  if (!ok) throw new ErroApp(401, 'CREDENCIAIS_INVALIDAS', 'Matrícula ou senha inválidos.');

  const token = jwt.sign({ perfil: usuario.perfil }, env.jwt.secret, {
    subject: usuario.id,
    expiresIn: manterConectado ? env.jwt.expiresInLembrar : env.jwt.expiresIn,
  });
  return { token, usuario: publico(usuario) };
}

async function me(id) {
  const usuario = await Usuario.findByPk(id);
  if (!usuario) throw new ErroApp(401, 'NAO_AUTENTICADO', 'Sessão inválida ou expirada.');
  return publico(usuario);
}

function gerarSenhaProvisoria() {
  const alfabeto = 'ABCDEFGHJKMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789';
  return Array.from(crypto.randomBytes(10), (b) => alfabeto[b % alfabeto.length]).join('');
}

/** Gera uma nova senha e a envia ao e-mail institucional. A resposta é sempre a mesma (não revela se a matrícula existe). */
async function esqueciSenha({ matricula }) {
  const usuario = await Usuario.findOne({ where: { matricula } });
  if (usuario) {
    const nova = gerarSenhaProvisoria();
    usuario.senhaHash = await bcrypt.hash(nova, 10);
    await usuario.save();
    await enviarEmail({
      para: usuario.email,
      assunto: 'Ocorrência+ — sua nova senha de acesso',
      texto: `Olá, ${usuario.nome}!\n\nRecebemos um pedido de nova senha para a matrícula ${usuario.matricula}.\n\nSua nova senha provisória é: ${nova}\n\nEntre no Ocorrência+ e altere a senha pelo menu do usuário.\nSe você não fez esse pedido, avise a secretaria.`,
    });
  }
  return { mensagem: 'Se a matrícula estiver cadastrada, enviamos uma nova senha para o e-mail institucional.' };
}

async function alterarSenha(usuarioId, { senhaAtual, novaSenha }) {
  const usuario = await Usuario.findByPk(usuarioId);
  if (!usuario || !(await bcrypt.compare(senhaAtual, usuario.senhaHash))) {
    throw new ErroApp(400, 'VALIDACAO', 'Dados inválidos.', [{ campo: 'senhaAtual', mensagem: 'Senha atual incorreta.' }]);
  }
  usuario.senhaHash = await bcrypt.hash(novaSenha, 10);
  await usuario.save();
  return { mensagem: 'Senha alterada com sucesso.' };
}

module.exports = { login, me, esqueciSenha, alterarSenha };
