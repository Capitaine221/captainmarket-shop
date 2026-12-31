import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { CATS } from "@/storefront/catalog";
import { siteName } from "@/storefront/names";
import { deleteCategory } from "../../actions";
import ConfirmButton from "../ui/ConfirmButton";

export const dynamic = "force-dynamic";

export default async function CategoriesPage() {
  const place = (slug: string) => {
    const i = CATS.findIndex((c) => c.slug === slug);
    return i < 0 ? CATS.length : i;
  };
  const rows = await prisma.category.findMany({
    orderBy: { name: "asc" },
    include: { _count: { select: { products: true } } },
  });
  // The categories of the shop's menus come first, in the order of the home page.
  const categories = rows.sort((a, b) => place(a.slug) - place(b.slug));

  return (
    <div>
      <div className="adm-head">
        <h1>Catégories</h1>
        <Link href="/admin/categories/new" className="adm-btn">
          + Nouvelle catégorie
        </Link>
      </div>

      <div className="adm-panel adm-scroll">
        <table className="adm-table">
          <thead>
            <tr>
              <th>Accueil</th>
              <th>Mini-menu</th>
              <th>Nom sur le site</th>
              <th>Nom dans l&apos;admin</th>
              <th>Adresse</th>
              <th>Produits</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            {categories.map((c) => (
              <tr key={c.id}>
                {[c.homeImageUrl, c.menuImageUrl].map((src, i) => (
                  <td key={i} className="px-4 py-2">
                    {src && (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={src} alt="" loading="lazy" className={`h-14 w-12 bg-[#F1F1EE] ${src.startsWith("/cutouts/") ? "object-contain" : "object-cover object-top"}`} />
                    )}
                  </td>
                ))}
                <td className="font-semibold">
                  {siteName(c)}
                  {place(c.slug) < CATS.length && (CATS[place(c.slug)].soon || c._count.products > 0) && <span className="adm-chip ml-2" data-tone="wait">Menu</span>}
                </td>
                <td>{c.name}</td>
                <td className="text-[#5C5C58]">{c.slug}</td>
                <td>{c._count.products}</td>
                <td><div className="adm-acts">
                  <Link href={`/admin/categories/${c.id}`} className="adm-link">
                    Modifier
                  </Link>
                  <ConfirmButton action={deleteCategory.bind(null, c.id)} question={`Supprimer la catégorie « ${c.name} » ?`} detail="Ses produits restent dans la boutique. Cette action est définitive." />
                </div></td>
              </tr>
            ))}
            {categories.length === 0 && (
              <tr>
                <td colSpan={7} className="adm-empty">
                  Aucune catégorie pour l&apos;instant.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
