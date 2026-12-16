import { useCallback, useEffect, useMemo, useState } from 'react'
import { useOutletContext } from 'react-router-dom'
import {
  AlertTriangle,
  Building2,
  CheckCircle2,
  ClipboardCheck,
  Loader2,
  Plus,
  Search,
  Trash2,
  Wrench,
  X,
} from 'lucide-react'
import { parseJsonResponse } from '../../lib/utils'

const PRIORITY_BADGES = {
  Low: 'border-slate-200 bg-slate-100 text-slate-700',
  Medium: 'border-amber-200 bg-amber-50 text-amber-800',
  High: 'border-orange-200 bg-orange-50 text-orange-800',
  Urgent: 'border-rose-200 bg-rose-50 text-rose-800',
}

const STATUS_BADGES = {
  Reported: 'border-amber-200 bg-amber-50 text-amber-800',
  Approved: 'border-sky-200 bg-sky-50 text-sky-800',
  'In Progress': 'border-indigo-200 bg-indigo-50 text-indigo-800',
  Completed: 'border-emerald-200 bg-emerald-50 text-emerald-800',
  Verified: 'border-emerald-300 bg-emerald-100 text-emerald-900',
  Rejected: 'border-rose-200 bg-rose-50 text-rose-700',
}

const NEXT_STAGE_OPTIONS = {
  Reported: ['Approved', 'In Progress', 'Rejected'],
  Approved: ['In Progress', 'Completed', 'Verified', 'Rejected'],
  'In Progress': ['Completed', 'Verified', 'Rejected'],
  Completed: ['Verified', 'In Progress'],
  Verified: ['Verified'],
  Rejected: ['Reported', 'Approved'],
}

