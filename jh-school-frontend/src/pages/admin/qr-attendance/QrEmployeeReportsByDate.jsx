import { useCallback, useEffect, useMemo, useState } from 'react'
import { Download, Printer, QrCode, RotateCcw, ScanLine, Search } from 'lucide-react'
import { PageHeader, Paginator, SummaryCard, ToastHost, useToast } from '../academic/AcademicUI'
import { buildDateRange, defaultQrSettings, getQrEmployeeReportRows, qrBranches, qrEmpStatuses } from '../../../data/qrAttendanceData'
import { initialDepartments, initialDesignations } from '../../../data/employeeData'
import { fetchQrBootstrap, fetchQrRecords, submitQrScan } from '../../../data/qrAttendanceStore'
import { downloadTableCsv, openTablePrint } from '../../../lib/tableExport'

const PAGE_SIZE = 10
const todayStr = new Date().toISOString().slice(0, 10)
const defaultFrom = new Date(Date.now() - 4 * 86400000).toISOString().slice(0, 10)
const statusStyle = {
  Present: 'bg-emerald-100 text-emerald-700',
  Late: 'bg-amber-100 text-amber-700',
  Absent: 'bg-rose-100 text-rose-700',
  'Half Day': 'bg-violet-100 text-violet-700',
}

export function QrEmployeeReportsByDate() {
  const { toast, notify, clearToast } = useToast()
  const [draft, setDraft] = useState({ from: defaultFrom, to: todayStr, branch: 'all', department: 'all', designation: 'all', status: 'all' })
  const [applied, setApplied] = useState({ from: defaultFrom, to: todayStr, branch: 'all', department: 'all', designation: 'all', status: 'all' })
  const [page, setPage] = useState(1)
  const [catalog, setCatalog] = useState({
    branches: qrBranches,
    departments: initialDepartments,
    designations: initialDesignations,
    employees: [],
    settings: defaultQrSettings,
  })
  const [savedRecords, setSavedRecords] = useState([])
  const [scanInput, setScanInput] = useState('')
  const [scanning, setScanning] = useState(false)

  const loadRange = useCallback(async (from, to) => {
    try {
      const records = await fetchQrRecords({ type: 'employee', from, to })
      setSavedRecords(records)
    } catch (error) {
      notify(error.message || 'Unable to load saved employee QR logs.', 'error')
    }
  }, [notify])

  useEffect(() => {
    let active = true
    fetchQrBootstrap()
      .then((data) => {
        if (!active) return
        setCatalog({
          branches: data.branches?.length ? data.branches : qrBranches,
          departments: data.departments?.length ? data.departments : initialDepartments,
          designations: data.designations?.length ? data.designations : initialDesignations,
          employees: data.employees || [],
          settings: data.settings || defaultQrSettings,
        })
      })
      .catch((error) => {
        if (active) notify(error.message || 'Unable to load employee catalog.', 'error')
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

    if (catalog.employees.length === 0) {
      return []
    }

    const dates = buildDateRange(applied.from, applied.to)
    const rows = []
    for (const date of dates) {
      for (const emp of catalog.employees) {
        const personId = String(emp.id || emp.employeeId)
        const saved = savedMap.get(`${date}:${personId}`)
        const branchId = String(emp.branchId || '1')
        rows.push({
          id: `${date}:${personId}`,
          empId: personId,
          qrCode: emp.qrCode || `EMP-${emp.employeeId || personId}`,
          date,
          name: emp.name,
          department: emp.department || '-',
          designation: emp.designation || '-',
          branchId,
          branchName: branchNameById.get(branchId) || 'Main Campus',
          checkIn: saved?.checkIn || '-',
          checkOut: saved?.checkOut || '-',
          status: saved?.status || 'Absent',
        })
      }
    }
    return rows
  }, [applied.from, applied.to, branchNameById, catalog.employees, savedRecords])

  const filtered = useMemo(() => allRows.filter((r) => {
    if (applied.branch !== 'all' && String(r.branchId) !== String(applied.branch)) return false
    if (applied.department !== 'all' && r.department !== applied.department) return false
    if (applied.designation !== 'all' && r.designation !== applied.designation) return false
    if (applied.status !== 'all' && r.status !== applied.status) return false
    return true
  }), [allRows, applied])

  const safePage = Math.min(page, Math.max(1, Math.ceil(filtered.length / PAGE_SIZE)))
  const visible = filtered.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE)

  const summary = useMemo(() => ([
    { label: 'Total Logs', value: filtered.length, tone: 'slate' },
    { label: 'Present', value: filtered.filter((r) => r.status === 'Present').length, tone: 'emerald' },
    { label: 'Late', value: filtered.filter((r) => r.status === 'Late').length, tone: 'amber' },
    { label: 'Absent / Half Day', value: filtered.filter((r) => r.status === 'Absent' || r.status === 'Half Day').length, tone: 'rose' },
  ]), [filtered])

  const handleEmployeeScan = async (e) => {
    e.preventDefault()
    const query = scanInput.trim().toLowerCase()
    if (!query) {
      notify('Enter or scan an Employee QR code, ID, or name.', 'warning')
      return
    }
    const emp = catalog.employees.find((item) => (
      String(item.qrCode || '').toLowerCase() === query
      || String(item.employeeId || '').toLowerCase() === query
      || String(item.id || '').toLowerCase() === query
      || String(item.name || '').toLowerCase().includes(query)
    ))
    if (!emp) {
      notify(`No employee matched "${scanInput.trim()}".`, 'error')
      return
    }
    setScanning(true)
    try {
      const scanDate = applied.to || todayStr
      const result = await submitQrScan({
        type: 'employee',
        date: scanDate,
        branchId: String(emp.branchId || '1'),
        personId: String(emp.id || emp.employeeId),
        payload: {
          name: emp.name,
          department: emp.department,
          designation: emp.designation,
          qrCode: emp.qrCode,
        },
      })
      if (result?.record) {
        await loadRange(applied.from, applied.to)
        notify(`${emp.name} QR scan recorded for ${scanDate} (${result.record.status}).`)
        setScanInput('')
      }
    } catch (error) {
      notify(error.message || 'Unable to record employee QR scan.', 'error')
    } finally {
      setScanning(false)
    }
  }

  const handleSearch = (e) => {
    e.preventDefault()
    if (draft.from > draft.to) {
      notify('From Date cannot be later than To Date.', 'error')
      return
    }
    setApplied({ ...draft })
    setPage(1)
    loadRange(draft.from, draft.to)
    notify('Employee QR attendance report generated.')
  }

  const handleReset = () => {
    const clean = { from: defaultFrom, to: todayStr, branch: 'all', department: 'all', designation: 'all', status: 'all' }
    setDraft(clean)
    setApplied(clean)
    setPage(1)
    loadRange(defaultFrom, todayStr)
    notify('Report filters reset.', 'warning')
  }

  const exportRows = () => [
    ['Employee Name', 'Department', 'Designation', 'Branch', 'Date', 'Check-In', 'Check-Out', 'Status'],
    ...filtered.map((r) => [r.name, r.department, r.designation, r.branchName, r.date, r.checkIn, r.checkOut, r.status]),
  ]

  const handleCsv = () => {
    if (!filtered.length) return notify('No rows to export.', 'warning')
    downloadTableCsv(`qr-employee-report-${applied.from}-to-${applied.to}.csv`, exportRows())
    notify('Employee QR attendance CSV exported.')
  }

  const handlePrint = () => {
    if (!filtered.length) return notify('No rows to print.', 'warning')
    openTablePrint(`Employee QR Attendance Report (${applied.from} to ${applied.to})`, exportRows())
    notify('Opening printable Employee QR Attendance Report.')
  }

  return (
    <div className="space-y-6">
      <ToastHost toast={toast} onClose={clearToast} />
      <PageHeader
        title="Employee Reports By Date"
        subtitle="Audit staff & faculty QR check-in and check-out logs across date ranges"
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

      <form onSubmit={handleEmployeeScan} className="flex flex-wrap items-center gap-3 rounded-2xl border border-primary/20 bg-primary/5 p-4 shadow-sm">
        <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wide text-primary">
          <ScanLine className="h-4 w-4" /> Quick Employee QR Check-In
        </div>
        <input
          value={scanInput}
          onChange={(e) => setScanInput(e.target.value)}
          placeholder="Scan Employee QR (EMP-...), ID, or Name..."
          className="min-w-[260px] flex-1 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm outline-none focus:border-primary"
        />
        <button
          type="submit"
          disabled={scanning || !catalog.settings.employee?.enabled}
          className="inline-flex items-center gap-1.5 rounded-xl bg-primary px-4 py-2 text-xs font-semibold text-white hover:bg-primary/90 disabled:opacity-60"
        >
          <QrCode className="h-4 w-4" /> {scanning ? 'Recording...' : `Record for ${applied.to}`}
        </button>
      </form>

      <form onSubmit={handleSearch} className="grid grid-cols-1 gap-3 rounded-2xl border border-slate-200/80 bg-white p-4 shadow-sm md:grid-cols-3 xl:grid-cols-7">
        <input type="date" value={draft.from} onChange={(e) => setDraft({ ...draft, from: e.target.value })} className="rounded-xl border border-slate-200 px-3 py-2 text-sm" />
        <input type="date" value={draft.to} onChange={(e) => setDraft({ ...draft, to: e.target.value })} className="rounded-xl border border-slate-200 px-3 py-2 text-sm" />
        <select value={draft.branch} onChange={(e) => setDraft({ ...draft, branch: e.target.value })} className="rounded-xl border border-slate-200 px-3 py-2 text-sm">
          <option value="all">All Branches</option>
          {catalog.branches.map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}
        </select>
        <select value={draft.department} onChange={(e) => setDraft({ ...draft, department: e.target.value })} className="rounded-xl border border-slate-200 px-3 py-2 text-sm">
          <option value="all">All Departments</option>
          {catalog.departments.map((d) => <option key={d.id} value={d.name}>{d.name}</option>)}
        </select>
        <select value={draft.designation} onChange={(e) => setDraft({ ...draft, designation: e.target.value })} className="rounded-xl border border-slate-200 px-3 py-2 text-sm">
          <option value="all">All Designations</option>
          {catalog.designations.map((d) => <option key={d.id} value={d.name}>{d.name}</option>)}
        </select>
        <select value={draft.status} onChange={(e) => setDraft({ ...draft, status: e.target.value })} className="rounded-xl border border-slate-200 px-3 py-2 text-sm">
          <option value="all">All Status</option>
          {qrEmpStatuses.map((s) => <option key={s} value={s}>{s}</option>)}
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
                <th className="px-4 py-3">Employee Name</th>
                <th className="px-4 py-3">Department</th>
                <th className="px-4 py-3">Designation</th>
                <th className="px-4 py-3">Branch</th>
                <th className="px-4 py-3">Date</th>
                <th className="px-4 py-3">Check-In</th>
                <th className="px-4 py-3">Check-Out</th>
                <th className="px-4 py-3">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {visible.map((r) => (
                <tr key={r.id} className="hover:bg-slate-50/70">
                  <td className="px-4 py-3 font-medium text-slate-900">{r.name}</td>
                  <td className="px-4 py-3 text-slate-600">{r.department}</td>
                  <td className="px-4 py-3 text-slate-600">{r.designation}</td>
                  <td className="px-4 py-3 text-slate-600">{r.branchName}</td>
                  <td className="px-4 py-3 text-slate-600">{r.date}</td>
                  <td className="px-4 py-3 font-mono text-xs text-slate-600">{r.checkIn}</td>
                  <td className="px-4 py-3 font-mono text-xs text-slate-600">{r.checkOut}</td>
                  <td className="px-4 py-3">
                    <span className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-semibold ${statusStyle[r.status] || 'bg-slate-100 text-slate-600'}`}>
                      {r.status}
                    </span>
                  </td>
                </tr>
              ))}
              {visible.length === 0 && (
                <tr><td colSpan={8} className="px-4 py-10 text-center text-sm text-slate-400">No employee QR report rows matched your filter.</td></tr>
              )}
            </tbody>
          </table>
        </div>
        <Paginator page={safePage} setPage={setPage} total={filtered.length} pageSize={PAGE_SIZE} label="records" />
      </div>
    </div>
  )
}
