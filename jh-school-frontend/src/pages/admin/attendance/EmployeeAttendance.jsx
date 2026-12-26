import { useEffect, useMemo, useState } from 'react'
import { useOutletContext } from 'react-router-dom'
import { Briefcase, Download, RotateCcw, Save, Search, Users } from 'lucide-react'
import { AttendanceApprovalsPanel } from '../../../components/AttendanceApprovalsPanel'
import { cn } from '../../../lib/utils'
import { attBranches, employeeStatusOptions, getEmployeeAttendanceRows, initialDepartments, initialDesignations } from '../../../data/attendanceData'
import { employeeRoles } from '../../../data/employeeData'
import { fetchAttendanceBootstrap, fetchSavedAttendance, saveAttendanceRecords } from '../../../data/attendanceStore'
import { downloadTableCsv } from '../../../lib/tableExport'
import { PageHeader, Panel, SummaryCard, SearchBox, Paginator, ToastHost, useToast, selectClass } from '../academic/AcademicUI'

const PAGE_SIZE = 10
const badge = { Present:'bg-success-bg text-success-dark border-success/30', Absent:'bg-error-bg text-error border-error/30', Late:'bg-warning-bg text-warning-dark border-warning/30', 'Half Day':'bg-blue-50 text-blue-700 border-blue-200', Leave:'bg-violet-50 text-violet-700 border-violet-200' }

