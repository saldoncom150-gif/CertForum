// Cabeçalho com o logótipo e o menu de navegação.
// O link da secção que está no ecrã fica destacado.
import { useEffect, useState } from 'react'
import { menu as menuInicial } from '../data/dados'
import { api } from '../utils/api'

function Header() {
  // useState guarda se o menu do telemóvel está aberto (true) ou fechado (false)
  const [aberto, setAberto] = useState(false)
  const [ativo, setAtivo] = useState('inicio')
  const [rolou, setRolou] = useState(false)
  const [menu, setMenu] = useState(menuInicial)

  useEffect(() => {
    const actualizar = () => api('/site/menu').then(items => {
      if (Array.isArray(items)) setMenu(items.map((x, i) => ({ id: String(x.url || '').startsWith('#') ? x.url.slice(1) : `link-${x.id || i}`, label: x.rotulo, url: x.url })))
    }).catch(() => {})
    actualizar()
    window.addEventListener('certforum-site-content', actualizar)
    return () => window.removeEventListener('certforum-site-content', actualizar)
  }, [])

  // Sombra mais forte quando a página já saiu do topo
  useEffect(() => {
    const aoRolar = () => setRolou(window.scrollY > 8)
    aoRolar()
    window.addEventListener('scroll', aoRolar, { passive: true })
    return () => window.removeEventListener('scroll', aoRolar)
  }, [])

  // Descobre qual secção está a meio do ecrã para destacar o link certo
  useEffect(() => {
    const secoes = menu.map((m) => document.getElementById(m.id)).filter(Boolean)
    if (!('IntersectionObserver' in window) || secoes.length === 0) return
    const obs = new IntersectionObserver(
      (entradas) => {
        entradas.forEach((e) => {
          if (e.isIntersecting) setAtivo(e.target.id)
        })
      },
      { rootMargin: '-45% 0px -50% 0px' },
    )
    secoes.forEach((s) => obs.observe(s))
    return () => obs.disconnect()
  }, [menu])

  return (
    <header className={rolou ? 'site-header rolou' : 'site-header'}>
      <div className="container header-inner">
        {/* Logótipo do INTIC (public/img/logo-intic.png) + nome do fórum */}
        <a href="#inicio" className="logo">
          <img
            className="logo-img"
            src="/img/logo-intic.png"
            alt="INTIC - Instituto Nacional de Tecnologias de Informação e Comunicação"
          />
          <span className="logo-texto">Cert<span>Forum</span></span>
        </a>

        {/* Botão "hambúrguer": só aparece em ecrãs pequenos (ver CSS) */}
        <button
          className={aberto ? 'nav-toggle aberto' : 'nav-toggle'}
          aria-label={aberto ? 'Fechar menu' : 'Abrir menu'}
          aria-expanded={aberto}
          onClick={() => setAberto(!aberto)}
        >
          <span></span><span></span><span></span>
        </button>

        {/* A classe "open" só é adicionada quando o menu está aberto */}
        <nav className={aberto ? 'nav open' : 'nav'}>
          <ul>
            {/* map() cria um <li> para cada item da lista "menu" */}
            {menu.map((item) => (
              <li key={item.id}>
                <a
                  href={item.url || ('#' + item.id)}
                  className={ativo === item.id ? 'ativo' : ''}
                  target={item.url?.startsWith('https://') ? '_blank' : undefined}
                  rel={item.url?.startsWith('https://') ? 'noopener noreferrer' : undefined}
                  onClick={() => setAberto(false)}
                >
                  {item.label}
                </a>
              </li>
            ))}
          </ul>
        </nav>
      </div>
    </header>
  )
}

export default Header
