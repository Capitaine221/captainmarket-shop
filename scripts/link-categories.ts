/**
 * Links every category of the shop's menus to its row in the admin, with its two pictures.
 * Safe to run again: it adds what is missing and never replaces a name or a picture already there.
 *   npx tsx --env-file=.env scripts/link-categories.ts          shows what would change
 *   npx tsx --env-file=.env scripts/link-categories.ts --write  does it
 */
import { createClient } from "@libsql/client";
import { PHOTOS, toCards } from "../src/boutique/cards";
import { toPiece } from "../src/boutique/pieces";
import { CATS, type CatKey } from "../src/storefront/catalog";

const write = process.argv.includes("--write");
const MENU: Partial<Record<CatKey, string>> = { hats: "/landing/menu-hats.webp", watches: "/landing/menu-watches.webp", accessories: "/landing/menu-accessories.webp", sneakers: "/landing/menu-shoes.webp", sale: "/landing/menu-sale.webp" };

async function main() {
  const db = createClient({ url: process.env.TURSO_DATABASE_URL!, authToken: process.env.TURSO_AUTH_TOKEN || undefined });
  const has = new Set((await db.execute('PRAGMA table_info("Category")')).rows.map((r) => String(r.name)));
  for (const column of ["homeImageUrl", "menuImageUrl", "label"]) {
    if (has.has(column)) continue;
    console.log("+ column", column);
    if (write) await db.execute(`ALTER TABLE "Category" ADD COLUMN "${column}" TEXT`);
    else return console.log("(columns come first: the rest is shown once they exist)");
  }

  const { prisma } = await import("../src/lib/prisma");
  const { productInclude } = await import("../src/storefront/store");
  const products = await prisma.product.findMany({ where: { status: "ACTIVE", externalUrl: null }, orderBy: { createdAt: "desc" }, include: productInclude });
  const cards = toCards(CATS, products.map((p) => toPiece(p)), {});
  for (const [i, c] of CATS.entries()) {
    const home = PHOTOS[c.key];
    if (!home) continue;
    const menu = MENU[c.key] ?? cards[i].menu?.src ?? null;
    const row = await prisma.category.findUnique({ where: { slug: c.slug } });
    const data = { homeImageUrl: row?.homeImageUrl ?? home, menuImageUrl: row?.menuImageUrl ?? menu };
    console.log(row ? "=" : "+ category", c.slug, "|", row?.name ?? c.label, "|", data.homeImageUrl, "|", data.menuImageUrl);
    if (write) await (row ? prisma.category.update({ where: { id: row.id }, data }) : prisma.category.create({ data: { name: c.label, slug: c.slug, ...data } }));
  }
  await prisma.$disconnect();
}
main().catch((e) => { console.error(e); process.exitCode = 1; });
