// Servidor do CertForum: API (Express) ligada ao PostgreSQL.
// Em produção serve também o site já compilado (pasta dist), por isso basta "npm start".
import 'dotenv/config'
import crypto from 'node:crypto'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import express from 'express'
import multer from 'multer'
import { put, del } from '@vercel/blob'
import { handleUpload } from '@vercel/blob/client'
import { pool } from './db.js'
import { prepararBD } from './preparar.js'

const AQUI = path.dirname(fileURLToPath(import.meta.url))
const PORTA = Number(process.env.PORT) || 3001
const ADMIN_KEY = process.env.ADMIN_KEY || ''
const PASTA_UPLOADS = path.resolve(AQUI, process.env.UPLOAD_DIR || 'uploads')
const LIMITE_MB = Number(process.env.MAX_UPLOAD_MB) || 200
const DIST = path.resolve(AQUI, '../dist')

// Na Vercel não há disco gravável: os ficheiros vão para o Vercel Blob (ver abaixo).
const NA_VERCEL = Boolean(process.env.VERCEL)
if (!NA_VERCEL) fs.mkdirSync(PASTA_UPLOADS, { recursive: true })

const app = express()
app.disable('x-powered-by')
app.use(express.json({ limit: '2mb' }))

// Base de dados: em local prepara tudo ao arrancar; na Vercel prepara só se as tabelas ainda não existirem
let pronta = null
function garantirBD() {
  if (!pronta) {
    pronta = (async () => {
      if (NA_VERCEL) {
        const { rows } = await pool.query("SELECT to_regclass('public.midia') AS t")
        if (rows[0].t) return
      }
      await prepararBD()
    })().catch((erro) => {
      pronta = null
      console.warn('AVISO: não foi possível preparar a base de dados:', erro.message)
    })
  }
  return pronta
}

app.use('/api', (_req, _res, next) => garantirBD().then(() => next(), next))
// Os nomes dos ficheiros enviados são únicos e nunca mudam: o navegador pode guardá-los (carrega mais depressa)
app.use('/uploads', express.static(PASTA_UPLOADS, { maxAge: '30d', immutable: true }))

// Apanha erros das rotas assíncronas
const rota = (fn) => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next)

// ---------- Validação ----------
const texto = (v, max) => (typeof v === 'string' ? v.trim().slice(0, max) : '')
const emailValido = (e) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e)
const urlValida = (u) => /^https?:\/\/\S+$/i.test(u)
const falha = (res, mensagem, estado = 400) => res.status(estado).json({ erro: mensagem })

// ---------- Administração (chave simples) ----------
// Só quem tem a ADMIN_KEY (definida em .env) pode ver candidaturas e mexer em participantes/galeria.
function admin(req, res, next) {
  if (!ADMIN_KEY) return falha(res, 'ADMIN_KEY não está definida no servidor (.env).', 503)
  const dada = Buffer.from(String(req.get('x-admin-key') || ''))
  const certa = Buffer.from(ADMIN_KEY)
  if (dada.length !== certa.length || !crypto.timingSafeEqual(dada, certa)) {
    return falha(res, 'Chave de administração inválida.', 401)
  }
  next()
}

app.get('/api/saude', rota(async (_req, res) => {
  await pool.query('SELECT 1')
  res.json({ ok: true })
}))

app.post('/api/admin/login', admin, (_req, res) => res.json({ ok: true }))

