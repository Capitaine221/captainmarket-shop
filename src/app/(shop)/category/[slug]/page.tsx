import Image from "next/image";
import { notFound } from "next/navigation";
import SortSelect from "@/components/SortSelect";
import { prisma } from "@/lib/prisma";
import { CATS, focus, keyForSlug, mix, portrait, toItem } from "@/storefront/catalog";
import { productInclude } from "@/storefront/store";
import { Grid } from "@/storefront/ui";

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
  if (!category) return null;
  const known = CATS.find((c) => c.slug === slug);
  return {
    title: known?.label ?? category.name,
    line: category.description || known?.line || null,
    products: category.products.map((pc) => pc.product).filter((p) => p.status === "ACTIVE" && !p.externalUrl),
  };
}

export default async function CategoryPage({ params, searchParams }: { params: Promise<{ slug: string }>; searchParams: Promise<{ sort?: string }> }) {
  const { slug } = await params;
  const { sort = "featured" } = await searchParams;
  const data = await load(slug);
  if (!data) notFound();

  const sorted = sortProducts(data.products, sort).map(toItem);
  const items = slug === "all" && sort === "featured" ? mix(sorted) : sorted;

  return (
    <>
      <section className="c-head">
        <div>
          <h1>{data.title}</h1>
          {data.line && <p>{data.line}</p>}
        </div>
        <div><Image src={portrait(keyForSlug(slug))} alt="" fill priority style={focus(keyForSlug(slug))} sizes="(min-width: 900px) 50vw, 100vw" /></div>
      </section>
      <section className="pieces">
        <div className="c-tools">
          <p>{items.length} {items.length === 1 ? "piece" : "pieces"}</p>
          <SortSelect />
        </div>
        {items.length ? <Grid items={items} /> : <p className="c-empty">Nothing here right now. New pieces are added regularly.</p>}
      </section>
    </>
  );
}
