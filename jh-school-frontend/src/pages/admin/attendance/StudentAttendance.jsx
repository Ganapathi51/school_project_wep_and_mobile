import { useEffect, useMemo, useState } from 'react'
import { useOutletContext } from 'react-router-dom'
import { CheckCircle2, Download, QrCode, RotateCcw, Save, Search, UserCheck, Users } from 'lucide-react'
import { AttendanceApprovalsPanel } from '../../../components/AttendanceApprovalsPanel'
import { cn } from '../../../lib/utils'
import { attBranches, attAcademicYears, attClasses, attSections, studentStatusOptions, getStudentAttendanceRows } from '../../../data/attendanceData'
import { fetchAttendanceBootstrap, fetchSavedAttendance, markAttendanceByIdentifier, saveAttendanceRecords } from '../../../data/attendanceStore'
import { downloadTableCsv } from '../../../lib/tableExport'
import { PageHeader, Panel, SummaryCard, SearchBox, Paginator, ToastHost, useToast, selectClass } from '../academic/AcademicUI'

const PAGE_SIZE = 10
const badge = { Present:'bg-success-bg text-success-dark border-success/30', Absent:'bg-error-bg text-error border-error/30', Late:'bg-warning-bg text-warning-dark border-warning/30', 'Half Day':'bg-blue-50 text-blue-700 border-blue-200', Leave:'bg-violet-50 text-violet-700 border-violet-200' }

