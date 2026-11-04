import Image from "next/image";
import Link from "next/link";
import type { BlogPost } from "@/data/blog";
import { formatDate } from "@/lib/format";

type Props = {
  post: BlogPost;
  /** Mostra a data de publicação (na listagem /blog). Na Home fica de fora. */
  showDate?: boolean;
};

/** Card de post: Home (BlogSection) e /blog. O card inteiro é o link para o post. */
export default function BlogCard({ post, showDate = false }: Props) {
  return (
    <article className="blog-card">
      <Link href={`/blog/${post.slug}`} className="blog-card-link">
        <div className="blog-card-image">
          <Image src={post.coverImage} alt={post.coverAlt} fill sizes="(max-width: 560px) 80vw, (max-width: 900px) 45vw, 260px" />
        </div>
        {showDate && <time className="blog-card-date" dateTime={post.publishedAt}>{formatDate(post.publishedAt)}</time>}
        <h3>{post.title}</h3>
        <p>{post.excerpt}</p>
      </Link>
    </article>
  );
}
