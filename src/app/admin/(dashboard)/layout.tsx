import { Suspense } from "react";
import Link from "next/link";
import { prisma } from "@/lib/prisma";
import logo from "@/storefront/logo.png";
import { logoutAction } from "../actions";
import Nav from "./ui/Nav";
import Saved from "./ui/Saved";

const LINKS = [
  { href: "/admin", title: "Tableau de bord" },
  { href: "/admin/products", title: "Produits" },
  { href: "/admin/categories", title: "Catégories" },
  { href: "/admin/messages", title: "Messages" },
  { href: "/admin/popups", title: "Pop-up" },
  { href: "/admin/extensions", title: "Extensions" },
  { href: "/admin/orders", title: "Commandes" },
];

// The unread count must be current, so no admin page is prerendered.
export const dynamic = "force-dynamic";

async function countUnread() {
  try {
    return await prisma.contactMessage.count({ where: { read: false } });
  } catch (err) {
    console.error("Unread messages could not be counted:", err);
    return 0;
  }
}

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const unread = await countUnread();
  return (
    <div className="adm-shell">
      <aside className="adm-side">
        <Link href="/admin" className="adm-logo" aria-label="CaptainMarket, tableau de bord" style={{ maskImage: `url(${logo.src})` }} />
        <Nav links={LINKS} unread={unread} />
        <div className="adm-out">
          <Link href="/">Voir la boutique</Link>
          <form action={logoutAction}>
            <button>Déconnexion</button>
          </form>
        </div>
      </aside>
      <main className="adm-main">{children}</main>
      <Suspense>
        <Saved />
      </Suspense>
    </div>
  );
}
