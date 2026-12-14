import { Award, Quote, ShieldCheck, Star } from 'lucide-react'
import { minorityStatement, quotes } from '../../data/home'
import { Reveal, Stagger, StaggerItem } from '../ui/reveal'

export function Minority() {
  return (
    <section className="section-space relative overflow-hidden bg-cream/50">
      <div className="container-site">
        <Reveal className="mx-auto max-w-3xl text-center">
          <div className="inline-flex items-center gap-2 rounded-full border border-success/30 bg-success-bg px-3.5 py-1 text-[11px] font-semibold uppercase tracking-[0.18em] text-success-dark">
            <ShieldCheck className="h-4 w-4" />
            <span>Govt. Certified Minority Institution</span>
          </div>

          <h2 className="mt-4 font-display text-[2.4rem] font-semibold leading-[1.02] tracking-[-0.01em] text-forest sm:text-5xl">
            Faith, Heritage &amp; Knowledge
          </h2>
          <p className="mx-auto mt-4 max-w-2xl text-[14px] leading-7 text-muted sm:text-[15px]">
            {minorityStatement}. We are committed to fostering deep-rooted ethical principles, Islamic character, and all-round scholastic brilliance.
          </p>
        </Reveal>

        <Stagger className="mt-12 grid gap-5 md:grid-cols-3">
          {quotes.map((quote, index) => (
            <StaggerItem key={index} className="h-full">
              <figure className="group relative flex h-full flex-col justify-between rounded-3xl border border-forest/10 bg-white p-7 shadow-card transition-all duration-300 hover:-translate-y-2 hover:border-gold/50 hover:shadow-lift">
                <Quote className="absolute right-6 top-6 h-10 w-10 text-gold/15 transition-transform duration-300 group-hover:scale-110 group-hover:text-gold/25" />

                <div>
                  <div className="flex gap-1 text-gold" aria-hidden="true">
                    {Array.from({ length: 5 }).map((_, starIndex) => (
                      <Star
                        key={starIndex}
                        className="h-3.5 w-3.5 fill-current transition-transform duration-200 group-hover:scale-110"
                      />
                    ))}
                  </div>

                  <blockquote className="mt-6 text-[13.5px] leading-7 text-ink/80 italic font-medium">
                    &ldquo;{quote.text}&rdquo;
                  </blockquote>
                </div>

                <figcaption className="mt-6 border-t border-forest/10 pt-4">
                  <p className="font-display text-lg font-semibold leading-tight text-forest">
                    Prophet Muhammad (Pbuh)
                  </p>
                  <p className="mt-1 text-[10px] font-semibold uppercase tracking-[0.2em] text-emerald">
                    Source: {quote.attribution}
                  </p>
                </figcaption>
              </figure>
            </StaggerItem>
          ))}
        </Stagger>
      </div>
    </section>
  )
}
