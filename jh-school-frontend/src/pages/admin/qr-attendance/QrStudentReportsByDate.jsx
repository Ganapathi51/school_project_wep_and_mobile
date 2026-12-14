import { useCallback, useEffect, useMemo, useState } from 'react'
import { Download, Printer, RotateCcw, Search } from 'lucide-react'
import { PageHeader, Paginator, SummaryCard, ToastHost, useToast } from '../academic/AcademicUI'
import { buildDateRange, getQrStudentReportRows, qrBranches, qrClasses, qrSchoolStatuses, qrSections } from '../../../data/qrAttendanceData'
import { fetchQrBootstrap, fetchQrRecords } from '../../../data/qrAttendanceStore'
import { downloadTableCsv, openTablePrint } from '../../../lib/tableExport'

const PAGE_SIZE = 10
const todayStr = new Date().toISOString().slice(0, 10)
const defaultFrom = new Date(Date.now() - 4 * 86400000).toISOString().slice(0, 10)
const statusStyle = {
  Present: 'bg-emerald-100 text-emerald-700',
  Late: 'bg-amber-100 text-amber-700',
  Absent: 'bg-rose-100 text-rose-700',
  'Half Day': 'bg-violet-100 text-violet-700',
  Pending: 'bg-slate-100 text-slate-600',
}

