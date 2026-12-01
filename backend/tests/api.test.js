const h = require('./helpers');
const { seed } = require('../src/seed');

let coord; let marcos; let helena; let aluna; let secretaria;

beforeAll(async () => {
  await h.semear();
  coord = await h.loginComo('2026000001');
  marcos = await h.loginComo('2026000002');
  helena = await h.loginComo('2026000003');
  aluna = await h.loginComo('2026010101');
  secretaria = await h.loginComo('2026000004');
});
afterAll(() => h.pool.end());

describe('Autenticação (Req. 5)', () => {
  it('login inválido → 401 com mensagem genérica', async () => {
    const a = await h.api().post('/api/auth/login').send({ matricula: '2026000001', senha: 'errada' });
    const b = await h.api().post('/api/auth/login').send({ matricula: 'nao-existe', senha: 'errada' });
    expect(a.status).toBe(401);
    expect(a.body.codigo).toBe('CREDENCIAIS_INVALIDAS');
    expect(b.body.mensagem).toBe(a.body.mensagem);
  });
  it('campos vazios → 400 VALIDACAO', async () => {
    const r = await h.api().post('/api/auth/login').send({});
    expect(r.status).toBe(400);
    expect(r.body.detalhes.length).toBe(2);
  });
  it('sem token → 401', async () => {
    expect((await h.api().get('/api/ocorrencias')).status).toBe(401);
  });
  it('manter conectado devolve token válido e a senha nunca aparece', async () => {
    const r = await h.api().post('/api/auth/login').send({ matricula: '2026000001', senha: h.SENHA, manterConectado: true });
    expect(r.status).toBe(200);
    expect(JSON.stringify(r.body)).not.toMatch(/senha/i);
    const me = await h.api().get('/api/auth/me').set(h.auth(r.body.token));
    expect(me.body.perfil).toBe('coordenador');
  });
  it('esqueci minha senha: troca a senha e responde igual para matrícula inexistente', async () => {
    const ok = await h.api().post('/api/auth/esqueci-senha').send({ matricula: '2026010107' });
    const nao = await h.api().post('/api/auth/esqueci-senha').send({ matricula: '0000' });
    expect(ok.status).toBe(200);
    expect(nao.body.mensagem).toBe(ok.body.mensagem);
    const antiga = await h.api().post('/api/auth/login').send({ matricula: '2026010107', senha: h.SENHA });
    expect(antiga.status).toBe(401);
  });
});

describe('P1 — Imutabilidade (RN1)', () => {
  it('PATCH/PUT/DELETE → 405', async () => {
    const a = await h.alunoPorMatricula('2026010102');
    const c = await h.api().post('/api/ocorrencias').set(h.auth(coord)).send(h.dados(a.id));
    expect(c.status).toBe(201);
    for (const metodo of ['patch', 'put', 'delete']) {
      const r = await h.api()[metodo](`/api/ocorrencias/${c.body.id}`).set(h.auth(coord)).send({ descricao: 'x' });
      expect(r.status).toBe(405);
      expect(r.body.codigo).toBe('METODO_NAO_PERMITIDO');
    }
  });
  it('triggers do banco bloqueiam DELETE e UPDATE por SQL direto', async () => {
    const antes = Number((await h.query('SELECT COUNT(*) FROM ocorrencias')).rows[0].count);
    await expect(h.query('DELETE FROM ocorrencias')).rejects.toThrow(/excluídas/);
    await expect(h.query("UPDATE ocorrencias SET descricao = 'x'")).rejects.toThrow(/alteradas/);
    expect(Number((await h.query('SELECT COUNT(*) FROM ocorrencias')).rows[0].count)).toBe(antes);
    expect(Number((await h.query("SELECT COUNT(*) FROM ocorrencias WHERE descricao = 'x'")).rows[0].count)).toBe(0);
  });
});

