import { imagesStore, listExtraProducts } from "./_shared.mjs";

const CONTENT_TYPES = { jpg: "image/jpeg", png: "image/png", webp: "image/webp" };

// Photos of exclusive products. They are shown on the public catalog, so no password,
// but only keys that belong to a listed product are served.
export default async (req) => {
  const key = new URL(req.url).searchParams.get("key") || "";
  const extras = await listExtraProducts();
  if (!extras.some((p) => p.imageKey === key)) return new Response("Not found", { status: 404 });

  const bytes = await imagesStore().get(key, { type: "arrayBuffer" });
  if (!bytes) return new Response("Not found", { status: 404 });

  return new Response(bytes, {
    headers: { "content-type": CONTENT_TYPES[key.split(".").pop()] || "application/octet-stream" },
  });
};

export const config = { path: "/.netlify/functions/catalog-image" };
