import Link from "next/link";

export default function NotFound() {
  return (
    <div className="plain">
      <h1 className="plain-h">This page no longer exists</h1>
      <p><Link href="/category/all" className="underline underline-offset-4">Browse the collection</Link></p>
    </div>
  );
}