app.post('/api/admin/notificar', admin, rota(async (req, res) => {
  const para = texto(req.body.para, 200), assunto = texto(req.body.assunto, 200), mensagem = texto(req.body.mensagem, 5000)
  if (!emailValido(para) || !assunto || !mensagem) return falha(res, 'Destinatário, assunto e mensagem são obrigatórios.')
  const apiKey = process.env.RESEND_API_KEY
  const remetente = process.env.EMAIL_FROM
  if (!apiKey || !remetente) return falha(res, 'Envio automático não configurado. Defina RESEND_API_KEY e EMAIL_FROM no servidor.', 503)
  const resposta = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: { Authorization: `Bearer ${apiKey}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ from: remetente, to: [para], subject: assunto, text: mensagem }),
  })
  const dados = await resposta.json().catch(() => ({}))
  if (!resposta.ok) return falha(res, dados.message || 'Não foi possível enviar a notificação.', 502)
  res.json({ ok: true, id: dados.id })
}))

// ---------- Oradores ----------
app.post('/api/oradores', rota(async (req, res) => {
  const d = {
    nome: texto(req.body.nome, 200), email: texto(req.body.email, 200), telefone: texto(req.body.telefone, 60),
    cargo: texto(req.body.cargo, 200), instituicao: texto(req.body.instituicao, 200),
    linkedin: texto(req.body.linkedin, 300), bio: texto(req.body.bio, 3000),
  }
  if (!d.nome || !d.email || !d.telefone || !d.cargo || !d.instituicao || !d.bio) {
    return falha(res, 'Preencha todos os campos obrigatórios.')
  }
  if (!emailValido(d.email)) return falha(res, 'E-mail inválido.')
  if (d.linkedin && !urlValida(d.linkedin)) return falha(res, 'O link do LinkedIn/portfólio é inválido.')
  const { rows } = await pool.query(
    `INSERT INTO oradores (nome, email, telefone, cargo, instituicao, linkedin, bio)
     VALUES ($1,$2,$3,$4,$5,$6,$7) RETURNING id`,
    [d.nome, d.email, d.telefone, d.cargo, d.instituicao, d.linkedin || null, d.bio],
  )
  res.status(201).json({ id: rows[0].id })
}))

app.get('/api/oradores', admin, rota(async (_req, res) => {
  const { rows } = await pool.query('SELECT * FROM oradores ORDER BY criado DESC')
  res.json(rows)
}))

app.patch('/api/oradores/:id/estado', admin, rota(async (req, res) => {
  const estado = texto(req.body.estado, 20).toLowerCase()
  if (!['aprovado', 'rejeitado', 'pendente'].includes(estado)) return falha(res, 'Estado inválido.')
  const { rows } = await pool.query('UPDATE oradores SET estado = $1 WHERE id = $2 RETURNING *', [estado, req.params.id])
  if (!rows.length) return falha(res, 'Candidatura não encontrada.', 404)
  res.json(rows[0])
}))

// ---------- Inscrições de participantes (Calls) ----------
app.post('/api/inscricoes', rota(async (req, res) => {
  const d = { nome: texto(req.body.nome, 200), email: texto(req.body.email, 200), instituicao: texto(req.body.instituicao, 200), descricao: texto(req.body.descricao, 3000) }
  if (!d.nome || !d.email || !d.instituicao || !d.descricao) return falha(res, 'Preencha o nome, e-mail, instituição e descrição.')
  if (!emailValido(d.email)) return falha(res, 'E-mail inválido.')
  const { rows } = await pool.query(
    'INSERT INTO inscricoes (nome, email, instituicao, descricao) VALUES ($1,$2,$3,$4) RETURNING id',
    [d.nome, d.email, d.instituicao, d.descricao],
  )
  res.status(201).json({ id: rows[0].id })
}))

app.get('/api/inscricoes', admin, rota(async (_req, res) => {
  const { rows } = await pool.query('SELECT * FROM inscricoes ORDER BY criado DESC')
  res.json(rows)
}))

app.patch('/api/inscricoes/:id/estado', admin, rota(async (req, res) => {
  const estado = texto(req.body.estado, 20).toLowerCase()
  if (!['aprovado', 'rejeitado', 'pendente'].includes(estado)) return falha(res, 'Estado inválido.')
  const { rows } = await pool.query('UPDATE inscricoes SET estado = $1 WHERE id = $2 RETURNING *', [estado, req.params.id])
  if (!rows.length) return falha(res, 'Cadastro não encontrado.', 404)
  res.json(rows[0])
}))

// ---------- Participantes (cartões do site) ----------
const fotoValida = (f) => f === '' || (typeof f === 'string' && /^data:image\/(jpeg|png|webp);base64,/.test(f) && f.length < 1_500_000)

app.get('/api/participantes', rota(async (_req, res) => {
  const { rows } = await pool.query('SELECT id, nome, instituicao, descricao, foto FROM participantes ORDER BY id')
  res.json(rows)
}))

app.post('/api/participantes', admin, rota(async (req, res) => {
  const nome = texto(req.body.nome, 200)
  const foto = req.body.foto || ''
  if (!nome) return falha(res, 'Escreva o nome do participante.')
  if (!fotoValida(foto)) return falha(res, 'Foto inválida ou demasiado grande.')
  const { rows } = await pool.query(
    'INSERT INTO participantes (nome, instituicao, descricao, foto) VALUES ($1,$2,$3,$4) RETURNING id, nome, instituicao, descricao, foto',
    [nome, texto(req.body.instituicao, 200), texto(req.body.descricao, 3000), foto],
  )
  res.status(201).json(rows[0])
}))

app.patch('/api/participantes/:id/foto', admin, rota(async (req, res) => {
  const foto = req.body.foto || ''
  if (!fotoValida(foto)) return falha(res, 'Foto inválida ou demasiado grande.')
  const { rowCount } = await pool.query('UPDATE participantes SET foto = $1 WHERE id = $2', [foto, req.params.id])
  if (!rowCount) return falha(res, 'Participante não encontrado.', 404)
  res.json({ ok: true })
}))

app.delete('/api/participantes/:id', admin, rota(async (req, res) => {
  await pool.query('DELETE FROM participantes WHERE id = $1', [req.params.id])
  res.json({ ok: true })
}))

// ---------- Galeria (fotos e vídeos) ----------
app.get('/api/midia', rota(async (_req, res) => {
  const { rows } = await pool.query('SELECT id, tipo, nome, url, capa FROM midia ORDER BY id')
  res.json(rows)
}))

// Envio directo do navegador para o Vercel Blob (permite vídeos grandes, sem passar pelo limite de 4,5 MB da função).
// 1) o navegador pede aqui um token (só com a chave de administração); 2) envia o ficheiro ao Blob; 3) regista-o em POST /api/midia.
app.post('/api/midia/upload', rota(async (req, res) => {
  try {
    const resposta = await handleUpload({
      request: req,
      body: req.body,
      onBeforeGenerateToken: async (_pathname, clientPayload) => {
        const dada = Buffer.from(String(clientPayload || ''))
        const certa = Buffer.from(ADMIN_KEY)
        if (!ADMIN_KEY || dada.length !== certa.length || !crypto.timingSafeEqual(dada, certa)) {
          throw new Error('Chave de administração inválida.')
        }
        return {
          allowedContentTypes: ['image/*', 'video/*'],
          maximumSizeInBytes: LIMITE_MB * 1024 * 1024,
          addRandomSuffix: true,
        }
      },
      onUploadCompleted: async () => {},
    })
    res.json(resposta)
  } catch (erro) {
    falha(res, erro.message || 'Envio recusado.', 400)
  }
}))

const URL_BLOB = /^https:\/\/[a-z0-9-]+\.public\.blob\.vercel-storage\.com\//i

app.post('/api/midia', admin, rota(async (req, res) => {
  const url = texto(req.body.url, 600)
  const mime = texto(req.body.mime, 100)
  if (!URL_BLOB.test(url) || !/^(image|video)\//.test(mime)) return falha(res, 'Ficheiro inválido.')
  const tipo = mime.startsWith('image/') ? 'foto' : 'video'
  const nome = texto(req.body.nome, 200).replace(/\.[^.]+$/, '') || 'Sem nome'
  const { rows } = await pool.query(
    'INSERT INTO midia (tipo, nome, url, ficheiro, mime) VALUES ($1,$2,$3,$4,$5) RETURNING id, tipo, nome, url, capa',
    [tipo, nome, url, url, mime],
  )
  res.status(201).json(rows[0])
}))

app.delete('/api/midia/:id', admin, rota(async (req, res) => {
  if (!idValido(req.params.id)) return falha(res, 'Ficheiro não encontrado.', 404)
  const { rows } = await pool.query('DELETE FROM midia WHERE id = $1 RETURNING ficheiro', [req.params.id])
  await apagarFicheiro(rows[0]?.ficheiro)
  res.json({ ok: true })
}))

// ---------- Envio de imagens (notícias e patrocinadores) ----------
const TIPOS_IMAGEM = /^image\/(jpeg|png|webp|gif)$/ // sem SVG, por segurança
const uploadImagem = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 4 * 1024 * 1024, files: 1 }, // o site já reduz as imagens antes de enviar
  fileFilter: (_req, f, cb) => cb(null, TIPOS_IMAGEM.test(f.mimetype)),
})
// Guarda a imagem recebida no Vercel Blob e põe o endereço em req.file.url / req.file.filename
const paraBlob = rota(async (req, _res, next) => {
  if (req.file) {
    const ext = { 'image/jpeg': '.jpg', 'image/png': '.png', 'image/webp': '.webp', 'image/gif': '.gif' }[req.file.mimetype] || ''
    const blob = await put('imagens/' + Date.now().toString(36) + ext, req.file.buffer, {
      access: 'public', contentType: req.file.mimetype, addRandomSuffix: true,
    })
    req.file.url = blob.url
    req.file.filename = blob.url
  }
  next()
})
// Apaga um ficheiro antigo: endereço do Blob (novo) ou nome na pasta uploads (antigo, só em local)
const apagarFicheiro = async (ref) => {
  if (!ref) return
  try {
    if (/^https?:\/\//i.test(ref)) await del(ref)
    else if (!NA_VERCEL) fs.rm(path.join(PASTA_UPLOADS, path.basename(ref)), { force: true }, () => {})
  } catch (erro) {
    console.warn('Não foi possível apagar o ficheiro:', erro.message)
  }
}
const dataValida = (d) => /^\d{4}-\d{2}-\d{2}$/.test(d) && !Number.isNaN(Date.parse(d))
const idValido = (v) => /^\d{1,15}$/.test(String(v))

// ---------- Notícias ----------
// A lista não leva o texto completo (mais leve); o texto vem ao abrir a notícia.
const CAMPOS_NOTICIA = "id, titulo, resumo, imagem, to_char(data, 'YYYY-MM-DD') AS data"

app.get('/api/noticias', rota(async (_req, res) => {
  const { rows } = await pool.query(`SELECT ${CAMPOS_NOTICIA} FROM noticias ORDER BY data DESC, id DESC LIMIT 200`)
  res.json(rows)
}))

app.get('/api/noticias/:id', rota(async (req, res) => {
  if (!idValido(req.params.id)) return falha(res, 'Notícia não encontrada.', 404)
  const { rows } = await pool.query(`SELECT ${CAMPOS_NOTICIA}, corpo FROM noticias WHERE id = $1`, [req.params.id])
  if (!rows[0]) return falha(res, 'Notícia não encontrada.', 404)
  res.json(rows[0])
}))

function lerNoticia(req) {
  return {
    titulo: texto(req.body.titulo, 200),
    resumo: texto(req.body.resumo, 400),
    corpo: texto(req.body.corpo, 20000),
    data: texto(req.body.data, 10),
  }
}

app.post('/api/noticias', admin, uploadImagem.single('imagem'), paraBlob, rota(async (req, res) => {
  const d = lerNoticia(req)
  const limpar = () => apagarFicheiro(req.file?.url)
  if (!d.titulo) { await limpar(); return falha(res, 'Escreva o título da notícia.') }
  if (d.data && !dataValida(d.data)) { await limpar(); return falha(res, 'Data inválida.') }
  const { rows } = await pool.query(
    `INSERT INTO noticias (titulo, resumo, corpo, imagem, ficheiro, data)
     VALUES ($1,$2,$3,$4,$5, COALESCE($6::date, CURRENT_DATE)) RETURNING ${CAMPOS_NOTICIA}`,
    [d.titulo, d.resumo, d.corpo, req.file ? req.file.url : '', req.file?.filename || null, d.data || null],
  )
  res.status(201).json(rows[0])
}))

app.put('/api/noticias/:id', admin, uploadImagem.single('imagem'), paraBlob, rota(async (req, res) => {
  const limpar = () => apagarFicheiro(req.file?.url)
  if (!idValido(req.params.id)) { await limpar(); return falha(res, 'Notícia não encontrada.', 404) }
  const d = lerNoticia(req)
  if (!d.titulo) { await limpar(); return falha(res, 'Escreva o título da notícia.') }
  if (d.data && !dataValida(d.data)) { await limpar(); return falha(res, 'Data inválida.') }
  const antiga = await pool.query('SELECT ficheiro FROM noticias WHERE id = $1', [req.params.id])
  if (!antiga.rows[0]) { await limpar(); return falha(res, 'Notícia não encontrada.', 404) }

  const tirarImagem = req.body.removerImagem === '1'
  const mudaImagem = Boolean(req.file) || tirarImagem
  const { rows } = await pool.query(
    `UPDATE noticias SET titulo = $1, resumo = $2, corpo = $3, data = COALESCE($4::date, data),
       imagem = CASE WHEN $5 THEN $6 ELSE imagem END, ficheiro = CASE WHEN $5 THEN $7 ELSE ficheiro END
     WHERE id = $8 RETURNING ${CAMPOS_NOTICIA}`,
    [d.titulo, d.resumo, d.corpo, d.data || null, mudaImagem,
      req.file ? req.file.url : '', req.file?.filename || null, req.params.id],
  )
  if (mudaImagem) await apagarFicheiro(antiga.rows[0].ficheiro)
  res.json(rows[0])
}))

app.delete('/api/noticias/:id', admin, rota(async (req, res) => {
  if (!idValido(req.params.id)) return falha(res, 'Notícia não encontrada.', 404)
  const { rows } = await pool.query('DELETE FROM noticias WHERE id = $1 RETURNING ficheiro', [req.params.id])
  await apagarFicheiro(rows[0]?.ficheiro)
  res.json({ ok: true })
}))

// ---------- Patrocinadores ----------
const CAMPOS_PATR = 'id, nome, url, logo'

app.get('/api/patrocinadores', rota(async (_req, res) => {
  const { rows } = await pool.query(`SELECT ${CAMPOS_PATR} FROM patrocinadores ORDER BY ordem, id`)
  res.json(rows)
}))

function lerPatrocinador(req) {
  let url = texto(req.body.url, 300)
  if (url && !/^https?:\/\//i.test(url)) url = 'https://' + url // aceita "www.empresa.co.mz"
  return { nome: texto(req.body.nome, 200), url }
}

app.post('/api/patrocinadores', admin, uploadImagem.single('logo'), paraBlob, rota(async (req, res) => {
  const d = lerPatrocinador(req)
  const limpar = () => apagarFicheiro(req.file?.url)
  if (!d.nome) { await limpar(); return falha(res, 'Escreva o nome do patrocinador.') }
  if (d.url && !urlValida(d.url)) { await limpar(); return falha(res, 'O link do patrocinador é inválido.') }
  if (!req.file) return falha(res, 'Escolha o logótipo (imagem PNG, JPG ou WebP).')
  const { rows } = await pool.query(
    `INSERT INTO patrocinadores (nome, url, logo, ficheiro, ordem)
     VALUES ($1,$2,$3,$4, COALESCE((SELECT MAX(ordem) + 1 FROM patrocinadores), 0)) RETURNING ${CAMPOS_PATR}`,
    [d.nome, d.url, req.file.url, req.file.filename],
  )
  res.status(201).json(rows[0])
}))

app.put('/api/patrocinadores/:id', admin, uploadImagem.single('logo'), paraBlob, rota(async (req, res) => {
  const limpar = () => apagarFicheiro(req.file?.url)
  if (!idValido(req.params.id)) { await limpar(); return falha(res, 'Patrocinador não encontrado.', 404) }
  const d = lerPatrocinador(req)
  if (!d.nome) { await limpar(); return falha(res, 'Escreva o nome do patrocinador.') }
  if (d.url && !urlValida(d.url)) { await limpar(); return falha(res, 'O link do patrocinador é inválido.') }
  const antiga = await pool.query('SELECT ficheiro FROM patrocinadores WHERE id = $1', [req.params.id])
  if (!antiga.rows[0]) { await limpar(); return falha(res, 'Patrocinador não encontrado.', 404) }
  const { rows } = await pool.query(
    `UPDATE patrocinadores SET nome = $1, url = $2,
       logo = CASE WHEN $3 THEN $4 ELSE logo END, ficheiro = CASE WHEN $3 THEN $5 ELSE ficheiro END
     WHERE id = $6 RETURNING ${CAMPOS_PATR}`,
    [d.nome, d.url, Boolean(req.file), req.file ? req.file.url : '', req.file?.filename || null, req.params.id],
  )
  if (req.file) await apagarFicheiro(antiga.rows[0].ficheiro)
  res.json(rows[0])
}))

app.delete('/api/patrocinadores/:id', admin, rota(async (req, res) => {
  if (!idValido(req.params.id)) return falha(res, 'Patrocinador não encontrado.', 404)
  const { rows } = await pool.query('DELETE FROM patrocinadores WHERE id = $1 RETURNING ficheiro', [req.params.id])
  await apagarFicheiro(rows[0]?.ficheiro)
  res.json({ ok: true })
}))

// ---------- Programa (cabeçalho + tabela Horas | Actividade | Intervenientes) ----------
app.get('/api/programa', rota(async (_req, res) => {
  const [cfg, linhas] = await Promise.all([
    pool.query('SELECT chave, valor FROM programa_config'),
    pool.query('SELECT tipo, hora, actividade, intervenientes FROM programa_linhas ORDER BY ordem, id'),
  ])
  res.json({ evento: Object.fromEntries(cfg.rows.map((r) => [r.chave, r.valor])), linhas: linhas.rows })
}))

// Guarda o programa inteiro de uma vez (tudo ou nada): é o que o botão "Guardar" da edição envia.
app.put('/api/programa', admin, rota(async (req, res) => {
  const ev = req.body.evento || {}
  const linhasEnv = Array.isArray(req.body.linhas) ? req.body.linhas : null
  if (!linhasEnv) return falha(res, 'Programa inválido.')
  if (linhasEnv.length > 300) return falha(res, 'Linhas a mais (máximo 300).')

  const evento = {
    titulo: texto(ev.titulo, 300), local: texto(ev.local, 200), data: texto(ev.data, 200), intro: texto(ev.intro, 500),
  }
  const linhas = linhasEnv
    .map((l, i) => {
      const dia = l?.tipo === 'dia'
      return {
        ordem: i, tipo: dia ? 'dia' : 'linha',
        hora: dia ? '' : texto(l?.hora, 100),
        actividade: texto(l?.actividade, 1500),
        intervenientes: dia ? '' : texto(l?.intervenientes, 1500),
      }
    })
    // linhas totalmente vazias são ignoradas
    .filter((l) => l.hora || l.actividade || l.intervenientes)
    .map((l, i) => ({ ...l, ordem: i }))

  const cliente = await pool.connect()
  try {
    await cliente.query('BEGIN')
    for (const [chave, valor] of Object.entries(evento)) {
      await cliente.query(
        'INSERT INTO programa_config (chave, valor) VALUES ($1,$2) ON CONFLICT (chave) DO UPDATE SET valor = EXCLUDED.valor',
        [chave, valor],
      )
    }
    await cliente.query('DELETE FROM programa_linhas')
    for (const l of linhas) {
      await cliente.query(
        'INSERT INTO programa_linhas (ordem, tipo, hora, actividade, intervenientes) VALUES ($1,$2,$3,$4,$5)',
        [l.ordem, l.tipo, l.hora, l.actividade, l.intervenientes],
      )
    }
    await cliente.query('COMMIT')
  } catch (erro) {
    await cliente.query('ROLLBACK').catch(() => {})
    throw erro
  } finally {
    cliente.release()
  }
  res.json({ evento, linhas: linhas.map(({ tipo, hora, actividade, intervenientes }) => ({ tipo, hora, actividade, intervenientes })) })
}))

// O fallback da API fica no fim, depois de todas as rotas.



// ---------- Manutenção do site: menu e configurações editáveis ----------
app.get('/api/site/menu', rota(async (_req, res) => {
  const { rows } = await pool.query('SELECT id, rotulo, url FROM site_menu WHERE activo = TRUE ORDER BY ordem, id')
  res.json(rows)
}))
app.get('/api/site/config', rota(async (_req, res) => {
  const { rows } = await pool.query("SELECT chave, valor FROM site_config")
  res.json(Object.fromEntries(rows.map(r => [r.chave, r.valor])))
}))
app.get('/api/site/pages', rota(async (_req,res) => {
  const { rows } = await pool.query('SELECT id,slug,titulo,conteudo,ordem FROM site_pages WHERE activo=TRUE ORDER BY ordem,id')
  res.json(rows)
}))
app.get('/api/admin/site/pages', admin, rota(async (_req,res) => {
  const { rows } = await pool.query('SELECT * FROM site_pages ORDER BY ordem,id')
  res.json(rows)
}))
app.post('/api/admin/site/pages', admin, rota(async (req,res) => {
  const titulo=texto(req.body.titulo,120), conteudo=texto(req.body.conteudo,12000)
  const slug=texto(req.body.slug,60).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^a-z0-9-]/g,'-').replace(/-+/g,'-').replace(/^-|-$/g,'')
  if(!titulo || !slug) return falha(res,'Indique o título e um identificador válido para a página.')
  const existe = await pool.query('SELECT 1 FROM site_pages WHERE slug=$1', [slug])
  if (existe.rowCount) return falha(res,'Já existe uma página com este identificador.')
  const ordem=Number(req.body.ordem)||0
  const { rows }=await pool.query('INSERT INTO site_pages(slug,titulo,conteudo,ordem) VALUES($1,$2,$3,$4) RETURNING *',[slug,titulo,conteudo,ordem])
  await pool.query('INSERT INTO site_menu(rotulo,url,ordem,activo) VALUES($1,$2,$3,TRUE)',[titulo,'#'+slug,ordem])
  res.status(201).json(rows[0])
}))
app.put('/api/admin/site/pages/:id', admin, rota(async (req,res) => {
  const titulo=texto(req.body.titulo,120), conteudo=texto(req.body.conteudo,12000), ordem=Number(req.body.ordem)||0
  if(!titulo) return falha(res,'O título é obrigatório.')
  const { rows }=await pool.query('UPDATE site_pages SET titulo=$1,conteudo=$2,ordem=$3 WHERE id=$4 RETURNING *',[titulo,conteudo,ordem,req.params.id])
  if(!rows.length) return falha(res,'Página não encontrada.',404)
  await pool.query('UPDATE site_menu SET rotulo=$1,ordem=$2 WHERE url=$3',[titulo,ordem,'#'+rows[0].slug])
  res.json(rows[0])
}))
app.delete('/api/admin/site/pages/:id', admin, rota(async (req,res) => {
  const { rows }=await pool.query('DELETE FROM site_pages WHERE id=$1 RETURNING slug',[req.params.id])
  if(rows.length) await pool.query('DELETE FROM site_menu WHERE url=$1',['#'+rows[0].slug])
  res.json({ok:true})
}))

app.get('/api/admin/site/menu', admin, rota(async (_req, res) => {
  const { rows } = await pool.query('SELECT * FROM site_menu ORDER BY ordem, id')
  res.json(rows)
}))
app.post('/api/admin/site/menu', admin, rota(async (req, res) => {
  const rotulo = texto(req.body.rotulo, 60), url = texto(req.body.url, 300)
  if (!rotulo || !url || !/^(#[a-z0-9_-]+|https:\/\/\S+)$/i.test(url)) return falha(res, 'Indique um nome e uma ligação válida (âncora #secção ou endereço HTTPS).')
  const ordem = Number.isFinite(Number(req.body.ordem)) ? Number(req.body.ordem) : 0
  const { rows } = await pool.query('INSERT INTO site_menu (rotulo,url,ordem,activo) VALUES ($1,$2,$3,TRUE) RETURNING *', [rotulo,url,ordem])
  res.status(201).json(rows[0])
}))
app.put('/api/admin/site/menu/:id', admin, rota(async (req, res) => {
  const rotulo = texto(req.body.rotulo, 60), url = texto(req.body.url, 300)
  if (!rotulo || !url || !/^(#[a-z0-9_-]+|https:\/\/\S+)$/i.test(url)) return falha(res, 'Nome ou ligação inválida.')
  const ordem = Number.isFinite(Number(req.body.ordem)) ? Number(req.body.ordem) : 0
  const { rows } = await pool.query('UPDATE site_menu SET rotulo=$1,url=$2,ordem=$3,activo=$4 WHERE id=$5 RETURNING *', [rotulo,url,ordem,req.body.activo !== false,req.params.id])
  if (!rows.length) return falha(res, 'Ligação não encontrada.',404)
  res.json(rows[0])
}))
app.delete('/api/admin/site/menu/:id', admin, rota(async (req,res) => {
  await pool.query('DELETE FROM site_menu WHERE id=$1',[req.params.id]); res.json({ok:true})
}))
app.put('/api/admin/site/config', admin, rota(async (req,res) => {
  const permitidas = ['mensagem_manutencao','modo_manutencao']
  for (const chave of permitidas) {
    if (req.body[chave] !== undefined) await pool.query('INSERT INTO site_config(chave,valor) VALUES($1,$2) ON CONFLICT(chave) DO UPDATE SET valor=EXCLUDED.valor',[chave,String(req.body[chave]).slice(0,1000)])
  }
  res.json({ok:true})
}))


// ---------- CMS: conteúdos editáveis do site ----------
const CAMPOS_CMS = [
  'hero_etiqueta','hero_titulo','hero_texto','hero_botao_primario','hero_botao_secundario',
  'sobre_1_titulo','sobre_1_texto','sobre_2_titulo','sobre_2_texto','sobre_3_titulo','sobre_3_texto',
  'contacto_nome','contacto_morada','contacto_telefone','contacto_email','contacto_mapa',
  'rede_linkedin','rede_facebook','rede_youtube','rodape_direitos'
]
app.get('/api/site/content', rota(async (_req,res) => {
  const { rows } = await pool.query("SELECT chave, valor FROM site_config WHERE chave LIKE 'cms_%'")
  res.json(Object.fromEntries(rows.map(r => [r.chave.replace(/^cms_/, ''), r.valor])))
}))
app.put('/api/admin/site/content', admin, rota(async (req,res) => {
  const body = req.body || {}
  for (const campo of CAMPOS_CMS) {
    if (body[campo] === undefined) continue
    const valor = String(body[campo] ?? '').trim().slice(0, campo.endsWith('_texto') ? 2500 : 500)
    await pool.query(
      'INSERT INTO site_config(chave,valor) VALUES($1,$2) ON CONFLICT(chave) DO UPDATE SET valor=EXCLUDED.valor',
      ['cms_' + campo, valor]
    )
  }
  res.json({ ok:true })
}))

app.use('/api', (_req, res) => falha(res, 'Pedido desconhecido.', 404))

// ---------- Site compilado (produção) ----------
if (fs.existsSync(DIST)) {
  app.use(express.static(DIST))
  app.use((req, res, next) => (req.method === 'GET' ? res.sendFile(path.join(DIST, 'index.html')) : next()))
}

// ---------- Erros ----------
// eslint-disable-next-line no-unused-vars
app.use((erro, _req, res, _next) => {
  if (erro instanceof multer.MulterError) {
    return falha(res, erro.code === 'LIMIT_FILE_SIZE' ? 'Ficheiro demasiado grande.' : 'Erro no envio do ficheiro.')
  }
  console.error(erro)
  falha(res, 'Erro interno do servidor.', 500)
})

export default app

if (!NA_VERCEL) {
  await garantirBD()
  app.listen(PORTA, () => {
    console.log(`CertForum a correr em http://localhost:${PORTA}`)
    if (!ADMIN_KEY) console.warn('AVISO: ADMIN_KEY não definida - a administração fica desactivada.')
  })
}
