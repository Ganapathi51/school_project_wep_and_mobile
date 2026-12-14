import { useEffect, useMemo, useState } from 'react'
import { useOutletContext, useSearchParams } from 'react-router-dom'
import { AlertTriangle, Bus, Edit, Eye, Plus, Power, Trash2 } from 'lucide-react'
import { adminBranches } from '../../../data/adminData'
import { vehicleTypes } from '../../../data/transportData'
import {
  addVehicle,
  deleteVehicle,
  getActiveAssignmentForVehicle,
  getBranchName,
  getDriver,
  getDrivers,
  getRoute,
  getVehicleCapacityInfo,
  updateVehicle,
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
const today = new Date().toISOString().slice(0, 10)
const emptyForm = {
  branchId: '',
  vehicleNumber: '',
  vehicleName: '',
  vehicleType: 'Bus',
  registrationNumber: '',
  manufacturingYear: '',
  capacityPerTrip: '30',
  tripsPerDay: '1',
  seatingCapacity: '30',
  vehicleDescription: '',
  vehicleImage: '',
  driverId: '',
  driverName: '',
  driverMobile: '',
  drivingLicenceNumber: '',
  licenceExpiryDate: '',
  insurancePolicyNumber: '',
  insuranceExpiryDate: '',
  fitnessCertificateNumber: '',
  fitnessExpiryDate: '',
  permitNumber: '',
  permitExpiryDate: '',
  pollutionCertificateExpiryDate: '',
  status: 'Active',
}

function daysUntil(dateStr) {
  if (!dateStr) return null
  const d = new Date(dateStr)
  if (Number.isNaN(d.getTime())) return null
  const t = new Date(today)
  return Math.ceil((d - t) / (1000 * 60 * 60 * 24))
}
function expiryTone(days) {
  if (days === null) return null
  if (days < 0) return { label: 'Expired', cls: 'text-rose-700 bg-rose-50 border-rose-200' }
  if (days <= 30) return { label: `Expires in ${days}d`, cls: 'text-amber-700 bg-amber-50 border-amber-200' }
  return null
}

export function VehicleMaster() {
  const outletCtx = useOutletContext() || {}
  const globalBranch = outletCtx.selectedBranch || 'all'
  const store = useTransportStore()
  const { toast, notify, clearToast } = useToast()
  const [searchParams, setSearchParams] = useSearchParams()

  const [search, setSearch] = useState('')
  const [branchFilter, setBranchFilter] = useState(globalBranch)
  const [typeFilter, setTypeFilter] = useState('All')
  const [statusFilter, setStatusFilter] = useState('All')
  const [page, setPage] = useState(1)
  const [modalOpen, setModalOpen] = useState(false)
  const [editing, setEditing] = useState(null)
  const [viewing, setViewing] = useState(null)
  const [deleting, setDeleting] = useState(null)
  const [form, setForm] = useState(emptyForm)
  const [errors, setErrors] = useState({})

  useEffect(() => setBranchFilter(globalBranch), [globalBranch])
  useEffect(() => { if (searchParams.get('action') === 'add') setModalOpen(true) }, [searchParams])
  useEffect(() => setPage(1), [search, branchFilter, typeFilter, statusFilter])

  const branches = adminBranches.filter((b) => b.id !== 'all')
  const allDrivers = getDrivers()

  const rows = useMemo(() => {
    const q = search.trim().toLowerCase()
    return store.vehicles
      .map((v) => {
        const asn = getActiveAssignmentForVehicle(v.id)
        const route = asn ? getRoute(asn.routeId) : null
        const capInfo = getVehicleCapacityInfo(v, store.studentAllocations)
        return { ...v, ...capInfo, assignment: asn, route }
      })
      .filter((v) => {
        if (branchFilter !== 'all' && v.branchId !== branchFilter) return false
        if (typeFilter !== 'All' && v.vehicleType !== typeFilter) return false
        if (statusFilter !== 'All' && v.status !== statusFilter) return false
        if (q && !`${v.vehicleNumber} ${v.registrationNumber}`.toLowerCase().includes(q)) return false
        return true
      })
      .sort((a, b) => a.vehicleNumber.localeCompare(b.vehicleNumber))
  }, [store.vehicles, store.assignments, store.routes, search, branchFilter, typeFilter, statusFilter])

  const totalPages = Math.max(1, Math.ceil(rows.length / PAGE_SIZE))
  const safePage = Math.min(page, totalPages)
  const pageRows = rows.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE)

  const openAdd = () => {
    setEditing(null)
    const bid = branchFilter !== 'all' ? branchFilter : branches[0]?.id || ''
    setForm({ ...emptyForm, branchId: bid })
    setErrors({})
    setModalOpen(true)
  }
  const openEdit = (v) => {
    setEditing(v)
    const capInfo = getVehicleCapacityInfo(v, store.studentAllocations)
    setForm({
      branchId: v.branchId, vehicleNumber: v.vehicleNumber, vehicleName: v.vehicleName, vehicleType: v.vehicleType,
      registrationNumber: v.registrationNumber, manufacturingYear: v.manufacturingYear || '',
      capacityPerTrip: String(capInfo.capacityPerTrip),
      tripsPerDay: String(capInfo.tripsPerDay),
      seatingCapacity: String(capInfo.totalCapacity),
      vehicleDescription: v.vehicleDescription || '', vehicleImage: v.vehicleImage || '',
      driverId: v.driverId || '', driverName: v.driverName || '', driverMobile: v.driverMobile || '',
      drivingLicenceNumber: v.drivingLicenceNumber || '', licenceExpiryDate: v.licenceExpiryDate || '',
      insurancePolicyNumber: v.insurancePolicyNumber || '', insuranceExpiryDate: v.insuranceExpiryDate || '',
      fitnessCertificateNumber: v.fitnessCertificateNumber || '', fitnessExpiryDate: v.fitnessExpiryDate || '',
      permitNumber: v.permitNumber || '', permitExpiryDate: v.permitExpiryDate || '',
      pollutionCertificateExpiryDate: v.pollutionCertificateExpiryDate || '', status: v.status,
    })
    setErrors({})
    setModalOpen(true)
  }
  const closeModal = () => {
    setModalOpen(false); setEditing(null)
    if (searchParams.get('action')) { const p = new URLSearchParams(searchParams); p.delete('action'); setSearchParams(p, { replace: true }) }
  }

  const validate = () => {
    const e = {}
    if (!form.branchId) e.branchId = 'Branch is required'
    if (!form.vehicleNumber.trim()) e.vehicleNumber = 'Vehicle number is required'
    if (!form.vehicleName.trim()) e.vehicleName = 'Vehicle name/model is required'
    if (!form.vehicleType) e.vehicleType = 'Vehicle type is required'
    if (!form.registrationNumber.trim()) e.registrationNumber = 'Registration number is required'
    if (form.capacityPerTrip === '' || Number(form.capacityPerTrip) <= 0) e.capacityPerTrip = 'Capacity per trip must be greater than zero'
    if (form.tripsPerDay === '' || Number(form.tripsPerDay) < 1) e.tripsPerDay = 'Trips per day must be at least 1'
    const dup = store.vehicles.find((v) => v.id !== editing?.id && v.registrationNumber.trim().toLowerCase() === form.registrationNumber.trim().toLowerCase())
    if (dup) e.registrationNumber = 'Duplicate vehicle registration number'
    setErrors(e)
    return Object.keys(e).length === 0
  }
  const save = () => {
    if (!validate()) { notify('Please fix validation errors', 'error'); return }
    const capacityPerTrip = Math.max(1, Math.round(Number(form.capacityPerTrip) || 30))
    const tripsPerDay = Math.max(1, Math.round(Number(form.tripsPerDay) || 1))
    const payload = {
      ...form,
      vehicleNumber: form.vehicleNumber.trim().toUpperCase(),
      registrationNumber: form.registrationNumber.trim().toUpperCase(),
      capacityPerTrip,
      tripsPerDay,
      seatingCapacity: capacityPerTrip * tripsPerDay,
    }
    if (editing) { updateVehicle(editing.id, payload); notify('Vehicle updated successfully') }
    else { addVehicle(payload); notify('Vehicle added successfully') }
    closeModal()
  }
  const confirmDelete = () => {
    if (!deleting) return
    deleteVehicle(deleting.id)
    notify(`Vehicle "${deleting.vehicleNumber}" deleted`)
    setDeleting(null)
  }
  const toggleStatus = (v) => {
    updateVehicle(v.id, { status: v.status === 'Active' ? 'Inactive' : 'Active' })
    notify(`Vehicle ${v.status === 'Active' ? 'deactivated' : 'activated'}`)
  }
  const onImageChange = (e) => {
    const file = e.target.files?.[0]
    if (!file) return
    const url = URL.createObjectURL(file)
    setForm((p) => ({ ...p, vehicleImage: url }))
  }
  const onDriverSelect = (id) => {
    const d = getDriver(id)
    setForm((p) => ({ ...p, driverId: id, driverName: d?.name || '', driverMobile: d?.mobile || '' }))
  }

  const expiryBadges = (v) => {
    const items = [
      ['Insurance', v.insuranceExpiryDate],
      ['Fitness', v.fitnessExpiryDate],
      ['Permit', v.permitExpiryDate],
      ['Pollution', v.pollutionCertificateExpiryDate],
      ['Licence', v.licenceExpiryDate],
    ]
    return items.map(([label, date]) => ({ label, date, tone: expiryTone(daysUntil(date)) })).filter((x) => x.tone)
  }

  const activeFleetVehicles = store.vehicles
    .filter((v) => v.status === 'Active' && (branchFilter === 'all' || v.branchId === branchFilter))
    .map((v) => getVehicleCapacityInfo(v, store.studentAllocations))
  const fleetDailyCapacity = activeFleetVehicles.reduce((sum, c) => sum + c.totalCapacity, 0)
  const fleetAllocated = activeFleetVehicles.reduce((sum, c) => sum + c.allocatedCount, 0)
  const activeVanCount = store.vehicles.filter((v) => v.status === 'Active' && String(v.vehicleType || '').toLowerCase() === 'van' && (branchFilter === 'all' || v.branchId === branchFilter)).length

  const stats = {
    total: store.vehicles.length,
    active: store.vehicles.filter((v) => v.status === 'Active').length,
    vans: activeVanCount,
    fleetDailyCapacity,
    fleetAllocated,
    warnings: store.vehicles.filter((v) => expiryBadges(v).length > 0).length,
  }
  const driverOptions = allDrivers.filter((d) => !form.branchId || d.branchId === form.branchId || d.branchId === 'all' || d.source === 'mock')

  return (
    <div className="space-y-5 max-w-7xl mx-auto">
      <PageHeader icon={Bus} title="Vehicle Master" subtitle="Manage school transport vehicles, trip capacities, and documents">
        <button type="button" onClick={openAdd} className="inline-flex items-center gap-2 rounded-xl bg-emerald-800 px-4 py-2.5 text-xs font-semibold text-white hover:bg-emerald-900">
          <Plus className="h-4 w-4" /> Add Vehicle
        </button>
      </PageHeader>

      <div className="grid grid-cols-2 lg:grid-cols-5 gap-3">
        <SummaryCard label="Total Vehicles" value={stats.total} icon={Bus} tone="emerald" />
        <SummaryCard label="Active Vehicles" value={stats.active} icon={Bus} tone="blue" />
        <SummaryCard label="Active Vans" value={stats.vans} icon={Bus} tone="slate" />
        <SummaryCard label="Fleet Trip Capacity" value={`${stats.fleetAllocated}/${stats.fleetDailyCapacity}`} icon={Bus} tone="gold" />
        <SummaryCard label="Expiry Warnings" value={stats.warnings} icon={AlertTriangle} tone="rose" />
      </div>

      <Panel className="p-4">
        <div className="grid grid-cols-1 md:grid-cols-5 gap-3">
          <SearchBox value={search} onChange={setSearch} placeholder="Search by vehicle or registration no..." />
          <select value={branchFilter} onChange={(e) => setBranchFilter(e.target.value)} className={selectClass}>
            <option value="all">All Branches</option>
            {branches.map((b) => <option key={b.id} value={b.id}>{b.shortName || b.name}</option>)}
          </select>
          <select value={typeFilter} onChange={(e) => setTypeFilter(e.target.value)} className={selectClass}>
            <option value="All">All Types</option>
            {vehicleTypes.map((t) => <option key={t} value={t}>{t}</option>)}
          </select>
          <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} className={selectClass}>
            <option value="All">All Status</option><option value="Active">Active</option><option value="Inactive">Inactive</option>
          </select>
          <button type="button" onClick={() => { setSearch(''); setBranchFilter(globalBranch); setTypeFilter('All'); setStatusFilter('All') }} className="rounded-xl border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50">Reset</button>
        </div>
      </Panel>

      <Panel>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs min-w-[1400px]">
            <thead className="bg-slate-50 text-slate-600 border-b border-slate-200">
              <tr>
                <th className="p-3">S.No</th>
                <th className="p-3">Vehicle Number</th>
                <th className="p-3">Name / Model</th>
                <th className="p-3">Type</th>
                <th className="p-3">Registration No</th>
                <th className="p-3 text-center">Cap / Trip</th>
                <th className="p-3 text-center">Trips</th>
                <th className="p-3 text-center">Total Capacity</th>
                <th className="p-3">Driver</th>
                <th className="p-3">Driver Contact</th>
                <th className="p-3">Insurance Expiry</th>
                <th className="p-3">Fitness Expiry</th>
                <th className="p-3">Assigned Route</th>
                <th className="p-3">Status</th>
                <th className="p-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {pageRows.length === 0 && <tr><td colSpan={15}><EmptyState title="No vehicles found" message="Add a vehicle or adjust filters." action={<button onClick={openAdd} className="rounded-xl bg-emerald-800 px-4 py-2 text-xs font-bold text-white">Add Vehicle</button>} /></td></tr>}
              {pageRows.map((v, i) => {
                const ins = expiryTone(daysUntil(v.insuranceExpiryDate))
                const fit = expiryTone(daysUntil(v.fitnessExpiryDate))
                return (
                  <tr key={v.id} className="hover:bg-slate-50/70">
                    <td className="p-3 text-slate-500">{(safePage - 1) * PAGE_SIZE + i + 1}</td>
                    <td className="p-3 font-mono font-semibold text-emerald-800">{v.vehicleNumber}</td>
                    <td className="p-3 font-semibold text-slate-900">{v.vehicleName}</td>
                    <td className="p-3">{v.vehicleType}</td>
                    <td className="p-3 font-mono">{v.registrationNumber}</td>
                    <td className="p-3 text-center font-semibold">{v.capacityPerTrip}</td>
                    <td className="p-3 text-center font-semibold">{v.tripsPerDay}</td>
                    <td className="p-3 text-center font-bold text-emerald-800">{v.allocatedCount}/{v.totalCapacity}</td>
                    <td className="p-3">{v.driverName || '—'}</td>
                    <td className="p-3">{v.driverMobile || '—'}</td>
                    <td className="p-3">{v.insuranceExpiryDate || '—'} {ins && <span className={`ml-1 inline-block rounded border px-1.5 py-0.5 text-[9px] font-bold ${ins.cls}`}>{ins.label}</span>}</td>
                    <td className="p-3">{v.fitnessExpiryDate || '—'} {fit && <span className={`ml-1 inline-block rounded border px-1.5 py-0.5 text-[9px] font-bold ${fit.cls}`}>{fit.label}</span>}</td>
                    <td className="p-3">{v.route ? <span className="font-semibold text-slate-800">{v.route.routeName}</span> : <span className="text-slate-400">Unassigned</span>}</td>
                    <td className="p-3"><StatusBadge status={v.status} /></td>
                    <td className="p-3">
                      <div className="flex justify-end gap-1">
                        <button title="View" onClick={() => setViewing(v)} className="p-1.5 rounded-lg hover:bg-slate-100 text-slate-600"><Eye className="h-4 w-4" /></button>
                        <button title="Edit" onClick={() => openEdit(v)} className="p-1.5 rounded-lg hover:bg-slate-100 text-blue-700"><Edit className="h-4 w-4" /></button>
                        <button title={v.status === 'Active' ? 'Deactivate' : 'Activate'} onClick={() => toggleStatus(v)} className="p-1.5 rounded-lg hover:bg-emerald-50 text-emerald-700"><Power className="h-4 w-4" /></button>
                        <button title="Delete" onClick={() => setDeleting(v)} className="p-1.5 rounded-lg hover:bg-rose-50 text-rose-600"><Trash2 className="h-4 w-4" /></button>
                      </div>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
        <Paginator page={safePage} setPage={setPage} total={rows.length} pageSize={PAGE_SIZE} label="vehicles" />
      </Panel>

      <Modal open={modalOpen} onClose={closeModal} title={editing ? 'Edit Vehicle' : 'Add Vehicle'} icon={Bus} size="xl"
        footer={<><button onClick={closeModal} className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-bold text-slate-600">Cancel</button><button onClick={save} className="rounded-xl bg-emerald-800 px-4 py-2 text-xs font-bold text-white">Save Vehicle</button></>}>
        <div className="space-y-4">
          <div>
            <p className="text-xs font-bold text-emerald-800 mb-2">Basic Details</p>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              <Field label="Branch" required error={errors.branchId}>
                <select value={form.branchId} onChange={(e) => setForm((p) => ({ ...p, branchId: e.target.value }))} className={selectClass} disabled={!!editing}>
                  <option value="">Select branch</option>
                  {branches.map((b) => <option key={b.id} value={b.id}>{b.shortName || b.name}</option>)}
                </select>
              </Field>
              <Field label="Vehicle Number" required error={errors.vehicleNumber}><input value={form.vehicleNumber} onChange={(e) => setForm((p) => ({ ...p, vehicleNumber: e.target.value }))} className={inputClass} /></Field>
              <Field label="Vehicle Name / Model" required error={errors.vehicleName}><input value={form.vehicleName} onChange={(e) => setForm((p) => ({ ...p, vehicleName: e.target.value }))} className={inputClass} /></Field>
              <Field label="Vehicle Type" required error={errors.vehicleType}>
                <select value={form.vehicleType} onChange={(e) => setForm((p) => ({ ...p, vehicleType: e.target.value }))} className={selectClass}>{vehicleTypes.map((t) => <option key={t}>{t}</option>)}</select>
              </Field>
              <Field label="Registration Number" required error={errors.registrationNumber}><input value={form.registrationNumber} onChange={(e) => setForm((p) => ({ ...p, registrationNumber: e.target.value }))} className={inputClass} /></Field>
              <Field label="Manufacturing Year"><input value={form.manufacturingYear} onChange={(e) => setForm((p) => ({ ...p, manufacturingYear: e.target.value }))} className={inputClass} placeholder="e.g. 2021" /></Field>
              <Field label="Capacity / Trip (Students)" required error={errors.capacityPerTrip} hint="Default: 30 students per trip">
                <input
                  type="number"
                  min="1"
                  value={form.capacityPerTrip}
                  onChange={(e) => {
                    const cap = e.target.value
                    const total = (Number(cap) || 0) * (Number(form.tripsPerDay) || 1)
                    setForm((p) => ({ ...p, capacityPerTrip: cap, seatingCapacity: total ? String(total) : '' }))
                  }}
                  className={inputClass}
                />
              </Field>
              <Field label="Trips / Day" required error={errors.tripsPerDay} hint="1 trip = 30, 2 trips = 60 students">
                <input
                  type="number"
                  min="1"
                  value={form.tripsPerDay}
                  onChange={(e) => {
                    const trips = e.target.value
                    const total = (Number(form.capacityPerTrip) || 0) * (Number(trips) || 1)
                    setForm((p) => ({ ...p, tripsPerDay: trips, seatingCapacity: total ? String(total) : '' }))
                  }}
                  className={inputClass}
                />
              </Field>
              <Field label="Total Student Capacity" hint="Capacity/Trip × Trips">
                <input
                  type="number"
                  readOnly
                  value={(Number(form.capacityPerTrip) || 0) * (Math.max(1, Number(form.tripsPerDay) || 1))}
                  className={`${inputClass} bg-slate-50 font-bold text-emerald-800`}
                />
              </Field>
              <Field label="Vehicle Image (preview)">
                <input type="file" accept="image/*" onChange={onImageChange} className="mt-1 block w-full text-xs text-slate-600" />
              </Field>
              {form.vehicleImage && <div className="sm:col-span-1 flex items-end"><img src={form.vehicleImage} alt="Vehicle preview" className="h-16 w-24 rounded-lg object-cover border border-slate-200" /></div>}
              <Field label="Vehicle Description" className="sm:col-span-2 lg:col-span-3"><textarea rows={2} value={form.vehicleDescription} onChange={(e) => setForm((p) => ({ ...p, vehicleDescription: e.target.value }))} className={inputClass} /></Field>
            </div>
          </div>
          <div>
            <p className="text-xs font-bold text-emerald-800 mb-2">Driver Details</p>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              <Field label="Driver (from Employee / Mock)" hint="Employees with Driver role preferred">
                <select value={form.driverId} onChange={(e) => onDriverSelect(e.target.value)} className={selectClass}>
                  <option value="">Select driver</option>
                  {driverOptions.map((d) => <option key={d.id} value={d.id}>{d.name} {d.source === 'mock' ? '(Mock)' : ''}</option>)}
                </select>
              </Field>
              <Field label="Driver Name"><input value={form.driverName} onChange={(e) => setForm((p) => ({ ...p, driverName: e.target.value }))} className={inputClass} /></Field>
              <Field label="Driver Mobile Number"><input value={form.driverMobile} onChange={(e) => setForm((p) => ({ ...p, driverMobile: e.target.value }))} className={inputClass} /></Field>
              <Field label="Driving Licence Number"><input value={form.drivingLicenceNumber} onChange={(e) => setForm((p) => ({ ...p, drivingLicenceNumber: e.target.value }))} className={inputClass} /></Field>
              <Field label="Licence Expiry Date"><input type="date" value={form.licenceExpiryDate} onChange={(e) => setForm((p) => ({ ...p, licenceExpiryDate: e.target.value }))} className={inputClass} /></Field>
            </div>
          </div>
          <div>
            <p className="text-xs font-bold text-emerald-800 mb-2">Vehicle Documents</p>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              <Field label="Insurance Policy Number"><input value={form.insurancePolicyNumber} onChange={(e) => setForm((p) => ({ ...p, insurancePolicyNumber: e.target.value }))} className={inputClass} /></Field>
              <Field label="Insurance Expiry Date"><input type="date" value={form.insuranceExpiryDate} onChange={(e) => setForm((p) => ({ ...p, insuranceExpiryDate: e.target.value }))} className={inputClass} /></Field>
              <Field label="Fitness Certificate Number"><input value={form.fitnessCertificateNumber} onChange={(e) => setForm((p) => ({ ...p, fitnessCertificateNumber: e.target.value }))} className={inputClass} /></Field>
              <Field label="Fitness Certificate Expiry Date"><input type="date" value={form.fitnessExpiryDate} onChange={(e) => setForm((p) => ({ ...p, fitnessExpiryDate: e.target.value }))} className={inputClass} /></Field>
              <Field label="Permit Number"><input value={form.permitNumber} onChange={(e) => setForm((p) => ({ ...p, permitNumber: e.target.value }))} className={inputClass} /></Field>
              <Field label="Permit Expiry Date"><input type="date" value={form.permitExpiryDate} onChange={(e) => setForm((p) => ({ ...p, permitExpiryDate: e.target.value }))} className={inputClass} /></Field>
              <Field label="Pollution Certificate Expiry Date"><input type="date" value={form.pollutionCertificateExpiryDate} onChange={(e) => setForm((p) => ({ ...p, pollutionCertificateExpiryDate: e.target.value }))} className={inputClass} /></Field>
              <Field label="Status">
                <select value={form.status} onChange={(e) => setForm((p) => ({ ...p, status: e.target.value }))} className={selectClass}><option>Active</option><option>Inactive</option></select>
              </Field>
            </div>
          </div>
        </div>
      </Modal>

      <Modal open={!!viewing} onClose={() => setViewing(null)} title="Vehicle Details" subtitle={viewing?.vehicleNumber} icon={Bus} size="lg"
        footer={<button onClick={() => setViewing(null)} className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-bold text-slate-600">Close</button>}>
        {viewing && (() => {
          const asn = getActiveAssignmentForVehicle(viewing.id)
          const route = asn ? getRoute(asn.routeId) : null
          const warns = expiryBadges(viewing)
          return (
            <div className="space-y-4 text-xs">
              {viewing.vehicleImage && <img src={viewing.vehicleImage} alt={viewing.vehicleNumber} className="h-28 w-44 rounded-xl object-cover border border-slate-200" />}
              <div className="grid grid-cols-2 gap-3">
                <div><span className="text-slate-500">Branch:</span> <span className="font-semibold">{getBranchName(viewing.branchId)}</span></div>
                <div><span className="text-slate-500">Type:</span> <span className="font-semibold">{viewing.vehicleType}</span></div>
                <div><span className="text-slate-500">Registration:</span> <span className="font-mono font-semibold">{viewing.registrationNumber}</span></div>
                <div><span className="text-slate-500">Capacity / Trip:</span> <span className="font-bold">{getVehicleCapacityInfo(viewing, store.studentAllocations).capacityPerTrip} students</span></div>
                <div><span className="text-slate-500">Trips / Day:</span> <span className="font-bold">{getVehicleCapacityInfo(viewing, store.studentAllocations).tripsPerDay} trip(s)</span></div>
                <div><span className="text-slate-500">Total Capacity:</span> <span className="font-bold text-emerald-800">{getVehicleCapacityInfo(viewing, store.studentAllocations).allocatedCount}/{getVehicleCapacityInfo(viewing, store.studentAllocations).totalCapacity}</span></div>
                <div><span className="text-slate-500">Driver:</span> <span className="font-semibold">{viewing.driverName || '—'}</span></div>
                <div><span className="text-slate-500">Contact:</span> <span className="font-semibold">{viewing.driverMobile || '—'}</span></div>
                <div><span className="text-slate-500">Assigned Route:</span> <span className="font-semibold">{route ? route.routeName : 'Unassigned'}</span></div>
                <div><span className="text-slate-500">Status:</span> <StatusBadge status={viewing.status} /></div>
              </div>
              <div className="rounded-xl border border-slate-200 p-3">
                <p className="font-bold text-slate-800 mb-2">Documents & Expiry</p>
                <div className="grid grid-cols-2 gap-2">
                  <div>Insurance: <b>{viewing.insuranceExpiryDate || '—'}</b></div>
                  <div>Fitness: <b>{viewing.fitnessExpiryDate || '—'}</b></div>
                  <div>Permit: <b>{viewing.permitExpiryDate || '—'}</b></div>
                  <div>Pollution: <b>{viewing.pollutionCertificateExpiryDate || '—'}</b></div>
                  <div>Licence: <b>{viewing.licenceExpiryDate || '—'}</b></div>
                </div>
                {warns.length > 0 && <div className="mt-2 flex flex-wrap gap-1">{warns.map((w) => <span key={w.label} className={`inline-flex items-center gap-1 rounded border px-2 py-0.5 text-[10px] font-bold ${w.tone.cls}`}><AlertTriangle className="h-3 w-3" />{w.label}: {w.tone.label}</span>)}</div>}
              </div>
            </div>
          )
        })()}
      </Modal>

      <ConfirmDialog open={!!deleting} onClose={() => setDeleting(null)} onConfirm={confirmDelete} title="Delete Vehicle?"
        message={deleting ? `Delete "${deleting.vehicleNumber}"? Linked active assignments and allocations will be deactivated.` : ''} confirmLabel="Delete" />
      <ToastHost toast={toast} onClose={clearToast} />
    </div>
  )
}
