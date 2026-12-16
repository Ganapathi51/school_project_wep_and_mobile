import { useEffect, useMemo, useState } from 'react'
import { useOutletContext } from 'react-router-dom'
import {
  AlertTriangle,
  CheckCircle2,
  CheckSquare,
  Clock,
  Download,
  Edit2,
  Lock,
  Plus,
  Power,
  Trash2,
} from 'lucide-react'
import { cn, parseJsonResponse } from '../../lib/utils'
import { downloadTableCsv } from '../../lib/tableExport'
import { bootstrapSettings } from '../../data/settingsStore'
import {
  ConfirmDialog,
  EmptyState,
  Field,
  Modal,
  PageHeader,
  Panel,
  SearchBox,
  SummaryCard,
  ToastHost,
  inputClass,
  selectClass,
  useToast,
} from './academic/AcademicUI'

const DUTY_TYPES = [
  'Morning Assembly',
  'Gate Duty',
  'Bus Escort Duty',
  'Exam Invigilation',
  'Lab & Library Supervision',
  'Parent Helpdesk',
  'Administrative Task',
  'Discipline & Campus Patrol',
  'General Duty',
]

const PRIORITIES = ['Low', 'Medium', 'High', 'Urgent']
const STATUSES = ['Pending', 'In Progress', 'Completed']

const priorityStyles = {
  Urgent: 'bg-rose-50 text-rose-700 border-rose-200',
  High: 'bg-amber-50 text-amber-800 border-amber-200',
  Medium: 'bg-blue-50 text-blue-700 border-blue-200',
  Low: 'bg-slate-100 text-slate-600 border-slate-200',
}

const statusStyles = {
  Completed: 'bg-success-bg text-success-dark border-success/30',
  'In Progress': 'bg-blue-50 text-blue-700 border-blue-200',
  Pending: 'bg-warning-bg text-warning-dark border-warning/30',
}

const todayISO = () => new Date().toISOString().slice(0, 10)

const emptyForm = (branchId) => ({
  branchId: branchId && branchId !== 'all' ? String(branchId) : '1',
  employeeId: '',
  title: '',
  dutyType: 'General Duty',
  priority: 'Medium',
  dueDate: todayISO(),
  timeSlot: '',
  description: '',
  status: 'Pending',
  remarks: '',
})

