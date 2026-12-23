import ContactForm from "./ContactForm";

export default function ContactPage() {
  return (
    <div className="plain max-w-2xl">
      <h1 className="plain-h">Contact</h1>
      <p className="text-cream/80 mb-10">
        Questions about an order, authentication, or a product? Send us a message and we&apos;ll get back to
        you shortly.
      </p>
      <ContactForm />
    </div>
  );
}
