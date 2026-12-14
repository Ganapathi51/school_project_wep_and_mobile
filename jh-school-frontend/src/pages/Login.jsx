import { useEffect, useState } from 'react'
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router-dom'
import {
  BookOpen,
  Building2,
  Facebook,
  Instagram,
  Lock,
  LogIn,
  Mail,
  MapPin,
  ShieldCheck,
  Sparkles,
  Youtube,
} from 'lucide-react'
import { images, school } from '../data/school'
import { canAccessRoute, getDefaultAdminRoute } from '../lib/roles'
import { cn, parseJsonResponse } from '../lib/utils'

const socialIcons = {
  Facebook,
  YouTube: Youtube,
  Instagram,
}

export function Login({ defaultPortal }) {
  const [searchParams, setSearchParams] = useSearchParams()
  const location = useLocation()
  const navigate = useNavigate()

  const resolvedInitialPortal = (() => {
    const q = searchParams.get('portal')
    if (q === 'super_admin' || q === 'branch_admin' || q === 'arabic_staff') return q
    if (defaultPortal === 'super_admin' || defaultPortal === 'branch_admin' || defaultPortal === 'arabic_staff') return defaultPortal
    return 'branch_admin'
  })()

  const [portal, setPortal] = useState(resolvedInitialPortal)
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    const q = searchParams.get('portal')
    if (q === 'super_admin' || q === 'branch_admin' || q === 'arabic_staff') {
      setPortal(q)
    } else if (defaultPortal === 'super_admin' || defaultPortal === 'branch_admin' || defaultPortal === 'arabic_staff') {
      setPortal(defaultPortal)
    }
  }, [defaultPortal, searchParams])

  const switchPortal = (nextPortal) => {
    setPortal(nextPortal)
    setError('')
    const nextParams = new URLSearchParams(searchParams)
    nextParams.set('portal', nextPortal)
    setSearchParams(nextParams, { replace: true })
  }

  const isSuperAdminPortal = portal === 'super_admin'
  const isArabicStaffPortal = portal === 'arabic_staff'

  const handleLogin = async (e) => {
    e.preventDefault()
    setLoading(true)
    setError('')

    try {
      const response = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'same-origin',
        body: JSON.stringify({ email, password, portal }),
      })
      const result = await parseJsonResponse(response, 'Cannot reach the local server. Start the backend and try again.')
      if (!response.ok) throw new Error(result.message || 'Unable to sign in.')

      const fromPath = typeof location.state?.from === 'string' && location.state.from.startsWith('/admin/')
        ? location.state.from
        : null
      const destination = fromPath && canAccessRoute(result.user, fromPath)
        ? fromPath
        : getDefaultAdminRoute(result.user)
      navigate(destination, { replace: true })
    } catch (requestError) {
      setError(requestError instanceof TypeError
        ? 'Cannot reach the local server. Start the backend and try again.'
        : requestError.message)
    } finally {
      setLoading(false)
    }
  }

  return (
    <section className="relative overflow-hidden bg-cream py-16 sm:py-20 lg:py-24">
      <div
        className="pointer-events-none absolute -left-24 top-10 h-72 w-72 rounded-full bg-emerald-100/60 blur-3xl"
        aria-hidden="true"
      />
      <div
        className="pointer-events-none absolute -right-24 bottom-10 h-80 w-80 rounded-full bg-gold-100/60 blur-3xl"
        aria-hidden="true"
      />

      <div className="container-site relative max-w-5xl">
        <div className="overflow-hidden rounded-[2rem] border border-forest/10 bg-white shadow-lift">
          <div className="grid lg:grid-cols-[0.95fr_1.05fr]">
            {/* Left Brand Panel */}
            <div className="relative overflow-hidden bg-forest p-8 sm:p-10 lg:p-12 flex flex-col justify-between">
              <div
                className="pointer-events-none absolute -right-16 -top-16 h-56 w-56 rounded-full border border-gold/20"
                aria-hidden="true"
              />
              <div
                className="pointer-events-none absolute -bottom-24 -left-16 h-56 w-56 rounded-full border border-white/10"
                aria-hidden="true"
              />

              <div>
                <div className="inline-flex items-center gap-1.5 rounded-full border border-gold/30 bg-gold/10 px-3 py-1 text-[10px] font-semibold uppercase tracking-wider text-gold-200">
                  <Sparkles className="h-3 w-3" />
                  <span>Integrated Management System</span>
                </div>

                <h1 className="relative mt-4 font-display text-4xl font-semibold text-cream sm:text-5xl">
                  JH School &amp; IH Madarasa
                </h1>

                <div className="relative mt-6 inline-flex rounded-2xl bg-white p-3 shadow-soft">
                  <img
                    src={images.loginLogo}
                    alt={`${school.fullName} logo`}
                    className="h-16 w-16 object-contain"
                    width="64"
                    height="64"
                  />
                </div>

                <p className="relative mt-6 flex items-start gap-2.5 text-[13px] leading-6 text-cream/75">
                  <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-gold" aria-hidden="true" />
                  1/887, Jakkir Hussain Nagar, V. Kulakkudi, Kattumannarkoil
                </p>
              </div>

              <div className="mt-8 pt-6 border-t border-white/10">
                <div className="flex items-center gap-2.5">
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

                <p className="mt-6 text-[10px] font-semibold uppercase tracking-[0.22em] text-gold-200">
                  {isSuperAdminPortal
                    ? 'Super Admin • Full Access'
                    : isArabicStaffPortal
                      ? 'Arabic Staff • Section Management'
                      : 'Branch Admin • Assigned Modules'}
                </p>
              </div>
            </div>

            {/* Right Login Form Panel */}
            <div className="p-8 sm:p-10 lg:p-12">
              <div className="grid grid-cols-3 gap-1.5 rounded-2xl border border-forest/15 bg-cream p-1.5 mb-6">
                <button
                  type="button"
                  onClick={() => switchPortal('branch_admin')}
                  className={cn(
                    'flex items-center justify-center gap-1.5 rounded-xl py-2.5 px-2 text-xs font-bold transition-all cursor-pointer',
                    portal === 'branch_admin'
                      ? 'bg-forest text-gold-200 shadow-sm'
                      : 'text-forest/70 hover:text-forest hover:bg-white/60',
                  )}
                >
                  <Building2 className="h-3.5 w-3.5 shrink-0" />
                  <span className="truncate">Branch Admin</span>
                </button>
                <button
                  type="button"
                  onClick={() => switchPortal('arabic_staff')}
                  className={cn(
                    'flex items-center justify-center gap-1.5 rounded-xl py-2.5 px-2 text-xs font-bold transition-all cursor-pointer',
                    isArabicStaffPortal
                      ? 'bg-forest text-gold-200 shadow-sm'
                      : 'text-forest/70 hover:text-forest hover:bg-white/60',
                  )}
                >
                  <BookOpen className="h-3.5 w-3.5 shrink-0" />
                  <span className="truncate">Arabic Staff</span>
                </button>
                <button
                  type="button"
                  onClick={() => switchPortal('super_admin')}
                  className={cn(
                    'flex items-center justify-center gap-1.5 rounded-xl py-2.5 px-2 text-xs font-bold transition-all cursor-pointer',
                    isSuperAdminPortal
                      ? 'bg-forest text-gold-200 shadow-sm'
                      : 'text-forest/70 hover:text-forest hover:bg-white/60',
                  )}
                >
                  <ShieldCheck className="h-3.5 w-3.5 shrink-0" />
                  <span className="truncate">Super Admin</span>
                </button>
              </div>

              <div className="flex items-center gap-3">
                <img
                  src={images.loginLogo}
                  alt=""
                  className="h-11 w-11 object-contain"
                  width="44"
                  height="44"
                />
                <div>
                  <h2 className="font-display text-[1.6rem] font-semibold leading-tight text-forest sm:text-2xl">
                    {isSuperAdminPortal
                      ? 'Super Admin Portal'
                      : isArabicStaffPortal
                        ? 'Arabic Staff Portal'
                        : 'Branch Admin Portal'}
                  </h2>
                  <p className="text-xs text-muted">
                    {isSuperAdminPortal
                      ? 'Full Access — All Campuses, Settings & Permissions'
                      : isArabicStaffPortal
                        ? 'Arabic Class & Student Allocation Workspace'
                        : 'Branch Accounts & Assigned Campus Modules'}
                  </p>
                </div>
              </div>

              <form onSubmit={handleLogin} className="mt-6 space-y-4">
                <div>
                  <label className="block text-xs font-semibold text-forest mb-1.5">
                    Email / Username:
                  </label>
                  <div className="relative">
                    <Mail className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
                    <input
                      type="text"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      required
                      autoComplete="username"
                      placeholder="Enter email or username"
                      className="w-full rounded-xl border border-forest/15 bg-cream py-2.5 pl-10 pr-4 text-xs font-medium text-forest focus:border-gold focus:outline-none"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-forest mb-1.5">
                    Password:
                  </label>
                  <div className="relative">
                    <Lock className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
                    <input
                      type="password"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      required
                      placeholder="••••••"
                      className="w-full rounded-xl border border-forest/15 bg-cream py-2.5 pl-10 pr-4 text-xs font-medium text-forest focus:border-gold focus:outline-none"
                    />
                  </div>
                </div>

                {error && (
                  <p className="text-xs font-semibold text-red-600">{error}</p>
                )}

                <button
                  type="submit"
                  disabled={loading}
                  className="flex w-full items-center justify-center gap-2 rounded-xl bg-forest py-3 text-xs font-bold text-gold-200 shadow-md hover:bg-forest/90 hover:scale-[1.01] transition-all"
                >
                  <LogIn className="h-4 w-4" />
                  <span>
                    {loading
                      ? 'Authenticating...'
                      : isSuperAdminPortal
                        ? 'Enter Super Admin Dashboard'
                        : isArabicStaffPortal
                          ? 'Enter Arabic Staff Workspace'
                          : 'Enter Branch Admin Portal'}
                  </span>
                </button>
              </form>

              <div className="mt-5 flex items-center justify-between text-xs">
                <span className="text-muted">Legacy System:</span>
                <a
                  href={school.loginUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="font-medium text-emerald hover:underline text-[11px]"
                >
                  Open External Old Portal &rarr;
                </a>
              </div>

              <p className="mt-8 border-t border-forest/10 pt-4 text-center text-[10.5px] text-muted">
                &copy; {new Date().getFullYear()} JH School &amp; IH Madarasa Management Portal
              </p>

              <p className="mt-2 text-center text-[11px]">
                <Link
                  to="/"
                  className="font-medium text-emerald hover:text-emerald-700 hover:underline"
                >
                  &larr; Back to Public Website
                </Link>
              </p>
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}
