// Componente reutilizável: evita repetir o título e a estrutura em cada secção.
// Recebe "props" (id, rotulo, titulo, intro, alt) e mostra o conteúdo que estiver dentro dele (children).
function Secao({ id, rotulo, titulo, intro, alt, children }) {
  return (
    <section id={id} className={alt ? 'section section-alt' : 'section'}>
      <div className="container">
        <header className="section-head">
          {/* Pequena etiqueta por cima do título (opcional) */}
          {rotulo && <span className="section-rotulo">{rotulo}</span>}
          <h2>{titulo}</h2>
          {/* Só mostra a introdução se ela existir */}
          {intro && <p className="section-intro">{intro}</p>}
        </header>
        {children}
      </div>
    </section>
  )
}

export default Secao
