const alunos = require('../services/aluno.service');
const turmas = require('../services/turma.service');

module.exports = {
  listarTurmas: async (req, res) => res.json(await turmas.listar(req.usuario)),
  criarTurma: async (req, res) => res.status(201).json(await turmas.criar(req.body)),
  listarProfessores: async (req, res) => res.json(await turmas.listarProfessores()),
  professoresDaTurma: async (req, res) => res.json(await turmas.listarProfessoresDaTurma(req.params.id)),
  vincularProfessor: async (req, res) => res.status(201).json(await turmas.vincularProfessor(req.params.id, req.body.professorId)),

  listarAlunos: async (req, res) => res.json(await alunos.listar(req.usuario, req.consulta)),
  detalharAluno: async (req, res) => res.json(await alunos.detalhar(req.usuario, req.params.id)),
  criarAluno: async (req, res) => res.status(201).json(await alunos.criar(req.body)),
  transferirAluno: async (req, res) => res.json(await alunos.transferir(req.params.id, req.body.turmaId)),
  exportarAlunos: async (req, res) => {
    const csv = await alunos.exportarCsv(req.usuario, req.consulta);
    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', 'attachment; filename="alunos.csv"');
    res.send(csv);
  },
};
