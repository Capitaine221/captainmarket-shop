"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Image from "next/image";
import { useCart } from "@/lib/cart";
import { effectivePriceCents, formatCents } from "@/lib/money";
import { cutout, picturesFor } from "@/storefront/catalog";
import { flyToBasket } from "@/storefront/fly";
import WishlistButton from "@/components/WishlistButton";

type Variant = {
  id: string;
  title: string;
  priceCents: number;
  onSale: boolean;
  salePriceCents: number | null;
  inventoryQuantity: number;
  option1Value: string | null;
  option2Value: string | null;
  option3Value: string | null;
  imageUrl: string | null;
};

type ProductImg = { url: string; option1Value?: string | null };

/** Height of the shop header, which stays at the top of the product page. */
const HEADER_PX = 64;

function variantOptionValue(v: Variant, index: number) {
  return index === 0 ? v.option1Value : index === 1 ? v.option2Value : v.option3Value;
}

export default function ProductInteractive({
  productId,
  productSlug,
  title,
  vendor,
  images,
  variants,
  optionNames,
  externalUrl,
}: {
  productId: string;
  productSlug: string;
  title: string;
  vendor?: string | null;
  images: ProductImg[];
  variants: Variant[];
  optionNames: (string | null)[];
  externalUrl?: string | null;
}) {
  const activeOptionNames = optionNames.filter((n): n is string => !!n);
  const hasStructuredOptions = activeOptionNames.length > 0;

  const initialVariant = variants.find((v) => v.inventoryQuantity > 0) ?? variants[0];

  const [selected, setSelected] = useState<(string | null)[]>(() =>
    activeOptionNames.map((_, i) => (initialVariant ? variantOptionValue(initialVariant, i) : null))
  );
  const [activeImageUrl, setActiveImageUrl] = useState<string | null>(
    initialVariant?.imageUrl ?? picturesFor(images, initialVariant?.option1Value)[0]?.url ?? null
  );
  const [quantity, setQuantity] = useState(1);
  const addItem = useCart((s) => s.addItem);
  const openDrawer = useCart((s) => s.openDrawer);

  const optionGroups = useMemo(() => {
    return activeOptionNames.map((name, i) => {
      const seen = new Set<string>();
      const values: string[] = [];
      for (const v of variants) {
        const val = variantOptionValue(v, i);
        if (val && !seen.has(val)) {
          seen.add(val);
          values.push(val);
        }
      }
      return { name, index: i, values };
    });
  }, [activeOptionNames, variants]);

  const matchedVariant = useMemo(() => {
    if (!hasStructuredOptions) return variants[0];
    return variants.find((v) => activeOptionNames.every((_, i) => variantOptionValue(v, i) === selected[i]));
  }, [variants, selected, activeOptionNames, hasStructuredOptions]);

  const outOfStock = !matchedVariant || matchedVariant.inventoryQuantity <= 0;

  // Only the pictures of the chosen colour, when they are linked to one.
  const galleryImages = images.length > 0 ? picturesFor(images, selected[0]) : matchedVariant?.imageUrl ? [{ url: matchedVariant.imageUrl }] : [];
  const activeIndex = Math.max(
    0,
    galleryImages.findIndex((img) => img.url === activeImageUrl)
  );

  function selectOption(index: number, value: string) {
    const next = [...selected];
    next[index] = value;
    setSelected(next);

    const nextVariant = variants.find((v) =>
      activeOptionNames.every((_, i) => variantOptionValue(v, i) === next[i])
    );
    // Another size of the same colour keeps the picture on screen.
    const shown = picturesFor(images, next[0]);
    if (nextVariant?.imageUrl && nextVariant.imageUrl !== matchedVariant?.imageUrl) setActiveImageUrl(nextVariant.imageUrl);
    else if (shown.length && !shown.some((i) => i.url === activeImageUrl)) setActiveImageUrl(nextVariant?.imageUrl ?? shown[0].url);
  }

  function isValueAvailable(index: number, value: string) {
    return variants.some((v) => {
      if (variantOptionValue(v, index) !== value) return false;
      return activeOptionNames.every((_, i) => {
        if (i === index) return true;
        return selected[i] == null || variantOptionValue(v, i) === selected[i];
      });
    });
  }

  function addToBag(from: Element) {
    if (!matchedVariant) return;
    addItem(
      {
        variantId: matchedVariant.id,
        productId,
        productSlug,
        title,
        variantTitle: matchedVariant.title,
        priceCents: effectivePriceCents(matchedVariant),
        imageUrl: matchedVariant.imageUrl ?? galleryImages[0]?.url ?? null,
      },
      quantity
    );
    flyToBasket(from, openDrawer);
  }

  // The bottom bar takes over once the main button has scrolled away under the header.
  const addButton = useRef<HTMLButtonElement>(null);
  const [scrolledPast, setScrolledPast] = useState(false);
  useEffect(() => {
    const button = addButton.current;
    if (!button) return;
    const io = new IntersectionObserver(([e]) => setScrolledPast(!e.isIntersecting && e.boundingClientRect.top < HEADER_PX), {
      rootMargin: `-${HEADER_PX}px 0px 0px`,
    });
    io.observe(button);
    return () => io.disconnect();
  }, []);
  const stickyImage = activeImageUrl ?? galleryImages[0]?.url;

  function goToImage(delta: number) {
    if (galleryImages.length === 0) return;
    const next = (activeIndex + delta + galleryImages.length) % galleryImages.length;
    setActiveImageUrl(galleryImages[next].url);
  }

  return (
    <div className="pdp-main">
      {/* Gallery */}
      <div className="pdp-gallery">
        {galleryImages.length > 1 && (
          <div className="pdp-thumbs">
            {galleryImages.map((img, i) => (
              <button
                key={img.url + i}
                onClick={() => setActiveImageUrl(img.url)}
                aria-pressed={activeIndex === i}
              >
                <Image src={cutout(img.url).src} alt={`${title}, view ${i + 1}`} fill sizes="80px" className="object-contain" />
              </button>
            ))}
          </div>
        )}
        <div className="pdp-stage">
          {galleryImages.length > 0 && activeImageUrl && (
            <Image key={activeImageUrl} src={cutout(activeImageUrl).src} alt={title} fill priority sizes="(min-width: 900px) 55vw, 100vw" className={cutout(activeImageUrl).cut ? "pdp-cut" : "pdp-photo"} />
          )}
          {galleryImages.length > 1 && (
            <>
              <button
                onClick={() => goToImage(-1)}
                aria-label="Previous image"
                className="absolute left-3 top-1/2 -translate-y-1/2 w-11 h-11 rounded-full bg-ink/70 backdrop-blur flex items-center justify-center hover:bg-ink text-cream"
              >
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" className="w-5 h-5">
                  <path d="M15 18l-6-6 6-6" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              </button>
              <button
                onClick={() => goToImage(1)}
                aria-label="Next image"
                className="absolute right-3 top-1/2 -translate-y-1/2 w-11 h-11 rounded-full bg-ink/70 backdrop-blur flex items-center justify-center hover:bg-ink text-cream"
              >
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" className="w-5 h-5">
                  <path d="M9 6l6 6-6 6" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              </button>
            </>
          )}
        </div>
      </div>

      {/* Info + options */}
      <div className="pdp-info">
        {vendor && vendor.toLowerCase() !== "captainmarket" && <p className="text-sm text-cream/80 mb-2">{vendor}</p>}
        <h1 className="mb-4">{title}</h1>

        <div className="flex items-center gap-3 mb-6">
          {matchedVariant?.onSale && matchedVariant.salePriceCents != null ? (
            <>
              <span className="text-lg text-cream/70 line-through font-heading">{formatCents(matchedVariant.priceCents)}</span>
              <span className="text-2xl font-heading text-gold">{formatCents(matchedVariant.salePriceCents)}</span>
              <span className="bg-gold text-ink text-sm px-2 py-0.5">
                Sale
              </span>
            </>
          ) : (
            <span className="text-2xl font-heading">{matchedVariant ? formatCents(matchedVariant.priceCents) : ""}</span>
          )}
        </div>

        {optionGroups.map((group) => (
          <div key={group.name} className="mb-6">
            <p className="text-sm text-cream/80 mb-2">{group.name}</p>
            <div className="flex flex-wrap gap-2">
              {group.values.map((value) => {
                const isSelected = selected[group.index] === value;
                const available = isValueAvailable(group.index, value);
                return (
                  <button
                    key={value}
                    type="button"
                    disabled={!available}
                    onClick={() => selectOption(group.index, value)}
                    className={`px-4 py-2 text-sm rounded-btn border transition-colors ${
                      isSelected ? "border-cream bg-cream text-ink" : "border-line text-cream hover:border-cream"
                    } ${!available ? "opacity-30 line-through cursor-not-allowed" : ""}`}
                  >
                    {value}
                  </button>
                );
              })}
            </div>
          </div>
        ))}

        {!externalUrl && (
          <div className="flex items-center gap-3 mb-6">
            <span className="text-sm text-cream/80">Quantity</span>
            <div className="flex items-center border border-line rounded-btn">
              <button type="button" aria-label="One less" className="w-9 h-9 text-cream/80" onClick={() => setQuantity((q) => Math.max(1, q - 1))}>
                −
              </button>
              <span className="w-10 text-center text-sm">{quantity}</span>
              <button type="button" aria-label="One more" className="w-9 h-9 text-cream/80" onClick={() => setQuantity((q) => q + 1)}>
                +
              </button>
            </div>
          </div>
        )}

        <div className="flex gap-3">
          {externalUrl ? (
            <button
              type="button"
              onClick={() => window.open(externalUrl, "_blank", "noopener,noreferrer")}
              className="btn-primary flex-1 py-3.5 text-sm font-semibold"
            >
              Buy
            </button>
          ) : (
            <button
              disabled={outOfStock}
              ref={addButton}
              onClick={(e) => addToBag(e.currentTarget)}
              className="btn-primary flex-1 py-3.5 text-sm font-semibold disabled:opacity-40"
            >
              {outOfStock ? "Sold out" : "Add to bag"}
            </button>
          )}
          <WishlistButton slug={productSlug} className="w-12 h-12 shrink-0 !rounded-btn border border-line !bg-transparent" />
        </div>
      </div>

      {!externalUrl && !outOfStock && matchedVariant && (
        <div className="pdp-stick" data-on={scrolledPast} inert={!scrolledPast} role="region" aria-label="Add this product to your bag">
          {stickyImage && (
            <span className="pdp-stick-pic">
              <Image src={cutout(stickyImage).src} alt="" fill sizes="200px" />
            </span>
          )}
          <p>
            <span className="pdp-stick-name">{title}</span>
            <span>
              {formatCents(effectivePriceCents(matchedVariant))}
              {activeOptionNames.map((name, i) => selected[i] && ` · ${name} ${selected[i]}`)}
              {quantity > 1 && ` × ${quantity}`}
            </span>
          </p>
          <button type="button" className="btn-primary" onClick={(e) => addToBag(e.currentTarget)}>
            Add to bag
          </button>
        </div>
      )}
    </div>
  );
}
