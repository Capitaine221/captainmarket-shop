"use client";

import { useState } from "react";
import ImageUrlField from "../ImageUrlField";
import SaveButton from "../ui/SaveButton";

type Variant = {
  id?: string;
  title: string;
  priceCents: number;
  onSale?: boolean;
  salePriceCents?: number | null;
  inventoryQuantity: number;
  sku?: string | null;
  option1Value?: string | null;
  option2Value?: string | null;
  imageUrl?: string | null;
};
type ProductImage = { url: string; option1Value?: string | null };
type Category = { id: string; name: string };

type Product = {
  id: string;
  title: string;
  description: string | null;
  status: string;
  option1Name?: string | null;
  option2Name?: string | null;
  variants: Variant[];
  images: ProductImage[];
  categories: { categoryId: string }[];
};

export default function ProductForm({
  product,
  categories,
  action,
}: {
  product?: Product;
  categories: Category[];
  action: (formData: FormData) => void;
}) {
  const [option1Name, setOption1Name] = useState(product?.option1Name ?? "");
  const [option2Name, setOption2Name] = useState(product?.option2Name ?? "");
  const [variants, setVariants] = useState<Variant[]>(
    product?.variants.length
      ? product.variants.map((v) => ({ ...v }))
      : [
          {
            title: "Default",
            priceCents: 0,
            onSale: false,
            salePriceCents: null,
            inventoryQuantity: 0,
            sku: "",
            option1Value: "",
            option2Value: "",
            imageUrl: "",
          },
        ]
  );
  const [images, setImages] = useState<{ url: string; option: string }[]>(
    product?.images.length ? product.images.map((i) => ({ url: i.url, option: i.option1Value ?? "" })) : [{ url: "", option: "" }]
  );
  const looks = [...new Set(variants.map((v) => v.option1Value?.trim() ?? "").filter(Boolean))];
  const selectedCategoryIds = new Set(product?.categories.map((c) => c.categoryId));

  return (
    <form action={action} className="max-w-5xl space-y-6 adm-panel adm-form">
      <div>
        <label className="block text-sm font-medium mb-1">Titre</label>
        <input
          name="title"
          defaultValue={product?.title}
          required
          className="w-full"
        />
      </div>

      <div>
        <label className="block text-sm font-medium mb-1">Description</label>
        <textarea
          name="description"
          defaultValue={product?.description ?? ""}
          rows={4}
          className="w-full"
        />
      </div>

      <div>
        <p className="block text-sm font-medium mb-1">Statut</p>
        <div className="flex gap-2">
          {[["ACTIVE", "Actif"], ["DRAFT", "Brouillon"]].map(([value, text]) => (
            <label key={value} className="adm-pick">
              <input type="radio" name="status" value={value} defaultChecked={(product?.status ?? "ACTIVE") === value} />
              {text}
            </label>
          ))}
        </div>
      </div>

      <div>
        <label className="block text-sm font-medium mb-2">Catégories</label>
        <div className="flex flex-wrap gap-2">
          {categories.map((c) => (
            <label key={c.id} className="adm-pick">
              <input
                type="checkbox"
                name="categoryIds"
                value={c.id}
                defaultChecked={selectedCategoryIds.has(c.id)}
              />
              {c.name}
            </label>
          ))}
          {categories.length === 0 && (
            <p className="text-sm text-[#5C5C58]">Crée d&apos;abord une catégorie.</p>
          )}
        </div>
      </div>

      <div>
        <div className="flex items-center justify-between mb-2">
          <label className="block text-sm font-medium">Images</label>
          <button
            type="button"
            onClick={() => setImages([...images, { url: "", option: "" }])}
            className="adm-link"
          >
            + Ajouter une image
          </button>
        </div>
        {looks.length > 1 && (
          <p className="text-xs text-[#5C5C58] mb-2">
            Choisis quelle version chaque image montre. Sur le site, seules les images de la version choisie s&apos;affichent, plus celles marquées « Toutes ».
          </p>
        )}
        <div className="space-y-2">
          {images.map(({ url, option }, i) => (
            <div key={i} className="flex flex-wrap gap-2 items-center">
              <ImageUrlField
                name="image_url"
                value={url}
                onChange={(next) => {
                  const nextImages = [...images];
                  nextImages[i] = { ...nextImages[i], url: next };
                  setImages(nextImages);
                }}
              />
              {url && (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={url} alt="" className="h-9 w-9 object-cover rounded-xl border border-[#D6D6D0] shrink-0" />
              )}
              {looks.length > 1 ? (
                <select
                  name="image_option"
                  aria-label={`${option1Name || "Option"} montrée par l'image ${i + 1}`}
                  value={looks.includes(option) ? option : ""}
                  onChange={(e) => setImages(images.map((x, idx) => (idx === i ? { ...x, option: e.target.value } : x)))}
                  className="shrink-0"
                >
                  <option value="">Toutes</option>
                  {looks.map((l) => <option key={l} value={l}>{l}</option>)}
                </select>
              ) : (
                <input type="hidden" name="image_option" value={option} />
              )}
              <button
                type="button"
                onClick={() => setImages(images.filter((_, idx) => idx !== i))}
                className="adm-link adm-danger shrink-0"
              >
                Retirer
              </button>
            </div>
          ))}
        </div>
      </div>

      <div>
        <label className="block text-sm font-medium mb-2">Options de variantes</label>
        <p className="text-xs text-[#5C5C58] mb-2">
          Nomme tes options si le produit a des variantes (ex: Couleur, Taille). Laisse vide si le produit
          n&apos;a qu&apos;une seule version.
        </p>
        <div className="flex gap-3">
          <input
            name="option1Name"
            value={option1Name}
            onChange={(e) => setOption1Name(e.target.value)}
            placeholder="Option 1 (ex: Couleur)"
            className="flex-1"
          />
          <input
            name="option2Name"
            value={option2Name}
            onChange={(e) => setOption2Name(e.target.value)}
            placeholder="Option 2 (ex: Taille)"
            className="flex-1"
          />
        </div>
      </div>

      <div>
        <div className="flex items-center justify-between mb-2">
          <label className="block text-sm font-medium">Variantes</label>
          <button
            type="button"
            onClick={() =>
              setVariants([
                ...variants,
                {
                  title: "",
                  priceCents: 0,
                  onSale: false,
                  salePriceCents: null,
                  inventoryQuantity: 0,
                  sku: "",
                  option1Value: "",
                  option2Value: "",
                  imageUrl: "",
                },
              ])
            }
            className="adm-link"
          >
            + Ajouter une variante
          </button>
        </div>
        <div className="overflow-x-auto -mx-6 px-6">
          <div className="grid grid-cols-[1fr_1fr_90px_70px_100px_80px_1fr_1fr_auto] gap-2 items-center min-w-[1020px]">
            <span className="text-xs text-[#5C5C58]">{option1Name || "Option 1"}</span>
            <span className="text-xs text-[#5C5C58]">{option2Name || "Option 2"}</span>
            <span className="text-xs text-[#5C5C58]">Prix</span>
            <span className="text-xs text-[#5C5C58]">En réduction</span>
            <span className="text-xs text-[#5C5C58]">Prix réduit</span>
            <span className="text-xs text-[#5C5C58]">Stock</span>
            <span className="text-xs text-[#5C5C58]">SKU</span>
            <span className="text-xs text-[#5C5C58]">Image URL</span>
            <span />
            {variants.map((v, i) => (
              <div key={i} className="contents">
                <input type="hidden" name="variant_id" value={v.id ?? ""} />
                <input
                  name="variant_option1"
                  value={v.option1Value ?? ""}
                  onChange={(e) => {
                    const next = [...variants];
                    next[i] = { ...next[i], option1Value: e.target.value };
                    setVariants(next);
                    // Renaming a colour takes its pictures along.
                    const before = v.option1Value?.trim();
                    const after = e.target.value.trim();
                    if (before && !next.some((x) => x.option1Value?.trim() === before)) setImages(images.map((x) => (x.option === before ? { ...x, option: after } : x)));
                  }}
                  placeholder="Ex: Noir"
                 
                />
                <input
                  name="variant_option2"
                  value={v.option2Value ?? ""}
                  onChange={(e) => {
                    const next = [...variants];
                    next[i] = { ...next[i], option2Value: e.target.value };
                    setVariants(next);
                  }}
                  placeholder="Ex: Medium"
                 
                />
                <input
                  name="variant_price"
                  type="number"
                  step="0.01"
                  min="0"
                  value={v.priceCents / 100}
                  onChange={(e) => {
                    const next = [...variants];
                    next[i] = { ...next[i], priceCents: Math.round(parseFloat(e.target.value || "0") * 100) };
                    setVariants(next);
                  }}
                 
                />
                <div className="flex justify-center">
                  <input
                    type="checkbox"
                    checked={v.onSale ?? false}
                    onChange={(e) => {
                      const next = [...variants];
                      next[i] = { ...next[i], onSale: e.target.checked };
                      setVariants(next);
                    }}
                  />
                </div>
                <input type="hidden" name="variant_onsale" value={v.onSale ? "true" : "false"} />
                <input
                  name="variant_saleprice"
                  type="number"
                  step="0.01"
                  min="0"
                  disabled={!v.onSale}
                  value={v.onSale && v.salePriceCents != null ? v.salePriceCents / 100 : ""}
                  onChange={(e) => {
                    const next = [...variants];
                    next[i] = {
                      ...next[i],
                      salePriceCents: e.target.value ? Math.round(parseFloat(e.target.value) * 100) : null,
                    };
                    setVariants(next);
                  }}
                  placeholder="Prix réduit"
                />
                <input
                  name="variant_stock"
                  type="number"
                  min="0"
                  value={v.inventoryQuantity}
                  onChange={(e) => {
                    const next = [...variants];
                    next[i] = { ...next[i], inventoryQuantity: parseInt(e.target.value || "0", 10) };
                    setVariants(next);
                  }}
                 
                />
                <input
                  name="variant_sku"
                  value={v.sku ?? ""}
                  onChange={(e) => {
                    const next = [...variants];
                    next[i] = { ...next[i], sku: e.target.value };
                    setVariants(next);
                  }}
                 
                />
                <ImageUrlField
                  name="variant_image"
                  value={v.imageUrl ?? ""}
                  onChange={(next) => {
                    const nextVariants = [...variants];
                    nextVariants[i] = { ...nextVariants[i], imageUrl: next };
                    setVariants(nextVariants);
                  }}
                />
                <button
                  type="button"
                  onClick={() => setVariants(variants.filter((_, idx) => idx !== i))}
                  className="adm-link adm-danger"
                >
                  Retirer
                </button>
              </div>
            ))}
          </div>
        </div>
      </div>

      <SaveButton />
    </form>
  );
}
