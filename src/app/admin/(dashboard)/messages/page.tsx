import { prisma } from "@/lib/prisma";
import { setMessageRead } from "../../message-actions";
import DeleteMessageButton from "./DeleteMessageButton";

const LIMIT = 200;
const when = new Intl.DateTimeFormat("fr-CA", { dateStyle: "long", timeStyle: "short", timeZone: "America/Toronto" });

export default async function MessagesPage() {
  const messages = await prisma.contactMessage.findMany({ orderBy: [{ read: "asc" }, { createdAt: "desc" }], take: LIMIT });

  return (
    <div className="max-w-3xl">
      <h1 className="text-2xl font-semibold">Messages</h1>
      <p className="text-sm text-neutral-500 mt-1 mb-6">
        Envoyés depuis la page Contact de la boutique. Les non-lus sont en premier.
        {messages.length === LIMIT && ` Seuls ${LIMIT} messages sont affichés.`}
      </p>

      <ul className="space-y-4">
        {messages.map((m) => (
          <li key={m.id} className={`bg-white rounded-lg border p-5 ${m.read ? "border-neutral-200" : "border-neutral-900"}`}>
            <div className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1">
              <h2 className="font-semibold break-words min-w-0">
                {m.name}
                {!m.read && <span className="ml-2 px-2 py-0.5 rounded text-xs font-normal bg-red-100 text-red-700">Nouveau</span>}
              </h2>
              <time dateTime={m.createdAt.toISOString()} className="text-sm text-neutral-500">{when.format(m.createdAt)}</time>
            </div>
            <p className="text-sm text-neutral-600 break-all">{m.email}</p>
            <p className="mt-3 whitespace-pre-line break-words">{m.message}</p>
            <div className="flex flex-wrap gap-5 mt-4 text-sm">
              <a href={`mailto:${encodeURIComponent(m.email)}?subject=${encodeURIComponent("Your message to CaptainMarket")}`} className="text-blue-600 hover:underline">
                Répondre par courriel
              </a>
              <form action={setMessageRead.bind(null, m.id, !m.read)}>
                <button className="text-blue-600 hover:underline">{m.read ? "Marquer comme non lu" : "Marquer comme lu"}</button>
              </form>
              <DeleteMessageButton id={m.id} name={m.name} />
            </div>
          </li>
        ))}
      </ul>
      {messages.length === 0 && (
        <p className="bg-white rounded-lg border border-neutral-200 px-4 py-8 text-center text-neutral-400">Aucun message pour l&apos;instant.</p>
      )}
    </div>
  );
}
