/**
 * Formatação de preço e data. Toda exibição de preço passa por aqui, nunca formatar inline.
 * Formato único da loja: real brasileiro, "R$ 13,99".
 */

const brl = new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" });

/** 13.99 -> "R$ 13,99"; 1799 -> "R$ 1.799,00". */
export function formatPrice(price: number) {
  // O Intl usa espaço não separável depois de "R$"; ele mantém símbolo e valor na mesma linha.
  return brl.format(price);
}

/** Desconto inteiro de um preço antigo para o atual: (14.99, 13.99) -> 7. Zero quando não há desconto. */
export function discountPercent(oldPrice: number, price: number) {
  if (!(oldPrice > price) || oldPrice <= 0) return 0;
  return Math.round((1 - price / oldPrice) * 100);
}

const longDate = new Intl.DateTimeFormat("pt-BR", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });

/** "2026-10-28" -> "28 de outubro de 2026". Lida como UTC para o dia não mudar com o fuso. */
export function formatDate(isoDate: string) {
  return longDate.format(new Date(`${isoDate}T00:00:00Z`));
}
