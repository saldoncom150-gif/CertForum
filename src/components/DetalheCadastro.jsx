// Painel lateral com os detalhes de um cadastro, as acções Aprovar/Rejeitar e o histórico de mensagens enviadas.
import { useCallback, useEffect, useState } from 'react'
import { api } from '../utils/api'
import { ROTULO_ENVIO } from '../utils/envio'

const dataPt = (valor) => valor ? new Intl.DateTimeFormat('pt-PT', { dateStyle: 'short', timeStyle: 'short' }).format(new Date(valor)) : '—'

// Número de Moçambique -> formato internacional para o WhatsApp (258 + 9 dígitos)
function numeroWhatsApp(telefone) {
  const d = String(telefone || '').replace(/\D/g, '')
  if (d.length === 9) return '258' + d
  if (d.startsWith('00')) return d.slice(2)
  return d.length >= 11 ? d : ''
}

function DetalheCadastro({ item, tipo, onClose, onDecidir, onFeedback }) {
  const [historico, setHistorico] = useState([])
  const [aReenviar, setAReenviar] = useState(false)
  const caminho = tipo === 'orador' ? 'oradores' : 'inscricoes'
  const estado = item.estado || 'pendente'

  const carregar = useCallback(async () => {
    try { setHistorico(await api(`/${caminho}/${item.id}/notificacoes`, { admin: true })) } catch { setHistorico([]) }
  }, [caminho, item.id])
  // volta a carregar quando o estado muda (nova mensagem no histórico)
  useEffect(() => { carregar() }, [carregar, item.estado])

  async function reenviar() {
    setAReenviar(true)
    try {
      const r = await api(`/${caminho}/${item.id}/reenviar`, { metodo: 'POST', admin: true })
      onFeedback(r.notificacao, item)
      await carregar()
    } catch (e) { onFeedback({ estado: 'falhou', erro: e.message }, item) }
    setAReenviar(false)
  }

  const ultima = historico[0]
  const campos = tipo === 'participante'
    ? { 'E-mail': item.email, Instituição: item.instituicao, Descrição: item.descricao }
    : { 'E-mail': item.email, Telefone: item.telefone, Cargo: item.cargo, Instituição: item.instituicao, LinkedIn: item.linkedin, Biografia: item.bio }
  const wa = ultima && ultima.estado !== 'enviado' && tipo === 'orador' && numeroWhatsApp(item.telefone)
    ? `https://wa.me/${numeroWhatsApp(item.telefone)}?text=${encodeURIComponent(ultima.mensagem)}` : ''
  const mailto = ultima && ultima.estado !== 'enviado' && item.email
    ? `mailto:${item.email}?subject=${encodeURIComponent(ultima.assunto)}&body=${encodeURIComponent(ultima.mensagem)}` : ''

  return <div className="cf-detail-backdrop" onMouseDown={(e) => { if (e.target === e.currentTarget) onClose() }}>
    <aside className="cf-detail">
      <button className="cf-detail-close" onClick={onClose} aria-label="Fechar">×</button>
      <span className="cf-admin-eyebrow">DETALHES DO CADASTRO · #{item.id}</span>
      <h2>{item.nome}</h2>
      <div className="cf-detail-estado"><span className={'cf-status status-' + estado}>{estado}</span>{item.decidido && <small>decidido em {dataPt(item.decidido)}</small>}</div>

      <div className="cf-detail-acoes">
        {estado !== 'aprovado' && <button className="cf-btn-aprovar" onClick={() => onDecidir(item, 'aprovado')}>✓ Aprovar</button>}
        {estado !== 'rejeitado' && <button className="cf-btn-rejeitar" onClick={() => onDecidir(item, 'rejeitado')}>✕ Rejeitar</button>}
      </div>

      <dl>
        {Object.entries({ ...campos, 'Data de envio': dataPt(item.criado), ...(item.motivo ? { 'Motivo da rejeição': item.motivo } : {}) })
          .map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v || '—'}</dd></div>)}
      </dl>

      {historico.length > 0 && <section className="cf-historico">
        <h3>Mensagens enviadas</h3>
        {historico.map((n) => <article key={n.id} className={'cf-msg envio-' + n.estado}>
          <div><b>{ROTULO_ENVIO[n.estado] || n.estado}</b><small>{dataPt(n.criado)}{n.destinatario ? ' · ' + n.destinatario : ''}</small></div>
          <p>{n.assunto}</p>
          {n.erro && <small className="erro">{n.erro}</small>}
        </article>)}
        {ultima && ultima.estado !== 'enviado' && <div className="cf-detail-acoes">
          {ultima.estado !== 'sem_email' && <button className="cf-btn-sec" onClick={reenviar} disabled={aReenviar}>{aReenviar ? 'A enviar…' : '↻ Reenviar e-mail'}</button>}
          {mailto && <a className="cf-btn-sec" href={mailto}>✉ Abrir no meu e-mail</a>}
          {wa && <a className="cf-btn-sec" href={wa} target="_blank" rel="noreferrer">WhatsApp</a>}
          <button className="cf-btn-sec" onClick={() => navigator.clipboard?.writeText(ultima.mensagem)}>Copiar mensagem</button>
        </div>}
      </section>}
    </aside>
  </div>
}

export default DetalheCadastro
