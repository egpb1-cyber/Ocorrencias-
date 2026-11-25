const { DataTypes } = require('sequelize');

module.exports = (sequelize) =>
  sequelize.define('Mensagem', {
    id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
    conversaId: { type: DataTypes.UUID, allowNull: false },
    autor: { type: DataTypes.ENUM('aluno', 'secretaria'), allowNull: false },
    autorNome: { type: DataTypes.STRING(120), allowNull: false },
    texto: { type: DataTypes.STRING(1000), allowNull: false },
  }, { tableName: 'mensagens', updatedAt: false });
