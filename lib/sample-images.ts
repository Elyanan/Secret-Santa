/**
 * Representative pictures for the demonstration catalogue.
 *
 * These are original renders (see scripts/render), not photographs of the
 * club's stock, so the shop labels them "Sample". A photograph uploaded in
 * Admin > Products always replaces the sample for that product.
 */
const SLUGS = new Set([
  "nordic-minimalist-watch",
  "classic-leather-strap-watch",
  "sport-silicone-watch",
  "winterbloom-eau-de-parfum",
  "amber-oud-travel-spray",
  "woven-charm-bracelet",
  "gold-tone-cuff-bracelet",
  "dainty-star-pendant",
  "pearl-drop-necklace",
  "silk-blend-scarf",
  "leather-card-holder",
  "minimal-acetate-sunglasses",
  "belgian-truffle-box",
  "festive-cocoa-assortment",
  "peppermint-bark-tin",
  "linen-hardcover-journal",
  "fountain-pen-set",
  "draft-student-essentials-set",
  "brass-monogram-keychain",
  "leather-tassel-keychain",
  "cozy-winter-gift-set",
  "self-care-ritual-set",
]);

export interface SampleImage {
  src: string;
  srcSet: string;
}

export function sampleImage(slug: string | undefined): SampleImage | null {
  if (!slug || !SLUGS.has(slug)) return null;
  const at = (w: number) => `/images/products/${slug}-${w}.webp`;
  return { src: at(320), srcSet: `${at(320)} 320w, ${at(640)} 640w` };
}
