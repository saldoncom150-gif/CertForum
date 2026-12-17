// Janela para escrever a chave de administração (substitui o window.prompt).
// Mesmo estilo da janela do Programa: faixa escura com o logótipo do INTIC e corpo branco.
// Sem animações. Mostra o estado com cores e texto: erro (vermelho) e acesso concedido (verde).
// Fecha com ×, Esc ou clicando fora. "validar(chave)" deve lançar erro se a chave estiver errada.
import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'

function JanelaAdmin({ validar, aoFechar, aoEntrar }) {
  const [chave, setChave] = useState('')
  const [ver, setVer] = useState(false)
  const [estado, setEstado] = useState('espera') // espera | verificar | erro | ok
  const [erro, setErro] = useState('')
  const [maiusc, setMaiusc] = useState(false)
  const campo = useRef(null)
  const ocupado = estado === 'verificar' || estado === 'ok'

  // foco automático + página de fundo parada enquanto a janela está aberta
  useEffect(() => {
    campo.current?.focus()
    const antes = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => { document.body.style.overflow = antes }
  }, [])

  // Esc fecha
  useEffect(() => {
    const tecla = (e) => { if (e.key === 'Escape' && !ocupado) aoFechar() }
    window.addEventListener('keydown', tecla)
    return () => window.removeEventListener('keydown', tecla)
  }, [ocupado, aoFechar])

  async function enviar(e) {
    e.preventDefault()
    if (!chave || ocupado) return
    setEstado('verificar')
    setErro('')
    try {
      await validar(chave)
      setEstado('ok')
      setTimeout(aoEntrar, 800) // tempo para ler "Acesso concedido"
    } catch (err) {
      setErro(err.message || 'Chave incorrecta.')
      setEstado('erro')
      setChave('')
      campo.current?.focus()
    }
  }

  // createPortal: a janela fica fora do rodapé e não herda as cores dele
  return createPortal(
    <div
      className="adm-fundo"
      onMouseDown={(e) => { if (e.target === e.currentTarget && !ocupado) aoFechar() }}
      role="presentation"
    >
      <div className={'adm-janela estado-' + estado} role="dialog" aria-modal="true" aria-labelledby="adm-titulo">
        {/* Faixa escura com o logótipo (o logótipo tem texto branco) */}
        <div className="adm-faixa">
          <img src="/img/logo-intic.png" alt="INTIC" className="adm-logo" />
          <button type="button" className="adm-x" onClick={aoFechar} disabled={ocupado} aria-label="Fechar">×</button>
        </div>

        <div className="adm-corpo">
          <span className="section-rotulo">Área reservada</span>

          <div className="adm-cabeca">
            <span className="adm-icone" aria-hidden="true">
              {estado === 'ok' ? (
                <svg viewBox="0 0 24 24"><rect x="4" y="11" width="16" height="10" rx="2.5" /><path d="M8 11V7a4 4 0 0 1 7.5-2" /></svg>
              ) : (
                <svg viewBox="0 0 24 24"><rect x="4" y="11" width="16" height="10" rx="2.5" /><path d="M8 11V7a4 4 0 0 1 8 0v4" /></svg>
              )}
            </span>
            <div>
              <h3 id="adm-titulo">{estado === 'ok' ? 'Acesso concedido' : 'Administração'}</h3>
              <p className="adm-texto">
                {estado === 'ok'
                  ? 'A abrir as ferramentas de gestão…'
                  : 'Escreva a chave para adicionar, editar ou remover conteúdos do site.'}
              </p>
            </div>
          </div>

          <form onSubmit={enviar} autoComplete="off">
            <label className="adm-campo" htmlFor="adm-chave">Chave de administração</label>
            <div className="adm-entrada">
              <input
                id="adm-chave"
                ref={campo}
                type={ver ? 'text' : 'password'}
                value={chave}
                onChange={(e) => { setChave(e.target.value); if (estado === 'erro') setEstado('espera') }}
                onKeyUp={(e) => setMaiusc(e.getModifierState?.('CapsLock') ?? false)}
                disabled={ocupado}
                spellCheck={false}
                autoCapitalize="off"
                autoCorrect="off"
                aria-describedby="adm-msg"
                aria-invalid={estado === 'erro'}
              />
              <button
                type="button"
                className="adm-olho"
                onClick={() => setVer((v) => !v)}
                aria-label={ver ? 'Esconder a chave' : 'Mostrar a chave'}
                aria-pressed={ver}
                disabled={ocupado}
              >
                {ver ? (
                  <svg viewBox="0 0 24 24"><path d="M3 3l18 18M10.6 6.2A10.7 10.7 0 0 1 12 6c5 0 9 4 10 6-.5 1-1.6 2.4-3.2 3.6M6.5 7.6C4.3 9 2.9 10.9 2 12c1 2 5 6 10 6 1.6 0 3-.4 4.3-1M9.9 9.9a3 3 0 0 0 4.2 4.2" /></svg>
                ) : (
                  <svg viewBox="0 0 24 24"><path d="M2 12c1-2 5-6 10-6s9 4 10 6c-1 2-5 6-10 6S3 14 2 12z" /><circle cx="12" cy="12" r="3" /></svg>
                )}
              </button>
            </div>

            <div id="adm-msg" className="adm-msg" role="status" aria-live="polite">
              {estado === 'erro' && <span className="adm-erro">{erro}</span>}
              {estado !== 'erro' && maiusc && <span className="adm-aviso">O Caps Lock está ligado.</span>}
            </div>

            <button type="submit" className="btn btn-primary adm-entrar" disabled={!chave || ocupado}>
              {estado === 'verificar' ? 'A verificar…' : estado === 'ok' ? 'Entrou' : 'Entrar'}
            </button>
          </form>

          <p className="adm-dica">Esc para fechar. A chave só fica guardada neste separador.</p>
        </div>
      </div>
    </div>,
    document.body
  )
}

export default JanelaAdmin
