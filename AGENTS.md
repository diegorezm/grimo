# AGENTS.md

Guia para agentes trabalhando neste repositório. Leia inteiro antes de mudar código.
Contexto de produto no [README.md](README.md); stack, estrutura, setup completo e deploy em [Setup e deploy](#setup-e-deploy).

## Mapa rápido

| Preciso mexer em…                        | Onde                                         |
| ---------------------------------------- | -------------------------------------------- |
| Regra de negócio, schema Zod, constante  | `packages/core/src/<domínio>/`               |
| Tabela / índice                          | `packages/backend/convex/schema.ts`          |
| Query / mutation / action                | `packages/backend/convex/<feature>.ts` (+ `convex/model/`) |
| Auth (servidor)                          | `packages/backend/convex/auth.ts`, `http.ts`, `auth.config.ts` |
| Hook de dados (web **e** mobile)         | `packages/client/src/features/<feature>/hooks.ts` |
| Cache (persistência, ponte Convex)       | `packages/client/src/lib/` (`query.ts`, `convex-cache.ts`, `provider.tsx`) |
| Cor / espaçamento / fonte                | `packages/tokens/src/index.ts` + `pnpm tokens:generate` |
| Tela web                                 | `apps/web/src/routes/` (fina) → `apps/web/src/features/` |
| Tela mobile                              | `apps/mobile/src/app/` (fina) → `apps/mobile/src/features/` |
| Dados de exemplo                         | `packages/backend/convex/seed.ts` + `model/seedData.ts` |
| Landing page (visitante)                 | `apps/web/src/features/landing/` (rota `/welcome`; `/` deslogado cai nela) |
| Onboarding (primeiro acesso)             | `apps/web/src/features/onboarding/` (`/onboarding` + checklist), `useOnboardingChecklist` no client |
| Juntos (ler em grupo)                    | `convex/groups.ts` + `model/groups.ts`, `@grimo/core` `groups/`, web `features/groups` (`/juntos`, convite público `/j/<código>`), mobile aba `juntos` + `group/[id]` |
| Visual da estante (modelos, cores, enfeites, estilos prontos) | `@grimo/core` `shelves/style.ts` (opções, presets, `layoutBookcase`), tokens `shelfMaterials`, mobile `features/shelves/bookcase/` + `customize-sheet.tsx`, web `features/shelves/bookcase/` + `customize-panel.tsx`; salvo por `bookshelves.setStyle` |
| Lombada na cor da capa                   | `@grimo/core` `shelves/palette.ts` (`spinePalette`), cron `books.paintSpines` (lê a capa uma vez, grava `books.spine`), sai em `withBooks` como `spine` |
| Desenho dos livros e onde cada um fica | `@grimo/core` `shelves/paint.ts` (cores e luz), `arrange.ts` (tamanhos, regras do que cabe), `bookcase.ts` (arrumação automática e peças), mobile e web `bookcase/book.tsx` |
| "Arrumar com a mão", enfeites conquistados, shelfie | `bookshelves.arrange` (tabela `shelfArrangements`) / `bookshelves.decor` + `model/decor.ts`, `@grimo/core` `shelves/arrange.ts` e `decor.ts`, mobile `bookcase.tsx` (arrastar), `arrange-tray.tsx`, `shelfie-sheet.tsx` |
| Lojinha (folhas, preços, datas) | `@grimo/core` `shelves/shop.ts` (preços, épocas, quanto vale ler), `convex/shop.ts` + `model/leaves.ts` (ganhar), mobile `shop.tsx` (`/shop`), web `/lojinha`; imagens em `packages/tokens/assets/decor` |
| Importar estantes (Goodreads)            | `@grimo/core` `imports/` (lê o CSV), `convex/imports.ts` (Open Library em lotes, `importToShelf` sem feed), web `/importar` |
| Moderação (denúncias, livros cadastrados) | `convex/moderation.ts` (`queue`, `act`, `decideBook`, `log`; convites de moderador em `convex/moderators.ts` (24 h, só admin convida); papéis também via `npx convex run moderation:setAdmin` / `setModerator`; suspensão com prazo e motivo; limites em `canModerate`), web `/admin` |
| Pagamentos (Grimo Plus, lojinha, Stripe) | `@grimo/core` `billing/` (catálogo de preços e itens), `convex/billing.ts` (checkout, portal, webhook `applyEvent`), `model/billing.ts` (`requirePlus`, `requireItem`), `model/stripe.ts`, rota HTTP `/stripe/webhook` em `http.ts`, web `/settings/plan`; ver [Pagamentos](#pagamentos-stripe) |
| Variável do deployment (SITE_URL…)       | `packages/backend/convex/model/env.ts` + `npx convex env set` |
| LGPD, termos, idade (16+), App Store     | `docs/legal/README.md` (decisões e checklist: leia antes de mexer em cadastro ou dados pessoais) |

## Arquitetura

```
apps/web|mobile → @grimo/client (hooks TanStack Query) → ConvexCache (ponte) → Convex (WebSocket)
                        │                                                         │
                        └─ cache persistido (localStorage / MMKV)                  ├─ convex/*.ts (queries, mutations, actions)
                                                                                  ├─ convex/model/* (regras de acesso a dados)
                                                                                  ├─ @grimo/core (Zod + regras puras)
                                                                                  └─ componente Better Auth (/api/auth no site URL)
```

- Backend: **Convex Cloud** (`packages/backend`). Não há mais Hono, Drizzle, migrações, D1/R2 nem
  runtime self-host. O schema do Convex é a fonte de verdade; mudou o schema, o `convex dev`
  aplica (dados novos precisam de default ou de migração com `@convex-dev/migrations`).
- Os tipos fluem do backend para os clientes via `api` (`@grimo/backend`) e `FunctionReturnType`.
  **Não** crie tipos de resposta à mão.
- Auth: Better Auth rodando dentro do Convex (componente `@convex-dev/better-auth`), email/senha e
  Google. A web usa o plugin cross-domain (cookie no localStorage); o mobile usa `expoClient`
  (cookie no SecureStore, scheme `grimo://`). O JWT do Better Auth autentica o cliente Convex.
- Entrar com Google: `socialProviders.google` só liga com `GOOGLE_CLIENT_ID`/`GOOGLE_CLIENT_SECRET`
  no deployment; `auth.providers` diz aos clientes, que mostram o botão desabilitado se não houver.
- Entrar e criar conta são o mesmo formulário (`continueWithEmail` no client): tenta entrar; se o
  email + senha não for uma conta, cria uma. Nome e @ não vão no cadastro: conta nova nasce com
  `setupDone: false` (`me.needsSetup`) e o onboarding pede nome (o do Google, se veio de lá) e @.
- O @ é do app, não do Better Auth (sem o plugin `username`): fica em `users.username`, único,
  validado e gravado por `users.completeSetup`; `users.usernameAvailable` dá o retorno ao vivo.
- Todo input do usuário passa por schema Zod do core (`emailCredentialsSchema`,
  `setupProfileSchema`, `updateProfileSchema`…), no cliente e de novo no servidor (`parse`), com
  mensagens em pt-BR (`firstIssue`). Formulários usam `noValidate`: quem valida é o schema.
- Ativação = livro na estante "Lendo" com a página marcada. O cadastro leva ao `/onboarding`
  (nome e @ → livro → página → meta, com 12 pré-selecionado) e o painel mostra "Primeiros passos"
  até tudo estar feito. No mobile, `needsSetup` mostra a tela `setup` antes das abas. Não adicione tour de funcionalidades: o onboarding faz o usuário usar o produto.
- Não há mais modos de instância (pessoal/comunidade): é uma instância só, social, com cadastro
  aberto.

## Cache: a regra mais importante

O cache forte e persistido é parte central da experiência. **Nenhuma mudança pode regredir isto:**

- **Todo dado de tela passa pelo TanStack Query.** Nunca use `useQuery` de `convex/react` em
  telas: use os hooks de `@grimo/client`. Cada leitura tem uma fábrica (`shelfQuery()`,
  `bookQuery(id)`…) feita com `convexQuery(fn, args, auth)`; o hook só a envolve, e os loaders
  das rotas web usam a mesma fábrica para pré-carregar (`queryClient.prefetchQuery(...)`, sem
  `await`).
- **O cache inteiro é persistido** (web: `localStorage`; mobile: MMKV, um por deployment) por 7
  dias e restaurado no próximo acesso: as telas renderizam do cache **antes de qualquer rede**,
  inclusive sem conexão. Mudou o formato de uma resposta? Suba `CACHE_VERSION`
  (`packages/client/src/lib/query.ts`).
- **A ponte (`ConvexCache`, `lib/convex-cache.ts`)** grava os resultados das subscriptions do Convex
  no cache do TanStack. Uma query só é assinada enquanto algum componente a usa (+60 s) e só
  depois que a auth permite: `"required"` (precisa estar logado; espera a auth do Convex) ou
  `"optional"` (pública mas personalizada, espera a auth se resolver). Assim o cache restaurado
  nunca é trocado por um resultado "deslogado" nem gera erro falso de sessão.
- Queries do Convex têm `staleTime: Infinity`: quem as mantém frescas é a subscription. Não
  invalide queries do Convex em mutations. `staleTimes` só vale para o que não é Convex (busca de
  livros via action: 24 h; sessão: 5 min).
- **Mutações são otimistas**: `onMutate` aplica a mudança no cache com `patchQueries` (funciona
  offline e em queries que não estão na tela) e devolve o rollback; `onError` desfaz. Enquanto há
  mutação pendente a ponte segura os resultados do servidor e aplica tudo quando ela termina (sem
  "piscar" o valor antigo). Veja `useUpdateShelfEntry`, `useToggleLike`, `useToggleFollow`.
- Listas crescem por `limit` (`useGrowingList`: 20, 40, 60…), não por cursor: uma query reativa
  por lista, e a primeira página fica no cache persistido.
- Login e logout limpam o cache (`createAppCache`: web `clearCacheForSignIn/ForSignOut` de
  `@/lib/api`; mobile `useAppCache()`). No logout a persistência fica desligada até o próximo
  login: telas ainda montadas (e o JWT do Convex, que vive mais que a sessão) não regravam nada.
  Sessão rejeitada pelo servidor (401 do Better Auth ou `UNAUTHENTICATED` de uma query) limpa o
  cache e volta ao login. **Erro de rede não é logout**: offline o app segue no cache (web: o
  guard usa a última sessão salva pelo plugin cross-domain; mobile: o `expoClient` restaura a
  sessão do SecureStore).
- A sessão fica em cache em memória (`sessionQuery`, 5 min) e **nunca** é persistida no cache de
  queries.

## Pagamentos (Stripe)

- Stripe hospeda o checkout e o portal do cliente; o app **nunca** vê cartão. Plano e compras só
  mudam pelo webhook (`/stripe/webhook`, assinatura verificada): o cliente não grava nada. `billing.status`
  é o que as telas leem (`useBillingStatus`).
- O catálogo mora em `@grimo/core` (`PLUS_PLAN`, `SHOP_ITEMS`). Os preços do Stripe são criados sob
  demanda por `lookupKey` (`ensurePrice`): não há nada a configurar no dashboard. Mudou um valor?
  Crie uma `lookupKey` nova (preço do Stripe é imutável) para não mexer em quem já assina.
- Recurso do Plus: `requirePlus(ctx)`; item da lojinha: `requireItem(ctx, key)` (`model/billing.ts`).
  Item novo = entrada em `SHOP_ITEMS` + a checagem onde ele vale.
- Sem `STRIPE_SECRET_KEY` e `STRIPE_WEBHOOK_SECRET` o deployment fica com pagamentos desligados
  (`status.enabled: false`, botões desabilitados, webhook responde 503).
- Teste local: `npx convex env set STRIPE_SECRET_KEY sk_test_…`, rode
  `stripe listen --forward-to <CONVEX_SITE_URL>/stripe/webhook`, copie o `whsec_…` que ele imprime
  para `STRIPE_WEBHOOK_SECRET` e pague com o cartão `4242 4242 4242 4242`. Só web por enquanto
  (o mobile ainda não vende: a App Store tem regras próprias para compra digital).
- Exclusão de conta apaga o customer no Stripe (cancela a assinatura); `purchases` fica sem o
  leitor (registro de venda).

## Dados pessoais e termos (LGPD)

Decisões e checklist em [docs/legal/README.md](docs/legal/README.md). Ao mexer em dados:

- **Tabela ou campo novo com dado de usuário?** Inclua em `account.exportData` (cópia dos dados)
  e em `account.purge` (exclusão da conta, corrigindo contadores), e atualize a Política
  (`apps/web/src/features/legal/components/privacy.tsx`) e `docs/legal/ropa.md`.
- **Mudou o texto dos Termos ou da Política de um jeito que o usuário precisa concordar de novo?**
  Suba `TERMS_VERSION`/`PRIVACY_VERSION` (`packages/core/src/legal/documents.ts`): todos veem o
  aceite de novo (`me.legal`). Correção de digitação não sobe versão.
- **Conteúdo de um leitor aparecendo para outro?** Respeite bloqueios e contas ocultas
  (`blockedIds`, `isHidden` em `convex/model/safety.ts`).
- Nada de analytics, pixel ou fonte/script de terceiros sem antes transformar o aviso de cookies
  em consentimento de verdade (`CookieNotice`).
- O app é 16+: não crie fluxo que pule o onboarding (`completeSetup`) ou o aceite (`legal.accept`).

## Regra de ouro: compartilhar o máximo possível

Antes de escrever código em `apps/web` ou `apps/mobile`, pergunte: **isso depende de DOM ou de
React Native?** Se não depende, o lugar é um package.

- Lógica pura (cálculo, validação, texto de UI compartilhado como `describeActivity`) → `@grimo/core`.
- Acesso a dados, cache, mutações, estado de UI compartilhado (zustand) → `@grimo/client`.
- Só componentes visuais e navegação ficam nos apps.

Se você está duplicando algo entre web e mobile que não é JSX, pare e mova para um package.

## Convenções

### Backend (`packages/backend/convex`)

- Um arquivo por feature (`shelves.ts`, `posts.ts`, `users.ts`, `books.ts`, `feed.ts`,
  `stats.ts`) com as funções públicas, finas. Regras e acesso a dados reutilizáveis ficam em
  `convex/model/` (usados também pelo seed).
- Funções protegidas: `const viewer = await requireViewer(ctx)` na primeira linha. Públicas
  personalizadas: `getViewer(ctx)` (pode ser null). Nunca receba o id do usuário logado como arg.
- Valide args com `v` e as regras de negócio com o schema Zod do core: `parse(schema, args)`.
  Defina o schema no core, não na função.
- Erros esperados: `appError(code, mensagem)` / `notFound()` (ConvexError `{ code, message }`,
  mensagem em pt-BR). No cliente: `errorMessage(error)` e `isUnauthorized(error)`.
- Datas são epoch ms (`number`). Ids saem como `id` (não `_id`) nas respostas.
- Contadores (seguidores, curtidas, comentários, livros) são denormalizados e mantidos pelas
  mutations: mexeu em follow/like/comment/estante, atualize o contador.
- Rede externa (Open Library) só em **actions**, com tabela de cache (`bookSearchCache` 24 h,
  `workCache` 30 dias). Queries não fazem fetch.
- Variáveis do deployment via `model/env.ts` (não `process.env` direto: os clientes typecheckam
  esses arquivos). Retornos não declaram `returns:`; os tipos são inferidos para os clientes.

### Estrutura dos apps (feature-driven, inspirada em Bulletproof React / FSD)

- Agrupe por **domínio**, não por tipo de arquivo. Cada feature tem um `index.ts` que é sua API
  pública — importe sempre por ele (`@/features/books`), nunca de arquivos internos de outra feature.
- `components/ui` e `components/layout` são genéricos: **nunca** importam features.
- Rotas/telas são finas: só compõem features.
- `lib/` = configuração de libs de terceiros (auth client, Convex, cache). `utils/` = funções puras.
- Estado de servidor = TanStack Query. Estado de cliente global = zustand, mínimo e dentro da feature.
- Detalhe de um item (livro, e futuramente resenha, leitor…) abre em **side peek**, estilo Notion:
  um parâmetro de busca na rota `/_app` (ex.: `?book=<openLibraryId>`) renderiza o painel ao lado
  da tela atual (`SidePeek` em `components/layout`), com botão para abrir como página cheia
  (`/books/$openLibraryId`). Links para abrir: `BookPeekLink`. As telas se adaptam ao espaço com
  container queries (`@container/main`, ex.: `@5xl/main:grid-cols-…`), não breakpoints de viewport.

### Estilo

- Cores e medidas só via tokens. Web: classes Tailwind (`bg-surface`, `text-text-muted`,
  `bg-primary`…). Mobile: `useTheme()` + `spacing`/`radius` de `@/constants/theme`.
- Visual "arquivo": papel + tinta carvão, bordas finas, cantos retos, um único acento oliva.
  Tipografia: serif (Fraunces) em títulos, **mono (IBM Plex Mono) em rótulos, números, botões e
  navegação** (web: `font-mono`; mobile: `<Text variant="label" | "number">`), sans no texto corrido.
- Claro e escuro são obrigatórios: use só tokens (nunca cor fixa) e confira os dois temas.
  Preferência do usuário (Sistema/Claro/Escuro): `apps/web/src/lib/theme.ts` e `apps/mobile/src/lib/theme.ts`.
- Textos de UI em português (pt-BR). Código, nomes e comentários em inglês.
- Biome formata tudo (`pnpm format`). Aspas duplas, ponto e vírgula, 2 espaços, 100 colunas.

### Dependências

- Versões compartilhadas ficam no `catalog:` de `pnpm-workspace.yaml`. Use `"catalog:"` no package.json.
- `better-auth`, `@better-auth/expo` e `@convex-dev/better-auth` andam juntos: o componente só
  aceita a faixa de versão do Better Auth que declara em `peerDependencies`.
- Mobile: instale com `pnpm --filter @grimo/mobile exec expo install <pkg>` (versões compatíveis com o SDK).
- Packages internos exportam TypeScript direto (`"exports": { ".": "./src/index.ts" }`) — não há build.

## Antes de dizer que terminou

```bash
pnpm check        # biome + typecheck (todos os workspaces) + vitest (core e convex-test)
```

- Mudou o schema ou funções? Rode com `pnpm dev` (o `convex dev` aplica e regenera
  `convex/_generated`, que é versionado) e adicione/ajuste teste em `packages/backend/test/`.
- Mudou regra no core? Adicione/ajuste teste `*.test.ts` ao lado.
- Mudou dados ou cache? Confira o **cold start pelo cache**: carregue as telas, derrube a rede (ou
  o backend local) e recarregue — tudo tem que aparecer.
- Mudou algo no mobile? `cd apps/mobile && npx expo-doctor`. Leia também `apps/mobile/AGENTS.md`.
- Mudou UI web? Rode `pnpm dev` e confira no navegador, claro e escuro (`pnpm seed` cria dados).
- Novo recurso com dados? Atualize `convex/seed.ts` para ele aparecer no mockup.

## Armadilhas conhecidas

- `pnpm` usa `nodeLinker: hoisted` por causa do Metro/React Native. Não mude sem testar o mobile.
- React é fixado em uma versão (`catalog`) igual à exigida pelo Expo; web e mobile precisam da mesma.
- `routeTree.gen.ts` (web) e `convex/_generated` são gerados — não edite.
- Escala conhecida: o feed lê `limit` atividades de cada pessoa seguida (fan-out na leitura) e
  `books.detail` lê todas as entradas do livro. Ok para a rede de hoje; com muitos seguidores,
  troque por fan-out na escrita (tabela `feedItems`) e contadores no livro.
- `@convex-dev/react-query` **não** é usado de propósito: o `ConvexQueryClient` dele assina todo o
  cache restaurado e roda queries antes da auth (veja o topo de `convex-cache.ts`).
- O SITE_URL do deployment precisa ser a origem da web (auth cross-domain + CORS). Em dev
  (SITE_URL em localhost) qualquer porta de `localhost`/`127.0.0.1` é aceita (`trustedOrigins` em
  `convex/auth.ts`), então o Vite pode subir em 5174 etc.

<!-- convex-ai-start -->

This project uses [Convex](https://convex.dev) as its backend.

When working on Convex code, **always read
`convex/_generated/ai/guidelines.md` first** for important guidelines on
how to correctly use Convex APIs and patterns. The file contains rules that
override what you may have learned about Convex from training data.

Convex agent skills for common tasks can be installed by running
`npx convex ai-files install`.

<!-- convex-ai-end -->

## Setup e deploy

### Stack

| Camada       | Tecnologia                                                                         |
| ------------ | ---------------------------------------------------------------------------------- |
| Monorepo     | pnpm workspaces + Turborepo                                                        |
| Backend      | Convex: banco, funções, tempo real e arquivos                                      |
| Autenticação | Better Auth no Convex (email/senha, Google, Apple)                                 |
| Web          | React 19 + Vite + TanStack Router/Query + Tailwind v4 (SPA estática)               |
| Mobile       | Expo (SDK 58) + Expo Router                                                        |
| Cache        | TanStack Query persistido (localStorage / MMKV), alimentado pelas subscriptions do Convex |
| Validação    | Zod (schemas compartilhados entre backend, web e mobile)                           |
| Lint/format  | Biome                                                                              |

### Estrutura

```
apps/
  web/       App web (Vite + React), SPA estática (Cloudflare static assets ou qualquer host)
  mobile/    App mobile (Expo)
packages/
  backend/   Convex: schema, queries/mutations/actions, auth (Better Auth), seed e testes
  core/      Domínio puro: schemas Zod, constantes, regras. Sem React.
  client/    Ponte Convex ↔ TanStack Query, cache persistido e hooks (`useFeed`, `useShelf`…)
  tokens/    Design tokens → Tailwind (web) e StyleSheet (mobile)
  tsconfig/  Configs base de TypeScript
```

### Primeira vez

Pré-requisitos: Node 22+, pnpm 12+. Mobile: development build ou emulador.

```bash
pnpm install
pnpm dev:backend        # cria o deployment Convex (login, ou local sem conta) e fica rodando
cd packages/backend
npx convex env set SITE_URL http://localhost:5173
npx convex env set BETTER_AUTH_SECRET "$(openssl rand -base64 32)"
```

A web acha o deployment sozinha (lê `packages/backend/.env.local`, escrito pelo `convex dev`);
para apontar para outro, use `VITE_CONVEX_URL` (veja `apps/web/.env.example`). Contas do seed
(`rafa`, `bia.lima`, `caio`, `lu.prado`, `theo`, `@grimo.test`) usam a senha `grimo-demo`.

### Variáveis opcionais do deployment

- **Google**: OAuth Client ("Web application") com redirect
  `<CONVEX_SITE_URL>/api/auth/callback/google` (local: `http://127.0.0.1:3211/...`), depois
  `GOOGLE_CLIENT_ID` e `GOOGLE_CLIENT_SECRET`. Sem elas o botão aparece desabilitado.
- **Apple** (exigido pela App Store quando há Google): `APPLE_CLIENT_ID` (Services ID),
  `APPLE_CLIENT_SECRET` (JWT da chave da Apple), `APPLE_BUNDLE_ID`; redirect
  `<CONVEX_SITE_URL>/api/auth/callback/apple`.
- **Email (Resend)**: `RESEND_API_KEY` e `EMAIL_FROM` (ex.: `Grimo <ola@seudominio.com>`, domínio
  verificado). Com elas os emails saem e o **email confirmado passa a ser exigido** para comentar,
  postar, curtir e seguir (`requireVerifiedViewer`). Sem elas nada é exigido e o link vai só para
  o log (`npx convex logs`). Depois de ligar, rode `npx convex run migrations:runAll` uma vez.

### Mobile

```bash
cp apps/mobile/.env.example apps/mobile/.env.local  # EXPO_PUBLIC_CONVEX_URL
pnpm dev:mobile
```

Deployment local: no celular físico use o IP da máquina (ex. `http://192.168.0.10:3210`); no
emulador Android, `http://10.0.2.2:3210`.

### Scripts

| Comando                | O que faz                                              |
| ---------------------- | ------------------------------------------------------ |
| `pnpm dev`             | Convex (`convex dev`) + web                            |
| `pnpm dev:backend`     | Só o Convex (aplica schema/funções a cada mudança)     |
| `pnpm dev:mobile`      | Expo                                                   |
| `pnpm check`           | Lint + typecheck + testes                              |
| `pnpm seed`            | Dados de exemplo no deployment de dev                  |
| `pnpm tokens:generate` | Regenera o `theme.css` do Tailwind a partir dos tokens |
| `pnpm deploy`          | Deploy do Convex (produção) e da web (Cloudflare)      |

### Deploy

1. Convex: `pnpm --filter @grimo/backend exec convex deploy`. Em produção, defina `SITE_URL`
   (origem da web, ex. `https://grimo.app`), `BETTER_AUTH_SECRET` e as opcionais acima.
2. Web: `VITE_CONVEX_URL=https://<prod>.convex.cloud VITE_SITE_URL=https://grimo.app pnpm --filter @grimo/web build`
   (`VITE_SITE_URL` gera canonical, `sitemap.xml`, `og:image` e JSON-LD; envie o sitemap no Google
   Search Console), depois `pnpm --filter @grimo/web deploy` (`apps/web/wrangler.jsonc`) ou
   qualquer host estático com fallback de SPA para `index.html`.
3. Mobile: `EXPO_PUBLIC_CONVEX_URL` do deployment de produção no build do EAS.
