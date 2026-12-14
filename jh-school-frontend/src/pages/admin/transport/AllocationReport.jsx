import { useMemo, useState } from 'react'
import { useOutletContext } from 'react-router-dom'
import { BarChart3, Bus, Download, Eye, Printer, Route, Users } from 'lucide-react'
import { adminBranches } from '../../../data/adminData'
import { directoryClasses, directorySections } from '../../../data/studentDirectoryData'
import { pickupDropOptions } from '../../../data/transportData'
import {
  getAcademicYears,
  getAllocationsForRoute,
  getAllocationsForVehicle,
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
  setStudentTransportControl,
  useTransportStore,
} from '../../../data/transportStore'
import { TransportAccessBadge } from './TransportFeeControl'
import { downloadTableCsv } from '../../../lib/tableExport'
import {
  EmptyState,
  Modal,
  PageHeader,
  Panel,
  Paginator,
  SearchBox,
  StatusBadge,
  SummaryCard,
  ToastHost,
  selectClass,
  useToast,
} from '../academic/AcademicUI'

const PAGE_SIZE = 10

function openPrint(title, head, bodyRows) {
  const win = window.open('', '_blank', 'width=1100,height=800')
  if (!win) throw new Error('Please allow pop-ups to print.')
  const esc = (v) => String(v ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
  win.document.write(`<html><head><meta charset="utf-8"><title>${esc(title)}</title>
  <style>body{font-family:Poppins,Arial,sans-serif;padding:20px;color:#1e293b}h2{margin:0 0 4px;font-size:18px;color:#0F3A78}p{margin:0 0 12px;font-size:11px;color:#64748b}table{width:100%;border-collapse:collapse;font-size:10.5px}th{background:#0F3A78;color:#fff;text-align:left;padding:6px 7px}td{border-bottom:1px solid #e2e8f0;padding:5px 7px}tr:nth-child(even) td{background:#f8fafc}</style>
  </head><body><h2>${esc(title)}</h2><p>Generated on ${new Date().toLocaleString()} — JH School Admin Panel</p>
  <table><thead><tr>${head.map((h) => `<th>${esc(h)}</th>`).join('')}</tr></thead><tbody>${bodyRows.map((r) => `<tr>${r.map((c) => `<td>${esc(c)}</td>`).join('')}</tr>`).join('')}</tbody></table>
  <script>window.onload=()=>window.print()</script></body></html>`)
  win.document.close(); win.focus()
}

function CapacityBar({ used, total }) {
  const pct = total > 0 ? Math.round((used / total) * 100) : 0
  const tone = pct >= 100 ? 'bg-rose-500' : pct >= 80 ? 'bg-amber-500' : 'bg-emerald-600'
  return (
    <div className="flex items-center gap-2 min-w-[140px]">
      <div className="flex-1 h-2 rounded-full bg-slate-200 overflow-hidden"><div className={`${tone} h-full`} style={{ width: `${Math.min(100, pct)}%` }} /></div>
      <span className="text-[10px] font-bold text-slate-700 w-10 text-right">{pct}%</span>
    </div>
  )
}

export function AllocationReport() {
  const outletCtx = useOutletContext() || {}
  const globalBranch = outletCtx.selectedBranch || 'all'
  const store = useTransportStore()
  const { toast, notify, clearToast } = useToast()

  const [filters, setFilters] = useState({
    branch: globalBranch, academicYear: 'All', route: 'All', vehicle: 'All', driver: 'All',
    className: 'All', section: 'All', stoppage: 'All', status: 'All', pickupDrop: 'All',
  })
  const [applied, setApplied] = useState(filters)
  const [search, setSearch] = useState('')
  const [page, setPage] = useState(1)
  const [view, setView] = useState('student') // student | route | vehicle
  const [sortKey, setSortKey] = useState('student')
  const [sortDir, setSortDir] = useState('asc')
  const [viewing, setViewing] = useState(null)

  const branches = adminBranches.filter((b) => b.id !== 'all')
  const drivers = getDrivers()

  const apply = () => { setApplied(filters); setPage(1) }
  const reset = () => {
    const base = { branch: globalBranch, academicYear: 'All', route: 'All', vehicle: 'All', driver: 'All', className: 'All', section: 'All', stoppage: 'All', status: 'All', pickupDrop: 'All' }
    setFilters(base); setApplied(base); setSearch(''); setPage(1)
  }

  const studentRows = useMemo(() => {
    const q = search.trim().toLowerCase()
    return store.studentAllocations
      .map((al) => {
        const st = getStudent(al.studentId)
        const route = getRoute(al.routeId)
        const vehicle = getVehicle(al.vehicleId)
        const stoppage = getStoppage(al.stoppageId)
        const asn = store.assignments.find((a) => a.routeId === al.routeId && a.vehicleId === al.vehicleId && a.status === 'Active')
        const driver = asn ? getDriver(asn.driverId) : null
        return { ...al, student: st, route, vehicle, stoppage, driver }
      })
      .filter((r) => {
        if (applied.branch !== 'all' && r.student?.branchId !== applied.branch && r.route?.branchId !== applied.branch) return false
        if (applied.academicYear !== 'All' && r.academicYear !== applied.academicYear) return false
        if (applied.route !== 'All' && r.routeId !== applied.route) return false
        if (applied.vehicle !== 'All' && r.vehicleId !== applied.vehicle) return false
        if (applied.driver !== 'All' && r.driver?.id !== applied.driver) return false
        if (applied.className !== 'All' && r.student?.class !== applied.className) return false
        if (applied.section !== 'All' && r.student?.section !== applied.section) return false
        if (applied.stoppage !== 'All' && r.stoppageId !== applied.stoppage) return false
        if (applied.status !== 'All' && r.status !== applied.status) return false
        if (applied.pickupDrop !== 'All' && r.pickupDrop !== applied.pickupDrop) return false
        if (q && !`${r.student?.name || ''} ${r.student?.admissionNo || ''}`.toLowerCase().includes(q)) return false
        return true
      })
  }, [store.studentAllocations, store.assignments, store.routes, store.vehicles, store.stoppages, store.drivers, applied, search])

  const sortedStudentRows = useMemo(() => {
    const keyers = {
      student: (r) => r.student?.name || '',
      admission: (r) => r.student?.admissionNo || '',
      class: (r) => r.student?.class || '',
      route: (r) => r.route?.routeName || '',
      vehicle: (r) => r.vehicle?.vehicleNumber || '',
      status: (r) => r.status || '',
    }
    const k = keyers[sortKey] || keyers.student
    return [...studentRows].sort((a, b) => {
      const va = k(a), vb = k(b)
      const cmp = String(va).localeCompare(String(vb), undefined, { numeric: true })
      return sortDir === 'asc' ? cmp : -cmp
    })
  }, [studentRows, sortKey, sortDir])

  const totalPages = Math.max(1, Math.ceil(sortedStudentRows.length / PAGE_SIZE))
  const safePage = Math.min(page, totalPages)
  const pageRows = sortedStudentRows.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE)

  const toggleSort = (key) => {
    if (sortKey === key) setSortDir((d) => (d === 'asc' ? 'desc' : 'asc'))
    else { setSortKey(key); setSortDir('asc') }
  }

  // Summary computed from applied filters but counting all (not search) for cards except assigned/unassigned which reflect allocations
  const allAllocations = store.studentAllocations.filter((al) => al.status === 'Active')
  const filteredActiveAllocs = studentRows.filter((r) => r.status === 'Active')
  const activeRoutes = new Set(store.routes.filter((r) => r.status === 'Active' && (applied.branch === 'all' || r.branchId === applied.branch)).map((r) => r.id))
  const activeVehicles = store.vehicles.filter((v) => v.status === 'Active' && (applied.branch === 'all' || v.branchId === applied.branch))
  const assignedStudentIds = new Set(allAllocations.map((a) => a.studentId))
  const eligibleStudents = getStudents().filter((s) => s.status !== 'Deactivated' && (applied.branch === 'all' || s.branchId === applied.branch))
  const unassignedCount = eligibleStudents.filter((s) => !assignedStudentIds.has(s.id)).length
  const assignedDrivers = new Set(store.assignments.filter((a) => a.status === 'Active' && (applied.branch === 'all' || a.branchId === applied.branch)).map((a) => a.driverId))
  const totalSeats = activeVehicles.reduce((s, v) => s + getVehicleCapacityInfo(v, store.studentAllocations).totalCapacity, 0)
  const usedSeats = allAllocations.filter((a) => activeVehicles.some((v) => v.id === a.vehicleId)).length
  const availableSeats = Math.max(0, totalSeats - usedSeats)

  const summary = {
    routes: activeRoutes.size,
    vehicles: activeVehicles.length,
    assigned: filteredActiveAllocs.length,
    unassigned: unassignedCount,
    drivers: assignedDrivers.size,
    availableSeats,
  }

  const routeReport = useMemo(() => {
    return store.routes
      .filter((r) => (applied.branch === 'all' || r.branchId === applied.branch) && (applied.route === 'All' || r.id === applied.route))
      .map((r) => {
        const stops = getStoppagesForRoute(r.id)
        const asn = store.assignments.find((a) => a.routeId === r.id && a.status === 'Active')
        const vehicle = asn ? getVehicle(asn.vehicleId) : null
        const driver = asn ? getDriver(asn.driverId) : null
        const assigned = getAllocationsForRoute(r.id).length
        const capInfo = vehicle ? getVehicleCapacityInfo(vehicle, store.studentAllocations) : null
        const cap = capInfo ? capInfo.totalCapacity : 0
        return { route: r, stops: stops.length, vehicle, driver, capacity: cap, assigned, available: Math.max(0, cap - assigned) }
      })
  }, [store.routes, store.stoppages, store.assignments, store.vehicles, store.studentAllocations, applied.branch, applied.route])

  const vehicleReport = useMemo(() => {
    return store.vehicles
      .filter((v) => (applied.branch === 'all' || v.branchId === applied.branch) && (applied.vehicle === 'All' || v.id === applied.vehicle))
      .map((v) => {
        const asn = store.assignments.find((a) => a.vehicleId === v.id && a.status === 'Active')
        const route = asn ? getRoute(asn.routeId) : null
        const driver = asn ? getDriver(asn.driverId) : null
        const capInfo = getVehicleCapacityInfo(v, store.studentAllocations)
        const assigned = capInfo.allocatedCount
        const cap = capInfo.totalCapacity
        return {
          vehicle: v,
          route,
          driver,
          capacityPerTrip: capInfo.capacityPerTrip,
          tripsPerDay: capInfo.tripsPerDay,
          tripBreakdown: capInfo.tripBreakdown,
          capacity: cap,
          assigned,
          available: capInfo.availableSeats,
        }
      })
  }, [store.vehicles, store.assignments, store.routes, store.studentAllocations, applied.branch, applied.vehicle])

  const exportStudentCsv = () => {
    const head = ['S.No', 'Admission Number', 'Student Name', 'Branch', 'Class', 'Section', 'Parent Contact', 'Route Name', 'Stoppage', 'Vehicle Number', 'Driver Name', 'Pickup Time', 'Drop Time', 'Allocation Status']
    const rows = sortedStudentRows.map((r, i) => [
      i + 1, r.student?.admissionNo || '', r.student?.name || '', getBranchName(r.student?.branchId || r.route?.branchId),
      r.student?.class || '', r.student?.section || '', r.student?.contact || '', r.route?.routeName || '',
      r.stoppage?.stoppageName || '', r.vehicle?.vehicleNumber || '', r.driver?.name || '',
      r.stoppage?.pickupTime || '', r.stoppage?.dropTime || '', r.status || '',
    ])
    downloadTableCsv('student-transport-allocation-report.csv', [head, ...rows])
    notify('CSV exported')
  }

  const printCurrent = () => {
    try {
      if (view === 'student') {
        const head = ['S.No', 'Admission No', 'Student', 'Class', 'Section', 'Route', 'Stoppage', 'Vehicle', 'Driver', 'Pickup', 'Drop', 'Status']
        const rows = sortedStudentRows.map((r, i) => [i + 1, r.student?.admissionNo || '', r.student?.name || '', r.student?.class || '', r.student?.section || '', r.route?.routeName || '', r.stoppage?.stoppageName || '', r.vehicle?.vehicleNumber || '', r.driver?.name || '', r.stoppage?.pickupTime || '', r.stoppage?.dropTime || '', r.status || ''])
        openPrint('Student Transport Allocation Report', head, rows)
      } else if (view === 'route') {
        const head = ['Route Name', 'Total Stoppages', 'Assigned Vehicle', 'Driver', 'Capacity', 'Assigned Students', 'Available Seats', 'Utilization %']
        const rows = routeReport.map((r) => [r.route.routeName, r.stops, r.vehicle?.vehicleNumber || '—', r.driver?.name || '—', r.capacity, r.assigned, r.available, r.capacity ? Math.round((r.assigned / r.capacity) * 100) + '%' : '0%'])
        openPrint('Route-wise Allocation Report', head, rows)
      } else {
        const head = ['Vehicle Number', 'Vehicle Model', 'Driver', 'Assigned Route', 'Capacity', 'Assigned Students', 'Available Seats', 'Utilization %']
        const rows = vehicleReport.map((r) => [r.vehicle.vehicleNumber, r.vehicle.vehicleName, r.driver?.name || '—', r.route?.routeName || '—', r.capacity, r.assigned, r.available, r.capacity ? Math.round((r.assigned / r.capacity) * 100) + '%' : '0%'])
        openPrint('Vehicle-wise Allocation Report', head, rows)
      }
    } catch (e) {
      notify(e.message || 'Unable to print', 'error')
    }
  }

  const sortIndicator = (key) => sortKey === key ? (sortDir === 'asc' ? ' ▲' : ' ▼') : ''
  const th = (label, key) => (
    <th className="p-3 cursor-pointer select-none hover:text-emerald-800" onClick={() => toggleSort(key)}>{label}{sortIndicator(key)}</th>
  )

  return (
    <div className="space-y-5 max-w-7xl mx-auto">
      <PageHeader icon={BarChart3} title="Allocation Report" subtitle="View and analyze student transport allocations">
        <button type="button" onClick={printCurrent} className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"><Printer className="h-4 w-4" /> Print</button>
        <button type="button" onClick={exportStudentCsv} className="inline-flex items-center gap-2 rounded-xl bg-emerald-800 px-4 py-2.5 text-xs font-semibold text-white hover:bg-emerald-900"><Download className="h-4 w-4" /> Export CSV</button>
      </PageHeader>

      <Panel className="p-4">
        <p className="text-xs font-bold text-slate-800 mb-2">Report Filters</p>
        <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
          <select value={filters.branch} onChange={(e) => setFilters((p) => ({ ...p, branch: e.target.value }))} className={selectClass}><option value="all">All Branches</option>{branches.map((b) => <option key={b.id} value={b.id}>{b.shortName || b.name}</option>)}</select>
          <select value={filters.academicYear} onChange={(e) => setFilters((p) => ({ ...p, academicYear: e.target.value }))} className={selectClass}><option value="All">All Academic Years</option>{getAcademicYears().map((y) => <option key={y}>{y}</option>)}</select>
          <select value={filters.route} onChange={(e) => setFilters((p) => ({ ...p, route: e.target.value }))} className={selectClass}><option value="All">All Routes</option>{store.routes.map((r) => <option key={r.id} value={r.id}>{r.routeName}</option>)}</select>
          <select value={filters.vehicle} onChange={(e) => setFilters((p) => ({ ...p, vehicle: e.target.value }))} className={selectClass}><option value="All">All Vehicles</option>{store.vehicles.map((v) => <option key={v.id} value={v.id}>{v.vehicleNumber}</option>)}</select>
          <select value={filters.driver} onChange={(e) => setFilters((p) => ({ ...p, driver: e.target.value }))} className={selectClass}><option value="All">All Drivers</option>{drivers.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}</select>
          <select value={filters.className} onChange={(e) => setFilters((p) => ({ ...p, className: e.target.value }))} className={selectClass}><option value="All">All Classes</option>{directoryClasses.map((c) => <option key={c}>{c}</option>)}</select>
          <select value={filters.section} onChange={(e) => setFilters((p) => ({ ...p, section: e.target.value }))} className={selectClass}><option value="All">All Sections</option>{directorySections.map((s) => <option key={s}>{s}</option>)}</select>
          <select value={filters.stoppage} onChange={(e) => setFilters((p) => ({ ...p, stoppage: e.target.value }))} className={selectClass}><option value="All">All Stoppages</option>{store.stoppages.map((s) => <option key={s.id} value={s.id}>{s.stoppageName}</option>)}</select>
          <select value={filters.status} onChange={(e) => setFilters((p) => ({ ...p, status: e.target.value }))} className={selectClass}><option value="All">All Status</option><option>Active</option><option>Inactive</option></select>
          <select value={filters.pickupDrop} onChange={(e) => setFilters((p) => ({ ...p, pickupDrop: e.target.value }))} className={selectClass}><option value="All">All Pickup/Drop</option>{pickupDropOptions.map((o) => <option key={o}>{o}</option>)}</select>
        </div>
        <div className="mt-3 flex flex-wrap gap-2">
          <button type="button" onClick={apply} className="rounded-xl bg-emerald-800 px-4 py-2 text-xs font-bold text-white hover:bg-emerald-900">Apply Filter</button>
          <button type="button" onClick={reset} className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50">Reset</button>
        </div>
      </Panel>

      <div className="grid grid-cols-2 lg:grid-cols-6 gap-3">
        <SummaryCard label="Total Routes" value={summary.routes} icon={Route} tone="emerald" />
        <SummaryCard label="Active Vehicles" value={summary.vehicles} icon={Bus} tone="blue" />
        <SummaryCard label="Assigned Students" value={summary.assigned} icon={Users} tone="gold" />
        <SummaryCard label="Unassigned Students" value={summary.unassigned} icon={Users} tone="rose" />
        <SummaryCard label="Drivers Assigned" value={summary.drivers} icon={Users} tone="slate" />
        <SummaryCard label="Available Seats" value={summary.availableSeats} icon={Bus} tone="emerald" />
      </div>

      <div className="flex flex-wrap gap-2">
        {[{ key: 'student', label: 'Student Allocation', icon: Users }, { key: 'route', label: 'Route-wise Allocation', icon: Route }, { key: 'vehicle', label: 'Vehicle-wise Allocation', icon: Bus }].map((t) => {
          const Icon = t.icon
          return (
            <button key={t.key} type="button" onClick={() => { setView(t.key); setPage(1) }} className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-bold border ${view === t.key ? 'bg-emerald-800 text-white border-emerald-800' : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'}`}>
              <Icon className="h-4 w-4" /> {t.label}
            </button>
          )
        })}
      </div>

      {view === 'student' && (
        <Panel>
          <div className="p-4 border-b border-slate-100 flex flex-col sm:flex-row gap-3 sm:items-center sm:justify-between">
            <p className="text-xs font-bold text-slate-800">Student Allocation Report ({sortedStudentRows.length})</p>
            <SearchBox value={search} onChange={(v) => { setSearch(v); setPage(1) }} placeholder="Search by student name or admission number..." className="sm:max-w-sm" />
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs min-w-[1500px]">
              <thead className="bg-slate-50 text-slate-600 border-b border-slate-200">
                <tr>
                  <th className="p-3">S.No</th>
                  {th('Admission Number', 'admission')}
                  {th('Student Name', 'student')}
                  <th className="p-3">Branch</th>
                  {th('Class', 'class')}
                  <th className="p-3">Section</th>
                  <th className="p-3">Parent Contact</th>
                  {th('Route Name', 'route')}
                  <th className="p-3">Stoppage</th>
                  {th('Vehicle Number', 'vehicle')}
                  <th className="p-3">Driver Name</th>
                  <th className="p-3">Pickup Time</th>
                  <th className="p-3">Drop Time</th>
                  {th('Allocation Status', 'status')}
                  <th className="p-3">Fee / Pickup Access</th>
                  <th className="p-3 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {pageRows.length === 0 && <tr><td colSpan={16}><EmptyState title="No allocation records" message="Adjust filters or allocate students in Assign Vehicle." /></td></tr>}
                {pageRows.map((r, i) => {
                  const acc = r.transportAccess || r.student?.transportAccess
                  const mode = acc?.manualOverride || 'auto'
                  const toggleTransport = async (nextOverride) => {
                    try {
                      await setStudentTransportControl({
                        studentId: r.student?.id || r.studentId,
                        admissionNo: r.student?.admissionNo || r.studentId,
                        override: nextOverride,
                      })
                      notify(`${r.student?.name || r.studentId}: transport set to ${nextOverride}.`)
                    } catch (err) {
                      notify(err.message || 'Unable to update transport control.', 'error')
                    }
                  }
                  return (
                  <tr key={r.id} className="hover:bg-slate-50/70">
                    <td className="p-3 text-slate-500">{(safePage - 1) * PAGE_SIZE + i + 1}</td>
                    <td className="p-3 font-mono">{r.student?.admissionNo || '—'}</td>
                    <td className="p-3 font-semibold text-slate-900">{r.student?.name || '—'}</td>
                    <td className="p-3">{getBranchName(r.student?.branchId || r.route?.branchId)}</td>
                    <td className="p-3">{r.student?.class || '—'}</td>
                    <td className="p-3">{r.student?.section || '—'}</td>
                    <td className="p-3">{r.student?.contact || '—'}</td>
                    <td className="p-3">{r.route?.routeName || '—'}</td>
                    <td className="p-3">{r.stoppage?.stoppageName || '—'}</td>
                    <td className="p-3 font-mono font-semibold text-emerald-800">{r.vehicle?.vehicleNumber || '—'}</td>
                    <td className="p-3">{r.driver?.name || '—'}</td>
                    <td className="p-3">{r.stoppage?.pickupTime || '—'}</td>
                    <td className="p-3">{r.stoppage?.dropTime || '—'}</td>
                    <td className="p-3"><StatusBadge status={r.status} /></td>
                    <td className="p-3">
                      <div className="space-y-1">
                        <TransportAccessBadge access={acc} />
                        {acc?.pendingAmount > 0 && <div className="text-[10px] font-semibold text-rose-700">Due: ₹{Number(acc.pendingAmount).toLocaleString('en-IN')}</div>}
                      </div>
                    </td>
                    <td className="p-3 text-right">
                      <div className="inline-flex items-center gap-1">
                        {acc && !acc.canUseTransport && (
                          <button type="button" onClick={() => toggleTransport('enabled')} className="rounded-lg bg-emerald-700 px-2 py-1 text-[10px] font-bold text-white hover:bg-emerald-800">Allow</button>
                        )}
                        {acc && acc.canUseTransport && (
                          <button type="button" onClick={() => toggleTransport('disabled')} className="rounded-lg bg-rose-600 px-2 py-1 text-[10px] font-bold text-white hover:bg-rose-700">Disable</button>
                        )}
                        {mode !== 'auto' && (
                          <button type="button" onClick={() => toggleTransport('auto')} className="rounded-lg border border-slate-200 px-2 py-1 text-[10px] font-semibold text-slate-600 hover:bg-slate-100">Auto</button>
                        )}
                        <button onClick={() => setViewing(r)} className="p-1.5 rounded-lg hover:bg-slate-100 text-slate-600" title="View"><Eye className="h-4 w-4" /></button>
                      </div>
                    </td>
                  </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
          <Paginator page={safePage} setPage={setPage} total={sortedStudentRows.length} pageSize={PAGE_SIZE} label="records" />
        </Panel>
      )}

      {view === 'route' && (
        <Panel>
          <div className="p-4 border-b border-slate-100"><p className="text-xs font-bold text-slate-800">Route-wise Allocation Report</p></div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs min-w-[1000px]">
              <thead className="bg-slate-50 text-slate-600 border-b border-slate-200">
                <tr><th className="p-3">Route Name</th><th className="p-3 text-center">Total Stoppages</th><th className="p-3">Assigned Vehicle</th><th className="p-3">Driver</th><th className="p-3 text-center">Vehicle Capacity</th><th className="p-3 text-center">Assigned Students</th><th className="p-3 text-center">Available Seats</th><th className="p-3">Capacity Utilization</th></tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {routeReport.length === 0 && <tr><td colSpan={8}><EmptyState title="No routes" message="No routes match the applied filters." /></td></tr>}
                {routeReport.map((r) => (
                  <tr key={r.route.id} className="hover:bg-slate-50/70">
                    <td className="p-3 font-semibold text-slate-900">{r.route.routeName}</td>
                    <td className="p-3 text-center">{r.stops}</td>
                    <td className="p-3 font-mono font-semibold text-emerald-800">{r.vehicle?.vehicleNumber || '—'}</td>
                    <td className="p-3">{r.driver?.name || '—'}</td>
                    <td className="p-3 text-center font-semibold">{r.capacity || '—'}</td>
                    <td className="p-3 text-center font-bold">{r.assigned}</td>
                    <td className="p-3 text-center">{r.available}</td>
                    <td className="p-3"><CapacityBar used={r.assigned} total={r.capacity} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Panel>
      )}

      {view === 'vehicle' && (
        <Panel>
          <div className="p-4 border-b border-slate-100"><p className="text-xs font-bold text-slate-800">Vehicle-wise Allocation & Trip Capacity Report</p></div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs min-w-[1100px]">
              <thead className="bg-slate-50 text-slate-600 border-b border-slate-200">
                <tr><th className="p-3">Vehicle Number</th><th className="p-3">Vehicle Model</th><th className="p-3">Driver Name</th><th className="p-3">Assigned Route</th><th className="p-3 text-center">Cap / Trip</th><th className="p-3 text-center">Trips</th><th className="p-3 text-center">Total Capacity</th><th className="p-3 text-center">Assigned Students</th><th className="p-3 text-center">Available Seats</th><th className="p-3">Per-Trip Load</th><th className="p-3">Utilization</th></tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {vehicleReport.length === 0 && <tr><td colSpan={11}><EmptyState title="No vehicles" message="No vehicles match the applied filters." /></td></tr>}
                {vehicleReport.map((r) => (
                  <tr key={r.vehicle.id} className="hover:bg-slate-50/70">
                    <td className="p-3 font-mono font-semibold text-emerald-800">{r.vehicle.vehicleNumber}</td>
                    <td className="p-3 font-semibold text-slate-900">{r.vehicle.vehicleName}</td>
                    <td className="p-3">{r.driver?.name || r.vehicle.driverName || '—'}</td>
                    <td className="p-3">{r.route?.routeName || '—'}</td>
                    <td className="p-3 text-center font-semibold">{r.capacityPerTrip}</td>
                    <td className="p-3 text-center font-semibold">{r.tripsPerDay}</td>
                    <td className="p-3 text-center font-semibold">{r.capacity}</td>
                    <td className="p-3 text-center font-bold">{r.assigned}</td>
                    <td className="p-3 text-center">{r.available}</td>
                    <td className="p-3">
                      <div className="flex flex-wrap gap-1">
                        {r.tripBreakdown.map((tb) => (
                          <span key={tb.tripNumber} className="rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-semibold text-slate-700">
                            T{tb.tripNumber}: {tb.allocated}/{tb.capacity}
                          </span>
                        ))}
                      </div>
                    </td>
                    <td className="p-3"><CapacityBar used={r.assigned} total={r.capacity} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Panel>
      )}

      <Modal open={!!viewing} onClose={() => setViewing(null)} title="Student Allocation Details" subtitle={viewing?.student?.name} icon={Users}
        footer={<button onClick={() => setViewing(null)} className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-bold text-slate-600">Close</button>}>
        {viewing && (
          <div className="grid grid-cols-2 gap-3 text-xs">
            <div><span className="text-slate-500">Admission No:</span> <span className="font-mono font-bold">{viewing.student?.admissionNo || '—'}</span></div>
            <div><span className="text-slate-500">Student:</span> <span className="font-semibold">{viewing.student?.name || '—'}</span></div>
            <div><span className="text-slate-500">Class / Section:</span> <span className="font-semibold">{viewing.student?.class || '—'} {viewing.student?.section ? `- ${viewing.student.section}` : ''}</span></div>
            <div><span className="text-slate-500">Parent Contact:</span> <span className="font-semibold">{viewing.student?.contact || '—'}</span></div>
            <div><span className="text-slate-500">Route:</span> <span className="font-semibold">{viewing.route?.routeName || '—'}</span></div>
            <div><span className="text-slate-500">Stoppage:</span> <span className="font-semibold">{viewing.stoppage?.stoppageName || '—'}</span></div>
            <div><span className="text-slate-500">Vehicle:</span> <span className="font-semibold">{viewing.vehicle?.vehicleNumber || '—'}</span></div>
            <div><span className="text-slate-500">Driver:</span> <span className="font-semibold">{viewing.driver?.name || '—'}</span></div>
            <div><span className="text-slate-500">Pickup / Drop:</span> <span className="font-semibold">{viewing.stoppage?.pickupTime || '—'} / {viewing.stoppage?.dropTime || '—'}</span></div>
            <div><span className="text-slate-500">Allocation:</span> <span className="font-semibold">{viewing.pickupDrop}</span></div>
            <div><span className="text-slate-500">Academic Year:</span> <span className="font-semibold">{viewing.academicYear}</span></div>
            <div><span className="text-slate-500">Status:</span> <StatusBadge status={viewing.status} /></div>
          </div>
        )}
      </Modal>

      <ToastHost toast={toast} onClose={clearToast} />
    </div>
  )
}
