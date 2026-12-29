import { checkPassword, unauthorized, listExtraProducts, readPrices, readMenu, shopDb, json } from "./_shared.mjs";
import { DEFAULT_MENU } from "../menu.mjs";

// Everything the dashboard shows: categories, shop products (read-only), exclusive
// products and the catalog's own prices.
export default async (req) => {
  if (!checkPassword(req)) return unauthorized();

  const db = shopDb();
  const [categories, products, variants, images] = await Promise.all([
    db.execute("SELECT slug, name FROM Category WHERE slug != 'frontpage' ORDER BY createdAt ASC"),
    db.execute("SELECT id, title FROM Product WHERE status = 'ACTIVE' ORDER BY title"),
    db.execute("SELECT productId, priceCents, onSale, salePriceCents FROM ProductVariant"),
    db.execute("SELECT productId, url FROM ProductImage ORDER BY productId, position"),
  ]);
  db.close();

  const shopPrices = new Map();
  for (const v of variants.rows) {
    const cents = v.onSale && v.salePriceCents != null ? v.salePriceCents : v.priceCents;
    const current = shopPrices.get(v.productId);
    if (current === undefined || cents < current) shopPrices.set(v.productId, cents);
  }
  const firstImage = new Map();
  for (const i of images.rows) if (!firstImage.has(i.productId)) firstImage.set(i.productId, i.url);

  let extras = [];
  let prices = {};
  let menu = null;
  try {
    [extras, prices, menu] = await Promise.all([listExtraProducts(), readPrices(), readMenu()]);
  } catch (err) {
    console.error("Failed to read catalog data from Blobs:", err);
    return json({ error: "Le stockage du catalogue ne répond pas. Réessaie dans un instant." }, 503);
  }

  return json({
    categories: categories.rows.map((c) => ({ slug: c.slug, name: c.name })),
    products: products.rows.map((p) => ({
      id: p.id,
      title: p.title,
      image: firstImage.get(p.id) ?? null,
      shopPrice: shopPrices.get(p.id) ?? null,
    })),
    extras,
    prices,
    menu: menu ?? DEFAULT_MENU,
  });
};

export const config = { path: "/.netlify/functions/catalog-categories" };
