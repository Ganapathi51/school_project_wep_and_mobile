import { useMemo, useState } from 'react'
import { Pencil, Trash2, ToggleLeft, ToggleRight } from 'lucide-react'
import { PageHeader, Panel, Modal, ConfirmDialog, ToastHost, useToast, SearchBox, Field, Paginator, inputClass, selectClass, EmptyState } from '../academic/AcademicUI'
import { useSAStore, addFineSetup, updateFineSetup, deleteFineSetup } from '../../../data/studentAccountingStore'
import { money } from '../../../data/studentAccountingData'

const PAGE_SIZE = 10
const blank = { name:'', fineType:'Fixed Amount', amount:'', applyAfterDays:'', frequency:'One Time', applicableFeesGroupId:'', effectiveFrom:'', effectiveTo:'', status:'Active', description:'' }

export function SAFineSetup() {
  const { fineSetups, feesGroups } = useSAStore()
  const toast = useToast()
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState('All')
  const [page, setPage] = useState(1)
  const [modal, setModal] = useState({ open:false, editing:null })
  const [form, setForm] = useState(blank)
  const [errors, setErrors] = useState({})
  const [confirm, setConfirm] = useState(null)

  const groupName = (id) => feesGroups.find(g=>g.id===id)?.name || '—'
  const filtered = useMemo(()=> fineSetups.filter(f=>{
    const q=search.toLowerCase(); const mq=!q||f.name.toLowerCase().includes(q)||groupName(f.applicableFeesGroupId).toLowerCase().includes(q)
    const ms=statusFilter==='All'||f.status===statusFilter; return mq&&ms
  }), [fineSetups, search, statusFilter, feesGroups])
  const totalPages=Math.max(1,Math.ceil(filtered.length/PAGE_SIZE)); const safePage=Math.min(page,totalPages)
  const rows=filtered.slice((safePage-1)*PAGE_SIZE,safePage*PAGE_SIZE)

  const openAdd=()=>{setForm(blank);setErrors({});setModal({open:true,editing:null})}
  const openEdit=(f)=>{setForm({name:f.name,fineType:f.fineType,amount:String(f.amount??''),applyAfterDays:String(f.applyAfterDays??''),frequency:f.frequency,applicableFeesGroupId:f.applicableFeesGroupId||'',effectiveFrom:f.effectiveFrom||'',effectiveTo:f.effectiveTo||'',status:f.status,description:f.description||''});setErrors({});setModal({open:true,editing:f})}
  const validate=()=>{const e={}; if(!form.name.trim())e.name='Fine Name is required'; if(form.amount===''||Number(form.amount)<0)e.amount='Amount/Percentage required'; if(form.applyAfterDays===''||Number(form.applyAfterDays)<0)e.applyAfterDays='Required'; if(!form.applicableFeesGroupId)e.applicableFeesGroupId='Select a Fees Group'; if(!form.effectiveFrom)e.effectiveFrom='Effective From date required'; setErrors(e); return !Object.keys(e).length}
  const save=()=>{ if(!validate())return; const payload={...form, amount:Number(form.amount), applyAfterDays:Number(form.applyAfterDays)}; if(modal.editing){updateFineSetup(modal.editing.id,payload);toast.show('Fine setup updated')} else {addFineSetup(payload);toast.show('Fine setup added')} setModal({open:false,editing:null}) }

  return (
    <div className="space-y-4 max-w-6xl mx-auto">
      <ToastHost toasts={toast.toasts} remove={toast.remove} />
      <PageHeader title="Fine Setup" subtitle="Configure fines for delayed fee payments" onAdd={openAdd} addLabel="Add Fine Setup" />
      <Panel>
        <div className="flex flex-col gap-3 border-b border-slate-100 p-4 sm:flex-row sm:items-center sm:justify-between">
          <SearchBox value={search} onChange={(v)=>{setSearch(v);setPage(1)}} placeholder="Search fine or fees group..." />
          <select className={selectClass} value={statusFilter} onChange={(e)=>{setStatusFilter(e.target.value);setPage(1)}}><option value="All">All Status</option><option>Active</option><option>Inactive</option></select>
        </div>
        <div className="overflow-x-auto"><table className="w-full text-left text-xs">
          <thead className="bg-slate-50 text-[10px] font-bold uppercase tracking-wider text-slate-500"><tr>
            <th className="px-4 py-3">S.No</th><th className="px-4 py-3">Fine Name</th><th className="px-4 py-3">Fine Type</th><th className="px-4 py-3">Fine Amount</th><th className="px-4 py-3">Apply After Days</th><th className="px-4 py-3">Frequency</th><th className="px-4 py-3">Applicable Fees Group</th><th className="px-4 py-3">Status</th><th className="px-4 py-3 text-right">Actions</th>
          </tr></thead>
          <tbody className="divide-y divide-slate-100">{rows.length?rows.map((f,i)=>(
            <tr key={f.id} className="hover:bg-slate-50/70">
              <td className="px-4 py-3 text-slate-500">{(safePage-1)*PAGE_SIZE+i+1}</td>
              <td className="px-4 py-3 font-semibold text-slate-900">{f.name}</td>
              <td className="px-4 py-3">{f.fineType}</td>
              <td className="px-4 py-3">{f.fineType==='Percentage'?`${f.amount}%`:money(f.amount)}</td>
              <td className="px-4 py-3">{f.applyAfterDays}</td>
              <td className="px-4 py-3">{f.frequency}</td>
              <td className="px-4 py-3">{groupName(f.applicableFeesGroupId)}</td>
              <td className="px-4 py-3"><span className={`inline-flex rounded-full px-2 py-0.5 text-[10px] font-bold ${f.status==='Active'?'bg-success-bg text-success-dark border border-success/30':'bg-slate-100 text-slate-400 border border-slate-200'}`}>{f.status}</span></td>
              <td className="px-4 py-3"><div className="flex justify-end gap-1">
                <button onClick={()=>openEdit(f)} className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 hover:text-emerald-700"><Pencil className="h-4 w-4"/></button>
                <button onClick={()=>{updateFineSetup(f.id,{status:f.status==='Active'?'Inactive':'Active'}); toast.show('Status updated')}} className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 hover:text-amber-700">{f.status==='Active'?<ToggleRight className="h-4 w-4"/>:<ToggleLeft className="h-4 w-4"/>}</button>
                <button onClick={()=>setConfirm(f)} className="rounded-lg p-1.5 text-slate-500 hover:bg-rose-50 hover:text-rose-700"><Trash2 className="h-4 w-4"/></button>
              </div></td>
            </tr>
          )):<tr><td colSpan={9} className="p-8"><EmptyState title="No fine setups" description="Add a fine configuration." /></td></tr>}</tbody>
        </table></div>
        <Paginator page={safePage} setPage={setPage} total={filtered.length} pageSize={PAGE_SIZE} label="fine setups" />
      </Panel>

      <Modal open={modal.open} onClose={()=>setModal({open:false,editing:null})} title={modal.editing?'Edit Fine Setup':'Add Fine Setup'} width="max-w-2xl"
        footer={<><button onClick={()=>setModal({open:false,editing:null})} className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-bold text-slate-600 hover:bg-slate-50">Cancel</button><button onClick={save} className="rounded-xl bg-emerald-800 px-4 py-2 text-xs font-bold text-white hover:bg-emerald-700">Save</button></>}>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Fine Name" required error={errors.name}><input className={inputClass} value={form.name} onChange={(e)=>setForm({...form,name:e.target.value})} /></Field>
          <Field label="Fine Type"><select className={selectClass} value={form.fineType} onChange={(e)=>setForm({...form,fineType:e.target.value})}><option>Fixed Amount</option><option>Percentage</option></select></Field>
          <Field label={form.fineType==='Percentage'?'Fine Percentage':'Fine Amount'} required error={errors.amount}><input type="number" min="0" className={inputClass} value={form.amount} onChange={(e)=>setForm({...form,amount:e.target.value})} /></Field>
          <Field label="Apply Fine After (days)" required error={errors.applyAfterDays}><input type="number" min="0" className={inputClass} value={form.applyAfterDays} onChange={(e)=>setForm({...form,applyAfterDays:e.target.value})} /></Field>
          <Field label="Fine Frequency"><select className={selectClass} value={form.frequency} onChange={(e)=>setForm({...form,frequency:e.target.value})}><option>One Time</option><option>Daily</option><option>Monthly</option></select></Field>
          <Field label="Applicable Fees Group" required error={errors.applicableFeesGroupId}><select className={selectClass} value={form.applicableFeesGroupId} onChange={(e)=>setForm({...form,applicableFeesGroupId:e.target.value})}><option value="">Select group</option>{feesGroups.map(g=><option key={g.id} value={g.id}>{g.name}</option>)}</select></Field>
          <Field label="Effective From Date" required error={errors.effectiveFrom}><input type="date" className={inputClass} value={form.effectiveFrom} onChange={(e)=>setForm({...form,effectiveFrom:e.target.value})} /></Field>
          <Field label="Effective To Date (optional)"><input type="date" className={inputClass} value={form.effectiveTo} onChange={(e)=>setForm({...form,effectiveTo:e.target.value})} /></Field>
          <Field label="Status"><select className={selectClass} value={form.status} onChange={(e)=>setForm({...form,status:e.target.value})}><option>Active</option><option>Inactive</option></select></Field>
          <div className="sm:col-span-2"><Field label="Description"><textarea className={inputClass} rows={2} value={form.description} onChange={(e)=>setForm({...form,description:e.target.value})} /></Field></div>
        </div>
      </Modal>
      <ConfirmDialog open={!!confirm} onClose={()=>setConfirm(null)} onConfirm={()=>{deleteFineSetup(confirm.id); setConfirm(null); toast.show('Fine setup deleted')}} title="Delete Fine Setup" message={`Delete "${confirm?.name}"?`} />
    </div>
  )
}
