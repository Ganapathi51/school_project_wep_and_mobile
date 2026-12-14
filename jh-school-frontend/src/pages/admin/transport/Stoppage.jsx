import { useEffect, useMemo, useState } from 'react'
import { useOutletContext, useSearchParams } from 'react-router-dom'
import { ArrowRight, Edit, Eye, MapPin, Plus, Power, Trash2 } from 'lucide-react'
import { adminBranches } from '../../../data/adminData'
import {
  addStoppage,
  deleteStoppage,
  getBranchName,
  getRoute,
  getStoppagesForRoute,
  reorderStoppages,
  updateStoppage,
  useTransportStore,
} from '../../../data/transportStore'
import {
  ConfirmDialog,
  EmptyState,
  Field,
  Modal,
  PageHeader,
  Panel,
  Paginator,
  SearchBox,
  StatusBadge,
  SummaryCard,
  ToastHost,
  inputClass,
  selectClass,
  useToast,
} from '../academic/AcademicUI'

const PAGE_SIZE = 8
const emptyForm = {
  branchId: '',
  routeId: '',
  stoppageCode: '',
  stoppageName: '',
  location: '',
  pickupTime: '',
  dropTime: '',
  distanceFromStartKm: '',
  sequenceNumber: 1,
  description: '',
  status: 'Active',
}

function genStopCode(branchId, stoppages) {
  const branch = adminBranches.find((b) => b.id === branchId)
  const prefix = branch ? branch.code.replace(/[^A-Z]/g, '').slice(0, 3) || 'STP' : 'STP'
  const nums = stoppages.filter((s) => s.branchId === branchId).map((s) => parseInt(String(s.stoppageCode).replace(/\D/g, ''), 10)).filter((n) => !Number.isNaN(n))
  const next = (nums.length ? Math.max(...nums) : 0) + 1
  return `${prefix}-S${String(next).padStart(2, '0')}`
}

