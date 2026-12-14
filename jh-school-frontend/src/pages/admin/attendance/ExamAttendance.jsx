import { useEffect, useMemo, useState } from 'react'
import { ClipboardCheck, Download, RotateCcw, Save, Search, Users } from 'lucide-react'
import { cn } from '../../../lib/utils'
import { attBranches, attAcademicYears, attClasses, attSections, examStatusOptions, getExamAttendanceRows, examTerms as fallbackTerms, examSetups as fallbackSetups, examHalls as fallbackHalls } from '../../../data/attendanceData'
import { examSubjectsMaster } from '../../../data/examData'
import { getClassesForBranch, getSectionsForClass } from '../../../data/examCatalogUtils'
import { fetchAttendanceBootstrap, fetchSavedAttendance, saveAttendanceRecords } from '../../../data/attendanceStore'
import { downloadTableCsv } from '../../../lib/tableExport'
import { PageHeader, Panel, SummaryCard, SearchBox, Paginator, ToastHost, useToast, selectClass } from '../academic/AcademicUI'

const PAGE_SIZE = 10
const badge = { Present:'bg-success-bg text-success-dark border-success/30', Absent:'bg-error-bg text-error border-error/30', 'Malpractice / UFM':'bg-rose-100 text-rose-800 border-rose-300', 'Medical Leave':'bg-warning-bg text-warning-dark border-warning/30', Exempted:'bg-blue-50 text-blue-700 border-blue-200' }

