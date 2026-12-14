import { Award, CheckCircle, HeartHandshake, Sparkles, Users } from 'lucide-react'
import { images } from '../../data/school'
import { teacherBullets, teachers } from '../../data/home'
import { Reveal } from '../ui/reveal'

export function Teachers() {
  return (
    <section className="relative overflow-hidden bg-forest">
      <img
        src={images.teachersBackground}
        alt=""
        className="absolute inset-0 h-full w-full object-cover opacity-25"
        loading="lazy"
        aria-hidden="true"
      />
      <div
        className="absolute inset-0 bg-gradient-to-r from-forest via-forest/92 to-forest/70"
        aria-hidden="true"
      />
      <div
        className="pointer-events-none absolute -left-24 bottom-0 h-72 w-72 rounded-full border border-gold/10"
        aria-hidden="true"
      />

      <div className="container-site relative section-space grid gap-12 lg:grid-cols-[1.1fr_0.9fr] lg:items-center lg:gap-16">
        <Reveal>
          <p className="eyebrow eyebrow-light">
            <span className="h-px w-7 bg-gold" aria-hidden="true" />
            TEACHING STAFF
          </p>

          <h2 className="mt-4 font-display text-[2.4rem] font-semibold leading-[1.02] tracking-[-0.01em] text-cream sm:text-5xl">
            Experienced &amp; Dedicated Faculty
          </h2>

          <ul className="mt-7 space-y-3.5">
            {teacherBullets.map((bullet) => (
              <li
                key={bullet}
                className="group flex items-start gap-3 text-[13.5px] leading-6 text-cream/75 transition-colors hover:text-cream"
              >
                <span
                  className="mt-[7px] flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-gold/20 text-gold"
                  aria-hidden="true"
                >
                  <span className="h-1.5 w-1.5 rounded-full bg-gold transition-transform group-hover:scale-125" />
                </span>
                <span>{bullet}</span>
              </li>
            ))}
          </ul>

          <div className="mt-8 grid grid-cols-2 gap-4 border-t border-white/10 pt-6">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gold/15 text-gold-200">
                <Users className="h-5 w-5" />
              </div>
              <div>
                <p className="text-sm font-bold text-cream">1 : 25</p>
                <p className="text-[11px] text-cream/60">Teacher-Student Ratio</p>
              </div>
            </div>

            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gold/15 text-gold-200">
                <HeartHandshake className="h-5 w-5" />
              </div>
              <div>
                <p className="text-sm font-bold text-cream">100% Care</p>
                <p className="text-[11px] text-cream/60">Slow Learner Support</p>
              </div>
            </div>
          </div>
        </Reveal>

        <Reveal delay={0.12}>
          <div className="mx-auto max-w-sm">
            {teachers.map((teacher) => (
              <article
                key={teacher.name}
                className="group relative overflow-hidden rounded-3xl border border-white/15 bg-white/5 p-4 backdrop-blur-md transition-all duration-500 hover:border-gold/40 hover:bg-white/10 hover:shadow-lift"
              >
                <div className="relative overflow-hidden rounded-2xl bg-cream">
                  <img
                    src={images.teacherAvatar}
                    alt={teacher.name}
                    className="aspect-[4/5] w-full object-cover transition-transform duration-700 ease-out group-hover:scale-105"
                    loading="lazy"
                  />
                  <div className="absolute top-3 right-3 rounded-full bg-forest/80 px-3 py-1 backdrop-blur-sm">
                    <span className="flex items-center gap-1 text-[10px] font-semibold text-gold-200">
                      <Sparkles className="h-3 w-3" />
                      Staff Spotlight
                    </span>
                  </div>
                </div>

                <div className="px-5 py-6 text-center">
                  <h3 className="font-display text-2xl font-semibold tracking-wide text-cream transition-colors group-hover:text-gold-200">
                    {teacher.name}
                  </h3>
                  <p className="mt-1 text-[10px] font-semibold uppercase tracking-[0.22em] text-gold-200">
                    {teacher.role}
                  </p>
                  <p className="mt-2 text-xs text-cream/60">
                    Passionate educator focused on child development and Islamic moral upbringing
                  </p>
                </div>
              </article>
            ))}
          </div>
        </Reveal>
      </div>
    </section>
  )
}
