# Páginas e fluxos

Tudo abaixo é **front-end com dados mock**. Nenhuma página fala com back-end, e nenhum botão de compra conclui uma compra.

| Rota | Arquivo | Renderização | Estado |
|---|---|---|---|
| `/` | `src/app/(loja)/page.tsx` | Estática, server | Visual pronto, interações pendentes |
| `/produto/[slug]` | `src/app/(loja)/produto/[slug]/page.tsx` | Dinâmica, server | Sempre mostra o Netflix |
| `/carrinho` | `src/app/(loja)/carrinho/page.tsx` | Estática, client | Item fixo, quantidade funciona |
| `/checkout` | `src/app/(loja)/checkout/page.tsx` | Estática, client | Formulário e cartão 3D funcionam, pagamento não |
| `/produtos` | `src/app/(loja)/produtos/page.tsx` | Estática + catálogo client (`useSearchParams` em `<Suspense>`) | Filtros, busca, ordenação e paginação pela URL |
| `/categorias` | `src/app/(loja)/categorias/page.tsx` | Estática, server + busca client | Grade de categorias com busca |
| `/categorias/[slug]` | `src/app/(loja)/categorias/[slug]/page.tsx` | Estática (gerada no build), server | Produtos da categoria; slug desconhecido dá 404 |
| `/avaliacoes` | `src/app/(loja)/avaliacoes/page.tsx` | Estática, server | Sempre no estado vazio: ainda não há fonte de avaliações |
| `/blog` | `src/app/(loja)/blog/page.tsx` | Estática, server | Lista de posts (mock), do mais recente ao mais antigo |
| `/blog/[slug]` | `src/app/(loja)/blog/[slug]/page.tsx` | Estática (gerada no build), server | Post completo com SEO; slug desconhecido dá 404 |
| `/sitemap.xml`, `/robots.txt` | `src/app/sitemap.ts`, `src/app/robots.ts` | Estáticas | Sitemap das páginas públicas e dos posts; robots esconde carrinho e checkout |

Todas as rotas da loja compartilham Header e Footer pelo `src/app/(loja)/layout.tsx`.

## Fluxo de compra pretendido

Definido em [arquitetura.md](arquitetura.md):

1. O cliente navega na vitrine (Home) e abre um produto.
2. Adiciona ao carrinho ou clica em Comprar.
3. No checkout, informa só nome e e-mail. Não há conta obrigatória.
4. Paga com cartão, Pix ou, mais tarde, cripto, via gateway.
5. Recebe automaticamente as credenciais ou um código de resgate por e-mail ou WhatsApp.
6. Depois da compra, pode criar conta opcionalmente.

Hoje os passos 1 a 3 existem visualmente. Os passos 4 a 6 não existem.

## Header (todas as páginas)

| Elemento | Comportamento atual |
|---|---|
| Marca "AssinaVip" | Link para `/` |
| Busca | Formulário (`next/form`) que leva a `/produtos?q=<termo>`. Funciona sem JavaScript |
| Navegação | Home (`/`), Avaliações (`/avaliacoes`), Categorias (`/categorias`), Produtos (`/produtos`) e Blog (`/blog`). O item da página atual fica marcado (`components/layout/MainNav.tsx`) |
| Carrinho | Link para `/carrinho` |
| Conta | Botão sem ação |

Abaixo de 900px a navegação dá lugar a um botão de menu (`components/layout/MobileMenu.tsx`) que abre um painel com os mesmos links; fecha com Esc, ao tocar fora ou ao trocar de página. Os links ficam em `components/layout/navLinks.ts`, compartilhados com o menu do desktop. Abaixo de 560px o header tem duas linhas: marca e ícones em cima, busca na largura toda embaixo.

## Footer (todas as páginas)

Marca, frase sobre a loja e direitos reservados, mais três colunas: **Links rápidos** (Início, Produtos, Categorias, Avaliações, Blog, Carrinho), **Ajuda e políticas** e **Compra** (Pix, cartão, entrega automática, compra sem cadastro). Suporte, Termos de uso, Privacidade e Reembolso aparecem como "em breve", sem link, até existirem. O canal de suporte é a constante `SUPPORT_URL` em `components/layout/Footer.tsx` (hoje `null`). Sem redes sociais por enquanto.

## Home (`/`)