export function Stoppage() {
  const outletCtx = useOutletContext() || {}
  const globalBranch = outletCtx.selectedBranch || 'all'
  const store = useTransportStore()
  const { toast, notify, clearToast } = useToast()
  const [searchParams, setSearchParams] = useSearchParams()

  const [search, setSearch] = useState('')
  const [branchFilter, setBranchFilter] = useState(globalBranch)
  const [routeFilter, setRouteFilter] = useState('All')
  const [statusFilter, setStatusFilter] = useState('All')
  const [page, setPage] = useState(1)
  const [modalOpen, setModalOpen] = useState(false)
  const [editing, setEditing] = useState(null)
  const [viewing, setViewing] = useState(null)
  const [deleting, setDeleting] = useState(null)
  const [form, setForm] = useState(emptyForm)
  const [errors, setErrors] = useState({})
  const [autoCode, setAutoCode] = useState(true)
  const [previewRouteId, setPreviewRouteId] = useState('')

  useEffect(() => setBranchFilter(globalBranch), [globalBranch])
  useEffect(() => {
    const r = searchParams.get('route')
    if (r) { setRouteFilter(r); setPreviewRouteId(r) }
  }, [searchParams])
  useEffect(() => setPage(1), [search, branchFilter, routeFilter, statusFilter])

  const branches = adminBranches.filter((b) => b.id !== 'all')
  const routesForFilter = store.routes.filter((r) => branchFilter === 'all' || r.branchId === branchFilter)

  const rows = useMemo(() => {
    const q = search.trim().toLowerCase()
    return store.stoppages
      .map((s) => ({ ...s, route: getRoute(s.routeId) }))
      .filter((s) => {
        if (branchFilter !== 'all' && s.branchId !== branchFilter) return false
        if (routeFilter !== 'All' && s.routeId !== routeFilter) return false
        if (statusFilter !== 'All' && s.status !== statusFilter) return false
        if (q && !`${s.stoppageName} ${s.stoppageCode}`.toLowerCase().includes(q)) return false
        return true
      })
      .sort((a, b) => (a.route?.routeName || '').localeCompare(b.route?.routeName || '') || Number(a.sequenceNumber) - Number(b.sequenceNumber))
  }, [store.stoppages, store.routes, search, branchFilter, routeFilter, statusFilter])

  const totalPages = Math.max(1, Math.ceil(rows.length / PAGE_SIZE))
  const safePage = Math.min(page, totalPages)
  const pageRows = rows.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE)

  const formRoutes = store.routes.filter((r) => r.branchId === form.branchId)
  const routeStops = form.routeId ? getStoppagesForRoute(form.routeId) : []

  const openAdd = () => {
    setEditing(null)
    const bid = branchFilter !== 'all' ? branchFilter : branches[0]?.id || ''
    const rid = routeFilter !== 'All' && routesForFilter.some((r) => r.id === routeFilter) ? routeFilter : ''
    const seq = rid ? getStoppagesForRoute(rid).length + 1 : 1
    setForm({ ...emptyForm, branchId: bid, routeId: rid, stoppageCode: genStopCode(bid, store.stoppages), sequenceNumber: seq })
    setAutoCode(true); setErrors({}); setModalOpen(true)
  }
  const openEdit = (s) => {
    setEditing(s)
    setForm({
      branchId: s.branchId, routeId: s.routeId, stoppageCode: s.stoppageCode, stoppageName: s.stoppageName,
      location: s.location || '', pickupTime: s.pickupTime || '', dropTime: s.dropTime || '',
      distanceFromStartKm: s.distanceFromStartKm ?? '', sequenceNumber: s.sequenceNumber || 1,
      description: s.description || '', status: s.status,
    })
    setAutoCode(false); setErrors({}); setModalOpen(true)
  }
  const closeModal = () => { setModalOpen(false); setEditing(null) }

  const validate = () => {
    const e = {}
    if (!form.branchId) e.branchId = 'Branch is required'
    if (!form.routeId) e.routeId = 'Route is required'
    if (!form.stoppageCode.trim()) e.stoppageCode = 'Stoppage code is required'
    if (!form.stoppageName.trim()) e.stoppageName = 'Stoppage name is required'
    if (!form.sequenceNumber || Number(form.sequenceNumber) < 1) e.sequenceNumber = 'Sequence number must be at least 1'
    if (form.pickupTime && form.dropTime && form.pickupTime >= form.dropTime) e.dropTime = 'Drop time must be after pickup time'
    const dup = store.stoppages.find((s) => s.id !== editing?.id && s.branchId === form.branchId && s.stoppageCode.trim().toLowerCase() === form.stoppageCode.trim().toLowerCase())
    if (dup) e.stoppageCode = 'Duplicate stoppage code within the same branch'
    setErrors(e)
    return Object.keys(e).length === 0
  }
  const save = () => {
    if (!validate()) { notify('Please fix validation errors', 'error'); return }
    const payload = {
      ...form,
      stoppageCode: form.stoppageCode.trim().toUpperCase(),
      stoppageName: form.stoppageName.trim(),
      distanceFromStartKm: form.distanceFromStartKm === '' ? 0 : Number(form.distanceFromStartKm),
      sequenceNumber: Number(form.sequenceNumber),
    }
    if (editing) { updateStoppage(editing.id, payload); notify('Stoppage updated successfully') }
    else { addStoppage(payload); notify('Stoppage added successfully') }
    closeModal()
  }
  const confirmDelete = () => {
    if (!deleting) return
    deleteStoppage(deleting.id)
    notify(`Stoppage "${deleting.stoppageName}" deleted`)
    setDeleting(null)
  }
  const toggleStatus = (s) => { updateStoppage(s.id, { status: s.status === 'Active' ? 'Inactive' : 'Active' }); notify(`Stoppage ${s.status === 'Active' ? 'deactivated' : 'activated'}`) }

  const onBranchChange = (bid) => {
    setForm((p) => ({ ...p, branchId: bid, routeId: '', stoppageCode: autoCode && !editing ? genStopCode(bid, store.stoppages) : p.stoppageCode }))
  }
  const onRouteChange = (rid) => {
    const seq = rid ? getStoppagesForRoute(rid).length + 1 : 1
    setForm((p) => ({ ...p, routeId: rid, sequenceNumber: editing ? p.sequenceNumber : seq }))
  }

  const moveStop = (routeId, id, dir) => {
    const list = getStoppagesForRoute(routeId)
    const idx = list.findIndex((s) => s.id === id)
    const swap = idx + dir
    if (idx < 0 || swap < 0 || swap >= list.length) return
    const ordered = [...list]
    const tmp = ordered[idx]; ordered[idx] = ordered[swap]; ordered[swap] = tmp
    reorderStoppages(routeId, ordered.map((s) => s.id))
    notify('Stoppage order updated')
  }

  const previewStops = previewRouteId ? getStoppagesForRoute(previewRouteId) : []
  const previewRoute = previewRouteId ? getRoute(previewRouteId) : null

  const stats = {
    total: store.stoppages.length,
    active: store.stoppages.filter((s) => s.status === 'Active').length,
    inactive: store.stoppages.filter((s) => s.status !== 'Active').length,
    routes: store.routes.length,
  }

  return (
    <div className="space-y-5 max-w-7xl mx-auto">
      <PageHeader icon={MapPin} title="Stoppage" subtitle="Manage pickup and drop-off points for school routes">
        <button type="button" onClick={openAdd} className="inline-flex items-center gap-2 rounded-xl bg-emerald-800 px-4 py-2.5 text-xs font-semibold text-white hover:bg-emerald-900">
          <Plus className="h-4 w-4" /> Add Stoppage
        </button>
      </PageHeader>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <SummaryCard label="Total Stoppages" value={stats.total} icon={MapPin} tone="emerald" />
        <SummaryCard label="Active" value={stats.active} icon={MapPin} tone="blue" />
        <SummaryCard label="Inactive" value={stats.inactive} icon={MapPin} tone="slate" />
        <SummaryCard label="Routes" value={stats.routes} icon={MapPin} tone="gold" />
      </div>

      <Panel className="p-4">
        <div className="grid grid-cols-1 md:grid-cols-5 gap-3">
          <SearchBox value={search} onChange={setSearch} placeholder="Search by stoppage name or code..." />
          <select value={branchFilter} onChange={(e) => { setBranchFilter(e.target.value); setRouteFilter('All') }} className={selectClass}>
            <option value="all">All Branches</option>
            {branches.map((b) => <option key={b.id} value={b.id}>{b.shortName || b.name}</option>)}
          </select>
          <select value={routeFilter} onChange={(e) => { setRouteFilter(e.target.value); if (e.target.value !== 'All') setPreviewRouteId(e.target.value) }} className={selectClass}>
            <option value="All">All Routes</option>
            {routesForFilter.map((r) => <option key={r.id} value={r.id}>{r.routeName}</option>)}
          </select>
          <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} className={selectClass}>
            <option value="All">All Status</option><option value="Active">Active</option><option value="Inactive">Inactive</option>
          </select>
          <button type="button" onClick={() => { setSearch(''); setBranchFilter(globalBranch); setRouteFilter('All'); setStatusFilter('All') }} className="rounded-xl border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50">Reset</button>
        </div>
      </Panel>

      <Panel>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs min-w-[1200px]">
            <thead className="bg-slate-50 text-slate-600 border-b border-slate-200">
              <tr>
                <th className="p-3">S.No</th>
                <th className="p-3">Stoppage Code</th>
                <th className="p-3">Stoppage Name</th>
                <th className="p-3">Branch</th>
                <th className="p-3">Route Name</th>
                <th className="p-3">Location / Address</th>
                <th className="p-3">Pickup</th>
                <th className="p-3">Drop</th>
                <th className="p-3">Dist. from Start (KM)</th>
                <th className="p-3">Seq</th>
                <th className="p-3">Status</th>
                <th className="p-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {pageRows.length === 0 && <tr><td colSpan={12}><EmptyState title="No stoppages found" message="Add a stoppage or adjust filters." action={<button onClick={openAdd} className="rounded-xl bg-emerald-800 px-4 py-2 text-xs font-bold text-white">Add Stoppage</button>} /></td></tr>}
              {pageRows.map((s, i) => (
                <tr key={s.id} className="hover:bg-slate-50/70">
                  <td className="p-3 text-slate-500">{(safePage - 1) * PAGE_SIZE + i + 1}</td>
                  <td className="p-3 font-mono font-semibold text-emerald-800">{s.stoppageCode}</td>
                  <td className="p-3 font-semibold text-slate-900">{s.stoppageName}</td>
                  <td className="p-3">{getBranchName(s.branchId)}</td>
                  <td className="p-3">{s.route?.routeName || '—'}</td>
                  <td className="p-3 max-w-[180px] truncate">{s.location || '—'}</td>
                  <td className="p-3">{s.pickupTime || '—'}</td>
                  <td className="p-3">{s.dropTime || '—'}</td>
                  <td className="p-3">{s.distanceFromStartKm ?? '—'}</td>
                  <td className="p-3 font-semibold">{s.sequenceNumber}</td>
                  <td className="p-3"><StatusBadge status={s.status} /></td>
                  <td className="p-3">
                    <div className="flex justify-end gap-1">
                      <button title="View" onClick={() => setViewing(s)} className="p-1.5 rounded-lg hover:bg-slate-100 text-slate-600"><Eye className="h-4 w-4" /></button>
                      <button title="Edit" onClick={() => openEdit(s)} className="p-1.5 rounded-lg hover:bg-slate-100 text-blue-700"><Edit className="h-4 w-4" /></button>
                      <button title={s.status === 'Active' ? 'Deactivate' : 'Activate'} onClick={() => toggleStatus(s)} className="p-1.5 rounded-lg hover:bg-emerald-50 text-emerald-700"><Power className="h-4 w-4" /></button>
                      <button title="Delete" onClick={() => setDeleting(s)} className="p-1.5 rounded-lg hover:bg-rose-50 text-rose-600"><Trash2 className="h-4 w-4" /></button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <Paginator page={safePage} setPage={setPage} total={rows.length} pageSize={PAGE_SIZE} label="stoppages" />
      </Panel>

      <Panel className="p-4">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 mb-3">
          <div>
            <p className="text-sm font-bold text-slate-900">Route Stoppage Preview</p>
            <p className="text-[11px] text-slate-500">Visual sequence for a selected route (frontend only, no GPS/map).</p>
          </div>
          <select value={previewRouteId} onChange={(e) => setPreviewRouteId(e.target.value)} className={`${selectClass} sm:w-72`}>
            <option value="">Select route to preview</option>
            {store.routes.map((r) => <option key={r.id} value={r.id}>{r.routeName} ({r.routeCode})</option>)}
          </select>
        </div>
        {!previewRoute ? (
          <p className="text-xs text-slate-400">Select a route to view its stoppage sequence.</p>
        ) : (
          <div className="space-y-3">
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <span className="rounded-full bg-emerald-800 text-white px-3 py-1.5 font-bold">{previewRoute.startingPoint}</span>
              {previewStops.map((s) => (
                <span key={s.id} className="flex items-center gap-2">
                  <ArrowRight className="h-4 w-4 text-slate-400" />
                  <span className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5">
                    <span className="font-bold text-slate-900">{s.stoppageName}</span>
                    <span className="block text-[10px] text-slate-500">Pickup {s.pickupTime || '—'} • Drop {s.dropTime || '—'}</span>
                  </span>
                </span>
              ))}
              <ArrowRight className="h-4 w-4 text-slate-400" />
              <span className="rounded-full bg-amber-500 text-slate-900 px-3 py-1.5 font-bold">{previewRoute.endingPoint}</span>
            </div>
            {previewStops.length > 0 && (
              <div className="border-t border-slate-100 pt-3">
                <p className="text-[11px] font-semibold text-slate-700 mb-2">Reorder stoppages</p>
                <div className="flex flex-wrap gap-2">
                  {previewStops.map((s, idx) => (
                    <div key={s.id} className="flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2 py-1 text-[11px]">
                      <span className="font-semibold">{idx + 1}. {s.stoppageName}</span>
                      <button type="button" disabled={idx === 0} onClick={() => moveStop(previewRoute.id, s.id, -1)} className="px-1 text-slate-500 hover:text-emerald-700 disabled:opacity-30">↑</button>
                      <button type="button" disabled={idx === previewStops.length - 1} onClick={() => moveStop(previewRoute.id, s.id, 1)} className="px-1 text-slate-500 hover:text-emerald-700 disabled:opacity-30">↓</button>
                    </div>
                  ))}
                </div>
              </div>
            )}
            {previewStops.length === 0 && <p className="text-xs text-slate-400">No stoppages added for this route yet.</p>}
          </div>
        )}
      </Panel>

      <Modal open={modalOpen} onClose={closeModal} title={editing ? 'Edit Stoppage' : 'Add Stoppage'} icon={MapPin} size="lg"
        footer={<><button onClick={closeModal} className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-bold text-slate-600">Cancel</button><button onClick={save} className="rounded-xl bg-emerald-800 px-4 py-2 text-xs font-bold text-white">Save Stoppage</button></>}>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <Field label="Branch" required error={errors.branchId}>
            <select value={form.branchId} onChange={(e) => onBranchChange(e.target.value)} className={selectClass} disabled={!!editing}>
              <option value="">Select branch</option>
              {branches.map((b) => <option key={b.id} value={b.id}>{b.shortName || b.name}</option>)}
            </select>
          </Field>
          <Field label="Route" required error={errors.routeId} hint="Routes filtered by selected branch">
            <select value={form.routeId} onChange={(e) => onRouteChange(e.target.value)} className={selectClass} disabled={!!editing || !form.branchId}>
              <option value="">Select route</option>
              {formRoutes.map((r) => <option key={r.id} value={r.id}>{r.routeName}</option>)}
            </select>
          </Field>
          <Field label="Stoppage Code" required error={errors.stoppageCode}>
            <input value={form.stoppageCode} onChange={(e) => { setAutoCode(false); setForm((p) => ({ ...p, stoppageCode: e.target.value })) }} className={inputClass} />
          </Field>
          <Field label="Stoppage Name" required error={errors.stoppageName}>
            <input value={form.stoppageName} onChange={(e) => setForm((p) => ({ ...p, stoppageName: e.target.value }))} className={inputClass} />
          </Field>
          <Field label="Location / Address" className="sm:col-span-2">
            <input value={form.location} onChange={(e) => setForm((p) => ({ ...p, location: e.target.value }))} className={inputClass} />
          </Field>
          <Field label="Pickup Time"><input type="time" value={form.pickupTime} onChange={(e) => setForm((p) => ({ ...p, pickupTime: e.target.value }))} className={inputClass} /></Field>
          <Field label="Drop Time" error={errors.dropTime}><input type="time" value={form.dropTime} onChange={(e) => setForm((p) => ({ ...p, dropTime: e.target.value }))} className={inputClass} /></Field>
          <Field label="Distance from Starting Point (KM)"><input type="number" min="0" step="0.1" value={form.distanceFromStartKm} onChange={(e) => setForm((p) => ({ ...p, distanceFromStartKm: e.target.value }))} className={inputClass} /></Field>
          <Field label="Sequence Number" required error={errors.sequenceNumber} hint={form.routeId ? `Route has ${routeStops.length} stoppage(s)` : ''}>
            <input type="number" min="1" value={form.sequenceNumber} onChange={(e) => setForm((p) => ({ ...p, sequenceNumber: e.target.value }))} className={inputClass} />
          </Field>
          <Field label="Description" className="sm:col-span-2"><textarea rows={2} value={form.description} onChange={(e) => setForm((p) => ({ ...p, description: e.target.value }))} className={inputClass} /></Field>
          <Field label="Status"><select value={form.status} onChange={(e) => setForm((p) => ({ ...p, status: e.target.value }))} className={selectClass}><option>Active</option><option>Inactive</option></select></Field>
        </div>
      </Modal>

      <Modal open={!!viewing} onClose={() => setViewing(null)} title="Stoppage Details" subtitle={viewing?.stoppageName} icon={MapPin}
        footer={<button onClick={() => setViewing(null)} className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-bold text-slate-600">Close</button>}>
        {viewing && (
          <div className="grid grid-cols-2 gap-3 text-xs">
            <div><span className="text-slate-500">Code:</span> <span className="font-mono font-bold">{viewing.stoppageCode}</span></div>
            <div><span className="text-slate-500">Branch:</span> <span className="font-semibold">{getBranchName(viewing.branchId)}</span></div>
            <div><span className="text-slate-500">Route:</span> <span className="font-semibold">{getRoute(viewing.routeId)?.routeName || '—'}</span></div>
            <div><span className="text-slate-500">Sequence:</span> <span className="font-bold">{viewing.sequenceNumber}</span></div>
            <div className="col-span-2"><span className="text-slate-500">Location:</span> <span className="font-semibold">{viewing.location || '—'}</span></div>
            <div><span className="text-slate-500">Pickup:</span> <span className="font-semibold">{viewing.pickupTime || '—'}</span></div>
            <div><span className="text-slate-500">Drop:</span> <span className="font-semibold">{viewing.dropTime || '—'}</span></div>
            <div><span className="text-slate-500">Distance:</span> <span className="font-semibold">{viewing.distanceFromStartKm ?? '—'} KM</span></div>
            <div><span className="text-slate-500">Status:</span> <StatusBadge status={viewing.status} /></div>
            {viewing.description && <div className="col-span-2"><span className="text-slate-500">Description:</span> <p className="mt-1 text-slate-700">{viewing.description}</p></div>}
          </div>
        )}
      </Modal>

      <ConfirmDialog open={!!deleting} onClose={() => setDeleting(null)} onConfirm={confirmDelete} title="Delete Stoppage?"
        message={deleting ? `Delete "${deleting.stoppageName}"? Student allocations linked to this stoppage will be deactivated.` : ''} confirmLabel="Delete" />
      <ToastHost toast={toast} onClose={clearToast} />
    </div>
  )
}