export function AdminPropertyMaintenance() {
  const outletCtx = useOutletContext() || {}
  const selectedBranch = outletCtx.selectedBranch || 'all'

  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [toast, setToast] = useState(null)

  const [records, setRecords] = useState([])
  const [employees, setEmployees] = useState([])
  const [branches, setBranches] = useState([])
  const [categories, setCategories] = useState([
    'Building & Civil',
    'Electrical',
    'Plumbing & Water',
    'Furniture & Classroom',
    'IT & Lab Equipment',
    'HVAC & Fans',
    'Playground & Safety',
    'Security & Gate',
    'Other',
  ])
  const [priorities, setPriorities] = useState(['Low', 'Medium', 'High', 'Urgent'])
  const [statuses, setStatuses] = useState(['Reported', 'Approved', 'In Progress', 'Completed', 'Verified', 'Rejected'])
  const [summary, setSummary] = useState({ total: 0, reported: 0, activeRepairs: 0, completed: 0, totalSpend: 0 })
  const [permissions, setPermissions] = useState({ canReport: true, canManage: false })

  const [searchQuery, setSearchQuery] = useState('')
  const [statusFilter, setStatusFilter] = useState('All')
  const [priorityFilter, setPriorityFilter] = useState('All')

  const [createOpen, setCreateOpen] = useState(false)
  const [saving, setSaving] = useState(false)
  const [form, setForm] = useState({
    branchId: '',
    propertyName: '',
    category: 'Building & Civil',
    location: '',
    issueTitle: '',
    priority: 'Medium',
    reportedDate: new Date().toISOString().slice(0, 10),
    estimatedCost: '',
    description: '',
  })

  const [manageRecord, setManageRecord] = useState(null)
  const [manageForm, setManageForm] = useState({
    status: 'Approved',
    priority: 'Medium',
    assignedToEmployeeId: '',
    vendorName: '',
    vendorPhone: '',
    targetDate: '',
    estimatedCost: '',
    actualCost: '',
    completionNotes: '',
  })
  const [updating, setUpdating] = useState(false)

  const showToast = (message, tone = 'success') => {
    setToast({ message, tone })
    setTimeout(() => setToast(null), 3500)
  }

  const loadBootstrap = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      const res = await fetch(`/api/property-maintenance/bootstrap?branch=${encodeURIComponent(selectedBranch)}`, {
        credentials: 'same-origin',
      })
      const data = await parseJsonResponse(res, 'Could not load property maintenance records.')
      setRecords(Array.isArray(data.records) ? data.records : [])
      setEmployees(Array.isArray(data.employees) ? data.employees : [])
      setBranches(Array.isArray(data.branches) ? data.branches : [])
      if (Array.isArray(data.categories) && data.categories.length) setCategories(data.categories)
      if (Array.isArray(data.priorities) && data.priorities.length) setPriorities(data.priorities)
      if (Array.isArray(data.statuses) && data.statuses.length) setStatuses(data.statuses)
      if (data.summary) setSummary(data.summary)
      if (data.permissions) setPermissions(data.permissions)
    } catch (err) {
      setError(err?.message || 'Unable to load property maintenance data.')
    } finally {
      setLoading(false)
    }
  }, [selectedBranch])

  useEffect(() => {
    loadBootstrap()
  }, [loadBootstrap])

  const branchNameMap = useMemo(
    () => new Map(branches.map((b) => [String(b.id), b.name || b.shortName || b.code || `Branch ${b.id}`])),
    [branches],
  )

  const filteredRecords = useMemo(() => {
    const q = searchQuery.trim().toLowerCase()
    return records.filter((rec) => {
      if (statusFilter !== 'All' && rec.status !== statusFilter) return false
      if (priorityFilter !== 'All' && rec.priority !== priorityFilter) return false
      if (!q) return true
      return (
        String(rec.propertyName || '').toLowerCase().includes(q) ||
        String(rec.issueTitle || '').toLowerCase().includes(q) ||
        String(rec.location || '').toLowerCase().includes(q) ||
        String(rec.category || '').toLowerCase().includes(q) ||
        String(rec.assignedToName || '').toLowerCase().includes(q) ||
        String(rec.vendorName || '').toLowerCase().includes(q)
      )
    })
  }, [records, searchQuery, statusFilter, priorityFilter])

  const handleCreateSubmit = async (e) => {
    e.preventDefault()
    if (!form.propertyName.trim() || !form.issueTitle.trim()) {
      showToast('Property / Asset name and Issue title are required.', 'error')
      return
    }
    setSaving(true)
    try {
      const targetBranch = form.branchId || (selectedBranch !== 'all' ? selectedBranch : branches[0]?.id || '1')
      const res = await fetch('/api/property-maintenance', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'same-origin',
        body: JSON.stringify({
          branchId: targetBranch,
          propertyName: form.propertyName.trim(),
          category: form.category,
          location: form.location.trim(),
          issueTitle: form.issueTitle.trim(),
          priority: form.priority,
          reportedDate: form.reportedDate,
          estimatedCost: Number(form.estimatedCost || 0),
          description: form.description.trim(),
        }),
      })
      await parseJsonResponse(res, 'Failed to submit maintenance request.')
      setCreateOpen(false)
      setForm({
        branchId: '',
        propertyName: '',
        category: categories[0] || 'Building & Civil',
        location: '',
        issueTitle: '',
        priority: 'Medium',
        reportedDate: new Date().toISOString().slice(0, 10),
        estimatedCost: '',
        description: '',
      })
      showToast('Maintenance issue reported for Admin review and assignment.')
      await loadBootstrap()
    } catch (err) {
      showToast(err?.message || 'Failed to save maintenance request.', 'error')
    } finally {
      setSaving(false)
    }
  }

  const openManageModal = (rec) => {
    const nextOptions = NEXT_STAGE_OPTIONS[rec.status] || [rec.status]
    setManageRecord(rec)
    setManageForm({
      status: nextOptions[0] || rec.status,
      priority: rec.priority || 'Medium',
      assignedToEmployeeId: rec.assignedToEmployeeId || '',
      vendorName: rec.vendorName || '',
      vendorPhone: rec.vendorPhone || '',
      targetDate: rec.targetDate || '',
      estimatedCost: String(rec.estimatedCost ?? 0),
      actualCost: String(rec.actualCost ?? 0),
      completionNotes: rec.completionNotes || '',
    })
  }

  const handleManageSubmit = async (e) => {
    e.preventDefault()
    if (!manageRecord) return
    setUpdating(true)
    try {
      const emp = employees.find((item) => String(item.id) === String(manageForm.assignedToEmployeeId))
      const res = await fetch(`/api/property-maintenance/${encodeURIComponent(manageRecord.id)}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'same-origin',
        body: JSON.stringify({
          status: manageForm.status,
          priority: manageForm.priority,
          assignedToEmployeeId: manageForm.assignedToEmployeeId,
          assignedToName: emp?.name || '',
          vendorName: manageForm.vendorName.trim(),
          vendorPhone: manageForm.vendorPhone.trim(),
          targetDate: manageForm.targetDate,
          estimatedCost: Number(manageForm.estimatedCost || 0),
          actualCost: Number(manageForm.actualCost || 0),
          completionNotes: manageForm.completionNotes.trim(),
        }),
      })
      await parseJsonResponse(res, 'Failed to update maintenance workflow.')
      setManageRecord(null)
      showToast(`Maintenance record updated to "${manageForm.status}".`)
      await loadBootstrap()
    } catch (err) {
      showToast(err?.message || 'Failed to update maintenance record.', 'error')
    } finally {
      setUpdating(false)
    }
  }

  const handleDelete = async (rec) => {
    if (!window.confirm(`Delete maintenance request "${rec.issueTitle}"?`)) return
    try {
      const res = await fetch(`/api/property-maintenance/${encodeURIComponent(rec.id)}`, {
        method: 'DELETE',
        credentials: 'same-origin',
      })
      if (!res.ok) {
        await parseJsonResponse(res, 'Failed to delete maintenance record.')
      }
      showToast('Maintenance record removed.')
      await loadBootstrap()
    } catch (err) {
      showToast(err?.message || 'Delete failed.', 'error')
    }
  }

  return (
    <div className="space-y-6">
      {toast && (
        <div
          className={`fixed bottom-5 right-5 z-50 flex items-center gap-2 rounded-xl px-4 py-3 text-xs font-bold text-white shadow-xl animate-modal-pop ${
            toast.tone === 'error' ? 'bg-rose-600' : 'bg-emerald-700'
          }`}
        >
          {toast.tone === 'error' ? <AlertTriangle className="h-4 w-4" /> : <CheckCircle2 className="h-4 w-4" />}
          <span>{toast.message}</span>
        </div>
      )}

      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
        <div className="flex items-center gap-3.5">
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-sky-50 text-sky-700 border border-sky-200">
            <Wrench className="h-6 w-6" />
          </div>
          <div>
            <h1 className="font-display text-xl font-bold text-slate-900">
              School Property Maintenance
            </h1>
            <p className="text-xs text-slate-500">
              Staff &amp; Admins report property repair issues (Reported &rarr; Approved &rarr; In Progress &rarr; Completed &rarr; Verified). Admin assigns staff/vendors and tracks cost &amp; completion.
            </p>
          </div>
        </div>
        {permissions.canReport && (
          <button
            type="button"
            onClick={() => setCreateOpen(true)}
            className="inline-flex items-center gap-2 rounded-xl bg-forest px-4 py-2.5 text-xs font-bold text-cream shadow-xs hover:bg-forest/90 cursor-pointer"
          >
            <Plus className="h-4 w-4" />
            Report Maintenance Issue
          </button>
        )}
      </div>

      {/* KPI Summary Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
          <p className="text-[10.5px] font-bold uppercase tracking-wider text-slate-400">Total Requests</p>
          <p className="mt-1 text-2xl font-black text-slate-900">{summary.total}</p>
        </div>
        <div className="rounded-2xl border border-amber-200 bg-amber-50/50 p-4 shadow-xs">
          <p className="text-[10.5px] font-bold uppercase tracking-wider text-amber-700">Reported (Pending)</p>
          <p className="mt-1 text-2xl font-black text-amber-900">{summary.reported}</p>
        </div>
        <div className="rounded-2xl border border-sky-200 bg-sky-50/50 p-4 shadow-xs">
          <p className="text-[10.5px] font-bold uppercase tracking-wider text-sky-700">Active Repairs</p>
          <p className="mt-1 text-2xl font-black text-sky-900">{summary.activeRepairs}</p>
        </div>
        <div className="rounded-2xl border border-emerald-200 bg-emerald-50/50 p-4 shadow-xs">
          <p className="text-[10.5px] font-bold uppercase tracking-wider text-emerald-700">Completed / Verified</p>
          <p className="mt-1 text-2xl font-black text-emerald-900">{summary.completed}</p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4 shadow-xs">
          <p className="text-[10.5px] font-bold uppercase tracking-wider text-slate-500">Maintenance Spend</p>
          <p className="mt-1 text-xl font-black font-mono text-slate-900">
            ₹{Number(summary.totalSpend || 0).toLocaleString('en-IN')}
          </p>
        </div>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap items-center gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
        <div className="relative flex-1 min-w-[220px]">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search property, room, issue, vendor, or assignee..."
            className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2 pl-9 pr-3 text-xs text-slate-800 focus:border-forest focus:bg-white focus:outline-none"
          />
        </div>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-700"
        >
          <option value="All">All Statuses</option>
          {statuses.map((st) => (
            <option key={st} value={st}>{st}</option>
          ))}
        </select>
        <select
          value={priorityFilter}
          onChange={(e) => setPriorityFilter(e.target.value)}
          className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-700"
        >
          <option value="All">All Priorities</option>
          {priorities.map((pr) => (
            <option key={pr} value={pr}>{pr}</option>
          ))}
        </select>
      </div>

      {/* Table */}
      <div className="rounded-2xl border border-slate-200 bg-white shadow-xs overflow-hidden">
        {loading ? (
          <div className="flex items-center justify-center gap-2 py-16 text-xs font-semibold text-slate-500">
            <Loader2 className="h-5 w-5 animate-spin text-emerald-700" />
            <span>Loading property maintenance register...</span>
          </div>
        ) : error ? (
          <div className="p-8 text-center text-xs font-semibold text-rose-600">{error}</div>
        ) : filteredRecords.length === 0 ? (
          <div className="p-12 text-center space-y-2">
            <Building2 className="mx-auto h-8 w-8 text-slate-300" />
            <p className="text-sm font-bold text-slate-700">No property maintenance records found</p>
            <p className="text-xs text-slate-400">Use &quot;Report Maintenance Issue&quot; to log repairs or inspections.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-slate-100 bg-slate-50 text-[10.5px] font-bold uppercase tracking-wider text-slate-500">
                <tr>
                  <th className="py-3 px-4">Property / Asset &amp; Location</th>
                  <th className="py-3 px-4">Issue Details</th>
                  <th className="py-3 px-4">Priority</th>
                  <th className="py-3 px-4">Assigned / Vendor</th>
                  <th className="py-3 px-4">Cost (Est / Actual)</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredRecords.map((rec) => (
                  <tr key={rec.id} className="hover:bg-slate-50/70">
                    <td className="py-3 px-4">
                      <p className="font-bold text-slate-900">{rec.propertyName}</p>
                      <p className="text-[10.5px] text-slate-500">
                        {rec.category}{rec.location ? ` • ${rec.location}` : ''}
                      </p>
                      <p className="text-[10px] text-slate-400">
                        {branchNameMap.get(String(rec.branchId)) || `Branch ${rec.branchId}`}
                      </p>
                    </td>
                    <td className="py-3 px-4 max-w-[260px]">
                      <p className="font-bold text-slate-900">{rec.issueTitle}</p>
                      <p className="text-[10.5px] text-slate-500">
                        Reported {rec.reportedDate} by {rec.reportedByName}
                      </p>
                      {rec.description && (
                        <p className="mt-0.5 text-[11px] text-slate-500 line-clamp-2">{rec.description}</p>
                      )}
                    </td>
                    <td className="py-3 px-4">
                      <span className={`inline-block rounded-full border px-2.5 py-0.5 text-[10px] font-bold ${PRIORITY_BADGES[rec.priority] || PRIORITY_BADGES.Medium}`}>
                        {rec.priority}
                      </span>
                    </td>
                    <td className="py-3 px-4">
                      {rec.assignedToName || rec.vendorName ? (
                        <div>
                          {rec.assignedToName && <p className="font-semibold text-slate-800">{rec.assignedToName}</p>}
                          {rec.vendorName && (
                            <p className="text-[10.5px] text-slate-500">
                              Vendor: {rec.vendorName}{rec.vendorPhone ? ` (${rec.vendorPhone})` : ''}
                            </p>
                          )}
                          {rec.targetDate && <p className="text-[10px] text-slate-400">Target: {rec.targetDate}</p>}
                        </div>
                      ) : (
                        <span className="text-slate-400">Unassigned</span>
                      )}
                    </td>
                    <td className="py-3 px-4 font-mono">
                      <p className="font-bold text-slate-900">
                        ₹{Number(rec.actualCost || 0).toLocaleString('en-IN')}
                      </p>
                      <p className="text-[10px] text-slate-400">
                        Est: ₹{Number(rec.estimatedCost || 0).toLocaleString('en-IN')}
                      </p>
                    </td>
                    <td className="py-3 px-4">
                      <span className={`inline-block rounded-full border px-2.5 py-0.5 text-[10px] font-bold ${STATUS_BADGES[rec.status] || STATUS_BADGES.Reported}`}>
                        {rec.status}
                      </span>
                      {rec.approvedByName && (
                        <p className="mt-0.5 text-[10px] text-slate-400">By {rec.approvedByName}</p>
                      )}
                    </td>
                    <td className="py-3 px-4 text-right">
                      <div className="inline-flex items-center gap-1.5">
                        {permissions.canManage && rec.status !== 'Verified' && (
                          <button
                            type="button"
                            onClick={() => openManageModal(rec)}
                            className="inline-flex items-center gap-1 rounded-lg border border-sky-200 bg-sky-50 px-2.5 py-1 text-[10.5px] font-bold text-sky-800 hover:bg-sky-100 cursor-pointer"
                          >
                            <ClipboardCheck className="h-3.5 w-3.5" /> Manage
                          </button>
                        )}
                        {rec.status !== 'Completed' && rec.status !== 'Verified' && (permissions.canManage || rec.status === 'Reported') && (
                          <button
                            type="button"
                            onClick={() => handleDelete(rec)}
                            title="Delete Request"
                            className="rounded-lg border border-slate-200 p-1.5 text-slate-500 hover:bg-rose-50 hover:text-rose-600 cursor-pointer"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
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

      {/* CREATE MAINTENANCE MODAL */}
      {createOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4 animate-fade-overlay">
          <form
            onSubmit={handleCreateSubmit}
            className="w-full max-w-xl max-h-[90vh] flex flex-col rounded-3xl border border-slate-200 bg-white shadow-2xl overflow-hidden animate-modal-pop"
          >
            <div className="flex items-center justify-between border-b border-slate-100 px-6 py-4">
              <div>
                <h2 className="font-display text-lg font-bold text-slate-900">Report Property Maintenance</h2>
                <p className="text-xs text-slate-500">Starts as &quot;Reported&quot; until Admin approves &amp; assigns repair.</p>
              </div>
              <button
                type="button"
                onClick={() => setCreateOpen(false)}
                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-6 space-y-4 text-xs">
              {branches.length > 1 && selectedBranch === 'all' && (
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Campus Branch</label>
                  <select
                    value={form.branchId}
                    onChange={(e) => setForm((p) => ({ ...p, branchId: e.target.value }))}
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-900"
                  >
                    {branches.map((b) => (
                      <option key={b.id} value={b.id}>{b.name || b.shortName || b.code}</option>
                    ))}
                  </select>
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Property / Asset Name *</label>
                  <input
                    required
                    type="text"
                    value={form.propertyName}
                    onChange={(e) => setForm((p) => ({ ...p, propertyName: e.target.value }))}
                    placeholder="e.g., Smart Board / Classroom Desk / Water Pump"
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-900"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Location / Room</label>
                  <input
                    type="text"
                    value={form.location}
                    onChange={(e) => setForm((p) => ({ ...p, location: e.target.value }))}
                    placeholder="e.g., Block A - Room 102 / Ground Floor"
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-900"
                  />
                </div>
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">Issue Title *</label>
                <input
                  required
                  type="text"
                  value={form.issueTitle}
                  onChange={(e) => setForm((p) => ({ ...p, issueTitle: e.target.value }))}
                  placeholder="e.g., Ceiling fan wiring sparking / Broken bench frame"
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-900"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Category</label>
                  <select
                    value={form.category}
                    onChange={(e) => setForm((p) => ({ ...p, category: e.target.value }))}
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-900"
                  >
                    {categories.map((cat) => (
                      <option key={cat} value={cat}>{cat}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Priority</label>
                  <select
                    value={form.priority}
                    onChange={(e) => setForm((p) => ({ ...p, priority: e.target.value }))}
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-900"
                  >
                    {priorities.map((pr) => (
                      <option key={pr} value={pr}>{pr}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Est. Cost (₹)</label>
                  <input
                    type="number"
                    min="0"
                    step="0.01"
                    value={form.estimatedCost}
                    onChange={(e) => setForm((p) => ({ ...p, estimatedCost: e.target.value }))}
                    placeholder="0"
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 font-mono text-xs text-slate-900"
                  />
                </div>
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">Description</label>
                <textarea
                  rows={3}
                  value={form.description}
                  onChange={(e) => setForm((p) => ({ ...p, description: e.target.value }))}
                  placeholder="Describe the damage, inspection notes, or urgency..."
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-900"
                />
              </div>
            </div>

            <div className="flex items-center justify-end gap-2.5 border-t border-slate-100 bg-slate-50/70 px-6 py-3.5">
              <button
                type="button"
                onClick={() => setCreateOpen(false)}
                className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-600 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving}
                className="inline-flex items-center gap-1.5 rounded-xl bg-forest px-5 py-2 text-xs font-bold text-cream hover:bg-forest/90 disabled:opacity-60 cursor-pointer"
              >
                {saving && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                Submit Report
              </button>
            </div>
          </form>
        </div>
      )}

      {/* ADMIN WORKFLOW MODAL */}
      {manageRecord && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4 animate-fade-overlay">
          <form
            onSubmit={handleManageSubmit}
            className="w-full max-w-xl max-h-[90vh] flex flex-col rounded-3xl border border-slate-200 bg-white shadow-2xl overflow-hidden animate-modal-pop"
          >
            <div className="flex items-center justify-between border-b border-slate-100 px-6 py-4">
              <div>
                <h2 className="font-display text-lg font-bold text-slate-900">Manage Maintenance Workflow</h2>
                <p className="text-xs text-slate-500">
                  {manageRecord.propertyName} • Current Status: {manageRecord.status}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setManageRecord(null)}
                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-6 space-y-4 text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Next Stage / Status</label>
                  <select
                    value={manageForm.status}
                    onChange={(e) => setManageForm((p) => ({ ...p, status: e.target.value }))}
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-900"
                  >
                    {(NEXT_STAGE_OPTIONS[manageRecord.status] || [manageRecord.status]).map((st) => (
                      <option key={st} value={st}>{st}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Priority</label>
                  <select
                    value={manageForm.priority}
                    onChange={(e) => setManageForm((p) => ({ ...p, priority: e.target.value }))}
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-900"
                  >
                    {priorities.map((pr) => (
                      <option key={pr} value={pr}>{pr}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Assign Staff / Technician</label>
                  <select
                    value={manageForm.assignedToEmployeeId}
                    onChange={(e) => setManageForm((p) => ({ ...p, assignedToEmployeeId: e.target.value }))}
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-900"
                  >
                    <option value="">Unassigned / External Vendor</option>
                    {employees.map((emp) => (
                      <option key={emp.id} value={emp.id}>
                        {emp.name}{emp.designation ? ` (${emp.designation})` : ''}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Target Completion Date</label>
                  <input
                    type="date"
                    value={manageForm.targetDate}
                    onChange={(e) => setManageForm((p) => ({ ...p, targetDate: e.target.value }))}
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-900"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Vendor / Contractor Name</label>
                  <input
                    type="text"
                    value={manageForm.vendorName}
                    onChange={(e) => setManageForm((p) => ({ ...p, vendorName: e.target.value }))}
                    placeholder="Optional external vendor"
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-900"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Vendor Contact</label>
                  <input
                    type="text"
                    value={manageForm.vendorPhone}
                    onChange={(e) => setManageForm((p) => ({ ...p, vendorPhone: e.target.value }))}
                    placeholder="Phone number"
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-900"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Estimated Cost (₹)</label>
                  <input
                    type="number"
                    min="0"
                    step="0.01"
                    value={manageForm.estimatedCost}
                    onChange={(e) => setManageForm((p) => ({ ...p, estimatedCost: e.target.value }))}
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 font-mono text-xs text-slate-900"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Actual Cost (₹)</label>
                  <input
                    type="number"
                    min="0"
                    step="0.01"
                    value={manageForm.actualCost}
                    onChange={(e) => setManageForm((p) => ({ ...p, actualCost: e.target.value }))}
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 font-mono text-xs text-slate-900"
                  />
                </div>
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">Completion / Verification Notes</label>
                <textarea
                  rows={2}
                  value={manageForm.completionNotes}
                  onChange={(e) => setManageForm((p) => ({ ...p, completionNotes: e.target.value }))}
                  placeholder="Work done, spare parts used, or verification remarks..."
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-900"
                />
              </div>
            </div>

            <div className="flex items-center justify-end gap-2.5 border-t border-slate-100 bg-slate-50/70 px-6 py-3.5">
              <button
                type="button"
                onClick={() => setManageRecord(null)}
                className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-600 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={updating}
                className="inline-flex items-center gap-1.5 rounded-xl bg-forest px-5 py-2 text-xs font-bold text-cream hover:bg-forest/90 disabled:opacity-60 cursor-pointer"
              >
                {updating && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                Save Workflow Update
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  )
}

export default AdminPropertyMaintenance
