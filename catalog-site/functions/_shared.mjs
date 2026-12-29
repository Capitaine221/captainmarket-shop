import { getStore } from "@netlify/blobs";
import { createClient } from "@libsql/client";

export function checkPassword(req) {
  const expected = process.env.CATALOG_DASHBOARD_PASSWORD;
  if (!expected) return false; // dashboard disabled until the password is configured
  return req.headers.get("x-catalog-password") === expected;
}

export function json(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { "content-type": "application/json", "cache-control": "no-store" },
  });
}

export function unauthorized() {
  return json({ error: "Mot de passe incorrect ou dashboard non configuré." }, 401);
}

// Everything the catalog owns lives in Netlify Blobs. Nothing here is ever written to
// the shop's database. Strong consistency: a saved price must be visible right away.
export function productsStore() {
  return getStore({ name: "catalog-extras", consistency: "strong" });
}

export function imagesStore() {
  return getStore({ name: "catalog-extra-images", consistency: "strong" });
}

export async function listExtraProducts() {
  const data = await productsStore().get("products.json", { type: "json" });
  return Array.isArray(data) ? data : [];
}

export async function saveExtraProducts(products) {
  await productsStore().setJSON("products.json", products);
}

// { productId: cents }. Catalog-only prices, for shop products and exclusive ones alike.
export async function readPrices() {
  return (await productsStore().get("prices.json", { type: "json" })) || {};
}

export async function savePrice(id, cents) {
  const prices = await readPrices();
  if (cents === null) delete prices[id];
  else prices[id] = cents;
  await productsStore().setJSON("prices.json", prices);
}

/** "49,90" -> 4990, "" -> null, anything else -> NaN. */
export function toCents(value) {
  const text = String(value ?? "").trim().replace(/[\s$]/g, "").replace(",", ".");
  if (!text) return null;
  if (!/^\d{1,6}(\.\d{1,2})?$/.test(text)) return NaN;
  return Math.round(Number(text) * 100);
}

// How the menu is grouped, as chosen in the dashboard. null = never saved (default grouping).
export async function readMenu() {
  return (await productsStore().get("menu.json", { type: "json" })) || null;
}

export async function saveMenu(menu) {
  await productsStore().setJSON("menu.json", menu);
}

export function shopDb() {
  return createClient({
    url: process.env.TURSO_DATABASE_URL,
    authToken: process.env.TURSO_AUTH_TOKEN,
  });
}

export async function triggerRebuild() {
  const hookUrl = process.env.SELF_BUILD_HOOK_URL;
  const token = process.env.GITHUB_WORKFLOW_TOKEN;
  const calls = [];
  if (hookUrl) calls.push(fetch(hookUrl, { method: "POST" }));
  // Optional: also refresh the GitHub Pages copy.
  if (token) {
    calls.push(fetch("https://api.github.com/repos/Capitaine221/captainmarket-shop/actions/workflows/deploy-catalog-pages.yml/dispatches", {
      method: "POST",
      headers: { Authorization: `Bearer ${token}`, Accept: "application/vnd.github+json" },
      body: JSON.stringify({ ref: "main" }),
    }));
  }
  const results = await Promise.allSettled(calls);
  const sent = results.filter((r) => r.status === "fulfilled" && r.value.ok).length;
  if (sent < calls.length) console.error("Some rebuild triggers failed:", results);
  return { netlify: Boolean(hookUrl) && results[0].status === "fulfilled" && results[0].value.ok };
}
