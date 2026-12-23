"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { checkRateLimit, getClientIp } from "@/lib/rateLimit";

export type ContactState = {
  sent?: boolean;
  error?: string;
  /** Sent back on failure so nothing the visitor typed is lost. */
  values?: { name: string; email: string; message: string };
};

const MAX_PER_WINDOW = 5;
const WINDOW_MS = 10 * 60 * 1000;

export async function sendMessage(_prev: ContactState, formData: FormData): Promise<ContactState> {
  const text = (field: string) => String(formData.get(field) ?? "").trim();
  const values = { name: text("name"), email: text("email"), message: text("message") };

  // Hidden field that only bots fill in: pretend it worked.
  if (text("website")) return { sent: true };

  if (!values.name || !values.email || !values.message) return { error: "Please fill in every field.", values };
  if (values.email.length > 200 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(values.email)) {
    return { error: "That email address doesn't look right.", values };
  }
  if (values.name.length > 100 || values.message.length > 4000) {
    return { error: "Your message is too long. Please keep it under 4,000 characters.", values };
  }

  const { allowed } = checkRateLimit(`contact:${await getClientIp()}`, MAX_PER_WINDOW, WINDOW_MS);
  if (!allowed) return { error: "You've sent several messages already. Please try again in a few minutes.", values };

  try {
    await prisma.contactMessage.create({ data: values });
  } catch (err) {
    console.error("Contact message could not be saved:", err);
    return { error: "Your message wasn't sent. Please try again in a moment.", values };
  }
  revalidatePath("/admin", "layout");
  return { sent: true };
}
