# Arquitetura

Resumo das decisões do documento de arquitetura (`rascunhos_anotacoes/estrutura.pdf`, v2, revisado a partir do briefing real do cliente), atualizado com as decisões do back-end de dez/2026. Quando uma decisão mudar, atualize este arquivo.

## Premissa de escala

A primeira análise supunha "100.000+ vendas de altíssimo tráfego". O briefing real é **~100 pedidos/dia no lançamento e até 500/dia** no futuro.

500 pedidos/dia equivalem a cerca de 0,006 pedido por segundo. Mesmo com pico concentrado, são poucos pedidos por minuto. Um único banco relacional bem configurado resolve com folga.

**Consequência:** nada de microserviços, Kafka, sharding, múltiplos bancos ou Kubernetes multi-cluster neste estágio. Reavaliar só se o volume passar de forma consistente de milhares de pedidos/dia.

## Modelo: monólito modular

Um único deploy, com módulos internos separados por domínio. Cada módulo tem sua camada de dados lógica dentro do mesmo banco e **não acessa diretamente as tabelas de outro módulo**. Isso permite extrair um módulo como serviço no futuro, se o volume justificar.

| Módulo | Responsabilidade |
|---|---|
| Catálogo | Produtos, variações, categorias (catálogo longo) |
| Estoque | Quantidade disponível, reserva, esgotado |
| Carrinho | Itens, cupom aplicado, cálculo de total |
| Pedido | Checkout, status do pedido, código de resgate |
| Pagamento | Integração com o gateway (PSP), status de cobrança |
| Assinatura | Cobrança recorrente, ciclo de vida (ativa, pausada, cancelada) |
| Cupom/Promoção | Regras de desconto |
| Cliente | Opcional, conta criada depois da compra |
| Blog | Posts para SEO e comunicação com clientes, publicados pelo dono num painel |

Motivos: custo de um serviço só, velocidade de entrega com equipe pequena, transações ACID do Postgres cobrindo reserva, pedido e pagamento sem saga distribuída, e caminho de evolução aberto.

## Stack

| Camada | Decisão |
|---|---|
| Front-end | Next.js (React). SSR/ISR disponível para SEO depois |
| Back-end | **Dentro do Next.js 16:** Route Handlers e Server Actions, com o domínio em `src/server/modules/`. Um **worker** (jobs e cron: expirar reservas, reconciliar pagamentos, enviar e-mail) no mesmo repositório e na mesma imagem. Sem NestJS/FastAPI |
| ORM | **Drizzle ORM** + `drizzle-kit` para migrations, driver postgres.js (ver [banco-de-dados.md](banco-de-dados.md)) |
| Banco | PostgreSQL 16 único (o do Dokploy). Dois papéis: dono do schema (migrations) e runtime (app, sem DDL). Sem réplicas, sharding ou NoSQL |
| Cache | Nenhum por enquanto. O carrinho de visitante fica em cookie assinado + banco |
| Infra | Um ambiente de container. Na prática, Dokploy (ver [deploy-e-infra.md](deploy-e-infra.md)) |
| Fila | Tabela de jobs no próprio Postgres, consumida pelo worker. Sem SQS/Kafka |

## Produto vendido

**Credenciais de acesso e perfis** (login e senha de contas). Decisão do cliente. O risco (termos de uso dos serviços de terceiros e política do gateway) está em [pendencias.md](pendencias.md).

## Estoque e overselling

- **Estoque digital é um conjunto de credenciais únicas, não um contador.** Cada credencial é uma linha.
- Reserva por linha, com trava pessimista que não bloqueia outros compradores:
  ```sql
  UPDATE credentials SET order_id = $2, status = 'reserved', reserved_at = now()
  WHERE id = (SELECT id FROM credentials
              WHERE product_id = $1 AND order_id IS NULL AND status = 'available'
              FOR UPDATE SKIP LOCKED LIMIT 1)
  RETURNING id;
  ```
- A reserva **expira** em 15 a 30 minutos sem pagamento (job no worker) e a credencial volta a `available`.
- Produto sem credencial disponível vira **Esgotado** automaticamente.
- **Credenciais criptografadas na aplicação** (AES-256-GCM), chave em variável de ambiente, fora do banco. Só são reveladas depois do pagamento confirmado, com log de auditoria.

