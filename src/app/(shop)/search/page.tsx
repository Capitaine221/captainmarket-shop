import { prisma } from "@/lib/prisma";
import { toItem } from "@/storefront/catalog";
import { productInclude } from "@/storefront/store";
import { Grid } from "@/storefront/ui";

export default async function SearchPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string }>;
}) {
  const { q = "" } = await searchParams;
  const query = q.trim();

  const products = query
    ? await prisma.product.findMany({
        where: {
          status: "ACTIVE",
          externalUrl: null,
          title: { contains: query },
        },
        include: productInclude,
      })
    : [];

  return (
    <div className="plain">
      <h1 className="plain-h">Search</h1>
      <form className="max-w-lg mb-10">
        <input
          type="search"
          name="q"
          defaultValue={query}
          placeholder="Search products"
          aria-label="Search products"
          className="w-full bg-ink-2 border border-line rounded-btn px-4 py-3 text-cream placeholder:text-cream/70 outline-none focus:border-gold"
        />
      </form>

      {query && (
        <p className="text-sm text-cream/70 mb-8">
          {products.length} result{products.length === 1 ? "" : "s"} for &ldquo;{query}&rdquo;
        </p>
      )}

      {query && products.length === 0 && (
        <p className="text-cream/70 text-sm">No products found. Try a different search.</p>
      )}

      <Grid items={products.map(toItem)} />
    </div>
  );
}
