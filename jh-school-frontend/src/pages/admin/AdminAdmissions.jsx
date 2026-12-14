import { useState, useEffect, useRef } from 'react'
import { useOutletContext, useSearchParams } from 'react-router-dom'
import {
  AlertCircle,
  Building2,
  Calendar,
  Check,
  CheckCircle2,
  Clock,
  Download,
  Edit2,
  Eye,
  FileSpreadsheet,
  FileText,
  Filter,
  GraduationCap,
  Layers,
  Mail,
  MapPin,
  Phone,
  Plus,
  Printer,
  RotateCcw,
  Search,
  ShieldCheck,
  Sparkles,
  Tag,
  Trash2,
  Upload,
  UserCheck,
  Users,
  X,
  XCircle,
} from 'lucide-react'
import { adminBranches } from '../../data/adminData'
import { useSettingsStore } from '../../data/settingsStore'
import { invalidateAcademicStore } from './academic/academicStore'
import { isValidMobile10Digits, readCompressedImageDataUrl, sanitizeMobile10Digits } from '../../lib/utils'

const ADM_CLASSES_KEY = 'jh_adm_classes_by_branch_v1'
const ADM_SECTIONS_KEY = 'jh_adm_sections_v1'
const ADM_RELATIONS_KEY = 'jh_adm_relations_v1'
const ADM_FEES_GROUPS_KEY = 'jh_adm_fees_groups_v1'
const DEFAULT_SECTIONS = ['A', 'B', 'C']
const DEFAULT_RELATIONS = ['Father', 'Mother', 'Guardian']
const DEFAULT_FEES_GROUPS = [
  'Term Tuition Fee',
  'Annual Comprehensive Fee',
  'RTE Free Scholarship',
  'Madarasa Boarding Fee',
]

const createDefaultExtraGuardians = (address = 'Lalpet, Cuddalore Dist') => ([
  {
    id: 'grd-mother-default',
    relation: 'Mother',
    name: '',
    mobile: '',
    email: '',
    occupation: '',
    address,
  },
])

function localDateValue(date = new Date()) {
  const offset = date.getTimezoneOffset() * 60_000
  return new Date(date.getTime() - offset).toISOString().slice(0, 10)
}

function admissionText(value) {
  return String(value ?? '').trim()
}

function parseCsvRows(text) {
  const rows = []
  let row = []
  let field = ''
  let quoted = false
  const source = String(text || '').replace(/^\uFEFF/, '')
  for (let index = 0; index < source.length; index += 1) {
    const char = source[index]
    if (char === '"') {
      if (quoted && source[index + 1] === '"') {
        field += '"'
        index += 1
      } else {
        quoted = !quoted
      }
    } else if (char === ',' && !quoted) {
      row.push(field.trim())
      field = ''
    } else if ((char === '\n' || char === '\r') && !quoted) {
      if (char === '\r' && source[index + 1] === '\n') index += 1
      row.push(field.trim())
      if (row.some((cell) => cell !== '')) rows.push(row)
      row = []
      field = ''
    } else {
      field += char
    }
  }
  if (quoted) throw new Error('A quoted CSV field is not closed. Check the file and try again.')
  row.push(field.trim())
  if (row.some((cell) => cell !== '')) rows.push(row)
  return rows
}

function defaultClassesForBranch(branchId) {
  if (branchId === '2') return ['Hifz Quran', 'Tajweed', 'Dheeniyath Foundation', 'Primary Arabic']
  if (branchId === '3') return ['Nursery / Pre-KG', 'Montessori Foundation', 'LKG English Immersion']
  return ['LKG', 'UKG', 'I STD', 'II STD', 'III STD', 'IV STD', 'V STD']
}

function loadJsonStorage(key, fallback) {
  try {
    const raw = localStorage.getItem(key)
    if (raw !== null) {
      const parsed = JSON.parse(raw)
      if (parsed !== null && typeof parsed === 'object') return parsed
    }
  } catch {
    // Ignore storage read errors
  }
  return fallback
}

function saveJsonStorage(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value))
  } catch {
    // Ignore storage write errors
  }
}

function getBranchRegPrefix(branchObj, branchId, academicYear) {
  const rawCode = String(branchObj?.code || branchObj?.shortName || `BR-${branchId}`).trim().toUpperCase()
  const cleanCode = rawCode.replace(/[^A-Z0-9-]+/g, '-').replace(/^-|-$/g, '') || `BR${branchId}`
  const yearMatch = String(academicYear || '').match(/\d{4}/)
  const year = yearMatch ? yearMatch[0] : String(new Date().getFullYear())
  return `${cleanCode}-${year}`
}

function computeNextRegisterNo(branchObj, branchId, academicYear, records = []) {
  const prefix = getBranchRegPrefix(branchObj, branchId, academicYear)
  const usedSet = new Set(
    records.map((r) => String(r?.registerNo || r?.admissionNo || '').trim().toUpperCase()).filter(Boolean),
  )
  const prefixEscaped = prefix.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
  const prefixRegex = new RegExp(`^${prefixEscaped}-(\\d+)$`, 'i')
  let maxSeq = 0
  for (const r of records) {
    const reg = String(r?.registerNo || r?.admissionNo || '').trim()
    if (!reg) continue
    const match = reg.match(prefixRegex)
    if (match) {
      const n = parseInt(match[1], 10)
      if (Number.isFinite(n) && n > maxSeq) maxSeq = n
    } else if (String(r?.branchId || '') === String(branchId)) {
      const tail = reg.match(/-(\d+)$/)
      if (tail) {
        const n = parseInt(tail[1], 10)
        if (Number.isFinite(n) && n > maxSeq) maxSeq = n
      }
    }
  }
  let seq = maxSeq + 1
  let candidate = `${prefix}-${String(seq).padStart(3, '0')}`
  while (usedSet.has(candidate.toUpperCase())) {
    seq += 1
    candidate = `${prefix}-${String(seq).padStart(3, '0')}`
  }
  return candidate
}

function computeNextRollNo(branchId, classApplied, section, records = []) {
  const scoped = records.filter((r) => {
    if (String(r?.branchId || '') !== String(branchId)) return false
    if (classApplied && String(r?.classApplied || r?.class || '') !== String(classApplied)) return false
    if (section && String(r?.section || 'A') !== String(section)) return false
    return true
  })
  const usedRolls = new Set()
  let maxRoll = 0
  for (const r of scoped) {
    const num = parseInt(String(r?.roll || r?.rollNo || '').trim(), 10)
    if (Number.isFinite(num) && num > 0) {
      usedRolls.add(num)
      if (num > maxRoll) maxRoll = num
    }
  }
  let next = maxRoll + 1
  while (usedRolls.has(next)) next += 1
  return String(next).padStart(2, '0')
}

function InlineOptionEditor({
  label,
  required = false,
  value,
  options,
  onChange,
  onAdd,
  onEdit,
  onDelete,
  placeholder,
  secondaryPlaceholder = '',
  secondaryDefault = '',
  emptyOptionLabel = '',
}) {
  const [mode, setMode] = useState(null) // null | 'add' | 'edit' | 'delete'
  const [primary, setPrimary] = useState('')
  const [secondary, setSecondary] = useState('')
  const [busy, setBusy] = useState(false)

  const currentOpt = options.find((opt) => String(opt.value) === String(value))

  const startAdd = () => {
    setPrimary('')
    setSecondary(secondaryDefault)
    setMode('add')
  }

  const startEdit = () => {
    if (!currentOpt) return
    setPrimary(currentOpt.editValue ?? currentOpt.label)
    setSecondary(currentOpt.secondaryValue ?? secondaryDefault)
    setMode('edit')
  }

  const handleConfirm = async () => {
    const clean = primary.trim()
    if (!clean || busy) return
    setBusy(true)
    try {
      const nextVal = mode === 'edit'
        ? await onEdit(currentOpt, clean, secondary.trim())
        : await onAdd(clean, secondary.trim())
      if (nextVal !== null && nextVal !== undefined) {
        onChange(String(nextVal))
        setMode(null)
        setPrimary('')
        setSecondary('')
      }
    } finally {
      setBusy(false)
    }
  }

  return (
    <div>
      <div className="flex items-center justify-between mb-1 gap-2">
        <label className="block text-xs font-semibold text-slate-700">
          {label} {required && <span className="text-rose-500">*</span>}
        </label>
        {!mode && (
          <button
            type="button"
            onClick={startAdd}
            className="text-[11px] font-semibold text-[#1765B5] hover:text-[#0F3A78] cursor-pointer"
          >
            + Add
          </button>
        )}
      </div>

      {mode === 'add' || mode === 'edit' ? (
        <div className="space-y-1.5">
          <div className="flex items-center gap-1.5">
            <input
              type="text"
              autoFocus
              placeholder={placeholder}
              value={primary}
              onChange={(e) => setPrimary(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault()
                  handleConfirm()
                } else if (e.key === 'Escape') {
                  e.preventDefault()
                  setMode(null)
                }
              }}
              className="flex-1 min-w-0 px-2.5 py-2 rounded-xl border border-[#1765B5] bg-white text-xs font-medium focus:outline-none"
            />
            {secondaryPlaceholder && (
              <input
                type="text"
                placeholder={secondaryPlaceholder}
                value={secondary}
                onChange={(e) => setSecondary(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault()
                    handleConfirm()
                  } else if (e.key === 'Escape') {
                    e.preventDefault()
                    setMode(null)
                  }
                }}
                className="w-24 px-2 py-2 rounded-xl border border-slate-200 bg-white text-xs font-medium focus:border-[#1765B5] focus:outline-none"
              />
            )}
          </div>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              disabled={busy || !primary.trim()}
              onClick={handleConfirm}
              className="rounded-lg bg-[#0F3A78] px-3 py-1.5 text-[11px] font-semibold text-white hover:bg-[#1765B5] disabled:opacity-50 cursor-pointer"
            >
              {mode === 'edit' ? 'Save' : 'Add'}
            </button>
            <button
              type="button"
              onClick={() => setMode(null)}
              className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-[11px] font-semibold text-slate-600 hover:bg-slate-50 cursor-pointer"
            >
              Cancel
            </button>
          </div>
        </div>
      ) : mode === 'delete' && currentOpt ? (
        <div className="flex items-center justify-between gap-2 rounded-xl border border-rose-200 bg-rose-50 px-2.5 py-1.5">
          <span className="truncate text-[11px] font-medium text-rose-700">
            Delete &ldquo;{currentOpt.editValue ?? currentOpt.label}&rdquo;?
          </span>
          <div className="flex items-center gap-1 shrink-0">
            <button
              type="button"
              disabled={busy}
              onClick={async () => {
                setBusy(true)
                try {
                  const nextVal = await onDelete(currentOpt)
                  onChange(nextVal !== undefined && nextVal !== null ? String(nextVal) : '')
                  setMode(null)
                } finally {
                  setBusy(false)
                }
              }}
              className="rounded-lg bg-rose-600 px-2 py-1 text-[10.5px] font-semibold text-white hover:bg-rose-700 cursor-pointer"
            >
              Delete
            </button>
            <button
              type="button"
              onClick={() => setMode(null)}
              className="rounded-lg border border-slate-200 bg-white px-2 py-1 text-[10.5px] font-semibold text-slate-600 hover:bg-slate-50 cursor-pointer"
            >
              Cancel
            </button>
          </div>
        </div>
      ) : (
        <div className="flex items-center gap-1.5">
          <select
            value={value}
            onChange={(e) => {
              if (e.target.value === '__add_new__') {
                startAdd()
                return
              }
              onChange(e.target.value)
            }}
            className="flex-1 min-w-0 px-3 py-2 rounded-xl border border-slate-200 bg-white text-xs font-medium focus:outline-none focus:border-[#0F3A78]"
          >
            {emptyOptionLabel && <option value="">{emptyOptionLabel}</option>}
            {!emptyOptionLabel && options.length === 0 && <option value="">No options configured</option>}
            {options.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
            <option value="__add_new__">+ Add New {label}...</option>
          </select>
          {currentOpt && (
            <>
              <button
                type="button"
                title={`Edit ${label}`}
                onClick={startEdit}
                className="rounded-xl border border-sky-200 bg-sky-50 p-2 text-sky-700 hover:bg-sky-100 transition-colors cursor-pointer"
              >
                <Edit2 className="h-3.5 w-3.5" />
              </button>
              {onDelete && (
                <button
                  type="button"
                  title={`Delete ${label}`}
                  onClick={() => setMode('delete')}
                  className="rounded-xl border border-rose-200 bg-rose-50 p-2 text-rose-600 hover:bg-rose-100 transition-colors cursor-pointer"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              )}
            </>
          )}
        </div>
      )}
    </div>
  )
}

