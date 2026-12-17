// Programa do evento: lê da base de dados e guarda numa "loja" partilhada,
// para o botão "Programa", o ecrã inicial (local e data) e o PDF usarem sempre os mesmos dados.
// Se o servidor estiver em baixo, usa os valores de src/data/dados.js.
import { useSyncExternalStore } from 'react'
import { api } from './api'
import { evento as eventoPadrao, programa as programaPadrao } from '../data/dados'

const lista = (v) => (Array.isArray(v) ? v : v ? [v] : [])

// dados.js -> formato da base de dados (3 colunas; "detalhes" viram linhas extra da actividade)
function padrao() {
  return {
    evento: {
      titulo: eventoPadrao.titulo, local: eventoPadrao.local, data: eventoPadrao.data, intro: eventoPadrao.intro,
    },
    linhas: programaPadrao.map((i) =>
      i.dia
        ? { tipo: 'dia', hora: '', actividade: i.dia, intervenientes: '' }
        : {
            tipo: 'linha', hora: i.hora || '',
            actividade: [i.actividade, ...lista(i.detalhes)].filter(Boolean).join('\n'),
            intervenientes: lista(i.intervenientes).join('\n'),
          },
    ),
  }
}

let estado = { ...padrao(), carregado: false }
let aCarregar = null
const ouvintes = new Set()
const mudou = () => ouvintes.forEach((f) => f())

function definir(dados) {
  estado = { evento: { ...estado.evento, ...dados.evento }, linhas: dados.linhas, carregado: true }
  mudou()
}

export function carregarPrograma() {
  if (!aCarregar) {
    aCarregar = api('/programa')
      .then((d) => definir(d))
      .catch(() => {
        estado = { ...estado, carregado: true } // fica com os valores de reserva
        mudou()
      })
  }
  return aCarregar
}

export async function guardarPrograma(dados) {
  const guardado = await api('/programa', { metodo: 'PUT', corpo: dados, admin: true })
  definir(guardado)
}

export function usePrograma() {
  const e = useSyncExternalStore(
    (f) => { ouvintes.add(f); return () => ouvintes.delete(f) },
    () => estado,
  )
  if (!e.carregado) carregarPrograma()
  return e
}

// ---- Formato de apresentação (site, impressão e PDF) ----
// actividade: 1.ª linha = actividade; linhas seguintes = pontos por baixo
// intervenientes: uma linha por nome
export function paraMostrar(linhas) {
  return linhas.map((l) => {
    if (l.tipo === 'dia') return { dia: l.actividade }
    const [primeira = '', ...pontos] = String(l.actividade || '').split('\n').map((t) => t.trim()).filter(Boolean)
    return {
      hora: l.hora,
      actividade: primeira,
      detalhes: pontos,
      intervenientes: String(l.intervenientes || '').split('\n').map((t) => t.trim()).filter(Boolean),
    }
  })
}

export const colunas = eventoPadrao.colunas
export const logo = eventoPadrao.logo
export const ficheiroPdf = eventoPadrao.ficheiroPdf
