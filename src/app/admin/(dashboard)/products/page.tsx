import Link from "next/link";
import Image from "next/image";
import { prisma } from "@/lib/prisma";
import { formatCents } from "@/lib/money";
import { deleteProduct } from "../../actions";
import ConfirmButton from "../ui/ConfirmButton";

export const dynamic = "force-dynamic";

export default async function ProductsPage() {
  const products = await prisma.product.findMany({
    where: { externalUrl: null },
    orderBy: { createdAt: "desc" },
    include: { images: { orderBy: { position: "asc" }, take: 1 }, variants: true },
  });

  return (
    <div>
      <div className="adm-head">
        <h1>Produits</h1>
        <Link href="/admin/products/new" className="adm-btn">
          + Nouveau produit
        </Link>
      </div>

      <div className="adm-panel adm-scroll">
        <table className="adm-table">
          <thead>
            <tr>
              <th></th>
              <th>Titre</th>
              <th>Statut</th>
              <th>Prix</th>
              <th>Stock</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            {products.map((p) => {
              const minPrice = Math.min(...p.variants.map((v) => v.priceCents));
              const stock = p.variants.reduce((sum, v) => sum + v.inventoryQuantity, 0);
              const onSale = p.variants.some((v) => v.onSale);
              return (
                <tr key={p.id}>
                  <td className="px-4 py-2 w-16">
                    {p.images[0] ? (
                      <Image
                        src={p.images[0].url}
                        alt={p.title}
                        width={48}
                        height={48}
                        className="object-cover w-12 h-12"
                      />
                    ) : (
                      <div className="w-12 h-12 rounded-xl bg-[#F1F1EE]" />
                    )}
                  </td>
                  <td className="font-medium">{p.title}</td>
                  <td>
                    <span
                      className="adm-chip" data-tone={p.status === "ACTIVE" ? "on" : undefined}
                    >
                      {p.status === "ACTIVE" ? "Actif" : "Brouillon"}
                    </span>
                  </td>
                  <td>
                    {formatCents(minPrice || 0)}
                    {onSale && (
                      <span className="adm-chip ml-2" data-tone="wait">
                        Sale
                      </span>
                    )}
                  </td>
                  <td>{stock}</td>
                  <td><div className="adm-acts">
                    <Link href={`/admin/products/${p.id}`} className="adm-link">
                      Modifier
                    </Link>
                    <ConfirmButton action={deleteProduct.bind(null, p.id)} question={`Supprimer « ${p.title} » ?`} />
                  </div></td>
                </tr>
              );
            })}
            {products.length === 0 && (
              <tr>
                <td colSpan={6} className="adm-empty">
                  Aucun produit pour l&apos;instant.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
