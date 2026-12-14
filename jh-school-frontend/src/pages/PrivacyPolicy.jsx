import { PageHero } from '../components/PageHero'
import { Reveal } from '../components/ui/reveal'
import { privacyIntro, privacySections } from '../data/privacy'

export function PrivacyPolicy() {
  return (
    <>
      <PageHero title="Privacy Policy" current="Privacy Policy" />

      <section className="section-space">
        <div className="container-site max-w-4xl">
          <Reveal className="rounded-3xl border border-forest/10 bg-white p-6 shadow-card sm:p-10">
            <p className="text-[14px] leading-7 text-muted sm:text-[15px]">
              {privacyIntro}
            </p>

            <div className="mt-10 space-y-9">
              {privacySections.map((section) => (
                <section key={section.title}>
                  <h2 className="font-display text-2xl font-semibold leading-tight text-forest sm:text-[1.7rem]">
                    {section.title}
                  </h2>

                  {section.intro && (
                    <p className="mt-3 text-[13.5px] leading-7 text-muted">
                      {section.intro}
                    </p>
                  )}

                  {section.paragraphs && (
                    <div className="mt-3 space-y-3 text-[13.5px] leading-7 text-muted">
                      {section.paragraphs.map((paragraph, index) => (
                        <p key={index}>{paragraph}</p>
                      ))}
                    </div>
                  )}

                  {section.list && (
                    <ul className="mt-3 space-y-2">
                      {section.list.map((entry, index) => (
                        <li
                          key={index}
                          className="flex gap-2.5 text-[13.5px] leading-7 text-muted"
                        >
                          <span
                            className="mt-[11px] h-1.5 w-1.5 shrink-0 rounded-full bg-gold"
                            aria-hidden="true"
                          />
                          {entry}
                        </li>
                      ))}
                    </ul>
                  )}

                  {section.outro && (
                    <p className="mt-3 text-[13.5px] leading-7 text-muted">
                      {section.outro}
                    </p>
                  )}
                </section>
              ))}
            </div>
          </Reveal>
        </div>
      </section>
    </>
  )
}
