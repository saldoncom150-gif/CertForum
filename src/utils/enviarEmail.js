// Utilitários para enviar o cadastro por e-mail.
// Usa o serviço gratuito FormSubmit (https://formsubmit.co), que não precisa de servidor próprio.
// NOTA: no primeiro envio o FormSubmit manda um e-mail de ativação para o endereço de destino;
// é preciso clicar no link de confirmação uma única vez.

// Verifica se o e-mail tem um formato válido
export function emailValido(email) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email || '')
}

// Monta o texto da mensagem a partir dos campos { Nome, Apelido, email }
function montarCorpo(campos) {
  return Object.entries(campos)
    .map(([chave, valor]) => chave + ': ' + valor)
    .join('\n')
}

// Link mailto: usado como alternativa quando o envio automático falha
export function linkEmail(destino, assunto, campos) {
  return (
    'mailto:' + destino +
    '?subject=' + encodeURIComponent(assunto) +
    '&body=' + encodeURIComponent(montarCorpo(campos))
  )
}

// Envia os dados para o e-mail do INTIC. Lança erro se falhar.
export async function enviarParaIntic(destino, assunto, campos) {
  const resposta = await fetch('https://formsubmit.co/ajax/' + encodeURIComponent(destino), {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
    body: JSON.stringify({ ...campos, _subject: assunto, _template: 'table', _captcha: 'false' }),
  })
  const dados = await resposta.json().catch(() => ({}))
  if (!resposta.ok || dados.success === 'false' || dados.success === false) {
    throw new Error('Falha ao enviar o e-mail')
  }
}
