import { useEffect, useMemo, useState } from 'react'
import { useNavigate, useOutletContext } from 'react-router-dom'
import { AnimatePresence, motion } from 'framer-motion'
import {
  ArrowDown,
  ArrowLeftRight,
  ArrowUp,
  BarChart3,
  Bell,
  BookOpen,
  Briefcase,
  ChevronRight,
  Eye,
  EyeOff,
  Home,
  Plus,
  Receipt,
  ShoppingBag,
  Sparkles,
  Target,
  Trash2,
  TrendingUp,
  User,
  Utensils,
  Wallet,
  Zap,
} from 'lucide-react'
import { cn } from '../../lib/utils'
import { fmtDate, money, todayISO } from '../../data/officeAccountingData'
import {
  accountBalance,
  addTransaction,
  deleteTransaction,
  nextVoucherNo,
  useOAStore,
} from '../../data/officeAccountingStore'
import { ConfirmDialog, Field, Modal, ToastHost, inputClass, selectClass, useToast } from './academic/AcademicUI'

const HEAD_ICON_STYLES = [
  { icon: Utensils, bg: 'from-amber-400 to-orange-500' },
  { icon: ShoppingBag, bg: 'from-sky-400 to-blue-600' },
  { icon: Zap, bg: 'from-yellow-400 to-amber-500' },
  { icon: BookOpen, bg: 'from-violet-500 to-purple-600' },
  { icon: Briefcase, bg: 'from-emerald-400 to-teal-600' },
  { icon: Receipt, bg: 'from-pink-500 to-rose-500' },
]

function AnimatedNumber({ value, hidden }) {
  const [display, setDisplay] = useState(Number(value || 0))

  useEffect(() => {
    const target = Number(value || 0)
    const start = display
    const diff = target - start
    if (Math.abs(diff) < 1) {
      setDisplay(target)
      return undefined
    }
    const duration = 550
    const startedAt = performance.now()
    let rafId = 0
    const step = (now) => {
      const elapsed = Math.min(1, (now - startedAt) / duration)
      const eased = 1 - Math.pow(1 - elapsed, 3)
      setDisplay(Math.round(start + diff * eased))
      if (elapsed < 1) rafId = requestAnimationFrame(step)
    }
    rafId = requestAnimationFrame(step)
    return () => cancelAnimationFrame(rafId)
  }, [value])

  if (hidden) return <span>₹ ••,•••</span>
  return <span>{money(display)}</span>
}

