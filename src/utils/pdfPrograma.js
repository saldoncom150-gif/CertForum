// Gera o PDF do programa SEM bibliotecas externas (não é preciso instalar nada).
// O PDF é montado aqui à mão: cabeçalho com o logótipo, a tabela
// (Horas | Actividade | Intervenientes), quebra de página automática e rodapé com o nº da página.
// Para mudar o conteúdo NÃO se mexe aqui: edita-se "evento" e "programa" em src/data/dados.js.

// Largura de cada letra da fonte Helvetica (em milésimos do tamanho da letra).
// Serve para saber onde partir as linhas de texto. Começa no caracter 32 (espaço).
const LARG = [278,278,355,556,556,889,667,191,333,333,389,584,278,333,278,278,556,556,556,556,556,556,556,556,556,556,278,278,584,584,584,556,1015,667,667,722,722,667,611,778,722,278,500,667,556,833,722,778,667,778,722,667,611,722,667,944,667,667,611,278,278,278,469,556,333,556,556,500,556,556,278,556,556,222,222,500,222,833,556,556,556,556,333,500,278,556,500,722,500,500,500,334,260,334,584,761,556,761,222,556,333,1000,556,556,333,1000,667,333,1000,761,611,761,761,222,222,333,333,350,556,1000,333,1000,500,333,944,761,500,667,278,333,556,556,556,556,260,556,333,737,370,556,584,333,737,333,400,584,333,333,333,556,537,278,333,333,365,556,834,834,834,611,667,667,667,667,667,667,1000,722,667,667,667,667,278,278,278,278,722,722,778,778,778,778,778,584,778,722,722,722,722,667,667,611,556,556,556,556,556,556,889,500,556,556,556,556,278,278,278,278,556,556,556,556,556,556,556,584,611,556,556,556,556,500,556,500]
const LARG_NEG = [278,333,474,556,556,889,722,238,333,333,389,584,278,333,278,278,556,556,556,556,556,556,556,556,556,556,333,333,584,584,584,611,975,722,722,722,722,667,611,778,722,278,556,722,611,833,722,778,667,778,722,667,611,722,667,944,667,667,611,333,278,333,584,556,333,556,611,556,611,556,333,611,611,278,278,556,278,889,611,611,611,611,389,556,333,611,556,778,556,556,500,389,280,389,584,761,556,761,278,556,500,1000,556,556,333,1000,667,333,1000,761,611,761,761,278,278,500,500,350,556,1000,333,1000,556,333,944,761,500,667,278,333,556,556,556,556,280,556,333,737,370,556,584,333,737,333,400,584,333,333,333,611,556,278,333,333,365,556,834,834,834,611,722,722,722,722,722,722,1000,722,667,667,667,667,278,278,278,278,722,722,778,778,778,778,778,584,778,722,722,722,722,667,667,611,556,556,556,556,556,556,889,556,556,556,556,556,278,278,278,278,611,611,611,611,611,611,611,584,611,611,611,611,611,556,611,556] // o mesmo, para a Helvetica a negrito

const A4 = { l: 595.28, a: 841.89 } // tamanho da página A4 em pontos
const MARGEM = 40
const COR_PRIMARIA = '#0e7490'
const COR_ESCURA = '#0b1b2e' // mesma cor do cabeçalho do site (o logótipo tem texto branco)
const COR_DIA = '#cffafe'
const COR_LINHA = '#94a3b8'

// ---------- Texto: conversão e medição ----------

// Caracteres fora do alfabeto básico que o PDF (WinAnsi) conhece
const ESPECIAIS = { '–': 0x96, '—': 0x97, '•': 0x95, '“': 0x93, '”': 0x94, '‘': 0x91, '’': 0x92, '…': 0x85, '€': 0x80 }

function codigo(ch) {
  if (ESPECIAIS[ch]) return ESPECIAIS[ch]
  const c = ch.charCodeAt(0)
  return c >= 32 && c < 256 && !(c >= 0x80 && c < 0xa0) ? c : 63 // 63 = "?"
}

// Texto em hexadecimal (evita problemas com parêntesis e acentos dentro do PDF)
const hex = (s) => [...s].map((ch) => codigo(ch).toString(16).padStart(2, '0')).join('')

function largura(s, negrito, tam) {
  let w = 0
  for (const ch of s) w += (negrito ? LARG_NEG : LARG)[codigo(ch) - 32]
  return (w * tam) / 1000
}

