/**
 * Blog. Os posts ainda são MOCK, escritos aqui. O dono do projeto vai publicá-los por um painel
 * (CMS ou painel administrativo, a definir com o back-end; ver docs/arquitetura.md).
 *
 * Páginas e componentes NUNCA leem o array direto: usam getPosts() e getPostBySlug().
 * Quando o painel existir, só o corpo dessas duas funções muda (passam a buscar no banco/API).
 * Por isso elas já são async.
 */

/** Bloco do texto do post. Com o painel, vira o formato do editor (rich text) convertido para isto. */
export type BlogBlock =
  | { type: "paragraph"; text: string }
  | { type: "heading"; text: string }
  | { type: "list"; items: string[] };

export type BlogPost = {
  slug: string;
  title: string;
  /** Resumo do card. Também é a meta description quando seoDescription está vazio. */
  excerpt: string;
  content: BlogBlock[];
  coverImage: string;
  coverAlt: string;
  author: string;
  /** Datas em ISO (AAAA-MM-DD). */
  publishedAt: string;
  updatedAt?: string;
  tags: string[];
  /** Ids de src/data/products.ts mostrados no fim do post ("compre aqui"). */
  relatedProductIds: string[];
  /** Título e descrição só para o Google. Vazios, valem title e excerpt. */
  seoTitle?: string;
  seoDescription?: string;
};

const AUTHOR = "Equipe AssinaVip";

const posts: BlogPost[] = [
  {
    slug: "netflix-premium-4k-vale-a-pena",
    title: "Netflix Premium 4K: vale a pena trocar de plano?",
    excerpt: "Veja o que muda na qualidade de imagem, no áudio e no número de telas para decidir se o Premium combina com você.",
    coverImage: "/assets/netflix-banner.jpg",
    coverAlt: "Banner da Netflix",
    author: AUTHOR,
    publishedAt: "2026-10-28",
    tags: ["Netflix", "Streaming"],
    relatedProductIds: ["netflix-30"],
    content: [
      { type: "paragraph", text: "O plano Premium é o mais completo da Netflix. A diferença para os outros planos aparece principalmente em três pontos: qualidade de imagem, áudio e quantas pessoas podem assistir ao mesmo tempo." },
      { type: "heading", text: "O que o Premium oferece" },
      { type: "list", items: ["Imagem em 4K Ultra HD e HDR nos títulos disponíveis", "Mais telas assistindo ao mesmo tempo", "Áudio espacial em aparelhos compatíveis"] },
      { type: "heading", text: "Para quem vale a pena" },
      { type: "paragraph", text: "Se você tem uma TV 4K e uma boa conexão, a diferença na imagem é visível, principalmente em séries e filmes com muita cor e detalhe. Para quem assiste mais no celular, um plano mais simples costuma resolver." },
      { type: "paragraph", text: "Na AssinaVip, o acesso Premium chega por e-mail logo depois da confirmação do pagamento, com um perfil só seu." },
    ],
  },
  {
    slug: "spotify-premium-como-ativar",
    title: "Spotify Premium: como ativar sua assinatura em minutos",
    excerpt: "Do pagamento ao primeiro play: o passo a passo para usar o acesso que chega no seu e-mail.",
    coverImage: "/assets/spotify-banner.jpg",
    coverAlt: "Banner do Spotify",
    author: AUTHOR,
    publishedAt: "2026-10-21",
    tags: ["Spotify", "Música"],
    relatedProductIds: ["spotify-90"],
    content: [
      { type: "paragraph", text: "Comprar o Spotify Premium na AssinaVip não exige cadastro. Você paga com Pix ou cartão e recebe o acesso automaticamente." },
      { type: "heading", text: "Passo a passo" },
      { type: "list", items: ["Escolha o Spotify Premium e finalize o pagamento", "Abra o e-mail com os dados de acesso", "Entre no aplicativo do Spotify com os dados recebidos", "Pronto: música sem anúncios e com download para ouvir offline"] },
      { type: "heading", text: "Não recebeu o e-mail?" },
      { type: "paragraph", text: "Confira a caixa de spam e a aba de promoções. A entrega é automática e costuma chegar em poucos minutos depois da confirmação do pagamento." },
    ],
  },
  {
    slug: "canva-pro-recursos-para-comecar",
    title: "Canva Pro: 5 recursos para quem está começando",
    excerpt: "Remoção de fundo, kit de marca e outros recursos que economizam tempo em posts, apresentações e currículos.",
    coverImage: "/assets/canva.jpg",
    coverAlt: "Logo do Canva",
    author: AUTHOR,
    publishedAt: "2026-10-14",
    tags: ["Canva", "Design"],
    relatedProductIds: ["canva-30"],
    content: [
      { type: "paragraph", text: "O Canva gratuito já resolve muita coisa, mas alguns recursos do Pro fazem diferença para quem cria conteúdo com frequência." },
      { type: "heading", text: "Os recursos que mais economizam tempo" },
      { type: "list", items: ["Removedor de fundo de imagens com um clique", "Kit de marca com suas cores, fontes e logos salvos", "Redimensionar um design para vários formatos de uma vez", "Biblioteca maior de fotos, vídeos e elementos", "Mais espaço para guardar seus arquivos"] },
      { type: "paragraph", text: "Se você monta posts para redes sociais, apresentações ou materiais de um pequeno negócio, o Pro tende a se pagar em tempo economizado." },
    ],
  },
  {
    slug: "capcut-pro-editar-videos-no-celular",
    title: "CapCut Pro: editar vídeos no celular ficou mais fácil",
    excerpt: "Conheça os recursos do plano Pro e descubra se ele faz sentido para quem cria conteúdo para redes sociais.",
    coverImage: "/assets/capcut.jpg",
    coverAlt: "Logo do CapCut",
    author: AUTHOR,
    publishedAt: "2026-10-07",
    tags: ["CapCut", "Vídeo"],
    relatedProductIds: ["capcut-30"],
    content: [
      { type: "paragraph", text: "O CapCut virou um dos editores mais usados para vídeos curtos. O plano Pro libera efeitos, filtros e ferramentas que não estão na versão gratuita." },
      { type: "heading", text: "Quando o Pro faz sentido" },
      { type: "list", items: ["Você publica vídeos com frequência", "Quer usar efeitos e transições exclusivos do plano", "Precisa de mais espaço na nuvem para seus projetos"] },
      { type: "paragraph", text: "Para quem edita de vez em quando, a versão gratuita pode bastar. Para quem cria conteúdo toda semana, o Pro agiliza bastante o trabalho." },
    ],
  },
];

/** Posts publicados, do mais recente para o mais antigo. */
export async function getPosts(): Promise<BlogPost[]> {
  return [...posts].sort((a, b) => b.publishedAt.localeCompare(a.publishedAt));
}

/** Um post pelo slug, ou null se não existir. */
export async function getPostBySlug(slug: string): Promise<BlogPost | null> {
  return posts.find((post) => post.slug === slug) ?? null;
}
