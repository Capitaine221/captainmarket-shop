import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { setPopupActive } from "../../popup-actions";
import DeletePopupButton from "./DeletePopupButton";

export const dynamic = "force-dynamic";

export default async function PopupsPage() {
  const popups = await prisma.popup.findMany({ orderBy: { createdAt: "desc" } });

  return (
    <div>
      <div className="flex items-center justify-between gap-6 mb-6">
        <div>
          <h1 className="text-2xl font-semibold">Pop-up</h1>
          <p className="text-sm text-neutral-500 mt-1 max-w-2xl">
            Un seul pop-up par visite, le plus récent d&apos;abord. Un visiteur qui l&apos;a fermé ne le revoit pas, sauf si tu le modifies.
          </p>
        </div>
        <Link href="/admin/popups/new" className="bg-black text-white px-4 py-2 rounded-md text-sm shrink-0">
          + Nouveau pop-up
        </Link>
      </div>

      <div className="bg-white rounded-lg border border-neutral-200 overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="bg-neutral-50 text-neutral-500 text-left">
            <tr>
              <th className="px-4 py-3">Titre</th>
              <th className="px-4 py-3">Type</th>
              <th className="px-4 py-3">Lien</th>
              <th className="px-4 py-3">Statut</th>
              <th className="px-4 py-3"></th>
            </tr>
          </thead>
          <tbody>
            {popups.map((p) => (
              <tr key={p.id} className="border-t border-neutral-100">
                <td className="px-4 py-3 font-medium">{p.title}</td>
                <td className="px-4 py-3">{p.kind === "UPDATE" ? "Mise à jour du site" : "Annonce promo"}</td>
                <td className="px-4 py-3 max-w-[240px] truncate">{p.linkUrl ?? <span className="text-neutral-400">Aucun</span>}</td>
                <td className="px-4 py-3">
                  <span className={`px-2 py-0.5 rounded text-xs ${p.active ? "bg-green-100 text-green-700" : "bg-neutral-100 text-neutral-500"}`}>
                    {p.active ? "Affiché" : "Masqué"}
                  </span>
                </td>
                <td className="px-4 py-3 text-right space-x-3 whitespace-nowrap">
                  <form action={setPopupActive.bind(null, p.id, !p.active)} className="inline">
                    <button className="text-blue-600 hover:underline">{p.active ? "Masquer" : "Afficher"}</button>
                  </form>
                  <Link href={`/admin/popups/${p.id}`} className="text-blue-600 hover:underline">
                    Modifier
                  </Link>
                  <DeletePopupButton id={p.id} title={p.title} />
                </td>
              </tr>
            ))}
            {popups.length === 0 && (
              <tr>
                <td colSpan={5} className="px-4 py-8 text-center text-neutral-400">
                  Aucun pop-up pour l&apos;instant.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
