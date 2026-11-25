const { DataTypes } = require('sequelize');

module.exports = (sequelize) =>
  sequelize.define('Relatorio', {
    id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
    nomeOriginal: { type: DataTypes.STRING(255), allowNull: false },
    arquivo: { type: DataTypes.STRING(255), allowNull: false },
    mimetype: { type: DataTypes.STRING(120) },
    tamanho: { type: DataTypes.INTEGER, allowNull: false },
    descricao: { type: DataTypes.STRING(300) },
    enviadoPor: { type: DataTypes.UUID, allowNull: false },
  }, { tableName: 'relatorios', updatedAt: false });
