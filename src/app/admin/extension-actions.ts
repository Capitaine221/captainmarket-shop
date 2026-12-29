"use server";

import { revalidatePath } from "next/cache";
import { requireAdmin } from "@/lib/auth";
import { hashKey, newKey } from "@/lib/extension";
import { prisma } from "@/lib/prisma";

/** The key itself is returned once, for the admin to copy. Only its hash is stored. */
export async function createExtensionKey(_prev: { key?: string }, formData: FormData): Promise<{ key?: string }> {
  await requireAdmin();
  const name = String(formData.get("name") ?? "").trim().slice(0, 60) || "Captain";
  const key = newKey();
  await prisma.extensionKey.create({ data: { name, keyHash: hashKey(key), hint: key.slice(-4) } });
  revalidatePath("/admin/extensions");
  return { key };
}

export async function deleteExtensionKey(id: string) {
  await requireAdmin();
  await prisma.extensionKey.deleteMany({ where: { id } });
  revalidatePath("/admin/extensions");
}
