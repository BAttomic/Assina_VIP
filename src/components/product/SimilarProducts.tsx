import ProductCard from "@/components/product/ProductCard";
import { subscriptionProducts, type Product } from "@/data/products";

/** Quantos cards a seção mostra: uma linha da grade no desktop. */
const LIMIT = 4;

type Props = {
  title?: string;
  /** Produto que já está na tela (ou no pedido) e não deve ser sugerido de novo. */
  excludeId?: string;
  /** Produtos escolhidos (ex.: os citados num post). Se vier vazio, usa a sugestão padrão. */
  products?: Product[];
};

/**
 * Seção de sugestões no fim da página de produto, do carrinho, do checkout e dos posts do blog.
 * Os cards abrem em nova aba (ver ProductCard), então quem está pagando não perde o pedido.
 * MOCK: sugere as primeiras assinaturas. Com back-end, virá do Catálogo (mesma categoria, mais vendidos).
 */
export default function SimilarProducts({ title = "Produtos Similares", excludeId, products: chosen = [] }: Props) {
  const source = chosen.length > 0 ? chosen : subscriptionProducts;
  const products = source.filter((product) => product.id !== excludeId).slice(0, LIMIT);

  return (
    <section className="similar-section">
      <h2>{title}</h2>
      <div className="product-grid similar-grid">
        {products.map((product) => (
          <ProductCard key={product.id} product={product} />
        ))}
      </div>
    </section>
  );
}