export function QrStudentReportsByDate() {
  const { toast, notify, clearToast } = useToast()
  const [draft, setDraft] = useState({ from: defaultFrom, to: todayStr, branch: 'all', className: 'all', section: 'all', status: 'all' })
  const [applied, setApplied] = useState({ from: defaultFrom, to: todayStr, branch: 'all', className: 'all', section: 'all', status: 'all' })
  const [page, setPage] = useState(1)
  const [catalog, setCatalog] = useState({ branches: qrBranches, classes: qrClasses, sections: qrSections, students: [] })
  const [savedRecords, setSavedRecords] = useState([])

  const loadRange = useCallback(async (from, to) => {
    try {
      const records = await fetchQrRecords({ type: 'school', from, to })
      setSavedRecords(records)
    } catch (error) {
      notify(error.message || 'Unable to load saved school QR scan logs.', 'error')
    }
  }, [notify])

  useEffect(() => {
    let active = true
    fetchQrBootstrap()
      .then((data) => {
        if (!active) return
        setCatalog({
          branches: data.branches?.length ? data.branches : qrBranches,
          classes: data.classes?.length ? data.classes : qrClasses,
          sections: data.sections?.length ? data.sections : qrSections,
          students: data.students || [],
        })
      })
      .catch((error) => {
        if (active) notify(error.message || 'Unable to load school catalog.', 'error')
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
      savedMap.set(`${r.date}:${r.personId || r.key || r.id}`, r)
    }

    if (catalog.students.length === 0) {
      return []
    }

    const dates = buildDateRange(applied.from, applied.to)
    const merged = []
    const seenKeys = new Set()
    for (const date of dates) {
      for (const stu of catalog.students) {
        const personId = String(stu.id)
        const key = `${date}:${personId}`
        seenKeys.add(key)
        const saved = savedMap.get(key)
        merged.push({
          id: key,
          studentId: personId,
          date,
          name: stu.name,
          admissionNo: stu.admissionNo || personId,
          branchId: String(stu.branchId || '1'),
          branchName: branchNameById.get(String(stu.branchId || '1')) || 'Main Campus',
          className: stu.className || 'Grade 1',
          section: stu.section || 'A',
          scanTime: saved?.scanTime || '-',
          status: saved?.status || 'Pending',
          verifiedBy: saved?.verifiedBy || '-',
        })
      }
    }

    for (const r of savedRecords) {
      const k = `${r.date}:${r.personId || r.key}`
      if (!seenKeys.has(k)) {
        merged.push({
          id: k,
          studentId: String(r.personId || r.key),
          date: r.date,
          name: r.name || 'Student',
          admissionNo: r.admissionNo || '-',
          branchId: String(r.branchId || '1'),
          branchName: branchNameById.get(String(r.branchId || '1')) || 'Main Campus',
          className: r.className || 'Grade 1',
          section: r.section || 'A',
          scanTime: r.scanTime || '-',
          status: r.status || 'Present',
          verifiedBy: r.verifiedBy || 'QR Scanner',
        })
      }
    }
    return merged
  }, [applied.from, applied.to, branchNameById, catalog.students, savedRecords])

  const filtered = useMemo(() => allRows.filter((r) => {
    if (applied.branch !== 'all' && String(r.branchId) !== String(applied.branch)) return false
    if (applied.className !== 'all' && r.className !== applied.className) return false
    if (applied.section !== 'all' && r.section !== applied.section) return false
    if (applied.status !== 'all' && r.status !== applied.status) return false
    return true
  }), [allRows, applied])

  const safePage = Math.min(page, Math.max(1, Math.ceil(filtered.length / PAGE_SIZE)))
  const visible = filtered.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE)

  const summary = useMemo(() => ([
    { label: 'Total Logs', value: filtered.length, tone: 'slate' },
    { label: 'Present', value: filtered.filter((r) => r.status === 'Present').length, tone: 'emerald' },
    { label: 'Late', value: filtered.filter((r) => r.status === 'Late').length, tone: 'amber' },
    { label: 'Absent / Pending', value: filtered.filter((r) => r.status === 'Absent' || r.status === 'Pending').length, tone: 'rose' },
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
    notify('Student QR attendance report generated.')
  }

  const handleReset = () => {
    const clean = { from: defaultFrom, to: todayStr, branch: 'all', className: 'all', section: 'all', status: 'all' }
    setDraft(clean)
    setApplied(clean)
    setPage(1)
    loadRange(defaultFrom, todayStr)
    notify('Report filters reset.', 'warning')
  }

  const exportRows = () => [
    ['Student Name', 'Admission No', 'Class & Section', 'Branch', 'Date', 'Scan Time', 'Status', 'Verified By'],
    ...filtered.map((r) => [r.name, r.admissionNo, `${r.className} (${r.section})`, r.branchName, r.date, r.scanTime, r.status, r.verifiedBy]),
  ]

  const handleCsv = () => {
    if (!filtered.length) return notify('No rows to export.', 'warning')
    downloadTableCsv(`qr-student-report-${applied.from}-to-${applied.to}.csv`, exportRows())
    notify('Student QR attendance CSV exported.')
  }

  const handlePrint = () => {
    if (!filtered.length) return notify('No rows to print.', 'warning')
    openTablePrint(`Student QR Attendance Report (${applied.from} to ${applied.to})`, exportRows())
    notify('Opening printable Student QR Attendance Report.')
  }

  return (
    <div className="space-y-6">
      <ToastHost toast={toast} onClose={clearToast} />
      <PageHeader
        title="Student Reports By Date"
        subtitle="Generate student QR attendance reports across date ranges"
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

      <form onSubmit={handleSearch} className="grid grid-cols-1 gap-3 rounded-2xl border border-slate-200/80 bg-white p-4 shadow-sm md:grid-cols-3 xl:grid-cols-7">
        <input type="date" value={draft.from} onChange={(e) => setDraft({ ...draft, from: e.target.value })} className="rounded-xl border border-slate-200 px-3 py-2 text-sm" />
        <input type="date" value={draft.to} onChange={(e) => setDraft({ ...draft, to: e.target.value })} className="rounded-xl border border-slate-200 px-3 py-2 text-sm" />
        <select value={draft.branch} onChange={(e) => setDraft({ ...draft, branch: e.target.value })} className="rounded-xl border border-slate-200 px-3 py-2 text-sm">
          <option value="all">All Branches</option>
          {catalog.branches.map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}
        </select>
        <select value={draft.className} onChange={(e) => setDraft({ ...draft, className: e.target.value })} className="rounded-xl border border-slate-200 px-3 py-2 text-sm">
          <option value="all">All Classes</option>
          {catalog.classes.map((c) => <option key={c} value={c}>{c}</option>)}
        </select>
        <select value={draft.section} onChange={(e) => setDraft({ ...draft, section: e.target.value })} className="rounded-xl border border-slate-200 px-3 py-2 text-sm">
          <option value="all">All Sections</option>
          {catalog.sections.map((s) => <option key={s} value={s}>{s}</option>)}
        </select>
        <select value={draft.status} onChange={(e) => setDraft({ ...draft, status: e.target.value })} className="rounded-xl border border-slate-200 px-3 py-2 text-sm">
          <option value="all">All Status</option>
          {qrSchoolStatuses.map((s) => <option key={s} value={s}>{s}</option>)}
        </select>
        <div className="flex gap-2">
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
                <th className="px-4 py-3">Admission No</th>
                <th className="px-4 py-3">Class & Section</th>
                <th className="px-4 py-3">Branch</th>
                <th className="px-4 py-3">Date</th>
                <th className="px-4 py-3">Scan Time</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">Verified By</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {visible.map((r) => (
                <tr key={r.id} className="hover:bg-slate-50/70">
                  <td className="px-4 py-3 font-medium text-slate-900">{r.name}</td>
                  <td className="px-4 py-3 font-mono text-xs text-slate-600">{r.admissionNo}</td>
                  <td className="px-4 py-3 text-slate-600">{r.className} ({r.section})</td>
                  <td className="px-4 py-3 text-slate-600">{r.branchName}</td>
                  <td className="px-4 py-3 text-slate-600">{r.date}</td>
                  <td className="px-4 py-3 font-mono text-xs text-slate-600">{r.scanTime}</td>
                  <td className="px-4 py-3">
                    <span className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-semibold ${statusStyle[r.status] || 'bg-slate-100 text-slate-600'}`}>
                      {r.status}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-slate-600">{r.verifiedBy}</td>
                </tr>
              ))}
              {visible.length === 0 && (
                <tr><td colSpan={8} className="px-4 py-10 text-center text-sm text-slate-400">No student QR report rows matched your filter.</td></tr>
              )}
            </tbody>
          </table>
        </div>
        <Paginator page={safePage} setPage={setPage} total={filtered.length} pageSize={PAGE_SIZE} label="records" />
      </div>
    </div>
  )
}
