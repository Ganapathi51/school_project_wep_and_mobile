import { useEffect, useMemo, useState } from 'react'
import { useOutletContext, useSearchParams } from 'react-router-dom'
import { AlertTriangle, Bus, Edit, Eye, Plus, Trash2, UserPlus, Users } from 'lucide-react'
import { adminBranches } from '../../../data/adminData'
import { pickupDropOptions } from '../../../data/transportData'
import { directoryClasses, directorySections } from '../../../data/studentDirectoryData'
import {
  addAssignment,
  addStudentAllocationsBulk,
  getAcademicYears,
  getAllocationsForVehicle,
  getAllocationsForVehicleTrip,
  getBranchName,
  getDriver,
  getDrivers,
  getRoute,
  getStoppage,
  getStoppagesForRoute,
  getStudent,
  getStudents,
  getVehicle,
  getVehicleCapacityInfo,
  hasOverlappingAssignment,
  removeAssignment,
  removeStudentAllocation,
  setStudentTransportControl,
  updateAssignment,
  useTransportStore,
} from '../../../data/transportStore'
import { TransportAccessBadge } from './TransportFeeControl'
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
const emptyAssign = { branchId: '', routeId: '', vehicleId: '', driverId: '', startDate: '', endDate: '', status: 'Active', remarks: '' }

