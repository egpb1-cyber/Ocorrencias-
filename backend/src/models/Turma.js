const { DataTypes } = require('sequelize');
const { TURNOS } = require('../utils/constantes');

module.exports = (sequelize) =>
  sequelize.define('Turma', {
    id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
    nome: { type: DataTypes.STRING(30), allowNull: false, unique: true },
    ano: { type: DataTypes.INTEGER, allowNull: false },
    turno: { type: DataTypes.ENUM(...TURNOS), allowNull: false, defaultValue: 'manha' },
  }, { tableName: 'turmas' });
