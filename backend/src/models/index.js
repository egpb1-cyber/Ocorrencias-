const sequelize = require('../config/database');

const Usuario = require('./Usuario')(sequelize);
const Turma = require('./Turma')(sequelize);
const Aluno = require('./Aluno')(sequelize);
const ProfessorTurma = require('./ProfessorTurma')(sequelize);
const Ocorrencia = require('./Ocorrencia')(sequelize);
const Conversa = require('./Conversa')(sequelize);
const Mensagem = require('./Mensagem')(sequelize);
const Relatorio = require('./Relatorio')(sequelize);

Turma.hasMany(Aluno, { foreignKey: 'turmaId', as: 'alunos' });
Aluno.belongsTo(Turma, { foreignKey: 'turmaId', as: 'turma' });
Aluno.belongsTo(Usuario, { foreignKey: 'usuarioId', as: 'usuario' });

Aluno.hasMany(Ocorrencia, { foreignKey: 'alunoId', as: 'ocorrencias' });
Ocorrencia.belongsTo(Aluno, { foreignKey: 'alunoId', as: 'aluno' });
Ocorrencia.belongsTo(Turma, { foreignKey: 'turmaId', as: 'turma' });
Ocorrencia.belongsTo(Usuario, { foreignKey: 'criadoPor', as: 'autor' });
Ocorrencia.belongsTo(Usuario, { foreignKey: 'arquivadoPor', as: 'arquivador' });

Usuario.belongsToMany(Turma, { through: ProfessorTurma, foreignKey: 'professorId', otherKey: 'turmaId', as: 'turmasLecionadas' });
Turma.belongsToMany(Usuario, { through: ProfessorTurma, foreignKey: 'turmaId', otherKey: 'professorId', as: 'professores' });

Conversa.hasMany(Mensagem, { foreignKey: 'conversaId', as: 'mensagens' });
Mensagem.belongsTo(Conversa, { foreignKey: 'conversaId', as: 'conversa' });

Relatorio.belongsTo(Usuario, { foreignKey: 'enviadoPor', as: 'autor' });

module.exports = { sequelize, Usuario, Turma, Aluno, ProfessorTurma, Ocorrencia, Conversa, Mensagem, Relatorio };
