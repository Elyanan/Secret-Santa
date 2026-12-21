import { dataProvider } from "@/lib/data";
import { HomeClient } from "@/components/home/home-client";
import { CauseSection } from "@/components/home/cause-section";

// Catalogue changes (publish, price, availability) appear immediately.
export const dynamic = "force-dynamic";

export default async function HomePage() {
  const products = await dataProvider.getPublishedProducts();

  return (
    <>
      <HomeClient products={products} />
      <CauseSection />
    </>
  );
}
