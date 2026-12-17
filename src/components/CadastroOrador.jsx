// Formulário "Orador" (secção Calls): proposta de palestra/projeto/workshop.
// Ao cadastrar, os dados ficam guardados na base de dados (tabela "oradores") e o INTIC recebe também um aviso por e-mail (INTIC.email em dados.js).
import { useState } from 'react'
import { INTIC } from '../data/dados'
import { linkEmail, emailValido } from '../utils/enviarEmail'
import { registar } from '../utils/cadastro'

const ASSUNTO = 'Nova candidatura de orador - CertForum'
const VAZIO = { nome: '', email: '', telefone: '', cargo: '', instituicao: '', linkedin: '', bio: '' }

function CadastroOrador() {
  const [dados, setDados] = useState(VAZIO)
  const [aEnviar, setAEnviar] = useState(false)
  const [aviso, setAviso] = useState(null) // { tipo: 'ok' | 'erro', texto, recurso? }

  const muda = (campo) => (e) => setDados({ ...dados, [campo]: e.target.value })

  // Campos como vão no e-mail (as chaves são os títulos que aparecem na mensagem)
  const campos = {
    'Nome completo': dados.nome.trim(),
    'E-mail': dados.email.trim(),
    'Telefone / WhatsApp': dados.telefone.trim(),
    'Cargo ou função actual': dados.cargo.trim(),
    'Empresa ou instituição': dados.instituicao.trim(),
    'LinkedIn ou portfólio': dados.linkedin.trim() || '(não indicado)',
    'Minibiografia': dados.bio.trim(),
  }

  function cancelar() {
    setDados(VAZIO)
    setAviso(null)
  }

  async function cadastrar(evento) {
    evento.preventDefault()
    const obrigatoriosEmFalta = Object.entries(campos).some(
      ([chave, valor]) => chave !== 'LinkedIn ou portfólio' && !valor,
    )
    if (obrigatoriosEmFalta || !emailValido(campos['E-mail'])) {
      setAviso({ tipo: 'erro', texto: 'Preencha todos os campos obrigatórios e um e-mail válido.' })
      return
    }
    setAEnviar(true)
    setAviso(null)
    try {
      await registar('/oradores', {
        nome: dados.nome, email: dados.email, telefone: dados.telefone, cargo: dados.cargo,
        instituicao: dados.instituicao, linkedin: dados.linkedin, bio: dados.bio,
      }, INTIC.email, ASSUNTO, campos)
      cancelar()
      setAviso({ tipo: 'ok', texto: 'Candidatura enviada com sucesso. Obrigado!' })
    } catch (erro) {
      if (erro.estado >= 400 && erro.estado < 500) setAviso({ tipo: 'erro', texto: erro.message })
      else setAviso({ tipo: 'erro', texto: 'Não foi possível enviar agora.', recurso: true })
    }
    setAEnviar(false)
  }

  return (
    <form className="form cadastro" onSubmit={cadastrar} noValidate>
      <label>
        Nome completo
        <input type="text" value={dados.nome} onChange={muda('nome')} autoComplete="name" />
      </label>
      <label>
        E-mail
        <input type="email" value={dados.email} onChange={muda('email')} autoComplete="email" />
      </label>
      <label>
        Telefone / WhatsApp
        <input type="tel" value={dados.telefone} onChange={muda('telefone')} autoComplete="tel" />
      </label>
      <label>
        Cargo ou função actual
        <input type="text" value={dados.cargo} onChange={muda('cargo')} autoComplete="organization-title" />
      </label>
      <label>
        Empresa ou instituição
        <input type="text" value={dados.instituicao} onChange={muda('instituicao')} autoComplete="organization" />
      </label>
      <label>
        LinkedIn ou portfólio (opcional)
        <input type="url" value={dados.linkedin} onChange={muda('linkedin')} placeholder="https://" />
      </label>
      <label>
        Minibiografia
        <textarea
          rows="5"
          value={dados.bio}
          onChange={muda('bio')}
          placeholder="Breve apresentação pessoal e profissional"
        />
      </label>
      <div className="cadastro-botoes">
        <button type="submit" className="btn btn-primary" disabled={aEnviar}>
          {aEnviar ? 'A enviar...' : 'Cadastrar'}
        </button>
        <button type="button" className="btn btn-outline" onClick={cancelar} disabled={aEnviar}>
          Cancelar
        </button>
      </div>
      <p className={'form-status ' + (aviso ? aviso.tipo : '')} role="status">
        {aviso && aviso.texto}{' '}
        {aviso && aviso.recurso && <a href={linkEmail(INTIC.email, ASSUNTO, campos)}>Enviar pelo seu programa de e-mail</a>}
      </p>
    </form>
  )
}

export default CadastroOrador
