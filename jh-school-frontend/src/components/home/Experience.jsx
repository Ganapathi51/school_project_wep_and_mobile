import { useState } from 'react'
import { Award, CalendarCheck, CheckCircle2 } from 'lucide-react'
import { images } from '../../data/school'
import { counters, experienceBullets } from '../../data/home'
import { CountUp } from '../ui/CountUp'
import { Reveal } from '../ui/reveal'

const milestones = [
  { year: '2004', text: 'School Established' },
  { year: '2005', text: 'TN Govt Approval' },
  { year: '2015', text: 'Audio-Visual & Abacus Labs' },
  { year: 'Today', text: '2,180+ Alumni Strong' },
]

export function Experience() {
  const [bgError, setBgError] = useState(false)

  return (
    <section className="relative overflow-hidden bg-forest">
      {!bgError && (
        <img
          src={images.countersBackground}
          alt=""
          className="absolute inset-0 h-full w-full object-cover opacity-20"
          loading="eager"
          decoding="async"
          onError={() => setBgError(true)}
          aria-hidden="true"
        />
      )}
      <div
        className="absolute inset-0 bg-gradient-to-r from-forest via-forest/90 to-forest/75"
        aria-hidden="true"
      />
      <div
        className="pointer-events-none absolute -right-32 top-1/2 h-96 w-96 -translate-y-1/2 rounded-full border border-gold/10"
        aria-hidden="true"
      />

      <div className="container-site relative section-space">
        <div className="grid gap-12 lg:grid-cols-[1.1fr_0.9fr] lg:items-center lg:gap-16">
          <Reveal>
            <p className="eyebrow eyebrow-light">
              <span className="h-px w-7 bg-gold" aria-hidden="true" />
              PROVEN TRACK RECORD
            </p>

            <h2 className="mt-4 font-display text-[2.4rem] font-semibold leading-[1.02] tracking-[-0.01em] text-cream sm:text-5xl">
              20 Years of Educational Mastery &amp; Care
            </h2>

            <ul className="mt-7 grid gap-3 sm:grid-cols-2">
              {experienceBullets.map((bullet) => (
                <li
                  key={bullet}
                  className="flex items-start gap-2.5 rounded-xl border border-white/5 bg-white/[0.03] p-3 text-[12.5px] leading-5 text-cream/75 transition-colors hover:border-gold/30 hover:bg-white/[0.07] hover:text-cream"
                >
                  <CheckCircle2
                    className="mt-0.5 h-4 w-4 shrink-0 text-gold"
                    aria-hidden="true"
                  />
                  <span>{bullet}</span>
                </li>
              ))}
            </ul>

            {/* Timeline Pills */}
            <div className="mt-8 pt-6 border-t border-white/10">
              <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-gold-200">
                School Milestones
              </p>
              <div className="mt-3 flex flex-wrap gap-2">
                {milestones.map((m) => (
                  <span
                    key={m.year}
                    className="inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-white/5 px-3 py-1 text-xs text-cream/80"
                  >
                    <span className="font-semibold text-gold">{m.year}</span>
                    <span className="text-white/40">&bull;</span>
                    <span>{m.text}</span>
                  </span>
                ))}
              </div>
            </div>
          </Reveal>

          <Reveal delay={0.12}>
            <div className="grid grid-cols-2 gap-4">
              {counters.map(({ value, label, icon: Icon }) => (
                <div
                  key={label}
                  className="group relative overflow-hidden rounded-2xl border border-white/10 bg-white/5 p-6 text-center backdrop-blur-md transition-all duration-300 hover:-translate-y-1 hover:border-gold/40 hover:bg-white/10 hover:shadow-lift"
                >
                  <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-gold/10 text-gold transition-transform duration-300 group-hover:scale-110 group-hover:bg-gold/20">
                    <Icon className="h-6 w-6" aria-hidden="true" />
                  </div>
                  <p className="mt-4 font-display text-4xl font-semibold leading-none text-cream transition-colors group-hover:text-gold-200 sm:text-5xl">
                    <CountUp value={value} />
                    <span className="text-gold">+</span>
                  </p>
                  <p className="mt-2 text-[11px] font-semibold uppercase tracking-[0.18em] text-cream/70">
                    {label}
                  </p>
                </div>
              ))}
            </div>
          </Reveal>
        </div>
      </div>
    </section>
  )
}
