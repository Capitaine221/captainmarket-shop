import { listExtraProducts, readPrices, readMenu, json } from "./_shared.mjs";

// Read-only, used by the catalog build (Netlify and GitHub Pages). No password: it only
// returns what the public catalog page already shows.
export default async () => {
  const [extras, prices, menu] = await Promise.all([listExtraProducts(), readPrices(), readMenu()]);
  return json({ extras, prices, menu });
};
