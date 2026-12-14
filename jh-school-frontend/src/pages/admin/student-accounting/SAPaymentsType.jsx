import { useMemo, useState } from 'react'
import { Pencil, Trash2, ToggleLeft, ToggleRight } from 'lucide-react'
import { PageHeader, Panel, Modal, ConfirmDialog, ToastHost, useToast, SearchBox, Field, Paginator, inputClass, selectClass, EmptyState } from '../academic/AcademicUI'
import { useSAStore, addPaymentType, updatePaymentType, deletePaymentType } from '../../../data/studentAccountingStore'

const PAGE_SIZE = 10
const blank = { name: '', description: '', status: 'Active' }

export function SAPaymentsType() {
  const { paymentTypes } = useSAStore()
  const toast = useToast()
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState('All')
  const [page, setPage] = useState(1)
  const [modal, setModal] = useState({ open: false, editing: null })
  const [form, setForm] = useState(blank)
  const [errors, setErrors] = useState({})
  const [confirm, setConfirm] = useState(null)

  const filtered = useMemo(() => paymentTypes.filter((p) => {
    const q = search.toLowerCase()
    const matchQ = !q || p.name.toLowerCase().includes(q) || (p.description || '').toLowerCase().includes(q)
    const matchS = statusFilter === 'All' || p.status === statusFilter
    return matchQ && matchS
  }), [paymentTypes, search, statusFilter])

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE))
  const safePage = Math.min(page, totalPages)
  const rows = filtered.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE)

  const openAdd = () => { setForm(blank); setErrors({}); setModal({ open: true, editing: null }) }
  const openEdit = (p) => { setForm({ name: p.name, description: p.description || '', status: p.status }); setErrors({}); setModal({ open: true, editing: p }) }
  const validate = () => { const e = {}; if (!form.name.trim()) e.name = 'Payment Type Name is required'; setErrors(e); return !Object.keys(e).length }
  const save = () => {
    if (!validate()) return
    if (modal.editing) { updatePaymentType(modal.editing.id, form); toast.show('Payment type updated') }
    else { addPaymentType(form); toast.show('Payment type added') }
    setModal({ open: false, editing: null })
  }

  return (
    <div className="space-y-4 max-w-6xl mx-auto">
      <ToastHost toasts={toast.toasts} remove={toast.remove} />
      <PageHeader title="Payments Type" subtitle="Manage offline payment methods" onAdd={openAdd} addLabel="Add Payment Type" />
      <Panel>
        <div className="flex flex-col gap-3 border-b border-slate-100 p-4 sm:flex-row sm:items-center sm:justify-between">
          <SearchBox value={search} onChange={(v)=>{setSearch(v); setPage(1)}} placeholder="Search payment type..." />
          <select className={selectClass} value={statusFilter} onChange={(e)=>{setStatusFilter(e.target.value); setPage(1)}}>
            <option value="All">All Status</option><option value="Active">Active</option><option value="Inactive">Inactive</option>
          </select>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 text-[10px] font-bold uppercase tracking-wider text-slate-500"><tr>
              <th className="px-4 py-3">S.No</th><th className="px-4 py-3">Payment Type Name</th><th className="px-4 py-3">Description</th><th className="px-4 py-3">Created Date</th><th className="px-4 py-3">Status</th><th className="px-4 py-3 text-right">Actions</th>
            </tr></thead>
            <tbody className="divide-y divide-slate-100">{rows.length ? rows.map((p,i)=>(
              <tr key={p.id} className="hover:bg-slate-50/70">
                <td className="px-4 py-3 text-slate-500">{(safePage-1)*PAGE_SIZE+i+1}</td>
                <td className="px-4 py-3 font-semibold text-slate-900">{p.name}</td>
                <td className="px-4 py-3 text-slate-600">{p.description || '—'}</td>
                <td className="px-4 py-3 text-slate-600">{p.createdDate || '—'}</td>
                <td className="px-4 py-3"><span className={`inline-flex rounded-full px-2 py-0.5 text-[10px] font-bold ${p.status==='Active'?'bg-success-bg text-success-dark border border-success/30':'bg-slate-100 text-slate-400 border border-slate-200'}`}>{p.status}</span></td>
                <td className="px-4 py-3"><div className="flex justify-end gap-1">
                  <button onClick={()=>openEdit(p)} className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 hover:text-emerald-700" title="Edit"><Pencil className="h-4 w-4"/></button>
                  <button onClick={()=>{updatePaymentType(p.id,{status:p.status==='Active'?'Inactive':'Active'}); toast.show('Status updated')}} className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 hover:text-amber-700" title="Toggle Status">{p.status==='Active'?<ToggleRight className="h-4 w-4"/>:<ToggleLeft className="h-4 w-4"/>}</button>
                  <button onClick={()=>setConfirm(p)} className="rounded-lg p-1.5 text-slate-500 hover:bg-rose-50 hover:text-rose-700" title="Delete"><Trash2 className="h-4 w-4"/></button>
                </div></td>
              </tr>
            )):<tr><td colSpan={6} className="p-8"><EmptyState title="No payment types" description="Add a payment type to get started." /></td></tr>}</tbody>
          </table>
        </div>
        <Paginator page={safePage} setPage={setPage} total={filtered.length} pageSize={PAGE_SIZE} label="payment types" />
      </Panel>

      <Modal open={modal.open} onClose={()=>setModal({open:false,editing:null})} title={modal.editing?'Edit Payment Type':'Add Payment Type'}
        footer={<><button onClick={()=>setModal({open:false,editing:null})} className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-bold text-slate-600 hover:bg-slate-50">Cancel</button><button onClick={save} className="rounded-xl bg-emerald-800 px-4 py-2 text-xs font-bold text-white hover:bg-emerald-700">Save</button></>}>
        <div className="space-y-4">
          <Field label="Payment Type Name" required error={errors.name}><input className={inputClass} value={form.name} onChange={(e)=>setForm({...form,name:e.target.value})} placeholder="e.g. Cash" /></Field>
          <Field label="Description"><textarea className={inputClass} rows={3} value={form.description} onChange={(e)=>setForm({...form,description:e.target.value})} /></Field>
          <Field label="Status"><select className={selectClass} value={form.status} onChange={(e)=>setForm({...form,status:e.target.value})}><option>Active</option><option>Inactive</option></select></Field>
        </div>
      </Modal>

      <ConfirmDialog open={!!confirm} onClose={()=>setConfirm(null)} onConfirm={()=>{deletePaymentType(confirm.id); setConfirm(null); toast.show('Payment type deleted')}} title="Delete Payment Type" message={`Delete "${confirm?.name}"? This action cannot be undone.`} />
    </div>
  )
}
