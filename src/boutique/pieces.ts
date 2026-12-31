import { effectivePriceCents, formatCents } from "@/lib/money";
import { CATS, cleanTitle, cutout, mix, toItem, type CatKey, type RawProduct, type RawVariant } from "@/storefront/catalog";
import looks from "./looks.json";

const LOOKS = looks as unknown as Record<string, [word: string, colour: string]>;

/** Colours for products added later. All of them carry white text. */
const PALETTE = ["#5E7131", "#C9465F", "#B5531B", "#9C4F8C", "#2C74B8", "#2A7B72", "#8A6A2F", "#4F5FA8"];

const BRAND = /^(B4P3 x CHR0M3 H34RTS|CHR0M3 H34RTS|B4P3|BAPE|3ssentials|Hellstar|K4Y4L1|Valentino|Purpl3)\s+/i;
const PLAIN = /^(the|a|and|x|in|with|full|double|light|graphic|\d+ml)$/i;
const SIZES: Record<string, string> = { small: "S", medium: "M", large: "L", xlarge: "XL", "x-large": "XL", xxlarge: "XXL" };

export type Shot = { url: string; src: string; cut: boolean; option1Value: string | null };
export type PieceVariant = { id: string; title: string; cents: number; price: string; was: string | null; stock: boolean; values: (string | null)[]; imageUrl: string | null };
export type Piece = {
  id: string;
  slug: string;
  cat: CatKey;
  sale: boolean;
  cents: number;
  title: string;
  name: string;
  brand: string;
  word: string;
  colour: string;
  desc: string;
  price: string;
  was: string | null;
  soldOut: boolean;
  shots: Shot[];
  options: { name: string; size: boolean; values: { value: string; label: string }[] }[];
  variants: PieceVariant[];
};

type FullVariant = RawVariant & { option1Value: string | null; option2Value: string | null; option3Value: string | null };
export type FullProduct = Omit<RawProduct, "variants"> & {
  description: string | null;
  option1Name: string | null;
  option2Name: string | null;
  option3Name: string | null;
  variants: FullVariant[];
};

const hash = (s: string) => [...s].reduce((n, c) => (n * 31 + c.charCodeAt(0)) >>> 0, 7);

/** Names chosen in the admin, by category address. */
export type Names = Record<string, string>;

export function toPiece(p: FullProduct, names: Names = {}): Piece {
  const item = toItem(p);
  const title = cleanTitle(p.title);
  const brand = title.match(BRAND)?.[1];
  const rest = brand ? title.slice(brand.length).trim() : title;
  const cat = CATS.find((c) => c.key === item.cat);
  const label = cat ? names[cat.slug] ?? cat.label : "";
  const cap = rest.charAt(0).toUpperCase() + rest.slice(1);
  // Short names take the brand as their first line, so every title fills two lines.
  const short = !!brand && rest.length <= 18;
  const name = short ? `${brand}\n${cap}` : cap;
  const words = rest.split(/\s+/);
  const look = LOOKS[p.slug];
  const optionNames = [p.option1Name, p.option2Name, p.option3Name];
  const linked = p.images.some((i) => i.option1Value);
  const urls = new Map<string, string | null>();
  for (const i of p.images) if (!urls.has(i.url)) urls.set(i.url, i.option1Value ?? null);
  for (const v of p.variants) if (v.imageUrl && !urls.has(v.imageUrl)) urls.set(v.imageUrl, linked ? v.option1Value : null);

  return {
    id: p.id,
    slug: p.slug,
    cat: item.cat,
    sale: item.sale,
    cents: Math.min(...p.variants.map(effectivePriceCents)),
    title,
    name,
    brand: brand && !short ? brand : label,
    word: look?.[0] ?? (words.find((w) => !PLAIN.test(w)) ?? words[0]).slice(0, 12),
    colour: look?.[1] ?? PALETTE[hash(p.slug) % PALETTE.length],
    desc: p.description?.trim() ?? "",
    price: item.price,
    was: item.was,
    soldOut: item.soldOut,
    shots: [...urls].map(([url, option1Value]) => ({ url, option1Value, ...cutout(url) })),
    options: optionNames.flatMap((n, i) => {
      if (!n) return [];
      const values = [...new Set(p.variants.flatMap((v) => [v.option1Value, v.option2Value, v.option3Value][i] ?? []))];
      const size = values.every((v) => v.toLowerCase() in SIZES);
      // One option on the jorts was entered in French; the shop is in English.
      return [{ name: n === "Taille" ? "Size" : n, size, values: values.map((v) => ({ value: v, label: size ? SIZES[v.toLowerCase()] : v })) }];
    }),
    variants: p.variants.map((v) => ({
      id: v.id,
      title: v.title,
      cents: effectivePriceCents(v),
      price: formatCents(effectivePriceCents(v)),
      was: v.onSale && v.salePriceCents != null ? formatCents(v.priceCents) : null,
      stock: v.inventoryQuantity > 0,
      values: optionNames.flatMap((n, i) => (n ? [[v.option1Value, v.option2Value, v.option3Value][i]] : [])),
      imageUrl: v.imageUrl ?? null,
    })),
  };
}

/** Puts products in the storefront's mixed order, one category after the other. */
export function mixed<T extends FullProduct>(products: T[]): T[] {
  const byId = new Map(products.map((p) => [p.id, p]));
  return mix(products.map(toItem)).map((i) => byId.get(i.id)!);
}

/** Screens of four columns. A single leftover would sit alone, so the last two screens share instead. */
export function screens<T>(all: T[]): T[][] {
  const out: T[][] = [];
  for (let i = 0; i < all.length; i += 4) out.push(all.slice(i, i + 4));
  const last = out.at(-1);
  if (out.length > 1 && last?.length === 1) last.unshift(out[out.length - 2].pop()!);
  return out;
}
