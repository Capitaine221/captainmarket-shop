import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import Tabs from "@/components/product/Tabs";
import RelatedProducts from "@/components/product/RelatedProducts";
import { CATS, cleanTitle } from "@/storefront/catalog";
import ShareButton from "@/components/ShareButton";
import ProductInteractive from "./ProductInteractive";

export default async function ProductPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const product = await prisma.product.findUnique({
    where: { slug },
    include: {
      images: { orderBy: { position: "asc" } },
      variants: true,
      categories: { include: { category: { select: { slug: true } } } },
    },
  });
  if (!product || product.status !== "ACTIVE") notFound();

  const slugs = product.categories.map((c) => c.category.slug);
  const cat = CATS.find((c) => c.key !== "sale" && slugs.includes(c.slug))?.key ?? "tees";

  return (
    <div className="pdp">
      <ProductInteractive
        productId={product.id}
        productSlug={product.slug}
        title={cleanTitle(product.title)}
        vendor={product.vendor}
        images={product.images}
        variants={product.variants}
        optionNames={[product.option1Name, product.option2Name, product.option3Name]}
        externalUrl={product.externalUrl}
      />

      <div className="pdp-more">
        <div>
          {product.description && (
            <div className="mt-2 text-cream/80 whitespace-pre-line leading-relaxed">
              {product.description}
            </div>
          )}

          <Tabs />
          <ShareButton />
        </div>
      </div>

      <RelatedProducts categoryId={(product.categories.find((c) => c.category.slug === CATS.find((k) => k.key === cat)?.slug) ?? product.categories[0])?.categoryId ?? null} excludeProductId={product.id} />
    </div>
  );
}
