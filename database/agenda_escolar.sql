-- =====================================================================
-- AGENDA ESCOLAR - Script de criação do banco de dados (MySQL 8.0.16+)
-- Programação Web II - ETEC / Desenvolvimento de Sistemas
-- Como executar:  sudo mysql < database/agenda_escolar.sql
-- ATENÇÃO: este script APAGA o banco agenda_escolar e cria tudo de novo.
-- =====================================================================

DROP DATABASE IF EXISTS agenda_escolar;

CREATE DATABASE agenda_escolar
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE agenda_escolar;

-- Modo estrito: valores inválidos (data inexistente, ENUM errado,
-- texto maior que o campo) geram ERRO em vez de serem "ajustados".
SET SESSION sql_mode = 'STRICT_ALL_TABLES,NO_ZERO_DATE,NO_ZERO_IN_DATE,ERROR_FOR_DIVISION_BY_ZERO';

-- ---------------------------------------------------------------------
-- TABELA alunos  (RN01 - Cadastro / RN02 - Acesso)
-- ---------------------------------------------------------------------
CREATE TABLE alunos (
  id         INT UNSIGNED  NOT NULL AUTO_INCREMENT,
  nome       VARCHAR(100)  NOT NULL,
  email      VARCHAR(150)  NOT NULL,
  senha_hash VARCHAR(255)  NOT NULL,   -- NUNCA guardar a senha pura (usar bcrypt no servidor)
  criado_em  TIMESTAMP     NOT NULL DEFAULT CURRENT_TIMESTAMP,

  CONSTRAINT pk_alunos PRIMARY KEY (id),
  -- RN01: cada e-mail identifica uma única conta
  -- (collation _ci: "Ana@x.com" e "ana@x.com" contam como o mesmo e-mail)
  CONSTRAINT uq_alunos_email UNIQUE (email),
  -- RN01: campos obrigatórios não podem ser vazios nem só espaços
  CONSTRAINT ck_alunos_nome  CHECK (CHAR_LENGTH(TRIM(nome)) > 0),
  CONSTRAINT ck_alunos_email CHECK (email LIKE '_%@_%._%'),
  CONSTRAINT ck_alunos_senha CHECK (CHAR_LENGTH(senha_hash) > 0)
) ENGINE = InnoDB;

-- ---------------------------------------------------------------------
-- TABELA tarefas  (RN03 a RN06)
-- ---------------------------------------------------------------------
CREATE TABLE tarefas (
  id             INT UNSIGNED  NOT NULL AUTO_INCREMENT,
  aluno_id       INT UNSIGNED  NOT NULL,                    -- dono da tarefa
  titulo         VARCHAR(150)  NOT NULL,                    -- RN03 obrigatório
  tipo           ENUM('Prova','Trabalho','Outra') NOT NULL, -- RN03 obrigatório
  data_entrega   DATE          NOT NULL,                    -- RN03 obrigatório e válida
  descricao      TEXT          NULL,                        -- RN03 opcional
  lembrete_email TINYINT(1)    NOT NULL DEFAULT 0,          -- RN06 (0 = não, 1 = sim)
  criado_em      TIMESTAMP     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  atualizado_em  TIMESTAMP     NOT NULL DEFAULT CURRENT_TIMESTAMP
                               ON UPDATE CURRENT_TIMESTAMP,

  CONSTRAINT pk_tarefas PRIMARY KEY (id),
  -- Cada tarefa pertence a um aluno. Se o aluno for apagado, suas tarefas vão junto.
  CONSTRAINT fk_tarefas_aluno FOREIGN KEY (aluno_id)
    REFERENCES alunos (id)
    ON DELETE CASCADE
    ON UPDATE CASCADE,
  CONSTRAINT ck_tarefas_titulo    CHECK (CHAR_LENGTH(TRIM(titulo)) > 0),
  CONSTRAINT ck_tarefas_lembrete  CHECK (lembrete_email IN (0, 1)),

  -- Índice para a RN04: listar as tarefas de UM aluno ordenadas por data
  INDEX idx_tarefas_aluno_data (aluno_id, data_entrega)
) ENGINE = InnoDB;

-- ---------------------------------------------------------------------
-- CONSULTAS-MODELO que o servidor (Express) vai usar
-- (use sempre "?" com parâmetros no mysql2 para evitar SQL Injection)
-- ---------------------------------------------------------------------
-- RN01 Cadastrar:   INSERT INTO alunos (nome, email, senha_hash) VALUES (?, ?, ?);
-- RN02 Login:       SELECT id, nome, senha_hash FROM alunos WHERE email = ?;
-- RN03 Criar:       INSERT INTO tarefas (aluno_id, titulo, tipo, data_entrega, descricao, lembrete_email)
--                   VALUES (?, ?, ?, ?, ?, ?);
-- RN04 Listar:      SELECT id, titulo, tipo, data_entrega, descricao, lembrete_email
--                   FROM tarefas WHERE aluno_id = ? ORDER BY data_entrega ASC, id ASC;
-- RN05 Editar:      UPDATE tarefas SET titulo=?, tipo=?, data_entrega=?, descricao=?, lembrete_email=?
--                   WHERE id = ? AND aluno_id = ?;
-- RN05 Excluir:     DELETE FROM tarefas WHERE id = ? AND aluno_id = ?;
-- (o "AND aluno_id = ?" garante que um aluno não mexa nas tarefas de outro)
