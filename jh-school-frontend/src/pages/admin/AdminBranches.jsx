import { useEffect, useMemo, useState } from 'react'
import { useOutletContext, useSearchParams } from 'react-router-dom'
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion'
import {
  AlertTriangle,
  ArrowUpDown,
  Building2,
  CheckCircle2,
  Edit2,
  Eye,
  GraduationCap,
  KeyRound,
  MapPin,
  Plus,
  Search,
  Trash2,
  Users,
  X,
} from 'lucide-react'
import { adminBranches } from '../../data/adminData'
import { CountUp } from '../../components/ui/CountUp'
import { PortalUsersManager } from '../../components/admin/PortalUsersManager'
import { ToastHost, useToast } from './academic/AcademicUI'
import { cn, parseJsonResponse } from '../../lib/utils'

const MOTION_EASE = [0.22, 1, 0.36, 1]
const CAMPUS_CATEGORIES_STORAGE_KEY = 'jh_school_campus_categories_v1'
const DEFAULT_CAMPUS_CATEGORIES = [
  'Primary & Middle Academic Campus',
  'Tahfiz Ul Quran & Islamic Studies',
  'Early Childhood & Montessori Foundation',
  'Higher Secondary & Girls Wing',
]

function loadSavedCategories(branchCategories = []) {
  try {
    const raw = localStorage.getItem(CAMPUS_CATEGORIES_STORAGE_KEY)
    if (raw !== null) {
      const parsed = JSON.parse(raw)
      if (Array.isArray(parsed)) {
        return parsed.filter((c) => typeof c === 'string' && c.trim()).map((c) => c.trim())
      }
    }
  } catch {
    // Fallback to defaults below
  }
  return [...new Set([...DEFAULT_CAMPUS_CATEGORIES, ...branchCategories])]
}

function CampusCategoryField({
  value,
  categories,
  onChange,
  onCreateCategory,
  onUpdateCategory,
  onDeleteCategory,
}) {
  const [mode, setMode] = useState(null) // null | 'add' | 'edit' | 'delete'
  const [draft, setDraft] = useState('')
  const selectedCategory = value || categories[0] || ''

  const handleConfirm = () => {
    const clean = draft.trim()
    if (!clean) return
    if (mode === 'edit') {
      const ok = onUpdateCategory(selectedCategory, clean)
      if (!ok) return
      onChange(clean)
    } else if (mode === 'add') {
      const ok = onCreateCategory(clean)
      if (!ok) return
      onChange(clean)
    }
    setDraft('')
    setMode(null)
  }

  return (
    <div>
      <div className="flex items-center justify-between mb-1">
        <label className="block text-[10.5px] font-bold text-slate-600 uppercase">
          Campus Category
        </label>
        {!mode && (
          <button
            type="button"
            onClick={() => {
              setDraft('')
              setMode('add')
            }}
            className="text-[10.5px] font-semibold text-[#1765B5] hover:text-[#0F3A78] cursor-pointer"
          >
            + Create Category
          </button>
        )}
      </div>

      {mode === 'add' || mode === 'edit' ? (
        <div className="flex items-center gap-1.5">
          <input
            type="text"
            autoFocus
            placeholder={mode === 'edit' ? 'Rename campus category' : 'e.g. Evening Madrasa Wing'}
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault()
                handleConfirm()
              } else if (e.key === 'Escape') {
                e.preventDefault()
                setDraft('')
                setMode(null)
              }
            }}
            className="flex-1 min-w-0 rounded-xl border border-[#1765B5] bg-white px-3 py-2 text-slate-800 focus:outline-none"
          />
          <button
            type="button"
            onClick={handleConfirm}
            className="rounded-xl bg-[#0F3A78] px-3 py-2 text-[11px] font-semibold text-white hover:bg-[#1765B5] cursor-pointer"
          >
            {mode === 'edit' ? 'Save' : 'Add'}
          </button>
          <button
            type="button"
            onClick={() => {
              setDraft('')
              setMode(null)
            }}
            className="rounded-xl border border-slate-200 px-2.5 py-2 text-[11px] font-semibold text-slate-600 hover:bg-slate-50 cursor-pointer"
          >
            Cancel
          </button>
        </div>
      ) : mode === 'delete' ? (
        <div className="flex items-center justify-between gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3 py-1.5">
          <span className="truncate text-[11px] font-medium text-rose-700">
            Delete &ldquo;{selectedCategory}&rdquo;?
          </span>
          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={() => {
                const nextCat = onDeleteCategory(selectedCategory)
                onChange(nextCat)
                setMode(null)
              }}
              className="rounded-lg bg-rose-600 px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-rose-700 cursor-pointer"
            >
              Delete
            </button>
            <button
              type="button"
              onClick={() => setMode(null)}
              className="rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-semibold text-slate-600 hover:bg-slate-50 cursor-pointer"
            >
              Cancel
            </button>
          </div>
        </div>
      ) : (
        <div className="flex items-center gap-1.5">
          <select
            value={selectedCategory}
            onChange={(e) => {
              if (e.target.value === '__create_new__') {
                setDraft('')
                setMode('add')
                return
              }
              onChange(e.target.value)
            }}
            className="flex-1 min-w-0 rounded-xl border border-slate-200 bg-white px-3 py-2 text-slate-800 focus:border-[#1765B5] focus:outline-none"
          >
            {categories.length === 0 && <option value="">No category selected</option>}
            {categories.map((cat) => (
              <option key={cat} value={cat}>
                {cat}
              </option>
            ))}
            <option value="__create_new__">+ Create New Campus Category...</option>
          </select>
          {selectedCategory && (
            <>
              <button
                type="button"
                title="Edit selected category"
                onClick={() => {
                  setDraft(selectedCategory)
                  setMode('edit')
                }}
                className="rounded-xl border border-sky-200 bg-sky-50 p-2 text-sky-700 hover:bg-sky-100 transition-colors cursor-pointer"
              >
                <Edit2 className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                title="Delete selected category"
                onClick={() => setMode('delete')}
                className="rounded-xl border border-rose-200 bg-rose-50 p-2 text-rose-600 hover:bg-rose-100 transition-colors cursor-pointer"
              >
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            </>
          )}
        </div>
      )}
    </div>
  )
}