| Seção | Componente | Comportamento atual |
|---|---|---|
| Hero | `components/home/Hero.tsx` | Dois banners no topo (Spotify e Netflix) e um largo (Intel) com 10 dots. Setas e dots não fazem nada. Abaixo de 900px o banner lateral some |
| Categorias | `components/home/CategorySection.tsx` | 5 cards (Os Mais Desejados, Xbox e Microsoft Store, Twitch Drops, Assinaturas, Jogos). Cards e setas sem ação. No celular a lista rola na horizontal |
| Vitrine | `components/home/ProductSection.tsx` | Abas Mais Vendidos (ativa), Assinaturas e Assinaturas Premium, sem ação. Grade com os 8 produtos de `bestSellerProducts` (catálogo ordenado pelo campo mock `sales`, do mais vendido ao menos vendido) e seção "Discounts up to -50%" com os 4 de `discountedProducts`, que têm botão de favoritar sem ação |
| Banner promocional | `components/home/PromoBanner.tsx` | Imagem de liquidação de verão, texto lorem ipsum e botão "Shop Now" sem ação |
| Blog | `components/home/BlogSection.tsx` | Última seção antes do Footer. Os 4 posts mais recentes (imagem, título e resumo), cada card leva ao post. "Ver todos" leva a `/blog`. Some se não houver post. No celular a lista rola na horizontal |

O card de produto só vira link quando o produto tem `slug` em `src/data/products.ts`. Hoje apenas o Netflix tem, apontando para `/produto/netflix-premium`. O link abre **em nova aba** em toda a loja (home, `/produtos`, categorias e "produtos similares"), para que a vitrine continue aberta se o cliente fechar a aba do produto.

## Página de produto (`/produto/[slug]`)

- **Ignora o slug.** Qualquer `/produto/*` mostra o mock `productDetail` (Netflix Premium 4K, 30 dias).
- Breadcrumb, imagem, estoque ("8 unidades em estoque"), preço com preço antigo riscado e descrição.
- "Adicionar ao Carrinho" leva a `/carrinho`. "Comprar" leva a `/checkout`. Nenhum dos dois adiciona nada a carrinho algum.
- Detalhes (formato, entrega, acesso, garantia) e "Como funciona" em 3 passos vêm do mock.
- "Ver Mais" não faz nada.
- "Produtos Similares" (componente `SimilarProducts`) mostra os 4 primeiros de `subscriptionProducts`.

## Carrinho (`/carrinho`)

- Um único item fixo: Netflix Premium 4K, 30 dias, com preço base 13.99 por unidade (exibido como "$1399").
- Os botões de mais e menos alteram a quantidade, com mínimo de 1. O total é preço vezes quantidade.
- O campo de código promocional guarda o texto e não aplica desconto. Cupom deve ser validado no back-end.
- "Remover" não faz nada.
- No fim da página, "Itens Relacionados" (`SimilarProducts`) sugere 4 assinaturas, sem o Netflix que já está no carrinho. Os cards abrem em nova aba.
- "Pagamento" leva a `/checkout`.
- Nada é persistido. Recarregar a página volta para quantidade 1.

## Produtos (`/produtos`)

- Catálogo completo (`allProducts` em `src/data/products.ts`) com filtros na lateral: categoria (com contagem) e faixa de preço (mínimo e máximo, "Aplicar preço"; faixa invertida é corrigida sozinha).
- Barra com busca no nome e na variante (ignora acentos) e "Ordenar por": Padrão, Menor preço, Maior preço. "Mais recentes" e "Maior desconto" ficam de fora porque os produtos não têm data nem preço antigo.
- O estado vive na URL: `?categoria=assinaturas&q=netflix&ordem=menor-preco&min=10&max=50&pagina=2`. Lógica pura em `components/catalog/catalogQuery.ts`.
- Paginação de 12 em 12; com 12 produtos no mock, ainda não aparece.
- Sem resultado: "Nenhum produto encontrado" e "Limpar filtros". Abaixo de 900px os filtros abrem pelo botão "Filtros".
- Antes de o catálogo carregar (ou sem JavaScript), a página mostra a grade completa.

## Categorias (`/categorias` e `/categorias/[slug]`)

