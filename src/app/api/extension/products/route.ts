import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { slugify } from "@/lib/money";
import { fail, newSku, refuseExtension } from "@/lib/extension";
import { triggerCatalogRebuild } from "@/lib/catalogRebuild";

const optional = z.string().trim().max(80).nullish().transform((v) => v || null);
const cents = z.number().int().min(0).max(100_000_000);
const image = z.string().regex(/^\/api\/images\/[\w-]+$/);

const Product = z.object({
  title: z.string().trim().min(1).max(200),
  description: z.string().trim().max(5000).nullish().transform((v) => v || null),
  status: z.enum(["ACTIVE", "DRAFT"]).default("DRAFT"),
  categoryIds: z.array(z.string()).max(30).default([]),
  option1Name: optional,
  option2Name: optional,
  images: z.array(image).min(1).max(20),
  variants: z.array(z.object({
    option1Value: optional,
    option2Value: optional,
    priceCents: cents,
    salePriceCents: cents.nullish(),
    inventoryQuantity: z.number().int().min(0).max(100_000),
    imageUrl: image.nullish(),
  })).min(1).max(200),
});

/** Creates a product exactly as the admin form does. It never changes an existing one. */
export async function POST(request: Request) {
  const refused = await refuseExtension(request);
  if (refused) return refused;

  const parsed = Product.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return fail(`Produit refusé : ${parsed.error.issues[0].path.join(".") || "contenu"} invalide.`);
  const p = parsed.data;

  if (p.variants.some((v) => v.salePriceCents != null && v.salePriceCents >= v.priceCents)) return fail("Le prix réduit doit être plus bas que le prix.");
  const seen = new Set(p.variants.map((v) => JSON.stringify([v.option1Value, v.option2Value])));
  if (seen.size !== p.variants.length) return fail("Deux variantes sont identiques.");
  const categoryIds = [...new Set(p.categoryIds)];
  if ((await prisma.category.count({ where: { id: { in: categoryIds } } })) !== categoryIds.length) return fail("Une catégorie n'existe plus. Actualise le lien avec Captain Market.");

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
      variants: {
        create: p.variants.map((v) => ({
          title: [v.option1Value, v.option2Value].filter(Boolean).join(" / ") || "Default",
          option1Value: v.option1Value,
          option2Value: v.option2Value,
          priceCents: v.priceCents,
          onSale: v.salePriceCents != null,
          salePriceCents: v.salePriceCents ?? null,
          inventoryQuantity: v.inventoryQuantity,
          sku: skus.get(v.option1Value),
          imageUrl: v.imageUrl ?? null,
        })),
      },
      images: { create: p.images.map((url, position) => ({ url, position })) },
      categories: { create: categoryIds.map((categoryId) => ({ categoryId })) },
    },
  });

  revalidatePath("/admin/products");
  revalidatePath("/");
  if (p.status === "ACTIVE") triggerCatalogRebuild();
  return NextResponse.json({ id: product.id, status: product.status, adminPath: `/admin/products/${product.id}`, path: `/product/${product.slug}` });
}
