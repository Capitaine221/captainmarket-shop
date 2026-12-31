import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { fail, newSku, refuseExtension } from "@/lib/extension";
import { readProduct, variantData, variantKey } from "@/lib/extensionProduct";
import { triggerCatalogRebuild } from "@/lib/catalogRebuild";

/**
 * Replaces the content of a product with what the linked tool sends.
 * Kept as they are: its address, the stock and code of variants that stay, and an online product stays online.
 */
export async function PUT(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const refused = await refuseExtension(request);
  if (refused) return refused;
  const { id } = await params;
  const current = await prisma.product.findUnique({ where: { id }, include: { variants: true } });
  if (!current) return fail("Ce produit n'est plus dans Captain Market.", 410);
  const read = await readProduct(request);
  if ("refused" in read) return read.refused;
  const { p } = read;

  const left = new Map(current.variants.map((v) => [variantKey(v), v]));
  const skus = new Map(current.variants.filter((v) => v.sku).map((v) => [v.option1Value, v.sku!]));
  const kept: { id: string; data: ReturnType<typeof variantData> }[] = [];
  const added = [];
  for (const v of p.variants) {
    const old = left.get(variantKey(v));
    if (old) {
      left.delete(variantKey(v));
      kept.push({ id: old.id, data: variantData(v) });
    } else {
      if (!skus.has(v.option1Value)) skus.set(v.option1Value, newSku());
      added.push({ ...variantData(v), inventoryQuantity: v.inventoryQuantity, sku: skus.get(v.option1Value) });
    }
  }
  // A variant already ordered cannot be deleted: it stays, sold out, so the order still names it.
  const keptIds = new Set(kept.map((v) => v.id));
  const gone = current.variants.map((v) => v.id).filter((x) => !keptIds.has(x));
  const ordered = new Set((await prisma.orderItem.findMany({ where: { variantId: { in: gone } }, select: { variantId: true } })).map((o) => o.variantId));
  const status = p.status === "ACTIVE" ? "ACTIVE" : current.status;

  await prisma.$transaction([
    prisma.productVariant.deleteMany({ where: { id: { in: gone.filter((x) => !ordered.has(x)) } } }),
    prisma.productVariant.updateMany({ where: { id: { in: [...ordered] } }, data: { inventoryQuantity: 0, imageUrl: null } }),
    ...kept.map((v) => prisma.productVariant.update({ where: { id: v.id }, data: v.data })),
    prisma.productImage.deleteMany({ where: { productId: id } }),
    // No category sent: those chosen in the admin stay.
    ...(p.categoryIds.length ? [prisma.productCategory.deleteMany({ where: { productId: id } })] : []),
    prisma.product.update({
      where: { id },
      data: {
        title: p.title,
        description: p.description,
        status,
        option1Name: p.option1Name,
        option2Name: p.option2Name,
        variants: { create: added },
        images: { create: p.images.map((i, position) => ({ ...i, position })) },
        categories: { create: p.categoryIds.map((categoryId) => ({ categoryId })) },
      },
    }),
  ]);

  revalidatePath("/admin/products");
  revalidatePath("/", "layout");
  if (status === "ACTIVE") triggerCatalogRebuild();
  return NextResponse.json({ id, status, adminPath: `/admin/products/${id}`, path: `/product/${current.slug}` });
}