## Pedido

Máquina de estados: `aguardando_pagamento → pago → entregue`, mais `expirado`, `reembolsado` e `chargeback`. Transições só por funções do módulo Pedido.

Entrega automática: o sistema reserva uma credencial por item e entrega por e-mail e pela página do pedido.

## Pagamentos

Gateway: **Mercado Pago**, com **Pix e cartão desde o início**.

| Método | Decisão |
|---|---|
| Pix | QR code e copia-e-cola, com expiração |
| Cartão | Tokenização no navegador pelo SDK do Mercado Pago, 3DS quando exigido. Número, CVV e validade nunca passam pelo nosso servidor. Escopo PCI SAQ A-EP (ver [seguranca.md](seguranca.md)) |
| Parcelamento | **Do emissor, via gateway.** Parcelamento próprio está fora do escopo |
| Cripto | Fora do MVP |

- Pagamento é **assíncrono**: webhook com assinatura verificada (`x-signature`), idempotência pelo id do evento e job de reconciliação para webhooks perdidos.
- **Idempotência é obrigatória.** Toda cobrança usa uma chave de idempotência.
- **Dinheiro sempre em centavos inteiros**, nunca `float`.

## Fraude

Rate limit em checkout, consulta de pedido e cupom. IP (`CF-Connecting-IP`) e user agent registrados no pedido. Limite de tentativas de cartão por IP e e-mail.

## Assinatura e compra única no mesmo carrinho

- **Compra única:** pagamento único e entrega da credencial.
- **Assinatura:** **recorrência nativa do Mercado Pago**, depois do fluxo de compra única. Tabela `subscriptions` com status `active`, `paused` ou `canceled` e a data da próxima cobrança.

## Checkout sem conta (guest checkout)

- O cliente compra informando só e-mail ou telefone, e endereço quando houver entrega física.
- O pedido gera um **token aleatório de 128 bits**, enviado num link por e-mail. Ele dá acesso à página do pedido sem login, com rate limit na consulta.
- Depois da compra, oferecer criar conta e vincular os pedidos anteriores pelo e-mail.
- **Decisão em aberto com o cliente:** se o código de resgate pode pausar ou cancelar assinatura sem conta, ou se assinatura vai exigir conta.

## Cupons

Código, tipo (percentual ou valor fixo) e regras de validade (data, limite de usos, valor mínimo, produtos elegíveis). **Sempre validado e calculado no back-end.** O front nunca é fonte de verdade para desconto.

## Build vs. buy

Plataformas como VTEX ou commercetools ficam caras e superdimensionadas para 100 a 500 pedidos/dia. Elas também atendem mal o modelo híbrido de assinatura com compra única e o checkout sem conta. **Decisão: desenvolvimento próprio enxuto.**

## Quando revisar

| Gatilho | Ação |
|---|---|
| Catálogo passa de ~50.000 SKUs com busca lenta | Elasticsearch ou Algolia, só para busca |
| Mais de ~2.000 a 3.000 pedidos/dia sustentados | Avaliar extrair Pedido/Estoque como serviço |
| Picos causam lentidão perceptível | Redis para cache de catálogo e CDN para páginas estáticas |
| Volume de e-mails e webhooks cresce muito | Fila assíncrona leve |
| Reconciliação financeira complexa entre assinatura e compra única | Plataforma de billing dedicada (ex.: Stripe Billing) |

## Como o front atual se relaciona com os domínios

| Domínio | Onde aparece hoje | Fonte dos dados |
|---|---|---|
| Catálogo | Home (`/`) e página de produto (`/produto/[slug]`) | `src/data/products.ts` (mock) |
| Carrinho e Cupom | `/carrinho` | Estado local da página, item fixo |
| Pedido e Pagamento | `/checkout` | Estado local, resumo fixo, sem gateway |
| Blog | Home (seção do blog), `/blog` e `/blog/[slug]` | `src/data/blog.ts` (mock), lido só por `getPosts()` e `getPostBySlug()` |

