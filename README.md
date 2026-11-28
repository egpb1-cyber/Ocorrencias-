# Ocorrência+

Sistema web para **registrar, consultar e arquivar ocorrências disciplinares** de uma escola, substituindo os cadernos físicos.
Frontend (React) e backend (Node.js/Express) **separados**, com regras de negócio protegidas na API e no banco.

```
ocorrencia-mais/
├── backend/      API REST — Node.js 20+, Express 5, Sequelize, JWT, Joi, Jest
│   ├── src/
│   │   ├── config/        variáveis de ambiente e conexão com o banco
│   │   ├── models/        Usuario, Turma, Aluno, Ocorrencia, Conversa, Mensagem, Relatorio...
│   │   ├── routes/        rotas → controllers → services (regras de negócio)
│   │   ├── middlewares/   autenticar, autorizarPerfil, validar, upload, erros
│   │   ├── validators/    esquemas Joi
│   │   └── database/      setup (sync + triggers), seed
│   ├── tests/             23 testes de integração (Jest + Supertest)
│   └── api.http           requisições prontas (extensão REST Client)
├── frontend/     SPA — React 19, Vite, Tailwind CSS 4, React Router, Axios
│   └── src/ pages/ components/ contexts/ hooks/ services/ utils/
└── docker-compose.yml     PostgreSQL local (opcional)
```

## Como rodar (VS Code)

Pré-requisito: **Node.js 20 ou superior** (`node -v`).

```bash
# 1) abra a pasta ocorrencia-mais no VS Code e, no terminal integrado:
npm run install:all      # instala raiz, backend e frontend

# 2) cria o banco e os dados de exemplo (SQLite, sem instalar nada)
npm run setup

# 3) sobe API (http://localhost:3333) e site (http://localhost:5173) juntos
npm run dev
```

Abra **http://localhost:5173**.

### Contas de teste (senha de todas: `senha123`)

| Perfil | Matrícula | Vai para |
|---|---|---|
| Coordenadora (Verônica) | `2026000001` | Painel — acesso total |
| Professor Marcos (turmas 8º A e 9º B) | `2026000002` | Painel — só suas turmas |
| Professora Helena (turma 7º C) | `2026000003` | Painel — só suas turmas |
| Secretaria | `2026000004` | Atendimento (chat) |
| Aluna Ana Clara (8º A) | `2026010101` | Meu histórico — só o próprio |

### Usar PostgreSQL em vez de SQLite

```bash
docker compose up -d                     # sobe o PostgreSQL
# em backend/.env troque:  DB_DIALECT=postgres
npm run setup                            # cria tabelas, triggers e dados
```

## O que cada tela faz

**1. Login** — matrícula + senha.
- Senha errada → notificação *"Senha incorreta, por favor verifique se a senha foi inserida corretamente."*
- **Manter conectado** fica verde ao marcar: guarda a sessão por 30 dias (sem marcar, só até fechar o navegador / 8 h).
- **Esqueci minha senha** → gera uma nova senha e envia ao **e-mail institucional** do aluno (`matrícula@escola.edu.br`, configurável em `EMAIL_DOMAIN`).
  Sem SMTP configurado, o e-mail aparece **no terminal da API** e em `backend/storage/emails/` (para testar). Para envio real, preencha `SMTP_*` no `backend/.env`.
- **Fale com a secretaria** → página de chat (não exige login). A secretaria responde em **Atendimento**.
- **Entrar** → Painel de Ocorrências (aluno vai para *Meu histórico*, secretaria para *Atendimento*).

**2. Painel de Ocorrências** — rolagem normal de página, cabeçalho fixo.
- **Filtrar turma**: fundo escurecido, busca por texto ou seleção por **Ano** e **Período** (manhã/tarde). *Aplicar filtro* abre **Cadastros** já com a(s) turma(s). Clicar fora ou `Esc` cancela.
- **Exportar relatório**: anexar arquivo (PDF, Word, Excel, CSV, imagem — até 10 MB) e **Enviar Relatório**.
- **Nova ocorrência**: painel lateral; ao salvar aparece *"Ocorrência registrada com sucesso"*; **Cancelar** volta.
- Indicadores, turmas em atenção (carrossel), lista com abas, gráfico por tipo e alunos que precisam de atenção.

**3. Cadastros** — alunos da turma, com busca, situação e ordenação.
- Painel lateral do aluno: **Registrar ocorrência** e **Ver ficha completa** (todas as ocorrências, ativas e arquivadas).
- **Novo aluno** (coordenador): cadastra na turma (senha inicial = matrícula). Se a matrícula já existe — aluno que mudou de turma — o sistema oferece **transferir**; também há *Transferir de turma* no menu ⋮.
- **Exportar lista**: baixa a lista da turma em CSV (abre direto no Excel).
- Aba **Turmas e vínculos** (coordenador): criar turmas com ano letivo e status (ativa/inativa) e vincular professores. O painel e seu filtro de turmas exibem apenas as ativas.

## Regras de negócio (garantidas no servidor, não só na tela)

1. Ocorrência **nunca é excluída nem editada** — só **arquivada com motivo**, e o original continua visível. Garantido na API (405), no modelo e por **triggers no banco**.
2. Aluno vê **somente o próprio** histórico.
3. Professor só registra/consulta/arquiva em **turmas às quais está vinculado**; coordenador não tem essa restrição.
4. **Em atenção**: 3+ ocorrências graves **ou** 5+ ativas nos últimos 30 dias; *Destaque positivo* e arquivadas não contam.
5. Transferir o aluno de turma **não altera** a turma registrada nas ocorrências antigas.

## Testes

```bash
npm test      # 23 testes de integração (SQLite). Para PostgreSQL: DB_DIALECT=postgres DB_NAME=... npm test
```

## Notas de projeto

- **Painel × `Design.md`**: o Figma mostra Pendente/Em análise/Resolvido, mas o escopo v2.0 define só *ativa/arquivada*. Segui o escopo: o Painel usa **Ativas / Arquivadas**, *Por tipo* e *Precisa de atenção* (regra acima). Dá para reintroduzir um fluxo de status se o professor orientador quiser.
- **Fora do escopo v2.0 e não implementado**: anexos na ocorrência e "Notificar responsáveis" (aparecem no Figma, mas o briefing exclui aviso à família).
- **Esqueci minha senha** troca a senha imediatamente (como pedido). Há limite de tentativas por IP; em produção o ideal é um link de redefinição.
- Tabelas são criadas com `sequelize.sync` + triggers (`npm run setup`). Para evolução em produção, adote migrations.
- O chat usa *polling* (3 s) — simples e sem dependências extras; pode virar WebSocket depois.

## Solução de problemas

| Sintoma | Causa provável |
|---|---|
| "Sem conexão com o servidor" | API parada — rode `npm run dev:api` e veja `http://localhost:3333/api/health` |
| Erro de CORS | origem do site diferente de `CORS_ORIGIN` em `backend/.env` |
| Porta ocupada | mude `PORT` no `backend/.env` e `VITE_API_URL` em `frontend/.env` |
| Quero zerar os dados | `npm run setup` (recria tudo) |
