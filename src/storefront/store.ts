import { cache } from "react";
import { brandCollections } from "@/lib/nav";
import { prisma } from "@/lib/prisma";
import type { CategoryImages } from "@/boutique/cards";
import type { Names } from "@/boutique/pieces";
import { CATS, inCat, toItem } from "./catalog";
import type { PopupItem } from "./PopupCard";

export const productInclude = {
  images: { orderBy: { position: "asc" as const } },
  variants: true,
  categories: { include: { category: { select: { slug: true } } } },
};

type Chosen = { images: CategoryImages; names: Names };

/** Pictures and names chosen in the admin for each category. Without them the shop keeps its original ones, so a failure here is harmless. */
async function getChosen(): Promise<Chosen> {
  try {
    const rows = await prisma.category.findMany({ select: { slug: true, label: true, homeImageUrl: true, menuImageUrl: true } });
    return {
      images: Object.fromEntries(rows.map((r) => [r.slug, { home: r.homeImageUrl, menu: r.menuImageUrl }])),
      names: Object.fromEntries(rows.flatMap((r) => (r.label ? [[r.slug, r.label]] : []))),
    };
  } catch (err) {
    console.error("Category names and pictures could not be loaded:", err);
    return { images: {}, names: {} };
  }
}

/** Everything on sale, the categories that have at least one product (`cats`), and those shown in the menus (`menu`). */
export const getStore = cache(async () => {
  const [products, { images, names }] = await Promise.all([
    prisma.product.findMany({
      where: { status: "ACTIVE", externalUrl: null },
      orderBy: { createdAt: "desc" },
      include: productInclude,
    }),
    getChosen(),
  ]);
  const items = products.map(toItem);
  const all = CATS.map((c) => ({ ...c, label: names[c.slug] ?? c.label }));
  const brands = brandCollections.map((b) => ({ ...b, title: names[b.href.replace("/category/", "")] ?? b.title }));
  const cats = all.filter((c) => items.some((i) => inCat(i, c.key)));
  return { products, items, cats, images, names, brands, menu: all.filter((c) => c.soon || cats.includes(c)) };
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
