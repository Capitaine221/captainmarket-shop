import { prisma } from "@/lib/prisma";
import Link from "next/link";
import type { CSSProperties } from "react";

export const dynamic = "force-dynamic";

/** Taken from the categories of the home page. */
const COLOURS = ["#5E7131", "#0A45B0", "#C23A86", "#F4C61E"];

export default async function AdminDashboard() {
  const [productCount, categoryCount, orderCount, revenue] = await Promise.all([
    prisma.product.count(),
    prisma.category.count(),
    prisma.order.count({ where: { status: "PAID" } }),
    prisma.order.aggregate({ where: { status: "PAID" }, _sum: { totalCents: true } }),
  ]);

  const stats = [
    { label: "Produits", value: productCount, href: "/admin/products" },
    { label: "Catégories", value: categoryCount, href: "/admin/categories" },
    { label: "Commandes payées", value: orderCount, href: "/admin/orders" },
    {
      label: "Revenu total",
      value: new Intl.NumberFormat("fr-CA", { style: "currency", currency: "CAD" }).format(
        (revenue._sum.totalCents ?? 0) / 100
      ),
      href: "/admin/orders",
    },
  ];

  return (
    <div>
      <h1 className="mb-7">Tableau de bord</h1>
      <div className="adm-stats">
        {stats.map((s, i) => (
          <Link key={s.label} href={s.href} className="adm-stat" data-dark={COLOURS[i] === "#F4C61E" || undefined} style={{ "--c": COLOURS[i], "--i": i } as CSSProperties}>
            {s.label}
            <b>{s.value}</b>
          </Link>
        ))}
      </div>
    </div>
  );
}
