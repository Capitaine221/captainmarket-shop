import { notFound } from "next/navigation";
import { mixed, toPiece } from "@/boutique/pieces";
import Product from "@/boutique/Product";
import { prisma } from "@/lib/prisma";
import { CATS } from "@/storefront/catalog";
import { getStore, productInclude } from "@/storefront/store";

const COLUMNS = 4;

export default async function ProductPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const [product, { products, names }] = await Promise.all([prisma.product.findUnique({ where: { slug }, include: productInclude }), getStore()]);
  if (!product || product.status !== "ACTIVE") notFound();

  const piece = toPiece(product, names);
  const cat = CATS.find((c) => c.key === piece.cat);
  // Same category first; a small category is completed with the rest of the shop.
  const others = mixed(products.filter((p) => p.id !== product.id)).map((p) => toPiece(p, names));
  const related = [...others.filter((p) => p.cat === piece.cat), ...others.filter((p) => p.cat !== piece.cat)].slice(0, COLUMNS);

  return <Product key={piece.id} p={piece} external={product.externalUrl} back={cat ? { href: `/category/${cat.slug}`, label: names[cat.slug] ?? cat.label } : { href: "/category/all", label: "Everything" }} related={related} />;
}
