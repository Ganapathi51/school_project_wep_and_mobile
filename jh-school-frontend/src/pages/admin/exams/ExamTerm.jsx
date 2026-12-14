import { useEffect, useMemo, useState } from 'react'
import { useOutletContext } from 'react-router-dom'
import { CalendarRange, Edit, Plus, Power, Search, Trash2 } from 'lucide-react'
import { examAcademicYears } from '../../../data/examData'
import { useExamStore, addExamTerm, updateExamTerm, deleteExamTerm } from '../../../data/examStore'
import {
  ConfirmDialog, EmptyState, Field, Modal, PageHeader, Panel, Paginator, SearchBox,
  StatusBadge, SummaryCard, ToastHost, inputClass, selectClass, useToast,
} from '../academic/AcademicUI'

const empty = { branchId: '', academicYear: '2026-2027', name: '', startDate: '', endDate: '', description: '', status: 'Active' }

export function ExamTerm() {
  const outletCtx = useOutletContext() || {}
  const selectedBranch = outletCtx.selectedBranch || 'all'
  const store = useExamStore(outletCtx.branchesList)
  const { toast, notify, clearToast } = useToast()
  const [search, setSearch] = useState('')
  const [branchFilter, setBranchFilter] = useState(selectedBranch)
  const [yearFilter, setYearFilter] = useState('all')
  const [page, setPage] = useState(1)
  const [open, setOpen] = useState(false)
  const [editing, setEditing] = useState(null)
  const [form, setForm] = useState(empty)
  const [errors, setErrors] = useState({})
  const [confirm, setConfirm] = useState(null)

  useEffect(() => { setBranchFilter(selectedBranch) }, [selectedBranch])
  useEffect(() => { setPage(1) }, [search, branchFilter, yearFilter])

  const branchOpts = store.branches || []
  const yearOpts = store.academicYears?.length ? store.academicYears : examAcademicYears
  const defaultBranchId = selectedBranch !== 'all' ? selectedBranch : (branchOpts.length === 1 ? branchOpts[0].id : '')

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase()
    return store.examTerms.filter((t) => {
      if (branchFilter !== 'all' && t.branchId !== branchFilter) return false
      if (yearFilter !== 'all' && t.academicYear !== yearFilter) return false
      if (q && !t.name.toLowerCase().includes(q) && !(t.description||'').toLowerCase().includes(q)) return false
      return true
    })
  }, [store.examTerms, search, branchFilter, yearFilter])

  const pageSize = 8
  const paged = filtered.slice((page - 1) * pageSize, page * pageSize)
  const total = store.examTerms.length
  const active = store.examTerms.filter((t) => t.status === 'Active').length

  const openAdd = () => { setEditing(null); setForm({ ...empty, branchId: defaultBranchId, academicYear: yearOpts[0] || empty.academicYear }); setErrors({}); setOpen(true) }
  const openEdit = (t) => { setEditing(t); setForm({ ...t }); setErrors({}); setOpen(true) }

  const validate = () => {
    const e = {}
    if (!form.branchId) e.branchId = 'Branch is required'
    if (!form.academicYear) e.academicYear = 'Academic year is required'
    if (!form.name.trim()) e.name = 'Exam term name is required'
    if (!form.startDate) e.startDate = 'Start date is required'
    if (!form.endDate) e.endDate = 'End date is required'
    if (form.startDate && form.endDate && form.startDate > form.endDate) e.endDate = 'Start date must be before end date'
    const dup = store.examTerms.find((t) => t.id !== (editing?.id) && t.academicYear === form.academicYear && t.branchId === form.branchId && t.name.trim().toLowerCase() === form.name.trim().toLowerCase())
    if (dup) e.name = 'Duplicate exam term name in the same academic year'
    setErrors(e); return Object.keys(e).length === 0
  }

  const save = () => {
    if (!validate()) { notify('Please fix validation errors', 'error'); return }
    if (editing) { updateExamTerm(editing.id, form); notify('Exam term updated') }
    else { addExamTerm(form); notify('Exam term added') }
    setOpen(false)
  }

  const toggle = (t) => { updateExamTerm(t.id, { status: t.status === 'Active' ? 'Inactive' : 'Active' }); notify('Status updated') }
  const doDelete = () => { if (confirm) { deleteExamTerm(confirm.id); notify('Exam term deleted'); setConfirm(null) } }
  const bname = (id) => branchOpts.find((b)=>String(b.id)===String(id))?.name || id

  return (
    <div className="space-y-5">
      <PageHeader icon={CalendarRange} title="Exam Term" subtitle="Manage examination terms for each academic year">
        <button onClick={openAdd} className="inline-flex items-center gap-2 rounded-xl bg-emerald-800 px-4 py-2.5 text-xs font-semibold text-white hover:bg-emerald-900"><Plus className="h-4 w-4"/>Add Exam Term</button>
      </PageHeader>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <SummaryCard label="Total Exam Terms" value={total} icon={CalendarRange} tone="emerald" />
        <SummaryCard label="Active Terms" value={active} icon={Power} tone="blue" />
        <SummaryCard label="Inactive Terms" value={total - active} icon={CalendarRange} tone="slate" />
      </div>

      <Panel className="p-4">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
          <SearchBox value={search} onChange={setSearch} placeholder="Search exam term..." />
          <select value={branchFilter} onChange={(e)=>setBranchFilter(e.target.value)} className={selectClass}>
            <option value="all">All Branches</option>
            {branchOpts.map(b=><option key={b.id} value={b.id}>{b.name}</option>)}
          </select>
          <select value={yearFilter} onChange={(e)=>setYearFilter(e.target.value)} className={selectClass}>
            <option value="all">All Academic Years</option>
            {yearOpts.map(y=><option key={y}>{y}</option>)}
          </select>
          <button onClick={()=>{setSearch('');setBranchFilter('all');setYearFilter('all')}} className="rounded-xl border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50">Reset</button>
        </div>
      </Panel>

      <Panel>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs min-w-[900px]">
            <thead className="bg-slate-50 text-slate-600 border-b border-slate-200"><tr>
              <th className="p-3">SL</th><th className="p-3">Exam Term Name</th><th className="p-3">Branch</th><th className="p-3">Academic Year</th><th className="p-3">Start Date</th><th className="p-3">End Date</th><th className="p-3">Status</th><th className="p-3 text-right">Actions</th>
            </tr></thead>
            <tbody className="divide-y divide-slate-100">
              {paged.length===0 && <tr><td colSpan={8}><EmptyState title="No exam terms found" message="Add an exam term or adjust filters." /></td></tr>}
              {paged.map((t,i)=>(
                <tr key={t.id} className="hover:bg-slate-50/70">
                  <td className="p-3">{(page-1)*pageSize+i+1}</td>
                  <td className="p-3 font-semibold text-slate-900">{t.name}<div className="text-[10px] text-slate-500 font-normal truncate max-w-[240px]">{t.description}</div></td>
                  <td className="p-3">{bname(t.branchId)}</td><td className="p-3">{t.academicYear}</td>
                  <td className="p-3">{t.startDate}</td><td className="p-3">{t.endDate}</td>
                  <td className="p-3"><StatusBadge status={t.status} /></td>
                  <td className="p-3"><div className="flex justify-end gap-1">
                    <button title="Activate/Deactivate" onClick={()=>toggle(t)} className="p-1.5 rounded-lg hover:bg-slate-100 text-slate-600"><Power className="h-4 w-4"/></button>
                    <button title="Edit" onClick={()=>openEdit(t)} className="p-1.5 rounded-lg hover:bg-slate-100 text-blue-700"><Edit className="h-4 w-4"/></button>
                    <button title="Delete" onClick={()=>setConfirm(t)} className="p-1.5 rounded-lg hover:bg-rose-50 text-rose-600"><Trash2 className="h-4 w-4"/></button>
                  </div></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <Paginator page={page} setPage={setPage} total={filtered.length} pageSize={pageSize} label="terms" />
      </Panel>

      <Modal open={open} onClose={()=>setOpen(false)} title={editing?'Edit Exam Term':'Add Exam Term'} icon={CalendarRange}
        footer={<><button onClick={()=>setOpen(false)} className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-bold text-slate-600">Cancel</button><button onClick={save} className="rounded-xl bg-emerald-800 px-4 py-2 text-xs font-bold text-white">Save</button></>}>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <Field label="Branch" required error={errors.branchId}><select value={form.branchId} onChange={e=>setForm(p=>({...p,branchId:e.target.value}))} className={selectClass}><option value="">Select</option>{branchOpts.map(b=><option key={b.id} value={b.id}>{b.name}</option>)}</select></Field>
          <Field label="Academic Year" required error={errors.academicYear}><select value={form.academicYear} onChange={e=>setForm(p=>({...p,academicYear:e.target.value}))} className={selectClass}>{yearOpts.map(y=><option key={y}>{y}</option>)}</select></Field>
          <Field label="Exam Term Name" required error={errors.name} className="sm:col-span-2"><input value={form.name} onChange={e=>setForm(p=>({...p,name:e.target.value}))} className={inputClass} placeholder="e.g. Quarterly Examination"/></Field>
          <Field label="Start Date" required error={errors.startDate}><input type="date" value={form.startDate} onChange={e=>setForm(p=>({...p,startDate:e.target.value}))} className={inputClass}/></Field>
          <Field label="End Date" required error={errors.endDate}><input type="date" value={form.endDate} onChange={e=>setForm(p=>({...p,endDate:e.target.value}))} className={inputClass}/></Field>
          <Field label="Description" className="sm:col-span-2"><textarea rows={3} value={form.description} onChange={e=>setForm(p=>({...p,description:e.target.value}))} className={inputClass}/></Field>
          <Field label="Status"><select value={form.status} onChange={e=>setForm(p=>({...p,status:e.target.value}))} className={selectClass}><option>Active</option><option>Inactive</option></select></Field>
        </div>
      </Modal>

      <ConfirmDialog open={!!confirm} onClose={()=>setConfirm(null)} onConfirm={doDelete} title="Delete Exam Term?" message={confirm?`Delete "${confirm.name}"? Related exam setups, schedules and distributions for this term will also be removed.`:''} confirmLabel="Delete" />
      <ToastHost toast={toast} onClose={clearToast} />
    </div>
  )
}