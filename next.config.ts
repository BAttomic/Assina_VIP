import type { NextConfig } from "next";

/*
 * Headers de segurança. Política completa e inventário de scripts em docs/seguranca.md.
 *
 * CSP sem nonce (guia "Content Security Policy" do Next 16): o site é quase todo estático e
 * nonce obriga renderização dinâmica. Por isso `script-src` precisa de 'unsafe-inline' para os
 * scripts inline do próprio Next. Na Fase 5, o /checkout passa a ter CSP com nonce +
 * 'strict-dynamic' via proxy.ts e libera os domínios do Mercado Pago (SAQ A-EP).
 */
const isDev = process.env.NODE_ENV === "development";

const csp = [
  "default-src 'self'",
  // 'unsafe-eval' só em dev: o React usa eval para reconstruir stacks de erro.
  `script-src 'self' 'unsafe-inline'${isDev ? " 'unsafe-eval'" : ""}`,
  "style-src 'self' 'unsafe-inline'",
  // blob:/data: para as texturas em canvas do cartão 3D e imagens otimizadas.
  "img-src 'self' blob: data:",
  // next/font baixa a Inter no build e serve do próprio domínio.
  "font-src 'self'",
  "connect-src 'self'",
  "worker-src 'self' blob:",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'none'",
  "frame-src 'none'",
  ...(isDev ? [] : ["upgrade-insecure-requests"]),
].join("; ");

const securityHeaders = [
  { key: "Content-Security-Policy", value: csp },
  // 2 anos. Sem `preload` até todos os subdomínios estarem em HTTPS (decisão revisável).
  { key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains" },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  {
    key: "Permissions-Policy",
    value: "camera=(), microphone=(), geolocation=(), usb=(), payment=(self), interest-cohort=()",
  },
  { key: "Cross-Origin-Opener-Policy", value: "same-origin" },
  { key: "X-DNS-Prefetch-Control", value: "off" },
];

const nextConfig: NextConfig = {
  // Gera .next/standalone — o Dockerfile copia só isso pra imagem final.
  output: "standalone",
  // Não anuncia "X-Powered-By: Next.js".
  poweredByHeader: false,
  async headers() {
    return [{ source: "/:path*", headers: securityHeaders }];
  },
};

export default nextConfig;
