import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { deletePopup, setPopupActive } from "../../popup-actions";
import ConfirmButton from "../ui/ConfirmButton";

export const dynamic = "force-dynamic";

export default async function PopupsPage() {
  const popups = await prisma.popup.findMany({ orderBy: { createdAt: "desc" } });

  return (
    <div>
      <div className="adm-head">
        <div>
          <h1>Pop-up</h1>
          <p className="text-sm text-[#5C5C58] mt-1 max-w-2xl">
            Un seul pop-up par visite, le plus récent d&apos;abord. Un visiteur qui l&apos;a fermé ne le revoit pas, sauf si tu le modifies.
          </p>
        </div>
        <Link href="/admin/popups/new" className="adm-btn shrink-0">
          + Nouveau pop-up
        </Link>
      </div>

      <div className="adm-panel adm-scroll">
        <table className="adm-table">
          <thead>
            <tr>
              <th>Titre</th>
              <th>Type</th>
              <th>Lien</th>
              <th>Statut</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            {popups.map((p) => (
              <tr key={p.id}>
                <td className="font-medium">{p.title}</td>
                <td>{p.kind === "UPDATE" ? "Mise à jour du site" : "Annonce promo"}</td>
                <td className="px-4 py-3 max-w-[240px] truncate">{p.linkUrl ?? <span className="text-[#5C5C58]">Aucun</span>}</td>
                <td>
                  <span className="adm-chip" data-tone={p.active ? "on" : undefined}>
                    {p.active ? "Affiché" : "Masqué"}
                  </span>
                </td>
                <td><div className="adm-acts">
                  <form action={setPopupActive.bind(null, p.id, !p.active)} className="inline">
                    <button className="adm-link">{p.active ? "Masquer" : "Afficher"}</button>
                  </form>
                  <Link href={`/admin/popups/${p.id}`} className="adm-link">
                    Modifier
                  </Link>
                  <ConfirmButton action={deletePopup.bind(null, p.id)} question={`Supprimer le pop-up « ${p.title} » ?`} />
                </div></td>
              </tr>
            ))}
            {popups.length === 0 && (
              <tr>
                <td colSpan={5} className="adm-empty">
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
