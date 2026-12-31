import type { Metadata } from "next";
import { getCachedCategoryNames, getCachedProducts } from "@/lib/data";
import { Hero } from "@/components/home/hero";
import { HomeClient } from "@/components/home/home-client";
import { HowItWorks } from "@/components/home/how-it-works";
import { CauseSection } from "@/components/home/cause-section";

// Served from the edge cache; refreshed each minute and on admin changes.
export const revalidate = 60;

export const metadata: Metadata = { alternates: { canonical: "/" } };

export default async function HomePage() {
  const [products, categories] = await Promise.all([getCachedProducts(), getCachedCategoryNames()]);
  return (
    <>
      <Hero />
      <HomeClient products={products} categories={categories} />
      <HowItWorks />
      <CauseSection />
    </>
  );
}