// Parte um texto em linhas que cabem na largura "max"
function quebrar(texto, negrito, tam, max) {
  const palavras = String(texto ?? '').replace(/\s+/g, ' ').trim().split(' ')
  const linhas = []
  let atual = ''
  for (let p of palavras) {
    // palavra maior do que a coluna: parte-se em pedaços
    while (largura(p, negrito, tam) > max && p.length > 1) {
      let i = p.length
      while (i > 1 && largura(p.slice(0, i), negrito, tam) > max) i--
      if (atual) { linhas.push(atual); atual = '' }
      linhas.push(p.slice(0, i))
      p = p.slice(i)
    }
    const teste = atual ? atual + ' ' + p : p
    if (largura(teste, negrito, tam) <= max) atual = teste
    else { if (atual) linhas.push(atual); atual = p }
  }
  if (atual || linhas.length === 0) linhas.push(atual)
  return linhas
}

// ---------- Desenho: comandos do PDF ----------

const num = (n) => Number(n).toFixed(2)
function rgb(h) {
  const n = parseInt(h.slice(1), 16)
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255].map((c) => (c / 255).toFixed(3)).join(' ')
}

// "yTopo" é a distância ao topo da página (mais fácil de pensar do que a do PDF, que conta de baixo)
function rect(ops, x, yTopo, w, h, { fundo, linha } = {}) {
  const y = A4.a - yTopo - h
  if (fundo) ops.push(`${rgb(fundo)} rg ${num(x)} ${num(y)} ${num(w)} ${num(h)} re f`)
  if (linha) ops.push(`${rgb(linha)} RG 0.5 w ${num(x)} ${num(y)} ${num(w)} ${num(h)} re S`)
}

function escrever(ops, s, x, yTopo, { negrito = false, tam = 9.5, cor = '#000000' } = {}) {
  ops.push(`BT /${negrito ? 'F2' : 'F1'} ${tam} Tf ${rgb(cor)} rg ${num(x)} ${num(A4.a - yTopo)} Td <${hex(s)}> Tj ET`)
}

// ---------- Montagem do documento ----------

