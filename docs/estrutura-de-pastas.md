# Estrutura de pastas

```text
Assina_VIP/
├── src/
│   ├── app/                         # Só rotas (App Router). Nada de componente reutilizável aqui
│   │   ├── layout.tsx               # Layout raiz: <html>, metadata (com metadataBase), importa o CSS global
│   │   ├── sitemap.ts               # /sitemap.xml
│   │   ├── robots.ts                # /robots.txt
│   │   ├── favicon.ico
│   │   └── (loja)/                  # Route group da loja: não aparece na URL
│   │       ├── layout.tsx           # Casca da loja: Header + página + Footer
│   │       ├── page.tsx             # /
│   │       ├── produto/[slug]/page.tsx   # /produto/:slug
│       ├── produtos/page.tsx    # /produtos
│       ├── categorias/page.tsx  # /categorias
│       ├── categorias/[slug]/page.tsx # /categorias/:slug
│       ├── avaliacoes/          # /avaliacoes (page, loading, error)
│       ├── blog/page.tsx        # /blog
│       ├── blog/[slug]/page.tsx # /blog/:slug
│   │       ├── carrinho/page.tsx    # /carrinho
│   │       └── checkout/page.tsx    # /checkout
│   ├── components/                  # Componentes agrupados por área
│   │   ├── layout/                  # Header, Footer
│   │   ├── home/                    # Hero, CategorySection, ProductSection, PromoBanner, BlogSection
│   │   ├── product/                 # ProductCard, SimilarProducts, PurchaseBenefits, PurchaseFaq
│   │   ├── catalog/                 # ProductCatalog e catalogQuery (filtros de /produtos)
│   │   ├── categories/              # CategoryBrowser (busca e grade de /categorias)
│   │   ├── reviews/                 # Tela de Avaliações
│   │   ├── blog/                    # BlogCard (Home e /blog)
│   │   └── checkout/                # CreditCard3D, creditCardScene, PaymentSummary,
│   │                                # AlternativePayment, cardFormat
│   ├── data/
│   │   ├── products.ts              # Tipos de produto + dados MOCK do catálogo
│   │   ├── categories.ts            # Categorias (MOCK) e helpers getCategory / productsInCategory
│   │   └── blog.ts                  # Posts do blog (MOCK) + getPosts / getPostBySlug
│   ├── server/                      # Back-end (só servidor). Ver banco-de-dados.md
│   │   ├── env.ts                   # Variáveis de ambiente validadas (Zod)
│   │   ├── db/client.ts             # Conexão com o Postgres (papel de runtime)
│   │   └── modules/<modulo>/        # Um módulo por domínio: index.ts (API pública), schema.ts…
│   ├── lib/
│   │   ├── format.ts                # Utilitários puros usados por várias áreas (preço, data)
│   │   └── site.ts                  # SITE_URL e SITE_NAME para links absolutos (SEO)
│   └── styles/                      # Todo o CSS (ver estilos-css.md)
│       ├── globals.css              # Entrada única, só @imports em ordem
│       └── tokens.css, base.css, layout.css, product-card.css, purchase.css,
│           blog.css, home.css, product-page.css, cart.css, checkout.css, …
├── public/
│   └── assets/                      # Imagens servidas em /assets/*
├── docs/                            # Esta documentação
├── drizzle/                         # Migrations SQL geradas pelo drizzle-kit (commitadas)
├── init/
│   └── postgres-init.sh             # Roda só no 1º boot do Postgres: papéis dono e runtime
├── scripts/
│   ├── db/                          # migrate.ts, create-runtime-role.sql
│   └── test/                        # Apoio aos testes
├── ops/backup/                      # Backup e teste de restauração (rodam no host)
├── .github/                         # CI (workflows/ci.yml) e Dependabot
├── rascunhos_anotacoes/             # Material de referência (PDF de arquitetura). Fora da imagem Docker
├── Dockerfile                       # Build standalone para o Dokploy
├── docker-compose.yml               # App (Traefik, domínio)
├── docker-compose.db.yml            # PostgreSQL de produção, deploy separado
├── docker-compose.dev.yml           # PostgreSQL de desenvolvimento (127.0.0.1:5433)
├── drizzle.config.ts                # drizzle-kit (papel dono)
├── vitest.config.ts
├── .env.example                     # Modelo de variáveis (sem valores reais)
├── .nvmrc                           # Node 22
├── next.config.ts                   # output: "standalone", headers de segurança
├── eslint.config.mjs
├── tsconfig.json                    # Alias @/* -> src/*
├── AGENTS.md                        # Gerado pelo `next dev`. Não editar à mão
└── CLAUDE.md                        # Instruções para agentes de IA
```

## Onde colocar código novo

| Vou criar… | Vai em… |
|---|---|
| Uma página da loja | `src/app/(loja)/<rota-em-pt-br>/page.tsx`. Ela ganha Header e Footer automaticamente e renderiza só o próprio `<main>` |
| Uma página **sem** Header/Footer da loja (ex.: painel administrativo) | Um novo route group, ex.: `src/app/(admin)/…`, com o próprio `layout.tsx` |
| Um componente usado por uma área só | `src/components/<área>/NomeDoComponente.tsx` |
| Um componente usado por várias áreas | Na pasta do domínio a que ele pertence (ex.: `ProductCard` em `product/`). Peças genéricas de interface sem domínio (botão, input, modal) vão para `src/components/ui/`, criada quando surgir a primeira |
| Uma função pura usada só por uma área | Ao lado dos componentes dela (ex.: `components/checkout/cardFormat.ts`) |
| Uma função pura usada por várias áreas | `src/lib/` |
| Tipos e dados de catálogo | `src/data/`. Enquanto não houver API, são mocks |
| Estilo de uma área nova | `src/styles/<área>.css` + `@import` em `globals.css` (ver [estilos-css.md](estilos-css.md)) |
| Imagem estática | `public/assets/` com nome em kebab-case descritivo (`netflix-banner.jpg`, não `img-002.jpg`) |
| Regra de negócio, acesso a banco | `src/server/modules/<modulo>/`. Tabelas em `schema.ts`, API pública em `index.ts` (ver [banco-de-dados.md](banco-de-dados.md)) |
| Route Handler (webhook, API) | `src/app/api/<rota>/route.ts`, chamando um módulo |
| Teste | Ao lado do arquivo testado: `nome.test.ts` |
| Documentação | `docs/`, e um link no índice [README.md](README.md) |

## Regras

- `src/app/` contém só arquivos de convenção do Next (`page`, `layout`, `loading`, `error`, `route`…). Componentes de página vivem em `src/components/`.
- Um componente por arquivo. O nome do arquivo é o nome do componente.
- Rotas em português (`/carrinho`, `/produto`), porque aparecem para o cliente na URL.
- Os módulos de domínio de [arquitetura.md](arquitetura.md) (Catálogo, Estoque, Carrinho, Pedido, Pagamento, Assinatura, Cupom, Cliente) vivem em `src/server/modules/`. Um módulo não importa a camada de dados de outro, e o front não importa `@/server/db`. O ESLint verifica.