export function EmployeeAttendance() {
  const outletCtx = useOutletContext() || {}
  const currentUser = outletCtx.currentUser || null
  const canApprove = currentUser?.role === 'super_admin' || currentUser?.role === 'admin'
  const { toast, notify, clearToast } = useToast()
  const [approvalRefresh, setApprovalRefresh] = useState(0)
  const [catalog, setCatalog] = useState(null)
  const [filters, setFilters] = useState({ branch: 'all', date: new Date().toISOString().slice(0,10), department: 'All', designation: 'All', role: 'All' })
  const [search, setSearch] = useState('')
  const [applied, setApplied] = useState(null)
  const [rows, setRows] = useState([])
  const [page, setPage] = useState(1)
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    fetchAttendanceBootstrap()
      .then((data) => setCatalog(data))
      .catch((error) => notify(error.message || 'Unable to load employees from MySQL.', 'error'))
  }, [])

  const branches = catalog?.branches || attBranches
  const departments = catalog?.departments || initialDepartments
  const designations = catalog?.designations || initialDesignations

  const buildBaseRows = () => {
    if (catalog?.employees?.length) {
      const deptById = Object.fromEntries(departments.map((d) => [d.id, d.name]))
      const desigById = Object.fromEntries(designations.map((d) => [d.id, d.name]))
      return catalog.employees
        .filter((e) => e.status !== 'Inactive')
        .filter((e) => !filters.branch || filters.branch === 'all' || String(e.branchId) === String(filters.branch) || e.branchId === 'all')
        .filter((e) => !filters.department || filters.department === 'All' || e.departmentId === filters.department)
        .filter((e) => !filters.designation || filters.designation === 'All' || e.designationId === filters.designation)
        .filter((e) => !filters.role || filters.role === 'All' || e.role === filters.role)
        .map((e) => ({
          key: e.id,
          employeeId: e.employeeId || e.employeeCode || e.id,
          name: e.name,
          department: e.departmentName || deptById[e.departmentId] || '-',
          designation: e.designationName || desigById[e.designationId] || '-',
          role: e.role || '-',
          mobile: e.mobile || e.phone || '-',
          status: 'Present',
          checkIn: '08:30',
          checkOut: '15:30',
          remarks: '',
        }))
    }
    return []
  }

  const apply = async () => {
    const base = buildBaseRows()
    try {
      const saved = await fetchSavedAttendance({ type: 'employee', date: filters.date })
      const savedMap = new Map(saved.map((item) => [item.key, item]))
      const merged = base.map((row) => (savedMap.has(row.key) ? { ...row, ...savedMap.get(row.key) } : row))
      setRows(merged)
      setApplied({ ...filters, search })
      setPage(1)
      notify(saved.length ? `Loaded ${merged.length} employees (${saved.length} saved entries for ${filters.date}).` : `Loaded ${merged.length} employees for attendance.`)
    } catch {
      setRows(base); setApplied({ ...filters, search }); setPage(1)
      notify(`Loaded ${base.length} employees for attendance.`)
    }
  }

  const reset = () => {
    setFilters({ branch: 'all', date: new Date().toISOString().slice(0,10), department: 'All', designation: 'All', role: 'All' })
    setSearch(''); setApplied(null); setRows([]); setPage(1)
  }

  const filtered = useMemo(() => {
    if (!applied) return []
    const q = (applied.search || '').trim().toLowerCase()
    return rows.filter(r => !q || `${r.name} ${r.employeeId}`.toLowerCase().includes(q))
  }, [rows, applied])

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE))
  const safePage = Math.min(page, totalPages)
  const pageRows = filtered.slice((safePage-1)*PAGE_SIZE, safePage*PAGE_SIZE)

  const summary = useMemo(() => {
    const src = filtered
    return { total: src.length, present: src.filter(r=>r.status==='Present').length, absent: src.filter(r=>r.status==='Absent').length, late: src.filter(r=>r.status==='Late').length, leave: src.filter(r=>r.status==='Leave'||r.status==='Half Day').length }
  }, [filtered])

  const updateRow = (key, patch) => setRows(prev => prev.map(r => r.key===key ? { ...r, ...patch } : r))

  const markAllStatus = (status) => {
    const targetKeys = new Set(filtered.map((r) => r.key))
    setRows((prev) => prev.map((r) => (targetKeys.has(r.key) ? { ...r, status } : r)))
    notify(`Marked ${filtered.length} employees as ${status}.`)
  }

  const save = async () => {
    if (!applied || rows.length === 0) {
      notify('Load employees first before saving attendance.', 'error')
      return
    }
    setSaving(true)
    try {
      const res = await saveAttendanceRecords({
        type: 'employee',
        date: applied.date,
        branchId: applied.branch,
        contextKey: `${applied.branch}:${applied.department}:${applied.role}`,
        rows,
      })
      if (res?.requiresApproval) {
        notify(res.message || 'Entry window closed. Submitted for Principal approval.', 'warning')
        setApprovalRefresh((n) => n + 1)
      } else {
        notify(`Saved attendance for ${rows.length} employees (${applied.date}) to MySQL.`)
      }
    } catch (error) {
      notify(error.message || 'Could not save attendance.', 'error')
    } finally {
      setSaving(false)
    }
  }

  const exportCsv = () => {
    if (!filtered.length) return notify('No attendance rows to export.', 'error')
    const head = ['Employee ID', 'Name', 'Department', 'Designation', 'Role', 'Mobile', 'Date', 'Status', 'Check In', 'Check Out', 'Remarks']
    const csvRows = filtered.map((r) => [r.employeeId, r.name, r.department, r.designation, r.role, r.mobile, applied?.date || filters.date, r.status, r.checkIn || '', r.checkOut || '', r.remarks || ''])
    downloadTableCsv(`employee-attendance-${applied?.date || filters.date}.csv`, [head, ...csvRows])
    notify('Employee attendance exported to CSV.')
  }

  return (
    <div className="space-y-5">
      <ToastHost toast={toast} onClose={clearToast} />
      <PageHeader icon={Briefcase} title="Employee Attendance" subtitle="Track employee attendance with check-in/check-out and remarks.">
        {applied && (
          <button onClick={exportCsv} className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"><Download className="h-3.5 w-3.5"/>CSV</button>
        )}
        <button onClick={save} disabled={saving} className="inline-flex items-center gap-2 rounded-xl bg-emerald-800 px-4 py-2 text-xs font-bold text-white hover:bg-emerald-900 disabled:opacity-60"><Save className="h-4 w-4 text-gold"/>{saving ? 'Saving...' : 'Save Attendance'}</button>
      </PageHeader>

      <AttendanceApprovalsPanel
        attType="employee"
        date={applied?.date || filters.date}
        branchId={filters.branch}
        canApprove={canApprove}
        refreshTrigger={approvalRefresh}
        onNotify={notify}
        onApproved={() => { if (applied) apply() }}
      />

      <Panel className="p-4 space-y-3">
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-6">
          <select value={filters.branch} onChange={e=>setFilters(f=>({...f,branch:e.target.value}))} className={selectClass}><option value="all">All Branches</option>{branches.map(b=><option key={b.id} value={b.id}>{b.name}</option>)}</select>
          <input type="date" value={filters.date} onChange={e=>setFilters(f=>({...f,date:e.target.value}))} className={selectClass} />
          <select value={filters.department} onChange={e=>setFilters(f=>({...f,department:e.target.value}))} className={selectClass}><option value="All">All Departments</option>{departments.map(d=><option key={d.id} value={d.id}>{d.name}</option>)}</select>
          <select value={filters.designation} onChange={e=>setFilters(f=>({...f,designation:e.target.value}))} className={selectClass}><option value="All">All Designations</option>{designations.map(d=><option key={d.id} value={d.id}>{d.name}</option>)}</select>
          <select value={filters.role} onChange={e=>setFilters(f=>({...f,role:e.target.value}))} className={selectClass}><option value="All">All Roles</option>{employeeRoles.map(r=><option key={r} value={r}>{r}</option>)}</select>
          <SearchBox value={search} onChange={setSearch} placeholder="Search name or employee ID..." />
        </div>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2">
            <button onClick={apply} className="inline-flex items-center gap-2 rounded-xl bg-emerald-800 px-4 py-2 text-xs font-bold text-white hover:bg-emerald-900"><Search className="h-3.5 w-3.5"/>Search</button>
            <button onClick={reset} className="inline-flex items-center gap-2 rounded-xl border border-slate-200 px-4 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50"><RotateCcw className="h-3.5 w-3.5"/>Reset</button>
          </div>
          {applied && filtered.length > 0 && (
            <div className="flex flex-wrap items-center gap-1.5">
              <button type="button" onClick={() => markAllStatus('Present')} className="rounded-lg border border-emerald-200 bg-emerald-50 px-2.5 py-1.5 text-[11px] font-bold text-emerald-800 hover:bg-emerald-100">Mark All Present</button>
              <button type="button" onClick={() => markAllStatus('Absent')} className="rounded-lg border border-rose-200 bg-rose-50 px-2.5 py-1.5 text-[11px] font-bold text-rose-700 hover:bg-rose-100">Mark All Absent</button>
            </div>
          )}
        </div>
      </Panel>

      {applied ? (
        <>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
            <SummaryCard label="Total Employees" value={summary.total} tone="emerald" icon={Users} />
            <SummaryCard label="Present" value={summary.present} tone="blue" icon={Users} />
            <SummaryCard label="Absent" value={summary.absent} tone="rose" icon={Users} />
            <SummaryCard label="Late" value={summary.late} tone="gold" icon={Users} />
            <SummaryCard label="Leave / Half Day" value={summary.leave} tone="slate" icon={Users} />
          </div>
          <Panel className="overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs min-w-[1200px]">
                <thead className="bg-slate-50 text-slate-600 border-b border-slate-200"><tr>
                  <th className="p-3">S.No</th><th className="p-3">Employee ID</th><th className="p-3">Employee Name</th><th className="p-3">Department</th><th className="p-3">Designation</th><th className="p-3">Role</th><th className="p-3">Mobile Number</th><th className="p-3">Attendance Status</th><th className="p-3">Check-in</th><th className="p-3">Check-out</th><th className="p-3">Remarks</th><th className="p-3">Action</th>
                </tr></thead>
                <tbody className="divide-y divide-slate-100">
                  {pageRows.length===0 && <tr><td colSpan={12} className="p-8 text-center text-slate-500">No employees match the current filters/search.</td></tr>}
                  {pageRows.map((r, idx) => (
                    <tr key={r.key} className="hover:bg-slate-50/70">
                      <td className="p-3">{(safePage-1)*PAGE_SIZE + idx + 1}</td>
                      <td className="p-3 font-mono text-[11px]">{r.employeeId}</td>
                      <td className="p-3 font-semibold text-slate-800">{r.name}</td>
                      <td className="p-3">{r.department}</td><td className="p-3">{r.designation}</td><td className="p-3">{r.role}</td><td className="p-3">{r.mobile}</td>
                      <td className="p-3"><select value={r.status} onChange={e=>updateRow(r.key,{status:e.target.value})} className={cn('rounded-lg border px-2 py-1.5 text-[11px] font-semibold', badge[r.status]||'border-slate-200')}>{employeeStatusOptions.map(o=><option key={o} value={o}>{o}</option>)}</select></td>
                      <td className="p-3"><input type="time" value={r.checkIn} onChange={e=>updateRow(r.key,{checkIn:e.target.value})} className="rounded-lg border border-slate-200 px-2 py-1.5 text-[11px]" /></td>
                      <td className="p-3"><input type="time" value={r.checkOut} onChange={e=>updateRow(r.key,{checkOut:e.target.value})} className="rounded-lg border border-slate-200 px-2 py-1.5 text-[11px]" /></td>
                      <td className="p-3"><input value={r.remarks} onChange={e=>updateRow(r.key,{remarks:e.target.value})} placeholder="Remarks" className="w-full rounded-lg border border-slate-200 px-2 py-1.5 text-[11px]" /></td>
                      <td className="p-3"><span className={cn('inline-flex rounded-full border px-2 py-0.5 text-[10px] font-bold', badge[r.status])}>{r.status}</span></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            {totalPages>1 && <Paginator page={safePage} setPage={setPage} total={filtered.length} pageSize={PAGE_SIZE} label="employees" />}
          </Panel>
        </>
      ) : (
        <Panel className="p-12 text-center"><div className="text-sm font-semibold text-slate-700">Select filters and click Search</div><div className="mt-1 text-xs text-slate-500">Employee attendance records will be displayed here after you search.</div></Panel>
      )}
    </div>
  )
}
