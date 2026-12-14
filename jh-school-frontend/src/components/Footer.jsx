import { Link } from 'react-router-dom'
import {
  ArrowUp,
  Facebook,
  Instagram,
  Mail,
  MapPin,
  Phone,
  Printer,
  Youtube,
} from 'lucide-react'
import { footerQuickLinks } from '../data/home'
import { images, school } from '../data/school'

const socialIcons = {
  Facebook,
  YouTube: Youtube,
  Instagram,
}

export function Footer() {
  return (
    <footer className="relative overflow-hidden bg-forest text-cream">
      <div
        className="h-px w-full bg-gradient-to-r from-transparent via-gold/60 to-transparent"
        aria-hidden="true"
      />
      <div
        className="pointer-events-none absolute -right-32 -top-32 h-96 w-96 rounded-full border border-gold/10"
        aria-hidden="true"
      />
      <div
        className="pointer-events-none absolute -bottom-40 left-1/4 h-80 w-80 rounded-full bg-emerald-500/10 blur-3xl"
        aria-hidden="true"
      />

      <div className="container-site relative py-14 lg:py-16">
        <div className="grid gap-10 md:grid-cols-2 lg:grid-cols-[1.3fr_1fr_0.8fr]">
          <div>
            <Link
              to="/"
              aria-label={`${school.fullName} — home`}
              className="inline-flex rounded-xl bg-white px-3 py-2"
            >
              <img
                src={images.logo}
                alt={`${school.fullName} logo`}
                className="h-9 w-auto object-contain"
                width="195"
                height="44"
                loading="lazy"
              />
            </Link>

            <div className="mt-5 max-w-xs">
              <label htmlFor="school-select" className="sr-only">
                Select school
              </label>
              <select
                id="school-select"
                className="w-full rounded-xl border border-white/15 bg-white/5 px-4 py-2.5 text-[12px] font-medium text-cream/80 focus:border-gold focus:outline-none"
                defaultValue="JH SCHOOL"
                aria-label="Select school"
              >
                <option value="JH SCHOOL" className="text-ink">
                  JH SCHOOL
                </option>
              </select>
            </div>

            <p className="mt-5 max-w-sm text-[13px] leading-6 text-cream/60">
              The best gift from a father to his child is Education and Upbringing
              – Tirmidhi
            </p>

            <div className="mt-6 flex items-center gap-2.5">
              {school.socials.map((social) => {
                const Icon = socialIcons[social.label]
                if (!Icon) return null
                return (
                  <a
                    key={social.label}
                    href={social.href}
                    target="_blank"
                    rel="noreferrer"
                    aria-label={`${school.name} on ${social.label}`}
                    className="flex h-9 w-9 items-center justify-center rounded-full border border-white/15 text-cream/70 transition-colors hover:border-gold/60 hover:text-gold-200"
                  >
                    <Icon className="h-4 w-4" aria-hidden="true" />
                  </a>
                )
              })}
            </div>
          </div>

          <div>
            <h3 className="text-[10px] font-semibold uppercase tracking-[0.22em] text-gold-200">
              Address
            </h3>
            <ul className="mt-4 space-y-3 text-[13px] text-cream/65">
              <li className="flex items-start gap-2.5">
                <MapPin
                  className="mt-0.5 h-4 w-4 shrink-0 text-gold/70"
                  aria-hidden="true"
                />
                <span className="leading-6">{school.addressFooter}</span>
              </li>
              <li>
                <a
                  href={school.phoneHref}
                  className="flex items-center gap-2.5 transition-colors hover:text-gold-200"
                >
                  <Phone className="h-4 w-4 shrink-0 text-gold/70" aria-hidden="true" />
                  {school.phone}
                </a>
              </li>
              <li className="flex items-center gap-2.5">
                <Printer
                  className="h-4 w-4 shrink-0 text-gold/70"
                  aria-hidden="true"
                />
                -
              </li>
              <li>
                <a
                  href={school.emailHref}
                  className="flex items-center gap-2.5 break-all transition-colors hover:text-gold-200"
                >
                  <Mail className="h-4 w-4 shrink-0 text-gold/70" aria-hidden="true" />
                  {school.email}
                </a>
              </li>
            </ul>
          </div>

          <div>
            <h3 className="text-[10px] font-semibold uppercase tracking-[0.22em] text-gold-200">
              Quick Links
            </h3>
            <ul className="mt-4 space-y-2.5">
              {footerQuickLinks.map((link) => (
                <li key={link.label}>
                  <Link
                    to={link.to}
                    className="text-[13px] text-cream/65 transition-colors hover:text-gold-200"
                  >
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </div>

        <div className="mt-12 flex flex-col gap-4 border-t border-white/10 pt-6 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-[11px] text-cream/45">
            Copyright © 2024 <span className="text-cream/70">The JH School</span>.
            All Rights Reserved.
          </p>
          <button
            type="button"
            onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
            aria-label="Back to top"
            className="flex h-8 w-8 items-center justify-center rounded-full border border-white/15 text-cream/60 transition-colors hover:border-gold/60 hover:text-gold-200"
          >
            <ArrowUp className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        </div>
      </div>
    </footer>
  )
}
