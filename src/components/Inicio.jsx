// Secção INÍCIO: apresenta o CertForum.
import { useEffect, useState } from 'react'
import { sobre } from '../data/dados'
import { usePrograma } from '../utils/programa'

// Fotos de fundo do hero (ficheiros em public/img/hero). Para trocar/adicionar, edite esta lista.
const FOTOS_HERO = [
  '/img/hero/hero1.jpg',
  '/img/hero/hero2.jpg',
  '/img/hero/hero3.jpg',
]
const INTERVALO_MS = 6000 // 6 segundos por foto

// Ícones (SVG) dos três cartões e das etiquetas do hero
const Svg = ({ children }) => (
  <svg viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="currentColor"
    strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    {children}
  </svg>
)
const ICONES_SOBRE = [
  <Svg key="a"><path d="M4 21V8l8-5 8 5v13M9 21v-6h6v6M8 11h.01M12 11h.01M16 11h.01" /></Svg>,
  <Svg key="b"><path d="M12 3l8 3v6c0 4.5-3.2 8-8 9-4.8-1-8-4.5-8-9V6l8-3Zm-3 9 2 2 4-4" /></Svg>,
  <Svg key="c"><path d="M16 20v-1.5a3.5 3.5 0 0 0-3.5-3.5h-5A3.5 3.5 0 0 0 4 18.500V20M10 12a3.500 3.500 0 1 0 0-7 3.500 3.500 0 0 0 0 7Zm11 8v-1.500a3.500 3.500 0 0 0-2.500-3.300M16 5.200a3.500 3.500 0 0 1 0 6.600" /></Svg>,
]

function Inicio({ conteudo = {} }) {
  const { evento } = usePrograma() // local e data vêm da base de dados (editáveis no Programa)
  const [atual, setAtual] = useState(0)

  // Troca de foto 6 segundos depois de a anterior aparecer (recomeça sempre que a foto muda)
  useEffect(() => {
    const id = setTimeout(() => setAtual((i) => (i + 1) % FOTOS_HERO.length), INTERVALO_MS)
    return () => clearTimeout(id)
  }, [atual])

  return (
    <>
      <section id="inicio" className="hero">
        {/* Fotos de fundo (por trás do texto) + película com a cor do site */}
        <div className="hero-bg" aria-hidden="true">
          {FOTOS_HERO.map((src, i) => (
            <div
              key={src}
              className={`hero-slide${i === atual ? ' ativo' : ''}`}
              style={{ backgroundImage: `url(${src})` }}
            />
          ))}
        </div>
        <div className="container hero-conteudo">
          <p className="eyebrow">{conteudo.hero_etiqueta || "INTIC · NCSIRT Moçambique"}</p>
          <h1>{conteudo.hero_titulo || "CertForum"}</h1>
          <p className="lead">
            {conteudo.hero_texto || 'Um espaço de encontro para profissionais, instituições e especialistas que trabalham na resposta a incidentes e na segurança da informação em Moçambique.'}
          </p>
          <div className="hero-actions">
            <a href="#programa" className="btn btn-primary">{conteudo.hero_botao_primario || "Ver programa"}</a>
            <a href="#contactos" className="btn btn-ghost">{conteudo.hero_botao_secundario || "Contactar"}</a>
          </div>
          <ul className="hero-chips">
            <li>
              <Svg><path d="M12 21s-7-6.200-7-11a7 7 0 1 1 14 0c0 4.800-7 11-7 11Zm0-8.500a2.500 2.500 0 1 0 0-5 2.500 2.500 0 0 0 0 5Z" /></Svg>
              {evento.local}
            </li>
            <li>
              <Svg><path d="M7 3v3m10-3v3M4 9h16M5 5h14a1 1 0 0 1 1 1v13a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1Z" /></Svg>
              {evento.data}
            </li>
          </ul>
        </div>

        {/* Indicadores: a barra enche durante os 6 segundos de cada foto */}
        <div className="container hero-dots-faixa">
          <div className="hero-dots" role="group" aria-label="Fotos do fórum">
            {FOTOS_HERO.map((src, i) => (
              <button
                key={src}
                type="button"
                className={i === atual ? 'hero-dot ativo' : 'hero-dot'}
                style={{ '--dur': INTERVALO_MS + 'ms' }}
                aria-label={`Mostrar foto ${i + 1}`}
                aria-current={i === atual}
                onClick={() => setAtual(i)}
              />
            ))}
          </div>
        </div>
      </section>

      {/* Três cartões: quem organiza, o que é e para quem */}
      <section className="about">
        <div className="container grid grid-3">
          {sobre.map((item, i) => (
            <article className="card about-card" key={item.titulo}>
              <span className="icone-caixa">{ICONES_SOBRE[i]}</span>
              <h3>{conteudo[`sobre_${i + 1}_titulo`] || item.titulo}</h3>
              <p>{conteudo[`sobre_${i + 1}_texto`] || item.texto}</p>
            </article>
          ))}
        </div>
      </section>
    </>
  )
}

export default Inicio
