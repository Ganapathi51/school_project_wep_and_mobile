import { useEffect } from 'react'
import { Outlet, useLocation } from 'react-router-dom'
import { AnimatePresence, motion, useScroll } from 'framer-motion'
import { AnnouncementBar } from './AnnouncementBar'
import { Navbar } from './Navbar'
import { Footer } from './Footer'
import { ChatWidget } from './ChatWidget'
import { ScrollToTop } from './ScrollToTop'

const titles = {
  '/': 'J.H. Nursery & Primary School | Jawamiul Hikam – Center of Knowledge',
  '/faq': 'FAQ | J.H. Nursery & Primary School',
  '/admission': 'Online Admission | J.H. Nursery & Primary School',
  '/privacy-policy': 'Privacy Policy | J.H. Nursery & Primary School',
  '/contact': 'Contact Us | J.H. Nursery & Primary School',
  '/login': 'Login | JH School & IH Madarasa',
  '/branch-admin/login': 'Branch Admin Login | JH School & IH Madarasa',
  '/super-admin/login': 'Super Admin Login | JH School & IH Madarasa',
  '*': 'Page Not Found | J.H. Nursery & Primary School',
}

export function Layout() {
  const { pathname } = useLocation()
  const { scrollYProgress } = useScroll()

  useEffect(() => {
    document.title = titles[pathname] ?? titles['*']
  }, [pathname])

  return (
    <div className="flex min-h-screen flex-col bg-cream">
      {/* Scroll Progress Bar */}
      <motion.div
        className="fixed top-0 left-0 right-0 z-[100] h-1 bg-gradient-to-r from-emerald-600 via-gold to-emerald-500"
        style={{ scaleX: scrollYProgress, transformOrigin: '0%' }}
      />

      <a
        href="#main-content"
        className="sr-only z-[120] rounded-full bg-gold px-5 py-3 text-sm font-semibold text-forest focus:not-sr-only focus:fixed focus:left-4 focus:top-4"
      >
        Skip to content
      </a>

      <AnnouncementBar />
      <Navbar />

      <main id="main-content" className="flex-1">
        <AnimatePresence mode="wait">
          <motion.div
            key={pathname}
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -12 }}
            transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
          >
            <Outlet />
          </motion.div>
        </AnimatePresence>
      </main>

      <Footer />
      <ChatWidget />
      <ScrollToTop />
    </div>
  )
}
