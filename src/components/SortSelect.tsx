"use client";

import { useRouter, useSearchParams, usePathname } from "next/navigation";

export const SORTS = [
  { value: "featured", label: "Featured" },
  { value: "price-asc", label: "Price: Low to High" },
  { value: "price-desc", label: "Price: High to Low" },
  { value: "title-asc", label: "Alphabetically: A-Z" },
];

export default function SortSelect({ className }: { className: string }) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const current = searchParams.get("sort") ?? "featured";

  return (
    <select
      value={current}
      onChange={(e) => {
        const params = new URLSearchParams(searchParams.toString());
        if (e.target.value === "featured") params.delete("sort");
        else params.set("sort", e.target.value);
        router.push(`${pathname}?${params.toString()}`);
      }}
      aria-label="Sort products"
      className={className}
    >
      {SORTS.map((o) => (
        <option key={o.value} value={o.value}>
          {o.label}
        </option>
      ))}
    </select>
  );
}
