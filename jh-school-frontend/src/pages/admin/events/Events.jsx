import { useEffect, useMemo, useState } from 'react'
import { Calendar, Download, Edit2, Eye, Plus, Printer, RotateCcw, Trash2, Upload } from 'lucide-react'
import { cn } from '../../../lib/utils'
import { eventAcademicYears, eventBranches, eventStatuses } from '../../../data/eventsData'
import { createEvent, deleteEvent, fetchEventsBootstrap, updateEvent } from '../../../data/eventsStore'
import { downloadTableCsv, openTablePrint } from '../../../lib/tableExport'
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
const badge = {
  Upcoming: 'bg-blue-50 text-blue-700 border-blue-200',
  Ongoing: 'bg-warning-bg text-warning-dark border-warning/30',
  Completed: 'bg-success-bg text-success-dark border-success/30',
  Cancelled: 'bg-error-bg text-error border-error/30',
}
const fmtDate = (d) => (d ? new Date(`${d}T00:00:00`).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' }) : '-')
const fmtTime = (t) => {
  if (!t) return '-'
  const [h, m] = t.split(':')
  const hr = +h
  return `${hr % 12 || 12}:${m} ${hr >= 12 ? 'PM' : 'AM'}`
}

const emptyForm = (academicYear, defaultBranch) => ({
  name: '',
  eventTypeId: '',
  branchId: defaultBranch || '',
  academicYear: academicYear || '',
  description: '',
  eventDate: '',
  startTime: '',
  endTime: '',
  regStart: '',
  regEnd: '',
  venue: '',
  address: '',
  image: '',
  organizer: '',
  contact: '',
  status: 'Upcoming',
})

export function Events() {
  const { toast, notify, clearToast } = useToast()
  const [branches, setBranches] = useState(eventBranches)
  const [academicYears, setAcademicYears] = useState(eventAcademicYears)
  const [types, setTypes] = useState([])
  const [events, setEvents] = useState([])
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)

  const [search, setSearch] = useState('')
  const [filters, setFilters] = useState({ branch: 'all', academicYear: 'All', eventType: 'All', from: '', to: '', status: 'All' })
  const [page, setPage] = useState(1)
  const [modal, setModal] = useState(null) // add | edit | view
  const [form, setForm] = useState(null)
  const [editing, setEditing] = useState(null)
  const [viewing, setViewing] = useState(null)
  const [errors, setErrors] = useState({})
  const [deleting, setDeleting] = useState(null)
  const [statusTarget, setStatusTarget] = useState(null)

  useEffect(() => {
    let active = true
    fetchEventsBootstrap()
      .then((data) => {
        if (!active) return
        if (data.branches?.length) setBranches(data.branches)
        if (data.academicYears?.length) {
          setAcademicYears(Array.from(new Set([...data.academicYears, ...eventAcademicYears])))
        }
        setTypes(data.eventTypes || [])
        setEvents(data.events || [])
      })
      .catch((error) => {
        if (active) notify(error.message || 'Could not load events.', 'error')
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => { active = false }
  }, [])

  const getType = (id) => types.find((t) => t.id === id)
  const getBranch = (id) => branches.find((b) => String(b.id) === String(id))
  const modalTypes = useMemo(() => (
    types.filter((t) => t.status === 'Active' || (form?.eventTypeId && t.id === form.eventTypeId))
  ), [form?.eventTypeId, types])

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase()
    return events.filter((ev) => {
      if (filters.branch !== 'all' && String(ev.branchId) !== String(filters.branch)) return false
      if (filters.academicYear !== 'All' && ev.academicYear !== filters.academicYear) return false
      if (filters.eventType !== 'All' && ev.eventTypeId !== filters.eventType) return false
      if (filters.status !== 'All' && ev.status !== filters.status) return false
      if (filters.from && ev.eventDate < filters.from) return false
      if (filters.to && ev.eventDate > filters.to) return false
      if (q && !`${ev.name} ${getType(ev.eventTypeId)?.name || ''} ${ev.venue || ''} ${ev.organizer || ''}`.toLowerCase().includes(q)) return false
      return true
    })
  }, [events, filters, search, types])

  const safePage = Math.min(page, Math.max(1, Math.ceil(filtered.length / PAGE_SIZE)))
  const pageRows = filtered.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE)

  const summary = useMemo(() => ({
    total: events.length,
    upcoming: events.filter((e) => e.status === 'Upcoming').length,
    ongoing: events.filter((e) => e.status === 'Ongoing').length,
    completed: events.filter((e) => e.status === 'Completed').length,
  }), [events])

  const openAdd = () => {
    setForm(emptyForm(academicYears[0], branches[0]?.id))
    setEditing(null)
    setErrors({})
    setModal('add')
  }
  const openEdit = (ev) => { setForm({ ...ev }); setEditing(ev); setErrors({}); setModal('edit') }
  const openView = (ev) => { setViewing(ev); setModal('view') }
  const close = () => { setModal(null); setForm(null); setEditing(null); setViewing(null); setErrors({}) }

  const resetModalForm = () => {
    if (modal === 'edit' && editing) setForm({ ...editing })
    else setForm(emptyForm(academicYears[0], branches[0]?.id))
    setErrors({})
  }

  const validate = (f) => {
    const e = {}
    if (!f.name?.trim()) e.name = 'Event Name is required.'
    if (!f.eventTypeId) e.eventTypeId = 'Event Type is required.'
    if (!f.branchId) e.branchId = 'Branch is required.'
    if (!f.academicYear) e.academicYear = 'Academic Year is required.'
    if (!f.eventDate) e.eventDate = 'Event Date is required.'
    if (!f.startTime) e.startTime = 'Start Time is required.'
    if (!f.endTime) e.endTime = 'End Time is required.'
    if (f.startTime && f.endTime && f.startTime >= f.endTime) e.endTime = 'End time must be after start time.'
    if (!f.venue?.trim()) e.venue = 'Venue / Location is required.'
    if (!f.status) e.status = 'Event Status is required.'
    if (f.contact && !/^\+?[0-9\s-]{7,15}$/.test(f.contact)) e.contact = 'Enter a valid contact number.'
    if (f.regStart && f.regEnd && f.regStart > f.regEnd) e.regEnd = 'Registration end must be on/after start.'
    return e
  }

  const saveEvent = async (ev) => {
    ev?.preventDefault?.()
    if (!form) return
    const errs = validate(form)
    setErrors(errs)
    if (Object.keys(errs).length) {
      notify('Please fix validation errors.', 'error')
      return
    }
    setSaving(true)
    try {
      if (modal === 'add') {
        const newEvent = { ...form, id: `EVT-${Date.now().toString(36).toUpperCase()}` }
        const data = await createEvent(newEvent)
        setEvents((prev) => [data.event, ...prev])
        notify('Event added successfully.')
      } else if (editing) {
        const data = await updateEvent(editing.id, { ...form, id: editing.id })
        setEvents((prev) => prev.map((e) => (e.id === editing.id ? data.event : e)))
        notify('Event updated successfully.')
      }
      close()
    } catch (error) {
      notify(error.message || 'Unable to save event.', 'error')
    } finally {
      setSaving(false)
    }
  }

  const confirmDelete = async () => {
    if (!deleting) return
    setSaving(true)
    try {
      await deleteEvent(deleting.id)
      setEvents((prev) => prev.filter((e) => e.id !== deleting.id))
      notify('Event deleted.')
      setDeleting(null)
    } catch (error) {
      notify(error.message || 'Could not delete event.', 'error')
    } finally {
      setSaving(false)
    }
  }

  const applyStatusChange = async () => {
    if (!statusTarget) return
    setSaving(true)
    try {
      const data = await updateEvent(statusTarget.ev.id, { ...statusTarget.ev, status: statusTarget.next })
      setEvents((prev) => prev.map((e) => (e.id === statusTarget.ev.id ? data.event : e)))
      notify(`Status changed to ${statusTarget.next}.`)
      setStatusTarget(null)
    } catch (error) {
      notify(error.message || 'Could not update event status.', 'error')
    } finally {
      setSaving(false)
    }
  }

  const resetFilters = () => {
    setFilters({ branch: 'all', academicYear: 'All', eventType: 'All', from: '', to: '', status: 'All' })
    setSearch('')
    setPage(1)
    notify('Filters reset.', 'warning')
  }

  const exportRows = () => [
    ['S.No', 'Event Name', 'Event Type', 'Branch', 'Academic Year', 'Event Date', 'Start Time', 'End Time', 'Venue', 'Organizer', 'Status'],
    ...filtered.map((ev, i) => [
      i + 1,
      ev.name,
      getType(ev.eventTypeId)?.name || '-',
      getBranch(ev.branchId)?.name || ev.branchId || '-',
      ev.academicYear,
      ev.eventDate,
      fmtTime(ev.startTime),
      fmtTime(ev.endTime),
      ev.venue || '-',
      ev.organizer || '-',
      ev.status,
    ]),
  ]

  const handleExportCsv = () => {
    if (!filtered.length) return notify('No events available to export.', 'warning')
    downloadTableCsv('school-events.csv', exportRows())
    notify('Events exported to CSV.')
  }

  const handlePrint = () => {
    if (!filtered.length) return notify('No events available to print.', 'warning')
    openTablePrint('School Events Schedule', exportRows())
    notify('Opening printable Events Schedule.')
  }

  const setF = (k, v) => setForm((f) => ({ ...f, [k]: v }))
  const onImage = (e) => {
    const file = e.target.files?.[0]
    if (!file) return setF('image', '')
    const reader = new FileReader()
    reader.onload = () => {
      const dataUrl = String(reader.result || '')
      const img = new Image()
      img.onload = () => {
        const maxSize = 900
        const scale = Math.min(1, maxSize / Math.max(img.width || maxSize, img.height || maxSize))
        const canvas = document.createElement('canvas')
        canvas.width = Math.max(1, Math.round((img.width || maxSize) * scale))
        canvas.height = Math.max(1, Math.round((img.height || maxSize) * scale))
        const ctx = canvas.getContext('2d')
        if (!ctx) return setF('image', dataUrl)
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height)
        setF('image', canvas.toDataURL('image/jpeg', 0.85))
      }
      img.onerror = () => setF('image', dataUrl)
      img.src = dataUrl
    }
    reader.readAsDataURL(file)
  }

  const hasFilters = Boolean(
    search || filters.branch !== 'all' || filters.academicYear !== 'All' || filters.eventType !== 'All' || filters.from || filters.to || filters.status !== 'All',
  )

  return (
    <div className="space-y-5">
      <ToastHost toast={toast} onClose={clearToast} />
      <PageHeader icon={Calendar} title="Events" subtitle="Manage school events, schedules and details.">
        <button type="button" onClick={handleExportCsv} className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50">
          <Download className="h-3.5 w-3.5" />Export CSV
        </button>
        <button type="button" onClick={handlePrint} className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50">
          <Printer className="h-3.5 w-3.5" />Print
        </button>
        <button type="button" onClick={openAdd} className="inline-flex items-center gap-2 rounded-xl bg-emerald-800 px-4 py-2 text-xs font-bold text-white hover:bg-emerald-900">
          <Plus className="h-4 w-4 text-gold" />Add Event
        </button>
      </PageHeader>

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <SummaryCard label="Total Events" value={summary.total} tone="emerald" icon={Calendar} />
        <SummaryCard label="Upcoming Events" value={summary.upcoming} tone="blue" icon={Calendar} />
        <SummaryCard label="Ongoing Events" value={summary.ongoing} tone="gold" icon={Calendar} />
        <SummaryCard label="Completed Events" value={summary.completed} tone="slate" icon={Calendar} />
      </div>

      <Panel className="p-4 space-y-3">
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4 xl:grid-cols-7">
          <select value={filters.branch} onChange={(e) => { setFilters((f) => ({ ...f, branch: e.target.value })); setPage(1) }} className={selectClass}>
            <option value="all">All Branches</option>
            {branches.map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}
          </select>
          <select value={filters.academicYear} onChange={(e) => { setFilters((f) => ({ ...f, academicYear: e.target.value })); setPage(1) }} className={selectClass}>
            <option value="All">All Academic Years</option>
            {academicYears.map((y) => <option key={y} value={y}>{y}</option>)}
          </select>
          <select value={filters.eventType} onChange={(e) => { setFilters((f) => ({ ...f, eventType: e.target.value })); setPage(1) }} className={selectClass}>
            <option value="All">All Event Types</option>
            {types.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}
          </select>
          <input type="date" value={filters.from} onChange={(e) => { setFilters((f) => ({ ...f, from: e.target.value })); setPage(1) }} className={selectClass} />
          <input type="date" value={filters.to} onChange={(e) => { setFilters((f) => ({ ...f, to: e.target.value })); setPage(1) }} className={selectClass} />
          <select value={filters.status} onChange={(e) => { setFilters((f) => ({ ...f, status: e.target.value })); setPage(1) }} className={selectClass}>
            <option value="All">All Statuses</option>
            {eventStatuses.map((s) => <option key={s} value={s}>{s}</option>)}
          </select>
          <SearchBox value={search} onChange={(v) => { setSearch(v); setPage(1) }} placeholder="Search event name..." />
        </div>
        <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-500">
          <span>{loading ? 'Loading events...' : <>Showing <span className="font-bold text-slate-700">{filtered.length}</span> events</>}</span>
          {hasFilters && (
            <button type="button" onClick={resetFilters} className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1 text-[11px] font-semibold text-slate-600 hover:bg-slate-50">
              <RotateCcw className="h-3 w-3" /> Reset Filters
            </button>
          )}
        </div>
      </Panel>

      <Panel className="overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs min-w-[1200px]">
            <thead className="bg-slate-50 text-slate-600 border-b border-slate-200">
              <tr>
                <th className="p-3">S.No</th>
                <th className="p-3">Event Image</th>
                <th className="p-3">Event Name</th>
                <th className="p-3">Event Type</th>
                <th className="p-3">Branch</th>
                <th className="p-3">Event Date</th>
                <th className="p-3">Start Time</th>
                <th className="p-3">End Time</th>
                <th className="p-3">Venue</th>
                <th className="p-3">Organizer</th>
                <th className="p-3">Status</th>
                <th className="p-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {!loading && pageRows.length === 0 && (
                <tr><td colSpan={12}><EmptyState title="No events found" message="Add a new event or adjust filters to see results." /></td></tr>
              )}
              {pageRows.map((ev, idx) => (
                <tr key={ev.id} className="hover:bg-slate-50/70">
                  <td className="p-3">{(safePage - 1) * PAGE_SIZE + idx + 1}</td>
                  <td className="p-3">
                    {ev.image
                      ? <img src={ev.image} alt="" className="h-10 w-14 rounded-lg object-cover border border-slate-200" />
                      : <div className="h-10 w-14 rounded-lg bg-slate-100 border border-slate-200 flex items-center justify-center text-[9px] text-slate-400">No Image</div>}
                  </td>
                  <td className="p-3 font-semibold text-slate-800">{ev.name}</td>
                  <td className="p-3">{getType(ev.eventTypeId)?.name || '-'}</td>
                  <td className="p-3">{getBranch(ev.branchId)?.name || ev.branchId || '-'}</td>
                  <td className="p-3 whitespace-nowrap">{fmtDate(ev.eventDate)}</td>
                  <td className="p-3">{fmtTime(ev.startTime)}</td>
                  <td className="p-3">{fmtTime(ev.endTime)}</td>
                  <td className="p-3">{ev.venue || '-'}</td>
                  <td className="p-3">{ev.organizer || '-'}</td>
                  <td className="p-3"><span className={cn('inline-flex rounded-full border px-2 py-0.5 text-[10px] font-bold', badge[ev.status])}>{ev.status}</span></td>
                  <td className="p-3">
                    <div className="flex justify-end gap-1">
                      <button type="button" onClick={() => openView(ev)} className="p-1.5 rounded-lg hover:bg-slate-100 text-slate-600" title="View"><Eye className="h-4 w-4" /></button>
                      <button type="button" onClick={() => openEdit(ev)} className="p-1.5 rounded-lg hover:bg-emerald-50 text-emerald-700" title="Edit"><Edit2 className="h-4 w-4" /></button>
                      <button type="button" onClick={() => setStatusTarget({ ev, next: ev.status === 'Upcoming' ? 'Ongoing' : ev.status === 'Ongoing' ? 'Completed' : 'Upcoming' })} className="px-2 py-1 rounded-lg hover:bg-blue-50 text-blue-700 text-[10px] font-bold" title="Change Status">Status</button>
                      <button type="button" onClick={() => setDeleting(ev)} className="p-1.5 rounded-lg hover:bg-rose-50 text-rose-600" title="Delete"><Trash2 className="h-4 w-4" /></button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {filtered.length > PAGE_SIZE && <Paginator page={safePage} setPage={setPage} total={filtered.length} pageSize={PAGE_SIZE} label="events" />}
      </Panel>

      <Modal
        open={modal === 'add' || modal === 'edit'}
        onClose={close}
        title={modal === 'add' ? 'Add Event' : 'Edit Event'}
        subtitle="Enter event details"
        icon={Calendar}
        size="xl"
        footer={(
          <>
            <button type="button" onClick={close} className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-bold text-slate-600 hover:bg-slate-50">Cancel</button>
            <button type="button" onClick={resetModalForm} className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-bold text-slate-600 hover:bg-slate-50"><RotateCcw className="inline h-3.5 w-3.5 mr-1" />Reset</button>
            <button type="submit" form="ev-form" disabled={saving} className="rounded-xl bg-emerald-800 px-4 py-2 text-xs font-bold text-white hover:bg-emerald-900 disabled:opacity-60">{saving ? 'Saving...' : 'Save Event'}</button>
          </>
        )}
      >
        {form && (
          <form id="ev-form" onSubmit={saveEvent} className="space-y-4 text-xs">
            <div className="rounded-xl border border-slate-200 p-3 space-y-3">
              <div className="text-[11px] font-bold text-slate-800">Basic Information</div>
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                <Field label="Event Name" required error={errors.name}><input value={form.name} onChange={(e) => setF('name', e.target.value)} className={inputClass} /></Field>
                <Field label="Event Type" required error={errors.eventTypeId}>
                  <select value={form.eventTypeId} onChange={(e) => setF('eventTypeId', e.target.value)} className={selectClass}>
                    <option value="">Select type</option>
                    {modalTypes.map((t) => <option key={t.id} value={t.id}>{t.name}{t.status !== 'Active' ? ` (${t.status})` : ''}</option>)}
                  </select>
                </Field>
                <Field label="Branch" required error={errors.branchId}>
                  <select value={form.branchId} onChange={(e) => setF('branchId', e.target.value)} className={selectClass}>
                    <option value="">Select branch</option>
                    {branches.map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}
                  </select>
                </Field>
                <Field label="Academic Year" required error={errors.academicYear}>
                  <select value={form.academicYear} onChange={(e) => setF('academicYear', e.target.value)} className={selectClass}>
                    <option value="">Select year</option>
                    {academicYears.map((y) => <option key={y} value={y}>{y}</option>)}
                  </select>
                </Field>
              </div>
              <Field label="Event Description"><textarea value={form.description} onChange={(e) => setF('description', e.target.value)} rows={2} className={inputClass} /></Field>
            </div>

            <div className="rounded-xl border border-slate-200 p-3 space-y-3">
              <div className="text-[11px] font-bold text-slate-800">Event Schedule</div>
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                <Field label="Event Date" required error={errors.eventDate}><input type="date" value={form.eventDate} onChange={(e) => setF('eventDate', e.target.value)} className={inputClass} /></Field>
                <Field label="Start Time" required error={errors.startTime}><input type="time" value={form.startTime} onChange={(e) => setF('startTime', e.target.value)} className={inputClass} /></Field>
                <Field label="End Time" required error={errors.endTime}><input type="time" value={form.endTime} onChange={(e) => setF('endTime', e.target.value)} className={inputClass} /></Field>
                <Field label="Registration Start Date (optional)"><input type="date" value={form.regStart} onChange={(e) => setF('regStart', e.target.value)} className={inputClass} /></Field>
                <Field label="Registration End Date (optional)" error={errors.regEnd}><input type="date" value={form.regEnd} onChange={(e) => setF('regEnd', e.target.value)} className={inputClass} /></Field>
              </div>
            </div>

            <div className="rounded-xl border border-slate-200 p-3 space-y-3">
              <div className="text-[11px] font-bold text-slate-800">Event Location</div>
              <div className="grid gap-3 sm:grid-cols-2">
                <Field label="Venue / Location" required error={errors.venue}><input value={form.venue} onChange={(e) => setF('venue', e.target.value)} className={inputClass} /></Field>
                <Field label="Event Address (optional)"><input value={form.address} onChange={(e) => setF('address', e.target.value)} className={inputClass} /></Field>
              </div>
            </div>

            <div className="rounded-xl border border-slate-200 p-3 space-y-3">
              <div className="text-[11px] font-bold text-slate-800">Additional Information</div>
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                <Field label="Organizer Name"><input value={form.organizer} onChange={(e) => setF('organizer', e.target.value)} className={inputClass} /></Field>
                <Field label="Contact Number" error={errors.contact}><input value={form.contact} onChange={(e) => setF('contact', e.target.value)} className={inputClass} placeholder="+91 ..." /></Field>
                <Field label="Event Status" required error={errors.status}><select value={form.status} onChange={(e) => setF('status', e.target.value)} className={selectClass}>{eventStatuses.map((s) => <option key={s} value={s}>{s}</option>)}</select></Field>
              </div>
              <Field label="Event Image / Banner">
                <div className="flex items-center gap-3">
                  <label className="inline-flex items-center gap-2 rounded-xl border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"><Upload className="h-3.5 w-3.5" />Choose Image<input type="file" accept="image/*" onChange={onImage} className="hidden" /></label>
                  {form.image && <button type="button" onClick={() => setF('image', '')} className="text-[10px] font-bold text-rose-600 hover:underline">Remove</button>}
                </div>
                {form.image && <img src={form.image} alt="preview" className="mt-2 h-24 w-auto rounded-lg border border-slate-200 object-cover" />}
              </Field>
            </div>
          </form>
        )}
      </Modal>

      <Modal
        open={modal === 'view' && !!viewing}
        onClose={close}
        title={viewing?.name || 'Event Details'}
        subtitle={viewing?.id}
        icon={Eye}
        size="lg"
        footer={<button type="button" onClick={close} className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-bold text-slate-600 hover:bg-slate-50">Close</button>}
      >
        {viewing && (
          <div className="space-y-4 text-xs">
            {viewing.image && <img src={viewing.image} alt={viewing.name} className="w-full max-h-48 object-cover rounded-xl border border-slate-200" />}
            <div className="grid gap-3 sm:grid-cols-2">
              <Info k="Event Type" v={getType(viewing.eventTypeId)?.name || '-'} />
              <Info k="Status" v={<span className={cn('inline-flex rounded-full border px-2 py-0.5 text-[10px] font-bold', badge[viewing.status])}>{viewing.status}</span>} />
              <Info k="Branch" v={getBranch(viewing.branchId)?.name || viewing.branchId} />
              <Info k="Academic Year" v={viewing.academicYear} />
              <Info k="Date" v={fmtDate(viewing.eventDate)} />
              <Info k="Time" v={`${fmtTime(viewing.startTime)} - ${fmtTime(viewing.endTime)}`} />
              <Info k="Venue" v={viewing.venue || '-'} />
              <Info k="Address" v={viewing.address || '-'} />
              <Info k="Organizer" v={viewing.organizer || '-'} />
              <Info k="Contact" v={viewing.contact || '-'} />
              <Info k="Registration Period" v={viewing.regStart || viewing.regEnd ? `${fmtDate(viewing.regStart)} to ${fmtDate(viewing.regEnd)}` : 'Not specified'} />
            </div>
            <Info k="Description" v={viewing.description || '-'} />
          </div>
        )}
      </Modal>

      <ConfirmDialog open={!!deleting} onClose={() => setDeleting(null)} onConfirm={confirmDelete} title="Delete event?" message={deleting ? `Delete "${deleting.name}"? This cannot be undone.` : ''} confirmLabel="Yes, Delete" tone="danger" />

      <Modal
        open={!!statusTarget}
        onClose={() => setStatusTarget(null)}
        title="Change Event Status"
        icon={Calendar}
        size="sm"
        footer={(
          <>
            <button type="button" onClick={() => setStatusTarget(null)} className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-bold text-slate-600">Cancel</button>
            <button type="button" disabled={saving} onClick={applyStatusChange} className="rounded-xl bg-emerald-800 px-4 py-2 text-xs font-bold text-white disabled:opacity-60">{saving ? 'Updating...' : 'Update'}</button>
          </>
        )}
      >
        {statusTarget && (
          <div className="space-y-3 text-xs">
            <p className="text-slate-600">Change status of <span className="font-bold text-slate-800">{statusTarget.ev.name}</span> to:</p>
            <select value={statusTarget.next} onChange={(e) => setStatusTarget((s) => ({ ...s, next: e.target.value }))} className={selectClass}>{eventStatuses.map((s) => <option key={s} value={s}>{s}</option>)}</select>
          </div>
        )}
      </Modal>
    </div>
  )
}

function Info({ k, v }) {
  return (
    <div>
      <div className="text-[10px] uppercase tracking-wide font-bold text-slate-400">{k}</div>
      <div className="mt-0.5 font-medium text-slate-800">{v ?? '-'}</div>
    </div>
  )
}
