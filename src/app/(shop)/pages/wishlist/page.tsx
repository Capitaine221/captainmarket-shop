"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useWishlist } from "@/lib/wishlist";
import { toItem } from "@/storefront/catalog";
import { Grid } from "@/storefront/ui";

type CardProduct = {
  id: string;
  slug: string;
  title: string;
  vendor: string | null;
  images: { url: string }[];
  variants: {
    id: string;
    title: string;
    priceCents: number;
    onSale: boolean;
    salePriceCents: number | null;
    inventoryQuantity: number;
  }[];
};

export default function WishlistPage() {
  const slugs = useWishlist((s) => s.productSlugs);
  const [products, setProducts] = useState<CardProduct[] | null>(null);
  const [mounted, setMounted] = useState(false);

  useEffect(() => setMounted(true), []);

  useEffect(() => {
    if (!mounted) return;
    if (slugs.length === 0) {
      setProducts([]);
      return;
    }
    fetch(`/api/products?slugs=${encodeURIComponent(slugs.join(","))}`)
      .then((res) => res.json())
      .then((data) => setProducts(data.products ?? []))
      .catch(() => setProducts([]));
  }, [mounted, slugs]);

  if (!mounted) return null;

  return (
    <div className="plain">
      <h1 className="plain-h">Wishlist</h1>

      {!products ? (
        <p role="status">Loading your pieces…</p>
      ) : products.length === 0 ? (
        <div className="py-4">
          <p className="text-cream/70 mb-4">Your wishlist is empty.</p>
          <Link href="/category/all" className="underline underline-offset-4">
            Browse products
          </Link>
        </div>
      ) : (
        <Grid items={products.map(toItem)} />
      )}
    </div>
  );
}
