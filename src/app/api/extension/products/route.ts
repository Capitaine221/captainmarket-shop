import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { slugify } from "@/lib/money";
import { newSku, refuseExtension } from "@/lib/extension";
import { readProduct, variantData } from "@/lib/extensionProduct";
import { triggerCatalogRebuild } from "@/lib/catalogRebuild";

/** Creates a product exactly as the admin form does. To change one, see [id]/route.ts. */
export async function POST(request: Request) {
  const refused = await refuseExtension(request);
  if (refused) return refused;
  const read = await readProduct(request);
  if ("refused" in read) return read.refused;
  const { p } = read;

  let slug = slugify(p.title) || "product";
  if (await prisma.product.findUnique({ where: { slug } })) slug = `${slug}-${Date.now().toString(36)}`;

  // One code per colour (or other first option), shared by its sizes.
  const skus = new Map(p.variants.map((v) => [v.option1Value, newSku()]));
  const product = await prisma.product.create({
    data: {
      title: p.title,
      slug,
      description: p.description,
      status: p.status,
      option1Name: p.option1Name,
      option2Name: p.option2Name,
      variants: { create: p.variants.map((v) => ({ ...variantData(v), inventoryQuantity: v.inventoryQuantity, sku: skus.get(v.option1Value) })) },
      images: { create: p.images.map((i, position) => ({ ...i, position })) },
      categories: { create: p.categoryIds.map((categoryId) => ({ categoryId })) },
    },
  });

  revalidatePath("/admin/products");
  revalidatePath("/", "layout");
  if (p.status === "ACTIVE") triggerCatalogRebuild();
  return NextResponse.json({ id: product.id, status: product.status, adminPath: `/admin/products/${product.id}`, path: `/product/${product.slug}` });
}