export function criarPdfPrograma({ evento, programa, logo }) {
  const LP = A4.l - 2 * MARGEM // largura útil
  const cols = [80, 240, LP - 80 - 240] // larguras das 3 colunas
  const colunas = evento.colunas || ['Horas', 'Actividade', 'Intervenientes']
  const TAM = 9.5
  const ALT = 12.5 // altura de cada linha de texto
  const PAD = 5
  const LIMITE = A4.a - MARGEM - 14 // a partir daqui muda de página (deixa espaço para o rodapé)

  const paginas = []
  let ops = null
  let y = 0

  function cabecalhoTabela() {
    rect(ops, MARGEM, y, LP, 22, { fundo: COR_PRIMARIA, linha: COR_PRIMARIA })
    let x = MARGEM
    colunas.forEach((nome, i) => {
      const t = nome.toUpperCase()
      escrever(ops, t, x + (cols[i] - largura(t, true, 9)) / 2, y + 14.5, { negrito: true, tam: 9, cor: '#ffffff' })
      x += cols[i]
    })
    y += 22
  }

  function novaPagina(primeira) {
    ops = []
    paginas.push(ops)
    y = MARGEM
    if (primeira) {
      // faixa escura com o logótipo (centrado)
      rect(ops, 0, 0, A4.l, 76, { fundo: COR_ESCURA })
      if (logo) {
        const h = 50
        const w = (logo.largura / logo.altura) * h
        ops.push(`q ${num(w)} 0 0 ${num(h)} ${num((A4.l - w) / 2)} ${num(A4.a - 13 - h)} cm /Im1 Do Q`)
      }
      y = 76 + 22
      // sigla e significado, centrados (como "República de Moçambique" no modelo)
      const { sigla, significado } = evento.entidade || {}
      if (sigla) {
        escrever(ops, sigla, (A4.l - largura(sigla, true, 14)) / 2, y, { negrito: true, tam: 14 })
        y += 16
      }
      if (significado) {
        quebrar(significado.toUpperCase(), true, 10.5, LP).forEach((l) => {
          escrever(ops, l, (A4.l - largura(l, true, 10.5)) / 2, y, { negrito: true, tam: 10.5 })
          y += 14
        })
      }
      y += 14
      // título e local/data
      quebrar(evento.titulo, true, 11.5, LP).forEach((l) => {
        escrever(ops, l, MARGEM, y, { negrito: true, tam: 11.5 })
        y += 15
      })
      const sub = [evento.local, evento.data].filter(Boolean).join(', ')
      if (sub) { escrever(ops, sub, MARGEM, y, { negrito: true, tam: 11.5 }); y += 15 }
      y += 10
    }
    cabecalhoTabela()
  }

  // Cada célula é uma lista de linhas { t: texto, x: recuo, ponto: bolinha, folga: espaço antes }
  const lista = (v) => (Array.isArray(v) ? v : v ? [v] : [])
  function linhasActividade(item) {
    const r = []
    quebrar(item.actividade, false, TAM, cols[1] - 2 * PAD).forEach((t) => r.push({ t, x: 0 }))
    lista(item.detalhes).forEach((d, i) => {
      quebrar(d, false, TAM, cols[1] - 2 * PAD - 14).forEach((t, j) =>
        r.push({ t, x: 14, ponto: j === 0, folga: j === 0 && i === 0 ? 3 : 0 }))
    })
    return r
  }
  function linhasInterv(item) {
    const r = []
    lista(item.intervenientes).forEach((s, i) => {
      quebrar(s, false, TAM, cols[2] - 2 * PAD).forEach((t, j) => r.push({ t, x: 0, folga: j === 0 && i > 0 ? 5 : 0 }))
    })
    return r
  }
  const alturaLinhas = (ls) => ls.reduce((s, l) => s + ALT + (l.folga || 0), 0)

  function desenharCelula(ls, x0, larg, yTopo, altura, centrar) {
    let yy = yTopo + (altura - alturaLinhas(ls)) / 2 // centrado na vertical
    ls.forEach((l) => {
      yy += l.folga || 0
      const base = yy + TAM + 0.8
      if (l.ponto) escrever(ops, '•', x0 + PAD + 3, base, { tam: TAM })
      const x = centrar ? x0 + (larg - largura(l.t, false, TAM)) / 2 : x0 + PAD + l.x
      escrever(ops, l.t, x, base, { tam: TAM })
      yy += ALT
    })
  }

  novaPagina(true)

  programa.forEach((item) => {
    // Linha de separação de dia (ex.: { dia: 'Dia 2 – 5 de Dezembro' })
    if (item.dia) {
      if (y + 22 > LIMITE) novaPagina(false)
      rect(ops, MARGEM, y, LP, 22, { fundo: COR_DIA, linha: COR_LINHA })
      escrever(ops, item.dia, MARGEM + PAD + 3, y + 14.5, { negrito: true, tam: 10, cor: '#155e75' })
      y += 22
      return
    }
    const horas = quebrar(item.hora, false, TAM, cols[0] - 2 * PAD).map((t) => ({ t, x: 0 }))
    const act = linhasActividade(item)
    const inte = linhasInterv(item)
    const altura = Math.max(alturaLinhas(horas), alturaLinhas(act), alturaLinhas(inte), ALT) + 2 * PAD
    if (y + altura > LIMITE) novaPagina(false)
    let x = MARGEM
    cols.forEach((c) => { rect(ops, x, y, c, altura, { linha: COR_LINHA }); x += c })
    desenharCelula(horas, MARGEM, cols[0], y, altura, true)
    desenharCelula(act, MARGEM + cols[0], cols[1], y, altura, false)
    desenharCelula(inte, MARGEM + cols[0] + cols[1], cols[2], y, altura, false)
    y += altura
  })

  // Rodapé em todas as páginas (só agora se sabe quantas são)
  const total = paginas.length
  paginas.forEach((p, i) => {
    let esq = evento.titulo || ''
    while (esq.length > 3 && largura(esq, false, 8) > LP - 90) esq = esq.slice(0, -2) + '…'
    escrever(p, esq, MARGEM, A4.a - MARGEM + 6, { tam: 8, cor: '#64748b' })
    const dir = `Página ${i + 1} de ${total}`
    escrever(p, dir, A4.l - MARGEM - largura(dir, false, 8), A4.a - MARGEM + 6, { tam: 8, cor: '#64748b' })
  })

  return montarFicheiro(paginas, logo, evento.titulo || 'Programa')
}

