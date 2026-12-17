// Formulário "Participante" (secção Calls): Nome, Instituição e Descrição, com os botões Cadastrar e Cancelar.
// Ao cadastrar, os dados ficam guardados na base de dados (tabela "inscricoes") e o INTIC recebe também um aviso por e-mail (INTIC.email em dados.js).
import { useState } from 'react'
import { INTIC } from '../data/dados'
import { linkEmail, emailValido } from '../utils/enviarEmail'
import { registar } from '../utils/cadastro'

const ASSUNTO = 'Novo cadastro de participante - CertForum'

function CadastroParticipante() {
  const [nome, setNome] = useState('')
  const [email, setEmail] = useState('')
  const [instituicao, setInstituicao] = useState('')
  const [descricao, setDescricao] = useState('')
  const [aEnviar, setAEnviar] = useState(false)
  const [aviso, setAviso] = useState(null) // { tipo: 'ok' | 'erro', texto, recurso? }

  const campos = { Nome: nome.trim(), 'E-mail': email.trim(), 'Instituição': instituicao.trim(), 'Descrição': descricao.trim() }

  function cancelar() {
    setNome('')
    setEmail('')
    setInstituicao('')
    setDescricao('')
    setAviso(null)
  }

  async function cadastrar(evento) {
    evento.preventDefault()
    if (!campos.Nome || !campos['E-mail'] || !campos['Instituição'] || !campos['Descrição'] || !emailValido(campos['E-mail'])) {
      setAviso({ tipo: 'erro', texto: 'Preencha todos os campos obrigatórios e indique um e-mail válido.' })
      return
    }
    setAEnviar(true)
    setAviso(null)
    try {
      await registar('/inscricoes', { nome, email, instituicao, descricao }, INTIC.email, ASSUNTO, campos)
      cancelar()
      setAviso({ tipo: 'ok', texto: 'Cadastro enviado com sucesso. Obrigado!' })
    } catch (erro) {
      if (erro.estado >= 400 && erro.estado < 500) setAviso({ tipo: 'erro', texto: erro.message })
      else setAviso({ tipo: 'erro', texto: 'Não foi possível enviar agora.', recurso: true })
    }
    setAEnviar(false)
  }

  return (
    <form className="form cadastro" onSubmit={cadastrar} noValidate>
      <label>
        Nome
        <input type="text" value={nome} onChange={(e) => setNome(e.target.value)} autoComplete="name" />
      </label>
      <label>
        E-mail
        <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" required />
      </label>
      <label>
        Instituição
        <input type="text" value={instituicao} onChange={(e) => setInstituicao(e.target.value)} autoComplete="organization" />
      </label>
      <label>
        Descrição
        <textarea
          rows="4"
          value={descricao}
          onChange={(e) => setDescricao(e.target.value)}
          placeholder="Breve descrição sobre si e o seu interesse no evento"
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

export default CadastroParticipante