// Modelos das mensagens automáticas enviadas quando um cadastro é aprovado ou rejeitado.
// O nome da pessoa é inserido automaticamente ("Caro(a) Nome, ...").
const EVENTO = 'CertForum'
const ORGANIZACAO = 'INTIC'

const primeiroNome = (nome) => String(nome || '').trim().split(/\s+/)[0] || ''

// tipo: 'orador' | 'participante'; estado: 'aprovado' | 'rejeitado'
export function montarMensagem({ tipo, estado, nome, motivo }) {
  const quem = String(nome || '').trim()
  const saudacao = `Caro(a) ${quem},`
  // concordância em português: "a sua candidatura ... APROVADA" / "o seu cadastro ... APROVADO"
  const orador = tipo === 'orador'
  const o = orador ? 'a' : 'o'
  const candidatura = orador ? 'candidatura como orador' : 'cadastro como participante'
  const assinatura = `Com os melhores cumprimentos,\nEquipa ${EVENTO} · ${ORGANIZACAO}`

  if (estado === 'aprovado') {
    const proximo = tipo === 'orador'
      ? 'A nossa equipa entrará em contacto brevemente para combinar os detalhes da sua intervenção.'
      : 'Em breve receberá mais informações sobre o programa e a sua participação no evento.'
    return {
      assunto: `${EVENTO}: a sua ${tipo === 'orador' ? 'candidatura' : 'inscrição'} foi aprovada`,
      texto: `${saudacao}\n\nTemos o prazer de informar que ${o === 'a' ? 'a sua' : 'o seu'} ${candidatura} no ${EVENTO} foi APROVAD${o.toUpperCase()}.\n\n${proximo}\n\nObrigado pelo interesse e até breve, ${primeiroNome(quem)}!\n\n${assinatura}`,
    }
  }

  const extra = String(motivo || '').trim()
  return {
    assunto: `${EVENTO}: resposta à sua ${tipo === 'orador' ? 'candidatura' : 'inscrição'}`,
    texto: `${saudacao}\n\nAgradecemos o seu interesse no ${EVENTO}. Após análise, lamentamos informar que ${o === 'a' ? 'a sua' : 'o seu'} ${candidatura} foi REJEITAD${o.toUpperCase()}.\n\n${extra ? `Motivo: ${extra}\n\n` : ''}Agradecemos a sua disponibilidade e esperamos poder contar consigo em próximas edições.\n\n${assinatura}`,
  }
}