describe('Registrar ocorrência (Req. 1)', () => {
  it('validações: descrição vazia/501, data futura, tipo inválido → 400 por campo', async () => {
    const a = await h.alunoPorMatricula('2026010101');
    const r = await h.api().post('/api/ocorrencias').set(h.auth(coord))
      .send(h.dados(a.id, { descricao: 'x'.repeat(501), data: '2999-01-01', tipo: 'inexistente' }));
    expect(r.status).toBe(400);
    expect(r.body.detalhes.map((d) => d.campo).sort()).toEqual(['data', 'descricao', 'tipo']);
  });
  it('criadoPor do body é ignorado; turma é capturada do aluno', async () => {
    const a = await h.alunoPorMatricula('2026010103');
    const r = await h.api().post('/api/ocorrencias').set(h.auth(marcos)).send(h.dados(a.id, { criadoPor: 'qualquer' }));
    expect(r.status).toBe(201);
    expect(r.body.criadoPor.nome).toBe('Prof. Marcos Andrade');
    expect(r.body.turma.nome).toBe('8º A');
    expect(r.body.arquivada).toBe(false);
  });
  it('aluno não registra → 403', async () => {
    const a = await h.alunoPorMatricula('2026010101');
    expect((await h.api().post('/api/ocorrencias').set(h.auth(aluna)).send(h.dados(a.id))).status).toBe(403);
  });
});

describe('P2 — Isolamento por vínculo (RN3)', () => {
  it('professor sem vínculo: registrar, listar por turma e detalhar → 403', async () => {
    const a = await h.alunoPorMatricula('2026010101'); // 8º A (Helena não leciona)
    expect((await h.api().post('/api/ocorrencias').set(h.auth(helena)).send(h.dados(a.id))).status).toBe(403);
    expect((await h.api().get(`/api/ocorrencias?turmaId=${a.turmaId}`).set(h.auth(helena))).status).toBe(403);
    const lista = await h.api().get('/api/ocorrencias?pageSize=50').set(h.auth(helena));
    expect(lista.body.itens.every((o) => o.turma.nome === '7º C')).toBe(true);
    const o = (await h.query('SELECT id FROM ocorrencias WHERE turma_id = $1 LIMIT 1', [a.turmaId])).rows[0];
    expect((await h.api().get(`/api/ocorrencias/${o.id}`).set(h.auth(helena))).status).toBe(403);
    expect((await h.api().post(`/api/ocorrencias/${o.id}/arquivamento`).set(h.auth(helena)).send({ motivo: 'x' })).status).toBe(403);
  });
});

describe('Listagem e filtros (Req. 2)', () => {
  it('padrão: só ativas, da mais recente para a mais antiga; filtros combinam', async () => {
    const r = await h.api().get('/api/ocorrencias?pageSize=50').set(h.auth(coord));
    expect(r.body.itens.every((o) => !o.arquivada)).toBe(true);
    const datas = r.body.itens.map((o) => o.data);
    expect([...datas].sort().reverse()).toEqual(datas);
    const f = await h.api().get('/api/ocorrencias?tipo=indisciplina&gravidade=grave&q=eduardo').set(h.auth(coord));
    expect(f.body.total).toBe(2);
    const arq = await h.api().get('/api/ocorrencias?situacao=arquivadas').set(h.auth(coord));
    expect(arq.body.total).toBe(1);
    const vazio = await h.api().get('/api/ocorrencias?q=zzzz').set(h.auth(coord));
    expect(vazio.body).toMatchObject({ itens: [], total: 0 });
  });
});

describe('P4 — Arquivamento auditado (Req. 3)', () => {
  it('exige motivo, preserva o original, audita e recusa duplo arquivamento', async () => {
    const a = await h.alunoPorMatricula('2026010104');
    const c = await h.api().post('/api/ocorrencias').set(h.auth(marcos)).send(h.dados(a.id, { descricao: 'Original' }));
    const url = `/api/ocorrencias/${c.body.id}/arquivamento`;
    expect((await h.api().post(url).set(h.auth(marcos)).send({})).status).toBe(400);
    const ok = await h.api().post(url).set(h.auth(marcos)).send({ motivo: 'Lançado por engano.' });
    expect(ok.status).toBe(200);
    expect(ok.body.arquivada).toBe(true);
    expect(ok.body.descricao).toBe('Original');
    expect(ok.body.arquivamento).toMatchObject({ motivo: 'Lançado por engano.', por: { nome: 'Prof. Marcos Andrade' } });
    expect((await h.api().post(url).set(h.auth(marcos)).send({ motivo: 'de novo' })).status).toBe(409);
  });
});

