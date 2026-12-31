"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireAdmin } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export type PopupFormState = { error?: string };

function refresh() {
  revalidatePath("/admin/popups");
  // Pop-ups live in the shop layout, so every page has to pick them up.
  revalidatePath("/", "layout");
}

/** Accepts a page of the site ("/category/hoodies") or a web address, with or without https://. */
function parseLink(raw: string): string | null {
  if (raw.startsWith("/") && !/^\/[/\\]/.test(raw)) return raw;
  try {
    const url = new URL(/^[a-z][a-z\d+.-]*:/i.test(raw) ? raw : `https://${raw}`);
    return /^https?:$/.test(url.protocol) && url.hostname.includes(".") ? url.href : null;
  } catch {
    return null;
  }
}

export async function savePopup(id: string | null, _prev: PopupFormState, formData: FormData): Promise<PopupFormState> {
  await requireAdmin();
  const text = (name: string) => String(formData.get(name) ?? "").trim();

  const title = text("title");
  const message = text("message");
  if (!title || !message) return { error: "Le titre et le texte sont requis." };
  if (title.length > 80 || message.length > 500) return { error: "Le titre ou le texte est trop long." };

  const rawLink = text("linkUrl");
  const linkUrl = rawLink ? parseLink(rawLink) : null;
  if (rawLink && !linkUrl) return { error: "Le lien n'est pas valide. Exemples : https://instagram.com/toncompte ou /category/hoodies" };

  const data = {
    kind: text("kind") === "UPDATE" ? "UPDATE" : "PROMO",
    title,
    message,
    linkUrl,
    linkLabel: linkUrl ? text("linkLabel").slice(0, 40) || null : null,
    active: formData.get("active") === "on",
  };
  if (id) await prisma.popup.update({ where: { id }, data });
  else await prisma.popup.create({ data });

  refresh();
  redirect("/admin/popups?ok=popup");
}

export async function setPopupActive(id: string, active: boolean) {
  await requireAdmin();
  await prisma.popup.update({ where: { id }, data: { active } });
  refresh();
}

export async function deletePopup(id: string) {
  await requireAdmin();
  await prisma.popup.deleteMany({ where: { id } });
  refresh();
}
