import { useEffect, useMemo, useRef, useState } from 'react'
import { Link, NavLink, Outlet, useLocation, useNavigate, useSearchParams } from 'react-router-dom'
import {
  Award,
  BadgeDollarSign,
  BarChart3,
  Bell,
  BookOpen,
  Building2,
  Bus,
  Calendar,
  CalendarCheck,
  CalendarDays,
  CheckSquare,
  ChevronDown,
  ChevronRight,
  Clock,
  CreditCard,
  ExternalLink,
  FileEdit,
  FileText,
  GitBranch,
  Globe,
  GraduationCap,
  Home,
  Laptop,
  LayoutDashboard,
  LayoutGrid,
  LogOut,
  Menu,
  Music,
  Package,
  PanelLeftClose,
  PanelLeftOpen,
  QrCode,
  Receipt,
  School,
  Search,
  Settings,
  ShoppingCart,
  Upload,
  User,
  UserCheck,
  UserPlus,
  Users,
  Volume2,
  X,
} from 'lucide-react'
import {
  DEFAULT_SOUND_SETTINGS,
  NOTIFICATION_SOUND_PRESETS,
  fetchSoundSettings,
  getCachedSoundSettings,
  playNotificationSound,
  readCustomAudioFile,
  saveSoundSettings,
} from '../../lib/notificationSound'
import {
  academicSessions,
  adminBranches,
  fullLiveMenuStructure,
} from '../../data/adminData'
import { useSettingsStore } from '../../data/settingsStore'
import { images } from '../../data/school'
import { ROLE_LABELS, ROLE_SHORT_CODES, canAccessModule, canAccessRoute, getDefaultAdminRoute } from '../../lib/roles'
import { cn, parseJsonResponse } from '../../lib/utils'

const iconMap = {
  LayoutGrid,
  LayoutDashboard,
  ShoppingCart,
  GitBranch,
  Globe,
  FileEdit,
  UserPlus,
  GraduationCap,
  User,
  Users,
  UserCheck,
  CreditCard,
  School,
  BookOpen,
  FileText,
  Award,
  Calendar,
  CheckSquare,
  Laptop,
  CalendarCheck,
  QrCode,
  Bus,
  Clock,
  CalendarDays,
  Receipt,
  BadgeDollarSign,
  Package,
  BarChart3,
  Settings,
}

const SIDEBAR_GROUPS = [
  {
    id: 'overview',
    label: 'Overview',
    ids: ['dashboard'],
  },
  {
    id: 'academics',
    label: 'Students & Academics',
    ids: ['admission', 'students', 'parents', 'academic', 'arabic', 'homework', 'exams', 'online_exam'],
  },
  {
    id: 'campus',
    label: 'Attendance & Campus',
    ids: ['attendance', 'qr_attendance', 'leave_requests', 'daily_activities', 'incidents', 'property_maintenance', 'events', 'supervision', 'staff_duties'],
  },
  {
    id: 'finance',
    label: 'Finance & Assets',
    ids: ['student_accounting', 'office_accounting', 'salary', 'inventory', 'cards'],
  },
  {
    id: 'admin',
    label: 'Administration',
    ids: ['documents', 'reports', 'branches', 'frontend', 'settings'],
  },
]

const BRANCHES_STORAGE_KEY = 'jh-admin-branches'

const ZERO_BRANCH_STATS = {
  totalStudents: 0,
  maleStudents: 0,
  femaleStudents: 0,
  parentsCount: 0,
  teachersCount: 0,
  staffCount: 0,
  transportRoutes: 0,
  attendancePercentage: 0,
  monthlyIncome: 0,
  monthlyExpense: 0,
  annualFeeTarget: 0,
  annualFeeCollected: 0,
  annualFeeDue: 0,
  newAdmissionsCount: 0,
  pendingInvoices: 0,
}

function stripBranchStats(branch) {
  if (!branch || typeof branch !== 'object') return branch
  return { ...branch, stats: { ...ZERO_BRANCH_STATS } }
}

function getSavedBranches() {
  try {
    const saved = JSON.parse(localStorage.getItem(BRANCHES_STORAGE_KEY) || 'null')
    if (!Array.isArray(saved)) return adminBranches.map(stripBranchStats)
    const combined = saved.find((branch) => branch.id === 'all') || adminBranches[0]
    const campuses = saved.filter((branch) => branch.id !== 'all')
    return [combined, ...campuses].map(stripBranchStats)
  } catch {
    return adminBranches.map(stripBranchStats)
  }
}

function isMenuMatchingPath(menu, pathname) {
  if (
    pathname === menu.to ||
    (menu.to !== '/admin/dashboard' && menu.to !== '/' && pathname.startsWith(`${menu.to}/`))
  ) {
    return true
  }
  return Boolean(
    menu.subLinks?.some((sub) => {
      const baseSubPath = sub.to.split('?')[0]
      return (
        baseSubPath !== '/' &&
        (pathname === baseSubPath || pathname.startsWith(`${baseSubPath}/`))
      )
    }),
  )
}

