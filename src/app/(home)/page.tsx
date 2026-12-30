import Landing from "@/landing/Landing";
import { getStore } from "@/storefront/store";

export default async function HomePage() {
  const { cats } = await getStore();
  return <Landing cats={cats} />;
}
