// Aqui ficam todos os textos e dados do site.
// Para mudar um texto, edita-se só este ficheiro (os componentes não mudam).

// Dados do INTIC (usados nos Contactos e no Rodapé)
export const INTIC = {
  nome: 'INTIC – Instituto Nacional de Tecnologias de Informação e Comunicações',
  morada: '1.º Andar, 437 R. José Mateus, Maputo',
  telefone: '+258 84 364 9222',
  telefoneLink: '+258843649222', // versão sem espaços para o link tel:
  email: 'ncsirt@ncsirt.mz',
  // Endereço do mapa incorporado (iframe) e link para abrir no Google Maps
  mapaEmbed: 'https://www.google.com/maps?q=437+R.+Jos%C3%A9+Mateus,+Maputo&output=embed',
  mapaLink: 'https://www.google.com/maps/search/?api=1&query=437+R.+Jos%C3%A9+Mateus,+Maputo',
}

// Redes sociais (separador "Redes sociais" nos Contactos).
// Quando a página existir, escrever o link em "url" (ex.: 'https://www.facebook.com/...').
// Enquanto "url" for vazio, o cartão mostra "Indisponível de momento".
export const redes = [
  { id: 'linkedin', nome: 'LinkedIn', url: 'https://www.linkedin.com/company/intic-instituto-nacional-de-tecnologias-de-informa%C3%A7%C3%A3o-e-comunica%C3%A7%C3%A3o/posts/?feedView=all' },
  { id: 'facebook', nome: 'Facebook', url: 'https://www.facebook.com/intic.gov.mz/' },
  { id: 'youtube', nome: 'YouTube', url: 'https://www.youtube.com/@inticmoz' },
]

// Ligações do menu: "id" tem de ser igual ao id de cada secção
export const menu = [
  { id: 'inicio', label: 'Início' },
  { id: 'programa', label: 'Programa' },
  { id: 'noticias', label: 'Notícias' },
  { id: 'calls', label: 'Calls' },
  { id: 'galeria', label: 'Galeria' },
  { id: 'participantes', label: 'Participantes' },
  { id: 'contactos', label: 'Contactos' },
]

// Três cartões da secção Início
export const sobre = [
  { titulo: 'Quem organiza', texto: 'O INTIC – Instituto Nacional de Tecnologias de Informação e Comunicações.' },
  { titulo: 'O que é', texto: 'Fórum dedicado à cooperação, partilha de conhecimento e boas práticas em cibersegurança.' },
  { titulo: 'Para quem', texto: 'Equipas técnicas, gestores de TI, reguladores, academia e sector privado.' },
]

// ============================================================
// PROGRAMA - valores INICIAIS
// Estes dados só servem para a primeira vez (são copiados para a base de dados)
// e como reserva se o servidor estiver em baixo.
// Depois disso o programa edita-se no próprio site: Administração > Programa > Editar.
// ============================================================
export const evento = {
  // Ícone/logótipo (ficheiro em public/img/). Tem de ter o fundo transparente ou escuro.
  // O logótipo já traz o nome da instituição, por isso não se repete o texto por baixo.
  logo: '/img/logo-intic.png',
  titulo: 'Proposta de Programa do CertForum – Fórum de Cibersegurança',
  local: 'Cidade de Maputo',
  data: 'Data a confirmar',
  intro: 'Conteúdo provisório: horários e intervenientes a confirmar com o INTIC.',
  // Títulos das 3 colunas da tabela
  colunas: ['Horas', 'Actividade', 'Intervenientes'],
  // Nome do ficheiro PDF descarregado
  ficheiroPdf: 'Programa-CertForum.pdf',
}

