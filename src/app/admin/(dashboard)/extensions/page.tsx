import { prisma } from "@/lib/prisma";
import { deleteExtensionKey } from "../../extension-actions";
import ConfirmButton from "../ui/ConfirmButton";
import NewKeyForm from "./NewKeyForm";

const when = new Intl.DateTimeFormat("fr-CA", { dateStyle: "long", timeStyle: "short", timeZone: "America/Toronto" });

export default async function ExtensionsPage() {
  const keys = await prisma.extensionKey.findMany({ orderBy: { createdAt: "desc" } });

  return (
    <div className="max-w-3xl">
      <h1>Extensions</h1>
      <p className="text-sm text-[#5C5C58] mt-1 mb-6">
        Une extension peut lire tes catégories et ajouter des produits. Elle ne peut ni modifier ni supprimer ceux qui existent, et ne voit ni les commandes ni les messages.
      </p>
      <NewKeyForm />
      <h2 className="font-semibold mt-8 mb-3">Accès ouverts</h2>
      <ul className="space-y-3">
        {keys.map((k) => (
          <li key={k.id} className="adm-panel p-4 flex flex-wrap items-center justify-between gap-3">
            <div>
              <p className="font-medium">{k.name} <span className="text-sm font-normal text-[#5C5C58]">clé finissant par {k.hint}</span></p>
              <p className="text-sm text-[#5C5C58]">{k.lastUsedAt ? `Utilisée le ${when.format(k.lastUsedAt)}` : "Jamais utilisée"}</p>
            </div>
            <ConfirmButton action={deleteExtensionKey.bind(null, k.id)} label="Couper l'accès" question={`Couper l'accès de ${k.name} ?`} detail="Les produits déjà ajoutés restent dans la boutique." />
          </li>
        ))}
      </ul>
      {keys.length === 0 && <p className="adm-panel adm-empty">Aucune extension reliée.</p>}
    </div>
  );
}