Os tipos `Product` e `ProductDetail` em `src/data/products.ts` são o primeiro rascunho do contrato com a API. Quando o back-end existir, os arrays mock saem e os tipos passam a descrever a resposta da API.

## Blog

Quem escreve os posts é o dono do projeto, que não é desenvolvedor. Por isso os posts precisam vir de um **painel** onde ele escreve, salva rascunho e publica, sem mexer no código. O front já está pronto para isso.

### O que o front já faz

- `/blog`, `/blog/[slug]`, seção na Home, sitemap e SEO por post (ver [paginas-e-fluxos.md](paginas-e-fluxos.md)).
- Tudo lê os posts por **duas funções** em `src/data/blog.ts`: `getPosts()` (publicados, do mais recente ao mais antigo) e `getPostBySlug(slug)` (um post ou `null`). Ligar o painel é trocar o corpo dessas duas funções. As páginas não mudam.

### Painel: duas opções a decidir com o back-end

| Opção | Prós | Contras |
|---|---|---|
| **Painel próprio**, dentro do painel administrativo da loja | Um lugar só para produtos, pedidos e posts, com o visual que quiserem | Editor de texto, upload de imagem e rascunho/publicação feitos do zero |
| **CMS pronto** (ex.: Payload, Strapi, Sanity) | Editor, upload e rascunho prontos; o dono começa a escrever antes | Mais uma peça para manter e atualizar. O Payload usa PostgreSQL e roda junto do Next, mas confirmar compatibilidade com o Next 16 antes |

Se o painel administrativo já vai existir, o blog cabe como uma tela dele. Se a prioridade é publicar logo, um CMS pronto é mais rápido.

### Contrato de um post

Espelha o tipo `BlogPost` de `src/data/blog.ts`. O back-end pode guardar mais coisas, mas o front precisa destes campos:

| Campo | Tipo | Obrigatório | Observação |
|---|---|---|---|
| `slug` | texto | sim | Endereço do post (`/blog/<slug>`). Único, minúsculo, com hífens. Não mudar depois de publicado (quebra links e SEO) |
| `title` | texto | sim | Título exibido |
| `excerpt` | texto | sim | Resumo do card. Também é a meta description padrão. Ideal até ~160 caracteres |
| `content` | blocos | sim | Texto do post. Hoje: parágrafo, subtítulo e lista. Se o editor gerar outro formato (rich text, Markdown), converter para blocos ou trocar o renderizador da página |
| `coverImage` | URL | sim | Capa do card e do post, também usada no Open Graph. Proporção perto de 16:9 |
| `coverAlt` | texto | sim | Descrição da capa para acessibilidade |
| `author` | texto | sim | Nome exibido e usado no JSON-LD |
| `publishedAt` | data | sim | Ordena os posts |
| `updatedAt` | data | não | Mostrado como "atualizado em" e enviado ao Google |
| `status` | rascunho / publicado | sim (no back-end) | `getPosts()` e `getPostBySlug()` só devolvem publicados. Não existe no tipo do front |
| `tags` | lista de texto | não | Assuntos exibidos no post |
| `relatedProductIds` | lista de ids de produto | não | Produtos mostrados no fim do post ("compre aqui"). Referência por id, sem o Blog ler as tabelas do Catálogo |
| `seoTitle`, `seoDescription` | texto | não | Título e descrição só para o Google. Vazios, valem `title` e `excerpt` |

### Ao ligar o painel

- **Revalidação.** As páginas de post são geradas no build. Um post novo é gerado na primeira visita, mas um post **editado** só muda depois de revalidar. Opções: `revalidate` por tempo na rota, ou o painel avisar o Next ao publicar (`revalidatePath("/blog")` e `revalidatePath("/blog/<slug>")`). Ler o guia de cache em `node_modules/next/dist/docs/` antes, porque mudou no Next 16.
- **Imagens.** Se as capas ficarem num storage externo, liberar o domínio em `images.remotePatterns` no `next.config.ts`.
- **Conteúdo do editor.** Nunca renderizar HTML vindo do painel sem sanitizar.
