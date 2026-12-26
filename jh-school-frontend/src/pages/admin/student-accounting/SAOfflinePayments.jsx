import { useMemo, useState } from 'react'
import { Download, Eye, Pencil, Trash2, Printer } from 'lucide-react'
import { PageHeader, Panel, Modal, ConfirmDialog, ToastHost, useToast, SearchBox, Field, Paginator, SummaryCard, inputClass, selectClass, EmptyState } from '../academic/AcademicUI'
import { useSAStore, addOfflinePayment, updateOfflinePayment, deleteOfflinePayment } from '../../../data/studentAccountingStore'
import { money, fmtDate } from '../../../data/studentAccountingData'
import { downloadTableCsv } from '../../../lib/tableExport'

const PAGE_SIZE = 10
const today = () => new Date().toISOString().slice(0, 10)
const blank = { admissionNo: '', studentName: '', class: '', section: '', parentName: '', mobile: '', branchId: '1', academicYear: '2026-2027', feesGroupId: '', feesTypeId: '', totalFees: '', previousPaid: '', outstanding: '', amount: '', paymentDate: today(), paymentTypeId: '', referenceNo: '', chequeNo: '', bankName: '', remarks: '', status: 'Pending Verification' }

export function SAOfflinePayments() {
  const { offlinePayments, paymentTypes, feesGroups, feesTypes, allocations, branches, academicYears, classes, sections, students } = useSAStore()
  const toast = useToast()
  const [filters, setFilters] = useState({ branch: 'All', academicYear: 'All', from: '', to: '', class: 'All', section: 'All', paymentTypeId: 'All', feesGroupId: 'All', feesTypeId: 'All', status: 'All', search: '' })
  const [page, setPage] = useState(1)
  const [modal, setModal] = useState({ open: false, editing: null })
  const [view, setView] = useState(null)
  const [form, setForm] = useState(blank)
  const [errors, setErrors] = useState({})
  const [confirm, setConfirm] = useState(null)

  const setF = (k, v) => { setFilters((f) => ({ ...f, [k]: v })); setPage(1) }
  const reset = () => { setFilters({ branch: 'All', academicYear: 'All', from: '', to: '', class: 'All', section: 'All', paymentTypeId: 'All', feesGroupId: 'All', feesTypeId: 'All', status: 'All', search: '' }); setPage(1) }
  const ptName = (id) => paymentTypes.find((p) => p.id === id)?.name || '—'
  const fgName = (id) => feesGroups.find((g) => g.id === id)?.name || '—'
  const ftName = (id) => feesTypes.find((t) => t.id === id)?.name || '—'

  const filtered = useMemo(() => offlinePayments.filter((p) => {
    if (filters.branch !== 'All' && String(p.branchId) !== String(filters.branch)) return false
    if (filters.academicYear !== 'All' && p.academicYear !== filters.academicYear) return false
    if (filters.class !== 'All' && p.class !== filters.class) return false
    if (filters.section !== 'All' && p.section !== filters.section) return false
    if (filters.paymentTypeId !== 'All' && p.paymentTypeId !== filters.paymentTypeId) return false
    if (filters.feesGroupId !== 'All' && p.feesGroupId !== filters.feesGroupId) return false
    if (filters.feesTypeId !== 'All' && p.feesTypeId !== filters.feesTypeId) return false
    if (filters.status !== 'All' && p.status !== filters.status) return false
    if (filters.from && p.paymentDate < filters.from) return false
    if (filters.to && p.paymentDate > filters.to) return false
    const q = filters.search.toLowerCase()
    if (q) { const hay = `${p.receiptNo} ${p.admissionNo} ${p.studentName} ${p.referenceNo}`.toLowerCase(); if (!hay.includes(q)) return false }
    return true
  }), [offlinePayments, filters])
  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE))
  const safePage = Math.min(page, totalPages)
  const rows = filtered.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE)

  const totalAmount = filtered.reduce((s, p) => s + Number(p.amount || 0), 0)
  const todayStr = today()
  const todayAmt = filtered.filter((p) => p.paymentDate === todayStr).reduce((s, p) => s + Number(p.amount || 0), 0)
  const pendingVerify = filtered.filter((p) => p.status === 'Pending Verification').length

  const syncAllocationAmounts = (nextAdm, nextGroupId, prevForm) => {
    const st = students.find((s) => s.admissionNo === nextAdm || s.id === nextAdm)
    const alloc = allocations.find((a) => (
      (a.studentId === nextAdm || (st && (a.studentId === st.id || a.studentId === st.admissionNo)))
      && a.feesGroupId === nextGroupId
    ))
    if (!alloc) return prevForm
    const net = Math.max(0, Number(alloc.totalFees || 0) - Number(alloc.discount || 0))
    const prevPaid = Number(alloc.paidAmount || 0)
    const out = Math.max(0, net - prevPaid)
    return {
      ...prevForm,
      totalFees: String(net),
      previousPaid: String(prevPaid),
      outstanding: String(out),
      amount: prevForm.amount || String(out),
    }
  }

  const openAdd = () => { setForm({ ...blank, paymentDate: today() }); setErrors({}); setModal({ open: true, editing: null }) }
  const openEdit = (p) => { setForm({ ...blank, ...p, totalFees: String(p.totalFees ?? ''), previousPaid: String(p.previousPaid ?? ''), outstanding: String(p.outstanding ?? ''), amount: String(p.amount ?? '') }); setErrors({}); setModal({ open: true, editing: p }) }
  const pickStudent = (adm) => {
    const st = students.find((s) => s.admissionNo === adm || s.id === adm)
    if (!st) return
    setForm((f) => syncAllocationAmounts(st.admissionNo, f.feesGroupId, {
      ...f,
      admissionNo: st.admissionNo,
      studentName: st.name,
      class: st.class,
      section: st.section,
      parentName: st.parentName,
      mobile: st.mobile,
      branchId: st.branchId,
      academicYear: st.academicYear || f.academicYear,
    }))
  }
  const pickFeesGroup = (gid) => {
    setForm((f) => syncAllocationAmounts(f.admissionNo, gid, { ...f, feesGroupId: gid }))
  }
  const validate = () => { const e = {}; if (!form.admissionNo) e.admissionNo = 'Student required'; if (!form.feesGroupId) e.feesGroupId = 'Fees Group required'; if (!form.feesTypeId) e.feesTypeId = 'Fees Type required'; if (form.amount === '' || Number(form.amount) <= 0) e.amount = 'Payment amount required'; if (!form.paymentDate) e.paymentDate = 'Payment Date required'; if (!form.paymentTypeId) e.paymentTypeId = 'Payment Type required'; setErrors(e); return !Object.keys(e).length }
  const save = () => {
    if (!validate()) return
    const payload = { ...form, totalFees: Number(form.totalFees || 0), previousPaid: Number(form.previousPaid || 0), outstanding: Number(form.outstanding || 0), amount: Number(form.amount || 0) }
    if (modal.editing) { updateOfflinePayment(modal.editing.id, payload); toast.show('Payment updated') }
    else { addOfflinePayment(payload); toast.show('Offline payment recorded') }
    setModal({ open: false, editing: null })
  }
  const exportCsv = () => {
    if (!filtered.length) return toast.show('No payments to export', 'warning')
    downloadTableCsv('offline-payments.csv', [
      ['S.No', 'Receipt No', 'Admission No', 'Student Name', 'Class', 'Payment Date', 'Payment Type', 'Amount', 'Reference No', 'Status'],
      ...filtered.map((p, i) => [i + 1, p.receiptNo, p.admissionNo, p.studentName, `${p.class} ${p.section}`, p.paymentDate, ptName(p.paymentTypeId), p.amount, p.referenceNo || '', p.status]),
    ])
    toast.show('Offline payments CSV exported')
  }
  const printReceipt = (p) => {
    const w = window.open('', '_blank', 'width=720,height=700'); if (!w) return
    w.document.write(`<html><head><title>Receipt ${p.receiptNo}</title><style>body{font-family:Arial,sans-serif;padding:24px;color:#111}h2{margin:0 0 4px}.muted{color:#555;font-size:12px}table{width:100%;border-collapse:collapse;margin-top:16px}td{padding:8px;border-bottom:1px solid #eee;font-size:13px}.label{font-weight:700;color:#444;width:40%}</style></head><body><h2>JH School - Fee Receipt</h2><div class="muted">Receipt: ${p.receiptNo} | Date: ${fmtDate(p.paymentDate)}</div><table>
  <tr><td class="label">Admission No</td><td>${p.admissionNo}</td></tr><tr><td class="label">Student</td><td>${p.studentName} (${p.class} ${p.section})</td></tr><tr><td class="label">Parent</td><td>${p.parentName} / ${p.mobile}</td></tr>
  <tr><td class="label">Fees Group</td><td>${fgName(p.feesGroupId)}</td></tr><tr><td class="label">Payment Type</td><td>${ptName(p.paymentTypeId)}</td></tr><tr><td class="label">Amount Paid</td><td><b>${money(p.amount)}</b></td></tr><tr><td class="label">Reference</td><td>${p.referenceNo || '-'}</td></tr><tr><td class="label">Status</td><td>${p.status}</td></tr></table><p style="margin-top:24px;font-size:12px;color:#666">This is a computer-generated receipt.</p><script>window.onload=()=>window.print()<\/script></body></html>`)
    w.document.close()
  }

  return (
    <div className="space-y-4 max-w-7xl mx-auto">
      <ToastHost toasts={toast.toasts} remove={toast.remove} />
      <PageHeader title="Offline Payments" subtitle="Manage student offline payment records" onAdd={openAdd} addLabel="Add Offline Payment">
        <button type="button" onClick={exportCsv} className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50"><Download className="h-3.5 w-3.5" />Export CSV</button>
      </PageHeader>
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <SummaryCard label="Total Payments" value={filtered.length} tone="default" />
        <SummaryCard label="Total Amount Collected" value={money(totalAmount)} tone="green" />
        <SummaryCard label="Today's Collection" value={money(todayAmt)} tone="amber" />
        <SummaryCard label="Pending Verification" value={pendingVerify} tone="red" />
      </div>
      <Panel>
        <div className="border-b border-slate-100 p-4 space-y-3">
          <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-4 xl:grid-cols-5">
            <select className={selectClass} value={filters.branch} onChange={(e) => setF('branch', e.target.value)}><option value="All">All Branches</option>{branches.map((b) => <option key={b.id} value={b.id}>{b.shortName || b.name}</option>)}</select>
            <select className={selectClass} value={filters.academicYear} onChange={(e) => setF('academicYear', e.target.value)}><option value="All">All Academic Years</option>{academicYears.map((y) => <option key={y}>{y}</option>)}</select>
            <input type="date" className={inputClass} value={filters.from} onChange={(e) => setF('from', e.target.value)} />
            <input type="date" className={inputClass} value={filters.to} onChange={(e) => setF('to', e.target.value)} />
            <select className={selectClass} value={filters.class} onChange={(e) => setF('class', e.target.value)}><option value="All">All Classes</option>{classes.map((c) => <option key={c}>{c}</option>)}</select>
            <select className={selectClass} value={filters.section} onChange={(e) => setF('section', e.target.value)}><option value="All">All Sections</option>{sections.map((s) => <option key={s}>{s}</option>)}</select>
            <select className={selectClass} value={filters.paymentTypeId} onChange={(e) => setF('paymentTypeId', e.target.value)}><option value="All">All Payment Types</option>{paymentTypes.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}</select>
            <select className={selectClass} value={filters.feesGroupId} onChange={(e) => setF('feesGroupId', e.target.value)}><option value="All">All Fee Groups</option>{feesGroups.map((g) => <option key={g.id} value={g.id}>{g.name}</option>)}</select>
            <select className={selectClass} value={filters.feesTypeId} onChange={(e) => setF('feesTypeId', e.target.value)}><option value="All">All Fee Types</option>{feesTypes.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}</select>
            <select className={selectClass} value={filters.status} onChange={(e) => setF('status', e.target.value)}><option value="All">All Status</option><option>Verified</option><option>Pending Verification</option><option>Rejected</option></select>
            <SearchBox value={filters.search} onChange={(v) => setF('search', v)} placeholder="Search receipt, student..." className="xl:col-span-1" />
            <button type="button" onClick={reset} className="rounded-xl border border-slate-200 px-3 py-2 text-xs font-bold text-slate-600 hover:bg-slate-50">Reset Filters</button>
          </div>
        </div>
        <div className="overflow-x-auto"><table className="w-full text-left text-xs">
          <thead className="bg-slate-50 text-[10px] font-bold uppercase tracking-wider text-slate-500"><tr>
            <th className="px-4 py-3">S.No</th><th className="px-4 py-3">Receipt No</th><th className="px-4 py-3">Admission No</th><th className="px-4 py-3">Student Name</th><th className="px-4 py-3">Class</th><th className="px-4 py-3">Payment Date</th><th className="px-4 py-3">Payment Type</th><th className="px-4 py-3">Amount</th><th className="px-4 py-3">Reference No</th><th className="px-4 py-3">Status</th><th className="px-4 py-3 text-right">Actions</th>
          </tr></thead>
          <tbody className="divide-y divide-slate-100">{rows.length ? rows.map((p, i) => (
            <tr key={p.id} className="hover:bg-slate-50/70">
              <td className="px-4 py-3 text-slate-500">{(safePage - 1) * PAGE_SIZE + i + 1}</td>
              <td className="px-4 py-3 font-mono font-semibold text-slate-800">{p.receiptNo}</td>
              <td className="px-4 py-3">{p.admissionNo}</td>
              <td className="px-4 py-3 font-semibold text-slate-900">{p.studentName}</td>
              <td className="px-4 py-3">{p.class} {p.section}</td>
              <td className="px-4 py-3">{fmtDate(p.paymentDate)}</td>
              <td className="px-4 py-3">{ptName(p.paymentTypeId)}</td>
              <td className="px-4 py-3 font-semibold">{money(p.amount)}</td>
              <td className="px-4 py-3">{p.referenceNo || '—'}</td>
              <td className="px-4 py-3"><span className={`inline-flex rounded-full px-2 py-0.5 text-[10px] font-bold ${p.status === 'Verified' ? 'bg-success-bg text-success-dark border border-success/30' : p.status === 'Rejected' ? 'bg-error-bg text-error border border-error/30' : 'bg-warning-bg text-warning-dark border border-warning/30'}`}>{p.status}</span></td>
              <td className="px-4 py-3"><div className="flex justify-end gap-1">
                <button type="button" onClick={() => setView(p)} title="View" className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 hover:text-blue-700"><Eye className="h-4 w-4" /></button>
                <button type="button" onClick={() => openEdit(p)} title="Edit" className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 hover:text-emerald-700"><Pencil className="h-4 w-4" /></button>
                <button type="button" onClick={() => printReceipt(p)} title="Print Receipt" className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 hover:text-indigo-700"><Printer className="h-4 w-4" /></button>
                <button type="button" onClick={() => setConfirm(p)} title="Delete" className="rounded-lg p-1.5 text-slate-500 hover:bg-rose-50 hover:text-rose-700"><Trash2 className="h-4 w-4" /></button>
              </div></td>
            </tr>
          )) : <tr><td colSpan={11} className="p-8"><EmptyState title="No payments found" description="Adjust filters or add an offline payment." /></td></tr>}</tbody>
        </table></div>
        <Paginator page={safePage} setPage={setPage} total={filtered.length} pageSize={PAGE_SIZE} label="payments" />
      </Panel>

      <Modal open={modal.open} onClose={() => setModal({ open: false, editing: null })} title={modal.editing ? 'Edit Offline Payment' : 'Add Offline Payment'} width="max-w-4xl"
        footer={<><button type="button" onClick={() => setModal({ open: false, editing: null })} className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-bold text-slate-600 hover:bg-slate-50">Cancel</button><button type="button" onClick={save} className="rounded-xl bg-emerald-800 px-4 py-2 text-xs font-bold text-white hover:bg-emerald-700">Save Payment</button></>}>
        <div className="space-y-5">
          <div>
            <h3 className="text-xs font-extrabold uppercase tracking-wider text-slate-500 mb-2">Student Information</h3>
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              <Field label="Admission Number" required error={errors.admissionNo}><select className={selectClass} value={form.admissionNo} onChange={(e) => pickStudent(e.target.value)}><option value="">Select student</option>{students.map((s) => <option key={s.admissionNo} value={s.admissionNo}>{s.admissionNo} - {s.name}</option>)}</select></Field>
              <Field label="Student Name"><input className={inputClass} value={form.studentName} readOnly /></Field>
              <Field label="Class"><input className={inputClass} value={form.class} readOnly /></Field>
              <Field label="Section"><input className={inputClass} value={form.section} readOnly /></Field>
              <Field label="Parent / Guardian Name"><input className={inputClass} value={form.parentName} readOnly /></Field>
              <Field label="Mobile Number"><input className={inputClass} value={form.mobile} readOnly /></Field>
            </div>
          </div>
          <div>
            <h3 className="text-xs font-extrabold uppercase tracking-wider text-slate-500 mb-2">Payment Information</h3>
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              <Field label="Fees Group" required error={errors.feesGroupId}><select className={selectClass} value={form.feesGroupId} onChange={(e) => pickFeesGroup(e.target.value)}><option value="">Select group</option>{feesGroups.map((g) => <option key={g.id} value={g.id}>{g.name}</option>)}</select></Field>
              <Field label="Fees Type" required error={errors.feesTypeId}><select className={selectClass} value={form.feesTypeId} onChange={(e) => setForm({ ...form, feesTypeId: e.target.value })}><option value="">Select type</option>{feesTypes.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}</select></Field>
              <Field label="Total Fees"><input type="number" className={inputClass} value={form.totalFees} onChange={(e) => setForm({ ...form, totalFees: e.target.value })} /></Field>
              <Field label="Previous Paid Amount"><input type="number" className={inputClass} value={form.previousPaid} onChange={(e) => setForm({ ...form, previousPaid: e.target.value })} /></Field>
              <Field label="Outstanding Amount"><input type="number" className={inputClass} value={form.outstanding} onChange={(e) => setForm({ ...form, outstanding: e.target.value })} /></Field>
              <Field label="Payment Amount" required error={errors.amount}><input type="number" className={inputClass} value={form.amount} onChange={(e) => setForm({ ...form, amount: e.target.value })} /></Field>
              <Field label="Payment Date" required error={errors.paymentDate}><input type="date" className={inputClass} value={form.paymentDate} onChange={(e) => setForm({ ...form, paymentDate: e.target.value })} /></Field>
              <Field label="Payment Type" required error={errors.paymentTypeId}><select className={selectClass} value={form.paymentTypeId} onChange={(e) => setForm({ ...form, paymentTypeId: e.target.value })}><option value="">Select type</option>{paymentTypes.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}</select></Field>
              <Field label="Transaction / Reference Number"><input className={inputClass} value={form.referenceNo} onChange={(e) => setForm({ ...form, referenceNo: e.target.value })} /></Field>
              <Field label="Cheque Number (optional)"><input className={inputClass} value={form.chequeNo} onChange={(e) => setForm({ ...form, chequeNo: e.target.value })} /></Field>
              <Field label="Bank Name (optional)"><input className={inputClass} value={form.bankName} onChange={(e) => setForm({ ...form, bankName: e.target.value })} /></Field>
              <Field label="Payment Status"><select className={selectClass} value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value })}><option>Pending Verification</option><option>Verified</option><option>Rejected</option></select></Field>
              <div className="lg:col-span-3"><Field label="Remarks"><textarea className={inputClass} rows={2} value={form.remarks} onChange={(e) => setForm({ ...form, remarks: e.target.value })} /></Field></div>
            </div>
          </div>
        </div>
      </Modal>

      <Modal open={!!view} onClose={() => setView(null)} title="Payment Details" width="max-w-2xl"
        footer={<><button type="button" onClick={() => setView(null)} className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-bold text-slate-600 hover:bg-slate-50">Close</button>{view && <button type="button" onClick={() => printReceipt(view)} className="inline-flex items-center gap-2 rounded-xl bg-emerald-800 px-4 py-2 text-xs font-bold text-white hover:bg-emerald-700"><Printer className="h-4 w-4" />Print Receipt</button>}</>}>
        {view && <div className="grid gap-x-6 gap-y-2 sm:grid-cols-2 text-xs text-slate-700">
          {[['Receipt Number', view.receiptNo], ['Admission Number', view.admissionNo], ['Student Name', view.studentName], ['Class', `${view.class} ${view.section}`], ['Parent', view.parentName], ['Mobile', view.mobile], ['Fees Group', fgName(view.feesGroupId)], ['Fees Type', ftName(view.feesTypeId)], ['Payment Date', fmtDate(view.paymentDate)], ['Payment Type', ptName(view.paymentTypeId)], ['Amount', money(view.amount)], ['Reference', view.referenceNo || '—'], ['Cheque No', view.chequeNo || '—'], ['Bank', view.bankName || '—'], ['Status', view.status], ['Remarks', view.remarks || '—']].map(([k, v]) => (
            <p key={k}><span className="font-bold text-slate-500">{k}:</span> {v}</p>
          ))}
        </div>}
      </Modal>
      <ConfirmDialog open={!!confirm} onClose={() => setConfirm(null)} onConfirm={() => { deleteOfflinePayment(confirm.id); setConfirm(null); toast.show('Payment deleted') }} title="Delete Payment" message={`Delete receipt ${confirm?.receiptNo}?`} />
    </div>
  )
}
