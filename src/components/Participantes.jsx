// Secção PARTICIPANTES: cartões com instituições e oradores.
// Cada participante tem: Nome, Instituição e Descrição (e foto opcional).
// A lista está guardada na BASE DE DADOS (tabela "participantes"), por isso é igual para todos os visitantes.
// Só o administrador (com a chave, ver rodapé) vê os botões para ADICIONAR, REMOVER e trocar a foto.
import { useEffect, useRef, useState } from 'react'
import Secao from './Secao'
import { config } from '../data/dados'
import { api } from '../utils/api'
import { useAdmin } from '../utils/admin'

// Reduz a foto para no máximo 300 px (fica leve e cabe na memória do navegador)
function reduzirFoto(ficheiro) {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(ficheiro)
    const img = new Image()
    img.onload = () => {
      const lado = 300
      const escala = Math.min(1, lado / Math.max(img.width, img.height))
      const canvas = document.createElement('canvas')
      canvas.width = Math.round(img.width * escala)
      canvas.height = Math.round(img.height * escala)
      canvas.getContext('2d').drawImage(img, 0, 0, canvas.width, canvas.height)
      URL.revokeObjectURL(url)
      resolve(canvas.toDataURL('image/jpeg', 0.85))
    }
    img.onerror = () => reject(new Error('Imagem inválida'))
    img.src = url
  })
}

// Botão redondo com a foto (ou "+ Foto"): usado nos cartões e no formulário
function BotaoFoto({ foto, nome, onClick }) {
  return (
    <button
      type="button"
      className="avatar avatar-btn"
      onClick={onClick}
      title="Clique para escolher a foto"
      aria-label={`Escolher foto de ${nome || 'participante'}`}
    >
      {foto ? (
        <img src={foto} alt={nome} />
      ) : (
        <span className="avatar-vazio">
          <span className="avatar-mais">+</span>
          <span className="avatar-texto">Foto</span>
        </span>
      )}
    </button>
  )
}

