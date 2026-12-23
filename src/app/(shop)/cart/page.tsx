"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { useCart } from "@/lib/cart";
import { formatCents } from "@/lib/money";
import { cutout } from "@/storefront/catalog";

export default function CartPage() {
  const { items, removeItem, setQuantity } = useCart();
  const [mounted, setMounted] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => setMounted(true), []);

  const total = items.reduce((sum, i) => sum + i.priceCents * i.quantity, 0);

  async function checkout() {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ items }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Checkout failed. Please try again.");
      window.location.href = data.url;
    } catch (e) {
      setError(e instanceof Error ? e.message : "Checkout failed. Please try again.");
      setLoading(false);
    }
  }

  if (!mounted) return null;

  return (
    <div className="plain max-w-3xl">
      <h1 className="plain-h">Your bag</h1>

      {items.length === 0 ? (
        <div className="text-center py-16">
          <p className="text-cream/80 mb-4">Your bag is empty.</p>
          <Link href="/category/all" className="underline underline-offset-4">
            Browse the collection
          </Link>
        </div>
      ) : (
        <>
          <div className="space-y-4 mb-8">
            {items.map((item) => (
              <div key={item.variantId} className="flex items-center gap-4 border-b border-line pb-4">
                <div className="w-20 h-20 overflow-hidden bg-card relative shrink-0">
                  {item.imageUrl && <Image src={cutout(item.imageUrl).src} alt={item.title} fill sizes="80px" className="object-contain p-1" />}
                </div>
                <div className="flex-1">
                  <div className="font-medium">{item.title}</div>
                  <div className="text-sm text-cream/80">{item.variantTitle}</div>
                  <div className="text-sm">{formatCents(item.priceCents)}</div>
                </div>
                <input
                  type="number"
                  aria-label={`Quantity of ${item.title}`}
                  min={1}
                  value={item.quantity}
                  onChange={(e) => setQuantity(item.variantId, Math.max(1, parseInt(e.target.value || "1", 10)))}
                  className="w-16 min-h-11 bg-transparent border border-line px-2 py-1"
                />
                <button onClick={() => removeItem(item.variantId)} className="min-h-11 text-sm underline underline-offset-4">
                  Remove
                </button>
              </div>
            ))}
          </div>

          <div className="flex items-center justify-between text-lg font-semibold mb-6">
            <span>Total</span>
            <span>{formatCents(total)}</span>
          </div>

          {error && <p className="text-sale text-sm mb-4">{error}</p>}

          <button
            onClick={checkout}
            disabled={loading}
            className="btn-primary w-full py-3 disabled:opacity-50"
          >
            {loading ? "Redirecting…" : "Check out"}
          </button>
        </>
      )}
    </div>
  );
}
