require('dotenv').config();

const env = {
  nodeEnv: process.env.NODE_ENV || 'development',
  isTest: process.env.NODE_ENV === 'test',
  port: Number(process.env.PORT) || 3333,
  corsOrigin: process.env.CORS_ORIGIN || 'http://localhost:5173,http://127.0.0.1:5173',
  db: {
    dialect: process.env.DB_DIALECT || 'sqlite',
    storage: process.env.DB_STORAGE || './storage/ocorrencia-mais.sqlite',
    host: process.env.DB_HOST || 'localhost',
    port: Number(process.env.DB_PORT) || 5432,
    name: process.env.DB_NAME || 'ocorrencia_mais',
    user: process.env.DB_USER || 'postgres',
    pass: process.env.DB_PASS || 'postgres',
  },
  jwt: {
    secret: process.env.JWT_SECRET || 'segredo-de-desenvolvimento',
    expiresIn: process.env.JWT_EXPIRES_IN || '8h',
    expiresInLembrar: process.env.JWT_EXPIRES_IN_LEMBRAR || '30d',
  },
  email: {
    dominio: process.env.EMAIL_DOMAIN || 'escola.edu.br',
    host: process.env.SMTP_HOST || '',
    port: Number(process.env.SMTP_PORT) || 587,
    user: process.env.SMTP_USER || '',
    pass: process.env.SMTP_PASS || '',
    from: process.env.SMTP_FROM || 'Ocorrência+ <nao-responder@escola.edu.br>',
  },
};

if (env.nodeEnv === 'production' && env.jwt.secret === 'segredo-de-desenvolvimento') {
  throw new Error('Defina JWT_SECRET em produção.');
}

module.exports = env;
