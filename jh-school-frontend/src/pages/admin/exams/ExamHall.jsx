import { useEffect, useMemo, useState } from 'react'
import { useOutletContext } from 'react-router-dom'
import { Building2, Edit, Plus, Trash2 } from 'lucide-react'
import { useExamStore, addExamHall, updateExamHall, deleteExamHall } from '../../../data/examStore'
import {
  ConfirmDialog, EmptyState, Field, Modal, PageHeader, Panel, Paginator, SearchBox,
  StatusBadge, SummaryCard, ToastHost, inputClass, selectClass, useToast,
} from '../academic/AcademicUI'

const empty = { branchId: '', hallName: '', hallNumber: '', building: '', floor: '', capacity: '', description: '', status: 'Active' }

export function ExamHall() {
  const outletCtx = useOutletContext() || {}
  const selectedBranch = outletCtx.selectedBranch || 'all'
  const store = useExamStore(outletCtx.branchesList)
  const { toast, notify, clearToast } = useToast()
  const [search, setSearch] = useState('')
  const [branchFilter, setBranchFilter] = useState(selectedBranch)
  const [page, setPage] = useState(1)
  const [open, setOpen] = useState(false)
  const [editing, setEditing] = useState(null)
  const [form, setForm] = useState(empty)
  const [errors, setErrors] = useState({})
  const [confirm, setConfirm] = useState(null)

  useEffect(() => { setBranchFilter(selectedBranch) }, [selectedBranch])
  useEffect(() => { setPage(1) }, [search, branchFilter])

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase()
    return store.examHalls.filter((h) => {
      if (branchFilter !== 'all' && h.branchId !== branchFilter) return false
      if (q && !`${h.hallName} ${h.hallNumber} ${h.building}`.toLowerCase().includes(q)) return false
      return true
    })
  }, [store.examHalls, search, branchFilter])

  const pageSize = 8
  const paged = filtered.slice((page - 1) * pageSize, page * pageSize)
  const totalHalls = store.examHalls.length
  const totalCapacity = store.examHalls.reduce((s,h)=>s + (Number(h.capacity)||0), 0)
  const branchOpts = store.branches || []
  const bname = (id) => branchOpts.find((b)=>String(b.id)===String(id))?.name || id
  const defaultBranchId = selectedBranch !== 'all' ? selectedBranch : (branchOpts.length === 1 ? branchOpts[0].id : '')

  const openAdd = () => { setEditing(null); setForm({ ...empty, branchId: defaultBranchId }); setErrors({}); setOpen(true) }
  const openEdit = (h) => { setEditing(h); setForm({ ...h }); setErrors({}); setOpen(true) }

  const validate = () => {
    const e = {}
    if (!form.branchId) e.branchId = 'Branch is required'
    if (!form.hallName.trim()) e.hallName = 'Hall name is required'
    if (!form.hallNumber.trim()) e.hallNumber = 'Hall number is required'
    if (form.capacity === '' || Number(form.capacity) <= 0) e.capacity = 'Capacity must be greater than zero'
    const dup = store.examHalls.find((h) => h.id !== (editing?.id) && h.branchId === form.branchId && h.hallNumber.trim().toLowerCase() === form.hallNumber.trim().toLowerCase())
    if (dup) e.hallNumber = 'Duplicate hall number within the same branch'
    setErrors(e); return Object.keys(e).length === 0
  }
  const save = () => {
    if (!validate()) { notify('Please fix validation errors', 'error'); return }
    const payload = { ...form, capacity: Number(form.capacity) }
    if (editing) { updateExamHall(editing.id, payload); notify('Exam hall updated') }
    else { addExamHall(payload); notify('Exam hall added') }
    setOpen(false)
  }
  const doDelete = () => { if (confirm) { deleteExamHall(confirm.id); notify('Exam hall deleted'); setConfirm(null) } }

  return (
    <div className="space-y-5">
      <PageHeader icon={Building2} title="Exam Hall" subtitle="Manage examination halls and seating capacities">
        <button onClick={openAdd} className="inline-flex items-center gap-2 rounded-xl bg-emerald-800 px-4 py-2.5 text-xs font-semibold text-white hover:bg-emerald-900"><Plus className="h-4 w-4"/>Add Exam Hall</button>
      </PageHeader>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <SummaryCard label="Total Halls" value={totalHalls} icon={Building2} tone="emerald" />
        <SummaryCard label="Total Seating Capacity" value={totalCapacity} icon={Building2} tone="blue" />
        <SummaryCard label="Active Halls" value={store.examHalls.filter(h=>h.status==='Active').length} icon={Building2} tone="slate" />
      </div>

      <Panel className="p-4">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          <SearchBox value={search} onChange={setSearch} placeholder="Search by hall name or number..." />
          <select value={branchFilter} onChange={(e)=>setBranchFilter(e.target.value)} className={selectClass}>
            <option value="all">All Branches</option>{branchOpts.map(b=><option key={b.id} value={b.id}>{b.name}</option>)}
          </select>
          <button onClick={()=>{setSearch('');setBranchFilter('all')}} className="rounded-xl border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50">Reset</button>
        </div>
      </Panel>

      <Panel>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs min-w-[950px]">
            <thead className="bg-slate-50 text-slate-600 border-b border-slate-200"><tr>
              <th className="p-3">SL</th><th className="p-3">Hall Name</th><th className="p-3">Hall No</th><th className="p-3">Branch</th><th className="p-3">Building/Floor</th><th className="p-3">Capacity</th><th className="p-3">Status</th><th className="p-3 text-right">Actions</th>
            </tr></thead>
            <tbody className="divide-y divide-slate-100">
              {paged.length===0 && <tr><td colSpan={8}><EmptyState title="No exam halls found" message="Add an exam hall or adjust filters." /></td></tr>}
              {paged.map((h,i)=>(
                <tr key={h.id} className="hover:bg-slate-50/70">
                  <td className="p-3">{(page-1)*pageSize+i+1}</td>
                  <td className="p-3 font-semibold text-slate-900">{h.hallName}<div className="text-[10px] text-slate-500 font-normal">{h.description}</div></td>
                  <td className="p-3 font-mono">{h.hallNumber}</td>
                  <td className="p-3">{bname(h.branchId)}</td>
                  <td className="p-3">{h.building}{h.floor?` / ${h.floor}`:''}</td>
                  <td className="p-3 font-semibold">{h.capacity}</td>
                  <td className="p-3"><StatusBadge status={h.status} /></td>
                  <td className="p-3"><div className="flex justify-end gap-1">
                    <button title="Edit" onClick={()=>openEdit(h)} className="p-1.5 rounded-lg hover:bg-slate-100 text-blue-700"><Edit className="h-4 w-4"/></button>
                    <button title="Delete" onClick={()=>setConfirm(h)} className="p-1.5 rounded-lg hover:bg-rose-50 text-rose-600"><Trash2 className="h-4 w-4"/></button>
                  </div></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <Paginator page={page} setPage={setPage} total={filtered.length} pageSize={pageSize} label="halls" />
      </Panel>

      <Modal open={open} onClose={()=>setOpen(false)} title={editing?'Edit Exam Hall':'Add Exam Hall'} icon={Building2} size="lg"
        footer={<><button onClick={()=>setOpen(false)} className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-bold text-slate-600">Cancel</button><button onClick={save} className="rounded-xl bg-emerald-800 px-4 py-2 text-xs font-bold text-white">Save</button></>}>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <Field label="Branch" required error={errors.branchId}><select value={form.branchId} onChange={e=>setForm(p=>({...p,branchId:e.target.value}))} className={selectClass}><option value="">Select</option>{branchOpts.map(b=><option key={b.id} value={b.id}>{b.name}</option>)}</select></Field>
          <Field label="Hall Name" required error={errors.hallName}><input value={form.hallName} onChange={e=>setForm(p=>({...p,hallName:e.target.value}))} className={inputClass}/></Field>
          <Field label="Hall Number" required error={errors.hallNumber}><input value={form.hallNumber} onChange={e=>setForm(p=>({...p,hallNumber:e.target.value}))} className={inputClass}/></Field>
          <Field label="Building / Block"><input value={form.building} onChange={e=>setForm(p=>({...p,building:e.target.value}))} className={inputClass}/></Field>
          <Field label="Floor"><input value={form.floor} onChange={e=>setForm(p=>({...p,floor:e.target.value}))} className={inputClass}/></Field>
          <Field label="Seating Capacity" required error={errors.capacity}><input type="number" min="1" value={form.capacity} onChange={e=>setForm(p=>({...p,capacity:e.target.value}))} className={inputClass}/></Field>
          <Field label="Description" className="sm:col-span-2"><textarea rows={2} value={form.description} onChange={e=>setForm(p=>({...p,description:e.target.value}))} className={inputClass}/></Field>
          <Field label="Status"><select value={form.status} onChange={e=>setForm(p=>({...p,status:e.target.value}))} className={selectClass}><option>Active</option><option>Inactive</option></select></Field>
        </div>
      </Modal>

      <ConfirmDialog open={!!confirm} onClose={()=>setConfirm(null)} onConfirm={doDelete} title="Delete Exam Hall?" message={confirm?`Delete "${confirm.hallName}"? Related distributions will be removed.`:''} confirmLabel="Delete" />
      <ToastHost toast={toast} onClose={clearToast} />
    </div>
  )
}