"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { slugify } from "@/lib/money";
import { originalName } from "@/storefront/names";
import { createAdminSession, destroyAdminSession, requireAdmin } from "@/lib/auth";
import { checkRateLimit, getClientIp } from "@/lib/rateLimit";
import { safeCompare } from "@/lib/safeCompare";
import { triggerCatalogRebuild } from "@/lib/catalogRebuild";

const LOGIN_MAX_ATTEMPTS = 5;
const LOGIN_WINDOW_MS = 15 * 60 * 1000;

export async function loginAction(_prevState: { error?: string } | undefined, formData: FormData) {
  const ip = await getClientIp();
  const { allowed, retryAfterMs } = checkRateLimit(`login:${ip}`, LOGIN_MAX_ATTEMPTS, LOGIN_WINDOW_MS);
  if (!allowed) {
    const minutes = Math.ceil(retryAfterMs / 60_000);
    return { error: `Trop de tentatives. Réessaie dans ${minutes} minute${minutes > 1 ? "s" : ""}.` };
  }

  const password = String(formData.get("password") ?? "");
  const expected = process.env.ADMIN_PASSWORD ?? "";
  if (!expected || !safeCompare(password, expected)) {
    return { error: "Mot de passe incorrect." };
  }
  await createAdminSession();
  redirect("/admin");
}

export async function logoutAction() {
  await destroyAdminSession();
  redirect("/admin/login");
}

// ---------- Categories ----------

/** The name shown on the site. Left empty or unchanged, the category keeps its original one. */
function siteLabel(formData: FormData, slug: string) {
  const label = String(formData.get("label") ?? "").trim().slice(0, 40);
  return label && label !== originalName(slug) ? label : null;
}

export async function createCategory(formData: FormData) {
  await requireAdmin();
  const name = String(formData.get("name") ?? "").trim();
  if (!name) throw new Error("Le nom est requis.");
  const description = String(formData.get("description") ?? "").trim() || null;
  const imageUrl = String(formData.get("imageUrl") ?? "").trim() || null;
  let slug = slugify(name);

  const existing = await prisma.category.findUnique({ where: { slug } });
  if (existing) slug = `${slug}-${Date.now().toString(36)}`;

  await prisma.category.create({ data: { name, label: siteLabel(formData, slug), slug, description, imageUrl } });
  revalidatePath("/admin/categories");
  revalidatePath("/", "layout");
  triggerCatalogRebuild();
  redirect("/admin/categories?ok=categorie");
}

export async function updateCategory(id: string, formData: FormData) {
  await requireAdmin();
  const name = String(formData.get("name") ?? "").trim();
  const description = String(formData.get("description") ?? "").trim() || null;
  const imageUrl = String(formData.get("imageUrl") ?? "").trim() || null;
  if (!name) throw new Error("Le nom est requis.");

  // Only the categories of the shop's menus have these two fields in their form.
  const picture = (field: string) => (formData.has(field) ? String(formData.get(field)).trim() || null : undefined);

  const { slug } = await prisma.category.findUniqueOrThrow({ where: { id }, select: { slug: true } });
  await prisma.category.update({
    where: { id },
    data: { name, label: siteLabel(formData, slug), description, imageUrl, homeImageUrl: picture("homeImageUrl"), menuImageUrl: picture("menuImageUrl") },
  });
  revalidatePath("/admin/categories");
  revalidatePath("/", "layout");
  triggerCatalogRebuild();
  redirect("/admin/categories?ok=categorie");
}

export async function deleteCategory(id: string) {
  await requireAdmin();
  await prisma.category.delete({ where: { id } });
  revalidatePath("/admin/categories");
  revalidatePath("/", "layout");
  triggerCatalogRebuild();
}

// ---------- Products ----------

type VariantInput = {
  id?: string;
  title: string;
  priceCents: number;
  onSale: boolean;
  salePriceCents: number | null;
  inventoryQuantity: number;
  sku?: string;
  option1Value?: string;
  option2Value?: string;
  imageUrl?: string;
};

function parseVariantsFromForm(formData: FormData): VariantInput[] {
  const ids = formData.getAll("variant_id") as string[];
  const opt1Values = formData.getAll("variant_option1") as string[];
  const opt2Values = formData.getAll("variant_option2") as string[];
  const prices = formData.getAll("variant_price") as string[];
  const onSaleFlags = formData.getAll("variant_onsale") as string[];
  const salePrices = formData.getAll("variant_saleprice") as string[];
  const stocks = formData.getAll("variant_stock") as string[];
  const skus = formData.getAll("variant_sku") as string[];
  const imageUrls = formData.getAll("variant_image") as string[];

  const variants: VariantInput[] = [];
  for (let i = 0; i < prices.length; i++) {
    const id = (ids[i] ?? "").trim() || undefined;
    const option1Value = (opt1Values[i] ?? "").trim() || undefined;
    const option2Value = (opt2Values[i] ?? "").trim() || undefined;
    const title = [option1Value, option2Value].filter(Boolean).join(" / ") || "Default";
    const priceCents = Math.round(parseFloat(prices[i] || "0") * 100);
    const onSale = onSaleFlags[i] === "true";
    const salePriceRaw = (salePrices[i] ?? "").trim();
    const salePriceCents = onSale && salePriceRaw ? Math.round(parseFloat(salePriceRaw) * 100) : null;
    const inventoryQuantity = parseInt(stocks[i] || "0", 10) || 0;
    const sku = (skus[i] ?? "").trim() || undefined;
    const imageUrl = (imageUrls[i] ?? "").trim() || undefined;
    variants.push({ id, title, priceCents, onSale, salePriceCents, inventoryQuantity, sku, option1Value, option2Value, imageUrl });
  }
  if (variants.length === 0) {
    variants.push({ title: "Default", priceCents: 0, onSale: false, salePriceCents: null, inventoryQuantity: 0 });
  }
  return variants;
}