describe('P3 — Turma do momento (RN5) e cadastros (Req. 6)', () => {
  it('transferir aluno não altera a turma da ocorrência; professor ainda arquiva pela turma registrada', async () => {
    const a = await h.alunoPorMatricula('2026010105');
    const c = await h.api().post('/api/ocorrencias').set(h.auth(marcos)).send(h.dados(a.id));
    const turmas = (await h.api().get('/api/turmas').set(h.auth(coord))).body;
    const destino = turmas.find((t) => t.nome === '6º B');
    expect((await h.api().patch(`/api/alunos/${a.id}/turma`).set(h.auth(marcos)).send({ turmaId: destino.id })).status).toBe(403);
    expect((await h.api().patch(`/api/alunos/${a.id}/turma`).set(h.auth(coord)).send({ turmaId: destino.id })).status).toBe(200);
    expect((await h.api().patch(`/api/alunos/${a.id}/turma`).set(h.auth(coord)).send({ turmaId: destino.id })).status).toBe(409);

    const hist = await h.api().get(`/api/alunos/${a.id}/ocorrencias`).set(h.auth(coord));
    expect(hist.body.aluno.turmaAtual.nome).toBe('6º B');
    expect(hist.body.itens[0].turma.nome).toBe('8º A');
    // Marcos ainda enxerga o histórico (ocorrência em turma vinculada) e arquiva
    expect((await h.api().get(`/api/alunos/${a.id}/ocorrencias`).set(h.auth(marcos))).body.total).toBe(1);
    expect((await h.api().post(`/api/ocorrencias/${c.body.id}/arquivamento`).set(h.auth(marcos)).send({ motivo: 'ok' })).status).toBe(200);
  });
  it('cadastrar turma/aluno: duplicidade → 409; novo aluno loga com a matrícula', async () => {
    const t = await h.api().post('/api/turmas').set(h.auth(coord)).send({
      nome: '5º A', ano: 5, anoLetivo: 2027, status: 'inativo', turno: 'tarde',
    });
    expect(t.status).toBe(201);
    expect(t.body).toMatchObject({ anoLetivo: 2027, status: 'inativo' });
    const listada = (await h.api().get('/api/turmas').set(h.auth(coord))).body.find((turma) => turma.id === t.body.id);
    expect(listada).toMatchObject({ anoLetivo: 2027, status: 'inativo' });
    expect((await h.api().post('/api/turmas').set(h.auth(coord)).send({ nome: '5º A', ano: 5 })).status).toBe(409);
    const al = await h.api().post('/api/alunos').set(h.auth(coord)).send({ nome: 'Novo Aluno Teste', matricula: '2026999001', turmaId: t.body.id });
    expect(al.status).toBe(201);
    const dup = await h.api().post('/api/alunos').set(h.auth(coord)).send({ nome: 'Outro Nome', matricula: '2026999001', turmaId: t.body.id });
    expect(dup.status).toBe(409);
    expect(dup.body.detalhes[0].aluno.nome).toBe('Novo Aluno Teste');
    expect(await h.loginComo('2026999001', '2026999001')).toBeTruthy();

    const padrao = await h.api().post('/api/turmas').set(h.auth(coord)).send({ nome: '5º B', ano: 5 });
    expect(padrao.status).toBe(201);
    expect(padrao.body).toMatchObject({ anoLetivo: new Date().getFullYear(), status: 'ativo' });
    expect((await h.api().post('/api/turmas').set(h.auth(coord)).send({
      nome: '5º C', ano: 5, status: 'encerrada',
    })).status).toBe(400);
  });
  it('professor/aluno não cadastram turmas nem alunos → 403', async () => {
    expect((await h.api().post('/api/turmas').set(h.auth(marcos)).send({ nome: 'X', ano: 1 })).status).toBe(403);
    expect((await h.api().post('/api/alunos').set(h.auth(aluna)).send({})).status).toBe(403);
  });
  it('vincular professor habilita o registro', async () => {
    const a = await h.alunoPorMatricula('2026010101');
    const prof = (await h.api().get('/api/professores').set(h.auth(coord))).body.find((p) => p.matricula === '2026000003');
    expect((await h.api().post('/api/ocorrencias').set(h.auth(helena)).send(h.dados(a.id))).status).toBe(403);
    expect((await h.api().post(`/api/turmas/${a.turmaId}/professores`).set(h.auth(coord)).send({ professorId: prof.id })).status).toBe(201);
    expect((await h.api().post('/api/ocorrencias').set(h.auth(helena)).send(h.dados(a.id))).status).toBe(201);
  });
});

