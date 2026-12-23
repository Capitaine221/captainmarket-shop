import { mix } from "@/storefront/catalog";
import Home from "@/storefront/Home";
import { getStore } from "@/storefront/store";

export default async function HomePage() {
  const { items, cats } = await getStore();
  return <Home items={mix(items)} cats={cats} />;
}
