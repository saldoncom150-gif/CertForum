import { useEffect, useState } from 'react'
import { api } from '../utils/api'

function ManutencaoSite() {
  const [itens, setItens] = useState([])
  const [paginas, setPaginas] = useState([])
  const [paginaForm, setPaginaForm] = useState({ titulo: '', slug: '', conteudo: '', ordem: 0 })
  const [paginaEditando, setPaginaEditando] = useState(null)
  const [form, setForm] = useState({ rotulo: '', url: '', ordem: 0 })
  const [config, setConfig] = useState({ modo_manutencao: 'false', mensagem_manutencao: '' })
  const [erro, setErro] = useState('')
  const [sucesso, setSucesso] = useState('')
  const [editando, setEditando] = useState(null)
  const [aGuardar, setAGuardar] = useState(false)
  const [conteudo, setConteudo] = useState({
    hero_etiqueta:'', hero_titulo:'', hero_texto:'', hero_botao_primario:'', hero_botao_secundario:'',
    sobre_1_titulo:'', sobre_1_texto:'', sobre_2_titulo:'', sobre_2_texto:'', sobre_3_titulo:'', sobre_3_texto:'',
    contacto_nome:'', contacto_morada:'', contacto_telefone:'', contacto_email:'', contacto_mapa:'',
    rede_linkedin:'', rede_facebook:'', rede_youtube:'', rodape_direitos:''
  })

  async function carregar() {
    try {
      const [m, c, pg] = await Promise.all([api('/admin/site/menu', { admin: true }), api('/site/config'), api('/admin/site/pages', { admin: true })])
      setItens(m); setPaginas(pg); setConfig({ modo_manutencao: c.modo_manutencao || 'false', mensagem_manutencao: c.mensagem_manutencao || '' })
    } catch (e) { setErro(e.message) }
  }
  useEffect(() => { carregar() }, [])

  async function guardarMenu(e) {
    e.preventDefault(); setErro(''); setSucesso(''); setAGuardar(true)
    try {
      if (editando) {
        await api(`/admin/site/menu/${editando}`, { metodo: 'PUT', admin: true, corpo: form })
        setSucesso('Ligação actualizada.')
      } else {
        await api('/admin/site/menu', { metodo: 'POST', admin: true, corpo: form })
        setSucesso('Ligação adicionada ao menu.')
      }
      setForm({ rotulo: '', url: '', ordem: 0 }); setEditando(null); await carregar(); window.dispatchEvent(new Event('certforum-site-content'))
    } catch (e) { setErro(e.message) } finally { setAGuardar(false) }
  }
  async function remover(id) {
    if (!window.confirm('Remover esta ligação do menu?')) return
    try { await api(`/admin/site/menu/${id}`, { metodo: 'DELETE', admin: true }); await carregar(); window.dispatchEvent(new Event('certforum-site-content')); setSucesso('Ligação removida.') }
    catch (e) { setErro(e.message) }
  }
  async function guardarPagina(e) {
    e.preventDefault(); setErro(''); setSucesso(''); setAGuardar(true)
    try {
      if (paginaEditando) {
        await api(`/admin/site/pages/${paginaEditando}`, { metodo: 'PUT', admin: true, corpo: paginaForm })
        setSucesso('Página actualizada.')
      } else {
        await api('/admin/site/pages', { metodo: 'POST', admin: true, corpo: paginaForm })
        setSucesso('Página criada e adicionada automaticamente ao menu.')
      }
      setPaginaForm({ titulo: '', slug: '', conteudo: '', ordem: 0 }); setPaginaEditando(null); await carregar(); window.dispatchEvent(new Event('certforum-site-content'))
    } catch (e) { setErro(e.message) } finally { setAGuardar(false) }
  }
  async function removerPagina(id) {
    if (!window.confirm('Eliminar esta página e a respectiva ligação do menu?')) return
    try { await api(`/admin/site/pages/${id}`, { metodo: 'DELETE', admin: true }); await carregar(); window.dispatchEvent(new Event('certforum-site-content')); setSucesso('Página removida.') }
    catch (e) { setErro(e.message) }
  }

  async function guardarConfig() {
    setErro(''); setSucesso(''); setAGuardar(true)
    try {
      await api('/admin/site/config', { metodo: 'PUT', admin: true, corpo: config })
      setSucesso('Configurações de manutenção guardadas.')
    } catch (e) { setErro(e.message) } finally { setAGuardar(false) }
  }

  async function guardarConteudo() {
    setErro(''); setSucesso(''); setAGuardar(true)
    try {
      await api('/admin/site/content', { metodo: 'PUT', admin: true, corpo: conteudo })
      setSucesso('Conteúdos do site actualizados. As alterações já estão disponíveis para os visitantes.')
      window.dispatchEvent(new Event('certforum-site-content'))
    } catch (e) { setErro(e.message) } finally { setAGuardar(false) }
  }

  return <section className="cf-admin-panel cf-maintenance">
    <div className="cf-maintenance-heading"><div><span className="cf-admin-eyebrow">GESTÃO SEM CÓDIGO</span><h2>Manutenção do site</h2><p>Faça alterações operacionais directamente no painel administrativo.</p></div></div>
    {erro && <div className="cf-admin-error" role="alert">{erro}</div>}
    {sucesso && <div className="cf-admin-notice" role="status">{sucesso}</div>}
    <div className="cf-maintenance-grid">
      <div className="cf-maintenance-card">
        <h3>Menu de navegação</h3><p>Adicione, altere, ordene ou remova ligações do cabeçalho.</p>
        <form className="cf-maintenance-form" onSubmit={guardarMenu}>
          <label>Nome apresentado<input required maxLength="60" value={form.rotulo} onChange={e=>setForm({...form,rotulo:e.target.value})} placeholder="Ex.: Inscrições"/></label>
          <label>Destino da ligação<input required value={form.url} onChange={e=>setForm({...form,url:e.target.value})} placeholder="#calls ou https://..."/></label>
          <label>Ordem<input type="number" value={form.ordem} onChange={e=>setForm({...form,ordem:e.target.value})}/></label>
          <div className="cf-maintenance-actions"><button className="cf-approve-btn" disabled={aGuardar}>{editando ? 'Guardar alterações' : 'Adicionar ao menu'}</button>{editando && <button type="button" className="cf-view-btn" onClick={()=>{setEditando(null);setForm({rotulo:'',url:'',ordem:0})}}>Cancelar</button>}</div>
        </form>
        <div className="cf-maintenance-list">{itens.map(i=><div className="cf-maintenance-item" key={i.id}><div><strong>{i.rotulo}</strong><small>{i.url} · ordem {i.ordem}</small></div><div><button className="cf-view-btn" onClick={()=>{setEditando(i.id);setForm({rotulo:i.rotulo,url:i.url,ordem:i.ordem})}}>Editar</button><button className="cf-reject-btn" onClick={()=>remover(i.id)}>Remover</button></div></div>)}</div>
      </div>
      <div className="cf-maintenance-card">
        <h3>Páginas e novos menus</h3><p>Crie novas páginas de conteúdo sem alterar o código. A ligação é acrescentada automaticamente ao cabeçalho.</p>
        <form className="cf-maintenance-form" onSubmit={guardarPagina}>
          <label>Título da página<input required maxLength="120" value={paginaForm.titulo} onChange={e=>setPaginaForm({...paginaForm,titulo:e.target.value,slug:paginaEditando ? paginaForm.slug : e.target.value.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'')})} placeholder="Ex.: Informações úteis"/></label>
          {!paginaEditando && <label>Identificador da página<input required maxLength="60" value={paginaForm.slug} onChange={e=>setPaginaForm({...paginaForm,slug:e.target.value})} placeholder="informacoes-uteis"/></label>}
          <label>Ordem no menu<input type="number" value={paginaForm.ordem} onChange={e=>setPaginaForm({...paginaForm,ordem:e.target.value})}/></label>
          <label>Conteúdo<textarea rows="7" maxLength="12000" value={paginaForm.conteudo} onChange={e=>setPaginaForm({...paginaForm,conteudo:e.target.value})} placeholder="Escreva o conteúdo da página. Separe os parágrafos com uma linha em branco."/></label>
          <div className="cf-maintenance-actions"><button className="cf-approve-btn" disabled={aGuardar}>{paginaEditando ? 'Guardar página' : 'Criar página e menu'}</button>{paginaEditando && <button type="button" className="cf-view-btn" onClick={()=>{setPaginaEditando(null);setPaginaForm({titulo:'',slug:'',conteudo:'',ordem:0})}}>Cancelar</button>}</div>
        </form>
        <div className="cf-maintenance-list">{paginas.map(pg=><div className="cf-maintenance-item" key={pg.id}><div><strong>{pg.titulo}</strong><small>/{pg.slug} · ordem {pg.ordem}</small></div><div><button className="cf-view-btn" onClick={()=>{setPaginaEditando(pg.id);setPaginaForm({titulo:pg.titulo,slug:pg.slug,conteudo:pg.conteudo,ordem:pg.ordem})}}>Editar</button><button className="cf-reject-btn" onClick={()=>removerPagina(pg.id)}>Remover</button></div></div>)}</div>
      </div>
      <div className="cf-maintenance-card">
        <h3>Modo de manutenção</h3><p>Configure uma mensagem informativa para períodos de manutenção planeada.</p>
        <label className="cf-maintenance-toggle"><input type="checkbox" checked={config.modo_manutencao === 'true'} onChange={e=>setConfig({...config,modo_manutencao:String(e.target.checked)})}/> Activar modo de manutenção</label>
        <label>Mensagem de manutenção<textarea rows="5" maxLength="1000" value={config.mensagem_manutencao} onChange={e=>setConfig({...config,mensagem_manutencao:e.target.value})} placeholder="Estamos a actualizar o site. Voltaremos em breve."/></label>
        <button className="cf-approve-btn" onClick={guardarConfig} disabled={aGuardar}>Guardar configurações</button>
        <p className="cf-maintenance-help">Nota: a gestão de ligações permite apontar para secções existentes ou páginas externas seguras (HTTPS). Criar uma secção totalmente nova com conteúdo próprio requer um módulo de páginas, que poderá ser acrescentado numa próxima evolução.</p>
      </div>
      <div className="cf-maintenance-card cf-cms-content">
        <h3>Conteúdo geral do site</h3>
        <p>Edite os textos principais, cartões informativos, contactos, redes sociais e rodapé. Não precisa de alterar o código.</p>
        <div className="cf-maintenance-form">
          <h4>Página inicial</h4>
          <label>Etiqueta sobre o título<input value={conteudo.hero_etiqueta} onChange={e=>setConteudo({...conteudo,hero_etiqueta:e.target.value})} placeholder="INTIC · NCSIRT Moçambique"/></label>
          <label>Título principal<input value={conteudo.hero_titulo} onChange={e=>setConteudo({...conteudo,hero_titulo:e.target.value})} placeholder="CertForum"/></label>
          <label>Texto de apresentação<textarea rows="3" value={conteudo.hero_texto} onChange={e=>setConteudo({...conteudo,hero_texto:e.target.value})}/></label>
          <div className="cf-maintenance-two"><label>Botão principal<input value={conteudo.hero_botao_primario} onChange={e=>setConteudo({...conteudo,hero_botao_primario:e.target.value})}/></label><label>Botão secundário<input value={conteudo.hero_botao_secundario} onChange={e=>setConteudo({...conteudo,hero_botao_secundario:e.target.value})}/></label></div>
          <h4>Cartões informativos</h4>
          {[1,2,3].map(n=><div className="cf-cms-group" key={n}><label>Título do cartão {n}<input value={conteudo[`sobre_${n}_titulo`]} onChange={e=>setConteudo({...conteudo,[`sobre_${n}_titulo`]:e.target.value})}/></label><label>Texto do cartão {n}<textarea rows="2" value={conteudo[`sobre_${n}_texto`]} onChange={e=>setConteudo({...conteudo,[`sobre_${n}_texto`]:e.target.value})}/></label></div>)}
          <h4>Contactos institucionais</h4>
          <label>Nome da instituição<input value={conteudo.contacto_nome} onChange={e=>setConteudo({...conteudo,contacto_nome:e.target.value})}/></label>
          <label>Morada<input value={conteudo.contacto_morada} onChange={e=>setConteudo({...conteudo,contacto_morada:e.target.value})}/></label>
          <div className="cf-maintenance-two"><label>Telefone<input value={conteudo.contacto_telefone} onChange={e=>setConteudo({...conteudo,contacto_telefone:e.target.value})}/></label><label>E-mail<input type="email" value={conteudo.contacto_email} onChange={e=>setConteudo({...conteudo,contacto_email:e.target.value})}/></label></div>
          <label>URL do mapa incorporado<input value={conteudo.contacto_mapa} onChange={e=>setConteudo({...conteudo,contacto_mapa:e.target.value})} placeholder="https://www.google.com/maps?q=...&output=embed"/></label>
          <h4>Redes sociais</h4>
          <label>LinkedIn<input type="url" value={conteudo.rede_linkedin} onChange={e=>setConteudo({...conteudo,rede_linkedin:e.target.value})}/></label>
          <label>Facebook<input type="url" value={conteudo.rede_facebook} onChange={e=>setConteudo({...conteudo,rede_facebook:e.target.value})}/></label>
          <label>YouTube<input type="url" value={conteudo.rede_youtube} onChange={e=>setConteudo({...conteudo,rede_youtube:e.target.value})}/></label>
          <h4>Rodapé</h4>
          <label>Texto de direitos reservados<input value={conteudo.rodape_direitos} onChange={e=>setConteudo({...conteudo,rodape_direitos:e.target.value})} placeholder="© 2026 INTIC. Todos os direitos reservados."/></label>
          <button className="cf-approve-btn" onClick={guardarConteudo} disabled={aGuardar}>{aGuardar ? 'A guardar...' : 'Guardar conteúdo geral'}</button>
        </div>
      </div>
    </div>
  </section>
}
export default ManutencaoSite
