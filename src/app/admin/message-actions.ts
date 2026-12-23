"use server";

import { revalidatePath } from "next/cache";
import { requireAdmin } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function setMessageRead(id: string, read: boolean) {
  await requireAdmin();
  await prisma.contactMessage.updateMany({ where: { id }, data: { read } });
  revalidatePath("/admin", "layout");
}

export async function deleteMessage(id: string) {
  await requireAdmin();
  await prisma.contactMessage.deleteMany({ where: { id } });
  revalidatePath("/admin", "layout");
}
