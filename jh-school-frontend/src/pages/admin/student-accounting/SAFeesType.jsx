import { useMemo, useState } from 'react'
import { Pencil, Trash2, ToggleLeft, ToggleRight } from 'lucide-react'
import { PageHeader, Panel, Modal, ConfirmDialog, ToastHost, useToast, SearchBox, Field, Paginator, inputClass, selectClass, EmptyState } from '../academic/AcademicUI'
import { useSAStore, addFeesType, updateFeesType, deleteFeesType } from '../../../data/studentAccountingStore'

const PAGE_SIZE = 10
const blank = { name: '', code: '', description: '', category: '', status: 'Active' }

export function SAFeesType() {
  const { feesTypes } = useSAStore()
  const toast = useToast()
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState('All')
  const [page, setPage] = useState(1)
  const [modal, setModal] = useState({ open: false, editing: null })
  const [form, setForm] = useState(blank)
  const [errors, setErrors] = useState({})
  const [confirm, setConfirm] = useState(null)

  const filtered = useMemo(() => feesTypes.filter((f) => {
    const q = search.toLowerCase()
    const matchQ = !q || f.name.toLowerCase().includes(q) || (f.code||'').toLowerCase().includes(q) || (f.description||'').toLowerCase().includes(q)
    const matchS = statusFilter === 'All' || f.status === statusFilter
    return matchQ && matchS
  }), [feesTypes, search, statusFilter])
  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE))
  const safePage = Math.min(page, totalPages)
  const rows = filtered.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE)

  const openAdd = () => { setForm(blank); setErrors({}); setModal({ open: true, editing: null }) }
  const openEdit = (f) => { setForm({ name:f.name, code:f.code||'', description:f.description||'', category:f.category||'', status:f.status }); setErrors({}); setModal({ open: true, editing: f }) }
  const validate = () => { const e={}; if(!form.name.trim()) e.name='Fees Type Name is required'; if(!form.code.trim()) e.code='Fees Code is required'; setErrors(e); return !Object.keys(e).length }
  const save = () => {
    if (!validate()) return
    if (modal.editing) { updateFeesType(modal.editing.id, form); toast.show('Fees type updated') }
    else { addFeesType(form); toast.show('Fees type added') }
    setModal({ open: false, editing: null })
  }

  return (
    <div className="space-y-4 max-w-6xl mx-auto">
      <ToastHost toasts={toast.toasts} remove={toast.remove} />
      <PageHeader title="Fees Type" subtitle="Manage different types of student fees" onAdd={openAdd} addLabel="Add Fees Type" />
      <Panel>
        <div className="flex flex-col gap-3 border-b border-slate-100 p-4 sm:flex-row sm:items-center sm:justify-between">
          <SearchBox value={search} onChange={(v)=>{setSearch(v); setPage(1)}} placeholder="Search fees type, code..." />
          <select className={selectClass} value={statusFilter} onChange={(e)=>{setStatusFilter(e.target.value); setPage(1)}}>
            <option value="All">All Status</option><option value="Active">Active</option><option value="Inactive">Inactive</option>
          </select>
        </div>
        <div className="overflow-x-auto"><table className="w-full text-left text-xs">
          <thead className="bg-slate-50 text-[10px] font-bold uppercase tracking-wider text-slate-500"><tr>
            <th className="px-4 py-3">S.No</th><th className="px-4 py-3">Fees Type Name</th><th className="px-4 py-3">Fees Code</th><th className="px-4 py-3">Description</th><th className="px-4 py-3">Status</th><th className="px-4 py-3 text-right">Actions</th>
          </tr></thead>
          <tbody className="divide-y divide-slate-100">{rows.length ? rows.map((f,i)=>(
            <tr key={f.id} className="hover:bg-slate-50/70">
              <td className="px-4 py-3 text-slate-500">{(safePage-1)*PAGE_SIZE+i+1}</td>
              <td className="px-4 py-3 font-semibold text-slate-900">{f.name}</td>
              <td className="px-4 py-3 font-mono text-slate-700">{f.code}</td>
              <td className="px-4 py-3 text-slate-600">{f.description||'—'}</td>
              <td className="px-4 py-3"><span className={`inline-flex rounded-full px-2 py-0.5 text-[10px] font-bold ${f.status==='Active'?'bg-success-bg text-success-dark border border-success/30':'bg-slate-100 text-slate-400 border border-slate-200'}`}>{f.status}</span></td>
              <td className="px-4 py-3"><div className="flex justify-end gap-1">
                <button onClick={()=>openEdit(f)} className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 hover:text-emerald-700"><Pencil className="h-4 w-4"/></button>
                <button onClick={()=>{updateFeesType(f.id,{status:f.status==='Active'?'Inactive':'Active'}); toast.show('Status updated')}} className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 hover:text-amber-700">{f.status==='Active'?<ToggleRight className="h-4 w-4"/>:<ToggleLeft className="h-4 w-4"/>}</button>
                <button onClick={()=>setConfirm(f)} className="rounded-lg p-1.5 text-slate-500 hover:bg-rose-50 hover:text-rose-700"><Trash2 className="h-4 w-4"/></button>
              </div></td>
            </tr>
          )):<tr><td colSpan={6} className="p-8"><EmptyState title="No fees types" description="Add a fees type to get started." /></td></tr>}</tbody>
        </table></div>
        <Paginator page={safePage} setPage={setPage} total={filtered.length} pageSize={PAGE_SIZE} label="fees types" />
      </Panel>

      <Modal open={modal.open} onClose={()=>setModal({open:false,editing:null})} title={modal.editing?'Edit Fees Type':'Add Fees Type'} width="max-w-xl"
        footer={<><button onClick={()=>setModal({open:false,editing:null})} className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-bold text-slate-600 hover:bg-slate-50">Cancel</button><button onClick={save} className="rounded-xl bg-emerald-800 px-4 py-2 text-xs font-bold text-white hover:bg-emerald-700">Save</button></>}>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Fees Type Name" required error={errors.name}><input className={inputClass} value={form.name} onChange={(e)=>setForm({...form,name:e.target.value})} /></Field>
          <Field label="Fees Code" required error={errors.code}><input className={inputClass} value={form.code} onChange={(e)=>setForm({...form,code:e.target.value.toUpperCase()})} /></Field>
          <div className="sm:col-span-2"><Field label="Description"><textarea className={inputClass} rows={2} value={form.description} onChange={(e)=>setForm({...form,description:e.target.value})} /></Field></div>
          <Field label="Fees Category (optional)"><input className={inputClass} value={form.category} onChange={(e)=>setForm({...form,category:e.target.value})} placeholder="e.g. Academic" /></Field>
          <Field label="Status"><select className={selectClass} value={form.status} onChange={(e)=>setForm({...form,status:e.target.value})}><option>Active</option><option>Inactive</option></select></Field>
        </div>
      </Modal>
      <ConfirmDialog open={!!confirm} onClose={()=>setConfirm(null)} onConfirm={()=>{deleteFeesType(confirm.id); setConfirm(null); toast.show('Fees type deleted')}} title="Delete Fees Type" message={`Delete "${confirm?.name}"?`} />
    </div>
  )
}
