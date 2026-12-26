import { checkPassword, unauthorized, savePrice, toCents, json } from "./_shared.mjs";

// Saves a catalog-only price. Never touches the shop's database, and does not rebuild:
// the dashboard's "Publier" button does that once, after several changes.
export default async (req) => {
  if (!checkPassword(req)) return unauthorized();
  if (req.method !== "POST") return json({ error: "Method not allowed" }, 405);

  const body = await req.json().catch(() => null);
  const id = String(body?.id || "");
  if (!id) return json({ error: "id requis." }, 400);
  const cents = toCents(body.price);
  if (Number.isNaN(cents)) return json({ error: "Prix invalide. Exemple : 49,90" }, 400);

  await savePrice(id, cents);
  return json({ ok: true, cents });
};
