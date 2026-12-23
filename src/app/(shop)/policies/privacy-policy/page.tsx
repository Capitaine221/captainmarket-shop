export default function PrivacyPolicyPage() {
  return (
    <div className="plain max-w-3xl">
      <h1 className="plain-h">Privacy Policy</h1>
      <div className="text-cream/90 leading-relaxed space-y-4">
        <p>
          This Privacy Policy describes how CaptainMarket collects, uses, and discloses your personal
          information when you visit or make a purchase from this site.
        </p>
        <h2 className="text-cream font-heading text-2xl mt-8 mb-2">Information We Collect</h2>
        <p>
          When you make a purchase, we collect information you provide such as your name, address, email,
          and payment details. Payment information is processed securely by Stripe and is never stored on
          our servers.
        </p>
        <h2 className="text-cream font-heading text-2xl mt-8 mb-2">How We Use Your Information</h2>
        <p>
          We use the information we collect to fulfill orders, communicate with you, and improve our
          services.
        </p>
        <h2 className="text-cream font-heading text-2xl mt-8 mb-2">Contact</h2>
        <p>
          If you have questions about this policy, reach out via our{" "}
          <a href="/pages/contact" className="underline underline-offset-4">
            contact page
          </a>
          .
        </p>
      </div>
    </div>
  );
}
