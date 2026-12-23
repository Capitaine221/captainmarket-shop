import Link from "next/link";

export default function AccountPage() {
  return (
    <div className="plain max-w-2xl">
      <h1 className="plain-h">Account</h1>
      <p className="text-cream/80 mb-8">
        CaptainMarket currently checks out as a guest — no account needed. Track an order confirmation
        directly from the email you receive after checkout.
      </p>
      <Link href="/" className="underline underline-offset-4">
        Return to shop
      </Link>
    </div>
  );
}