export function StudentAttendance() {
  const outletCtx = useOutletContext() || {}
  const currentUser = outletCtx.currentUser || null
  const canApprove = currentUser?.role === 'super_admin' || currentUser?.role === 'admin'
  const { toast, notify, clearToast } = useToast()
  const [approvalRefresh, setApprovalRefresh] = useState(0)
  const [catalog, setCatalog] = useState(null)
  const [filters, setFilters] = useState({ branch: 'all', academicYear: attAcademicYears[0] || '', date: new Date().toISOString().slice(0,10), className: 'All', section: 'All' })
  const [search, setSearch] = useState('')
  const [applied, setApplied] = useState(null)
  const [rows, setRows] = useState([])
  const [page, setPage] = useState(1)
  const [saving, setSaving] = useState(false)
  const [quickInput, setQuickInput] = useState('')
  const [quickMode, setQuickMode] = useState('auto')
  const [quickStatus, setQuickStatus] = useState('Present')
  const [markingQuick, setMarkingQuick] = useState(false)

  useEffect(() => {
    fetchAttendanceBootstrap()
      .then((data) => setCatalog(data))
      .catch((error) => notify(error.message || 'Unable to load students from MySQL.', 'error'))
  }, [])

  const branches = catalog?.branches || attBranches
  const classes = catalog?.classes || attClasses
  const sections = catalog?.sections || attSections

  const buildBaseRows = () => {
    if (catalog?.students?.length) {
      return catalog.students
        .filter((s) => s.status !== 'Deactivated')
        .filter((s) => !filters.branch || filters.branch === 'all' || String(s.branchId) === String(filters.branch))
        .filter((s) => !filters.className || filters.className === 'All' || (s.className || s.class) === filters.className)
        .filter((s) => !filters.section || filters.section === 'All' || s.section === filters.section)
        .map((s, i) => ({
          key: s.id,
          admissionNo: s.admissionNo || s.id,
          qrCode: s.qrCode || `STU-${s.admissionNo || s.id}`,
          name: s.name,
          className: s.className || s.class || '',
          section: s.section || '',
          rollNo: String(s.rollNo || '').trim() || String(i + 1).padStart(2, '0'),
          status: 'Present',
          attendanceMode: 'Manual',
          remarks: '',
        }))
        .sort((a, b) => String(a.rollNo).localeCompare(String(b.rollNo), undefined, { numeric: true }))
    }
    return []
  }

  const apply = async () => {
    const base = buildBaseRows()
    try {
      const saved = await fetchSavedAttendance({ type: 'student', date: filters.date })
      const savedMap = new Map(saved.map((item) => [item.key, item]))
      const merged = base.map((row) => (savedMap.has(row.key) ? { ...row, ...savedMap.get(row.key) } : row))
      setRows(merged)
      setApplied({ ...filters, search })
      setPage(1)
      notify(saved.length ? `Loaded ${merged.length} students (${saved.length} saved entries for ${filters.date}).` : `Loaded ${merged.length} students for attendance.`)
    } catch {
      setRows(base); setApplied({ ...filters, search }); setPage(1)
      notify(`Loaded ${base.length} students for attendance.`)
    }
  }

  const reset = () => {
    setFilters({ branch: 'all', academicYear: attAcademicYears[0] || '', date: new Date().toISOString().slice(0,10), className: 'All', section: 'All' })
    setSearch(''); setApplied(null); setRows([]); setPage(1)
  }

  const filtered = useMemo(() => {
    if (!applied) return []
    const q = (applied.search || '').trim().toLowerCase()
    return rows.filter(r => !q || `${r.name} ${r.admissionNo} ${r.rollNo} ${r.qrCode || ''}`.toLowerCase().includes(q))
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
    notify(`Marked ${filtered.length} students as ${status}.`)
  }

  const save = async () => {
    if (!applied || rows.length === 0) {
      notify('Load students first before saving attendance.', 'error')
      return
    }
    setSaving(true)
    try {
      const res = await saveAttendanceRecords({
        type: 'student',
        date: applied.date,
        branchId: applied.branch,
        contextKey: `${applied.branch}:${applied.className}:${applied.section}`,
        rows,
      })
      if (res?.requiresApproval) {
        notify(res.message || 'Entry window closed. Submitted for Principal approval.', 'warning')
        setApprovalRefresh((n) => n + 1)
      } else {
        notify(`Saved attendance for ${rows.length} students (${applied.date}) to MySQL.`)
      }
    } catch (error) {
      notify(error.message || 'Could not save attendance.', 'error')
    } finally {
      setSaving(false)
    }
  }

  const handleQuickMark = async (e) => {
    e.preventDefault()
    const token = quickInput.trim()
    if (!token) {
      notify('Enter a student Roll Number or scan a QR code.', 'error')
      return
    }
    const activeDate = applied?.date || filters.date
    const activeBranch = applied?.branch || filters.branch
    const activeClass = applied?.className || filters.className
    const activeSection = applied?.section || filters.section

    setMarkingQuick(true)
    try {
      const payload = {
        date: activeDate,
        branchId: activeBranch,
        className: activeClass,
        section: activeSection,
        status: quickStatus,
        ...(quickMode === 'Roll Number' ? { rollNo: token, attendanceMode: 'Roll Number' } : quickMode === 'QR Code' ? { qrCode: token, attendanceMode: 'QR Code' } : { identifier: token }),
      }
      const res = await markAttendanceByIdentifier(payload)
      const rec = res?.record
      if (res?.requiresApproval) {
        notify(res.message || 'Submitted for Principal approval.', 'warning')
        setApprovalRefresh((n) => n + 1)
        setQuickInput('')
      } else if (rec) {
        setRows((prev) => {
          const exists = prev.some((r) => r.key === rec.key)
          if (exists) {
            return prev.map((r) => (r.key === rec.key ? { ...r, status: rec.status, attendanceMode: rec.attendanceMode || res.resolvedVia } : r))
          }
          return [{
            key: rec.key,
            admissionNo: rec.admissionNo,
            qrCode: rec.qrCode || `STU-${rec.admissionNo}`,
            name: rec.name,
            className: rec.className,
            section: rec.section,
            rollNo: rec.rollNo || '-',
            status: rec.status,
            attendanceMode: rec.attendanceMode || res.resolvedVia,
            remarks: rec.remarks || '',
          }, ...prev]
        })
        if (!applied) setApplied({ ...filters, search })
        notify(`Marked ${rec.name} (Roll ${rec.rollNo || '—'}) as ${rec.status} via ${rec.attendanceMode || res.resolvedVia}.`)
        setQuickInput('')
      }
    } catch (error) {
      notify(error.message || 'Unable to match student by QR code or Roll Number.', 'error')
    } finally {
      setMarkingQuick(false)
    }
  }

  const exportCsv = () => {
    if (!filtered.length) return notify('No attendance rows to export.', 'error')
    const head = ['Admission No', 'Student Name', 'Class', 'Section', 'Roll No', 'Date', 'Status', 'Mode', 'Remarks']
    const csvRows = filtered.map((r) => [r.admissionNo, r.name, r.className, r.section, r.rollNo, applied?.date || filters.date, r.status, r.attendanceMode || 'Manual', r.remarks || ''])
    downloadTableCsv(`student-attendance-${applied?.date || filters.date}.csv`, [head, ...csvRows])
    notify('Attendance exported to CSV.')
  }

  return (
    <div className="space-y-5">
      <ToastHost toast={toast} onClose={clearToast} />
      <PageHeader icon={UserCheck} title="Student Attendance" subtitle="Mark daily attendance manually, by QR Code, or by Student Roll Number.">
        {applied && (
          <button onClick={exportCsv} className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"><Download className="h-3.5 w-3.5"/>CSV</button>
        )}
        <button onClick={save} disabled={saving} className="inline-flex items-center gap-2 rounded-xl bg-emerald-800 px-4 py-2 text-xs font-bold text-white hover:bg-emerald-900 disabled:opacity-60"><Save className="h-4 w-4 text-gold"/>{saving ? 'Saving...' : 'Save Attendance'}</button>
      </PageHeader>

      <AttendanceApprovalsPanel
        attType="student"
        date={applied?.date || filters.date}
        branchId={filters.branch}
        canApprove={canApprove}
        refreshTrigger={approvalRefresh}
        onNotify={notify}
        onApproved={() => { if (applied) apply() }}
      />

      <Panel className="p-4">
        <form onSubmit={handleQuickMark} className="flex flex-wrap items-center gap-2.5">
          <div className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide text-emerald-800">
            <QrCode className="h-4 w-4" /> Quick Mark (QR / Roll No)
          </div>
          <select value={quickMode} onChange={(e) => setQuickMode(e.target.value)} className={selectClass}>
            <option value="auto">Auto (QR or Roll No)</option>
            <option value="Roll Number">By Roll Number</option>
            <option value="QR Code">By QR Code</option>
          </select>
          <input
            value={quickInput}
            onChange={(e) => setQuickInput(e.target.value)}
            placeholder={quickMode === 'Roll Number' ? 'Enter Roll No (e.g. 01, 14)...' : quickMode === 'QR Code' ? 'Scan QR Code (e.g. STU-2026-001)...' : 'Scan QR Code or Enter Roll No...'}
            className="min-w-[240px] flex-1 rounded-xl border border-slate-200 px-3 py-2 text-xs outline-none focus:border-emerald-700"
          />
          <select value={quickStatus} onChange={(e) => setQuickStatus(e.target.value)} className={selectClass}>
            {studentStatusOptions.map((o) => <option key={o} value={o}>{o}</option>)}
          </select>
          <button type="submit" disabled={markingQuick} className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-800 px-4 py-2 text-xs font-bold text-white hover:bg-emerald-900 disabled:opacity-60">
            <CheckCircle2 className="h-3.5 w-3.5" /> {markingQuick ? 'Marking...' : 'Mark & Save'}
          </button>
        </form>
      </Panel>

      <Panel className="p-4 space-y-3">
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-6">
          <select value={filters.branch} onChange={e=>setFilters(f=>({...f,branch:e.target.value}))} className={selectClass}><option value="all">All Branches</option>{branches.map(b=><option key={b.id} value={b.id}>{b.name}</option>)}</select>
          <select value={filters.academicYear} onChange={e=>setFilters(f=>({...f,academicYear:e.target.value}))} className={selectClass}>{attAcademicYears.map(y=><option key={y} value={y}>{y}</option>)}</select>
          <input type="date" value={filters.date} onChange={e=>setFilters(f=>({...f,date:e.target.value}))} className={selectClass} />
          <select value={filters.className} onChange={e=>setFilters(f=>({...f,className:e.target.value}))} className={selectClass}><option value="All">All Classes</option>{classes.map(c=><option key={c} value={c}>{c}</option>)}</select>
          <select value={filters.section} onChange={e=>setFilters(f=>({...f,section:e.target.value}))} className={selectClass}><option value="All">All Sections</option>{sections.map(s=><option key={s} value={s}>{s}</option>)}</select>
          <SearchBox value={search} onChange={setSearch} placeholder="Search roll no, name, or admission..." />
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

      {applied && (
        <>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
            <SummaryCard label="Total Students" value={summary.total} tone="emerald" icon={Users} />
            <SummaryCard label="Present" value={summary.present} tone="blue" icon={CheckCircle2} />
            <SummaryCard label="Absent" value={summary.absent} tone="rose" icon={Users} />
            <SummaryCard label="Late" value={summary.late} tone="gold" icon={Users} />
            <SummaryCard label="Leave / Half Day" value={summary.leave} tone="slate" icon={Users} />
          </div>

          <Panel className="overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs min-w-[900px]">
                <thead className="bg-slate-50 text-slate-600 border-b border-slate-200"><tr>
                  <th className="p-3">S.No</th><th className="p-3">Admission Number</th><th className="p-3">Student Name</th><th className="p-3">Class</th><th className="p-3">Section</th><th className="p-3">Roll Number</th><th className="p-3">Attendance</th><th className="p-3">Remarks</th><th className="p-3">Action</th>
                </tr></thead>
                <tbody className="divide-y divide-slate-100">
                  {pageRows.length===0 && <tr><td colSpan={9} className="p-8 text-center text-slate-500">No students match the current filters/search.</td></tr>}
                  {pageRows.map((r, idx) => (
                    <tr key={r.key} className="hover:bg-slate-50/70">
                      <td className="p-3">{(safePage-1)*PAGE_SIZE + idx + 1}</td>
                      <td className="p-3 font-mono text-[11px]">{r.admissionNo}</td>
                      <td className="p-3 font-semibold text-slate-800">{r.name}</td>
                      <td className="p-3">{r.className}</td><td className="p-3">{r.section}</td><td className="p-3">{r.rollNo}</td>
                      <td className="p-3"><select value={r.status} onChange={e=>updateRow(r.key,{status:e.target.value})} className={cn('rounded-lg border px-2 py-1.5 text-[11px] font-semibold', badge[r.status]||'border-slate-200')}>{studentStatusOptions.map(o=><option key={o} value={o}>{o}</option>)}</select></td>
                      <td className="p-3"><input value={r.remarks} onChange={e=>updateRow(r.key,{remarks:e.target.value})} placeholder="Remarks" className="w-full rounded-lg border border-slate-200 px-2 py-1.5 text-[11px]" /></td>
                      <td className="p-3"><span className={cn('inline-flex rounded-full border px-2 py-0.5 text-[10px] font-bold', badge[r.status])}>{r.status}</span></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            {totalPages>1 && <Paginator page={safePage} setPage={setPage} total={filtered.length} pageSize={PAGE_SIZE} label="students" />}
          </Panel>
        </>
      )}

      {!applied && (
        <Panel className="p-12 text-center"><div className="text-sm font-semibold text-slate-700">Select filters and click Search</div><div className="mt-1 text-xs text-slate-500">Student attendance records will be displayed here after you search.</div></Panel>
      )}
    </div>
  )
}