export function AdminBranches() {
  const { toast, notify, clearToast } = useToast()
  const reduceMotion = useReducedMotion()
  const [searchParams, setSearchParams] = useSearchParams()
  const outletCtx = useOutletContext() || {}
  const selectedBranch = outletCtx.selectedBranch || 'all'
  const setSelectedBranch = outletCtx.setSelectedBranch || (() => {})
  const branchesList = outletCtx.branchesList || adminBranches
  const setBranchesList = outletCtx.setBranchesList || (() => {})

  const [branches, setBranches] = useState(
    branchesList.filter((b) => b.id !== 'all'),
  )
  const [searchTerm, setSearchTerm] = useState('')
  const [sortConfig, setSortConfig] = useState({ key: null, dir: 'desc' })
  const [campusCategories, setCampusCategories] = useState(() =>
    loadSavedCategories(
      branchesList.filter((b) => b.id !== 'all').map((b) => String(b.category || '').trim()).filter(Boolean),
    ),
  )
  const [isCategoryModalOpen, setIsCategoryModalOpen] = useState(false)
  const [newCategoryDraft, setNewCategoryDraft] = useState('')
  const [editingCategoryKey, setEditingCategoryKey] = useState(null)
  const [editingCategoryValue, setEditingCategoryValue] = useState('')

  const persistCategories = (next) => {
    setCampusCategories(next)
    try {
      localStorage.setItem(CAMPUS_CATEGORIES_STORAGE_KEY, JSON.stringify(next))
    } catch {
      // Ignore storage write errors
    }
  }

  const handleCreateCategory = (label) => {
    const clean = String(label || '').trim()
    if (!clean) return false
    if (campusCategories.some((c) => c.toLowerCase() === clean.toLowerCase())) {
      notify(`Campus category "${clean}" already exists.`, 'error')
      return false
    }
    const next = [...campusCategories, clean]
    persistCategories(next)
    notify(`Campus category "${clean}" created.`, 'success')
    return true
  }

  const handleUpdateCategory = (oldLabel, nextLabel) => {
    const clean = String(nextLabel || '').trim()
    if (!clean) return false
    if (clean === oldLabel) return true
    if (campusCategories.some((c) => c !== oldLabel && c.toLowerCase() === clean.toLowerCase())) {
      notify(`Campus category "${clean}" already exists.`, 'error')
      return false
    }
    const next = campusCategories.map((c) => (c === oldLabel ? clean : c))
    persistCategories(next)
    setBranches((prev) => prev.map((b) => (b.category === oldLabel ? { ...b, category: clean } : b)))
    if (outletCtx.setBranchesList) {
      outletCtx.setBranchesList(
        branchesList.map((b) => (b.category === oldLabel ? { ...b, category: clean } : b)),
      )
    }
    setFormData((prev) => (prev.category === oldLabel ? { ...prev, category: clean } : prev))
    setEditingBranch((prev) => (prev && prev.category === oldLabel ? { ...prev, category: clean } : prev))
    notify(`Campus category updated to "${clean}".`, 'success')
    return true
  }

  const handleDeleteCategory = (targetLabel) => {
    const next = campusCategories.filter((c) => c !== targetLabel)
    const fallback = next[0] || ''
    persistCategories(next)
    setBranches((prev) => prev.map((b) => (b.category === targetLabel ? { ...b, category: '' } : b)))
    if (outletCtx.setBranchesList) {
      outletCtx.setBranchesList(
        branchesList.map((b) => (b.category === targetLabel ? { ...b, category: '' } : b)),
      )
    }
    setFormData((prev) => (prev.category === targetLabel ? { ...prev, category: fallback } : prev))
    setEditingBranch((prev) => (prev && prev.category === targetLabel ? { ...prev, category: fallback } : prev))
    notify(`Campus category "${targetLabel}" deleted.`, 'success')
    return fallback
  }

  // Modals state
  const [isCreateOpen, setIsCreateOpen] = useState(false)
  const [branchFormError, setBranchFormError] = useState('')
  const [editingBranch, setEditingBranch] = useState(null)
  const [deleteConfirmation, setDeleteConfirmation] = useState(null)
  const [viewingBranch, setViewingBranch] = useState(null)
  const [createLoginBranchId, setCreateLoginBranchId] = useState('')

  const closeBranchModals = () => {
    setIsCreateOpen(false)
    setBranchFormError('')
    setEditingBranch(null)
    setDeleteConfirmation(null)
    setViewingBranch(null)
    setIsCategoryModalOpen(false)
    setEditingCategoryKey(null)
    setEditingCategoryValue('')
    setNewCategoryDraft('')
    if (searchParams.get('action')) {
      const newParams = new URLSearchParams(searchParams)
      newParams.delete('action')
      setSearchParams(newParams, { replace: true })
    }
  }

  useEffect(() => {
    if (searchParams.get('action') === 'create') {
      setIsCreateOpen(true)
    }
  }, [searchParams])

  useEffect(() => {
    setBranches(branchesList.filter((branch) => branch.id !== 'all'))
  }, [branchesList])

  const [liveData, setLiveData] = useState({
    loaded: false,
    students: [],
    employees: [],
    routes: [],
    attendanceRows: [],
  })

  useEffect(() => {
    let active = true
    Promise.all([
      fetch('/api/students?branch=all', { credentials: 'same-origin' })
        .then((r) => (r.ok ? r.json() : { students: [] }))
        .catch(() => ({ students: [] })),
      fetch('/api/employees/bootstrap', { credentials: 'same-origin' })
        .then((r) => (r.ok ? r.json() : { employees: [] }))
        .catch(() => ({ employees: [] })),
      fetch('/api/transport/bootstrap', { credentials: 'same-origin' })
        .then((r) => (r.ok ? r.json() : { routes: [] }))
        .catch(() => ({ routes: [] })),
      fetch('/api/reports/summary?branch=all', { credentials: 'same-origin' })
        .then((r) => (r.ok ? r.json() : {}))
        .catch(() => ({})),
    ]).then(([stuRes, empRes, trRes, repRes]) => {
      if (!active) return
      setLiveData({
        loaded: true,
        students: Array.isArray(stuRes?.students) ? stuRes.students : [],
        employees: Array.isArray(empRes?.employees) ? empRes.employees : [],
        routes: Array.isArray(trRes?.routes) ? trRes.routes : [],
        attendanceRows: Array.isArray(repRes?.attendance?.rows) ? repRes.attendance.rows : [],
      })
    })
    return () => {
      active = false
    }
  }, [branchesList])

  const liveStatsByBranch = useMemo(() => {
    if (!liveData.loaded) return {}
    const map = {}
    branches.forEach((b) => {
      const bId = String(b.id)
      const branchStudents = liveData.students.filter(
        (s) => !s?.trashed && String(s?.branchId || '') === bId,
      )
      const branchEmployees = liveData.employees.filter(
        (e) => !e?.trashed && String(e?.branchId || '') === bId,
      )
      const branchTeachers = branchEmployees.filter((e) =>
        /teacher/i.test(String(e?.role || '')),
      )
      const branchRoutes = liveData.routes.filter(
        (r) => String(r?.branchId || '') === bId,
      )
      const attRow = liveData.attendanceRows.find(
        (row) => String(row?.branchId || '') === bId,
      )
      map[bId] = {
        ...(b.stats || {}),
        totalStudents: branchStudents.length,
        teachersCount: branchTeachers.length || branchEmployees.length,
        transportRoutes: branchRoutes.length,
        attendancePercentage:
          attRow && typeof attRow.rate === 'number'
            ? attRow.rate
            : (b.stats?.attendancePercentage ?? 0),
      }
    })
    return map
  }, [branches, liveData])

  const branchesWithStats = useMemo(
    () =>
      branches.map((b) => ({
        ...b,
        stats: liveStatsByBranch[String(b.id)] || b.stats,
      })),
    [branches, liveStatsByBranch],
  )

  useEffect(() => {
    const onKeyDown = (e) => {
      if (e.key === 'Escape') closeBranchModals()
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  })

  const [formData, setFormData] = useState({
    name: '',
    shortName: '',
    code: '',
    category: 'Primary & Middle Academic Campus',
    principal: '',
    phone: '+91 ',
    email: '',
    location: '',
    district: 'Cuddalore Dist, TN',
    establishedYear: '2026',
    capacity: '250',
    color: 'blue',
    status: 'Active',
    classes: 'LKG, UKG, Std I, Std II, Std III',
  })

  const handleCreateBranch = (e) => {
    e.preventDefault()
    const normalizedCode = formData.code.trim().toUpperCase()
    if (branches.some((branch) => branch.code.trim().toUpperCase() === normalizedCode)) {
      setBranchFormError('That branch code is already in use. Enter a unique code.')
      return
    }
    const newId = Date.now().toString(36)
    const newBranchObj = {
      id: newId,
      name: formData.name,
      shortName: formData.shortName || formData.name,
      code: normalizedCode || `JH-BR${newId}`,
      category: formData.category,
      location: formData.location || 'Lalpet, Tamil Nadu',
      district: formData.district,
      principal: formData.principal || 'Campus Principal',
      phone: formData.phone,
      email: formData.email || `branch${newId}@jhschool.com`,
      establishedYear: formData.establishedYear || '2026',
      capacity: Number(formData.capacity) || 200,
      color: formData.color,
      status: 'Active',
      stats: {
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
      },
      classes: formData.classes.split(',').map((c) => c.trim()).filter(Boolean),
    }

    const updatedBranches = [...branches, newBranchObj]
    setBranches(updatedBranches)

    if (outletCtx.setBranchesList) {
      outletCtx.setBranchesList([...branchesList, newBranchObj])
    }

    setIsCreateOpen(false)
    setBranchFormError('')
    setFormData({
      name: '',
      shortName: '',
      code: '',
      category: 'Primary & Middle Academic Campus',
      principal: '',
      phone: '+91 ',
      email: '',
      location: '',
      district: 'Cuddalore Dist, TN',
      establishedYear: '2026',
      capacity: '250',
      color: 'blue',
      status: 'Active',
      classes: 'LKG, UKG, Std I, Std II, Std III',
    })
  }

  const handleEditBranch = (e) => {
    e.preventDefault()
    const updated = branches.map((b) =>
      b.id === editingBranch.id ? { ...b, ...editingBranch } : b,
    )
    setBranches(updated)
    if (outletCtx.setBranchesList) {
      outletCtx.setBranchesList(
        branchesList.map((b) =>
          b.id === editingBranch.id ? { ...b, ...editingBranch } : b,
        ),
      )
    }
    setEditingBranch(null)
  }

  const handleSwitchBranch = (branchId) => {
    setSelectedBranch(branchId)
    const newParams = new URLSearchParams(searchParams)
    if (branchId === 'all') {
      newParams.delete('branch')
    } else {
      newParams.set('branch', branchId)
    }
    setSearchParams(newParams)
  }

  const handleRequestDelete = (branch) => {
    setDeleteConfirmation({
      title: 'Delete Branch',
      message: `Are you sure you want to delete "${branch.name}"?`,
      onConfirm: async () => {
        try {
          const updatedBranches = branchesList.filter((item) => item.id !== branch.id)
          const response = await fetch('/api/branches', {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            credentials: 'same-origin',
            body: JSON.stringify({ branches: updatedBranches }),
          })
          const data = await parseJsonResponse(response, 'Could not delete branch.')
          if (!response.ok) throw new Error(data.message || 'Could not delete branch.')
          setBranches(updatedBranches.filter((item) => item.id !== 'all'))
          setBranchesList(updatedBranches)
          if (selectedBranch === branch.id) setSelectedBranch('all')
          setDeleteConfirmation(null)
          notify(`Branch "${branch.name}" deleted.`, 'success')
        } catch (error) {
          notify(error.message || 'Could not delete branch.', 'error')
        }
      },
    })
  }

  const toggleSort = (key) => {
    setSortConfig((prev) =>
      prev.key === key
        ? { key, dir: prev.dir === 'asc' ? 'desc' : 'asc' }
        : { key, dir: key === 'name' ? 'asc' : 'desc' },
    )
  }

  const filteredBranches = useMemo(() => {
    const query = searchTerm.trim().toLowerCase()
    const list = query
      ? branchesWithStats.filter((b) => {
          const searchableFields = [b?.name, b?.code, b?.principal, b?.location, b?.category]
          return searchableFields.some((field) => String(field ?? '').toLowerCase().includes(query))
        })
      : [...branchesWithStats]

    if (!sortConfig.key) return list

    return [...list].sort((a, b) => {
      const mul = sortConfig.dir === 'asc' ? 1 : -1
      if (sortConfig.key === 'name') {
        return a.name.localeCompare(b.name) * mul
      }
      if (sortConfig.key === 'students') {
        return ((a.stats?.totalStudents || 0) - (b.stats?.totalStudents || 0)) * mul
      }
      if (sortConfig.key === 'faculty') {
        return ((a.stats?.teachersCount || 0) - (b.stats?.teachersCount || 0)) * mul
      }
      if (sortConfig.key === 'attendance') {
        return ((a.stats?.attendancePercentage ?? 0) - (b.stats?.attendancePercentage ?? 0)) * mul
      }
      return 0
    })
  }, [branchesWithStats, searchTerm, sortConfig])

  const aggregateStats = useMemo(() => {
    return branchesWithStats.reduce(
      (acc, b) => ({
        students: acc.students + (b.stats?.totalStudents || 0),
        teachers: acc.teachers + (b.stats?.teachersCount || 0),
        routes: acc.routes + (b.stats?.transportRoutes || 0),
      }),
      { students: 0, teachers: 0, routes: 0 },
    )
  }, [branchesWithStats])

  const fadeUp = (delay = 0) =>
    reduceMotion
      ? {}
      : {
          initial: { opacity: 0, y: 12 },
          animate: { opacity: 1, y: 0 },
          transition: { duration: 0.35, delay, ease: MOTION_EASE },
        }

  return (
    <div className="space-y-5 pb-10 font-sans">
      {/* ========================================================= */}
      {/* HEADER BAR                                                */}
      {/* ========================================================= */}
      <motion.div
        {...fadeUp(0)}
        className="rounded-2xl border border-slate-200/80 bg-white p-4 sm:p-5 shadow-xs"
      >
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-3.5">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-blue-50 text-[#1765B5]">
              <Building2 className="h-5 w-5" />
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-lg sm:text-xl font-bold tracking-tight text-slate-900">
                  School Branches
                </h1>
                <span className="rounded-md bg-sky-50 px-2 py-0.5 text-[10.5px] font-semibold text-sky-700 ring-1 ring-sky-200/80">
                  {branches.length} Active Campuses
                </span>
              </div>
              <p className="mt-0.5 text-xs text-slate-500">
                Add and manage school branches, principals, and active ERP workspace selection.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            {selectedBranch !== 'all' && (
              <button
                type="button"
                onClick={() => handleSwitchBranch('all')}
                className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100 transition-colors cursor-pointer"
              >
                Show All Combined
              </button>
            )}
            <button
              type="button"
              onClick={() => {
                setEditingCategoryKey(null)
                setNewCategoryDraft('')
                setIsCategoryModalOpen(true)
              }}
              className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition-colors cursor-pointer"
            >
              <span>Campus Categories</span>
              <span className="rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-bold text-slate-600">
                {campusCategories.length}
              </span>
            </button>
            <button
              type="button"
              onClick={() => {
                setBranchFormError('')
                setIsCreateOpen(true)
              }}
              className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#0F3A78] px-4 py-2 text-xs font-semibold text-white shadow-xs hover:bg-[#1765B5] transition-colors cursor-pointer"
            >
              <Plus className="h-4 w-4" />
              <span>Add branch</span>
            </button>
          </div>
        </div>
      </motion.div>

      {/* ========================================================= */}
      {/* SUMMARY KPI STRIP                                         */}
      {/* ========================================================= */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <motion.div
          {...fadeUp(0.05)}
          className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-xs flex items-center justify-between"
        >
          <div>
            <p className="text-xs font-semibold text-slate-500">Total Campuses</p>
            <p className="mt-1 text-2xl font-bold text-slate-900">
              <CountUp value={branches.length} duration={500} />
            </p>
            <p className="mt-0.5 text-[11px] text-slate-400">
              Active filter:{' '}
              <strong className="text-[#1765B5]">
                {selectedBranch === 'all'
                  ? 'All Combined'
                  : branches.find((b) => b.id === selectedBranch)?.code || 'Custom'}
              </strong>
            </p>
          </div>
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-50 text-[#1765B5]">
            <Building2 className="h-5 w-5" />
          </div>
        </motion.div>

        <motion.div
          {...fadeUp(0.1)}
          className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-xs flex items-center justify-between"
        >
          <div>
            <p className="text-xs font-semibold text-slate-500">Combined Students</p>
            <p className="mt-1 text-2xl font-bold text-slate-900">
              <CountUp value={aggregateStats.students} duration={650} />
            </p>
            <p className="mt-0.5 text-[11px] text-slate-400">Across all active campuses</p>
          </div>
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-sky-50 text-sky-600">
            <GraduationCap className="h-5 w-5" />
          </div>
        </motion.div>

        <motion.div
          {...fadeUp(0.15)}
          className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-xs flex items-center justify-between"
        >
          <div>
            <p className="text-xs font-semibold text-slate-500">Teachers &amp; Routes</p>
            <p className="mt-1 text-2xl font-bold text-slate-900">
              <CountUp value={aggregateStats.teachers} duration={600} />
              <span className="ml-2 text-xs font-semibold text-sky-600">
                &middot; {aggregateStats.routes} Bus Routes
              </span>
            </p>
            <p className="mt-0.5 text-[11px] text-slate-400">Verified campus faculty &amp; transit</p>
          </div>
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600">
            <Users className="h-5 w-5" />
          </div>
        </motion.div>
      </div>

      {/* ========================================================= */}
      {/* MODERN UNIFIED DATA TABLE CARD                            */}
      {/* ========================================================= */}
      <motion.div
        {...fadeUp(0.2)}
        className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-xs"
      >
        {/* Integrated Table Toolbar */}
        <div className="flex flex-col gap-3 border-b border-slate-100 bg-white px-4 py-3.5 sm:flex-row sm:items-center sm:justify-between">
          <div className="relative w-full sm:max-w-sm">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="search"
              aria-label="Search branches"
              placeholder="Search branches by name, code, principal..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full rounded-xl border border-slate-200 bg-slate-50/70 py-2 pl-9 pr-8 text-xs text-slate-800 placeholder:text-slate-400 focus:border-[#1765B5] focus:bg-white focus:outline-none"
            />
            {searchTerm && (
              <button
                type="button"
                onClick={() => setSearchTerm('')}
                aria-label="Clear search"
                className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded p-0.5 text-slate-400 hover:bg-slate-200/70 hover:text-slate-700 cursor-pointer"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>

          <div className="flex items-center gap-2.5 text-xs text-slate-500">
            <span>
              Showing <strong className="text-slate-800">{filteredBranches.length}</strong> of {branches.length} branches
            </span>
          </div>
        </div>

        {/* Scrollable Data Table */}
        <div className="overflow-x-auto scrollbar-thin">
          <table className="w-full min-w-[940px] border-collapse text-left text-xs">
            <caption className="sr-only">School branch directory and available actions</caption>
            <thead className="border-b border-slate-200/90 bg-slate-50/90 text-[11px] font-bold uppercase tracking-wider text-slate-500">
              <tr>
                <th scope="col" className="px-4 py-3">
                  <button
                    type="button"
                    onClick={() => toggleSort('name')}
                    className="inline-flex items-center gap-1.5 font-bold uppercase tracking-wider text-slate-500 hover:text-[#0F3A78] cursor-pointer"
                  >
                    <span>Branch</span>
                    <ArrowUpDown className="h-3 w-3" />
                  </button>
                </th>
                <th scope="col" className="px-4 py-3">Principal &amp; Contact</th>
                <th scope="col" className="px-4 py-3">Location</th>
                <th scope="col" className="px-4 py-3 text-center">
                  <button
                    type="button"
                    onClick={() => toggleSort('students')}
                    className="inline-flex items-center justify-center gap-1.5 font-bold uppercase tracking-wider text-slate-500 hover:text-[#0F3A78] cursor-pointer"
                  >
                    <span>Students</span>
                    <ArrowUpDown className="h-3 w-3" />
                  </button>
                </th>
                <th scope="col" className="px-4 py-3 text-center">
                  <button
                    type="button"
                    onClick={() => toggleSort('faculty')}
                    className="inline-flex items-center justify-center gap-1.5 font-bold uppercase tracking-wider text-slate-500 hover:text-[#0F3A78] cursor-pointer"
                  >
                    <span>Faculty</span>
                    <ArrowUpDown className="h-3 w-3" />
                  </button>
                </th>
                <th scope="col" className="px-4 py-3 text-center">
                  <button
                    type="button"
                    onClick={() => toggleSort('attendance')}
                    className="inline-flex items-center justify-center gap-1.5 font-bold uppercase tracking-wider text-slate-500 hover:text-[#0F3A78] cursor-pointer"
                  >
                    <span>Attendance</span>
                    <ArrowUpDown className="h-3 w-3" />
                  </button>
                </th>
                <th scope="col" className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredBranches.length === 0 && (
                <tr>
                  <td colSpan={7} className="px-4 py-12 text-center">
                    <Building2 className="mx-auto h-8 w-8 text-slate-300" />
                    <p className="mt-2 text-sm font-semibold text-slate-700">No branches found</p>
                    <p className="mt-0.5 text-xs text-slate-400">
                      Try another search term or click Add branch.
                    </p>
                  </td>
                </tr>
              )}
              {filteredBranches.map((branch, idx) => {
                const isCurrent = selectedBranch === branch.id
                const attendance = branch.stats?.attendancePercentage ?? 0
                const studentCount = branch.stats?.totalStudents || 0
                const teacherCount = branch.stats?.teachersCount || 0

                return (
                  <tr
                    key={branch.id}
                    className={cn(
                      'group transition-colors',
                      isCurrent
                        ? 'bg-blue-50/55 hover:bg-blue-50/80'
                        : 'bg-white hover:bg-slate-50/90',
                    )}
                  >
                    <td className="px-4 py-3.5">
                      <div className="flex items-center gap-3">
                        <div
                          className={cn(
                            'flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-[11px] font-mono font-bold',
                            isCurrent
                              ? 'bg-[#0F3A78] text-white'
                              : 'bg-sky-50 text-[#1765B5] ring-1 ring-sky-200/70',
                          )}
                        >
                          {String(idx + 1).padStart(2, '0')}
                        </div>
                        <div className="min-w-0">
                          <div className="flex items-center gap-2">
                            <p className="font-semibold text-slate-900 truncate">{branch.name}</p>
                            {isCurrent && (
                              <span className="inline-flex items-center gap-1 rounded-full bg-sky-100 px-2 py-0.5 text-[10px] font-bold text-sky-800">
                                <CheckCircle2 className="h-3 w-3" /> Active
                              </span>
                            )}
                          </div>
                          <div className="mt-0.5 flex items-center gap-2">
                            <span className="rounded bg-slate-100 px-1.5 py-0.5 text-[10.5px] font-mono font-semibold text-slate-600">
                              {branch.code}
                            </span>
                            {branch.category && (
                              <span className="hidden xl:inline text-[11px] text-slate-400 truncate max-w-[200px]">
                                {branch.category}
                              </span>
                            )}
                          </div>
                        </div>
                      </div>
                    </td>

                    <td className="px-4 py-3.5">
                      <p className="font-semibold text-slate-800">{branch.principal || '—'}</p>
                      <p className="mt-0.5 text-[11px] font-mono text-slate-400">{branch.phone || '—'}</p>
                    </td>

                    <td className="px-4 py-3.5 text-slate-600">
                      <span className="inline-flex items-center gap-1.5">
                        <MapPin className="h-3.5 w-3.5 shrink-0 text-sky-500" />
                        <span>{branch.location || '—'}</span>
                      </span>
                    </td>

                    <td className="px-4 py-3.5 text-center">
                      <span className="font-bold text-slate-900">{studentCount}</span>
                    </td>

                    <td className="px-4 py-3.5 text-center">
                      <span className="font-semibold text-slate-700">{teacherCount}</span>
                    </td>

                    <td className="px-4 py-3.5">
                      <div className="mx-auto flex w-24 flex-col items-center gap-1">
                        <span className="text-[11px] font-bold text-[#1765B5] font-mono">
                          {attendance}%
                        </span>
                        <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-100">
                          <div
                            className="h-full rounded-full bg-sky-400"
                            style={{ width: `${Math.min(100, attendance)}%` }}
                          />
                        </div>
                      </div>
                    </td>

                    <td className="px-4 py-3.5">
                      <div className="flex items-center justify-end gap-1.5">
                        <button
                          type="button"
                          onClick={() => setCreateLoginBranchId(String(branch.id))}
                          title={`Create login for ${branch.name}`}
                          className="inline-flex items-center gap-1 rounded-lg border border-emerald-200 bg-emerald-50 px-2 py-1.5 text-[10px] font-semibold text-emerald-800 hover:bg-emerald-100 transition-colors cursor-pointer"
                        >
                          <KeyRound className="h-3.5 w-3.5" />
                          Login
                        </button>
                        <button
                          type="button"
                          onClick={() => handleSwitchBranch(branch.id)}
                          className={cn(
                            'rounded-lg px-2.5 py-1.5 text-[11.5px] font-semibold transition-colors cursor-pointer',
                            isCurrent
                              ? 'bg-[#0F3A78] text-white'
                              : 'bg-blue-50 text-[#1765B5] hover:bg-blue-100',
                          )}
                        >
                          {isCurrent ? 'Active' : 'Switch'}
                        </button>
                        <button
                          type="button"
                          onClick={() => setViewingBranch(branch)}
                          title="View branch"
                          className="rounded-lg border border-slate-200 bg-white p-1.5 text-slate-600 hover:bg-slate-50 hover:text-[#1765B5] transition-colors cursor-pointer"
                        >
                          <Eye className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setEditingBranch(branch)}
                          title="Edit branch"
                          className="rounded-lg border border-sky-200 bg-sky-50 p-1.5 text-sky-700 hover:bg-sky-100 transition-colors cursor-pointer"
                        >
                          <Edit2 className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleRequestDelete(branch)}
                          title="Delete branch"
                          className="rounded-lg border border-rose-200 bg-rose-50 p-1.5 text-rose-600 hover:bg-rose-100 transition-colors cursor-pointer"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>

        {/* Table Footer */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-t border-slate-100 bg-slate-50/60 px-4 py-2.5 text-[11.5px] text-slate-500">
          <span>
            {filteredBranches.length} {filteredBranches.length === 1 ? 'campus' : 'campuses'} listed
          </span>
          <span>
            Combined: <strong className="text-slate-700">{aggregateStats.students} students</strong> &middot;{' '}
            <strong className="text-slate-700">{aggregateStats.teachers} faculty</strong>
          </span>
        </div>
      </motion.div>

      <PortalUsersManager
        branches={branches}
        onNotify={notify}
        createForBranchId={createLoginBranchId}
        onCreateForBranchHandled={setCreateLoginBranchId}
      />
      <ToastHost toast={toast} onClose={clearToast} />

      {/* ========================================================= */}
      {/* MODAL 1: CREATE BRANCH MODAL                              */}
      {/* ========================================================= */}
      <AnimatePresence>
        {isCreateOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-xs p-4">
            <motion.div
              initial={reduceMotion ? false : { opacity: 0, scale: 0.96, y: 8 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={reduceMotion ? undefined : { opacity: 0, scale: 0.96, y: 8 }}
              transition={{ duration: 0.18 }}
              className="w-full max-w-xl rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl space-y-4 max-h-[92vh] overflow-y-auto"
            >
              <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                <div className="flex items-center gap-3">
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-50 text-[#1765B5]">
                    <Building2 className="h-5 w-5" />
                  </div>
                  <div>
                    <h3 className="text-base font-bold text-slate-900">Create New School Branch</h3>
                    <p className="text-xs text-slate-500">
                      Add a new campus or madarasa branch to the ERP network
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={closeBranchModals}
                  className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700 cursor-pointer"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>

              <form onSubmit={handleCreateBranch} className="space-y-3.5 text-xs">
                {branchFormError && (
                  <p role="alert" className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-rose-700">
                    {branchFormError}
                  </p>
                )}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="sm:col-span-2">
                    <label className="block text-[10.5px] font-bold text-slate-600 uppercase mb-1">
                      Branch Full Name
                    </label>
                    <input
                      type="text"
                      required
                      placeholder="e.g. JH Global Academy (Kattumannarkoil Branch)"
                      value={formData.name}
                      onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                      className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-slate-800 focus:border-[#1765B5] focus:outline-none"
                    />
                  </div>

                  <div>
                    <label className="block text-[10.5px] font-bold text-slate-600 uppercase mb-1">
                      Branch Code / ID
                    </label>
                    <input
                      type="text"
                      required
                      placeholder="e.g. JH-KMK"
                      value={formData.code}
                      onChange={(e) => setFormData({ ...formData, code: e.target.value.toUpperCase() })}
                      className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-slate-800 font-mono uppercase focus:border-[#1765B5] focus:outline-none"
                    />
                  </div>

                  <CampusCategoryField
                    value={formData.category}
                    categories={campusCategories}
                    onChange={(category) => setFormData({ ...formData, category })}
                    onCreateCategory={handleCreateCategory}
                    onUpdateCategory={handleUpdateCategory}
                    onDeleteCategory={handleDeleteCategory}
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[10.5px] font-bold text-slate-600 uppercase mb-1">
                      Principal / Branch Head
                    </label>
                    <input
                      type="text"
                      required
                      placeholder="e.g. Dr. K. Farooq"
                      value={formData.principal}
                      onChange={(e) => setFormData({ ...formData, principal: e.target.value })}
                      className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-slate-800 focus:border-[#1765B5] focus:outline-none"
                    />
                  </div>

                  <div>
                    <label className="block text-[10.5px] font-bold text-slate-600 uppercase mb-1">
                      Official Contact Phone
                    </label>
                    <input
                      type="text"
                      required
                      placeholder="+91 94432 00000"
                      value={formData.phone}
                      onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                      className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-slate-800 font-mono focus:border-[#1765B5] focus:outline-none"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[10.5px] font-bold text-slate-600 uppercase mb-1">
                      Official Email
                    </label>
                    <input
                      type="email"
                      placeholder="branch@jhschool.com"
                      value={formData.email}
                      onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                      className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-slate-800 focus:border-[#1765B5] focus:outline-none"
                    />
                  </div>

                  <div>
                    <label className="block text-[10.5px] font-bold text-slate-600 uppercase mb-1">
                      Student Capacity
                    </label>
                    <input
                      type="number"
                      placeholder="300"
                      value={formData.capacity}
                      onChange={(e) => setFormData({ ...formData, capacity: e.target.value })}
                      className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-slate-800 focus:border-[#1765B5] focus:outline-none"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-[10.5px] font-bold text-slate-600 uppercase mb-1">
                    Physical Campus Location &amp; Address
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. 45/A, Mosque Street, Kattumannarkoil, Cuddalore Dist"
                    value={formData.location}
                    onChange={(e) => setFormData({ ...formData, location: e.target.value })}
                    className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-slate-800 focus:border-[#1765B5] focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-[10.5px] font-bold text-slate-600 uppercase mb-1">
                    Classes Offered (Comma-separated)
                  </label>
                  <input
                    type="text"
                    placeholder="Pre-KG, LKG, UKG, Std I, Std II, Std III, Std IV, Std V"
                    value={formData.classes}
                    onChange={(e) => setFormData({ ...formData, classes: e.target.value })}
                    className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-slate-800 focus:border-[#1765B5] focus:outline-none"
                  />
                </div>

                <div className="flex items-center justify-end gap-3 pt-3 border-t border-slate-100">
                  <button
                    type="button"
                    onClick={closeBranchModals}
                    className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-50 cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="rounded-xl bg-[#0F3A78] px-5 py-2 text-xs font-semibold text-white shadow-xs hover:bg-[#1765B5] transition-colors cursor-pointer"
                  >
                    Create &amp; Activate Branch
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* ========================================================= */}
      {/* MODAL 2: EDIT BRANCH MODAL                                */}
      {/* ========================================================= */}
      <AnimatePresence>
        {editingBranch && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-xs p-4">
            <motion.div
              initial={reduceMotion ? false : { opacity: 0, scale: 0.96, y: 8 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={reduceMotion ? undefined : { opacity: 0, scale: 0.96, y: 8 }}
              transition={{ duration: 0.18 }}
              className="w-full max-w-lg rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl space-y-4"
            >
              <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                <h3 className="text-base font-bold text-slate-900">
                  Edit Branch &middot; <span className="font-mono text-[#1765B5]">{editingBranch.code}</span>
                </h3>
                <button
                  type="button"
                  onClick={() => setEditingBranch(null)}
                  className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700 cursor-pointer"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>

              <form onSubmit={handleEditBranch} className="space-y-3 text-xs">
                <div>
                  <label className="block text-[10.5px] font-bold text-slate-600 uppercase mb-1">
                    Branch Name
                  </label>
                  <input
                    type="text"
                    required
                    value={editingBranch.name}
                    onChange={(e) => setEditingBranch({ ...editingBranch, name: e.target.value })}
                    className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-slate-800 focus:border-[#1765B5] focus:outline-none"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[10.5px] font-bold text-slate-600 uppercase mb-1">
                      Principal
                    </label>
                    <input
                      type="text"
                      required
                      value={editingBranch.principal}
                      onChange={(e) =>
                        setEditingBranch({ ...editingBranch, principal: e.target.value })
                      }
                      className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-slate-800 focus:border-[#1765B5] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-[10.5px] font-bold text-slate-600 uppercase mb-1">
                      Phone
                    </label>
                    <input
                      type="text"
                      required
                      value={editingBranch.phone}
                      onChange={(e) => setEditingBranch({ ...editingBranch, phone: e.target.value })}
                      className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-slate-800 font-mono focus:border-[#1765B5] focus:outline-none"
                    />
                  </div>
                </div>

                <CampusCategoryField
                  value={editingBranch.category || campusCategories[0]}
                  categories={campusCategories}
                  onChange={(category) => setEditingBranch({ ...editingBranch, category })}
                  onCreateCategory={handleCreateCategory}
                  onUpdateCategory={handleUpdateCategory}
                  onDeleteCategory={handleDeleteCategory}
                />

                <div>
                  <label className="block text-[10.5px] font-bold text-slate-600 uppercase mb-1">
                    Location / Address
                  </label>
                  <input
                    type="text"
                    required
                    value={editingBranch.location}
                    onChange={(e) =>
                      setEditingBranch({ ...editingBranch, location: e.target.value })
                    }
                    className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-slate-800 focus:border-[#1765B5] focus:outline-none"
                  />
                </div>

                <div className="flex items-center justify-end gap-3 pt-3 border-t border-slate-100">
                  <button
                    type="button"
                    onClick={() => setEditingBranch(null)}
                    className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-50 cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="rounded-xl bg-[#0F3A78] px-5 py-2 text-xs font-semibold text-white shadow-xs hover:bg-[#1765B5] transition-colors cursor-pointer"
                  >
                    Save Changes
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* ========================================================= */}
      {/* MODAL 3: VIEW BRANCH PROFILE MODAL                        */}
      {/* ========================================================= */}
      <AnimatePresence>
        {viewingBranch && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-xs p-4">
            <motion.div
              initial={reduceMotion ? false : { opacity: 0, scale: 0.96, y: 8 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={reduceMotion ? undefined : { opacity: 0, scale: 0.96, y: 8 }}
              transition={{ duration: 0.18 }}
              className="w-full max-w-lg rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl space-y-4"
            >
              <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                <div className="flex items-center gap-2">
                  <span className="font-mono text-xs font-bold bg-sky-50 text-sky-700 px-2 py-0.5 rounded-md ring-1 ring-sky-200">
                    {viewingBranch.code}
                  </span>
                  <h3 className="text-base font-bold text-slate-900">{viewingBranch.name}</h3>
                </div>
                <button
                  type="button"
                  onClick={() => setViewingBranch(null)}
                  className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700 cursor-pointer"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>

              <div className="space-y-3 text-xs">
                <div className="grid grid-cols-2 gap-3 bg-slate-50 p-3.5 rounded-xl">
                  <div>
                    <p className="text-[10px] text-slate-400 font-bold uppercase">Principal</p>
                    <p className="font-semibold text-slate-900 mt-0.5">{viewingBranch.principal}</p>
                  </div>
                  <div>
                    <p className="text-[10px] text-slate-400 font-bold uppercase">Phone</p>
                    <p className="font-mono font-semibold text-slate-900 mt-0.5">{viewingBranch.phone}</p>
                  </div>
                  <div className="col-span-2">
                    <p className="text-[10px] text-slate-400 font-bold uppercase">Location</p>
                    <p className="font-medium text-slate-800 mt-0.5">{viewingBranch.location}</p>
                  </div>
                </div>

                <div className="rounded-xl border border-slate-100 p-3 space-y-2">
                  <p className="text-xs font-bold text-slate-800">Branch Performance Metrics</p>
                  <div className="grid grid-cols-3 gap-2 text-center">
                    <div className="p-2.5 bg-slate-50 rounded-xl">
                      <p className="text-[10px] text-slate-400 uppercase font-bold">Students</p>
                      <p className="font-bold text-slate-900 mt-0.5">
                        {(liveStatsByBranch[String(viewingBranch.id)] || viewingBranch.stats)?.totalStudents || 0}
                      </p>
                    </div>
                    <div className="p-2.5 bg-slate-50 rounded-xl">
                      <p className="text-[10px] text-slate-400 uppercase font-bold">Faculty</p>
                      <p className="font-bold text-slate-900 mt-0.5">
                        {(liveStatsByBranch[String(viewingBranch.id)] || viewingBranch.stats)?.teachersCount || 0}
                      </p>
                    </div>
                    <div className="p-2.5 bg-sky-50 rounded-xl">
                      <p className="text-[10px] text-sky-600 uppercase font-bold">Attendance</p>
                      <p className="font-bold text-[#0F3A78] mt-0.5">
                        {(liveStatsByBranch[String(viewingBranch.id)] || viewingBranch.stats)?.attendancePercentage ?? 0}%
                      </p>
                    </div>
                  </div>
                </div>
              </div>

              <div className="flex items-center justify-between pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => {
                    handleSwitchBranch(viewingBranch.id)
                    setViewingBranch(null)
                  }}
                  className="rounded-xl bg-[#0F3A78] px-4 py-2 text-xs font-semibold text-white hover:bg-[#1765B5] transition-colors cursor-pointer"
                >
                  Switch ERP to this Campus
                </button>

                <button
                  type="button"
                  onClick={() => setViewingBranch(null)}
                  className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-50 cursor-pointer"
                >
                  Close
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* ========================================================= */}
      {/* MODAL 4: MANAGE CAMPUS CATEGORIES                         */}
      {/* ========================================================= */}
      <AnimatePresence>
        {isCategoryModalOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-xs p-4">
            <motion.div
              initial={reduceMotion ? false : { opacity: 0, scale: 0.96, y: 8 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={reduceMotion ? undefined : { opacity: 0, scale: 0.96, y: 8 }}
              transition={{ duration: 0.18 }}
              className="w-full max-w-lg rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl space-y-4"
            >
              <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                <div>
                  <h3 className="text-base font-bold text-slate-900">Manage Campus Categories</h3>
                  <p className="text-[11px] text-slate-500 mt-0.5">
                    Create, rename, or remove campus categories used by school branches.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setIsCategoryModalOpen(false)}
                  className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700 cursor-pointer"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>

              <form
                onSubmit={(e) => {
                  e.preventDefault()
                  if (handleCreateCategory(newCategoryDraft)) {
                    setNewCategoryDraft('')
                  }
                }}
                className="flex items-center gap-2 text-xs"
              >
                <input
                  type="text"
                  placeholder="Enter new campus category..."
                  value={newCategoryDraft}
                  onChange={(e) => setNewCategoryDraft(e.target.value)}
                  className="flex-1 rounded-xl border border-slate-200 bg-white px-3 py-2 text-slate-800 focus:border-[#1765B5] focus:outline-none"
                />
                <button
                  type="submit"
                  className="inline-flex items-center gap-1 rounded-xl bg-[#0F3A78] px-4 py-2 font-semibold text-white hover:bg-[#1765B5] transition-colors cursor-pointer"
                >
                  <Plus className="h-3.5 w-3.5" />
                  <span>Add</span>
                </button>
              </form>

              <div className="max-h-72 overflow-y-auto divide-y divide-slate-100 rounded-xl border border-slate-200">
                {campusCategories.length === 0 ? (
                  <p className="px-4 py-6 text-center text-xs text-slate-500">
                    No campus categories yet. Add one above.
                  </p>
                ) : (
                  campusCategories.map((cat) => {
                    const usageCount = branches.filter((b) => b.category === cat).length
                    const isEditing = editingCategoryKey === cat
                    return (
                      <div key={cat} className="flex items-center justify-between gap-2 px-3.5 py-2.5 text-xs">
                        {isEditing ? (
                          <div className="flex flex-1 items-center gap-1.5">
                            <input
                              type="text"
                              autoFocus
                              value={editingCategoryValue}
                              onChange={(e) => setEditingCategoryValue(e.target.value)}
                              onKeyDown={(e) => {
                                if (e.key === 'Enter') {
                                  e.preventDefault()
                                  if (handleUpdateCategory(cat, editingCategoryValue)) {
                                    setEditingCategoryKey(null)
                                    setEditingCategoryValue('')
                                  }
                                } else if (e.key === 'Escape') {
                                  setEditingCategoryKey(null)
                                  setEditingCategoryValue('')
                                }
                              }}
                              className="flex-1 rounded-lg border border-[#1765B5] bg-white px-2.5 py-1.5 text-slate-800 focus:outline-none"
                            />
                            <button
                              type="button"
                              onClick={() => {
                                if (handleUpdateCategory(cat, editingCategoryValue)) {
                                  setEditingCategoryKey(null)
                                  setEditingCategoryValue('')
                                }
                              }}
                              className="rounded-lg bg-[#0F3A78] px-2.5 py-1.5 text-[11px] font-semibold text-white hover:bg-[#1765B5] cursor-pointer"
                            >
                              Save
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                setEditingCategoryKey(null)
                                setEditingCategoryValue('')
                              }}
                              className="rounded-lg border border-slate-200 px-2.5 py-1.5 text-[11px] font-semibold text-slate-600 hover:bg-slate-50 cursor-pointer"
                            >
                              Cancel
                            </button>
                          </div>
                        ) : (
                          <>
                            <div className="min-w-0">
                              <p className="font-semibold text-slate-800 truncate">{cat}</p>
                              <p className="text-[10.5px] text-slate-400">
                                {usageCount} {usageCount === 1 ? 'branch' : 'branches'}
                              </p>
                            </div>
                            <div className="flex items-center gap-1.5 shrink-0">
                              <button
                                type="button"
                                title="Edit category"
                                onClick={() => {
                                  setEditingCategoryKey(cat)
                                  setEditingCategoryValue(cat)
                                }}
                                className="rounded-lg border border-sky-200 bg-sky-50 p-1.5 text-sky-700 hover:bg-sky-100 transition-colors cursor-pointer"
                              >
                                <Edit2 className="h-3.5 w-3.5" />
                              </button>
                              <button
                                type="button"
                                title="Delete category"
                                onClick={() =>
                                  setDeleteConfirmation({
                                    title: 'Delete Campus Category',
                                    message: usageCount > 0
                                      ? `Delete "${cat}"? It will be cleared from ${usageCount} assigned ${usageCount === 1 ? 'branch' : 'branches'}.`
                                      : `Are you sure you want to delete "${cat}"?`,
                                    onConfirm: () => {
                                      handleDeleteCategory(cat)
                                      setDeleteConfirmation(null)
                                    },
                                  })
                                }
                                className="rounded-lg border border-rose-200 bg-rose-50 p-1.5 text-rose-600 hover:bg-rose-100 transition-colors cursor-pointer"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </button>
                            </div>
                          </>
                        )}
                      </div>
                    )
                  })
                )}
              </div>

              <div className="flex justify-end pt-2 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setIsCategoryModalOpen(false)}
                  className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-50 cursor-pointer"
                >
                  Done
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* ========================================================= */}
      {/* DELETE CONFIRMATION DIALOG                                */}
      {/* ========================================================= */}
      <AnimatePresence>
        {deleteConfirmation && (
          <div className="fixed inset-0 z-[60] flex items-center justify-center bg-slate-900/50 backdrop-blur-xs p-4">
            <motion.div
              initial={reduceMotion ? false : { opacity: 0, scale: 0.96, y: 8 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={reduceMotion ? undefined : { opacity: 0, scale: 0.96, y: 8 }}
              transition={{ duration: 0.18 }}
              className="w-full max-w-sm rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl space-y-4"
            >
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-rose-100 text-rose-600">
                  <AlertTriangle className="h-5 w-5" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-slate-900">{deleteConfirmation.title}</h3>
                  <p className="text-xs text-slate-500 mt-1">{deleteConfirmation.message}</p>
                </div>
              </div>

              <div className="flex items-center justify-end gap-3 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setDeleteConfirmation(null)}
                  className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-50 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={deleteConfirmation.onConfirm}
                  className="rounded-xl bg-rose-600 px-4 py-2 text-xs font-semibold text-white hover:bg-rose-700 shadow-2xs cursor-pointer"
                >
                  Yes, Delete
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  )
}
