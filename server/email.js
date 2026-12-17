// Envio de e-mail (SMTP) com nodemailer.
// Configurar no .env: SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASS e (opcional) SMTP_FROM, SMTP_SECURE.
// Sem SMTP configurado o servidor NÃO falha: a decisão fica guardada e a mensagem fica registada
// como "nao_configurado", para o administrador a poder enviar por outro meio.
import nodemailer from 'nodemailer'

const { SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASS, SMTP_FROM, SMTP_SECURE } = process.env

export const smtpConfigurado = Boolean(SMTP_HOST && SMTP_USER && SMTP_PASS)

const porta = Number(SMTP_PORT) || 587
const transporte = smtpConfigurado
  ? nodemailer.createTransport({
      host: SMTP_HOST,
      port: porta,
      secure: SMTP_SECURE ? SMTP_SECURE === 'true' : porta === 465,
      auth: { user: SMTP_USER, pass: SMTP_PASS },
      connectionTimeout: 10_000,
      greetingTimeout: 10_000,
      socketTimeout: 15_000,
    })
  : null

// Devolve { estado: 'enviado' | 'falhou' | 'nao_configurado', erro? }. Nunca lança erro.
export async function enviarEmail({ para, assunto, texto }) {
  if (!transporte) return { estado: 'nao_configurado' }
  try {
    await transporte.sendMail({
      from: SMTP_FROM || `CertForum · INTIC <${SMTP_USER}>`,
      to: para,
      subject: assunto,
      text: texto,
    })
    return { estado: 'enviado' }
  } catch (erro) {
    console.error('Falha ao enviar e-mail:', erro.message)
    return { estado: 'falhou', erro: String(erro.message || erro).slice(0, 300) }
  }
}
