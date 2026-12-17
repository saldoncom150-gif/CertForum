// Janelas que abrem por cima do site quando se clica no menu (Programa, Notícias):
// o link do menu muda o endereço para "#programa" / "#noticias" e é isso que abre a janela.
// Fecha com o ×, com Esc ou clicando fora. Enquanto aberta, a página de fundo não faz scroll.
import { useEffect, useState } from 'react'

export function useJanela(hash) {
  const [aberto, setAberto] = useState(() => window.location.hash === '#' + hash)

  useEffect(() => {
    const aoMudar = () => {
      if (window.location.hash === '#' + hash) setAberto(true)
    }
    window.addEventListener('hashchange', aoMudar)
    return () => window.removeEventListener('hashchange', aoMudar)
  }, [hash])

  const fechar = () => {
    setAberto(false)
    // limpa o "#..." para que clicar outra vez no menu volte a abrir
    if (window.location.hash === '#' + hash) {
      window.history.replaceState(null, '', window.location.pathname + window.location.search)
    }
  }

  useEffect(() => {
    if (!aberto) return
    const antes = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    document.body.classList.add('janela-aberta') // usado pela impressão
    return () => {
      document.body.style.overflow = antes
      document.body.classList.remove('janela-aberta')
    }
  }, [aberto])

  return [aberto, fechar]
}