describe('P5 — Aluno só vê o que é seu (RN2)', () => {
  it('/me/ocorrencias só traz as próprias; dado alheio → 403', async () => {
    const eu = await h.alunoPorMatricula('2026010101');
    const outro = await h.alunoPorMatricula('2026010104');
    const meu = await h.api().get('/api/me/ocorrencias').set(h.auth(aluna));
    expect(meu.status).toBe(200);
    expect(meu.body.itens.every((o) => o.aluno.id === eu.id)).toBe(true);
    expect((await h.api().get(`/api/alunos/${outro.id}/ocorrencias`).set(h.auth(aluna))).status).toBe(403);
    expect((await h.api().get(`/api/alunos/${outro.id}`).set(h.auth(aluna))).status).toBe(403);
    expect((await h.api().get('/api/me/ocorrencias').set(h.auth(coord))).status).toBe(403);
  });
});

describe('Alunos, painel e exportação', () => {
  it('lista com contadores e situação "em atenção"; professor só vê suas turmas', async () => {
    const r = await h.api().get('/api/alunos?q=eduardo').set(h.auth(marcos));
    expect(r.body.itens[0]).toMatchObject({ nome: 'Eduardo Pires Santos', situacao: 'atencao' });
    const prof = await h.api().get('/api/alunos?pageSize=50').set(h.auth(helena));
    expect(prof.body.itens.every((a) => ['7º C', '8º A'].includes(a.turma.nome))).toBe(true);
    const turmaAlheia = (await h.api().get('/api/turmas').set(h.auth(coord))).body.find((t) => t.nome === '9º A');
    expect((await h.api().get(`/api/alunos?turmaId=${turmaAlheia.id}`).set(h.auth(helena))).status).toBe(403);
  });
  it('painel: destaque positivo não conta; resumo e turmas respondem', async () => {
    const inativa = await h.api().post('/api/turmas').set(h.auth(coord)).send({
      nome: '5º Z', ano: 5, status: 'inativo',
    });
    expect(inativa.status).toBe(201);
    const em = await h.api().get('/api/painel/alunos-em-atencao').set(h.auth(coord));
    const nomes = em.body.map((x) => x.nome);
    expect(nomes).toEqual(expect.arrayContaining(['Eduardo Pires Santos', 'Gabriela Medeiros']));
    const resumo = await h.api().get('/api/painel/resumo').set(h.auth(coord));
    expect(resumo.body.kpis.totalRegistrado).toBeGreaterThan(30);
    expect(resumo.body.porTipo).toHaveLength(5);
    const turmasPainel = (await h.api().get('/api/painel/turmas?periodoDias=60').set(h.auth(coord))).body;
    expect(turmasPainel.length).toBeGreaterThan(5);
    expect(turmasPainel.every((turma) => turma.status === 'ativo')).toBe(true);
    expect(turmasPainel.some((turma) => turma.nome === '5º Z')).toBe(false);
    const turmasCadastro = (await h.api().get('/api/turmas').set(h.auth(coord))).body;
    expect(turmasCadastro.some((turma) => turma.nome === '5º Z' && turma.status === 'inativo')).toBe(true);
    expect((await h.api().get('/api/painel/resumo').set(h.auth(aluna))).status).toBe(403);
  });
  it('exportar lista em CSV', async () => {
    const r = await h.api().get('/api/alunos/exportar').set(h.auth(coord));
    expect(r.status).toBe(200);
    expect(r.headers['content-type']).toMatch(/text\/csv/);
    expect(r.text).toMatch(/Eduardo Pires Santos/);
  });
});

