# Segurança

## Escopo PCI DSS: SAQ A-EP

O checkout tem formulário de cartão **na nossa página** (com o cartão 3D). Os dados são tokenizados no navegador pelo SDK do Mercado Pago e o nosso servidor só recebe o token. Mesmo assim, como a página que coleta o cartão é nossa, o escopo é o **SAQ A-EP**, maior que o SAQ A de um checkout totalmente hospedado pelo gateway. Decisão aceita (manter o cartão 3D).

O que isso exige de nós, e onde está:

| Exigência | Como atendemos |
|---|---|
| Número, CVV e validade nunca passam pelo servidor | Tokenização no navegador (Fase 5). Regras em [checkout-e-cartao-3d.md](checkout-e-cartao-3d.md) |
| Controlar quais scripts rodam na página de pagamento | CSP + inventário de scripts (abaixo). Na Fase 5, CSP com nonce no `/checkout` |
| Detectar mudança não autorizada na página de pagamento | Inventário versionado aqui. Qualquer script novo entra por PR revisado |
| Headers de segurança | `next.config.ts` (abaixo) |
| Dependências atualizadas | Dependabot + `npm audit` no PR |

## Headers (`next.config.ts`)

Aplicados a todas as rotas:

| Header | Valor | Por quê |
|---|---|---|
| `Content-Security-Policy` | ver abaixo | Limita de onde vêm scripts, estilos, imagens e conexões |
| `Strict-Transport-Security` | `max-age=63072000; includeSubDomains` | Força HTTPS por 2 anos. Sem `preload` por enquanto |
| `X-Frame-Options` | `DENY` | Anti-clickjacking em navegador antigo (o moderno usa `frame-ancestors`) |
| `X-Content-Type-Options` | `nosniff` | Navegador não "adivinha" tipo de arquivo |
| `Referrer-Policy` | `strict-origin-when-cross-origin` | Não vaza caminho (ex.: token do pedido na URL) para outros sites |
| `Permissions-Policy` | câmera, microfone, localização e USB desligados; `payment=(self)` | Menos superfície |
| `Cross-Origin-Opener-Policy` | `same-origin` | Isola a janela de popups de outros sites |
| `X-Powered-By` | removido (`poweredByHeader: false`) | Não anuncia a stack |

### CSP atual (Fase 1)

```text
default-src 'self'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline';
img-src 'self' blob: data:; font-src 'self'; connect-src 'self'; worker-src 'self' blob:;
object-src 'none'; base-uri 'self'; form-action 'self'; frame-ancestors 'none';
frame-src 'none'; upgrade-insecure-requests
```

- `'unsafe-inline'` em `script-src` é necessário porque o site é quase todo **estático**, e o Next injeta scripts inline. Nonce exige renderização dinâmica (guia "Content Security Policy" em `node_modules/next/dist/docs/`).
- Em desenvolvimento entra `'unsafe-eval'` (o React usa para depuração). Em produção, não.

### Plano da Fase 5 (pagamento)

- `proxy.ts` (no Next 16, o antigo `middleware`) gera um **nonce por requisição** só nas rotas de pagamento, com `script-src 'self' 'nonce-…' 'strict-dynamic'`, sem `'unsafe-inline'`.
- Liberar só os domínios exigidos pelo SDK do Mercado Pago em `script-src`, `connect-src` e `frame-src` (3DS). Lista exata entra aqui quando o SDK for integrado.
- Avaliar `report-to` para receber violações de CSP.

## Inventário de scripts

Todo script que roda no navegador. **Adicionar um item é decisão de PR**, nunca de tarefa.

| Script | Origem | Páginas | Motivo |
|---|---|---|---|
| Next.js / React (runtime e chunks) | próprio domínio (`/_next/static`) | todas | Framework |
| Three.js r128 | próprio domínio (bundle, import dinâmico) | `/checkout` | Cartão 3D |
| JSON-LD (`application/ld+json`) | inline, não executável | `/blog/[slug]` | SEO |

Nenhum script de terceiros hoje: sem analytics, pixel, chat ou CDN externa. A fonte Inter é baixada no build (`next/font`) e servida do próprio domínio.

## Outros controles

- **Segredos** só em variável de ambiente (Dokploy), validadas em `src/server/env.ts`. Mensagens de erro listam o nome da variável, nunca o valor. O repositório é público: nada de `.env` commitado (`.gitignore`).
- **Banco** com papel de runtime sem DDL (ver [banco-de-dados.md](banco-de-dados.md)).
- **IP real do cliente:** a produção fica atrás do Cloudflare. O IP vem em `CF-Connecting-IP` (usar no rate limit e no registro do pedido; não confiar em `X-Forwarded-For` cru).
