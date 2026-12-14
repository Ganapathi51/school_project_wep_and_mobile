import { useMemo, useState } from 'react'
import { Download, Eye, Pencil, Trash2, ToggleLeft, ToggleRight } from 'lucide-react'
import { PageHeader, Panel, Modal, ConfirmDialog, ToastHost, useToast, SearchBox, Field, Paginator, inputClass, selectClass, EmptyState } from '../academic/AcademicUI'
import { useOAStore, addVoucherHead, updateVoucherHead, deleteVoucherHead } from '../../../data/officeAccountingStore'
import { downloadTableCsv } from '../../../lib/tableExport'

const PAGE_SIZE = 10
const blank = { name: '', code: '', voucherType: 'Income', description: '', status: 'Active' }

export function OAVoucherHead() {
  const { voucherHeads } = useOAStore()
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

  const filtered = useMemo(() => voucherHeads.filter((v) => {
    const q = search.toLowerCase()
    const mq = !q || v.name.toLowerCase().includes(q) || (v.code || '').toLowerCase().includes(q)
    const mt = typeFilter === 'All' || v.voucherType === typeFilter
    const ms = statusFilter === 'All' || v.status === statusFilter
    return mq && mt && ms
  }), [voucherHeads, search, typeFilter, statusFilter])

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE))
  const safePage = Math.min(page, totalPages)
  const rows = filtered.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE)

  const openAdd = () => { setForm(blank); setErrors({}); setModal({ open: true, editing: null }) }
  const openEdit = (v) => { setForm({ name: v.name, code: v.code || '', voucherType: v.voucherType, description: v.description || '', status: v.status }); setErrors({}); setModal({ open: true, editing: v }) }
  const validate = () => { const e = {}; if (!form.name.trim()) e.name = 'Voucher Head Name is required'; if (!form.code.trim()) e.code = 'Voucher Head Code is required'; setErrors(e); return !Object.keys(e).length }
  const save = () => {
    if (!validate()) return
    if (modal.editing) { updateVoucherHead(modal.editing.id, form); toast.show('Voucher head updated') }
    else { addVoucherHead(form); toast.show('Voucher head added') }
    setModal({ open: false, editing: null })
  }
  const exportCsv = () => {
    if (!filtered.length) return toast.show('No voucher heads to export', 'warning')
    downloadTableCsv('voucher-heads.csv', [
      ['S.No', 'Voucher Head Name', 'Code', 'Type', 'Description', 'Created Date', 'Status'],
      ...filtered.map((v, i) => [i + 1, v.name, v.code, v.voucherType, v.description || '', v.createdDate || '', v.status]),
    ])
    toast.show('Voucher heads CSV exported')
  }

  return (
    <div className="space-y-4 max-w-6xl mx-auto">
      <ToastHost toasts={toast.toasts} remove={toast.remove} />
      <PageHeader title="Voucher Head" subtitle="Manage categories for deposits and expenses" onAdd={openAdd} addLabel="Add Voucher Head">
        <button type="button" onClick={exportCsv} className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50"><Download className="h-3.5 w-3.5" />Export CSV</button>
      </PageHeader>
      <Panel>
        <div className="flex flex-col gap-3 border-b border-slate-100 p-4 sm:flex-row sm:items-center sm:justify-between">
          <SearchBox value={search} onChange={(v) => { setSearch(v); setPage(1) }} placeholder="Search voucher head, code..." />
          <div className="flex flex-wrap gap-2">
            <select className={selectClass} value={typeFilter} onChange={(e) => { setTypeFilter(e.target.value); setPage(1) }}><option value="All">All Types</option><option>Income</option><option>Expense</option><option>Both</option></select>
            <select className={selectClass} value={statusFilter} onChange={(e) => { setStatusFilter(e.target.value); setPage(1) }}><option value="All">All Status</option><option>Active</option><option>Inactive</option></select>
          </div>
        </div>
        <div className="overflow-x-auto"><table className="w-full text-left text-xs">
          <thead className="bg-slate-50 text-[10px] font-bold uppercase tracking-wider text-slate-500"><tr>
            <th className="px-4 py-3">S.No</th><th className="px-4 py-3">Voucher Head Name</th><th className="px-4 py-3">Voucher Code</th><th className="px-4 py-3">Voucher Type</th><th className="px-4 py-3">Description</th><th className="px-4 py-3">Created Date</th><th className="px-4 py-3">Status</th><th className="px-4 py-3 text-right">Actions</th>
          </tr></thead>
          <tbody className="divide-y divide-slate-100">{rows.length ? rows.map((v, i) => (
            <tr key={v.id} className="hover:bg-slate-50/70">
              <td className="px-4 py-3 text-slate-500">{(safePage - 1) * PAGE_SIZE + i + 1}</td>
              <td className="px-4 py-3 font-semibold text-slate-900">{v.name}</td>
              <td className="px-4 py-3 font-mono text-slate-700">{v.code}</td>
              <td className="px-4 py-3"><span className={`inline-flex rounded-full px-2 py-0.5 text-[10px] font-bold ${v.voucherType === 'Income' ? 'bg-success-bg text-success-dark border border-success/30' : v.voucherType === 'Expense' ? 'bg-error-bg text-error border border-error/30' : 'bg-blue-50 text-blue-700 border border-blue-200'}`}>{v.voucherType}</span></td>
              <td className="px-4 py-3 text-slate-600">{v.description || '—'}</td>
              <td className="px-4 py-3 text-slate-600">{v.createdDate || '—'}</td>
              <td className="px-4 py-3"><span className={`inline-flex rounded-full px-2 py-0.5 text-[10px] font-bold ${v.status === 'Active' ? 'bg-success-bg text-success-dark border border-success/30' : 'bg-slate-100 text-slate-400 border border-slate-200'}`}>{v.status}</span></td>
              <td className="px-4 py-3"><div className="flex justify-end gap-1">
                <button type="button" onClick={() => setView(v)} className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 hover:text-blue-700"><Eye className="h-4 w-4" /></button>
                <button type="button" onClick={() => openEdit(v)} className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 hover:text-emerald-700"><Pencil className="h-4 w-4" /></button>
                <button type="button" onClick={() => { updateVoucherHead(v.id, { status: v.status === 'Active' ? 'Inactive' : 'Active' }); toast.show('Status updated') }} className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 hover:text-amber-700">{v.status === 'Active' ? <ToggleRight className="h-4 w-4" /> : <ToggleLeft className="h-4 w-4" />}</button>
                <button type="button" onClick={() => setConfirm(v)} className="rounded-lg p-1.5 text-slate-500 hover:bg-rose-50 hover:text-rose-700"><Trash2 className="h-4 w-4" /></button>
              </div></td>
            </tr>
          )) : <tr><td colSpan={8} className="p-8"><EmptyState title="No voucher heads" description="Add voucher heads to classify transactions." /></td></tr>}</tbody>
        </table></div>
        <Paginator page={safePage} setPage={setPage} total={filtered.length} pageSize={PAGE_SIZE} label="voucher heads" />
      </Panel>

      <Modal open={modal.open} onClose={() => setModal({ open: false, editing: null })} title={modal.editing ? 'Edit Voucher Head' : 'Add Voucher Head'} width="max-w-xl"
        footer={<><button type="button" onClick={() => setModal({ open: false, editing: null })} className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-bold text-slate-600 hover:bg-slate-50">Cancel</button><button type="button" onClick={save} className="rounded-xl bg-emerald-800 px-4 py-2 text-xs font-bold text-white hover:bg-emerald-700">Save</button></>}>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Voucher Head Name" required error={errors.name}><input className={inputClass} value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></Field>
          <Field label="Voucher Head Code" required error={errors.code}><input className={inputClass} value={form.code} onChange={(e) => setForm({ ...form, code: e.target.value.toUpperCase() })} /></Field>
          <Field label="Voucher Type"><select className={selectClass} value={form.voucherType} onChange={(e) => setForm({ ...form, voucherType: e.target.value })}><option>Income</option><option>Expense</option><option>Both</option></select></Field>
          <Field label="Status"><select className={selectClass} value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value })}><option>Active</option><option>Inactive</option></select></Field>
          <div className="sm:col-span-2"><Field label="Description"><textarea className={inputClass} rows={3} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} /></Field></div>
        </div>
      </Modal>
      <Modal open={!!view} onClose={() => setView(null)} title="Voucher Head Details" width="max-w-lg" footer={<button type="button" onClick={() => setView(null)} className="rounded-xl bg-slate-100 px-4 py-2 text-xs font-bold text-slate-700 hover:bg-slate-200">Close</button>}>
        {view && <div className="space-y-2 text-xs text-slate-700">{[['Name', view.name], ['Code', view.code], ['Type', view.voucherType], ['Status', view.status], ['Created Date', view.createdDate], ['Description', view.description || '—']].map(([k, v]) => <p key={k}><span className="font-bold text-slate-500">{k}:</span> {v}</p>)}</div>}
      </Modal>
      <ConfirmDialog open={!!confirm} onClose={() => setConfirm(null)} onConfirm={() => { deleteVoucherHead(confirm.id); setConfirm(null); toast.show('Voucher head deleted') }} title="Delete Voucher Head" message={`Delete "${confirm?.name}"?`} />
    </div>
  )
}
