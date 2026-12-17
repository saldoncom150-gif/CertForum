// Secção CALLS: Oradores e Participante.
// Cada call é um cartão com resumo; o formulário de cadastro abre numa janela (botão do cartão).
// Os textos estão em "calls" e "passosCalls" no src/data/dados.js.
// O campo "formulario" escolhe o formulário: 'orador' ou 'participante'.
import { useEffect, useState } from 'react'
import Secao from './Secao'
import CadastroOrador from './CadastroOrador'
import CadastroParticipante from './CadastroParticipante'
import { calls, passosCalls } from '../data/dados'

// Ícone de cada call (microfone para orador, pessoa com visto para participante)
const ICONES = {
  orador: (
    <path d="M12 15a3.500 3.500 0 0 0 3.500-3.500v-6a3.500 3.500 0 0 0-7 0v6A3.500 3.500 0 0 0 12 15Zm-7-3.500a7 7 0 0 0 14 0M12 18.500V22m-3.500 0h7" />
  ),
  participante: (
    <path d="M15 20v-1.500a3.500 3.500 0 0 0-3.500-3.500h-4A3.500 3.500 0 0 0 4 18.500V20m5.500-8a3.500 3.500 0 1 0 0-7 3.500 3.500 0 0 0 0 7Zm5.500 2.500 2 2 4-4" />
  ),
}

function Icone({ nome, tamanho = 28 }) {
  return (
    <svg viewBox="0 0 24 24" width={tamanho} height={tamanho} fill="none" stroke="currentColor"
      strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      {ICONES[nome]}
    </svg>
  )
}

function Calls() {
  // id da call cujo formulário está aberto (null = nenhum)
  const [aberta, setAberta] = useState(null)
  const call = calls.find((c) => c.id === aberta)

  // Com a janela aberta: Esc fecha e a página de fundo não faz scroll
  useEffect(() => {
    if (!aberta) return
    const antes = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    const aoTeclar = (e) => {
      if (e.key === 'Escape') setAberta(null)
    }
    window.addEventListener('keydown', aoTeclar)
    return () => {
      document.body.style.overflow = antes
      window.removeEventListener('keydown', aoTeclar)
    }
  }, [aberta])

  return (
    <Secao
      id="calls"
      rotulo="Participe"
      titulo="Calls"
      intro="Oportunidades abertas para participar."
      alt
    >
      <div className="calls-grid">
        {calls.map((c, i) => (
          <article className="call-card" key={c.id}>
            <div className="call-topo">
              <span className="call-icone"><Icone nome={c.formulario} /></span>
              <span className="call-num">0{i + 1}</span>
            </div>

            <span className="call-estado"><i aria-hidden="true"></i>{c.estado}</span>
            <h3>{c.titulo}</h3>
            <p className="call-texto">{c.texto}</p>

            {c.pontos && (
              <ul className="call-pontos">
                {c.pontos.map((p) => <li key={p}>{p}</li>)}
              </ul>
            )}

            <div className="call-rodape">
              <span className="call-prazo">
                <small>Prazo</small>
                <strong>{c.prazo}</strong>
              </span>
              {c.formulario && (
                <button type="button" className="btn btn-primary" onClick={() => setAberta(c.id)}>
                  {c.botao || 'Cadastrar'}
                  <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor"
                    strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                    <path d="M5 12h14m-6-6 6 6-6 6" />
                  </svg>
                </button>
              )}
            </div>
          </article>
        ))}
      </div>

      {/* Como funciona: 3 passos */}
      <ol className="call-passos">
        {passosCalls.map((p, i) => (
          <li key={p.titulo}>
            <span className="passo-num">{i + 1}</span>
            <div>
              <strong>{p.titulo}</strong>
              <span>{p.texto}</span>
            </div>
          </li>
        ))}
      </ol>

      {/* Janela com o formulário */}
      {call && (
        <div className="modal-fundo" onClick={() => setAberta(null)}>
          <div
            className="modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="modal-titulo"
            onClick={(e) => e.stopPropagation()}
          >
            <header className="modal-topo">
              <span className="call-icone"><Icone nome={call.formulario} /></span>
              <div>
                <span className="modal-sub">Call · {call.estado}</span>
                <h3 id="modal-titulo">{call.titulo}</h3>
              </div>
              <button type="button" className="modal-fechar" aria-label="Fechar" onClick={() => setAberta(null)}>
                ×
              </button>
            </header>
            <div className="modal-corpo">
              {call.formulario === 'orador' && <CadastroOrador />}
              {call.formulario === 'participante' && <CadastroParticipante />}
            </div>
          </div>
        </div>
      )}
    </Secao>
  )
}

export default Calls