function HeroGraphic() {
  const bars = [
    { h: 24, x: 14, delay: 0.08 },
    { h: 36, x: 32, delay: 0.16 },
    { h: 52, x: 50, delay: 0.24 },
  ]
  return (
    <svg viewBox="0 0 150 105" className="h-24 w-36 shrink-0 select-none sm:h-28 sm:w-44" aria-hidden="true">
      <defs>
        <linearGradient id="smBarGrad" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#DDD6FE" stopOpacity="0.95" />
          <stop offset="100%" stopColor="#8B5CF6" stopOpacity="0.45" />
        </linearGradient>
        <linearGradient id="smCoinFace" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#FEF08A" />
          <stop offset="55%" stopColor="#FACC15" />
          <stop offset="100%" stopColor="#CA8A04" />
        </linearGradient>
        <linearGradient id="smArrow" x1="0" y1="1" x2="1" y2="0">
          <stop offset="0%" stopColor="#86EFAC" />
          <stop offset="100%" stopColor="#22C55E" />
        </linearGradient>
      </defs>

      {bars.map((b) => (
        <motion.rect
          key={b.x}
          x={b.x}
          y={94 - b.h}
          width="13"
          rx="3"
          height={b.h}
          fill="url(#smBarGrad)"
          initial={{ scaleY: 0, opacity: 0 }}
          animate={{ scaleY: 1, opacity: 1 }}
          transition={{ duration: 0.55, delay: b.delay, ease: 'easeOut' }}
          style={{ transformOrigin: `${b.x + 6}px 94px` }}
        />
      ))}

      <motion.path
        d="M 10 56 L 38 35 L 58 43 L 96 14"
        fill="none"
        stroke="url(#smArrow)"
        strokeWidth="5"
        strokeLinecap="round"
        strokeLinejoin="round"
        initial={{ pathLength: 0 }}
        animate={{ pathLength: 1 }}
        transition={{ duration: 0.85, delay: 0.25, ease: 'easeOut' }}
      />
      <motion.polygon
        points="100,10 85,13 94,25"
        fill="#4ADE80"
        initial={{ scale: 0, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        transition={{ duration: 0.35, delay: 0.85 }}
      />

      <motion.g
        animate={{ y: [0, -3, 0] }}
        transition={{ duration: 3.2, repeat: Infinity, ease: 'easeInOut' }}
      >
        {[84, 75, 66, 57, 48].map((cy, idx) => (
          <g key={cy}>
            <ellipse cx="116" cy={cy} rx="21" ry="6.5" fill={idx === 4 ? '#FDE047' : '#EAB308'} stroke="#CA8A04" strokeWidth="1" />
            <ellipse cx="116" cy={cy - 2} rx="21" ry="6" fill="url(#smCoinFace)" opacity={idx === 4 ? 1 : 0.9} />
          </g>
        ))}

        <circle cx="88" cy="79" r="18" fill="#CA8A04" />
        <circle cx="86" cy="77" r="17" fill="url(#smCoinFace)" stroke="#FEF08A" strokeWidth="1.5" />
        <text x="86" y="83" textAnchor="middle" fontSize="18" fontWeight="800" fill="#92400E">₹</text>
      </motion.g>
    </svg>
  )
}

function SpentDonut({ percentage }) {
  const clamped = Math.max(0, Math.min(100, Math.round(percentage)))
  const radius = 32
  const circumference = 2 * Math.PI * radius
  const dashOffset = circumference - (clamped / 100) * circumference

  return (
    <div className="relative flex h-24 w-24 items-center justify-center">
      <svg className="h-24 w-24 -rotate-90" viewBox="0 0 80 80">
        <circle cx="40" cy="40" r={radius} fill="none" stroke="#E2E8F0" strokeWidth="9" />
        <motion.circle
          cx="40"
          cy="40"
          r={radius}
          fill="none"
          stroke={clamped > 85 ? '#F43F5E' : '#22C55E'}
          strokeWidth="9"
          strokeLinecap="round"
          strokeDasharray={circumference}
          initial={{ strokeDashoffset: circumference }}
          animate={{ strokeDashoffset: dashOffset }}
          transition={{ duration: 0.9, ease: 'easeOut' }}
        />
      </svg>
      <div className="absolute text-center leading-tight">
        <span className="block text-sm font-extrabold text-slate-900">{clamped}%</span>
        <span className="block text-[10px] font-semibold text-slate-500">Spent</span>
      </div>
    </div>
  )
}

export function AdminAccounting() {
  const navigate = useNavigate()
  const outletCtx = useOutletContext() || {}
  const selectedBranch = outletCtx.selectedBranch || 'all'
  const branchesList = Array.isArray(outletCtx.branchesList) ? outletCtx.branchesList : []
  const { accounts, voucherHeads, transactions, loading } = useOAStore()
  const { toast, notify, clearToast } = useToast()

  const [activeNav, setActiveNav] = useState('home') // 'home' | 'transactions' | 'budgets'
  const [heroSlide, setHeroSlide] = useState(0)
  const [hideBalance, setHideBalance] = useState(false)
  const [selectedMonth, setSelectedMonth] = useState('all')
  const [txTypeFilter, setTxTypeFilter] = useState('All')
  const [viewTx, setViewTx] = useState(null)
  const [deleteTarget, setDeleteTarget] = useState(null)
  const [quickOpen, setQuickOpen] = useState(false)
  const [modalMode, setModalMode] = useState(null) // 'Deposit' | 'Expense' | null
  const [form, setForm] = useState({ date: todayISO(), voucherHeadId: '', accountId: '', amount: '', paymentMethod: 'Cash', referenceNo: '', description: '' })
  const [formErrors, setFormErrors] = useState({})

  const accName = (id) => accounts.find((a) => a.id === id)?.name || 'Main Account'
  const vhInfo = (id) => voucherHeads.find((v) => v.id === id)

  const monthOptions = useMemo(() => {
    const months = new Set(transactions.map((t) => String(t.date || '').slice(0, 7)).filter((m) => /^\d{4}-\d{2}$/.test(m)))
    return [...months].sort().reverse()
  }, [transactions])

  const periodTransactions = useMemo(() => {
    if (selectedMonth === 'all') return transactions
    return transactions.filter((t) => String(t.date || '').startsWith(selectedMonth))
  }, [selectedMonth, transactions])

  const totalIncome = useMemo(
    () => periodTransactions.filter((t) => t.type === 'Deposit').reduce((s, t) => s + Number(t.amount || 0), 0),
    [periodTransactions],
  )
  const totalExpense = useMemo(
    () => periodTransactions.filter((t) => t.type === 'Expense').reduce((s, t) => s + Number(t.amount || 0), 0),
    [periodTransactions],
  )
  const spentPct = totalIncome > 0 ? (totalExpense / totalIncome) * 100 : (totalExpense > 0 ? 100 : 0)

  const accountBalances = useMemo(
    () => accounts.map((a) => ({ ...a, currentBalance: accountBalance(a.id) })),
    [accounts, transactions],
  )
  const totalBalance = accountBalances.reduce((s, a) => s + a.currentBalance, 0)
  const cashBalance = accountBalances.filter((a) => a.accountType === 'Cash').reduce((s, a) => s + a.currentBalance, 0)
  const bankBalance = accountBalances.filter((a) => a.accountType === 'Bank').reduce((s, a) => s + a.currentBalance, 0)

  const slides = useMemo(() => {
    const netDeltaPct = totalIncome > 0 ? (((totalIncome - totalExpense) / totalIncome) * 100).toFixed(1) : '0.0'
    return [
      { label: 'Total Balance', amount: totalBalance, badge: `${Number(netDeltaPct) >= 0 ? '↑' : '↓'} ${netDeltaPct}% surplus ratio` },
      { label: 'Bank Accounts Balance', amount: bankBalance, badge: `${accounts.filter((a) => a.accountType === 'Bank').length} Bank Account(s)` },
      { label: 'Cash in Hand', amount: cashBalance, badge: `${accounts.filter((a) => a.accountType === 'Cash').length} Cash Counter(s)` },
    ]
  }, [accounts, bankBalance, cashBalance, totalBalance, totalExpense, totalIncome])

  const activeSlide = slides[heroSlide] || slides[0]

  const recentTransactions = useMemo(() => {
    const sorted = [...periodTransactions].sort((a, b) => (b.date || '').localeCompare(a.date || '') || String(b.id).localeCompare(String(a.id)))
    const filtered = txTypeFilter === 'All' ? sorted : sorted.filter((t) => t.type === txTypeFilter)
    return activeNav === 'transactions' ? filtered : filtered.slice(0, 6)
  }, [activeNav, periodTransactions, txTypeFilter])

  const openEntryModal = (type) => {
    const heads = voucherHeads.filter((v) => (v.voucherType === (type === 'Deposit' ? 'Income' : 'Expense') || v.voucherType === 'Both') && v.status === 'Active')
    const activeAccs = accounts.filter((a) => a.status === 'Active')
    setForm({
      date: todayISO(),
      voucherHeadId: heads[0]?.id || '',
      accountId: activeAccs[0]?.id || '',
      amount: '',
      paymentMethod: 'Cash',
      referenceNo: '',
      description: '',
    })
    setFormErrors({})
    setQuickOpen(false)
    setModalMode(type)
  }

  const handleSaveEntry = (e) => {
    e.preventDefault()
    const errs = {}
    if (!form.voucherHeadId) errs.voucherHeadId = 'Voucher Head required'
    if (!form.accountId) errs.accountId = 'Account required'
    if (!form.amount || Number(form.amount) <= 0) errs.amount = 'Enter valid amount'
    setFormErrors(errs)
    if (Object.keys(errs).length) return

    const targetBranchId =
      selectedBranch !== 'all'
        ? selectedBranch
        : (branchesList.find((b) => String(b.id) !== 'all')?.id || '1')
    const saved = addTransaction({
      type: modalMode,
      voucherNo: nextVoucherNo(modalMode),
      branchId: targetBranchId,
      date: form.date || todayISO(),
      voucherHeadId: form.voucherHeadId,
      accountId: form.accountId,
      amount: Number(form.amount),
      paymentMethod: form.paymentMethod,
      referenceNo: form.referenceNo,
      description: form.description || (modalMode === 'Deposit' ? 'Quick Income Entry' : 'Quick Expense Entry'),
    })
    notify(`${modalMode} ${saved.voucherNo} recorded (${money(saved.amount)})`)
    setModalMode(null)
  }

  const formatMonthLabel = (ym) => {
    if (ym === 'all') return 'All Time'
    const dt = new Date(`${ym}-01T00:00:00`)
    if (Number.isNaN(dt.getTime())) return ym
    return dt.toLocaleDateString('en-US', { month: 'short', year: 'numeric' })
  }

  const modalHeads = useMemo(
    () => voucherHeads.filter((v) => v.status === 'Active' && (modalMode === 'Deposit' ? v.voucherType !== 'Expense' : v.voucherType !== 'Income')),
    [modalMode, voucherHeads],
  )

  return (
    <div className="mx-auto max-w-4xl space-y-5 pb-24">
      <ToastHost toast={toast} onClose={clearToast} />

      {/* Top Smart Money Header */}
      <motion.header
        initial={{ opacity: 0, y: -12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4 }}
        className="flex flex-wrap items-center justify-between gap-3 rounded-3xl border border-slate-200/80 bg-white px-5 py-4 shadow-sm"
      >
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-end justify-center gap-1 rounded-2xl bg-amber-50 p-2">
            <motion.span animate={{ height: ['10px', '14px', '10px'] }} transition={{ duration: 2.2, repeat: Infinity }} className="w-1.5 rounded-t bg-amber-400" />
            <motion.span animate={{ height: ['16px', '20px', '16px'] }} transition={{ duration: 2.2, delay: 0.2, repeat: Infinity }} className="w-1.5 rounded-t bg-amber-500" />
            <motion.span animate={{ height: ['22px', '18px', '22px'] }} transition={{ duration: 2.2, delay: 0.4, repeat: Infinity }} className="w-1.5 rounded-t bg-yellow-500" />
          </div>
          <div>
            <div className="flex items-center gap-1.5 text-lg font-extrabold tracking-tight text-slate-900">
              <span>Smart</span>
              <span className="bg-gradient-to-r from-violet-600 to-indigo-600 bg-clip-text italic text-transparent">Money</span>
            </div>
            <p className="text-[11px] font-medium text-slate-500">Live Institutional Cashflow & Accounts</p>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => notify(`${transactions.length} synced voucher transaction(s) in MySQL.`)}
            className="relative rounded-full border border-slate-200 bg-slate-50 p-2 text-slate-600 hover:bg-slate-100"
            title="Notifications"
          >
            <Bell className="h-4 w-4" />
            <span className="absolute -right-0.5 -top-0.5 flex h-4 w-4 items-center justify-center rounded-full bg-rose-500 text-[9px] font-bold text-white">
              {Math.min(9, transactions.length)}
            </span>
          </button>
          <div className="flex items-center gap-2 rounded-full border border-slate-200 bg-slate-50 py-1 pl-1 pr-3">
            <span className="flex h-8 w-8 items-center justify-center rounded-full bg-gradient-to-br from-violet-600 to-indigo-600 text-xs font-bold text-white">
              JH
            </span>
            <div className="text-left leading-tight">
              <span className="block text-[11px] font-bold text-slate-800">Hello, Admin 👋</span>
              <span className="block text-[9px] font-medium text-emerald-600">{loading ? 'Syncing...' : 'MySQL Live'}</span>
            </div>
          </div>
        </div>
      </motion.header>

      {/* Hero Purple Balance Card + Carousel */}
      <motion.section
        initial={{ opacity: 0, y: 14 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.45, delay: 0.05 }}
        className="space-y-3"
      >
        <div
          className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-indigo-500 via-violet-600 to-purple-700 p-6 text-white shadow-xl shadow-violet-500/20"
        >
          <div className="pointer-events-none absolute -right-14 -top-14 h-48 w-48 rounded-full bg-white/10 blur-2xl" />
          <div className="pointer-events-none absolute -bottom-16 -left-10 h-44 w-44 rounded-full bg-fuchsia-400/20 blur-2xl" />

          <div className="relative flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
            <AnimatePresence mode="wait">
              <motion.div
                key={heroSlide}
                initial={{ opacity: 0, x: 16 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -16 }}
                transition={{ duration: 0.28 }}
                className="space-y-2.5"
              >
                <div className="flex items-center gap-2 text-sm font-semibold text-violet-100">
                  <span>{activeSlide.label}</span>
                  <button
                    type="button"
                    onClick={() => setHideBalance((v) => !v)}
                    className="rounded-full bg-white/15 p-1 text-white/90 hover:bg-white/25"
                    aria-label={hideBalance ? 'Show balance' : 'Hide balance'}
                  >
                    {hideBalance ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
                  </button>
                </div>

                <div className="text-3xl font-extrabold tracking-tight sm:text-4xl">
                  <AnimatedNumber value={activeSlide.amount} hidden={hideBalance} />
                </div>

                <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-3 py-1 text-xs font-bold text-emerald-800 shadow-sm">
                  <TrendingUp className="h-3.5 w-3.5" />
                  {activeSlide.badge}
                </span>
              </motion.div>
            </AnimatePresence>

            <HeroGraphic />
          </div>
        </div>

        {/* Interactive Slide Dots */}
        <div className="flex items-center justify-center gap-1.5">
          {slides.map((s, idx) => (
            <button
              key={s.label}
              type="button"
              onClick={() => setHeroSlide(idx)}
              aria-label={s.label}
              className={cn(
                'h-2 rounded-full transition-all duration-300',
                heroSlide === idx ? 'w-6 bg-violet-600' : 'w-2 bg-slate-300 hover:bg-slate-400',
              )}
            />
          ))}
        </div>
      </motion.section>

      {/* 4 Colorful Quick Action Cards */}
      <motion.section
        initial={{ opacity: 0, y: 14 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.45, delay: 0.1 }}
        className="grid grid-cols-2 gap-3 sm:grid-cols-4"
      >
        {[
          { label: 'Add Expense', icon: Plus, grad: 'from-violet-500 to-indigo-600', onClick: () => openEntryModal('Expense') },
          { label: 'Add Income', icon: ArrowDown, grad: 'from-emerald-400 to-green-600', onClick: () => openEntryModal('Deposit') },
          { label: 'Reports', icon: BarChart3, grad: 'from-amber-400 to-orange-500', onClick: () => navigate('/admin/reports') },
          { label: 'Accounts', icon: Target, grad: 'from-pink-500 to-rose-500', onClick: () => setActiveNav((v) => (v === 'budgets' ? 'home' : 'budgets')) },
        ].map((item, idx) => {
          const Icon = item.icon
          return (
            <motion.button
              key={item.label}
              type="button"
              whileHover={{ y: -4, scale: 1.02 }}
              whileTap={{ scale: 0.97 }}
              transition={{ type: 'spring', stiffness: 320, damping: 20, delay: idx * 0.02 }}
              onClick={item.onClick}
              className="flex flex-col items-center justify-center gap-2 rounded-2xl border border-slate-200/80 bg-white p-4 shadow-sm hover:border-violet-200 hover:shadow-md"
            >
              <span className={cn('flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br text-white shadow-md', item.grad)}>
                <Icon className="h-5 w-5" />
              </span>
              <span className="text-xs font-bold text-slate-800">{item.label}</span>
            </motion.button>
          )
        })}
      </motion.section>

      {/* Budgets / Accounts Expanded Drawer when selected */}
      <AnimatePresence>
        {activeNav === 'budgets' && (
          <motion.section
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            className="overflow-hidden rounded-3xl border border-slate-200/80 bg-white p-5 shadow-sm"
          >
            <div className="mb-3 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Wallet className="h-4 w-4 text-pink-600" />
                <h2 className="text-sm font-extrabold text-slate-900">School Accounts & Balances</h2>
              </div>
              <button
                type="button"
                onClick={() => navigate('/admin/office-accounting/account')}
                className="inline-flex items-center gap-1 text-xs font-bold text-violet-600 hover:underline"
              >
                Manage Accounts <ChevronRight className="h-3.5 w-3.5" />
              </button>
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              {accountBalances.map((acc) => (
                <div key={acc.id} className="flex items-center justify-between rounded-2xl border border-slate-100 bg-slate-50/70 p-3.5">
                  <div>
                    <p className="text-xs font-bold text-slate-900">{acc.name}</p>
                    <p className="font-mono text-[10px] text-slate-500">{acc.accountType} · {acc.accountNumber}</p>
                  </div>
                  <div className="text-right">
                    <p className="text-sm font-extrabold text-emerald-700">{hideBalance ? '₹ ••••' : money(acc.currentBalance)}</p>
                    <span className={cn('text-[10px] font-semibold', acc.status === 'Active' ? 'text-emerald-600' : 'text-slate-400')}>
                      {acc.status}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </motion.section>
        )}
      </AnimatePresence>

      {/* This Month Overview Card */}
      <motion.section
        initial={{ opacity: 0, y: 14 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.45, delay: 0.15 }}
        className="rounded-3xl border border-slate-200/80 bg-white p-5 shadow-sm"
      >
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-base font-extrabold text-slate-900">Period Overview</h2>
          <select
            value={selectedMonth}
            onChange={(e) => setSelectedMonth(e.target.value)}
            className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-bold text-slate-700 outline-none focus:border-violet-500"
          >
            <option value="all">All Time</option>
            {monthOptions.map((m) => (
              <option key={m} value={m}>{formatMonthLabel(m)}</option>
            ))}
          </select>
        </div>

        <div className="grid grid-cols-1 items-center gap-3 sm:grid-cols-3">
          <motion.div
            whileHover={{ scale: 1.02 }}
            className="rounded-2xl border border-emerald-100 bg-emerald-50/70 p-4"
          >
            <div className="flex items-center gap-2 text-xs font-bold text-slate-700">
              <span className="flex h-6 w-6 items-center justify-center rounded-full bg-emerald-200/80 text-emerald-700">
                <ArrowDown className="h-3.5 w-3.5" />
              </span>
              Income
            </div>
            <p className="mt-2 text-xl font-extrabold text-emerald-700">
              {hideBalance ? '₹ ••••' : money(totalIncome)}
            </p>
          </motion.div>

          <motion.div
            whileHover={{ scale: 1.02 }}
            className="rounded-2xl border border-rose-100 bg-rose-50/70 p-4"
          >
            <div className="flex items-center gap-2 text-xs font-bold text-slate-700">
              <span className="flex h-6 w-6 items-center justify-center rounded-full bg-rose-200/80 text-rose-600">
                <ArrowUp className="h-3.5 w-3.5" />
              </span>
              Expense
            </div>
            <p className="mt-2 text-xl font-extrabold text-rose-600">
              {hideBalance ? '₹ ••••' : money(totalExpense)}
            </p>
          </motion.div>

          <div className="flex items-center justify-center">
            <SpentDonut percentage={spentPct} />
          </div>
        </div>
      </motion.section>

      {/* Recent Transactions Card */}
      <motion.section
        initial={{ opacity: 0, y: 14 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.45, delay: 0.2 }}
        className="rounded-3xl border border-slate-200/80 bg-white p-5 shadow-sm"
      >
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <h2 className="text-base font-extrabold text-slate-900">
              {activeNav === 'transactions' ? 'All Recorded Transactions' : 'Recent Transactions'}
            </h2>
            <div className="flex gap-1 rounded-xl bg-slate-100 p-1 text-[10px] font-bold">
              {['All', 'Deposit', 'Expense'].map((tab) => (
                <button
                  key={tab}
                  type="button"
                  onClick={() => setTxTypeFilter(tab)}
                  className={cn(
                    'rounded-lg px-2.5 py-1 transition',
                    txTypeFilter === tab ? 'bg-white text-violet-700 shadow-xs' : 'text-slate-500 hover:text-slate-700',
                  )}
                >
                  {tab === 'Deposit' ? 'Income' : tab}
                </button>
              ))}
            </div>
          </div>

          <button
            type="button"
            onClick={() => navigate('/admin/office-accounting/all-transactions')}
            className="inline-flex items-center gap-1 text-xs font-bold text-violet-600 hover:text-violet-800"
          >
            View All <ChevronRight className="h-3.5 w-3.5" />
          </button>
        </div>

        <div className="space-y-2.5">
          {recentTransactions.map((t, index) => {
            const style = HEAD_ICON_STYLES[index % HEAD_ICON_STYLES.length]
            const Icon = style.icon
            const vh = vhInfo(t.voucherHeadId)
            const isIncome = t.type === 'Deposit'
            return (
              <motion.div
                key={t.id}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.25, delay: Math.min(index * 0.04, 0.24) }}
                whileHover={{ scale: 1.008 }}
                className="flex items-center justify-between gap-3 rounded-2xl border border-slate-100 bg-slate-50/60 px-3.5 py-3 hover:border-violet-200 hover:bg-white"
              >
                <button
                  type="button"
                  onClick={() => setViewTx(t)}
                  className="flex min-w-0 flex-1 items-center gap-3 text-left"
                >
                  <span className={cn('flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br text-white shadow-sm', style.bg)}>
                    <Icon className="h-5 w-5" />
                  </span>
                  <div className="min-w-0">
                    <p className="truncate text-sm font-bold text-slate-900">{vh?.name || t.description || t.voucherNo}</p>
                    <p className="truncate text-[11px] font-medium text-slate-500">
                      {fmtDate(t.date)} · {t.voucherNo} · {accName(t.accountId)}
                    </p>
                  </div>
                </button>

                <div className="flex shrink-0 items-center gap-2">
                  <span className={cn('text-sm font-extrabold', isIncome ? 'text-emerald-600' : 'text-rose-500')}>
                    {hideBalance ? '₹ ••••' : `${isIncome ? '+ ' : '- '}${money(t.amount)}`}
                  </span>
                  <button
                    type="button"
                    onClick={() => setDeleteTarget(t)}
                    className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                    title="Delete transaction"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </motion.div>
            )
          })}

          {recentTransactions.length === 0 && (
            <div className="rounded-2xl border border-dashed border-slate-200 py-10 text-center text-xs text-slate-400">
              No transactions found for this filter. Tap <strong>+</strong> below to record Income or Expense.
            </div>
          )}
        </div>
      </motion.section>

      {/* Bottom Floating Smart Navigation Dock */}
      <div className="fixed bottom-4 left-1/2 z-30 w-[calc(100%-2rem)] max-w-md -translate-x-1/2">
        <div className="relative flex items-center justify-between rounded-3xl border border-slate-200/90 bg-white/95 px-4 py-2 shadow-2xl backdrop-blur-md">
          {[
            { id: 'home', label: 'Home', icon: Home, action: () => setActiveNav('home') },
            { id: 'transactions', label: 'Transactions', icon: ArrowLeftRight, action: () => setActiveNav('transactions') },
            { id: 'spacer', label: '', icon: null },
            { id: 'reports', label: 'Reports', icon: BarChart3, action: () => navigate('/admin/reports') },
            { id: 'budgets', label: 'Accounts', icon: User, action: () => setActiveNav('budgets') },
          ].map((item) => {
            if (item.id === 'spacer') return <div key="spacer" className="w-12" />
            const Icon = item.icon
            const active = activeNav === item.id
            return (
              <button
                key={item.id}
                type="button"
                onClick={item.action}
                className={cn(
                  'flex flex-col items-center gap-0.5 rounded-2xl px-3 py-1.5 text-[10px] font-bold transition',
                  active ? 'bg-violet-50 text-violet-700' : 'text-slate-500 hover:text-slate-800',
                )}
              >
                <Icon className="h-4 w-4" />
                <span>{item.label}</span>
              </button>
            )
          })}

          <motion.button
            type="button"
            whileHover={{ scale: 1.08 }}
            whileTap={{ scale: 0.92 }}
            onClick={() => setQuickOpen((v) => !v)}
            aria-label="Quick Add Transaction"
            className="absolute -top-6 left-1/2 flex h-14 w-14 -translate-x-1/2 items-center justify-center rounded-full bg-gradient-to-br from-violet-500 to-indigo-600 text-white shadow-lg shadow-violet-500/40 ring-4 ring-white"
          >
            <motion.span animate={{ rotate: quickOpen ? 45 : 0 }} transition={{ duration: 0.2 }}>
              <Plus className="h-6 w-6" />
            </motion.span>
          </motion.button>

          <AnimatePresence>
            {quickOpen && (
              <motion.div
                initial={{ opacity: 0, y: 12, scale: 0.92 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: 12, scale: 0.92 }}
                className="absolute -top-24 left-1/2 flex -translate-x-1/2 gap-2 rounded-2xl border border-slate-200 bg-white p-2 shadow-xl"
              >
                <button
                  type="button"
                  onClick={() => openEntryModal('Deposit')}
                  className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-xl bg-emerald-600 px-3 py-2 text-xs font-bold text-white hover:bg-emerald-700"
                >
                  <ArrowDown className="h-3.5 w-3.5" /> Add Income
                </button>
                <button
                  type="button"
                  onClick={() => openEntryModal('Expense')}
                  className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-xl bg-violet-600 px-3 py-2 text-xs font-bold text-white hover:bg-violet-700"
                >
                  <ArrowUp className="h-3.5 w-3.5" /> Add Expense
                </button>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>

      {/* Add Income / Expense Modal */}
      <Modal
        open={!!modalMode}
        onClose={() => setModalMode(null)}
        title={modalMode === 'Deposit' ? 'Add Income (Deposit)' : 'Add Expense'}
        subtitle="Saved directly to MySQL Office Accounting ledger"
        icon={Sparkles}
        size="md"
        footer={(
          <>
            <button type="button" onClick={() => setModalMode(null)} className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-bold text-slate-600 hover:bg-slate-50">Cancel</button>
            <button type="submit" form="smart-money-entry" className="rounded-xl bg-violet-700 px-4 py-2 text-xs font-bold text-white hover:bg-violet-800">
              Save {modalMode === 'Deposit' ? 'Income' : 'Expense'}
            </button>
          </>
        )}
      >
        <form id="smart-money-entry" onSubmit={handleSaveEntry} className="grid gap-3 sm:grid-cols-2">
          <Field label="Date">
            <input type="date" className={inputClass} value={form.date} onChange={(e) => setForm({ ...form, date: e.target.value })} />
          </Field>
          <Field label="Amount (₹)" required error={formErrors.amount}>
            <input type="number" min="1" className={inputClass} value={form.amount} onChange={(e) => setForm({ ...form, amount: e.target.value })} placeholder="e.g. 2500" />
          </Field>
          <Field label="Category / Voucher Head" required error={formErrors.voucherHeadId}>
            <select className={selectClass} value={form.voucherHeadId} onChange={(e) => setForm({ ...form, voucherHeadId: e.target.value })}>
              <option value="">Select category</option>
              {modalHeads.map((v) => <option key={v.id} value={v.id}>{v.name}</option>)}
            </select>
          </Field>
          <Field label="Account" required error={formErrors.accountId}>
            <select className={selectClass} value={form.accountId} onChange={(e) => setForm({ ...form, accountId: e.target.value })}>
              <option value="">Select account</option>
              {accounts.filter((a) => a.status === 'Active').map((a) => <option key={a.id} value={a.id}>{a.name}</option>)}
            </select>
          </Field>
          <Field label="Payment Method">
            <select className={selectClass} value={form.paymentMethod} onChange={(e) => setForm({ ...form, paymentMethod: e.target.value })}>
              <option>Cash</option>
              <option>UPI</option>
              <option>Bank Transfer</option>
              <option>Cheque</option>
              <option>Other</option>
            </select>
          </Field>
          <Field label="Reference No (optional)">
            <input className={inputClass} value={form.referenceNo} onChange={(e) => setForm({ ...form, referenceNo: e.target.value })} placeholder="UPI / Ref" />
          </Field>
          <div className="sm:col-span-2">
            <Field label="Description">
              <textarea rows={2} className={inputClass} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} placeholder="Transaction notes..." />
            </Field>
          </div>
        </form>
      </Modal>

      {/* View Transaction Details Modal */}
      <Modal
        open={!!viewTx}
        onClose={() => setViewTx(null)}
        title={viewTx ? `${viewTx.type} Voucher — ${viewTx.voucherNo}` : 'Transaction'}
        size="sm"
        footer={<button type="button" onClick={() => setViewTx(null)} className="rounded-xl bg-slate-100 px-4 py-2 text-xs font-bold text-slate-700 hover:bg-slate-200">Close</button>}
      >
        {viewTx && (
          <div className="grid grid-cols-2 gap-2.5 text-xs text-slate-700">
            <p><span className="font-bold text-slate-400 block text-[10px] uppercase">Type</span>{viewTx.type === 'Deposit' ? 'Income' : 'Expense'}</p>
            <p><span className="font-bold text-slate-400 block text-[10px] uppercase">Amount</span><strong className={viewTx.type === 'Deposit' ? 'text-emerald-700' : 'text-rose-600'}>{money(viewTx.amount)}</strong></p>
            <p><span className="font-bold text-slate-400 block text-[10px] uppercase">Category</span>{vhInfo(viewTx.voucherHeadId)?.name || '—'}</p>
            <p><span className="font-bold text-slate-400 block text-[10px] uppercase">Account</span>{accName(viewTx.accountId)}</p>
            <p><span className="font-bold text-slate-400 block text-[10px] uppercase">Date</span>{fmtDate(viewTx.date)}</p>
            <p><span className="font-bold text-slate-400 block text-[10px] uppercase">Method</span>{viewTx.paymentMethod}</p>
            <p className="col-span-2"><span className="font-bold text-slate-400 block text-[10px] uppercase">Description</span>{viewTx.description || '—'}</p>
          </div>
        )}
      </Modal>

      <ConfirmDialog
        open={!!deleteTarget}
        onClose={() => setDeleteTarget(null)}
        onConfirm={() => {
          deleteTransaction(deleteTarget.id)
          notify(`Deleted ${deleteTarget.voucherNo}`)
          setDeleteTarget(null)
        }}
        title="Delete Transaction?"
        message={deleteTarget ? `Delete ${deleteTarget.voucherNo} (${money(deleteTarget.amount)}) from MySQL ledger?` : ''}
        confirmLabel="Yes, Delete"
        tone="danger"
      />
    </div>
  )
}
