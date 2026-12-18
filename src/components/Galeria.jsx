// Secção GALERIA: dois separadores (submenus), "Fotos" e "Vídeos".
// As fotos e vídeos estão guardados na BASE DE DADOS (tabela "midia"; os ficheiros ficam em server/uploads),
// por isso são iguais para todos os visitantes. Só o administrador (chave no rodapé) vê os botões
// para ADICIONAR e REMOVER. Clicar numa foto abre-a em ecrã grande, com botão para descarregar.
import { useState, useEffect, useRef } from 'react'
import Secao from './Secao'
import { config } from '../data/dados'
import { upload } from '@vercel/blob/client'
import { api, lerChave } from '../utils/api'
import { useAdmin } from '../utils/admin'

function Galeria() {
  // useState guarda qual separador está aberto: 'fotos' ou 'videos'
  const [aba, setAba] = useState('fotos')
  // Índice da foto aberta em ecrã grande (null = nenhuma)
  const [aberta, setAberta] = useState(null)
  const [itens, setItens] = useState([]) // tudo o que está na base de dados
  const [aCarregar, setACarregar] = useState(true)
  const [aEnviar, setAEnviar] = useState(false)
  const [aviso, setAviso] = useState('')
  const entrada = useRef(null) // <input type="file"> escondido
  const admin = useAdmin()

  const podeEditar = config.edicaoGaleria && admin

  // Ao abrir a página, lê a galeria da base de dados
  useEffect(() => {
    let vivo = true
    api('/midia')
      .then((dados) => vivo && setItens(dados))
      .catch(() => vivo && setAviso('Não foi possível carregar a galeria (servidor indisponível).'))
      .finally(() => vivo && setACarregar(false))
    return () => {
      vivo = false
    }
  }, [])

  const paraCartao = (m) => ({ chave: m.id, id: m.id, src: m.url, capa: m.capa, nome: m.nome })
  const fotos = itens.filter((m) => m.tipo === 'foto').map(paraCartao)
  const listaVideos = itens.filter((m) => m.tipo === 'video').map(paraCartao)

  const fechar = () => setAberta(null)
  const anterior = () => setAberta((i) => (i - 1 + fotos.length) % fotos.length)
  const seguinte = () => setAberta((i) => (i + 1) % fotos.length)

  // Teclado: Esc fecha, setas mudam de foto
  useEffect(() => {
    if (aberta === null) return
    const aoTeclar = (e) => {
      if (e.key === 'Escape') fechar()
      if (e.key === 'ArrowLeft') anterior()
      if (e.key === 'ArrowRight') seguinte()
    }
    window.addEventListener('keydown', aoTeclar)
    return () => window.removeEventListener('keydown', aoTeclar)
  })

  // Ficheiros escolhidos no computador: envia cada um para o servidor
  async function aoEscolher(e) {
    const tipo = aba === 'fotos' ? 'foto' : 'video'
    const prefixo = tipo === 'foto' ? 'image/' : 'video/'
    const ficheiros = [...e.target.files].filter((f) => f.type.startsWith(prefixo))
    e.target.value = '' // permite escolher o mesmo ficheiro outra vez
    if (ficheiros.length === 0) {
      setAviso(tipo === 'foto' ? 'Escolha ficheiros de imagem.' : 'Escolha ficheiros de vídeo.')
      return
    }
    setAviso('')
    setAEnviar(true)
    for (const f of ficheiros) {
      try {
        // Envio directo para o Vercel Blob (aguenta vídeos grandes) e depois registo na base de dados
        const blob = await upload('midia/' + f.name, f, {
          access: 'public',
          handleUploadUrl: '/api/midia/upload',
          clientPayload: lerChave(),
          multipart: f.size > 20 * 1024 * 1024,
        })
        const novo = await api('/midia', {
          metodo: 'POST', admin: true,
          corpo: { url: blob.url, nome: f.name, mime: f.type },
        })
        setItens((l) => [...l, novo])
      } catch (erro) {
        setAviso(`"${f.name}": ${erro.message}`)
      }
    }
    setAEnviar(false)
  }

  // Remove da base de dados (e apaga o ficheiro, se foi enviado pelo site)
  async function remover(item) {
    if (!window.confirm(`Remover "${item.nome}" da galeria?`)) return
    try {
      await api(`/midia/${item.id}`, { metodo: 'DELETE', admin: true })
      setItens((l) => l.filter((m) => m.id !== item.id))
    } catch (erro) {
      setAviso(erro.message)
    }
  }

  const foto = aberta !== null ? fotos[aberta] : null
  const botaoRemover = (item) =>
    podeEditar && (
      <button type="button" className="gallery-remover" onClick={() => remover(item)}
        title="Remover" aria-label={`Remover ${item.nome}`}>
        ×
      </button>
    )

  return (
    <Secao id="galeria" rotulo="Momentos" titulo="Galeria">
      {/* Submenu: dois botões que alternam entre fotos e vídeos */}
      <div className="gallery-tabs" role="tablist" aria-label="Tipo de conteúdo">
        <button
          role="tab"
          aria-selected={aba === 'fotos'}
          className={aba === 'fotos' ? 'tab active' : 'tab'}
          onClick={() => setAba('fotos')}
        >
          Fotos
        </button>
        <button
          role="tab"
          aria-selected={aba === 'videos'}
          className={aba === 'videos' ? 'tab active' : 'tab'}
          onClick={() => setAba('videos')}
        >
          Vídeos
        </button>
      </div>

      {podeEditar && (
        <div className="gallery-barra">
          <button type="button" className="btn btn-primary" onClick={() => entrada.current.click()} disabled={aEnviar}>
            {aEnviar ? 'A enviar...' : aba === 'fotos' ? '+ Adicionar fotos' : '+ Adicionar vídeos'}
          </button>
          <input
            type="file"
            hidden
            multiple
            ref={entrada}
            accept={aba === 'fotos' ? 'image/*' : 'video/*'}
            onChange={aoEscolher}
          />
          {aviso && <p className="form-status">{aviso}</p>}
        </div>
      )}

      {!podeEditar && aviso && <p className="form-status erro">{aviso}</p>}

      {aba === 'fotos' ? (
        <>
          {!aCarregar && fotos.length === 0 && <p className="section-intro">Ainda não há fotos.</p>}
          <div className="gallery">
            {fotos.map((f, i) => (
              <figure key={f.chave}>
                <button
                  type="button"
                  className="gallery-thumb"
                  onClick={() => setAberta(i)}
                  aria-label={`Ampliar: ${f.nome}`}
                >
                  <img src={f.src} alt={f.nome} loading="lazy" />
                </button>
                {botaoRemover(f)}
              </figure>
            ))}
          </div>
        </>
      ) : (
        <>
          {!aCarregar && listaVideos.length === 0 && <p className="section-intro">Ainda não há vídeos.</p>}
          <div className="gallery gallery-videos">
            {listaVideos.map((v) => (
              <figure key={v.chave}>
                <video controls preload="metadata" src={v.src} poster={v.capa || undefined}>
                  O seu navegador não suporta vídeo.
                </video>
                <figcaption>{v.nome}</figcaption>
                {botaoRemover(v)}
              </figure>
            ))}
          </div>
        </>
      )}

      {/* Foto ampliada (lightbox) */}
      {foto && (
        <div className="lightbox" role="dialog" aria-modal="true" onClick={fechar}>
          <div className="lightbox-bar" onClick={(e) => e.stopPropagation()}>
            <a className="lb-btn" href={foto.src} download={foto.nome}>
              ⬇ Descarregar
            </a>
            <button type="button" className="lb-btn" onClick={fechar}>
              ✕ Fechar
            </button>
          </div>

          {fotos.length > 1 && (
            <button
              type="button"
              className="lb-nav lb-prev"
              aria-label="Foto anterior"
              onClick={(e) => { e.stopPropagation(); anterior() }}
            >
              ‹
            </button>
          )}

          <img
            className="lightbox-img"
            src={foto.src}
            alt={foto.nome}
            onClick={(e) => e.stopPropagation()}
          />

          {fotos.length > 1 && (
            <button
              type="button"
              className="lb-nav lb-next"
              aria-label="Próxima foto"
              onClick={(e) => { e.stopPropagation(); seguinte() }}
            >
              ›
            </button>
          )}
        </div>
      )}
    </Secao>
  )
}

export default Galeria