export function AdminAdmissions() {
  const [searchParams, setSearchParams] = useSearchParams()
  const outletCtx = useOutletContext() || {}
  const globalSelectedBranch = outletCtx.selectedBranch || 'all'

  // Determine active tab from URL: ?tab=online | create | import | category (also supports legacy ?action=...)
  const activeTabParam = searchParams.get('tab') || searchParams.get('action')
  const defaultTab = activeTabParam === 'create'
    ? 'create'
    : activeTabParam === 'import'
    ? 'import'
    : activeTabParam === 'category' || activeTabParam === 'categories'
    ? 'category'
    : 'online'

  const [activeTab, setActiveTab] = useState(defaultTab)

  // Sync tab with URL
  useEffect(() => {
    const p = searchParams.get('tab') || searchParams.get('action')
    if (p === 'create') setActiveTab('create')
    else if (p === 'import') setActiveTab('import')
    else if (p === 'category' || p === 'categories') setActiveTab('category')
    else if (p === 'online') setActiveTab('online')
  }, [searchParams])

  const switchTab = (tabKey) => {
    setActiveTab(tabKey)
    const newParams = new URLSearchParams(searchParams)
    newParams.set('tab', tabKey)
    newParams.delete('action')
    setSearchParams(newParams, { replace: true })
  }

  // Master States
  const [admissions, setAdmissions] = useState([])
  const [admissionsLoading, setAdmissionsLoading] = useState(true)
  const [admissionsLoadError, setAdmissionsLoadError] = useState('')
  const [admissionsReloadKey, setAdmissionsReloadKey] = useState(0)
  const [existingStudents, setExistingStudents] = useState([])
  const [existingParentsList, setExistingParentsList] = useState([])
  const [transportRoutes, setTransportRoutes] = useState([])
  const [, setTrashedAdmissions] = useState([])
  const [categories, setCategories] = useState([])
  const [academicClasses, setAcademicClasses] = useState([])
  const [academicSections, setAcademicSections] = useState([])
  const [classesByBranch, setClassesByBranch] = useState(() => loadJsonStorage(ADM_CLASSES_KEY, {}))
  const [sectionsList, setSectionsList] = useState(() => {
    const saved = loadJsonStorage(ADM_SECTIONS_KEY, null)
    return Array.isArray(saved) ? saved : DEFAULT_SECTIONS
  })
  const [relationsList, setRelationsList] = useState(() => {
    const saved = loadJsonStorage(ADM_RELATIONS_KEY, null)
    return Array.isArray(saved) ? saved : DEFAULT_RELATIONS
  })
  const [feesGroupsList, setFeesGroupsList] = useState(() => {
    const saved = loadJsonStorage(ADM_FEES_GROUPS_KEY, null)
    return Array.isArray(saved) ? saved : DEFAULT_FEES_GROUPS
  })
  const [toastMessage, setToastMessage] = useState(null)

  const liveBranches = (Array.isArray(outletCtx.branchesList) && outletCtx.branchesList.length
    ? outletCtx.branchesList
    : adminBranches
  ).filter((b) => b.id !== 'all')

  const showToast = (msg, type = 'success') => {
    setToastMessage({ msg, type })
    setTimeout(() => setToastMessage(null), 4000)
  }

  const requestJson = async (url, options = {}) => {
    const response = await fetch(url, {
      credentials: 'same-origin',
      ...options,
      headers: { ...(options.body ? { 'Content-Type': 'application/json' } : {}), ...options.headers },
    })
    if (response.status === 204) return null
    const contentType = response.headers.get('content-type') || ''
    if (!contentType.includes('application/json')) {
      throw new Error('The admissions API did not return JSON. Restart the app and reload the page.')
    }
    const text = await response.text()
    const data = text ? JSON.parse(text) : {}
    if (!response.ok) throw new Error(data.message || 'Could not save admission data.')
    return data
  }

  const persistAdmissionOptions = async (options) => {
    try {
      const { options: savedOptions } = await requestJson('/api/admission-options', {
        method: 'PUT',
        body: JSON.stringify({ options }),
      })
      return savedOptions
    } catch (error) {
      showToast(error.message, 'error')
      return null
    }
  }

  const refreshAcademicOptions = async () => {
    try {
      const data = await requestJson('/api/students/academic-options?branch=all')
      setAcademicClasses(Array.isArray(data?.classes) ? data.classes : [])
      setAcademicSections(Array.isArray(data?.sections) ? data.sections : [])
    } catch {
      // Keep current options if refresh fails
    }
  }

  useEffect(() => {
    let active = true
    setAdmissionsLoading(true)
    setAdmissionsLoadError('')
    Promise.all([
      requestJson('/api/admissions?branch=all'),
      requestJson('/api/admission-categories'),
      requestJson('/api/students?branch=all').catch(() => ({ students: [] })),
      requestJson('/api/parents?branch=all').catch(() => ({ parents: [] })),
      requestJson('/api/transport/bootstrap').catch(() => ({ routes: [], vehicles: [] })),
      requestJson('/api/student-accounting/bootstrap').catch(() => ({ feesGroups: [] })),
      requestJson('/api/admission-options'),
      requestJson('/api/students/academic-options?branch=all').catch(() => ({ classes: [], sections: [] })),
    ])
      .then(([admissionData, categoryData, studentData, parentData, transportData, saData, optionData, academicData]) => {
        if (!active) return
        setAdmissions(admissionData.admissions || [])
        setCategories(categoryData.categories || [])
        setAcademicClasses(Array.isArray(academicData?.classes) ? academicData.classes : [])
        setAcademicSections(Array.isArray(academicData?.sections) ? academicData.sections : [])
        const options = optionData.options || {}
        const nextClassesByBranch = options.classesByBranch && typeof options.classesByBranch === 'object'
          ? options.classesByBranch
          : {}
        const nextSections = Array.isArray(options.sections) ? options.sections : DEFAULT_SECTIONS
        const nextRelations = Array.isArray(options.relations) ? options.relations : DEFAULT_RELATIONS
        const storedFeesGroups = Array.isArray(options.feesGroups) ? options.feesGroups : DEFAULT_FEES_GROUPS
        setClassesByBranch(nextClassesByBranch)
        setSectionsList(nextSections)
        setRelationsList(nextRelations)
        const accountingFeesGroups = Array.isArray(saData?.feesGroups)
          ? saData.feesGroups.map((g) => String(g?.name || '').trim()).filter(Boolean)
          : []
        setFeesGroupsList([...new Set([...storedFeesGroups, ...accountingFeesGroups])])
        saveJsonStorage(ADM_CLASSES_KEY, nextClassesByBranch)
        saveJsonStorage(ADM_SECTIONS_KEY, nextSections)
        saveJsonStorage(ADM_RELATIONS_KEY, nextRelations)
        saveJsonStorage(ADM_FEES_GROUPS_KEY, [...new Set([...storedFeesGroups, ...accountingFeesGroups])])
        setExistingStudents(Array.isArray(studentData?.students) ? studentData.students : [])
        setExistingParentsList(Array.isArray(parentData?.parents) ? parentData.parents : [])
        const vehicles = Array.isArray(transportData?.vehicles) ? transportData.vehicles : []
        const routesRaw = Array.isArray(transportData?.routes) ? transportData.routes : []
        const normalizedRoutes = routesRaw.map((r) => {
          const veh = vehicles.find((v) => String(v.id) === String(r.vehicleId))
          return {
            ...r,
            id: String(r.id),
            name: String(r.routeName || r.name || r.id),
            vehicleNo: String(r.vehicleNo || veh?.vehicleNo || veh?.registrationNo || ''),
          }
        })
        setTransportRoutes(normalizedRoutes)
      })
      .catch((error) => {
        if (active) {
          setAdmissionsLoadError(error.message)
          showToast(error.message, 'error')
        }
      })
      .finally(() => {
        if (active) setAdmissionsLoading(false)
      })
    return () => { active = false }
  }, [globalSelectedBranch, admissionsReloadKey])

  // --------------------------------------------------------------------------
  // TAB 1: ONLINE ADMISSION FILTERS & DETAIL MODAL
  // --------------------------------------------------------------------------
  const [filterBranch, setFilterBranch] = useState(globalSelectedBranch === 'all' ? 'all' : globalSelectedBranch)
  const [filterClass, setFilterClass] = useState('all')
  const [filterStatus, setFilterStatus] = useState('all')
  const [searchQuery, setSearchQuery] = useState('')
  const [detailModalApp, setDetailModalApp] = useState(null)
  const [busyAdmissionIds, setBusyAdmissionIds] = useState(() => new Set())

  // Sync when top global branch switches
  useEffect(() => {
    setFilterBranch(globalSelectedBranch)
  }, [globalSelectedBranch])

  const availableClassesForFilter = filterBranch === 'all'
    ? [...new Set(academicClasses.map((c) => String(c.name || '').trim()).filter(Boolean))]
    : [...new Set(academicClasses.filter((c) => String(c.branchId || '') === String(filterBranch)).map((c) => String(c.name || '').trim()).filter(Boolean))]

  const filteredAdmissions = admissions.filter((app) => {
    if (filterBranch !== 'all' && String(app.branchId) !== String(filterBranch)) return false
    if (filterClass !== 'all' && admissionText(app.classApplied) !== filterClass) return false
    if (filterStatus !== 'all' && admissionText(app.status) !== filterStatus) return false
    if (searchQuery.trim()) {
      const q = searchQuery.trim().toLowerCase()
      const match = [app.name, app.registerNo, app.tokenNumber, app.parentName, app.phone, app.email, app.category]
        .some((value) => admissionText(value).toLowerCase().includes(q))
      if (!match) return false
    }
    return true
  })

  const handleUpdateStatus = async (appId, newStatus, overrides = null) => {
    if (busyAdmissionIds.has(appId)) return
    const current = admissions.find((item) => item.id === appId)
    if (!current) return
    const updated = { ...current, ...(overrides || {}), status: newStatus }
    setBusyAdmissionIds((previous) => new Set(previous).add(appId))
    try {
      const { admission } = await requestJson(`/api/admissions/${encodeURIComponent(appId)}`, {
        method: 'PUT', body: JSON.stringify(updated),
      })
      setAdmissions((prev) => prev.map((item) => item.id === appId ? admission : item))
      if (detailModalApp?.id === appId) setDetailModalApp(admission)
      if (newStatus === 'Approved') {
        invalidateAcademicStore()
        await refreshAcademicOptions()
      }
      showToast(`Application ${appId} marked as ${newStatus}`)
    } catch (error) {
      showToast(error.message, 'error')
    } finally {
      setBusyAdmissionIds((previous) => {
        const next = new Set(previous)
        next.delete(appId)
        return next
      })
    }
  }

  const handleDeleteAdmission = async (app) => {
    if (busyAdmissionIds.has(app.id)) return
    if (!window.confirm(`Permanently delete ${app.registerNo || app.name || 'this application'}? This cannot be undone.`)) return
    setBusyAdmissionIds((previous) => new Set(previous).add(app.id))
    try {
      await requestJson(`/api/admissions/${encodeURIComponent(app.id)}`, { method: 'DELETE' })
      setAdmissions((prev) => prev.filter((item) => item.id !== app.id))
      setTrashedAdmissions((prev) => [app, ...prev])
      if (detailModalApp?.id === app.id) setDetailModalApp(null)
      showToast(`Application ${app.registerNo} removed`, 'info')
    } catch (error) {
      showToast(error.message, 'error')
    } finally {
      setBusyAdmissionIds((previous) => {
        const next = new Set(previous)
        next.delete(app.id)
        return next
      })
    }
  }

  // --------------------------------------------------------------------------
  // TAB 2: CREATE ADMISSION STATE & HANDLERS (Matches student/add)
  // --------------------------------------------------------------------------
  const [createBranch, setCreateBranch] = useState(
    globalSelectedBranch !== 'all' ? globalSelectedBranch : String(liveBranches[0]?.id || ''),
  )
  const [parentExistingToggle, setParentExistingToggle] = useState(false)
  const [selectedExistingParentId, setSelectedExistingParentId] = useState('')

  const { sessions: settingsSessions } = useSettingsStore()
  const [editingAcademicYear, setEditingAcademicYear] = useState(false)
  const academicYearOptions = [
    ...new Set([
      ...(Array.isArray(settingsSessions)
        ? settingsSessions.map((s) => String(s?.name || '').replace(/–/g, '-').trim()).filter(Boolean)
        : []),
      '2026-2027',
      '2025-2026',
      '2027-2028',
    ]),
  ]

  const getAcademicClassesForBranch = (branchId) =>
    academicClasses.filter((cls) => cls && String(cls.branchId || '') === String(branchId))

  const getAcademicSectionsForClass = (branchId, classId) => {
    if (!classId) return []
    return academicSections.filter(
      (sec) =>
        sec &&
        String(sec.branchId || '') === String(branchId) &&
        String(sec.classId || '') === String(classId),
    )
  }

  const allSequenceRecords = [...admissions, ...existingStudents]
  const currentBranchObj = liveBranches.find((b) => String(b.id) === String(createBranch)) || liveBranches[0]
  const currentAcademicClasses = getAcademicClassesForBranch(createBranch)
  const currentBranchClasses = currentAcademicClasses.map((c) => c.name)

  const [regNoManual, setRegNoManual] = useState(false)
  const [rollManual, setRollManual] = useState(false)

  const [createFormData, setCreateFormData] = useState({
    academicYear: '2026-2027',
    registerNo: '',
    roll: '01',
    admissionDate: localDateValue(),
    classId: '',
    classApplied: '',
    sectionId: '',
    section: '',
    feesGroup: 'Term Tuition Fee',
    // Student Personal
    firstName: '',
    lastName: '',
    gender: 'Male',
    bloodGroup: 'B+',
    dob: '',
    motherTongue: 'Tamil',
    religion: 'Islam',
    caste: 'BC Muslim',
    mobileNo: '',
    email: '',
    city: 'Lalpet',
    state: 'Tamil Nadu',
    presentAddress: 'Main Road, Lalpet, Cuddalore Dist',
    permanentAddress: 'Main Road, Lalpet, Cuddalore Dist',
    studentPhoto: '',
    // Student Login
    username: '',
    password: '',
    retypePassword: '',
    // Guardian Info
    fatherName: '',
    motherName: '',
    guardianRelation: 'Father',
    guardianOccupation: 'Business',
    guardianIncome: 'â‚¹ 35,000 / mo',
    guardianEducation: 'Graduate',
    guardianMobile: '',
    guardianEmail: '',
    guardianAddress: 'Lalpet, Cuddalore Dist',
    guardianUsername: '',
    guardianPassword: '',
    guardianRetypePassword: '',
    extraGuardians: createDefaultExtraGuardians('Lalpet, Cuddalore Dist'),
    // Transport & School
    transportRouteId: '',
    vehicleNo: '',
    hostelName: 'N/A (Day Scholar)',
    roomName: 'N/A',
    previousSchoolName: '',
    previousQualification: '',
    remarks: '',
  })

  // Auto-generate sequential Register No & Roll per Branch / Class / Section
  useEffect(() => {
    const nextReg = computeNextRegisterNo(
      currentBranchObj,
      createBranch,
      createFormData.academicYear,
      allSequenceRecords,
    )
    const nextRoll = computeNextRollNo(
      createBranch,
      createFormData.classApplied,
      createFormData.section,
      allSequenceRecords,
    )
    setCreateFormData((prev) => ({
      ...prev,
      registerNo: regNoManual ? prev.registerNo : nextReg,
      roll: rollManual ? prev.roll : nextRoll,
    }))
  }, [
    createBranch,
    createFormData.academicYear,
    createFormData.classApplied,
    createFormData.section,
    admissions,
    existingStudents,
    currentBranchObj?.code,
    regNoManual,
    rollManual,
  ])

  const currentClassSections = getAcademicSectionsForClass(createBranch, createFormData.classId)

  useEffect(() => {
    setCreateFormData((prev) => {
      const updates = {}
      const validCls = currentAcademicClasses.find((c) => String(c.id) === String(prev.classId))
      if (!validCls && (prev.classId !== '' || prev.classApplied !== '')) {
        updates.classId = ''
        updates.classApplied = ''
        updates.sectionId = ''
        updates.section = ''
      } else if (validCls) {
        const classSections = getAcademicSectionsForClass(createBranch, validCls.id)
        const validSec = prev.sectionId === 'auto'
          ? classSections.length > 0
          : classSections.find((s) => String(s.id) === String(prev.sectionId))
        if (!validSec && (prev.sectionId !== '' || prev.section !== '')) {
          updates.sectionId = ''
          updates.section = ''
        }
      }
      if (relationsList.length === 0) {
        if (prev.guardianRelation !== '') updates.guardianRelation = ''
      } else if (!relationsList.includes(prev.guardianRelation)) {
        updates.guardianRelation = relationsList[0]
      }
      if (feesGroupsList.length === 0) {
        if (prev.feesGroup !== '') updates.feesGroup = ''
      } else if (!feesGroupsList.includes(prev.feesGroup)) {
        updates.feesGroup = feesGroupsList[0]
      }
      return Object.keys(updates).length > 0 ? { ...prev, ...updates } : prev
    })
  }, [createBranch, academicClasses, academicSections, relationsList, feesGroupsList])

  // When branch changes, reset class & section cleanly and auto-regenerate branch Register No & Roll
  const handleBranchSelectChange = (bId) => {
    setCreateBranch(bId)
    setRegNoManual(false)
    setRollManual(false)
    setSelectedExistingParentId('')
    setParentExistingToggle(false)
    const branchObj = liveBranches.find((b) => String(b.id) === String(bId)) || liveBranches[0]
    setCreateFormData((prev) => ({
      ...prev,
      ...(selectedExistingParentId ? {
        fatherName: '',
        motherName: '',
        guardianMobile: '',
        guardianEmail: '',
        guardianAddress: '',
      } : {}),
      classId: '',
      classApplied: '',
      sectionId: '',
      section: '',
      registerNo: computeNextRegisterNo(branchObj, bId, prev.academicYear, allSequenceRecords),
      roll: computeNextRollNo(bId, '', '', allSequenceRecords),
    }))
  }

  // Inline CRUD helpers for Class, Section, Category, Relation, Transport Route
  const handleAddClassOption = async (name) => {
    const clean = name.trim()
    const current = getBranchClasses(createBranch)
    if (current.some((c) => c.toLowerCase() === clean.toLowerCase())) {
      showToast(`Class "${clean}" already exists for this branch.`, 'error')
      return null
    }
    const updated = { ...classesByBranch, [String(createBranch)]: [...current, clean] }
    const saved = await persistAdmissionOptions({ classesByBranch: updated })
    if (!saved) return null
    setClassesByBranch(saved.classesByBranch)
    saveJsonStorage(ADM_CLASSES_KEY, saved.classesByBranch)
    setRollManual(false)
    showToast(`Class "${clean}" added.`)
    return clean
  }

  const handleEditClassOption = async (opt, nextName) => {
    const clean = nextName.trim()
    const oldName = opt.value
    const current = getBranchClasses(createBranch)
    if (current.some((c) => c !== oldName && c.toLowerCase() === clean.toLowerCase())) {
      showToast(`Class "${clean}" already exists.`, 'error')
      return null
    }
    const updated = {
      ...classesByBranch,
      [String(createBranch)]: current.map((c) => (c === oldName ? clean : c)),
    }
    const saved = await persistAdmissionOptions({ classesByBranch: updated })
    if (!saved) return null
    setClassesByBranch(saved.classesByBranch)
    saveJsonStorage(ADM_CLASSES_KEY, saved.classesByBranch)
    showToast(`Class updated to "${clean}".`)
    return clean
  }

  const handleDeleteClassOption = async (opt) => {
    const current = getBranchClasses(createBranch)
    const nextList = current.filter((c) => c !== opt.value)
    const updated = { ...classesByBranch, [String(createBranch)]: nextList }
    const saved = await persistAdmissionOptions({ classesByBranch: updated })
    if (!saved) return opt.value
    setClassesByBranch(saved.classesByBranch)
    saveJsonStorage(ADM_CLASSES_KEY, saved.classesByBranch)
    showToast(`Class "${opt.value}" removed.`, 'info')
    return nextList[0] || ''
  }

  const handleAddSectionOption = async (name) => {
    const clean = name.trim().toUpperCase()
    if (sectionsList.some((s) => s.toLowerCase() === clean.toLowerCase())) {
      showToast(`Section "${clean}" already exists.`, 'error')
      return null
    }
    const next = [...sectionsList, clean]
    const saved = await persistAdmissionOptions({ sections: next })
    if (!saved) return null
    setSectionsList(next)
    saveJsonStorage(ADM_SECTIONS_KEY, next)
    setRollManual(false)
    showToast(`Section "${clean}" added.`)
    return clean
  }

  const handleEditSectionOption = async (opt, nextName) => {
    const clean = nextName.trim().toUpperCase()
    if (sectionsList.some((s) => s !== opt.value && s.toLowerCase() === clean.toLowerCase())) {
      showToast(`Section "${clean}" already exists.`, 'error')
      return null
    }
    const next = sectionsList.map((s) => (s === opt.value ? clean : s))
    const saved = await persistAdmissionOptions({ sections: next })
    if (!saved) return null
    setSectionsList(next)
    saveJsonStorage(ADM_SECTIONS_KEY, next)
    showToast(`Section updated to "${clean}".`)
    return clean
  }

  const handleDeleteSectionOption = async (opt) => {
    const next = sectionsList.filter((s) => s !== opt.value)
    const saved = await persistAdmissionOptions({ sections: next })
    if (!saved) return opt.value
    setSectionsList(next)
    saveJsonStorage(ADM_SECTIONS_KEY, next)
    showToast(`Section "${opt.value}" removed.`, 'info')
    return next[0] || ''
  }

  const handleAddFeesGroupOption = async (name) => {
    const clean = name.trim()
    if (feesGroupsList.some((g) => g.toLowerCase() === clean.toLowerCase())) {
      showToast(`Fees group "${clean}" already exists.`, 'error')
      return null
    }
    const next = [...feesGroupsList, clean]
    const saved = await persistAdmissionOptions({ feesGroups: next })
    if (!saved) return null
    setFeesGroupsList(next)
    saveJsonStorage(ADM_FEES_GROUPS_KEY, next)
    showToast(`Fees group "${clean}" added.`)
    return clean
  }

  const handleEditFeesGroupOption = async (opt, nextName) => {
    const clean = nextName.trim()
    if (feesGroupsList.some((g) => g !== opt.value && g.toLowerCase() === clean.toLowerCase())) {
      showToast(`Fees group "${clean}" already exists.`, 'error')
      return null
    }
    const next = feesGroupsList.map((g) => (g === opt.value ? clean : g))
    const saved = await persistAdmissionOptions({ feesGroups: next })
    if (!saved) return null
    setFeesGroupsList(next)
    saveJsonStorage(ADM_FEES_GROUPS_KEY, next)
    showToast(`Fees group updated to "${clean}".`)
    return clean
  }

  const handleDeleteFeesGroupOption = async (opt) => {
    const next = feesGroupsList.filter((g) => g !== opt.value)
    const saved = await persistAdmissionOptions({ feesGroups: next })
    if (!saved) return opt.value
    setFeesGroupsList(next)
    saveJsonStorage(ADM_FEES_GROUPS_KEY, next)
    showToast(`Fees group "${opt.value}" removed.`, 'info')
    return next[0] || ''
  }

  const handleAddRelationOption = async (name) => {
    const clean = name.trim()
    if (relationsList.some((r) => r.toLowerCase() === clean.toLowerCase())) {
      showToast(`Relation "${clean}" already exists.`, 'error')
      return null
    }
    const next = [...relationsList, clean]
    const saved = await persistAdmissionOptions({ relations: next })
    if (!saved) return null
    setRelationsList(next)
    saveJsonStorage(ADM_RELATIONS_KEY, next)
    showToast(`Relation "${clean}" added.`)
    return clean
  }

  const handleEditRelationOption = async (opt, nextName) => {
    const clean = nextName.trim()
    if (relationsList.some((r) => r !== opt.value && r.toLowerCase() === clean.toLowerCase())) {
      showToast(`Relation "${clean}" already exists.`, 'error')
      return null
    }
    const next = relationsList.map((r) => (r === opt.value ? clean : r))
    const saved = await persistAdmissionOptions({ relations: next })
    if (!saved) return null
    setRelationsList(next)
    saveJsonStorage(ADM_RELATIONS_KEY, next)
    showToast(`Relation updated to "${clean}".`)
    return clean
  }

  const handleDeleteRelationOption = async (opt) => {
    const next = relationsList.filter((r) => r !== opt.value)
    const saved = await persistAdmissionOptions({ relations: next })
    if (!saved) return opt.value
    setRelationsList(next)
    saveJsonStorage(ADM_RELATIONS_KEY, next)
    showToast(`Relation "${opt.value}" removed.`, 'info')
    return next[0] || ''
  }

  const persistTransportRoutes = async (nextRoutes) => {
    try {
      await requestJson('/api/transport/state', {
        method: 'PUT',
        body: JSON.stringify({
          routes: nextRoutes.map((r) => ({
            ...r,
            routeName: r.name,
            name: r.name,
            vehicleNo: r.vehicleNo || '',
          })),
        }),
      })
    } catch (error) {
      showToast(error.message, 'error')
      return false
    }
    return true
  }

  const handleAddRouteOption = async (routeName, vehicleNoText) => {
    const clean = routeName.trim()
    if (transportRoutes.some((r) => r.name.toLowerCase() === clean.toLowerCase() && String(r.branchId || createBranch) === String(createBranch))) {
      showToast(`Route "${clean}" already exists.`, 'error')
      return null
    }
    const newRoute = {
      id: `RT-${Date.now().toString(36)}`,
      branchId: String(createBranch),
      name: clean,
      routeName: clean,
      vehicleNo: vehicleNoText || '',
      fare: 1200,
    }
    const next = [...transportRoutes, newRoute]
    const ok = await persistTransportRoutes(next)
    if (!ok) return null
    setTransportRoutes(next)
    setCreateFormData((prev) => ({ ...prev, vehicleNo: newRoute.vehicleNo }))
    showToast(`Transport route "${clean}" added.`)
    return newRoute.id
  }

  const handleEditRouteOption = async (opt, nextName, vehicleNoText) => {
    const clean = nextName.trim()
    const next = transportRoutes.map((r) =>
      String(r.id) === String(opt.value)
        ? { ...r, name: clean, routeName: clean, vehicleNo: vehicleNoText || '' }
        : r,
    )
    const ok = await persistTransportRoutes(next)
    if (!ok) return null
    setTransportRoutes(next)
    setCreateFormData((prev) => ({ ...prev, vehicleNo: vehicleNoText || '' }))
    showToast(`Transport route updated to "${clean}".`)
    return opt.value
  }

  const handleDeleteRouteOption = async (opt) => {
    const next = transportRoutes.filter((r) => String(r.id) !== String(opt.value))
    const ok = await persistTransportRoutes(next)
    if (!ok) return opt.value
    setTransportRoutes(next)
    setCreateFormData((prev) => ({ ...prev, vehicleNo: '' }))
    showToast(`Transport route "${opt.editValue}" deleted.`, 'info')
    return ''
  }

  // Handle existing parent picker
  const handleAddExtraGuardian = (preferredRelation = '') => {
    const usedRelations = new Set([
      String(createFormData.guardianRelation || ''),
      ...(createFormData.extraGuardians || []).map((g) => String(g.relation || '')),
    ])
    const defaultRel = preferredRelation || (
      !usedRelations.has('Mother')
        ? 'Mother'
        : !usedRelations.has('Guardian')
          ? 'Guardian'
          : relationsList.find((r) => !usedRelations.has(r)) || relationsList[0] || 'Guardian'
    )
    const autoName =
      defaultRel === 'Mother'
        ? createFormData.motherName
        : defaultRel === 'Father'
          ? createFormData.fatherName
          : ''
    setCreateFormData((prev) => ({
      ...prev,
      extraGuardians: [
        ...(prev.extraGuardians || []),
        {
          id: `GRD-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          relation: defaultRel,
          name: autoName || '',
          mobile: '',
          email: '',
          occupation: '',
          address: prev.guardianAddress || '',
        },
      ],
    }))
  }

  const handleUpdateExtraGuardian = (id, patch) => {
    setCreateFormData((prev) => {
      const nextExtra = (prev.extraGuardians || []).map((g) => (g.id === id ? { ...g, ...patch } : g))
      const target = nextExtra.find((g) => g.id === id)
      const isMotherEntry = target && String(target.relation || '').toLowerCase() === 'mother'
      return {
        ...prev,
        ...(isMotherEntry && typeof patch.name === 'string' ? { motherName: patch.name } : {}),
        extraGuardians: nextExtra,
      }
    })
  }

  const handleRemoveExtraGuardian = (id) => {
    setCreateFormData((prev) => ({
      ...prev,
      extraGuardians: (prev.extraGuardians || []).filter((g) => g.id !== id),
    }))
  }

  const handleExistingParentSelect = (pId) => {
    setSelectedExistingParentId(pId)
    const p = existingParentsList.find((x) => x.id === pId)
    if (p) {
      setCreateFormData((prev) => ({
        ...prev,
        fatherName: String(p.relation || '').toLowerCase() === 'mother' ? prev.fatherName : p.name,
        motherName: String(p.relation || '').toLowerCase() === 'mother' ? p.name : prev.motherName,
        guardianRelation: p.relation,
        guardianMobile: sanitizeMobile10Digits(p.phone),
        guardianEmail: p.email,
        guardianAddress: p.address,
        guardianUsername: `parent_${p.id}`,
      }))
    }
  }

  const handleAdmissionPhotoChange = async (event) => {
    const file = event.target.files?.[0]
    if (!file) return
    try {
      const compressed = await readCompressedImageDataUrl(file, 640)
      setCreateFormData((prev) => ({ ...prev, studentPhoto: compressed }))
    } catch (error) {
      showToast(error.message || 'Could not load student photo.', 'error')
      event.target.value = ''
    }
  }

  const handleCreateSubmit = async (e) => {
    e.preventDefault()
    if (!createFormData.classId) {
      showToast('Please select a class created in Academic Management.', 'error')
      return
    }
    if (!createFormData.sectionId) {
      showToast('Please select a section belonging to the selected class.', 'error')
      return
    }
    if (!createFormData.firstName.trim()) {
      showToast('First Name is required', 'error')
      return
    }
    if (!createFormData.dob) {
      showToast('Please enter the student’s date of birth.', 'error')
      return
    }
    if (createFormData.mobileNo.trim() && !isValidMobile10Digits(createFormData.mobileNo)) {
      showToast('Student Mobile No must be exactly 10 digits.', 'error')
      return
    }
    if (createFormData.guardianMobile.trim() && !isValidMobile10Digits(createFormData.guardianMobile)) {
      showToast('Primary Guardian Mobile No must be exactly 10 digits.', 'error')
      return
    }
    const extraList = Array.isArray(createFormData.extraGuardians) ? createFormData.extraGuardians : []
    for (let i = 0; i < extraList.length; i += 1) {
      const g = extraList[i]
      if (String(g.mobile || '').trim() && !isValidMobile10Digits(g.mobile)) {
        showToast(`${g.relation || `Guardian #${i + 2}`} Mobile No must be exactly 10 digits.`, 'error')
        return
      }
    }
    const hasAnyValidGuardianPhone =
      isValidMobile10Digits(createFormData.guardianMobile) ||
      extraList.some((g) => isValidMobile10Digits(g.mobile))
    if (!hasAnyValidGuardianPhone) {
      showToast('Enter at least one valid 10-digit Father, Mother, or Guardian Mobile No.', 'error')
      return
    }
    const hasAnyParentName = Boolean(
      createFormData.fatherName.trim() ||
      createFormData.motherName.trim() ||
      extraList.some((g) => String(g.name || '').trim()),
    )
    if (!hasAnyParentName) {
      showToast('Enter at least Father Name, Mother Name, or a Guardian Name.', 'error')
      return
    }

    const branchObj = liveBranches.find((b) => String(b.id) === String(createBranch)) || liveBranches[0]
    if (!branchObj) {
      showToast('Create or select a school branch before adding an admission.', 'error')
      return
    }
    const matchedRoute = transportRoutes.find((r) => String(r.id) === String(createFormData.transportRouteId))

    const autoRegNo = computeNextRegisterNo(branchObj, createBranch, createFormData.academicYear, allSequenceRecords)
    const isAutoSection = createFormData.sectionId === 'auto'
    const resolvedSectionName = isAutoSection ? '' : createFormData.section
    const autoRollNo = computeNextRollNo(createBranch, createFormData.classApplied, resolvedSectionName, allSequenceRecords)

    const extraMotherName = extraList.find((g) => String(g.relation || '').toLowerCase() === 'mother')?.name?.trim() || ''
    const extraFatherName = extraList.find((g) => String(g.relation || '').toLowerCase() === 'father')?.name?.trim() || ''
    const resolvedFatherName = createFormData.fatherName.trim() || extraFatherName
    const resolvedMotherName = createFormData.motherName.trim() || extraMotherName

    const primaryRelation = createFormData.guardianRelation || 'Father'
    const primaryName =
      primaryRelation === 'Mother'
        ? resolvedMotherName
        : resolvedFatherName || resolvedMotherName || extraList[0]?.name?.trim() || ''
    const allGuardians = [
      {
        relation: primaryRelation,
        name: primaryName,
        mobile: createFormData.guardianMobile,
        email: createFormData.guardianEmail,
        occupation: createFormData.guardianOccupation,
        address: createFormData.guardianAddress,
      },
      ...extraList
        .filter((g) => g.relation || g.name?.trim() || g.mobile?.trim() || g.email?.trim())
        .map((g) => ({
          relation: g.relation || 'Guardian',
          name: String(g.name || '').trim(),
          mobile: String(g.mobile || '').trim(),
          email: String(g.email || '').trim(),
          occupation: String(g.occupation || '').trim(),
          address: String(g.address || '').trim(),
        })),
    ]

    const firstExtraMobile = extraList.find((g) => isValidMobile10Digits(g.mobile))?.mobile || ''
    const resolvedPrimaryMobile = createFormData.guardianMobile || firstExtraMobile

    const newStudentApp = {
      id: `ADM-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      registerNo: createFormData.registerNo.trim() || autoRegNo,
      roll: createFormData.roll.trim() || autoRollNo,
      name: `${createFormData.firstName} ${createFormData.lastName}`.trim(),
      branchId: createBranch,
      branchName: branchObj.name,
      branchCode: branchObj.code || branchObj.shortName || createBranch,
      academicYear: String(createFormData.academicYear || '2026-2027').trim(),
      classId: createFormData.classId,
      classApplied: createFormData.classApplied,
      sectionId: createFormData.sectionId,
      section: createFormData.sectionId === 'auto' ? '' : createFormData.section,
      autoAssignSection: createFormData.sectionId === 'auto',
      admissionDate: createFormData.admissionDate,
      dob: createFormData.dob,
      gender: createFormData.gender,
      bloodGroup: createFormData.bloodGroup,
      religion: createFormData.religion,
      motherTongue: createFormData.motherTongue,
      caste: createFormData.caste,
      email: createFormData.email.trim(),
      phone: createFormData.mobileNo || resolvedPrimaryMobile,
      city: createFormData.city,
      state: createFormData.state,
      address: createFormData.presentAddress,
      permanentAddress: createFormData.permanentAddress,
      studentPhoto: createFormData.studentPhoto || '',
      parentName: resolvedFatherName || primaryName,
      motherName: resolvedMotherName,
      guardianRelation: primaryRelation,
      guardianRelations: [...new Set(allGuardians.map((g) => g.relation).filter(Boolean))],
      guardians: allGuardians,
      guardianMobile: resolvedPrimaryMobile,
      guardianEmail: createFormData.guardianEmail,
      guardianAddress: createFormData.guardianAddress,
      guardianOccupation: createFormData.guardianOccupation,
      guardianIncome: createFormData.guardianIncome,
      guardianEducation: createFormData.guardianEducation,
      feesGroup: createFormData.feesGroup || '',
      status: 'Approved',
      transportRouteId: createFormData.transportRouteId || '',
      vehicleNo: createFormData.vehicleNo || matchedRoute?.vehicleNo || '',
      route: matchedRoute?.name || 'Day Scholar',
    }

    let nextRecordsAfterSave = allSequenceRecords
    let savedAdmission = newStudentApp
    try {
      const { admission } = await requestJson('/api/admissions', {
        method: 'POST', body: JSON.stringify(newStudentApp),
      })
      savedAdmission = admission || newStudentApp
      nextRecordsAfterSave = [savedAdmission, ...allSequenceRecords]
      setAdmissions((prev) => [savedAdmission, ...prev])
    } catch (error) {
      showToast(error.message, 'error')
      return
    }
    showToast(
      `Student ${savedAdmission.name} admitted in ${savedAdmission.classApplied} - Section ${savedAdmission.section} (Reg No: ${savedAdmission.registerNo})!`,
    )
    invalidateAcademicStore()
    await refreshAcademicOptions()
    // Reset form with next ordered branch Register No & Roll
    setRegNoManual(false)
    setRollManual(false)
    setCreateFormData((prev) => ({
      ...prev,
      registerNo: computeNextRegisterNo(branchObj, createBranch, prev.academicYear, nextRecordsAfterSave),
      roll: computeNextRollNo(createBranch, prev.classApplied, prev.sectionId === 'auto' ? '' : prev.section, nextRecordsAfterSave),
      firstName: '',
      lastName: '',
      mobileNo: '',
      email: '',
      studentPhoto: '',
      fatherName: '',
      motherName: '',
      guardianMobile: '',
      guardianEmail: '',
      extraGuardians: createDefaultExtraGuardians(prev.guardianAddress || 'Lalpet, Cuddalore Dist'),
    }))
    // Switch to online queue so the user sees the new student immediately
    switchTab('online')
  }

  // --------------------------------------------------------------------------
  // TAB 3: MULTIPLE IMPORT (CSV Download, Upload & Parsing)
  // --------------------------------------------------------------------------
  const [importBranch, setImportBranch] = useState(
    globalSelectedBranch !== 'all' ? globalSelectedBranch : String(liveBranches[0]?.id || ''),
  )
  const [importClassId, setImportClassId] = useState('')
  const [importSectionId, setImportSectionId] = useState('')
  const importClasses = getAcademicClassesForBranch(importBranch)
  const selectedImportClassObj = importClasses.find((c) => String(c.id) === String(importClassId)) || null
  const importSections = getAcademicSectionsForClass(importBranch, importClassId)
  const selectedImportSectionObj = importSections.find((s) => String(s.id) === String(importSectionId)) || null
  const importClass = selectedImportClassObj?.name || ''
  const importSection = selectedImportSectionObj?.name || ''
  const [parsedRows, setParsedRows] = useState([])
  const [importingState, setImportingState] = useState(false)
  const fileInputRef = useRef(null)

  const downloadSampleCsv = () => {
    const sampleDate = localDateValue()
    const csvContent =
      'FirstName,LastName,Gender,Birthday,BloodGroup,MotherTongue,Religion,Caste,Phone,StudentEmail,City,State,PresentAddress,PermanentAddress,CategoryID,Roll,RegisterNo,AdmissionDate,FatherName,MotherName,GuardianName,GuardianRelation,GuardianMobileNo,GuardianAddress,GuardianEmail\n' +
      `Ameen,Rashid,Male,2021-03-12,B+,Tamil,Islam,BC Muslim,+91 98401 11222,,Lalpet,Tamil Nadu,"42, Mosque St","42, Mosque St",5,,,${sampleDate},Rashid Ali,Yasmin Banu,Rashid Ali,Father,+91 98401 11222,"42, Mosque St",rashid@gmail.com\n` +
      `Sumayya,Farook,Female,2021-07-25,O+,Tamil,Islam,BC Muslim,+91 98402 33444,,Lalpet,Tamil Nadu,18 KMK Road,18 KMK Road,1,,,${sampleDate},Farook Basha,Zeenath Begum,Farook Basha,Father,+91 98402 33444,18 KMK Road,farook@gmail.com\n` +
      `Bilal,Ahamed,Male,2020-11-19,A+,Tamil,Islam,BC Muslim,+91 98403 55666,,Lalpet,Tamil Nadu,7 Singara St,7 Singara St,3,,,${sampleDate},Ahamed Kabir,Fathima Maryam,Ahamed Kabir,Father,+91 98403 55666,7 Singara St,ahamed@gmail.com\n`

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.setAttribute('download', 'student_sample_import.csv')
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
    showToast('Downloaded sample CSV import template!')
  }

  const handleFileUpload = (e) => {
    const file = e.target.files?.[0]
    if (!file) return

    const reader = new FileReader()
    reader.onload = (event) => {
      const text = event.target.result
      parseCsvText(text)
    }
    reader.readAsText(file)
  }

  const parseCsvText = (text) => {
    let rows
    try {
      rows = parseCsvRows(text)
    } catch (error) {
      showToast(error.message, 'error')
      return
    }
    if (rows.length <= 1) {
      showToast('CSV is empty or missing data rows', 'error')
      return
    }
    const headers = rows[0].map((header) => header.trim())
    if (!headers.includes('FirstName')) {
      showToast('CSV must include a FirstName column. Download the sample template for the expected format.', 'error')
      return
    }
    const parsed = rows.slice(1).map((cols) => Object.fromEntries(headers.map((header, index) => [header, cols[index] || ''])))
    const invalidRow = parsed.findIndex((item) => !item.FirstName?.trim())
    if (invalidRow !== -1) {
      showToast(`Student name is missing in CSV row ${invalidRow + 2}.`, 'error')
      return
    }

    setParsedRows(parsed)
    showToast(`Loaded ${parsed.length} student records from CSV. Review them before importing.`)
  }

  const loadDemoCsvData = () => {
    const demoData = [
      {
        FirstName: 'Zubair',
        LastName: 'Hussain',
        BloodGroup: 'B+',
        Gender: 'Male',
        Birthday: '2021-04-10',
        MotherTongue: 'Tamil',
        Religion: 'Islam',
        Phone: '+91 98401 99881',
        State: 'Tamil Nadu',
        PresentAddress: '23, Bazaar Street, Lalpet',
        CategoryID: '5',
        Roll: '31',
        RegisterNo: `REG-2026-${Math.floor(100 + Math.random() * 899)}`,
        AdmissionDate: localDateValue(),
        GuardianName: 'Hussain Ahmed',
        GuardianRelation: 'Father',
      },
      {
        FirstName: 'Maryam',
        LastName: 'Khatoon',
        BloodGroup: 'O+',
        Gender: 'Female',
        Birthday: '2021-08-14',
        MotherTongue: 'Tamil',
        Religion: 'Islam',
        Phone: '+91 98402 77662',
        State: 'Tamil Nadu',
        PresentAddress: '15, Moulana Street, Lalpet',
        CategoryID: '1',
        Roll: '32',
        RegisterNo: `REG-2026-${Math.floor(100 + Math.random() * 899)}`,
        AdmissionDate: localDateValue(),
        GuardianName: 'Khatoon Pasha',
        GuardianRelation: 'Father',
      },
      {
        FirstName: 'Umar',
        LastName: 'Farooq',
        BloodGroup: 'A+',
        Gender: 'Male',
        Birthday: '2020-12-05',
        MotherTongue: 'Tamil',
        Religion: 'Islam',
        Phone: '+91 98403 55443',
        State: 'Tamil Nadu',
        PresentAddress: '9, Madina Street, Lalpet',
        CategoryID: '3',
        Roll: '33',
        RegisterNo: `REG-2026-${Math.floor(100 + Math.random() * 899)}`,
        AdmissionDate: localDateValue(),
        GuardianName: 'Farooq Ali',
        GuardianRelation: 'Father',
      },
    ]
    setParsedRows(demoData)
    showToast('Loaded 3 demo student records for testing!')
  }

  const handleExecuteBulkImport = async () => {
    if (parsedRows.length === 0) {
      showToast('No parsed students to import. Upload or load sample CSV first.', 'error')
      return
    }
    if (!importClassId || !importSectionId) {
      showToast('Select both an active Academic Class and Section before importing.', 'error')
      return
    }

    setImportingState(true)
    try {
      const branchObj = liveBranches.find((b) => String(b.id) === String(importBranch)) || liveBranches[0]
      if (!branchObj) throw new Error('Create or select a school branch before importing admissions.')
      const newItems = parsedRows.map((r, idx) => {
        const cat = categories.find((c) => c.id === r.CategoryID && c.branchId === importBranch) ||
          categories.find((c) => c.branchId === importBranch) || categories[0]
        if (!cat) throw new Error('Add an admission category before importing students.')
        return {
          id: `ADM-${Date.now()}-${idx}-${Math.random().toString(36).slice(2, 6)}`,
          registerNo: r.RegisterNo || `REG-${new Date().getFullYear()}-${Date.now().toString().slice(-5)}${idx}`,
          roll: r.Roll || String(idx + 1),
          name: `${r.FirstName} ${r.LastName || ''}`.trim(),
          branchId: importBranch,
          branchName: branchObj.name,
          classId: importClassId,
          classApplied: importClass,
          sectionId: importSectionId,
          section: importSectionId === 'auto' ? '' : importSection,
          autoAssignSection: importSectionId === 'auto',
          admissionDate: r.AdmissionDate || localDateValue(),
          dob: r.Birthday || '',
          gender: r.Gender || '',
          bloodGroup: r.BloodGroup || '',
          religion: r.Religion || '',
          motherTongue: r.MotherTongue || '',
          caste: r.Caste || '',
          email: r.StudentEmail || '',
          phone: r.Phone || '',
          city: r.City || '',
          state: r.State || '',
          address: r.PresentAddress || '',
          permanentAddress: r.PermanentAddress || r.PresentAddress || '',
          parentName: r.GuardianName || r.FatherName || '',
          motherName: r.MotherName || '',
          guardianRelation: r.GuardianRelation || '',
          guardianMobile: r.GuardianMobileNo || '',
          guardianAddress: r.GuardianAddress || '',
          guardianEmail: r.GuardianEmail || '',
          category: cat.name,
          categoryId: cat.id,
          status: 'Approved',
          route: r.Route || 'Day Scholar',
        }
      })

      const bulkRes = await requestJson('/api/admissions/bulk', {
        method: 'POST', body: JSON.stringify({ admissions: newItems }),
      })
      const createdList = Array.isArray(bulkRes?.admissions) && bulkRes.admissions.length ? bulkRes.admissions : newItems
      setAdmissions((prev) => [...createdList, ...prev])
      setImportingState(false)
      setParsedRows([])
      if (fileInputRef.current) fileInputRef.current.value = ''
      invalidateAcademicStore()
      await refreshAcademicOptions()
      const assignedSummary = [...new Set(createdList.map((item) => item.section).filter(Boolean))].join(', ')
      showToast(`Successfully imported ${createdList.length} students into ${branchObj.name} - ${importClass} (${assignedSummary || importSection})!`)
      switchTab('online')
    } catch (error) {
      setImportingState(false)
      showToast(error.message, 'error')
    }
  }

  // --------------------------------------------------------------------------
  // TAB 4: CATEGORY STATE & HANDLERS (Matches student/category)
  // --------------------------------------------------------------------------
  const [categoryFilterBranch, setCategoryFilterBranch] = useState('all')
  const [categoryFormBranch, setCategoryFormBranch] = useState(
    globalSelectedBranch !== 'all' ? globalSelectedBranch : String(liveBranches[0]?.id || ''),
  )
  useEffect(() => {
    setCategoryFilterBranch(globalSelectedBranch)
  }, [globalSelectedBranch])

  useEffect(() => {
    const validIds = new Set(liveBranches.map((b) => String(b.id)))
    const fallbackBranchId =
      globalSelectedBranch !== 'all' && validIds.has(String(globalSelectedBranch))
        ? String(globalSelectedBranch)
        : String(liveBranches[0]?.id || '')
    if (!fallbackBranchId) return
    setCreateBranch((prev) =>
      globalSelectedBranch !== 'all' && validIds.has(String(globalSelectedBranch))
        ? String(globalSelectedBranch)
        : validIds.has(String(prev))
          ? prev
          : fallbackBranchId,
    )
    setImportBranch((prev) =>
      globalSelectedBranch !== 'all' && validIds.has(String(globalSelectedBranch))
        ? String(globalSelectedBranch)
        : validIds.has(String(prev))
          ? prev
          : fallbackBranchId,
    )
    setCategoryFormBranch((prev) =>
      globalSelectedBranch !== 'all' && validIds.has(String(globalSelectedBranch))
        ? String(globalSelectedBranch)
        : validIds.has(String(prev))
          ? prev
          : fallbackBranchId,
    )
  }, [globalSelectedBranch, liveBranches])
  const [categoryFormName, setCategoryFormName] = useState('')
  const [categoryFormDiscount, setCategoryFormDiscount] = useState('0%')
  const [categoryFormSeats, setCategoryFormSeats] = useState(50)
  const [categoryFormDesc, setCategoryFormDesc] = useState('')
  const [editingCategoryId, setEditingCategoryId] = useState(null)

  const filteredCategories = categories.filter((c) => {
    if (categoryFilterBranch !== 'all' && c.branchId !== categoryFilterBranch) return false
    return true
  })

  const handleSaveCategory = async (e) => {
    e.preventDefault()
    if (!categoryFormName.trim()) {
      showToast('Category Name is required', 'error')
      return
    }

    const branchObj = liveBranches.find((b) => String(b.id) === String(categoryFormBranch)) || liveBranches[0]
    if (!branchObj) {
      showToast('Create or select a school branch before adding a category.', 'error')
      return
    }

    if (editingCategoryId) {
      const updatedCategory = {
        ...categories.find((item) => item.id === editingCategoryId),
        branchId: categoryFormBranch,
        branchName: branchObj.name,
        name: categoryFormName.toUpperCase().trim(),
        discount: categoryFormDiscount,
        seats: Number(categoryFormSeats) || 0,
        description: categoryFormDesc,
      }
      try {
        const { category } = await requestJson(`/api/admission-categories/${encodeURIComponent(editingCategoryId)}`, {
          method: 'PUT', body: JSON.stringify(updatedCategory),
        })
        setCategories((prev) => prev.map((item) => item.id === editingCategoryId ? category : item))
      } catch (error) {
        showToast(error.message, 'error')
        return
      }
      showToast(`Category ${categoryFormName} updated successfully!`)
      setEditingCategoryId(null)
    } else {
      const nextId = String(
        Math.max(...categories.map((c) => Number(c.id) || 0), 10) + 1
      )
      const newCat = {
        id: nextId,
        branchId: categoryFormBranch,
        branchName: branchObj.name,
        name: categoryFormName.toUpperCase().trim(),
        discount: categoryFormDiscount,
        seats: Number(categoryFormSeats) || 0,
        description: categoryFormDesc,
      }
      try {
        const { category } = await requestJson('/api/admission-categories', {
          method: 'POST', body: JSON.stringify(newCat),
        })
        setCategories((prev) => [...prev, category])
      } catch (error) {
        showToast(error.message, 'error')
        return
      }
      showToast(`Added new category "${newCat.name}" for ${branchObj.name}!`)
    }

    // Reset Form
    setCategoryFormName('')
    setCategoryFormDiscount('0%')
    setCategoryFormSeats(50)
    setCategoryFormDesc('')
  }

  const handleEditCategoryClick = (cat) => {
    setEditingCategoryId(cat.id)
    setCategoryFormBranch(cat.branchId)
    setCategoryFormName(cat.name)
    setCategoryFormDiscount(cat.discount)
    setCategoryFormSeats(cat.seats)
    setCategoryFormDesc(cat.description || '')
  }

  const handleDeleteCategory = async (catId) => {
    try {
      await requestJson(`/api/admission-categories/${encodeURIComponent(catId)}`, { method: 'DELETE' })
      setCategories((prev) => prev.filter((c) => c.id !== catId))
    } catch (error) {
      showToast(error.message, 'error')
      return
    }
    if (editingCategoryId === catId) {
      setEditingCategoryId(null)
      setCategoryFormName('')
    }
    showToast('Category removed successfully', 'info')
  }

  return (
    <div className="admin-admissions-page space-y-5 pb-6">
      {/* Toast Notification */}
      {toastMessage && (
        <div
          className={`fixed bottom-6 right-6 z-50 flex items-center gap-3 px-5 py-3.5 rounded-xl shadow-2xl border text-sm font-semibold transition-all duration-300 animate-slide-up ${
            toastMessage.type === 'error'
              ? 'bg-rose-50 text-rose-800 border-rose-300'
              : toastMessage.type === 'info'
              ? 'bg-blue-50 text-blue-800 border-blue-300'
              : 'bg-emerald-50 text-emerald-800 border-emerald-300'
          }`}
        >
          {toastMessage.type === 'error' ? (
            <XCircle className="w-5 h-5 text-rose-600 flex-shrink-0" />
          ) : (
            <CheckCircle2 className="w-5 h-5 text-emerald-600 flex-shrink-0" />
          )}
          <span>{toastMessage.msg}</span>
          <button
            onClick={() => setToastMessage(null)}
            className="ml-3 text-slate-400 hover:text-slate-700"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Header & Sub-module Nav Tabs */}
      <div className="admissions-overview bg-white rounded-2xl border border-slate-200/80 p-5 shadow-sm">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-slate-100 pb-4">
          <div>
            <div className="flex items-center gap-2.5">
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-forest/10 text-forest font-bold">
                <FileText className="w-5 h-5 text-[#0F3A78]" />
              </span>
              <div>
                <h1 className="text-xl font-bold text-slate-900 tracking-tight">
                  Admission Management
                </h1>
                <p className="text-xs text-slate-500">
                  Manage applications and student registrations across JH School campuses
                </p>
              </div>
            </div>
          </div>

          {/* Quick Stats Pill */}
          <div className="flex items-center gap-2">
            <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-50 border border-slate-200 text-xs font-semibold text-slate-700">
              <Sparkles className="w-3.5 h-3.5" />
              {admissions.length} Applications
            </span>
            <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-amber-50 border border-amber-200 text-xs font-semibold text-amber-800">
              <Clock className="w-3.5 h-3.5" />
              {admissions.filter((a) => a.status === 'Pending').length} Pending
            </span>
          </div>
        </div>

        {/* 4 Authentic Admission Sub-Module Navigation Tabs */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-2.5 pt-4">
          <button
            onClick={() => switchTab('create')}
            className={`flex items-center justify-center gap-2.5 px-4 py-3 rounded-xl text-xs font-semibold transition-all border ${
              activeTab === 'create'
                ? 'bg-[#0F3A78] text-white border-[#0F3A78] shadow-sm'
                : 'bg-slate-50 hover:bg-slate-100 text-slate-700 border-slate-200'
            }`}
          >
            <Plus className="w-4 h-4" />
            <span>Create Admission</span>
          </button>

          <button
            onClick={() => switchTab('online')}
            className={`flex items-center justify-center gap-2.5 px-4 py-3 rounded-xl text-xs font-semibold transition-all border ${
              activeTab === 'online'
                ? 'bg-[#0F3A78] text-white border-[#0F3A78] shadow-sm'
                : 'bg-slate-50 hover:bg-slate-100 text-slate-700 border-slate-200'
            }`}
          >
            <Users className="w-4 h-4" />
            <span>Online Applications</span>
          </button>

          <button
            onClick={() => switchTab('import')}
            className={`flex items-center justify-center gap-2.5 px-4 py-3 rounded-xl text-xs font-semibold transition-all border ${
              activeTab === 'import'
                ? 'bg-[#0F3A78] text-white border-[#0F3A78] shadow-sm'
                : 'bg-slate-50 hover:bg-slate-100 text-slate-700 border-slate-200'
            }`}
          >
            <FileSpreadsheet className="w-4 h-4" />
            <span>Multiple Import</span>
          </button>

          <button
            onClick={() => switchTab('category')}
            className={`flex items-center justify-center gap-2.5 px-4 py-3 rounded-xl text-xs font-semibold transition-all border ${
              activeTab === 'category'
                ? 'bg-[#0F3A78] text-white border-[#0F3A78] shadow-sm'
                : 'bg-slate-50 hover:bg-slate-100 text-slate-700 border-slate-200'
            }`}
          >
            <Tag className="w-4 h-4" />
            <span>Categories</span>
          </button>
        </div>
      </div>

      {/* ==================================================================== */}
      {/* MODULE 1: CREATE ADMISSION (/student/add) */}
      {/* ==================================================================== */}
      {activeTab === 'create' && (
        <div className="space-y-6">
          {/* Card 1: Select Ground (Branch Selection) */}
          <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm overflow-hidden">
            <div className="px-6 py-4 bg-slate-50/70 border-b border-slate-200/80 flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <Building2 className="w-4 h-4 text-[#0F3A78]" />
                <h2 className="text-sm font-bold text-slate-900 tracking-wide uppercase">
                  Select Ground
                </h2>
              </div>
              <span className="text-xs text-slate-500 font-medium">Step 1: Choose Campus Branch</span>
            </div>

            <div className="p-6">
              <div className="max-w-xl mx-auto flex flex-col sm:flex-row items-center gap-4">
                <label className="text-sm font-semibold text-slate-700 whitespace-nowrap">
                  Branch <span className="text-rose-500">*</span>
                </label>
                <div className="flex-1 w-full flex flex-wrap gap-2">
                  {liveBranches.map((branch) => (
                    <button
                      key={branch.id}
                      type="button"
                      onClick={() => handleBranchSelectChange(branch.id)}
                      className={`flex-1 min-w-[110px] px-3 py-2.5 rounded-xl border text-xs font-semibold text-center transition-all ${
                        String(createBranch) === String(branch.id)
                          ? 'bg-[#0F3A78] text-white border-[#0F3A78] shadow-sm'
                          : 'bg-white hover:bg-slate-50 text-slate-700 border-slate-200'
                      }`}
                    >
                      {branch.shortName || branch.name}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>

          {/* Card 2: Student Admission Comprehensive Form */}
          <form onSubmit={handleCreateSubmit} className="space-y-6">
            <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm overflow-hidden">
              <div className="px-6 py-4 bg-slate-50/70 border-b border-slate-200/80 flex items-center justify-between">
                <div className="flex items-center gap-2.5">
                  <GraduationCap className="w-4 h-4 text-[#0F3A78]" />
                  <h2 className="text-sm font-bold text-slate-900 tracking-wide uppercase">
                    Student Admission Form
                  </h2>
                </div>
                <span className="text-xs font-semibold text-forest bg-forest/10 px-2.5 py-1 rounded-full">
                  {currentBranchObj?.name}
                </span>
              </div>

              <div className="p-6 space-y-8">
                {/* 1. Academic Details */}
                <div>
                  <h3 className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-4 pb-2 border-b border-slate-100 flex items-center gap-2">
                    <span className="w-2 h-2 rounded-full bg-forest inline-block" />
                    1. Academic Details
                  </h3>
                  <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                    <div>
                      <div className="flex items-center justify-between mb-1">
                        <label className="block text-xs font-semibold text-slate-700">
                          Academic Year <span className="text-rose-500">*</span>
                        </label>
                        <button
                          type="button"
                          onClick={() => setEditingAcademicYear((prev) => !prev)}
                          className="text-[11px] font-semibold text-[#1765B5] hover:underline cursor-pointer"
                        >
                          {editingAcademicYear ? 'Use List' : 'Custom / Edit'}
                        </button>
                      </div>
                      {editingAcademicYear ? (
                        <input
                          type="text"
                          required
                          placeholder="e.g. 2026-2027"
                          value={createFormData.academicYear}
                          onChange={(e) => setCreateFormData({ ...createFormData, academicYear: e.target.value })}
                          className="w-full px-3 py-2 rounded-xl border border-[#1765B5] bg-white text-xs font-semibold text-slate-800 focus:outline-none"
                        />
                      ) : (
                        <select
                          required
                          value={createFormData.academicYear}
                          onChange={(e) => {
                            if (e.target.value === '__custom__') {
                              setEditingAcademicYear(true)
                              return
                            }
                            setCreateFormData({ ...createFormData, academicYear: e.target.value })
                          }}
                          className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white text-xs font-semibold text-slate-800 focus:border-[#0F3A78] focus:outline-none"
                        >
                          {[...new Set([...academicYearOptions, createFormData.academicYear].filter(Boolean))].map((yr) => (
                            <option key={yr} value={yr}>{yr}</option>
                          ))}
                          <option value="__custom__">+ Custom Academic Year...</option>
                        </select>
                      )}
                    </div>
                    <div>
                      <div className="flex items-center justify-between mb-1">
                        <label className="block text-xs font-semibold text-slate-700">
                          Register No <span className="text-rose-500">*</span>
                        </label>
                        <button
                          type="button"
                          title="Reset to next sequential branch number"
                          onClick={() => {
                            setRegNoManual(false)
                            setCreateFormData((prev) => ({
                              ...prev,
                              registerNo: computeNextRegisterNo(currentBranchObj, createBranch, prev.academicYear, allSequenceRecords),
                            }))
                          }}
                          className="text-[11px] font-semibold text-[#1765B5] hover:underline cursor-pointer"
                        >
                          Auto
                        </button>
                      </div>
                      <input
                        type="text"
                        value={createFormData.registerNo}
                        onChange={(e) => {
                          setRegNoManual(true)
                          setCreateFormData({ ...createFormData, registerNo: e.target.value })
                        }}
                        required
                        className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs font-mono font-semibold text-slate-800 focus:outline-none focus:border-[#0F3A78]"
                      />
                    </div>
                    <div>
                      <div className="flex items-center justify-between mb-1">
                        <label className="block text-xs font-semibold text-slate-700">
                          Roll <span className="text-rose-500">*</span>
                        </label>
                        <button
                          type="button"
                          title="Reset to next sequential roll number"
                          onClick={() => {
                            setRollManual(false)
                            setCreateFormData((prev) => ({
                              ...prev,
                              roll: computeNextRollNo(createBranch, prev.classApplied, prev.section, allSequenceRecords),
                            }))
                          }}
                          className="text-[11px] font-semibold text-[#1765B5] hover:underline cursor-pointer"
                        >
                          Auto
                        </button>
                      </div>
                      <input
                        type="text"
                        value={createFormData.roll}
                        onChange={(e) => {
                          setRollManual(true)
                          setCreateFormData({ ...createFormData, roll: e.target.value })
                        }}
                        required
                        className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs font-mono font-semibold text-slate-800 focus:outline-none focus:border-[#0F3A78]"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">
                        Admission Date
                      </label>
                      <input
                        type="date"
                        value={createFormData.admissionDate}
                        onChange={(e) => setCreateFormData({ ...createFormData, admissionDate: e.target.value })}
                        className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs font-medium focus:outline-none focus:border-[#0F3A78]"
                      />
                    </div>
                    <div>
                      <div className="flex items-center justify-between mb-1">
                        <label className="block text-xs font-semibold text-slate-700">
                          Class <span className="text-rose-500">*</span>
                        </label>
                        <span className="text-[10.5px] font-medium text-slate-400">From Academic</span>
                      </div>
                      <select
                        value={createFormData.classId}
                        onChange={(e) => {
                          const nextClassId = e.target.value
                          const clsObj = currentAcademicClasses.find((c) => String(c.id) === String(nextClassId))
                          const nextSections = getAcademicSectionsForClass(createBranch, nextClassId)
                          setRollManual(false)
                          setCreateFormData((prev) => ({
                            ...prev,
                            classId: nextClassId,
                            classApplied: clsObj?.name || '',
                            sectionId: nextSections.length > 0 ? 'auto' : '',
                            section: nextSections.length > 0 ? 'auto' : '',
                          }))
                        }}
                        required
                        className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white text-xs font-medium text-slate-800 focus:outline-none focus:border-[#0F3A78]"
                      >
                        <option value="">
                          {currentAcademicClasses.length === 0
                            ? 'No academic classes found for this branch'
                            : '-- Select Class --'}
                        </option>
                        {currentAcademicClasses.map((cls) => (
                          <option key={cls.id} value={cls.id}>
                            {cls.name}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <div className="flex items-center justify-between mb-1">
                        <label className="block text-xs font-semibold text-slate-700">
                          Section <span className="text-rose-500">*</span>
                        </label>
                        {createFormData.classId && currentClassSections.length === 0 && (
                          <span className="text-[10.5px] font-medium text-amber-600">No sections in class</span>
                        )}
                      </div>
                      <select
                        value={createFormData.sectionId}
                        disabled={!createFormData.classId}
                        onChange={(e) => {
                          const nextSectionId = e.target.value
                          if (nextSectionId === 'auto') {
                            setRollManual(false)
                            setCreateFormData((prev) => ({
                              ...prev,
                              sectionId: 'auto',
                              section: 'auto',
                            }))
                            return
                          }
                          const secObj = currentClassSections.find((s) => String(s.id) === String(nextSectionId))
                          setRollManual(false)
                          setCreateFormData((prev) => ({
                            ...prev,
                            sectionId: nextSectionId,
                            section: secObj?.name || '',
                          }))
                        }}
                        required
                        className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white text-xs font-medium text-slate-800 focus:outline-none focus:border-[#0F3A78] disabled:bg-slate-50 disabled:text-slate-400"
                      >
                        <option value="">
                          {!createFormData.classId
                            ? 'Select a class first'
                            : currentClassSections.length === 0
                              ? 'No sections created for this class'
                              : '-- Select Section --'}
                        </option>
                        {createFormData.classId && currentClassSections.length > 0 && (
                          <option value="auto">Automatic Assign (Repeating Order: A → B → C)</option>
                        )}
                        {currentClassSections.map((sec) => (
                          <option key={sec.id} value={sec.id}>
                            {sec.name} ({sec.available}/{sec.capacity} seats)
                          </option>
                        ))}
                      </select>
                    </div>
                    <InlineOptionEditor
                      label="Fees Group"
                      required
                      value={createFormData.feesGroup}
                      options={feesGroupsList.map((g) => ({ value: g, label: g, editValue: g }))}
                      onChange={(fgVal) => setCreateFormData((prev) => ({ ...prev, feesGroup: fgVal }))}
                      onAdd={handleAddFeesGroupOption}
                      onEdit={handleEditFeesGroupOption}
                      onDelete={handleDeleteFeesGroupOption}
                      placeholder="e.g. Monthly Tuition Fee"
                    />
                  </div>
                </div>

                {/* 2. Student Personal Details */}
                <div>
                  <h3 className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-4 pb-2 border-b border-slate-100 flex items-center gap-2">
                    <span className="w-2 h-2 rounded-full bg-forest inline-block" />
                    2. Student Personal Information
                  </h3>
                  <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">
                        First Name <span className="text-rose-500">*</span>
                      </label>
                      <input
                        type="text"
                        placeholder="e.g. Tariq"
                        value={createFormData.firstName}
                        onChange={(e) => setCreateFormData({ ...createFormData, firstName: e.target.value })}
                        required
                        className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs font-medium focus:outline-none focus:border-[#0F3A78]"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">
                        Last Name
                      </label>
                      <input
                        type="text"
                        placeholder="e.g. Jameel"
                        value={createFormData.lastName}
                        onChange={(e) => setCreateFormData({ ...createFormData, lastName: e.target.value })}
                        className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs font-medium focus:outline-none focus:border-[#0F3A78]"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">
                        Gender <span className="text-rose-500">*</span>
                      </label>
                      <select
                        value={createFormData.gender}
                        onChange={(e) => setCreateFormData({ ...createFormData, gender: e.target.value })}
                        className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs font-medium focus:outline-none focus:border-[#0F3A78]"
                      >
                        <option value="Male">Male</option>
                        <option value="Female">Female</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">
                        Blood group
                      </label>
                      <select
                        value={createFormData.bloodGroup}
                        onChange={(e) => setCreateFormData({ ...createFormData, bloodGroup: e.target.value })}
                        className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs font-medium focus:outline-none focus:border-[#0F3A78]"
                      >
                        <option value="A+">A+</option>
                        <option value="A-">A-</option>
                        <option value="B+">B+</option>
                        <option value="B-">B-</option>
                        <option value="O+">O+</option>
                        <option value="O-">O-</option>
                        <option value="AB+">AB+</option>
                        <option value="AB-">AB-</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">
                        Date Of Birth <span className="text-rose-500">*</span>
                      </label>
                      <input
                        type="date"
                        value={createFormData.dob}
                        onChange={(e) => setCreateFormData({ ...createFormData, dob: e.target.value })}
                        required
                        className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs font-medium focus:outline-none focus:border-[#0F3A78]"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">
                        Mother Tongue
                      </label>
                      <input
                        type="text"
                        value={createFormData.motherTongue}
                        onChange={(e) => setCreateFormData({ ...createFormData, motherTongue: e.target.value })}
                        className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs font-medium focus:outline-none focus:border-[#0F3A78]"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">
                        Religion <span className="text-rose-500">*</span>
                      </label>
                      <input
                        type="text"
                        value={createFormData.religion}
                        onChange={(e) => setCreateFormData({ ...createFormData, religion: e.target.value })}
                        required
                        className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs font-medium focus:outline-none focus:border-[#0F3A78]"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">
                        Caste
                      </label>
                      <input
                        type="text"
                        value={createFormData.caste}
                        onChange={(e) => setCreateFormData({ ...createFormData, caste: e.target.value })}
                        className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs font-medium focus:outline-none focus:border-[#0F3A78]"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">
                        Mobile No <span className="text-[10px] font-normal text-slate-400">(10 digits)</span>
                      </label>
                      <input
                        type="tel"
                        inputMode="numeric"
                        maxLength={10}
                        pattern="[0-9]{10}"
                        title="Enter a valid 10-digit mobile number"
                        placeholder="9840123456"
                        value={createFormData.mobileNo}
                        onChange={(e) => setCreateFormData({ ...createFormData, mobileNo: sanitizeMobile10Digits(e.target.value) })}
                        className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs font-medium font-mono focus:outline-none focus:border-[#0F3A78]"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">
                        Email
                      </label>
                      <input
                        type="email"
                        placeholder="student@gmail.com"
                        value={createFormData.email}
                        onChange={(e) => setCreateFormData({ ...createFormData, email: e.target.value })}
                        className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs font-medium focus:outline-none focus:border-[#0F3A78]"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">
                        City
                      </label>
                      <input
                        type="text"
                        value={createFormData.city}
                        onChange={(e) => setCreateFormData({ ...createFormData, city: e.target.value })}
                        className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs font-medium focus:outline-none focus:border-[#0F3A78]"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">
                        State
                      </label>
                      <input
                        type="text"
                        value={createFormData.state}
                        onChange={(e) => setCreateFormData({ ...createFormData, state: e.target.value })}
                        className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs font-medium focus:outline-none focus:border-[#0F3A78]"
                      />
                    </div>
                    <div className="md:col-span-2">
                      <label className="block text-xs font-semibold text-slate-700 mb-1">
                        Present Address
                      </label>
                      <input
                        type="text"
                        value={createFormData.presentAddress}
                        onChange={(e) => setCreateFormData({ ...createFormData, presentAddress: e.target.value })}
                        className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs font-medium focus:outline-none focus:border-[#0F3A78]"
                      />
                    </div>
                    <div className="md:col-span-2">
                      <label className="block text-xs font-semibold text-slate-700 mb-1">
                        Permanent Address <span className="text-rose-500">*</span>
                      </label>
                      <input
                        type="text"
                        value={createFormData.permanentAddress}
                        onChange={(e) => setCreateFormData({ ...createFormData, permanentAddress: e.target.value })}
                        required
                        className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs font-medium focus:outline-none focus:border-[#0F3A78]"
                      />
                    </div>
                    <div className="md:col-span-4">
                      <label className="block text-xs font-semibold text-slate-700 mb-1">
                        Student Photo
                      </label>
                      <div className="flex flex-wrap items-center gap-4 rounded-xl border border-slate-200 bg-slate-50/60 p-3">
                        <div className="flex h-16 w-16 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-slate-200 bg-white">
                          {createFormData.studentPhoto ? (
                            <img
                              src={createFormData.studentPhoto}
                              alt="Student preview"
                              className="h-full w-full object-cover"
                            />
                          ) : (
                            <Upload className="h-5 w-5 text-slate-400" />
                          )}
                        </div>
                        <div className="flex-1 min-w-[200px] space-y-1">
                          <input
                            type="file"
                            accept="image/*"
                            onChange={handleAdmissionPhotoChange}
                            className="block w-full text-xs text-slate-600 file:mr-3 file:rounded-lg file:border-0 file:bg-[#0F3A78] file:px-3 file:py-1.5 file:text-xs file:font-semibold file:text-white hover:file:bg-[#1765B5] cursor-pointer"
                          />
                          <p className="text-[11px] text-slate-400">
                            Upload passport-size student photo (JPG/PNG, max 10 MB).
                          </p>
                        </div>
                        {createFormData.studentPhoto && (
                          <button
                            type="button"
                            onClick={() => setCreateFormData((prev) => ({ ...prev, studentPhoto: '' }))}
                            className="rounded-lg border border-rose-200 bg-white px-3 py-1.5 text-xs font-semibold text-rose-600 hover:bg-rose-50 cursor-pointer"
                          >
                            Remove Photo
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                </div>

                {/* 3. Parent / Guardian Information */}
                <div>
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between mb-4 pb-2 border-b border-slate-100 gap-2">
                    <h3 className="text-xs font-bold text-slate-400 uppercase tracking-wider flex items-center gap-2">
                      <span className="w-2 h-2 rounded-full bg-forest inline-block" />
                      3. Guardian Information
                    </h3>

                    <div className="flex flex-wrap items-center gap-2">
                      {String(createFormData.guardianRelation || '').toLowerCase() !== 'mother' &&
                        !(createFormData.extraGuardians || []).some((g) => String(g.relation || '').toLowerCase() === 'mother') && (
                        <button
                          type="button"
                          onClick={() => handleAddExtraGuardian('Mother')}
                          className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-800 hover:bg-emerald-100 transition-colors cursor-pointer"
                        >
                          <Plus className="h-3.5 w-3.5" />
                          <span>Add Mother Details</span>
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => handleAddExtraGuardian()}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-[#1765B5]/30 bg-sky-50 px-3 py-1 text-xs font-semibold text-[#0F3A78] hover:bg-sky-100 transition-colors cursor-pointer"
                      >
                        <Plus className="h-3.5 w-3.5" />
                        <span>Add Another Relation</span>
                      </button>

                      <label className="inline-flex items-center gap-2 cursor-pointer text-xs font-semibold text-slate-700 bg-slate-50 px-3 py-1 rounded-lg border border-slate-200">
                        <input
                          type="checkbox"
                          checked={parentExistingToggle}
                          onChange={(e) => {
                            setParentExistingToggle(e.target.checked)
                            if (!e.target.checked) setSelectedExistingParentId('')
                          }}
                          className="rounded text-forest focus:ring-forest"
                        />
                        <span>Parent / Guardian Already Exist</span>
                      </label>
                    </div>
                  </div>

                  {parentExistingToggle && (
                    <div className="mb-4 p-4 rounded-xl bg-amber-50/70 border border-amber-200/80">
                      <label className="block text-xs font-semibold text-amber-900 mb-1">
                        Select Existing Parent Profile:
                      </label>
                      <select
                        value={selectedExistingParentId}
                        onChange={(e) => handleExistingParentSelect(e.target.value)}
                        className="w-full px-3 py-2 rounded-xl border border-amber-300 text-xs font-medium bg-white"
                      >
                        <option value="">-- Choose Existing Parent --</option>
                        {existingParentsList
                          .filter((p) => String(p.branchId) === String(createBranch))
                          .map((p) => (
                          <option key={p.id} value={p.id}>
                            {p.name} ({p.relation}) - {p.phone}
                          </option>
                        ))}
                      </select>
                      {existingParentsList.filter((p) => String(p.branchId) === String(createBranch)).length === 0 && (
                        <p className="mt-2 text-xs text-amber-800">No saved parent profiles are available for this branch.</p>
                      )}
                    </div>
                  )}

                  <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">
                        Father Name
                      </label>
                      <input
                        type="text"
                        placeholder="e.g. Jameel Pasha"
                        value={createFormData.fatherName}
                        onChange={(e) => setCreateFormData({ ...createFormData, fatherName: e.target.value })}
                        className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs font-medium focus:outline-none focus:border-[#0F3A78]"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">
                        Mother Name
                      </label>
                      <input
                        type="text"
                        placeholder="e.g. Razia Begum"
                        value={createFormData.motherName}
                        onChange={(e) => {
                          const nextMother = e.target.value
                          setCreateFormData((prev) => ({
                            ...prev,
                            motherName: nextMother,
                            extraGuardians: (prev.extraGuardians || []).map((g) =>
                              String(g.relation || '').toLowerCase() === 'mother'
                                ? { ...g, name: nextMother }
                                : g,
                            ),
                          }))
                        }}
                        className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs font-medium focus:outline-none focus:border-[#0F3A78]"
                      />
                    </div>
                    <InlineOptionEditor
                      label="Relation"
                      value={createFormData.guardianRelation}
                      options={relationsList.map((rel) => ({ value: rel, label: rel, editValue: rel }))}
                      onChange={(rel) => setCreateFormData((prev) => ({ ...prev, guardianRelation: rel }))}
                      onAdd={handleAddRelationOption}
                      onEdit={handleEditRelationOption}
                      onDelete={handleDeleteRelationOption}
                      placeholder="e.g. Uncle"
                    />
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">
                        Mobile No <span className="text-rose-500">*</span> <span className="text-[10px] font-normal text-slate-400">(10 digits)</span>
                      </label>
                      <input
                        type="tel"
                        inputMode="numeric"
                        maxLength={10}
                        pattern="[0-9]{10}"
                        title="Enter a valid 10-digit mobile number"
                        placeholder="9840123456"
                        value={createFormData.guardianMobile}
                        onChange={(e) => setCreateFormData({ ...createFormData, guardianMobile: sanitizeMobile10Digits(e.target.value) })}
                        required={!(createFormData.extraGuardians || []).some((g) => isValidMobile10Digits(g.mobile))}
                        className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs font-medium font-mono focus:outline-none focus:border-[#0F3A78]"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">
                        Email
                      </label>
                      <input
                        type="email"
                        placeholder="parent@gmail.com"
                        value={createFormData.guardianEmail}
                        onChange={(e) => setCreateFormData({ ...createFormData, guardianEmail: e.target.value })}
                        className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs font-medium focus:outline-none focus:border-[#0F3A78]"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">
                        Occupation
                      </label>
                      <input
                        type="text"
                        value={createFormData.guardianOccupation}
                        onChange={(e) => setCreateFormData({ ...createFormData, guardianOccupation: e.target.value })}
                        className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs font-medium focus:outline-none focus:border-[#0F3A78]"
                      />
                    </div>
                    <div className="md:col-span-2">
                      <label className="block text-xs font-semibold text-slate-700 mb-1">
                        Guardian Address
                      </label>
                      <input
                        type="text"
                        value={createFormData.guardianAddress}
                        onChange={(e) => setCreateFormData({ ...createFormData, guardianAddress: e.target.value })}
                        className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs font-medium focus:outline-none focus:border-[#0F3A78]"
                      />
                    </div>
                  </div>

                  {Array.isArray(createFormData.extraGuardians) && createFormData.extraGuardians.length > 0 && (
                    <div className="mt-4 space-y-3">
                      {createFormData.extraGuardians.map((guardian, idx) => (
                        <div
                          key={guardian.id}
                          className="rounded-xl border border-slate-200 bg-slate-50/70 p-4 space-y-3"
                        >
                          <div className="flex items-center justify-between">
                            <span className="text-[11px] font-bold uppercase tracking-wider text-[#0F3A78]">
                              {String(guardian.relation || '').toLowerCase() === 'mother'
                                ? `Mother / Relation #${idx + 2}`
                                : `Additional Relation #${idx + 2}`}
                            </span>
                            <button
                              type="button"
                              onClick={() => handleRemoveExtraGuardian(guardian.id)}
                              className="inline-flex items-center gap-1 rounded-lg border border-rose-200 bg-white px-2.5 py-1 text-[11px] font-semibold text-rose-600 hover:bg-rose-50 cursor-pointer"
                            >
                              <Trash2 className="h-3 w-3" />
                              <span>Remove</span>
                            </button>
                          </div>
                          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                            <InlineOptionEditor
                              label="Relation"
                              value={guardian.relation}
                              options={relationsList.map((rel) => ({ value: rel, label: rel, editValue: rel }))}
                              onChange={(rel) => handleUpdateExtraGuardian(guardian.id, { relation: rel })}
                              onAdd={handleAddRelationOption}
                              onEdit={handleEditRelationOption}
                              onDelete={handleDeleteRelationOption}
                              placeholder="e.g. Uncle"
                            />
                            <div>
                              <label className="block text-xs font-semibold text-slate-700 mb-1">
                                Full Name
                              </label>
                              <input
                                type="text"
                                placeholder="e.g. Razia Begum"
                                value={guardian.name}
                                onChange={(e) => handleUpdateExtraGuardian(guardian.id, { name: e.target.value })}
                                className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white text-xs font-medium focus:outline-none focus:border-[#0F3A78]"
                              />
                            </div>
                            <div>
                              <label className="block text-xs font-semibold text-slate-700 mb-1">
                                Mobile No <span className="text-[10px] font-normal text-slate-400">(10 digits)</span>
                              </label>
                              <input
                                type="tel"
                                inputMode="numeric"
                                maxLength={10}
                                pattern="[0-9]{10}"
                                title="Enter a valid 10-digit mobile number"
                                placeholder="9840123456"
                                value={guardian.mobile}
                                onChange={(e) =>
                                  handleUpdateExtraGuardian(guardian.id, { mobile: sanitizeMobile10Digits(e.target.value) })
                                }
                                className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white text-xs font-medium font-mono focus:outline-none focus:border-[#0F3A78]"
                              />
                            </div>
                            <div>
                              <label className="block text-xs font-semibold text-slate-700 mb-1">
                                Email
                              </label>
                              <input
                                type="email"
                                placeholder="guardian@gmail.com"
                                value={guardian.email}
                                onChange={(e) => handleUpdateExtraGuardian(guardian.id, { email: e.target.value })}
                                className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white text-xs font-medium focus:outline-none focus:border-[#0F3A78]"
                              />
                            </div>
                            <div>
                              <label className="block text-xs font-semibold text-slate-700 mb-1">
                                Occupation
                              </label>
                              <input
                                type="text"
                                value={guardian.occupation}
                                onChange={(e) => handleUpdateExtraGuardian(guardian.id, { occupation: e.target.value })}
                                className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white text-xs font-medium focus:outline-none focus:border-[#0F3A78]"
                              />
                            </div>
                            <div className="md:col-span-3">
                              <label className="block text-xs font-semibold text-slate-700 mb-1">
                                Address
                              </label>
                              <input
                                type="text"
                                value={guardian.address}
                                onChange={(e) => handleUpdateExtraGuardian(guardian.id, { address: e.target.value })}
                                className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white text-xs font-medium focus:outline-none focus:border-[#0F3A78]"
                              />
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* 4. Transport & Hostel Details */}
                <div>
                  <h3 className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-4 pb-2 border-b border-slate-100 flex items-center gap-2">
                    <span className="w-2 h-2 rounded-full bg-forest inline-block" />
                    4. Transport & Facility Details
                  </h3>
                  <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                    <InlineOptionEditor
                      label="Transport Route"
                      value={createFormData.transportRouteId}
                      options={transportRoutes
                        .filter((r) => !r.branchId || String(r.branchId) === 'all' || String(r.branchId) === String(createBranch))
                        .map((r) => ({
                          value: String(r.id),
                          label: r.vehicleNo ? `${r.name} (${r.vehicleNo})` : r.name,
                          editValue: r.name,
                          secondaryValue: r.vehicleNo || '',
                        }))}
                      emptyOptionLabel="No Transport Required (Day Scholar)"
                      onChange={(rid) => {
                        const r = transportRoutes.find((x) => String(x.id) === String(rid))
                        setCreateFormData((prev) => ({
                          ...prev,
                          transportRouteId: rid,
                          vehicleNo: r?.vehicleNo || '',
                        }))
                      }}
                      onAdd={handleAddRouteOption}
                      onEdit={handleEditRouteOption}
                      onDelete={handleDeleteRouteOption}
                      placeholder="e.g. Moulana Street Route"
                      secondaryPlaceholder="Vehicle No"
                      secondaryDefault="TN-31-JH-0101"
                    />
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">
                        Vehicle No
                      </label>
                      <input
                        type="text"
                        placeholder="Auto from route or type vehicle no"
                        value={createFormData.vehicleNo}
                        onChange={(e) => setCreateFormData({ ...createFormData, vehicleNo: e.target.value })}
                        className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white text-xs font-semibold text-slate-700 focus:border-[#0F3A78] focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">
                        Hostel Name
                      </label>
                      <input
                        type="text"
                        value={createFormData.hostelName}
                        onChange={(e) => setCreateFormData({ ...createFormData, hostelName: e.target.value })}
                        className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs font-medium focus:outline-none focus:border-[#0F3A78]"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">
                        Previous School
                      </label>
                      <input
                        type="text"
                        placeholder="e.g. Al-Ameen Nursery"
                        value={createFormData.previousSchoolName}
                        onChange={(e) => setCreateFormData({ ...createFormData, previousSchoolName: e.target.value })}
                        className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs font-medium focus:outline-none focus:border-[#0F3A78]"
                      />
                    </div>
                  </div>
                </div>

                {/* Form Footer Action Buttons */}
                <div className="pt-6 border-t border-slate-100 flex flex-col sm:flex-row items-center justify-between gap-4">
                  <p className="text-xs text-slate-500">
                    * Marked fields are mandatory according to the live school ERP system.
                  </p>
                  <div className="flex items-center gap-3 w-full sm:w-auto">
                    <button
                      type="button"
                      onClick={() => switchTab('online')}
                      className="px-5 py-2.5 rounded-xl border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition-all w-full sm:w-auto text-center"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      className="px-6 py-2.5 rounded-xl bg-[#0F3A78] hover:bg-[#1565C0] text-white text-xs font-bold shadow-md hover:shadow-lg transition-all flex items-center justify-center gap-2 w-full sm:w-auto"
                    >
                      <UserCheck className="w-4 h-4 text-gold" />
                      <span>Save / Create Admission</span>
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </form>
        </div>
      )}

      {/* ==================================================================== */}
      {/* MODULE 2: ONLINE ADMISSION QUEUE & DIRECTORY (/online_admission/index) */}
      {/* ==================================================================== */}
      {activeTab === 'online' && (
        <div className="space-y-6">
          {/* Panel 1: Select Ground & Filter Controls */}
          <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm p-5">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100 mb-4">
              <div className="flex items-center gap-2">
                <Filter className="w-4 h-4 text-[#0F3A78]" />
                <h3 className="text-xs font-bold text-slate-900 tracking-wider uppercase">
                  Select Ground (Filter Applicants)
                </h3>
              </div>
              <button
                onClick={() => {
                  setFilterBranch(globalSelectedBranch)
                  setFilterClass('all')
                  setFilterStatus('all')
                  setSearchQuery('')
                }}
                className="text-xs font-semibold text-slate-500 hover:text-slate-800 flex items-center gap-1"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                Reset Filters
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Branch <span className="text-rose-500">*</span>
                </label>
                <select
                  value={filterBranch}
                  onChange={(e) => {
                    setFilterBranch(e.target.value)
                    setFilterClass('all')
                  }}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs font-medium focus:outline-none focus:border-[#0F3A78]"
                >
                  <option value="all">All Branches (Combined)</option>
                  {liveBranches
                    .map((b) => (
                      <option key={b.id} value={b.id}>
                        {b.name}
                      </option>
                    ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Class <span className="text-rose-500">*</span>
                </label>
                <select
                  value={filterClass}
                  onChange={(e) => setFilterClass(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs font-medium focus:outline-none focus:border-[#0F3A78]"
                >
                  <option value="all">All Classes</option>
                  {availableClassesForFilter.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Status
                </label>
                <select
                  value={filterStatus}
                  onChange={(e) => setFilterStatus(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs font-medium focus:outline-none focus:border-[#0F3A78]"
                >
                  <option value="all">All Statuses</option>
                  <option value="Pending">Pending</option>
                  <option value="Under Review">Under Review</option>
                  <option value="Approved">Approved</option>
                  <option value="Rejected">Rejected</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Search Keyword
                </label>
                <div className="relative">
                  <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    placeholder="Search name, reg no, phone..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="w-full pl-8 pr-3 py-2 rounded-xl border border-slate-200 text-xs font-medium focus:outline-none focus:border-[#0F3A78]"
                  />
                </div>
              </div>
            </div>
          </div>

          {/* Panel 2: Table of Applicants matching the live portal columns */}
          <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm overflow-hidden">
            <div className="px-6 py-4 bg-slate-50/70 border-b border-slate-200/80 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h3 className="text-sm font-bold text-slate-900 tracking-wide uppercase">
                  Student List / Quick View
                </h3>
                <p className="text-xs text-slate-500">
                  Showing {filteredAdmissions.length} of {admissions.length} applications
                </p>
              </div>

              <div className="flex items-center gap-2">
                <button
                  onClick={() => switchTab('create')}
                  className="px-3.5 py-1.5 rounded-xl bg-[#0F3A78] text-white text-xs font-semibold hover:bg-[#1565C0] transition-all flex items-center gap-1.5"
                >
                  <Plus className="w-3.5 h-3.5 text-gold" />
                  <span>New Admission</span>
                </button>
              </div>
            </div>

            {admissionsLoading ? (
                <div className="p-12 text-center text-sm text-slate-500" role="status">Loading admission applications...</div>
            ) : admissionsLoadError ? (
              <div className="p-10 text-center">
                <p className="text-sm font-semibold text-rose-700">Could not load admission applications.</p>
                <p className="mt-1 text-xs text-slate-500">{admissionsLoadError}</p>
                <button type="button" onClick={() => setAdmissionsReloadKey((key) => key + 1)} className="mt-4 rounded-xl bg-[#0F3A78] px-4 py-2 text-xs font-semibold text-white hover:bg-[#1565C0]">Try again</button>
              </div>
            ) : filteredAdmissions.length === 0 ? (
              <div className="p-12 text-center">
                <div className="w-14 h-14 rounded-2xl bg-slate-100 flex items-center justify-center mx-auto mb-3 text-slate-400">
                  <Users className="w-7 h-7" />
                </div>
                <h4 className="text-sm font-bold text-slate-800">No Applications Found</h4>
                <p className="text-xs text-slate-500 mt-1 max-w-sm mx-auto">
                  No student admission matches the selected Branch, Class, or Search query.
                </p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs border-collapse">
                  <thead>
                    <tr className="bg-slate-50 border-b border-slate-200/80 text-slate-700 font-bold uppercase text-[10px] tracking-wider">
                      <th className="py-3 px-4">Register No</th>
                      <th className="py-3 px-4">Student Name</th>
                      <th className="py-3 px-4">Class & Branch</th>
                      <th className="py-3 px-4">Admission Date</th>
                      <th className="py-3 px-4">Mobile & Guardian</th>
                      <th className="py-3 px-4">Status</th>
                      <th className="py-3 px-4 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {filteredAdmissions.map((app) => (
                      <tr key={app.id} className="hover:bg-slate-50/70 transition-colors">
                        <td className="py-3.5 px-4 font-mono font-bold text-slate-900 whitespace-nowrap">
                          <span className="px-2 py-0.5 rounded-md bg-slate-100 border border-slate-200 text-slate-800">
                            {admissionText(app.registerNo) || '—'}
                          </span>
                          {app.tokenNumber && (
                            <div className="mt-1">
                              <span className="inline-block px-2 py-0.5 rounded-md bg-emerald-50 border border-emerald-200 text-[10px] font-mono font-bold text-emerald-800">
                                Token: {app.tokenNumber}
                              </span>
                            </div>
                          )}
                        </td>
                        <td className="py-3.5 px-4 whitespace-nowrap">
                          <div className="flex items-center gap-2.5">
                            <div className="w-7 h-7 rounded-full bg-forest/10 text-forest font-bold text-[11px] flex items-center justify-center flex-shrink-0">
                              {admissionText(app.name).charAt(0) || '?'}
                            </div>
                            <div>
                              <div className="font-semibold text-slate-900">{admissionText(app.name) || 'Unnamed student'}</div>
                              <div className="text-[10px] text-slate-500">{admissionText(app.email) || 'No email provided'}</div>
                            </div>
                          </div>
                        </td>
                        <td className="py-3.5 px-4 whitespace-nowrap">
                          <div className="font-semibold text-slate-800">
                            {admissionText(app.classApplied) || 'Class not selected'} - {admissionText(app.section) || 'A'}
                          </div>
                          <div className="text-[10px] text-slate-500 font-medium">
                            {app.branchName} <span className="text-slate-300">·</span> {app.category}
                          </div>
                        </td>
                        <td className="py-3.5 px-4 text-slate-600 whitespace-nowrap">
                          {admissionText(app.admissionDate) || '—'}
                        </td>
                        <td className="py-3.5 px-4 whitespace-nowrap">
                          <div className="font-medium text-slate-800">{admissionText(app.phone) || 'No phone provided'}</div>
                          <div className="text-[10px] text-slate-500">{admissionText(app.parentName) || 'Guardian details missing'}</div>
                        </td>
                        <td className="py-3.5 px-4 whitespace-nowrap">
                          <span
                            className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold ${
                              app.status === 'Approved'
                                ? 'bg-success-bg text-success-dark border border-success/30'
                                : app.status === 'Rejected'
                                ? 'bg-error-bg text-error border border-error/30'
                                : app.status === 'Under Review'
                                ? 'bg-blue-50 text-blue-700 border border-blue-200'
                                : 'bg-warning-bg text-warning-dark border border-warning/30'
                            }`}
                          >
                            <span
                              className={`w-1.5 h-1.5 rounded-full ${
                                app.status === 'Approved'
                                  ? 'bg-emerald-500'
                                  : app.status === 'Rejected'
                                  ? 'bg-rose-500'
                                  : app.status === 'Under Review'
                                  ? 'bg-blue-500'
                                  : 'bg-amber-500'
                              }`}
                            />
                            {app.status}
                          </span>
                        </td>
                        <td className="py-3.5 px-4 text-right whitespace-nowrap">
                          <div className="flex items-center justify-end gap-1.5">
                            <button
                              onClick={() => setDetailModalApp(app)}
                              title="View Full Dossier"
                              className="p-1.5 rounded-lg border border-slate-200 bg-white text-slate-600 hover:text-slate-900 hover:bg-slate-50 transition-colors"
                            >
                              <Eye className="w-3.5 h-3.5" />
                            </button>
                            {app.status !== 'Approved' && (
                              <button
                                disabled={busyAdmissionIds.has(app.id)}
                                onClick={() => handleUpdateStatus(app.id, 'Approved')}
                                title="Approve"
                                className="p-1.5 rounded-lg border border-success/30 bg-success-bg text-success-dark hover:bg-emerald-100 transition-colors disabled:cursor-wait disabled:opacity-50"
                              >
                                <Check className="w-3.5 h-3.5" />
                              </button>
                            )}
                            {app.status !== 'Rejected' && app.status !== 'Approved' && (
                              <button
                                disabled={busyAdmissionIds.has(app.id)}
                                onClick={() => handleUpdateStatus(app.id, 'Rejected')}
                                title="Reject"
                                className="p-1.5 rounded-lg border border-rose-200 bg-rose-50 text-rose-700 hover:bg-rose-100 transition-colors disabled:cursor-wait disabled:opacity-50"
                              >
                                <X className="w-3.5 h-3.5" />
                              </button>
                            )}
                            {app.status !== 'Approved' && (
                              <button
                                disabled={busyAdmissionIds.has(app.id)}
                                onClick={() => handleDeleteAdmission(app)}
                                title="Permanently delete application"
                                aria-label={`Delete application ${app.registerNo || app.name || ''}`}
                                className="p-1.5 rounded-lg border border-slate-200 text-slate-400 hover:text-rose-600 hover:border-rose-200 transition-colors disabled:cursor-wait disabled:opacity-50"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}

      {/* ==================================================================== */}
      {/* MODULE 3: MULTIPLE IMPORT (CSV BULK IMPORT) (/student/csv_import) */}
      {/* ==================================================================== */}
      {activeTab === 'import' && (
        <div className="space-y-6">
          {/* Instructions Box matching thejhschool.com */}
          <div className="bg-amber-50/70 border border-amber-200 rounded-2xl p-5 shadow-sm">
            <div className="flex items-start gap-3">
              <AlertCircle className="w-5 h-5 text-amber-700 flex-shrink-0 mt-0.5" />
              <div className="space-y-2 text-xs text-amber-900">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <h3 className="font-bold uppercase tracking-wider text-amber-950">
                    Multiple Import Instructions :
                  </h3>
                  <button
                    onClick={downloadSampleCsv}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-amber-600 hover:bg-amber-700 text-white font-bold text-xs shadow-sm transition-all"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>Download Sample Import File</span>
                  </button>
                </div>
                <ol className="list-decimal list-inside space-y-1 text-slate-700 pl-1 leading-relaxed">
                  <li>Download the first sample file using the button above.</li>
                  <li>Open the downloaded &apos;csv&apos; file and carefully fill the details of the student.</li>
                  <li>Use YYYY-MM-DD for Birthday and AdmissionDate. The sample file uses today for new admissions.</li>
                  <li>Do not import duplicate &quot;Roll Number&quot; and &quot;Register No&quot;.</li>
                  <li>For student &quot;Gender&quot; use Male, Female value.</li>
                  <li>This import creates student records only; it does not create student or parent login accounts.</li>
                  <li>The Category name comes from another table, so for the &quot;CategoryID&quot;, enter Category ID (can be found on the Category page).</li>
                  <li>If a parent is existing / if you want to use the same parent information for multiple students only enter the &quot;GuardianUsername&quot; and leave other columns blank.</li>
                </ol>
              </div>
            </div>
          </div>

          {/* Import Controls Card */}
          <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm p-6">
            <div className="flex items-center gap-2 pb-4 border-b border-slate-100 mb-6">
              <FileSpreadsheet className="w-4 h-4 text-[#0F3A78]" />
              <h2 className="text-sm font-bold text-slate-900 tracking-wide uppercase">
                Multiple Import Parameters
              </h2>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-5 mb-6">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Branch <span className="text-rose-500">*</span>
                </label>
                <select
                  value={importBranch}
                  onChange={(e) => {
                    setImportBranch(e.target.value)
                    setImportClassId('')
                    setImportSectionId('')
                  }}
                  className="w-full px-3 py-2.5 rounded-xl border border-slate-200 text-xs font-medium focus:outline-none focus:border-[#0F3A78]"
                >
                  {liveBranches
                    .map((b) => (
                      <option key={b.id} value={b.id}>
                        {b.name}
                      </option>
                    ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Class <span className="text-rose-500">*</span>
                </label>
                <select
                  value={importClassId}
                  onChange={(e) => {
                    const nextClassId = e.target.value
                    setImportClassId(nextClassId)
                    const nextSections = getAcademicSectionsForClass(importBranch, nextClassId)
                    setImportSectionId(nextSections.length > 0 ? 'auto' : '')
                  }}
                  className="w-full px-3 py-2.5 rounded-xl border border-slate-200 text-xs font-medium focus:outline-none focus:border-[#0F3A78]"
                >
                  <option value="">
                    {importClasses.length === 0 ? 'No academic classes found' : '-- Select Class --'}
                  </option>
                  {importClasses.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Section <span className="text-rose-500">*</span>
                </label>
                <select
                  value={importSectionId}
                  disabled={!importClassId}
                  onChange={(e) => setImportSectionId(e.target.value)}
                  className="w-full px-3 py-2.5 rounded-xl border border-slate-200 text-xs font-medium focus:outline-none focus:border-[#0F3A78] disabled:bg-slate-50 disabled:text-slate-400"
                >
                  <option value="">
                    {!importClassId
                      ? 'Select a class first'
                      : importSections.length === 0
                        ? 'No sections in this class'
                        : '-- Select Section --'}
                  </option>
                  {importClassId && importSections.length > 0 && (
                    <option value="auto">Automatic Assign (Repeating Order: A → B → C)</option>
                  )}
                  {importSections.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name} ({s.available}/{s.capacity} seats)
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* File Upload Zone */}
            <div className="border-2 border-dashed border-slate-300 rounded-2xl p-8 text-center hover:border-forest/60 transition-colors bg-slate-50/50">
              <input
                ref={fileInputRef}
                type="file"
                accept=".csv"
                onChange={handleFileUpload}
                className="hidden"
                id="csv-file-input"
              />
              <label htmlFor="csv-file-input" className="cursor-pointer block">
                <div className="w-12 h-12 rounded-2xl bg-forest/10 text-[#0F3A78] flex items-center justify-center mx-auto mb-3">
                  <Upload className="w-6 h-6" />
                </div>
                <span className="text-xs font-bold text-slate-800 block mb-1">
                  Click to Browse or Drag & Drop Student CSV File
                </span>
                <span className="text-[11px] text-slate-500 block mb-4">
                  Standard UTF-8 formatted CSV file up to 10MB
                </span>
              </label>

              <div className="flex items-center justify-center gap-3">
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="px-4 py-2 rounded-xl bg-white border border-slate-200 text-xs font-bold text-slate-700 hover:bg-slate-50 shadow-sm"
                >
                  Browse File
                </button>
                <button
                  type="button"
                  onClick={loadDemoCsvData}
                  className="px-4 py-2 rounded-xl bg-forest/10 hover:bg-forest/20 text-[#0F3A78] text-xs font-bold transition-colors"
                >
                  Load 3 Demo Records
                </button>
              </div>
            </div>

            {/* Parsed Rows Preview */}
            {parsedRows.length > 0 && (
              <div className="mt-6 space-y-4">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                    <h4 className="text-xs font-bold text-slate-900 uppercase">
                      CSV Ready: {parsedRows.length} Students Validated
                    </h4>
                  </div>
                  <button
                    onClick={handleExecuteBulkImport}
                    disabled={importingState}
                    className="px-5 py-2.5 rounded-xl bg-[#0F3A78] hover:bg-[#1565C0] text-white text-xs font-bold shadow-md transition-all flex items-center gap-2"
                  >
                    {importingState ? (
                      <span>Importing...</span>
                    ) : (
                      <>
                        <UserCheck className="w-4 h-4 text-gold" />
                        <span>Confirm & Import {parsedRows.length} Students</span>
                      </>
                    )}
                  </button>
                </div>

                <div className="max-h-64 overflow-y-auto border border-slate-200 rounded-xl">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-slate-100 text-slate-700 text-[10px] uppercase font-bold sticky top-0">
                      <tr>
                        <th className="p-2.5">Name</th>
                        <th className="p-2.5">Reg No</th>
                        <th className="p-2.5">Roll</th>
                        <th className="p-2.5">DOB</th>
                        <th className="p-2.5">Phone</th>
                        <th className="p-2.5">Category ID</th>
                        <th className="p-2.5">Guardian</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 bg-white">
                      {parsedRows.map((r, i) => (
                        <tr key={i} className="hover:bg-slate-50">
                          <td className="p-2.5 font-semibold text-slate-900">
                            {r.FirstName} {r.LastName}
                          </td>
                          <td className="p-2.5 font-mono text-slate-600">{r.RegisterNo || '-'}</td>
                          <td className="p-2.5 font-mono">{r.Roll || '-'}</td>
                          <td className="p-2.5 text-slate-600">{r.Birthday || '-'}</td>
                          <td className="p-2.5 text-slate-600">{r.Phone || '-'}</td>
                          <td className="p-2.5">
                            <span className="px-2 py-0.5 rounded bg-slate-100 font-bold text-[10px]">
                              Cat #{r.CategoryID}
                            </span>
                          </td>
                          <td className="p-2.5 text-slate-700">
                            {r.GuardianName || r.FatherName || '-'}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* ==================================================================== */}
      {/* MODULE 4: CATEGORY MASTER (/student/category) */}
      {/* ==================================================================== */}
      {activeTab === 'category' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Left Panel (40% width): Add / Edit Category Form */}
          <div className="lg:col-span-5 bg-white rounded-2xl border border-slate-200/80 shadow-sm p-6">
            <div className="flex items-center justify-between pb-4 border-b border-slate-100 mb-5">
              <div className="flex items-center gap-2">
                <Tag className="w-4 h-4 text-[#0F3A78]" />
                <h3 className="text-sm font-bold text-slate-900 tracking-wide uppercase">
                  {editingCategoryId ? 'Edit Category' : 'Add Category'}
                </h3>
              </div>
              {editingCategoryId && (
                <button
                  onClick={() => {
                    setEditingCategoryId(null)
                    setCategoryFormName('')
                    setCategoryFormDiscount('0%')
                    setCategoryFormSeats(50)
                    setCategoryFormDesc('')
                  }}
                  className="text-xs text-slate-400 hover:text-slate-700"
                >
                  Cancel Edit
                </button>
              )}
            </div>

            <form onSubmit={handleSaveCategory} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Branch <span className="text-rose-500">*</span>
                </label>
                <select
                  value={categoryFormBranch}
                  onChange={(e) => setCategoryFormBranch(e.target.value)}
                  className="w-full px-3 py-2.5 rounded-xl border border-slate-200 text-xs font-medium focus:outline-none focus:border-[#0F3A78]"
                >
                  {liveBranches
                    .map((b) => (
                      <option key={b.id} value={b.id}>
                        {b.name}
                      </option>
                    ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Category Name <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  placeholder="e.g. RTE, YATHEEM, REGULAR"
                  value={categoryFormName}
                  onChange={(e) => setCategoryFormName(e.target.value)}
                  required
                  className="w-full px-3 py-2.5 rounded-xl border border-slate-200 text-xs font-medium focus:outline-none focus:border-[#0F3A78]"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Fee Concession
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. 100%, 25%, 0%"
                    value={categoryFormDiscount}
                    onChange={(e) => setCategoryFormDiscount(e.target.value)}
                    className="w-full px-3 py-2.5 rounded-xl border border-slate-200 text-xs font-medium focus:outline-none focus:border-[#0F3A78]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Quota Seats
                  </label>
                  <input
                    type="number"
                    value={categoryFormSeats}
                    onChange={(e) => setCategoryFormSeats(e.target.value)}
                    className="w-full px-3 py-2.5 rounded-xl border border-slate-200 text-xs font-medium focus:outline-none focus:border-[#0F3A78]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Description / Remarks
                </label>
                <textarea
                  rows={2}
                  placeholder="Admission criteria and policy rules..."
                  value={categoryFormDesc}
                  onChange={(e) => setCategoryFormDesc(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs font-medium focus:outline-none focus:border-[#0F3A78]"
                />
              </div>

              <div className="pt-3">
                <button
                  type="submit"
                  className="w-full py-2.5 rounded-xl bg-[#0F3A78] hover:bg-[#1565C0] text-white text-xs font-bold shadow-sm transition-all flex items-center justify-center gap-2"
                >
                  <Check className="w-4 h-4 text-gold" />
                  <span>{editingCategoryId ? 'Update Category' : 'Save Category'}</span>
                </button>
              </div>
            </form>
          </div>

          {/* Right Panel (60% width): Category List Table */}
          <div className="lg:col-span-7 bg-white rounded-2xl border border-slate-200/80 shadow-sm p-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-4 border-b border-slate-100 mb-5 gap-3">
              <div>
                <h3 className="text-sm font-bold text-slate-900 tracking-wide uppercase">
                  Category List
                </h3>
                <p className="text-xs text-slate-500">
                  {filteredCategories.length} active admission quotas configured
                </p>
              </div>

              <div className="flex items-center gap-2">
                <label className="text-xs font-semibold text-slate-600">Filter:</label>
                <select
                  value={categoryFilterBranch}
                  onChange={(e) => setCategoryFilterBranch(e.target.value)}
                  className="px-2.5 py-1.5 rounded-lg border border-slate-200 text-xs font-medium bg-slate-50"
                >
                  <option value="all">All Branches</option>
                  {liveBranches
                    .map((b) => (
                      <option key={b.id} value={b.id}>
                        {b.shortName || b.name}
                      </option>
                    ))}
                </select>
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200/80 text-slate-700 font-bold uppercase text-[10px]">
                    <th className="py-2.5 px-3">Branch</th>
                    <th className="py-2.5 px-3">Id</th>
                    <th className="py-2.5 px-3">Name</th>
                    <th className="py-2.5 px-3">Discount & Seats</th>
                    <th className="py-2.5 px-3 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredCategories.map((cat) => (
                    <tr key={cat.id} className="hover:bg-slate-50/70 transition-colors">
                      <td className="py-3 px-3 font-semibold text-slate-800 whitespace-nowrap">
                        {cat.branchName}
                      </td>
                      <td className="py-3 px-3 font-mono font-bold text-slate-500">
                        #{cat.id}
                      </td>
                      <td className="py-3 px-3 font-bold text-slate-900 whitespace-nowrap">
                        <span className="px-2 py-0.5 rounded-md bg-forest/10 text-forest text-[11px]">
                          {cat.name}
                        </span>
                      </td>
                      <td className="py-3 px-3 whitespace-nowrap">
                        <span className="text-emerald-700 font-bold">{cat.discount} off</span>
                        <span className="text-slate-400 mx-1.5">â€¢</span>
                        <span className="text-slate-600">{cat.seats} seats</span>
                      </td>
                      <td className="py-3 px-3 text-right whitespace-nowrap">
                        <div className="flex items-center justify-end gap-1.5">
                          <button
                            onClick={() => handleEditCategoryClick(cat)}
                            title="Edit Category"
                            className="p-1.5 rounded-lg border border-slate-200 bg-white text-slate-600 hover:text-slate-900 hover:bg-slate-50 transition-colors"
                          >
                            <Edit2 className="w-3.5 h-3.5" />
                          </button>
                          <button
                            onClick={() => handleDeleteCategory(cat.id)}
                            title="Delete Category"
                            className="p-1.5 rounded-lg border border-slate-200 text-slate-400 hover:text-rose-600 hover:border-rose-200 transition-colors"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* ==================================================================== */}
      {/* DOSSIER MODAL: APPLICATION DETAIL VIEW */}
      {/* ==================================================================== */}
      {detailModalApp && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-sm animate-fade-in">
          <div className="bg-white rounded-3xl border border-slate-200 shadow-2xl w-full max-w-2xl overflow-hidden animate-scale-up">
            <div className="px-6 py-5 bg-[#0F3A78] text-white flex items-center justify-between">
              <div className="flex items-center gap-3">
                {detailModalApp.studentPhoto && String(detailModalApp.studentPhoto).startsWith('data:image') ? (
                  <img
                    src={detailModalApp.studentPhoto}
                    alt={admissionText(detailModalApp.name) || 'Student'}
                    className="w-11 h-11 rounded-2xl object-cover border border-white/30 bg-white"
                  />
                ) : (
                  <div className="w-10 h-10 rounded-2xl bg-white/10 flex items-center justify-center text-gold font-bold">
                    {admissionText(detailModalApp.name).charAt(0) || '?'}
                  </div>
                )}
                <div>
                  <h3 className="text-base font-bold text-white">{admissionText(detailModalApp.name) || 'Unnamed student'}</h3>
                  <p className="text-xs text-white/70">
                    Registration No: {detailModalApp.registerNo} {detailModalApp.tokenNumber ? `• Token: ${detailModalApp.tokenNumber}` : ''} • {detailModalApp.branchName}
                  </p>
                </div>
              </div>
              <button
                onClick={() => setDetailModalApp(null)}
                className="p-2 rounded-xl text-white/70 hover:text-white hover:bg-white/10 transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 space-y-5 max-h-[75vh] overflow-y-auto">
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 bg-slate-50 p-4 rounded-2xl border border-slate-100">
                <div>
                  <span className="text-[10px] font-bold text-slate-400 uppercase">Class & Roll</span>
                  <p className="text-xs font-bold text-slate-800">
                    {detailModalApp.classApplied} ({detailModalApp.section || 'A'}) â€¢ Roll {detailModalApp.roll || '-'}
                  </p>
                </div>
                <div>
                  <span className="text-[10px] font-bold text-slate-400 uppercase">Category</span>
                  <p className="text-xs font-bold text-amber-800">{detailModalApp.category}</p>
                </div>
                <div>
                  <span className="text-[10px] font-bold text-slate-400 uppercase">Blood & DOB</span>
                  <p className="text-xs font-bold text-slate-800">
                    {detailModalApp.bloodGroup} â€¢ {detailModalApp.dob}
                  </p>
                </div>
                <div>
                  <span className="text-[10px] font-bold text-slate-400 uppercase">Status</span>
                  <p className="text-xs font-bold text-forest">{detailModalApp.status}</p>
                </div>
              </div>

              <div>
                <h4 className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-2">
                  Guardian & Contacts
                </h4>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs bg-white border border-slate-200/80 rounded-xl p-4">
                  <div className="flex items-center gap-2">
                    <Users className="w-4 h-4 text-slate-400" />
                    <span>
                      <strong>Father:</strong> {detailModalApp.parentName}
                      {detailModalApp.motherName ? ` · Mother: ${detailModalApp.motherName}` : ''}
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    <Phone className="w-4 h-4 text-slate-400" />
                    <span>
                      <strong>Phone:</strong> {detailModalApp.phone}
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    <Mail className="w-4 h-4 text-slate-400" />
                    <span>
                      <strong>Email:</strong> {detailModalApp.email}
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    <MapPin className="w-4 h-4 text-slate-400" />
                    <span>
                      <strong>State:</strong> {detailModalApp.state}
                    </span>
                  </div>
                  <div className="col-span-full pt-1 text-slate-600">
                    <strong>Address:</strong> {detailModalApp.address}
                  </div>
                  {Array.isArray(detailModalApp.guardians) && detailModalApp.guardians.length > 0 && (
                    <div className="col-span-full pt-2 border-t border-slate-100 space-y-1.5">
                      <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                        Relations & Contacts ({detailModalApp.guardians.length})
                      </p>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                        {detailModalApp.guardians.map((g, i) => (
                          <div key={`${g.relation}-${i}`} className="rounded-lg bg-slate-50 px-3 py-2 border border-slate-100">
                            <p className="font-semibold text-slate-800">
                              {g.relation}{g.name ? `: ${g.name}` : ''}
                            </p>
                            <p className="text-[11px] text-slate-500">
                              {g.mobile || 'No phone'}{g.occupation ? ` · ${g.occupation}` : ''}
                            </p>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              </div>

              {detailModalApp.status !== 'Approved' && (
                <div className="rounded-2xl border border-emerald-200 bg-emerald-50/50 p-4 space-y-3">
                  <p className="text-[11px] font-bold uppercase tracking-wider text-emerald-900">
                    Academic Class &amp; Section Placement (Required for Approval)
                  </p>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-[11px] font-semibold text-slate-700 mb-1">Academic Class</label>
                      <select
                        value={detailModalApp.classId || ''}
                        onChange={(e) => {
                          const nextClassId = e.target.value
                          const clsObj = getAcademicClassesForBranch(detailModalApp.branchId).find(
                            (c) => String(c.id) === String(nextClassId),
                          )
                          setDetailModalApp((prev) => ({
                            ...prev,
                            classId: nextClassId,
                            classApplied: clsObj?.name || '',
                            sectionId: '',
                            section: '',
                          }))
                        }}
                        className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white text-xs font-medium text-slate-800"
                      >
                        <option value="">-- Select Class --</option>
                        {getAcademicClassesForBranch(detailModalApp.branchId).map((c) => (
                          <option key={c.id} value={c.id}>{c.name}</option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="block text-[11px] font-semibold text-slate-700 mb-1">Academic Section</label>
                      <select
                        value={detailModalApp.sectionId || ''}
                        disabled={!detailModalApp.classId}
                        onChange={(e) => {
                          const nextSecId = e.target.value
                          if (nextSecId === 'auto') {
                            setDetailModalApp((prev) => ({
                              ...prev,
                              sectionId: 'auto',
                              section: 'auto',
                            }))
                            return
                          }
                          const secObj = getAcademicSectionsForClass(detailModalApp.branchId, detailModalApp.classId).find(
                            (s) => String(s.id) === String(nextSecId),
                          )
                          setDetailModalApp((prev) => ({
                            ...prev,
                            sectionId: nextSecId,
                            section: secObj?.name || '',
                          }))
                        }}
                        className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white text-xs font-medium text-slate-800 disabled:bg-slate-50"
                      >
                        <option value="">
                          {!detailModalApp.classId ? 'Select a class first' : '-- Select Section --'}
                        </option>
                        {detailModalApp.classId && (
                          <option value="auto">Automatic Assign (Repeating Order: A → B → C)</option>
                        )}
                        {getAcademicSectionsForClass(detailModalApp.branchId, detailModalApp.classId).map((s) => (
                          <option key={s.id} value={s.id}>
                            {s.name} ({s.available}/{s.capacity} seats)
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>
                </div>
              )}

              <div className="flex items-center justify-between pt-4 border-t border-slate-100">
                <span className="text-xs text-slate-500">
                  Admission Date: {detailModalApp.admissionDate}
                </span>

                <div className="flex items-center gap-2">
                  {detailModalApp.status !== 'Approved' && (
                    <button
                      disabled={busyAdmissionIds.has(detailModalApp.id)}
                      onClick={() =>
                        handleUpdateStatus(detailModalApp.id, 'Approved', {
                          classId: detailModalApp.classId || '',
                          classApplied: detailModalApp.classApplied || '',
                          sectionId: detailModalApp.sectionId || '',
                          section: detailModalApp.sectionId === 'auto' ? '' : (detailModalApp.section || ''),
                          autoAssignSection: detailModalApp.sectionId === 'auto' || (!detailModalApp.sectionId && !detailModalApp.section),
                        })
                      }
                      className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold shadow-sm transition-all disabled:cursor-wait disabled:opacity-50"
                    >
                      Approve Admission
                    </button>
                  )}
                  {detailModalApp.status !== 'Rejected' && detailModalApp.status !== 'Approved' && (
                    <button
                      disabled={busyAdmissionIds.has(detailModalApp.id)}
                      onClick={() => handleUpdateStatus(detailModalApp.id, 'Rejected')}
                      className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold shadow-sm transition-all disabled:cursor-wait disabled:opacity-50"
                    >
                      Reject Application
                    </button>
                  )}
                  <button
                    onClick={() => setDetailModalApp(null)}
                    className="px-4 py-2 rounded-xl border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition-all"
                  >
                    Close
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
