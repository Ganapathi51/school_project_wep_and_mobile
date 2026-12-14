import { useState } from 'react'
import {
  BadgeCheck,
  BookOpen,
  CheckCircle2,
  GraduationCap,
  School,
} from 'lucide-react'
import {
  approvalText,
  nurserySubjects,
  primarySubjects,
  principles,
} from '../../data/home'
import { Stagger, StaggerItem } from '../ui/reveal'

const cards = [
  {
    title: 'Principles Of Our School',
    subtitle: 'Core Values & Islamic Character',
    icon: BookOpen,
    kind: 'principles',
  },
  {
    title: 'Government Approval',
    subtitle: 'Recognized Institution',
    icon: BadgeCheck,
    kind: 'approval',
  },
  {
    title: 'Nursery Level',
    subtitle: 'LKG & UKG Foundational Stage',
    icon: GraduationCap,
    kind: 'subjects',
    subjects: nurserySubjects,
  },
  {
    title: 'Primary Level',
    subtitle: 'Classes I to V Academic Curriculum',
    icon: School,
    kind: 'subjects',
    subjects: primarySubjects,
  },
]

function SubjectChips({ subjects }) {
  const [hovered, setHovered] = useState(null)

  return (
    <div className="mt-4">
      <div className="flex items-center justify-between">
        <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-emerald">
          Subjects Taught
        </p>
        <span className="text-[10px] font-medium text-muted">
          {subjects.length} subjects
        </span>
      </div>
      <ul className="mt-2.5 flex flex-wrap gap-1.5">
        {subjects.map((subject) => (
          <li
            key={subject}
            onMouseEnter={() => setHovered(subject)}
            onMouseLeave={() => setHovered(null)}
            className={`cursor-default rounded-full border px-2.5 py-1 text-[11px] font-medium transition-all duration-200 ${
              hovered === subject
                ? 'border-gold bg-gold-50 text-forest shadow-sm scale-105'
                : 'border-forest/10 bg-cream text-ink/75 hover:border-gold/50'
            }`}
          >
            {subject}
          </li>
        ))}
      </ul>
    </div>
  )
}

export function FeatureCards() {
  return (
    <section className="relative z-10 -mt-10 pb-4 sm:-mt-14">
      <div className="container-site">
        <Stagger className="grid gap-5 sm:grid-cols-2 xl:grid-cols-4">
          {cards.map(({ title, subtitle, icon: Icon, kind, subjects }, index) => (
            <StaggerItem key={title} className="h-full">
              <article className="group relative flex h-full flex-col justify-between overflow-hidden rounded-2xl border border-forest/10 bg-white p-6 shadow-card transition-all duration-300 hover:-translate-y-2 hover:border-gold/50 hover:shadow-lift">
                <div
                  className="absolute left-0 right-0 top-0 h-1 bg-gradient-to-r from-emerald-600 via-gold to-emerald-600 opacity-0 transition-opacity duration-300 group-hover:opacity-100"
                  aria-hidden="true"
                />

                <div>
                  <div className="flex items-center justify-between">
                    <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-emerald-50 text-emerald shadow-sm transition-all duration-300 group-hover:scale-110 group-hover:bg-forest group-hover:text-gold-200">
                      <Icon className="h-5 w-5" aria-hidden="true" />
                    </div>
                    <span className="text-[10px] font-bold uppercase tracking-wider text-muted/60 transition-colors group-hover:text-gold">
                      0{index + 1}
                    </span>
                  </div>

                  <h2 className="mt-4 font-display text-lg font-bold leading-snug tracking-normal text-forest transition-colors group-hover:text-emerald-700">
                    {title}
                  </h2>
                  <p className="text-[11px] font-medium text-emerald/80">
                    {subtitle}
                  </p>

                  {kind === 'principles' && (
                    <ul className="mt-3.5 space-y-1.5 text-[12px] leading-5 text-muted">
                      {principles.map((principle) => (
                        <li
                          key={principle}
                          className="flex items-start gap-2 transition-transform duration-200 hover:translate-x-1"
                        >
                          <span
                            className="mt-[7px] h-1.5 w-1.5 shrink-0 rounded-full bg-gold transition-transform group-hover:scale-125"
                            aria-hidden="true"
                          />
                          <span>{principle}</span>
                        </li>
                      ))}
                    </ul>
                  )}

                  {kind === 'approval' && (
                    <div className="mt-3.5 space-y-3">
                      <p className="text-[12.5px] leading-6 text-muted">
                        {approvalText}
                      </p>
                      <div className="flex items-center gap-2 rounded-xl border border-success/30 bg-success-bg/70 p-3 text-[11px] font-semibold text-success-dark">
                        <CheckCircle2 className="h-4 w-4 shrink-0 text-success-dark" />
                        <span>Registered under Govt. of Tamil Nadu</span>
                      </div>
                    </div>
                  )}

                  {kind === 'subjects' && <SubjectChips subjects={subjects} />}
                </div>

                <div className="mt-5 border-t border-forest/5 pt-3 text-right">
                  <span className="inline-flex items-center gap-1 text-[10px] font-semibold uppercase tracking-wider text-gold transition-transform duration-300 group-hover:translate-x-1">
                    Explore Details &rarr;
                  </span>
                </div>
              </article>
            </StaggerItem>
          ))}
        </Stagger>
      </div>
    </section>
  )
}
