import { checkPassword, unauthorized, saveMenu, shopDb, json } from "./_shared.mjs";
import { cleanMenu } from "../menu.mjs";

// Saves how the catalog menu is grouped. Reads the shop's category list, never writes to it.
// Like prices, it goes online with the dashboard's "Publier" button.
export default async (req) => {
  if (!checkPassword(req)) return unauthorized();
  if (req.method !== "POST") return json({ error: "Method not allowed" }, 405);

  const body = await req.json().catch(() => null);
  if (!body?.places || !Array.isArray(body.sections)) return json({ error: "Menu invalide." }, 400);

  const db = shopDb();
  const { rows } = await db.execute("SELECT slug FROM Category WHERE slug != 'frontpage'");
  db.close();

  const menu = cleanMenu(body, rows.map((r) => r.slug));
  await saveMenu(menu);
  return json({ ok: true, menu });
};

export const config = { path: "/.netlify/functions/catalog-set-menu" };
