// Janela de confirmação para APROVAR ou REJEITAR um cadastro.
// Mostra a mensagem exacta que será enviada (com o nome da pessoa) e, ao confirmar,
// o servidor guarda o novo estado e envia o e-mail automaticamente.
import { useEffect, useState } from 'react'
import { api } from '../utils/api'
import { montarMensagem } from '../../server/mensagens.js' // o mesmo modelo que o servidor usa (uma só fonte)

function DecisaoCadastro({ item, tipo, estado, onClose, onFeito }) {
  const [motivo, setMotivo] = useState('')
  const [aEnviar, setAEnviar] = useState(false)
  const [erro, setErro] = useState('')
  const aprovar = estado === 'aprovado'
  const caminho = tipo === 'orador' ? 'oradores' : 'inscricoes'
  const semEmail = !item.email
  const { assunto, texto } = montarMensagem({ tipo, estado, nome: item.nome, motivo })

  useEffect(() => {
    const tecla = (e) => { if (e.key === 'Escape' && !aEnviar) onClose() }
    window.addEventListener('keydown', tecla)
    return () => window.removeEventListener('keydown', tecla)
  }, [aEnviar, onClose])

  async function confirmar() {
    setAEnviar(true); setErro('')
    try {
      const resposta = await api(`/${caminho}/${item.id}/estado`, { metodo: 'PATCH', admin: true, corpo: { estado, motivo } })
      onFeito(resposta)
    } catch (e) {
      setErro(e.message || 'Não foi possível guardar a decisão.')
      setAEnviar(false)
    }
  }

  return <div className="cf-decisao-fundo" role="presentation" onMouseDown={(e) => { if (e.target === e.currentTarget && !aEnviar) onClose() }}>
    <div className={'cf-decisao ' + (aprovar ? 'ok' : 'nao')} role="dialog" aria-modal="true" aria-labelledby="cf-decisao-titulo">
      <span className="cf-admin-eyebrow">{aprovar ? 'APROVAR' : 'REJEITAR'} {tipo === 'orador' ? 'CANDIDATURA' : 'CADASTRO'} · #{item.id}</span>
      <h2 id="cf-decisao-titulo">{aprovar ? 'Aprovar' : 'Rejeitar'} {item.nome}?</h2>

      {!aprovar && <label className="cf-decisao-campo">Motivo (opcional, vai na mensagem)
        <textarea rows="2" maxLength={500} value={motivo} onChange={(e) => setMotivo(e.target.value)} placeholder="Ex.: o tema proposto não se enquadra no programa deste ano" disabled={aEnviar} />
      </label>}

      <div className="cf-decisao-dest">{semEmail
        ? <span className="aviso">Este cadastro não tem e-mail: a decisão será guardada, mas não será enviada nenhuma mensagem.</span>
        : <>Mensagem automática para <strong>{item.email}</strong></>}</div>
      {!semEmail && <div className="cf-decisao-previa"><b>{assunto}</b><pre>{texto}</pre></div>}

      {erro && <div className="cf-admin-error" role="alert">{erro}</div>}
      <div className="cf-decisao-botoes">
        <button className="cf-btn-confirmar" onClick={confirmar} disabled={aEnviar}>{aEnviar ? 'A guardar…' : aprovar ? (semEmail ? 'Aprovar' : 'Aprovar e enviar mensagem') : (semEmail ? 'Rejeitar' : 'Rejeitar e enviar mensagem')}</button>
        <button className="cf-btn-cancelar" onClick={onClose} disabled={aEnviar}>Cancelar</button>
      </div>
    </div>
  </div>
}

export default DecisaoCadastro
