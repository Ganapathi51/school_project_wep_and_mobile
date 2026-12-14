import { useEffect, useMemo, useState } from 'react'
import { Download, Edit2, Plus, RotateCcw, Tags, ToggleLeft, Trash2 } from 'lucide-react'
import { cn } from '../../../lib/utils'
import { downloadTableCsv } from '../../../lib/tableExport'
import {
  createEventType,
  deleteEventType,
  fetchEventTypes,
  updateEventType,
} from '../../../data/eventsStore'
import {
  ConfirmDialog,
  EmptyState,
  Field,
  Modal,
  PageHeader,
  Paginator,
  Panel,
  SearchBox,
  SummaryCard,
  ToastHost,
  inputClass,
  selectClass,
  useToast,
} from '../academic/AcademicUI'

const PAGE_SIZE = 8
const todayStr = () => new Date().toISOString().slice(0, 10)

export function EventType() {
  const { toast, notify, clearToast } = useToast()
  const [types, setTypes] = useState([])
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState('All')
  const [page, setPage] = useState(1)
  const [modal, setModal] = useState(null) // 'add' | 'edit'
  const [form, setForm] = useState({ name: '', description: '', status: 'Active' })
  const [editing, setEditing] = useState(null)
  const [errors, setErrors] = useState({})
  const [deleting, setDeleting] = useState(null)

  useEffect(() => {
    let active = true
    fetchEventTypes()
      .then(({ eventTypes = [] }) => {
        if (active) setTypes(eventTypes)
      })
      .catch((error) => {
        if (active) notify(error.message || 'Could not load event types.', 'error')
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => { active = false }
  }, [])

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase()
    return types.filter((t) => {
      if (statusFilter !== 'All' && t.status !== statusFilter) return false
      if (q && !`${t.name} ${t.description || ''}`.toLowerCase().includes(q)) return false
      return true
    })
  }, [types, search, statusFilter])

  const safePage = Math.min(page, Math.max(1, Math.ceil(filtered.length / PAGE_SIZE)))
  const pageRows = filtered.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE)

  const openAdd = () => { setForm({ name: '', description: '', status: 'Active' }); setEditing(null); setErrors({}); setModal('add') }
  const openEdit = (t) => { setForm({ name: t.name, description: t.description || '', status: t.status || 'Active' }); setEditing(t); setErrors({}); setModal('edit') }
  const close = () => { setModal(null); setEditing(null); setErrors({}) }

  const validate = (f) => {
    const e = {}
    if (!f.name?.trim()) e.name = 'Event Type Name is required.'
    return e
  }

  const resetModalForm = () => {
    if (modal === 'edit' && editing) {
      setForm({ name: editing.name, description: editing.description || '', status: editing.status || 'Active' })
    } else {
      setForm({ name: '', description: '', status: 'Active' })
    }
    setErrors({})
  }

  const save = async (e) => {
    e?.preventDefault?.()
    const errs = validate(form)
    setErrors(errs)
    if (Object.keys(errs).length) {
      notify('Please fix validation errors.', 'error')
      return
    }
    setSaving(true)
    try {
      if (modal === 'add') {
        const newType = {
          id: `et-${Date.now().toString(36)}`,
          name: form.name.trim(),
          description: form.description.trim(),
          status: form.status,
          createdAt: todayStr(),
        }
        const data = await createEventType(newType)
        setTypes((prev) => [data.eventType, ...prev])
        notify('Event type added successfully.')
      } else if (editing) {
        const updatedType = {
          ...editing,
          name: form.name.trim(),
          description: form.description.trim(),
          status: form.status,
        }
        const data = await updateEventType(editing.id, updatedType)
        setTypes((prev) => prev.map((t) => (t.id === editing.id ? data.eventType : t)))
        notify('Event type updated successfully.')
      }
      close()
    } catch (error) {
      notify(error.message || 'Unable to save event type.', 'error')
    } finally {
      setSaving(false)
    }
  }

  const confirmDelete = async () => {
    if (!deleting) return
    setSaving(true)
    try {
      await deleteEventType(deleting.id)
      setTypes((prev) => prev.filter((t) => t.id !== deleting.id))
      notify('Event type deleted.')
      setDeleting(null)
    } catch (error) {
      notify(error.message || 'Could not delete event type.', 'error')
    } finally {
      setSaving(false)
    }
  }

  const toggleStatus = async (t) => {
    const nextStatus = t.status === 'Active' ? 'Inactive' : 'Active'
    try {
      const data = await updateEventType(t.id, { ...t, status: nextStatus })
      setTypes((prev) => prev.map((x) => (x.id === t.id ? data.eventType : x)))
      notify(`Status changed to ${nextStatus}.`)
    } catch (error) {
      notify(error.message || 'Could not update event type status.', 'error')
    }
  }

  const handleExportCsv = () => {
    if (!filtered.length) {
      notify('No event types available to export.', 'warning')
      return
    }
    downloadTableCsv('event-types.csv', [
      ['S.No', 'Event Type Name', 'Description', 'Created Date', 'Status'],
      ...filtered.map((t, i) => [i + 1, t.name, t.description || '', t.createdAt || '', t.status]),
    ])
    notify('Event types exported to CSV.')
  }

  const summary = {
    total: types.length,
    active: types.filter((t) => t.status === 'Active').length,
    inactive: types.filter((t) => t.status !== 'Active').length,
  }

  return (
    <div className="space-y-5">
      <ToastHost toast={toast} onClose={clearToast} />
      <PageHeader icon={Tags} title="Event Type" subtitle="Manage categories of school events.">
        <button
          type="button"
          onClick={handleExportCsv}
          className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50 cursor-pointer"
        >
          <Download className="h-3.5 w-3.5" />Export CSV
        </button>
        <button
          type="button"
          onClick={openAdd}
          className="inline-flex items-center gap-2 rounded-xl bg-emerald-800 px-4 py-2 text-xs font-bold text-white hover:bg-emerald-900 cursor-pointer"
        >
          <Plus className="h-4 w-4 text-gold" />Add Event Type
        </button>
      </PageHeader>

      <div className="grid gap-3 sm:grid-cols-3">
        <SummaryCard label="Total Types" value={summary.total} tone="emerald" icon={Tags} />
        <SummaryCard label="Active" value={summary.active} tone="blue" icon={ToggleLeft} />
        <SummaryCard label="Inactive" value={summary.inactive} tone="slate" icon={Tags} />
      </div>

      <Panel className="p-4">
        <div className="flex flex-col sm:flex-row gap-3 sm:items-center sm:justify-between">
          <div className="flex flex-wrap gap-2 items-center">
            <SearchBox value={search} onChange={(v) => { setSearch(v); setPage(1) }} placeholder="Search event types..." className="sm:w-64" />
            <select value={statusFilter} onChange={(e) => { setStatusFilter(e.target.value); setPage(1) }} className={cn(selectClass, 'sm:w-40')}>
              <option value="All">All Status</option>
              <option>Active</option>
              <option>Inactive</option>
            </select>
            {(search || statusFilter !== 'All') && (
              <button
                type="button"
                onClick={() => { setSearch(''); setStatusFilter('All'); setPage(1) }}
                className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-50"
              >
                <RotateCcw className="h-3.5 w-3.5" /> Reset
              </button>
            )}
          </div>
          <div className="text-[11px] text-slate-500">
            {loading ? 'Loading event types...' : <>Showing <span className="font-bold text-slate-700">{filtered.length}</span> types</>}
          </div>
        </div>
      </Panel>

      <Panel className="overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs min-w-[700px]">
            <thead className="bg-slate-50 text-slate-600 border-b border-slate-200">
              <tr>
                <th className="p-3">S.No</th>
                <th className="p-3">Event Type Name</th>
                <th className="p-3">Description</th>
                <th className="p-3">Created Date</th>
                <th className="p-3">Status</th>
                <th className="p-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {!loading && pageRows.length === 0 && (
                <tr><td colSpan={6}><EmptyState title="No event types found" message="Add a new event type or adjust your filters." /></td></tr>
              )}
              {pageRows.map((t, idx) => (
                <tr key={t.id} className="hover:bg-slate-50/70">
                  <td className="p-3">{(safePage - 1) * PAGE_SIZE + idx + 1}</td>
                  <td className="p-3 font-semibold text-slate-800">{t.name}</td>
                  <td className="p-3 text-slate-600">{t.description || '-'}</td>
                  <td className="p-3">{t.createdAt || '-'}</td>
                  <td className="p-3">
                    <span className={cn('inline-flex rounded-full border px-2 py-0.5 text-[10px] font-bold', t.status === 'Active' ? 'bg-success-bg text-success-dark border-success/30' : 'bg-slate-100 text-slate-400 border-slate-200')}>
                      {t.status}
                    </span>
                  </td>
                  <td className="p-3">
                    <div className="flex justify-end gap-1">
                      <button type="button" onClick={() => openEdit(t)} className="p-1.5 rounded-lg hover:bg-emerald-50 text-emerald-700 cursor-pointer" title="Edit"><Edit2 className="h-4 w-4" /></button>
                      <button type="button" onClick={() => toggleStatus(t)} className="p-1.5 rounded-lg hover:bg-blue-50 text-blue-700 cursor-pointer" title="Activate/Deactivate"><ToggleLeft className="h-4 w-4" /></button>
                      <button type="button" onClick={() => setDeleting(t)} className="p-1.5 rounded-lg hover:bg-rose-50 text-rose-600 cursor-pointer" title="Delete"><Trash2 className="h-4 w-4" /></button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {filtered.length > PAGE_SIZE && <Paginator page={safePage} setPage={setPage} total={filtered.length} pageSize={PAGE_SIZE} label="types" />}
      </Panel>

      <Modal
        open={modal === 'add' || modal === 'edit'}
        onClose={close}
        title={modal === 'add' ? 'Add Event Type' : 'Edit Event Type'}
        icon={Tags}
        size="sm"
        footer={(
          <>
            <button type="button" onClick={close} className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-bold text-slate-600 hover:bg-slate-50 cursor-pointer">Cancel</button>
            <button type="button" onClick={resetModalForm} className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-bold text-slate-600 hover:bg-slate-50 cursor-pointer"><RotateCcw className="inline h-3.5 w-3.5 mr-1" />Reset</button>
            <button type="submit" form="et-form" disabled={saving} className="rounded-xl bg-emerald-800 px-4 py-2 text-xs font-bold text-white hover:bg-emerald-900 cursor-pointer disabled:opacity-60">{saving ? 'Saving...' : 'Save'}</button>
          </>
        )}
      >
        <form id="et-form" onSubmit={save} className="space-y-3">
          <Field label="Event Type Name" required error={errors.name}><input value={form.name} onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))} className={inputClass} /></Field>
          <Field label="Description"><textarea value={form.description} onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))} rows={3} className={inputClass} /></Field>
          <Field label="Status"><select value={form.status} onChange={(e) => setForm((f) => ({ ...f, status: e.target.value }))} className={selectClass}><option>Active</option><option>Inactive</option></select></Field>
        </form>
      </Modal>

      <ConfirmDialog open={!!deleting} onClose={() => setDeleting(null)} onConfirm={confirmDelete} title="Delete event type?" message={deleting ? `Delete "${deleting.name}"? This cannot be undone.` : ''} confirmLabel="Yes, Delete" tone="danger" />
    </div>
  )
}
