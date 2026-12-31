"use client";

import { useState, type ChangeEvent } from "react";

export default function ImageUrlField({
  name,
  value,
  onChange,
  placeholder = "https://...",
  className = "",
}: {
  name?: string;
  value: string;
  onChange: (url: string) => void;
  placeholder?: string;
  className?: string;
}) {
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState("");

  async function handleFile(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;

    setError("");
    setUploading(true);
    try {
      const formData = new FormData();
      formData.append("file", file);
      const res = await fetch("/api/admin/upload", { method: "POST", body: formData });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Échec de l'upload.");
      onChange(data.url);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Échec de l'upload.");
    } finally {
      setUploading(false);
    }
  }

  return (
    <div className="flex flex-1 flex-wrap gap-2">
      <input
        name={name}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        className={className || "min-w-0 flex-1"}
      />
      <label className="adm-link shrink-0 self-center cursor-pointer has-focus-visible:outline-2">
        {uploading && <span className="adm-spin" aria-hidden="true" />}
        {uploading ? "Envoi…" : "Choisir"}
        <input type="file" accept="image/*" className="sr-only" onChange={handleFile} disabled={uploading} />
      </label>
      {error && <p role="alert" className="w-full text-sm text-[#C2272D]">{error}</p>}
    </div>
  );
}
