import { toCards } from "@/boutique/cards";
import { mixed, toPiece } from "@/boutique/pieces";
import Landing from "@/landing/Landing";
import { getStore } from "@/storefront/store";

export default async function HomePage() {
  const { products, items, cats, menu, images } = await getStore();
  const picked = products.filter((p) => p.categories.some((c) => c.category.slug === "best-sellers"));
  const best = mixed(picked.length ? picked : products).map(toPiece).map(({ slug, name, price, colour, shots }) => ({ slug, name, price, colour, shot: shots[0] ?? null }));
  return <Landing cats={cats} items={items} best={best} cards={toCards(menu, products.map(toPiece), images)} />;
}
