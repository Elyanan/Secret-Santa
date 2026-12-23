import type { Metadata } from "next";
import { Gift, HandHeart, HeartHandshake, School } from "lucide-react";
import { ButtonLink } from "@/components/ui/button";
import { FestivePaper, HangingBauble, Snowbank, Snowfall, StringLights } from "@/components/festive/decor";
import { Ambient, Reveal } from "@/components/festive/motion";

export const metadata: Metadata = {
  title: "Our Cause",
  description:
    "Why Yeneta Academy's Secret Santa exists: all profits go toward helping people in need through the Humanitarian Club’s Christmas fundraising.",
  alternates: { canonical: "/our-cause" },
};

const JOURNEY = [
  {
    icon: Gift,
    title: "You choose a gift",
    body: "No more wondering what to buy or where to find it. Browse, choose and order a thoughtful gift in minutes.",
  },
  {
    icon: School,
    title: "A friend gets a surprise",
    body: "Your gift is hand-delivered within the school. Who it came from stays a secret.",
  },
  {
    icon: HandHeart,
    title: "Someone in need is helped",
    body: "All profits support the Humanitarian Club’s Christmas fundraising.",
  },
];

export default function OurCausePage() {
  return (
    <>
      <Ambient className="velvet on-dark relative overflow-hidden text-ivory">
        <Snowfall count={16} />
        <StringLights />
        <HangingBauble color="gold" thread={96} size={44} className="left-[4%] hidden md:block" />
        <HangingBauble color="snow" thread={60} size={38} delay={-1.8} className="right-[5%] hidden sm:block" />
        <div className="site-container relative pb-28 pt-24 text-center sm:pb-44 sm:pt-32">
          <div className="rise mx-auto max-w-3xl">
            <h1 className="serif-display text-[2.6rem] leading-[1.06] text-white sm:text-6xl lg:text-7xl">
              A little gift goes a long way
            </h1>
            <p className="mx-auto mt-5 max-w-xl text-lg leading-relaxed text-ivory/90 sm:text-xl">
              Secret Santa turns gift-giving within our school into something bigger.
            </p>
          </div>
        </div>
        <Snowbank />
      </Ambient>

      <section aria-labelledby="story-title" className="relative py-12 sm:py-20">
        <FestivePaper />
        <div className="site-container relative grid items-center gap-10 lg:grid-cols-[1.05fr_0.95fr] lg:gap-16">
          <Reveal className="-mt-20 sm:-mt-32 lg:-mt-40">
            <img
              src="/images/scenes/under-tree-960.webp"
              srcSet="/images/scenes/under-tree-640.webp 640w, /images/scenes/under-tree-960.webp 960w"
              sizes="(min-width: 1240px) 600px, (min-width: 1024px) 50vw, 92vw"
              alt="Wrapped presents and candles beneath a lit Christmas tree"
              width={960}
              height={686}
              className="w-full rounded-[2rem] border-[6px] border-white shadow-lift"
            />
          </Reveal>
          <Reveal delay={80}>
            <h2 id="story-title" className="serif-display text-3xl leading-tight text-cranberry sm:text-4xl">
              One order, two good deeds
            </h2>
            <div className="mt-4 space-y-4 text-lg leading-relaxed text-charcoal/80">
              <p>
                When you shop here, you make a friend’s day. You also contribute to a greater cause.
              </p>
              <p>
                Every order supports the Humanitarian Club’s Christmas fundraising, and all profits go
                toward helping people in need.
              </p>
            </div>
          </Reveal>
        </div>
      </section>

      <section aria-labelledby="journey-title" className="border-y border-champagne/40 bg-white py-14 sm:py-20">
        <div className="site-container">
          <Reveal>
            <h2 id="journey-title" className="serif-display text-center text-3xl text-forest-deep sm:text-4xl">
              Where your gift goes
            </h2>
          </Reveal>
          <ol className="relative mx-auto mt-10 max-w-3xl">
            {JOURNEY.map((step, i) => (
              <Reveal as="li" key={step.title} delay={i * 90} className="relative flex gap-5 pb-10 last:pb-0 sm:gap-8">
                {i < JOURNEY.length - 1 && (
                  <span aria-hidden className="candy-stripe absolute bottom-0 left-[1.55rem] top-14 w-1.5 sm:left-[2.2rem] sm:top-[4.75rem]" />
                )}
                <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full border-4 border-white bg-cranberry text-white shadow-soft sm:h-[4.75rem] sm:w-[4.75rem]">
                  <step.icon className="h-6 w-6 sm:h-8 sm:w-8" aria-hidden />
                </span>
                <div className="pt-1 sm:pt-3">
                  <h3 className="font-serif text-2xl text-forest-deep">{step.title}</h3>
                  <p className="mt-1 text-lg text-charcoal/80">{step.body}</p>
                </div>
              </Reveal>
            ))}
          </ol>
        </div>
      </section>

      <section aria-labelledby="who-title" className="pt-14 sm:pt-20">
        <div className="site-container">
          <Reveal className="mx-auto max-w-2xl text-center">
            <HeartHandshake className="mx-auto h-12 w-12 text-cranberry" strokeWidth={1.5} aria-hidden />
            <h2 id="who-title" className="serif-display mt-4 text-3xl text-forest-deep sm:text-4xl">
              By students, for students
            </h2>
            <p className="mt-4 text-lg leading-relaxed text-charcoal/80">
              The Technology Club organises Secret Santa in collaboration with the Humanitarian Club, for
              the Yeneta Academy community.
            </p>
          </Reveal>

          <Ambient className="night on-dark relative mt-14 grid items-center overflow-hidden rounded-[2rem] text-ivory md:grid-cols-[1.1fr_0.9fr]">
            <Snowfall count={9} />
            <div className="relative p-7 text-center sm:p-12 md:text-left">
              <h2 className="serif-display text-3xl leading-tight text-white sm:text-4xl">
                Ready to be somebody’s Santa?
              </h2>
              <p className="mt-3 text-lg text-ivory/90">It takes a few minutes, and nobody will know it was you.</p>
              <ButtonLink href="/#gifts" variant="festive" size="lg" className="mt-6">
                <Gift className="h-5 w-5" aria-hidden /> Choose a gift
              </ButtonLink>
            </div>
            <img
              src="/images/scenes/gifts-640.webp"
              alt=""
              width={640}
              height={512}
              loading="lazy"
              className="relative mx-auto w-full max-w-md px-6 pb-6 md:p-6"
            />
          </Ambient>
        </div>
      </section>
    </>
  );
}
