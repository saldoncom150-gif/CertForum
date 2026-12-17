// Estado de "administrador": quem tem a chave certa vê os botões de adicionar/remover.
import { useSyncExternalStore } from 'react'
import { lerChave } from './api'

const subscrever = (aviso) => {
  window.addEventListener('certforum-admin', aviso)
  return () => window.removeEventListener('certforum-admin', aviso)
}

// true quando há uma chave de administração guardada neste separador
export const useAdmin = () => useSyncExternalStore(subscrever, () => lerChave() !== '')
