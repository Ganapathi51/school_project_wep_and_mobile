import { useCallback, useEffect, useState } from 'react'
import { Calendar, CreditCard, Download, Filter, RefreshCw, RotateCcw, Search } from 'lucide-react'
import { fetchDailyFeeCollection } from '../data/reportsStore'
import { downloadTableCsv } from '../lib/tableExport'
import { cn } from '../lib/utils'

const todayIso = () => new Date().toISOString().slice(0, 10)
const money = (n) => `₹${Number(n || 0).toLocaleString('en-IN')}`

export function DailyFeeCollectionWidget({ selectedBranch = 'all', onNotify }) {
  const [filters, setFilters] = useState({
    from: '',
    to: '',
    className: 'all',
    paymentMode: 'all',
    feesGroupId: 'all',
    feesTypeId: 'all',
    status: 'all',
    search: '',
  })
  const [loading, setLoading] = useState(true)
  const [report, setReport] = useState(null)

  const loadCollection = useCallback(async () => {
    setLoading(true)
    try {
      const data = await fetchDailyFeeCollection({
        branch: selectedBranch,
        from: filters.from,
        to: filters.to,
        className: filters.className,
        paymentMode: filters.paymentMode,
        feesGroupId: filters.feesGroupId,
        feesTypeId: filters.feesTypeId,
        status: filters.status,
        search: filters.search,
      })
      setReport(data)
    } catch (error) {
      onNotify?.(error.message || 'Could not load daily fee collection summary.', 'error')
    } finally {
      setLoading(false)
    }
  }, [selectedBranch, filters, onNotify])

  useEffect(() => {
    loadCollection()
  }, [loadCollection])

  const setF = (key, val) => setFilters((prev) => ({ ...prev, [key]: val }))

  const setQuickRange = (preset) => {
    const today = todayIso()
    if (preset === 'today') {
      setFilters((p) => ({ ...p, from: today, to: today }))
    } else if (preset === '7d') {
      const start = new Date()
      start.setDate(start.getDate() - 6)
      setFilters((p) => ({ ...p, from: start.toISOString().slice(0, 10), to: today }))
    } else {
      setFilters((p) => ({ ...p, from: '', to: '' }))
    }
  }

  const resetFilters = () => {
    setFilters({
      from: '',
      to: '',
      className: 'all',
      paymentMode: 'all',
      feesGroupId: 'all',
      feesTypeId: 'all',
      status: 'all',
      search: '',
    })
  }

  const summary = report?.summary || {
    totalCollected: 0,
    todayCollected: 0,
    totalCount: 0,
    todayCount: 0,
    verifiedCount: 0,
    pendingCount: 0,
    averageReceipt: 0,
    byMode: [],
    dailyBreakdown: [],
  }
  const records = report?.records || []
  const opts = report?.filterOptions || {
    classes: [],
    paymentModes: [],
    feesGroups: [],
    feesTypes: [],
    statuses: [],
  }

  const handleExport = () => {
    if (!records.length) {
      onNotify?.('No fee collection records match current filters.', 'warning')
      return
    }
    downloadTableCsv(`daily-fee-collection-${selectedBranch}.csv`, [
      ['Date', 'Source', 'Receipt No', 'Admission No', 'Student', 'Class', 'Fee Group', 'Fee Type', 'Payment Mode', 'Status', 'Amount'],
      ...records.map((r) => [
        r.paymentDate,
        r.source,
        r.receiptNo,
        r.admissionNo,
        r.studentName,
        `${r.className}${r.section ? ` - ${r.section}` : ''}`,
        r.feesGroupName,
        r.feesTypeName || '-',
        r.paymentMode,
        r.status,
        r.amount,
      ]),
    ])
    onNotify?.('Daily fee collection CSV exported.')
  }

  const selectCls = 'rounded-xl border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs font-medium text-slate-700 focus:border-emerald-600 focus:bg-white focus:outline-none'

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="rounded-2xl border border-emerald-200 bg-emerald-50/70 p-4 shadow-xs">
          <p className="text-[11px] font-bold uppercase tracking-wide text-emerald-700">Today&apos;s Collection</p>
          <p className="mt-1 text-xl font-black text-emerald-900">{money(summary.todayCollected)}</p>
          <p className="text-[11px] text-emerald-700 mt-0.5">{summary.todayCount} receipt(s) today</p>
        </div>
        <div className="rounded-2xl border border-blue-200 bg-blue-50/70 p-4 shadow-xs">
          <p className="text-[11px] font-bold uppercase tracking-wide text-blue-700">Filtered Collection</p>
          <p className="mt-1 text-xl font-black text-blue-900">{money(summary.totalCollected)}</p>
          <p className="text-[11px] text-blue-700 mt-0.5">{summary.totalCount} matching record(s)</p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
          <p className="text-[11px] font-bold uppercase tracking-wide text-slate-500">Average Receipt</p>
          <p className="mt-1 text-xl font-black text-slate-900">{money(summary.averageReceipt)}</p>
          <p className="text-[11px] text-slate-500 mt-0.5">
            {summary.verifiedCount} verified &middot; {summary.pendingCount} pending
          </p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
          <p className="text-[11px] font-bold uppercase tracking-wide text-slate-500">Payment Mode Split</p>
          <div className="mt-1.5 flex flex-wrap gap-1.5">
            {summary.byMode.length === 0 ? (
              <span className="text-xs text-slate-400">No payments</span>
            ) : (
              summary.byMode.slice(0, 4).map((m) => (
                <span key={m.mode} className="rounded-lg bg-slate-100 px-2 py-0.5 text-[10.5px] font-bold text-slate-700">
                  {m.mode}: {money(m.amount)}
                </span>
              ))
            )}
          </div>
        </div>
      </div>

      {summary.dailyBreakdown.length > 0 && (
        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs space-y-2.5">
          <div className="flex items-center justify-between">
            <h4 className="text-xs font-bold text-slate-900 flex items-center gap-1.5">
              <Calendar className="h-3.5 w-3.5 text-emerald-700" />
              Daily Collection Summary (Click a day to filter)
            </h4>
            <span className="text-[11px] text-slate-500">{summary.dailyBreakdown.length} active day(s)</span>
          </div>
          <div className="flex flex-wrap gap-2">
            {summary.dailyBreakdown.slice(0, 10).map((d) => {
              const activeDay = filters.from === d.date && filters.to === d.date
              return (
                <button
                  key={d.date}
                  type="button"
                  onClick={() =>
                    activeDay
                      ? setFilters((p) => ({ ...p, from: '', to: '' }))
                      : setFilters((p) => ({ ...p, from: d.date, to: d.date }))
                  }
                  className={cn(
                    'rounded-xl border px-3 py-2 text-left text-xs transition-colors cursor-pointer',
                    activeDay
                      ? 'border-emerald-700 bg-emerald-50 text-emerald-900'
                      : 'border-slate-200 bg-slate-50/70 text-slate-700 hover:bg-slate-100',
                  )}
                >
                  <div className="font-mono text-[10.5px] font-bold">{d.date}</div>
                  <div className="font-extrabold text-emerald-800">{money(d.amount)}</div>
                  <div className="text-[10px] text-slate-500">
                    {d.count} txn &middot; Cash {money(d.cash)} / Digital {money(d.digital)}
                  </div>
                </button>
              )
            })}
          </div>
        </div>
      )}

      <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 flex-wrap">
            <span className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
              <Filter className="h-3.5 w-3.5 text-emerald-700" />
              Filter Fee Records
            </span>
            <button type="button" onClick={() => setQuickRange('today')} className="rounded-lg border border-emerald-200 bg-emerald-50 px-2.5 py-1 text-[11px] font-bold text-emerald-800 hover:bg-emerald-100 cursor-pointer">
              Today
            </button>
            <button type="button" onClick={() => setQuickRange('7d')} className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 text-[11px] font-bold text-slate-700 hover:bg-slate-100 cursor-pointer">
              Last 7 Days
            </button>
            <button type="button" onClick={() => setQuickRange('all')} className="rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-semibold text-slate-600 hover:bg-slate-50 cursor-pointer">
              All Dates
            </button>
          </div>
          <div className="flex items-center gap-2">
            <button type="button" onClick={resetFilters} className="inline-flex items-center gap-1 rounded-xl border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-600 hover:bg-slate-50 cursor-pointer">
              <RotateCcw className="h-3.5 w-3.5" /> Reset
            </button>
            <button type="button" onClick={handleExport} className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-800 px-3 py-1.5 text-xs font-bold text-white hover:bg-emerald-900 cursor-pointer">
              <Download className="h-3.5 w-3.5" /> Export CSV
            </button>
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-7 gap-2.5">
          <input type="date" value={filters.from} onChange={(e) => setF('from', e.target.value)} className={selectCls} title="From Date" />
          <input type="date" value={filters.to} onChange={(e) => setF('to', e.target.value)} className={selectCls} title="To Date" />
          <select value={filters.className} onChange={(e) => setF('className', e.target.value)} className={selectCls}>
            <option value="all">All Classes</option>
            {opts.classes.map((c) => <option key={c} value={c}>{c}</option>)}
          </select>
          <select value={filters.paymentMode} onChange={(e) => setF('paymentMode', e.target.value)} className={selectCls}>
            <option value="all">All Modes</option>
            {opts.paymentModes.map((m) => <option key={m} value={m}>{m}</option>)}
          </select>
          <select value={filters.feesGroupId} onChange={(e) => setF('feesGroupId', e.target.value)} className={selectCls}>
            <option value="all">All Fee Groups</option>
            {opts.feesGroups.map((g) => <option key={g.id} value={g.id}>{g.name}</option>)}
          </select>
          <select value={filters.feesTypeId} onChange={(e) => setF('feesTypeId', e.target.value)} className={selectCls}>
            <option value="all">All Fee Types</option>
            {opts.feesTypes.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}
          </select>
          <select value={filters.status} onChange={(e) => setF('status', e.target.value)} className={selectCls}>
            <option value="all">All Statuses</option>
            {opts.statuses.map((st) => <option key={st} value={st}>{st}</option>)}
          </select>
        </div>

        <div className="flex items-center gap-2">
          <div className="relative flex-1">
            <Search className="h-3.5 w-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              value={filters.search}
              onChange={(e) => setF('search', e.target.value)}
              placeholder="Search receipt no, student name, admission no, or reference..."
              className="w-full rounded-xl border border-slate-200 bg-slate-50 pl-8 pr-3 py-1.5 text-xs focus:border-emerald-600 focus:bg-white focus:outline-none"
            />
          </div>
          <button
            type="button"
            onClick={loadCollection}
            className="inline-flex items-center gap-1 rounded-xl border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-600 hover:bg-slate-50 cursor-pointer"
          >
            <RefreshCw className={cn('h-3.5 w-3.5', loading && 'animate-spin')} />
            Refresh
          </button>
        </div>
      </div>

      <div className="rounded-2xl border border-slate-200 bg-white shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs min-w-[920px]">
            <thead className="bg-slate-50 text-slate-600 border-b border-slate-200">
              <tr>
                <th className="py-3 px-4">Date</th>
                <th className="py-3 px-4">Receipt / Invoice</th>
                <th className="py-3 px-4">Student</th>
                <th className="py-3 px-4">Class</th>
                <th className="py-3 px-4">Fee Group / Type</th>
                <th className="py-3 px-4">Mode</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4 text-right">Amount</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {records.length === 0 ? (
                <tr>
                  <td colSpan={8} className="py-10 text-center text-slate-400">
                    No fee collection records match the selected filters.
                  </td>
                </tr>
              ) : (
                records.map((r) => (
                  <tr key={`${r.source}-${r.id}-${r.paymentDate}`} className="hover:bg-slate-50/70">
                    <td className="py-2.5 px-4 font-mono text-[11px]">{r.paymentDate}</td>
                    <td className="py-2.5 px-4">
                      <span className="font-mono font-bold text-slate-900">{r.receiptNo}</span>
                      <div className="text-[10px] text-slate-500">{r.source}</div>
                    </td>
                    <td className="py-2.5 px-4">
                      <span className="font-semibold text-slate-900">{r.studentName}</span>
                      {r.admissionNo && <div className="text-[10px] font-mono text-slate-500">{r.admissionNo}</div>}
                    </td>
                    <td className="py-2.5 px-4">{r.className}{r.section ? ` - ${r.section}` : ''}</td>
                    <td className="py-2.5 px-4">
                      <span className="font-medium text-slate-800">{r.feesGroupName}</span>
                      {r.feesTypeName && <div className="text-[10px] text-slate-500">{r.feesTypeName}</div>}
                    </td>
                    <td className="py-2.5 px-4">
                      <span className="inline-flex items-center gap-1 rounded-md bg-blue-50 px-2 py-0.5 text-[10.5px] font-bold text-blue-800">
                        <CreditCard className="h-3 w-3" /> {r.paymentMode}
                      </span>
                    </td>
                    <td className="py-2.5 px-4">
                      <span
                        className={cn(
                          'rounded-full px-2 py-0.5 text-[10px] font-bold',
                          ['Paid', 'Verified'].includes(r.status)
                            ? 'bg-emerald-100 text-emerald-800'
                            : 'bg-amber-100 text-amber-800',
                        )}
                      >
                        {r.status}
                      </span>
                    </td>
                    <td className="py-2.5 px-4 text-right font-extrabold text-emerald-800">{money(r.amount)}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}
