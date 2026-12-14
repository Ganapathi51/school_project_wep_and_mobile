import { useMemo, useState } from 'react'
import { Download, Eye, Printer, History } from 'lucide-react'
import { PageHeader, Panel, Modal, ToastHost, useToast, SearchBox, Field, Paginator, SummaryCard, inputClass, selectClass, EmptyState } from '../academic/AcademicUI'
import { useSAStore, recordInvoicePayment } from '../../../data/studentAccountingStore'
import { computeDynamicFine, money, fmtDate } from '../../../data/studentAccountingData'
import { downloadTableCsv } from '../../../lib/tableExport'

const PAGE_SIZE = 10
const today = () => new Date().toISOString().slice(0, 10)

export function SAFeesPayInvoice() {
  const { invoices, feesGroups, paymentTypes, allocations, fineSetups, branches, academicYears, classes, sections, students } = useSAStore()
  const toast = useToast()
  const [filters, setFilters] = useState({ branch: 'All', academicYear: 'All', from: '', to: '', class: 'All', section: 'All', student: '', feesGroupId: 'All', status: 'All', search: '' })
  const [page, setPage] = useState(1)
  const [view, setView] = useState(null)
  const [payOpen, setPayOpen] = useState(false)
  const [payForm, setPayForm] = useState({ admissionNo: '', feesGroupId: '', amount: '', paymentDate: today(), paymentTypeId: '', referenceNo: '', remarks: '' })
  const [history, setHistory] = useState(null)

  const setF = (k, v) => { setFilters((f) => ({ ...f, [k]: v })); setPage(1) }
  const resetFilters = () => { setFilters({ branch: 'All', academicYear: 'All', from: '', to: '', class: 'All', section: 'All', student: '', feesGroupId: 'All', status: 'All', search: '' }); setPage(1) }
  const fgName = (id) => feesGroups.find((g) => g.id === id)?.name || '—'
  const ptName = (id) => paymentTypes.find((p) => p.id === id)?.name || '—'
  const stInfo = (adm) => students.find((s) => s.admissionNo === adm || s.id === adm)

  const filtered = useMemo(() => invoices.filter((inv) => {
    if (filters.branch !== 'All' && String(inv.branchId) !== String(filters.branch)) return false
    if (filters.academicYear !== 'All' && inv.academicYear !== filters.academicYear) return false
    if (filters.class !== 'All' && inv.class !== filters.class) return false
    if (filters.section !== 'All' && inv.section !== filters.section) return false
    if (filters.student && inv.admissionNo !== filters.student) return false
    if (filters.feesGroupId !== 'All' && inv.feesGroupId !== filters.feesGroupId) return false
    if (filters.status !== 'All' && inv.status !== filters.status) return false
    if (filters.from && inv.paymentDate && inv.paymentDate < filters.from) return false
    if (filters.to && inv.paymentDate && inv.paymentDate > filters.to) return false
    const q = filters.search.toLowerCase()
    if (q) { const hay = `${inv.id} ${inv.receiptNo} ${inv.admissionNo} ${inv.studentName}`.toLowerCase(); if (!hay.includes(q)) return false }
    return true
  }), [invoices, filters])

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE))
  const safePage = Math.min(page, totalPages)
  const rows = filtered.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE)

  const totalFees = filtered.reduce((s, i) => s + Number(i.totalAmount || 0), 0)
  const totalCollected = filtered.reduce((s, i) => s + Number(i.paidAmount || 0), 0)
  const totalOutstanding = filtered.reduce((s, i) => s + Number(i.balance || 0), 0)
  const todayStr = today()
  const todayCollection = filtered.filter((i) => i.paymentDate === todayStr).reduce((s, i) => s + Number(i.paidAmount || 0), 0)

  const selectedStudent = stInfo(payForm.admissionNo)
  const selectedAlloc = allocations.find((a) => (a.studentId === payForm.admissionNo || stInfo(a.studentId)?.admissionNo === payForm.admissionNo) && a.feesGroupId === payForm.feesGroupId)
  const dynamicFine = selectedAlloc ? computeDynamicFine(selectedAlloc, fineSetups, payForm.paymentDate || today()) : 0
  const basePayable = selectedAlloc ? Math.max(0, Number(selectedAlloc.totalFees || 0) - Number(selectedAlloc.discount || 0) - Number(selectedAlloc.paidAmount || 0)) : 0
  const payable = basePayable + dynamicFine

  const doRecord = () => {
    if (!payForm.admissionNo || !payForm.feesGroupId || !payForm.amount || Number(payForm.amount) <= 0 || !payForm.paymentDate || !payForm.paymentTypeId) {
      toast.show('Please fill required payment fields', 'error')
      return
    }
    const st = stInfo(payForm.admissionNo)
    const alloc = selectedAlloc
    const paidAmt = Number(payForm.amount)
    const remaining = Math.max(0, payable - paidAmt)
    recordInvoicePayment({
      admissionNo: st?.admissionNo || payForm.admissionNo,
      studentName: st?.name || '',
      class: st?.class || '',
      section: st?.section || '',
      branchId: st?.branchId || '1',
      academicYear: st?.academicYear || '2026-2027',
      feesGroupId: payForm.feesGroupId,
      totalAmount: alloc ? Number(alloc.totalFees || 0) : paidAmt,
      paidAmount: paidAmt,
      balance: remaining,
      fineAmount: dynamicFine,
      discountAmount: alloc ? Number(alloc.discount || 0) : 0,
      paymentDate: payForm.paymentDate,
      paymentTypeId: payForm.paymentTypeId,
      referenceNo: payForm.referenceNo,
      remarks: payForm.remarks,
      status: remaining <= 0 ? 'Paid' : 'Partially Paid',
    })
    toast.show('Fee payment recorded and synced')
    setPayOpen(false)
  }

  const exportCsv = () => {
    if (!filtered.length) return toast.show('No invoices to export', 'warning')
    downloadTableCsv('fee-invoices.csv', [
      ['S.No', 'Invoice ID', 'Receipt No', 'Admission No', 'Student Name', 'Class', 'Fees Group', 'Total Amount', 'Paid Amount', 'Balance', 'Payment Date', 'Status'],
      ...filtered.map((inv, i) => [i + 1, inv.id, inv.receiptNo || '-', inv.admissionNo, inv.studentName, inv.class, fgName(inv.feesGroupId), inv.totalAmount, inv.paidAmount, inv.balance, inv.paymentDate || '-', inv.status]),
    ])
    toast.show('Invoices CSV exported')
  }

  const printInvoice = (inv) => {
    const w = window.open('', '_blank', 'width=760,height=760'); if (!w) return
    const rowsHtml = `<tr><td>${fgName(inv.feesGroupId)}</td><td style="text-align:right">${money(inv.totalAmount)}</td><td style="text-align:right">${money(inv.paidAmount)}</td><td style="text-align:right">${money(inv.balance)}</td></tr>`
    w.document.write(`<html><head><title>Invoice ${inv.id}</title><style>body{font-family:Arial,sans-serif;padding:28px;color:#111} .header{display:flex;justify-content:space-between;align-items:flex-start;border-bottom:2px solid #eee;padding-bottom:12px;margin-bottom:16px}.logo{width:56px;height:56px;border:1px dashed #999;border-radius:8px;display:flex;align-items:center;justify-content:center;font-size:10px;color:#666}table{width:100%;border-collapse:collapse;margin-top:12px}th,td{padding:8px;border-bottom:1px solid #eee;font-size:13px;text-align:left}.muted{color:#555;font-size:12px}.grid{display:grid;grid-template-columns:1fr 1fr;gap:8px;margin:12px 0;font-size:13px}</style></head><body>
    <div class="header"><div><div class="logo">Logo</div><h2 style="margin:8px 0 2px">JH School</h2><div class="muted">Fee Invoice / Receipt</div></div><div style="text-align:right;font-size:13px"><div><b>Invoice:</b> ${inv.id}</div><div><b>Receipt:</b> ${inv.receiptNo || '-'}</div><div><b>Date:</b> ${fmtDate(inv.paymentDate)}</div><div><b>Status:</b> ${inv.status}</div></div></div>
    <div class="grid"><div><b>Student Details</b><br/>${inv.studentName}<br/>Adm: ${inv.admissionNo}<br/>Class: ${inv.class} ${inv.section}</div><div><b>Payment</b><br/>Method: ${ptName(inv.paymentTypeId)}<br/>Ref: ${inv.referenceNo || '-'}<br/>Fees Group: ${fgName(inv.feesGroupId)}</div></div>
    <table><thead><tr><th>Fees Breakdown</th><th style="text-align:right">Total</th><th style="text-align:right">Paid</th><th style="text-align:right">Balance</th></tr></thead><tbody>${rowsHtml}</tbody></table>
    <div style="margin-top:16px;text-align:right;font-size:14px"><div>Fine: ${money(inv.fineAmount)}</div><div>Discount: ${money(inv.discountAmount)}</div><div><b>Paid Amount: ${money(inv.paidAmount)}</b></div><div><b>Balance: ${money(inv.balance)}</b></div></div>
    <p class="muted" style="margin-top:24px">This is a computer-generated invoice.</p><script>window.onload=()=>window.print()<\/script></body></html>`)
    w.document.close()
  }

  return (
    <div className="space-y-4 max-w-7xl mx-auto">
      <ToastHost toasts={toast.toasts} remove={toast.remove} />
      <PageHeader title="Fees Pay / Invoice" subtitle="Record fee payments and view invoices" onAdd={() => { setPayForm({ admissionNo: '', feesGroupId: '', amount: '', paymentDate: today(), paymentTypeId: '', referenceNo: '', remarks: '' }); setPayOpen(true) }} addLabel="Record Payment">
        <button type="button" onClick={exportCsv} className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50"><Download className="h-3.5 w-3.5" />Export CSV</button>
      </PageHeader>
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <SummaryCard label="Total Fees" value={money(totalFees)} />
        <SummaryCard label="Total Collected" value={money(totalCollected)} tone="green" />
        <SummaryCard label="Total Outstanding" value={money(totalOutstanding)} tone="red" />
        <SummaryCard label="Today's Collection" value={money(todayCollection)} tone="amber" />
      </div>
      <Panel>
        <div className="border-b border-slate-100 p-4 grid gap-2 sm:grid-cols-2 lg:grid-cols-4 xl:grid-cols-5">
          <select className={selectClass} value={filters.branch} onChange={(e) => setF('branch', e.target.value)}><option value="All">All Branches</option>{branches.map((b) => <option key={b.id} value={b.id}>{b.shortName || b.name}</option>)}</select>
          <select className={selectClass} value={filters.academicYear} onChange={(e) => setF('academicYear', e.target.value)}><option value="All">All Academic Years</option>{academicYears.map((y) => <option key={y}>{y}</option>)}</select>
          <input type="date" className={inputClass} value={filters.from} onChange={(e) => setF('from', e.target.value)} />
          <input type="date" className={inputClass} value={filters.to} onChange={(e) => setF('to', e.target.value)} />
          <select className={selectClass} value={filters.class} onChange={(e) => setF('class', e.target.value)}><option value="All">All Classes</option>{classes.map((c) => <option key={c}>{c}</option>)}</select>
          <select className={selectClass} value={filters.section} onChange={(e) => setF('section', e.target.value)}><option value="All">All Sections</option>{sections.map((s) => <option key={s}>{s}</option>)}</select>
          <select className={selectClass} value={filters.student} onChange={(e) => setF('student', e.target.value)}><option value="">All Students</option>{students.map((s) => <option key={s.admissionNo} value={s.admissionNo}>{s.admissionNo} - {s.name}</option>)}</select>
          <select className={selectClass} value={filters.feesGroupId} onChange={(e) => setF('feesGroupId', e.target.value)}><option value="All">All Fees Groups</option>{feesGroups.map((g) => <option key={g.id} value={g.id}>{g.name}</option>)}</select>
          <select className={selectClass} value={filters.status} onChange={(e) => setF('status', e.target.value)}><option value="All">All Status</option><option>Paid</option><option>Partially Paid</option><option>Unpaid</option></select>
          <SearchBox value={filters.search} onChange={(v) => setF('search', v)} placeholder="Search invoice, student..." />
          <button type="button" onClick={resetFilters} className="rounded-xl border border-slate-200 px-3 py-2 text-xs font-bold text-slate-600 hover:bg-slate-50">Reset Filters</button>
        </div>
        <div className="overflow-x-auto"><table className="w-full text-left text-xs">
          <thead className="bg-slate-50 text-[10px] font-bold uppercase tracking-wider text-slate-500"><tr>
            <th className="px-4 py-3">S.No</th><th className="px-4 py-3">Invoice / Receipt</th><th className="px-4 py-3">Admission No</th><th className="px-4 py-3">Student Name</th><th className="px-4 py-3">Class</th><th className="px-4 py-3">Fees Group</th><th className="px-4 py-3">Total Amount</th><th className="px-4 py-3">Paid Amount</th><th className="px-4 py-3">Balance</th><th className="px-4 py-3">Payment Date</th><th className="px-4 py-3">Status</th><th className="px-4 py-3 text-right">Actions</th>
          </tr></thead>
          <tbody className="divide-y divide-slate-100">{rows.length ? rows.map((inv, i) => (
            <tr key={inv.id} className="hover:bg-slate-50/70">
              <td className="px-4 py-3 text-slate-500">{(safePage - 1) * PAGE_SIZE + i + 1}</td>
              <td className="px-4 py-3 font-mono font-semibold">{inv.id}<span className="block text-[10px] text-slate-400 font-normal">{inv.receiptNo}</span></td>
              <td className="px-4 py-3">{inv.admissionNo}</td>
              <td className="px-4 py-3 font-semibold text-slate-900">{inv.studentName}</td>
              <td className="px-4 py-3">{inv.class}</td>
              <td className="px-4 py-3">{fgName(inv.feesGroupId)}</td>
              <td className="px-4 py-3">{money(inv.totalAmount)}</td>
              <td className="px-4 py-3">{money(inv.paidAmount)}</td>
              <td className="px-4 py-3 font-semibold">{money(inv.balance)}</td>
              <td className="px-4 py-3">{inv.paymentDate ? fmtDate(inv.paymentDate) : '—'}</td>
              <td className="px-4 py-3"><span className={`inline-flex rounded-full px-2 py-0.5 text-[10px] font-bold ${inv.status === 'Paid' ? 'bg-success-bg text-success-dark border border-success/30' : inv.status === 'Partially Paid' ? 'bg-warning-bg text-warning-dark border border-warning/30' : 'bg-error-bg text-error border border-error/30'}`}>{inv.status}</span></td>
              <td className="px-4 py-3"><div className="flex justify-end gap-1">
                <button type="button" onClick={() => setView(inv)} title="View Invoice" className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 hover:text-blue-700"><Eye className="h-4 w-4" /></button>
                <button type="button" onClick={() => printInvoice(inv)} title="Print/Download" className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 hover:text-indigo-700"><Printer className="h-4 w-4" /></button>
                <button type="button" onClick={() => setHistory(invoices.filter((x) => x.admissionNo === inv.admissionNo))} title="Payment History" className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 hover:text-emerald-700"><History className="h-4 w-4" /></button>
              </div></td>
            </tr>
          )) : <tr><td colSpan={12} className="p-8"><EmptyState title="No invoices" description="No invoice records match filters." /></td></tr>}</tbody>
        </table></div>
        <Paginator page={safePage} setPage={setPage} total={filtered.length} pageSize={PAGE_SIZE} label="invoices" />
      </Panel>

      <Modal open={payOpen} onClose={() => setPayOpen(false)} title="Record Payment" width="max-w-3xl"
        footer={<><button type="button" onClick={() => setPayOpen(false)} className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-bold text-slate-600 hover:bg-slate-50">Cancel</button><button type="button" onClick={doRecord} className="rounded-xl bg-emerald-800 px-4 py-2 text-xs font-bold text-white hover:bg-emerald-700">Record Payment</button></>}>
        <div className="space-y-4">
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            <Field label="Admission Number / Student"><select className={selectClass} value={payForm.admissionNo} onChange={(e) => setPayForm({ ...payForm, admissionNo: e.target.value })}><option value="">Select student</option>{students.map((s) => <option key={s.admissionNo} value={s.admissionNo}>{s.admissionNo} - {s.name}</option>)}</select></Field>
            <Field label="Student Name"><input className={inputClass} readOnly value={selectedStudent?.name || ''} /></Field>
            <Field label="Class / Section"><input className={inputClass} readOnly value={selectedStudent ? `${selectedStudent.class} ${selectedStudent.section}` : ''} /></Field>
            <Field label="Parent / Guardian"><input className={inputClass} readOnly value={selectedStudent?.parentName || ''} /></Field>
            <Field label="Mobile"><input className={inputClass} readOnly value={selectedStudent?.mobile || ''} /></Field>
            <Field label="Fees Group"><select className={selectClass} value={payForm.feesGroupId} onChange={(e) => setPayForm({ ...payForm, feesGroupId: e.target.value })}><option value="">Select group</option>{feesGroups.map((g) => <option key={g.id} value={g.id}>{g.name}</option>)}</select></Field>
          </div>
          <div className="rounded-xl border border-slate-200 bg-slate-50 p-3 grid gap-2 sm:grid-cols-3 text-xs">
            <p><span className="font-bold text-slate-500">Total Allocated:</span> {money(selectedAlloc?.totalFees || 0)}</p>
            <p><span className="font-bold text-slate-500">Previously Paid:</span> {money(selectedAlloc?.paidAmount || 0)}</p>
            <p><span className="font-bold text-slate-500">Outstanding:</span> {money(basePayable)}</p>
            <p><span className="font-bold text-slate-500">Late Fine:</span> {money(dynamicFine)}</p>
            <p><span className="font-bold text-slate-500">Discount:</span> {money(selectedAlloc?.discount || 0)}</p>
            <p><span className="font-bold text-slate-500">Total Payable:</span> {money(payable)}</p>
          </div>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            <Field label="Current Payment Amount"><input type="number" className={inputClass} value={payForm.amount} onChange={(e) => setPayForm({ ...payForm, amount: e.target.value })} /></Field>
            <Field label="Payment Date"><input type="date" className={inputClass} value={payForm.paymentDate} onChange={(e) => setPayForm({ ...payForm, paymentDate: e.target.value })} /></Field>
            <Field label="Payment Type"><select className={selectClass} value={payForm.paymentTypeId} onChange={(e) => setPayForm({ ...payForm, paymentTypeId: e.target.value })}><option value="">Select</option>{paymentTypes.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}</select></Field>
            <Field label="Transaction / Reference Number"><input className={inputClass} value={payForm.referenceNo} onChange={(e) => setPayForm({ ...payForm, referenceNo: e.target.value })} /></Field>
            <div className="lg:col-span-2"><Field label="Remarks"><input className={inputClass} value={payForm.remarks} onChange={(e) => setPayForm({ ...payForm, remarks: e.target.value })} /></Field></div>
          </div>
        </div>
      </Modal>

      <Modal open={!!view} onClose={() => setView(null)} title="Invoice Preview" width="max-w-3xl"
        footer={<><button type="button" onClick={() => setView(null)} className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-bold text-slate-600 hover:bg-slate-50">Close</button>{view && <button type="button" onClick={() => printInvoice(view)} className="inline-flex items-center gap-2 rounded-xl bg-emerald-800 px-4 py-2 text-xs font-bold text-white hover:bg-emerald-700"><Printer className="h-4 w-4" />Print / Download</button>}</>}>
        {view && <div className="rounded-xl border border-slate-200 p-4 bg-white text-xs text-slate-700">
          <div className="flex items-start justify-between border-b border-slate-100 pb-3 mb-3"><div className="flex items-center gap-3"><div className="h-12 w-12 rounded-lg border border-dashed border-slate-300 flex items-center justify-center text-[10px] text-slate-400">Logo</div><div><p className="font-bold text-sm text-slate-900">JH School</p><p className="text-slate-500">Fee Invoice / Receipt</p></div></div><div className="text-right"><p><b>Invoice:</b> {view.id}</p><p><b>Receipt:</b> {view.receiptNo || '—'}</p><p><b>Date:</b> {fmtDate(view.paymentDate)}</p></div></div>
          <div className="grid sm:grid-cols-2 gap-3 mb-3"><div><p className="font-bold text-slate-500 mb-1">Student Details</p><p>{view.studentName}</p><p>Adm: {view.admissionNo}</p><p>Class: {view.class} {view.section}</p></div><div><p className="font-bold text-slate-500 mb-1">Payment Details</p><p>Fees Group: {fgName(view.feesGroupId)}</p><p>Method: {ptName(view.paymentTypeId)}</p><p>Ref: {view.referenceNo || '—'}</p></div></div>
          <table className="w-full border-t border-slate-100"><thead><tr className="text-left"><th className="py-2">Fees Breakdown</th><th className="py-2 text-right">Total</th><th className="py-2 text-right">Paid</th><th className="py-2 text-right">Balance</th></tr></thead><tbody><tr className="border-t border-slate-100"><td className="py-2">{fgName(view.feesGroupId)}</td><td className="py-2 text-right">{money(view.totalAmount)}</td><td className="py-2 text-right">{money(view.paidAmount)}</td><td className="py-2 text-right font-semibold">{money(view.balance)}</td></tr></tbody></table>
          <div className="mt-3 text-right space-y-1"><p>Fine: {money(view.fineAmount)}</p><p>Discount: {money(view.discountAmount)}</p><p className="font-bold">Paid Amount: {money(view.paidAmount)}</p><p className="font-bold">Balance: {money(view.balance)}</p></div>
        </div>}
      </Modal>

      <Modal open={!!history} onClose={() => setHistory(null)} title="Payment History" width="max-w-2xl"
        footer={<button type="button" onClick={() => setHistory(null)} className="rounded-xl bg-slate-100 px-4 py-2 text-xs font-bold text-slate-700 hover:bg-slate-200">Close</button>}>
        {history && <div className="space-y-2 text-xs">{history.length ? history.map((h) => <div key={h.id} className="rounded-lg border border-slate-200 p-3 flex flex-wrap justify-between gap-2"><span className="font-semibold">{h.id}</span><span>{fmtDate(h.paymentDate)}</span><span>{money(h.paidAmount)}</span><span>{h.status}</span></div>) : <p className="text-slate-500">No history.</p>}</div>}
      </Modal>
    </div>
  )
}
