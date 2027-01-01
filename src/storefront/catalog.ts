import cutouts from "@/lib/cutouts.json";
import { effectivePriceCents, formatCents } from "@/lib/money";

export type CatKey = "tees" | "hoodies" | "shorts" | "pants" | "hats" | "perfumes" | "watches" | "accessories" | "jackets" | "sneakers" | "sale";
/** `soon`: announced on the landing before it has any product. */
export type Cat = { key: CatKey; slug: string; label: string; line: string; soon?: boolean };

/** Storefront categories, in display order. Those without products stay hidden until they have stock. */
export const CATS: Cat[] = [
  { key: "tees", slug: "t-shirts", label: "T-Shirts", line: "Heavy cotton and considered cuts." },
  { key: "hoodies", slug: "hoodies", label: "Hoodies", line: "Full zips and pullovers with real weight to them." },
  { key: "shorts", slug: "shorts-collection", label: "Shorts", line: "Easy fits for warm days." },
  { key: "pants", slug: "pants-collectoin", label: "Pants", line: "Comfort you can wear anywhere." },
  { key: "sneakers", slug: "sneakers", label: "Shoes", line: "Pairs worth keeping clean.", soon: true },
  { key: "hats", slug: "hats", label: "Hats", line: "Caps, beanies and everything that tops it off.", soon: true },
  { key: "perfumes", slug: "luxury-perfumes", label: "Perfumes", line: "The last layer you put on, and the one they remember." },
  { key: "watches", slug: "watches", label: "Watches", line: "The detail people notice first.", soon: true },
  { key: "accessories", slug: "accessories", label: "Accessories", line: "The small pieces that finish it.", soon: true },
  { key: "sale", slug: "sale", label: "Sale", line: "Good pieces at a lower price.", soon: true },
  { key: "jackets", slug: "jackets", label: "Jackets", line: "Outer layers for the cold months." },
];

/** The sale gathers reduced products by itself. They keep their own category everywhere else. */
export const onSale = (p: { variants: { onSale: boolean; salePriceCents: number | null }[] }) => p.variants.some((v) => v.onSale && v.salePriceCents != null);

const SHOT = new Set<CatKey>(["tees", "hoodies", "shorts", "pants", "perfumes"]);

/** Campaign portrait of a category; categories without their own picture use the main one. */
export const portrait = (key: CatKey | null) => `/campaign/maison-${key && SHOT.has(key) ? key : "hero"}.webp`;

/** Vertical focus of each portrait, so a cropped frame keeps the garment (or the bottles) in view. */
const FOCUS: Partial<Record<CatKey, string>> = { tees: "50% 15%", hoodies: "50% 62%", shorts: "50% 78%", pants: "50% 15%", perfumes: "50% 80%" };
export const focus = (key: CatKey | null) => ({ objectPosition: (key && FOCUS[key]) || "50% 22%" });

/** Maps any category slug, brand collections included, to the closest portrait. */
export function keyForSlug(slug: string): CatKey | null {
  const exact = CATS.find((c) => c.slug === slug);
  if (exact) return exact.key;
  if (/hood|sweat/.test(slug)) return "hoodies";
  if (/tee|shirt|streetwear/.test(slug)) return "tees";
  if (/jean|pant/.test(slug)) return "pants";
  if (/perfume|fragrance/.test(slug)) return "perfumes";
  return null;
}

export const inCat = (p: { cat: CatKey; sale: boolean }, key: CatKey) => (key === "sale" ? p.sale : p.cat === key);

const CUT = new Set<string>(cutouts);

/** Transparent version of a catalog photo when there is one; new uploads use the original photo. */
export function cutout(url: string): { src: string; cut: boolean } {
  const m = url.match(/^\/products\/(.+)\.\w+$/);
  return m && CUT.has(m[1]) ? { src: `/cutouts/${m[1]}.webp`, cut: true } : { src: url, cut: false };
}

/** Drops internal notes such as "(+10 OPTIONS)" from a title. */
export const cleanTitle = (t: string) => t.replace(/\s*\(\+.*?\)/g, "").trim();

export type RawVariant = {
  id: string;
  title: string;
  priceCents: number;
  onSale: boolean;
  salePriceCents: number | null;
  inventoryQuantity: number;
  imageUrl?: string | null;
};
export type Picture = { url: string; option1Value?: string | null };
/** Pictures to show for a colour (or other first option): its own and the general ones. All of them when none is linked. */
export function picturesFor<T extends { option1Value?: string | null }>(all: T[], value?: string | null): T[] {
  if (!value || !all.some((i) => i.option1Value)) return all;
  const own = all.filter((i) => !i.option1Value || i.option1Value === value);
  return own.length ? own : all;
}
export type RawProduct = {
  id: string;
  slug: string;
  title: string;
  images: Picture[];
  variants: RawVariant[];
  categories?: { category: { slug: string } }[];
};

export type Item = {
  id: string;
  slug: string;
  title: string;
  cat: CatKey;
  sale: boolean;
  price: string;
  was: string | null;
  soldOut: boolean;
  img: { src: string; cut: boolean } | null;
  img2: { src: string; cut: boolean } | null;
  /** One picture per variant (sizes share theirs), main picture first. */
  shots: { src: string; cut: boolean }[];
  /** Set when there is a single variant, which can go straight to the bag. */
  quick: { variant: RawVariant; imageUrl: string | null } | null;
};

/** Leaves out the few variants still shot on a dark backdrop: they would flash between cutouts. */
function slideshow(p: RawProduct, looks: string[]) {
  if (p.variants.length < 2) return [];
  // When only some variants are linked to a picture, the gallery holds the missing ones.
  const partial = looks.length > 0 && p.variants.some((v) => !v.imageUrl);
  const main = partial ? p.images : p.images.slice(0, 1);
  const all = [...new Set([...main.map((i) => i.url), ...looks])].map(cutout);
  return all[0]?.cut ? all.filter((s) => s.cut) : all;
}

export function toItem(p: RawProduct): Item {
  const cheapest = p.variants.reduce<RawVariant | null>(
    (b, v) => (!b || effectivePriceCents(v) < effectivePriceCents(b) ? v : b),
    null
  );
  const inStock = p.variants.filter((v) => v.inventoryQuantity > 0);
  const looks = (inStock.length ? inStock : p.variants).flatMap((v) => v.imageUrl ?? []);
  const slugs = p.categories?.map((c) => c.category.slug) ?? [];
  return {
    id: p.id,
    slug: p.slug,
    title: cleanTitle(p.title),
    cat: CATS.find((c) => c.key !== "sale" && slugs.includes(c.slug))?.key ?? "tees",
    sale: slugs.includes("sale") || onSale(p),
    price: cheapest ? formatCents(effectivePriceCents(cheapest)) : "",
    was: cheapest?.onSale && cheapest.salePriceCents != null ? formatCents(cheapest.priceCents) : null,
    soldOut: !p.variants.some((v) => v.inventoryQuantity > 0),
    img: p.images[0] ? cutout(p.images[0].url) : null,
    img2: p.images[1] ? cutout(p.images[1].url) : null,
    shots: slideshow(p, looks),
    quick: p.variants.length === 1 ? { variant: p.variants[0], imageUrl: p.images[0]?.url ?? null } : null,
  };
}

/** Alternates categories so the full collection does not open on a long run of the same thing. */
export function mix(items: Item[]): Item[] {
  const buckets = CATS.map((c) => items.filter((i) => i.cat === c.key)).filter((b) => b.length);
  const out: Item[] = [];
  for (let n = 0; out.length < items.length; n++) for (const b of buckets) if (b[n]) out.push(b[n]);
  return out;
}
