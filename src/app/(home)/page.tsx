import { toCards } from "@/boutique/cards";
import { toPiece } from "@/boutique/pieces";
import Landing from "@/landing/Landing";
import { getStore } from "@/storefront/store";

export default async function HomePage() {
  const { products, cats } = await getStore();
  return <Landing cats={cats} cards={toCards(cats, products.map(toPiece))} />;
}
