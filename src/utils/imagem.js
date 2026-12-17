// Reduz uma imagem antes de a enviar (fica leve para o servidor e para quem vê o site, mesmo com dados móveis).
// Devolve um Blob. "png" mantém a transparência (bom para logótipos); "jpeg" é mais pequeno (bom para fotos).
export function reduzirImagem(ficheiro, { lado = 1200, tipo = 'jpeg', qualidade = 0.84 } = {}) {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(ficheiro)
    const img = new Image()
    img.onload = () => {
      URL.revokeObjectURL(url)
      const escala = Math.min(1, lado / Math.max(img.naturalWidth, img.naturalHeight))
      const canvas = document.createElement('canvas')
      canvas.width = Math.max(1, Math.round(img.naturalWidth * escala))
      canvas.height = Math.max(1, Math.round(img.naturalHeight * escala))
      const ctx = canvas.getContext('2d')
      if (tipo === 'jpeg') {
        ctx.fillStyle = '#ffffff' // JPEG não tem transparência
        ctx.fillRect(0, 0, canvas.width, canvas.height)
      }
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height)
      canvas.toBlob(
        (b) => (b ? resolve(b) : reject(new Error('Não foi possível processar a imagem.'))),
        'image/' + tipo,
        qualidade,
      )
    }
    img.onerror = () => {
      URL.revokeObjectURL(url)
      reject(new Error('Imagem inválida. Use PNG, JPG ou WebP.'))
    }
    img.src = url
  })
}

// "2026-12-15" -> "15 de dezembro de 2026"
export function formatarData(iso) {
  const [a, m, d] = String(iso || '').split('-').map(Number)
  if (!a) return ''
  return new Date(a, m - 1, d).toLocaleDateString('pt-PT', { day: 'numeric', month: 'long', year: 'numeric' })
}

// "2026-12-15" -> "15 dez 2026" (versão curta, para os cartões)
export function formatarDataCurta(iso) {
  const [a, m, d] = String(iso || '').split('-').map(Number)
  if (!a) return ''
  return new Date(a, m - 1, d).toLocaleDateString('pt-PT', { day: 'numeric', month: 'short', year: 'numeric' }).replace(/\./g, '')
}
