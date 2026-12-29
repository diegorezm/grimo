# Registro das operações de tratamento (LGPD art. 37)

Versão simplificada para agente de tratamento de pequeno porte (Res. CD/ANPD 2/2022).
Atualize quando surgir um dado, finalidade ou fornecedor novo, e ajuste a Política de Privacidade
(`apps/web/src/features/legal/components/privacy.tsx`) junto.

Controlador e encarregado: veja "Dados do controlador" em [README.md](README.md).

| Operação | Dados | Titulares | Finalidade | Base legal | Onde fica | Retenção |
| --- | --- | --- | --- | --- | --- | --- |
| Conta e login | email, hash da senha, nome, foto (Google/Apple), sessões (IP, user agent) | usuários | criar e manter a conta, autenticar | execução de contrato (art. 7º V) | Convex (componente Better Auth) | até excluir a conta; sessões até expirar |
| Idade | só a data da confirmação de 16+ (`users.ageConfirmedAt`) ou da recusa (`ageRejectedAt`) | usuários | cumprir a idade mínima (ECA Digital) | obrigação legal (art. 7º II) | Convex `users` | até excluir a conta |
| Perfil | @, nome, bio, gêneros, meta, fuso horário (`users.timeZone`, enviado pelo app para contar meses e anos de leitura); opcionais: pronomes, cor da capa, música do perfil (título, artista e link, sem player embutido; o servidor lê a página do link e guarda uma cópia da capa no armazenamento do Convex, apagada ao trocar a música ou excluir a conta), livros de cabeceira, citação destacada e cartões visíveis (`users.pronouns`, `profileColor`, `profileSong`, `favoriteBookIds`, `featuredQuoteId`, `profileShows`) | usuários | perfil público | execução de contrato | Convex `users`, `readingGoals` | até excluir a conta |
| Leitura | estantes, páginas, avaliações (nota e sentimentos de uma lista fixa), sentimentos marcados por página (diário de leitura), datas (também das leituras anteriores, nas releituras), sessões de leitura (início, fim, páginas) | usuários | estantes, estatísticas, ofensiva, feed | execução de contrato | Convex `shelfEntries`, `pastReadings`, `readingLogs`, `readingSessions`, `activities` | até excluir a conta |
| Conteúdo social | posts, comentários, curtidas, follows, pedidos para seguir (perfil privado), menções e notificações | usuários | rede social | execução de contrato | Convex `posts`, `postComments`, `postLikes`, `follows`, `followRequests`, `activities`, `notifications` | até o usuário apagar ou excluir a conta |
| Listas de livros (recurso removido) | nome, descrição, livros e notas | usuários | não há mais; os dados existentes são apagados por `migrations.dropLists` | execução de contrato | Convex `lists`, `listItems` (a remover do schema) | apagados na migração |
| Estantes do leitor | estantes que o leitor cria (nome, pública ou só para ele, aparência e ordem dos livros: `shelfTags`; de "Todos os meus livros": `users.shelfStyle`, `users.shelfOrder`; onde o leitor pôs cada livro e enfeite ao arrumar com a mão: `shelfArrangements`) e quais livros estão nelas (`shelfEntries.tagIds`); as antigas estantes salvas (`savedShelves`) viram estantes na migração `savedShelvesToShelves` | usuários | organizar os livros (ex.: estante física); estantes públicas no perfil mostram só livros lidos e em leitura | execução de contrato | Convex `shelfTags`, `shelfEntries`, `shelfArrangements` | até apagar a estante ou excluir a conta |
| Lojinha | folhas ganhas por ler (dia, livro terminado ou resenhado, quantidade: `leafEarnings`; saldo: `users.leaves`) e enfeites trocados por elas (`shopItems`); sem dinheiro de verdade | usuários | enfeitar as estantes | execução de contrato | Convex `leafEarnings`, `shopItems`, `users` | até excluir a conta |
| Livros cadastrados à mão | título, autores, páginas, ano e quem cadastrou | usuários | catálogo de livros que o Open Library não tem (com revisão) | execução de contrato | Convex `books` (`createdBy`, `reviewStatus`) | não aprovados: até excluir a conta; aprovados ficam no catálogo, sem o autor do cadastro |
| Importação de estantes | livros do arquivo do Goodreads (título, autores, ISBN, estante, nota, data de leitura, páginas); resumo e títulos não encontrados | usuários | trazer a biblioteca de outro app | execução de contrato | Convex `imports`, `importRows` (linhas apagadas conforme são processadas) | resumo até excluir a conta |
| Juntos (leitura em grupo) | grupos em que participa, data de entrada, mensagens com o % do livro em que estava | usuários | ler em grupo, conversa sem spoiler | execução de contrato | Convex `groups`, `groupMembers`, `groupMessages` | até sair do grupo, apagar a mensagem ou excluir a conta (o último a sair apaga o grupo) |
| Bloqueios | quem bloqueou quem | usuários | segurança | legítimo interesse (art. 7º IX) | Convex `blocks` | até desbloquear ou excluir a conta |
| Denúncias | denunciante, alvo, motivo, cópia do conteúdo | usuários e terceiros | moderação, defesa | legítimo interesse; exercício regular de direitos (art. 7º VI) | Convex `reports` | mantidas após exclusão, sem o denunciante; a cópia do conteúdo e os detalhes são apagados 180 dias depois de a denúncia ser fechada (cron `eraseOldReportText`) |
| Suspensões | data, prazo (`suspendedUntil`) e motivo (`suspendReason`), lido pelo suspenso | usuários | aplicar a moderação e dar ciência ao suspenso | legítimo interesse; exercício regular de direitos (art. 7º VI) | Convex `users` | até excluir a conta (o motivo some ao reabilitar) |
| Histórico de moderação | quem agiu (admin/moderador), ação, alvo, data e detalhe (duração e motivo) | usuários e terceiros | prestar contas das ações e defesa | legítimo interesse; exercício regular de direitos (art. 7º VI) | Convex `moderationLog` | mantido após exclusão, sem vínculo com as contas |
| Selo de equipe | papel (`users.role`: admin ou moderador), exibido no perfil e nas publicações | membros da equipe | transparência: todos sabem quem modera | execução de contrato; ciência no convite | Convex `users` | até a pessoa sair da equipe ou excluir a conta |
| Convites de moderação | convidado, admin que convidou, datas e resposta | usuários | escolher moderadores (convite nominal, vale 24 h) | legítimo interesse (art. 7º IX) | Convex `moderatorInvites` | do convidado: até excluir a conta; o vínculo com o admin cai se ele excluir a conta |
| Aceites | documento, versão, data, origem | usuários | prova do aceite | exercício regular de direitos | Convex `legalAcceptances` | até excluir a conta |
| Pagamentos (Grimo Plus e lojinha) | cliente no Stripe (`users.stripeCustomerId`, email e id do leitor); assinatura (estado, plano, fim do período: `subscriptions`); compras da lojinha (item, valor, estado: `purchases`); eventos já processados (`stripeEvents`, sem dados pessoais). Cartão e endereço de cobrança ficam só no Stripe | usuários que compram | cobrar e liberar o que foi comprado | execução de contrato (art. 7º V); guarda de registros de venda (obrigação legal, art. 7º II) | Convex + Stripe | assinatura: até excluir a conta (o customer do Stripe é apagado e a assinatura cancelada); `purchases` ficam sem o leitor como registro de venda; o Stripe guarda faturas pelo prazo legal |
| Monitoramento de erros | erro, stack trace, tela, navegador/aparelho, versão do app e passos antes do erro; sem nome, email, @, IP nem Session Replay (`sendDefaultPii: false`, `beforeSend` tira `user`) | visitantes e usuários | corrigir falhas e manter o serviço estável | legítimo interesse (art. 7º IX) | Sentry | retenção do plano do Sentry (90 dias no gratuito) |
| Armazenamento local | sessão, cache, tema, aviso de cookies | visitantes e usuários | funcionamento | legítimo interesse / execução de contrato | navegador / aparelho | ver Política, seção 7 |

