import { Link } from 'react-router-dom'
import { ArrowRight, Phone } from 'lucide-react'
import { philosophyText, whyChooseItems } from '../../data/home'
import { school } from '../../data/school'
import { buttonVariants } from '../ui/button'
import { Reveal, Stagger, StaggerItem } from '../ui/reveal'

export function WhyChoose() {
  const [philosophyLabel, ...philosophyBody] = philosophyText

  return (
    <section className="section-space bg-white">
      <div className="container-site">
        <Reveal className="mx-auto max-w-3xl text-center">
          <p className="eyebrow justify-center">
            <span className="h-px w-7 bg-gold" aria-hidden="true" />
            {philosophyLabel}
          </p>

          <h2 className="mt-4 font-display text-[2.4rem] font-semibold leading-[1.02] tracking-[-0.01em] text-forest sm:text-5xl">
            WHY CHOOSE US
          </h2>

          <div className="mt-5 space-y-3 text-[14px] leading-7 text-muted sm:text-[15px]">
            {philosophyBody.map((paragraph, index) => (
              <p key={index}>{paragraph}</p>
            ))}
          </div>
        </Reveal>

        <Stagger className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {whyChooseItems.map(({ title, description, icon: Icon }) => (
            <StaggerItem key={title} className="h-full">
              <div className="group relative flex h-full flex-col justify-between rounded-2xl border border-forest/10 bg-cream p-6 transition-all duration-300 hover:-translate-y-2 hover:border-gold/50 hover:bg-white hover:shadow-lift">
                <div>
                  <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-white text-emerald shadow-card transition-all duration-300 group-hover:scale-110 group-hover:bg-forest group-hover:text-gold-200">
                    <Icon className="h-5 w-5" aria-hidden="true" />
                  </div>
                  <h3 className="mt-4 font-display text-xl font-semibold leading-tight text-forest transition-colors group-hover:text-emerald-700">
                    {title}
                  </h3>
                  <p className="mt-2.5 text-[13px] leading-6 text-muted">
                    {description}
                  </p>
                </div>
                <div className="mt-5 flex items-center gap-1.5 text-xs font-semibold text-emerald transition-all duration-200 group-hover:text-gold">
                  <span>Learn more</span>
                  <span className="transition-transform duration-200 group-hover:translate-x-1">&rarr;</span>
                </div>
              </div>
            </StaggerItem>
          ))}
        </Stagger>

        <Reveal className="mt-14">
          <div className="relative overflow-hidden rounded-3xl bg-forest p-8 shadow-lift transition-all duration-300 hover:shadow-2xl sm:p-10">
            <div
              className="pointer-events-none absolute -right-16 -top-16 h-56 w-56 animate-float-slow rounded-full border border-gold/20"
              aria-hidden="true"
            />
            <div
              className="pointer-events-none absolute -bottom-24 right-24 h-48 w-48 rounded-full bg-emerald-500/15 blur-2xl"
              aria-hidden="true"
            />

            <div className="relative flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
              <div>
                <span className="inline-flex items-center gap-2 rounded-full bg-gold/15 px-3 py-1 text-[11px] font-semibold uppercase tracking-wider text-gold-200">
                  <span className="h-1.5 w-1.5 rounded-full bg-gold" />
                  Simple &amp; Fast Process
                </span>
                <h3 className="mt-3 font-display text-3xl font-semibold leading-tight text-cream sm:text-4xl">
                  Ready to enroll your child at JH School?
                </h3>
                <p className="mt-1.5 text-sm text-cream/75 max-w-xl">
                  Take the first step towards quality education grounded in Islamic values and academic excellence.
                </p>
                <a
                  href={school.phoneHref}
                  className="mt-4 inline-flex items-center gap-2 text-[14px] text-cream/80 transition-colors hover:text-gold-200"
                >
                  <span className="flex h-8 w-8 items-center justify-center rounded-full border border-gold/40 text-gold">
                    <Phone className="h-3.5 w-3.5" aria-hidden="true" />
                  </span>
                  <span>Direct Admissions Helpline: <strong>{school.phoneDisplay}</strong></span>
                </a>
              </div>

              <div className="flex shrink-0">
                <Link
                  to="/admission"
                  className={buttonVariants({
                    variant: 'gold',
                    size: 'lg',
                    className:
                      'group shadow-[0_10px_25px_-5px_rgba(201,163,74,0.4)] transition-all duration-300 hover:scale-105',
                  })}
                >
                  Apply Online Now
                  <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" aria-hidden="true" />
                </Link>
              </div>
            </div>
          </div>
        </Reveal>
      </div>
    </section>
  )
}
