import { ButtonLink } from "@/components/ui/button";
import { Snowbank, Snowfall, StringLights } from "@/components/festive/decor";
import { Wordmark } from "@/components/layout/wordmark";

export default function NotFound() {
  return (
    <main className="night on-dark relative flex min-h-screen flex-col items-center justify-center overflow-hidden px-6 pb-32 pt-20 text-center text-ivory">
      <Snowfall />
      <StringLights />
      <div className="relative">
        <Wordmark tone="light" />
        <h1 className="serif-display mt-10 text-5xl text-white sm:text-6xl">This page is snowed under</h1>
        <p className="mx-auto mt-4 max-w-md text-lg text-ivory/90">
          We couldn’t find what you were looking for. The gifts are still where you left them.
        </p>
        <ButtonLink href="/" variant="festive" size="lg" className="mt-8">
          Back to the shop
        </ButtonLink>
      </div>
      <Snowbank />
    </main>
  );
}
