import { Link } from 'react-router-dom'
import { motion, useReducedMotion } from 'framer-motion'
import {
  ArrowRight,
  Award,
  BookOpen,
  GraduationCap,
  PlayCircle,
  Sparkles,
} from 'lucide-react'
import { buttonVariants } from '../ui/button'
import { images, school } from '../../data/school'

const ease = [0.22, 1, 0.36, 1]

export function Hero() {
  const reduceMotion = useReducedMotion()

  const fade = (delay) => ({
    initial: reduceMotion ? false : { opacity: 0, y: 22 },
    animate: reduceMotion ? undefined : { opacity: 1, y: 0 },
    transition: { duration: 0.7, delay, ease },
  })

  return (
    <section className="relative isolate overflow-hidden bg-forest">
      <div className="absolute inset-0" aria-hidden="true">
        <img
          src={images.hero}
          alt=""
          className="h-full w-full object-cover object-center transition-transform duration-1000 ease-out hover:scale-105"
        />
        <div className="absolute inset-0 bg-gradient-to-r from-forest/95 via-forest/85 to-forest/40" />
        <div className="absolute inset-0 bg-gradient-to-t from-forest/90 via-forest/20 to-forest/30" />
      </div>

      {/* Floating decorative ambient shapes */}
      <div
        className="pointer-events-none absolute -right-20 top-10 h-72 w-72 animate-float-slow rounded-full border border-gold/20 sm:h-96 sm:w-96"
        aria-hidden="true"
      />
      <div
        className="pointer-events-none absolute right-10 top-28 h-40 w-40 animate-float rounded-full border border-gold/15 sm:h-56 sm:w-56"
        aria-hidden="true"
      />
      <div
        className="pointer-events-none absolute -bottom-10 left-1/3 h-64 w-64 rounded-full bg-emerald-500/10 blur-3xl"
        aria-hidden="true"
      />

      <div className="container-site relative flex min-h-[580px] items-center py-20 sm:min-h-[640px] lg:min-h-[700px]">
        <div className="grid w-full items-center gap-12 lg:grid-cols-[1.2fr_0.8fr]">
          <div className="max-w-3xl">
            {/* Admissions Banner Badge */}
            <motion.div {...fade(0)} className="mb-4 inline-flex items-center">
              <Link
                to="/admission"
                className="group inline-flex items-center gap-2 rounded-full border border-gold/40 bg-gold/10 px-3.5 py-1.5 text-[11px] font-semibold uppercase tracking-[0.18em] text-gold-200 backdrop-blur-md transition-all duration-300 hover:border-gold hover:bg-gold/20 hover:text-cream"
              >
                <span className="relative flex h-2 w-2">
                  <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-gold opacity-75" />
                  <span className="relative inline-flex h-2 w-2 rounded-full bg-gold" />
                </span>
                <span>Admissions Open 2026–2027</span>
                <Sparkles className="h-3 w-3 text-gold transition-transform group-hover:rotate-12" />
              </Link>
            </motion.div>

            <motion.p
              {...fade(0.04)}
              className="eyebrow eyebrow-light flex items-center"
            >
              <span className="h-px w-7 bg-gold" aria-hidden="true" />
              JAWAMIUL HIKAM &mdash;&gt; CENTER OF KNOWLEDGE
            </motion.p>

            <motion.h1
              {...fade(0.1)}
              className="mt-4 font-display text-[3.1rem] font-semibold leading-[0.98] tracking-[-0.02em] text-cream sm:text-6xl lg:text-[5.2rem]"
            >
              Welcome To{' '}
              <span className="italic text-gold-200">JH School</span>
            </motion.h1>

            <motion.p
              {...fade(0.18)}
              className="mt-6 max-w-xl border-l-2 border-gold/70 pl-5 font-display text-xl italic leading-8 text-cream/85 sm:text-2xl sm:leading-9"
            >
              The most complete gift of Allah is &ldquo;Life based on knowledge&rdquo;. Ali
              ibnu Abithalib (RA)
            </motion.p>

            <motion.div
              {...fade(0.26)}
              className="mt-9 flex flex-col gap-3.5 sm:flex-row sm:items-center"
            >
              <Link
                to="/admission"
                className={buttonVariants({
                  variant: 'gold',
                  size: 'lg',
                  className:
                    'group shadow-[0_10px_25px_-5px_rgba(201,163,74,0.4)] transition-all duration-300 hover:scale-[1.02] hover:shadow-[0_15px_30px_-5px_rgba(201,163,74,0.6)]',
                })}
              >
                Apply for Admission
                <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" aria-hidden="true" />
              </Link>
              <a
                href={school.youtubeUrl}
                target="_blank"
                rel="noreferrer"
                className={buttonVariants({
                  variant: 'outlineLight',
                  size: 'lg',
                  className: 'hover:border-gold/60',
                })}
              >
                <PlayCircle className="h-4 w-4 text-gold-200" aria-hidden="true" />
                View Services
              </a>
            </motion.div>
          </div>

          {/* Floating Highlight Feature Cards on Hero */}
          <motion.div
            {...fade(0.32)}
            className="hidden lg:flex flex-col gap-3.5 self-center"
          >
            <div className="rounded-2xl border border-white/15 bg-white/10 p-5 backdrop-blur-md transition-all duration-300 hover:bg-white/15 hover:border-gold/40 hover:-translate-y-1">
              <div className="flex items-center gap-3.5">
                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-gold/20 text-gold-200">
                  <GraduationCap className="h-5 w-5" />
                </div>
                <div>
                  <h3 className="text-[13px] font-semibold uppercase tracking-[0.14em] text-gold-200">
                    20+ Years of Excellence
                  </h3>
                  <p className="mt-0.5 text-xs text-cream/70">
                    Nurturing over 2,180+ accomplished young students
                  </p>
                </div>
              </div>
            </div>

            <div className="rounded-2xl border border-white/15 bg-white/10 p-5 backdrop-blur-md transition-all duration-300 hover:bg-white/15 hover:border-gold/40 hover:-translate-y-1">
              <div className="flex items-center gap-3.5">
                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-gold/20 text-gold-200">
                  <Award className="h-5 w-5" />
                </div>
                <div>
                  <h3 className="text-[13px] font-semibold uppercase tracking-[0.14em] text-gold-200">
                    Govt. Approved (Reg. 15/2005)
                  </h3>
                  <p className="mt-0.5 text-xs text-cream/70">
                    Officially recognized Nursery &amp; Primary School
                  </p>
                </div>
              </div>
            </div>

            <div className="rounded-2xl border border-white/15 bg-white/10 p-5 backdrop-blur-md transition-all duration-300 hover:bg-white/15 hover:border-gold/40 hover:-translate-y-1">
              <div className="flex items-center gap-3.5">
                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-gold/20 text-gold-200">
                  <BookOpen className="h-5 w-5" />
                </div>
                <div>
                  <h3 className="text-[13px] font-semibold uppercase tracking-[0.14em] text-gold-200">
                    Holistic &amp; Dheeniyath Education
                  </h3>
                  <p className="mt-0.5 text-xs text-cream/70">
                    Integration of modern syllabus with core moral character
                  </p>
                </div>
              </div>
            </div>
          </motion.div>
        </div>
      </div>

      <div
        className="pointer-events-none absolute bottom-0 left-0 right-0 h-24 bg-gradient-to-t from-cream/10 to-transparent"
        aria-hidden="true"
      />
    </section>
  )
}
