import { brandCollections } from "@/lib/nav";
import { CATS } from "./catalog";

/** The name a category had on the site before anyone changed it in the admin. */
export const originalName = (slug: string) => CATS.find((c) => c.slug === slug)?.label ?? brandCollections.find((b) => b.href === `/category/${slug}`)?.title ?? null;

/** The name visitors read. `name` is the one used in the admin. */
export const siteName = (c: { slug: string; name: string; label: string | null }) => c.label || originalName(c.slug) || c.name;
