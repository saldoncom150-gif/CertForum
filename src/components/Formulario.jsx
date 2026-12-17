// Formulário de contacto (nome, e-mail e mensagem).
// Ainda não há servidor: depois de validar, abre o programa de e-mail do utilizador.
import { useState } from 'react'
import { INTIC } from '../data/dados'

function Formulario() {
  // Um estado para cada campo do formulário
  const [nome, setNome] = useState('')
  const [email, setEmail] = useState('')
  const [mensagem, setMensagem] = useState('')
  // Texto de aviso mostrado por baixo do botão
  const [aviso, setAviso] = useState('')

  // Executa quando o utilizador carrega em "Enviar"
  function enviar(evento) {
    evento.preventDefault() // impede a página de recarregar

    // Validação simples: campos vazios ou e-mail sem "@"
    if (nome.trim() === '' || mensagem.trim() === '' || !email.includes('@')) {
      setAviso('Preencha todos os campos correctamente.')
      return
    }

    // Monta o link mailto com o assunto e o corpo da mensagem
    const assunto = encodeURIComponent('Contacto CertForum - ' + nome)
    const corpo = encodeURIComponent(mensagem + '\n\nDe: ' + nome + ' (' + email + ')')
    window.location.href = 'mailto:' + INTIC.email + '?subject=' + assunto + '&body=' + corpo

    setAviso('A abrir o seu programa de e-mail...')
    setNome('')
    setEmail('')
    setMensagem('')
  }

  return (
    <form className="form" onSubmit={enviar}>
      <label>
        Nome
        <input type="text" value={nome} onChange={(e) => setNome(e.target.value)} />
      </label>
      <label>
        E-mail
        <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} />
      </label>
      <label>
        Mensagem
        <textarea rows="4" value={mensagem} onChange={(e) => setMensagem(e.target.value)} />
      </label>
      <button type="submit" className="btn btn-primary">Enviar</button>
      <p className="form-status">{aviso}</p>
    </form>
  )
}

export default Formulario
