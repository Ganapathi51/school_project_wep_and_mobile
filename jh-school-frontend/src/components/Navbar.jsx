import { useEffect, useRef, useState } from 'react'
import { Link, NavLink, useLocation } from 'react-router-dom'
import { AnimatePresence, motion } from 'framer-motion'
import { ChevronDown, Mail, Menu, Phone, X } from 'lucide-react'
import { cn } from '../lib/utils'
import { navLinks } from '../data/home'
import { images, school } from '../data/school'
import { useScrolled } from '../hooks/useScrolled'
import { buttonVariants } from './ui/button'

export function Navbar() {
  const scrolled = useScrolled(12)
  const location = useLocation()
  const [mobileOpen, setMobileOpen] = useState(false)
  const [pagesOpen, setPagesOpen] = useState(false)
  const [mobilePagesOpen, setMobilePagesOpen] = useState(false)
  const dropdownRef = useRef(null)

  const isActive = (to) => location.pathname === to
  const pagesActive = location.pathname === '/privacy-policy'

  useEffect(() => {
    setMobileOpen(false)
    setPagesOpen(false)
    setMobilePagesOpen(false)
  }, [location.pathname])

  useEffect(() => {
    if (!mobileOpen) return undefined

    const originalOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'

    const onKeyDown = (event) => {
      if (event.key === 'Escape') setMobileOpen(false)
    }

    window.addEventListener('keydown', onKeyDown)
    return () => {
      document.body.style.overflow = originalOverflow
      window.removeEventListener('keydown', onKeyDown)
    }
  }, [mobileOpen])

  useEffect(() => {
    const onResize = () => {
      if (window.innerWidth >= 1024) setMobileOpen(false)
    }
    window.addEventListener('resize', onResize)
    return () => window.removeEventListener('resize', onResize)
  }, [])

  useEffect(() => {
    if (!pagesOpen) return undefined

    const onPointerDown = (event) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
        setPagesOpen(false)
      }
    }
    const onKeyDown = (event) => {
      if (event.key === 'Escape') setPagesOpen(false)
    }

    document.addEventListener('mousedown', onPointerDown)
    window.addEventListener('keydown', onKeyDown)
    return () => {
      document.removeEventListener('mousedown', onPointerDown)
      window.removeEventListener('keydown', onKeyDown)
    }
  }, [pagesOpen])

  return (
    <header
      className={cn(
        'sticky top-0 z-50 border-b bg-white/95 backdrop-blur-md transition-all duration-300',
        scrolled
          ? 'border-forest/10 shadow-[0_16px_40px_-26px_rgba(15,58,120,0.45)]'
          : 'border-transparent',
      )}
    >
      <div className="relative">
        <nav
          className={cn(
            'container-site flex items-center justify-between gap-6 transition-all duration-300',
            scrolled ? 'h-16 lg:h-[68px]' : 'h-[70px] lg:h-20',
          )}
          aria-label="Main navigation"
        >
          <Link
            to="/"
            className="flex shrink-0 items-center rounded-md"
            aria-label={`${school.fullName} — home`}
          >
            <img
              src={images.logo}
              alt={`${school.fullName} logo`}
              className={cn(
                'w-auto object-contain transition-all duration-300',
                scrolled ? 'h-9 lg:h-10' : 'h-10 lg:h-11',
              )}
              width="195"
              height="44"
            />
          </Link>

          <ul className="hidden items-center gap-7 lg:flex xl:gap-8">
            {navLinks.map((link) =>
              link.children ? (
                <li
                  key={link.label}
                  ref={dropdownRef}
                  className="relative"
                  onMouseEnter={() => setPagesOpen(true)}
                  onMouseLeave={() => setPagesOpen(false)}
                >
                  <button
                    type="button"
                    onClick={() => setPagesOpen((open) => !open)}
                    className={cn(
                      'group relative flex items-center gap-1.5 py-2 text-[13.5px] font-medium transition-colors',
                      pagesActive ? 'text-emerald' : 'text-ink/75 hover:text-emerald',
                    )}
                    aria-expanded={pagesOpen}
                    aria-haspopup="true"
                  >
                    {link.label}
                    <ChevronDown
                      className={cn(
                        'h-3.5 w-3.5 transition-transform duration-300',
                        pagesOpen && 'rotate-180',
                      )}
                      aria-hidden="true"
                    />
                    <span
                      className={cn(
                        'absolute inset-x-0 -bottom-0.5 h-px origin-left bg-gold transition-transform duration-300',
                        pagesActive
                          ? 'scale-x-100'
                          : 'scale-x-0 group-hover:scale-x-100',
                      )}
                      aria-hidden="true"
                    />
                  </button>

                  <AnimatePresence>
                    {pagesOpen && (
                      <motion.div
                        className="absolute left-1/2 top-full z-20 w-56 -translate-x-1/2 pt-3"
                        initial={{ opacity: 0, y: -6 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -6 }}
                        transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
                      >
                        <div className="rounded-2xl border border-forest/10 bg-white p-2 shadow-lift">
                          {link.children.map((child) => (
                            <NavLink
                              key={child.to}
                              to={child.to}
                              className={({ isActive: childActive }) =>
                                cn(
                                  'block rounded-xl px-4 py-3 text-[13px] font-medium transition-colors',
                                  childActive
                                    ? 'bg-emerald-50 text-emerald'
                                    : 'text-ink/75 hover:bg-cream hover:text-emerald',
                                )
                              }
                            >
                              {child.label}
                            </NavLink>
                          ))}
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </li>
              ) : (
                <li key={link.label}>
                  <NavLink
                    to={link.to}
                    className={({ isActive: linkActive }) =>
                      cn(
                        'group relative block py-2 text-[13.5px] font-medium transition-colors',
                        linkActive
                          ? 'text-emerald'
                          : 'text-ink/75 hover:text-emerald',
                      )
                    }
                  >
                    {({ isActive: linkActive }) => (
                      <>
                        {link.label}
                        <span
                          className={cn(
                            'absolute inset-x-0 -bottom-0.5 h-px origin-left bg-gold transition-transform duration-300',
                            linkActive
                              ? 'scale-x-100'
                              : 'scale-x-0 group-hover:scale-x-100',
                          )}
                          aria-hidden="true"
                        />
                      </>
                    )}
                  </NavLink>
                </li>
              ),
            )}
          </ul>

          <div className="flex items-center gap-3">
            <Link
              to="/contact"
              className={cn(
                buttonVariants({ variant: 'primary', size: 'sm' }),
                'hidden sm:inline-flex',
              )}
            >
              <Mail className="h-3.5 w-3.5" aria-hidden="true" />
              Contact Us
            </Link>
            <button
              type="button"
              onClick={() => setMobileOpen((open) => !open)}
              className="flex h-10 w-10 items-center justify-center rounded-full border border-forest/15 text-forest transition-colors hover:border-emerald hover:text-emerald lg:hidden"
              aria-label={mobileOpen ? 'Close menu' : 'Open menu'}
              aria-expanded={mobileOpen}
              aria-controls="mobile-menu"
            >
              {mobileOpen ? (
                <X className="h-5 w-5" aria-hidden="true" />
              ) : (
                <Menu className="h-5 w-5" aria-hidden="true" />
              )}
            </button>
          </div>
        </nav>

        <AnimatePresence>
          {mobileOpen && (
            <motion.div
              id="mobile-menu"
              className="absolute inset-x-0 top-full max-h-[calc(100vh-4.5rem)] overflow-y-auto border-t border-forest/10 bg-white shadow-lift lg:hidden"
              initial={{ opacity: 0, y: -10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
            >
              <div className="container-site py-5">
                <ul className="space-y-1">
                  {navLinks.map((link) =>
                    link.children ? (
                      <li key={link.label} className="border-b border-forest/10">
                        <button
                          type="button"
                          onClick={() => setMobilePagesOpen((open) => !open)}
                          className="flex w-full items-center justify-between py-3.5 text-left font-display text-xl font-medium text-forest"
                          aria-expanded={mobilePagesOpen}
                        >
                          {link.label}
                          <ChevronDown
                            className={cn(
                              'h-4 w-4 text-gold transition-transform duration-300',
                              mobilePagesOpen && 'rotate-180',
                            )}
                            aria-hidden="true"
                          />
                        </button>
                        <AnimatePresence initial={false}>
                          {mobilePagesOpen && (
                            <motion.div
                              initial={{ height: 0, opacity: 0 }}
                              animate={{ height: 'auto', opacity: 1 }}
                              exit={{ height: 0, opacity: 0 }}
                              transition={{ duration: 0.25 }}
                              className="overflow-hidden"
                            >
                              <div className="pb-3">
                                {link.children.map((child) => (
                                  <Link
                                    key={child.to}
                                    to={child.to}
                                    className="block rounded-xl bg-cream px-4 py-3 text-[13px] font-medium text-emerald"
                                  >
                                    {child.label}
                                  </Link>
                                ))}
                              </div>
                            </motion.div>
                          )}
                        </AnimatePresence>
                      </li>
                    ) : (
                      <li key={link.label} className="border-b border-forest/10">
                        <Link
                          to={link.to}
                          className={cn(
                            'block py-3.5 font-display text-xl font-medium transition-colors',
                            isActive(link.to)
                              ? 'text-emerald'
                              : 'text-forest hover:text-emerald',
                          )}
                        >
                          {link.label}
                        </Link>
                      </li>
                    ),
                  )}
                </ul>

                <Link
                  to="/contact"
                  className={cn(
                    buttonVariants({ variant: 'primary', size: 'lg' }),
                    'mt-5 w-full',
                  )}
                >
                  <Mail className="h-4 w-4" aria-hidden="true" />
                  Contact Us
                </Link>

                <div className="mt-5 flex flex-col gap-2 border-t border-forest/10 pt-4 text-[12px] text-muted">
                  <a
                    href={school.phoneHref}
                    className="flex items-center gap-2 transition-colors hover:text-emerald"
                  >
                    <Phone className="h-3.5 w-3.5 text-gold" aria-hidden="true" />
                    {school.phone}
                  </a>
                  <a
                    href={school.emailHref}
                    className="flex items-center gap-2 break-all transition-colors hover:text-emerald"
                  >
                    <Mail className="h-3.5 w-3.5 text-gold" aria-hidden="true" />
                    {school.email}
                  </a>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </header>
  )
}