- As categorias vêm de `src/data/categories.ts` (mock), a mesma lista usada na seção "Pesquise por Categoria" da Home, cujos cards agora levam a `/categorias/<slug>`.
- `/categorias`: título, busca por nome (ignora acentos), contagem e grade de categorias com o número de produtos de cada uma. Busca sem resultado mostra "Nenhuma categoria encontrada" e "Ver todas".
- `/categorias/[slug]`: breadcrumb, título, descrição e a grade de produtos (`ProductCard`). Sem produtos, mostra "Ainda não há produtos nesta categoria" e o link para todas as categorias.
- `generateStaticParams` gera as 6 páginas no build e `dynamicParams = false` faz qualquer outro slug dar 404.
- "Os Mais Desejados" é uma curadoria: reúne os produtos com `featured: true` (hoje só o Spotify). As outras usam `Product.category`, que guarda o slug da categoria.
- Hoje Xbox e Microsoft Store, Twitch Drops e Jogos não têm produtos nos dados de exemplo.

## Avaliações (`/avaliacoes`)

- Avaliações sobre a loja e as compras (não por produto).
- **Sem dados.** A página declara `const reviews: Review[] = []` e mostra o estado vazio (`ReviewsEmpty`): título, explicação, botão "Ver produtos" e as garantias da compra. Não preencher com avaliações de exemplo.
- Quando houver API, buscar as avaliações no próprio `page.tsx` (Server Component) e passar para `ReviewsView`, que já tem: nota média, distribuição por estrelas (clicável, filtra a lista), filtro por nota, busca, ordenação (recentes, maior e menor nota) e "Mostrar mais" de 10 em 10.
- O formato esperado está em `components/reviews/types.ts` e é **provisório**: alinhar com o back-end.
- `loading.tsx` (esqueleto) e `error.tsx` (mensagem e "Tentar de novo", via `retry`) já existem para quando a busca for real.

## Checkout (`/checkout`)

- **Resumo (esquerda):** item e total fixos ("$1399"), campos de nome e e-mail sem validação.
- **Pagamento (direita):** abas Cartão de Crédito, Pix e Cripto.
  - **Cartão:** cartão 3D interativo que espelha o que é digitado e vira para o verso quando o CVV ganha foco. Detalhes em [checkout-e-cartao-3d.md](checkout-e-cartao-3d.md).
  - **Pix:** só um texto explicativo. Não gera QR code.
  - **Cripto:** texto "será disponibilizado na próxima etapa".
- O aceite de termos habilita o botão Pagar. O link "termos e condições" aponta para `/termos`, que **não existe** e dá 404.
- **Pagar não faz nada.** "Voltar" leva a `/carrinho`.
- Os dados digitados no cartão sobrevivem à troca entre as abas, porque o estado mora na página.
- No fim da página, "Itens Relacionados" (`SimilarProducts`) sugere 4 assinaturas, sem o Netflix do pedido. Os cards abrem em nova aba, então o cliente não perde o que já digitou no pagamento.

## Blog (`/blog` e `/blog/[slug]`)

Os posts vêm de `src/data/blog.ts`, que hoje é mock. O dono do projeto vai publicar os posts por um painel (ver "Blog" em [arquitetura.md](arquitetura.md)).

- **Acesso aos dados só por `getPosts()` e `getPostBySlug()`.** Nenhuma página ou componente lê o array direto. Quando o painel existir, só o corpo dessas funções muda.
- `/blog`: breadcrumb, título, descrição e grade com todos os posts (card com data). Estado vazio se não houver post.
- `/blog/[slug]`: breadcrumb, assuntos (tags), título, resumo, autor e data, capa, texto e, no fim, "Produtos citados neste post" (`SimilarProducts` com `relatedProductIds`; sem produtos citados, mostra a sugestão padrão). Os cards de produto abrem em nova aba.
- **SEO de cada post:** `<title>` e description (usam `seoTitle`/`seoDescription` quando preenchidos), canonical, Open Graph de artigo com a capa, e JSON-LD `BlogPosting`. O JSON-LD escapa `<` para o texto do post não fechar a tag `<script>`.
- Os posts existentes no build viram HTML estático. `dynamicParams` fica ligado: um post novo vindo do painel é gerado na primeira visita. Slug inexistente dá 404.
- URLs absolutas (canonical, Open Graph, sitemap) usam `SITE_URL` de `src/lib/site.ts`, que lê `NEXT_PUBLIC_APP_URL`.
