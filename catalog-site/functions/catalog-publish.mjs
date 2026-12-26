import { checkPassword, unauthorized, triggerRebuild, json } from "./_shared.mjs";

export default async (req) => {
  if (!checkPassword(req)) return unauthorized();
  if (req.method !== "POST") return json({ error: "Method not allowed" }, 405);

  const { netlify } = await triggerRebuild();
  if (!netlify) return json({ error: "La publication n'a pas pu démarrer. Vérifie SELF_BUILD_HOOK_URL dans Netlify." }, 502);
  return json({ ok: true });
};
