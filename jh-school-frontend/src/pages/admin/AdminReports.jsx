import { useEffect, useMemo, useState } from 'react'
import {
  Award,
  BarChart3,
  CreditCard,
  Download,
  Eye,
  FileSpreadsheet,
  GraduationCap,
  Lock,
  Printer,
  RefreshCw,
  Unlock,
  Users,
  X,
} from 'lucide-react'
import { school } from '../../data/school'
import { publishReportCards, useExamStore } from '../../data/examStore'
import { DailyFeeCollectionWidget } from '../../components/DailyFeeCollectionWidget'
import { fetchReportsSummary } from '../../data/reportsStore'
import { downloadTableCsv, openTablePrint } from '../../lib/tableExport'
import { cn } from '../../lib/utils'
import { ToastHost, useToast } from './academic/AcademicUI'

const money = (n) => `₹${Number(n || 0).toLocaleString('en-IN')}`

export function AdminReports() {
  const { toast, notify, clearToast } = useToast()
  const [selectedReport, setSelectedReport] = useState('fees')
  const [selectedBranch, setSelectedBranch] = useState('all')
  const [period, setPeriod] = useState('session')
  const [search, setSearch] = useState('')
  const [isPreviewOpen, setIsPreviewOpen] = useState(false)
  const [loading, setLoading] = useState(true)
  const [reportData, setReportData] = useState(null)
  const examStore = useExamStore()
  const [publishingReportCards, setPublishingReportCards] = useState(false)

  const reportCfg = examStore.reportCardConfig || { enabled: false, mode: 'selected', publishedExamIds: [] }
  const handleToggleGlobalPublish = async () => {
    setPublishingReportCards(true)
    try {
      const nextEnabled = !reportCfg.enabled
      const res = await publishReportCards({ enabled: nextEnabled, mode: nextEnabled ? 'all' : reportCfg.mode })
      notify(res.message || (nextEnabled ? 'Report cards published to parents' : 'Report cards hidden from parents'))
    } catch (error) {
      notify(error.message || 'Could not update report card publish setting.', 'error')
    } finally {
      setPublishingReportCards(false)
    }
  }
  const handleToggleSingleExamPublish = async (exam) => {
    setPublishingReportCards(true)
    try {
      const isPub = Boolean(reportCfg.enabled && (reportCfg.mode === 'all' ? exam.reportCardPublished !== false : (exam.reportCardPublished === true || reportCfg.publishedExamIds?.includes(exam.id))))
      const res = await publishReportCards({ examId: exam.id, examPublished: !isPub })
      notify(res.message || (!isPub ? `Published ${exam.examName}` : `Hidden ${exam.examName}`))
    } catch (error) {
      notify(error.message || 'Could not update exam publish state.', 'error')
    } finally {
      setPublishingReportCards(false)
    }
  }

  const loadSummary = async (branch = selectedBranch, per = period) => {
    setLoading(true)
    try {
      const data = await fetchReportsSummary({ branch, period: per })
      setReportData(data)
    } catch (error) {
      notify(error.message || 'Could not load institutional reports.', 'error')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadSummary(selectedBranch, period)
  }, [selectedBranch, period])

  const reportTypes = useMemo(() => {
    const fees = reportData?.fees?.totals
    const stu = reportData?.students?.totals
    const att = reportData?.attendance?.totals
    const tr = reportData?.transport?.totals
    return [
      {
        id: 'fees',
        title: 'Fee Collection & Defaulters Report',
        description: 'Class-wise fee allocation reconciliation, collected totals, and outstanding balances',
        count: fees ? `${money(fees.collected)} Collected` : 'Loading...',
        icon: CreditCard,
        color: 'bg-emerald-50 text-emerald-800',
      },
      {
        id: 'daily_fees',
        title: 'Daily Fee Collection Summary',
        description: 'Combined daily receipts & paid invoices filterable by date, class, mode, fee type & status',
        count: fees ? `Today: ${money(fees.todayCollected || 0)}` : 'Loading...',
        icon: BarChart3,
        color: 'bg-teal-50 text-teal-800',
      },
      {
        id: 'students',
        title: 'Student Demographics & Admissions Report',
        description: 'Gender ratio, class enrollment breakdowns, active counts, and pending admissions',
        count: stu ? `${stu.total} Students` : 'Loading...',
        icon: GraduationCap,
        color: 'bg-blue-50 text-blue-700',
      },
      {
        id: 'attendance',
        title: 'Attendance & Staff Strength Register',
        description: 'Combined register & QR attendance averages, late/absent logs, and active employees',
        count: att ? `${att.averageRate}% Recorded Avg` : 'Loading...',
        icon: Users,
        color: 'bg-amber-50 text-amber-700',
      },
      {
        id: 'transport',
        title: 'Transport Routes & Van Utilization Report',
        description: 'Route occupancy, assigned students, vehicle capacity utilization & monthly estimates',
        count: tr ? `${tr.routes} Bus Routes` : 'Loading...',
        icon: FileSpreadsheet,
        color: 'bg-purple-50 text-purple-700',
      },
    ]
  }, [reportData])

  const branches = reportData?.branches || []
  const selectedBranchLabel = selectedBranch === 'all'
    ? 'All Campuses'
    : branches.find((b) => String(b.id) === String(selectedBranch))?.name || 'Selected Branch'

  const currentExportSpec = useMemo(() => {
    const q = search.trim().toLowerCase()
    if (!reportData) return { title: 'Report', filename: 'report.csv', headers: [], rows: [] }

    if (selectedReport === 'fees') {
      const filtered = (reportData.fees.rows || []).filter((r) => !q || r.className.toLowerCase().includes(q))
      return {
        title: 'Fee Collection & Defaulters Report',
        filename: `fees-report-${selectedBranch}.csv`,
        headers: ['Class / Grade', 'Students', 'Net Target', 'Collected', 'Due / Overdue', 'Collection Rate %'],
        rows: filtered.map((r) => [r.className, r.students, r.target, r.collected, r.due, `${r.rate}%`]),
        raw: filtered,
      }
    }
    if (selectedReport === 'students') {
      const filtered = (reportData.students.rows || []).filter((r) => !q || r.className.toLowerCase().includes(q))
      return {
        title: 'Student Enrollment Demographics Report',
        filename: `students-report-${selectedBranch}.csv`,
        headers: ['Class / Grade', 'Total Students', 'Male', 'Female', 'Active', 'Inactive'],
        rows: filtered.map((r) => [r.className, r.total, r.male, r.female, r.active, r.inactive]),
        raw: filtered,
      }
    }
    if (selectedReport === 'attendance') {
      const filtered = (reportData.attendance.rows || []).filter((r) => !q || `${r.date} ${r.module}`.toLowerCase().includes(q))
      return {
        title: 'Attendance & QR Check-In Register Report',
        filename: `attendance-report-${selectedBranch}.csv`,
        headers: ['Date', 'Register / Source', 'Total Marked', 'Present', 'Late / Half Day', 'Absent', 'Attendance %'],
        rows: filtered.map((r) => [r.date, r.module, r.total, r.present, r.late, r.absent, `${r.rate}%`]),
        raw: filtered,
      }
    }
    const filtered = (reportData.transport.rows || []).filter((r) => !q || `${r.routeName} ${r.vehicleNo} ${r.driverName}`.toLowerCase().includes(q))
    return {
      title: 'Transport Routes & Van Utilization Report',
      filename: `transport-report-${selectedBranch}.csv`,
      headers: ['Route Name', 'Vehicle No', 'Driver', 'Stoppages', 'Assigned Students', 'Capacity', 'Utilization %', 'Est. Monthly Fees'],
      rows: filtered.map((r) => [r.routeName, r.vehicleNo, r.driverName, r.stoppages, r.assigned, r.capacity, `${r.utilization}%`, r.estCollection]),
      raw: filtered,
    }
  }, [reportData, search, selectedBranch, selectedReport])

  const handleExportCsv = () => {
    if (!currentExportSpec.rows.length) {
      notify('No rows available to export for the current filter.', 'warning')
      return
    }
    downloadTableCsv(currentExportSpec.filename, [currentExportSpec.headers, ...currentExportSpec.rows])
    notify(`${currentExportSpec.title} exported to CSV.`)
  }

  const handleTablePrint = () => {
    if (!currentExportSpec.rows.length) {
      notify('No rows available to print for the current filter.', 'warning')
      return
    }
    openTablePrint(`${currentExportSpec.title} — ${selectedBranchLabel}`, [currentExportSpec.headers, ...currentExportSpec.rows])
    notify('Opening printable report view.')
  }

  return (
    <div className="space-y-6">
      <ToastHost toast={toast} onClose={clearToast} />
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 rounded-2xl bg-white p-6 shadow-xs border border-slate-200">
        <div className="flex items-center gap-3">
          <span className="flex h-10 w-10 items-center bg-emerald-50 text-emerald-800 rounded-xl justify-center font-bold">
            <BarChart3 className="h-5 w-5" />
          </span>
          <div>
            <h1 className="text-xl font-bold text-slate-900 tracking-tight">
              Universal Analytics & Reports Center
            </h1>
            <p className="text-xs text-slate-500 mt-0.5">
              Live institutional metrics aggregated directly from MySQL records
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            disabled={loading}
            onClick={() => loadSummary(selectedBranch, period)}
            className="flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-60"
          >
            <RefreshCw className={cn('h-3.5 w-3.5', loading && 'animate-spin')} />
            <span>Refresh Data</span>
          </button>
          <button
            type="button"
            onClick={() => setIsPreviewOpen(true)}
            className="flex items-center gap-2 rounded-xl bg-emerald-800 px-4 py-2.5 text-xs font-semibold text-white hover:bg-emerald-900 transition-colors shadow-xs"
          >
            <Printer className="h-4 w-4" />
            <span>Institutional Summary Sheet</span>
          </button>
        </div>
      </div>

      {examStore.loaded && !examStore.syncError && (
        <div className={cn(
          'rounded-2xl border p-4 shadow-xs space-y-3',
          reportCfg.enabled ? 'border-emerald-200 bg-emerald-50/60' : 'border-amber-200 bg-amber-50/60',
        )}>
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-start gap-3">
              <span className={cn(
                'flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-white',
                reportCfg.enabled ? 'bg-emerald-600' : 'bg-amber-600',
              )}>
                <Award className="h-4 w-4" />
              </span>
              <div>
                <div className="flex items-center gap-2 flex-wrap">
                  <h2 className="text-sm font-bold text-slate-900">Parent Portal Report Card Publishing</h2>
                  <span className={cn(
                    'rounded-full px-2.5 py-0.5 text-[10px] font-bold',
                    reportCfg.enabled ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-800',
                  )}>
                    {reportCfg.enabled ? 'Enabled for Parents & Students' : 'Hidden from Parents & Students'}
                  </span>
                </div>
                <p className="text-xs text-slate-600 mt-0.5">
                  Control when parents and students can view examination report cards across web and mobile apps.
                  {reportCfg.updatedAt ? ` Last updated: ${new Date(reportCfg.updatedAt).toLocaleString()}` : ''}
                </p>
              </div>
            </div>
            <button
              type="button"
              disabled={publishingReportCards}
              onClick={handleToggleGlobalPublish}
              className={cn(
                'inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-bold text-white shadow-xs transition-colors disabled:opacity-60 cursor-pointer',
                reportCfg.enabled ? 'bg-slate-800 hover:bg-slate-900' : 'bg-emerald-700 hover:bg-emerald-800',
              )}
            >
              {reportCfg.enabled ? <Lock className="h-3.5 w-3.5" /> : <Unlock className="h-3.5 w-3.5" />}
              {publishingReportCards ? 'Saving...' : (reportCfg.enabled ? 'Hide Report Cards' : 'Enable & Publish All')}
            </button>
          </div>
          {Array.isArray(examStore.examSetups) && examStore.examSetups.length > 0 && (
            <div className="flex flex-wrap gap-2 pt-1">
              {examStore.examSetups.map((ex) => {
                const isPub = Boolean(reportCfg.enabled && (reportCfg.mode === 'all' ? ex.reportCardPublished !== false : (ex.reportCardPublished === true || reportCfg.publishedExamIds?.includes(ex.id))))
                return (
                  <button
                    key={ex.id}
                    type="button"
                    disabled={publishingReportCards}
                    onClick={() => handleToggleSingleExamPublish(ex)}
                    className={cn(
                      'inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-[11px] font-semibold transition-colors cursor-pointer',
                      isPub
                        ? 'border-emerald-300 bg-white text-emerald-800 hover:bg-emerald-100/70'
                        : 'border-slate-300 bg-white/80 text-slate-600 hover:bg-amber-100/60',
                    )}
                  >
                    {isPub ? <Unlock className="h-3 w-3 text-emerald-600" /> : <Lock className="h-3 w-3 text-amber-600" />}
                    <span>{ex.examName} ({ex.className})</span>
                    <span className={cn('rounded px-1.5 py-0.5 text-[9.5px] font-bold', isPub ? 'bg-emerald-100 text-emerald-800' : 'bg-slate-100 text-slate-600')}>
                      {isPub ? 'Published' : 'Hidden'}
                    </span>
                  </button>
                )
              })}
            </div>
          )}
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4">
        {reportTypes.map((rep) => {
          const Icon = rep.icon
          const isSelected = selectedReport === rep.id
          return (
            <div
              key={rep.id}
              onClick={() => { setSelectedReport(rep.id); setSearch('') }}
              className={cn(
                'rounded-2xl p-5 border cursor-pointer transition-all flex flex-col justify-between space-y-3',
                isSelected
                  ? 'border-emerald-700 bg-emerald-50/30 ring-2 ring-emerald-600/20 shadow-md'
                  : 'border-slate-200 bg-white hover:border-slate-300 shadow-xs',
              )}
            >
              <div className="flex items-start justify-between gap-2">
                <span className={cn('p-2.5 rounded-xl font-bold', rep.color)}>
                  <Icon className="h-5 w-5" />
                </span>
                <span className="text-[10px] font-bold text-slate-700 bg-slate-100 px-2 py-0.5 rounded-full">
                  {rep.count}
                </span>
              </div>
              <div>
                <h3 className="font-bold text-xs text-slate-900">{rep.title}</h3>
                <p className="text-[11px] text-slate-500 mt-1 line-clamp-2">{rep.description}</p>
              </div>
              <div className="pt-2 border-t border-slate-100 flex items-center justify-between text-[11px]">
                <span className={cn('font-bold', isSelected ? 'text-emerald-800' : 'text-slate-400')}>
                  {isSelected ? '● Active View' : 'Click to Select'}
                </span>
                <Eye className="h-3.5 w-3.5 text-slate-400" />
              </div>
            </div>
          )
        })}
      </div>

      {selectedReport === 'daily_fees' ? (
        <DailyFeeCollectionWidget selectedBranch={selectedBranch} onNotify={notify} />
      ) : (
        <>
      <div className="rounded-2xl bg-white p-4 shadow-xs border border-slate-200 flex flex-col lg:flex-row lg:items-center justify-between gap-3 text-xs">
        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-2">
            <span className="font-bold text-slate-600">Branch:</span>
            <select
              value={selectedBranch}
              onChange={(e) => setSelectedBranch(e.target.value)}
              className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 font-medium text-slate-700 focus:border-emerald-600 focus:bg-white focus:outline-none"
            >
              <option value="all">All Campuses</option>
              {branches.map((b) => <option key={b.id} value={b.id}>{b.shortName || b.name}</option>)}
            </select>
          </div>

          <div className="flex items-center gap-2">
            <span className="font-bold text-slate-600">Period:</span>
            <select
              value={period}
              onChange={(e) => setPeriod(e.target.value)}
              className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 font-medium text-slate-700 focus:border-emerald-600 focus:bg-white focus:outline-none"
            >
              <option value="session">Current Session (All Records)</option>
              <option value="month">This Month ({new Date().toISOString().slice(0, 7)})</option>
            </select>
          </div>

          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Filter report rows..."
            className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs focus:border-emerald-600 focus:bg-white focus:outline-none"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleExportCsv}
            className="flex items-center gap-1.5 rounded-xl border border-slate-200 px-3 py-1.5 font-semibold text-slate-700 hover:bg-slate-50 transition-colors"
          >
            <Download className="h-3.5 w-3.5 text-emerald-700" />
            <span>Export CSV / Excel</span>
          </button>
          <button
            type="button"
            onClick={handleTablePrint}
            className="flex items-center gap-1.5 rounded-xl bg-slate-800 px-3 py-1.5 font-semibold text-white hover:bg-slate-900 transition-colors"
          >
            <Printer className="h-3.5 w-3.5" />
            <span>Print Table</span>
          </button>
        </div>
      </div>

      <div className="rounded-2xl bg-white shadow-xs border border-slate-200 overflow-hidden">
        <div className="bg-slate-50/70 p-4 border-b border-slate-200 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="font-bold text-sm text-slate-900">{currentExportSpec.title}</h3>
            <p className="text-[11px] text-slate-500 mt-0.5">
              Filtered for: {selectedBranchLabel} &bull; {period === 'month' ? `Month ${new Date().toISOString().slice(0, 7)}` : 'Full Academic Session'}
            </p>
          </div>
          <span className="font-mono text-xs font-bold text-emerald-800 bg-emerald-50 px-2.5 py-1 rounded-lg border border-emerald-200">
            {loading ? 'SYNCING...' : 'LIVE MYSQL DATA'}
          </span>
        </div>

        <div className="overflow-x-auto">
          {selectedReport === 'fees' && reportData && (
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 text-slate-600 font-semibold border-b border-slate-200">
                <tr>
                  <th className="py-3 px-4">Class / Grade</th>
                  <th className="py-3 px-4 text-center">Students</th>
                  <th className="py-3 px-4 text-right">Net Target</th>
                  <th className="py-3 px-4 text-right">Collected</th>
                  <th className="py-3 px-4 text-right">Due / Overdue</th>
                  <th className="py-3 px-4 text-center">Collection Rate</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {currentExportSpec.raw.map((row) => (
                  <tr key={row.className} className="hover:bg-slate-50/70">
                    <td className="py-3 px-4 font-bold text-slate-800">{row.className}</td>
                    <td className="py-3 px-4 text-center">{row.students}</td>
                    <td className="py-3 px-4 text-right font-medium">{money(row.target)}</td>
                    <td className="py-3 px-4 text-right font-bold text-emerald-700">{money(row.collected)}</td>
                    <td className="py-3 px-4 text-right font-semibold text-rose-600">{money(row.due)}</td>
                    <td className="py-3 px-4 text-center"><span className="font-bold text-emerald-800">{row.rate}%</span></td>
                  </tr>
                ))}
                {currentExportSpec.raw.length === 0 && (
                  <tr><td colSpan={6} className="py-8 text-center text-slate-400">No fee allocations found for the selected filter.</td></tr>
                )}
              </tbody>
              <tfoot className="bg-slate-100 font-extrabold text-slate-900 border-t border-slate-200">
                <tr>
                  <td className="py-3 px-4">Totals ({reportData.fees.totals.invoices} Invoices · Net Office {money(reportData.fees.totals.officeNet)})</td>
                  <td className="py-3 px-4 text-center">{reportData.fees.totals.students}</td>
                  <td className="py-3 px-4 text-right">{money(reportData.fees.totals.target)}</td>
                  <td className="py-3 px-4 text-right text-emerald-800">{money(reportData.fees.totals.collected)}</td>
                  <td className="py-3 px-4 text-right text-rose-600">{money(reportData.fees.totals.due)}</td>
                  <td className="py-3 px-4 text-center text-emerald-800">{reportData.fees.totals.rate}%</td>
                </tr>
              </tfoot>
            </table>
          )}

          {selectedReport === 'students' && reportData && (
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 text-slate-600 font-semibold border-b border-slate-200">
                <tr>
                  <th className="py-3 px-4">Class / Grade</th>
                  <th className="py-3 px-4 text-center">Total Students</th>
                  <th className="py-3 px-4 text-center">Male</th>
                  <th className="py-3 px-4 text-center">Female</th>
                  <th className="py-3 px-4 text-center">Active</th>
                  <th className="py-3 px-4 text-center">Inactive</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {currentExportSpec.raw.map((row) => (
                  <tr key={row.className} className="hover:bg-slate-50/70">
                    <td className="py-3 px-4 font-bold text-slate-800">{row.className}</td>
                    <td className="py-3 px-4 text-center font-semibold">{row.total}</td>
                    <td className="py-3 px-4 text-center">{row.male}</td>
                    <td className="py-3 px-4 text-center">{row.female}</td>
                    <td className="py-3 px-4 text-center text-emerald-700 font-semibold">{row.active}</td>
                    <td className="py-3 px-4 text-center text-slate-500">{row.inactive}</td>
                  </tr>
                ))}
                {currentExportSpec.raw.length === 0 && (
                  <tr><td colSpan={6} className="py-8 text-center text-slate-400">No students matched the selected filter.</td></tr>
                )}
              </tbody>
              <tfoot className="bg-slate-100 font-extrabold text-slate-900 border-t border-slate-200">
                <tr>
                  <td className="py-3 px-4">Totals ({reportData.students.totals.pendingAdmissions} Pending Admissions)</td>
                  <td className="py-3 px-4 text-center">{reportData.students.totals.total}</td>
                  <td className="py-3 px-4 text-center">{reportData.students.totals.male}</td>
                  <td className="py-3 px-4 text-center">{reportData.students.totals.female}</td>
                  <td className="py-3 px-4 text-center text-emerald-800">{reportData.students.totals.active}</td>
                  <td className="py-3 px-4 text-center">{reportData.students.totals.inactive}</td>
                </tr>
              </tfoot>
            </table>
          )}

          {selectedReport === 'attendance' && reportData && (
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 text-slate-600 font-semibold border-b border-slate-200">
                <tr>
                  <th className="py-3 px-4">Date</th>
                  <th className="py-3 px-4">Register / Source</th>
                  <th className="py-3 px-4 text-center">Marked</th>
                  <th className="py-3 px-4 text-center">Present</th>
                  <th className="py-3 px-4 text-center">Late / Half Day</th>
                  <th className="py-3 px-4 text-center">Absent</th>
                  <th className="py-3 px-4 text-center">Rate</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {currentExportSpec.raw.map((row, idx) => (
                  <tr key={`${row.date}-${row.module}-${idx}`} className="hover:bg-slate-50/70">
                    <td className="py-3 px-4 font-mono">{row.date}</td>
                    <td className="py-3 px-4 font-semibold text-slate-800">{row.module}</td>
                    <td className="py-3 px-4 text-center">{row.total}</td>
                    <td className="py-3 px-4 text-center font-semibold text-emerald-700">{row.present}</td>
                    <td className="py-3 px-4 text-center text-amber-700">{row.late}</td>
                    <td className="py-3 px-4 text-center text-rose-600">{row.absent}</td>
                    <td className="py-3 px-4 text-center font-bold">{row.rate}%</td>
                  </tr>
                ))}
                {currentExportSpec.raw.length === 0 && (
                  <tr><td colSpan={7} className="py-8 text-center text-slate-400">No attendance or QR scan entries saved yet for this filter. Record entries in Attendance or QR Attendance to see live logs here.</td></tr>
                )}
              </tbody>
              <tfoot className="bg-slate-100 font-extrabold text-slate-900 border-t border-slate-200">
                <tr>
                  <td className="py-3 px-4" colSpan={2}>Totals ({reportData.attendance.totals.activeEmployees} Active Staff / {reportData.attendance.totals.totalEmployees} Total)</td>
                  <td className="py-3 px-4 text-center">{reportData.attendance.totals.totalRecords}</td>
                  <td className="py-3 px-4 text-center text-emerald-800">{reportData.attendance.totals.present}</td>
                  <td className="py-3 px-4 text-center text-amber-700">{reportData.attendance.totals.late}</td>
                  <td className="py-3 px-4 text-center text-rose-600">{reportData.attendance.totals.absent}</td>
                  <td className="py-3 px-4 text-center">{reportData.attendance.totals.averageRate}%</td>
                </tr>
              </tfoot>
            </table>
          )}

          {selectedReport === 'transport' && reportData && (
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 text-slate-600 font-semibold border-b border-slate-200">
                <tr>
                  <th className="py-3 px-4">Route Name</th>
                  <th className="py-3 px-4">Vehicle No</th>
                  <th className="py-3 px-4">Driver</th>
                  <th className="py-3 px-4 text-center">Stoppages</th>
                  <th className="py-3 px-4 text-center">Assigned</th>
                  <th className="py-3 px-4 text-center">Capacity</th>
                  <th className="py-3 px-4 text-center">Utilization</th>
                  <th className="py-3 px-4 text-right">Est. Monthly Fees</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {currentExportSpec.raw.map((row, idx) => (
                  <tr key={`${row.routeName}-${idx}`} className="hover:bg-slate-50/70">
                    <td className="py-3 px-4 font-bold text-slate-800">{row.routeName}</td>
                    <td className="py-3 px-4 font-mono text-slate-700">{row.vehicleNo}</td>
                    <td className="py-3 px-4">{row.driverName}</td>
                    <td className="py-3 px-4 text-center">{row.stoppages}</td>
                    <td className="py-3 px-4 text-center font-semibold text-emerald-700">{row.assigned}</td>
                    <td className="py-3 px-4 text-center">{row.capacity}</td>
                    <td className="py-3 px-4 text-center font-bold">{row.utilization}%</td>
                    <td className="py-3 px-4 text-right font-semibold">{money(row.estCollection)}</td>
                  </tr>
                ))}
                {currentExportSpec.raw.length === 0 && (
                  <tr><td colSpan={8} className="py-8 text-center text-slate-400">No transport routes matched the selected branch.</td></tr>
                )}
              </tbody>
              <tfoot className="bg-slate-100 font-extrabold text-slate-900 border-t border-slate-200">
                <tr>
                  <td className="py-3 px-4" colSpan={4}>Fleet Totals ({reportData.transport.totals.routes} Routes · {reportData.transport.totals.vehicles} Vehicles · {reportData.transport.totals.drivers} Drivers)</td>
                  <td className="py-3 px-4 text-center text-emerald-800">{reportData.transport.totals.assigned}</td>
                  <td className="py-3 px-4 text-center">{reportData.transport.totals.capacity}</td>
                  <td className="py-3 px-4 text-center">
                    {reportData.transport.totals.capacity > 0 ? `${((reportData.transport.totals.assigned / reportData.transport.totals.capacity) * 100).toFixed(1)}%` : '0%'}
                  </td>
                  <td className="py-3 px-4 text-right text-emerald-800">{money(reportData.transport.totals.estCollection)}</td>
                </tr>
              </tfoot>
            </table>
          )}
        </div>
      </div>
        </>
      )}

      {isPreviewOpen && reportData && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4 animate-fade-overlay">
          <div className="w-full max-w-2xl rounded-2xl bg-white p-6 shadow-2xl border border-slate-200 animate-modal-pop">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div className="flex items-center gap-2">
                <Printer className="h-4 w-4 text-emerald-700" />
                <h3 className="text-sm font-bold text-slate-900">Institutional Audit Summary</h3>
              </div>
              <button type="button" onClick={() => setIsPreviewOpen(false)} className="rounded-lg p-1 text-slate-400 hover:bg-slate-100">
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="py-4 space-y-4 text-xs font-sans">
              <div className="text-center border-b border-slate-200 pb-3">
                <h2 className="text-base font-extrabold uppercase tracking-wide text-slate-900">{school.name}</h2>
                <p className="text-[11px] text-slate-500">
                  Official Administrative & Financial Summary &bull; {selectedBranchLabel}
                </p>
                <span className="inline-block mt-1 font-bold text-emerald-800 bg-emerald-50 px-3 py-0.5 rounded-full border border-emerald-200 text-[10px]">
                  Generated on {new Date(reportData.generatedAt).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })} &bull; Live MySQL Snapshot
                </span>
              </div>

              <div className="grid grid-cols-3 gap-3 bg-slate-50 p-3 rounded-xl border border-slate-100 text-center">
                <div>
                  <span className="text-slate-400 text-[10px] block">Total Students</span>
                  <span className="font-extrabold text-sm text-slate-800">{reportData.students.totals.total} Students</span>
                </div>
                <div>
                  <span className="text-slate-400 text-[10px] block">Fee Collection</span>
                  <span className="font-extrabold text-sm text-emerald-700">{money(reportData.fees.totals.collected)} ({reportData.fees.totals.rate}%)</span>
                </div>
                <div>
                  <span className="text-slate-400 text-[10px] block">Attendance Rate</span>
                  <span className="font-extrabold text-sm text-blue-700">{reportData.attendance.totals.averageRate}%</span>
                </div>
              </div>

              <div className="p-3 border border-slate-200 rounded-xl space-y-1.5 text-[11px] text-slate-600">
                <p>&bull; <strong>Branch Enrollment:</strong> {(reportData.students.branchBreakdown || []).map((b) => `${b.name} (${b.students})`).join(', ') || 'Main Campus'}</p>
                <p>&bull; <strong>Gender Ratio:</strong> {reportData.students.totals.male} Male students and {reportData.students.totals.female} Female students ({reportData.students.totals.active} Active).</p>
                <p>&bull; <strong>Staff Strength:</strong> {reportData.attendance.totals.activeEmployees} Active staff out of {reportData.attendance.totals.totalEmployees} total employees.</p>
                <p>&bull; <strong>Office Cashbook:</strong> Deposits {money(reportData.fees.totals.officeDeposits)}, Expenses {money(reportData.fees.totals.officeExpenses)}, Net Balance {money(reportData.fees.totals.officeNet)}.</p>
                <p>&bull; <strong>Fleet Coverage:</strong> {reportData.transport.totals.routes} Routes serving {reportData.transport.totals.assigned} allocated students.</p>
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100">
              <button type="button" onClick={() => setIsPreviewOpen(false)} className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-bold text-slate-600 hover:bg-slate-50">
                Close
              </button>
              <button
                type="button"
                onClick={handleTablePrint}
                className="flex items-center gap-1.5 rounded-xl bg-emerald-800 px-4 py-2 text-xs font-bold text-white hover:bg-emerald-900"
              >
                <Printer className="h-3.5 w-3.5" />
                <span>Print Active Report Table</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
