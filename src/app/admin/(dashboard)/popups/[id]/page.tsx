import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import PopupForm from "../PopupForm";

export default async function EditPopupPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const popup = await prisma.popup.findUnique({ where: { id } });
  if (!popup) notFound();

  return (
    <div>
      <h1 className="text-2xl font-semibold mb-6">Modifier le pop-up</h1>
      <PopupForm popup={popup} />
    </div>
  );
}
