const bcrypt = require('bcryptjs');
const { pool, transaction } = require('./config/database');

const ADMIN = {
  nome: 'Administrador de Teste',
  email: 'admin@teste.com',
  matricula: 'admin@teste.com',
  senha: 'AdminTeste2026!',
};
const ALUNOS = [
  { nome: 'Ana Teste', matricula: 'SEEDALUNO01', turma: '7º A', ano: 7 },
  { nome: 'Bruno Teste', matricula: 'SEEDALUNO02', turma: '8º A', ano: 8 },
  { nome: 'Carla Teste', matricula: 'SEEDALUNO03', turma: '9º A', ano: 9 },
];

async function seed() {
  if (process.env.NODE_ENV === 'production' && process.env.ALLOW_TEST_SEED !== 'true') {
    throw new Error('Seed de teste bloqueado em produção. Defina ALLOW_TEST_SEED=true somente se for intencional.');
  }

  const adminHash = await bcrypt.hash(ADMIN.senha, 10);
  const alunoHash = await bcrypt.hash('AlunoTeste2026!', 10);

  await transaction(async (client) => {
    const admin = await client.query(
      `INSERT INTO usuarios (nome, matricula, email, senha_hash, perfil)
       VALUES ($1, $2, $3, $4, 'coordenador')
       ON CONFLICT (matricula) DO UPDATE SET
         nome = EXCLUDED.nome,
         email = EXCLUDED.email,
         senha_hash = EXCLUDED.senha_hash,
         perfil = EXCLUDED.perfil
       RETURNING id`,
      [ADMIN.nome, ADMIN.matricula, ADMIN.email, adminHash],
    );

    const turmas = new Map();
    for (const aluno of ALUNOS) {
      const turma = await client.query(
        `INSERT INTO turmas (nome, ano, ano_letivo, status, turno)
         VALUES ($1, $2, EXTRACT(YEAR FROM CURRENT_DATE)::INTEGER, 'ativo', 'manha')
         ON CONFLICT (nome) DO UPDATE SET
           ano = EXCLUDED.ano,
           ano_letivo = EXCLUDED.ano_letivo,
           status = EXCLUDED.status,
           turno = EXCLUDED.turno
         RETURNING id`,
        [aluno.turma, aluno.ano],
      );
      turmas.set(aluno.turma, turma.rows[0].id);
    }

    for (const aluno of ALUNOS) {
      const usuario = await client.query(
        `INSERT INTO usuarios (nome, matricula, email, senha_hash, perfil)
         VALUES ($1, $2, $3, $4, 'aluno')
         ON CONFLICT (matricula) DO UPDATE SET
           nome = EXCLUDED.nome,
           email = EXCLUDED.email,
           perfil = EXCLUDED.perfil
         RETURNING id`,
        [aluno.nome, aluno.matricula, `${aluno.matricula.toLowerCase()}@teste.com`, alunoHash],
      );
      await client.query(
        `INSERT INTO alunos (nome, matricula, turma_id, usuario_id)
         VALUES ($1, $2, $3, $4)
         ON CONFLICT (matricula) DO UPDATE SET
           nome = EXCLUDED.nome,
           turma_id = EXCLUDED.turma_id,
           usuario_id = EXCLUDED.usuario_id`,
        [aluno.nome, aluno.matricula, turmas.get(aluno.turma), usuario.rows[0].id],
      );
    }

    console.log(`Seed de teste concluído. Administrador configurado (${admin.rows[0].id}).`);
  });
}

if (require.main === module) {
  seed()
    .catch((error) => {
      console.error('Falha ao executar seed:', error.message);
      process.exitCode = 1;
    })
    .finally(() => pool.end());
}

module.exports = { seed };
