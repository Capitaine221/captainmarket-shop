import { prisma } from "@/lib/prisma";
import { deleteMessage, setMessageRead } from "../../message-actions";
import ConfirmButton from "../ui/ConfirmButton";

const LIMIT = 200;
const when = new Intl.DateTimeFormat("fr-CA", { dateStyle: "long", timeStyle: "short", timeZone: "America/Toronto" });

export default async function MessagesPage() {
  const messages = await prisma.contactMessage.findMany({ orderBy: [{ read: "asc" }, { createdAt: "desc" }], take: LIMIT });

  return (
    <div className="max-w-3xl">
      <h1>Messages</h1>
      <p className="text-sm text-[#5C5C58] mt-1 mb-6">
        Envoyés depuis la page Contact de la boutique. Les non-lus sont en premier.
        {messages.length === LIMIT && ` Seuls ${LIMIT} messages sont affichés.`}
      </p>

      <ul className="space-y-4">
        {messages.map((m) => (
          <li key={m.id} className={`adm-panel p-6 ${m.read ? "" : "ring-2 ring-[#141414]"}`}>
            <div className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1">
              <h2 className="font-semibold break-words min-w-0">
                {m.name}
                {!m.read && <span className="adm-chip ml-2" data-tone="wait">Nouveau</span>}
              </h2>
              <time dateTime={m.createdAt.toISOString()} className="text-sm text-[#5C5C58]">{when.format(m.createdAt)}</time>
            </div>
            <p className="text-sm text-[#5C5C58] break-all">{m.email}</p>
            <p className="mt-3 whitespace-pre-line break-words">{m.message}</p>
            <div className="flex flex-wrap gap-2 mt-5">
              <a href={`mailto:${encodeURIComponent(m.email)}?subject=${encodeURIComponent("Your message to CaptainMarket")}`} className="adm-link">
                Répondre par courriel
              </a>
              <form action={setMessageRead.bind(null, m.id, !m.read)}>
                <button className="adm-link">{m.read ? "Marquer comme non lu" : "Marquer comme lu"}</button>
              </form>
              <ConfirmButton action={deleteMessage.bind(null, m.id)} question={`Supprimer le message de ${m.name} ?`} />
            </div>
          </li>
        ))}
      </ul>
      {messages.length === 0 && (
        <p className="adm-panel adm-empty">Aucun message pour l&apos;instant.</p>
      )}
    </div>
  );
}
