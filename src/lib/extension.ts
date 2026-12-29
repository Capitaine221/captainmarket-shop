import { createHash, randomBytes, randomInt } from "node:crypto";
import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { checkRateLimit, getClientIp } from "@/lib/rateLimit";

export const hashKey = (key: string) => createHash("sha256").update(key).digest("hex");
export const newKey = () => `cm_${randomBytes(32).toString("base64url")}`;

const SKU_CHARS = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
export const newSku = () => Array.from({ length: 8 }, () => SKU_CHARS[randomInt(SKU_CHARS.length)]).join("");

export const fail = (error: string, status = 400) => NextResponse.json({ error }, { status });

/** Checks the "Authorization: Bearer" key. Returns an error response, or null when the key is valid. */
export async function refuseExtension(request: Request) {
  const ip = await getClientIp();
  if (!checkRateLimit(`extension:${ip}`, 300, 10 * 60_000).allowed) return fail("Trop de demandes. Réessaie dans quelques minutes.", 429);
  const key = /^Bearer (cm_[\w-]{43})$/.exec(request.headers.get("authorization") ?? "")?.[1];
  const found = key ? await prisma.extensionKey.findUnique({ where: { keyHash: hashKey(key) } }) : null;
  if (!found) return fail("Clé refusée. Crée une nouvelle clé dans Captain Market, page Extensions.", 401);
  await prisma.extensionKey.update({ where: { id: found.id }, data: { lastUsedAt: new Date() } });
  return null;
}
