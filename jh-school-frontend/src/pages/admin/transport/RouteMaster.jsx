import { useEffect, useMemo, useState } from 'react'
import { Link, useOutletContext, useSearchParams } from 'react-router-dom'
import { Edit, Eye, MapPin, Plus, Power, Route, Trash2 } from 'lucide-react'
import { adminBranches } from '../../../data/adminData'
import {
  addRoute,
  deleteRoute,
  getActiveAssignmentForRoute,
  getBranchName,
  getStoppagesForRoute,
  getVehicle,
  updateRoute,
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
  routeCode: '',
  routeName: '',
  startingPoint: '',
  endingPoint: '',
  totalDistanceKm: '',
  estimatedTravelTime: '',
  description: '',
  status: 'Active',
}

function genRouteCode(branchId, routes) {
  const branch = adminBranches.find((b) => b.id === branchId)
  const prefix = branch ? branch.code.replace(/[^A-Z]/g, '').slice(0, 3) || 'RT' : 'RT'
  const nums = routes
    .filter((r) => r.branchId === branchId)
    .map((r) => parseInt(String(r.routeCode).replace(/\D/g, ''), 10))
    .filter((n) => !Number.isNaN(n))
  const next = (nums.length ? Math.max(...nums) : 0) + 1
  return `${prefix}-R${String(next).padStart(2, '0')}`
}

