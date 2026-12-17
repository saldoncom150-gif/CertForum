import { useEffect, useMemo, useState } from 'react'
import { api, guardarChave } from '../utils/api'
import ManutencaoSite from './ManutencaoSite'

const dataPt = (valor) => valor ? new Intl.DateTimeFormat('pt-PT', { dateStyle: 'short', timeStyle: 'short' }).format(new Date(valor)) : '—'
const normalizar = (v) => String(v ?? '').toLocaleLowerCase('pt-PT')

function AdminDashboard({ onClose }) {
  const [separador, setSeparador] = useState('participantes')
  const [participantes, setParticipantes] = useState([])
  const [oradores, setOradores] = useState([])
  const [pesquisa, setPesquisa] = useState('')
  const [estado, setEstado] = useState('todos')
  const [carregando, setCarregando] = useState(true)
  const [erro, setErro] = useState('')
  const [seleccionado, setSeleccionado] = useState(null)
  const [aActualizar, setAActualizar] = useState(null)
  const [avisoAccao, setAvisoAccao] = useState('')

  async function carregar() {
    setCarregando(true); setErro('')
    try {
      const [p, o] = await Promise.all([api('/inscricoes', { admin: true }), api('/oradores', { admin: true })])
      setParticipantes(p); setOradores(o)
    } catch (e) { setErro(e.message || 'Não foi possível carregar os cadastros.') }
    finally { setCarregando(false) }
  }
  useEffect(() => {
    carregar()
    const anterior = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    const tecla = (e) => { if (e.key === 'Escape') { if (seleccionado) setSeleccionado(null); else onClose() } }
    window.addEventListener('keydown', tecla)
    return () => { document.body.style.overflow = anterior; window.removeEventListener('keydown', tecla) }
  }, [])

  const lista = separador === 'participantes' ? participantes : oradores
  const filtrada = useMemo(() => lista.filter((item) => {
    const texto = separador === 'participantes'
      ? [item.nome, item.email, item.instituicao, item.descricao]
      : [item.nome, item.email, item.telefone, item.instituicao, item.cargo]
    const corresponde = texto.some((v) => normalizar(v).includes(normalizar(pesquisa)))
    return corresponde && (estado === 'todos' || normalizar(item.estado || 'pendente') === estado)
  }), [lista, pesquisa, estado, separador])

  async function alterarEstado(item, novoEstado) {
    const tipo = separador === 'participantes' ? 'inscricoes' : 'oradores'
    setAActualizar(`${tipo}-${item.id}`); setAvisoAccao('')
    try {
      await api(`/${tipo}/${item.id}/estado`, { metodo: 'PATCH', admin: true, corpo: { estado: novoEstado } })
      const actualizados = (separador === 'participantes' ? participantes : oradores).map(x => x.id === item.id ? { ...x, estado: novoEstado } : x)
      if (separador === 'participantes') setParticipantes(actualizados); else setOradores(actualizados)
      const destino = item.email
      if (destino) {
        const aprovado = novoEstado === 'aprovado'
        const assunto = aprovado ? 'CertForum - Cadastro aprovado' : 'CertForum - Resultado do cadastro'
        const mensagem = aprovado
          ? `Olá ${item.nome},\n\nO seu cadastro no CertForum foi aprovado. A organização agradece o seu interesse e espera contar com a sua presença.\n\nINTIC – Organização do CertForum`
          : `Olá ${item.nome},\n\nAgradecemos o seu interesse no CertForum. Após apreciação, informamos que o seu cadastro/candidatura não foi aprovado nesta fase.\n\nINTIC – Organização do CertForum`
        try {
          await api('/admin/notificar', { metodo: 'POST', admin: true, corpo: { para: destino, assunto, mensagem } })
          setAvisoAccao(`Estado actualizado e notificação enviada para ${destino}.`)
        } catch (e) {
          setAvisoAccao(`Estado actualizado, mas o e-mail não foi enviado: ${e.message}`)
        }
      } else {
        setAvisoAccao('Estado actualizado. Este registo antigo não tem endereço de e-mail.')
      }
      if (seleccionado?.id === item.id) setSeleccionado({ ...item, estado: novoEstado })
    } catch (e) {
      setAvisoAccao(e.message || 'Não foi possível actualizar o estado.')
    } finally { setAActualizar(null) }
  }

  function exportarCSV() {
    const colunas = separador === 'participantes'
      ? ['ID', 'Nome', 'Email', 'Instituição', 'Descrição', 'Estado', 'Data']
      : ['ID', 'Nome', 'Email', 'Telefone', 'Cargo', 'Instituição', 'LinkedIn', 'Biografia', 'Estado', 'Data']
    const linhas = filtrada.map((x) => separador === 'participantes'
      ? [x.id, x.nome, x.email, x.instituicao, x.descricao, x.estado, dataPt(x.criado)]
      : [x.id, x.nome, x.email, x.telefone, x.cargo, x.instituicao, x.linkedin, x.bio, x.estado, dataPt(x.criado)])
    const csvCell = (value) => {
      const raw = String(value ?? '')
      const safe = /^[=+\-@\t\r]/.test(raw) ? "'" + raw : raw
      return '"' + safe.replaceAll('"', '""') + '"'
    }
    const csv = [colunas, ...linhas].map((row) => row.map(csvCell).join(';')).join('\r\n')
    const url = URL.createObjectURL(new Blob(['\ufeff' + csv], { type: 'text/csv;charset=utf-8' }))
    const a = document.createElement('a'); a.href = url; a.download = `certforum-${separador}.csv`; a.click(); URL.revokeObjectURL(url)
  }

  return <div className="cf-admin" role="dialog" aria-modal="true" aria-label="Painel de administração">
    <header className="cf-admin-top">
      <a className="cf-admin-brand" href="#inicio" onClick={(e) => e.preventDefault()}><img src="/img/logo-intic.png" alt="INTIC" /><span>CertForum <small>PAINEL DE ADMINISTRAÇÃO</small></span></a>
      <div className="cf-admin-top-actions"><button className="cf-admin-refresh" onClick={carregar} disabled={carregando}>↻ Actualizar</button><button className="cf-admin-close" onClick={onClose} aria-label="Fechar painel">×</button></div>
    </header>
    <main className="cf-admin-main">
      <div className="cf-admin-heading"><div><span className="cf-admin-eyebrow">GESTÃO DO EVENTO</span><h1>Cadastros recebidos</h1><p>Consulte, pesquise e exporte as candidaturas submetidas no site.</p></div><button className="cf-admin-logout" onClick={() => { guardarChave(''); onClose() }}>Terminar sessão</button></div>
      <section className="cf-admin-stats">
        <article><span className="cf-stat-icon">♙</span><div><small>Participantes</small><strong>{participantes.length}</strong><span>cadastros recebidos</span></div></article>
        <article><span className="cf-stat-icon">▣</span><div><small>Candidaturas de oradores</small><strong>{oradores.length}</strong><span>propostas recebidas</span></div></article>
        <article><span className="cf-stat-icon">Σ</span><div><small>Total de registos</small><strong>{participantes.length + oradores.length}</strong><span>em todas as categorias</span></div></article>
      </section>
      <section className="cf-admin-panel">
        <div className="cf-admin-tabs" role="tablist" aria-label="Tipo de cadastro">
          <button role="tab" aria-selected={separador === 'participantes'} className={separador === 'participantes' ? 'activo' : ''} onClick={() => { setSeparador('participantes'); setEstado('todos'); setSeleccionado(null) }}>Participantes <b>{participantes.length}</b></button>
          <button role="tab" aria-selected={separador === 'oradores'} className={separador === 'oradores' ? 'activo' : ''} onClick={() => { setSeparador('oradores'); setEstado('todos'); setSeleccionado(null) }}>Oradores <b>{oradores.length}</b></button>
          <button role="tab" aria-selected={separador === 'manutencao'} className={separador === 'manutencao' ? 'activo' : ''} onClick={() => { setSeparador('manutencao'); setSeleccionado(null) }}>Manutenção do site</button>
        </div>
        {separador === 'manutencao' ? <ManutencaoSite /> : <>
        <div className="cf-admin-tools"><label className="cf-admin-search"><span>⌕</span><input value={pesquisa} onChange={(e) => setPesquisa(e.target.value)} placeholder="Pesquisar por nome, instituição..." /></label><select value={estado} onChange={(e) => setEstado(e.target.value)} aria-label="Filtrar por estado"><option value="todos">Todos os estados</option><option value="pendente">Pendente</option><option value="aprovado">Aprovado</option><option value="rejeitado">Rejeitado</option></select><button className="cf-admin-export" onClick={exportarCSV} disabled={!filtrada.length}>↓ Exportar CSV</button></div>
        {avisoAccao && <div className="cf-admin-notice" role="status">{avisoAccao}</div>}{erro && <div className="cf-admin-error" role="alert">{erro} <button onClick={carregar}>Tentar novamente</button></div>}
        {carregando ? <div className="cf-admin-empty">A carregar os registos…</div> : filtrada.length === 0 ? <div className="cf-admin-empty"><strong>Não foram encontrados cadastros.</strong><span>{pesquisa ? 'Experimente alterar a pesquisa.' : 'Os novos registos aparecerão aqui.'}</span></div> : <>
          <div className="cf-admin-table-wrap"><table className="cf-admin-table"><thead><tr><th>Nome</th><th>{separador === 'participantes' ? 'E-mail / Instituição' : 'Contacto'}</th><th>{separador === 'participantes' ? 'Descrição' : 'Cargo / Função'}</th><th>Data de envio</th><th>Estado</th><th></th></tr></thead><tbody>{filtrada.map((item) => <tr key={item.id}><td><strong>{item.nome}</strong><small>Registo #{item.id}</small></td><td>{separador === 'participantes' ? <><span>{item.email || 'Sem e-mail (registo antigo)'}</span><small>{item.instituicao}</small></> : <><span>{item.email}</span><small>{item.telefone}</small></>}</td><td className="cf-admin-desc">{separador === 'participantes' ? item.descricao : item.cargo}</td><td>{dataPt(item.criado)}</td><td><span className={'cf-status status-' + normalizar(item.estado || 'pendente')}>{item.estado || 'Pendente'}</span></td><td><div className="cf-admin-row-actions"><button className="cf-view-btn" onClick={() => setSeleccionado(item)}>Ver</button><button className="cf-approve-btn" disabled={!!aActualizar} onClick={() => alterarEstado(item,'aprovado')}>Aprovar</button><button className="cf-reject-btn" disabled={!!aActualizar} onClick={() => alterarEstado(item,'rejeitado')}>Reprovar</button></div></td></tr>)}</tbody></table></div>
          <div className="cf-admin-mobile-list">{filtrada.map((item) => <article key={item.id} className="cf-admin-mobile-card"><div><strong>{item.nome}</strong><span className={'cf-status status-' + normalizar(item.estado || 'pendente')}>{item.estado || 'Pendente'}</span></div><p>{item.instituicao}</p><small>{dataPt(item.criado)}</small><button onClick={() => setSeleccionado(item)}>Ver detalhes →</button></article>)}</div>
          <div className="cf-admin-foot">A apresentar <strong>{filtrada.length}</strong> de <strong>{lista.length}</strong> registos.</div>
        </>}
        </>}
      </section>
    </main>
    {seleccionado && <div className="cf-detail-backdrop" onMouseDown={(e) => { if (e.target === e.currentTarget) setSeleccionado(null) }}><aside className="cf-detail"><button className="cf-detail-close" onClick={() => setSeleccionado(null)}>×</button><span className="cf-admin-eyebrow">DETALHES DO CADASTRO · #{seleccionado.id}</span><h2>{seleccionado.nome}</h2><dl>{Object.entries(separador === 'participantes' ? { Email: seleccionado.email || 'Não indicado', Instituição: seleccionado.instituicao, Descrição: seleccionado.descricao, Estado: seleccionado.estado || 'Pendente', 'Data de envio': dataPt(seleccionado.criado) } : { Email: seleccionado.email, Telefone: seleccionado.telefone, Cargo: seleccionado.cargo, Instituição: seleccionado.instituicao, LinkedIn: seleccionado.linkedin || '—', Biografia: seleccionado.bio, Estado: seleccionado.estado || 'Pendente', 'Data de envio': dataPt(seleccionado.criado) }).map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v || '—'}</dd></div>)}</dl><div className="cf-detail-actions"><button className="cf-approve-btn" disabled={!!aActualizar} onClick={() => alterarEstado(seleccionado,'aprovado')}>Aprovar cadastro</button><button className="cf-reject-btn" disabled={!!aActualizar} onClick={() => alterarEstado(seleccionado,'rejeitado')}>Reprovar cadastro</button><button className="cf-view-btn" onClick={() => alterarEstado(seleccionado,'pendente')}>Voltar a pendente</button></div></aside></div>}
  </div>
}
export default AdminDashboard
