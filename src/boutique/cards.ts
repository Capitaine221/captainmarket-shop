import { formatCents } from "@/lib/money";
import type { Cat, CatKey } from "@/storefront/catalog";
import type { Piece, Shot } from "./pieces";

export type Card = { slug: string; label: string; line: string; colour: string; count: number; from: string; shot: Shot | null; photo: string | null };

/** Colours of the categories that have no product to take one from yet. */
const SOON: Partial<Record<CatKey, string>> = { hats: "#1F7A6D", watches: "#94691B", accessories: "#6A4A9C" };

/** The product that stands for each category, and the colour behind it. Without one, the category's first product is used. */
const FACES: Partial<Record<CatKey, [slug: string, colour: string]>> = {
  tees: ["b4p3-red-camo-ape-head-tee-075955", "#B8323A"],
  hoodies: ["b4p3-double-hood-shark-full-zip-hoodie-662515", "#5E7131"],
  shorts: ["light-blue-washed-double-layer-denim-jorts-515251", "#B5531B"],
  pants: ["purpl3-jeans-pants-10-options-730099", "#0A45B0"],
  perfumes: ["valentino-born-in-roma-women-perfumes-100ml-5-options-603187", "#C23A86"],
};

/** Categories shown on a model. The others keep their product until they get their photo. */
const PHOTOS: Partial<Record<CatKey, string>> = { tees: "/landing/cat-tees.webp", hoodies: "/landing/cat-hoodies.webp", shorts: "/landing/cat-shorts.webp", pants: "/landing/cat-pants.webp", hats: "/landing/cat-hats.webp", perfumes: "/landing/cat-perfume.webp", watches: "/landing/cat-watches.webp", accessories: "/landing/cat-accessories.webp" };

export function toCards(cats: Cat[], pieces: Piece[]): Card[] {
  return cats.map((c) => {
    const own = pieces.filter((p) => p.cat === c.key);
    const [slug, colour] = FACES[c.key] ?? [];
    const face = own.find((p) => p.slug === slug) ?? own[0];
    return { slug: c.slug, label: c.label, line: c.line, colour: colour ?? SOON[c.key] ?? face?.colour ?? "#141414", count: own.length, from: own.length ? formatCents(Math.min(...own.map((p) => p.cents))) : "", shot: face?.shots[0] ?? null, photo: PHOTOS[c.key] ?? null };
  });
}
