/**
 * Dados de DESENVOLVIMENTO. Senha de todos os usuários: senha123.
 * Não executa em produção.
 */
const bcrypt = require('bcryptjs');
const env = require('../config/env');
const { pool, query } = require('../config/database');
const { camelizeRows } = require('../utils/db');
const { preparar } = require('./setup');
const { diasAtrasISO } = require('../utils/datas');

const SENHA = 'senha123';
const email = (m) => `${m}@${env.email.dominio}`;

async function semear() {
  if (env.nodeEnv === 'production') throw new Error('Seed bloqueado em produção.');
  await preparar({ force: true });
  const senhaHash = await bcrypt.hash(SENHA, 10);

  const mkUsuario = async (nome, matricula, perfil) => {
    const result = await query(
      `INSERT INTO usuarios (nome, matricula, perfil, email, senha_hash)
       VALUES ($1, $2, $3, $4, $5)
       ON CONFLICT (matricula) DO UPDATE SET nome = EXCLUDED.nome, perfil = EXCLUDED.perfil,
         email = EXCLUDED.email, senha_hash = EXCLUDED.senha_hash
       RETURNING *`,
      [nome, matricula, perfil, email(matricula), senhaHash],
    );
    return camelizeRows(result.rows)[0];
  };
  const mkTurma = async (nome, ano, turno) => {
    const result = await query(
      `INSERT INTO turmas (nome, ano, turno)
       VALUES ($1, $2, $3)
       ON CONFLICT (nome) DO UPDATE SET ano = EXCLUDED.ano, turno = EXCLUDED.turno
       RETURNING *`,
      [nome, ano, turno],
    );
    return camelizeRows(result.rows)[0];
  };
  const mkAluno = async (nome, matricula, turmaId, usuarioId) => {
    const result = await query(
      `INSERT INTO alunos (nome, matricula, turma_id, usuario_id)
       VALUES ($1, $2, $3, $4)
       ON CONFLICT (matricula) DO UPDATE SET nome = EXCLUDED.nome, turma_id = EXCLUDED.turma_id,
         usuario_id = EXCLUDED.usuario_id
       RETURNING *`,
      [nome, matricula, turmaId, usuarioId],
    );
    return camelizeRows(result.rows)[0];
  };

  const coord = await mkUsuario('Verônica Lima', '2026000001', 'coordenador');
  const marcos = await mkUsuario('Prof. Marcos Andrade', '2026000002', 'professor');
  const helena = await mkUsuario('Profa. Helena Souza', '2026000003', 'professor');
  await mkUsuario('Renata Duarte (Secretaria)', '2026000004', 'secretaria');

  const defs = [[6, 'ABC'], [7, 'ABC'], [8, 'AB'], [9, 'ABC']];
  const turmas = {};
  for (const [ano, letras] of defs) {
    for (const letra of letras) {
      const nome = `${ano}º ${letra}`;
      turmas[nome] = await mkTurma(nome, ano, letra === 'C' ? 'tarde' : 'manha');
    }
  }

  await query(
    `INSERT INTO professores_turmas (professor_id, turma_id) VALUES
      ($1, $2), ($1, $3), ($4, $5)
     ON CONFLICT DO NOTHING`,
    [marcos.id, turmas['8º A'].id, turmas['9º B'].id, helena.id, turmas['7º C'].id],
  );

  const alunosPorTurma = {
    '8º A': ['Ana Clara Silva', 'Bruno Alves Lima', 'Daniela Rocha Torres', 'Eduardo Pires Santos', 'Fernanda Lopes Dias', 'Lucas Gabriel Oliveira', 'Mateus Costa Ribeiro'],
    '8º B': ['Helena Martins Prado', 'Igor Nogueira Faria', 'Júlia Barros Cunha', 'Kauã Ribeiro Melo'],
    '9º B': ['Carlos Henrique Souza', 'Mariana Fernandes', 'Natália Vieira Rocha', 'Otávio Lima Cardoso', 'Paula Mendes Lacerda'],
    '7º C': ['Gabriela Medeiros', 'Rafael Tavares Neves', 'Sofia Andrade Pinto', 'Thiago Moreira Leal'],
    '9º A': ['Vitória Campos Braga', 'Wesley Duarte Matos', 'Yasmin Teixeira Gomes'],
    '6º A': ['Alice Freitas Borges', 'Benício Araújo Dias', 'Cecília Monteiro Reis'],
    '7º A': ['Davi Lucas Cavalcante', 'Elisa Rangel Moraes'],
    '9º C': ['Felipe Santana Moura', 'Giovana Leite Campos'],
  };
  const alunos = {};
  let seq = 0;
  const matriculaDe = (turma, i) => {
    if (turma === '8º A') return `20260101${String(i + 1).padStart(2, '0')}`;
    seq += 1;
    return `202602${String(seq).padStart(4, '0')}`;
  };
  for (const [turma, nomes] of Object.entries(alunosPorTurma)) {
    for (const [i, nome] of nomes.entries()) {
      const matricula = matriculaDe(turma, i);
      const usuario = await mkUsuario(nome, matricula, 'aluno');
      alunos[nome] = await mkAluno(nome, matricula, turmas[turma].id, usuario.id);
    }
  }

  const autorDa = (turma) => (['8º A', '9º B'].includes(turma) ? marcos : turma === '7º C' ? helena : coord);
  const oc = async (aluno, turma, dias, tipo, gravidade, descricao, extra = {}) => {
    const result = await query(
      `INSERT INTO ocorrencias
        (aluno_id, turma_id, tipo, gravidade, descricao, data_ocorrencia, criado_por)
       VALUES ($1, $2, $3, $4, $5, $6, $7) RETURNING id`,
      [alunos[aluno].id, turmas[turma].id, tipo, gravidade, descricao, diasAtrasISO(dias), autorDa(turma).id],
    );
    if (extra.arquivar) {
      await query(
        'UPDATE ocorrencias SET arquivada = TRUE, motivo_arquivamento = $1, arquivado_por = $2, arquivado_em = NOW() WHERE id = $3',
        [extra.arquivar, coord.id, result.rows[0].id],
      );
    }
  };

  await oc('Eduardo Pires Santos', '8º A', 2, 'indisciplina', 'grave', 'Desrespeitou o professor durante a aula de Matemática.');
  await oc('Eduardo Pires Santos', '8º A', 5, 'indisciplina', 'grave', 'Discussão acalorada com colega, com ameaça verbal.');
  await oc('Eduardo Pires Santos', '8º A', 9, 'indisciplina', 'media', 'Discussão com colega no recreio.');
  await oc('Eduardo Pires Santos', '8º A', 14, 'uso_indevido_celular', 'leve', 'Uso de celular em sala de aula.');
  await oc('Eduardo Pires Santos', '8º A', 21, 'atraso', 'leve', 'Chegou 20 minutos atrasado.');
  await oc('Eduardo Pires Santos', '8º A', 40, 'dano_patrimonio', 'media', 'Riscou a carteira escolar.', { arquivar: 'Registro lançado no aluno errado.' });
  await oc('Ana Clara Silva', '8º A', 3, 'uso_indevido_celular', 'leve', 'Utilizou o celular durante a explicação.');
  await oc('Ana Clara Silva', '8º A', 12, 'destaque_positivo', 'leve', 'Ajudou colegas na atividade de Ciências.');
  await oc('Daniela Rocha Torres', '8º A', 4, 'atraso', 'leve', 'Atraso recorrente no 1º período.');
  await oc('Daniela Rocha Torres', '8º A', 11, 'indisciplina', 'media', 'Conversa paralela durante a prova.');
  await oc('Daniela Rocha Torres', '8º A', 19, 'atraso', 'leve', 'Chegou após o início da aula.');
  await oc('Lucas Gabriel Oliveira', '8º A', 6, 'atraso', 'leve', 'Atraso recorrente no 1º período.');
  await oc('Lucas Gabriel Oliveira', '8º A', 16, 'indisciplina', 'media', 'Não cumpriu a orientação do professor.');
  await oc('Mateus Costa Ribeiro', '8º A', 28, 'atraso', 'leve', 'Chegou atrasado ao 2º horário.');

  await oc('Gabriela Medeiros', '7º C', 3, 'indisciplina', 'grave', 'Desrespeito ao professor em sala.');
  await oc('Gabriela Medeiros', '7º C', 8, 'indisciplina', 'grave', 'Recusou-se a sair da sala após advertência.');
  await oc('Gabriela Medeiros', '7º C', 15, 'indisciplina', 'grave', 'Agressão verbal a colega.');
  await oc('Gabriela Medeiros', '7º C', 22, 'uso_indevido_celular', 'media', 'Gravou a aula sem autorização.');
  await oc('Rafael Tavares Neves', '7º C', 10, 'atraso', 'leve', 'Atraso na entrada.');
  await oc('Sofia Andrade Pinto', '7º C', 7, 'destaque_positivo', 'media', 'Liderou o projeto de leitura da turma.');

  await oc('Carlos Henrique Souza', '9º B', 5, 'indisciplina', 'media', 'Discussão com colega no recreio.');
  await oc('Carlos Henrique Souza', '9º B', 20, 'uso_indevido_celular', 'leve', 'Celular durante a avaliação.');
  await oc('Mariana Fernandes', '9º B', 4, 'dano_patrimonio', 'grave', 'Danos materiais à carteira escolar.');
  await oc('Mariana Fernandes', '9º B', 18, 'dano_patrimonio', 'media', 'Quebrou a tampa de uma lixeira.');
  await oc('Natália Vieira Rocha', '9º B', 13, 'atraso', 'leve', 'Atraso após o intervalo.');

  await oc('Helena Martins Prado', '8º B', 6, 'indisciplina', 'media', 'Conversas paralelas persistentes.');
  await oc('Igor Nogueira Faria', '8º B', 9, 'uso_indevido_celular', 'leve', 'Celular durante a aula de Inglês.');
  await oc('Igor Nogueira Faria', '8º B', 25, 'indisciplina', 'grave', 'Provocou briga no pátio.');
  await oc('Vitória Campos Braga', '9º A', 8, 'atraso', 'leve', 'Atraso na primeira aula.');
  await oc('Wesley Duarte Matos', '9º A', 12, 'indisciplina', 'grave', 'Desacato à coordenação.');
  await oc('Wesley Duarte Matos', '9º A', 30, 'indisciplina', 'media', 'Saiu da sala sem autorização.');
  await oc('Alice Freitas Borges', '6º A', 5, 'destaque_positivo', 'leve', 'Participação exemplar na feira de ciências.');
  await oc('Benício Araújo Dias', '6º A', 10, 'atraso', 'leve', 'Atraso na entrada.');
  await oc('Davi Lucas Cavalcante', '7º A', 14, 'uso_indevido_celular', 'media', 'Uso de celular após advertência.');
  await oc('Felipe Santana Moura', '9º C', 17, 'indisciplina', 'leve', 'Conversa durante a explicação.');

  console.log('✔ Dados de desenvolvimento criados.');
  console.log('  Coordenadora: 2026000001 | Prof. Marcos: 2026000002 | Profa. Helena: 2026000003');
  console.log('  Secretaria:   2026000004 | Aluno (8º A): 2026010101 … 2026010107');
  console.log(`  Senha de todos: ${SENHA}`);
}

module.exports = { semear };

if (require.main === module) {
  semear().then(() => pool.end()).catch((error) => { console.error('✖', error); process.exit(1); });
}
