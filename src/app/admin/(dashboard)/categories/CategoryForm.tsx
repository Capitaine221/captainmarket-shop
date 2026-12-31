"use client";

import { useState } from "react";
import ImageUrlField from "../ImageUrlField";

type Category = {
  id: string;
  name: string;
  description: string | null;
  imageUrl: string | null;
  homeImageUrl: string | null;
  menuImageUrl: string | null;
};

export default function CategoryForm({
  category,
  inMenu = false,
  action,
}: {
  category?: Category;
  /** Shown on the home page and in the side menu, so it has a picture for each. */
  inMenu?: boolean;
  action: (formData: FormData) => void;
}) {
  const [imageUrl, setImageUrl] = useState(category?.imageUrl ?? "");
  const [homeImageUrl, setHomeImageUrl] = useState(category?.homeImageUrl ?? "");
  const [menuImageUrl, setMenuImageUrl] = useState(category?.menuImageUrl ?? "");

  return (
    <form action={action} className="max-w-lg space-y-4 bg-white p-6 rounded-lg border border-neutral-200">
      <div>
        <label className="block text-sm font-medium mb-1">Nom</label>
        <input
          name="name"
          defaultValue={category?.name}
          required
          className="w-full rounded-md border border-neutral-300 px-3 py-2"
        />
      </div>
      <div>
        <label className="block text-sm font-medium mb-1">Description</label>
        <textarea
          name="description"
          defaultValue={category?.description ?? ""}
          rows={3}
          className="w-full rounded-md border border-neutral-300 px-3 py-2"
        />
      </div>
      {inMenu && (
        <>
          <div>
            <p className="block text-sm font-medium mb-1">Image de la page d&apos;accueil</p>
            <p className="text-xs text-neutral-500 mb-2">La grande photo de la colonne. Une photo en hauteur rend mieux. 4 Mo maximum.</p>
            <ImageUrlField name="homeImageUrl" value={homeImageUrl} onChange={setHomeImageUrl} placeholder="Vide : photo d'origine" />
            {homeImageUrl && (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={homeImageUrl} alt="Aperçu de l'image de la page d'accueil" className="mt-2 h-64 w-36 object-cover object-top rounded-md border border-neutral-200" />
            )}
          </div>
          <div>
            <p className="block text-sm font-medium mb-1">Image du mini-menu</p>
            <p className="text-xs text-neutral-500 mb-2">La petite image du menu qui s&apos;ouvre à gauche. 4 Mo maximum.</p>
            <ImageUrlField name="menuImageUrl" value={menuImageUrl} onChange={setMenuImageUrl} placeholder="Vide : image automatique" />
            {menuImageUrl && (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={menuImageUrl} alt="Aperçu de l'image du mini-menu" className={`mt-2 h-24 w-28 rounded-md border border-neutral-200 bg-neutral-100 ${menuImageUrl.startsWith("/cutouts/") ? "object-contain p-1" : "object-cover"}`} />
            )}
          </div>
        </>
      )}
      <div>
        <label className="block text-sm font-medium mb-1">{inMenu ? "Image du catalogue de secours" : "Image"}</label>
        <ImageUrlField
          name="imageUrl"
          value={imageUrl}
          onChange={setImageUrl}
          className="w-full rounded-md border border-neutral-300 px-3 py-2"
        />
        {imageUrl && (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={imageUrl} alt="" className="mt-2 h-20 w-20 object-cover rounded-md border border-neutral-200" />
        )}
      </div>
      <button type="submit" className="bg-black text-white px-4 py-2 rounded-md text-sm">
        Enregistrer
      </button>
    </form>
  );
}
