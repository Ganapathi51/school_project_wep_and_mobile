import { Link } from 'react-router-dom'
import { Clock, Lock, Mail, Phone, Sparkles } from 'lucide-react'
import { school } from '../data/school'

export function AnnouncementBar() {
  return (
    <div className="border-b border-white/10 bg-forest text-[11px]">
      <div className="container-site flex flex-col gap-2 py-2 sm:flex-row sm:items-center sm:justify-between sm:gap-4">
        <div className="flex min-w-0 items-center gap-3">
          <div className="hidden lg:flex items-center gap-1.5 rounded-full bg-gold/15 px-2.5 py-0.5 font-semibold uppercase tracking-wider text-gold-200">
            <Sparkles className="h-3 w-3" />
            <span>Admissions 2026–27 Open</span>
          </div>

          <div className="flex items-center gap-2 text-cream/80">
            <Clock className="h-3.5 w-3.5 shrink-0 text-gold" aria-hidden="true" />
            <span className="truncate">
              <span className="font-medium text-cream/95">Hours: </span>
              {school.hours}
            </span>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 sm:justify-end text-cream/75">
          <a
            href={school.emailHref}
            className="flex items-center gap-1.5 transition-colors hover:text-gold-200"
            aria-label={`Email ${school.email}`}
          >
            <Mail className="h-3.5 w-3.5 text-gold" aria-hidden="true" />
            <span className="hidden md:inline">{school.email}</span>
          </a>
          <a
            href={school.phoneHref}
            className="flex items-center gap-1.5 transition-colors hover:text-gold-200"
            aria-label={`Call ${school.phoneDisplay}`}
          >
            <Phone className="h-3.5 w-3.5 text-gold" aria-hidden="true" />
            <span>{school.phoneDisplay}</span>
          </a>
          <div className="flex items-center gap-2">
            <Link
              to="/branch-admin/login"
              className="inline-flex items-center gap-1.5 rounded-full border border-gold/40 bg-gold/10 px-3 py-0.5 font-semibold text-gold-200 transition-all hover:border-gold hover:bg-gold hover:text-forest"
            >
              <Lock className="h-3 w-3" aria-hidden="true" />
              Branch Admin
            </Link>
            <Link
              to="/super-admin/login"
              className="inline-flex items-center gap-1.5 rounded-full border border-white/25 bg-white/10 px-3 py-0.5 font-semibold text-cream transition-all hover:border-gold hover:bg-gold hover:text-forest"
            >
              <Lock className="h-3 w-3" aria-hidden="true" />
              Super Admin
            </Link>
          </div>
        </div>
      </div>
    </div>
  )
}
