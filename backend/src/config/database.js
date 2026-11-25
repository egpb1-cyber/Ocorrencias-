const path = require('path');
const { Sequelize } = require('sequelize');
const env = require('./env');

const comum = { logging: false, define: { underscored: true } };

const sequelize =
  env.db.dialect === 'postgres'
    ? new Sequelize(env.db.name, env.db.user, env.db.pass, {
        host: env.db.host,
        port: env.db.port,
        dialect: 'postgres',
        ...comum,
      })
    : new Sequelize({
        dialect: 'sqlite',
        storage: env.db.storage === ':memory:' ? ':memory:' : path.resolve(env.db.storage),
        ...comum,
      });

module.exports = sequelize;
