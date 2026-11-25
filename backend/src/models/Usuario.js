const { DataTypes } = require('sequelize');
const { PERFIS } = require('../utils/constantes');

module.exports = (sequelize) =>
  sequelize.define('Usuario', {
    id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
    nome: { type: DataTypes.STRING(120), allowNull: false },
    matricula: { type: DataTypes.STRING(20), allowNull: false, unique: true },
    email: { type: DataTypes.STRING(160), allowNull: false },
    senhaHash: { type: DataTypes.STRING, allowNull: false },
    perfil: { type: DataTypes.ENUM(...PERFIS), allowNull: false },
  }, { tableName: 'usuarios' });