// Linhas iniciais da tabela.
//   { hora, actividade, intervenientes }   -> linha normal (intervenientes: texto ou lista)
//   detalhes: (opcional) pontos por baixo da actividade
//   { dia: 'Dia 2' }                        -> faixa que separa os dias
export const programa = [
  { dia: 'Dia 1' },
  { hora: '08:00 – 09:00', actividade: 'Chegada e registo dos participantes', intervenientes: 'Protocolo' },
  { hora: '09:00 – 09:05', actividade: 'Entoação do Hino Nacional', intervenientes: 'Todos' },
  { hora: '09:05 – 09:10', actividade: 'Apresentação do programa', intervenientes: 'Mestre de Cerimónias' },
  {
    hora: '09:10 – 09:40',
    actividade: 'Abertura oficial do CertForum',
    intervenientes: ['Representante do INTIC', 'Entidade convidada (a confirmar)'],
  },
  {
    hora: '09:40 – 10:30',
    actividade: 'Painel: panorama da cibersegurança em Moçambique',
    detalhes: ['Tema e oradores a definir'],
    intervenientes: 'Painelistas (a confirmar)',
  },
  { hora: '10:30 – 11:00', actividade: 'Pausa para café', intervenientes: 'Organização' },
  { dia: 'Dia 2' },
  {
    hora: '09:00 – 12:00',
    actividade: 'Workshops técnicos',
    detalhes: ['Resposta a incidentes', 'Casos práticos'],
    intervenientes: 'Equipa técnica do NCSIRT',
  },
  { hora: '16:00 – 16:30', actividade: 'Encerramento: conclusões e próximos passos', intervenientes: 'Representante do INTIC' },
]

// Participantes: lista INICIAL. Depois de o site estar no ar, os participantes
// adicionam-se e removem-se no próprio site (secção Participantes), sem mexer no código.
// Escrever false para esconder os botões de adicionar/remover aos visitantes.
export const config = {
  edicaoParticipantes: true,
  edicaoGaleria: true, // false esconde os botões de adicionar/remover fotos e vídeos
}

// Calls (secção Calls). "formulario" escolhe o formulário do cartão: 'orador' ou 'participante'.
// Os dados do cadastro são enviados para INTIC.email (ver mais acima).
//   estado: etiqueta no topo do cartão ('Em breve', 'Aberta', 'Encerrada'...)
//   pontos: lista curta de destaques mostrada no cartão
//   botao: texto do botão que abre o formulário
export const calls = [
  {
    id: 'oradores',
    estado: 'Em breve',
    titulo: 'Oradores',
    texto:
      'Período em que especialistas ou profissionais podem enviar ideias de temas para darem uma palestra, apresentarem um projeto ou orientarem um workshop no evento. A organização avalia essas propostas e escolhe as melhores para a agenda oficial.',
    pontos: ['Palestras e painéis', 'Apresentação de projectos', 'Workshops práticos'],
    prazo: 'a definir',
    botao: 'Candidatar-me como orador',
    formulario: 'orador',
  },
  {
    id: 'participantes',
    estado: 'Em breve',
    titulo: 'Participante',
    texto: 'Cadastre-se para participar no evento. A organização do INTIC recebe o seu registo por e-mail.',
    pontos: ['Registo simples e rápido', 'Dados enviados ao INTIC', 'Profissionais, instituições e academia'],
    prazo: 'a definir',
    botao: 'Fazer o meu cadastro',
    formulario: 'participante',
  },
]

// Passos mostrados por baixo dos cartões da secção Calls
export const passosCalls = [
  { titulo: 'Escolha a call', texto: 'Orador ou participante, conforme o seu interesse.' },
  { titulo: 'Preencha o formulário', texto: 'Leva poucos minutos e não precisa de criar conta.' },
  { titulo: 'A organização avalia', texto: 'O INTIC recebe o seu registo por e-mail.' },
]

// Galeria - separador FOTOS.
// As fotos também se adicionam e removem no próprio site (botão "+ Adicionar fotos").
// Esta lista é só para fotos fixas que já estão na pasta do projecto.
// Para adicionar uma foto: pôr o ficheiro em public/img/galeria/ e acrescentar uma linha:
//   { src: '/img/galeria/foto3.jpg', alt: 'Descrição da foto' },
// Só aparecem as fotos que estão nesta lista (não há quadrados vazios).
export const galeria = [
  { src: '/img/galeria/foto1.jpeg', alt: 'Abertura do fórum – foto 1' },
  { src: '/img/galeria/foto2.jpg', alt: 'Abertura do fórum – foto 2' },
]

// Galeria - separador VÍDEOS.
// Os vídeos adicionam-se no próprio site (botão "+ Adicionar vídeos"), por isso esta lista começa vazia.
// (Opcional, para um vídeo fixo: { src: '/videos/video1.mp4', capa: '', titulo: 'Vídeo 1' })
export const videos = []

// Participantes: a lista começa VAZIA.
// Adicionam-se e removem-se no próprio site (secção Participantes), sem mexer no código.
export const participantes = []
