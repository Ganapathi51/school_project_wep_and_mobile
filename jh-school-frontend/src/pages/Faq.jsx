import { useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { ChevronDown } from 'lucide-react'
import { PageHero } from '../components/PageHero'
import { Reveal } from '../components/ui/reveal'
import { cn } from '../lib/utils'
import { faqIntro, faqItems } from '../data/faq'

function FaqAnswer({ item }) {
  return (
    <div className="space-y-4 text-[13.5px] leading-7 text-muted">
      {item.introStrong ? (
        <p>
          <strong className="font-semibold text-forest">
            {item.introStrong}
          </strong>{' '}
          {item.intro}
        </p>
      ) : (
        item.intro && <p>{item.intro}</p>
      )}

      {item.list && (
        <ul className="space-y-2">
          {item.list.map((entry, index) => (
            <li key={index} className="flex gap-2.5">
              <span
                className="mt-[9px] h-1.5 w-1.5 shrink-0 rounded-full bg-gold"
                aria-hidden="true"
              />
              {entry}
            </li>
          ))}
        </ul>
      )}

      {item.ordered && (
        <ol className="list-decimal space-y-2 pl-5 marker:font-semibold marker:text-emerald">
          {item.ordered.map((entry, index) => (
            <li key={index} className="pl-1">
              {entry}
            </li>
          ))}
        </ol>
      )}

      {item.outro && <p>{item.outro}</p>}
    </div>
  )
}

export function Faq() {
  const [openIndex, setOpenIndex] = useState(0)

  return (
    <>
      <PageHero title="FAQ" current="FAQ" />

      <section className="section-space">
        <div className="container-site max-w-4xl">
          <Reveal className="rounded-3xl border border-forest/10 bg-white p-6 shadow-card sm:p-8">
            <div className="space-y-4 text-[13.5px] leading-7 text-muted">
              {faqIntro.map((paragraph, index) => (
                <p key={index}>{paragraph}</p>
              ))}
            </div>
          </Reveal>

          <div className="mt-8 space-y-3">
            {faqItems.map((item, index) => {
              const isOpen = openIndex === index
              const panelId = `faq-panel-${index}`
              const buttonId = `faq-button-${index}`

              return (
                <Reveal key={index} delay={index * 0.03}>
                  <div
                    className={cn(
                      'overflow-hidden rounded-2xl border bg-white transition-colors duration-300',
                      isOpen
                        ? 'border-gold/50 shadow-card'
                        : 'border-forest/10 hover:border-forest/20',
                    )}
                  >
                    <h2>
                      <button
                        type="button"
                        id={buttonId}
                        onClick={() => setOpenIndex(isOpen ? -1 : index)}
                        className="flex w-full items-center justify-between gap-4 px-5 py-5 text-left sm:px-6"
                        aria-expanded={isOpen}
                        aria-controls={panelId}
                      >
                        <span className="font-display text-lg font-semibold leading-snug text-forest sm:text-xl">
                          {item.question}
                        </span>
                        <span
                          className={cn(
                            'flex h-8 w-8 shrink-0 items-center justify-center rounded-full border transition-all duration-300',
                            isOpen
                              ? 'rotate-180 border-emerald bg-emerald text-cream'
                              : 'border-forest/15 text-emerald',
                          )}
                          aria-hidden="true"
                        >
                          <ChevronDown className="h-4 w-4" />
                        </span>
                      </button>
                    </h2>

                    <AnimatePresence initial={false}>
                      {isOpen && (
                        <motion.div
                          id={panelId}
                          role="region"
                          aria-labelledby={buttonId}
                          initial={{ height: 0, opacity: 0 }}
                          animate={{ height: 'auto', opacity: 1 }}
                          exit={{ height: 0, opacity: 0 }}
                          transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
                          className="overflow-hidden"
                        >
                          <div className="border-t border-forest/10 px-5 py-5 sm:px-6">
                            <FaqAnswer item={item} />
                          </div>
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </div>
                </Reveal>
              )
            })}
          </div>
        </div>
      </section>
    </>
  )
}
