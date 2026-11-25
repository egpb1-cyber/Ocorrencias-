const { DataTypes } = require('sequelize');

module.exports = (sequelize) =>
  sequelize.define('ProfessorTurma', {
    professorId: { type: DataTypes.UUID, primaryKey: true },
    turmaId: { type: DataTypes.UUID, primaryKey: true },
  }, { tableName: 'professores_turmas', timestamps: false });
