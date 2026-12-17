// Regista um cadastro (orador ou participante): guarda na base de dados e avisa o INTIC por e-mail.
// Se o servidor estiver em baixo, usa só o e-mail (como antes), para o cadastro não se perder.
import { api } from './api'
import { enviarParaIntic } from './enviarEmail'

export async function registar(caminho, dados, destino, assunto, campos) {
  try {
    await api(caminho, { metodo: 'POST', corpo: dados })
  } catch (erro) {
    // 4xx = dados inválidos: mostrar a mensagem do servidor
    if (erro.estado >= 400 && erro.estado < 500) throw erro
    // servidor/base de dados indisponível: tenta o envio por e-mail
    await enviarParaIntic(destino, assunto, campos)
    return
  }
  // guardado na base de dados: o e-mail é só um aviso extra (se falhar, não faz mal)
  enviarParaIntic(destino, assunto, campos).catch(() => {})
}
