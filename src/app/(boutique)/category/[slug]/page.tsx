import { notFound } from "next/navigation";
import { mixed, toPiece } from "@/boutique/pieces";
import Stage from "@/boutique/Stage";
import { prisma } from "@/lib/prisma";
import { CATS, toItem } from "@/storefront/catalog";
import { getStore, productInclude } from "@/storefront/store";

function sortProducts<T extends { title: string; variants: { priceCents: number }[] }>(products: T[], sort: string) {
  const minPrice = (p: T) => (p.variants.length ? Math.min(...p.variants.map((v) => v.priceCents)) : 0);
  if (sort === "price-asc") return [...products].sort((a, b) => minPrice(a) - minPrice(b));
  if (sort === "price-desc") return [...products].sort((a, b) => minPrice(b) - minPrice(a));
  if (sort === "title-asc") return [...products].sort((a, b) => a.title.localeCompare(b.title));
  return products;
}

async function load(slug: string) {
  if (slug === "links") return null; // no longer part of the storefront
  if (slug === "all") {
    const products = await prisma.product.findMany({
      where: { status: "ACTIVE", externalUrl: null },
      orderBy: { createdAt: "desc" },
      include: productInclude,
    });
    return { title: "Everything", line: null, products };
  }
  const category = await prisma.category.findUnique({
    where: { slug },
    include: { products: { include: { product: { include: productInclude } } } },
  });
  if (slug === "sale") {
    // Everything with a reduced price, plus what was put in the category by hand.
    const { products } = await getStore();
    const known = CATS.find((c) => c.slug === slug)!;
    return { title: category?.label || known.label, line: category?.description || known.line, products: products.filter((p) => toItem(p).sale) };
  }
  const known = CATS.find((c) => c.slug === slug);
  if (!category) return known ? { title: known.label, line: known.line, products: [] } : null;
  return {
    title: category.label || known?.label || category.name,
    line: category.description || known?.line || null,
    products: category.products.map((pc) => pc.product).filter((p) => p.status === "ACTIVE" && !p.externalUrl),
  };
}

export default async function CategoryPage({ params, searchParams }: { params: Promise<{ slug: string }>; searchParams: Promise<{ sort?: string }> }) {
  const { slug } = await params;
  const { sort = "featured" } = await searchParams;
  const [data, { cats, names }] = await Promise.all([load(slug), getStore()]);
  if (!data) notFound();

  const sorted = sortProducts(data.products, sort);
  const products = slug === "all" && sort === "featured" ? mixed(sorted) : sorted;
  const tabs = [{ slug: "all", label: "Everything" }, ...cats];
  // A brand collection has no tab of its own, so it gets one while it is open.
  if (!tabs.some((t) => t.slug === slug)) tabs.splice(1, 0, { slug, label: data.title });

  return (
    <Stage
      key={`${slug}:${sort}`}
      title={data.title}
      line={data.line}
      tabs={tabs.map((t) => ({ href: `/category/${t.slug}`, label: t.label, on: t.slug === slug }))}
      pieces={products.map((p) => toPiece(p, names))}
    />
  );
}
