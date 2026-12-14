import { useMemo, useState } from 'react'
import {
  CalendarRange,
  CheckCircle2,
  Eye,
  Pencil,
  Power,
  Star,
  Trash2,
} from 'lucide-react'
import {
  ConfirmDialog,
  EmptyState,
  Field,
  Modal,
  PageHeader,
  Paginator,
  Panel,
  SearchBox,
  StatusBadge,
  SummaryCard,
  ToastHost,
  inputClass,
  selectClass,
  useToast,
} from '../academic/AcademicUI'
import { SettingsTabs, Toggle } from './SettingsUI'
import {
  addSession,
  deleteSession,
  setCurrentSession,
  toggleSessionStatus,
  updateSession,
  useSettingsStore,
} from '../../../data/settingsStore'

const PAGE_SIZE = 5

const blank = {
  name: '',
  code: '',
  startDate: '',
  endDate: '',
  description: '',
  status: 'Active',
  isCurrent: false,
}

export function SessionSettings() {
  const { sessions } = useSettingsStore()
  const toast = useToast()
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState('All')
  const [page, setPage] = useState(1)
  const [modal, setModal] = useState({ open: false, editing: null })
  const [form, setForm] = useState(blank)
  const [errors, setErrors] = useState({})
  const [view, setView] = useState(null)
  const [confirm, setConfirm] = useState(null)

  const current = sessions.find((session) => session.isCurrent)

  const filtered = useMemo(() => {
    const query = search.toLowerCase()
    return sessions.filter((session) => {
      const matchesQuery =
        !query ||
        session.name.toLowerCase().includes(query) ||
        session.code.toLowerCase().includes(query) ||
        (session.description || '').toLowerCase().includes(query)
      const matchesStatus = statusFilter === 'All' || session.status === statusFilter
      return matchesQuery && matchesStatus
    })
  }, [sessions, search, statusFilter])

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE))
  const safePage = Math.min(page, totalPages)
  const rows = filtered.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE)

  const openAdd = () => {
    setForm(blank)
    setErrors({})
    setModal({ open: true, editing: null })
  }

  const openEdit = (session) => {
    setForm({
      name: session.name,
      code: session.code,
      startDate: session.startDate,
      endDate: session.endDate,
      description: session.description || '',
      status: session.status,
      isCurrent: session.isCurrent,
    })
    setErrors({})
    setModal({ open: true, editing: session })
  }

  const validate = () => {
    const next = {}
    if (!form.name.trim()) next.name = 'Session name is required'
    if (!form.code.trim()) next.code = 'Session code is required'
    if (!form.startDate) next.startDate = 'Start date is required'
    if (!form.endDate) next.endDate = 'End date is required'
    if (form.startDate && form.endDate && form.endDate <= form.startDate) {
      next.endDate = 'End date must be after the start date'
    }
    const duplicate = sessions.some(
      (session) => session.code.toLowerCase() === form.code.trim().toLowerCase() && session.id !== modal.editing?.id,
    )
    if (form.code.trim() && duplicate) next.code = 'Session code must be unique'
    setErrors(next)
    return !Object.keys(next).length
  }

  const save = () => {
    if (!validate()) return
    const payload = {
      ...form,
      name: form.name.trim(),
      code: form.code.trim(),
      isCurrent: form.isCurrent && form.status === 'Active',
    }
    if (modal.editing) {
      updateSession(modal.editing.id, payload)
      toast.show('Academic session updated')
    } else {
      addSession(payload)
      toast.show('Academic session added')
    }
    setModal({ open: false, editing: null })
  }

  const handleDelete = () => {
    if (!confirm) return
    deleteSession(confirm.id)
    setConfirm(null)
    toast.show('Academic session deleted')
  }

  const markCurrent = (session) => {
    if (session.isCurrent) {
      toast.show('This session is already the current session', 'warning')
      return
    }
    if (session.status !== 'Active') {
      toast.show('Activate the session before marking it as current', 'error')
      return
    }
    setCurrentSession(session.id)
    toast.show(`${session.name} is now the current session`)
  }

  const toggleStatus = (session) => {
    toggleSessionStatus(session.id)
    toast.show(`${session.name} marked as ${session.status === 'Active' ? 'Inactive' : 'Active'}`)
  }

  return (
    <div className="mx-auto max-w-7xl space-y-4">
      <ToastHost toasts={toast.toasts} remove={toast.remove} />
      <PageHeader icon={CalendarRange} title="Session Settings" subtitle="Manage academic sessions and mark the current running session" onAdd={openAdd} addLabel="Add Session" />

      <SettingsTabs />

      <div className="grid gap-3 sm:grid-cols-3">
        <SummaryCard label="Total Sessions" value={sessions.length} hint="Configured academic years" tone="emerald" icon={CalendarRange} />
        <SummaryCard label="Active Sessions" value={sessions.filter((session) => session.status === 'Active').length} hint="Available for allocation" tone="blue" icon={CheckCircle2} />
        <SummaryCard label="Current Session" value={current ? current.name : 'Not set'} hint={current ? `Code ${current.code}` : 'Mark a session as current'} tone="gold" icon={Star} />
      </div>

      <Panel>
        <div className="flex flex-col gap-3 border-b border-slate-100 p-4 sm:flex-row sm:items-center sm:justify-between">
          <SearchBox value={search} onChange={(value) => { setSearch(value); setPage(1) }} placeholder="Search session name, code..." />
          <select className={selectClass} value={statusFilter} onChange={(e) => { setStatusFilter(e.target.value); setPage(1) }}>
            <option value="All">All Status</option>
            <option>Active</option>
            <option>Inactive</option>
          </select>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 text-[10px] font-bold uppercase tracking-wider text-slate-500">
              <tr>
                <th className="px-4 py-3">S.No</th>
                <th className="px-4 py-3">Session Name</th>
                <th className="px-4 py-3">Session Code</th>
                <th className="px-4 py-3">Start Date</th>
                <th className="px-4 py-3">End Date</th>
                <th className="px-4 py-3">Current Session</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {rows.length ? (
                rows.map((session, index) => (
                  <tr key={session.id} className="hover:bg-slate-50/70">
                    <td className="px-4 py-3 text-slate-500">{(safePage - 1) * PAGE_SIZE + index + 1}</td>
                    <td className="px-4 py-3 font-semibold text-slate-800">{session.name}</td>
                    <td className="px-4 py-3 font-mono text-slate-600">{session.code}</td>
                    <td className="px-4 py-3">{session.startDate}</td>
                    <td className="px-4 py-3">{session.endDate}</td>
                    <td className="px-4 py-3">
                      {session.isCurrent ? (
                        <span className="inline-flex items-center gap-1 rounded-full border border-gold-200 bg-gold-50 px-2 py-0.5 text-[10px] font-bold text-gold-700">
                          <Star className="h-3 w-3" /> Current
                        </span>
                      ) : (
                        <span className="text-slate-400">—</span>
                      )}
                    </td>
                    <td className="px-4 py-3"><StatusBadge status={session.status} /></td>
                    <td className="px-4 py-3">
                      <div className="flex items-center justify-end gap-1">
                        <button type="button" onClick={() => setView(session)} className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 hover:text-blue-700" title="View details">
                          <Eye className="h-4 w-4" />
                        </button>
                        <button type="button" onClick={() => openEdit(session)} className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 hover:text-emerald-700" title="Edit session">
                          <Pencil className="h-4 w-4" />
                        </button>
                        <button type="button" onClick={() => markCurrent(session)} className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 hover:text-gold-700" title="Set as current session">
                          <Star className="h-4 w-4" />
                        </button>
                        <button type="button" onClick={() => toggleStatus(session)} className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 hover:text-indigo-700" title="Activate / Deactivate">
                          <Power className="h-4 w-4" />
                        </button>
                        <button type="button" onClick={() => setConfirm(session)} className="rounded-lg p-1.5 text-slate-500 hover:bg-rose-50 hover:text-rose-700" title="Delete session">
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={8} className="p-6">
                    <EmptyState title="No sessions found" description="Adjust your search or add a new academic session." action={<button type="button" onClick={openAdd} className="rounded-xl bg-emerald-800 px-3.5 py-2 text-xs font-bold text-white">Add Session</button>} />
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
        <Paginator page={safePage} setPage={setPage} total={filtered.length} pageSize={PAGE_SIZE} label="sessions" />
      </Panel>

      <Modal
        open={modal.open}
        onClose={() => setModal({ open: false, editing: null })}
        title={modal.editing ? 'Edit Session' : 'Add Session'}
        subtitle="Academic sessions control admissions, fees and reports"
        icon={CalendarRange}
        size="lg"
        footer={
          <>
            <button type="button" onClick={() => setModal({ open: false, editing: null })} className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-bold text-slate-600 hover:bg-slate-50">Cancel</button>
            <button type="button" onClick={save} className="rounded-xl bg-emerald-800 px-4 py-2 text-xs font-bold text-white hover:bg-emerald-700">{modal.editing ? 'Update Session' : 'Add Session'}</button>
          </>
        }
      >
        <div className="grid gap-3 sm:grid-cols-2">
          <Field label="Session Name" required error={errors.name}>
            <input className={inputClass} value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="e.g. 2028–2029" />
          </Field>
          <Field label="Session Code" required error={errors.code}>
            <input className={inputClass} value={form.code} onChange={(e) => setForm({ ...form, code: e.target.value })} placeholder="e.g. 2028-29" />
          </Field>
          <Field label="Start Date" required error={errors.startDate}>
            <input type="date" className={inputClass} value={form.startDate} onChange={(e) => setForm({ ...form, startDate: e.target.value })} />
          </Field>
          <Field label="End Date" required error={errors.endDate}>
            <input type="date" className={inputClass} value={form.endDate} onChange={(e) => setForm({ ...form, endDate: e.target.value })} />
          </Field>
          <Field label="Status">
            <select className={selectClass} value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value })}>
              <option>Active</option>
              <option>Inactive</option>
            </select>
          </Field>
          <div className="sm:col-span-2">
            <Toggle label="Set as Current Session" description="Only one session can be marked as current at a time." checked={form.isCurrent} onChange={(value) => setForm({ ...form, isCurrent: value })} />
          </div>
          <div className="sm:col-span-2">
            <Field label="Description">
              <textarea rows={3} className={inputClass} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} placeholder="Notes about this academic session" />
            </Field>
          </div>
        </div>
      </Modal>

      <Modal
        open={Boolean(view)}
        onClose={() => setView(null)}
        title="Session Details"
        subtitle={view ? `${view.name} · ${view.code}` : ''}
        icon={CalendarRange}
        size="sm"
        footer={<button type="button" onClick={() => setView(null)} className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-bold text-slate-600 hover:bg-slate-50">Close</button>}
      >
        {view && (
          <div className="space-y-2 text-xs text-slate-600">
            <p><span className="font-bold text-slate-500">Session:</span> {view.name}</p>
            <p><span className="font-bold text-slate-500">Code:</span> {view.code}</p>
            <p><span className="font-bold text-slate-500">Duration:</span> {view.startDate} to {view.endDate}</p>
            <p><span className="font-bold text-slate-500">Status:</span> {view.status}</p>
            <p><span className="font-bold text-slate-500">Current:</span> {view.isCurrent ? 'Yes' : 'No'}</p>
            <p><span className="font-bold text-slate-500">Description:</span> {view.description || '—'}</p>
          </div>
        )}
      </Modal>

      <ConfirmDialog
        open={Boolean(confirm)}
        onClose={() => setConfirm(null)}
        onConfirm={handleDelete}
        title="Delete Academic Session"
        message={confirm ? `Delete session ${confirm.name}? This action cannot be undone.` : ''}
        confirmLabel="Delete Session"
      />
    </div>
  )
}