export function AdminStaffDuties() {
  const outletCtx = useOutletContext() || {}
  const globalBranch = outletCtx.selectedBranch || 'all'
  const currentUser = outletCtx.currentUser || null
  const isSuperAdmin = currentUser?.role === 'super_admin'

  const { toast, notify, clearToast } = useToast()

  const [loading, setLoading] = useState(true)
  const [enabled, setEnabled] = useState(true)
  const [canManage, setCanManage] = useState(false)
  const [canToggleFeature, setCanToggleFeature] = useState(false)
  const [duties, setDuties] = useState([])
  const [employees, setEmployees] = useState([])
  const [branches, setBranches] = useState([])

  const [search, setSearch] = useState('')
  const [branchFilter, setBranchFilter] = useState(globalBranch)
  const [statusFilter, setStatusFilter] = useState('All')
  const [priorityFilter, setPriorityFilter] = useState('All')
  const [typeFilter, setTypeFilter] = useState('All')

  const [modalOpen, setModalOpen] = useState(false)
  const [editing, setEditing] = useState(null)
  const [form, setForm] = useState(() => emptyForm(globalBranch))
  const [saving, setSaving] = useState(false)
  const [togglingFeature, setTogglingFeature] = useState(false)
  const [deleting, setDeleting] = useState(null)

  useEffect(() => {
    setBranchFilter(globalBranch)
  }, [globalBranch])

  const loadDuties = async () => {
    setLoading(true)
    try {
      const qs = branchFilter && branchFilter !== 'all' ? `?branchId=${encodeURIComponent(branchFilter)}` : ''
      const response = await fetch(`/api/staff-duties/bootstrap${qs}`, { credentials: 'include' })
      const data = await parseJsonResponse(response, 'Failed to load staff duties.')
      if (!response.ok) throw new Error(data?.message || 'Failed to load staff duties.')
      setEnabled(data.enabled !== false)
      setCanManage(Boolean(data.canManage))
      setCanToggleFeature(Boolean(data.canToggleFeature))
      setDuties(Array.isArray(data.duties) ? data.duties : [])
      setEmployees(Array.isArray(data.employees) ? data.employees : [])
      setBranches(Array.isArray(data.branches) ? data.branches : [])
    } catch (err) {
      notify(err?.message || 'Unable to load staff duties.', 'error')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadDuties()
  }, [branchFilter])

  const handleToggleFeature = async (nextEnabled) => {
    if (!canToggleFeature || togglingFeature) return
    setTogglingFeature(true)
    try {
      const response = await fetch('/api/staff-duties/feature', {
        method: 'PUT',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ enabled: nextEnabled }),
      })
      const data = await parseJsonResponse(response, 'Unable to update feature status.')
      if (!response.ok) throw new Error(data?.message || 'Unable to update feature status.')
      setEnabled(Boolean(data.enabled))
      notify(data.enabled ? 'Staff Duties feature enabled by Super Admin.' : 'Staff Duties feature disabled by Super Admin.')
      bootstrapSettings(true).catch(() => {})
      await loadDuties()
    } catch (err) {
      notify(err?.message || 'Unable to toggle Staff Duties.', 'error')
    } finally {
      setTogglingFeature(false)
    }
  }

  const branchEmployees = useMemo(() => {
    if (!form.branchId || form.branchId === 'all') return employees
    return employees.filter((e) => String(e.branchId) === String(form.branchId))
  }, [employees, form.branchId])

  const filteredDuties = useMemo(() => {
    const q = search.trim().toLowerCase()
    return duties.filter((d) => {
      if (statusFilter !== 'All' && d.status !== statusFilter) return false
      if (priorityFilter !== 'All' && d.priority !== priorityFilter) return false
      if (typeFilter !== 'All' && d.dutyType !== typeFilter) return false
      if (q) {
        const hay = `${d.title} ${d.employeeName} ${d.dutyType} ${d.description} ${d.assignedBy}`.toLowerCase()
        if (!hay.includes(q)) return false
      }
      return true
    })
  }, [duties, search, statusFilter, priorityFilter, typeFilter])

  const summary = useMemo(
    () => ({
      total: duties.length,
      pending: duties.filter((d) => d.status === 'Pending').length,
      inProgress: duties.filter((d) => d.status === 'In Progress').length,
      completed: duties.filter((d) => d.status === 'Completed').length,
    }),
    [duties],
  )

  const openAdd = () => {
    setEditing(null)
    setForm(emptyForm(branchFilter))
    setModalOpen(true)
  }

  const openEdit = (duty) => {
    setEditing(duty)
    setForm({
      branchId: duty.branchId || '1',
      employeeId: duty.employeeId || '',
      title: duty.title || '',
      dutyType: duty.dutyType || 'General Duty',
      priority: duty.priority || 'Medium',
      dueDate: duty.dueDate || todayISO(),
      timeSlot: duty.timeSlot || '',
      description: duty.description || '',
      status: duty.status || 'Pending',
      remarks: duty.remarks || '',
    })
    setModalOpen(true)
  }

  const saveDuty = async (e) => {
    e.preventDefault()
    if (!form.title.trim()) {
      notify('Duty title is required.', 'error')
      return
    }
    if (!form.employeeId) {
      notify('Select a staff member to assign this duty.', 'error')
      return
    }
    setSaving(true)
    try {
      const url = editing ? `/api/staff-duties/${encodeURIComponent(editing.id)}` : '/api/staff-duties'
      const method = editing ? 'PUT' : 'POST'
      const response = await fetch(url, {
        method,
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(form),
      })
      const data = await parseJsonResponse(response, 'Failed to save staff duty.')
      if (!response.ok) throw new Error(data?.message || 'Failed to save staff duty.')
      setModalOpen(false)
      notify(editing ? 'Staff duty updated.' : 'Staff duty assigned successfully.')
      await loadDuties()
    } catch (err) {
      notify(err?.message || 'Unable to save staff duty.', 'error')
    } finally {
      setSaving(false)
    }
  }

  const quickCycleStatus = async (duty) => {
    const nextStatus =
      duty.status === 'Pending'
        ? 'In Progress'
        : (duty.status === 'In Progress' ? 'Completed' : 'Pending')
    try {
      const response = await fetch(`/api/staff-duties/${encodeURIComponent(duty.id)}`, {
        method: 'PUT',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: nextStatus }),
      })
      const data = await parseJsonResponse(response, 'Failed to update status.')
      if (!response.ok) throw new Error(data?.message || 'Failed to update status.')
      setDuties((prev) => prev.map((d) => (d.id === duty.id ? data.duty : d)))
      notify(`Duty marked as ${nextStatus}`)
    } catch (err) {
      notify(err?.message || 'Unable to update status.', 'error')
    }
  }

  const confirmDelete = async () => {
    if (!deleting) return
    try {
      const response = await fetch(`/api/staff-duties/${encodeURIComponent(deleting.id)}`, {
        method: 'DELETE',
        credentials: 'include',
      })
      if (!response.ok && response.status !== 204) {
        const data = await parseJsonResponse(response, 'Failed to delete duty.')
        throw new Error(data?.message || 'Failed to delete duty.')
      }
      setDuties((prev) => prev.filter((d) => d.id !== deleting.id))
      setDeleting(null)
      notify('Staff duty deleted.')
    } catch (err) {
      notify(err?.message || 'Unable to delete staff duty.', 'error')
    }
  }

  const exportCsv = () => {
    try {
      const head = ['ID', 'Duty Title', 'Staff Member', 'Duty Type', 'Priority', 'Due Date', 'Time Slot', 'Status', 'Assigned By']
      const rows = filteredDuties.map((d) => [
        d.id,
        d.title,
        d.employeeName,
        d.dutyType,
        d.priority,
        d.dueDate || '-',
        d.timeSlot || '-',
        d.status,
        d.assignedBy || '-',
      ])
      downloadTableCsv('staff-duties.csv', [head, ...rows])
      notify('Staff duties CSV exported.')
    } catch (err) {
      notify(err?.message || 'Export failed.', 'error')
    }
  }

  return (
    <div className="space-y-5">
      <ToastHost toast={toast} onClose={clearToast} />

      <PageHeader
        icon={CheckSquare}
        title="Staff Duties & Task Assignment"
        subtitle="Manually assign campus duties or tasks to staff and track completion."
      >
        {canToggleFeature && (
          <button
            type="button"
            disabled={togglingFeature}
            onClick={() => handleToggleFeature(!enabled)}
            className={cn(
              'inline-flex items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-bold transition-colors',
              enabled
                ? 'border-emerald-200 bg-emerald-50 text-emerald-800 hover:bg-emerald-100'
                : 'border-rose-200 bg-rose-50 text-rose-700 hover:bg-rose-100',
            )}
          >
            <Power className="h-3.5 w-3.5" />
            <span>{enabled ? 'Feature Enabled (Click to Disable)' : 'Feature Disabled (Click to Enable)'}</span>
          </button>
        )}
        {enabled && (
          <button
            type="button"
            onClick={exportCsv}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
          >
            <Download className="h-3.5 w-3.5" /> CSV
          </button>
        )}
        {canManage && enabled && (
          <button
            type="button"
            onClick={openAdd}
            className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-800 px-4 py-2 text-xs font-bold text-white hover:bg-emerald-900"
          >
            <Plus className="h-4 w-4" /> Assign Duty
          </button>
        )}
      </PageHeader>

      {!enabled ? (
        <Panel className="p-8 text-center">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-rose-50 text-rose-600 mb-3">
            <Lock className="h-6 w-6" />
          </div>
          <h3 className="text-base font-bold text-slate-900">Staff Duties Feature is Disabled</h3>
          <p className="mt-1 text-xs text-slate-500 max-w-md mx-auto">
            The Super Admin controls whether manual Staff Duties &amp; Tasks are enabled for this institution.
          </p>
          {isSuperAdmin && (
            <button
              type="button"
              disabled={togglingFeature}
              onClick={() => handleToggleFeature(true)}
              className="mt-4 inline-flex items-center gap-2 rounded-xl bg-emerald-800 px-4 py-2 text-xs font-bold text-white hover:bg-emerald-900"
            >
              <Power className="h-4 w-4" /> Enable Staff Duties Now
            </button>
          )}
        </Panel>
      ) : (
        <>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <SummaryCard label="Total Assigned Duties" value={summary.total} tone="emerald" icon={CheckSquare} />
            <SummaryCard label="Pending" value={summary.pending} tone="gold" icon={Clock} />
            <SummaryCard label="In Progress" value={summary.inProgress} tone="blue" icon={AlertTriangle} />
            <SummaryCard label="Completed" value={summary.completed} tone="slate" icon={CheckCircle2} />
          </div>

          <Panel className="p-4">
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
              <SearchBox value={search} onChange={setSearch} placeholder="Search duty, staff, notes..." />
              {branches.length > 0 && (
                <select value={branchFilter} onChange={(e) => setBranchFilter(e.target.value)} className={selectClass}>
                  <option value="all">All Branches</option>
                  {branches.filter((b) => b.id !== 'all').map((b) => (
                    <option key={b.id} value={b.id}>{b.name}</option>
                  ))}
                </select>
              )}
              <select value={typeFilter} onChange={(e) => setTypeFilter(e.target.value)} className={selectClass}>
                <option value="All">All Duty Types</option>
                {DUTY_TYPES.map((t) => <option key={t} value={t}>{t}</option>)}
              </select>
              <select value={priorityFilter} onChange={(e) => setPriorityFilter(e.target.value)} className={selectClass}>
                <option value="All">All Priorities</option>
                {PRIORITIES.map((p) => <option key={p} value={p}>{p}</option>)}
              </select>
              <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} className={selectClass}>
                <option value="All">All Statuses</option>
                {STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
              </select>
            </div>
          </Panel>

          <Panel className="overflow-hidden">
            {loading ? (
              <div className="p-8 text-center text-xs text-slate-500">Loading staff duties...</div>
            ) : filteredDuties.length === 0 ? (
              <EmptyState
                icon={CheckSquare}
                title="No Staff Duties Found"
                description={canManage ? 'Click "+ Assign Duty" to manually assign a duty or task to a staff member.' : 'No duties are currently assigned to you.'}
              />
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs min-w-[960px]">
                  <thead className="bg-slate-50 text-slate-600 border-b border-slate-200">
                    <tr>
                      <th className="p-3">Duty / Task</th>
                      <th className="p-3">Staff Member</th>
                      <th className="p-3">Type</th>
                      <th className="p-3">Priority</th>
                      <th className="p-3">Due Date / Time</th>
                      <th className="p-3">Assigned By</th>
                      <th className="p-3">Status</th>
                      <th className="p-3 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {filteredDuties.map((duty) => (
                      <tr key={duty.id} className="hover:bg-slate-50/70">
                        <td className="p-3 max-w-[260px]">
                          <div className="font-semibold text-slate-900">{duty.title}</div>
                          {duty.description && <div className="text-[11px] text-slate-500 line-clamp-1">{duty.description}</div>}
                        </td>
                        <td className="p-3 font-medium text-slate-800">{duty.employeeName || '-'}</td>
                        <td className="p-3 text-slate-600">{duty.dutyType}</td>
                        <td className="p-3">
                          <span className={cn('inline-flex rounded-full border px-2 py-0.5 text-[10px] font-bold', priorityStyles[duty.priority] || priorityStyles.Medium)}>
                            {duty.priority}
                          </span>
                        </td>
                        <td className="p-3 whitespace-nowrap text-slate-600">
                          {duty.dueDate || '-'}{duty.timeSlot ? ` • ${duty.timeSlot}` : ''}
                        </td>
                        <td className="p-3 text-slate-600">{duty.assignedBy || '-'}</td>
                        <td className="p-3">
                          <button
                            type="button"
                            onClick={() => quickCycleStatus(duty)}
                            className={cn('inline-flex rounded-full border px-2.5 py-0.5 text-[10px] font-bold cursor-pointer', statusStyles[duty.status] || statusStyles.Pending)}
                            title="Click to update status"
                          >
                            {duty.status}
                          </button>
                        </td>
                        <td className="p-3 text-right">
                          <div className="flex items-center justify-end gap-1">
                            {canManage && (
                              <>
                                <button onClick={() => openEdit(duty)} className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 hover:text-blue-700" title="Edit">
                                  <Edit2 className="h-4 w-4" />
                                </button>
                                <button onClick={() => setDeleting(duty)} className="p-1.5 rounded-lg text-slate-500 hover:bg-rose-50 hover:text-rose-600" title="Delete">
                                  <Trash2 className="h-4 w-4" />
                                </button>
                              </>
                            )}
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </Panel>
        </>
      )}

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? 'Edit Staff Duty' : 'Assign Staff Duty / Task'}
        icon={CheckSquare}
        size="lg"
      >
        <form onSubmit={saveDuty} className="space-y-4 text-xs">
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="Branch *">
              <select
                value={form.branchId}
                onChange={(e) => setForm((f) => ({ ...f, branchId: e.target.value, employeeId: '' }))}
                className={selectClass}
              >
                {branches.filter((b) => b.id !== 'all').map((b) => (
                  <option key={b.id} value={b.id}>{b.name}</option>
                ))}
              </select>
            </Field>
            <Field label="Assign To Staff Member *">
              <select
                value={form.employeeId}
                onChange={(e) => setForm((f) => ({ ...f, employeeId: e.target.value }))}
                className={selectClass}
              >
                <option value="">Select staff member</option>
                <option value="ALL">All Branch Staff</option>
                {branchEmployees.map((emp) => (
                  <option key={emp.id} value={emp.id}>
                    {emp.name} ({emp.role})
                  </option>
                ))}
              </select>
            </Field>
            <Field label="Duty / Task Title *">
              <input
                value={form.title}
                onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))}
                className={inputClass}
                placeholder="e.g. Morning Gate Supervision"
              />
            </Field>
            <Field label="Duty Type">
              <select value={form.dutyType} onChange={(e) => setForm((f) => ({ ...f, dutyType: e.target.value }))} className={selectClass}>
                {DUTY_TYPES.map((t) => <option key={t} value={t}>{t}</option>)}
              </select>
            </Field>
            <Field label="Priority">
              <select value={form.priority} onChange={(e) => setForm((f) => ({ ...f, priority: e.target.value }))} className={selectClass}>
                {PRIORITIES.map((p) => <option key={p} value={p}>{p}</option>)}
              </select>
            </Field>
            <Field label="Due Date">
              <input type="date" value={form.dueDate} onChange={(e) => setForm((f) => ({ ...f, dueDate: e.target.value }))} className={inputClass} />
            </Field>
            <Field label="Time Slot">
              <input value={form.timeSlot} onChange={(e) => setForm((f) => ({ ...f, timeSlot: e.target.value }))} className={inputClass} placeholder="e.g. 08:00 AM - 09:00 AM" />
            </Field>
            <Field label="Status">
              <select value={form.status} onChange={(e) => setForm((f) => ({ ...f, status: e.target.value }))} className={selectClass}>
                {STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
              </select>
            </Field>
          </div>
          <Field label="Instructions / Task Notes">
            <textarea
              rows={3}
              value={form.description}
              onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
              className={inputClass}
              placeholder="Enter detailed instructions for this duty..."
            />
          </Field>
          <div className="flex justify-end gap-2 border-t border-slate-100 pt-3">
            <button type="button" onClick={() => setModalOpen(false)} className="rounded-xl border border-slate-200 px-4 py-2 font-semibold text-slate-700">
              Cancel
            </button>
            <button disabled={saving} type="submit" className="rounded-xl bg-emerald-800 px-4 py-2 font-bold text-white hover:bg-emerald-900 disabled:opacity-60">
              {saving ? 'Saving...' : (editing ? 'Update Duty' : 'Assign Duty')}
            </button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(deleting)}
        onClose={() => setDeleting(null)}
        onConfirm={confirmDelete}
        title="Delete Staff Duty"
        message={deleting ? `Remove "${deleting.title}" assigned to ${deleting.employeeName}?` : ''}
        confirmLabel="Delete"
      />
    </div>
  )
}
