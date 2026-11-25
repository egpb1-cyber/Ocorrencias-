const { DataTypes } = require('sequelize');

// Conversa do chat "Fale com a secretaria" (pode ser aberta sem login).
module.exports = (sequelize) =>
  sequelize.define('Conversa', {
    id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
    nome: { type: DataTypes.STRING(120), allowNull: false },
    matricula: { type: DataTypes.STRING(20) },
    chaveHash: { type: DataTypes.STRING(64), allowNull: false }, // sha256 da chave guardada no navegador do aluno
    status: { type: DataTypes.ENUM('aberta', 'encerrada'), allowNull: false, defaultValue: 'aberta' },
  }, { tableName: 'conversas' });
