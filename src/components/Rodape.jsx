// Rodapé com a LOCALIZAÇÃO do INTIC (pedido no enunciado), links rápidos e contactos.
import { useEffect, useState } from 'react'
import { INTIC, menu } from '../data/dados'
import JanelaAdmin from './JanelaAdmin'
import { api, guardarChave } from '../utils/api'
import { useAdmin } from '../utils/admin'
import AdminDashboard from './AdminDashboard'

// Ano actual, para o texto de direitos reservados não ficar desactualizado
const ano = new Date().getFullYear()

function Rodape({ conteudo = {} }) {
  const admin = useAdmin()

  const [pedirChave, setPedirChave] = useState(false)
  const [abrirPainel, setAbrirPainel] = useState(false)
  const [linksRodape, setLinksRodape] = useState(menu)
  useEffect(() => {
    const actualizar = () => api('/site/menu').then(items => {
      if (Array.isArray(items)) setLinksRodape(items.map((x,i) => ({ id: String(x.url || '').startsWith('#') ? x.url.slice(1) : `link-${x.id || i}`, label: x.rotulo, url: x.url })))
    }).catch(() => {})
    actualizar()
    window.addEventListener('certforum-site-content', actualizar)
    return () => window.removeEventListener('certforum-site-content', actualizar)
  }, [])

  // Confirma a chave no servidor antes de a guardar (a JanelaAdmin mostra o erro se falhar)
  async function validar(chave) {
    guardarChave(chave)
    try {
      await api('/admin/login', { metodo: 'POST', admin: true })
    } catch (erro) {
      guardarChave('')
      throw erro
    }
  }

  return (
    <footer className="site-footer">
      <div className="container footer-inner">
        <div className="footer-marca">
          {/* Logótipo do INTIC (símbolo + nome) */}
          <img className="footer-logo" src="/img/logo-intic.png" alt="INTIC" />
          
        </div>

        <nav className="footer-col" aria-label="Ligações rápidas">
          <strong>Navegação</strong>
          <ul>
            {linksRodape.map((m) => (
              <li key={m.id}><a href={m.url || ('#' + m.id)} target={m.url?.startsWith('https://') ? '_blank' : undefined} rel={m.url?.startsWith('https://') ? 'noopener noreferrer' : undefined}>{m.label}</a></li>
            ))}
          </ul>
        </nav>

        <address className="footer-col">
          <strong>Localização</strong>
          <span>{conteudo.contacto_morada || INTIC.morada}</span>
          <a href={conteudo.contacto_mapa ? conteudo.contacto_mapa.replace('/maps?q=', '/maps/search/?api=1&query=') : INTIC.mapaLink} target="_blank" rel="noreferrer">Ver no mapa</a>
          <a href={'mailto:' + (conteudo.contacto_email || INTIC.email)}>{conteudo.contacto_email || INTIC.email}</a>
          <a href={'tel:' + (conteudo.contacto_telefone || INTIC.telefone).replace(/[^+0-9]/g, '')}>{conteudo.contacto_telefone || INTIC.telefone}</a>
        </address>
      </div>
      <p className="copy">
        {conteudo.rodape_direitos || `© ${ano} INTIC. Todos os direitos reservados.`}{' '}
        {admin ? (
          <><button type="button" className="admin-link" onClick={() => setAbrirPainel(true)}>Abrir painel de administração</button><button type="button" className="admin-link" onClick={() => guardarChave('')}>Sair da administração</button></>
        ) : (
          <button type="button" className="admin-link" onClick={() => setPedirChave(true)}>Administração</button>
        )}
      </p>
      {admin && abrirPainel && <AdminDashboard onClose={() => setAbrirPainel(false)} />}
      {pedirChave && (
        <JanelaAdmin validar={validar} aoFechar={() => setPedirChave(false)} aoEntrar={() => setPedirChave(false)} />
      )}
    </footer>
  )
}

export default Rodape
