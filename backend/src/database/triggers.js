/**
 * RNF1 — integridade histórica garantida NO BANCO (além da API e dos hooks do modelo).
 * Impede DELETE em `ocorrencias` e qualquer UPDATE além da transição ativa → arquivada.
 */
const CAMPOS = ['id', 'aluno_id', 'turma_id', 'tipo', 'gravidade', 'descricao', 'data_ocorrencia', 'criado_por', 'criado_em', 'referencia_id'];
const ARQ = ['arquivada', 'motivo_arquivamento', 'arquivado_por', 'arquivado_em'];

async function criarTriggers(sequelize) {
  const dialect = sequelize.getDialect();

  if (dialect === 'postgres') {
    await sequelize.query(`
      CREATE OR REPLACE FUNCTION bloquear_exclusao_ocorrencia() RETURNS trigger AS $$
      BEGIN RAISE EXCEPTION 'Ocorrências não podem ser excluídas'; END;
      $$ LANGUAGE plpgsql;`);
    await sequelize.query('DROP TRIGGER IF EXISTS trg_ocorrencias_sem_delete ON ocorrencias;');
    await sequelize.query(`CREATE TRIGGER trg_ocorrencias_sem_delete BEFORE DELETE ON ocorrencias
      FOR EACH ROW EXECUTE FUNCTION bloquear_exclusao_ocorrencia();`);

    const mudouConteudo = CAMPOS.map((c) => `NEW.${c} IS DISTINCT FROM OLD.${c}`).join(' OR ');
    const mudouArquivo = ARQ.map((c) => `NEW.${c} IS DISTINCT FROM OLD.${c}`).join(' OR ');
    await sequelize.query(`
      CREATE OR REPLACE FUNCTION bloquear_alteracao_ocorrencia() RETURNS trigger AS $$
      BEGIN
        IF ${mudouConteudo} THEN RAISE EXCEPTION 'Ocorrências não podem ser alteradas'; END IF;
        IF OLD.arquivada AND (${mudouArquivo}) THEN RAISE EXCEPTION 'Ocorrência arquivada não pode ser alterada'; END IF;
        RETURN NEW;
      END;
      $$ LANGUAGE plpgsql;`);
    await sequelize.query('DROP TRIGGER IF EXISTS trg_ocorrencias_sem_update ON ocorrencias;');
    await sequelize.query(`CREATE TRIGGER trg_ocorrencias_sem_update BEFORE UPDATE ON ocorrencias
      FOR EACH ROW EXECUTE FUNCTION bloquear_alteracao_ocorrencia();`);
    return;
  }

  // SQLite (modo de desenvolvimento rápido)
  const mudouConteudo = CAMPOS.map((c) => `NEW.${c} IS NOT OLD.${c}`).join(' OR ');
  const mudouArquivo = ARQ.map((c) => `NEW.${c} IS NOT OLD.${c}`).join(' OR ');
  await sequelize.query('DROP TRIGGER IF EXISTS trg_ocorrencias_sem_delete;');
  await sequelize.query(`CREATE TRIGGER trg_ocorrencias_sem_delete BEFORE DELETE ON ocorrencias
    BEGIN SELECT RAISE(ABORT, 'Ocorrências não podem ser excluídas'); END;`);
  await sequelize.query('DROP TRIGGER IF EXISTS trg_ocorrencias_sem_update;');
  await sequelize.query(`CREATE TRIGGER trg_ocorrencias_sem_update BEFORE UPDATE ON ocorrencias
    WHEN (${mudouConteudo}) OR (OLD.arquivada = 1 AND (${mudouArquivo}))
    BEGIN SELECT RAISE(ABORT, 'Ocorrências não podem ser alteradas'); END;`);
}

module.exports = { criarTriggers };
