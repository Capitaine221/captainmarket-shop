import { cache } from "react";
import { prisma } from "@/lib/prisma";
import { CATS, toItem } from "./catalog";
import type { PopupItem } from "./PopupCard";

export const productInclude = {
  images: { orderBy: { position: "asc" as const } },
  variants: true,
  categories: { include: { category: { select: { slug: true } } } },
};

/** Everything on sale, plus the categories that have at least one product. */
export const getStore = cache(async () => {
  const products = await prisma.product.findMany({
    where: { status: "ACTIVE", externalUrl: null },
    orderBy: { createdAt: "desc" },
    include: productInclude,
  });
  const items = products.map(toItem);
  return { products, items, cats: CATS.filter((c) => items.some((i) => i.cat === c.key)) };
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
