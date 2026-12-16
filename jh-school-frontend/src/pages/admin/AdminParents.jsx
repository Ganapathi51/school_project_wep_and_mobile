import { useEffect, useMemo, useState } from 'react'
import { useOutletContext, useSearchParams } from 'react-router-dom'
import {
  ArrowUpDown,
  Bell,
  Building2,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Download,
  Edit2,
  Eye,
  Mail,
  MapPin,
  Phone,
  Plus,
  RotateCcw,
  Search,
  ShieldCheck,
  Trash2,
  Users,
  X,
} from 'lucide-react'
import { adminBranches } from '../../data/adminData'
import { directoryClasses } from '../../data/studentDirectoryData'
import { cn, isValidMobile10Digits, parseJsonResponse, sanitizeMobile10Digits } from '../../lib/utils'
import { StudentDetailsModal } from '../../components/StudentDetailsModal'

const PAGE_SIZE = 8

const EMPTY_FORM = {
  name: '',
  relation: 'Father',
  studentName: '',
  studentAdmissionNo: '',
  studentClass: 'Standard I-A',
  phone: '',
  email: '',
  occupation: '',
  address: '',
  branchId: '',
  portalAccess: true,
  smsAlerts: true,
}

export function AdminParents() {
  const [searchParams, setSearchParams] = useSearchParams()
  const outletCtx = useOutletContext() || {}
  const branchesList = outletCtx.branchesList || adminBranches
  const selectedBranch = outletCtx.selectedBranch || 'all'
  const setSelectedBranch = outletCtx.setSelectedBranch || (() => {})
  const realBranches = useMemo(
    () => branchesList.filter((b) => String(b.id) !== 'all'),
    [branchesList],
  )
  const defaultBranchId = useMemo(() => {
    if (selectedBranch !== 'all' && realBranches.some((b) => String(b.id) === String(selectedBranch))) {
      return String(selectedBranch)
    }
    return String(realBranches[0]?.id || '')
  }, [selectedBranch, realBranches])
  const currentBranch =
    outletCtx.currentBranch ||
    branchesList.find((b) => b.id === selectedBranch) ||
    branchesList[0]

  const [parents, setParents] = useState([])
  const [trashedParents, setTrashedParents] = useState([])
  const [loading, setLoading] = useState(true)
  const [errorMsg, setErrorMsg] = useState('')
  const [toast, setToast] = useState(null)

  const [currentTab, setCurrentTab] = useState('active')
  const [searchTerm, setSearchTerm] = useState('')
  const [portalFilter, setPortalFilter] = useState('All')
  const [classFilter, setClassFilter] = useState('All')
  const [sortConfig, setSortConfig] = useState({ key: 'id', dir: 'asc' })
  const [page, setPage] = useState(1)

  const [showAddModal, setShowAddModal] = useState(false)
  const [editingParent, setEditingParent] = useState(null)
  const [viewingParent, setViewingParent] = useState(null)
  const [viewingStudentKey, setViewingStudentKey] = useState(null)
  const [deletingParent, setDeletingParent] = useState(null)
  const [formData, setFormData] = useState(EMPTY_FORM)

  const showToast = (message, tone = 'success') => {
    setToast({ message, tone })
    setTimeout(() => setToast(null), 3200)
  }

  useEffect(() => {
    let active = true
    setLoading(true)
    fetch(`/api/parents?branch=${encodeURIComponent(selectedBranch)}`, { credentials: 'same-origin' })
      .then(async (response) => {
        const data = await parseJsonResponse(response, 'Could not load parents directory from the server.')
        if (!response.ok) throw new Error(data.message || 'Could not load parents directory.')
        return data
      })
      .then(({ parents: records = [] }) => {
        if (!active) return
        setParents(records.filter((r) => !r.trashed))
        setTrashedParents(records.filter((r) => r.trashed))
        setErrorMsg('')
      })
      .catch((error) => {
        if (active) setErrorMsg(error.message)
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => { active = false }
  }, [selectedBranch])

  useEffect(() => {
    setPage(1)
  }, [searchTerm, portalFilter, classFilter, currentTab, selectedBranch])

  const closeAddModal = () => {
    setShowAddModal(false)
    if (searchParams.get('action')) {
      const newParams = new URLSearchParams(searchParams)
      newParams.delete('action')
      setSearchParams(newParams, { replace: true })
    }
  }

  useEffect(() => {
    if (searchParams.get('action') === 'add') {
      setFormData({
        ...EMPTY_FORM,
        branchId: defaultBranchId,
      })
      setShowAddModal(true)
    }
  }, [searchParams, defaultBranchId])

  const handleAdd = async (e) => {
    e.preventDefault()
    if (!isValidMobile10Digits(formData.phone)) {
      setErrorMsg('Contact Phone must be a valid 10-digit mobile number.')
      return
    }
    const targetBranchId =
      formData.branchId && String(formData.branchId) !== 'all'
        ? String(formData.branchId)
        : defaultBranchId
    const branchObj = realBranches.find((b) => String(b.id) === targetBranchId)
    if (!branchObj) {
      setErrorMsg('Select a school branch before saving.')
      return
    }
    const newParent = {
      ...formData,
      id: `PAR-${Date.now().toString(36).toUpperCase()}`,
      branchId: targetBranchId,
      branchCode: branchObj?.code || 'JH-MAIN',
      trashed: false,
    }
    try {
      const response = await fetch('/api/parents', {
        method: 'POST',
        credentials: 'same-origin',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(newParent),
      })
      const result = await parseJsonResponse(response, 'Could not save parent record.')
      if (!response.ok) throw new Error(result.message || 'Could not save parent record.')
      setParents((prev) => [result.parent, ...prev])
      setErrorMsg('')
      closeAddModal()
      setFormData(EMPTY_FORM)
      showToast(`Added ${result.parent.name} to Parents Directory.`)
    } catch (error) {
      setErrorMsg(error.message)
    }
  }

  const handleEdit = async (e) => {
    e.preventDefault()
    if (!editingParent) return
    if (!isValidMobile10Digits(formData.phone)) {
      setErrorMsg('Contact Phone must be a valid 10-digit mobile number.')
      return
    }
    const targetBranchId =
      formData.branchId && String(formData.branchId) !== 'all'
        ? String(formData.branchId)
        : editingParent.branchId && String(editingParent.branchId) !== 'all'
          ? String(editingParent.branchId)
          : defaultBranchId
    const branchObj = realBranches.find((b) => String(b.id) === targetBranchId)
    const updatedRecord = {
      ...editingParent,
      ...formData,
      branchId: targetBranchId,
      branchCode: branchObj?.code || branchObj?.shortName || editingParent.branchCode || targetBranchId,
    }
    try {
      const response = await fetch(`/api/parents/${encodeURIComponent(editingParent.id)}`, {
        method: 'PUT',
        credentials: 'same-origin',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(updatedRecord),
      })
      const result = await parseJsonResponse(response, 'Could not update parent record.')
      if (!response.ok) throw new Error(result.message || 'Could not update parent record.')
      setParents((prev) => prev.map((p) => (p.id === editingParent.id ? result.parent : p)))
      if (viewingParent?.id === editingParent.id) setViewingParent(result.parent)
      setErrorMsg('')
      setEditingParent(null)
      showToast(`Updated ${result.parent.name}.`)
    } catch (error) {
      setErrorMsg(error.message)
    }
  }

  const togglePortalAccess = async (parent) => {
    const updated = { ...parent, portalAccess: !parent.portalAccess }
    try {
      const response = await fetch(`/api/parents/${encodeURIComponent(parent.id)}`, {
        method: 'PUT',
        credentials: 'same-origin',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(updated),
      })
      const result = await parseJsonResponse(response, 'Could not update portal access.')
      if (!response.ok) throw new Error(result.message || 'Could not update portal access.')
      setParents((prev) => prev.map((p) => (p.id === parent.id ? result.parent : p)))
      if (viewingParent?.id === parent.id) setViewingParent(result.parent)
      showToast(
        `${result.parent.name}: Portal access ${result.parent.portalAccess ? 'enabled' : 'disabled'}.`,
      )
    } catch (error) {
      showToast(error.message, 'error')
    }
  }

  const confirmDelete = async () => {
    if (!deletingParent) return
    const trashedRecord = { ...deletingParent, trashed: true }
    try {
      const response = await fetch(`/api/parents/${encodeURIComponent(deletingParent.id)}`, {
        method: 'PUT',
        credentials: 'same-origin',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(trashedRecord),
      })
      const result = await parseJsonResponse(response, 'Could not move parent to trash.')
      if (!response.ok) throw new Error(result.message || 'Could not move parent to trash.')
      setParents((prev) => prev.filter((p) => p.id !== deletingParent.id))
      setTrashedParents((prev) => [result.parent, ...prev])
      setDeletingParent(null)
      showToast(`Moved ${result.parent.name} to Trash.`)
    } catch (error) {
      showToast(error.message, 'error')
    }
  }

  const restoreParent = async (p) => {
    const restoredRecord = { ...p, trashed: false }
    try {
      const response = await fetch(`/api/parents/${encodeURIComponent(p.id)}`, {
        method: 'PUT',
        credentials: 'same-origin',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(restoredRecord),
      })
      const result = await parseJsonResponse(response, 'Could not restore parent.')
      if (!response.ok) throw new Error(result.message || 'Could not restore parent.')
      setTrashedParents((prev) => prev.filter((x) => x.id !== p.id))
      setParents((prev) => [result.parent, ...prev])
      showToast(`Restored ${result.parent.name}.`)
    } catch (error) {
      showToast(error.message, 'error')
    }
  }

  const permanentDelete = async (p) => {
    try {
      const response = await fetch(`/api/parents/${encodeURIComponent(p.id)}`, {
        method: 'DELETE',
        credentials: 'same-origin',
      })
      if (!response.ok) {
        const result = await parseJsonResponse(response, 'Could not delete parent.')
        throw new Error(result.message || 'Could not delete parent.')
      }
      setTrashedParents((prev) => prev.filter((x) => x.id !== p.id))
      showToast(`Permanently deleted ${p.name}.`)
    } catch (error) {
      showToast(error.message, 'error')
    }
  }

  const toggleSort = (key) => {
    setSortConfig((prev) =>
      prev.key === key
        ? { key, dir: prev.dir === 'asc' ? 'desc' : 'asc' }
        : { key, dir: 'asc' },
    )
  }

  const filtered = useMemo(() => {
    const listToDisplay = currentTab === 'active' ? parents : trashedParents
    const query = searchTerm.trim().toLowerCase()
    const matching = listToDisplay.filter((p) => {
      const matchesSearch =
        !query ||
        String(p.name || '').toLowerCase().includes(query) ||
        String(p.id || '').toLowerCase().includes(query) ||
        String(p.studentName || '').toLowerCase().includes(query) ||
        String(p.phone || '').toLowerCase().includes(query) ||
        String(p.email || '').toLowerCase().includes(query) ||
        String(p.occupation || '').toLowerCase().includes(query)
      const matchesPortal =
        portalFilter === 'All' ||
        (portalFilter === 'Enabled' && p.portalAccess !== false) ||
        (portalFilter === 'Disabled' && p.portalAccess === false)
      const matchesClass =
        classFilter === 'All' ||
        String(p.studentClass || '').toLowerCase().includes(classFilter.toLowerCase())
      return matchesSearch && matchesPortal && matchesClass
    })

    return [...matching].sort((a, b) => {
      const mul = sortConfig.dir === 'asc' ? 1 : -1
      return String(a[sortConfig.key] || '').localeCompare(String(b[sortConfig.key] || '')) * mul
    })
  }, [currentTab, parents, trashedParents, searchTerm, portalFilter, classFilter, sortConfig])

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE))
  const currentPage = Math.min(page, totalPages)
  const startIndex = (currentPage - 1) * PAGE_SIZE
  const pageRows = filtered.slice(startIndex, startIndex + PAGE_SIZE)

  const summary = useMemo(() => {
    const portalEnabled = parents.filter((p) => p.portalAccess !== false).length
    const smsEnabled = parents.filter((p) => p.smsAlerts !== false).length
    return {
      registeredTotal: parents.length,
      directoryCount: parents.length,
      portalEnabled,
      smsEnabled,
      trashed: trashedParents.length,
    }
  }, [parents, trashedParents, currentBranch])

  const exportCsv = () => {
    const headers = ['Parent ID', 'Guardian Name', 'Relation', 'Child Name', 'Class', 'Phone', 'Email', 'Occupation', 'Branch', 'Portal Access']
    const rows = filtered.map((p) => [
      p.id,
      p.name,
      p.relation || 'Father',
      p.studentName,
      p.studentClass,
      p.phone,
      p.email || '',
      p.occupation || '',
      p.branchCode || 'JH-MAIN',
      p.portalAccess !== false ? 'Enabled' : 'Disabled',
    ])
    const csv = [headers, ...rows]
      .map((row) => row.map((cell) => `"${String(cell ?? '').replace(/"/g, '""')}"`).join(','))
      .join('\n')
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = `jh-parents-directory-${currentBranch.code.toLowerCase()}.csv`
    link.click()
    URL.revokeObjectURL(url)
    showToast(`Exported ${filtered.length} parent records to CSV.`)
  }

  return (
    <div className="space-y-5 pb-10 font-sans">
      {toast && (
        <div
          role="status"
          className={cn(
            'fixed bottom-5 right-5 z-50 flex items-center gap-2 rounded-xl px-4 py-2.5 text-xs font-semibold text-white shadow-xl animate-modal-pop',
            toast.tone === 'error' ? 'bg-rose-600' : 'bg-[#0F3A78]',
          )}
        >
          <CheckCircle2 className="h-4 w-4 text-sky-300" />
          <span>{toast.message}</span>
        </div>
      )}

      {/* Header */}
      <div className="rounded-2xl border border-slate-200/80 bg-white p-4 sm:p-5 shadow-xs">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex items-center gap-3.5">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-blue-50 text-[#1765B5]">
              <Users className="h-5 w-5" />
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-lg sm:text-xl font-bold tracking-tight text-slate-900">
                  Parents Directory
                </h1>
                <span className="rounded-md bg-sky-50 px-2 py-0.5 text-[10.5px] font-semibold text-sky-700 ring-1 ring-sky-200/80">
                  {summary.registeredTotal} Registered
                </span>
                <span className="rounded-md bg-slate-100 px-2 py-0.5 text-[10.5px] font-mono font-semibold text-slate-600">
                  {currentBranch.code}
                </span>
              </div>
              <p className="mt-0.5 text-xs text-slate-500">
                Guardian communication channels, portal access controls, and emergency contacts &middot; {currentBranch.name}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="flex items-center gap-1 overflow-x-auto rounded-xl bg-slate-100/90 p-1 ring-1 ring-slate-200/70 scrollbar-none">
              {branchesList.map((b) => (
                <button
                  key={b.id}
                  type="button"
                  onClick={() => setSelectedBranch(b.id)}
                  className={cn(
                    'shrink-0 rounded-lg px-2.5 py-1 text-xs font-semibold transition-all cursor-pointer',
                    selectedBranch === b.id
                      ? 'bg-white text-[#0F3A78] shadow-2xs ring-1 ring-slate-200/80'
                      : 'text-slate-600 hover:text-slate-900',
                  )}
                >
                  {b.shortName || b.code}
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={exportCsv}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition-colors cursor-pointer"
            >
              <Download className="h-3.5 w-3.5 text-[#1765B5]" />
              <span>Export CSV</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setErrorMsg('')
                setFormData({
                  ...EMPTY_FORM,
                  branchId: defaultBranchId,
                })
                setShowAddModal(true)
              }}
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#0F3A78] px-4 py-2 text-xs font-semibold text-white shadow-xs hover:bg-[#1765B5] transition-colors cursor-pointer"
            >
              <Plus className="h-4 w-4" />
              <span>Add Parent</span>
            </button>
          </div>
        </div>
      </div>

      {/* Summary KPIs */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-xs flex items-center justify-between">
          <div>
            <p className="text-xs font-semibold text-slate-500">Directory Profiles</p>
            <p className="mt-1 text-2xl font-bold text-slate-900">{summary.directoryCount}</p>
            <p className="mt-0.5 text-[11px] text-slate-400">Stored in MySQL</p>
          </div>
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-50 text-[#1765B5]">
            <Users className="h-5 w-5" />
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-xs flex items-center justify-between">
          <div>
            <p className="text-xs font-semibold text-slate-500">Portal Access Active</p>
            <p className="mt-1 text-2xl font-bold text-[#1765B5]">{summary.portalEnabled}</p>
            <p className="mt-0.5 text-[11px] text-slate-400">Parent login enabled</p>
          </div>
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-sky-50 text-sky-600">
            <ShieldCheck className="h-5 w-5" />
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-xs flex items-center justify-between">
          <div>
            <p className="text-xs font-semibold text-slate-500">SMS Alerts Ready</p>
            <p className="mt-1 text-2xl font-bold text-emerald-700">{summary.smsEnabled}</p>
            <p className="mt-0.5 text-[11px] text-slate-400">Verified guardian phones</p>
          </div>
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600">
            <Bell className="h-5 w-5" />
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-xs flex items-center justify-between">
          <div>
            <p className="text-xs font-semibold text-slate-500">Trash / Archived</p>
            <p className="mt-1 text-2xl font-bold text-slate-800">{summary.trashed}</p>
            <p className="mt-0.5 text-[11px] text-slate-400">Recoverable records</p>
          </div>
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-slate-100 text-slate-500">
            <Trash2 className="h-5 w-5" />
          </div>
        </div>
      </div>

      {errorMsg && (
        <div role="alert" className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-2.5 text-xs font-semibold text-rose-700">
          {errorMsg}
        </div>
      )}

      {/* Unified Table Card */}
      <div className="rounded-2xl border border-slate-200/80 bg-white shadow-xs overflow-hidden">
        {/* Toolbar */}
        <div className="flex flex-col gap-3 border-b border-slate-100 p-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex flex-wrap items-center gap-2.5 flex-1">
            <div className="relative w-full sm:max-w-xs">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="search"
                placeholder="Search parent, child, phone, email..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full rounded-xl border border-slate-200 bg-slate-50/70 py-2 pl-9 pr-3 text-xs text-slate-900 placeholder:text-slate-400 focus:border-[#1765B5] focus:bg-white focus:outline-none"
              />
            </div>

            <select
              value={classFilter}
              onChange={(e) => setClassFilter(e.target.value)}
              aria-label="Filter by class"
              className="rounded-xl border border-slate-200 bg-slate-50/70 px-3 py-2 text-xs font-medium text-slate-700 focus:border-[#1765B5] focus:bg-white focus:outline-none"
            >
              <option value="All">All Classes</option>
              {directoryClasses.map((cls) => (
                <option key={cls} value={cls}>{cls}</option>
              ))}
            </select>

            <select
              value={portalFilter}
              onChange={(e) => setPortalFilter(e.target.value)}
              aria-label="Filter by portal access"
              className="rounded-xl border border-slate-200 bg-slate-50/70 px-3 py-2 text-xs font-medium text-slate-700 focus:border-[#1765B5] focus:bg-white focus:outline-none"
            >
              <option value="All">All Portal Status</option>
              <option value="Enabled">Portal Enabled</option>
              <option value="Disabled">Portal Disabled</option>
            </select>

            {(searchTerm || classFilter !== 'All' || portalFilter !== 'All') && (
              <button
                type="button"
                onClick={() => {
                  setSearchTerm('')
                  setClassFilter('All')
                  setPortalFilter('All')
                }}
                className="inline-flex items-center gap-1 rounded-xl border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-50 cursor-pointer"
              >
                <RotateCcw className="h-3.5 w-3.5" /> Reset
              </button>
            )}
          </div>

          <div className="inline-flex rounded-xl border border-slate-200 bg-slate-50 p-1 self-start lg:self-auto">
            <button
              type="button"
              onClick={() => setCurrentTab('active')}
              className={cn(
                'rounded-lg px-3 py-1.5 text-xs font-semibold transition-all cursor-pointer',
                currentTab === 'active'
                  ? 'bg-[#0F3A78] text-white shadow-2xs'
                  : 'text-slate-600 hover:text-slate-900',
              )}
            >
              Active ({parents.length})
            </button>
            <button
              type="button"
              onClick={() => setCurrentTab('trash')}
              className={cn(
                'flex items-center gap-1 rounded-lg px-3 py-1.5 text-xs font-semibold transition-all cursor-pointer',
                currentTab === 'trash'
                  ? 'bg-rose-600 text-white shadow-2xs'
                  : 'text-slate-600 hover:text-rose-600',
              )}
            >
              <Trash2 className="h-3.5 w-3.5" />
              Trash ({trashedParents.length})
            </button>
          </div>
        </div>

        {/* Table */}
        <div className="overflow-x-auto scrollbar-thin">
          <table className="w-full min-w-[980px] text-left text-xs">
            <thead className="border-b border-slate-200/90 bg-slate-50/90 text-[11px] font-bold uppercase tracking-wider text-slate-500">
              <tr>
                <th className="py-3 px-4">
                  <button
                    type="button"
                    onClick={() => toggleSort('id')}
                    className="inline-flex items-center gap-1 font-bold uppercase tracking-wider text-slate-500 hover:text-[#0F3A78] cursor-pointer"
                  >
                    <span>Parent ID</span>
                    <ArrowUpDown className="h-3 w-3" />
                  </button>
                </th>
                <th className="py-3 px-4">
                  <button
                    type="button"
                    onClick={() => toggleSort('name')}
                    className="inline-flex items-center gap-1 font-bold uppercase tracking-wider text-slate-500 hover:text-[#0F3A78] cursor-pointer"
                  >
                    <span>Guardian</span>
                    <ArrowUpDown className="h-3 w-3" />
                  </button>
                </th>
                <th className="py-3 px-4">Child (Student)</th>
                <th className="py-3 px-4">Contact</th>
                <th className="py-3 px-4">Occupation</th>
                <th className="py-3 px-4 text-center">Portal Access</th>
                <th className="py-3 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-slate-700">
              {loading ? (
                <tr>
                  <td colSpan={7} className="py-12 text-center text-xs text-slate-400">
                    Loading parents directory from MySQL...
                  </td>
                </tr>
              ) : pageRows.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-12 text-center">
                    <Users className="mx-auto h-8 w-8 text-slate-300" />
                    <p className="mt-2 text-sm font-semibold text-slate-700">No parent records found</p>
                    <p className="mt-0.5 text-xs text-slate-400">Try adjusting your search or filters.</p>
                  </td>
                </tr>
              ) : (
                pageRows.map((p) => {
                  const portalOn = p.portalAccess !== false
                  return (
                    <tr key={p.id} className="hover:bg-slate-50/90 transition-colors">
                      <td className="py-3 px-4">
                        <span className="font-mono text-[11px] font-bold text-[#0F3A78]">{p.id}</span>
                        <p className="text-[10.5px] text-slate-400">{p.relation || 'Father'}</p>
                      </td>
                      <td className="py-3 px-4">
                        <p className="font-semibold text-slate-900">{p.name}</p>
                        {p.email && (
                          <p className="text-[11px] text-slate-400 truncate max-w-[190px]">{p.email}</p>
                        )}
                      </td>
                      <td className="py-3 px-4">
                        {p.studentId || p.studentAdmissionNo ? (
                          <button
                            type="button"
                            onClick={() => setViewingStudentKey(p.studentId || p.studentAdmissionNo)}
                            className="font-medium text-[#1765B5] hover:underline text-left cursor-pointer"
                            title="Open Student Details Popup"
                          >
                            {p.studentName}
                          </button>
                        ) : (
                          <p className="font-medium text-slate-800">{p.studentName}</p>
                        )}
                        <div className="mt-0.5 flex items-center gap-1.5">
                          <span className="rounded bg-slate-100 px-1.5 py-0.5 text-[10.5px] font-semibold text-slate-600">
                            {p.studentClass}
                          </span>
                          <span className="rounded bg-sky-50 px-1.5 py-0.5 text-[10px] font-mono font-semibold text-sky-700">
                            {p.branchCode || 'JH-MAIN'}
                          </span>
                        </div>
                      </td>
                      <td className="py-3 px-4">
                        <a
                          href={`tel:${String(p.phone || '').replace(/\s+/g, '')}`}
                          className="inline-flex items-center gap-1 font-mono text-xs font-semibold text-[#1765B5] hover:underline"
                        >
                          <Phone className="h-3 w-3" />
                          <span>{p.phone}</span>
                        </a>
                      </td>
                      <td className="py-3 px-4 text-slate-600">{p.occupation || '—'}</td>
                      <td className="py-3 px-4 text-center">
                        <button
                          type="button"
                          onClick={() => togglePortalAccess(p)}
                          disabled={currentTab !== 'active'}
                          className={cn(
                            'inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-semibold transition-colors cursor-pointer disabled:opacity-60',
                            portalOn
                              ? 'bg-sky-50 text-[#1765B5] ring-1 ring-sky-200 hover:bg-sky-100'
                              : 'bg-slate-100 text-slate-500 ring-1 ring-slate-200 hover:bg-slate-200',
                          )}
                        >
                          <span className={cn('h-1.5 w-1.5 rounded-full', portalOn ? 'bg-[#1765B5]' : 'bg-slate-400')} />
                          {portalOn ? 'Enabled' : 'Disabled'}
                        </button>
                      </td>
                      <td className="py-3 px-4 text-right">
                        {currentTab === 'active' ? (
                          <div className="flex items-center justify-end gap-1.5">
                            <button
                              type="button"
                              onClick={() => setViewingParent(p)}
                              className="p-1.5 rounded-lg border border-slate-200 bg-white text-slate-600 hover:text-[#1765B5] hover:bg-slate-50 cursor-pointer"
                              title="View Parent Profile"
                            >
                              <Eye className="h-3.5 w-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                setErrorMsg('')
                                setEditingParent(p)
                                setFormData({
                                  ...EMPTY_FORM,
                                  ...p,
                                })
                              }}
                              className="p-1.5 rounded-lg border border-sky-200 bg-sky-50 text-sky-700 hover:bg-sky-100 cursor-pointer"
                              title="Edit Parent"
                            >
                              <Edit2 className="h-3.5 w-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => setDeletingParent(p)}
                              className="p-1.5 rounded-lg border border-rose-200 bg-rose-50 text-rose-600 hover:bg-rose-100 cursor-pointer"
                              title="Move to Trash"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        ) : (
                          <div className="flex items-center justify-end gap-1.5">
                            <button
                              type="button"
                              onClick={() => restoreParent(p)}
                              className="inline-flex items-center gap-1 rounded-lg border border-sky-200 bg-sky-50 px-2.5 py-1 text-[11px] font-semibold text-[#0F3A78] hover:bg-sky-100 cursor-pointer"
                            >
                              <RotateCcw className="h-3 w-3" /> Restore
                            </button>
                            <button
                              type="button"
                              onClick={() => permanentDelete(p)}
                              className="inline-flex items-center gap-1 rounded-lg border border-rose-200 bg-rose-50 px-2.5 py-1 text-[11px] font-semibold text-rose-700 hover:bg-rose-100 cursor-pointer"
                            >
                              <Trash2 className="h-3 w-3" /> Delete
                            </button>
                          </div>
                        )}
                      </td>
                    </tr>
                  )
                })
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination Footer */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-t border-slate-100 bg-slate-50/60 px-4 py-3 text-xs text-slate-500">
          <span>
            Showing <strong className="text-slate-800">{filtered.length === 0 ? 0 : startIndex + 1}</strong>–
            <strong className="text-slate-800">{Math.min(startIndex + PAGE_SIZE, filtered.length)}</strong> of{' '}
            <strong className="text-slate-800">{filtered.length}</strong> records
          </span>
          {totalPages > 1 && (
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                disabled={currentPage <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                className="rounded-lg border border-slate-200 bg-white p-1.5 text-slate-600 hover:bg-slate-50 disabled:opacity-40 cursor-pointer"
              >
                <ChevronLeft className="h-3.5 w-3.5" />
              </button>
              <span className="px-2 font-semibold text-slate-700">
                Page {currentPage} / {totalPages}
              </span>
              <button
                type="button"
                disabled={currentPage >= totalPages}
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                className="rounded-lg border border-slate-200 bg-white p-1.5 text-slate-600 hover:bg-slate-50 disabled:opacity-40 cursor-pointer"
              >
                <ChevronRight className="h-3.5 w-3.5" />
              </button>
            </div>
          )}
        </div>
      </div>

      {/* ADD / EDIT PARENT MODAL */}
      {(showAddModal || editingParent) && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-xs p-4 animate-fade-overlay">
          <div className="w-full max-w-lg max-h-[92vh] overflow-y-auto rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl space-y-4 animate-modal-pop">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="text-base font-bold text-slate-900">
                {editingParent ? `Edit Parent: ${editingParent.name}` : 'Add New Parent'}
              </h3>
              <button
                type="button"
                onClick={() => (editingParent ? setEditingParent(null) : closeAddModal())}
                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <form onSubmit={editingParent ? handleEdit : handleAdd} className="space-y-3 text-xs">
              {errorMsg && (
                <div role="alert" className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-semibold text-rose-700">
                  {errorMsg}
                </div>
              )}
              <div>
                <label className="block text-slate-700 font-semibold mb-1">Campus / Branch *</label>
                <select
                  required
                  value={formData.branchId || defaultBranchId}
                  onChange={(e) => setFormData({ ...formData, branchId: e.target.value })}
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 p-2.5 text-slate-900 focus:border-[#1765B5] focus:bg-white focus:outline-none"
                >
                  {realBranches.map((branch) => (
                    <option key={branch.id} value={branch.id}>
                      {branch.name} ({branch.code})
                    </option>
                  ))}
                </select>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="sm:col-span-2">
                  <label className="block text-slate-700 font-semibold mb-1">Parent / Guardian Name *</label>
                  <input
                    type="text"
                    required
                    value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    placeholder="e.g. Ibrahim Ali"
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 p-2.5 text-slate-900 focus:border-[#1765B5] focus:bg-white focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-slate-700 font-semibold mb-1">Relation</label>
                  <select
                    value={formData.relation}
                    onChange={(e) => setFormData({ ...formData, relation: e.target.value })}
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 p-2.5 text-slate-900 focus:outline-none"
                  >
                    <option value="Father">Father</option>
                    <option value="Mother">Mother</option>
                    <option value="Guardian">Guardian</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-700 font-semibold mb-1">Student (Child Name) *</label>
                  <input
                    type="text"
                    required
                    value={formData.studentName}
                    onChange={(e) => setFormData({ ...formData, studentName: e.target.value })}
                    placeholder="e.g. Mohammed Zayan"
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 p-2.5 text-slate-900 focus:border-[#1765B5] focus:bg-white focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-slate-700 font-semibold mb-1">Class &amp; Section</label>
                  <input
                    type="text"
                    value={formData.studentClass}
                    onChange={(e) => setFormData({ ...formData, studentClass: e.target.value })}
                    placeholder="e.g. Standard I-A"
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 p-2.5 text-slate-900 focus:border-[#1765B5] focus:bg-white focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-700 font-semibold mb-1">Contact Phone * (10 digits)</label>
                  <input
                    type="tel"
                    inputMode="numeric"
                    maxLength={10}
                    pattern="[0-9]{10}"
                    title="Enter a valid 10-digit mobile number"
                    placeholder="9840123456"
                    required
                    value={formData.phone}
                    onChange={(e) => setFormData({ ...formData, phone: sanitizeMobile10Digits(e.target.value) })}
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 p-2.5 text-slate-900 font-mono focus:border-[#1765B5] focus:bg-white focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-slate-700 font-semibold mb-1">Email Address</label>
                  <input
                    type="email"
                    value={formData.email}
                    onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                    placeholder="parent@gmail.com"
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 p-2.5 text-slate-900 focus:border-[#1765B5] focus:bg-white focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-700 font-semibold mb-1">Occupation</label>
                  <input
                    type="text"
                    value={formData.occupation}
                    onChange={(e) => setFormData({ ...formData, occupation: e.target.value })}
                    placeholder="e.g. Business"
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 p-2.5 text-slate-900 focus:border-[#1765B5] focus:bg-white focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-slate-700 font-semibold mb-1">Campus Branch</label>
                  <select
                    value={formData.branchId}
                    onChange={(e) => setFormData({ ...formData, branchId: e.target.value })}
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 p-2.5 text-slate-900 focus:outline-none"
                  >
                    {branchesList
                      .filter((b) => b.id !== 'all')
                      .map((b) => (
                        <option key={b.id} value={b.id}>{b.name}</option>
                      ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-slate-700 font-semibold mb-1">Residential Address</label>
                <input
                  type="text"
                  value={formData.address}
                  onChange={(e) => setFormData({ ...formData, address: e.target.value })}
                  placeholder="Street, Town, Cuddalore Dist"
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 p-2.5 text-slate-900 focus:border-[#1765B5] focus:bg-white focus:outline-none"
                />
              </div>

              <div className="flex flex-wrap items-center gap-4 pt-1">
                <label className="inline-flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={formData.portalAccess !== false}
                    onChange={(e) => setFormData({ ...formData, portalAccess: e.target.checked })}
                    className="rounded border-slate-300 text-[#1765B5]"
                  />
                  <span className="font-semibold text-slate-700">Enable Parent Portal Access</span>
                </label>
                <label className="inline-flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={formData.smsAlerts !== false}
                    onChange={(e) => setFormData({ ...formData, smsAlerts: e.target.checked })}
                    className="rounded border-slate-300 text-[#1765B5]"
                  />
                  <span className="font-semibold text-slate-700">Enable SMS Alerts</span>
                </label>
              </div>

              <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => (editingParent ? setEditingParent(null) : closeAddModal())}
                  className="rounded-xl border border-slate-200 px-4 py-2 font-semibold text-slate-600 hover:bg-slate-50 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="rounded-xl bg-[#0F3A78] px-5 py-2 font-semibold text-white hover:bg-[#1765B5] cursor-pointer"
                >
                  {editingParent ? 'Update Parent' : 'Save Parent'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* VIEW PARENT PROFILE MODAL */}
      {viewingParent && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-xs p-4 animate-fade-overlay">
          <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl space-y-4 animate-modal-pop">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <span className="font-mono text-[11px] font-bold text-[#1765B5]">{viewingParent.id}</span>
                <h3 className="text-base font-bold text-slate-900">{viewingParent.name}</h3>
                <p className="text-xs text-slate-500">
                  {viewingParent.relation || 'Father'} of <strong>{viewingParent.studentName}</strong> ({viewingParent.studentClass})
                </p>
              </div>
              <button
                type="button"
                onClick={() => setViewingParent(null)}
                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="space-y-2.5 text-xs">
              <div className="flex items-center justify-between rounded-xl bg-slate-50 p-3">
                <span className="flex items-center gap-2 text-slate-600"><Phone className="h-3.5 w-3.5 text-[#1765B5]" /> Phone</span>
                <a href={`tel:${String(viewingParent.phone || '').replace(/\s+/g, '')}`} className="font-mono font-bold text-[#0F3A78] hover:underline">
                  {viewingParent.phone}
                </a>
              </div>
              <div className="flex items-center justify-between rounded-xl bg-slate-50 p-3">
                <span className="flex items-center gap-2 text-slate-600"><Mail className="h-3.5 w-3.5 text-[#1765B5]" /> Email</span>
                <span className="font-medium text-slate-800">{viewingParent.email || '—'}</span>
              </div>
              <div className="flex items-center justify-between rounded-xl bg-slate-50 p-3">
                <span className="flex items-center gap-2 text-slate-600"><Building2 className="h-3.5 w-3.5 text-[#1765B5]" /> Occupation</span>
                <span className="font-medium text-slate-800">{viewingParent.occupation || '—'}</span>
              </div>
              <div className="flex items-start justify-between gap-3 rounded-xl bg-slate-50 p-3">
                <span className="flex items-center gap-2 text-slate-600 shrink-0"><MapPin className="h-3.5 w-3.5 text-[#1765B5]" /> Address</span>
                <span className="font-medium text-slate-800 text-right">{viewingParent.address || '—'}</span>
              </div>
            </div>

            <div className="flex items-center justify-between border-t border-slate-100 pt-3">
              <button
                type="button"
                onClick={() => togglePortalAccess(viewingParent)}
                className={cn(
                  'rounded-xl px-3.5 py-2 text-xs font-semibold cursor-pointer',
                  viewingParent.portalAccess !== false
                    ? 'bg-sky-50 text-[#1765B5] hover:bg-sky-100'
                    : 'bg-slate-100 text-slate-700 hover:bg-slate-200',
                )}
              >
                {viewingParent.portalAccess !== false ? 'Disable Portal Access' : 'Enable Portal Access'}
              </button>
              <button
                type="button"
                onClick={() => {
                  const target = viewingParent
                  setViewingParent(null)
                  setEditingParent(target)
                  setFormData({ ...EMPTY_FORM, ...target })
                }}
                className="rounded-xl bg-[#0F3A78] px-4 py-2 text-xs font-semibold text-white hover:bg-[#1765B5] cursor-pointer"
              >
                Edit Profile
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MOVE TO TRASH CONFIRMATION */}
      {deletingParent && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-xs p-4 animate-fade-overlay">
          <div className="w-full max-w-sm rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl space-y-4 animate-modal-pop text-center">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-rose-50 text-rose-600">
              <Trash2 className="h-6 w-6" />
            </div>
            <div>
              <h3 className="text-base font-bold text-slate-900">Move Parent to Trash?</h3>
              <p className="text-xs text-slate-500 mt-1">
                Move <strong>{deletingParent.name}</strong> to the Trash bin? You can restore or permanently delete this record anytime.
              </p>
            </div>
            <div className="flex items-center justify-center gap-2.5 pt-2">
              <button
                type="button"
                onClick={() => setDeletingParent(null)}
                className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-50 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={confirmDelete}
                className="rounded-xl bg-rose-600 px-5 py-2 text-xs font-semibold text-white shadow-xs hover:bg-rose-700 cursor-pointer"
              >
                Yes, Move to Trash
              </button>
            </div>
          </div>
        </div>
      )}
      {viewingStudentKey && (
        <StudentDetailsModal
          studentId={viewingStudentKey}
          onClose={() => setViewingStudentKey(null)}
        />
      )}
    </div>
  )
}
