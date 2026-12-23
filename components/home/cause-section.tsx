import { ArrowRight } from "lucide-react";
import { ButtonLink } from "@/components/ui/button";
import { Snowfall } from "@/components/festive/decor";
import { Ambient, Reveal } from "@/components/festive/motion";

/** Homepage introduction to the Our Cause page. */
export function CauseSection() {
  return (
    <section id="cause" aria-labelledby="cause-title" className="scroll-mt-20 pt-16 sm:pt-24">
      <div className="site-container">
        <Ambient className="velvet on-dark relative grid overflow-hidden rounded-[2rem] text-ivory md:grid-cols-2">
          <Snowfall count={9} />
          <Reveal className="relative self-center p-7 sm:p-12">
            <h2 id="cause-title" className="serif-display text-4xl leading-tight text-white sm:text-5xl">
              A little gift goes a long way
            </h2>
            <p className="mt-4 text-lg leading-relaxed text-ivory/90">
              All profits from every order go toward helping people in need, through the Humanitarian
              Club’s Christmas fundraising.
            </p>
            <ButtonLink href="/our-cause" variant="secondary" size="lg" className="mt-7 whitespace-nowrap px-6 lg:px-8">
              Read about our cause <ArrowRight className="h-5 w-5" aria-hidden />
            </ButtonLink>
          </Reveal>
          <img
            src="/images/scenes/parcel-960.webp"
            srcSet="/images/scenes/parcel-640.webp 640w, /images/scenes/parcel-960.webp 960w"
            sizes="(min-width: 1240px) 580px, (min-width: 768px) 50vw, 100vw"
            alt="A brown-paper parcel with a red bow. Its tag reads: To: You, From: a question mark"
            width={960}
            height={768}
            loading="lazy"
            className="relative h-full max-h-[30rem] w-full object-cover"
          />
        </Ambient>
      </div>
    </section>
  );
}
