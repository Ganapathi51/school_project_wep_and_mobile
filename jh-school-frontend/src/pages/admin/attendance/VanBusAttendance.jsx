import { useEffect, useMemo, useState } from 'react'
import { Bus, Download, RotateCcw, Save, Search, Users } from 'lucide-react'
import { cn } from '../../../lib/utils'
import { attBranches, attAcademicYears, transportStatusOptions, getVanBusAttendanceRows, initialRoutes, initialVehicles, initialStoppages } from '../../../data/attendanceData'
import { pickupDropOptions } from '../../../data/transportData'
import { fetchAttendanceBootstrap, fetchSavedAttendance, saveAttendanceRecords } from '../../../data/attendanceStore'
import { downloadTableCsv } from '../../../lib/tableExport'
import { PageHeader, Panel, SummaryCard, SearchBox, Paginator, ToastHost, useToast, selectClass } from '../academic/AcademicUI'

const PAGE_SIZE = 10
const badge = { Boarded:'bg-success-bg text-success-dark border-success/30', 'Not Boarded':'bg-slate-100 text-slate-700 border-slate-200', Absent:'bg-error-bg text-error border-error/30', 'Parent Drop':'bg-blue-50 text-blue-700 border-blue-200', 'Parent Pickup':'bg-violet-50 text-violet-700 border-violet-200' }

