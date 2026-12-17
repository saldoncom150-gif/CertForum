// Secção CONTACTOS organizada em separadores (submenus):
// Informações · Enviar mensagem · Localização · Redes sociais
import { useState } from 'react'
import Secao from './Secao'
import Formulario from './Formulario'
import { INTIC } from '../data/dados'

// Lista dos separadores: "id" identifica, "label" é o texto do botão
const ABAS = [
  { id: 'info', label: 'Informações' },
  { id: 'mensagem', label: 'Enviar mensagem' },
  { id: 'local', label: 'Localização' },
  { id: 'redes', label: 'Redes sociais' },
]

// Ícones simples (SVG) para os cartões de informação
const icone = {
  pin: <path d="M12 21s-7-6.2-7-11a7 7 0 1 1 14 0c0 4.8-7 11-7 11Zm0-8.5a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5Z" />,
  tel: <path d="M6.6 3h3l1.4 4-2 1.3a11 11 0 0 0 5.7 5.7l1.3-2 4 1.4v3a2 2 0 0 1-2.2 2A16 16 0 0 1 4.6 5.2 2 2 0 0 1 6.6 3Z" />,
  mail: <path d="M3 6h18v12H3V6Zm0 0 9 7 9-7" />,
}

function Icone({ nome }) {
  return (
    <svg viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="currentColor"
      strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      {icone[nome]}
    </svg>
  )
}

// Logótipos simples das redes sociais
const logoRede = {
  linkedin: <span className="rede-logo" style={{ background: '#0a66c2' }}>in</span>,
  facebook: <span className="rede-logo" style={{ background: '#1877f2' }}>f</span>,
  youtube: (
    <span className="rede-logo" style={{ background: '#ff0000' }}>
      <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path d="M8 5v14l11-7z" fill="#fff" /></svg>
    </span>
  ),
}

function Contactos({ conteudo = {} }) {
  const [aba, setAba] = useState('info')
  const redes = [
    { id: 'linkedin', nome: 'LinkedIn', url: conteudo.rede_linkedin || 'https://www.linkedin.com/company/intic-instituto-nacional-de-tecnologias-de-informa%C3%A7%C3%A3o-e-comunica%C3%A7%C3%A3o/posts/?feedView=all' },
    { id: 'facebook', nome: 'Facebook', url: conteudo.rede_facebook || 'https://www.facebook.com/intic.gov.mz/' },
    { id: 'youtube', nome: 'YouTube', url: conteudo.rede_youtube || 'https://www.youtube.com/@inticmoz' },
  ]

  return (
    <Secao id="contactos" rotulo="Fale connosco" titulo="Contactos" intro="Escolha a forma de falar connosco.">
      {/* Submenu: um botão por separador */}
      <div className="gallery-tabs contact-tabs" role="tablist" aria-label="Formas de contacto">
        {ABAS.map((a) => (
          <button
            key={a.id}
            role="tab"
            aria-selected={aba === a.id}
            className={aba === a.id ? 'tab active' : 'tab'}
            onClick={() => setAba(a.id)}
          >
            {a.label}
          </button>
        ))}
      </div>

      <div className="contact-panel" key={aba} role="tabpanel">
        {aba === 'info' && (
          <div className="grid grid-3">
            <article className="card info-card">
              <Icone nome="pin" />
              <h3>Endereço</h3>
              <p>{conteudo.contacto_nome || INTIC.nome}<br />{conteudo.contacto_morada || INTIC.morada}</p>
            </article>
            <article className="card info-card">
              <Icone nome="tel" />
              <h3>Telefone</h3>
              <p><a href={'tel:' + (conteudo.contacto_telefone || INTIC.telefone).replace(/[^+0-9]/g, '')}>{conteudo.contacto_telefone || INTIC.telefone}</a></p>
            </article>
            <article className="card info-card">
              <Icone nome="mail" />
              <h3>E-mail</h3>
              <p><a href={'mailto:' + (conteudo.contacto_email || INTIC.email)}>{conteudo.contacto_email || INTIC.email}</a></p>
            </article>
          </div>
        )}

        {aba === 'mensagem' && (
          <div className="contact-narrow">
            <p className="section-intro">Preencha o formulário e abriremos o seu programa de e-mail com a mensagem pronta a enviar.</p>
            <Formulario />
          </div>
        )}

        {aba === 'local' && (
          <div className="map">
            <iframe title="Localização do INTIC em Maputo" src={conteudo.contacto_mapa || INTIC.mapaEmbed} loading="lazy"></iframe>
            <a className="btn btn-primary map-link" href={conteudo.contacto_mapa ? conteudo.contacto_mapa.replace('/maps?q=', '/maps/search/?api=1&query=') : INTIC.mapaLink} target="_blank" rel="noreferrer">
              Abrir no Google Maps
            </a>
          </div>
        )}

        {aba === 'redes' && (
          <ul className="redes">
            {redes.map((r) => {
              const conteudo = (
                <>
                  {logoRede[r.id]}
                  <span className="rede-nome">{r.nome}</span>
                  <span className={r.url ? 'rede-estado ok' : 'rede-estado'}>
                    {r.url ? 'Visitar página' : 'Indisponível de momento'}
                  </span>
                </>
              )
              return (
                <li key={r.id}>
                  {r.url ? (
                    <a className="card rede" href={r.url} target="_blank" rel="noreferrer">{conteudo}</a>
                  ) : (
                    <div className="card rede rede-off" aria-disabled="true">{conteudo}</div>
                  )}
                </li>
              )
            })}
          </ul>
        )}
      </div>
    </Secao>
  )
}

export default Contactos