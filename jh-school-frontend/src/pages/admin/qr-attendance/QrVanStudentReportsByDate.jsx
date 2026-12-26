import { useCallback, useEffect, useMemo, useState } from 'react'
import { Download, Printer, RotateCcw, Search } from 'lucide-react'
import { PageHeader, Paginator, SummaryCard, ToastHost, useToast } from '../academic/AcademicUI'
import { buildDateRange, getQrVanReportRows, qrBranches, qrRoutes, qrStoppages, qrVanAttendanceTypes, qrVanStatuses, qrVehicles } from '../../../data/qrAttendanceData'
import { fetchQrBootstrap, fetchQrRecords } from '../../../data/qrAttendanceStore'
import { downloadTableCsv, openTablePrint } from '../../../lib/tableExport'

const PAGE_SIZE = 10
const todayStr = new Date().toISOString().slice(0, 10)
const defaultFrom = new Date(Date.now() - 4 * 86400000).toISOString().slice(0, 10)
const statusStyle = {
  Boarded: 'bg-sky-100 text-sky-700',
  Dropped: 'bg-emerald-100 text-emerald-700',
  Absent: 'bg-rose-100 text-rose-700',
  Pending: 'bg-slate-100 text-slate-600',
}

export function QrVanStudentReportsByDate() {
  const { toast, notify, clearToast } = useToast()
  const [draft, setDraft] = useState({ from: defaultFrom, to: todayStr, branch: 'all', route: 'all', vehicle: 'all', stoppage: 'all', attendanceType: 'all', status: 'all' })
  const [applied, setApplied] = useState({ from: defaultFrom, to: todayStr, branch: 'all', route: 'all', vehicle: 'all', stoppage: 'all', attendanceType: 'all', status: 'all' })
  const [page, setPage] = useState(1)
  const [catalog, setCatalog] = useState({
    branches: qrBranches,
    routes: qrRoutes,
    vehicles: qrVehicles,
    stoppages: qrStoppages,
    students: [],
    studentAllocations: [],
  })
  const [savedRecords, setSavedRecords] = useState([])

  const loadRange = useCallback(async (from, to) => {
    try {
      const records = await fetchQrRecords({ type: 'vanbus', from, to })
      setSavedRecords(records)
    } catch (error) {
      notify(error.message || 'Unable to load saved Van/Bus QR logs.', 'error')
    }
  }, [notify])

  useEffect(() => {
    let active = true
    fetchQrBootstrap()
      .then((data) => {
        if (!active) return
        setCatalog({
          branches: data.branches?.length ? data.branches : qrBranches,
          routes: data.routes || [],
          vehicles: data.vehicles || [],
          stoppages: data.stoppages || [],
          students: data.students || [],
          studentAllocations: data.studentAllocations || [],
        })
      })
      .catch((error) => {
        if (active) notify(error.message || 'Unable to load transport catalog.', 'error')
      })
    loadRange(defaultFrom, todayStr)
    return () => { active = false }
  }, [loadRange, notify])

  const branchNameById = useMemo(
    () => new Map(catalog.branches.map((b) => [String(b.id), b.name])),
    [catalog.branches],
  )

  const allRows = useMemo(() => {
    const savedMap = new Map()
    for (const r of savedRecords) {
      savedMap.set(`${r.date}:${r.attendanceType || 'Pickup'}:${r.personId || r.key || r.id}`, r)
    }

    if (catalog.studentAllocations.length === 0) {
      return []
    }

    const studentById = new Map(catalog.students.map((s) => [String(s.id), s]))
    const studentByName = new Map(catalog.students.map((s) => [String(s.name || '').toLowerCase(), s]))
    const routeById = new Map(catalog.routes.map((r) => [String(r.id), r]))
    const vehicleById = new Map(catalog.vehicles.map((v) => [String(v.id), v]))
    const stoppageById = new Map(catalog.stoppages.map((st) => [String(st.id), st]))

    const dates = buildDateRange(applied.from, applied.to)
    const rows = []
    for (const date of dates) {
      for (const type of qrVanAttendanceTypes) {
        catalog.studentAllocations.forEach((alloc, idx) => {
          const stu = studentById.get(String(alloc.studentId))
            || studentByName.get(String(alloc.studentName || '').toLowerCase())
          const route = routeById.get(String(alloc.routeId)) || catalog.routes[idx % catalog.routes.length]
          const vehicle = vehicleById.get(String(alloc.vehicleId || route?.vehicleId)) || catalog.vehicles[idx % catalog.vehicles.length]
          const stoppage = stoppageById.get(String(alloc.stoppageId)) || catalog.stoppages[idx % catalog.stoppages.length]
          const personId = String(stu?.id || alloc.studentId || alloc.id || `alloc-${idx + 1}`)
          const branchId = String(stu?.branchId || alloc.branchId || route?.branchId || '1')
          const saved = savedMap.get(`${date}:${type}:${personId}`)
          rows.push({
            id: `${date}:${type}:${personId}`,
            studentId: personId,
            date,
            name: stu?.name || alloc.studentName || `Student ${idx + 1}`,
            vanBarcode: stu?.vanBarcode || alloc.vanBarcode || `VAN-${stu?.admissionNo || personId}`,
            branchId,
            branchName: branchNameById.get(branchId) || 'Main Campus',
            routeId: String(route?.id || ''),
            routeName: route?.routeName || route?.name || alloc.routeName || 'Route 1',
            vehicleId: String(vehicle?.id || ''),
            vehicleNo: vehicle?.vehicleNo || vehicle?.registrationNo || alloc.vehicleNo || 'JH-01-BUS-01',
            stoppageId: String(stoppage?.id || ''),
            stoppageName: stoppage?.stopName || stoppage?.name || alloc.stoppageName || 'Main Gate',
            attendanceType: type,
            scanTime: saved?.scanTime || '-',
            status: saved?.status || 'Pending',
          })
        })
      }
    }
    return rows
  }, [applied.from, applied.to, branchNameById, catalog, savedRecords])

  const filtered = useMemo(() => allRows.filter((r) => {
    if (applied.branch !== 'all' && String(r.branchId) !== String(applied.branch)) return false
    if (applied.route !== 'all' && String(r.routeId) !== String(applied.route)) return false
    if (applied.vehicle !== 'all' && String(r.vehicleId) !== String(applied.vehicle)) return false
    if (applied.stoppage !== 'all' && String(r.stoppageId) !== String(applied.stoppage)) return false
    if (applied.attendanceType !== 'all' && r.attendanceType !== applied.attendanceType) return false
    if (applied.status !== 'all' && r.status !== applied.status) return false
    return true
  }), [allRows, applied])

  const safePage = Math.min(page, Math.max(1, Math.ceil(filtered.length / PAGE_SIZE)))
  const visible = filtered.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE)

  const summary = useMemo(() => ([
    { label: 'Total Logs', value: filtered.length, tone: 'slate' },
    { label: 'Boarded', value: filtered.filter((r) => r.status === 'Boarded').length, tone: 'blue' },
    { label: 'Dropped', value: filtered.filter((r) => r.status === 'Dropped').length, tone: 'emerald' },
    { label: 'Absent / Pending', value: filtered.filter((r) => r.status === 'Absent' || r.status === 'Pending').length, tone: 'amber' },
  ]), [filtered])

  const handleSearch = (e) => {
    e.preventDefault()
    if (draft.from > draft.to) {
      notify('From Date cannot be later than To Date.', 'error')
      return
    }
    setApplied({ ...draft })
    setPage(1)
    loadRange(draft.from, draft.to)
    notify('Van / Bus student barcode report generated.')
  }

  const handleReset = () => {
    const clean = { from: defaultFrom, to: todayStr, branch: 'all', route: 'all', vehicle: 'all', stoppage: 'all', attendanceType: 'all', status: 'all' }
    setDraft(clean)
    setApplied(clean)
    setPage(1)
    loadRange(defaultFrom, todayStr)
    notify('Report filters reset.', 'warning')
  }

  const exportRows = () => [
    ['Student Name', 'Van Barcode', 'Route', 'Vehicle', 'Stoppage', 'Type', 'Date', 'Scan Time', 'Status'],
    ...filtered.map((r) => [r.name, r.vanBarcode, r.routeName, r.vehicleNo, r.stoppageName, r.attendanceType, r.date, r.scanTime, r.status]),
  ]

  const handleCsv = () => {
    if (!filtered.length) return notify('No rows to export.', 'warning')
    downloadTableCsv(`van-barcode-student-report-${applied.from}-to-${applied.to}.csv`, exportRows())
    notify('Van / Bus Student Barcode Report CSV exported.')
  }

  const handlePrint = () => {
    if (!filtered.length) return notify('No rows to print.', 'warning')
    openTablePrint(`Van / Bus Student Barcode Report (${applied.from} to ${applied.to})`, exportRows())
    notify('Opening printable Van / Bus Student Barcode Report.')
  }

  return (
    <div className="space-y-6">
      <ToastHost toast={toast} onClose={clearToast} />
      <PageHeader
        title="Van Student Reports By Date"
        subtitle="Track student transport boarding & drop Van Barcode scan history by date range"
      >
        <button type="button" onClick={handleCsv} className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50">
          <Download className="h-3.5 w-3.5" /> Export CSV
        </button>
        <button type="button" onClick={handlePrint} className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50">
          <Printer className="h-3.5 w-3.5" /> Print
        </button>
      </PageHeader>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {summary.map((item) => (
          <SummaryCard key={item.label} label={item.label} value={item.value} tone={item.tone} />
        ))}
      </div>

      <form onSubmit={handleSearch} className="grid grid-cols-1 gap-3 rounded-2xl border border-slate-200/80 bg-white p-4 shadow-sm md:grid-cols-3 xl:grid-cols-5">
        <input type="date" value={draft.from} onChange={(e) => setDraft({ ...draft, from: e.target.value })} className="rounded-xl border border-slate-200 px-3 py-2 text-sm" />
        <input type="date" value={draft.to} onChange={(e) => setDraft({ ...draft, to: e.target.value })} className="rounded-xl border border-slate-200 px-3 py-2 text-sm" />
        <select value={draft.branch} onChange={(e) => setDraft({ ...draft, branch: e.target.value })} className="rounded-xl border border-slate-200 px-3 py-2 text-sm">
          <option value="all">All Branches</option>
          {catalog.branches.map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}
        </select>
        <select value={draft.route} onChange={(e) => setDraft({ ...draft, route: e.target.value })} className="rounded-xl border border-slate-200 px-3 py-2 text-sm">
          <option value="all">All Routes</option>
          {catalog.routes.map((r) => <option key={r.id} value={r.id}>{r.routeName || r.name}</option>)}
        </select>
        <select value={draft.vehicle} onChange={(e) => setDraft({ ...draft, vehicle: e.target.value })} className="rounded-xl border border-slate-200 px-3 py-2 text-sm">
          <option value="all">All Vehicles</option>
          {catalog.vehicles.map((v) => <option key={v.id} value={v.id}>{v.vehicleNo || v.registrationNo}</option>)}
        </select>
        <select value={draft.stoppage} onChange={(e) => setDraft({ ...draft, stoppage: e.target.value })} className="rounded-xl border border-slate-200 px-3 py-2 text-sm">
          <option value="all">All Stoppages</option>
          {catalog.stoppages.map((st) => <option key={st.id} value={st.id}>{st.stopName || st.name}</option>)}
        </select>
        <select value={draft.attendanceType} onChange={(e) => setDraft({ ...draft, attendanceType: e.target.value })} className="rounded-xl border border-slate-200 px-3 py-2 text-sm">
          <option value="all">All Types</option>
          {qrVanAttendanceTypes.map((t) => <option key={t} value={t}>{t}</option>)}
        </select>
        <select value={draft.status} onChange={(e) => setDraft({ ...draft, status: e.target.value })} className="rounded-xl border border-slate-200 px-3 py-2 text-sm">
          <option value="all">All Status</option>
          {qrVanStatuses.map((s) => <option key={s} value={s}>{s}</option>)}
        </select>
        <div className="flex gap-2 xl:col-span-2">
          <button type="submit" className="inline-flex flex-1 items-center justify-center gap-1 rounded-xl bg-primary px-3 py-2 text-sm font-semibold text-white hover:bg-primary/90">
            <Search className="h-4 w-4" /> Search
          </button>
          <button type="button" onClick={handleReset} className="inline-flex items-center justify-center rounded-xl border border-slate-200 px-3 py-2 text-slate-600 hover:bg-slate-50" title="Reset">
            <RotateCcw className="h-4 w-4" />
          </button>
        </div>
      </form>

      <div className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-slate-200 bg-slate-50/80 text-xs uppercase text-slate-500">
              <tr>
                <th className="px-4 py-3">Student Name</th>
                <th className="px-4 py-3">Van Barcode</th>
                <th className="px-4 py-3">Route</th>
                <th className="px-4 py-3">Vehicle</th>
                <th className="px-4 py-3">Stoppage</th>
                <th className="px-4 py-3">Type</th>
                <th className="px-4 py-3">Date</th>
                <th className="px-4 py-3">Scan Time</th>
                <th className="px-4 py-3">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {visible.map((r) => (
                <tr key={r.id} className="hover:bg-slate-50/70">
                  <td className="px-4 py-3 font-medium text-slate-900">{r.name}</td>
                  <td className="px-4 py-3 font-mono text-xs text-slate-700">{r.vanBarcode}</td>
                  <td className="px-4 py-3 text-slate-600">{r.routeName}</td>
                  <td className="px-4 py-3 font-mono text-xs text-slate-600">{r.vehicleNo}</td>
                  <td className="px-4 py-3 text-slate-600">{r.stoppageName}</td>
                  <td className="px-4 py-3"><span className="rounded-lg bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-700">{r.attendanceType}</span></td>
                  <td className="px-4 py-3 text-slate-600">{r.date}</td>
                  <td className="px-4 py-3 font-mono text-xs text-slate-600">{r.scanTime}</td>
                  <td className="px-4 py-3">
                    <span className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-semibold ${statusStyle[r.status] || 'bg-slate-100 text-slate-600'}`}>
                      {r.status}
                    </span>
                  </td>
                </tr>
              ))}
              {visible.length === 0 && (
                <tr><td colSpan={9} className="px-4 py-10 text-center text-sm text-slate-400">No transport barcode report rows matched your filter.</td></tr>
              )}
            </tbody>
          </table>
        </div>
        <Paginator page={safePage} setPage={setPage} total={filtered.length} pageSize={PAGE_SIZE} label="records" />
      </div>
    </div>
  )
}
