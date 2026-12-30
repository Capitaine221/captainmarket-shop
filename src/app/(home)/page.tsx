import { toCards } from "@/boutique/cards";
import { toPiece } from "@/boutique/pieces";
import Landing from "@/landing/Landing";
import { getStore } from "@/storefront/store";

export default async function HomePage() {
  const { products, items, cats } = await getStore();
  return <Landing cats={cats} items={items} cards={toCards(cats, products.map(toPiece))} />;
}
