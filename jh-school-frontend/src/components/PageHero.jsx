import { Link } from 'react-router-dom'
import { ChevronRight } from 'lucide-react'

export function PageHero({ title, current, description }) {
  return (
    <section className="relative overflow-hidden bg-forest">
      <div
        className="pointer-events-none absolute inset-0 opacity-[0.05]"
        style={{
          backgroundImage:
            'radial-gradient(circle at 1px 1px, #F8FAFC 1px, transparent 0)',
          backgroundSize: '26px 26px',
        }}
        aria-hidden="true"
      />
      <div
        className="pointer-events-none absolute -right-24 -top-24 h-72 w-72 rounded-full border border-gold/15"
        aria-hidden="true"
      />
      <div
        className="pointer-events-none absolute -bottom-32 left-1/4 h-72 w-72 rounded-full bg-emerald-500/10 blur-3xl"
        aria-hidden="true"
      />

      <div className="container-site relative py-14 sm:py-20">
        <nav
          aria-label="Breadcrumb"
          className="flex flex-wrap items-center gap-2 text-[10px] font-semibold uppercase tracking-[0.18em] text-cream/55"
        >
          <Link to="/" className="transition-colors hover:text-gold-200">
            Home
          </Link>
          <ChevronRight className="h-3 w-3 text-gold/60" aria-hidden="true" />
          <span className="text-gold-200">{current ?? title}</span>
        </nav>

        <h1 className="mt-5 max-w-3xl font-display text-4xl font-semibold leading-[1.05] text-cream sm:text-5xl lg:text-6xl">
          {title}
        </h1>
        {description && (
          <p className="mt-4 max-w-2xl text-[14px] leading-7 text-cream/65 sm:text-[15px]">
            {description}
          </p>
        )}
      </div>
    </section>
  )
}
