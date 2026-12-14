import { useMemo, useState } from 'react'
import { Download, Eye, Pencil, Trash2, ToggleLeft, ToggleRight, Wallet } from 'lucide-react'
import { PageHeader, Panel, Modal, ConfirmDialog, ToastHost, useToast, SearchBox, Field, Paginator, SummaryCard, inputClass, selectClass, EmptyState } from '../academic/AcademicUI'
import { useOAStore, addAccount, updateAccount, deleteAccount, accountBalance } from '../../../data/officeAccountingStore'
import { money } from '../../../data/officeAccountingData'
import { downloadTableCsv } from '../../../lib/tableExport'

const PAGE_SIZE = 10
const blank = { name: '', accountNumber: '', accountType: 'Cash', bankName: '', branchName: '', holderName: '', ifsc: '', openingBalance: '', description: '', status: 'Active' }

export function OAAccount() {
  const { accounts, transactions } = useOAStore()
  const toast = useToast()
  const [search, setSearch] = useState('')
  const [typeFilter, setTypeFilter] = useState('All')
  const [statusFilter, setStatusFilter] = useState('All')
  const [page, setPage] = useState(1)
  const [modal, setModal] = useState({ open: false, editing: null })
  const [view, setView] = useState(null)
  const [form, setForm] = useState(blank)
  const [errors, setErrors] = useState({})
  const [confirm, setConfirm] = useState(null)

  const withBal = useMemo(() => accounts.map((a) => ({ ...a, currentBalance: accountBalance(a.id) })), [accounts, transactions])
  const filtered = useMemo(() => withBal.filter((a) => {
    const q = search.toLowerCase()
    const mq = !q || a.name.toLowerCase().includes(q) || (a.accountNumber || '').toLowerCase().includes(q) || (a.bankName || '').toLowerCase().includes(q)
    const mt = typeFilter === 'All' || a.accountType === typeFilter
    const ms = statusFilter === 'All' || a.status === statusFilter
    return mq && mt && ms
  }), [withBal, search, typeFilter, statusFilter])

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE))
  const safePage = Math.min(page, totalPages)
  const rows = filtered.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE)

  const totalBalance = filtered.reduce((s, a) => s + a.currentBalance, 0)
  const activeCount = filtered.filter((a) => a.status === 'Active').length
  const inactiveCount = filtered.filter((a) => a.status === 'Inactive').length

  const openAdd = () => { setForm(blank); setErrors({}); setModal({ open: true, editing: null }) }
  const openEdit = (a) => { setForm({ name: a.name, accountNumber: a.accountNumber || '', accountType: a.accountType, bankName: a.bankName || '', branchName: a.branchName || '', holderName: a.holderName || '', ifsc: a.ifsc || '', openingBalance: String(a.openingBalance ?? ''), description: a.description || '', status: a.status }); setErrors({}); setModal({ open: true, editing: a }) }
  const validate = () => {
    const e = {}
    if (!form.name.trim()) e.name = 'Account Name is required'
    if (!form.accountNumber.trim()) e.accountNumber = 'Account Number is required'
    if (!form.holderName.trim()) e.holderName = 'Account Holder Name is required'
    if (form.openingBalance === '' || Number(form.openingBalance) < 0) e.openingBalance = 'Valid Opening Balance required'
    setErrors(e); return !Object.keys(e).length
  }
  const save = () => {
    if (!validate()) return
    const payload = { ...form, openingBalance: Number(form.openingBalance || 0) }
    if (modal.editing) { updateAccount(modal.editing.id, payload); toast.show('Account updated') }
    else { addAccount(payload); toast.show('Account added') }
    setModal({ open: false, editing: null })
  }
  const exportCsv = () => {
    if (!filtered.length) return toast.show('No accounts to export', 'warning')
    downloadTableCsv('office-accounts.csv', [
      ['S.No', 'Account Name', 'Account Number', 'Account Type', 'Bank Name', 'Holder Name', 'Opening Balance', 'Current Balance', 'Status'],
      ...filtered.map((a, i) => [i + 1, a.name, a.accountNumber, a.accountType, a.bankName || '', a.holderName, a.openingBalance, a.currentBalance, a.status]),
    ])
    toast.show('Accounts CSV exported')
  }

  return (
    <div className="space-y-4 max-w-7xl mx-auto">
      <ToastHost toasts={toast.toasts} remove={toast.remove} />
      <PageHeader title="Account" subtitle="Manage and view available school accounts" onAdd={openAdd} addLabel="Add Account">
        <button type="button" onClick={exportCsv} className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50"><Download className="h-3.5 w-3.5" />Export CSV</button>
      </PageHeader>
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <SummaryCard label="Total Accounts" value={filtered.length} icon={<Wallet className="h-4 w-4" />} />
        <SummaryCard label="Total Balance" value={money(totalBalance)} tone="green" />
        <SummaryCard label="Active Accounts" value={activeCount} tone="green" />
        <SummaryCard label="Inactive Accounts" value={inactiveCount} tone="amber" />
      </div>
      <Panel>
        <div className="flex flex-col gap-3 border-b border-slate-100 p-4 sm:flex-row sm:items-center sm:justify-between">
          <SearchBox value={search} onChange={(v) => { setSearch(v); setPage(1) }} placeholder="Search accounts..." />
          <div className="flex flex-wrap gap-2">
            <select className={selectClass} value={typeFilter} onChange={(e) => { setTypeFilter(e.target.value); setPage(1) }}><option value="All">All Types</option><option>Cash</option><option>Bank</option><option>Other</option></select>
            <select className={selectClass} value={statusFilter} onChange={(e) => { setStatusFilter(e.target.value); setPage(1) }}><option value="All">All Status</option><option>Active</option><option>Inactive</option></select>
          </div>
        </div>
        <div className="overflow-x-auto"><table className="w-full text-left text-xs">
          <thead className="bg-slate-50 text-[10px] font-bold uppercase tracking-wider text-slate-500"><tr>
            <th className="px-4 py-3">S.No</th><th className="px-4 py-3">Account Name</th><th className="px-4 py-3">Account Number</th><th className="px-4 py-3">Account Type</th><th className="px-4 py-3">Bank Name</th><th className="px-4 py-3">Opening Balance</th><th className="px-4 py-3">Current Balance</th><th className="px-4 py-3">Status</th><th className="px-4 py-3 text-right">Actions</th>
          </tr></thead>
          <tbody className="divide-y divide-slate-100">{rows.length ? rows.map((a, i) => (
            <tr key={a.id} className="hover:bg-slate-50/70">
              <td className="px-4 py-3 text-slate-500">{(safePage - 1) * PAGE_SIZE + i + 1}</td>
              <td className="px-4 py-3 font-semibold text-slate-900">{a.name}</td>
              <td className="px-4 py-3 font-mono text-slate-700">{a.accountNumber}</td>
              <td className="px-4 py-3">{a.accountType}</td>
              <td className="px-4 py-3">{a.bankName || '—'}</td>
              <td className="px-4 py-3">{money(a.openingBalance)}</td>
              <td className="px-4 py-3 font-semibold text-emerald-700">{money(a.currentBalance)}</td>
              <td className="px-4 py-3"><span className={`inline-flex rounded-full px-2 py-0.5 text-[10px] font-bold ${a.status === 'Active' ? 'bg-success-bg text-success-dark border border-success/30' : 'bg-slate-100 text-slate-400 border border-slate-200'}`}>{a.status}</span></td>
              <td className="px-4 py-3"><div className="flex justify-end gap-1">
                <button type="button" onClick={() => setView(a)} className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 hover:text-blue-700"><Eye className="h-4 w-4" /></button>
                <button type="button" onClick={() => openEdit(a)} className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 hover:text-emerald-700"><Pencil className="h-4 w-4" /></button>
                <button type="button" onClick={() => { updateAccount(a.id, { status: a.status === 'Active' ? 'Inactive' : 'Active' }); toast.show('Status updated') }} className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 hover:text-amber-700">{a.status === 'Active' ? <ToggleRight className="h-4 w-4" /> : <ToggleLeft className="h-4 w-4" />}</button>
                <button type="button" onClick={() => setConfirm(a)} className="rounded-lg p-1.5 text-slate-500 hover:bg-rose-50 hover:text-rose-700"><Trash2 className="h-4 w-4" /></button>
              </div></td>
            </tr>
          )) : <tr><td colSpan={9} className="p-8"><EmptyState title="No accounts" description="Add a school account to get started." /></td></tr>}</tbody>
        </table></div>
        <Paginator page={safePage} setPage={setPage} total={filtered.length} pageSize={PAGE_SIZE} label="accounts" />
      </Panel>

      <Modal open={modal.open} onClose={() => setModal({ open: false, editing: null })} title={modal.editing ? 'Edit Account' : 'Add Account'} width="max-w-2xl"
        footer={<><button type="button" onClick={() => setModal({ open: false, editing: null })} className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-bold text-slate-600 hover:bg-slate-50">Cancel</button><button type="button" onClick={save} className="rounded-xl bg-emerald-800 px-4 py-2 text-xs font-bold text-white hover:bg-emerald-700">Save</button></>}>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Account Name" required error={errors.name}><input className={inputClass} value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></Field>
          <Field label="Account Number" required error={errors.accountNumber}><input className={inputClass} value={form.accountNumber} onChange={(e) => setForm({ ...form, accountNumber: e.target.value })} /></Field>
          <Field label="Account Type"><select className={selectClass} value={form.accountType} onChange={(e) => setForm({ ...form, accountType: e.target.value })}><option>Cash</option><option>Bank</option><option>Other</option></select></Field>
          <Field label="Bank Name (optional)"><input className={inputClass} value={form.bankName} onChange={(e) => setForm({ ...form, bankName: e.target.value })} /></Field>
          <Field label="Branch Name (optional)"><input className={inputClass} value={form.branchName} onChange={(e) => setForm({ ...form, branchName: e.target.value })} /></Field>
          <Field label="Account Holder Name" required error={errors.holderName}><input className={inputClass} value={form.holderName} onChange={(e) => setForm({ ...form, holderName: e.target.value })} /></Field>
          <Field label="IFSC Code (optional)"><input className={inputClass} value={form.ifsc} onChange={(e) => setForm({ ...form, ifsc: e.target.value.toUpperCase() })} /></Field>
          <Field label="Opening Balance" required error={errors.openingBalance}><input type="number" className={inputClass} value={form.openingBalance} onChange={(e) => setForm({ ...form, openingBalance: e.target.value })} /></Field>
          <Field label="Status"><select className={selectClass} value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value })}><option>Active</option><option>Inactive</option></select></Field>
          <div className="sm:col-span-2"><Field label="Account Description"><textarea className={inputClass} rows={3} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} /></Field></div>
        </div>
      </Modal>
      <Modal open={!!view} onClose={() => setView(null)} title="Account Details" width="max-w-xl" footer={<button type="button" onClick={() => setView(null)} className="rounded-xl bg-slate-100 px-4 py-2 text-xs font-bold text-slate-700 hover:bg-slate-200">Close</button>}>
        {view && <div className="grid gap-x-6 gap-y-2 sm:grid-cols-2 text-xs text-slate-700">
          {[['Account Name', view.name], ['Account Number', view.accountNumber], ['Account Type', view.accountType], ['Bank Name', view.bankName || '—'], ['Branch Name', view.branchName || '—'], ['Holder Name', view.holderName], ['IFSC', view.ifsc || '—'], ['Opening Balance', money(view.openingBalance)], ['Current Balance', money(accountBalance(view.id))], ['Status', view.status], ['Description', view.description || '—']].map(([k, v]) => <p key={k}><span className="font-bold text-slate-500">{k}:</span> {v}</p>)}
        </div>}
      </Modal>
      <ConfirmDialog open={!!confirm} onClose={() => setConfirm(null)} onConfirm={() => { deleteAccount(confirm.id); setConfirm(null); toast.show('Account deleted') }} title="Delete Account" message={`Delete "${confirm?.name}"?`} />
    </div>
  )
}
