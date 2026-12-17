# CertForum — versão CMS

## O que esta versão acrescenta

O CertForum passa a disponibilizar, no painel de Administração, uma área **Manutenção do site** com ferramentas de gestão de conteúdos (CMS).

### Gestão sem alterar o código
- Criar, editar e remover páginas de conteúdo.
- Adicionar, editar, ordenar e remover ligações do menu principal.
- Editar o título, texto de apresentação e botões da página inicial.
- Editar os três cartões informativos da página inicial.
- Actualizar nome institucional, morada, telefone, e-mail e mapa.
- Actualizar ligações das redes sociais e texto do rodapé.
- Activar/desactivar o modo de manutenção e alterar a mensagem apresentada aos visitantes.

### Outras áreas já administráveis
- Candidaturas de participantes e oradores: consultar, aprovar, reprovar e voltar a pendente.
- Participantes: o e-mail é obrigatório nos novos cadastros.
- Notificações: a aplicação tenta enviar a decisão por e-mail através do Resend, quando configurado.
- Programa, notícias, galeria e patrocinadores: mantêm as ferramentas de gestão já existentes.

## Requisitos

- Node.js 20.19+ (recomendado Node.js 22 LTS)
- PostgreSQL
- Uma conta Resend e um domínio/remetente verificado para envio de notificações por e-mail (opcional durante desenvolvimento).

## Instalação local

1. Extrair o ZIP.
2. Abrir a pasta `CertForumNovo` no VS Code.
3. Copiar `.env.example` para `.env`.
4. Configurar `DATABASE_URL` e definir uma `ADMIN_KEY` forte.
5. No terminal, executar:

```bash
npm install
npm run db:init
npm run build
npm start
```

6. Abrir `http://localhost:3001` (ou a porta definida em `PORT`).

> O comando `npm start` também tenta preparar as tabelas ao iniciar o servidor. `npm run db:init` pode ser usado para preparar a base de dados explicitamente.

## Configuração de e-mail (opcional, para notificações)

No `.env`:

```env
RESEND_API_KEY=re_xxxxxxxxx
EMAIL_FROM=CertForum <notificacoes@oseudominio.mz>
```

O endereço definido em `EMAIL_FROM` deve estar validado no Resend. Sem essa configuração, o estado da candidatura continua a ser actualizado, mas o envio da notificação não será concluído.

## Como gerir o site

1. Abrir o site e seleccionar **Administração** no rodapé.
2. Introduzir a chave definida em `ADMIN_KEY`.
3. No painel, abrir **Manutenção do site**.
4. Utilizar:
   - **Menu de navegação** para gerir as ligações;
   - **Páginas e novos menus** para criar páginas de conteúdo;
   - **Conteúdo geral do site** para editar os textos da página inicial, contactos, redes sociais e rodapé;
   - **Modo de manutenção** para activar ou desactivar o aviso aos visitantes.
5. Guardar as alterações. O site actualiza os conteúdos sem necessidade de editar componentes React.

## Segurança e publicação

- Não publicar nem partilhar o ficheiro `.env`.
- Usar uma `ADMIN_KEY` longa, exclusiva e diferente do valor de exemplo.
- Manter a base de dados PostgreSQL protegida e com cópias de segurança.
- Configurar HTTPS no domínio de produção.
- Para enviar e-mails reais, validar o domínio no Resend.
- Fazer primeiro uma cópia de segurança da base de dados existente antes de actualizar a aplicação.

## Nota sobre validação

O código do servidor foi verificado sintacticamente. A compilação de produção não pôde ser concluída neste ambiente porque a pasta `node_modules` recebida contém uma dependência nativa incompleta do Rolldown/Vite. O ZIP não inclui `node_modules`, `dist` nem `.env`; instale novamente as dependências com `npm install` no ambiente de destino antes de executar `npm run build`.
