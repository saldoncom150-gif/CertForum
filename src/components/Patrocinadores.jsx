// PATROCINADORES: logótipos em quadrados, no fim da página (antes do rodapé).
// Estão na BASE DE DADOS (tabela "patrocinadores"). Só a administração (chave no rodapé) adiciona,
// edita e remove. Para os visitantes, se não houver patrocinadores a secção nem aparece.
import { useEffect, useRef, useState } from 'react'
import Secao from './Secao'
import { api } from '../utils/api'
import { useAdmin } from '../utils/admin'
import { reduzirImagem } from '../utils/imagem'

function Patrocinadores() {
  const admin = useAdmin()
  const [lista, setLista] = useState(null) // null = a carregar
  const [form, setForm] = useState(null) // null = fechado; {} = novo; {id,...} = editar
  const [aviso, setAviso] = useState('')

  useEffect(() => {
    let vivo = true
    api('/patrocinadores')
      .then((d) => vivo && setLista(d))
      .catch(() => vivo && setLista([]))
    return () => {
      vivo = false
    }
  }, [])

  async function remover(p) {
    if (!window.confirm(`Remover o patrocinador "${p.nome}"?`)) return
    try {
      await api('/patrocinadores/' + p.id, { metodo: 'DELETE', admin: true })
      setLista((l) => l.filter((x) => x.id !== p.id))
    } catch (e) {
      setAviso(e.message)
    }
  }

  function guardado(p) {
    setLista((l) => (l.some((x) => x.id === p.id) ? l.map((x) => (x.id === p.id ? p : x)) : [...l, p]))
    setForm(null)
  }

  // Visitantes: sem patrocinadores a secção não aparece
  if (lista === null || (lista.length === 0 && !admin)) return null

  return (
    <Secao id="patrocinadores" rotulo="Apoio" titulo="Patrocinadores" alt>
      {aviso && <p className="form-status erro">{aviso}</p>}

      <ul className="patr-grelha">
        {lista.map((p) => {
          const miolo = (
            <>
              <img src={p.logo} alt={p.nome} loading="lazy" decoding="async" />
              <span className="patr-nome">{p.nome}</span>
            </>
          )
          return (
            <li key={p.id} className="patr-item">
              {p.url ? (
                <a className="patr-quadrado" href={p.url} target="_blank" rel="noopener noreferrer" title={p.nome}>{miolo}</a>
              ) : (
                <div className="patr-quadrado" title={p.nome}>{miolo}</div>
              )}
              {admin && (
                <div className="not-admin">
                  <button type="button" onClick={() => setForm(p)} aria-label={`Editar ${p.nome}`} title="Editar">✎</button>
                  <button type="button" className="apagar" onClick={() => remover(p)} aria-label={`Remover ${p.nome}`} title="Remover">×</button>
                </div>
              )}
            </li>
          )
        })}
        {admin && !form && (
          <li className="patr-item">
            <button type="button" className="patr-quadrado patr-novo" onClick={() => setForm({})}>
              <span aria-hidden="true">+</span>Adicionar patrocinador
            </button>
          </li>
        )}
      </ul>

      {admin && form && <FormPatrocinador inicial={form} aoGuardar={guardado} aoCancelar={() => setForm(null)} />}
      {admin && lista.length === 0 && !form && (
        <p className="section-intro">Ainda não há patrocinadores. Use o quadrado "+" para adicionar o primeiro.</p>
      )}
    </Secao>
  )
}

function FormPatrocinador({ inicial, aoGuardar, aoCancelar }) {
  const [nome, setNome] = useState(inicial.nome || '')
  const [url, setUrl] = useState(inicial.url || '')
  const [logo, setLogo] = useState(null)
  const [previa, setPrevia] = useState(inicial.logo || '')
  const [aviso, setAviso] = useState('')
  const [aGuardar, setAGuardar] = useState(false)
  const entrada = useRef(null)

  async function escolher(e) {
    const f = e.target.files[0]
    e.target.value = ''
    if (!f) return
    try {
      // PNG mantém a transparência do logótipo; 600 px chega para um quadrado
      const b = await reduzirImagem(f, { lado: 600, tipo: 'png' })
      setLogo(b)
      setPrevia(URL.createObjectURL(b))
    } catch (erro) {
      setAviso(erro.message)
    }
  }

  async function enviar(e) {
    e.preventDefault()
    if (!nome.trim()) return setAviso('Escreva o nome do patrocinador.')
    if (!inicial.id && !logo) return setAviso('Escolha o logótipo.')
    setAGuardar(true)
    setAviso('')
    const dados = new FormData()
    dados.append('nome', nome)
    dados.append('url', url)
    if (logo) dados.append('logo', logo, 'logo.png')
    try {
      aoGuardar(await api(inicial.id ? '/patrocinadores/' + inicial.id : '/patrocinadores', {
        metodo: inicial.id ? 'PUT' : 'POST', corpo: dados, admin: true,
      }))
    } catch (erro) {
      setAviso(erro.message)
      setAGuardar(false)
    }
  }

  return (
    <form className="form pessoa-form card patr-form" onSubmit={enviar}>
      <h3>{inicial.id ? 'Editar patrocinador' : 'Novo patrocinador'}</h3>
      <button type="button" className="patr-quadrado patr-previa" onClick={() => entrada.current.click()} aria-label="Escolher logótipo">
        {previa ? <img src={previa} alt="" /> : <span><b>+</b>Logótipo</span>}
      </button>
      <input type="file" hidden accept="image/png,image/jpeg,image/webp" ref={entrada} onChange={escolher} />
      <label>Nome
        <input type="text" value={nome} onChange={(e) => setNome(e.target.value)} maxLength={200} autoFocus />
      </label>
      <label>Link do site (opcional)
        <input type="text" inputMode="url" value={url} onChange={(e) => setUrl(e.target.value)} maxLength={300} placeholder="www.empresa.co.mz" />
      </label>
      {aviso && <p className="form-status erro">{aviso}</p>}
      <div className="pessoa-form-acoes">
        <button type="submit" className="btn btn-primary" disabled={aGuardar}>{aGuardar ? 'A guardar...' : 'Guardar'}</button>
        <button type="button" className="btn btn-outline" onClick={aoCancelar} disabled={aGuardar}>Cancelar</button>
      </div>
    </form>
  )
}

export default Patrocinadores
