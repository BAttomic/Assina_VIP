import type { MetadataRoute } from "next";
import { SITE_URL } from "@/lib/site";

/** /robots.txt: libera a loja, esconde carrinho e checkout e aponta o sitemap. */
export default function robots(): MetadataRoute.Robots {
  return {
    rules: { userAgent: "*", allow: "/", disallow: ["/carrinho", "/checkout"] },
    sitemap: `${SITE_URL}/sitemap.xml`,
  };
}
