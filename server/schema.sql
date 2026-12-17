-- Esquema da base de dados do CertForum (PostgreSQL).
-- É seguro correr várias vezes (npm run db:init): só cria o que ainda não existe.

-- Candidaturas de oradores (Calls > Orador)
CREATE TABLE IF NOT EXISTS oradores (
  id          BIGSERIAL PRIMARY KEY,
  nome        TEXT NOT NULL,
  email       TEXT NOT NULL,
  telefone    TEXT NOT NULL,
  cargo       TEXT NOT NULL,
  instituicao TEXT NOT NULL,
  linkedin    TEXT,
  bio         TEXT NOT NULL,
  estado      TEXT NOT NULL DEFAULT 'pendente',
  criado      TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Cadastros de participantes (Calls > Participante)
CREATE TABLE IF NOT EXISTS inscricoes (
  id          BIGSERIAL PRIMARY KEY,
  nome        TEXT NOT NULL,
  email       TEXT NOT NULL,
  instituicao TEXT NOT NULL,
  descricao   TEXT NOT NULL,
  estado      TEXT NOT NULL DEFAULT 'pendente',
  criado      TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Cartões da secção Participantes (a foto fica guardada como imagem reduzida em texto)
CREATE TABLE IF NOT EXISTS participantes (
  id          BIGSERIAL PRIMARY KEY,
  nome        TEXT NOT NULL,
  instituicao TEXT NOT NULL DEFAULT '',
  descricao   TEXT NOT NULL DEFAULT '',
  foto        TEXT NOT NULL DEFAULT '',
  criado      TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Galeria: fotos e vídeos. Os ficheiros ficam na pasta server/uploads; aqui fica o registo.
-- "ficheiro" é o nome do ficheiro em uploads (vazio nas fotos fixas que vêm de public/img).
CREATE TABLE IF NOT EXISTS midia (
  id       BIGSERIAL PRIMARY KEY,
  tipo     TEXT NOT NULL CHECK (tipo IN ('foto', 'video')),
  nome     TEXT NOT NULL,
  url      TEXT NOT NULL,
  capa     TEXT,
  ficheiro TEXT,
  mime     TEXT,
  criado   TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- ============================================================
-- Novo: Notícias, Patrocinadores e Programa (editáveis pela administração)
-- ============================================================

-- Notícias. A imagem fica em server/uploads; "imagem" é o endereço (/uploads/...).
CREATE TABLE IF NOT EXISTS noticias (
  id       BIGSERIAL PRIMARY KEY,
  titulo   TEXT NOT NULL,
  resumo   TEXT NOT NULL DEFAULT '',
  corpo    TEXT NOT NULL DEFAULT '',
  imagem   TEXT NOT NULL DEFAULT '',
  ficheiro TEXT,
  data     DATE NOT NULL DEFAULT CURRENT_DATE,
  criado   TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS noticias_data_idx ON noticias (data DESC, id DESC);

-- Patrocinadores (logótipo quadrado na página, antes do rodapé)
CREATE TABLE IF NOT EXISTS patrocinadores (
  id       BIGSERIAL PRIMARY KEY,
  nome     TEXT NOT NULL,
  url      TEXT NOT NULL DEFAULT '',
  logo     TEXT NOT NULL DEFAULT '',
  ficheiro TEXT,
  ordem    INT NOT NULL DEFAULT 0,
  criado   TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Programa: cabeçalho (título, local, data, nota) ...
CREATE TABLE IF NOT EXISTS programa_config (
  chave TEXT PRIMARY KEY,
  valor TEXT NOT NULL DEFAULT ''
);

-- ... e as linhas da tabela (Horas | Actividade | Intervenientes).
-- tipo 'dia' = faixa que separa os dias (o texto fica em "actividade").
CREATE TABLE IF NOT EXISTS programa_linhas (
  id             BIGSERIAL PRIMARY KEY,
  ordem          INT NOT NULL,
  tipo           TEXT NOT NULL DEFAULT 'linha' CHECK (tipo IN ('linha', 'dia')),
  hora           TEXT NOT NULL DEFAULT '',
  actividade     TEXT NOT NULL DEFAULT '',
  intervenientes TEXT NOT NULL DEFAULT ''
);
CREATE INDEX IF NOT EXISTS programa_linhas_ordem_idx ON programa_linhas (ordem);


-- Configuração editável do site (menu e manutenção), gerida pelo painel.
CREATE TABLE IF NOT EXISTS site_menu (
  id BIGSERIAL PRIMARY KEY,
  rotulo TEXT NOT NULL,
  url TEXT NOT NULL,
  ordem INT NOT NULL DEFAULT 0,
  activo BOOLEAN NOT NULL DEFAULT TRUE
);
CREATE TABLE IF NOT EXISTS site_config (
  chave TEXT PRIMARY KEY,
  valor TEXT NOT NULL DEFAULT ''
);


CREATE TABLE IF NOT EXISTS site_pages (
  id BIGSERIAL PRIMARY KEY,
  slug TEXT NOT NULL UNIQUE,
  titulo TEXT NOT NULL,
  conteudo TEXT NOT NULL DEFAULT '',
  ordem INT NOT NULL DEFAULT 0,
  activo BOOLEAN NOT NULL DEFAULT TRUE,
  criado TIMESTAMPTZ NOT NULL DEFAULT now()
);
