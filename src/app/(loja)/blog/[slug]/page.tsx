import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ChevronRight } from "lucide-react";
import SimilarProducts from "@/components/product/SimilarProducts";
import { getPostBySlug, getPosts, type BlogBlock } from "@/data/blog";
import { getProductsByIds } from "@/data/products";
import { formatDate } from "@/lib/format";
import { SITE_NAME, SITE_URL } from "@/lib/site";

// Os posts que existem no build viram páginas estáticas. dynamicParams fica ligado (padrão):
// quando o painel publicar um post novo, a página é gerada na primeira visita, sem rebuild.
export async function generateStaticParams() {
  return (await getPosts()).map(({ slug }) => ({ slug }));
}

export async function generateMetadata(props: PageProps<"/blog/[slug]">): Promise<Metadata> {
  const { slug } = await props.params;
  const post = await getPostBySlug(slug);
  if (!post) return {};

  const title = post.seoTitle || post.title;
  const description = post.seoDescription || post.excerpt;
  const url = `/blog/${post.slug}`;
  return {
    title: `${title} | Blog ${SITE_NAME}`,
    description,
    alternates: { canonical: url },
    openGraph: {
      type: "article",
      url,
      title,
      description,
      images: [{ url: post.coverImage, alt: post.coverAlt }],
      publishedTime: post.publishedAt,
      modifiedTime: post.updatedAt ?? post.publishedAt,
      authors: [post.author],
      tags: post.tags,
    },
  };
}

function Block({ block }: { block: BlogBlock }) {
  if (block.type === "heading") return <h2>{block.text}</h2>;
  if (block.type === "list") return <ul>{block.items.map((item) => <li key={item}>{item}</li>)}</ul>;
  return <p>{block.text}</p>;
}

export default async function BlogPostPage(props: PageProps<"/blog/[slug]">) {
  const { slug } = await props.params;
  const post = await getPostBySlug(slug);
  if (!post) notFound();

  const relatedProducts = getProductsByIds(post.relatedProductIds);

  // Dados estruturados: o Google entende a página como artigo (data, autor, imagem).
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "BlogPosting",
    headline: post.title,
    description: post.seoDescription || post.excerpt,
    image: `${SITE_URL}${post.coverImage}`,
    datePublished: post.publishedAt,
    dateModified: post.updatedAt ?? post.publishedAt,
    author: { "@type": "Organization", name: post.author },
    publisher: { "@type": "Organization", name: SITE_NAME, url: SITE_URL },
    mainEntityOfPage: `${SITE_URL}/blog/${post.slug}`,
    keywords: post.tags.join(", "),
  };

  return (
    <main className="blog-post-page">
      <script
        type="application/ld+json"
        // "<" escapado para um texto do post não conseguir fechar a tag <script> (XSS).
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }}
      />

      <nav className="breadcrumb-wrap" aria-label="Você está em">
        <Link href="/">Home</Link>
        <ChevronRight size={20} strokeWidth={1.5} aria-hidden="true" />
        <Link href="/blog">Blog</Link>
        <ChevronRight size={20} strokeWidth={1.5} aria-hidden="true" />
        <span aria-current="page">{post.title}</span>
      </nav>

      <article className="blog-article">
        <header className="blog-article-head">
          {post.tags.length > 0 && (
            <ul className="blog-tags" aria-label="Assuntos">
              {post.tags.map((tag) => <li key={tag}>{tag}</li>)}
            </ul>
          )}
          <h1>{post.title}</h1>
          <p className="blog-article-excerpt">{post.excerpt}</p>
          <p className="blog-article-meta">
            {post.author} · <time dateTime={post.publishedAt}>{formatDate(post.publishedAt)}</time>
            {post.updatedAt && <> · atualizado em <time dateTime={post.updatedAt}>{formatDate(post.updatedAt)}</time></>}
          </p>
        </header>

        <div className="blog-article-cover">
          <Image src={post.coverImage} alt={post.coverAlt} fill sizes="(max-width: 800px) 100vw, 760px" preload />
        </div>

        <div className="blog-article-body">
          {post.content.map((block, index) => (
            // Blocos não têm id e a ordem é fixa dentro do post: aqui o índice é estável.
            <Block key={`${block.type}-${index}`} block={block} />
          ))}
        </div>
      </article>

      <SimilarProducts title="Produtos citados neste post" products={relatedProducts} />
    </main>
  );
}
