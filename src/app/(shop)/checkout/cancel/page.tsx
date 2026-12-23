import Link from "next/link";

export default function CheckoutCancelPage() {
  return (
    <div className="plain max-w-3xl">
      <h1 className="plain-h">Payment cancelled</h1>
      <p className="text-cream/80 mb-8">Your bag is still here, so you can try again whenever you like.</p>
      <Link href="/cart" className="underline underline-offset-4">
        Back to your bag
      </Link>
    </div>
  );
}
