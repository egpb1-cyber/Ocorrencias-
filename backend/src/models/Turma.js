const { DataTypes } = require('sequelize');
const { TURNOS } = require('../utils/constantes');

module.exports = (sequelize) =>
  sequelize.define('Turma', {
    id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
    nome: { type: DataTypes.STRING(30), allowNull: false, unique: true },
    ano: { type: DataTypes.INTEGER, allowNull: false },
    anoLetivo: { type: DataTypes.INTEGER, allowNull: false, defaultValue: new Date().getFullYear() },
    status: { type: DataTypes.ENUM('ativo', 'inativo'), allowNull: false, defaultValue: 'ativo' },
    turno: { type: DataTypes.ENUM(...TURNOS), allowNull: false, defaultValue: 'manha' },
  }, { tableName: 'turmas' });
