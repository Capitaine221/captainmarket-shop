import { toCards } from "@/boutique/cards";
import { mixed, toPiece } from "@/boutique/pieces";
import Landing from "@/landing/Landing";
import { CATS } from "@/storefront/catalog";
import { getStore } from "@/storefront/store";

export default async function HomePage() {
  const { products, items, cats } = await getStore();
  const picked = products.filter((p) => p.categories.some((c) => c.category.slug === "best-sellers"));
  const best = mixed(picked.length ? picked : products).map(toPiece).map(({ slug, name, price, colour, shots }) => ({ slug, name, price, colour, shot: shots[0] ?? null }));
  return <Landing cats={cats} items={items} best={best} cards={toCards(CATS.filter((c) => c.soon || cats.includes(c)), products.map(toPiece))} />;
}