export function VanBusAttendance() {
  const { toast, notify, clearToast } = useToast()
  const [catalog, setCatalog] = useState(null)
  const [filters, setFilters] = useState({ branch:'all', academicYear: attAcademicYears[0]||'', date: new Date().toISOString().slice(0,10), route:'All', vehicle:'All', stoppage:'All', pickupDrop:'All' })
  const [search, setSearch] = useState('')
  const [applied, setApplied] = useState(null)
  const [rows, setRows] = useState([])
  const [page, setPage] = useState(1)
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    fetchAttendanceBootstrap()
      .then((data) => setCatalog(data))
      .catch((error) => notify(error.message || 'Unable to load transport attendance catalog.', 'error'))
  }, [])

  const branches = catalog?.branches || attBranches
  const routes = catalog?.routes || []
  const vehicles = catalog?.vehicles || []
  const stoppages = catalog?.stoppages || []
  const studentAllocations = catalog?.studentAllocations || []

  const buildBaseRows = () => {
    if (catalog?.students?.length) {
      const routeById = Object.fromEntries(routes.map((r) => [r.id, r]))
      const vehicleById = Object.fromEntries(vehicles.map((v) => [v.id, v]))
      const stopById = Object.fromEntries(stoppages.map((s) => [s.id, s]))
      const allocByStudent = Object.fromEntries(
        studentAllocations.filter((a) => a.status === 'Active').map((a) => [a.studentId, a]),
      )

      return catalog.students
        .filter((s) => s.status !== 'Deactivated')
        .filter((s) => !filters.branch || filters.branch === 'all' || String(s.branchId) === String(filters.branch))
        .map((s, i) => {
          const alloc = allocByStudent[s.id]
          const access = alloc?.transportAccess || s.transportAccess || { canUseTransport: true, accessStatus: 'Allowed', accessReason: '', pendingAmount: 0 }
          const canBoard = access.canUseTransport !== false
          const r = (alloc && routeById[alloc.routeId]) || routes[i % routes.length]
          const v = (alloc && vehicleById[alloc.vehicleId]) || vehicles[i % vehicles.length]
          const st = (alloc && stopById[alloc.stoppageId]) || stoppages.find((x) => x.routeId === r?.id) || stoppages[i % stoppages.length]
          return {
            key: s.id,
            admissionNo: s.admissionNo || s.id,
            name: s.name,
            className: s.className || s.class || '',
            section: s.section || '',
            routeId: r?.id || '',
            routeName: r?.routeName || '-',
            vehicleId: v?.id || '',
            vehicleNumber: v?.vehicleNumber || '-',
            stoppageId: st?.id || '',
            stoppageName: st?.stoppageName || '-',
            pickupTime: st?.pickupTime || '07:30',
            dropTime: st?.dropTime || '16:30',
            pickupAttendance: canBoard ? 'Boarded' : 'Not Boarded',
            dropAttendance: canBoard ? 'Boarded' : 'Not Boarded',
            remarks: canBoard ? '' : access.accessReason || 'Fees pending',
            mode: alloc?.pickupDrop || 'Both',
            canUseTransport: canBoard,
            accessStatus: access.accessStatus || 'Allowed',
            accessReason: access.accessReason || '',
          }
        })
        .filter((r) => !filters.route || filters.route === 'All' || r.routeId === filters.route)
        .filter((r) => !filters.vehicle || filters.vehicle === 'All' || r.vehicleId === filters.vehicle)
        .filter((r) => !filters.stoppage || filters.stoppage === 'All' || r.stoppageId === filters.stoppage)
        .filter((r) => !filters.pickupDrop || filters.pickupDrop === 'All' || r.mode === filters.pickupDrop)
    }
    return []
  }

  const apply = async () => {
    const base = buildBaseRows()
    try {
      const saved = await fetchSavedAttendance({ type: 'vanbus', date: filters.date })
      const savedMap = new Map(saved.map((item) => [item.key, item]))
      const merged = base.map((row) => (savedMap.has(row.key) ? { ...row, ...savedMap.get(row.key) } : row))
      setRows(merged)
      setApplied({ ...filters, search })
      setPage(1)
      notify(saved.length ? `Loaded ${merged.length} students (${saved.length} saved transport entries for ${filters.date}).` : `Loaded ${merged.length} students for transport attendance.`)
    } catch {
      setRows(base); setApplied({ ...filters, search }); setPage(1)
      notify(`Loaded ${base.length} students for transport attendance.`)
    }
  }

  const reset = () => {
    setFilters({ branch:'all', academicYear: attAcademicYears[0]||'', date: new Date().toISOString().slice(0,10), route:'All', vehicle:'All', stoppage:'All', pickupDrop:'All' })
    setSearch(''); setApplied(null); setRows([]); setPage(1)
  }

  const filtered = useMemo(() => {
    if (!applied) return []
    const q = (applied.search || '').trim().toLowerCase()
    return rows.filter(r => !q || `${r.name} ${r.admissionNo}`.toLowerCase().includes(q))
  }, [rows, applied])

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE))
  const safePage = Math.min(page, totalPages)
  const pageRows = filtered.slice((safePage-1)*PAGE_SIZE, safePage*PAGE_SIZE)

  const summary = useMemo(() => {
    const src = filtered
    const boarded = src.filter(r=>r.pickupAttendance==='Boarded' || r.dropAttendance==='Boarded').length
    const absent = src.filter(r=>r.pickupAttendance==='Absent' || r.dropAttendance==='Absent').length
    const parent = src.filter(r=>r.pickupAttendance==='Parent Drop' || r.dropAttendance==='Parent Pickup').length
    const pending = src.filter(r=>r.pickupAttendance==='Not Boarded' || r.dropAttendance==='Not Boarded').length
    return { total: src.length, boarded, absent, parent, pending }
  }, [filtered])

  const updateRow = (key, patch) => setRows((prev) => prev.map((r) => {
    if (r.key !== key) return r
    if (patch.pickupAttendance === 'Boarded' && r.canUseTransport === false) {
      notify(`Bus pickup blocked for ${r.name}: ${r.accessStatus}. Enable in Transport Fee Control first.`, 'error')
      return r
    }
    return { ...r, ...patch }
  }))

  const markAllBoarded = () => {
    const targetKeys = new Set(filtered.filter((r) => r.canUseTransport !== false).map((r) => r.key))
    const skippedCount = filtered.length - targetKeys.size
    setRows((prev) => prev.map((r) => (targetKeys.has(r.key) ? { ...r, pickupAttendance: 'Boarded', dropAttendance: 'Boarded' } : r)))
    notify(`Marked ${targetKeys.size} eligible students as Boarded${skippedCount ? ` (${skippedCount} skipped due to pending fees/admin hold)` : ''}.`)
  }

  const save = async () => {
    if (!applied || rows.length === 0) {
      notify('Load students first before saving transport attendance.', 'error')
      return
    }
    setSaving(true)
    try {
      await saveAttendanceRecords({
        type: 'vanbus',
        date: applied.date,
        branchId: applied.branch,
        contextKey: `${applied.branch}:${applied.route}:${applied.vehicle}`,
        rows,
      })
      notify(`Saved Van / Bus attendance for ${rows.length} students (${applied.date}) to MySQL.`)
    } catch (error) {
      notify(error.message || 'Could not save transport attendance.', 'error')
    } finally {
      setSaving(false)
    }
  }

  const exportCsv = () => {
    if (!filtered.length) return notify('No attendance rows to export.', 'error')
    const head = ['Admission No', 'Student Name', 'Class', 'Section', 'Route', 'Vehicle', 'Stoppage', 'Pickup', 'Drop', 'Remarks']
    const csvRows = filtered.map((r) => [r.admissionNo, r.name, r.className, r.section, r.routeName, r.vehicleNumber, r.stoppageName, r.pickupAttendance, r.dropAttendance, r.remarks || ''])
    downloadTableCsv(`vanbus-attendance-${applied?.date || filters.date}.csv`, [head, ...csvRows])
    notify('Transport attendance exported to CSV.')
  }

  const routeStops = useMemo(() => filters.route === 'All' ? stoppages : stoppages.filter(s=>s.routeId===filters.route), [stoppages, filters.route])
  const routeVehicles = useMemo(() => filters.route === 'All' ? vehicles : vehicles.filter(v=>v.routeId===filters.route || !v.routeId), [vehicles, filters.route])

  return (
    <div className="space-y-5">
      <ToastHost toast={toast} onClose={clearToast} />
      <PageHeader icon={Bus} title="Van / Bus Attendance" subtitle="Track pickup and drop transport attendance by route and vehicle.">
        {applied && (
          <button onClick={exportCsv} className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"><Download className="h-3.5 w-3.5"/>CSV</button>
        )}
        <button onClick={save} disabled={saving} className="inline-flex items-center gap-2 rounded-xl bg-emerald-800 px-4 py-2 text-xs font-bold text-white hover:bg-emerald-900 disabled:opacity-60"><Save className="h-4 w-4 text-gold"/>{saving ? 'Saving...' : 'Save Attendance'}</button>
      </PageHeader>

      <Panel className="p-4 space-y-3">
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4 xl:grid-cols-8">
          <select value={filters.branch} onChange={e=>setFilters(f=>({...f,branch:e.target.value}))} className={selectClass}><option value="all">All Branches</option>{branches.map(b=><option key={b.id} value={b.id}>{b.name}</option>)}</select>
          <select value={filters.academicYear} onChange={e=>setFilters(f=>({...f,academicYear:e.target.value}))} className={selectClass}>{attAcademicYears.map(y=><option key={y} value={y}>{y}</option>)}</select>
          <input type="date" value={filters.date} onChange={e=>setFilters(f=>({...f,date:e.target.value}))} className={selectClass} />
          <select value={filters.route} onChange={e=>setFilters(f=>({...f,route:e.target.value, vehicle:'All', stoppage:'All'}))} className={selectClass}><option value="All">All Routes</option>{routes.map(r=><option key={r.id} value={r.id}>{r.routeName}</option>)}</select>
          <select value={filters.vehicle} onChange={e=>setFilters(f=>({...f,vehicle:e.target.value}))} className={selectClass}><option value="All">All Vehicles</option>{routeVehicles.map(v=><option key={v.id} value={v.id}>{v.vehicleNumber}</option>)}</select>
          <select value={filters.stoppage} onChange={e=>setFilters(f=>({...f,stoppage:e.target.value}))} className={selectClass}><option value="All">All Stoppages</option>{routeStops.map(s=><option key={s.id} value={s.id}>{s.stoppageName}</option>)}</select>
          <select value={filters.pickupDrop} onChange={e=>setFilters(f=>({...f,pickupDrop:e.target.value}))} className={selectClass}><option value="All">Pickup / Drop: All</option>{pickupDropOptions.map(o=><option key={o} value={o}>{o}</option>)}</select>
          <SearchBox value={search} onChange={setSearch} placeholder="Search name or admission no..." />
        </div>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2">
            <button onClick={apply} className="inline-flex items-center gap-2 rounded-xl bg-emerald-800 px-4 py-2 text-xs font-bold text-white hover:bg-emerald-900"><Search className="h-3.5 w-3.5"/>Search</button>
            <button onClick={reset} className="inline-flex items-center gap-2 rounded-xl border border-slate-200 px-4 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50"><RotateCcw className="h-3.5 w-3.5"/>Reset</button>
          </div>
          {applied && filtered.length > 0 && (
            <button type="button" onClick={markAllBoarded} className="rounded-lg border border-emerald-200 bg-emerald-50 px-2.5 py-1.5 text-[11px] font-bold text-emerald-800 hover:bg-emerald-100">Mark All Boarded</button>
          )}
        </div>
      </Panel>

      {applied ? (
        <>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
            <SummaryCard label="Total Students" value={summary.total} tone="emerald" icon={Users} />
            <SummaryCard label="Boarded" value={summary.boarded} tone="blue" icon={Bus} />
            <SummaryCard label="Absent" value={summary.absent} tone="rose" icon={Users} />
            <SummaryCard label="Parent Drop / Pickup" value={summary.parent} tone="gold" icon={Users} />
            <SummaryCard label="Pending" value={summary.pending} tone="slate" icon={Users} />
          </div>
          <Panel className="overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs min-w-[1400px]">
                <thead className="bg-slate-50 text-slate-600 border-b border-slate-200"><tr>
                  <th className="p-3">S.No</th><th className="p-3">Admission Number</th><th className="p-3">Student Name</th><th className="p-3">Class</th><th className="p-3">Section</th><th className="p-3">Route Name</th><th className="p-3">Vehicle Number</th><th className="p-3">Stoppage</th><th className="p-3">Fee / Pickup Control</th><th className="p-3">Pickup Time</th><th className="p-3">Drop Time</th><th className="p-3">Pickup Attendance</th><th className="p-3">Drop Attendance</th><th className="p-3">Remarks</th><th className="p-3">Action</th>
                </tr></thead>
                <tbody className="divide-y divide-slate-100">
                  {pageRows.length===0 && <tr><td colSpan={15} className="p-8 text-center text-slate-500">No students match the current filters/search.</td></tr>}
                  {pageRows.map((r, idx) => (
                    <tr key={r.key} className="hover:bg-slate-50/70">
                      <td className="p-3">{(safePage-1)*PAGE_SIZE + idx + 1}</td>
                      <td className="p-3 font-mono text-[11px]">{r.admissionNo}</td>
                      <td className="p-3 font-semibold text-slate-800">{r.name}</td>
                      <td className="p-3">{r.className}</td><td className="p-3">{r.section}</td>
                      <td className="p-3">{r.routeName}</td><td className="p-3">{r.vehicleNumber}</td><td className="p-3">{r.stoppageName}</td>
                      <td className="p-3"><span className={`inline-flex rounded-full border px-2 py-0.5 text-[10px] font-bold ${r.canUseTransport === false ? 'border-rose-200 bg-rose-50 text-rose-700' : 'border-emerald-200 bg-emerald-50 text-emerald-700'}`} title={r.accessReason || ''}>{r.accessStatus || 'Allowed'}</span></td>
                      <td className="p-3">{r.pickupTime}</td><td className="p-3">{r.dropTime}</td>
                      <td className="p-3"><select value={r.pickupAttendance} onChange={e=>updateRow(r.key,{pickupAttendance:e.target.value})} className={cn('rounded-lg border px-2 py-1.5 text-[11px] font-semibold', badge[r.pickupAttendance]||'border-slate-200')}>{transportStatusOptions.map(o=><option key={o} value={o} disabled={o === 'Boarded' && r.canUseTransport === false}>{o}{o === 'Boarded' && r.canUseTransport === false ? ' (Blocked)' : ''}</option>)}</select></td>
                      <td className="p-3"><select value={r.dropAttendance} onChange={e=>updateRow(r.key,{dropAttendance:e.target.value})} className={cn('rounded-lg border px-2 py-1.5 text-[11px] font-semibold', badge[r.dropAttendance]||'border-slate-200')}>{transportStatusOptions.map(o=><option key={o} value={o}>{o}</option>)}</select></td>
                      <td className="p-3"><input value={r.remarks} onChange={e=>updateRow(r.key,{remarks:e.target.value})} placeholder="Remarks" className="w-full rounded-lg border border-slate-200 px-2 py-1.5 text-[11px]" /></td>
                      <td className="p-3"><span className={cn('inline-flex rounded-full border px-2 py-0.5 text-[10px] font-bold', badge[r.pickupAttendance]||'border-slate-200')}>{r.pickupAttendance}</span></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            {totalPages>1 && <Paginator page={safePage} setPage={setPage} total={filtered.length} pageSize={PAGE_SIZE} label="students" />}
          </Panel>
        </>
      ) : (
        <Panel className="p-12 text-center"><div className="text-sm font-semibold text-slate-700">Select filters and click Search</div><div className="mt-1 text-xs text-slate-500">Van / Bus attendance records will be displayed here after you search.</div></Panel>
      )}
    </div>
  )
}
