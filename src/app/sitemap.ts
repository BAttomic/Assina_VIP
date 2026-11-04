import type { MetadataRoute } from "next";
import { getPosts } from "@/data/blog";
import { categories } from "@/data/categories";
import { SITE_URL } from "@/lib/site";

/** /sitemap.xml: páginas públicas que devem ser indexadas. Carrinho e checkout ficam de fora. */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const posts = await getPosts();

  const pages: MetadataRoute.Sitemap = [
    { url: SITE_URL, changeFrequency: "daily", priority: 1 },
    { url: `${SITE_URL}/produtos`, changeFrequency: "daily", priority: 0.9 },
    { url: `${SITE_URL}/categorias`, changeFrequency: "weekly", priority: 0.7 },
    { url: `${SITE_URL}/avaliacoes`, changeFrequency: "weekly", priority: 0.5 },
    { url: `${SITE_URL}/blog`, changeFrequency: "weekly", priority: 0.7 },
  ];

  const categoryPages: MetadataRoute.Sitemap = categories.map(({ slug }) => ({
    url: `${SITE_URL}/categorias/${slug}`,
    changeFrequency: "weekly",
    priority: 0.6,
  }));

  const postPages: MetadataRoute.Sitemap = posts.map((post) => ({
    url: `${SITE_URL}/blog/${post.slug}`,
    lastModified: post.updatedAt ?? post.publishedAt,
    changeFrequency: "monthly",
    priority: 0.6,
  }));

  return [...pages, ...categoryPages, ...postPages];
}