describe('Relatórios (upload)', () => {
  it('envia, lista e baixa; recusa tipo inválido e acesso de aluno', async () => {
    const ok = await h.api().post('/api/relatorios').set(h.auth(coord)).attach('arquivo', Buffer.from('a;b\n1;2'), 'relatório.csv');
    expect(ok.status).toBe(201);
    expect(ok.body.nome).toBe('relatório.csv');
    expect((await h.api().get('/api/relatorios').set(h.auth(coord))).body).toHaveLength(1);
    const dl = await h.api().get(`/api/relatorios/${ok.body.id}/download`).set(h.auth(coord));
    expect(dl.status).toBe(200);
    expect((await h.api().get(`/api/relatorios/${ok.body.id}/download`).set(h.auth(marcos))).status).toBe(403);
    const ruim = await h.api().post('/api/relatorios').set(h.auth(coord)).attach('arquivo', Buffer.from('x'), 'virus.exe');
    expect(ruim.status).toBe(400);
    expect((await h.api().post('/api/relatorios').set(h.auth(coord))).status).toBe(400);
    expect((await h.api().post('/api/relatorios').set(h.auth(aluna)).attach('arquivo', Buffer.from('x'), 'a.pdf')).status).toBe(403);
  });
});

describe('Fale com a secretaria (chat)', () => {
  it('aluno abre conversa sem login, secretaria responde, chave errada é recusada', async () => {
    const abre = await h.api().post('/api/secretaria/conversas').send({ nome: 'Maria Visitante', mensagem: 'Preciso do meu primeiro acesso.' });
    expect(abre.status).toBe(201);
    const { conversaId, chave } = abre.body;
    const base = `/api/secretaria/conversas/${conversaId}/mensagens`;

    expect((await h.api().get(base)).status).toBe(403);
    expect((await h.api().get(base).set('X-Chat-Key', 'errada')).status).toBe(403);

    const lista = await h.api().get('/api/secretaria/conversas').set(h.auth(secretaria));
    expect(lista.body[0]).toMatchObject({ nome: 'Maria Visitante', aguardandoResposta: true });
    expect((await h.api().get('/api/secretaria/conversas').set(h.auth(aluna))).status).toBe(403);

    expect((await h.api().post(base).set(h.auth(secretaria)).send({ texto: 'Olá! Já vou te ajudar.' })).status).toBe(201);
    const msgs = await h.api().get(base).set('X-Chat-Key', chave);
    expect(msgs.body.mensagens.map((m) => m.autor)).toEqual(['aluno', 'secretaria']);

    expect((await h.api().post(`/api/secretaria/conversas/${conversaId}/encerramento`).set(h.auth(secretaria))).status).toBe(200);
    expect((await h.api().post(base).set('X-Chat-Key', chave).send({ texto: 'mais uma' })).status).toBe(409);
  });
});

describe('Seed de teste', () => {
  it('cria o administrador e exemplos sem duplicar em execuções repetidas', async () => {
    await seed();
    await seed();

    const admin = await h.query(
      'SELECT COUNT(*)::INTEGER AS total FROM usuarios WHERE matricula = $1 AND email = $1',
      ['admin@teste.com'],
    );
    const turmas = await h.query(
      `SELECT COUNT(*)::INTEGER AS total FROM turmas
       WHERE nome = ANY($1::varchar[])`,
      [['7º A', '8º A', '9º A']],
    );
    const alunos = await h.query(
      `SELECT COUNT(*)::INTEGER AS total FROM alunos
       WHERE matricula = ANY($1::varchar[])`,
      [['SEEDALUNO01', 'SEEDALUNO02', 'SEEDALUNO03']],
    );

    expect(admin.rows[0].total).toBe(1);
    expect(turmas.rows[0].total).toBe(3);
    expect(alunos.rows[0].total).toBe(3);
    expect(await h.loginComo('admin@teste.com', 'AdminTeste2026!')).toBeTruthy();
  });
});