function Participantes() {
  const admin = useAdmin()
  const [lista, setLista] = useState([])
  const [aCarregar, setACarregar] = useState(true)
  const [aAdicionar, setAAdicionar] = useState(false) // formulário aberto?
  const [nome, setNome] = useState('')
  const [instituicao, setInstituicao] = useState('')
  const [descricao, setDescricao] = useState('')
  const [fotoNova, setFotoNova] = useState('')
  const [aviso, setAviso] = useState('')
  const inputs = useRef({}) // um <input type="file"> escondido por participante
  const inputNovo = useRef(null) // o do formulário

  // Ao abrir a página, lê a lista da base de dados
  useEffect(() => {
    let vivo = true
    api('/participantes')
      .then((dados) => vivo && setLista(dados))
      .catch(() => vivo && setAviso('Não foi possível carregar os participantes (servidor indisponível).'))
      .finally(() => vivo && setACarregar(false))
    return () => {
      vivo = false
    }
  }, [])

  // Mostra o erro do servidor (ou uma mensagem simples)
  const erroDe = (e) => alert(e.message || 'Não foi possível guardar a alteração.')

  // Foto escolhida para um participante que já existe
  const aoEscolher = async (id, e) => {
    const ficheiro = e.target.files[0]
    e.target.value = '' // permite escolher o mesmo ficheiro outra vez
    if (!ficheiro || !ficheiro.type.startsWith('image/')) return
    try {
      const foto = await reduzirFoto(ficheiro)
      await api(`/participantes/${id}/foto`, { metodo: 'PATCH', corpo: { foto }, admin: true })
      setLista((l) => l.map((p) => (p.id === id ? { ...p, foto } : p)))
    } catch (erro) {
      erroDe(erro)
    }
  }

  // Foto escolhida no formulário de novo participante
  const aoEscolherNova = async (e) => {
    const ficheiro = e.target.files[0]
    e.target.value = ''
    if (!ficheiro || !ficheiro.type.startsWith('image/')) return
    try {
      setFotoNova(await reduzirFoto(ficheiro))
    } catch {
      alert('Não foi possível abrir essa imagem.')
    }
  }

  const removerFoto = async (id) => {
    try {
      await api(`/participantes/${id}/foto`, { metodo: 'PATCH', corpo: { foto: '' }, admin: true })
      setLista((l) => l.map((p) => (p.id === id ? { ...p, foto: '' } : p)))
    } catch (erro) {
      erroDe(erro)
    }
  }

  const removerParticipante = async (p) => {
    if (!window.confirm(`Remover "${p.nome}" da lista de participantes?`)) return
    try {
      await api(`/participantes/${p.id}`, { metodo: 'DELETE', admin: true })
      setLista((l) => l.filter((x) => x.id !== p.id))
    } catch (erro) {
      erroDe(erro)
    }
  }

  const fecharFormulario = () => {
    setAAdicionar(false)
    setNome('')
    setInstituicao('')
    setDescricao('')
    setFotoNova('')
    setAviso('')
  }

  const adicionar = async (e) => {
    e.preventDefault()
    if (nome.trim() === '') {
      setAviso('Escreva o nome do participante.')
      return
    }
    try {
      const novo = await api('/participantes', {
        metodo: 'POST',
        corpo: { nome, instituicao, descricao, foto: fotoNova },
        admin: true,
      })
      setLista((l) => [...l, novo])
      fecharFormulario()
    } catch (erro) {
      setAviso(erro.message)
    }
  }

  const podeEditar = config.edicaoParticipantes && admin

  return (
    <Secao id="participantes" rotulo="Comunidade" titulo="Participantes" intro="Instituições e oradores confirmados." alt>
      {podeEditar && (
        <div className="pessoas-barra">
          {aAdicionar ? (
            <form className="form pessoa-form card" onSubmit={adicionar}>
              <h3>Novo participante</h3>
              <BotaoFoto foto={fotoNova} nome={nome} onClick={() => inputNovo.current.click()} />
              <input type="file" accept="image/*" hidden ref={inputNovo} onChange={aoEscolherNova} />
              <label>
                Nome
                <input type="text" value={nome} onChange={(e) => setNome(e.target.value)} autoFocus />
              </label>
              <label>
                Instituição
                <input type="text" value={instituicao} onChange={(e) => setInstituicao(e.target.value)} />
              </label>
              <label>
                Descrição
                <textarea rows="3" value={descricao} onChange={(e) => setDescricao(e.target.value)} />
              </label>
              <p className="form-status">{aviso}</p>
              <div className="pessoa-form-acoes">
                <button type="submit" className="btn btn-primary">Adicionar</button>
                <button type="button" className="btn btn-outline" onClick={fecharFormulario}>Cancelar</button>
              </div>
            </form>
          ) : (
            <button type="button" className="btn btn-primary" onClick={() => setAAdicionar(true)}>
              + Adicionar participante
            </button>
          )}
          {!aAdicionar && aviso && <p className="form-status">{aviso}</p>}
        </div>
      )}

      {!aCarregar && lista.length === 0 && (
        <p className="section-intro">Ainda não há participantes{podeEditar ? '. Use o botão acima para adicionar.' : '.'}</p>
      )}
      {!podeEditar && aviso && <p className="form-status erro">{aviso}</p>}

      <ul className="grid grid-4 people">
        {lista.map((p) => (
          <li className="card" key={p.id}>
            {podeEditar && (
              <button
                type="button"
                className="pessoa-remover"
                onClick={() => removerParticipante(p)}
                title="Remover participante"
                aria-label={`Remover ${p.nome}`}
              >
                ×
              </button>
            )}
            {podeEditar ? (
              <>
                <BotaoFoto foto={p.foto} nome={p.nome} onClick={() => inputs.current[p.id].click()} />
                <input
                  type="file"
                  accept="image/*"
                  hidden
                  ref={(el) => (inputs.current[p.id] = el)}
                  onChange={(e) => aoEscolher(p.id, e)}
                />
                {p.foto && (
                  <button type="button" className="avatar-remover" onClick={() => removerFoto(p.id)}>
                    Remover foto
                  </button>
                )}
              </>
            ) : (
              <div className="avatar">{p.foto ? <img src={p.foto} alt={p.nome} /> : p.nome.charAt(0)}</div>
            )}
            <h3>{p.nome}</h3>
            {p.instituicao && <p>{p.instituicao}</p>}
            {p.descricao && <p className="pessoa-desc">{p.descricao}</p>}
          </li>
        ))}
      </ul>
    </Secao>
  )
}

export default Participantes
