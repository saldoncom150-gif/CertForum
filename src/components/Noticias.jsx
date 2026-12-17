// NOTÍCIAS: só aparecem quando se clica em "Notícias" no menu (não ocupam espaço na página).
// Abre uma janela por cima do site com cartões QUADRADOS; ao clicar num cartão lê-se a notícia completa.
// Tudo vem da BASE DE DADOS (tabela "noticias"). Só a administração (chave no rodapé) pode
// adicionar, editar e apagar. As notícias só são pedidas ao servidor quando a janela é aberta.
import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { api } from '../utils/api'
import { useAdmin } from '../utils/admin'
import { useJanela } from '../utils/janela'
import { reduzirImagem, formatarData, formatarDataCurta } from '../utils/imagem'

function Noticias() {
  const [aberto, fechar] = useJanela('noticias')
  if (!aberto) return null
  return createPortal(<Janela fechar={fechar} />, document.body)
}

function Janela({ fechar }) {
  const admin = useAdmin()
  const [lista, setLista] = useState(null) // null = a carregar
  const [erro, setErro] = useState('')
  const [lendo, setLendo] = useState(null) // notícia completa aberta
  const [aAbrir, setAAbrir] = useState(false)
  const [form, setForm] = useState(null) // null = fechado; {} = nova; {id,...} = editar

  useEffect(() => {
    let vivo = true
    api('/noticias')
      .then((d) => vivo && setLista(d))
      .catch(() => {
        if (!vivo) return
        setLista([])
        setErro('Não foi possível carregar as notícias (servidor indisponível).')
      })
    return () => {
      vivo = false
    }
  }, [])

  // Esc: volta atrás (formulário > notícia > lista > fecha a janela)
  useEffect(() => {
    const aoTeclar = (e) => {
      if (e.key !== 'Escape') return
      if (form) return // não perder o que se está a escrever
      if (lendo) setLendo(null)
      else fechar()
    }
    window.addEventListener('keydown', aoTeclar)
    return () => window.removeEventListener('keydown', aoTeclar)
  }, [form, lendo, fechar])

  async function abrir(n) {
    setAAbrir(true)
    setErro('')
    try {
      setLendo(await api('/noticias/' + n.id))
    } catch (e) {
      setErro(e.message)
    }
    setAAbrir(false)
  }

  async function editar(n) {
    try {
      setForm(await api('/noticias/' + n.id)) // traz o texto completo
    } catch (e) {
      setErro(e.message)
    }
  }

  async function apagar(n) {
    if (!window.confirm(`Apagar a notícia "${n.titulo}"?`)) return
    try {
      await api('/noticias/' + n.id, { metodo: 'DELETE', admin: true })
      setLista((l) => l.filter((x) => x.id !== n.id))
      setLendo(null)
    } catch (e) {
      setErro(e.message)
    }
  }

  // Depois de guardar: actualiza a lista (mantém a ordem: mais recentes primeiro)
  function guardada(n) {
    setLista((l) => {
      const sem = (l || []).filter((x) => x.id !== n.id)
      return [...sem, n].sort((a, b) => (a.data < b.data ? 1 : a.data > b.data ? -1 : b.id - a.id))
    })
    setLendo(null)
    setForm(null)
  }

  const titulo = form ? (form.id ? 'Editar notícia' : 'Nova notícia') : lendo ? 'Notícia' : 'Notícias'

  return (
    <div className="prog-overlay" onClick={form ? undefined : fechar}>
      <div className="prog-modal not-modal" role="dialog" aria-modal="true" aria-label="Notícias" onClick={(e) => e.stopPropagation()}>
        <div className="prog-barra">
          <div className="not-barra-esq">
            {lendo && !form && (
              <button type="button" className="not-voltar" onClick={() => setLendo(null)}>← Todas</button>
            )}
            <h2>{titulo}</h2>
          </div>
          <div className="prog-barra-botoes">
            {admin && !form && !lendo && (
              <button type="button" className="btn btn-primary" onClick={() => setForm({})}>+ Nova notícia</button>
            )}
            {!form && (
              <button type="button" className="prog-fechar" onClick={fechar} aria-label="Fechar notícias" autoFocus>×</button>
            )}
          </div>
        </div>

        <div className="not-corpo">
          {erro && <p className="form-status erro">{erro}</p>}

          {form ? (
            <FormNoticia inicial={form} aoGuardar={guardada} aoCancelar={() => setForm(null)} />
          ) : lendo ? (
            <Leitura n={lendo} admin={admin} aoEditar={() => setForm(lendo)} aoApagar={() => apagar(lendo)} />
          ) : lista === null ? (
            <p className="section-intro">A carregar notícias...</p>
          ) : lista.length === 0 ? (
            <p className="section-intro">Ainda não há notícias{admin ? '. Use "+ Nova notícia" para publicar a primeira.' : '.'}</p>
          ) : (
            <ul className="not-grelha" aria-busy={aAbrir}>
              {lista.map((n) => (
                <li key={n.id} className="not-item">
                  <button type="button" className="not-cartao" onClick={() => abrir(n)} aria-label={`Ler: ${n.titulo}`}>
                    {n.imagem ? (
                      <img src={n.imagem} alt="" loading="lazy" decoding="async" />
                    ) : (
                      <span className="not-sem-img" aria-hidden="true">CertForum</span>
                    )}
                    <span className="not-texto">
                      <time dateTime={n.data}>{formatarDataCurta(n.data)}</time>
                      <strong>{n.titulo}</strong>
                      {n.resumo && <span className="not-resumo">{n.resumo}</span>}
                    </span>
                  </button>
                  {admin && (
                    <div className="not-admin">
                      <button type="button" onClick={() => editar(n)} aria-label={`Editar ${n.titulo}`} title="Editar">✎</button>
                      <button type="button" className="apagar" onClick={() => apagar(n)} aria-label={`Apagar ${n.titulo}`} title="Apagar">×</button>
                    </div>
                  )}
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </div>
  )
}

// Leitura de uma notícia
function Leitura({ n, admin, aoEditar, aoApagar }) {
  const paragrafos = String(n.corpo || '').split(/\n{1,}/).map((p) => p.trim()).filter(Boolean)
  return (
    <article className="not-leitura">
      {n.imagem && <img className="not-leitura-img" src={n.imagem} alt="" decoding="async" />}
      <time dateTime={n.data}>{formatarData(n.data)}</time>
      <h3>{n.titulo}</h3>
      {n.resumo && <p className="not-lead">{n.resumo}</p>}
      {paragrafos.map((p, i) => <p key={i}>{p}</p>)}
      {admin && (
        <div className="pessoa-form-acoes">
          <button type="button" className="btn btn-outline" onClick={aoEditar}>✎ Editar</button>
          <button type="button" className="btn btn-outline btn-perigo" onClick={aoApagar}>Apagar</button>
        </div>
      )}
    </article>
  )
}

// Data de hoje no formato do campo de data (AAAA-MM-DD), pela hora local
function dataDeHoje() {
  const d = new Date()
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}

// Formulário de nova notícia / edição
function FormNoticia({ inicial, aoGuardar, aoCancelar }) {
  const [titulo, setTitulo] = useState(inicial.titulo || '')
  const [data, setData] = useState(inicial.data || dataDeHoje)
  const [resumo, setResumo] = useState(inicial.resumo || '')
  const [corpo, setCorpo] = useState(inicial.corpo || '')
  const [imagem, setImagem] = useState(null) // Blob novo (já reduzido)
  const [previa, setPrevia] = useState(inicial.imagem || '')
  const [tirar, setTirar] = useState(false)
  const [aviso, setAviso] = useState('')
  const [aGuardar, setAGuardar] = useState(false)
  const entrada = useRef(null)

  async function escolher(e) {
    const f = e.target.files[0]
    e.target.value = ''
    if (!f) return
    try {
      const b = await reduzirImagem(f, { lado: 1200, tipo: 'jpeg', qualidade: 0.82 })
      setImagem(b)
      setTirar(false)
      setPrevia(URL.createObjectURL(b))
    } catch (erro) {
      setAviso(erro.message)
    }
  }

  async function enviar(e) {
    e.preventDefault()
    if (!titulo.trim()) {
      setAviso('Escreva o título da notícia.')
      return
    }
    setAGuardar(true)
    setAviso('')
    const dados = new FormData()
    dados.append('titulo', titulo)
    dados.append('data', data)
    dados.append('resumo', resumo)
    dados.append('corpo', corpo)
    if (imagem) dados.append('imagem', imagem, 'noticia.jpg')
    if (tirar) dados.append('removerImagem', '1')
    try {
      const n = await api(inicial.id ? '/noticias/' + inicial.id : '/noticias', {
        metodo: inicial.id ? 'PUT' : 'POST', corpo: dados, admin: true,
      })
      aoGuardar(n)
    } catch (erro) {
      setAviso(erro.message)
      setAGuardar(false)
    }
  }

  const mostrarPrevia = previa && !tirar
  return (
    <form className="form not-form" onSubmit={enviar}>
      <div className="not-form-img">
        <button type="button" className="not-quadrado" onClick={() => entrada.current.click()} aria-label="Escolher imagem">
          {mostrarPrevia ? <img src={previa} alt="" /> : <span><b>+</b>Imagem</span>}
        </button>
        <input type="file" hidden accept="image/png,image/jpeg,image/webp" ref={entrada} onChange={escolher} />
        {mostrarPrevia && (
          <button type="button" className="avatar-remover" onClick={() => { setTirar(true); setImagem(null) }}>Remover imagem</button>
        )}
      </div>
      <div className="not-form-campos">
        <label>Título
          <input type="text" value={titulo} onChange={(e) => setTitulo(e.target.value)} maxLength={200} autoFocus />
        </label>
        <label>Data
          <input type="date" value={data} onChange={(e) => setData(e.target.value)} />
        </label>
        <label>Resumo (aparece no cartão)
          <textarea rows="2" value={resumo} onChange={(e) => setResumo(e.target.value)} maxLength={400} />
        </label>
        <label>Texto da notícia
          <textarea rows="8" value={corpo} onChange={(e) => setCorpo(e.target.value)} maxLength={20000}
            placeholder="Escreva o texto. Cada linha nova começa um parágrafo." />
        </label>
      </div>
      {aviso && <p className="form-status erro">{aviso}</p>}
      <div className="pessoa-form-acoes">
        <button type="submit" className="btn btn-primary" disabled={aGuardar}>{aGuardar ? 'A guardar...' : 'Guardar'}</button>
        <button type="button" className="btn btn-outline" onClick={aoCancelar} disabled={aGuardar}>Cancelar</button>
      </div>
    </form>
  )
}

export default Noticias
