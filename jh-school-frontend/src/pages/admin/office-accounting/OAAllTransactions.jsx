import { useMemo, useState } from 'react'
import { Eye, Pencil, Trash2, Printer, Download } from 'lucide-react'
import { PageHeader, Panel, Modal, ConfirmDialog, ToastHost, useToast, SearchBox, Field, Paginator, SummaryCard, selectClass, inputClass, EmptyState } from '../academic/AcademicUI'
import { useOAStore, updateTransaction, deleteTransaction, getTransactionsWithBalance } from '../../../data/officeAccountingStore'
import { money, fmtDate } from '../../../data/officeAccountingData'
import { downloadTableCsv } from '../../../lib/tableExport'

const PAGE_SIZE = 10

export function OAAllTransactions() {
  const { transactions, accounts, voucherHeads, branches } = useOAStore()
  const toast = useToast()
  const [filters, setFilters] = useState({ branchId: 'All', accountId: 'All', type: 'All', voucherHeadId: 'All', paymentMethod: 'All', from: '', to: '', search: '' })
  const [page, setPage] = useState(1)
  const [view, setView] = useState(null)
  const [editing, setEditing] = useState(null)
  const [editErrors, setEditErrors] = useState({})
  const [confirm, setConfirm] = useState(null)

  const accName = (id) => accounts.find((a) => a.id === id)?.name || '—'
  const vhName = (id) => voucherHeads.find((v) => v.id === id)?.name || '—'
  const branchName = (id) => branches.find((b) => String(b.id) === String(id))?.shortName || branches.find((b) => String(b.id) === String(id))?.name || 'Main Campus'
  const setF = (k, v) => { setFilters((f) => ({ ...f, [k]: v })); setPage(1) }
  const reset = () => { setFilters({ branchId: 'All', accountId: 'All', type: 'All', voucherHeadId: 'All', paymentMethod: 'All', from: '', to: '', search: '' }); setPage(1) }

  const filteredBase = useMemo(() => transactions.filter((t) => {
    if (filters.branchId !== 'All' && String(t.branchId || '1') !== String(filters.branchId)) return false
    if (filters.accountId !== 'All' && t.accountId !== filters.accountId) return false
    if (filters.type !== 'All' && t.type !== filters.type) return false
    if (filters.voucherHeadId !== 'All' && t.voucherHeadId !== filters.voucherHeadId) return false
    if (filters.paymentMethod !== 'All' && t.paymentMethod !== filters.paymentMethod) return false
    if (filters.from && t.date < filters.from) return false
    if (filters.to && t.date > filters.to) return false
    const q = filters.search.toLowerCase()
    if (q) { const hay = `${t.voucherNo} ${t.description || ''}`.toLowerCase(); if (!hay.includes(q)) return false }
    return true
  }).sort((a, b) => (b.date || '').localeCompare(a.date || '') || b.id.localeCompare(a.id)), [transactions, filters])

  const withBalance = useMemo(() => getTransactionsWithBalance(filteredBase), [filteredBase, transactions, accounts])

  const totalPages = Math.max(1, Math.ceil(withBalance.length / PAGE_SIZE))
  const safePage = Math.min(page, totalPages)
  const rows = withBalance.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE)

  const totalDeposits = filteredBase.filter((t) => t.type === 'Deposit').reduce((s, t) => s + Number(t.amount || 0), 0)
  const totalExpenses = filteredBase.filter((t) => t.type === 'Expense').reduce((s, t) => s + Number(t.amount || 0), 0)
  const netBalance = totalDeposits - totalExpenses

  const startEdit = (t) => {
    setEditErrors({})
    setEditing({ ...t, branchId: String(t.branchId || '1'), amount: String(t.amount ?? '') })
  }
  const saveEdit = () => {
    if (!editing) return
    const errs = {}
    if (!editing.date) errs.date = 'Date required'
    if (!editing.voucherHeadId) errs.voucherHeadId = 'Voucher Head required'
    if (!editing.accountId) errs.accountId = 'Account required'
    if (!editing.amount || Number(editing.amount) <= 0) errs.amount = 'Valid amount required'
    setEditErrors(errs)
    if (Object.keys(errs).length) return
    updateTransaction(editing.id, { ...editing, amount: Number(editing.amount) })
    toast.show(`${editing.voucherNo} updated`)
    setEditing(null)
  }

  const exportCsv = () => {
    if (!withBalance.length) return toast.show('No transactions to export', 'warning')
    downloadTableCsv('all-transactions.csv', [
      ['S.No', 'Voucher Number', 'Transaction Date', 'Transaction Type', 'Branch', 'Voucher Head', 'Account Name', 'Description', 'Payment Method', 'Deposit Amount', 'Expense Amount', 'Balance'],
      ...withBalance.map((t, i) => [i + 1, t.voucherNo, t.date, t.type, branchName(t.branchId), vhName(t.voucherHeadId), accName(t.accountId), t.description || '', t.paymentMethod, t.type === 'Deposit' ? t.amount : '', t.type === 'Expense' ? t.amount : '', t.balance]),
    ])
    toast.show('Transactions CSV exported')
  }
  const printVoucher = (t) => {
    const w = window.open('', '_blank', 'width=720,height=700'); if (!w) return
    w.document.write(`<html><head><title>Voucher ${t.voucherNo}</title><style>body{font-family:Arial,sans-serif;padding:24px;color:#111}h2{margin:0 0 4px}.muted{color:#555;font-size:12px}table{width:100%;border-collapse:collapse;margin-top:16px}td{padding:8px;border-bottom:1px solid #eee;font-size:13px}.label{font-weight:700;color:#444;width:40%}</style></head><body><h2>JH School - ${t.type} Voucher</h2><div class="muted">${t.voucherNo} | ${fmtDate(t.date)}</div><table>
    <tr><td class="label">Transaction Type</td><td>${t.type}</td></tr><tr><td class="label">Branch</td><td>${branchName(t.branchId)}</td></tr><tr><td class="label">Voucher Head</td><td>${vhName(t.voucherHeadId)}</td></tr><tr><td class="label">Account</td><td>${accName(t.accountId)}</td></tr><tr><td class="label">Amount</td><td><b>${money(t.amount)}</b></td></tr><tr><td class="label">Payment Method</td><td>${t.paymentMethod}</td></tr><tr><td class="label">Reference</td><td>${t.referenceNo || '-'}</td></tr><tr><td class="label">Description</td><td>${t.description || '-'}</td></tr></table><p style="margin-top:24px;font-size:12px;color:#666">Computer-generated voucher.</p><script>window.onload=()=>window.print()<\/script></body></html>`)
    w.document.close()
  }

  return (
    <div className="space-y-4 max-w-7xl mx-auto">
      <ToastHost toasts={toast.toasts} remove={toast.remove} />
      <PageHeader title="All Transactions" subtitle="Deposits and expenses transaction history" />
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <SummaryCard label="Total Deposits" value={money(totalDeposits)} tone="green" />
        <SummaryCard label="Total Expenses" value={money(totalExpenses)} tone="red" />
        <SummaryCard label="Net Balance" value={money(netBalance)} tone={netBalance >= 0 ? 'green' : 'red'} />
        <SummaryCard label="Total Transactions" value={filteredBase.length} />
      </div>
      <Panel>
        <div className="border-b border-slate-100 p-4 grid gap-2 sm:grid-cols-2 lg:grid-cols-4 xl:grid-cols-5">
          <select className={selectClass} value={filters.branchId} onChange={(e) => setF('branchId', e.target.value)}><option value="All">All Branches</option>{branches.map((b) => <option key={b.id} value={b.id}>{b.shortName || b.name}</option>)}</select>
          <select className={selectClass} value={filters.accountId} onChange={(e) => setF('accountId', e.target.value)}><option value="All">All Accounts</option>{accounts.map((a) => <option key={a.id} value={a.id}>{a.name}</option>)}</select>
          <select className={selectClass} value={filters.type} onChange={(e) => setF('type', e.target.value)}><option value="All">All Types</option><option value="Deposit">Deposit</option><option value="Expense">Expense</option></select>
          <select className={selectClass} value={filters.voucherHeadId} onChange={(e) => setF('voucherHeadId', e.target.value)}><option value="All">All Voucher Heads</option>{voucherHeads.map((v) => <option key={v.id} value={v.id}>{v.name}</option>)}</select>
          <select className={selectClass} value={filters.paymentMethod} onChange={(e) => setF('paymentMethod', e.target.value)}><option value="All">All Payment Methods</option><option>Cash</option><option>Cheque</option><option>Bank Transfer</option><option>UPI</option><option>Other</option></select>
          <input type="date" className={inputClass} value={filters.from} onChange={(e) => setF('from', e.target.value)} />
          <input type="date" className={inputClass} value={filters.to} onChange={(e) => setF('to', e.target.value)} />
          <SearchBox value={filters.search} onChange={(v) => setF('search', v)} placeholder="Search voucher no or description..." className="lg:col-span-2" />
          <button type="button" onClick={reset} className="rounded-xl border border-slate-200 px-3 py-2 text-xs font-bold text-slate-600 hover:bg-slate-50">Reset Filters</button>
          <button type="button" onClick={exportCsv} className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 px-3 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50"><Download className="h-4 w-4" />Export CSV</button>
        </div>
        <div className="overflow-x-auto"><table className="w-full text-left text-xs">
          <thead className="bg-slate-50 text-[10px] font-bold uppercase tracking-wider text-slate-500"><tr>
            <th className="px-4 py-3">S.No</th><th className="px-4 py-3">Voucher Number</th><th className="px-4 py-3">Transaction Date</th><th className="px-4 py-3">Transaction Type</th><th className="px-4 py-3">Voucher Head</th><th className="px-4 py-3">Account Name</th><th className="px-4 py-3">Description</th><th className="px-4 py-3">Payment Method</th><th className="px-4 py-3">Deposit Amount</th><th className="px-4 py-3">Expense Amount</th><th className="px-4 py-3">Balance</th><th className="px-4 py-3 text-right">Actions</th>
          </tr></thead>
          <tbody className="divide-y divide-slate-100">{rows.length ? rows.map((t, i) => (
            <tr key={t.id} className="hover:bg-slate-50/70">
              <td className="px-4 py-3 text-slate-500">{(safePage - 1) * PAGE_SIZE + i + 1}</td>
              <td className="px-4 py-3 font-mono font-semibold">{t.voucherNo}</td>
              <td className="px-4 py-3">{fmtDate(t.date)}</td>
              <td className="px-4 py-3"><span className={`inline-flex rounded-full px-2 py-0.5 text-[10px] font-bold ${t.type === 'Deposit' ? 'bg-success-bg text-success-dark border border-success/30' : 'bg-error-bg text-error border border-error/30'}`}>{t.type}</span></td>
              <td className="px-4 py-3">{vhName(t.voucherHeadId)}</td>
              <td className="px-4 py-3">{accName(t.accountId)}</td>
              <td className="px-4 py-3 text-slate-600 max-w-[180px] truncate">{t.description || '—'}</td>
              <td className="px-4 py-3">{t.paymentMethod}</td>
              <td className="px-4 py-3 font-semibold text-emerald-700">{t.type === 'Deposit' ? money(t.amount) : '—'}</td>
              <td className="px-4 py-3 font-semibold text-rose-700">{t.type === 'Expense' ? money(t.amount) : '—'}</td>
              <td className="px-4 py-3 font-semibold">{money(t.balance)}</td>
              <td className="px-4 py-3"><div className="flex justify-end gap-1">
                <button type="button" onClick={() => setView(t)} title="View" className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 hover:text-blue-700"><Eye className="h-4 w-4" /></button>
                <button type="button" onClick={() => startEdit(t)} title="Edit" className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 hover:text-emerald-700"><Pencil className="h-4 w-4" /></button>
                <button type="button" onClick={() => printVoucher(t)} title="Print" className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 hover:text-indigo-700"><Printer className="h-4 w-4" /></button>
                <button type="button" onClick={() => setConfirm(t)} title="Delete" className="rounded-lg p-1.5 text-slate-500 hover:bg-rose-50 hover:text-rose-700"><Trash2 className="h-4 w-4" /></button>
              </div></td>
            </tr>
          )) : <tr><td colSpan={12} className="p-8"><EmptyState title="No transactions" description="No deposits or expenses match the filters." /></td></tr>}</tbody>
        </table></div>
        <Paginator page={safePage} setPage={setPage} total={withBalance.length} pageSize={PAGE_SIZE} label="transactions" />
      </Panel>

      <Modal open={!!editing} onClose={() => setEditing(null)} title={`Edit ${editing?.voucherNo || 'Transaction'}`} width="max-w-2xl"
        footer={<><button type="button" onClick={() => setEditing(null)} className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-bold text-slate-600 hover:bg-slate-50">Cancel</button><button type="button" onClick={saveEdit} className="rounded-xl bg-emerald-800 px-4 py-2 text-xs font-bold text-white hover:bg-emerald-700">Save Changes</button></>}>
        {editing && (
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="Transaction Date" required error={editErrors.date}><input type="date" className={inputClass} value={editing.date} onChange={(e) => setEditing({ ...editing, date: e.target.value })} /></Field>
            <Field label="Branch"><select className={selectClass} value={editing.branchId} onChange={(e) => setEditing({ ...editing, branchId: e.target.value })}>{branches.map((b) => <option key={b.id} value={b.id}>{b.shortName || b.name}</option>)}</select></Field>
            <Field label="Voucher Head" required error={editErrors.voucherHeadId}><select className={selectClass} value={editing.voucherHeadId} onChange={(e) => setEditing({ ...editing, voucherHeadId: e.target.value })}>{voucherHeads.filter((v) => v.status === 'Active' || v.id === editing.voucherHeadId).map((v) => <option key={v.id} value={v.id}>{v.name}</option>)}</select></Field>
            <Field label="Account" required error={editErrors.accountId}><select className={selectClass} value={editing.accountId} onChange={(e) => setEditing({ ...editing, accountId: e.target.value })}>{accounts.map((a) => <option key={a.id} value={a.id}>{a.name}</option>)}</select></Field>
            <Field label="Amount" required error={editErrors.amount}><input type="number" className={inputClass} value={editing.amount} onChange={(e) => setEditing({ ...editing, amount: e.target.value })} /></Field>
            <Field label="Payment Method"><select className={selectClass} value={editing.paymentMethod} onChange={(e) => setEditing({ ...editing, paymentMethod: e.target.value })}><option>Cash</option><option>Cheque</option><option>Bank Transfer</option><option>UPI</option><option>Other</option></select></Field>
            <Field label="Reference No"><input className={inputClass} value={editing.referenceNo || ''} onChange={(e) => setEditing({ ...editing, referenceNo: e.target.value })} /></Field>
            <div className="sm:col-span-2"><Field label="Description"><textarea className={inputClass} rows={2} value={editing.description || ''} onChange={(e) => setEditing({ ...editing, description: e.target.value })} /></Field></div>
          </div>
        )}
      </Modal>

      <Modal open={!!view} onClose={() => setView(null)} title="Transaction Details" width="max-w-xl" footer={<><button type="button" onClick={() => setView(null)} className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-bold text-slate-600 hover:bg-slate-50">Close</button>{view && <button type="button" onClick={() => printVoucher(view)} className="rounded-xl bg-emerald-800 px-4 py-2 text-xs font-bold text-white hover:bg-emerald-700">Print Voucher</button>}</>}>
        {view && <div className="space-y-2 text-xs text-slate-700">
          {[['Voucher Number', view.voucherNo], ['Transaction Type', view.type], ['Branch', branchName(view.branchId)], ['Transaction Date', fmtDate(view.date)], ['Account', accName(view.accountId)], ['Voucher Head', vhName(view.voucherHeadId)], ['Payment Method', view.paymentMethod], ['Amount', money(view.amount)], ['Reference Number', view.referenceNo || '—'], ['Description', view.description || '—']].map(([k, v]) => <p key={k}><span className="font-bold text-slate-500">{k}:</span> {v}</p>)}
          {view.attachmentUrl && <div className="mt-2"><p className="font-bold text-slate-500 mb-1">Attachment:</p>{view.attachmentName?.toLowerCase().endsWith('.pdf') ? <p>{view.attachmentName}</p> : <img src={view.attachmentUrl} alt="attachment" className="max-h-40 rounded-lg border border-slate-200" />}</div>}
        </div>}
      </Modal>
      <ConfirmDialog open={!!confirm} onClose={() => setConfirm(null)} onConfirm={() => { deleteTransaction(confirm.id); setConfirm(null); toast.show('Transaction deleted') }} title="Delete Transaction" message={`Delete voucher ${confirm?.voucherNo}?`} />
    </div>
  )
}
