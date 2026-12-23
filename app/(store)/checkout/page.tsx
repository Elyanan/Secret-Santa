import type { Metadata } from "next";
import { dataProvider } from "@/lib/data";
import { CheckoutClient } from "@/components/checkout/checkout-client";

export const metadata: Metadata = {
  title: "Checkout",
  robots: { index: false },
};

// Always render with live prices, availability and payment configuration.
export const dynamic = "force-dynamic";

export default async function CheckoutPage() {
  const [settings, products] = await Promise.all([
    dataProvider.getSettings(),
    dataProvider.getPublishedProducts(),
  ]);
  return <CheckoutClient settings={settings} products={products} />;
}