export function RouteMaster() {
  const outletCtx = useOutletContext() || {}
  const globalBranch = outletCtx.selectedBranch || 'all'
  const store = useTransportStore()
  const { toast, notify, clearToast } = useToast()
  const [searchParams, setSearchParams] = useSearchParams()

  const [search, setSearch] = useState('')
  const [branchFilter, setBranchFilter] = useState(globalBranch)
  const [statusFilter, setStatusFilter] = useState('All')
  const [page, setPage] = useState(1)
  const [modalOpen, setModalOpen] = useState(false)
  const [editing, setEditing] = useState(null)
  const [viewing, setViewing] = useState(null)
  const [deleting, setDeleting] = useState(null)
  const [form, setForm] = useState(emptyForm)
  const [errors, setErrors] = useState({})
  const [autoCode, setAutoCode] = useState(true)

  useEffect(() => {
    setBranchFilter(globalBranch)
  }, [globalBranch])
  useEffect(() => {
    if (searchParams.get('action') === 'add') setModalOpen(true)
  }, [searchParams])
  useEffect(() => {
    setPage(1)
  }, [search, branchFilter, statusFilter])

  const branches = adminBranches.filter((b) => b.id !== 'all')

  const rows = useMemo(() => {
    const q = search.trim().toLowerCase()
    return store.routes
      .map((r) => {
        const stops = getStoppagesForRoute(r.id)
        const asn = getActiveAssignmentForRoute(r.id)
        const vehicle = asn ? getVehicle(asn.vehicleId) : null
        return { ...r, stoppageCount: stops.length, stops, assignedVehicle: vehicle, assignment: asn }
      })
      .filter((r) => {
        if (branchFilter !== 'all' && r.branchId !== branchFilter) return false
        if (statusFilter !== 'All' && r.status !== statusFilter) return false
        if (q && !`${r.routeName} ${r.routeCode}`.toLowerCase().includes(q)) return false
        return true
      })
      .sort((a, b) => a.routeName.localeCompare(b.routeName))
  }, [store.routes, store.stoppages, store.assignments, store.vehicles, search, branchFilter, statusFilter])

  const totalPages = Math.max(1, Math.ceil(rows.length / PAGE_SIZE))
  const safePage = Math.min(page, totalPages)
  const pageRows = rows.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE)

  const openAdd = () => {
    setEditing(null)
    const bid = branchFilter !== 'all' ? branchFilter : branches[0]?.id || ''
    setForm({ ...emptyForm, branchId: bid, routeCode: genRouteCode(bid, store.routes) })
    setAutoCode(true)
    setErrors({})
    setModalOpen(true)
  }
  const openEdit = (r) => {
    setEditing(r)
    setForm({
      branchId: r.branchId,
      routeCode: r.routeCode,
      routeName: r.routeName,
      startingPoint: r.startingPoint,
      endingPoint: r.endingPoint,
      totalDistanceKm: r.totalDistanceKm ?? '',
      estimatedTravelTime: r.estimatedTravelTime || '',
      description: r.description || '',
      status: r.status,
    })
    setAutoCode(false)
    setErrors({})
    setModalOpen(true)
  }
  const closeModal = () => {
    setModalOpen(false)
    setEditing(null)
    if (searchParams.get('action')) {
      const p = new URLSearchParams(searchParams)
      p.delete('action')
      setSearchParams(p, { replace: true })
    }
  }

  const validate = () => {
    const e = {}
    if (!form.branchId) e.branchId = 'Branch is required'
    if (!form.routeCode.trim()) e.routeCode = 'Route code is required'
    if (!form.routeName.trim()) e.routeName = 'Route name is required'
    if (!form.startingPoint.trim()) e.startingPoint = 'Starting point is required'
    if (!form.endingPoint.trim()) e.endingPoint = 'Ending point is required'
    const dup = store.routes.find(
      (r) => r.id !== editing?.id && r.branchId === form.branchId && r.routeCode.trim().toLowerCase() === form.routeCode.trim().toLowerCase(),
    )
    if (dup) e.routeCode = 'Duplicate route code within the same branch'
    setErrors(e)
    return Object.keys(e).length === 0
  }

  const save = () => {
    if (!validate()) {
      notify('Please fix validation errors', 'error')
      return
    }
    const payload = {
      ...form,
      routeCode: form.routeCode.trim().toUpperCase(),
      routeName: form.routeName.trim(),
      totalDistanceKm: form.totalDistanceKm === '' ? 0 : Number(form.totalDistanceKm),
    }
    if (editing) {
      updateRoute(editing.id, payload)
      notify('Route updated successfully')
    } else {
      addRoute(payload)
      notify('Route created successfully')
    }
    closeModal()
  }

  const confirmDelete = () => {
    if (!deleting) return
    deleteRoute(deleting.id)
    notify(`Route "${deleting.routeName}" deleted`)
    setDeleting(null)
  }

  const toggleStatus = (r) => {
    updateRoute(r.id, { status: r.status === 'Active' ? 'Inactive' : 'Active' })
    notify(`Route ${r.status === 'Active' ? 'deactivated' : 'activated'}`)
  }

  const onBranchChange = (bid) => {
    setForm((p) => ({ ...p, branchId: bid, routeCode: autoCode && !editing ? genRouteCode(bid, store.routes) : p.routeCode }))
  }

  const stats = {
    total: store.routes.length,
    active: store.routes.filter((r) => r.status === 'Active').length,
    inactive: store.routes.filter((r) => r.status !== 'Active').length,
    stops: store.stoppages.length,
  }

  return (
    <div className="space-y-5 max-w-7xl mx-auto">
      <PageHeader icon={Route} title="Route Master" subtitle="Create and manage school transportation routes">
        <button type="button" onClick={openAdd} className="inline-flex items-center gap-2 rounded-xl bg-emerald-800 px-4 py-2.5 text-xs font-semibold text-white hover:bg-emerald-900">
          <Plus className="h-4 w-4" /> Add Route
        </button>
      </PageHeader>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <SummaryCard label="Total Routes" value={stats.total} icon={Route} tone="emerald" />
        <SummaryCard label="Active Routes" value={stats.active} icon={Route} tone="blue" />
        <SummaryCard label="Inactive Routes" value={stats.inactive} icon={Route} tone="slate" />
        <SummaryCard label="Total Stoppages" value={stats.stops} icon={MapPin} tone="gold" />
      </div>

      <Panel className="p-4">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
          <SearchBox value={search} onChange={setSearch} placeholder="Search by route name or code..." />
          <select value={branchFilter} onChange={(e) => setBranchFilter(e.target.value)} className={selectClass}>
            <option value="all">All Branches</option>
            {branches.map((b) => <option key={b.id} value={b.id}>{b.shortName || b.name}</option>)}
          </select>
          <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} className={selectClass}>
            <option value="All">All Status</option>
            <option value="Active">Active</option>
            <option value="Inactive">Inactive</option>
          </select>
          <button type="button" onClick={() => { setSearch(''); setBranchFilter(globalBranch); setStatusFilter('All') }} className="rounded-xl border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50">Reset</button>
        </div>
      </Panel>

      <Panel>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs min-w-[1100px]">
            <thead className="bg-slate-50 text-slate-600 border-b border-slate-200">
              <tr>
                <th className="p-3">S.No</th>
                <th className="p-3">Route Code</th>
                <th className="p-3">Route Name</th>
                <th className="p-3">Branch</th>
                <th className="p-3">Starting Point</th>
                <th className="p-3">Ending Point</th>
                <th className="p-3 text-center">Stoppages</th>
                <th className="p-3">Distance (KM)</th>
                <th className="p-3">Travel Time</th>
                <th className="p-3">Assigned Vehicle</th>
                <th className="p-3">Status</th>
                <th className="p-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {pageRows.length === 0 && (
                <tr><td colSpan={12}><EmptyState title="No routes found" message="Add a route or adjust filters." action={<button onClick={openAdd} className="rounded-xl bg-emerald-800 px-4 py-2 text-xs font-bold text-white">Add Route</button>} /></td></tr>
              )}
              {pageRows.map((r, i) => (
                <tr key={r.id} className="hover:bg-slate-50/70">
                  <td className="p-3 text-slate-500">{(safePage - 1) * PAGE_SIZE + i + 1}</td>
                  <td className="p-3 font-mono font-semibold text-emerald-800">{r.routeCode}</td>
                  <td className="p-3 font-semibold text-slate-900">{r.routeName}</td>
                  <td className="p-3">{getBranchName(r.branchId)}</td>
                  <td className="p-3">{r.startingPoint}</td>
                  <td className="p-3">{r.endingPoint}</td>
                  <td className="p-3 text-center font-semibold">{r.stoppageCount}</td>
                  <td className="p-3">{r.totalDistanceKm || '—'}</td>
                  <td className="p-3">{r.estimatedTravelTime || '—'}</td>
                  <td className="p-3">{r.assignedVehicle ? <span className="font-semibold text-slate-800">{r.assignedVehicle.vehicleNumber}</span> : <span className="text-slate-400">Unassigned</span>}</td>
                  <td className="p-3"><StatusBadge status={r.status} /></td>
                  <td className="p-3">
                    <div className="flex justify-end gap-1">
                      <button title="View" onClick={() => setViewing(r)} className="p-1.5 rounded-lg hover:bg-slate-100 text-slate-600"><Eye className="h-4 w-4" /></button>
                      <button title="Edit" onClick={() => openEdit(r)} className="p-1.5 rounded-lg hover:bg-slate-100 text-blue-700"><Edit className="h-4 w-4" /></button>
                      <button title={r.status === 'Active' ? 'Deactivate' : 'Activate'} onClick={() => toggleStatus(r)} className="p-1.5 rounded-lg hover:bg-emerald-50 text-emerald-700"><Power className="h-4 w-4" /></button>
                      <button title="Delete" onClick={() => setDeleting(r)} className="p-1.5 rounded-lg hover:bg-rose-50 text-rose-600"><Trash2 className="h-4 w-4" /></button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <Paginator page={safePage} setPage={setPage} total={rows.length} pageSize={PAGE_SIZE} label="routes" />
      </Panel>

      <Modal open={modalOpen} onClose={closeModal} title={editing ? 'Edit Route' : 'Add Route'} icon={Route} size="lg"
        footer={<><button onClick={closeModal} className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-bold text-slate-600">Cancel</button><button onClick={save} className="rounded-xl bg-emerald-800 px-4 py-2 text-xs font-bold text-white">Save Route</button></>}>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <Field label="Branch" required error={errors.branchId}>
            <select value={form.branchId} onChange={(e) => onBranchChange(e.target.value)} className={selectClass} disabled={!!editing}>
              <option value="">Select branch</option>
              {branches.map((b) => <option key={b.id} value={b.id}>{b.shortName || b.name}</option>)}
            </select>
          </Field>
          <Field label="Route Code" required error={errors.routeCode} hint={autoCode && !editing ? 'Auto-generated (you can edit)' : ''}>
            <input value={form.routeCode} onChange={(e) => { setAutoCode(false); setForm((p) => ({ ...p, routeCode: e.target.value })) }} className={inputClass} />
          </Field>
          <Field label="Route Name" required error={errors.routeName} className="sm:col-span-2">
            <input value={form.routeName} onChange={(e) => setForm((p) => ({ ...p, routeName: e.target.value }))} className={inputClass} />
          </Field>
          <Field label="Starting Point" required error={errors.startingPoint}>
            <input value={form.startingPoint} onChange={(e) => setForm((p) => ({ ...p, startingPoint: e.target.value }))} className={inputClass} />
          </Field>
          <Field label="Ending Point" required error={errors.endingPoint}>
            <input value={form.endingPoint} onChange={(e) => setForm((p) => ({ ...p, endingPoint: e.target.value }))} className={inputClass} />
          </Field>
          <Field label="Total Distance (KM)">
            <input type="number" min="0" step="0.1" value={form.totalDistanceKm} onChange={(e) => setForm((p) => ({ ...p, totalDistanceKm: e.target.value }))} className={inputClass} />
          </Field>
          <Field label="Estimated Travel Time">
            <input value={form.estimatedTravelTime} onChange={(e) => setForm((p) => ({ ...p, estimatedTravelTime: e.target.value }))} className={inputClass} placeholder="e.g. 45 mins" />
          </Field>
          <Field label="Description" className="sm:col-span-2">
            <textarea rows={2} value={form.description} onChange={(e) => setForm((p) => ({ ...p, description: e.target.value }))} className={inputClass} />
          </Field>
          <Field label="Status">
            <select value={form.status} onChange={(e) => setForm((p) => ({ ...p, status: e.target.value }))} className={selectClass}>
              <option>Active</option><option>Inactive</option>
            </select>
          </Field>
        </div>
        {!editing && <p className="mt-3 text-[11px] text-slate-500">Stoppages can be added for this route from the <span className="font-semibold">Stoppage</span> module after saving.</p>}
      </Modal>

      <Modal open={!!viewing} onClose={() => setViewing(null)} title="Route Details" subtitle={viewing?.routeName} icon={Route} size="lg"
        footer={<button onClick={() => setViewing(null)} className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-bold text-slate-600">Close</button>}>
        {viewing && (() => {
          const stops = getStoppagesForRoute(viewing.id)
          const asn = getActiveAssignmentForRoute(viewing.id)
          const veh = asn ? getVehicle(asn.vehicleId) : null
          return (
            <div className="space-y-4 text-xs">
              <div className="grid grid-cols-2 gap-3">
                <div><span className="text-slate-500">Route Code:</span> <span className="font-bold text-slate-900">{viewing.routeCode}</span></div>
                <div><span className="text-slate-500">Branch:</span> <span className="font-semibold">{getBranchName(viewing.branchId)}</span></div>
                <div><span className="text-slate-500">From:</span> <span className="font-semibold">{viewing.startingPoint}</span></div>
                <div><span className="text-slate-500">To:</span> <span className="font-semibold">{viewing.endingPoint}</span></div>
                <div><span className="text-slate-500">Distance:</span> <span className="font-semibold">{viewing.totalDistanceKm || '—'} KM</span></div>
                <div><span className="text-slate-500">Travel Time:</span> <span className="font-semibold">{viewing.estimatedTravelTime || '—'}</span></div>
                <div><span className="text-slate-500">Status:</span> <StatusBadge status={viewing.status} /></div>
                <div><span className="text-slate-500">Total Stoppages:</span> <span className="font-bold">{stops.length}</span></div>
              </div>
              <div className="rounded-xl border border-slate-200 p-3">
                <p className="font-bold text-slate-800 mb-1">Assigned Vehicle</p>
                {veh ? <p className="text-slate-700">{veh.vehicleNumber} — {veh.vehicleName} ({veh.vehicleType}) {asn?.driverName ? `• Driver: ${asn.driverName}` : ''}</p> : <p className="text-slate-400">No active vehicle assigned.</p>}
              </div>
              <div className="rounded-xl border border-slate-200 p-3">
                <div className="flex items-center justify-between mb-2">
                  <p className="font-bold text-slate-800">Stoppages (in sequence)</p>
                  <Link to={`/admin/transport/stoppage?route=${viewing.id}`} className="text-emerald-700 font-semibold hover:underline">Manage Stoppages</Link>
                </div>
                {stops.length === 0 ? <p className="text-slate-400">No stoppages added yet.</p> : (
                  <ol className="space-y-1 list-decimal list-inside">
                    {stops.map((s) => <li key={s.id} className="text-slate-700"><span className="font-semibold">{s.stoppageName}</span> <span className="text-slate-500">({s.pickupTime} / {s.dropTime})</span></li>)}
                  </ol>
                )}
              </div>
              {viewing.description && <div><p className="font-bold text-slate-800 mb-1">Description</p><p className="text-slate-600">{viewing.description}</p></div>}
            </div>
          )
        })()}
      </Modal>

      <ConfirmDialog open={!!deleting} onClose={() => setDeleting(null)} onConfirm={confirmDelete} title="Delete Route?"
        message={deleting ? `Delete "${deleting.routeName}"? Related stoppages will be removed and linked assignments/allocations will be deactivated.` : ''} confirmLabel="Delete" />
      <ToastHost toast={toast} onClose={clearToast} />
    </div>
  )
}
