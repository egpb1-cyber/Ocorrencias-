const fs = require('fs');
const path = require('path');
const nodemailer = require('nodemailer');
const env = require('../config/env');

let transporte;
function obterTransporte() {
  if (!env.email.host) return null;
  if (!transporte) {
    transporte = nodemailer.createTransport({
      host: env.email.host,
      port: env.email.port,
      secure: env.email.port === 465,
      auth: env.email.user ? { user: env.email.user, pass: env.email.pass } : undefined,
    });
  }
  return transporte;
}

/**
 * Envia um e-mail. Sem SMTP configurado (modo desenvolvimento), o conteúdo é
 * impresso no console e gravado em storage/emails para facilitar os testes.
 */
async function enviarEmail({ para, assunto, texto }) {
  const t = obterTransporte();
  if (t) return t.sendMail({ from: env.email.from, to: para, subject: assunto, text: texto });

  if (!env.isTest) {
    const pasta = path.resolve(__dirname, '../../storage/emails');
    fs.mkdirSync(pasta, { recursive: true });
    const arquivo = path.join(pasta, `${Date.now()}-${para.replace(/[^a-z0-9@.]/gi, '_')}.txt`);
    fs.writeFileSync(arquivo, `Para: ${para}\nAssunto: ${assunto}\n\n${texto}\n`);
    console.log(`\n📧 [e-mail simulado] para ${para}\n   Assunto: ${assunto}\n${texto.split('\n').map((l) => `   ${l}`).join('\n')}\n`);
  }
  return { simulado: true };
}

module.exports = { enviarEmail };