export function AssignVehicle() {
  const outletCtx = useOutletContext() || {}
  const globalBranch = outletCtx.selectedBranch || 'all'
  const store = useTransportStore()
  const { toast, notify, clearToast } = useToast()
  const [searchParams] = useSearchParams()

  const [branchFilter, setBranchFilter] = useState(globalBranch)
  const [routeFilter, setRouteFilter] = useState('All')
  const [vehicleFilter, setVehicleFilter] = useState('All')
  const [driverFilter, setDriverFilter] = useState('All')
  const [statusFilter, setStatusFilter] = useState('All')
  const [search, setSearch] = useState('')
  const [page, setPage] = useState(1)

  const [modalOpen, setModalOpen] = useState(false)
  const [editing, setEditing] = useState(null)
  const [viewing, setViewing] = useState(null)
  const [removing, setRemoving] = useState(null)
  const [form, setForm] = useState(emptyAssign)
  const [errors, setErrors] = useState({})
  const [confirmReplace, setConfirmReplace] = useState(null) // { payload }

  // Student allocation state
  const [allocAssign, setAllocAssign] = useState(null)
  const [allocClass, setAllocClass] = useState('All')
  const [allocSection, setAllocSection] = useState('All')
  const [allocSearch, setAllocSearch] = useState('')
  const [selectedStudentIds, setSelectedStudentIds] = useState([])
  const [allocStoppageId, setAllocStoppageId] = useState('')
  const [allocPickupDrop, setAllocPickupDrop] = useState('Both')
  const [allocTripNumber, setAllocTripNumber] = useState(1)
  const [allocYear, setAllocYear] = useState(getAcademicYears()[0] || '2026-2027')
  const [allocStart, setAllocStart] = useState('')
  const [allocEnd, setAllocEnd] = useState('')
  const [removingAlloc, setRemovingAlloc] = useState(null)

  useEffect(() => setBranchFilter(globalBranch), [globalBranch])
  useEffect(() => setPage(1), [branchFilter, routeFilter, vehicleFilter, driverFilter, statusFilter, search])

  const branches = adminBranches.filter((b) => b.id !== 'all')
  const drivers = getDrivers()

  const rows = useMemo(() => {
    const q = search.trim().toLowerCase()
    return store.assignments
      .map((a) => {
        const route = getRoute(a.routeId)
        const vehicle = getVehicle(a.vehicleId)
        const driver = getDriver(a.driverId)
        const assignedStudents = getAllocationsForVehicle(a.vehicleId).filter((al) => al.routeId === a.routeId).length
        return { ...a, route, vehicle, driver, assignedStudents }
      })
      .filter((a) => {
        if (branchFilter !== 'all' && a.branchId !== branchFilter) return false
        if (routeFilter !== 'All' && a.routeId !== routeFilter) return false
        if (vehicleFilter !== 'All' && a.vehicleId !== vehicleFilter) return false
        if (driverFilter !== 'All' && a.driverId !== driverFilter) return false
        if (statusFilter !== 'All' && a.status !== statusFilter) return false
        if (q && !`${a.route?.routeName || ''} ${a.vehicle?.vehicleNumber || ''} ${a.driver?.name || a.driverName || ''}`.toLowerCase().includes(q)) return false
        return true
      })
      .sort((a, b) => (a.status === 'Active' ? 0 : 1) - (b.status === 'Active' ? 0 : 1))
  }, [store.assignments, store.studentAllocations, store.vehicles, store.routes, store.drivers, branchFilter, routeFilter, vehicleFilter, driverFilter, statusFilter, search])

  const safePage = Math.min(page, Math.max(1, Math.ceil(rows.length / PAGE_SIZE)))
  const pageRows = rows.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE)

  const routesForBranch = (bid) => store.routes.filter((r) => r.branchId === bid && r.status === 'Active')
  const vehiclesForBranch = (bid) => store.vehicles.filter((v) => v.branchId === bid && v.status === 'Active')
  const driversForBranch = (bid) => drivers.filter((d) => (d.branchId === bid || d.branchId === 'all' || d.source === 'mock') && d.status === 'Active')

  const openAdd = () => {
    const bid = branchFilter !== 'all' ? branchFilter : branches[0]?.id || ''
    setForm({ ...emptyAssign, branchId: bid })
    setEditing(null); setErrors({}); setModalOpen(true)
  }
  const openEdit = (a) => {
    setEditing(a)
    setForm({
      branchId: a.branchId, routeId: a.routeId, vehicleId: a.vehicleId, driverId: a.driverId,
      startDate: a.startDate || '', endDate: a.endDate || '', status: a.status, remarks: a.remarks || '',
    })
    setErrors({}); setModalOpen(true)
  }
  const closeModal = () => { setModalOpen(false); setEditing(null); setConfirmReplace(null) }

  const validate = () => {
    const e = {}
    if (!form.branchId) e.branchId = 'Branch is required'
    if (!form.routeId) e.routeId = 'Route is required'
    if (!form.vehicleId) e.vehicleId = 'Vehicle is required'
    if (!form.driverId) e.driverId = 'Driver is required'
    if (!form.startDate) e.startDate = 'Start date is required'
    if (form.startDate && form.endDate && form.endDate < form.startDate) e.endDate = 'End date cannot be earlier than start date'
    setErrors(e)
    return Object.keys(e).length === 0
  }

  const doSave = (payload) => {
    const driver = getDriver(payload.driverId)
    const full = { ...payload, driverName: driver?.name || '', driverContact: driver?.mobile || '' }
    if (editing) { updateAssignment(editing.id, full); notify('Assignment updated') }
    else { addAssignment(full); notify('Vehicle assigned successfully') }
    closeModal()
  }

  const save = () => {
    if (!validate()) { notify('Please fix validation errors', 'error'); return }
    const conflicts = hasOverlappingAssignment({ ...form, ignoreId: editing?.id })
    if (conflicts.vehicleConflict || conflicts.driverConflict) {
      const parts = []
      if (conflicts.vehicleConflict) parts.push(`Vehicle already assigned to "${getRoute(conflicts.vehicleConflict.routeId)?.routeName || 'another route'}"`)
      if (conflicts.driverConflict) parts.push(`Driver already assigned to "${getRoute(conflicts.driverConflict.routeId)?.routeName || 'another route'}"`)
      notify(parts.join('. '), 'error')
      return
    }
    // Replacement confirmation if changing vehicle/driver on edit
    if (editing && (form.vehicleId !== editing.vehicleId || form.driverId !== editing.driverId)) {
      setConfirmReplace(form)
      return
    }
    doSave(form)
  }

  const confirmRemove = () => {
    if (!removing) return
    removeAssignment(removing.id)
    notify('Assignment removed')
    setRemoving(null)
  }

  // Student allocation helpers
  const openAlloc = (a) => {
    setAllocAssign(a)
    setAllocClass('All'); setAllocSection('All'); setAllocSearch(''); setSelectedStudentIds([])
    const stops = getStoppagesForRoute(a.routeId)
    setAllocStoppageId(stops[0]?.id || '')
    setAllocPickupDrop('Both'); setAllocTripNumber(1); setAllocYear(getAcademicYears()[0] || '2026-2027')
    setAllocStart(a.startDate || ''); setAllocEnd('')
  }
  const closeAlloc = () => setAllocAssign(null)

  const allocVehicle = allocAssign ? getVehicle(allocAssign.vehicleId) : null
  const allocVehicleCap = allocVehicle ? getVehicleCapacityInfo(allocVehicle, store.studentAllocations) : null
  const allocRouteStops = allocAssign ? getStoppagesForRoute(allocAssign.routeId) : []
  const assignedAllocations = allocAssign
    ? store.studentAllocations.filter((al) => al.routeId === allocAssign.routeId && al.vehicleId === allocAssign.vehicleId && al.status === 'Active')
    : []
  const allocatedCount = assignedAllocations.length
  const totalVehicleCap = allocVehicleCap ? allocVehicleCap.totalCapacity : 0
  const availableSeats = allocVehicleCap ? allocVehicleCap.availableSeats : 0
  const currentTripAllocated = allocVehicle
    ? getAllocationsForVehicleTrip(allocVehicle.id, allocTripNumber).length
    : 0
  const perTripCap = allocVehicleCap ? allocVehicleCap.capacityPerTrip : 30
  const availableSeatsInTrip = Math.max(0, perTripCap - currentTripAllocated)

  const eligibleStudents = useMemo(() => {
    if (!allocAssign) return []
    const q = allocSearch.trim().toLowerCase()
    return getStudents().filter((s) => {
      if (s.status === 'Deactivated') return false
      if (allocAssign.branchId && s.branchId !== allocAssign.branchId) return false
      if (allocClass !== 'All' && s.class !== allocClass) return false
      if (allocSection !== 'All' && s.section !== allocSection) return false
      if (q && !`${s.name} ${s.admissionNo} ${s.id}`.toLowerCase().includes(q)) return false
      return true
    })
  }, [allocAssign, allocClass, allocSection, allocSearch])

  const studentHasActiveAlloc = (studentId, year) =>
    store.studentAllocations.some((al) => al.studentId === studentId && al.academicYear === year && al.status === 'Active')

  const toggleStudent = (id) => {
    setSelectedStudentIds((prev) => prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id])
  }

  const allocateSelected = () => {
    if (!allocAssign) return
    if (selectedStudentIds.length === 0) { notify('Select at least one student', 'error'); return }
    if (!allocStoppageId) { notify('Select a stoppage', 'error'); return }
    if (!allocRouteStops.some((s) => s.id === allocStoppageId)) { notify('Student must be assigned to a stoppage belonging to the selected route', 'error'); return }
    if (allocVehicle && !allocRouteStops.length) { notify('Add stoppages to this route before allocating students', 'error'); return }
    if (currentTripAllocated + selectedStudentIds.length > perTripCap) {
      notify(`Cannot allocate: Trip ${allocTripNumber} is limited to ${perTripCap} students (${availableSeatsInTrip} available). Select another trip or add trips in Vehicle Master.`, 'error')
      return
    }
    if (allocatedCount + selectedStudentIds.length > totalVehicleCap) { notify('Cannot allocate: exceeds vehicle total trip capacity', 'error'); return }
    const dup = selectedStudentIds.find((sid) => studentHasActiveAlloc(sid, allocYear))
    if (dup) { notify(`Student ${getStudent(dup)?.name || dup} already has an active transport allocation for ${allocYear}`, 'error'); return }
    const items = selectedStudentIds.map((sid) => ({
      studentId: sid, routeId: allocAssign.routeId, vehicleId: allocAssign.vehicleId, stoppageId: allocStoppageId,
      pickupDrop: allocPickupDrop, tripNumber: Number(allocTripNumber || 1), academicYear: allocYear, startDate: allocStart || allocAssign.startDate || '', endDate: allocEnd || '', status: 'Active',
    }))
    addStudentAllocationsBulk(items)
    notify(`${items.length} student(s) allocated successfully`)
    setSelectedStudentIds([])
  }

  const confirmRemoveAlloc = () => {
    if (!removingAlloc) return
    removeStudentAllocation(removingAlloc.id)
    notify('Student allocation removed')
    setRemovingAlloc(null)
  }

  const formRoutes = form.branchId ? routesForBranch(form.branchId) : []
  const formVehicles = form.branchId ? vehiclesForBranch(form.branchId) : []
  const formDrivers = form.branchId ? driversForBranch(form.branchId) : []
  const selectedVehicle = form.vehicleId ? getVehicle(form.vehicleId) : null
  const vehicleCurrentAssign = form.vehicleId ? store.assignments.find((a) => a.vehicleId === form.vehicleId && a.status === 'Active' && a.id !== editing?.id) : null

  const stats = {
    total: store.assignments.length,
    active: store.assignments.filter((a) => a.status === 'Active').length,
    inactive: store.assignments.filter((a) => a.status !== 'Active').length,
    allocated: store.studentAllocations.filter((a) => a.status === 'Active').length,
  }

  return (
    <div className="space-y-5 max-w-7xl mx-auto">
      <PageHeader icon={Bus} title="Assign Vehicle" subtitle="Assign vehicles and drivers to routes and allocate students">
        <button type="button" onClick={openAdd} className="inline-flex items-center gap-2 rounded-xl bg-emerald-800 px-4 py-2.5 text-xs font-semibold text-white hover:bg-emerald-900">
          <Plus className="h-4 w-4" /> Assign Vehicle
        </button>
      </PageHeader>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <SummaryCard label="Total Assignments" value={stats.total} icon={Bus} tone="emerald" />
        <SummaryCard label="Active" value={stats.active} icon={Bus} tone="blue" />
        <SummaryCard label="Inactive" value={stats.inactive} icon={Bus} tone="slate" />
        <SummaryCard label="Students Allocated" value={stats.allocated} icon={Users} tone="gold" />
      </div>

      <Panel className="p-4">
        <div className="grid grid-cols-1 md:grid-cols-6 gap-3">
          <SearchBox value={search} onChange={setSearch} placeholder="Search route/vehicle/driver..." className="md:col-span-2" />
          <select value={branchFilter} onChange={(e) => setBranchFilter(e.target.value)} className={selectClass}>
            <option value="all">All Branches</option>
            {branches.map((b) => <option key={b.id} value={b.id}>{b.shortName || b.name}</option>)}
          </select>
          <select value={routeFilter} onChange={(e) => setRouteFilter(e.target.value)} className={selectClass}>
            <option value="All">All Routes</option>
            {store.routes.map((r) => <option key={r.id} value={r.id}>{r.routeName}</option>)}
          </select>
          <select value={vehicleFilter} onChange={(e) => setVehicleFilter(e.target.value)} className={selectClass}>
            <option value="All">All Vehicles</option>
            {store.vehicles.map((v) => <option key={v.id} value={v.id}>{v.vehicleNumber}</option>)}
          </select>
          <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} className={selectClass}>
            <option value="All">All Status</option><option value="Active">Active</option><option value="Inactive">Inactive</option>
          </select>
        </div>
        <div className="mt-2 grid grid-cols-1 md:grid-cols-4 gap-3">
          <select value={driverFilter} onChange={(e) => setDriverFilter(e.target.value)} className={selectClass}>
            <option value="All">All Drivers</option>
            {drivers.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
          </select>
          <button type="button" onClick={() => { setBranchFilter(globalBranch); setRouteFilter('All'); setVehicleFilter('All'); setDriverFilter('All'); setStatusFilter('All'); setSearch('') }} className="rounded-xl border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50">Reset Filters</button>
        </div>
      </Panel>

      <Panel>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs min-w-[1300px]">
            <thead className="bg-slate-50 text-slate-600 border-b border-slate-200">
              <tr>
                <th className="p-3">S.No</th>
                <th className="p-3">Branch</th>
                <th className="p-3">Route</th>
                <th className="p-3">Vehicle</th>
                <th className="p-3">Type</th>
                <th className="p-3 text-center">Seats</th>
                <th className="p-3">Driver</th>
                <th className="p-3">Contact</th>
                <th className="p-3">Start</th>
                <th className="p-3">End</th>
                <th className="p-3 text-center">Students</th>
                <th className="p-3">Status</th>
                <th className="p-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {pageRows.length === 0 && <tr><td colSpan={13}><EmptyState title="No assignments found" message="Assign a vehicle to a route." action={<button onClick={openAdd} className="rounded-xl bg-emerald-800 px-4 py-2 text-xs font-bold text-white">Assign Vehicle</button>} /></td></tr>}
              {pageRows.map((a, i) => (
                <tr key={a.id} className="hover:bg-slate-50/70">
                  <td className="p-3 text-slate-500">{(safePage - 1) * PAGE_SIZE + i + 1}</td>
                  <td className="p-3">{getBranchName(a.branchId)}</td>
                  <td className="p-3 font-semibold text-slate-900">{a.route?.routeName || '—'}</td>
                  <td className="p-3 font-mono font-semibold text-emerald-800">{a.vehicle?.vehicleNumber || '—'}</td>
                  <td className="p-3">{a.vehicle?.vehicleType || '—'}</td>
                  <td className="p-3 text-center">{a.vehicle?.seatingCapacity ?? '—'}</td>
                  <td className="p-3">{a.driver?.name || a.driverName || '—'}</td>
                  <td className="p-3">{a.driver?.mobile || a.driverContact || '—'}</td>
                  <td className="p-3">{a.startDate || '—'}</td>
                  <td className="p-3">{a.endDate || '—'}</td>
                  <td className="p-3 text-center font-bold">{a.assignedStudents}</td>
                  <td className="p-3"><StatusBadge status={a.status} /></td>
                  <td className="p-3">
                    <div className="flex justify-end gap-1">
                      <button title="View" onClick={() => setViewing(a)} className="p-1.5 rounded-lg hover:bg-slate-100 text-slate-600"><Eye className="h-4 w-4" /></button>
                      <button title="Edit" onClick={() => openEdit(a)} className="p-1.5 rounded-lg hover:bg-slate-100 text-blue-700"><Edit className="h-4 w-4" /></button>
                      <button title="Allocate Students" onClick={() => openAlloc(a)} className="p-1.5 rounded-lg hover:bg-emerald-50 text-emerald-700"><UserPlus className="h-4 w-4" /></button>
                      <button title="Remove Assignment" onClick={() => setRemoving(a)} className="p-1.5 rounded-lg hover:bg-rose-50 text-rose-600"><Trash2 className="h-4 w-4" /></button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <Paginator page={safePage} setPage={setPage} total={rows.length} pageSize={PAGE_SIZE} label="assignments" />
      </Panel>

      {/* Assign Modal */}
      <Modal open={modalOpen} onClose={closeModal} title={editing ? 'Edit Assignment' : 'Assign Vehicle'} icon={Bus} size="lg"
        footer={<><button onClick={closeModal} className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-bold text-slate-600">Cancel</button><button onClick={save} className="rounded-xl bg-emerald-800 px-4 py-2 text-xs font-bold text-white">Save Assignment</button></>}>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <Field label="Branch" required error={errors.branchId}>
            <select value={form.branchId} onChange={(e) => setForm((p) => ({ ...p, branchId: e.target.value, routeId: '', vehicleId: '', driverId: '' }))} className={selectClass} disabled={!!editing}>
              <option value="">Select branch</option>
              {branches.map((b) => <option key={b.id} value={b.id}>{b.shortName || b.name}</option>)}
            </select>
          </Field>
          <Field label="Route" required error={errors.routeId} hint="Routes depend on selected branch">
            <select value={form.routeId} onChange={(e) => setForm((p) => ({ ...p, routeId: e.target.value }))} className={selectClass} disabled={!form.branchId}>
              <option value="">Select route</option>
              {formRoutes.map((r) => <option key={r.id} value={r.id}>{r.routeName}</option>)}
            </select>
          </Field>
          <Field label="Vehicle" required error={errors.vehicleId} hint="Active vehicles in selected branch">
            <select value={form.vehicleId} onChange={(e) => setForm((p) => ({ ...p, vehicleId: e.target.value }))} className={selectClass} disabled={!form.branchId}>
              <option value="">Select vehicle</option>
              {formVehicles.map((v) => <option key={v.id} value={v.id}>{v.vehicleNumber} — {v.vehicleName}</option>)}
            </select>
          </Field>
          <Field label="Driver" required error={errors.driverId} hint="Active employees with Driver role">
            <select value={form.driverId} onChange={(e) => setForm((p) => ({ ...p, driverId: e.target.value }))} className={selectClass} disabled={!form.branchId}>
              <option value="">Select driver</option>
              {formDrivers.map((d) => <option key={d.id} value={d.id}>{d.name}{d.source === 'mock' ? ' (Mock)' : ''}</option>)}
            </select>
          </Field>
          <Field label="Assignment Start Date" required error={errors.startDate}><input type="date" value={form.startDate} onChange={(e) => setForm((p) => ({ ...p, startDate: e.target.value }))} className={inputClass} /></Field>
          <Field label="Assignment End Date" error={errors.endDate}><input type="date" value={form.endDate} onChange={(e) => setForm((p) => ({ ...p, endDate: e.target.value }))} className={inputClass} /></Field>
          <Field label="Assignment Status"><select value={form.status} onChange={(e) => setForm((p) => ({ ...p, status: e.target.value }))} className={selectClass}><option>Active</option><option>Inactive</option></select></Field>
          <Field label="Remarks"><input value={form.remarks} onChange={(e) => setForm((p) => ({ ...p, remarks: e.target.value }))} className={inputClass} /></Field>
        </div>
        {(selectedVehicle || vehicleCurrentAssign) && (
          <div className="mt-3 rounded-xl border border-slate-200 bg-slate-50 p-3 text-xs space-y-1">
            {selectedVehicle && <p><span className="text-slate-500">Seating Capacity:</span> <span className="font-bold text-slate-900">{selectedVehicle.seatingCapacity}</span></p>}
            {vehicleCurrentAssign && <p className="text-amber-700 flex items-center gap-1"><AlertTriangle className="h-3.5 w-3.5" /> Currently assigned to <b>{getRoute(vehicleCurrentAssign.routeId)?.routeName || 'another route'}</b> (overlapping active assignments are not allowed).</p>}
          </div>
        )}
      </Modal>

      {/* Allocation Modal */}
      <Modal open={!!allocAssign} onClose={closeAlloc} title="Student Allocation" subtitle={allocAssign ? `${getRoute(allocAssign.routeId)?.routeName || ''} • ${getVehicle(allocAssign.vehicleId)?.vehicleNumber || ''}` : ''} icon={Users} size="xl"
        footer={<button onClick={closeAlloc} className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-bold text-slate-600">Close</button>}>
        {allocAssign && (
          <div className="space-y-4 text-xs">
            <div className="flex flex-wrap gap-3">
              <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2"><span className="text-emerald-700">Assigned:</span> <span className="font-bold text-emerald-900">{allocatedCount}</span></div>
              <div className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2"><span className="text-slate-600">Total Capacity:</span> <span className="font-bold">{perTripCap}/trip × {allocVehicleCap?.tripsPerDay || 1} trip(s) = {totalVehicleCap}</span></div>
              <div className={`rounded-xl border px-3 py-2 ${availableSeatsInTrip === 0 ? 'border-rose-200 bg-rose-50 text-rose-700' : 'border-blue-200 bg-blue-50 text-blue-700'}`}><span>Trip {allocTripNumber} Seats Left:</span> <span className="font-bold">{availableSeatsInTrip}/{perTripCap}</span></div>
              <div className={`rounded-xl border px-3 py-2 ${availableSeats === 0 ? 'border-rose-200 bg-rose-50 text-rose-700' : 'border-slate-200 bg-slate-50 text-slate-700'}`}><span>Total Available:</span> <span className="font-bold">{availableSeats}</span></div>
              {availableSeatsInTrip === 0 && <div className="flex items-center gap-1 text-rose-700 font-semibold"><AlertTriangle className="h-4 w-4" /> Trip {allocTripNumber} capacity reached ({perTripCap} max)</div>}
            </div>

            <div className="rounded-xl border border-slate-200 p-3 space-y-3">
              <p className="font-bold text-slate-900">Allocate Students</p>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                <select value={allocClass} onChange={(e) => setAllocClass(e.target.value)} className={selectClass}><option value="All">All Classes</option>{directoryClasses.map((c) => <option key={c} value={c}>{c}</option>)}</select>
                <select value={allocSection} onChange={(e) => setAllocSection(e.target.value)} className={selectClass}><option value="All">All Sections</option>{directorySections.map((s) => <option key={s} value={s}>{s}</option>)}</select>
                <SearchBox value={allocSearch} onChange={setAllocSearch} placeholder="Search by name or admission no..." />
              </div>
              <div className="max-h-40 overflow-auto border border-slate-200 rounded-xl">
                <table className="w-full text-left">
                  <thead className="bg-slate-50 sticky top-0"><tr><th className="p-2 w-8"></th><th className="p-2">Admission No</th><th className="p-2">Name</th><th className="p-2">Class</th><th className="p-2">Section</th></tr></thead>
                  <tbody className="divide-y divide-slate-100">
                    {eligibleStudents.slice(0, 50).map((s) => {
                      const dup = studentHasActiveAlloc(s.id, allocYear)
                      return (
                        <tr key={s.id} className={dup ? 'opacity-50' : ''}>
                          <td className="p-2"><input type="checkbox" checked={selectedStudentIds.includes(s.id)} disabled={dup} onChange={() => toggleStudent(s.id)} /></td>
                          <td className="p-2 font-mono">{s.admissionNo}</td>
                          <td className="p-2 font-semibold">{s.name}</td>
                          <td className="p-2">{s.class}</td>
                          <td className="p-2">{s.section}</td>
                        </tr>
                      )
                    })}
                    {eligibleStudents.length === 0 && <tr><td colSpan={5} className="p-3 text-center text-slate-400">No students match filters.</td></tr>}
                  </tbody>
                </table>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                <Field label="Stoppage" required hint="Must belong to selected route">
                  <select value={allocStoppageId} onChange={(e) => setAllocStoppageId(e.target.value)} className={selectClass}>
                    <option value="">Select stoppage</option>
                    {allocRouteStops.map((s) => <option key={s.id} value={s.id}>{s.stoppageName}</option>)}
                  </select>
                </Field>
                <Field label="Trip Number" required hint={`${perTripCap} students/trip`}>
                  <select value={allocTripNumber} onChange={(e) => setAllocTripNumber(Number(e.target.value))} className={selectClass}>
                    {(allocVehicleCap?.tripBreakdown || [{ tripNumber: 1, allocated: allocatedCount, capacity: perTripCap }]).map((tb) => (
                      <option key={tb.tripNumber} value={tb.tripNumber}>
                        Trip {tb.tripNumber} ({tb.allocated}/{tb.capacity} used)
                      </option>
                    ))}
                  </select>
                </Field>
                <Field label="Pickup / Drop">
                  <select value={allocPickupDrop} onChange={(e) => setAllocPickupDrop(e.target.value)} className={selectClass}>{pickupDropOptions.map((o) => <option key={o}>{o}</option>)}</select>
                </Field>
                <Field label="Academic Year">
                  <select value={allocYear} onChange={(e) => setAllocYear(e.target.value)} className={selectClass}>{getAcademicYears().map((y) => <option key={y}>{y}</option>)}</select>
                </Field>
                <Field label="Start Date"><input type="date" value={allocStart} onChange={(e) => setAllocStart(e.target.value)} className={inputClass} /></Field>
                <Field label="End Date"><input type="date" value={allocEnd} onChange={(e) => setAllocEnd(e.target.value)} className={inputClass} /></Field>
              </div>
              <button type="button" disabled={availableSeatsInTrip === 0 || availableSeats === 0 || selectedStudentIds.length === 0} onClick={allocateSelected} className="rounded-xl bg-emerald-800 px-4 py-2 text-xs font-bold text-white hover:bg-emerald-900 disabled:opacity-40 disabled:cursor-not-allowed">
                Allocate Selected to Trip {allocTripNumber} ({selectedStudentIds.length})
              </button>
            </div>

            <div>
              <p className="font-bold text-slate-900 mb-2">Allocated Students</p>
              <div className="overflow-x-auto border border-slate-200 rounded-xl">
                <table className="w-full text-left min-w-[900px]">
                  <thead className="bg-slate-50"><tr><th className="p-2">S.No</th><th className="p-2">Admission No</th><th className="p-2">Student Name</th><th className="p-2">Class</th><th className="p-2">Section</th><th className="p-2">Parent</th><th className="p-2">Contact</th><th className="p-2">Stoppage</th><th className="p-2">Trip</th><th className="p-2">Pickup</th><th className="p-2">Drop</th><th className="p-2">Status</th><th className="p-2">Bus Access</th><th className="p-2 text-right">Actions</th></tr></thead>
                  <tbody className="divide-y divide-slate-100">
                    {assignedAllocations.length === 0 && <tr><td colSpan={14} className="p-3 text-center text-slate-400">No students allocated yet.</td></tr>}
                    {assignedAllocations.map((al, i) => {
                      const st = getStudent(al.studentId)
                      const sp = getStoppage(al.stoppageId)
                      const acc = al.transportAccess || st?.transportAccess
                      const toggleControl = async (override) => {
                        try {
                          await setStudentTransportControl({
                            studentId: st?.id || al.studentId,
                            admissionNo: st?.admissionNo || al.studentId,
                            override,
                          })
                          notify(`Updated transport access for ${st?.name || al.studentId}.`)
                        } catch (err) {
                          notify(err.message || 'Unable to update transport access.', 'error')
                        }
                      }
                      return (
                        <tr key={al.id}>
                          <td className="p-2">{i + 1}</td>
                          <td className="p-2 font-mono">{st?.admissionNo || al.studentId}</td>
                          <td className="p-2 font-semibold">{st?.name || '—'}</td>
                          <td className="p-2">{st?.class || '—'}</td>
                          <td className="p-2">{st?.section || '—'}</td>
                          <td className="p-2">{st?.parentName || '—'}</td>
                          <td className="p-2">{st?.contact || '—'}</td>
                          <td className="p-2">{sp?.stoppageName || '—'}</td>
                          <td className="p-2 font-semibold text-blue-700">Trip {al.tripNumber || 1}</td>
                          <td className="p-2">{sp?.pickupTime || '—'}</td>
                          <td className="p-2">{sp?.dropTime || '—'}</td>
                          <td className="p-2"><StatusBadge status={al.status} /></td>
                          <td className="p-2"><TransportAccessBadge access={acc} /></td>
                          <td className="p-2 text-right">
                            <div className="inline-flex items-center gap-1">
                              {acc && !acc.canUseTransport && (
                                <button type="button" onClick={() => toggleControl('enabled')} className="rounded-lg bg-emerald-700 px-2 py-1 text-[10px] font-bold text-white hover:bg-emerald-800">Allow</button>
                              )}
                              {acc && acc.canUseTransport && (
                                <button type="button" onClick={() => toggleControl('disabled')} className="rounded-lg bg-rose-600 px-2 py-1 text-[10px] font-bold text-white hover:bg-rose-700">Disable</button>
                              )}
                              <button onClick={() => setRemovingAlloc(al)} className="p-1.5 rounded-lg hover:bg-rose-50 text-rose-600" title="Remove"><Trash2 className="h-4 w-4" /></button>
                            </div>
                          </td>
                        </tr>
                      )
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}
      </Modal>

      {/* View assignment modal */}
      <Modal open={!!viewing} onClose={() => setViewing(null)} title="Assignment Details" icon={Bus} size="lg"
        footer={<button onClick={() => setViewing(null)} className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-bold text-slate-600">Close</button>}>
        {viewing && (
          <div className="space-y-3 text-xs">
            <div className="grid grid-cols-2 gap-3">
              <div><span className="text-slate-500">Branch:</span> <span className="font-semibold">{getBranchName(viewing.branchId)}</span></div>
              <div><span className="text-slate-500">Route:</span> <span className="font-semibold">{viewing.route?.routeName || '—'}</span></div>
              <div><span className="text-slate-500">Vehicle:</span> <span className="font-semibold">{viewing.vehicle?.vehicleNumber || '—'}</span></div>
              <div><span className="text-slate-500">Driver:</span> <span className="font-semibold">{viewing.driver?.name || viewing.driverName || '—'}</span></div>
              <div><span className="text-slate-500">Start:</span> <span className="font-semibold">{viewing.startDate || '—'}</span></div>
              <div><span className="text-slate-500">End:</span> <span className="font-semibold">{viewing.endDate || '—'}</span></div>
              <div><span className="text-slate-500">Students:</span> <span className="font-bold">{viewing.assignedStudents}</span></div>
              <div><span className="text-slate-500">Status:</span> <StatusBadge status={viewing.status} /></div>
            </div>
            {viewing.remarks && <p><span className="text-slate-500">Remarks:</span> {viewing.remarks}</p>}
            <div>
              <p className="font-bold text-slate-900 mb-1">Assignment History</p>
              <ul className="space-y-1">
                {(viewing.history || []).length === 0 && <li className="text-slate-400">No history.</li>}
                {(viewing.history || []).map((h, idx) => (
                  <li key={idx} className="rounded-lg border border-slate-200 bg-slate-50 px-2 py-1.5"><span className="font-semibold">{h.at}</span> — <span className="font-bold">{h.action}:</span> {h.detail}</li>
                ))}
              </ul>
            </div>
          </div>
        )}
      </Modal>

      <ConfirmDialog open={!!removing} onClose={() => setRemoving(null)} onConfirm={confirmRemove} title="Remove Assignment?"
        message={removing ? `Remove assignment for "${removing.route?.routeName}" / ${removing.vehicle?.vehicleNumber}?` : ''} confirmLabel="Remove" />
      <ConfirmDialog open={!!confirmReplace} onClose={() => setConfirmReplace(null)} onConfirm={() => doSave(confirmReplace)} title="Replace Vehicle/Driver?"
        message="You are changing the vehicle or driver for this assignment. Continue?" confirmLabel="Yes, Replace" tone="warning" />
      <ConfirmDialog open={!!removingAlloc} onClose={() => setRemovingAlloc(null)} onConfirm={confirmRemoveAlloc} title="Remove Student Allocation?"
        message={removingAlloc ? `Remove transport allocation for ${getStudent(removingAlloc.studentId)?.name || 'this student'}?` : ''} confirmLabel="Remove" />
      <ToastHost toast={toast} onClose={clearToast} />
    </div>
  )
}