// Junta tudo na estrutura de um ficheiro PDF (objetos + tabela de posições)
function montarFicheiro(paginas, logo, titulo) {
  const enc = new TextEncoder()
  const partes = []
  const pos = []
  let tamanho = 0
  const juntar = (u8) => { partes.push(u8); tamanho += u8.length }
  const texto = (s) => juntar(enc.encode(s))
  function objeto(n, dic, fluxo) {
    pos[n] = tamanho
    texto(`${n} 0 obj\n`)
    if (fluxo) {
      texto(dic.replace('LEN', fluxo.length) + '\nstream\n')
      juntar(fluxo)
      texto('\nendstream\n')
    } else texto(dic + '\n')
    texto('endobj\n')
  }

  texto('%PDF-1.4\n')
  juntar(new Uint8Array([37, 226, 227, 207, 211, 10]))

  const primeiraPag = 7
  const kids = paginas.map((_, i) => `${primeiraPag + 2 * i + 1} 0 R`).join(' ')
  objeto(1, '<< /Type /Catalog /Pages 2 0 R >>')
  objeto(2, `<< /Type /Pages /Kids [${kids}] /Count ${paginas.length} >>`)
  objeto(3, '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>')
  objeto(4, '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>')
  if (logo) {
    objeto(5, `<< /Type /XObject /Subtype /Image /Width ${logo.largura} /Height ${logo.altura} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length LEN >>`, logo.bytes)
  } else objeto(5, 'null')
  const tituloHex = [...titulo].map((c) => c.charCodeAt(0).toString(16).padStart(4, '0')).join('')
  objeto(6, `<< /Title <FEFF${tituloHex}> /Producer (CertForum) >>`)

  paginas.forEach((ops, i) => {
    const conteudo = enc.encode(ops.join('\n'))
    objeto(primeiraPag + 2 * i, '<< /Length LEN >>', conteudo)
    objeto(primeiraPag + 2 * i + 1,
      `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${A4.l} ${A4.a}] /Contents ${primeiraPag + 2 * i} 0 R ` +
      '/Resources << /Font << /F1 3 0 R /F2 4 0 R >> /XObject << /Im1 5 0 R >> >> >>')
  })

  const n = primeiraPag + 2 * paginas.length
  const inicioXref = tamanho
  texto(`xref\n0 ${n}\n0000000000 65535 f \n`)
  for (let i = 1; i < n; i++) texto(`${String(pos[i]).padStart(10, '0')} 00000 n \n`)
  texto(`trailer\n<< /Size ${n} /Root 1 0 R /Info 6 0 R >>\nstartxref\n${inicioXref}\n%%EOF\n`)

  const pdf = new Uint8Array(tamanho)
  let o = 0
  partes.forEach((p) => { pdf.set(p, o); o += p.length })
  return pdf
}

// ---------- Só no navegador: carregar o logótipo e descarregar o ficheiro ----------

// O PDF não aceita PNG com transparência facilmente, por isso o logótipo é desenhado
// sobre o fundo escuro e convertido para JPEG.
async function carregarLogo(src) {
  try {
    const img = await new Promise((ok, falha) => {
      const i = new Image()
      i.onload = () => ok(i)
      i.onerror = falha
      i.src = src
    })
    const altura = Math.min(img.naturalHeight, 240)
    const largura = Math.round((img.naturalWidth * altura) / img.naturalHeight)
    const canvas = document.createElement('canvas')
    canvas.width = largura
    canvas.height = altura
    const ctx = canvas.getContext('2d')
    ctx.fillStyle = COR_ESCURA
    ctx.fillRect(0, 0, largura, altura)
    ctx.drawImage(img, 0, 0, largura, altura)
    const bin = atob(canvas.toDataURL('image/jpeg', 0.92).split(',')[1])
    const bytes = Uint8Array.from(bin, (c) => c.charCodeAt(0))
    return { bytes, largura, altura }
  } catch {
    return null // sem logótipo o PDF sai na mesma
  }
}

function nomeFicheiro(evento) {
  if (evento.ficheiroPdf) return evento.ficheiroPdf
  const base = (evento.titulo || 'programa')
    .normalize('NFD').replace(/[̀-ͯ]/g, '')
    .toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')
  return base + '.pdf'
}

export async function descarregarPdfPrograma(evento, programa) {
  const logo = evento.logo ? await carregarLogo(evento.logo) : null
  const pdf = criarPdfPrograma({ evento, programa, logo })
  const url = URL.createObjectURL(new Blob([pdf], { type: 'application/pdf' }))
  const a = document.createElement('a')
  a.href = url
  a.download = nomeFicheiro(evento)
  document.body.appendChild(a)
  a.click()
  a.remove()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}