export function AdminLayout() {
  const [authStatus, setAuthStatus] = useState('checking')
  const [currentUser, setCurrentUser] = useState(null)
  const [adminEmail, setAdminEmail] = useState('')
  const [branchesList, setBranchesList] = useState(getSavedBranches)
  const [branchesLoaded, setBranchesLoaded] = useState(false)
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const [sidebarCollapsed, setSidebarCollapsed] = useState(() => {
    try {
      return localStorage.getItem('jh-admin-sidebar-collapsed') === 'true'
    } catch {
      return false
    }
  })
  const [expandedMenuId, setExpandedMenuId] = useState(null)
  const [hoveredRailMenu, setHoveredRailMenu] = useState(null)
  const [menuSearch, setMenuSearch] = useState('')
  const [searchParams, setSearchParams] = useSearchParams()
  const branchFromUrl = searchParams.get('branch')
  const [selectedBranch, setSelectedBranch] = useState(branchFromUrl || 'all')
  const { sessions: settingsSessions } = useSettingsStore()
  const sessionOptions = useMemo(() => {
    const list = Array.isArray(settingsSessions) && settingsSessions.length
      ? settingsSessions
          .filter((ses) => ses?.status !== 'Inactive' || ses?.isCurrent)
          .map((ses) => (ses.isCurrent ? `${ses.name} (Active)` : ses.name))
      : academicSessions
    return list.length ? [...new Set(list)] : academicSessions
  }, [settingsSessions])
  const [selectedSession, setSelectedSession] = useState(sessionOptions[0] || academicSessions[0])

  useEffect(() => {
    if (sessionOptions.length && !sessionOptions.includes(selectedSession)) {
      const activeOpt = sessionOptions.find((s) => s.includes('(Active)')) || sessionOptions[0]
      setSelectedSession(activeOpt)
    }
  }, [sessionOptions, selectedSession])
  const [userDropdownOpen, setUserDropdownOpen] = useState(false)
  const [notificationsOpen, setNotificationsOpen] = useState(false)
  const [soundPanelOpen, setSoundPanelOpen] = useState(false)
  const [notifications, setNotifications] = useState([])
  const [soundSettings, setSoundSettings] = useState(() => getCachedSoundSettings())
  const [soundStatusMsg, setSoundStatusMsg] = useState('')
  const [homeworkAlertToast, setHomeworkAlertToast] = useState(null)
  const seenServerNotifIdsRef = useRef(new Set())
  const hasLoadedNotifsRef = useRef(false)
  const soundSettingsRef = useRef(soundSettings)
  soundSettingsRef.current = soundSettings
  const navigate = useNavigate()
  const location = useLocation()
  const sidebarRef = useRef(null)
  const searchInputRef = useRef(null)
  const mainRef = useRef(null)
  const railHideTimerRef = useRef(null)

  useEffect(() => {
    if (authStatus !== 'authenticated') return undefined
    let active = true
    fetch('/api/branches', { credentials: 'same-origin' })
      .then((response) => {
        if (!response.ok) throw new Error('Could not load branches')
        return parseJsonResponse(response)
      })
      .then(({ branches }) => {
        if (active && Array.isArray(branches) && branches.length) {
          setBranchesList(branches.map(stripBranchStats))
          setBranchesLoaded(true)
        }
      })
      .catch(() => { })
    return () => { active = false }
  }, [authStatus])

  useEffect(() => {
    try {
      localStorage.setItem(BRANCHES_STORAGE_KEY, JSON.stringify(branchesList))
    } catch {
      // Keep branch changes available for the current session if storage is unavailable.
    }
    if (branchesLoaded && currentUser?.role === 'super_admin') {
      fetch('/api/branches', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'same-origin',
        body: JSON.stringify({ branches: branchesList }),
      }).catch(() => { })
    }
  }, [branchesList, branchesLoaded, currentUser?.role])

  useEffect(() => {
    let active = true
    fetch('/api/auth/me', { credentials: 'same-origin' })
      .then((response) => {
        if (!response.ok) throw new Error('Unauthorized')
        return parseJsonResponse(response)
      })
      .then(({ user }) => {
        if (active) {
          setCurrentUser(user)
          setAdminEmail(user.email)
          if (user?.branchId && user.branchId !== 'all') {
            setSelectedBranch(user.branchId)
          }
          setAuthStatus('authenticated')
        }
      })
      .catch(() => {
        if (active) {
          setCurrentUser(null)
          setAuthStatus('unauthenticated')
          const from = `${location.pathname}${location.search}${location.hash}`
          navigate('/login', { replace: true, state: { from } })
        }
      })
    return () => { active = false }
  }, [navigate, location.pathname, location.search, location.hash])

  useEffect(() => {
    if (authStatus !== 'authenticated' || !currentUser?.role) return undefined
    let active = true

    fetchSoundSettings().then((cfg) => {
      if (active && cfg) setSoundSettings(cfg)
    })

    const onSoundChanged = (event) => {
      if (event?.detail && active) {
        setSoundSettings({ ...DEFAULT_SOUND_SETTINGS, ...event.detail })
      }
    }
    window.addEventListener('jh-sound-settings-changed', onSoundChanged)

    const loadAllNotifications = (isPoll = false) => {
      const role = currentUser.role
      const isAdminOrOwner = role === 'super_admin' || role === 'admin'
      const branchParam = encodeURIComponent(selectedBranch || 'all')

      const canFetchSummary = isAdminOrOwner && (
        canAccessModule(currentUser, 'reports') ||
        canAccessModule(currentUser, 'dashboard') ||
        canAccessModule(currentUser, 'student_accounting') ||
        canAccessModule(currentUser, 'office_accounting')
      )
      const canViewEvents = canAccessModule(currentUser, 'events')
      const canViewDocuments = isAdminOrOwner && canAccessModule(currentUser, 'documents')

      Promise.all([
        fetch(`/api/notifications?branchId=${branchParam}`, { credentials: 'same-origin' })
          .then((r) => (r.ok ? r.json() : null))
          .catch(() => null),
        canFetchSummary
          ? fetch(`/api/reports/summary?branch=${branchParam}`, { credentials: 'same-origin' })
              .then((r) => (r.ok ? r.json() : null))
              .catch(() => null)
          : Promise.resolve(null),
        canViewEvents
          ? fetch('/api/events/bootstrap', { credentials: 'same-origin' })
              .then((r) => (r.ok ? r.json() : null))
              .catch(() => null)
          : Promise.resolve(null),
        canViewDocuments
          ? fetch(`/api/documents/summary?branch=${branchParam}`, { credentials: 'same-origin' })
              .then((r) => (r.ok ? r.json() : null))
              .catch(() => null)
          : Promise.resolve(null),
      ]).then(([notifRes, summary, eventsRes, docSummary]) => {
        if (!active) return
        const serverRows = Array.isArray(notifRes?.notifications) ? notifRes.notifications : []

        if (hasLoadedNotifsRef.current || isPoll) {
          const newlyArrivedHomework = serverRows.filter(
            (row) => row?.type === 'homework' && !row?.isRead && !seenServerNotifIdsRef.current.has(String(row.id)),
          )
          if (newlyArrivedHomework.length > 0) {
            const firstHw = newlyArrivedHomework[0]
            playNotificationSound(soundSettingsRef.current)
            setHomeworkAlertToast({
              title: firstHw.title || 'New Homework Assigned',
              message: firstHw.message || '',
            })
            setTimeout(() => {
              setHomeworkAlertToast((prev) => (prev?.title === (firstHw.title || 'New Homework Assigned') ? null : prev))
            }, 5000)
          }
        }
        serverRows.forEach((row) => {
          if (row?.id) seenServerNotifIdsRef.current.add(String(row.id))
        })
        hasLoadedNotifsRef.current = true

        const liveNotes = serverRows.map((row) => ({
          id: String(row.id),
          serverId: String(row.id),
          type: String(row.type || 'notice'),
          title: row.title || 'School Notification',
          message: row.message || '',
          time: row.time || 'Just now',
          unread: !row.isRead,
          link: row.type === 'homework'
            ? '/admin/homework/daily-board'
            : (row.type === 'fee'
                ? '/admin/student-accounting/due-fees-invoice'
                : (row.type === 'document' ? '/admin/documents/school' : '/admin/dashboard')),
        }))

        const pendingAdm = Number(summary?.students?.totals?.pendingAdmissions || 0)
        const pendingInv = Number(summary?.fees?.totals?.invoices || 0)
        const feeRate = summary?.fees?.totals?.rate
        const expiredDocs = Number(docSummary?.expired || 0)
        const dueSoonDocs = Number(docSummary?.dueSoon || 0)

        if (expiredDocs > 0) {
          liveNotes.push({
            id: 'doc-expired',
            type: 'document',
            title: `${expiredDocs} Expired School Document${expiredDocs === 1 ? '' : 's'} — Must Renew`,
            time: 'Urgent Renewal Required',
            unread: true,
            link: '/admin/documents/school',
          })
        }
        if (dueSoonDocs > 0) {
          liveNotes.push({
            id: 'doc-expiring',
            type: 'document',
            title: `${dueSoonDocs} School Document${dueSoonDocs === 1 ? '' : 's'} Expiring Soon`,
            time: '1M / 1W / 1D Reminder',
            unread: true,
            link: '/admin/documents/school',
          })
        }

        if (isAdminOrOwner && pendingAdm > 0 && canAccessModule(currentUser, 'admission')) {
          liveNotes.push({
            id: 'adm-pending',
            type: 'admission',
            title: `${pendingAdm} Online Admission${pendingAdm === 1 ? '' : 's'} Pending Review`,
            time: 'Live Queue',
            unread: true,
            link: '/admin/admissions',
          })
        }
        if (isAdminOrOwner && pendingInv > 0 && canAccessModule(currentUser, 'student_accounting')) {
          liveNotes.push({
            id: 'fee-due',
            type: 'fee',
            title: `${pendingInv} Fee Invoice${pendingInv === 1 ? '' : 's'} Awaiting Settlement`,
            time: `Collection ${Number(feeRate || 0).toFixed(1)}%`,
            unread: true,
            link: '/admin/student-accounting/due-fees-invoice',
          })
        }

        const rawEvents = Array.isArray(eventsRes?.events) ? eventsRes.events : []
        const scopedEvents = rawEvents.filter(
          (ev) => !selectedBranch || selectedBranch === 'all' || String(ev.branchId || '') === String(selectedBranch),
        )
        scopedEvents.slice(0, 2).forEach((ev, idx) => {
          liveNotes.push({
            id: `ev-${ev.id || idx}`,
            type: 'event',
            title: ev.name || 'Campus Event Scheduled',
            time: ev.startDate || ev.date || 'Upcoming',
            unread: idx === 0 && liveNotes.length === 0,
            link: '/admin/events',
          })
        })

        setNotifications(liveNotes)
      })
    }

    loadAllNotifications(false)
    const onRefreshSignal = () => loadAllNotifications(true)
    window.addEventListener('jh-notifications-refresh', onRefreshSignal)
    const pollTimer = window.setInterval(() => loadAllNotifications(true), 15000)

    return () => {
      active = false
      window.removeEventListener('jh-sound-settings-changed', onSoundChanged)
      window.removeEventListener('jh-notifications-refresh', onRefreshSignal)
      window.clearInterval(pollTimer)
    }
  }, [authStatus, currentUser, selectedBranch])

  const handleMarkNotificationRead = (note) => {
    setNotifications((prev) => prev.map((n) => (n.id === note.id ? { ...n, unread: false } : n)))
    if (note?.serverId) {
      fetch(`/api/notifications/${encodeURIComponent(note.serverId)}/read`, {
        method: 'POST',
        credentials: 'same-origin',
      }).catch(() => {})
    }
  }

  const handleMarkAllNotificationsRead = () => {
    const unreadServerIds = notifications.filter((n) => n.unread && n.serverId).map((n) => n.serverId)
    setNotifications((prev) => prev.map((n) => ({ ...n, unread: false })))
    unreadServerIds.forEach((id) => {
      fetch(`/api/notifications/${encodeURIComponent(id)}/read`, {
        method: 'POST',
        credentials: 'same-origin',
      }).catch(() => {})
    })
  }

  const handleSoundSettingUpdate = async (patch) => {
    const next = { ...soundSettings, ...patch }
    setSoundSettings(next)
    try {
      const saved = await saveSoundSettings(next)
      setSoundSettings(saved)
      setSoundStatusMsg('Notification sound saved')
      setTimeout(() => setSoundStatusMsg(''), 2500)
    } catch (err) {
      setSoundStatusMsg(err?.message || 'Unable to save sound')
    }
  }

  const handleCustomSoundUpload = async (event) => {
    const file = event.target.files?.[0]
    event.target.value = ''
    if (!file) return
    try {
      const uploaded = await readCustomAudioFile(file)
      const next = {
        ...soundSettings,
        soundPreset: 'custom',
        customSoundName: uploaded.name,
        customSoundMime: uploaded.mime,
        customSoundData: uploaded.dataUrl,
      }
      await handleSoundSettingUpdate(next)
      playNotificationSound(next, 'custom')
    } catch (err) {
      setSoundStatusMsg(err?.message || 'Unable to read audio file')
    }
  }

  useEffect(() => {
    if (authStatus === 'authenticated' && currentUser && location.pathname === '/admin/dashboard' && !canAccessRoute(currentUser, '/admin/dashboard')) {
      navigate(getDefaultAdminRoute(currentUser), { replace: true })
    }
  }, [authStatus, currentUser, location.pathname, navigate])

  const routeLabel =
    location.pathname
      .split('/')
      .filter(Boolean)
      .pop()
      ?.replace(/[-_]/g, ' ')
      .replace(/\b\w/g, (char) => char.toUpperCase()) || 'Dashboard'

  useEffect(() => {
    try {
      localStorage.setItem('jh-admin-sidebar-collapsed', String(sidebarCollapsed))
    } catch {
      setSidebarCollapsed(false)
    }
    if (!sidebarCollapsed) setHoveredRailMenu(null)
  }, [sidebarCollapsed])

  useEffect(() => {
    const handleKeyDown = (event) => {
      if (event.key === 'Escape') {
        setSidebarOpen(false)
        setNotificationsOpen(false)
        setUserDropdownOpen(false)
        setHoveredRailMenu(null)
      }
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault()
        if (sidebarCollapsed) setSidebarCollapsed(false)
        setTimeout(() => searchInputRef.current?.focus(), 40)
      }
    }
    const handleResize = () => {
      if (window.innerWidth >= 1024) setSidebarOpen(false)
    }
    window.addEventListener('keydown', handleKeyDown)
    window.addEventListener('resize', handleResize)
    return () => {
      window.removeEventListener('keydown', handleKeyDown)
      window.removeEventListener('resize', handleResize)
    }
  }, [sidebarCollapsed])

  useEffect(() => {
    if (sidebarOpen) sidebarRef.current?.focus()
  }, [sidebarOpen])

  useEffect(() => {
    setSidebarOpen(false)
    setNotificationsOpen(false)
    setUserDropdownOpen(false)
    setHoveredRailMenu(null)
    mainRef.current?.scrollTo(0, 0)

    const activeMenu = fullLiveMenuStructure.find((m) => isMenuMatchingPath(m, location.pathname))
    if (activeMenu && activeMenu.id !== 'dashboard' && activeMenu.subLinks?.length) {
      setExpandedMenuId(activeMenu.id)
    } else if (location.pathname === '/admin/dashboard') {
      setExpandedMenuId(null)
    }
  }, [location.pathname, location.search])

  useEffect(() => {
    if (currentUser?.branchId && currentUser.branchId !== 'all') {
      setSelectedBranch(currentUser.branchId)
      return
    }
    if (branchFromUrl) {
      setSelectedBranch(branchFromUrl)
    } else {
      setSelectedBranch('all')
    }
  }, [branchFromUrl, currentUser?.branchId])

  const handleBranchChange = (branchId) => {
    if (currentUser?.branchId && currentUser.branchId !== 'all') return
    setSelectedBranch(branchId)
    const newParams = new URLSearchParams(searchParams)
    if (branchId === 'all') {
      newParams.delete('branch')
    } else {
      newParams.set('branch', branchId)
    }
    setSearchParams(newParams)
  }

  const handleLogout = async () => {
    try {
      await fetch('/api/auth/logout', { method: 'POST', credentials: 'same-origin' })
    } finally {
      setCurrentUser(null)
      setAuthStatus('unauthenticated')
      navigate('/login', { replace: true })
    }
  }

  const groupedNavigation = useMemo(() => {
    const query = menuSearch.trim().toLowerCase()
    const menuById = new Map(fullLiveMenuStructure.map((m) => [m.id, m]))
    const assignedIds = new Set(SIDEBAR_GROUPS.flatMap((g) => g.ids))
    const unassigned = fullLiveMenuStructure.filter((m) => !assignedIds.has(m.id))

    const filterMenu = (menu) => {
      if (menu.id === 'staff_duties' && canAccessModule(currentUser, 'employee')) return false
      if (menu.id === 'salary' && canAccessModule(currentUser, 'employee')) return false
      if (!canAccessModule(currentUser, menu.id)) return false
      if (!query) return true
      const matchTitle = menu.title.toLowerCase().includes(query)
      const matchSub = menu.subLinks?.some(
        (s) => !(s.adminOnly && currentUser?.role === 'arabic_staff') && s.label.toLowerCase().includes(query),
      )
      return matchTitle || matchSub
    }

    return SIDEBAR_GROUPS.map((group) => {
      const items = group.ids
        .map((id) => menuById.get(id))
        .filter(Boolean)
        .map((menu) =>
          currentUser?.role === 'arabic_staff' && Array.isArray(menu.subLinks)
            ? { ...menu, subLinks: menu.subLinks.filter((s) => !s.adminOnly) }
            : menu,
        )
        .concat(group.id === 'admin' ? unassigned : [])
        .filter(filterMenu)
      return { ...group, items }
    }).filter((group) => group.items.length > 0)
  }, [menuSearch, currentUser])

  const currentBranch =
    branchesList.find((b) => b.id === selectedBranch) || branchesList[0]

  const unreadCount = notifications.filter((n) => n.unread).length

  const showRailFlyout = (event, menu) => {
    if (!sidebarCollapsed || window.innerWidth < 1024) return
    clearTimeout(railHideTimerRef.current)
    const rect = event.currentTarget.getBoundingClientRect()
    const top = Math.min(rect.top, window.innerHeight - 280)
    setHoveredRailMenu({ menu, top: Math.max(12, top) })
  }

  const scheduleHideRailFlyout = () => {
    clearTimeout(railHideTimerRef.current)
    railHideTimerRef.current = setTimeout(() => setHoveredRailMenu(null), 130)
  }

  if (authStatus === 'checking') {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#F4F7FB] text-sm font-semibold text-slate-600">
        Checking your session...
      </div>
    )
  }
  if (authStatus !== 'authenticated') return null

  return (
    <div className="admin-portal flex h-dvh overflow-hidden bg-[#F4F7FB] text-slate-800 font-sans">
      {homeworkAlertToast && (
        <div className="fixed top-4 right-4 z-[80] max-w-sm rounded-2xl border border-emerald-200 bg-white px-4 py-3 shadow-xl animate-modal-pop">
          <div className="flex items-start gap-2.5">
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700">
              <Bell className="h-4 w-4" />
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-xs font-bold text-slate-900">{homeworkAlertToast.title}</p>
              {homeworkAlertToast.message && (
                <p className="mt-0.5 text-[11px] text-slate-600 line-clamp-2">{homeworkAlertToast.message}</p>
              )}
            </div>
            <button
              type="button"
              onClick={() => setHomeworkAlertToast(null)}
              className="rounded-lg p-1 text-slate-400 hover:bg-slate-100"
              aria-label="Dismiss notification"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      )}
      {sidebarOpen && (
        <div
          className="fixed inset-0 z-40 bg-slate-900/40 backdrop-blur-xs lg:hidden"
          aria-hidden="true"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* MODERN SAAS SIDEBAR */}
      <aside
        ref={sidebarRef}
        id="admin-sidebar"
        tabIndex={-1}
        aria-label="Admin navigation"
        className={cn(
          'admin-drive-sidebar fixed inset-y-0 left-0 z-50 flex w-[268px] flex-col border-r border-slate-200/80 bg-white shadow-2xl outline-none transition-[transform,width] duration-200 ease-out lg:static lg:w-[256px] lg:translate-x-0 lg:shadow-none',
          sidebarOpen ? 'translate-x-0' : '-translate-x-full',
          sidebarCollapsed && 'lg:w-[72px] admin-sidebar-rail',
        )}
      >
        {/* Brand Header */}
        <div className="admin-sidebar-brand flex h-16 shrink-0 items-center justify-between border-b border-slate-100 px-4">
          <Link
            to={getDefaultAdminRoute(currentUser)}
            onClick={() => {
              if (window.innerWidth < 1024) setSidebarOpen(false)
            }}
            className="flex items-center gap-3 min-w-0"
          >
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-[#0F3A78] to-[#1765B5] p-0.5 shadow-sm">
              <div className="flex h-full w-full items-center justify-center rounded-[10px] bg-white">
                <img
                  src={images.loginLogo}
                  alt="JH School"
                  className="h-6 w-6 object-contain"
                />
              </div>
            </div>
            <div className="admin-nav-label min-w-0">
              <div className="flex items-center gap-1.5">
                <span className="truncate text-[14.5px] font-bold tracking-tight text-slate-900">
                  JH School
                </span>
                <span className="rounded-md bg-blue-50 px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-wider text-[#1765B5] ring-1 ring-blue-200/70">
                  ERP
                </span>
              </div>
              <p className="truncate text-[10.5px] font-medium text-slate-400">
                {currentBranch.shortName || currentBranch.name}
              </p>
            </div>
          </Link>

          <button
            type="button"
            onClick={() => setSidebarOpen(false)}
            aria-label="Close navigation"
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700 lg:hidden"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Search Modules */}
        <div className="admin-sidebar-section shrink-0 px-3 pt-3 pb-2">
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
            <input
              ref={searchInputRef}
              type="text"
              placeholder="Find module..."
              value={menuSearch}
              onChange={(e) => setMenuSearch(e.target.value)}
              className="w-full rounded-xl border border-slate-200/90 bg-slate-50/70 py-2 pl-9 pr-12 text-xs text-slate-700 placeholder:text-slate-400 transition-colors focus:border-[#1765B5] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#1765B5]/10"
            />
            {menuSearch ? (
              <button
                type="button"
                onClick={() => setMenuSearch('')}
                aria-label="Clear search"
                className="absolute right-2 top-1/2 -translate-y-1/2 rounded-md p-0.5 text-slate-400 hover:bg-slate-200/70 hover:text-slate-700 cursor-pointer"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            ) : (
              <kbd className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 rounded border border-slate-200 bg-white px-1.5 py-0.5 text-[9.5px] font-medium text-slate-400">
                ⌘K
              </kbd>
            )}
          </div>
        </div>

        {/* Navigation Groups */}
        <nav className="flex-1 overflow-y-auto px-2.5 py-2 space-y-5 scrollbar-thin">
          {groupedNavigation.length === 0 ? (
            <div className="admin-nav-label px-3 py-8 text-center">
              <p className="text-xs font-semibold text-slate-500">No matching modules</p>
              <p className="mt-1 text-[11px] text-slate-400">Try a different keyword</p>
            </div>
          ) : (
            groupedNavigation.map((group) => (
              <div key={group.id} className="space-y-1">
                <p className="admin-sidebar-group-title px-3 pb-0.5 text-[10px] font-bold uppercase tracking-[0.08em] text-slate-400">
                  {group.label}
                </p>

                <div className="space-y-0.5">
                  {group.items.map((menu) => {
                    const Icon = iconMap[menu.icon] || LayoutDashboard
                    const isDashboard = menu.id === 'dashboard'
                    const hasSub = !isDashboard && menu.subLinks && menu.subLinks.length > 0
                    const isRouteActive = isMenuMatchingPath(menu, location.pathname)
                    const isOpen = menuSearch.trim()
                      ? hasSub
                      : hasSub && expandedMenuId === menu.id

                    return (
                      <div
                        key={menu.id}
                        onMouseEnter={(e) => showRailFlyout(e, menu)}
                        onMouseLeave={scheduleHideRailFlyout}
                      >
                        <button
                          type="button"
                          title={sidebarCollapsed ? menu.title : undefined}
                          onClick={() => {
                            if (hasSub) {
                              if (isOpen && isRouteActive) {
                                setExpandedMenuId(null)
                              } else {
                                setExpandedMenuId(isOpen ? null : menu.id)
                                if (menu.to && !isRouteActive) {
                                  navigate(menu.to)
                                }
                              }
                            } else if (menu.to) {
                              navigate(menu.to)
                              if (window.innerWidth < 1024) setSidebarOpen(false)
                            }
                          }}
                          className={cn(
                            'admin-nav-row group flex w-full items-center justify-between rounded-xl px-3 py-2 text-[13px] transition-all duration-150 cursor-pointer text-left',
                            isRouteActive && 'is-route-active',
                            isRouteActive
                              ? 'bg-[#0F3A78] text-white font-semibold shadow-sm'
                              : 'text-slate-600 hover:bg-slate-100/80 hover:text-slate-900 font-medium',
                          )}
                        >
                          <div className="flex items-center gap-3 min-w-0">
                            <Icon
                              className={cn(
                                'h-[17px] w-[17px] shrink-0 transition-colors',
                                isRouteActive
                                  ? 'text-sky-300'
                                  : 'text-slate-400 group-hover:text-[#1765B5]',
                              )}
                              strokeWidth={1.9}
                            />
                            <span className="admin-nav-label truncate tracking-tight">
                              {menu.title}
                            </span>
                          </div>

                          {hasSub && (
                            <ChevronRight
                              className={cn(
                                'admin-nav-toggle h-3.5 w-3.5 shrink-0 transition-transform duration-150',
                                isRouteActive ? 'text-blue-200' : 'text-slate-400 group-hover:text-slate-600',
                                isOpen && 'rotate-90',
                              )}
                            />
                          )}
                        </button>

                        {/* Clean Sublinks Tree */}
                        {hasSub && isOpen && (
                          <div className="admin-nav-submenu ml-[1.3rem] mt-1 mb-1.5 space-y-0.5 border-l border-slate-200 pl-3 pr-1">
                            {menu.subLinks
                              .filter((sub) =>
                                !menuSearch.trim() ||
                                menu.title.toLowerCase().includes(menuSearch.trim().toLowerCase()) ||
                                sub.label.toLowerCase().includes(menuSearch.trim().toLowerCase()),
                              )
                              .map((sub) => (
                                <NavLink
                                  key={`${menu.id}-${sub.label}`}
                                  to={sub.to}
                                  onClick={() => {
                                    if (window.innerWidth < 1024) setSidebarOpen(false)
                                  }}
                                  className={({ isActive }) => {
                                    const isExactSubActive =
                                      sub.to.includes('?')
                                        ? location.pathname + location.search === sub.to
                                        : location.pathname === sub.to && (!location.search || location.search === '')
                                    const active =
                                      isExactSubActive ||
                                      (isActive && !sub.to.includes('?') && !location.search)
                                    return cn(
                                      'flex items-center gap-2 rounded-lg px-2.5 py-1.5 text-[12px] transition-colors truncate',
                                      active
                                        ? 'bg-blue-50 text-[#0F3A78] font-semibold'
                                        : 'text-slate-500 hover:bg-slate-100/80 hover:text-slate-900 font-medium',
                                    )
                                  }}
                                >
                                  <span className="truncate">{sub.label}</span>
                                </NavLink>
                              ))}
                          </div>
                        )}
                      </div>
                    )
                  })}
                </div>
              </div>
            ))
          )}
        </nav>

        {/* Sidebar Footer */}
        <div className="admin-sidebar-footer shrink-0 border-t border-slate-100 bg-slate-50/70 p-2.5 space-y-1">
          <Link
            to="/"
            target="_blank"
            title="Public Website"
            className="admin-sidebar-footer-btn flex items-center justify-between rounded-xl px-3 py-2 text-xs font-medium text-slate-600 hover:bg-white hover:text-[#0F3A78] hover:shadow-2xs transition-all"
          >
            <div className="flex items-center gap-2.5">
              <Home className="h-4 w-4 shrink-0 text-slate-400" />
              <span className="admin-nav-label">Public Website</span>
            </div>
            <ExternalLink className="admin-nav-external h-3.5 w-3.5 text-slate-400" />
          </Link>

          <button
            type="button"
            onClick={handleLogout}
            title="Sign Out"
            className="admin-sidebar-footer-btn flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-semibold text-rose-600 hover:bg-rose-50 transition-colors cursor-pointer"
          >
            <LogOut className="h-4 w-4 shrink-0" />
            <span className="admin-nav-label">Sign Out</span>
          </button>
        </div>
      </aside>

      {/* Collapsed Rail Floating Flyout Menu */}
      {sidebarCollapsed && hoveredRailMenu && (
        <div
          onMouseEnter={() => clearTimeout(railHideTimerRef.current)}
          onMouseLeave={scheduleHideRailFlyout}
          style={{ top: hoveredRailMenu.top, left: 78 }}
          className="fixed z-50 hidden lg:block w-56 rounded-2xl border border-slate-200 bg-white p-2 shadow-xl animate-modal-pop"
        >
          <div className="border-b border-slate-100 px-2.5 py-1.5 mb-1 flex items-center justify-between">
            <span className="text-xs font-bold text-slate-900">{hoveredRailMenu.menu.title}</span>
            {hoveredRailMenu.menu.to && (
              <Link
                to={hoveredRailMenu.menu.to}
                onClick={() => setHoveredRailMenu(null)}
                className="text-[10.5px] font-semibold text-[#1765B5] hover:underline"
              >
                Open
              </Link>
            )}
          </div>
          {hoveredRailMenu.menu.id !== 'dashboard' && hoveredRailMenu.menu.subLinks?.length ? (
            <div className="max-h-64 overflow-y-auto space-y-0.5 scrollbar-thin">
              {hoveredRailMenu.menu.subLinks.map((sub) => (
                <Link
                  key={sub.label}
                  to={sub.to}
                  onClick={() => setHoveredRailMenu(null)}
                  className={cn(
                    'block rounded-lg px-2.5 py-1.5 text-xs transition-colors truncate',
                    location.pathname === sub.to.split('?')[0]
                      ? 'bg-blue-50 text-[#0F3A78] font-semibold'
                      : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900 font-medium',
                  )}
                >
                  {sub.label}
                </Link>
              ))}
            </div>
          ) : (
            <Link
              to={hoveredRailMenu.menu.to}
              onClick={() => setHoveredRailMenu(null)}
              className="block rounded-lg px-2.5 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-50 hover:text-[#0F3A78]"
            >
              Go to {hoveredRailMenu.menu.title}
            </Link>
          )}
        </div>
      )}

      {/* RIGHT MAIN WORKSPACE */}
      <div className="flex flex-1 flex-col overflow-hidden bg-[#F4F7FB]">
        {/* Top Header */}
        <header className="relative z-30 flex h-16 shrink-0 items-center justify-between gap-3 border-b border-slate-200/80 bg-white/95 px-4 backdrop-blur-md sm:px-6">
          <div className="flex min-w-0 items-center gap-2.5 sm:gap-3">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              aria-label="Open navigation"
              aria-expanded={sidebarOpen}
              aria-controls="admin-sidebar"
              className="rounded-xl border border-slate-200 bg-white p-2 text-slate-600 hover:bg-slate-50 hover:text-slate-900 lg:hidden cursor-pointer"
            >
              <Menu className="h-4 w-4" />
            </button>

            <button
              type="button"
              onClick={() => setSidebarCollapsed((value) => !value)}
              aria-label={sidebarCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
              aria-expanded={!sidebarCollapsed}
              aria-controls="admin-sidebar"
              className="hidden rounded-xl border border-slate-200 bg-white p-2 text-slate-500 hover:bg-slate-50 hover:text-slate-900 lg:inline-flex transition-colors cursor-pointer"
            >
              {sidebarCollapsed ? <PanelLeftOpen className="h-4 w-4" /> : <PanelLeftClose className="h-4 w-4" />}
            </button>

            <div className="flex items-center gap-2 min-w-0">
              <span className="hidden sm:inline text-xs font-medium text-slate-400">Admin</span>
              <span className="hidden sm:inline text-slate-300">/</span>
              <span className="truncate text-sm font-semibold text-slate-900">{routeLabel}</span>
            </div>
          </div>

          <div className="flex items-center gap-2 sm:gap-2.5">
            {/* Campus Switcher (Owner) / Scoped Campus Badge (Principal & Staff) */}
            {currentUser?.role === 'super_admin' ? (
              <div className="flex items-center gap-1.5 rounded-xl border border-slate-200/90 bg-slate-50/80 px-2.5 py-1.5 transition-colors hover:border-slate-300">
                <Building2 className="h-3.5 w-3.5 shrink-0 text-[#1765B5]" />
                <select
                  value={selectedBranch}
                  onChange={(e) => handleBranchChange(e.target.value)}
                  aria-label="Select campus"
                  className="max-w-[7.5rem] sm:max-w-[11rem] bg-transparent text-xs font-semibold text-slate-700 focus:outline-none cursor-pointer"
                >
                  {branchesList.map((branch) => (
                    <option key={branch.id} value={branch.id} className="bg-white text-slate-800">
                      {branch.name}
                    </option>
                  ))}
                </select>
              </div>
            ) : (
              <div
                className="flex items-center gap-1.5 rounded-xl border border-slate-200/90 bg-slate-50/80 px-2.5 py-1.5"
                title="Assigned Campus"
              >
                <Building2 className="h-3.5 w-3.5 shrink-0 text-emerald-600" />
                <span className="max-w-[8rem] sm:max-w-[12rem] truncate text-xs font-semibold text-slate-700">
                  {currentBranch?.shortName || currentBranch?.name || 'Campus'}
                </span>
              </div>
            )}

            {/* Academic Session */}
            <div className="hidden md:flex items-center gap-1.5 rounded-xl border border-slate-200/90 bg-slate-50/80 px-2.5 py-1.5">
              <Calendar className="h-3.5 w-3.5 shrink-0 text-sky-500" />
              <select
                value={selectedSession}
                onChange={(e) => {
                  if (e.target.value === '__manage_sessions__') {
                    navigate('/admin/settings/sessions')
                    return
                  }
                  setSelectedSession(e.target.value)
                }}
                aria-label="Academic session"
                className="max-w-[9rem] bg-transparent text-xs font-semibold text-slate-700 focus:outline-none cursor-pointer"
              >
                {sessionOptions.map((session) => (
                  <option key={session} value={session} className="bg-white text-slate-800">
                    {session}
                  </option>
                ))}
                {canAccessModule(currentUser, 'settings') && (
                  <option value="__manage_sessions__" className="bg-white text-[#1765B5] font-semibold">
                    Edit Academic Years...
                  </option>
                )}
              </select>
              {canAccessModule(currentUser, 'settings') && (
                <Link
                  to="/admin/settings/sessions"
                  title="Edit Academic Years"
                  className="rounded-md p-0.5 text-slate-400 hover:bg-white hover:text-[#1765B5] transition-colors"
                >
                  <Settings className="h-3 w-3" />
                </Link>
              )}
            </div>

            <Link
              to="/"
              className="hidden xl:inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-600 hover:bg-slate-50 hover:text-[#1765B5] transition-colors"
            >
              <Home className="h-3.5 w-3.5 text-[#1765B5]" />
              <span>Site</span>
            </Link>

            {/* Notifications */}
            <div className="relative">
              <button
                type="button"
                onClick={() => {
                  setNotificationsOpen(!notificationsOpen)
                  setUserDropdownOpen(false)
                }}
                className={cn(
                  'relative flex h-9 w-9 items-center justify-center rounded-xl border transition-colors cursor-pointer',
                  notificationsOpen
                    ? 'border-[#1765B5] bg-blue-50 text-[#1765B5]'
                    : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50',
                )}
                title="Notifications"
                aria-label="Notifications"
              >
                <Bell className="h-4 w-4" />
                {unreadCount > 0 && (
                  <span className="absolute -top-1 -right-1 flex h-4 w-4 items-center justify-center rounded-full bg-sky-400 text-[9px] font-bold text-white ring-2 ring-white">
                    {unreadCount}
                  </span>
                )}
              </button>

              {notificationsOpen && (
                <>
                  <div
                    className="fixed inset-0 z-40"
                    onClick={() => setNotificationsOpen(false)}
                  />
                  <div className="absolute right-0 mt-2 w-80 sm:w-96 rounded-2xl border border-slate-200 bg-white p-2.5 shadow-xl z-50 animate-modal-pop">
                    <div className="flex items-center justify-between border-b border-slate-100 pb-2 px-1.5">
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-bold text-slate-900">Notifications</span>
                        {unreadCount > 0 && (
                          <span className="rounded-full bg-blue-50 text-[#1765B5] text-[10px] font-semibold px-2 py-0.5">
                            {unreadCount} new
                          </span>
                        )}
                      </div>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => setSoundPanelOpen((prev) => !prev)}
                          className={cn(
                            'inline-flex items-center gap-1 rounded-lg border px-2 py-1 text-[10.5px] font-semibold transition-colors cursor-pointer',
                            soundPanelOpen
                              ? 'border-[#1765B5] bg-blue-50 text-[#1765B5]'
                              : 'border-slate-200 text-slate-600 hover:bg-slate-50',
                          )}
                          title="Configure Custom Notification Sound"
                        >
                          <Volume2 className="h-3 w-3" />
                          <span>Sound</span>
                        </button>
                        <button
                          type="button"
                          onClick={handleMarkAllNotificationsRead}
                          className="text-[11px] font-semibold text-[#1765B5] hover:underline cursor-pointer"
                        >
                          Mark all read
                        </button>
                      </div>
                    </div>

                    {soundPanelOpen && (
                      <div className="my-2 rounded-xl border border-blue-100 bg-slate-50 p-2.5 space-y-2 text-[11px]">
                        <div className="flex items-center justify-between">
                          <span className="font-bold text-slate-800 flex items-center gap-1.5">
                            <Music className="h-3.5 w-3.5 text-[#1765B5]" /> Homework Alert Sound
                          </span>
                          <label className="flex items-center gap-1.5 cursor-pointer text-slate-700 font-semibold">
                            <input
                              type="checkbox"
                              checked={soundSettings.homeworkNotificationsEnabled !== false}
                              onChange={(e) => handleSoundSettingUpdate({ homeworkNotificationsEnabled: e.target.checked })}
                            />
                            <span>Enabled</span>
                          </label>
                        </div>
                        <div className="flex items-center gap-1.5">
                          <select
                            value={soundSettings.soundPreset || 'warm_chime'}
                            onChange={(e) => {
                              const nextPreset = e.target.value
                              handleSoundSettingUpdate({ soundPreset: nextPreset })
                              playNotificationSound({ ...soundSettings, soundPreset: nextPreset }, nextPreset)
                            }}
                            className="flex-1 rounded-lg border border-slate-200 bg-white px-2 py-1.5 text-[11px] font-medium text-slate-800 focus:border-[#1765B5] focus:outline-none"
                          >
                            {NOTIFICATION_SOUND_PRESETS.map((preset) => (
                              <option key={preset.id} value={preset.id}>{preset.label}</option>
                            ))}
                          </select>
                          <button
                            type="button"
                            onClick={() => playNotificationSound(soundSettings, soundSettings.soundPreset || 'warm_chime')}
                            className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 font-semibold text-slate-700 hover:bg-slate-100 cursor-pointer"
                          >
                            <Volume2 className="h-3 w-3 text-[#1765B5]" /> Test
                          </button>
                        </div>
                        <div className="flex items-center justify-between gap-2">
                          <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-dashed border-slate-300 bg-white px-2.5 py-1 font-semibold text-slate-700 hover:bg-slate-100">
                            <Upload className="h-3 w-3 text-[#1765B5]" />
                            <span>{soundSettings.customSoundName ? 'Change Custom Audio' : 'Upload Custom Sound'}</span>
                            <input
                              type="file"
                              accept="audio/*,.mp3,.wav,.ogg,.m4a,.aac"
                              className="hidden"
                              onChange={handleCustomSoundUpload}
                            />
                          </label>
                          {soundSettings.customSoundName && (
                            <span className="truncate text-[10px] text-emerald-700 font-semibold max-w-[130px]" title={soundSettings.customSoundName}>
                              {soundSettings.customSoundName}
                            </span>
                          )}
                        </div>
                        {soundStatusMsg && (
                          <div className="text-[10px] font-semibold text-emerald-700">{soundStatusMsg}</div>
                        )}
                      </div>
                    )}

                    <div className="divide-y divide-slate-100 py-1 max-h-64 overflow-y-auto">
                      {notifications.length === 0 ? (
                        <div className="px-3 py-4 text-center text-xs text-slate-400">
                          All caught up &mdash; no new alerts.
                        </div>
                      ) : (
                        notifications.map((n) => (
                          <Link
                            key={n.id}
                            to={n.link}
                            onClick={() => {
                              handleMarkNotificationRead(n)
                              setNotificationsOpen(false)
                            }}
                            className={cn(
                              'block p-2.5 rounded-xl text-xs transition-colors hover:bg-slate-50',
                              n.unread ? 'bg-blue-50/40 font-semibold' : 'text-slate-600',
                            )}
                          >
                            <div className="flex items-start justify-between gap-2">
                              <span className="text-slate-800 text-xs leading-snug">{n.title}</span>
                              {n.unread && <span className="h-2 w-2 rounded-full bg-[#1765B5] mt-1 shrink-0" />}
                            </div>
                            {n.message && (
                              <p className="text-[11px] text-slate-500 mt-0.5 font-normal line-clamp-2">{n.message}</p>
                            )}
                            <span className="text-[10.5px] text-slate-400 mt-1 block font-normal">{n.time}</span>
                          </Link>
                        ))
                      )}
                    </div>
                  </div>
                </>
              )}
            </div>

            {/* User Profile */}
            <div className="relative">
              <button
                type="button"
                onClick={() => {
                  setUserDropdownOpen(!userDropdownOpen)
                  setNotificationsOpen(false)
                }}
                className="flex items-center gap-2 rounded-xl border border-slate-200 bg-white p-1 sm:pr-2.5 hover:bg-slate-50 transition-colors cursor-pointer"
              >
                <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-[#0F3A78] font-bold text-xs text-sky-300">
                  {ROLE_SHORT_CODES[currentUser?.role] || 'SA'}
                </div>
                <div className="hidden lg:block text-left leading-tight">
                  <p className="text-xs font-semibold text-slate-800">{currentUser?.displayName || 'Moulavi Inayathullah'}</p>
                  <p className="text-[10px] font-medium text-slate-400">{ROLE_LABELS[currentUser?.role] || 'Super Admin'}</p>
                </div>
                <ChevronDown className="hidden sm:block h-3.5 w-3.5 text-slate-400" />
              </button>

              {userDropdownOpen && (
                <>
                  <div
                    className="fixed inset-0 z-40"
                    onClick={() => setUserDropdownOpen(false)}
                  />
                  <div
                    className="absolute right-0 mt-2 w-64 rounded-2xl border border-slate-200 bg-white p-2 shadow-xl z-50 animate-modal-pop"
                    onClick={() => setUserDropdownOpen(false)}
                  >
                    <div className="border-b border-slate-100 px-3 py-2.5">
                      <p className="text-xs font-bold text-slate-900">{currentUser?.displayName || 'Moulavi A. Inayathullah'}</p>
                      <p className="text-[11px] text-slate-500 font-mono truncate">{adminEmail}</p>
                      <span className="mt-1.5 inline-block rounded-md bg-blue-50 px-2 py-0.5 text-[10px] font-semibold text-[#1765B5]">
                        {ROLE_LABELS[currentUser?.role] || 'Super Admin'}
                      </span>
                    </div>

                    <div className="py-1 space-y-0.5">
                      {currentUser?.role === 'super_admin' && (
                        <Link
                          to="/admin/settings"
                          className="flex items-center gap-2.5 rounded-xl px-2.5 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 hover:text-[#1765B5]"
                        >
                          <Settings className="h-3.5 w-3.5" />
                          School Settings
                        </Link>
                      )}
                      <Link
                        to="/"
                        className="flex items-center gap-2.5 rounded-xl px-2.5 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 hover:text-[#1765B5]"
                      >
                        <Home className="h-3.5 w-3.5" />
                        Public Website
                      </Link>
                    </div>

                    <div className="border-t border-slate-100 pt-1">
                      <button
                        type="button"
                        onClick={handleLogout}
                        className="flex w-full items-center gap-2.5 rounded-xl px-2.5 py-2 text-xs font-semibold text-rose-600 hover:bg-rose-50 cursor-pointer"
                      >
                        <LogOut className="h-3.5 w-3.5" />
                        Sign Out
                      </button>
                    </div>
                  </div>
                </>
              )}
            </div>
          </div>
        </header>

        <main ref={mainRef} className="flex-1 overflow-y-auto bg-[#F4F7FB] p-4 sm:p-5 lg:p-6">
          {canAccessRoute(currentUser, location.pathname) ? (
            <Outlet context={{ selectedBranch, setSelectedBranch: handleBranchChange, currentBranch, branchesList, setBranchesList, branchesLoaded, selectedSession, setSelectedSession, currentUser }} />
          ) : (
            <div className="mx-auto max-w-lg rounded-2xl border border-rose-200 bg-white p-8 text-center shadow-xs">
              <p className="text-xs font-bold uppercase tracking-wider text-rose-600">Access Restricted (403)</p>
              <h1 className="mt-2 text-lg font-bold text-slate-900">You do not have permission to view this page</h1>
              <p className="mt-2 text-xs text-slate-500">
                Your current role ({ROLE_LABELS[currentUser?.role] || currentUser?.role}) does not include access to this module.
              </p>
              <Link
                to={getDefaultAdminRoute(currentUser)}
                className="mt-5 inline-flex items-center gap-1.5 rounded-xl bg-[#0F3A78] px-4 py-2 text-xs font-semibold text-white hover:bg-[#1765B5]"
              >
                Go to Allowed Section
              </Link>
            </div>
          )}
        </main>
      </div>
    </div>
  )
}
