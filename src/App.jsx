// Componente principal: junta todas as secções do site pela ordem do enunciado.
import { useEffect, useLayoutEffect, useState } from 'react'
import './App.css' // estilos das secções
import Header from './components/Header'
import Inicio from './components/Inicio'
import Programa from './components/Programa'
import Noticias from './components/Noticias'
import Calls from './components/Calls'
import Galeria from './components/Galeria'
import Participantes from './components/Participantes'
import Contactos from './components/Contactos'
import Patrocinadores from './components/Patrocinadores'
import Rodape from './components/Rodape'
import Secao from './components/Secao'
import { api } from './utils/api'

// Elementos que aparecem com uma animação suave quando entram no ecrã
const ANIMAR = '.section-head, .about-card, .call-card, .call-passos li, .people > li, .patr-item, .contact-tabs, .site-footer .footer-inner'

function App() {
  const [paginas, setPaginas] = useState([])
  const [configSite, setConfigSite] = useState({})
  const [conteudoSite, setConteudoSite] = useState({})
  useEffect(() => {
    const actualizar = () => {
      api('/site/pages').then(setPaginas).catch(() => {})
      api('/site/config').then(setConfigSite).catch(() => {})
      api('/site/content').then(setConteudoSite).catch(() => {})
    }
    actualizar()
    window.addEventListener('certforum-site-content', actualizar)
    return () => window.removeEventListener('certforum-site-content', actualizar)
  }, [])

  useLayoutEffect(() => {
    // Sem animações para quem prefere menos movimento (ou navegadores antigos): tudo aparece logo
    const reduzir = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    if (reduzir || !('IntersectionObserver' in window)) return

    const obs = new IntersectionObserver(
      (entradas) => {
        entradas.forEach((e) => {
          if (e.isIntersecting) {
            e.target.classList.add('visivel')
            obs.unobserve(e.target)
          }
        })
      },
      { threshold: 0.12, rootMargin: '0px 0px -40px 0px' },
    )
    document.querySelectorAll(ANIMAR).forEach((el) => {
      const pos = Array.from(el.parentElement.children).indexOf(el)
      el.style.setProperty('--atraso', (pos % 4) * 90 + 'ms')
      el.classList.add('revelar')
      obs.observe(el)
    })
    return () => obs.disconnect()
  }, [])

  return (
    <>
      <Header />
      {configSite.modo_manutencao === 'true' && <div className="cf-site-maintenance-banner" role="status">{configSite.mensagem_manutencao || 'O site encontra-se em manutenção programada. Algumas informações poderão ser actualizadas.'}</div>}
      <main>
        <Inicio conteudo={conteudoSite} />
        <Programa />
        <Noticias />
        <Calls />
        <Galeria />
        <Participantes />
        <Contactos conteudo={conteudoSite} />
        {paginas.map((pagina, index) => <Secao key={pagina.id} id={pagina.slug} rotulo="INFORMAÇÃO" titulo={pagina.titulo} alt={index % 2 === 0}>
          <div className="cf-dynamic-page-content">{(pagina.conteudo || '').split(/\n\s*\n/).filter(Boolean).map((paragrafo, i) => <p key={i}>{paragrafo}</p>)}</div>
        </Secao>)}
        <Patrocinadores />
      </main>
      <Rodape conteudo={conteudoSite} />
    </>
  )
}

export default App
