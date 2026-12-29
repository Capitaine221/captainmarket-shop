// Rangement du menu du catalogue : utilisé par le générateur et par le dashboard.
// Il ne touche jamais aux catégories de la boutique, il les classe seulement.
//
//   sections : sections ajoutées à la main, qui ne sont pas des catégories (ex. « Bas »)
//   places   : pour chaque catégorie, { top, type, brand } où type / brand vaut
//              "main" (section principale) ou la clé de la section parente.

export const PARTS = ["type", "brand"];

const under = (parent, part = "type") => ({ [part]: parent });

export const DEFAULT_MENU = {
  sections: [{ key: "x-bas", name: "Bas", part: "type" }],
  places: {
    "new-arrivals": { top: true },
    "best-sellers": { top: true },
    "t-shirts": under("main"),
    "hoodies": under("main"),
    "jackets": under("main"),
    "sneakers": under("main"),
    "accessories": under("main"),
    "luxury-perfumes": under("main"),
    "shorts-collection": under("x-bas"),
    "jeans-collection": under("x-bas"),
    "pants-collectoin": under("x-bas"),
    "chr0m3-h34rts": under("main", "brand"),
    "b4p3": under("main", "brand"),
    "essentials": under("main", "brand"),
    "streetwear": under("main", "brand"),
    "chr0m3-h34rts-t-shirt": { type: "t-shirts", brand: "chr0m3-h34rts" },
    "b4p3-tee": { type: "t-shirts", brand: "b4p3" },
    "3ssentials-t-shirt-collection": { type: "t-shirts", brand: "essentials" },
    "b4p3-hoodies": { type: "hoodies", brand: "b4p3" },
    "essentials-hoodies-and-sweatshirts": { type: "hoodies", brand: "essentials" },
  },
};

/** Ne garde que ce qui tient debout : catégories connues et parents qui existent. */
export function cleanMenu(input, slugs) {
  const sections = [];
  for (const s of Array.isArray(input?.sections) ? input.sections.slice(0, 30) : []) {
    const key = String(s?.key ?? "");
    const name = String(s?.name ?? "").trim().slice(0, 40);
    if (!/^x-[a-z0-9-]{1,40}$/.test(key) || !name || !PARTS.includes(s.part)) continue;
    if (!sections.some((x) => x.key === key)) sections.push({ key, name, part: s.part });
  }

  const raw = input?.places ?? {};
  const isParent = (key, part) =>
    sections.some((s) => s.key === key && s.part === part) || (slugs.includes(key) && raw[key]?.[part] === "main");

  const places = {};
  for (const slug of slugs) {
    const place = {};
    if (raw[slug]?.top === true) place.top = true;
    for (const part of PARTS) {
      const value = raw[slug]?.[part];
      if (value === "main" || (typeof value === "string" && value !== slug && isParent(value, part))) place[part] = value;
    }
    if (Object.keys(place).length) places[slug] = place;
  }
  return { sections, places };
}

/** « T-Shirts Collection » -> « T-Shirts » */
const shortName = (name) => name.replace(/\s+(collection|collectoin)$/i, "").trim() || name;

const word = (w) => w.toLowerCase().replace(/s$/, "");

/** Sous « B4P3 », « B4P3 T-shirt » devient « T-shirt » ; sous « T-Shirts », il devient « B4P3 ». */
function childName(name, parentName) {
  const parent = new Set(parentName.split(/\s+/).map(word));
  const rest = shortName(name).split(/\s+/).filter((w) => !parent.has(word(w)));
  return rest.join(" ") || shortName(name);
}

/**
 * categories : [{ slug, name }] dans l'ordre de la boutique.
 * Rend les liens du haut, les sections « Par type » / « Par marque », et ce qui n'est pas classé.
 */
export function buildMenu(categories, menu) {
  const { sections, places } = cleanMenu(menu, categories.map((c) => c.slug));
  const listed = new Set();
  const top = categories.filter((c) => places[c.slug]?.top).map((c) => ({ slug: c.slug, name: shortName(c.name) }));
  top.forEach((t) => listed.add(t.slug));

  const parts = PARTS.map((part) => {
    const byKey = new Map();
    for (const s of sections) if (s.part === part) byKey.set(s.key, { slug: null, name: s.name, order: Infinity, children: [] });
    categories.forEach((c, order) => {
      if (places[c.slug]?.[part] === "main") byKey.set(c.slug, { slug: c.slug, name: shortName(c.name), order, children: [] });
    });
    categories.forEach((c, order) => {
      const parent = byKey.get(places[c.slug]?.[part]);
      if (!parent) return;
      parent.children.push({ slug: c.slug, name: childName(c.name, parent.name) });
      if (!parent.slug) parent.order = Math.min(parent.order, order);
      listed.add(c.slug);
    });
    const found = [...byKey.values()].filter((s) => s.slug || s.children.length);
    found.forEach((s) => s.slug && listed.add(s.slug));
    // Les sections qui se déplient d'abord, les autres ensuite.
    found.sort((a, b) => (b.children.length > 0) - (a.children.length > 0) || a.order - b.order);
    return { part, title: part === "type" ? "Par type" : "Par marque", sections: found };
  }).filter((p) => p.sections.length);

  const others = categories.filter((c) => !listed.has(c.slug)).map((c) => ({ slug: c.slug, name: shortName(c.name) }));
  return { top, parts, others };
}
