import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { fail, refuseExtension } from "@/lib/extension";

const MAX_SIZE_BYTES = 4 * 1024 * 1024;

/** The real format, read from the first bytes: the declared type is not trusted. */
function imageType(b: Buffer) {
  if (b.subarray(0, 3).equals(Buffer.from([0xff, 0xd8, 0xff]))) return "image/jpeg";
  if (b.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) return "image/png";
  if (b.toString("latin1", 0, 4) === "RIFF" && b.toString("latin1", 8, 12) === "WEBP") return "image/webp";
  return null;
}

/** One image per request, sent as the raw request body. */
export async function POST(request: Request) {
  const refused = await refuseExtension(request);
  if (refused) return refused;
  if (Number(request.headers.get("content-length") ?? 0) > MAX_SIZE_BYTES) return fail("Image trop lourde (max 4 Mo).", 413);
  const data = Buffer.from(await request.arrayBuffer());
  if (data.length > MAX_SIZE_BYTES) return fail("Image trop lourde (max 4 Mo).", 413);
  const mimeType = imageType(data);
  if (!mimeType) return fail("Format d'image non supporté (JPEG, PNG ou WEBP).");
  const image = await prisma.uploadedImage.create({ data: { data, mimeType } });
  return NextResponse.json({ url: `/api/images/${image.id}` });
}
