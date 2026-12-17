// Prepara a base de dados: cria as tabelas que faltam e carrega os dados iniciais (só se estiverem vazios).
// É chamado ao arrancar o servidor (npm start) e por "npm run db:init". Seguro correr várias vezes.
import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { pool } from './db.js'
import { galeria, videos, evento, programa } from '../src/data/dados.js'

const esquema = readFileSync(fileURLToPath(new URL('./schema.sql', import.meta.url)), 'utf8')

// Linhas do dados.js -> formato da base de dados (3 colunas; "detalhes" passam a linhas extra da actividade)
export function linhasIniciais() {
  return programa.map((item, i) => {
    if (item.dia) return { ordem: i, tipo: 'dia', hora: '', actividade: item.dia, intervenientes: '' }
    const extra = Array.isArray(item.detalhes) ? item.detalhes : item.detalhes ? [item.detalhes] : []
    const inter = Array.isArray(item.intervenientes) ? item.intervenientes : item.intervenientes ? [item.intervenientes] : []
    return {
      ordem: i, tipo: 'linha', hora: item.hora || '',
      actividade: [item.actividade, ...extra].filter(Boolean).join('\n'),
      intervenientes: inter.join('\n'),
    }
  })
}

export async function prepararBD() {
  await pool.query(esquema)
  // Migração compatível com bases já existentes antes do campo de e-mail.
  await pool.query("ALTER TABLE inscricoes ADD COLUMN IF NOT EXISTS email TEXT")
  // Os registos antigos sem e-mail permanecem consultáveis; novos cadastros exigem e-mail.
  await pool.query("INSERT INTO site_menu (rotulo, url, ordem) SELECT x.rotulo, x.url, x.ordem FROM (VALUES ('Início','#inicio',0),('Programa','#programa',1),('Notícias','#noticias',2),('Calls','#calls',3),('Galeria','#galeria',4),('Participantes','#participantes',5),('Contactos','#contactos',6)) AS x(rotulo,url,ordem) WHERE NOT EXISTS (SELECT 1 FROM site_menu)")

  const midia = await pool.query('SELECT COUNT(*)::int AS n FROM midia')
  if (midia.rows[0].n === 0) {
    for (const f of galeria) {
      if (f.src) await pool.query("INSERT INTO midia (tipo, nome, url) VALUES ('foto', $1, $2)", [f.alt || f.src, f.src])
    }
    for (const v of videos) {
      if (v.src) await pool.query("INSERT INTO midia (tipo, nome, url, capa) VALUES ('video', $1, $2, $3)", [v.titulo || v.src, v.src, v.capa || null])
    }
  }

  // Programa inicial (só na primeira vez; depois edita-se no site)
  const cfg = await pool.query('SELECT COUNT(*)::int AS n FROM programa_config')
  if (cfg.rows[0].n === 0) {
    const padrao = { titulo: evento.titulo, local: evento.local, data: evento.data, intro: evento.intro }
    for (const [chave, valor] of Object.entries(padrao)) {
      await pool.query('INSERT INTO programa_config (chave, valor) VALUES ($1, $2) ON CONFLICT DO NOTHING', [chave, valor || ''])
    }
    for (const l of linhasIniciais()) {
      await pool.query(
        'INSERT INTO programa_linhas (ordem, tipo, hora, actividade, intervenientes) VALUES ($1,$2,$3,$4,$5)',
        [l.ordem, l.tipo, l.hora, l.actividade, l.intervenientes],
      )
    }
  }
}
