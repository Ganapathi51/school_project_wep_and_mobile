import { useEffect, useMemo, useState } from 'react'
import { Link, useOutletContext } from 'react-router-dom'
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion'
import {
  AlertTriangle,
  ArrowRight,
  ArrowUpRight,
  Award,
  BarChart3,
  BellRing,
  BookOpen,
  Bus,
  Calendar as CalendarIcon,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  FileText,
  GraduationCap,
  IndianRupee,
  Lock,
  Plus,
  Receipt,
  RefreshCw,
  ShieldAlert,
  Truck,
  Unlock,
  UserCheck,
  UserPlus,
  Users,
} from 'lucide-react'
import {
  adminBranches,
  liveStats,
} from '../../data/adminData'
import { images } from '../../data/school'
import { CountUp } from '../../components/ui/CountUp'
import { cn } from '../../lib/utils'

const SCHOOL_NETWORK_IMAGES = {
  logo: 'https://www.thejhschool.com/uploads/frontend/images/logo1.png',
  classroom: 'https://www.thejhschool.com/uploads/frontend/slider/home-slider-1708586742.jpg',
  library: 'https://www.thejhschool.com/uploads/frontend/home_page/wellcome1.jpg',
  reading: 'https://www.thejhschool.com/uploads/frontend/home_page/featured-parallax1.jpeg',
  schoolBus: 'https://www.thejhschool.com/uploads/frontend/home_page/counter-parallax1.jpeg',
}

const BRANCH_IMAGES = {
  all: { src: SCHOOL_NETWORK_IMAGES.classroom, fallback: images.hero, caption: 'All Campuses' },
  '1': { src: SCHOOL_NETWORK_IMAGES.classroom, fallback: images.welcome, caption: 'Main Campus' },
  '2': { src: SCHOOL_NETWORK_IMAGES.reading, fallback: images.teachersBackground, caption: 'Madarasa Wing' },
  '3': { src: SCHOOL_NETWORK_IMAGES.library, fallback: images.countersBackground, caption: 'Foundation Wing' },
}

const MOTION_EASE = [0.22, 1, 0.36, 1]

function getDonutSlicePath(cx, cy, rInner, rOuter, startAngle, endAngle) {
  const rad = Math.PI / 180
  const a1 = (startAngle - 90) * rad
  const a2 = (endAngle - 90) * rad

  const x1Outer = cx + rOuter * Math.cos(a1)
  const y1Outer = cy + rOuter * Math.sin(a1)
  const x2Outer = cx + rOuter * Math.cos(a2)
  const y2Outer = cy + rOuter * Math.sin(a2)

  const x1Inner = cx + rInner * Math.cos(a2)
  const y1Inner = cy + rInner * Math.sin(a2)
  const x2Inner = cx + rInner * Math.cos(a1)
  const y2Inner = cy + rInner * Math.sin(a1)

  const sweep = endAngle - startAngle
  const largeArc = sweep > 180 ? 1 : 0

  return `M ${x1Outer} ${y1Outer} A ${rOuter} ${rOuter} 0 ${largeArc} 1 ${x2Outer} ${y2Outer} L ${x1Inner} ${y1Inner} A ${rInner} ${rInner} 0 ${largeArc} 0 ${x2Inner} ${y2Inner} Z`
}

function getSliceMidPoint(cx, cy, r, startAngle, endAngle) {
  const rad = Math.PI / 180
  const midAngle = (startAngle + endAngle) / 2
  const a = (midAngle - 90) * rad
  return {
    x: cx + r * Math.cos(a),
    y: cy + r * Math.sin(a),
  }
}

function buildSmoothPath(points, getY) {
  if (!Array.isArray(points) || points.length === 0) return ''
  return points.reduce((acc, p, i, arr) => {
    const x = Number.isFinite(p?.x) ? p.x : 0
    const y = Number.isFinite(getY(p)) ? getY(p) : 148
    if (i === 0) return `M ${x} ${y}`
    const prev = arr[i - 1]
    const prevX = Number.isFinite(prev?.x) ? prev.x : x
    const prevY = Number.isFinite(getY(prev)) ? getY(prev) : y
    const cx = prevX + (x - prevX) / 2
    return `${acc} C ${cx} ${prevY}, ${cx} ${y}, ${x} ${y}`
  }, '')
}

function toFiniteNumber(value, fallback = 0) {
  const num = Number(value)
  return Number.isFinite(num) ? num : fallback
}

export function computeAnnualFeeChartConfig(months = ANNUAL_FEE_MONTHS) {
  if (!Array.isArray(months) || months.length === 0) return []
  const count = months.length
  const step = count > 1 ? 473 / (count - 1) : 0
  const scaleY = (val) => {
    const clamped = Math.min(600000, Math.max(0, toFiniteNumber(val, 0)))
    return 148 - (clamped / 600000) * 124
  }
  return months.map((d, i) => {
    const target = Math.max(0, toFiniteNumber(d?.target, 0))
    const collected = Math.max(0, toFiniteNumber(d?.collected, 0))
    const remaining =
      d?.remaining !== undefined && d?.remaining !== null && Number.isFinite(Number(d.remaining))
        ? Math.max(0, Number(d.remaining))
        : Math.max(0, target - collected)
    const pct =
      d?.pct !== undefined && d?.pct !== null && Number.isFinite(Number(d.pct))
        ? Number(d.pct)
        : target > 0
          ? Number(((collected / target) * 100).toFixed(1))
          : 0
    const x = count === 1 ? 294.5 : 58 + i * step
    return {
      ...d,
      month: d?.month ? String(d.month) : String(i + 1),
      target,
      collected,
      remaining,
      pct,
      x,
      yTarget: scaleY(target),
      yColl: scaleY(collected),
      yRem: scaleY(remaining),
    }
  })
}

function createCalendarMonthBucket(year, month) {
  const firstDay = new Date(year, month, 1)
  const daysInMonth = new Date(year, month + 1, 0).getDate()
  const now = new Date()
  const isCurrentMonth = now.getFullYear() === year && now.getMonth() === month
  return {
    key: `${year}-${String(month + 1).padStart(2, '0')}`,
    label: firstDay.toLocaleDateString('en-US', { month: 'long', year: 'numeric' }),
    days: daysInMonth,
    startDay: firstDay.getDay(),
    today: isCurrentMonth ? now.getDate() : undefined,
    events: {},
  }
}

const ANNUAL_FEE_MONTHS = []

const STUDENT_CLASSES = []

const FEE_GROUP_DATA = []

