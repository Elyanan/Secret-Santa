import { Reveal } from "@/components/festive/motion";

const STEPS = [
  { title: "Choose the gift", body: "Add one gift or several. Wrapping and a Christmas message are up to you." },
  { title: "Pay your way", body: "Transfer by Telebirr or CBE, then upload a picture of your receipt. No account needed." },
  { title: "Stay a secret", body: "We hand-deliver it at school once your payment is verified. Your name is never shared." },
];

export function HowItWorks() {
  return (
    <section aria-labelledby="how-title" className="border-y border-champagne/40 bg-white py-14 sm:py-20">
      <div className="site-container">
        <Reveal>
          <h2 id="how-title" className="serif-display text-center text-3xl text-forest-deep sm:text-4xl">
            How the secret gets delivered
          </h2>
        </Reveal>
        <ol className="relative mt-10 grid gap-8 md:grid-cols-3 md:gap-6">
          <li aria-hidden className="candy-stripe absolute left-[16%] right-[16%] top-7 hidden h-1.5 rounded-full md:block" />
          {STEPS.map((s, i) => (
            <Reveal as="li" key={s.title} delay={i * 110} className="relative flex gap-4 md:flex-col md:items-center md:text-center">
              <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full border-4 border-white bg-forest font-serif text-2xl text-champagne-light shadow-soft">
                {i + 1}
              </span>
              <div>
                <h3 className="font-serif text-2xl text-cranberry">{s.title}</h3>
                <p className="mt-1 max-w-xs text-charcoal/80">{s.body}</p>
              </div>
            </Reveal>
          ))}
        </ol>
      </div>
    </section>
  );
}
