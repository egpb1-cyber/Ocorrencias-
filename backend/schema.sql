CREATE TABLE IF NOT EXISTS usuarios (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  nome VARCHAR(120) NOT NULL,
  matricula VARCHAR(20) NOT NULL UNIQUE,
  email VARCHAR(160) NOT NULL,
  senha_hash VARCHAR(255) NOT NULL,
  perfil VARCHAR(20) NOT NULL CHECK (perfil IN ('professor', 'coordenador', 'aluno', 'secretaria')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS turmas (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  nome VARCHAR(30) NOT NULL UNIQUE,
  ano INTEGER NOT NULL,
  ano_letivo INTEGER NOT NULL DEFAULT EXTRACT(YEAR FROM CURRENT_DATE)::INTEGER,
  status VARCHAR(10) NOT NULL DEFAULT 'ativo' CHECK (status IN ('ativo', 'inativo')),
  turno VARCHAR(10) NOT NULL DEFAULT 'manha' CHECK (turno IN ('manha', 'tarde')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS alunos (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  nome VARCHAR(120) NOT NULL,
  matricula VARCHAR(20) NOT NULL UNIQUE,
  turma_id UUID NOT NULL REFERENCES turmas(id),
  usuario_id UUID UNIQUE REFERENCES usuarios(id),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS professores_turmas (
  professor_id UUID NOT NULL REFERENCES usuarios(id),
  turma_id UUID NOT NULL REFERENCES turmas(id),
  PRIMARY KEY (professor_id, turma_id)
);

CREATE TABLE IF NOT EXISTS ocorrencias (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  aluno_id UUID NOT NULL REFERENCES alunos(id),
  turma_id UUID NOT NULL REFERENCES turmas(id),
  tipo VARCHAR(40) NOT NULL CHECK (tipo IN ('atraso', 'indisciplina', 'uso_indevido_celular', 'dano_patrimonio', 'destaque_positivo')),
  gravidade VARCHAR(10) NOT NULL CHECK (gravidade IN ('leve', 'media', 'grave')),
  descricao VARCHAR(500) NOT NULL CHECK (char_length(descricao) BETWEEN 1 AND 500),
  data_ocorrencia DATE NOT NULL,
  criado_por UUID NOT NULL REFERENCES usuarios(id),
  arquivada BOOLEAN NOT NULL DEFAULT FALSE,
  motivo_arquivamento VARCHAR(500),
  arquivado_por UUID REFERENCES usuarios(id),
  arquivado_em TIMESTAMPTZ,
  referencia_id UUID REFERENCES ocorrencias(id),
  criado_em TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS conversas (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  nome VARCHAR(120) NOT NULL,
  matricula VARCHAR(20),
  chave_hash VARCHAR(64) NOT NULL,
  status VARCHAR(10) NOT NULL DEFAULT 'aberta' CHECK (status IN ('aberta', 'encerrada')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS mensagens (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  conversa_id UUID NOT NULL REFERENCES conversas(id),
  autor VARCHAR(10) NOT NULL CHECK (autor IN ('aluno', 'secretaria')),
  autor_nome VARCHAR(120) NOT NULL,
  texto VARCHAR(1000) NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS relatorios (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  nome_original VARCHAR(255) NOT NULL,
  arquivo VARCHAR(255) NOT NULL,
  mimetype VARCHAR(120),
  tamanho INTEGER NOT NULL,
  descricao VARCHAR(300),
  enviado_por UUID NOT NULL REFERENCES usuarios(id),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE OR REPLACE FUNCTION bloquear_exclusao_ocorrencia() RETURNS trigger AS $$
BEGIN
  RAISE EXCEPTION 'Ocorrências não podem ser excluídas';
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_ocorrencias_sem_delete ON ocorrencias;
CREATE TRIGGER trg_ocorrencias_sem_delete BEFORE DELETE ON ocorrencias
FOR EACH ROW EXECUTE FUNCTION bloquear_exclusao_ocorrencia();

CREATE OR REPLACE FUNCTION bloquear_alteracao_ocorrencia() RETURNS trigger AS $$
BEGIN
  IF NEW.id IS DISTINCT FROM OLD.id
    OR NEW.aluno_id IS DISTINCT FROM OLD.aluno_id
    OR NEW.turma_id IS DISTINCT FROM OLD.turma_id
    OR NEW.tipo IS DISTINCT FROM OLD.tipo
    OR NEW.gravidade IS DISTINCT FROM OLD.gravidade
    OR NEW.descricao IS DISTINCT FROM OLD.descricao
    OR NEW.data_ocorrencia IS DISTINCT FROM OLD.data_ocorrencia
    OR NEW.criado_por IS DISTINCT FROM OLD.criado_por
    OR NEW.criado_em IS DISTINCT FROM OLD.criado_em
    OR NEW.referencia_id IS DISTINCT FROM OLD.referencia_id THEN
    RAISE EXCEPTION 'Ocorrências não podem ser alteradas';
  END IF;
  IF OLD.arquivada AND (
    NEW.arquivada IS DISTINCT FROM OLD.arquivada
    OR NEW.motivo_arquivamento IS DISTINCT FROM OLD.motivo_arquivamento
    OR NEW.arquivado_por IS DISTINCT FROM OLD.arquivado_por
    OR NEW.arquivado_em IS DISTINCT FROM OLD.arquivado_em
  ) THEN
    RAISE EXCEPTION 'Ocorrência arquivada não pode ser alterada';
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_ocorrencias_sem_update ON ocorrencias;
CREATE TRIGGER trg_ocorrencias_sem_update BEFORE UPDATE ON ocorrencias
FOR EACH ROW EXECUTE FUNCTION bloquear_alteracao_ocorrencia();

-- Acesso de teste: matrícula 2026000001, senha senha123.
INSERT INTO usuarios (nome, matricula, email, senha_hash, perfil)
VALUES ('Verônica Lima', '2026000001', '2026000001@escola.edu.br', '$2b$10$kAthQzDmBqLgDmQEwqsX0OMn0natnd3kcgGTyt/n5spb3TP2AoUoC', 'coordenador')
ON CONFLICT (matricula) DO NOTHING;

INSERT INTO turmas (nome, ano, ano_letivo, turno)
VALUES ('8º A', 8, EXTRACT(YEAR FROM CURRENT_DATE)::INTEGER, 'manha')
ON CONFLICT (nome) DO NOTHING;

INSERT INTO alunos (nome, matricula, turma_id)
SELECT dados.nome, dados.matricula, turmas.id
FROM (VALUES
  ('Ana Clara Silva', '2026010101'),
  ('Bruno Alves Lima', '2026010102'),
  ('Daniela Rocha Torres', '2026010103')
) AS dados(nome, matricula)
JOIN turmas ON turmas.nome = '8º A'
ON CONFLICT (matricula) DO NOTHING;
