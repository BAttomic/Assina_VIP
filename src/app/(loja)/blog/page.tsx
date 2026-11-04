import type { Metadata } from "next";
import Link from "next/link";
import { ChevronRight } from "lucide-react";
import BlogCard from "@/components/blog/BlogCard";
import { getPosts } from "@/data/blog";

const DESCRIPTION = "Dicas, novidades e guias para aproveitar melhor Netflix, Spotify, Canva, CapCut e outras assinaturas digitais.";

export const metadata: Metadata = {
  title: "Blog | AssinaVip",
  description: DESCRIPTION,
  alternates: { canonical: "/blog" },
  openGraph: { type: "website", url: "/blog", title: "Blog AssinaVip", description: DESCRIPTION },
};

export default async function BlogPage() {
  const posts = await getPosts();

  return (
    <main className="blog-page">
      <nav className="breadcrumb-wrap" aria-label="Você está em">
        <Link href="/">Home</Link>
        <ChevronRight size={20} strokeWidth={1.5} aria-hidden="true" />
        <span aria-current="page">Blog</span>
      </nav>

      <header className="blog-page-head">
        <h1>Blog</h1>
        <p>{DESCRIPTION}</p>
      </header>

      {posts.length === 0 ? (
        <p className="blog-empty">Ainda não há posts publicados. Volte em breve.</p>
      ) : (
        <div className="blog-grid blog-page-grid">
          {posts.map((post) => <BlogCard key={post.slug} post={post} showDate />)}
        </div>
      )}
    </main>
  );
}
