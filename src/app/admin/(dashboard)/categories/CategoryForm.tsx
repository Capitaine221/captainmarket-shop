"use client";

import { useState } from "react";
import ImageUrlField from "../ImageUrlField";
import SaveButton from "../ui/SaveButton";

type Category = {
  id: string;
  name: string;
  label: string | null;
  description: string | null;
  imageUrl: string | null;
  homeImageUrl: string | null;
  menuImageUrl: string | null;
};

export default function CategoryForm({
  category,
  siteName = "",
  inMenu = false,
  action,
}: {
  category?: Category;
  /** Its name on the site when none has been chosen here. */
  siteName?: string;
  /** Shown on the home page and in the side menu, so it has a picture for each. */
  inMenu?: boolean;
  action: (formData: FormData) => void;
}) {
  const [imageUrl, setImageUrl] = useState(category?.imageUrl ?? "");
  const [homeImageUrl, setHomeImageUrl] = useState(category?.homeImageUrl ?? "");
  const [menuImageUrl, setMenuImageUrl] = useState(category?.menuImageUrl ?? "");

  return (
    <form action={action} className="max-w-2xl space-y-4 adm-panel adm-form">
      <div>
        <label htmlFor="cat-label" className="block text-sm font-medium mb-1">Nom affiché sur le site</label>
        <input id="cat-label" name="label" defaultValue={category?.label ?? siteName} maxLength={40} placeholder={siteName || "Comme le nom dans l'admin"} aria-describedby="cat-label-help" className="w-full" />
        <p id="cat-label-help" className="text-xs text-[#5C5C58] mt-1">Celui que tes clients voient, en anglais. Un nom court rend mieux.{siteName && ` Vide : « ${siteName} ».`}</p>
      </div>
      <div>
        <label htmlFor="cat-name" className="block text-sm font-medium mb-1">Nom dans l&apos;admin</label>
        <input id="cat-name" name="name" defaultValue={category?.name} required className="w-full" />
        <p className="text-xs text-[#5C5C58] mt-1">Pour t&apos;y retrouver ici. Il ne change pas le menu du site.</p>
      </div>
      <div>
        <label className="block text-sm font-medium mb-1">Description</label>
        <textarea
          name="description"
          defaultValue={category?.description ?? ""}
          rows={3}
          className="w-full"
        />
      </div>
      {inMenu && (
        <>
          <div>
            <p className="block text-sm font-medium mb-1">Image de la page d&apos;accueil</p>
            <p className="text-xs text-[#5C5C58] mb-2">La grande photo de la colonne. Une photo en hauteur rend mieux. 4 Mo maximum.</p>
            <ImageUrlField name="homeImageUrl" value={homeImageUrl} onChange={setHomeImageUrl} placeholder="Vide : photo d'origine" />
            {homeImageUrl && (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={homeImageUrl} alt="Aperçu de l'image de la page d'accueil" className="mt-2 h-64 w-36 object-cover object-top rounded-2xl border border-[#D6D6D0]" />
            )}
          </div>
          <div>
            <p className="block text-sm font-medium mb-1">Image du mini-menu</p>
            <p className="text-xs text-[#5C5C58] mb-2">La petite image du menu qui s&apos;ouvre à gauche. 4 Mo maximum.</p>
            <ImageUrlField name="menuImageUrl" value={menuImageUrl} onChange={setMenuImageUrl} placeholder="Vide : image automatique" />
            {menuImageUrl && (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={menuImageUrl} alt="Aperçu de l'image du mini-menu" className={`mt-2 h-24 w-28 rounded-2xl border border-[#D6D6D0] bg-[#F1F1EE] ${menuImageUrl.startsWith("/cutouts/") ? "object-contain p-1" : "object-cover"}`} />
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
        />
        {imageUrl && (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={imageUrl} alt="" className="mt-2 h-20 w-20 object-cover rounded-2xl border border-[#D6D6D0]" />
        )}
      </div>
      <SaveButton />
    </form>
  );
}