export function ExamAttendance() {
  const { toast, notify, clearToast } = useToast()
  const [catalog, setCatalog] = useState(null)
  const [filters, setFilters] = useState({ branch:'all', academicYear: attAcademicYears[0]||'', examTerm:'All', exam:'All', examDate: new Date().toISOString().slice(0,10), className:'All', section:'All', subject:'All', examHall:'All' })
  const [search, setSearch] = useState('')
  const [applied, setApplied] = useState(null)
  const [rows, setRows] = useState([])
  const [page, setPage] = useState(1)
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    fetchAttendanceBootstrap()
      .then((data) => setCatalog(data))
      .catch((error) => notify(error.message || 'Unable to load exam attendance catalog.', 'error'))
  }, [])

  const branches = catalog?.branches || attBranches
  const classes = catalog ? getClassesForBranch(catalog, filters.branch) : attClasses
  const sections = catalog ? getSectionsForClass(catalog, filters.branch, filters.className === 'All' ? '' : filters.className) : attSections
  const subjects = catalog?.subjects || examSubjectsMaster
  const examTerms = catalog?.examTerms || []
  const examSetups = catalog?.examSetups || []
  const examHalls = catalog?.examHalls || []

  const examContextKey = (f) => `${f.examTerm}:${f.exam}:${f.subject}:${f.examHall}`

  const buildBaseRows = () => {
    if (catalog?.students?.length) {
      const hallNames = examHalls.map((h) => h.hallName || h.name).filter(Boolean)
      return catalog.students
        .filter((s) => s.status !== 'Deactivated')
        .filter((s) => !filters.branch || filters.branch === 'all' || String(s.branchId) === String(filters.branch))
        .filter((s) => !filters.className || filters.className === 'All' || (s.className || s.class) === filters.className)
        .filter((s) => !filters.section || filters.section === 'All' || s.section === filters.section)
        .map((s, i) => ({
          key: s.id,
          admissionNo: s.admissionNo || s.id,
          name: s.name,
          className: s.className || s.class || '',
          section: s.section || '',
          rollNo: s.rollNo || String(100 + i + 1),
          examHall: filters.examHall && filters.examHall !== 'All' ? filters.examHall : (hallNames[i % (hallNames.length || 1)] || 'Main Hall A'),
          status: 'Present',
          remarks: '',
        }))
    }
    return []
  }

  const apply = async () => {
    const base = buildBaseRows()
    const dateKey = filters.examDate || new Date().toISOString().slice(0, 10)
    const ctxKey = examContextKey(filters)
    try {
      const saved = await fetchSavedAttendance({ type: 'exam', date: dateKey, contextKey: ctxKey })
      const savedMap = new Map(saved.map((item) => [item.key, item]))
      const merged = base.map((row) => (savedMap.has(row.key) ? { ...row, ...savedMap.get(row.key) } : row))
      setRows(merged)
      setApplied({ ...filters, examDate: dateKey, search })
      setPage(1)
      notify(saved.length ? `Loaded ${merged.length} students (${saved.length} saved exam entries).` : `Loaded ${merged.length} students for exam attendance.`)
    } catch {
      setRows(base); setApplied({ ...filters, examDate: dateKey, search }); setPage(1)
      notify(`Loaded ${base.length} students for exam attendance.`)
    }
  }

  const reset = () => {
    setFilters({ branch:'all', academicYear: attAcademicYears[0]||'', examTerm:'All', exam:'All', examDate: new Date().toISOString().slice(0,10), className:'All', section:'All', subject:'All', examHall:'All' })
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
    return { total: src.length, present: src.filter(r=>r.status==='Present').length, absent: src.filter(r=>r.status==='Absent').length, medical: src.filter(r=>r.status==='Medical Leave').length, exempted: src.filter(r=>r.status==='Exempted').length }
  }, [filtered])

  const updateRow = (key, patch) => setRows(prev => prev.map(r => r.key===key ? { ...r, ...patch } : r))

  const markAllStatus = (status) => {
    const targetKeys = new Set(filtered.map((r) => r.key))
    setRows((prev) => prev.map((r) => (targetKeys.has(r.key) ? { ...r, status } : r)))
    notify(`Marked ${filtered.length} students as ${status}.`)
  }

  const save = async () => {
    if (!applied || rows.length === 0) {
      notify('Load students first before saving exam attendance.', 'error')
      return
    }
    setSaving(true)
    try {
      await saveAttendanceRecords({
        type: 'exam',
        date: applied.examDate,
        branchId: applied.branch,
        contextKey: examContextKey(applied),
        rows,
      })
      notify(`Saved exam attendance for ${rows.length} students (${applied.examDate}) to MySQL.`)
    } catch (error) {
      notify(error.message || 'Could not save exam attendance.', 'error')
    } finally {
      setSaving(false)
    }
  }

  const exportCsv = () => {
    if (!filtered.length) return notify('No attendance rows to export.', 'error')
    const head = ['Admission No', 'Student Name', 'Class', 'Section', 'Roll No', 'Exam Hall', 'Date', 'Status', 'Remarks']
    const csvRows = filtered.map((r) => [r.admissionNo, r.name, r.className, r.section, r.rollNo, r.examHall, applied?.examDate || '', r.status, r.remarks || ''])
    downloadTableCsv(`exam-attendance-${applied?.examDate || 'report'}.csv`, [head, ...csvRows])
    notify('Exam attendance exported to CSV.')
  }

  const selectedTerm = examTerms.find(t=>t.id===applied?.examTerm)
  const selectedExam = examSetups.find(e=>e.id===applied?.exam)
  const selectedHall = examHalls.find(h=>(h.hallName||h.name)===applied?.examHall || h.id===applied?.examHall)

  return (
    <div className="space-y-5">
      <ToastHost toast={toast} onClose={clearToast} />
      <PageHeader icon={ClipboardCheck} title="Exam Attendance" subtitle="Record student attendance for examinations by hall and subject.">
        {applied && (
          <button onClick={exportCsv} className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"><Download className="h-3.5 w-3.5"/>CSV</button>
        )}
        <button onClick={save} disabled={saving} className="inline-flex items-center gap-2 rounded-xl bg-emerald-800 px-4 py-2 text-xs font-bold text-white hover:bg-emerald-900 disabled:opacity-60"><Save className="h-4 w-4 text-gold"/>{saving ? 'Saving...' : 'Save Attendance'}</button>
      </PageHeader>

      <Panel className="p-4 space-y-3">
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
          <select value={filters.branch} onChange={e=>setFilters(f=>({...f,branch:e.target.value,className:'All',section:'All'}))} className={selectClass}><option value="all">All Branches</option>{branches.map(b=><option key={b.id} value={b.id}>{b.name}</option>)}</select>
          <select value={filters.academicYear} onChange={e=>setFilters(f=>({...f,academicYear:e.target.value}))} className={selectClass}>{attAcademicYears.map(y=><option key={y} value={y}>{y}</option>)}</select>
          <select value={filters.examTerm} onChange={e=>setFilters(f=>({...f,examTerm:e.target.value}))} className={selectClass}><option value="All">All Exam Terms</option>{examTerms.map(t=><option key={t.id} value={t.id}>{t.name || t.termName}</option>)}</select>
          <select value={filters.exam} onChange={e=>setFilters(f=>({...f,exam:e.target.value}))} className={selectClass}><option value="All">All Exams</option>{examSetups.map(ex=><option key={ex.id} value={ex.id}>{ex.examName || ex.name || ex.id}</option>)}</select>
          <input type="date" value={filters.examDate} onChange={e=>setFilters(f=>({...f,examDate:e.target.value}))} className={selectClass} />
          <select value={filters.className} onChange={e=>setFilters(f=>({...f,className:e.target.value,section:'All'}))} className={selectClass}><option value="All">All Classes</option>{classes.map(c=><option key={c} value={c}>{c}</option>)}</select>
          <select value={filters.section} onChange={e=>setFilters(f=>({...f,section:e.target.value}))} className={selectClass}><option value="All">All Sections</option>{sections.map(s=><option key={s} value={s}>{s}</option>)}</select>
          <select value={filters.subject} onChange={e=>setFilters(f=>({...f,subject:e.target.value}))} className={selectClass}><option value="All">All Subjects</option>{subjects.map(s=><option key={s} value={s}>{s}</option>)}</select>
          <select value={filters.examHall} onChange={e=>setFilters(f=>({...f,examHall:e.target.value}))} className={selectClass}><option value="All">All Exam Halls</option>{examHalls.map(h=>{ const name=h.hallName||h.name; return <option key={h.id} value={name}>{name}</option> })}</select>
          <SearchBox value={search} onChange={setSearch} placeholder="Search name or admission no..." />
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
        <Panel className="p-4">
          <div className="text-sm font-bold text-slate-900 mb-2">Selected Exam Details</div>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4 text-xs">
            <Info label="Exam Term" value={selectedTerm?.name || selectedTerm?.termName || applied.examTerm || 'All'} />
            <Info label="Exam" value={selectedExam?.examName || selectedExam?.name || applied.exam || 'All'} />
            <Info label="Exam Date" value={applied.examDate || 'Not specified'} />
            <Info label="Class / Section" value={`${applied.className === 'All' ? 'All' : applied.className} ${applied.section !== 'All' ? '- ' + applied.section : ''}`} />
            <Info label="Subject" value={applied.subject || 'All'} />
            <Info label="Exam Hall" value={selectedHall?.hallName || selectedHall?.name || applied.examHall || 'All'} />
            <Info label="Branch" value={branches.find(b=>String(b.id)===String(applied.branch))?.name || 'All Branches'} />
            <Info label="Academic Year" value={applied.academicYear} />
          </div>
        </Panel>
      )}

      {applied ? (
        <>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
            <SummaryCard label="Total Students" value={summary.total} tone="emerald" icon={Users} />
            <SummaryCard label="Present" value={summary.present} tone="blue" icon={Users} />
            <SummaryCard label="Absent" value={summary.absent} tone="rose" icon={Users} />
            <SummaryCard label="Medical Leave" value={summary.medical} tone="gold" icon={Users} />
            <SummaryCard label="Exempted" value={summary.exempted} tone="slate" icon={Users} />
          </div>
          <Panel className="overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs min-w-[1000px]">
                <thead className="bg-slate-50 text-slate-600 border-b border-slate-200"><tr>
                  <th className="p-3">S.No</th><th className="p-3">Admission Number</th><th className="p-3">Student Name</th><th className="p-3">Class</th><th className="p-3">Section</th><th className="p-3">Roll Number</th><th className="p-3">Exam Hall</th><th className="p-3">Attendance Status</th><th className="p-3">Remarks</th><th className="p-3">Action</th>
                </tr></thead>
                <tbody className="divide-y divide-slate-100">
                  {pageRows.length===0 && <tr><td colSpan={10} className="p-8 text-center text-slate-500">No students match the current filters/search.</td></tr>}
                  {pageRows.map((r, idx) => (
                    <tr key={r.key} className="hover:bg-slate-50/70">
                      <td className="p-3">{(safePage-1)*PAGE_SIZE + idx + 1}</td>
                      <td className="p-3 font-mono text-[11px]">{r.admissionNo}</td>
                      <td className="p-3 font-semibold text-slate-800">{r.name}</td>
                      <td className="p-3">{r.className}</td><td className="p-3">{r.section}</td><td className="p-3">{r.rollNo}</td>
                      <td className="p-3">{r.examHall}</td>
                      <td className="p-3"><select value={r.status} onChange={e=>updateRow(r.key,{status:e.target.value})} className={cn('rounded-lg border px-2 py-1.5 text-[11px] font-semibold', badge[r.status]||'border-slate-200')}>{examStatusOptions.map(o=><option key={o} value={o}>{o}</option>)}</select></td>
                      <td className="p-3"><input value={r.remarks} onChange={e=>updateRow(r.key,{remarks:e.target.value})} placeholder="Remarks" className="w-full rounded-lg border border-slate-200 px-2 py-1.5 text-[11px]" /></td>
                      <td className="p-3"><span className={cn('inline-flex rounded-full border px-2 py-0.5 text-[10px] font-bold', badge[r.status]||'border-slate-200')}>{r.status}</span></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            {totalPages>1 && <Paginator page={safePage} setPage={setPage} total={filtered.length} pageSize={PAGE_SIZE} label="students" />}
          </Panel>
        </>
      ) : (
        <Panel className="p-12 text-center"><div className="text-sm font-semibold text-slate-700">Select filters and click Search</div><div className="mt-1 text-xs text-slate-500">Exam attendance records will be displayed here after you search.</div></Panel>
      )}
    </div>
  )
}

function Info({ label, value }) { return <div><div className="text-[10px] uppercase tracking-wide font-bold text-slate-400">{label}</div><div className="mt-0.5 font-medium text-slate-800">{value ?? '-'}</div></div> }