## Operadores e transferência internacional

| Fornecedor | Papel | País | Observação |
| --- | --- | --- | --- |
| Convex, Inc. | banco de dados e servidor | EUA | conferir DPA e localização do deployment de produção |
| Hospedagem da web (a definir: Cloudflare ou outro) | entrega das páginas | — | recebe IP dos visitantes |
| Sentry (Functional Software, Inc.) | monitoramento de erros da web e do mobile (só liga com `VITE_SENTRY_DSN` / `EXPO_PUBLIC_SENTRY_DSN`) | EUA | conferir o DPA; sem PII nem replay |
| Google / Apple | login social (só se o usuário escolher) | EUA | controladores independentes dos próprios dados |
| Resend (a definir) | envio de email de confirmação e de recuperação de senha (só o endereço do usuário e o link) | EUA | só liga com `RESEND_API_KEY`; citar na Política (seção de terceiros) antes de ligar e conferir o DPA |
| Stripe, Inc. (a definir) | pagamentos: checkout e portal hospedados, cobrança e faturas (email do leitor e dados de pagamento, que o Grimo não vê) | EUA | só liga com `STRIPE_SECRET_KEY`; **citar na Política (seção de terceiros) e conferir o DPA antes de ligar em produção** |
| Open Library (Internet Archive) | catálogo e capas | EUA | buscas via servidor; capas carregadas pelo navegador |

## Pendências

- [ ] Conferir o DPA do Convex e se oferece cláusulas compatíveis com a Res. CD/ANPD 19/2024.
- [ ] Definir e registrar o provedor de hospedagem da web.
- [ ] Antes de ligar pagamentos em produção: Stripe na Política (terceiros e transferência), na Política de reembolso/arrependimento (CDC art. 49) e nos Termos (assinatura, renovação, cancelamento), e nota fiscal.
