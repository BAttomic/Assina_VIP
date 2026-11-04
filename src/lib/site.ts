/**
 * Endereço público da loja, usado em links absolutos (sitemap, canonical, Open Graph, JSON-LD).
 * Vem de NEXT_PUBLIC_APP_URL (definida no Dokploy, ver docs/deploy-e-infra.md).
 */
export const SITE_URL = (process.env.NEXT_PUBLIC_APP_URL || "https://assinavip.battomic.com").replace(/\/$/, "");

export const SITE_NAME = "AssinaVip";
