import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { fail } from "@/lib/extension";

const optional = z.string().trim().max(80).nullish().transform((v) => v || null);
const cents = z.number().int().min(0).max(100_000_000);
const url = z.string().regex(/^\/api\/images\/[\w-]+$/);

const Product = z.object({
  title: z.string().trim().min(1).max(200),
  description: z.string().trim().max(5000).nullish().transform((v) => v || null),
  status: z.enum(["ACTIVE", "DRAFT"]).default("DRAFT"),
  categoryIds: z.array(z.string()).max(30).default([]),
  option1Name: optional,
  option2Name: optional,
  // A picture can belong to one value of the first option, such as a colour.
  images: z.array(z.union([url.transform((u) => ({ url: u, option1Value: null })), z.object({ url, option1Value: optional })])).min(1).max(20),
  variants: z.array(z.object({
    option1Value: optional,
    option2Value: optional,
    priceCents: cents,
    salePriceCents: cents.nullish(),
    inventoryQuantity: z.number().int().min(0).max(100_000),
    imageUrl: url.nullish(),
  })).min(1).max(200),
});
export type ExtensionProduct = z.infer<typeof Product>;

/** The product sent by a linked tool, or the error to answer with. */
export async function readProduct(request: Request): Promise<{ p: ExtensionProduct } | { refused: Response }> {
  const parsed = Product.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return { refused: fail(`Produit refusé : ${parsed.error.issues[0].path.join(".") || "contenu"} invalide.`) };
  const p = parsed.data;
  if (p.variants.some((v) => v.salePriceCents != null && v.salePriceCents >= v.priceCents)) return { refused: fail("Le prix réduit doit être plus bas que le prix.") };
  if (new Set(p.variants.map(variantKey)).size !== p.variants.length) return { refused: fail("Deux variantes sont identiques.") };
  p.categoryIds = [...new Set(p.categoryIds)];
  if ((await prisma.category.count({ where: { id: { in: p.categoryIds } } })) !== p.categoryIds.length) return { refused: fail("Une catégorie n'existe plus. Actualise le lien avec Captain Market.") };
  // The tool may reuse pictures it sent earlier: they must still be here.
  const ids = [...new Set([...p.images.map((i) => i.url), ...p.variants.flatMap((v) => v.imageUrl ?? [])])].map((u) => u.split("/").pop()!);
  if ((await prisma.uploadedImage.count({ where: { id: { in: ids } } })) !== ids.length) return { refused: fail("Une image n'est plus dans la boutique. Envoie-la de nouveau.", 409) };
  const values = new Set(p.variants.map((v) => v.option1Value));
  p.images = p.images.map((i) => (values.has(i.option1Value) ? i : { ...i, option1Value: null }));
  return { p };
}

export const variantKey = (v: { option1Value: string | null; option2Value: string | null }) => JSON.stringify([v.option1Value, v.option2Value]);

type Variant = ExtensionProduct["variants"][number];
/** Everything about a variant except its stock and code, which an update leaves alone. */
export const variantData = (v: Variant) => ({
  title: [v.option1Value, v.option2Value].filter(Boolean).join(" / ") || "Default",
  option1Value: v.option1Value,
  option2Value: v.option2Value,
  priceCents: v.priceCents,
  onSale: v.salePriceCents != null,
  salePriceCents: v.salePriceCents ?? null,
  imageUrl: v.imageUrl ?? null,
});