/** Pictures in order. One can be linked to a colour (first option), if a variant still has it. */
function parseImagesFromForm(formData: FormData, variants: VariantInput[]) {
  const options = formData.getAll("image_option") as string[];
  const known = new Set(variants.map((v) => v.option1Value));
  return (formData.getAll("image_url") as string[])
    .map((u, i) => ({ url: u.trim(), option1Value: options[i] && known.has(options[i]) ? options[i] : null }))
    .filter((i) => i.url)
    .map((i, position) => ({ ...i, position }));
}

export async function createProduct(formData: FormData) {
  await requireAdmin();
  const title = String(formData.get("title") ?? "").trim();
  if (!title) throw new Error("Le titre est requis.");
  const description = String(formData.get("description") ?? "").trim() || null;
  const status = String(formData.get("status") ?? "ACTIVE");
  const categoryIds = formData.getAll("categoryIds") as string[];
  const option1Name = String(formData.get("option1Name") ?? "").trim() || null;
  const option2Name = String(formData.get("option2Name") ?? "").trim() || null;

  let slug = slugify(title);
  const existing = await prisma.product.findUnique({ where: { slug } });
  if (existing) slug = `${slug}-${Date.now().toString(36)}`;

  const variants = parseVariantsFromForm(formData);
  const images = parseImagesFromForm(formData, variants);

  await prisma.product.create({
    data: {
      title,
      slug,
      description,
      status,
      option1Name,
      option2Name,
      variants: { create: variants },
      images: { create: images },
      categories: { create: categoryIds.map((categoryId) => ({ categoryId })) },
    },
  });

  revalidatePath("/admin/products");
  revalidatePath("/");
  triggerCatalogRebuild();
  redirect("/admin/products?ok=produit");
}

export async function updateProduct(id: string, formData: FormData) {
  await requireAdmin();
  const title = String(formData.get("title") ?? "").trim();
  if (!title) throw new Error("Le titre est requis.");
  const description = String(formData.get("description") ?? "").trim() || null;
  const status = String(formData.get("status") ?? "ACTIVE");
  const categoryIds = formData.getAll("categoryIds") as string[];
  const option1Name = String(formData.get("option1Name") ?? "").trim() || null;
  const option2Name = String(formData.get("option2Name") ?? "").trim() || null;

  const variants = parseVariantsFromForm(formData);
  const images = parseImagesFromForm(formData, variants);

  // Existing variants are updated in place (not deleted+recreated) so that variant ids referenced
  // by past OrderItems stay valid — deleting an ordered variant hits a foreign key constraint.
  const existingVariants = await prisma.productVariant.findMany({ where: { productId: id }, select: { id: true } });
  const existingIds = new Set(existingVariants.map((v) => v.id));
  const submittedIds = new Set(variants.filter((v) => v.id).map((v) => v.id));
  const idsToDelete = [...existingIds].filter((existingId) => !submittedIds.has(existingId));
  const toUpdate = variants.filter((v) => v.id && existingIds.has(v.id));
  const toCreate = variants.filter((v) => !v.id || !existingIds.has(v.id));

  try {
    await prisma.$transaction([
      ...(idsToDelete.length ? [prisma.productVariant.deleteMany({ where: { id: { in: idsToDelete } } })] : []),
      ...toUpdate.map((v) =>
        prisma.productVariant.update({
          where: { id: v.id },
          data: {
            title: v.title,
            priceCents: v.priceCents,
            onSale: v.onSale,
            salePriceCents: v.salePriceCents,
            inventoryQuantity: v.inventoryQuantity,
            sku: v.sku ?? null,
            option1Value: v.option1Value ?? null,
            option2Value: v.option2Value ?? null,
            imageUrl: v.imageUrl ?? null,
          },
        })
      ),
      prisma.productImage.deleteMany({ where: { productId: id } }),
      prisma.productCategory.deleteMany({ where: { productId: id } }),
      prisma.product.update({
        where: { id },
        data: {
          title,
          description,
          status,
          option1Name,
          option2Name,
          variants: { create: toCreate },
          images: { create: images },
          categories: { create: categoryIds.map((categoryId) => ({ categoryId })) },
        },
      }),
    ]);
  } catch (e) {
    if (e instanceof Error && e.message.includes("FOREIGN KEY constraint failed")) {
      throw new Error("Impossible de retirer une variante déjà présente dans une commande passée.");
    }
    throw e;
  }

  revalidatePath("/admin/products");
  revalidatePath("/");
  triggerCatalogRebuild();
  redirect("/admin/products?ok=produit");
}

export async function deleteProduct(id: string) {
  await requireAdmin();
  await prisma.product.delete({ where: { id } });
  revalidatePath("/admin/products");
  revalidatePath("/");
  triggerCatalogRebuild();
}
