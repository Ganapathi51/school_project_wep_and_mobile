import { useEffect, useMemo, useState } from 'react'
import { Eye, Pencil, Trash2, Printer } from 'lucide-react'
import { PageHeader, Panel, Modal, ConfirmDialog, ToastHost, useToast, Field, inputClass, selectClass, EmptyState } from '../academic/AcademicUI'
import { useOAStore, addTransaction, updateTransaction, deleteTransaction, nextVoucherNo, accountBalance, readAttachmentDataUrl } from '../../../data/officeAccountingStore'
import { money, fmtDate, todayISO } from '../../../data/officeAccountingData'

function makeForm(voucherNo, defaultBranch = '1') {
  return { date: todayISO(), voucherNo, branchId: defaultBranch, voucherHeadId: '', accountId: '', amount: '', paymentMethod: 'Cash', referenceNo: '', chequeNo: '', bankName: '', description: '', remarks: '', attachmentName: '', attachmentUrl: '', notes: '' }
}

export function OANewExpense() {
  const { accounts, voucherHeads, transactions, branches } = useOAStore()
  const toast = useToast()
  const [form, setForm] = useState(() => makeForm(nextVoucherNo('Expense')))
  const [errors, setErrors] = useState({})
  const [editingId, setEditingId] = useState(null)
  const [view, setView] = useState(null)
  const [confirm, setConfirm] = useState(null)

  useEffect(() => {
    if (!editingId && !form.accountId && !form.amount) {
      const next = nextVoucherNo('Expense')
      setForm((prev) => (prev.voucherNo === next ? prev : { ...prev, voucherNo: next }))
    }
  }, [editingId, form.accountId, form.amount, transactions.length])

  const expenseHeads = voucherHeads.filter((v) => (v.voucherType === 'Expense' || v.voucherType === 'Both') && v.status === 'Active')
  const activeAccounts = accounts.filter((a) => a.status === 'Active')
  const accName = (id) => accounts.find((a) => a.id === id)?.name || '—'
  const vhName = (id) => voucherHeads.find((v) => v.id === id)?.name || '—'
  const currentBal = form.accountId ? accountBalance(form.accountId) : 0
  const expenseAmt = Number(form.amount || 0)
  const remainingBal = currentBal - expenseAmt

  const recent = useMemo(() => transactions.filter((t) => t.type === 'Expense').sort((a, b) => (b.date || '').localeCompare(a.date || '')).slice(0, 10), [transactions])

  const reset = () => { setForm(makeForm(nextVoucherNo('Expense'), branches[0]?.id || '1')); setErrors({}); setEditingId(null) }
  const onFile = async (e) => {
    const f = e.target.files?.[0]; if (!f) return
    try {
      const att = await readAttachmentDataUrl(f)
      setForm((fm) => ({ ...fm, ...att }))
    } catch (error) {
      toast.show(error.message || 'Unable to attach file.', 'error')
    }
  }
  const validate = () => {
    const e = {}
    if (!form.date) e.date = 'Expense Date is required'
    if (!form.voucherHeadId) e.voucherHeadId = 'Voucher Head is required'
    if (!form.accountId) e.accountId = 'Account is required'
    if (!form.amount || Number(form.amount) <= 0) e.amount = 'Valid amount is required'
    if (!form.description.trim()) e.description = 'Expense Description is required'
    setErrors(e); return !Object.keys(e).length
  }
  const buildPayload = () => ({ type: 'Expense', voucherNo: form.voucherNo, branchId: form.branchId || '1', date: form.date, voucherHeadId: form.voucherHeadId, accountId: form.accountId, amount: Number(form.amount), paymentMethod: form.paymentMethod, referenceNo: form.referenceNo, chequeNo: form.chequeNo, bankName: form.bankName, description: form.description, remarks: form.remarks, attachmentName: form.attachmentName, attachmentUrl: form.attachmentUrl, notes: form.notes })
  const save = (print = false) => {
    if (!validate()) return
    const payload = buildPayload()
    let saved
    if (editingId) { updateTransaction(editingId, payload); toast.show('Expense updated'); saved = { ...payload, id: editingId } }
    else { saved = addTransaction(payload); toast.show('Expense saved') }
    if (print) printVoucher(saved)
    reset()
  }
  const startEdit = (t) => { setEditingId(t.id); setForm({ date: t.date, voucherNo: t.voucherNo, branchId: String(t.branchId || '1'), voucherHeadId: t.voucherHeadId, accountId: t.accountId, amount: String(t.amount), paymentMethod: t.paymentMethod, referenceNo: t.referenceNo || '', chequeNo: t.chequeNo || '', bankName: t.bankName || '', description: t.description || '', remarks: t.remarks || '', attachmentName: t.attachmentName || '', attachmentUrl: t.attachmentUrl || '', notes: t.notes || '' }); window.scrollTo({ top: 0, behavior: 'smooth' }) }
  const printVoucher = (t) => {
    const w = window.open('', '_blank', 'width=720,height=700'); if (!w) return
    w.document.write(`<html><head><title>Expense Voucher ${t.voucherNo}</title><style>body{font-family:Arial,sans-serif;padding:24px;color:#111}h2{margin:0 0 4px}.muted{color:#555;font-size:12px}table{width:100%;border-collapse:collapse;margin-top:16px}td{padding:8px;border-bottom:1px solid #eee;font-size:13px}.label{font-weight:700;color:#444;width:40%}</style></head><body><h2>JH School - Expense Voucher</h2><div class="muted">${t.voucherNo} | ${fmtDate(t.date)}</div><table>
    <tr><td class="label">Transaction Type</td><td>Expense</td></tr><tr><td class="label">Voucher Head</td><td>${vhName(t.voucherHeadId)}</td></tr><tr><td class="label">Paid From Account</td><td>${accName(t.accountId)}</td></tr><tr><td class="label">Amount</td><td><b>${money(t.amount)}</b></td></tr><tr><td class="label">Payment Method</td><td>${t.paymentMethod}</td></tr><tr><td class="label">Reference No</td><td>${t.referenceNo || '-'}</td></tr><tr><td class="label">Description</td><td>${t.description || '-'}</td></tr><tr><td class="label">Remarks</td><td>${t.remarks || '-'}</td></tr></table><p style="margin-top:24px;font-size:12px;color:#666">Computer-generated voucher.</p><script>window.onload=()=>window.print()<\/script></body></html>`)
    w.document.close()
  }

  return (
    <div className="space-y-4 max-w-7xl mx-auto">
      <ToastHost toasts={toast.toasts} remove={toast.remove} />
      <PageHeader title="New Expense" subtitle="Record school expenses and payments made from accounts" />
      <Panel title={editingId ? 'Edit Expense' : 'Expense Form'}>
        <div className="p-4 space-y-5">
          <div>
            <h3 className="text-xs font-extrabold uppercase tracking-wider text-slate-500 mb-2">Expense Information</h3>
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              <Field label="Expense Date" required error={errors.date}><input type="date" className={inputClass} value={form.date} onChange={(e) => setForm({ ...form, date: e.target.value })} /></Field>
              <Field label="Voucher Number"><input className={inputClass} value={form.voucherNo} readOnly /></Field>
              <Field label="Branch"><select className={selectClass} value={form.branchId} onChange={(e) => setForm({ ...form, branchId: e.target.value })}>{branches.map((b) => <option key={b.id} value={b.id}>{b.shortName || b.name}</option>)}</select></Field>
              <Field label="Voucher Head" required error={errors.voucherHeadId}><select className={selectClass} value={form.voucherHeadId} onChange={(e) => setForm({ ...form, voucherHeadId: e.target.value })}><option value="">Select voucher head</option>{expenseHeads.map((v) => <option key={v.id} value={v.id}>{v.name}</option>)}</select></Field>
              <Field label="Paid From Account" required error={errors.accountId}><select className={selectClass} value={form.accountId} onChange={(e) => setForm({ ...form, accountId: e.target.value })}><option value="">Select account</option>{activeAccounts.map((a) => <option key={a.id} value={a.id}>{a.name}</option>)}</select></Field>
              <Field label="Amount" required error={errors.amount}><input type="number" className={inputClass} value={form.amount} onChange={(e) => setForm({ ...form, amount: e.target.value })} /></Field>
              <Field label="Payment Method"><select className={selectClass} value={form.paymentMethod} onChange={(e) => setForm({ ...form, paymentMethod: e.target.value })}><option>Cash</option><option>Cheque</option><option>Bank Transfer</option><option>UPI</option><option>Other</option></select></Field>
              <Field label="Reference / Transaction Number (optional)"><input className={inputClass} value={form.referenceNo} onChange={(e) => setForm({ ...form, referenceNo: e.target.value })} /></Field>
              <Field label="Cheque Number (optional)"><input className={inputClass} value={form.chequeNo} onChange={(e) => setForm({ ...form, chequeNo: e.target.value })} /></Field>
              <Field label="Bank Name (optional)"><input className={inputClass} value={form.bankName} onChange={(e) => setForm({ ...form, bankName: e.target.value })} /></Field>
              <div className="lg:col-span-3"><Field label="Expense Description" required error={errors.description}><textarea className={inputClass} rows={2} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} /></Field></div>
              <div className="lg:col-span-3"><Field label="Remarks"><textarea className={inputClass} rows={2} value={form.remarks} onChange={(e) => setForm({ ...form, remarks: e.target.value })} /></Field></div>
            </div>
          </div>
          <div>
            <h3 className="text-xs font-extrabold uppercase tracking-wider text-slate-500 mb-2">Additional Information</h3>
            <div className="grid gap-3 sm:grid-cols-2">
              <Field label="Attachment / Bill Upload"><input type="file" accept="image/*,.pdf" className={inputClass} onChange={onFile} />{form.attachmentUrl && <div className="mt-2">{form.attachmentName?.toLowerCase().endsWith('.pdf') ? <p className="text-[11px] text-slate-600">File: {form.attachmentName}</p> : <img src={form.attachmentUrl} alt="preview" className="h-20 rounded-lg border border-slate-200 object-cover" />}</div>}</Field>
              <Field label="Notes"><textarea className={inputClass} rows={3} value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} /></Field>
            </div>
          </div>
          <div className="rounded-xl border border-rose-200 bg-rose-50/50 p-4">
            <h3 className="text-xs font-extrabold uppercase tracking-wider text-rose-800 mb-2">Expense Summary</h3>
            <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-4 text-xs text-slate-700">
              <p><span className="font-bold text-slate-500">Selected Account:</span> {accName(form.accountId)}</p>
              <p><span className="font-bold text-slate-500">Current Balance:</span> {money(currentBal)}</p>
              <p><span className="font-bold text-slate-500">Expense Amount:</span> {money(expenseAmt)}</p>
              <p><span className="font-bold text-rose-700">Remaining Balance Preview:</span> {money(remainingBal)}</p>
            </div>
          </div>
          <div className="flex flex-wrap gap-2">
            <button type="button" onClick={() => save(false)} className="rounded-xl bg-emerald-800 px-4 py-2 text-xs font-bold text-white hover:bg-emerald-700">Save Expense</button>
            <button type="button" onClick={() => save(true)} className="rounded-xl bg-indigo-700 px-4 py-2 text-xs font-bold text-white hover:bg-indigo-600">Save and Print Voucher</button>
            <button type="button" onClick={reset} className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50">Reset</button>
            <button type="button" onClick={() => { reset(); toast.show('Cancelled') }} className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-bold text-slate-600 hover:bg-slate-50">Cancel</button>
          </div>
        </div>
      </Panel>

      <Panel title="Recent Expenses">
        <div className="overflow-x-auto"><table className="w-full text-left text-xs">
          <thead className="bg-slate-50 text-[10px] font-bold uppercase tracking-wider text-slate-500"><tr>
            <th className="px-4 py-3">S.No</th><th className="px-4 py-3">Voucher Number</th><th className="px-4 py-3">Expense Date</th><th className="px-4 py-3">Voucher Head</th><th className="px-4 py-3">Account Name</th><th className="px-4 py-3">Description</th><th className="px-4 py-3">Payment Method</th><th className="px-4 py-3">Amount</th><th className="px-4 py-3 text-right">Actions</th>
          </tr></thead>
          <tbody className="divide-y divide-slate-100">{recent.length ? recent.map((t, i) => (
            <tr key={t.id} className="hover:bg-slate-50/70">
              <td className="px-4 py-3 text-slate-500">{i + 1}</td>
              <td className="px-4 py-3 font-mono font-semibold">{t.voucherNo}</td>
              <td className="px-4 py-3">{fmtDate(t.date)}</td>
              <td className="px-4 py-3">{vhName(t.voucherHeadId)}</td>
              <td className="px-4 py-3">{accName(t.accountId)}</td>
              <td className="px-4 py-3 text-slate-600 max-w-[200px] truncate">{t.description || '—'}</td>
              <td className="px-4 py-3">{t.paymentMethod}</td>
              <td className="px-4 py-3 font-semibold text-rose-700">{money(t.amount)}</td>
              <td className="px-4 py-3"><div className="flex justify-end gap-1">
                <button type="button" onClick={() => setView(t)} className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 hover:text-blue-700"><Eye className="h-4 w-4" /></button>
                <button type="button" onClick={() => startEdit(t)} className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 hover:text-emerald-700"><Pencil className="h-4 w-4" /></button>
                <button type="button" onClick={() => printVoucher(t)} className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 hover:text-indigo-700"><Printer className="h-4 w-4" /></button>
                <button type="button" onClick={() => setConfirm(t)} className="rounded-lg p-1.5 text-slate-500 hover:bg-rose-50 hover:text-rose-700"><Trash2 className="h-4 w-4" /></button>
              </div></td>
            </tr>
          )) : <tr><td colSpan={9} className="p-8"><EmptyState title="No expenses yet" description="Save an expense to see it here." /></td></tr>}</tbody>
        </table></div>
      </Panel>

      <Modal open={!!view} onClose={() => setView(null)} title="Expense Details" width="max-w-xl" footer={<><button type="button" onClick={() => setView(null)} className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-bold text-slate-600 hover:bg-slate-50">Close</button>{view && <button type="button" onClick={() => printVoucher(view)} className="rounded-xl bg-emerald-800 px-4 py-2 text-xs font-bold text-white hover:bg-emerald-700">Print Voucher</button>}</>}>
        {view && <div className="space-y-2 text-xs text-slate-700">{[['Voucher', view.voucherNo], ['Date', fmtDate(view.date)], ['Voucher Head', vhName(view.voucherHeadId)], ['Account', accName(view.accountId)], ['Amount', money(view.amount)], ['Payment Method', view.paymentMethod], ['Reference', view.referenceNo || '—'], ['Cheque No', view.chequeNo || '—'], ['Bank', view.bankName || '—'], ['Description', view.description || '—'], ['Remarks', view.remarks || '—'], ['Notes', view.notes || '—']].map(([k, v]) => <p key={k}><span className="font-bold text-slate-500">{k}:</span> {v}</p>)}{view.attachmentUrl && <div className="mt-2"><p className="font-bold text-slate-500 mb-1">Attachment:</p>{view.attachmentName?.toLowerCase().endsWith('.pdf') ? <p>{view.attachmentName}</p> : <img src={view.attachmentUrl} alt="attachment" className="max-h-40 rounded-lg border border-slate-200" />}</div>}</div>}
      </Modal>
      <ConfirmDialog open={!!confirm} onClose={() => setConfirm(null)} onConfirm={() => { deleteTransaction(confirm.id); setConfirm(null); toast.show('Expense deleted') }} title="Delete Expense" message={`Delete voucher ${confirm?.voucherNo}?`} />
    </div>
  )
}
