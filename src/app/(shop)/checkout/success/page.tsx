"use client";

import { useEffect } from "react";
import Link from "next/link";
import { useCart } from "@/lib/cart";

export default function CheckoutSuccessPage() {
  const clear = useCart((s) => s.clear);
  useEffect(() => {
    clear();
  }, [clear]);

  return (
    <div className="plain max-w-3xl">
      <h1 className="plain-h">Thank you for your order</h1>
      <p className="text-cream/80 mb-8">
        Your payment is confirmed. A confirmation email is on its way.
      </p>
      <Link href="/" className="underline underline-offset-4">
        Back to the shop
      </Link>
    </div>
  );
}
