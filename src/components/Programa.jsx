// PROGRAMA: documento em tabela (Horas | Actividade | Intervenientes) com o logótipo do INTIC.
// NÃO aparece ao fazer scroll na página: abre numa janela por cima do site
// quando se clica em "Programa" no menu (ou no botão "Ver programa").
// O conteúdo está na BASE DE DADOS. A administração edita-o aqui mesmo (botão "Editar programa"),
// sem mexer no código. Há botões para IMPRIMIR e para descarregar em PDF.
import { useEffect, useState } from 'react'
import { createPortal } from 'react-dom'
import { usePrograma, paraMostrar, guardarPrograma, colunas, logo, ficheiroPdf } from '../utils/programa'
import { useJanela } from '../utils/janela'
import { useAdmin } from '../utils/admin'

let contador = 0
const chave = () => ++contador

function Programa() {
  const [aberto, fechar] = useJanela('programa')
  if (!aberto) return null
  return createPortal(<Janela fechar={fechar} />, document.body)
}

function Janela({ fechar }) {
  const admin = useAdmin()
  const { evento, linhas } = usePrograma()
  const [aGerar, setAGerar] = useState(false)
  const [rascunho, setRascunho] = useState(null) // null = a ver; objecto = a editar
  const [aGuardar, setAGuardar] = useState(false)
  const [aviso, setAviso] = useState('')

  const [colHoras, colActividade, colInterv] = colunas
  const itens = paraMostrar(linhas)
  const aEditar = rascunho !== null && admin

  // Esc fecha a janela (menos quando se está a editar, para não perder o trabalho)
  useEffect(() => {
    if (aEditar) return
    const aoTeclar = (e) => e.key === 'Escape' && fechar()
    window.addEventListener('keydown', aoTeclar)
    return () => window.removeEventListener('keydown', aoTeclar)
  }, [aEditar, fechar])

  async function descarregar() {
    setAGerar(true)
    try {
      // o gerador de PDF só é carregado quando é preciso (o site abre mais depressa)
      const { descarregarPdfPrograma } = await import('../utils/pdfPrograma')
      await descarregarPdfPrograma({ ...evento, logo, colunas, ficheiroPdf }, itens)
    } catch {
      alert('Não foi possível gerar o PDF. Tente novamente.')
    }
    setAGerar(false)
  }

  // ---------- Edição (só administração) ----------
  function editar() {
    setAviso('')
    setRascunho({
      evento: { titulo: '', local: '', data: '', intro: '', ...evento },
      linhas: linhas.map((l) => ({ ...l, _k: chave() })),
    })
  }
  const mudarEvento = (campo, valor) => setRascunho((r) => ({ ...r, evento: { ...r.evento, [campo]: valor } }))
  const mudarLinha = (k, campo, valor) =>
    setRascunho((r) => ({ ...r, linhas: r.linhas.map((l) => (l._k === k ? { ...l, [campo]: valor } : l)) }))
  const acrescentar = (tipo) =>
    setRascunho((r) => ({
      ...r,
      linhas: [...r.linhas, { _k: chave(), tipo, hora: '', actividade: '', intervenientes: '' }],
    }))
  const remover = (k) => setRascunho((r) => ({ ...r, linhas: r.linhas.filter((l) => l._k !== k) }))
  const mover = (k, d) =>
    setRascunho((r) => {
      const i = r.linhas.findIndex((l) => l._k === k)
      const j = i + d
      if (i < 0 || j < 0 || j >= r.linhas.length) return r
      const nova = [...r.linhas]
      ;[nova[i], nova[j]] = [nova[j], nova[i]]
      return { ...r, linhas: nova }
    })

  async function guardar() {
    setAGuardar(true)
    setAviso('')
    try {
      await guardarPrograma({
        evento: rascunho.evento,
        linhas: rascunho.linhas.map(({ tipo, hora, actividade, intervenientes }) => ({ tipo, hora, actividade, intervenientes })),
      })
      setRascunho(null)
    } catch (erro) {
      setAviso(erro.message)
    }
    setAGuardar(false)
  }

  function cancelar() {
    if (window.confirm('Descartar as alterações feitas ao programa?')) setRascunho(null)
  }

  return (
    <div className="prog-overlay imprimivel" onClick={aEditar ? undefined : fechar}>
      <div className="prog-modal" role="dialog" aria-modal="true" aria-label="Programa" onClick={(e) => e.stopPropagation()}>
        {/* Barra fixa no topo da janela (não é impressa) */}
        <div className="prog-barra">
          <div>
            <h2>{aEditar ? 'Editar programa' : 'Programa'}</h2>
            {!aEditar && evento.intro && <p>{evento.intro}</p>}
          </div>
          <div className="prog-barra-botoes">
            {aEditar ? (
              <>
                <button type="button" className="btn btn-primary" onClick={guardar} disabled={aGuardar}>
                  {aGuardar ? 'A guardar...' : 'Guardar'}
                </button>
                <button type="button" className="btn btn-outline" onClick={cancelar} disabled={aGuardar}>Cancelar</button>
              </>
            ) : (
              <>
                {admin && (
                  <button type="button" className="btn btn-outline" onClick={editar}>✎ Editar programa</button>
                )}
                <button type="button" className="btn btn-outline" onClick={() => window.print()}>🖨 Imprimir</button>
                <button type="button" className="btn btn-primary" onClick={descarregar} disabled={aGerar}>
                  {aGerar ? 'A gerar PDF...' : 'Descarregar PDF'}
                </button>
              </>
            )}
            {!aEditar && (
              <button type="button" className="prog-fechar" onClick={fechar} aria-label="Fechar programa" autoFocus>×</button>
            )}
          </div>
        </div>

        <div className="prog-doc">
          {/* Faixa escura com o logótipo (o logótipo já traz o nome da instituição) */}
          <div className="prog-faixa">
            <img className="prog-logo" src={logo} alt="INTIC" />
          </div>

          {aEditar ? (
            <Editor rascunho={rascunho} aviso={aviso} mudarEvento={mudarEvento} mudarLinha={mudarLinha}
              acrescentar={acrescentar} remover={remover} mover={mover} />
          ) : (
            <div className="prog-corpo">
              <h3 className="prog-titulo">{evento.titulo}</h3>
              <p className="prog-local">{[evento.local, evento.data].filter(Boolean).join(', ')}</p>

              <table className="prog-tabela">
                <thead>
                  <tr><th>{colHoras}</th><th>{colActividade}</th><th>{colInterv}</th></tr>
                </thead>
                <tbody>
                  {itens.length === 0 && (
                    <tr><td colSpan={3} className="prog-vazio">O programa ainda não foi publicado.</td></tr>
                  )}
                  {itens.map((item, i) =>
                    item.dia ? (
                      <tr className="prog-dia" key={i}><td colSpan={3}>{item.dia}</td></tr>
                    ) : (
                      <tr key={i}>
                        <td className="prog-hora" data-label={colHoras}>{item.hora}</td>
                        <td data-label={colActividade}>
                          {item.actividade}
                          {item.detalhes.length > 0 && (
                            <ul className="prog-detalhes">{item.detalhes.map((d, j) => <li key={j}>{d}</li>)}</ul>
                          )}
                        </td>
                        <td data-label={colInterv}>
                          {item.intervenientes.map((nome, j) => <p key={j}>{nome}</p>)}
                        </td>
                      </tr>
                    ),
                  )}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

// Editor do programa: cabeçalho + uma linha por actividade
function Editor({ rascunho, aviso, mudarEvento, mudarLinha, acrescentar, remover, mover }) {
  const { evento, linhas } = rascunho
  const [colHoras, colActividade, colInterv] = colunas
  return (
    <div className="prog-corpo prog-editor form">
      <div className="prog-ed-cab">
        <label>Título do programa
          <input type="text" value={evento.titulo} onChange={(e) => mudarEvento('titulo', e.target.value)} maxLength={300} />
        </label>
        <label>Local
          <input type="text" value={evento.local} onChange={(e) => mudarEvento('local', e.target.value)} maxLength={200} />
        </label>
        <label>Data
          <input type="text" value={evento.data} onChange={(e) => mudarEvento('data', e.target.value)} maxLength={200}
            placeholder="ex.: 5 e 6 de Dezembro de 2026" />
        </label>
        <label>Nota por baixo de "Programa" (opcional, não é impressa)
          <input type="text" value={evento.intro} onChange={(e) => mudarEvento('intro', e.target.value)} maxLength={500} />
        </label>
      </div>

      <div className="prog-ed-legenda" aria-hidden="true">
        <span>{colHoras}</span><span>{colActividade}</span><span>{colInterv}</span><span />
      </div>

      <ol className="prog-ed-lista">
        {linhas.map((l, i) => (
          <li key={l._k} className={l.tipo === 'dia' ? 'prog-ed-linha dia' : 'prog-ed-linha'}>
            {l.tipo === 'dia' ? (
              <label className="prog-ed-dia">
                <span>Faixa de dia</span>
                <input type="text" value={l.actividade} placeholder="ex.: Dia 1 – 5 de Dezembro"
                  onChange={(e) => mudarLinha(l._k, 'actividade', e.target.value)} maxLength={300} />
              </label>
            ) : (
              <>
                <label>
                  <span>{colHoras}</span>
                  <input type="text" value={l.hora} placeholder="09:00 – 09:30"
                    onChange={(e) => mudarLinha(l._k, 'hora', e.target.value)} maxLength={100} />
                </label>
                <label>
                  <span>{colActividade}</span>
                  <textarea rows="2" value={l.actividade} placeholder="Actividade (linhas seguintes aparecem como pontos)"
                    onChange={(e) => mudarLinha(l._k, 'actividade', e.target.value)} maxLength={1500} />
                </label>
                <label>
                  <span>{colInterv}</span>
                  <textarea rows="2" value={l.intervenientes} placeholder="Um nome por linha"
                    onChange={(e) => mudarLinha(l._k, 'intervenientes', e.target.value)} maxLength={1500} />
                </label>
              </>
            )}
            <div className="prog-ed-acoes">
              <button type="button" onClick={() => mover(l._k, -1)} disabled={i === 0} aria-label="Subir" title="Subir">↑</button>
              <button type="button" onClick={() => mover(l._k, 1)} disabled={i === linhas.length - 1} aria-label="Descer" title="Descer">↓</button>
              <button type="button" className="apagar" onClick={() => remover(l._k)} aria-label="Remover linha" title="Remover">✕</button>
            </div>
          </li>
        ))}
      </ol>

      <div className="prog-ed-add">
        <button type="button" className="btn btn-outline" onClick={() => acrescentar('linha')}>+ Adicionar linha</button>
        <button type="button" className="btn btn-outline" onClick={() => acrescentar('dia')}>+ Adicionar faixa de dia</button>
      </div>
      {aviso && <p className="form-status erro">{aviso}</p>}
    </div>
  )
}

export default Programa
