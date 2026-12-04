# Pendências

Levantadas na integração do front-end em 16/out/2026. Remova o item quando resolver.

## 🔴 Antes de ir para produção

| Item | Onde | Detalhe |
|---|---|---|
| Footer: suporte e políticas | `components/layout/Footer.tsx` | Suporte, Termos de uso, Privacidade e Reembolso aparecem como "em breve". Definir o canal de suporte (`SUPPORT_URL`) e criar as páginas de política. Redes sociais entram quando existirem perfis |
| Preço divergente do Netflix | `data/products.ts` | O mesmo produto aparece por 25.35 na vitrine e por 13.99 na página de produto e no carrinho |
| Página de termos | Link no checkout | `/termos` não existe e dá 404. O aceite dos termos é condição para pagar |
| Favicon | `src/app/favicon.ico` | Ainda é o ícone padrão do Next.js |

## ⚠️ Riscos aceitos

| Risco | Detalhe | Decisão |
|---|---|---|
| Venda de credenciais e perfis de contas de terceiros | Os termos de uso de Netflix, Spotify, Discord, Canva, CapCut etc. em geral proíbem compartilhar ou revender contas. Contas podem ser derrubadas (credencial "cai") e o gateway pode recusar ou encerrar a conta do lojista por atividade proibida, retendo saldo | Decisão do cliente: manter. Mitigação: troca de credencial pelo admin (Fase 7), política de reembolso clara e acompanhar a política do Mercado Pago |
| Escopo PCI SAQ A-EP | Formulário de cartão na nossa página por causa do cartão 3D | Aceito. CSP, inventário de scripts e headers (ver [seguranca.md](seguranca.md)) |

## 🟡 Conteúdo provisório

- Textos em inglês na interface: "Discounts up to -50%" (vitrine), "Shop Now" e texto lorem ipsum (banner promocional).
- Textos de vantagens e perguntas frequentes (`components/product/PurchaseBenefits.tsx` e `PurchaseFaq.tsx`) foram escritos a partir do fluxo documentado. Confirmar com o cliente.
- Preço antigo, desconto e estoque só existem no mock da página de produto. Os cards ainda não mostram desconto nem "Esgotado": falta o campo nos dados (`src/data/products.ts`).
- Contador de itens no ícone do carrinho: depende de estado real de carrinho.
- Imagens de produtos físicos (iPhone, Galaxy, iPad, AirPods, Apple Watch) e o banner da Intel vieram do Figma de referência. Confirmar se a AssinaVip vai vender esses itens.
- Metadata mínima: só título e descrição. Faltam Open Graph e ícones.
- **Posts do blog são exemplos.** Os 4 posts de `src/data/blog.ts` foram escritos para mostrar o layout, com capas reaproveitadas de produtos. Substituir pelos textos do dono quando o painel existir.

## 🟡 Funcionalidade (tudo é mock hoje)

- **Back-end em construção por fases** (ver [arquitetura.md](arquitetura.md)). Fase 1 (fundação) feita; ainda não há tabelas.
- **Painel do blog.** O dono precisa publicar posts sem mexer no código. Decidir com o back-end entre painel próprio e CMS pronto, e trocar o corpo de `getPosts()`/`getPostBySlug()` (ver "Blog" em [arquitetura.md](arquitetura.md)). Ao ligar, definir também a revalidação: hoje um post já gerado não é atualizado sem rebuild.
- **Página de produto ignora o slug** e sempre mostra o Netflix. Só o Netflix tem `slug` no mock.
- **Carrinho sem estado real:** item fixo, "Remover" sem ação, cupom não aplicado, nada persiste entre páginas.
- **Avaliações sem fonte de dados:** `/avaliacoes` fica no estado vazio até existir API. Definir com o back-end o formato (rascunho em `components/reviews/types.ts`), quem pode avaliar e se há moderação.
- **Checkout sem pagamento:** resumo fixo, contato sem validação, Pix sem QR code, Cripto sem integração, Pagar sem ação.
- Botões sem ação: conta, setas e dots do Hero, setas de categoria, abas da vitrine, favoritar, "Comprar Agora" dos cards, "Ver Mais", "Shop Now".

## 🔵 Técnico

- **Botão dentro de link.** No card com `slug`, o botão "Comprar Agora" fica dentro de um `<a>`. Elemento interativo dentro de outro é HTML inválido e confunde leitores de tela. Resolver quando o botão ganhar ação própria.
- **Cores escritas literalmente no CSS.** Migrar a paleta para variáveis em `tokens.css` (ver [estilos-css.md](estilos-css.md)).
- **Poucos testes.** Vitest configurado e rodando no CI; por ora só cobre `src/server/env.ts`. Testes de dinheiro, estoque, cupom, webhook e máquina de estados entram nas fases deles.
- **Páginas client inteiras.** Carrinho e checkout são `"use client"` por completo. Ao ligar dados reais, voltar a página para server e descer o estado para componentes client menores.
- **Three.js travado no r128.** Funciona, mas é de 2021. Portar a cena só se houver motivo.
- **Versão do Node local.** Use Node 22 (`.nvmrc`, `engines`). A VPS Prod_BEAM tem Node 18 no sistema, que não roda Next 16 nem Vitest 5.
- **`npm audit` com 2 pendências só de desenvolvimento** (dez/2026): `cross-spawn` 7.0.6 via ESLint (só explora no Windows; correção só na 8.x) e `esbuild` antigo via `drizzle-kit` (afeta o servidor de dev do esbuild, que não usamos). Nenhuma vai para a imagem de produção. Rever quando houver versão corrigida com 14 dias.
- **CSP com `'unsafe-inline'` em scripts.** Necessário com páginas estáticas. Na Fase 5, o checkout passa a usar nonce (ver [seguranca.md](seguranca.md)).
