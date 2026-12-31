import { prisma } from "@/lib/prisma";
import { formatCents } from "@/lib/money";

export const dynamic = "force-dynamic";

const STATUS: Record<string, string> = { PAID: "Payée", CANCELLED: "Annulée", PENDING: "En attente" };

export default async function OrdersPage() {
  const orders = await prisma.order.findMany({
    orderBy: { createdAt: "desc" },
    include: { items: true },
  });

  return (
    <div>
      <h1 className="mb-7">Commandes</h1>
      <div className="adm-panel adm-scroll">
        <table className="adm-table">
          <thead>
            <tr>
              <th>Date</th>
              <th>Client</th>
              <th>Articles</th>
              <th>Total</th>
              <th>Statut</th>
            </tr>
          </thead>
          <tbody>
            {orders.map((o) => (
              <tr key={o.id}>
                <td>{o.createdAt.toLocaleDateString("fr-CA")}</td>
                <td>{o.email}</td>
                <td>{o.items.reduce((n, i) => n + i.quantity, 0)}</td>
                <td>{formatCents(o.totalCents, o.currency)}</td>
                <td>
                  <span
                    className="adm-chip" data-tone={o.status === "PAID" ? "on" : o.status === "CANCELLED" ? "off" : "wait"}
                  >
                    {STATUS[o.status] ?? o.status}
                  </span>
                </td>
              </tr>
            ))}
            {orders.length === 0 && (
              <tr>
                <td colSpan={5} className="adm-empty">
                  Aucune commande pour l&apos;instant.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