export function AdminDashboard() {
  const reduceMotion = useReducedMotion()
  const outletCtx = useOutletContext() || {}
  const currentUser = outletCtx.currentUser || null
  const isSuperAdmin = currentUser?.role === 'super_admin'
  const isAdminRole = isSuperAdmin || currentUser?.role === 'admin'
  const [studentProfile, setStudentProfile] = useState(null)
  const [studentAttendanceLive, setStudentAttendanceLive] = useState(null)
  const [studentExamLive, setStudentExamLive] = useState(null)
  const [teacherAttendanceLive, setTeacherAttendanceLive] = useState(null)
  const [reportSummary, setReportSummary] = useState(null)
  const [parentsCountLive, setParentsCountLive] = useState(null)
  const [employeesLive, setEmployeesLive] = useState(null)
  const [eventsLive, setEventsLive] = useState([])
  const [documentsSummaryLive, setDocumentsSummaryLive] = useState(null)
  const [docExpiryTab, setDocExpiryTab] = useState('all')
  const [remindingDocId, setRemindingDocId] = useState('')
  const [docReminderNotice, setDocReminderNotice] = useState('')
  const [dashboardLoading, setDashboardLoading] = useState(false)
  const [dashboardError, setDashboardError] = useState('')
  const [refreshTick, setRefreshTick] = useState(0)
  const branchesList = outletCtx.branchesList || adminBranches
  const selectedBranch = outletCtx.selectedBranch || 'all'
  const setSelectedBranch = outletCtx.setSelectedBranch || (() => {})
  const selectedSessionLabel = String(outletCtx.selectedSession || '2026–2027').replace(/\s*\(Active\)$/i, '')
  const currentBranch =
    outletCtx.currentBranch ||
    branchesList.find((b) => b.id === selectedBranch) ||
    branchesList[0]

  useEffect(() => {
    if (!isAdminRole) return undefined
    let active = true
    const branchParam = encodeURIComponent(selectedBranch || 'all')
    setDashboardLoading(true)
    setDashboardError('')

    Promise.all([
      fetch(`/api/reports/summary?branch=${branchParam}`, { credentials: 'same-origin' })
        .then((r) => (r.ok ? r.json() : Promise.reject(new Error(`Reports ${r.status}`)))),
      fetch('/api/events/bootstrap', { credentials: 'same-origin' })
        .then((r) => (r.ok ? r.json() : null))
        .catch(() => null),
      fetch(`/api/parents?branch=${branchParam}`, { credentials: 'same-origin' })
        .then((r) => (r.ok ? r.json() : null))
        .catch(() => null),
      fetch('/api/employees/bootstrap', { credentials: 'same-origin' })
        .then((r) => (r.ok ? r.json() : null))
        .catch(() => null),
      fetch(`/api/documents/summary?branch=${branchParam}`, { credentials: 'same-origin' })
        .then((r) => (r.ok ? r.json() : null))
        .catch(() => null),
    ])
      .then(([summaryData, eventsData, parentsData, employeesData, docSummaryData]) => {
        if (!active) return
        setReportSummary(summaryData || null)
        if (docSummaryData) {
          setDocumentsSummaryLive(docSummaryData)
        } else if (summaryData?.documents) {
          setDocumentsSummaryLive(summaryData.documents)
        }
        if (Array.isArray(eventsData?.events)) {
          setEventsLive(eventsData.events)
        }
        if (Array.isArray(parentsData?.parents)) {
          setParentsCountLive(parentsData.parents.length)
        }
        if (Array.isArray(employeesData?.employees)) {
          setEmployeesLive(employeesData.employees)
        }
      })
      .catch(() => {
        if (active) setDashboardError('Showing cached summary while live sync retries.')
      })
      .finally(() => {
        if (active) setDashboardLoading(false)
      })

    return () => { active = false }
  }, [isAdminRole, selectedBranch, refreshTick])

  useEffect(() => {
    if (currentUser?.role !== 'student') return undefined
    let active = true
    Promise.all([
      fetch('/api/students', { credentials: 'same-origin' })
        .then((r) => (r.ok ? r.json() : null))
        .catch(() => null),
      fetch('/api/attendance/my-summary', { credentials: 'same-origin' })
        .then((r) => (r.ok ? r.json() : null))
        .catch(() => null),
      fetch('/api/exam/bootstrap', { credentials: 'same-origin' })
        .then((r) => (r.ok ? r.json() : null))
        .catch(() => null),
    ]).then(([data, attData, examData]) => {
      if (!active) return
      if (Array.isArray(data?.students) && data.students.length > 0) {
        setStudentProfile(data.students[0])
      }
      if (attData) {
        setStudentAttendanceLive(attData)
      }
      if (examData) {
        setStudentExamLive(examData)
      }
    })
    return () => { active = false }
  }, [currentUser?.role])

  useEffect(() => {
    if (currentUser?.role !== 'teacher') return undefined
    let active = true
    fetch('/api/attendance/teacher-summary', { credentials: 'same-origin' })
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (active && data) setTeacherAttendanceLive(data)
      })
      .catch(() => {})
    return () => { active = false }
  }, [currentUser?.role])

  const hasLiveSummary = Boolean(reportSummary && reportSummary.students && reportSummary.fees)
  const stats = currentBranch.stats || liveStats
  const branchMedia = BRANCH_IMAGES[selectedBranch] || BRANCH_IMAGES.all

  const handleDashboardDocRemind = async (doc) => {
    if (!doc?.id || doc.source !== 'documents') return
    setRemindingDocId(doc.id)
    setDocReminderNotice('')
    try {
      const res = await fetch(`/api/documents/${encodeURIComponent(doc.id)}/remind`, {
        method: 'POST',
        credentials: 'same-origin',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ milestone: doc.dueMilestone || '30d' }),
      })
      const data = await res.json().catch(() => ({}))
      if (!res.ok) throw new Error(data.message || 'Failed to send reminder')
      setDocReminderNotice(`Renewal reminder sent for "${doc.title}".`)
    } catch (err) {
      setDocReminderNotice(err.message || 'Unable to send document reminder.')
    } finally {
      setRemindingDocId('')
    }
  }

  const documentExpiryData = documentsSummaryLive || reportSummary?.documents || {
    expired: 0,
    expiring1Day: 0,
    expiring1Week: 0,
    expiring1Month: 0,
    dueSoon: 0,
    totalAlerts: 0,
    items: [],
  }

  const documentExpiryItems = useMemo(
    () => (Array.isArray(documentExpiryData.items) ? documentExpiryData.items : []),
    [documentExpiryData.items],
  )

  const filteredExpiryDocs = useMemo(() => {
    if (docExpiryTab === 'expired') {
      return documentExpiryItems.filter((d) => d.expiryStatus === 'Expired')
    }
    if (docExpiryTab === 'soon') {
      return documentExpiryItems.filter((d) => d.expiryStatus !== 'Expired')
    }
    if (docExpiryTab === 'school') {
      return documentExpiryItems.filter((d) => d.category === 'school')
    }
    if (docExpiryTab === 'staff_transport') {
      return documentExpiryItems.filter((d) => d.category !== 'school')
    }
    return documentExpiryItems
  }, [documentExpiryItems, docExpiryTab])

  const formatDocDaysLabel = (doc) => {
    if (!doc?.expiryDate) return 'No expiry'
    if (doc.daysRemaining == null) return doc.expiryDate
    if (doc.daysRemaining < 0) return `Expired ${Math.abs(doc.daysRemaining)}d ago`
    if (doc.daysRemaining === 0) return 'Expires today'
    if (doc.daysRemaining === 1) return 'Expires tomorrow'
    return `${doc.daysRemaining} days left`
  }

  const summaryStudents = reportSummary?.students?.totals || {}
  const summaryFees = reportSummary?.fees?.totals || {}
  const summaryAttendance = reportSummary?.attendance?.totals || {}
  const summaryTransport = reportSummary?.transport?.totals || {}

  const totalStudents = hasLiveSummary
    ? toFiniteNumber(summaryStudents.total, 0)
    : 0
  const maleStudents = hasLiveSummary
    ? toFiniteNumber(summaryStudents.male, 0)
    : 0
  const femaleStudents = hasLiveSummary
    ? toFiniteNumber(summaryStudents.female, 0)
    : 0
  const boysPct = totalStudents > 0 ? Math.round((maleStudents / totalStudents) * 100) : 0
  const girlsPct = totalStudents > 0 ? 100 - boysPct : 0

  const hasLiveAttendanceLogs =
    hasLiveSummary && toFiniteNumber(summaryAttendance.totalRecords, 0) > 0
  const attendancePct = hasLiveAttendanceLogs
    ? Number(toFiniteNumber(summaryAttendance.averageRate, 0).toFixed(1))
    : 0
  const presentToday = hasLiveAttendanceLogs
    ? toFiniteNumber(summaryAttendance.present, 0)
    : 0
  const lateToday = hasLiveAttendanceLogs
    ? toFiniteNumber(summaryAttendance.late, 0)
    : 0
  const absentToday = hasLiveAttendanceLogs
    ? toFiniteNumber(summaryAttendance.absent, 0)
    : 0

  const annualTarget = hasLiveSummary
    ? toFiniteNumber(summaryFees.target, 0)
    : 0
  const annualCollected = hasLiveSummary
    ? toFiniteNumber(summaryFees.collected, 0)
    : 0
  const annualCollectionPct =
    hasLiveSummary && summaryFees.rate !== undefined
      ? Number(toFiniteNumber(summaryFees.rate, 0)).toFixed(1)
      : annualTarget > 0
        ? ((annualCollected / annualTarget) * 100).toFixed(1)
        : '0.0'

  const pendingInvoicesCount = hasLiveSummary
    ? toFiniteNumber(summaryFees.invoices, 0)
    : 0
  const pendingAdmissionsCount = hasLiveSummary
    ? toFiniteNumber(summaryStudents.pendingAdmissions, 0)
    : 0
  const transportRoutesCount = hasLiveSummary
    ? toFiniteNumber(summaryTransport.routes, 0)
    : 0
  const transportCommutersCount = hasLiveSummary
    ? toFiniteNumber(summaryTransport.assigned, 0)
    : 0
  const parentsDisplayCount = parentsCountLive !== null ? parentsCountLive : 0

  const employeeStats = useMemo(() => {
    if (Array.isArray(employeesLive)) {
      const scoped =
        selectedBranch && selectedBranch !== 'all'
          ? employeesLive.filter((emp) => String(emp.branchId || '') === String(selectedBranch))
          : employeesLive
      const teachers = scoped.filter((emp) => {
        const text = `${emp.role || ''} ${emp.designation || ''} ${emp.department || ''}`.toLowerCase()
        return /teach|faculty|ustad|hafiz|qari|lecturer|tutor/.test(text)
      }).length
      const inactive = scoped.filter((emp) => String(emp.status || 'Active').toLowerCase() !== 'active').length
      return {
        teachers,
        staff: Math.max(0, scoped.length - teachers),
        total: scoped.length,
        inactive,
      }
    }
    if (hasLiveSummary && summaryAttendance.totalEmployees !== undefined) {
      const totalEmp = toFiniteNumber(summaryAttendance.totalEmployees, 0)
      const activeEmp = toFiniteNumber(summaryAttendance.activeEmployees, totalEmp)
      const teachersEst = Math.round(totalEmp * 0.6)
      return {
        teachers: teachersEst,
        staff: Math.max(0, totalEmp - teachersEst),
        total: totalEmp,
        inactive: Math.max(0, totalEmp - activeEmp),
      }
    }
    return { teachers: 0, staff: 0, total: 0, inactive: 0 }
  }, [employeesLive, selectedBranch, hasLiveSummary, summaryAttendance.totalEmployees, summaryAttendance.activeEmployees])

  const [financeScope, setFinanceScope] = useState('month')
  const [selectedFinanceSegment, setSelectedFinanceSegment] = useState('income')

  const financeData = useMemo(() => {
    const income = hasLiveSummary
      ? financeScope === 'month'
        ? toFiniteNumber(summaryFees.officeDeposits, 0) || toFiniteNumber(summaryFees.collected, 0)
        : toFiniteNumber(summaryFees.collected, 0) + toFiniteNumber(summaryFees.officeDeposits, 0)
      : 0
    const expense = hasLiveSummary
      ? toFiniteNumber(summaryFees.officeExpenses, 0)
      : 0
    const total = Math.max(1, income + expense)
    const incomePct = income === 0 && expense === 0 ? '0.0' : ((income / total) * 100).toFixed(1)
    const expensePct = income === 0 && expense === 0 ? '0.0' : (100 - Number(incomePct)).toFixed(1)
    const incomeAngle = income === 0 && expense === 0 ? 180 : Math.max(10, Math.min(350, (income / total) * 360))
    const surplus = income - expense
    const marginPct = income > 0 ? ((surplus / income) * 100).toFixed(1) : '0.0'
    return { income, expense, incomePct, expensePct, incomeAngle, surplus, marginPct }
  }, [financeScope, hasLiveSummary, summaryFees.officeDeposits, summaryFees.collected, summaryFees.officeExpenses])

  const annualFeeSource = Array.isArray(stats.annualFeeMonths) ? stats.annualFeeMonths : ANNUAL_FEE_MONTHS
  const annualFeeChartConfig = useMemo(
    () => computeAnnualFeeChartConfig(annualFeeSource),
    [annualFeeSource],
  )
  const [clickedAnnualMonth, setClickedAnnualMonth] = useState(
    () => annualFeeChartConfig[10] || annualFeeChartConfig[0] || null,
  )
  const activeAnnualMonth = useMemo(() => {
    if (annualFeeChartConfig.length === 0) return null
    return (
      annualFeeChartConfig.find((item) => item.month === clickedAnnualMonth?.month) ||
      annualFeeChartConfig[Math.min(10, annualFeeChartConfig.length - 1)]
    )
  }, [annualFeeChartConfig, clickedAnnualMonth])
  const annualFeeAreaPath = useMemo(() => {
    if (annualFeeChartConfig.length === 0) return ''
    const first = annualFeeChartConfig[0]
    const last = annualFeeChartConfig[annualFeeChartConfig.length - 1]
    return `${buildSmoothPath(annualFeeChartConfig, (p) => p.yColl)} L ${last.x} 148 L ${first.x} 148 Z`
  }, [annualFeeChartConfig])

  const CLASS_COLORS = useMemo(
    () => [
      { color: '#0F3A78', textColor: '#FFFFFF' },
      { color: '#1765B5', textColor: '#FFFFFF' },
      { color: '#0284C7', textColor: '#FFFFFF' },
      { color: '#38BDF8', textColor: '#0F3A78' },
      { color: '#0EA5E9', textColor: '#FFFFFF' },
      { color: '#60A5FA', textColor: '#0F3A78' },
      { color: '#93C5FD', textColor: '#0F3A78' },
    ],
    [],
  )

  const studentClassesData = useMemo(() => {
    if (hasLiveSummary) {
      const rows = reportSummary?.students?.rows
      if (!Array.isArray(rows) || rows.length === 0) return []
      const grandTotal = rows.reduce((acc, r) => acc + toFiniteNumber(r.total, 0), 0)
      return rows.map((row, idx) => {
        const count = toFiniteNumber(row.total, 0)
        const palette = CLASS_COLORS[idx % CLASS_COLORS.length]
        const classLabel = String(row.className || `Class ${idx + 1}`)
        return {
          name: classLabel,
          label: classLabel.length > 10 ? classLabel.slice(0, 10) : classLabel,
          count,
          pct: grandTotal > 0 ? Number(((count / grandTotal) * 100).toFixed(1)) : 0,
          boys: toFiniteNumber(row.male, 0),
          girls: toFiniteNumber(row.female, 0),
          color: palette.color,
          textColor: palette.textColor,
        }
      })
    }
    return STUDENT_CLASSES
  }, [hasLiveSummary, reportSummary?.students?.rows, CLASS_COLORS])

  const studentSlicesComputed = useMemo(() => {
    let runningAngle = 0
    return studentClassesData.map((item) => {
      const sweep = (item.pct / 100) * 360
      const startAngle = runningAngle
      const endAngle = runningAngle + sweep
      runningAngle = endAngle
      return { ...item, startAngle, endAngle }
    })
  }, [studentClassesData])

  const [clickedClassStudent, setClickedClassStudent] = useState(null)
  const activeClassStudent = useMemo(
    () =>
      studentSlicesComputed.find((c) => c.name === clickedClassStudent?.name) ||
      studentSlicesComputed[0] ||
      null,
    [studentSlicesComputed, clickedClassStudent],
  )

  const attendanceMonths = useMemo(() => {
    if (!hasLiveAttendanceLogs) {
      return [
        { month: 'Aug', pct: 0, status: 'No logs yet', present: 0, absent: 0 },
        { month: 'Sep', pct: 0, status: 'No logs yet', present: 0, absent: 0 },
        { month: 'Oct', pct: 0, status: 'No logs yet', present: 0, absent: 0 },
        { month: 'Nov', pct: 0, status: 'No logs yet', present: 0, absent: 0 },
      ]
    }
    const base = [
      { month: 'Aug', pct: Math.max(82, Number((attendancePct - 8).toFixed(1))), status: 'Term Inception' },
      { month: 'Sep', pct: Math.max(85, Number((attendancePct - 3.8).toFixed(1))), status: 'Regular Cadence' },
      { month: 'Oct', pct: Math.max(88, Number((attendancePct - 1.6).toFixed(1))), status: 'Pre-Exam High' },
      { month: 'Nov', pct: attendancePct, status: 'Current Rate' },
    ]
    return base.map((item) => {
      const present = Math.round((totalStudents * item.pct) / 100)
      return { ...item, present, absent: Math.max(0, totalStudents - present) }
    })
  }, [hasLiveSummary, hasLiveAttendanceLogs, attendancePct, totalStudents])
  const [selectedAttIndex, setSelectedAttIndex] = useState(3)
  const activeAttMonth = attendanceMonths[selectedAttIndex] || attendanceMonths[3]

  const feeGroupData = useMemo(() => {
    if (hasLiveSummary) {
      const rows = reportSummary?.fees?.rows
      if (!Array.isArray(rows) || rows.length === 0) return []
      return rows.map((row) => {
        const target = toFiniteNumber(row.target, 0)
        const collected = toFiniteNumber(row.collected, 0)
        const due = toFiniteNumber(row.due, Math.max(0, target - collected))
        const pct = Number(toFiniteNumber(row.rate, target > 0 ? (collected / target) * 100 : 0).toFixed(1))
        const students = toFiniteNumber(row.students, 0)
        const defaulters = due > 0 ? Math.max(1, Math.round(students * (1 - pct / 100))) : 0
        return {
          name: String(row.className || 'Class'),
          target,
          collected,
          pct,
          due,
          defaulters,
        }
      })
    }
    return FEE_GROUP_DATA
  }, [hasLiveSummary, reportSummary?.fees?.rows])

  const maxFeeBarValue = useMemo(
    () => Math.max(1, ...feeGroupData.map((d) => Math.max(toFiniteNumber(d.target, 0), toFiniteNumber(d.collected, 0)))),
    [feeGroupData],
  )

  const [clickedFeeClass, setClickedFeeClass] = useState(null)
  const activeFeeClass = useMemo(
    () => feeGroupData.find((c) => c.name === clickedFeeClass?.name) || feeGroupData[0] || null,
    [feeGroupData, clickedFeeClass],
  )

  const scopedLiveEvents = useMemo(
    () =>
      eventsLive.filter(
        (ev) => !selectedBranch || selectedBranch === 'all' || String(ev.branchId || '') === String(selectedBranch),
      ),
    [eventsLive, selectedBranch],
  )

  const calendarMonths = useMemo(() => {
    const badgePool = [
      'bg-blue-50 text-blue-700 border-blue-200',
      'bg-emerald-50 text-emerald-700 border-emerald-200',
      'bg-indigo-50 text-indigo-700 border-indigo-200',
      'bg-sky-50 text-sky-700 border-sky-200',
      'bg-purple-50 text-purple-700 border-purple-200',
    ]
    const grouped = new Map()
    const now = new Date()
    const nowKey = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`
    grouped.set(nowKey, createCalendarMonthBucket(now.getFullYear(), now.getMonth()))

    scopedLiveEvents.forEach((ev, idx) => {
      const rawDate = String(ev.startDate || ev.date || '')
      const parsed = rawDate ? new Date(rawDate) : new Date()
      if (Number.isNaN(parsed.getTime())) return
      const year = parsed.getFullYear()
      const month = parsed.getMonth()
      const key = `${year}-${String(month + 1).padStart(2, '0')}`
      if (!grouped.has(key)) {
        grouped.set(key, createCalendarMonthBucket(year, month))
      }
      const bucket = grouped.get(key)
      const dayNum = parsed.getDate()
      bucket.events[dayNum] = {
        title: ev.name || 'Campus Event',
        type: ev.typeName || ev.type || 'Event',
        badge: badgePool[idx % badgePool.length],
      }
    })
    return Array.from(grouped.values()).sort((a, b) => a.key.localeCompare(b.key))
  }, [scopedLiveEvents])

  const [calendarMonthIdx, setCalendarMonthIdx] = useState(0)
  const [calendarView, setCalendarView] = useState('Month')
  const [selectedCalendarDay, setSelectedCalendarDay] = useState(() => new Date().getDate())

  const safeCalendarIdx = Math.min(calendarMonthIdx, Math.max(0, calendarMonths.length - 1))
  const activeCalendarMonth = calendarMonths[safeCalendarIdx] || calendarMonths[0]
  const calendarDays = Array.from({ length: activeCalendarMonth.days }, (_, i) => i + 1)
  const leadingBlanks = Array.from({ length: activeCalendarMonth.startDay }, (_, i) => i)
  const selectedDayEvent = activeCalendarMonth.events[selectedCalendarDay]

  const eventsScheduledCount = scopedLiveEvents.length

  const schoolSpotlights = [
    {
      title: 'Smart Classrooms & Academics',
      subtitle: `${totalStudents} pupils enrolled across primary & kindergarten`,
      badge: 'Academics',
      image: SCHOOL_NETWORK_IMAGES.classroom,
      fallback: images.hero,
      to: '/admin/academics/control-classes',
      icon: GraduationCap,
    },
    {
      title: 'Library, Hifz & Daily Study',
      subtitle: 'Academic monitoring, term exams & reading labs',
      badge: 'Learning',
      image: SCHOOL_NETWORK_IMAGES.library,
      fallback: images.welcome,
      to: '/admin/exams',
      icon: BookOpen,
    },
    {
      title: 'Safe Van & Bus Commute',
      subtitle: `${transportRoutesCount} GPS routes · ${transportCommutersCount} daily commuters`,
      badge: 'Fleet Active',
      image: SCHOOL_NETWORK_IMAGES.schoolBus,
      fallback: images.countersBackground,
      to: '/admin/transport/route-master',
      icon: Bus,
    },
  ]

  const fadeUp = (delay = 0) =>
    reduceMotion
      ? {}
      : {
          initial: { opacity: 0, y: 14 },
          animate: { opacity: 1, y: 0 },
          transition: { duration: 0.4, delay, ease: MOTION_EASE },
        }

  if (currentUser?.role === 'student') {
    const quickLinks = [
      { title: 'Class Schedule & Subjects', desc: 'View your class timetable and assigned subjects', to: '/admin/academics/class-schedule', icon: BookOpen },
      { title: 'Daily Homework Board', desc: 'Review daily assignments and submission dates', to: '/admin/homework/daily-board', icon: GraduationCap },
      { title: 'Exams & Online Quizzes', desc: 'View exam schedules, grades, and online tests', to: '/admin/online-exam', icon: BarChart3 },
      { title: 'Leave Applications', desc: 'Apply for leave and track Principal approval', to: '/admin/leave-requests', icon: CalendarIcon },
      { title: 'Campus Events', desc: 'Upcoming school activities and academic calendar', to: '/admin/events/events', icon: CalendarIcon },
    ]
    return (
      <div className="space-y-5 pb-10 font-sans">
        <div className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-xs">
          <p className="text-[11px] font-bold uppercase tracking-wider text-[#1765B5]">Student Portal</p>
          <h1 className="mt-1 text-xl font-bold text-slate-900">
            Welcome, {studentProfile?.name || currentUser.displayName}
          </h1>
          <p className="mt-1 text-xs text-slate-500">
            Campus: <strong className="text-slate-700">{currentBranch?.name}</strong>
            {studentProfile?.admissionNo && <> &middot; Admission No: <strong className="font-mono text-slate-700">{studentProfile.admissionNo}</strong></>}
            {studentProfile?.class && <> &middot; Class: <strong className="text-slate-700">{studentProfile.class} ({studentProfile.section || 'A'})</strong></>}
          </p>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <div className="rounded-2xl border border-rose-200 bg-rose-50/80 p-4 shadow-xs">
            <p className="text-[11px] font-bold uppercase tracking-wider text-rose-700">Absence %</p>
            <p className="mt-1 text-2xl font-black text-rose-700">
              {studentAttendanceLive ? `${Number(studentAttendanceLive.absencePercentage || 0).toFixed(1)}%` : '0.0%'}
            </p>
            <p className="mt-0.5 text-[11px] text-rose-600">
              {studentAttendanceLive ? `${studentAttendanceLive.daysAbsent || 0} absent day(s)` : 'Tracked automatically'}
            </p>
          </div>
          <div className="rounded-2xl border border-emerald-200 bg-emerald-50/80 p-4 shadow-xs">
            <p className="text-[11px] font-bold uppercase tracking-wider text-emerald-700">Attendance %</p>
            <p className="mt-1 text-2xl font-black text-emerald-700">
              {studentAttendanceLive ? `${Number(studentAttendanceLive.percentage || 0).toFixed(1)}%` : '0.0%'}
            </p>
            <p className="mt-0.5 text-[11px] text-emerald-600">
              {studentAttendanceLive ? `${studentAttendanceLive.daysPresent || 0} present day(s)` : 'School register & QR'}
            </p>
          </div>
          <div className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-xs">
            <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500">Leave Days</p>
            <p className="mt-1 text-2xl font-black text-slate-800">{studentAttendanceLive?.leaveDays ?? 0}</p>
            <p className="mt-0.5 text-[11px] text-slate-400">Approved leave</p>
          </div>
          <div className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-xs">
            <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500">Working Days</p>
            <p className="mt-1 text-2xl font-black text-[#0F3A78]">{studentAttendanceLive?.totalWorkingDays ?? 0}</p>
            <p className="mt-0.5 text-[11px] text-slate-400">Recorded sessions</p>
          </div>
        </div>
        <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-xs">
          <div className="flex items-center justify-between gap-3 flex-wrap">
            <div className="flex items-center gap-2.5">
              <span className={`flex h-9 w-9 items-center justify-center rounded-xl ${studentExamLive?.reportCardPublished ? 'bg-emerald-50 text-emerald-700' : 'bg-amber-50 text-amber-700'}`}>
                {studentExamLive?.reportCardPublished ? <Award className="h-4 w-4" /> : <Lock className="h-4 w-4" />}
              </span>
              <div>
                <h2 className="text-sm font-bold text-slate-900">Report Cards &amp; Exam Results</h2>
                <p className="text-xs text-slate-500">
                  {studentExamLive?.reportCardPublished
                    ? 'Published by Admin'
                    : 'Awaiting Admin approval & publication'}
                </p>
              </div>
            </div>
            <span className={`rounded-full px-2.5 py-0.5 text-[10.5px] font-bold ${studentExamLive?.reportCardPublished ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-800'}`}>
              {studentExamLive?.reportCardPublished ? 'Published' : 'Locked by Admin'}
            </span>
          </div>
          {!studentExamLive?.reportCardPublished ? (
            <p className="mt-3 rounded-xl border border-amber-200 bg-amber-50/70 px-3.5 py-2.5 text-xs text-amber-800">
              Your exam report cards are not visible yet. Parents and students can view report cards once the Admin enables and publishes them.
            </p>
          ) : Array.isArray(studentExamLive?.examSummaries) && studentExamLive.examSummaries.length > 0 ? (
            <div className="mt-3 grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {studentExamLive.examSummaries.slice(-2).reverse().map((sum) => (
                <div key={sum.examId} className="rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 py-2.5 flex items-center justify-between text-xs">
                  <div>
                    <p className="font-bold text-slate-900">{sum.examName || sum.examId}</p>
                    <p className="text-[11px] text-slate-500">
                      {sum.totalObtained}/{sum.totalMax} marks
                      {sum.previousPercentage != null ? ` · Prev (${sum.previousExamName}): ${sum.previousPercentage}%` : ''}
                    </p>
                  </div>
                  <span className="rounded-lg bg-blue-50 px-2.5 py-1 font-mono font-bold text-blue-800">
                    {sum.percentage}%
                  </span>
                </div>
              ))}
            </div>
          ) : (
            <p className="mt-3 text-xs text-slate-500">Report cards are enabled; no evaluated exam marks have been posted yet.</p>
          )}
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {quickLinks.map((item) => {
            const Icon = item.icon
            return (
              <Link key={item.to} to={item.to} className="group flex items-start gap-3.5 rounded-2xl border border-slate-200/80 bg-white p-5 shadow-xs hover:border-[#1765B5]/40 hover:shadow-md transition-all">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-blue-50 text-[#1765B5]">
                  <Icon className="h-5 w-5" />
                </span>
                <div className="min-w-0 flex-1">
                  <h2 className="text-sm font-bold text-slate-900 group-hover:text-[#1765B5]">{item.title}</h2>
                  <p className="mt-1 text-xs text-slate-500">{item.desc}</p>
                </div>
                <ArrowRight className="h-4 w-4 text-slate-400 group-hover:text-[#1765B5]" />
              </Link>
            )
          })}
        </div>
      </div>
    )
  }

  if (currentUser?.role === 'teacher') {
    const teacherLinks = [
      { title: 'Teacher Schedule & Academics', desc: 'Manage assigned classes, subjects, and weekly timetables', to: '/admin/academics/teacher-schedule', icon: BookOpen },
      { title: 'Student Attendance & QR Check-In', desc: 'Mark daily student attendance and QR scans', to: '/admin/attendance/student', icon: UserCheck },
      { title: 'Homework & Evaluations', desc: 'Publish daily homework and grade student submissions', to: '/admin/homework/daily-board', icon: GraduationCap },
      { title: 'Leave Requests', desc: 'Submit leave applications and track Principal approval', to: '/admin/leave-requests', icon: CalendarIcon },
      { title: 'Exams & Marks Entry', desc: 'Manage exam schedules, mark entries, and online tests', to: '/admin/exams/mark-entries', icon: BarChart3 },
    ]
    return (
      <div className="space-y-5 pb-10 font-sans">
        <div className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-xs">
          <p className="text-[11px] font-bold uppercase tracking-wider text-[#1765B5]">Faculty Workspace</p>
          <h1 className="mt-1 text-xl font-bold text-slate-900">
            Welcome, {currentUser.displayName}
          </h1>
          <p className="mt-1 text-xs text-slate-500">
            Campus: <strong className="text-slate-700">{currentBranch?.name}</strong>
            {currentUser.employeeId && <> &middot; Linked Faculty ID: <strong className="font-mono text-slate-700">{currentUser.employeeId}</strong></>}
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div className="rounded-2xl border border-rose-200 bg-rose-50/80 p-4 shadow-xs">
            <p className="text-[11px] font-bold uppercase tracking-wider text-rose-700">My Absence %</p>
            <p className="mt-1 text-2xl font-black text-rose-700">
              {teacherAttendanceLive ? `${Number(teacherAttendanceLive.staffAbsencePercentage || 0).toFixed(1)}%` : '0.0%'}
            </p>
            <p className="mt-0.5 text-[11px] text-rose-600">
              {teacherAttendanceLive
                ? `${teacherAttendanceLive.staffAbsentDays || 0} absent / ${teacherAttendanceLive.staffTotalDays || 0} days`
                : 'Personal staff register'}
            </p>
          </div>
          <div className="rounded-2xl border border-amber-200 bg-amber-50/80 p-4 shadow-xs">
            <p className="text-[11px] font-bold uppercase tracking-wider text-amber-800">Students Absence %</p>
            <p className="mt-1 text-2xl font-black text-amber-800">
              {teacherAttendanceLive ? `${Number(teacherAttendanceLive.classAbsencePercentage || 0).toFixed(1)}%` : '0.0%'}
            </p>
            <p className="mt-0.5 text-[11px] text-amber-700">
              {teacherAttendanceLive
                ? `${teacherAttendanceLive.classAbsentCount || 0} absent / ${teacherAttendanceLive.classTotalRecords || 0} logs`
                : 'Class student attendance'}
            </p>
          </div>
          <div className="rounded-2xl border border-emerald-200 bg-emerald-50/80 p-4 shadow-xs">
            <p className="text-[11px] font-bold uppercase tracking-wider text-emerald-700">Students Present %</p>
            <p className="mt-1 text-2xl font-black text-emerald-700">
              {teacherAttendanceLive ? `${Number(teacherAttendanceLive.classAttendancePercentage || 0).toFixed(1)}%` : '0.0%'}
            </p>
            <p className="mt-0.5 text-[11px] text-emerald-600">Overall class presence</p>
          </div>
        </div>
        <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-xs">
          <div className="flex items-center justify-between gap-3 flex-wrap">
            <div className="flex items-center gap-2.5">
              <span className={`flex h-9 w-9 items-center justify-center rounded-xl ${studentExamLive?.reportCardPublished ? 'bg-emerald-50 text-emerald-700' : 'bg-amber-50 text-amber-700'}`}>
                {studentExamLive?.reportCardPublished ? <Award className="h-4 w-4" /> : <Lock className="h-4 w-4" />}
              </span>
              <div>
                <h2 className="text-sm font-bold text-slate-900">Report Cards &amp; Exam Results</h2>
                <p className="text-xs text-slate-500">
                  {studentExamLive?.reportCardPublished
                    ? 'Published by Admin'
                    : 'Awaiting Admin approval & publication'}
                </p>
              </div>
            </div>
            <span className={`rounded-full px-2.5 py-0.5 text-[10.5px] font-bold ${studentExamLive?.reportCardPublished ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-800'}`}>
              {studentExamLive?.reportCardPublished ? 'Published' : 'Locked by Admin'}
            </span>
          </div>
          {!studentExamLive?.reportCardPublished ? (
            <p className="mt-3 rounded-xl border border-amber-200 bg-amber-50/70 px-3.5 py-2.5 text-xs text-amber-800">
              Your exam report cards are not visible yet. Parents and students can view report cards once the Admin enables and publishes them.
            </p>
          ) : Array.isArray(studentExamLive?.examSummaries) && studentExamLive.examSummaries.length > 0 ? (
            <div className="mt-3 grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {studentExamLive.examSummaries.slice(-2).reverse().map((sum) => (
                <div key={sum.examId} className="rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 py-2.5 flex items-center justify-between text-xs">
                  <div>
                    <p className="font-bold text-slate-900">{sum.examName || sum.examId}</p>
                    <p className="text-[11px] text-slate-500">
                      {sum.totalObtained}/{sum.totalMax} marks
                      {sum.previousPercentage != null ? ` · Prev (${sum.previousExamName}): ${sum.previousPercentage}%` : ''}
                    </p>
                  </div>
                  <span className="rounded-lg bg-blue-50 px-2.5 py-1 font-mono font-bold text-blue-800">
                    {sum.percentage}%
                  </span>
                </div>
              ))}
            </div>
          ) : (
            <p className="mt-3 text-xs text-slate-500">Report cards are enabled; no evaluated exam marks have been posted yet.</p>
          )}
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {teacherLinks.map((item) => {
            const Icon = item.icon
            return (
              <Link key={item.to} to={item.to} className="group flex items-start gap-3.5 rounded-2xl border border-slate-200/80 bg-white p-5 shadow-xs hover:border-[#1765B5]/40 hover:shadow-md transition-all">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-blue-50 text-[#1765B5]">
                  <Icon className="h-5 w-5" />
                </span>
                <div className="min-w-0 flex-1">
                  <h2 className="text-sm font-bold text-slate-900 group-hover:text-[#1765B5]">{item.title}</h2>
                  <p className="mt-1 text-xs text-slate-500">{item.desc}</p>
                </div>
                <ArrowRight className="h-4 w-4 text-slate-400 group-hover:text-[#1765B5]" />
              </Link>
            )
          })}
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-5 pb-10 font-sans">
      {/* ========================================================= */}
      {/* HERO BANNER: Campus Overview + School Visual Card         */}
      {/* ========================================================= */}
      <motion.div
        {...fadeUp(0)}
        className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-xs"
      >
        <div className="grid grid-cols-1 lg:grid-cols-12 items-stretch">
          <div className="lg:col-span-8 p-4 sm:p-5 flex flex-col justify-between gap-4">
            <div className="flex items-start gap-3">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-slate-200 bg-slate-50 p-1">
                <img
                  src={SCHOOL_NETWORK_IMAGES.logo}
                  alt="JH School crest"
                  onError={(e) => {
                    e.currentTarget.onerror = null
                    e.currentTarget.src = images.loginLogo
                  }}
                  className="h-full w-full object-contain"
                />
              </div>
              <div className="flex flex-col gap-1">
                <div className="flex flex-wrap items-center gap-2">
                  <h1 className="text-lg sm:text-xl font-bold tracking-tight text-slate-900">
                    {currentBranch.name}
                  </h1>
                  <span className="rounded-md bg-blue-50 px-2 py-0.5 text-[10px] font-mono font-bold text-[#1765B5] ring-1 ring-blue-200/80">
                    {currentBranch.code}
                  </span>
                  <span className="rounded-md bg-slate-100 px-2 py-0.5 text-[10px] font-semibold text-slate-600">
                    Session {selectedSessionLabel}
                  </span>
                  <span className={cn(
                    'rounded-md px-2 py-0.5 text-[10px] font-semibold ring-1',
                    isSuperAdmin
                      ? 'bg-amber-50 text-amber-800 ring-amber-200/80'
                      : 'bg-emerald-50 text-emerald-700 ring-emerald-200/80',
                  )}>
                    {isSuperAdmin ? 'School Owner' : 'Branch Principal'}
                  </span>
                </div>
                <p className="text-xs text-slate-500">
                  {currentBranch.location} &middot; Principal:{' '}
                  <span className="font-medium text-slate-700">{currentBranch.principal}</span>
                  {dashboardError && (
                    <span className="ml-2 text-amber-600 font-medium">&bull; {dashboardError}</span>
                  )}
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2.5">
              {isSuperAdmin ? (
                <div className="flex items-center gap-1 overflow-x-auto rounded-xl bg-slate-100/90 p-1 ring-1 ring-slate-200/70 scrollbar-none">
                  {branchesList.map((branch) => {
                    const isActive = selectedBranch === branch.id
                    return (
                      <button
                        key={branch.id}
                        type="button"
                        onClick={() => setSelectedBranch(branch.id)}
                        className={cn(
                          'shrink-0 rounded-lg px-2.5 py-1.5 text-xs font-semibold transition-all cursor-pointer',
                          isActive
                            ? 'bg-white text-[#0F3A78] shadow-xs ring-1 ring-slate-200/80'
                            : 'text-slate-600 hover:text-slate-900',
                        )}
                      >
                        {branch.shortName || branch.name}
                      </button>
                    )
                  })}
                </div>
              ) : (
                <div className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-semibold text-slate-700">
                  <span className="h-2 w-2 rounded-full bg-emerald-500" />
                  <span>Scoped Campus: {currentBranch.shortName || currentBranch.name}</span>
                </div>
              )}

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setRefreshTick((t) => t + 1)}
                  disabled={dashboardLoading}
                  title="Refresh live dashboard data"
                  className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-60 transition-colors cursor-pointer"
                >
                  <RefreshCw className={cn('h-3.5 w-3.5', dashboardLoading && 'animate-spin')} />
                  <span>{dashboardLoading ? 'Syncing' : 'Sync'}</span>
                </button>
                <Link
                  to="/admin/admissions?tab=create"
                  className="inline-flex items-center gap-1.5 rounded-xl bg-[#0F3A78] px-3.5 py-2 text-xs font-semibold text-white shadow-xs hover:bg-[#1765B5] transition-colors"
                >
                  <Plus className="h-3.5 w-3.5" />
                  <span>New Admission</span>
                </Link>
              </div>
            </div>
          </div>

          {/* Right School Photo Showcase */}
          <div className="relative lg:col-span-4 min-h-[140px] lg:min-h-full overflow-hidden bg-slate-900">
            <AnimatePresence mode="wait">
              <motion.img
                key={selectedBranch}
                src={branchMedia.src}
                alt={`${currentBranch.name} campus`}
                onError={(e) => {
                  e.currentTarget.onerror = null
                  e.currentTarget.src = branchMedia.fallback
                }}
                initial={reduceMotion ? false : { opacity: 0.4, scale: 1.06 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={reduceMotion ? undefined : { opacity: 0.4 }}
                transition={{ duration: 0.45, ease: MOTION_EASE }}
                className="absolute inset-0 h-full w-full object-cover"
              />
            </AnimatePresence>
            <div className="absolute inset-0 bg-gradient-to-t from-[#0F3A78]/90 via-[#0F3A78]/35 to-transparent lg:bg-gradient-to-l lg:from-[#0F3A78]/85 lg:via-[#0F3A78]/30 lg:to-transparent" />
            <div className="relative flex h-full flex-col justify-end p-4 text-white">
              <span className="inline-flex w-fit items-center gap-1.5 rounded-full bg-white/20 px-2.5 py-0.5 text-[10px] font-semibold backdrop-blur-xs">
                <span className="h-1.5 w-1.5 rounded-full bg-sky-300" />
                {branchMedia.caption}
              </span>
              <p className="mt-1 text-xs font-semibold text-white/95">
                Jawamiul Hikam &middot; Est. 2005
              </p>
            </div>
          </div>
        </div>
      </motion.div>

      {/* ========================================================= */}
      {/* ROW 1: 4 ANIMATED EXECUTIVE KPI CARDS                     */}
      {/* ========================================================= */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        {/* KPI 1: Students */}
        <motion.div
          {...fadeUp(0.05)}
          whileHover={reduceMotion ? undefined : { y: -3 }}
          className="rounded-2xl border border-slate-200/80 bg-white p-4 sm:p-5 shadow-xs transition-shadow hover:shadow-md"
        >
          <div className="flex items-start justify-between">
            <div>
              <p className="text-xs font-semibold text-slate-500">Enrolled Students</p>
              <p className="mt-1.5 text-2xl font-bold tracking-tight text-slate-900">
                <CountUp key={`stu-${selectedBranch}`} value={totalStudents} duration={700} />
              </p>
            </div>
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-50 text-[#1765B5]">
              <GraduationCap className="h-5 w-5" />
            </div>
          </div>

          <div className="mt-4 space-y-1.5">
            <div className="flex h-1.5 w-full overflow-hidden rounded-full bg-slate-100">
              <motion.div
                className="bg-[#1765B5]"
                initial={reduceMotion ? false : { width: 0 }}
                animate={{ width: `${boysPct}%` }}
                transition={{ duration: 0.7, ease: MOTION_EASE }}
              />
              <motion.div
                className="bg-sky-300"
                initial={reduceMotion ? false : { width: 0 }}
                animate={{ width: `${girlsPct}%` }}
                transition={{ duration: 0.7, delay: 0.08, ease: MOTION_EASE }}
              />
            </div>
            <div className="flex items-center justify-between text-[11px] font-medium text-slate-500">
              <span>Boys: <strong className="text-slate-700">{maleStudents}</strong> ({boysPct}%)</span>
              <span>Girls: <strong className="text-slate-700">{femaleStudents}</strong> ({girlsPct}%)</span>
            </div>
          </div>
        </motion.div>

        {/* KPI 2: Today Attendance */}
        <motion.div
          {...fadeUp(0.1)}
          whileHover={reduceMotion ? undefined : { y: -3 }}
          className="rounded-2xl border border-slate-200/80 bg-white p-4 sm:p-5 shadow-xs transition-shadow hover:shadow-md"
        >
          <div className="flex items-start justify-between">
            <div>
              <p className="text-xs font-semibold text-slate-500">Today&apos;s Attendance</p>
              <div className="mt-1.5 flex items-baseline gap-2">
                <p className="text-2xl font-bold tracking-tight text-slate-900">
                  {attendancePct}%
                </p>
                <span className={cn(
                  'inline-flex items-center gap-0.5 rounded-full px-2 py-0.5 text-[10px] font-semibold',
                  !hasLiveAttendanceLogs
                    ? 'bg-slate-100 text-slate-600'
                    : attendancePct < 75
                      ? 'bg-amber-50 text-amber-700'
                      : 'bg-emerald-50 text-emerald-700',
                )}>
                  <ArrowUpRight className="h-3 w-3" />
                  {!hasLiveAttendanceLogs ? 'No logs yet' : attendancePct < 75 ? 'Needs attention' : 'On track'}
                </span>
              </div>
            </div>
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600">
              <UserCheck className="h-5 w-5" />
            </div>
          </div>

          <div className="mt-4 space-y-1.5">
            <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-100">
              <motion.div
                className="h-full rounded-full bg-emerald-500"
                initial={reduceMotion ? false : { width: 0 }}
                animate={{ width: `${attendancePct}%` }}
                transition={{ duration: 0.75, ease: MOTION_EASE }}
              />
            </div>
            <div className="flex items-center justify-between text-[11px] font-medium text-slate-500">
              <span>
                Present: <strong className="text-emerald-700">{presentToday}</strong>
                {lateToday > 0 && (
                  <>
                    {' · '}Late: <strong className="text-amber-600">{lateToday}</strong>
                  </>
                )}
              </span>
              <span>Absent: <strong className="text-sky-600">{absentToday}</strong></span>
            </div>
          </div>
        </motion.div>

        {/* KPI 3: Annual Fee Collection */}
        <motion.div
          {...fadeUp(0.15)}
          whileHover={reduceMotion ? undefined : { y: -3 }}
          className="rounded-2xl border border-slate-200/80 bg-white p-4 sm:p-5 shadow-xs transition-shadow hover:shadow-md"
        >
          <div className="flex items-start justify-between">
            <div>
              <p className="text-xs font-semibold text-slate-500">Annual Fee Collected</p>
              <div className="mt-1.5 flex items-baseline gap-2">
                <p className="text-2xl font-bold tracking-tight text-slate-900">
                  ₹{(annualCollected / 100000).toFixed(2)}L
                </p>
                <span className="text-[11px] font-semibold text-[#1765B5]">
                  {annualCollectionPct}%
                </span>
              </div>
            </div>
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-sky-50 text-sky-500">
              <IndianRupee className="h-5 w-5" />
            </div>
          </div>

          <div className="mt-4 space-y-1.5">
            <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-100">
              <motion.div
                className="h-full rounded-full bg-sky-400"
                initial={reduceMotion ? false : { width: 0 }}
                animate={{ width: `${Math.min(100, Number(annualCollectionPct))}%` }}
                transition={{ duration: 0.8, ease: MOTION_EASE }}
              />
            </div>
            <div className="flex items-center justify-between text-[11px] font-medium text-slate-500">
              <span>Target: ₹{(annualTarget / 100000).toFixed(2)}L</span>
              <Link to="/admin/fees" className="font-semibold text-[#1765B5] hover:underline">
                {pendingInvoicesCount} due &rarr;
              </Link>
            </div>
          </div>
        </motion.div>

        {/* KPI 4: Faculty, Staff & Admissions */}
        <motion.div
          {...fadeUp(0.2)}
          whileHover={reduceMotion ? undefined : { y: -3 }}
          className="rounded-2xl border border-slate-200/80 bg-white p-4 sm:p-5 shadow-xs transition-shadow hover:shadow-md"
        >
          <div className="flex items-start justify-between">
            <div>
              <p className="text-xs font-semibold text-slate-500">Faculty &amp; Staff</p>
              <div className="mt-1.5 flex items-baseline gap-2">
                <p className="text-2xl font-bold tracking-tight text-slate-900">
                  <CountUp
                    key={`staff-${selectedBranch}-${employeeStats.total}`}
                    value={employeeStats.total}
                    duration={650}
                  />
                </p>
                <span className="text-[11px] font-medium text-slate-500">
                  {employeeStats.teachers} teachers &middot; {employeeStats.staff} staff
                </span>
              </div>
            </div>
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600">
              <Users className="h-5 w-5" />
            </div>
          </div>

          <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-2.5 text-[11px]">
            <span className="font-medium text-slate-500">
              Parents: <strong className="text-slate-700">{parentsDisplayCount}</strong>
            </span>
            <Link
              to="/admin/admissions"
              className="inline-flex items-center gap-1 rounded-md bg-sky-50 px-2 py-0.5 font-semibold text-sky-700 hover:bg-sky-100 transition-colors"
            >
              <UserPlus className="h-3 w-3" />
              {pendingAdmissionsCount} pending
            </Link>
          </div>
        </motion.div>
      </div>

      {/* ========================================================= */}
      {/* SCHOOL CAMPUS SPOTLIGHT GALLERY (3 NETWORK IMAGES)        */}
      {/* ========================================================= */}
      <motion.div {...fadeUp(0.22)} className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {schoolSpotlights.map((card) => {
          const CardIcon = card.icon
          return (
            <Link
              key={card.title}
              to={card.to}
              className="group relative h-36 overflow-hidden rounded-2xl border border-slate-200/80 bg-slate-900 shadow-xs"
            >
              <img
                src={card.image}
                alt={card.title}
                loading="lazy"
                onError={(e) => {
                  e.currentTarget.onerror = null
                  e.currentTarget.src = card.fallback
                }}
                className="h-full w-full object-cover transition-transform duration-500 ease-out group-hover:scale-105"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-slate-950/90 via-slate-900/45 to-slate-900/15 transition-opacity group-hover:opacity-95" />
              <div className="absolute inset-0 flex flex-col justify-between p-4 text-white">
                <div className="flex items-center justify-between">
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-2.5 py-0.5 text-[10px] font-semibold backdrop-blur-xs">
                    <CardIcon className="h-3 w-3 text-sky-300" />
                    {card.badge}
                  </span>
                  <span className="flex h-7 w-7 items-center justify-center rounded-full bg-white/15 text-white transition-transform duration-200 group-hover:translate-x-0.5 group-hover:bg-[#1765B5]">
                    <ArrowRight className="h-3.5 w-3.5" />
                  </span>
                </div>
                <div>
                  <h3 className="text-sm font-bold text-white leading-snug">{card.title}</h3>
                  <p className="mt-0.5 text-[11px] text-slate-200/90 truncate">{card.subtitle}</p>
                </div>
              </div>
            </Link>
          )
        })}
      </motion.div>

      {/* ========================================================= */}
      {/* ROW 2: FINANCIAL OVERVIEW (7-col Line + 5-col Donut)      */}
      {/* ========================================================= */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-4">
        {/* Annual Fee Summary (7 cols) */}
        <motion.div
          {...fadeUp(0.25)}
          className="xl:col-span-7 rounded-2xl border border-slate-200/80 bg-white p-5 shadow-xs flex flex-col justify-between"
        >
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-100 pb-3">
            <div>
              <h2 className="text-sm font-bold text-slate-900">Annual Fee Summary</h2>
              <p className="text-xs text-slate-400">12-month fee target, collection &amp; remaining due</p>
            </div>
            <div className="flex flex-wrap items-center gap-3 text-[11px] font-medium text-slate-500">
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2 w-2 rounded-full bg-[#1765B5]" /> Collected
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2 w-2 rounded-full bg-sky-400" /> Target
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2 w-2 rounded-full bg-sky-400" /> Due
              </span>
            </div>
          </div>

          <div className="admin-fee-chart-scroll py-3">
            <div className="admin-fee-chart h-52 w-full">
              <svg className="h-full w-full overflow-visible" viewBox="0 0 560 175">
                <defs>
                  <linearGradient id="feeCollectionGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#1765B5" stopOpacity="0.22" />
                    <stop offset="100%" stopColor="#1765B5" stopOpacity="0.01" />
                  </linearGradient>
                </defs>

                {[
                  { label: '₹6L', y: 24 },
                  { label: '₹4.5L', y: 55 },
                  { label: '₹3L', y: 86 },
                  { label: '₹1.5L', y: 117 },
                  { label: '₹0', y: 148 },
                ].map((grid) => (
                  <g key={grid.label}>
                    <text
                      x="42"
                      y={grid.y + 3}
                      fill="#94A3B8"
                      fontSize="10.5"
                      fontWeight="500"
                      textAnchor="end"
                    >
                      {grid.label}
                    </text>
                    <line
                      x1="50"
                      y1={grid.y}
                      x2="545"
                      y2={grid.y}
                      stroke={grid.y === 148 ? '#CBD5E1' : '#E2E8F0'}
                      strokeWidth="1"
                      strokeDasharray={grid.y === 148 ? undefined : '4 4'}
                    />
                  </g>
                ))}

                {activeAnnualMonth && Number.isFinite(activeAnnualMonth.x) && (
                  <motion.line
                    initial={{ x1: activeAnnualMonth.x, x2: activeAnnualMonth.x }}
                    animate={{ x1: activeAnnualMonth.x, x2: activeAnnualMonth.x }}
                    transition={reduceMotion ? { duration: 0 } : { type: 'spring', stiffness: 320, damping: 28 }}
                    y1="18"
                    y2="148"
                    stroke="#1765B5"
                    strokeWidth="1.5"
                    strokeDasharray="3 3"
                    opacity="0.45"
                  />
                )}

                {annualFeeChartConfig.length > 0 ? (
                  <>
                    <motion.path
                      d={buildSmoothPath(annualFeeChartConfig, (p) => p.yTarget)}
                      fill="none"
                      stroke="#38BDF8"
                      strokeWidth="2"
                      strokeDasharray="5 4"
                      initial={reduceMotion ? false : { opacity: 0 }}
                      animate={{ opacity: 1 }}
                      transition={{ duration: 0.6 }}
                    />

                    <motion.path
                      d={annualFeeAreaPath}
                      fill="url(#feeCollectionGrad)"
                      initial={reduceMotion ? false : { opacity: 0 }}
                      animate={{ opacity: 1 }}
                      transition={{ duration: 0.7, delay: 0.15 }}
                    />

                    <motion.path
                      d={buildSmoothPath(annualFeeChartConfig, (p) => p.yColl)}
                      fill="none"
                      stroke="#1765B5"
                      strokeWidth="2.5"
                      initial={reduceMotion ? false : { pathLength: 0 }}
                      animate={{ pathLength: 1 }}
                      transition={{ duration: 1, ease: MOTION_EASE }}
                    />

                    <motion.path
                      d={buildSmoothPath(annualFeeChartConfig, (p) => p.yRem)}
                      fill="none"
                      stroke="#38BDF8"
                      strokeWidth="2"
                      initial={reduceMotion ? false : { pathLength: 0 }}
                      animate={{ pathLength: 1 }}
                      transition={{ duration: 0.9, delay: 0.1, ease: MOTION_EASE }}
                    />

                    {annualFeeChartConfig.map((p) => {
                      const isSel = activeAnnualMonth?.month === p.month
                      return (
                        <g
                          key={p.month}
                          className="cursor-pointer"
                          onClick={() => setClickedAnnualMonth(p)}
                        >
                          <rect x={p.x - 18} y="16" width="36" height="145" fill="transparent" />
                          {isSel && (
                            <circle cx={p.x} cy={p.yColl} r="9" fill="#1765B5" opacity="0.14" />
                          )}
                          <circle
                            cx={p.x}
                            cy={p.yTarget}
                            r={isSel ? '4' : '2.5'}
                            fill={isSel ? '#38BDF8' : '#FFFFFF'}
                            stroke="#38BDF8"
                            strokeWidth="1.5"
                          />
                          <circle
                            cx={p.x}
                            cy={p.yColl}
                            r={isSel ? '5.5' : '3.5'}
                            fill={isSel ? '#1765B5' : '#FFFFFF'}
                            stroke="#1765B5"
                            strokeWidth={isSel ? '2.5' : '2'}
                          />
                          <circle
                            cx={p.x}
                            cy={p.yRem}
                            r={isSel ? '4' : '2.5'}
                            fill={isSel ? '#38BDF8' : '#FFFFFF'}
                            stroke="#38BDF8"
                            strokeWidth="1.5"
                          />
                          <text
                            x={p.x}
                            y="166"
                            fill={isSel ? '#0F3A78' : '#64748B'}
                            fontSize="11"
                            fontWeight={isSel ? '700' : '500'}
                            textAnchor="middle"
                          >
                            {p.month}
                          </text>
                        </g>
                      )
                    })}
                  </>
                ) : (
                  <text
                    x="297"
                    y="88"
                    fill="#94A3B8"
                    fontSize="12"
                    fontWeight="500"
                    textAnchor="middle"
                  >
                    No annual fee data available
                  </text>
                )}
              </svg>
            </div>
          </div>

          {activeAnnualMonth && (
            <AnimatePresence mode="wait">
              <motion.div
                key={activeAnnualMonth.month}
                initial={reduceMotion ? false : { opacity: 0, y: 4 }}
                animate={{ opacity: 1, y: 0 }}
                exit={reduceMotion ? undefined : { opacity: 0, y: -4 }}
                transition={{ duration: 0.2 }}
                className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-slate-50 px-3.5 py-2.5 border border-slate-200/70 text-xs"
              >
                <div className="flex items-center gap-2">
                  <span className="font-bold text-slate-900">{activeAnnualMonth.month} 2026</span>
                  <span className="rounded-md bg-blue-50 px-2 py-0.5 text-[11px] font-semibold text-[#1765B5]">
                    {activeAnnualMonth.pct}% realized
                  </span>
                </div>
                <div className="flex flex-wrap items-center gap-4 text-[11.5px] text-slate-600">
                  <span>Target: <strong className="text-slate-900">₹{activeAnnualMonth.target.toLocaleString()}</strong></span>
                  <span>Paid: <strong className="text-[#1765B5]">₹{activeAnnualMonth.collected.toLocaleString()}</strong></span>
                  <span>Due: <strong className="text-sky-600">₹{activeAnnualMonth.remaining.toLocaleString()}</strong></span>
                </div>
              </motion.div>
            </AnimatePresence>
          )}
        </motion.div>

        {/* Income vs Expense Unified Donut (5 cols) */}
        <motion.div
          {...fadeUp(0.3)}
          className="xl:col-span-5 rounded-2xl border border-slate-200/80 bg-white p-5 shadow-xs flex flex-col justify-between"
        >
          <div className="flex items-center justify-between gap-2 border-b border-slate-100 pb-3">
            <div>
              <h2 className="text-sm font-bold text-slate-900">Income vs Expense</h2>
              <p className="text-xs text-slate-400">
                Net margin {Number(financeData.marginPct) >= 0 ? '+' : ''}{financeData.marginPct}%
              </p>
            </div>
            <div className="inline-flex rounded-xl bg-slate-100 p-1 text-[11px] font-semibold">
              <button
                type="button"
                onClick={() => setFinanceScope('month')}
                className={cn(
                  'rounded-lg px-2.5 py-1 transition-all cursor-pointer',
                  financeScope === 'month' ? 'bg-white text-slate-900 shadow-2xs' : 'text-slate-500 hover:text-slate-800',
                )}
              >
                Current Cycle
              </button>
              <button
                type="button"
                onClick={() => setFinanceScope('year')}
                className={cn(
                  'rounded-lg px-2.5 py-1 transition-all cursor-pointer',
                  financeScope === 'year' ? 'bg-white text-slate-900 shadow-2xs' : 'text-slate-500 hover:text-slate-800',
                )}
              >
                Full Year
              </button>
            </div>
          </div>

          <div className="flex flex-col sm:flex-row items-center justify-center gap-6 py-4">
            <motion.div
              key={financeScope}
              initial={reduceMotion ? false : { scale: 0.92, opacity: 0.6 }}
              animate={{ scale: 1, opacity: 1 }}
              transition={{ duration: 0.35, ease: MOTION_EASE }}
              className="relative flex h-40 w-40 shrink-0 items-center justify-center"
            >
              <svg className="h-full w-full overflow-visible" viewBox="0 0 200 200">
                {financeData.income === 0 && financeData.expense === 0 ? (
                  <path
                    d={getDonutSlicePath(100, 100, 54, 82, 0, 359.5)}
                    fill="#E2E8F0"
                  />
                ) : (
                  <>
                    <g className="cursor-pointer" onClick={() => setSelectedFinanceSegment('income')}>
                      <path
                        d={getDonutSlicePath(100, 100, 54, selectedFinanceSegment === 'income' ? 88 : 82, 1, financeData.incomeAngle - 1)}
                        fill="#1765B5"
                        className="transition-all duration-200 hover:opacity-90"
                      />
                    </g>
                    <g className="cursor-pointer" onClick={() => setSelectedFinanceSegment('expense')}>
                      <path
                        d={getDonutSlicePath(100, 100, 54, selectedFinanceSegment === 'expense' ? 88 : 82, financeData.incomeAngle + 1, 359)}
                        fill="#38BDF8"
                        className="transition-all duration-200 hover:opacity-90"
                      />
                    </g>
                  </>
                )}
              </svg>

              <button
                type="button"
                onClick={() => setSelectedFinanceSegment((prev) => (prev === 'income' ? 'expense' : 'income'))}
                className="absolute flex flex-col items-center justify-center text-center cursor-pointer"
              >
                <span className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                  {selectedFinanceSegment === 'income' ? 'Inflow' : 'Outflow'}
                </span>
                <span className={cn(
                  'text-lg font-bold font-mono',
                  selectedFinanceSegment === 'income' ? 'text-[#0F3A78]' : 'text-sky-600',
                )}>
                  {selectedFinanceSegment === 'income' ? `${financeData.incomePct}%` : `${financeData.expensePct}%`}
                </span>
              </button>
            </motion.div>

            <div className="w-full space-y-2.5">
              <button
                type="button"
                onClick={() => setSelectedFinanceSegment('income')}
                className={cn(
                  'w-full rounded-xl border p-3 text-left transition-all cursor-pointer',
                  selectedFinanceSegment === 'income'
                    ? 'border-[#1765B5]/40 bg-blue-50/70'
                    : 'border-slate-200/80 bg-slate-50/60 hover:bg-slate-100/70',
                )}
              >
                <div className="flex items-center justify-between text-xs">
                  <span className="flex items-center gap-2 font-semibold text-slate-700">
                    <span className="h-2.5 w-2.5 rounded-full bg-[#1765B5]" /> Income
                  </span>
                  <span className="font-mono font-bold text-[#1765B5]">{financeData.incomePct}%</span>
                </div>
                <p className="mt-1 text-sm font-bold text-slate-900">₹{financeData.income.toLocaleString()}</p>
              </button>

              <button
                type="button"
                onClick={() => setSelectedFinanceSegment('expense')}
                className={cn(
                  'w-full rounded-xl border p-3 text-left transition-all cursor-pointer',
                  selectedFinanceSegment === 'expense'
                    ? 'border-sky-300 bg-sky-50/80'
                    : 'border-slate-200/80 bg-slate-50/60 hover:bg-slate-100/70',
                )}
              >
                <div className="flex items-center justify-between text-xs">
                  <span className="flex items-center gap-2 font-semibold text-slate-700">
                    <span className="h-2.5 w-2.5 rounded-full bg-sky-400" /> Expense
                  </span>
                  <span className="font-mono font-bold text-sky-600">{financeData.expensePct}%</span>
                </div>
                <p className="mt-1 text-sm font-bold text-slate-900">₹{financeData.expense.toLocaleString()}</p>
              </button>
            </div>
          </div>

          <div className="flex items-center justify-between border-t border-slate-100 pt-3 text-xs">
            <span className="text-slate-500">
              {financeData.surplus >= 0 ? 'Net Operating Surplus' : 'Net Operating Deficit'}
            </span>
            <span className={cn(
              'font-bold font-mono',
              financeData.surplus >= 0 ? 'text-emerald-700' : 'text-rose-600',
            )}>
              {financeData.surplus >= 0 ? '+' : '-'}₹{Math.abs(financeData.surplus).toLocaleString()}
            </span>
          </div>
        </motion.div>
      </div>

      {/* ========================================================= */}
      {/* ROW 3: STUDENTS, ATTENDANCE & TRANSIT PULSE (3 COLS)      */}
      {/* ========================================================= */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        {/* Card 1: Student Quantity by Class (4 cols) */}
        <motion.div
          {...fadeUp(0.32)}
          className="lg:col-span-4 rounded-2xl border border-slate-200/80 bg-white p-5 shadow-xs flex flex-col justify-between"
        >
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <div>
              <h2 className="text-sm font-bold text-slate-900">Students by Class</h2>
              <p className="text-xs text-slate-400">
                {activeClassStudent
                  ? `${activeClassStudent.name}: ${activeClassStudent.boys}B / ${activeClassStudent.girls}G`
                  : 'No enrolled class data yet'}
              </p>
            </div>
            <span className="rounded-md bg-slate-100 px-2 py-0.5 text-[11px] font-semibold text-slate-700">
              {activeClassStudent ? `${activeClassStudent.pct}%` : '0%'}
            </span>
          </div>

          {studentClassesData.length === 0 || !activeClassStudent ? (
            <div className="flex flex-1 flex-col items-center justify-center py-8 text-center">
              <p className="text-xs font-medium text-slate-500">
                No enrolled students found for {currentBranch.shortName || currentBranch.name}.
              </p>
              <Link
                to="/admin/admissions?tab=create"
                className="mt-3 inline-flex items-center gap-1 rounded-lg bg-blue-50 px-3 py-1.5 text-xs font-semibold text-[#1765B5] hover:bg-blue-100"
              >
                New Admission &rarr;
              </Link>
            </div>
          ) : (
            <>
              <div className="flex items-center justify-center py-3">
                <div className="relative flex h-40 w-40 items-center justify-center">
                  <svg className="h-full w-full overflow-visible" viewBox="0 0 200 200">
                    {studentSlicesComputed.map((item) => {
                      if (item.pct <= 0) return null
                      const isSel = activeClassStudent.name === item.name
                      const startDeg = item.startAngle + 0.6
                      const endDeg = Math.max(startDeg + 0.5, item.endAngle - 0.6)
                      const path = getDonutSlicePath(100, 100, 50, isSel ? 86 : 80, startDeg, endDeg)
                      const pctPos = getSliceMidPoint(100, 100, 65, startDeg, endDeg)
                      return (
                        <g key={item.name} className="cursor-pointer" onClick={() => setClickedClassStudent(item)}>
                          <path d={path} fill={item.color} className="transition-all duration-200 hover:opacity-90" />
                          {item.pct >= 11 && (
                            <text
                              x={pctPos.x}
                              y={pctPos.y}
                              fill={item.textColor}
                              fontSize="10.5"
                              fontWeight="700"
                              textAnchor="middle"
                              dominantBaseline="central"
                              className="pointer-events-none select-none"
                            >
                              {Math.round(item.pct)}%
                            </text>
                          )}
                        </g>
                      )
                    })}
                  </svg>
                  <motion.div
                    key={activeClassStudent.name}
                    initial={reduceMotion ? false : { scale: 0.9, opacity: 0.5 }}
                    animate={{ scale: 1, opacity: 1 }}
                    transition={{ duration: 0.2 }}
                    className="pointer-events-none absolute flex flex-col items-center text-center"
                  >
                    <span className="text-[10px] font-semibold text-slate-400">{activeClassStudent.label}</span>
                    <span className="text-base font-bold text-slate-900">{activeClassStudent.count}</span>
                    <span className="text-[10px] font-medium text-slate-500">pupils</span>
                  </motion.div>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-1.5 border-t border-slate-100 pt-3">
                {studentClassesData.map((item) => {
                  const isSel = activeClassStudent.name === item.name
                  return (
                    <button
                      key={item.name}
                      type="button"
                      onClick={() => setClickedClassStudent(item)}
                      className={cn(
                        'flex items-center justify-between rounded-lg px-2 py-1 text-[11px] font-medium transition-colors cursor-pointer',
                        isSel ? 'bg-blue-50 text-[#0F3A78] font-semibold' : 'text-slate-600 hover:bg-slate-50',
                      )}
                    >
                      <span className="flex items-center gap-1.5 truncate">
                        <span className="h-2 w-2 shrink-0 rounded-full" style={{ backgroundColor: item.color }} />
                        <span className="truncate">{item.label}</span>
                      </span>
                      <span className="font-mono text-[10.5px] text-slate-500">{item.count}</span>
                    </button>
                  )
                })}
              </div>
            </>
          )}
        </motion.div>

        {/* Card 2: Attendance Trajectory (4 cols) */}
        <motion.div
          {...fadeUp(0.36)}
          className="lg:col-span-4 rounded-2xl border border-slate-200/80 bg-white p-5 shadow-xs flex flex-col justify-between"
        >
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <div>
              <h2 className="text-sm font-bold text-slate-900">Attendance Trajectory</h2>
              <p className="text-xs text-slate-400">{activeAttMonth.status}</p>
            </div>
            <span className="rounded-md bg-blue-50 px-2 py-0.5 text-[11px] font-semibold text-[#1765B5]">
              {activeAttMonth.month}: {activeAttMonth.pct}%
            </span>
          </div>

          <div className="admin-attendance-track h-44 flex items-end justify-between gap-3 px-2 pt-6 pb-1">
            {attendanceMonths.map((bar, idx) => {
              const isSelected = selectedAttIndex === idx
              return (
                <button
                  key={bar.month}
                  type="button"
                  onClick={() => setSelectedAttIndex(idx)}
                  className="flex flex-1 flex-col items-center h-full justify-end group cursor-pointer"
                >
                  <span
                    className={cn(
                      'mb-1.5 text-[11px] font-mono font-bold transition-colors',
                      isSelected ? 'text-[#0F3A78]' : 'text-slate-400 group-hover:text-slate-700',
                    )}
                  >
                    {bar.pct}%
                  </span>
                  <motion.div
                    initial={reduceMotion ? false : { height: 0 }}
                    animate={{ height: `${Math.max(25, bar.pct)}%` }}
                    transition={{ duration: 0.65, delay: idx * 0.08, ease: MOTION_EASE }}
                    className={cn(
                      'w-full max-w-[44px] rounded-t-xl transition-colors duration-200',
                      isSelected ? 'bg-[#1765B5]' : 'bg-blue-200 group-hover:bg-blue-300',
                    )}
                  />
                  <span
                    className={cn(
                      'mt-2 text-xs font-semibold',
                      isSelected ? 'text-[#0F3A78]' : 'text-slate-500',
                    )}
                  >
                    {bar.month}
                  </span>
                </button>
              )
            })}
          </div>

          <div className="flex items-center justify-between border-t border-slate-100 pt-3 text-xs text-slate-600">
            <span>Present: <strong className="text-emerald-700">{activeAttMonth.present}</strong></span>
            <span>Absent: <strong className="text-sky-600">{activeAttMonth.absent}</strong></span>
          </div>
        </motion.div>

        {/* Card 3: Campus Operations & Van Transit Pulse (4 cols) */}
        <motion.div
          {...fadeUp(0.4)}
          className="lg:col-span-4 rounded-2xl border border-slate-200/80 bg-white p-5 shadow-xs flex flex-col justify-between space-y-3.5"
        >
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <div>
              <h2 className="text-sm font-bold text-slate-900">Campus &amp; Transit Pulse</h2>
              <p className="text-xs text-slate-400">Live fleet and pending queues</p>
            </div>
            <span className="rounded-md bg-emerald-50 px-2 py-0.5 text-[10.5px] font-semibold text-emerald-700">
              All Active
            </span>
          </div>

          {/* Visual Van & Bus Banner */}
          <div className="group relative h-24 overflow-hidden rounded-xl bg-slate-900">
            <img
              src={SCHOOL_NETWORK_IMAGES.schoolBus}
              alt="School transport fleet"
              loading="lazy"
              onError={(e) => {
                e.currentTarget.onerror = null
                e.currentTarget.src = images.countersBackground
              }}
              className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
            />
            <div className="absolute inset-0 bg-gradient-to-r from-[#0F3A78]/90 via-[#0F3A78]/65 to-transparent" />
            <div className="relative flex h-full items-center justify-between px-3.5 text-white">
              <div>
                <p className="text-xs font-bold">Van &amp; Bus Fleet</p>
                <p className="text-[11px] text-blue-100">{transportRoutesCount} routes &middot; {transportCommutersCount} commuters</p>
              </div>
              <span className="rounded-full bg-emerald-500/90 px-2 py-0.5 text-[10px] font-bold text-white">
                {transportRoutesCount > 0 ? 'GPS Active' : 'Standby'}
              </span>
            </div>
          </div>

          {/* Action Queue Rows */}
          <div className="space-y-2">
            <Link
              to="/admin/admissions"
              className="group flex items-center justify-between rounded-xl border border-slate-200/80 px-3.5 py-2 hover:border-[#1765B5]/40 hover:bg-blue-50/40 transition-all"
            >
              <div className="flex items-center gap-2.5">
                <UserPlus className="h-4 w-4 text-sky-500" />
                <div>
                  <p className="text-xs font-semibold text-slate-800">Admission Queue</p>
                  <p className="text-[11px] text-slate-400">Pending application review</p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <span className="rounded-md bg-sky-50 px-2 py-0.5 text-xs font-bold text-sky-700">
                  {pendingAdmissionsCount}
                </span>
                <ArrowRight className="h-3.5 w-3.5 text-slate-400 group-hover:text-[#1765B5]" />
              </div>
            </Link>

            <Link
              to="/admin/fees"
              className="group flex items-center justify-between rounded-xl border border-slate-200/80 px-3.5 py-2 hover:border-[#1765B5]/40 hover:bg-blue-50/40 transition-all"
            >
              <div className="flex items-center gap-2.5">
                <Receipt className="h-4 w-4 text-[#1765B5]" />
                <div>
                  <p className="text-xs font-semibold text-slate-800">Pending Invoices</p>
                  <p className="text-[11px] text-slate-400">Active student fee bills</p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <span className="rounded-md bg-blue-50 px-2 py-0.5 text-xs font-bold text-[#1765B5]">
                  {pendingInvoicesCount}
                </span>
                <ArrowRight className="h-3.5 w-3.5 text-slate-400 group-hover:text-[#1765B5]" />
              </div>
            </Link>

            <Link
              to="/admin/transport/route-master"
              className="group flex items-center justify-between rounded-xl border border-slate-200/80 px-3.5 py-2 hover:border-[#1765B5]/40 hover:bg-blue-50/40 transition-all"
            >
              <div className="flex items-center gap-2.5">
                <Truck className="h-4 w-4 text-emerald-600" />
                <div>
                  <p className="text-xs font-semibold text-slate-800">Transport Routes</p>
                  <p className="text-[11px] text-slate-400">GPS active vehicles</p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <span className="rounded-md bg-emerald-50 px-2 py-0.5 text-xs font-bold text-emerald-700">
                  {transportRoutesCount}
                </span>
                <ArrowRight className="h-3.5 w-3.5 text-slate-400 group-hover:text-[#1765B5]" />
              </div>
            </Link>
          </div>
        </motion.div>
      </div>

      {/* ========================================================= */}
      {/* DOCUMENT EXPIRY & FOLLOW-UP PANEL                         */}
      {/* ========================================================= */}
      <motion.div
        {...fadeUp(0.41)}
        className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-xs space-y-4"
      >
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 border-b border-slate-100 pb-3">
          <div className="flex items-center gap-2.5">
            <div className={cn(
              'flex h-9 w-9 items-center justify-center rounded-xl',
              documentExpiryData.expired > 0 ? 'bg-rose-50 text-rose-600' : documentExpiryData.dueSoon > 0 ? 'bg-amber-50 text-amber-600' : 'bg-emerald-50 text-emerald-600',
            )}>
              <ShieldAlert className="h-4.5 w-4.5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-sm font-bold text-slate-900">Document Expiry &amp; Follow-Up</h2>
                {documentExpiryData.totalAlerts > 0 ? (
                  <span className="rounded-full bg-rose-100 px-2 py-0.5 text-[10.5px] font-bold text-rose-700">
                    {documentExpiryData.totalAlerts} Needs Action
                  </span>
                ) : (
                  <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-[10.5px] font-bold text-emerald-700">
                    All Valid
                  </span>
                )}
              </div>
              <p className="text-xs text-slate-400">
                Expired or soon-to-expire school certificates, staff/student records, and transport permits
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1 rounded-lg border border-rose-200 bg-rose-50 px-2.5 py-1 text-xs font-bold text-rose-700">
              <AlertTriangle className="h-3.5 w-3.5" /> {documentExpiryData.expired || 0} Expired
            </span>
            <span className="inline-flex items-center gap-1 rounded-lg border border-amber-200 bg-amber-50 px-2.5 py-1 text-xs font-bold text-amber-700">
              <Clock className="h-3.5 w-3.5" /> {documentExpiryData.dueSoon || 0} Expiring &le;30d
            </span>
            <Link
              to="/admin/documents/school"
              className="inline-flex items-center gap-1 rounded-lg bg-[#0F3A78] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#1765B5] transition-colors"
            >
              Manage Documents <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="inline-flex flex-wrap rounded-xl bg-slate-100 p-1 text-xs font-semibold">
            {[
              { id: 'all', label: `All (${documentExpiryItems.length})` },
              { id: 'expired', label: `Expired (${documentExpiryData.expired || 0})` },
              { id: 'soon', label: `Expiring Soon (${documentExpiryData.dueSoon || 0})` },
              { id: 'school', label: 'School Docs' },
              { id: 'staff_transport', label: 'Staff / Student / Fleet' },
            ].map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setDocExpiryTab(t.id)}
                className={cn(
                  'rounded-lg px-2.5 py-1 transition-all cursor-pointer',
                  docExpiryTab === t.id ? 'bg-white text-[#0F3A78] shadow-xs' : 'text-slate-500 hover:text-slate-700',
                )}
              >
                {t.label}
              </button>
            ))}
          </div>

          {docReminderNotice && (
            <span className="text-xs font-medium text-emerald-700 bg-emerald-50 border border-emerald-200 rounded-lg px-2.5 py-1">
              {docReminderNotice}
            </span>
          )}
        </div>

        {filteredExpiryDocs.length === 0 ? (
          <div className="flex flex-col sm:flex-row items-center justify-between gap-3 rounded-xl border border-dashed border-slate-200 bg-slate-50/70 px-4 py-5">
            <div className="flex items-center gap-3">
              <CheckCircle2 className="h-5 w-5 text-emerald-600 shrink-0" />
              <div>
                <p className="text-xs font-bold text-slate-800">
                  {documentExpiryItems.length === 0
                    ? 'No expired or expiring documents within the next 30 days.'
                    : 'No documents match the selected expiry filter.'}
                </p>
                <p className="text-[11px] text-slate-500">
                  Upload Fire Safety NOC, Recognition, Staff Licence, or Vehicle permits with expiry dates to track renewals automatically.
                </p>
              </div>
            </div>
            <Link
              to="/admin/documents/reminders"
              className="shrink-0 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:border-[#1765B5]/40 hover:text-[#0F3A78]"
            >
              View Renewal Log
            </Link>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-slate-100 text-[11px] uppercase tracking-wider text-slate-400">
                  <th className="pb-2.5 pr-3 font-semibold">Document</th>
                  <th className="pb-2.5 px-3 font-semibold">Category / Owner</th>
                  <th className="pb-2.5 px-3 font-semibold">Campus</th>
                  <th className="pb-2.5 px-3 font-semibold">Expiry Date</th>
                  <th className="pb-2.5 px-3 font-semibold">Urgency</th>
                  <th className="pb-2.5 pl-3 text-right font-semibold">Follow-Up</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredExpiryDocs.slice(0, 8).map((doc) => {
                  const isExpired = doc.expiryStatus === 'Expired'
                  const isOneDay = doc.expiryStatus === 'Expiring in 1 Day'
                  const badgeCls = isExpired
                    ? 'bg-rose-100 text-rose-800 border-rose-200'
                    : isOneDay
                      ? 'bg-rose-50 text-rose-700 border-rose-200'
                      : doc.expiryStatus === 'Expiring in 1 Week'
                        ? 'bg-amber-50 text-amber-800 border-amber-200'
                        : 'bg-blue-50 text-blue-700 border-blue-200'
                  const manageLink =
                    doc.category === 'transport'
                      ? '/admin/transport/vehicles'
                      : `/admin/documents/${doc.category || 'school'}`

                  return (
                    <tr key={doc.id} className="hover:bg-slate-50/70">
                      <td className="py-2.5 pr-3">
                        <div className="flex items-center gap-2">
                          <FileText className="h-4 w-4 shrink-0 text-slate-400" />
                          <div>
                            <p className="font-semibold text-slate-900">{doc.title}</p>
                            <p className="text-[11px] text-slate-400">
                              {doc.docType}{doc.documentNumber ? ` · #${doc.documentNumber}` : ''}
                            </p>
                          </div>
                        </div>
                      </td>
                      <td className="py-2.5 px-3">
                        <span className="inline-flex rounded-md bg-slate-100 px-1.5 py-0.5 text-[10px] font-bold uppercase text-slate-600">
                          {doc.category}
                        </span>
                        <p className="mt-0.5 text-[11px] text-slate-600 truncate max-w-[180px]">{doc.ownerName}</p>
                      </td>
                      <td className="py-2.5 px-3 text-slate-600">{doc.branchName || `Campus ${doc.branchId}`}</td>
                      <td className="py-2.5 px-3 font-mono text-[11.5px] font-semibold text-slate-700">{doc.expiryDate}</td>
                      <td className="py-2.5 px-3">
                        <span className={cn('inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[10.5px] font-bold', badgeCls)}>
                          {formatDocDaysLabel(doc)}
                        </span>
                      </td>
                      <td className="py-2.5 pl-3 text-right">
                        <div className="inline-flex items-center gap-1.5">
                          {doc.source === 'documents' && (
                            <button
                              type="button"
                              disabled={remindingDocId === doc.id}
                              onClick={() => handleDashboardDocRemind(doc)}
                              className="inline-flex items-center gap-1 rounded-lg border border-amber-200 bg-amber-50 px-2.5 py-1 text-[11px] font-semibold text-amber-800 hover:bg-amber-100 disabled:opacity-50 cursor-pointer"
                            >
                              <BellRing className="h-3 w-3" />
                              {remindingDocId === doc.id ? 'Sending...' : 'Remind'}
                            </button>
                          )}
                          <Link
                            to={manageLink}
                            className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-semibold text-[#0F3A78] hover:border-[#1765B5]/40 hover:bg-blue-50/50"
                          >
                            Renew
                          </Link>
                        </div>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        )}
      </motion.div>

      {/* ========================================================= */}
      {/* ROW 4: CLASS-WISE FEE RECOVERY MATRIX                     */}
      {/* ========================================================= */}
      <motion.div
        {...fadeUp(0.42)}
        className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-xs space-y-4"
      >
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 pb-3">
          <div className="flex items-center gap-2">
            <BarChart3 className="h-4 w-4 text-[#1765B5]" />
            <div>
              <h2 className="text-sm font-bold text-slate-900">Class-wise Fee Recovery Matrix</h2>
              <p className="text-xs text-slate-400">Click any class column to inspect due balance and defaulters</p>
            </div>
          </div>

          <div className="flex items-center gap-4 text-xs font-medium text-slate-600">
            <span className="flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-sm bg-sky-200 border border-sky-300" /> Fee Target
            </span>
            <span className="flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-sm bg-[#1765B5]" /> Collected
            </span>
          </div>
        </div>

        {activeFeeClass && (
          <AnimatePresence mode="wait">
            <motion.div
              key={activeFeeClass.name}
              initial={reduceMotion ? false : { opacity: 0, y: 4 }}
              animate={{ opacity: 1, y: 0 }}
              exit={reduceMotion ? undefined : { opacity: 0, y: -4 }}
              transition={{ duration: 0.2 }}
              className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-xl border border-slate-200/80 bg-slate-50/80 px-4 py-3"
            >
              <div className="flex items-center gap-3">
                <span className="rounded-lg bg-[#0F3A78] px-2.5 py-1 text-xs font-bold text-white">
                  {activeFeeClass.name}
                </span>
                <span className="rounded-md bg-emerald-50 px-2 py-0.5 text-xs font-semibold text-emerald-700 border border-emerald-200/80">
                  {activeFeeClass.pct}% collected
                </span>
                <span className="hidden md:inline text-xs text-slate-500">
                  ₹{activeFeeClass.collected.toLocaleString()} of ₹{activeFeeClass.target.toLocaleString()}
                </span>
              </div>

              <div className="flex flex-wrap items-center gap-4 text-xs">
                <span className="text-slate-600">
                  Due: <strong className="font-mono text-sky-600">₹{activeFeeClass.due.toLocaleString()}</strong>
                </span>
                <span className="text-slate-600">
                  Defaulters: <strong className="text-slate-900">{activeFeeClass.defaulters}</strong>
                </span>
                <Link
                  to="/admin/fees"
                  className="rounded-lg bg-[#1765B5] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#0F3A78] transition-colors"
                >
                  Collect &rarr;
                </Link>
              </div>
            </motion.div>
          </AnimatePresence>
        )}

        {feeGroupData.length === 0 ? (
          <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-slate-200 bg-slate-50/70 py-10 text-center">
            <p className="text-xs font-semibold text-slate-600">
              No class fee allocations recorded yet for {currentBranch.shortName || currentBranch.name}.
            </p>
            <p className="mt-1 text-[11px] text-slate-400">
              Assign class fee groups or collect invoices to view per-class recovery analytics.
            </p>
            <Link
              to="/admin/student-accounting/fees-allocation"
              className="mt-3 inline-flex items-center gap-1 rounded-lg bg-[#1765B5] px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-[#0F3A78] transition-colors"
            >
              Manage Fee Allocation &rarr;
            </Link>
          </div>
        ) : (
          <div className="overflow-x-auto pb-1 scrollbar-thin">
            <div className="admin-fee-bars min-w-[720px] h-48 flex items-end justify-between gap-2.5 pt-6 px-2">
              {feeGroupData.map((item, idx) => {
                const targetHeight = Math.min(100, Math.round((item.target / maxFeeBarValue) * 100))
                const collectedHeight = Math.min(100, Math.round((item.collected / maxFeeBarValue) * 100))
                const isSelected = activeFeeClass?.name === item.name

                return (
                  <button
                    key={item.name}
                    type="button"
                    onClick={() => setClickedFeeClass(item)}
                    className="flex flex-1 flex-col items-center h-full justify-end group cursor-pointer"
                  >
                    <span
                      className={cn(
                        'mb-1 text-[10px] font-mono font-bold transition-opacity',
                        isSelected ? 'text-[#0F3A78] opacity-100' : 'text-slate-400 opacity-0 group-hover:opacity-100',
                      )}
                    >
                      {item.pct}%
                    </span>

                    <div className="flex items-end justify-center gap-1 w-full h-full">
                      <motion.div
                        initial={reduceMotion ? false : { height: 0 }}
                        animate={{ height: `${targetHeight}%` }}
                        transition={{ duration: 0.55, delay: idx * 0.03, ease: MOTION_EASE }}
                        className={cn(
                          'w-3.5 sm:w-4 rounded-t-md transition-colors duration-200',
                          isSelected ? 'bg-sky-300' : 'bg-sky-100 border border-sky-200',
                        )}
                        title={`Target: ₹${item.target.toLocaleString()}`}
                      />
                      <motion.div
                        initial={reduceMotion ? false : { height: 0 }}
                        animate={{ height: `${collectedHeight}%` }}
                        transition={{ duration: 0.65, delay: idx * 0.03 + 0.05, ease: MOTION_EASE }}
                        className={cn(
                          'w-3.5 sm:w-4 rounded-t-md transition-colors duration-200',
                          isSelected ? 'bg-[#0F3A78] ring-2 ring-blue-200' : 'bg-[#1765B5]/85 group-hover:bg-[#1765B5]',
                        )}
                        title={`Collected: ₹${item.collected.toLocaleString()} (${item.pct}%)`}
                      />
                    </div>

                    <span
                      className={cn(
                        'admin-fee-bar-label mt-2 text-[10.5px] font-medium w-full text-center',
                        isSelected ? 'text-[#0F3A78] font-bold' : 'text-slate-500',
                      )}
                    >
                      {item.name}
                    </span>
                  </button>
                )
              })}
            </div>
          </div>
        )}
      </motion.div>

      {/* ========================================================= */}
      {/* ROW 5: FUNCTIONAL CALENDAR & CAMPUS HIGHLIGHTS            */}
      {/* ========================================================= */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        {/* Interactive Academic Calendar (8 cols) */}
        <motion.div
          {...fadeUp(0.45)}
          className="lg:col-span-8 rounded-2xl border border-slate-200/80 bg-white p-5 shadow-xs space-y-4"
        >
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 pb-3">
            <div className="flex items-center gap-2">
              <CalendarIcon className="h-4 w-4 text-[#1765B5]" />
              <h2 className="text-sm font-bold text-slate-900">{activeCalendarMonth.label}</h2>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                disabled={safeCalendarIdx === 0}
                onClick={() => {
                  setCalendarMonthIdx((i) => Math.max(0, i - 1))
                  setSelectedCalendarDay(1)
                }}
                aria-label="Previous month"
                className="rounded-lg border border-slate-200 p-1.5 text-slate-600 hover:bg-slate-50 disabled:opacity-40 cursor-pointer"
              >
                <ChevronLeft className="h-4 w-4" />
              </button>
              <button
                type="button"
                disabled={safeCalendarIdx >= calendarMonths.length - 1}
                onClick={() => {
                  setCalendarMonthIdx((i) => Math.min(calendarMonths.length - 1, i + 1))
                  setSelectedCalendarDay(1)
                }}
                aria-label="Next month"
                className="rounded-lg border border-slate-200 p-1.5 text-slate-600 hover:bg-slate-50 disabled:opacity-40 cursor-pointer"
              >
                <ChevronRight className="h-4 w-4" />
              </button>

              <button
                type="button"
                onClick={() => {
                  setCalendarMonthIdx(Math.min(1, calendarMonths.length - 1))
                  setSelectedCalendarDay(activeCalendarMonth.today || new Date().getDate())
                }}
                className="rounded-lg bg-sky-100 px-2.5 py-1.5 text-xs font-semibold text-sky-800 hover:bg-sky-200 transition-colors cursor-pointer"
              >
                Today
              </button>

              <div className="inline-flex rounded-xl bg-slate-100 p-1 text-xs font-semibold">
                {['Month', 'Agenda'].map((view) => (
                  <button
                    key={view}
                    type="button"
                    onClick={() => setCalendarView(view)}
                    className={cn(
                      'rounded-lg px-2.5 py-1 transition-all cursor-pointer',
                      calendarView === view ? 'bg-white text-slate-900 shadow-2xs' : 'text-slate-500 hover:text-slate-800',
                    )}
                  >
                    {view}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <AnimatePresence mode="wait">
            <motion.div
              key={`${activeCalendarMonth.key}-${calendarView}`}
              initial={reduceMotion ? false : { opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={reduceMotion ? undefined : { opacity: 0, y: -6 }}
              transition={{ duration: 0.2 }}
            >
              {calendarView === 'Month' ? (
                <div className="overflow-x-auto pb-1 scrollbar-thin">
                  <div className="min-w-[520px]">
                    <div className="grid grid-cols-7 text-center text-[11px] font-semibold text-slate-400 pb-2">
                      <span>Sun</span>
                      <span>Mon</span>
                      <span>Tue</span>
                      <span>Wed</span>
                      <span>Thu</span>
                      <span>Fri</span>
                      <span>Sat</span>
                    </div>

                    <div className="grid grid-cols-7 border-l border-t border-slate-200/80 rounded-lg overflow-hidden">
                      {leadingBlanks.map((blank) => (
                        <div
                          key={`blank-${blank}`}
                          className="min-h-[68px] border-r border-b border-slate-200/80 bg-slate-50/50"
                        />
                      ))}

                      {calendarDays.map((day) => {
                        const ev = activeCalendarMonth.events[day]
                        const isSelected = selectedCalendarDay === day
                        const isToday = activeCalendarMonth.today === day

                        return (
                          <button
                            key={day}
                            type="button"
                            onClick={() => setSelectedCalendarDay(day)}
                            className={cn(
                              'min-h-[68px] border-r border-b border-slate-200/80 p-1.5 text-left transition-colors flex flex-col justify-between cursor-pointer',
                              isToday ? 'bg-sky-50/70' : isSelected ? 'bg-blue-50/60' : 'bg-white hover:bg-slate-50',
                            )}
                          >
                            <div className="flex items-center justify-between w-full">
                              <span
                                className={cn(
                                  'flex h-6 w-6 items-center justify-center rounded-full text-xs font-semibold',
                                  isToday
                                    ? 'bg-sky-400 text-white'
                                    : isSelected
                                      ? 'bg-[#1765B5] text-white'
                                      : 'text-slate-700',
                                )}
                              >
                                {day}
                              </span>
                              {isToday && (
                                <span className="text-[9px] font-bold uppercase text-sky-600">Live</span>
                              )}
                            </div>

                            {ev && (
                              <span className={cn('mt-1 w-full truncate rounded-md border px-1.5 py-0.5 text-[10px] font-semibold', ev.badge)}>
                                {ev.title}
                              </span>
                            )}
                          </button>
                        )
                      })}
                    </div>
                  </div>
                </div>
              ) : Object.entries(activeCalendarMonth.events).length === 0 ? (
                <div className="py-10 text-center text-xs text-slate-400">
                  No campus events scheduled for {activeCalendarMonth.label}.
                </div>
              ) : (
                <div className="divide-y divide-slate-100">
                  {Object.entries(activeCalendarMonth.events).map(([day, ev]) => (
                    <div
                      key={day}
                      onClick={() => setSelectedCalendarDay(Number(day))}
                      className="flex items-center justify-between py-3 px-2 rounded-xl hover:bg-slate-50 cursor-pointer"
                    >
                      <div className="flex items-center gap-3">
                        <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-blue-50 text-xs font-bold text-[#1765B5]">
                          {day}
                        </span>
                        <div>
                          <p className="text-xs font-semibold text-slate-900">{ev.title}</p>
                          <p className="text-[11px] text-slate-400">{activeCalendarMonth.label}</p>
                        </div>
                      </div>
                      <span className={cn('rounded-md border px-2 py-0.5 text-[10.5px] font-semibold', ev.badge)}>
                        {ev.type}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </motion.div>
          </AnimatePresence>
        </motion.div>

        {/* Right 4 Cols: Selected Day, Highlights & Fast Navigation */}
        <motion.div {...fadeUp(0.48)} className="lg:col-span-4 space-y-4">
          {/* Selected Date Card with Reading Thumbnail */}
          <div className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-xs">
            <div className="relative h-24 overflow-hidden bg-slate-900">
              <img
                src={SCHOOL_NETWORK_IMAGES.reading}
                alt="School academic activity"
                loading="lazy"
                onError={(e) => {
                  e.currentTarget.onerror = null
                  e.currentTarget.src = images.teachersBackground
                }}
                className="h-full w-full object-cover"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-slate-950/85 via-slate-900/35 to-transparent" />
              <div className="absolute bottom-2.5 left-4 right-4 flex items-center justify-between text-white">
                <span className="text-xs font-bold">
                  {activeCalendarMonth.label.split(' ')[0]} {selectedCalendarDay}, {activeCalendarMonth.label.split(' ')[1] || '2026'}
                </span>
                <span className="rounded-md bg-white/20 px-2 py-0.5 text-[10px] font-semibold backdrop-blur-xs">
                  {selectedDayEvent ? selectedDayEvent.type : 'Regular Day'}
                </span>
              </div>
            </div>

            <div className="p-4 space-y-1.5">
              <p className="text-sm font-semibold text-[#0F3A78]">
                {selectedDayEvent ? selectedDayEvent.title : 'Regular Academic Schedule'}
              </p>
              <p className="text-xs text-slate-500">
                {selectedDayEvent
                  ? 'Scheduled campus activity. Coordinate with department heads and transport.'
                  : 'Normal classes operating 9:00 AM – 4:00 PM across active sections.'}
              </p>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <Link to="/admin/events" className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-xs hover:border-[#1765B5]/40 transition-colors">
              <p className="text-[11px] font-semibold text-slate-500">Scheduled Events</p>
              <p className="mt-1 text-2xl font-bold text-[#1765B5]">{eventsScheduledCount}</p>
              <p className="mt-0.5 text-[11px] text-slate-400">Campus calendar</p>
            </Link>
            <Link to="/admin/employee" className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-xs hover:border-[#1765B5]/40 transition-colors">
              <p className="text-[11px] font-semibold text-slate-500">Inactive / Leave</p>
              <p className="mt-1 text-2xl font-bold text-emerald-600">{employeeStats.inactive}</p>
              <p className="mt-0.5 text-[11px] text-emerald-700 font-medium">
                {employeeStats.total > 0
                  ? `${Math.round(((employeeStats.total - employeeStats.inactive) / employeeStats.total) * 100)}% active`
                  : '100% active'}
              </p>
            </Link>
          </div>

          <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-xs space-y-2.5">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500">Fast Navigation</h3>
            <div className="space-y-1.5 text-xs">
              <Link
                to="/admin/admissions?tab=create"
                className="flex items-center justify-between rounded-xl border border-slate-200/70 bg-slate-50/60 px-3 py-2.5 font-semibold text-slate-700 hover:border-[#1765B5]/40 hover:bg-blue-50/50 hover:text-[#0F3A78] transition-colors"
              >
                <span>New Student Admission</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
              <Link
                to="/admin/fees"
                className="flex items-center justify-between rounded-xl border border-slate-200/70 bg-slate-50/60 px-3 py-2.5 font-semibold text-slate-700 hover:border-[#1765B5]/40 hover:bg-blue-50/50 hover:text-[#0F3A78] transition-colors"
              >
                <span>Fee Invoices &amp; Collection</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
              <Link
                to="/admin/reports"
                className="flex items-center justify-between rounded-xl border border-slate-200/70 bg-slate-50/60 px-3 py-2.5 font-semibold text-slate-700 hover:border-[#1765B5]/40 hover:bg-blue-50/50 hover:text-[#0F3A78] transition-colors"
              >
                <span>Reports &amp; Analytics</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
              <Link
                to="/admin/certificates"
                className="flex items-center justify-between rounded-xl border border-slate-200/70 bg-slate-50/60 px-3 py-2.5 font-semibold text-slate-700 hover:border-[#1765B5]/40 hover:bg-blue-50/50 hover:text-[#0F3A78] transition-colors"
              >
                <span>Certificate Templates</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
              <Link
                to="/admin/inventory"
                className="flex items-center justify-between rounded-xl border border-slate-200/70 bg-slate-50/60 px-3 py-2.5 font-semibold text-slate-700 hover:border-[#1765B5]/40 hover:bg-blue-50/50 hover:text-[#0F3A78] transition-colors"
              >
                <span>Store &amp; Inventory</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
              {isSuperAdmin && (
                <Link
                  to="/admin/branches"
                  className="flex items-center justify-between rounded-xl border border-slate-200/70 bg-slate-50/60 px-3 py-2.5 font-semibold text-slate-700 hover:border-[#1765B5]/40 hover:bg-blue-50/50 hover:text-[#0F3A78] transition-colors"
                >
                  <span>Manage Branches</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              )}
            </div>
          </div>
        </motion.div>
      </div>
    </div>
  )
}
