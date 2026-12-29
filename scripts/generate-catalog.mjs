// Generates a standalone, self-contained HTML product catalog (images embedded as base64).
// Meant to be hosted SEPARATELY from the main site (so it stays up if this site goes down).
//
// Usage:
//   node --env-file=.env scripts/generate-catalog.mjs
//
// Reads products from TURSO_DATABASE_URL (production) if set, otherwise falls back to
// the local prisma/dev.db. Image bytes come from either the local public/ folder (seeded
// images — pull the latest repo before regenerating) or directly from Turso for images
// uploaded via the admin's file picker (stored in the UploadedImage table, no git push
// involved at all).

import { createClient } from '@libsql/client';
import fs from 'node:fs';
import path from 'node:path';
import sharp from 'sharp';
import { renderCatalog } from './catalog-template.mjs';
import { DEFAULT_MENU } from '../catalog-site/menu.mjs';

const ROOT = path.join(import.meta.dirname, '..');
const PUBLIC_DIR = path.join(ROOT, 'public');
const OUT_DIR = path.join(ROOT, 'catalog-export');
const HTML_PATH = path.join(OUT_DIR, 'CaptainMarket-Catalogue.html');
const INDEX_PATH = path.join(OUT_DIR, 'index.html'); // served at the catalog site's root by Netlify

fs.mkdirSync(OUT_DIR, { recursive: true });

const dbUrl = process.env.TURSO_DATABASE_URL ?? `file:${path.join(ROOT, 'prisma', 'dev.db')}`;
console.log('Reading products from:', dbUrl.startsWith('file:') ? dbUrl : dbUrl.replace(/\/\/.*@/, '//***@'));
const client = createClient({ url: dbUrl, authToken: process.env.TURSO_AUTH_TOKEN });

const { rows } = await client.execute(`
  SELECT id, title, slug
  FROM Product
  WHERE status = 'ACTIVE'
  ORDER BY title
`);

const { rows: imageRows } = await client.execute(`
  SELECT pi.productId, pi.url, pi.position
  FROM ProductImage pi
  JOIN Product p ON p.id = pi.productId
  WHERE p.status = 'ACTIVE'
  ORDER BY pi.productId, pi.position
`);

// Every real category from the site (mirrors the live nav 1:1 — a product can, and does,
// show up under several categories here, exactly like on the deployed store).
const { rows: allCategories } = await client.execute(`
  SELECT id, name, slug, imageUrl
  FROM Category
  WHERE slug != 'frontpage'
  ORDER BY createdAt ASC
`);

const { rows: pcRows } = await client.execute(`
  SELECT pc.productId as pid, pc.categoryId as cid
  FROM ProductCategory pc
  JOIN Product p ON p.id = pc.productId
  WHERE p.status = 'ACTIVE'
`);

const imagesByProduct = new Map();
for (const r of imageRows) {
  if (!imagesByProduct.has(r.productId)) imagesByProduct.set(r.productId, []);
  imagesByProduct.get(r.productId).push(r.url);
}

const productsByCategory = new Map();
for (const r of pcRows) {
  if (!productsByCategory.has(r.cid)) productsByCategory.set(r.cid, []);
  productsByCategory.get(r.cid).push(r.pid);
}
const productById = new Map(rows.map(p => [p.id, p]));

// Cover photo priority: the category's own imageUrl set in /admin (usually an uploaded
// image, stored in Turso — see resolveImageBuffer below), then a static file matching the
// slug (public/categories/<slug>.png), then its first product's photo as a last resort.
const CATEGORIES = allCategories.map(c => ({
  slug: c.slug,
  label: c.name,
  imageUrl: c.imageUrl,
  cover: `${c.slug}.png`,
  products: (productsByCategory.get(c.id) || []).map(pid => productById.get(pid)).filter(Boolean),
}));

function cleanTitle(title) {
  return title.replace(/\s*\(\+\d+\s*OPTIONS?\)\s*$/i, '').trim();
}

console.log('Category counts:');
for (const c of CATEGORIES) console.log(' -', c.label, c.products.length);

async function toDataUri(srcPath, maxWidth, quality = 76) {
  const buf = await sharp(srcPath)
    .resize({ width: maxWidth, withoutEnlargement: true })
    .flatten({ background: '#111111' })
    .jpeg({ quality })
    .toBuffer();
  return `data:image/jpeg;base64,${buf.toString('base64')}`;
}

async function bufferToDataUri(input, maxWidth, quality = 76) {
  const buf = await sharp(input)
    .resize({ width: maxWidth, withoutEnlargement: true })
    .flatten({ background: '#111111' })
    .jpeg({ quality })
    .toBuffer();
  return `data:image/jpeg;base64,${buf.toString('base64')}`;
}

