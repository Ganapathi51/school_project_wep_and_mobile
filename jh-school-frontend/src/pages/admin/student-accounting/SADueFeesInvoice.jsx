import { useMemo, useState } from 'react'
import { Eye, Printer, Download } from 'lucide-react'
import { PageHeader, Panel, Modal, ToastHost, useToast, SearchBox, Paginator, SummaryCard, inputClass, selectClass, EmptyState } from '../academic/AcademicUI'
import { useSAStore } from '../../../data/studentAccountingStore'
import { computeDynamicFine, money, fmtDate } from '../../../data/studentAccountingData'
import { downloadTableCsv } from '../../../lib/tableExport'

const PAGE_SIZE = 10

export function SADueFeesInvoice() {
  const { allocations, feesGroups, fineSetups, branches, academicYears, classes, sections, students } = useSAStore()
  const toast = useToast()
  const [filters, setFilters] = useState({ branch: 'All', academicYear: 'All', class: 'All', section: 'All', student: '', feesGroupId: 'All', from: '', to: '', status: 'All', search: '' })
  const [page, setPage] = useState(1)
  const [view, setView] = useState(null)
  const [detail, setDetail] = useState(null)

  const setF = (k, v) => { setFilters((f) => ({ ...f, [k]: v })); setPage(1) }
  const resetFilters = () => { setFilters({ branch: 'All', academicYear: 'All', class: 'All', section: 'All', student: '', feesGroupId: 'All', from: '', to: '', status: 'All', search: '' }); setPage(1) }
  const fgName = (id) => feesGroups.find((g) => g.id === id)?.name || '—'
  const stInfo = (id) => students.find((s) => s.id === id || s.admissionNo === id)

  const dueRows = useMemo(() => allocations.map((a) => {
    const st = stInfo(a.studentId)
    const fine = computeDynamicFine(a, fineSetups)
    const paid = Number(a.paidAmount || 0)
    const outstanding = Math.max(0, Number(a.totalFees || 0) - Number(a.discount || 0) - paid + fine)
    const status = paid <= 0 ? 'Unpaid' : (outstanding > 0 ? 'Partially Paid' : 'Paid')
    return { ...a, st, fineAmount: fine, paidAmount: paid, outstanding, payStatus: status }
  }).filter((r) => r.outstanding > 0 || r.payStatus !== 'Paid'), [allocations, fineSetups, students])

  const filtered = useMemo(() => dueRows.filter((r) => {
    if (filters.branch !== 'All' && String(r.branchId) !== String(filters.branch)) return false
    if (filters.academicYear !== 'All' && r.academicYear !== filters.academicYear) return false
    if (filters.class !== 'All' && r.class !== filters.class) return false
    if (filters.section !== 'All' && r.section !== filters.section) return false
    if (filters.student && r.studentId !== filters.student && r.st?.id !== filters.student) return false
    if (filters.feesGroupId !== 'All' && r.feesGroupId !== filters.feesGroupId) return false
    if (filters.status !== 'All' && r.payStatus !== filters.status) return false
    if (filters.from && r.dueDate < filters.from) return false
    if (filters.to && r.dueDate > filters.to) return false
    const q = filters.search.toLowerCase()
    if (q) { const hay = `${r.st?.admissionNo || ''} ${r.st?.name || ''} ${r.st?.mobile || ''}`.toLowerCase(); if (!hay.includes(q)) return false }
    return true
  }), [dueRows, filters])

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE))
  const safePage = Math.min(page, totalPages)
  const rows = filtered.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE)

  const totalDueStudents = new Set(filtered.map((r) => r.studentId)).size
  const totalOutstanding = filtered.reduce((s, r) => s + r.outstanding, 0)
  const partiallyPaid = filtered.filter((r) => r.payStatus === 'Partially Paid').length
  const unpaid = filtered.filter((r) => r.payStatus === 'Unpaid').length

  const exportCsv = () => {
    if (!filtered.length) return toast.show('No due records to export', 'warning')
    downloadTableCsv('due-fees-invoice.csv', [
      ['S.No', 'Admission No', 'Student Name', 'Class', 'Section', 'Parent', 'Mobile', 'Fees Group', 'Total Fees', 'Paid Amount', 'Fine Amount', 'Outstanding', 'Due Date', 'Status'],
      ...filtered.map((r, i) => [i + 1, r.st?.admissionNo || r.studentId, r.st?.name || '', r.class, r.section, r.st?.parentName || '', r.st?.mobile || '', fgName(r.feesGroupId), r.totalFees, r.paidAmount, r.fineAmount, r.outstanding, r.dueDate, r.payStatus]),
    ])
    toast.show('Due fees invoice CSV exported')
  }

  const printDue = (r) => {
    const w = window.open('', '_blank', 'width=760,height=760'); if (!w) return
    w.document.write(`<html><head><title>Due Invoice ${r.st?.admissionNo || r.studentId}</title><style>body{font-family:Arial,sans-serif;padding:28px;color:#111}.header{display:flex;justify-content:space-between;border-bottom:2px solid #eee;padding-bottom:12px;margin-bottom:16px}.logo{width:56px;height:56px;border:1px dashed #999;border-radius:8px;display:flex;align-items:center;justify-content:center;font-size:10px;color:#666}table{width:100%;border-collapse:collapse;margin-top:12px}th,td{padding:8px;border-bottom:1px solid #eee;font-size:13px;text-align:left}.muted{color:#555;font-size:12px}.box{margin-top:12px;padding:12px;border:1px solid #eee;border-radius:8px}</style></head><body>
    <div class="header"><div><div class="logo">Logo</div><h2 style="margin:8px 0 2px">JH School</h2><div class="muted">Due Fees Invoice</div></div><div style="text-align:right;font-size:13px"><div><b>Invoice:</b> DUE-${r.id}</div><div><b>Due Date:</b> ${fmtDate(r.dueDate)}</div><div><b>Status:</b> ${r.payStatus}</div></div></div>
    <div class="box"><b>Student Details</b><br/>${r.st?.name || ''} (Adm: ${r.st?.admissionNo || r.studentId})<br/>Class: ${r.class} ${r.section}<br/>Parent: ${r.st?.parentName || ''}<br/>Mobile: ${r.st?.mobile || ''}</div>
    <div class="box"><b>Fees Group:</b> ${fgName(r.feesGroupId)}</div>
    <table><thead><tr><th>Fees Breakdown</th><th style="text-align:right">Amount</th></tr></thead><tbody>
      <tr><td>Total Fees</td><td style="text-align:right">${money(r.totalFees)}</td></tr>
      <tr><td>Discount</td><td style="text-align:right">- ${money(r.discount)}</td></tr>
      <tr><td>Paid Amount</td><td style="text-align:right">- ${money(r.paidAmount)}</td></tr>
      <tr><td>Fine Amount</td><td style="text-align:right">${money(r.fineAmount)}</td></tr>
      <tr><td><b>Outstanding Amount</b></td><td style="text-align:right"><b>${money(r.outstanding)}</b></td></tr>
    </tbody></table>
    <div class="box"><b>Payment Instructions</b><br/>Kindly clear the outstanding amount at the school fee counter or via approved offline modes before the due date. Please quote the admission number during payment.</div>
    <p class="muted" style="margin-top:20px">This is a computer-generated due invoice.</p><script>window.onload=()=>window.print()<\/script></body></html>`)
    w.document.close()
  }

  return (
    <div className="space-y-4 max-w-7xl mx-auto">
      <ToastHost toasts={toast.toasts} remove={toast.remove} />
      <PageHeader title="Due Fees Invoice" subtitle="Students with outstanding fee balances" />
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <SummaryCard label="Total Due Students" value={totalDueStudents} />
        <SummaryCard label="Total Outstanding Amount" value={money(totalOutstanding)} tone="red" />
        <SummaryCard label="Partially Paid" value={partiallyPaid} tone="amber" />
        <SummaryCard label="Unpaid" value={unpaid} tone="default" />
      </div>
      <Panel>
        <div className="border-b border-slate-100 p-4 grid gap-2 sm:grid-cols-2 lg:grid-cols-4 xl:grid-cols-5">
          <select className={selectClass} value={filters.branch} onChange={(e) => setF('branch', e.target.value)}><option value="All">All Branches</option>{branches.map((b) => <option key={b.id} value={b.id}>{b.shortName || b.name}</option>)}</select>
          <select className={selectClass} value={filters.academicYear} onChange={(e) => setF('academicYear', e.target.value)}><option value="All">All Academic Years</option>{academicYears.map((y) => <option key={y}>{y}</option>)}</select>
          <select className={selectClass} value={filters.class} onChange={(e) => setF('class', e.target.value)}><option value="All">All Classes</option>{classes.map((c) => <option key={c}>{c}</option>)}</select>
          <select className={selectClass} value={filters.section} onChange={(e) => setF('section', e.target.value)}><option value="All">All Sections</option>{sections.map((s) => <option key={s}>{s}</option>)}</select>
          <select className={selectClass} value={filters.student} onChange={(e) => setF('student', e.target.value)}><option value="">All Students</option>{students.map((s) => <option key={s.id} value={s.id}>{s.admissionNo} - {s.name}</option>)}</select>
          <select className={selectClass} value={filters.feesGroupId} onChange={(e) => setF('feesGroupId', e.target.value)}><option value="All">All Fees Groups</option>{feesGroups.map((g) => <option key={g.id} value={g.id}>{g.name}</option>)}</select>
          <input type="date" className={inputClass} value={filters.from} onChange={(e) => setF('from', e.target.value)} placeholder="Due from" />
          <input type="date" className={inputClass} value={filters.to} onChange={(e) => setF('to', e.target.value)} placeholder="Due to" />
          <select className={selectClass} value={filters.status} onChange={(e) => setF('status', e.target.value)}><option value="All">All Status</option><option>Unpaid</option><option>Partially Paid</option></select>
          <SearchBox value={filters.search} onChange={(v) => setF('search', v)} placeholder="Search student/mobile..." />
          <div className="flex gap-2">
            <button type="button" onClick={exportCsv} className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl border border-slate-200 px-3 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50"><Download className="h-4 w-4" />Export CSV</button>
            <button type="button" onClick={resetFilters} className="rounded-xl border border-slate-200 px-3 py-2 text-xs font-bold text-slate-600 hover:bg-slate-50">Reset</button>
          </div>
        </div>
        <div className="overflow-x-auto"><table className="w-full text-left text-xs">
          <thead className="bg-slate-50 text-[10px] font-bold uppercase tracking-wider text-slate-500"><tr>
            <th className="px-4 py-3">S.No</th><th className="px-4 py-3">Admission No</th><th className="px-4 py-3">Student Name</th><th className="px-4 py-3">Class</th><th className="px-4 py-3">Section</th><th className="px-4 py-3">Parent / Guardian</th><th className="px-4 py-3">Mobile</th><th className="px-4 py-3">Fees Group</th><th className="px-4 py-3">Total Fees</th><th className="px-4 py-3">Paid Amount</th><th className="px-4 py-3">Fine Amount</th><th className="px-4 py-3">Outstanding</th><th className="px-4 py-3">Due Date</th><th className="px-4 py-3">Status</th><th className="px-4 py-3 text-right">Actions</th>
          </tr></thead>
          <tbody className="divide-y divide-slate-100">{rows.length ? rows.map((r, i) => (
            <tr key={r.id} className="hover:bg-slate-50/70">
              <td className="px-4 py-3 text-slate-500">{(safePage - 1) * PAGE_SIZE + i + 1}</td>
              <td className="px-4 py-3 font-mono">{r.st?.admissionNo || r.studentId}</td>
              <td className="px-4 py-3 font-semibold text-slate-900">{r.st?.name || '—'}</td>
              <td className="px-4 py-3">{r.class}</td><td className="px-4 py-3">{r.section}</td>
              <td className="px-4 py-3">{r.st?.parentName || '—'}</td>
              <td className="px-4 py-3">{r.st?.mobile || '—'}</td>
              <td className="px-4 py-3">{fgName(r.feesGroupId)}</td>
              <td className="px-4 py-3">{money(r.totalFees)}</td>
              <td className="px-4 py-3">{money(r.paidAmount)}</td>
              <td className="px-4 py-3">{money(r.fineAmount)}</td>
              <td className="px-4 py-3 font-semibold text-rose-700">{money(r.outstanding)}</td>
              <td className="px-4 py-3">{fmtDate(r.dueDate)}</td>
              <td className="px-4 py-3"><span className={`inline-flex rounded-full px-2 py-0.5 text-[10px] font-bold ${r.payStatus === 'Unpaid' ? 'bg-error-bg text-error border border-error/30' : 'bg-warning-bg text-warning-dark border border-warning/30'}`}>{r.payStatus}</span></td>
              <td className="px-4 py-3"><div className="flex justify-end gap-1">
                <button type="button" onClick={() => setDetail(r)} title="View student fee details" className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 hover:text-blue-700"><Eye className="h-4 w-4" /></button>
                <button type="button" onClick={() => setView(r)} title="View due invoice" className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 hover:text-emerald-700"><Eye className="h-4 w-4" /></button>
                <button type="button" onClick={() => printDue(r)} title="Print due invoice" className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 hover:text-indigo-700"><Printer className="h-4 w-4" /></button>
              </div></td>
            </tr>
          )) : <tr><td colSpan={15} className="p-8"><EmptyState title="No due fees records" description="No outstanding balances match the filters." /></td></tr>}</tbody>
        </table></div>
        <Paginator page={safePage} setPage={setPage} total={filtered.length} pageSize={PAGE_SIZE} label="records" />
      </Panel>

      <Modal open={!!detail} onClose={() => setDetail(null)} title="Student Fee Details" width="max-w-xl"
        footer={<button type="button" onClick={() => setDetail(null)} className="rounded-xl bg-slate-100 px-4 py-2 text-xs font-bold text-slate-700 hover:bg-slate-200">Close</button>}>
        {detail && <div className="grid gap-x-6 gap-y-2 sm:grid-cols-2 text-xs text-slate-700">
          {[['Admission No', detail.st?.admissionNo || detail.studentId], ['Student', detail.st?.name], ['Class', `${detail.class} ${detail.section}`], ['Parent', detail.st?.parentName], ['Mobile', detail.st?.mobile], ['Fees Group', fgName(detail.feesGroupId)], ['Total Fees', money(detail.totalFees)], ['Paid Amount', money(detail.paidAmount)], ['Fine Amount', money(detail.fineAmount)], ['Outstanding', money(detail.outstanding)], ['Due Date', fmtDate(detail.dueDate)], ['Status', detail.payStatus]].map(([k, v]) => <p key={k}><span className="font-bold text-slate-500">{k}:</span> {v}</p>)}
        </div>}
      </Modal>

      <Modal open={!!view} onClose={() => setView(null)} title="Due Invoice Preview" width="max-w-3xl"
        footer={<><button type="button" onClick={() => setView(null)} className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-bold text-slate-600 hover:bg-slate-50">Close</button>{view && <button type="button" onClick={() => printDue(view)} className="inline-flex items-center gap-2 rounded-xl bg-emerald-800 px-4 py-2 text-xs font-bold text-white hover:bg-emerald-700"><Printer className="h-4 w-4" />Print Due Invoice</button>}</>}>
        {view && <div className="rounded-xl border border-slate-200 p-4 bg-white text-xs text-slate-700 space-y-3">
          <div className="flex items-start justify-between border-b border-slate-100 pb-3"><div className="flex items-center gap-3"><div className="h-12 w-12 rounded-lg border border-dashed border-slate-300 flex items-center justify-center text-[10px] text-slate-400">Logo</div><div><p className="font-bold text-sm text-slate-900">JH School</p><p className="text-slate-500">Due Fees Invoice</p></div></div><div className="text-right"><p><b>Invoice:</b> DUE-{view.id}</p><p><b>Due Date:</b> {fmtDate(view.dueDate)}</p></div></div>
          <div className="grid sm:grid-cols-2 gap-3"><div><p className="font-bold text-slate-500 mb-1">Student Details</p><p>{view.st?.name}</p><p>Adm: {view.st?.admissionNo || view.studentId}</p><p>Class: {view.class} {view.section}</p><p>Parent: {view.st?.parentName}</p><p>Mobile: {view.st?.mobile}</p></div><div><p className="font-bold text-slate-500 mb-1">Fees Info</p><p>Fees Group: {fgName(view.feesGroupId)}</p><p>Status: {view.payStatus}</p></div></div>
          <table className="w-full border-t border-slate-100"><tbody>
            <tr className="border-b border-slate-100"><td className="py-2">Total Fees</td><td className="py-2 text-right">{money(view.totalFees)}</td></tr>
            <tr className="border-b border-slate-100"><td className="py-2">Paid Amount</td><td className="py-2 text-right">- {money(view.paidAmount)}</td></tr>
            <tr className="border-b border-slate-100"><td className="py-2">Fine Amount</td><td className="py-2 text-right">{money(view.fineAmount)}</td></tr>
            <tr><td className="py-2 font-bold">Outstanding Amount</td><td className="py-2 text-right font-bold text-rose-700">{money(view.outstanding)}</td></tr>
          </tbody></table>
          <div className="rounded-lg bg-slate-50 p-3"><p className="font-bold text-slate-600 mb-1">Payment Instructions</p><p>Kindly clear the outstanding amount at the school fee counter or via approved offline modes before the due date. Please quote the admission number during payment.</p></div>
        </div>}
      </Modal>
    </div>
  )
}
