import { Gift } from "lucide-react";
import { ButtonLink } from "@/components/ui/button";
import { HangingBauble, Snowbank, Snowfall, StringLights } from "@/components/festive/decor";
import { Ambient } from "@/components/festive/motion";

export function Hero() {
  return (
    <Ambient className="night on-dark relative overflow-hidden text-ivory">
      <Snowfall count={18} />
      <StringLights />
      <HangingBauble color="gold" thread={70} size={42} className="left-[3%] hidden xl:block" />
      <HangingBauble color="red" thread={52} size={48} delay={-1.6} className="left-[51%] hidden lg:block" />
      <HangingBauble color="snow" thread={64} size={38} delay={-2.4} className="right-[4%]" />

      <div className="site-container relative grid items-end gap-x-6 pt-20 sm:pt-24 md:grid-cols-[1.02fr_0.98fr] lg:pt-20">
        <div className="rise relative z-10 self-center text-center md:pb-32 md:text-left">
          <p className="font-medium text-champagne-light">Christmas 2026 at Yeneta Academy</p>
          <h1 className="serif-display mt-3 text-[2.6rem] leading-[1.04] text-white min-[390px]:text-5xl lg:text-[4.4rem]">
            You’re somebody’s Secret&nbsp;Santa.
          </h1>
          <p className="mx-auto mt-4 max-w-md text-lg leading-relaxed text-ivory/90 md:mx-0 lg:mt-6 lg:text-xl">
            Pick the perfect gift, keep the secret, and help make Christmas brighter for someone in need.
          </p>
          <div className="mt-6 flex flex-wrap items-center justify-center gap-2.5 sm:gap-3 md:justify-start lg:mt-8">
            <ButtonLink href="#gifts" size="lg" variant="festive" className="px-6 sm:px-8">
              <Gift className="h-5 w-5" aria-hidden /> Find a gift
            </ButtonLink>
            <ButtonLink href="/our-cause" size="lg" variant="outline-light" className="px-5 sm:px-8">
              See who it helps
            </ButtonLink>
          </div>
        </div>

        <div className="relative mx-auto mt-2 w-full max-w-[21rem] pb-6 sm:max-w-[26rem] sm:pb-10 md:max-w-none lg:mt-0">
          <div
            aria-hidden
            className="absolute inset-x-0 bottom-0 top-6 bg-[radial-gradient(closest-side,rgba(244,216,149,0.42),rgba(244,216,149,0))]"
          />
          <img
            src="/images/scenes/tree-480.webp"
            alt=""
            width={480}
            height={720}
            className="absolute bottom-8 right-0 w-[46%] sm:bottom-12 lg:w-[44%]"
          />
          <div className="rise relative w-[82%] [animation-delay:80ms]">
            <img
              src="/images/scenes/santa-480.webp"
              srcSet="/images/scenes/santa-360.webp 360w, /images/scenes/santa-480.webp 480w, /images/scenes/santa-800.webp 800w"
              sizes="(min-width: 1240px) 470px, (min-width: 768px) 40vw, (min-width: 640px) 340px, 275px"
              alt="A cheerful Santa waving, with a wrapped green present in one hand"
              width={800}
              height={896}
              fetchPriority="high"
              className="bob w-full"
            />
          </div>
        </div>
      </div>
      <Snowbank />
    </Ambient>
  );
}
