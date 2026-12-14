import { useMemo, useState } from 'react'
import { Pencil, Trash2, Eye } from 'lucide-react'
import { PageHeader, Panel, Modal, ConfirmDialog, ToastHost, useToast, SearchBox, Field, Paginator, inputClass, selectClass, EmptyState } from '../academic/AcademicUI'
import { useSAStore, addFeesGroup, updateFeesGroup, deleteFeesGroup } from '../../../data/studentAccountingStore'

const PAGE_SIZE = 10
const blank = { name: '', academicYear: '2026-2027', branch: '1', description: '', feeTypeIds: [], status: 'Active' }

export function SAFeesGroup() {
  const { feesGroups, feesTypes, branches, academicYears } = useSAStore()
  const toast = useToast()
  const [search, setSearch] = useState('')
  const [yearFilter, setYearFilter] = useState('All')
  const [branchFilter, setBranchFilter] = useState('All')
  const [page, setPage] = useState(1)
  const [modal, setModal] = useState({ open: false, editing: null })
  const [view, setView] = useState(null)
  const [form, setForm] = useState(blank)
  const [errors, setErrors] = useState({})
  const [confirm, setConfirm] = useState(null)

  const getFTNames = (ids) => (ids || []).map((id) => feesTypes.find((f)=>f.id===id)?.name).filter(Boolean).join(', ') || '—'
  const branchName = (id) => branches.find((b)=>String(b.id)===String(id))?.shortName || branches.find((b)=>String(b.id)===String(id))?.name || id

  const filtered = useMemo(() => feesGroups.filter((g) => {
    const q = search.toLowerCase()
    const matchQ = !q || g.name.toLowerCase().includes(q)
    const matchY = yearFilter === 'All' || g.academicYear === yearFilter
    const matchB = branchFilter === 'All' || g.branch === branchFilter
    return matchQ && matchY && matchB
  }), [feesGroups, search, yearFilter, branchFilter])
  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE))
  const safePage = Math.min(page, totalPages)
  const rows = filtered.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE)

  const openAdd = () => { setForm(blank); setErrors({}); setModal({ open: true, editing: null }) }
  const openEdit = (g) => { setForm({ name:g.name, academicYear:g.academicYear, branch:g.branch, description:g.description||'', feeTypeIds:[...(g.feeTypeIds||[])], status:g.status }); setErrors({}); setModal({ open: true, editing: g }) }
  const validate = () => { const e={}; if(!form.name.trim()) e.name='Fees Group Name is required'; if(!form.academicYear) e.academicYear='Required'; if(!form.branch) e.branch='Required'; if(!form.feeTypeIds.length) e.feeTypeIds='Select at least one Fees Type'; setErrors(e); return !Object.keys(e).length }
  const toggleType = (id) => setForm((f)=> ({...f, feeTypeIds: f.feeTypeIds.includes(id)? f.feeTypeIds.filter(x=>x!==id): [...f.feeTypeIds,id]}))
  const save = () => {
    if (!validate()) return
    if (modal.editing) { updateFeesGroup(modal.editing.id, form); toast.show('Fees group updated') }
    else { addFeesGroup(form); toast.show('Fees group added') }
    setModal({ open: false, editing: null })
  }

  return (
    <div className="space-y-4 max-w-6xl mx-auto">
      <ToastHost toasts={toast.toasts} remove={toast.remove} />
      <PageHeader title="Fees Group" subtitle="Combine multiple fee types into groups" onAdd={openAdd} addLabel="Add Fees Group" />
      <Panel>
        <div className="flex flex-col gap-3 border-b border-slate-100 p-4 sm:flex-row sm:items-center sm:justify-between">
          <SearchBox value={search} onChange={(v)=>{setSearch(v); setPage(1)}} placeholder="Search fees group..." />
          <div className="flex flex-wrap gap-2">
            <select className={selectClass} value={yearFilter} onChange={(e)=>{setYearFilter(e.target.value); setPage(1)}}><option value="All">All Years</option>{academicYears.map(y=><option key={y} value={y}>{y}</option>)}</select>
            <select className={selectClass} value={branchFilter} onChange={(e)=>{setBranchFilter(e.target.value); setPage(1)}}><option value="All">All Branches</option>{branches.map(b=><option key={b.id} value={b.id}>{b.shortName || b.name}</option>)}</select>
          </div>
        </div>
        <div className="overflow-x-auto"><table className="w-full text-left text-xs">
          <thead className="bg-slate-50 text-[10px] font-bold uppercase tracking-wider text-slate-500"><tr>
            <th className="px-4 py-3">S.No</th><th className="px-4 py-3">Fees Group Name</th><th className="px-4 py-3">Academic Year</th><th className="px-4 py-3">Branch</th><th className="px-4 py-3">Included Fees Types</th><th className="px-4 py-3">Created Date</th><th className="px-4 py-3">Status</th><th className="px-4 py-3 text-right">Actions</th>
          </tr></thead>
          <tbody className="divide-y divide-slate-100">{rows.length ? rows.map((g,i)=>(
            <tr key={g.id} className="hover:bg-slate-50/70">
              <td className="px-4 py-3 text-slate-500">{(safePage-1)*PAGE_SIZE+i+1}</td>
              <td className="px-4 py-3 font-semibold text-slate-900">{g.name}</td>
              <td className="px-4 py-3">{g.academicYear}</td>
              <td className="px-4 py-3">{branchName(g.branch)}</td>
              <td className="px-4 py-3 text-slate-600 max-w-[240px]"><span className="line-clamp-2">{getFTNames(g.feeTypeIds)}</span></td>
              <td className="px-4 py-3 text-slate-600">{g.createdDate||'—'}</td>
              <td className="px-4 py-3"><span className={`inline-flex rounded-full px-2 py-0.5 text-[10px] font-bold ${g.status==='Active'?'bg-success-bg text-success-dark border border-success/30':'bg-slate-100 text-slate-400 border border-slate-200'}`}>{g.status}</span></td>
              <td className="px-4 py-3"><div className="flex justify-end gap-1">
                <button onClick={()=>setView(g)} className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 hover:text-blue-700"><Eye className="h-4 w-4"/></button>
                <button onClick={()=>openEdit(g)} className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 hover:text-emerald-700"><Pencil className="h-4 w-4"/></button>
                <button onClick={()=>setConfirm(g)} className="rounded-lg p-1.5 text-slate-500 hover:bg-rose-50 hover:text-rose-700"><Trash2 className="h-4 w-4"/></button>
              </div></td>
            </tr>
          )):<tr><td colSpan={8} className="p-8"><EmptyState title="No fees groups" description="Create a fees group to continue." /></td></tr>}</tbody>
        </table></div>
        <Paginator page={safePage} setPage={setPage} total={filtered.length} pageSize={PAGE_SIZE} label="groups" />
      </Panel>

      <Modal open={modal.open} onClose={()=>setModal({open:false,editing:null})} title={modal.editing?'Edit Fees Group':'Add Fees Group'} width="max-w-2xl"
        footer={<><button onClick={()=>setModal({open:false,editing:null})} className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-bold text-slate-600 hover:bg-slate-50">Cancel</button><button onClick={save} className="rounded-xl bg-emerald-800 px-4 py-2 text-xs font-bold text-white hover:bg-emerald-700">Save</button></>}>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Fees Group Name" required error={errors.name}><input className={inputClass} value={form.name} onChange={(e)=>setForm({...form,name:e.target.value})} /></Field>
          <Field label="Academic Year" required error={errors.academicYear}><select className={selectClass} value={form.academicYear} onChange={(e)=>setForm({...form,academicYear:e.target.value})}>{academicYears.map(y=><option key={y}>{y}</option>)}</select></Field>
          <Field label="Branch" required error={errors.branch}><select className={selectClass} value={form.branch} onChange={(e)=>setForm({...form,branch:e.target.value})}>{branches.map(b=><option key={b.id} value={b.id}>{b.shortName || b.name}</option>)}</select></Field>
          <Field label="Status"><select className={selectClass} value={form.status} onChange={(e)=>setForm({...form,status:e.target.value})}><option>Active</option><option>Inactive</option></select></Field>
          <div className="sm:col-span-2"><Field label="Description"><textarea className={inputClass} rows={2} value={form.description} onChange={(e)=>setForm({...form,description:e.target.value})} /></Field></div>
          <div className="sm:col-span-2"><Field label="Select Fees Types (multi-select)" required error={errors.feeTypeIds}>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 rounded-xl border border-slate-200 p-3 bg-slate-50/50 max-h-48 overflow-auto">
              {feesTypes.map((ft)=>(<label key={ft.id} className="flex items-center gap-2 text-[11px] font-medium text-slate-700"><input type="checkbox" className="h-3.5 w-3.5 accent-emerald-700" checked={form.feeTypeIds.includes(ft.id)} onChange={()=>toggleType(ft.id)} /><span>{ft.name}</span></label>))}
              {!feesTypes.length && <span className="text-[11px] text-slate-500">No fees types available.</span>}
            </div>
          </Field></div>
        </div>
      </Modal>

      <Modal open={!!view} onClose={()=>setView(null)} title="Fees Group Details" width="max-w-lg"
        footer={<button onClick={()=>setView(null)} className="rounded-xl bg-slate-100 px-4 py-2 text-xs font-bold text-slate-700 hover:bg-slate-200">Close</button>}>
        {view && <div className="space-y-2 text-xs text-slate-700">
          <p><span className="font-bold text-slate-500">Name:</span> {view.name}</p>
          <p><span className="font-bold text-slate-500">Academic Year:</span> {view.academicYear}</p>
          <p><span className="font-bold text-slate-500">Branch:</span> {branchName(view.branch)}</p>
          <p><span className="font-bold text-slate-500">Status:</span> {view.status}</p>
          <p><span className="font-bold text-slate-500">Description:</span> {view.description||'—'}</p>
          <div><span className="font-bold text-slate-500">Included Fees Types:</span><div className="mt-1 flex flex-wrap gap-1.5">{(view.feeTypeIds||[]).map(id=>{const n=feesTypes.find(f=>f.id===id)?.name; return n?<span key={id} className="rounded-full bg-emerald-50 border border-emerald-200 px-2 py-0.5 text-[10px] font-semibold text-emerald-800">{n}</span>:null})}{!(view.feeTypeIds||[]).length && <span>—</span>}</div></div>
        </div>}
      </Modal>
      <ConfirmDialog open={!!confirm} onClose={()=>setConfirm(null)} onConfirm={()=>{deleteFeesGroup(confirm.id); setConfirm(null); toast.show('Fees group deleted')}} title="Delete Fees Group" message={`Delete "${confirm?.name}"?`} />
    </div>
  )
}