// Images come from two places depending on how they were added in /admin:
//   - seeded/legacy images: a static file checked into public/ (e.g. "/products/xxx.jpg")
//   - images uploaded via the admin's "Choisir un fichier" button: stored as a blob directly
//     in Turso (UploadedImage table), served at runtime via /api/images/<id>. These never
//     touch the git repo, so they must be read from the database here, not the filesystem.
const uploadedImageIdRe = /^\/api\/images\/([^/?#]+)/;
async function resolveImageDataUri(url, maxWidth, quality = 76) {
  const uploadMatch = url.match(uploadedImageIdRe);
  if (uploadMatch) {
    const { rows: imgRows } = await client.execute({
      sql: 'SELECT data FROM UploadedImage WHERE id = ?',
      args: [uploadMatch[1]],
    });
    if (!imgRows[0]) { console.log('MISSING uploaded image (deleted?):', url); return null; }
    return bufferToDataUri(Buffer.from(imgRows[0].data), maxWidth, quality);
  }
  const src = path.join(PUBLIC_DIR, url.replace(/^\//, ''));
  if (!fs.existsSync(src)) { console.log('MISSING (pull latest repo?):', src); return null; }
  return toDataUri(src, maxWidth, quality);
}

const productImages = new Map();
for (const p of rows) {
  const urls = imagesByProduct.get(p.id) || [];
  const dataUris = [];
  for (const url of urls) {
    const dataUri = await resolveImageDataUri(url, 640, 72);
    if (dataUri) dataUris.push(dataUri);
  }
  productImages.set(p.id, dataUris);
}

// The catalog's own data (exclusive products and catalog-only prices) lives in Netlify
// Blobs on the catalog site, and is read through its public catalog-data function so the
// Netlify and GitHub Pages builds get the same thing. None of it goes into the shop DB.
const CATALOG_URL = process.env.CATALOG_DATA_URL ?? 'https://captaincatalog.netlify.app';

async function fetchCatalog(endpoint) {
  const res = await fetch(`${CATALOG_URL}/.netlify/functions/${endpoint}`, { signal: AbortSignal.timeout(30000) });
  if (!res.ok) throw Object.assign(new Error(`${endpoint}: HTTP ${res.status}`), { status: res.status });
  return res;
}

let catalogData = { extras: [], prices: {} };
try {
  catalogData = await (await fetchCatalog('catalog-data')).json();
} catch (err) {
  // 404 = the function isn't deployed yet. Any other failure on Netlify stops the build,
  // so the previous version stays online instead of losing prices and exclusive products.
  if (process.env.NETLIFY && err.status !== 404) throw err;
  console.warn('Catalog data unavailable, building from the shop only:', err.message);
}

const catBySlugForExtras = new Map(CATEGORIES.map(c => [c.slug, c]));
let extraCount = 0;
for (const extra of catalogData.extras) {
  const category = catBySlugForExtras.get(extra.categorySlug);
  if (!category) {
    console.log('Catalog-only product skipped (unknown category):', extra.title, extra.categorySlug);
    continue;
  }
  try {
    const res = await fetchCatalog(`catalog-image?key=${encodeURIComponent(extra.imageKey)}`);
    productImages.set(extra.id, [await bufferToDataUri(Buffer.from(await res.arrayBuffer()), 640, 72)]);
  } catch (err) {
    console.log('Catalog-only product skipped (image unavailable):', extra.title, err.message);
    continue;
  }
  const product = { id: extra.id, title: extra.title, slug: extra.id, isExtra: true };
  rows.push(product);
  category.products.push(product);
  extraCount++;
}
if (extraCount) console.log('Catalog-only products loaded:', extraCount);

// Shown price: the one set in the dashboard, otherwise the shop's current price.
const { rows: variantRows } = await client.execute('SELECT productId, priceCents, onSale, salePriceCents FROM ProductVariant');
const shopPrices = new Map();
for (const v of variantRows) {
  const cents = v.onSale && v.salePriceCents != null ? v.salePriceCents : v.priceCents;
  const known = shopPrices.get(v.productId) ?? { min: cents, max: cents };
  shopPrices.set(v.productId, { min: Math.min(known.min, cents), max: Math.max(known.max, cents) });
}
const money = new Intl.NumberFormat('fr-CA', { style: 'currency', currency: 'CAD', currencyDisplay: 'narrowSymbol' });
for (const p of rows) {
  const own = catalogData.prices[p.id];
  const shop = shopPrices.get(p.id);
  if (own != null) p.price = money.format(own / 100);
  else if (shop && shop.min > 0) p.price = (shop.max > shop.min ? 'dès ' : '') + money.format(shop.min / 100);
}

const usedCovers = new Set();
for (const c of CATEGORIES) {
  if (c.imageUrl) {
    c.coverDataUri = await resolveImageDataUri(c.imageUrl, 900, 72);
  }
  if (!c.coverDataUri) {
    const src = path.join(PUBLIC_DIR, 'categories', c.cover);
    if (fs.existsSync(src)) c.coverDataUri = await toDataUri(src, 900, 72);
  }
  if (!c.coverDataUri && c.products.length) {
    // Pas de visuel propre : une photo de produit, différente d'une catégorie à l'autre.
    const pick = c.products.find(p => !usedCovers.has(p.id)) ?? c.products[0];
    usedCovers.add(pick.id);
    c.coverDataUri = (productImages.get(pick.id) || [])[0] || null;
  }
}

const html = renderCatalog({ categories: CATEGORIES, products: rows, productImages, cleanTitle, menu: catalogData.menu ?? DEFAULT_MENU });

fs.writeFileSync(HTML_PATH, html, 'utf-8');
fs.writeFileSync(INDEX_PATH, html, 'utf-8');
console.log('HTML written to', HTML_PATH, 'and', INDEX_PATH);
console.log('Size:', (fs.statSync(HTML_PATH).size / 1024 / 1024).toFixed(2), 'MB');

client.close();
