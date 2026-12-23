import { prisma } from "@/lib/prisma";
import { toItem } from "@/storefront/catalog";
import { Grid } from "@/storefront/ui";

export default async function RelatedProducts({
  categoryId,
  excludeProductId,
}: {
  categoryId: string | null;
  excludeProductId: string;
}) {
  if (!categoryId) return null;

  const links = await prisma.productCategory.findMany({
    where: { categoryId, productId: { not: excludeProductId } },
    take: 4,
    include: {
      product: {
        include: { images: { orderBy: { position: "asc" } }, variants: true },
      },
    },
  });

  const products = links.map((l) => l.product).filter((p) => p.status === "ACTIVE" && !p.externalUrl);
  if (products.length === 0) return null;

  return (
    <section className="pdp-related">
      <h2>You may also like</h2>
      <Grid items={products.map(toItem)} />
    </section>
  );
}
