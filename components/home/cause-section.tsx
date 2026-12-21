import { Gift, HeartHandshake, Sparkles } from "lucide-react";

const POINTS = [
  {
    icon: Gift,
    title: "Gifts made simple",
    body: "No more wondering what to buy or where to find it. Browse, choose and order a thoughtful gift in minutes.",
  },
  {
    icon: HeartHandshake,
    title: "A cause that matters",
    body: "Every order supports the Humanitarian Club's Christmas fundraising — all profits go toward helping people in need.",
  },
  {
    icon: Sparkles,
    title: "By students, for students",
    body: "Organised by the Technology Club in collaboration with the Humanitarian Club, made for the Yeneta Academy community.",
  },
];

export function CauseSection() {
  return (
    <section id="cause" className="scroll-mt-24 py-24">
      <div className="site-container">
        <div className="overflow-hidden rounded-3xl bg-forest text-ivory">
          <div className="grid gap-10 p-8 sm:p-12 lg:grid-cols-[0.9fr_1.1fr] lg:p-16">
            <div>
              <p className="text-[0.72rem] font-medium uppercase tracking-widest2 text-champagne">
                Our Cause
              </p>
              <h2 className="mt-4 font-serif text-3xl font-light leading-tight sm:text-4xl">
                A little gift goes a long way
              </h2>
              <p className="mt-5 max-w-md text-ivory/70">
                Secret Santa is a Christmas initiative that turns gift-giving
                within our school into something bigger. When you shop here, you
                make a friend&apos;s day — and contribute to a greater cause.
              </p>
            </div>

            <div className="grid gap-5 sm:grid-cols-3">
              {POINTS.map((point) => (
                <div
                  key={point.title}
                  className="rounded-2xl bg-ivory/5 p-5 ring-1 ring-ivory/10"
                >
                  <span className="flex h-11 w-11 items-center justify-center rounded-full bg-champagne/15 text-champagne">
                    <point.icon className="h-5 w-5" aria-hidden />
                  </span>
                  <h3 className="mt-4 font-serif text-lg font-light">
                    {point.title}
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-ivory/65">
                    {point.body}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
