// Comunicação com o servidor (API em /api). Tudo o que vai à base de dados passa por aqui.
const CHAVE = 'certforum-admin-key' // chave de administração (só dura enquanto o separador estiver aberto)

export const lerChave = () => {
  try {
    return sessionStorage.getItem(CHAVE) || ''
  } catch {
    return ''
  }
}

export function guardarChave(chave) {
  try {
    if (chave) sessionStorage.setItem(CHAVE, chave)
    else sessionStorage.removeItem(CHAVE)
  } catch {
    /* sem sessionStorage: a chave só vale até recarregar */
  }
  window.dispatchEvent(new Event('certforum-admin'))
}

// Faz um pedido à API. Devolve o JSON; em caso de erro lança Error com .estado (HTTP) e a mensagem do servidor.
// "corpo" pode ser um objecto (vai como JSON) ou FormData (envio de ficheiros).
export async function api(caminho, { metodo = 'GET', corpo, admin = false } = {}) {
  const cabecalhos = {}
  if (admin) cabecalhos['x-admin-key'] = lerChave()
  let body
  if (corpo instanceof FormData) {
    body = corpo
  } else if (corpo !== undefined) {
    cabecalhos['Content-Type'] = 'application/json'
    body = JSON.stringify(corpo)
  }
  let resposta
  try {
    resposta = await fetch('/api' + caminho, { method: metodo, headers: cabecalhos, body })
  } catch {
    const erro = new Error('Sem ligação ao servidor.')
    erro.estado = 0
    throw erro
  }
  const dados = await resposta.json().catch(() => ({}))
  if (!resposta.ok) {
    const erro = new Error(dados.erro || 'Erro no servidor.')
    erro.estado = resposta.status
    throw erro
  }
  return dados
}
