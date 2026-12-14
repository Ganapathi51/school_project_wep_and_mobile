import { useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { ChevronDown, ChevronUp, Quote, Sparkles } from 'lucide-react'
import { images } from '../../data/school'
import { correspondentParagraphs } from '../../data/home'
import { Reveal } from '../ui/reveal'

export function Welcome() {
  const [expanded, setExpanded] = useState(false)
  const previewParagraphs = correspondentParagraphs.slice(0, 3)
  const remainingParagraphs = correspondentParagraphs.slice(3)

  return (
    <section id="welcome" className="section-space relative overflow-hidden">
      <div className="container-site grid gap-12 lg:grid-cols-[1.15fr_0.85fr] lg:gap-16">
        <Reveal>
          <p className="eyebrow">
            <span className="h-px w-7 bg-gold" aria-hidden="true" />
            WELCOME TO JH SCHOOL
          </p>

          <h2 className="mt-4 font-display text-[2.4rem] font-semibold leading-[1.02] tracking-[-0.01em] text-forest sm:text-5xl">
            JAWAMIUL HIKAM &mdash;&gt; CENTER OF KNOWLEDGE
          </h2>

          <div className="mt-7 relative rounded-2xl border-l-4 border-gold bg-gold-50/50 p-5 shadow-sm">
            <Quote className="absolute right-4 top-4 h-8 w-8 text-gold/20" />
            <p className="font-display text-xl italic leading-8 text-forest sm:text-2xl sm:leading-9">
              &ldquo;The best gift from a father to his child is Education and
              Upbringing.&rdquo;
            </p>
            <p className="mt-2 text-xs font-semibold uppercase tracking-wider text-emerald">
              &mdash; Jami&apos; at-Tirmidhi
            </p>
          </div>

          <div className="mt-9 rounded-3xl border border-forest/10 bg-white p-6 shadow-card transition-all duration-300 hover:shadow-lift sm:p-8">
            <div className="flex items-center justify-between">
              <p className="text-[10px] font-semibold uppercase tracking-[0.22em] text-emerald">
                CORRESPONDENT MESSAGE
              </p>
              <span className="inline-flex items-center gap-1 text-[11px] font-medium text-gold-600">
                <Sparkles className="h-3 w-3" />
                From the Desk of Correspondent
              </span>
            </div>

            <p className="mt-3 font-display text-2xl font-medium leading-tight text-forest">
              Dear Parents &amp; My Beloved Students,
            </p>
            <p className="mt-1.5 text-[13px] font-medium text-emerald">
              Assalamu Alaikum wa rahmathullahi wa barakaathuhu!
            </p>

            <div className="mt-5 space-y-4 text-[13.5px] leading-7 text-muted">
              {previewParagraphs.map((paragraph, index) => (
                <p key={index}>{paragraph}</p>
              ))}

              <AnimatePresence>
                {expanded && (
                  <motion.div
                    initial={{ opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: 'auto' }}
                    exit={{ opacity: 0, height: 0 }}
                    transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
                    className="space-y-4 overflow-hidden pt-2"
                  >
                    {remainingParagraphs.map((paragraph, index) => (
                      <p key={index}>{paragraph}</p>
                    ))}
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            <div className="mt-6 flex flex-wrap items-center justify-between gap-4 border-t border-forest/10 pt-5">
              <div>
                <p className="text-[12px] text-muted">With Salam,</p>
                <p className="mt-0.5 font-display text-lg font-semibold text-forest">
                  Moulavi A. Inayathullah Rafeeqi Fayyazi M.B.A
                </p>
                <p className="text-[11px] font-medium text-emerald">
                  Correspondent &amp; Administrator
                </p>
              </div>

              <button
                type="button"
                onClick={() => setExpanded(!expanded)}
                className="inline-flex items-center gap-1.5 rounded-full border border-forest/15 bg-cream px-4 py-2 text-xs font-semibold text-forest transition-all hover:border-gold hover:bg-gold-50 hover:text-gold-700"
              >
                {expanded ? (
                  <>
                    Show Less <ChevronUp className="h-3.5 w-3.5" />
                  </>
                ) : (
                  <>
                    Read Full Message <ChevronDown className="h-3.5 w-3.5" />
                  </>
                )}
              </button>
            </div>
          </div>
        </Reveal>

        <Reveal delay={0.12} className="lg:sticky lg:top-28 lg:self-start">
          <div className="relative mx-auto max-w-md lg:max-w-none">
            <div
              className="absolute -inset-3 rounded-[2rem] border border-gold/30"
              aria-hidden="true"
            />
            <div
              className="absolute -bottom-4 -right-4 h-24 w-24 rounded-br-[1.8rem] border-b-2 border-r-2 border-gold/50"
              aria-hidden="true"
            />
            <img
              src={images.welcome}
              alt="JH School Campus"
              className="relative aspect-[4/3] w-full rounded-[1.6rem] object-cover shadow-lift transition-transform duration-700 hover:scale-[1.02] lg:aspect-[4/5]"
              loading="lazy"
            />

            {/* Floating Info Badges on Image */}
            <div className="absolute top-4 right-4 rounded-xl border border-white/20 bg-forest/85 px-4 py-2 backdrop-blur-md shadow-lg">
              <p className="text-[9px] font-semibold uppercase tracking-[0.2em] text-gold-200">
                EST. 2004
              </p>
              <p className="text-xs font-semibold text-cream">20+ Years of Trust</p>
            </div>

            <div className="absolute bottom-4 left-4 rounded-xl border border-white/20 bg-forest/90 px-4 py-2.5 backdrop-blur-md shadow-lg">
              <p className="text-[9px] font-semibold uppercase tracking-[0.2em] text-gold-200">
                JH School
              </p>
              <p className="text-xs font-medium text-cream/90">
                Lalpet &amp; Kattumannarkoil
              </p>
            </div>
          </div>
        </Reveal>
      </div>
    </section>
  )
}
