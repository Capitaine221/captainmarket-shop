import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { refuseExtension } from "@/lib/extension";

/** What a linked tool needs to fill in a product: the store's categories. */
export async function GET(request: Request) {
  const refused = await refuseExtension(request);
  if (refused) return refused;
  const categories = await prisma.category.findMany({ orderBy: { name: "asc" }, select: { id: true, name: true } });
  return NextResponse.json({ store: "CaptainMarket", version: 2, currency: "CAD", categories }, { headers: { "Cache-Control": "no-store" } });
}
