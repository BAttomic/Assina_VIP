import Link from "next/link";
import { ChevronRight } from "lucide-react";
import BlogCard from "@/components/blog/BlogCard";
import { getPosts } from "@/data/blog";

/** Quantos posts aparecem na Home: uma linha da grade no desktop. */
const LIMIT = 4;

/** Últimos posts do blog, no fim da Home (antes do Footer). Some se não houver post. */
export default async function BlogSection() {
  const posts = (await getPosts()).slice(0, LIMIT);
  if (posts.length === 0) return null;

  return (
    <section className="blog-section" aria-labelledby="blog-title">
      <div className="blog-inner">
        <div className="section-heading blog-heading">
          <div>
            <h2 id="blog-title">Blog AssinaVip</h2>
            <p>Dicas, novidades e guias para aproveitar melhor suas assinaturas.</p>
          </div>
          <Link href="/blog" className="blog-see-all">
            Ver todos
            <ChevronRight size={18} strokeWidth={1.8} aria-hidden="true" />
          </Link>
        </div>

        <div className="blog-grid">
          {posts.map((post) => <BlogCard key={post.slug} post={post} />)}
        </div>
      </div>
    </section>
  );
}
