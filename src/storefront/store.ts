import { cache } from "react";
import { prisma } from "@/lib/prisma";
import type { CategoryImages } from "@/boutique/cards";
import { CATS, inCat, toItem } from "./catalog";
import type { PopupItem } from "./PopupCard";

export const productInclude = {
  images: { orderBy: { position: "asc" as const } },
  variants: true,
  categories: { include: { category: { select: { slug: true } } } },
};

/** Pictures chosen in the admin for each category. Without them the shop keeps its original ones, so a failure here is harmless. */
async function getCategoryImages(): Promise<CategoryImages> {
  try {
    const rows = await prisma.category.findMany({ where: { slug: { in: CATS.map((c) => c.slug) } }, select: { slug: true, homeImageUrl: true, menuImageUrl: true } });
    return Object.fromEntries(rows.map((r) => [r.slug, { home: r.homeImageUrl, menu: r.menuImageUrl }]));
  } catch (err) {
    console.error("Category pictures could not be loaded:", err);
    return {};
  }
}

/** Everything on sale, the categories that have at least one product (`cats`), and those shown in the menus (`menu`). */
export const getStore = cache(async () => {
  const [products, images] = await Promise.all([
    prisma.product.findMany({
      where: { status: "ACTIVE", externalUrl: null },
      orderBy: { createdAt: "desc" },
      include: productInclude,
    }),
    getCategoryImages(),
  ]);
  const items = products.map(toItem);
  const cats = CATS.filter((c) => items.some((i) => inCat(i, c.key)));
  return { products, items, cats, images, menu: CATS.filter((c) => c.soon || cats.includes(c)) };
});

/** Active pop-ups, newest first. A failure here must never take the shop down with it. */
export async function getPopups(): Promise<PopupItem[]> {
  try {
    const rows = await prisma.popup.findMany({ where: { active: true }, orderBy: { createdAt: "desc" } });
    return rows.map((p) => ({
      key: `${p.id}:${p.updatedAt.getTime()}`,
      kind: p.kind === "UPDATE" ? "UPDATE" : "PROMO",
      title: p.title,
      message: p.message,
      linkUrl: p.linkUrl,
      linkLabel: p.linkLabel,
    }));
  } catch (err) {
    console.error("Pop-ups could not be loaded:", err);
    return [];
  }
}
