import { useEffect, useMemo, useState } from 'react'
import { useOutletContext } from 'react-router-dom'
import { Award, Edit, Plus, Trash2 } from 'lucide-react'
import { examAcademicYears } from '../../../data/examData'
import { useExamStore, addGradeRange, updateGradeRange, deleteGradeRange } from '../../../data/examStore'
import {
  ConfirmDialog, EmptyState, Field, Modal, PageHeader, Panel, Paginator, SearchBox,
  StatusBadge, SummaryCard, ToastHost, inputClass, selectClass, useToast, Pill,
} from '../academic/AcademicUI'

const empty = { branchId: 'all', academicYear: '2026-2027', gradeName: '', min: '', max: '', gradePoint: '', description: '', resultStatus: 'Pass' }

export function GradesRange() {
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

  useEffect(()=>{ setBranchFilter(selectedBranch) },[selectedBranch])
  useEffect(()=>{setPage(1)},[search,branchFilter,yearFilter])

  const filtered = useMemo(()=>{
    const q = search.trim().toLowerCase()
    return store.gradeRanges.filter(g=>{
      if (branchFilter==='all-scope' && g.branchId!=='all') return false
      if (branchFilter!=='all' && branchFilter!=='all-scope' && g.branchId!==branchFilter) return false
      if (yearFilter!=='all' && g.academicYear!==yearFilter) return false
      if (q && !`${g.gradeName} ${g.description}`.toLowerCase().includes(q)) return false
      return true
    }).sort((a,b)=>b.max - a.max)
  },[store.gradeRanges, search, branchFilter, yearFilter])

  const pageSize=10
  const paged = filtered.slice((page-1)*pageSize,page*pageSize)
  const branchOpts = store.branches || []
  const yearOpts = store.academicYears?.length ? store.academicYears : examAcademicYears
  const bname = (id) => id==='all' ? 'All Branches' : (branchOpts.find(b=>String(b.id)===String(id))?.name||id)

  const openAdd=()=>{setEditing(null);setForm({...empty, branchId: selectedBranch, academicYear: yearOpts[0] || empty.academicYear});setErrors({});setOpen(true)}
  const openEdit=(g)=>{setEditing(g);setForm({...g});setErrors({});setOpen(true)}

  const validate=()=>{
    const e={}
    if(!form.gradeName.trim()) e.gradeName='Grade name is required'
    if(form.min===''||isNaN(Number(form.min))) e.min='Minimum % required'
    if(form.max===''||isNaN(Number(form.max))) e.max='Maximum % required'
    const min=Number(form.min), max=Number(form.max)
    if(!isNaN(min)&&!isNaN(max)){
      if(min<0||max>100) e.range='Percentages must be between 0 and 100'
      if(min>max) e.range='Minimum percentage cannot exceed maximum percentage'
      // overlap check for same branch scope and year
      const overlap = store.gradeRanges.find(g=> g.id!==(editing?.id) && g.academicYear===form.academicYear && (g.branchId===form.branchId || g.branchId==='all' || form.branchId==='all') && !(max < g.min || min > g.max))
      if(overlap) e.range=`Overlaps with grade "${overlap.gradeName}" (${overlap.min}-${overlap.max})`
    }
    setErrors(e); return Object.keys(e).length===0
  }

  const save=()=>{
    if(!validate()){notify('Please fix validation errors','error');return}
    const payload={...form, min:Number(form.min), max:Number(form.max)}
    if(editing){updateGradeRange(editing.id,payload);notify('Grade range updated')}
    else {addGradeRange(payload);notify('Grade range added')}
    setOpen(false)
  }
  const doDelete=()=>{if(confirm){deleteGradeRange(confirm.id);notify('Grade range deleted');setConfirm(null)}}

  return (
    <div className="space-y-5">
      <PageHeader icon={Award} title="Grades Range" subtitle="Configure grade ranges and result descriptions per academic year">
        <button onClick={openAdd} className="inline-flex items-center gap-2 rounded-xl bg-emerald-800 px-4 py-2.5 text-xs font-semibold text-white hover:bg-emerald-900"><Plus className="h-4 w-4"/>Add Grade Range</button>
      </PageHeader>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <SummaryCard label="Total Grade Ranges" value={store.gradeRanges.length} icon={Award} tone="emerald" />
        <SummaryCard label="Pass Grades" value={store.gradeRanges.filter(g=>g.resultStatus==='Pass').length} icon={Award} tone="blue" />
        <SummaryCard label="Fail Grades" value={store.gradeRanges.filter(g=>g.resultStatus==='Fail').length} icon={Award} tone="rose" />
      </div>

      <Panel className="p-4">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
          <SearchBox value={search} onChange={setSearch} placeholder="Search grade..." />
          <select value={branchFilter} onChange={e=>setBranchFilter(e.target.value)} className={selectClass}><option value="all">All Branches</option><option value="all-scope">All (Scope)</option>{branchOpts.map(b=><option key={b.id} value={b.id}>{b.name}</option>)}</select>
          <select value={yearFilter} onChange={e=>setYearFilter(e.target.value)} className={selectClass}><option value="all">All Academic Years</option>{yearOpts.map(y=><option key={y}>{y}</option>)}</select>
          <button onClick={()=>{setSearch('');setBranchFilter('all');setYearFilter('all')}} className="rounded-xl border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50">Reset</button>
        </div>
      </Panel>

      <Panel>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs min-w-[950px]">
            <thead className="bg-slate-50 text-slate-600 border-b border-slate-200"><tr>
              <th className="p-3">Grade</th><th className="p-3">Min %</th><th className="p-3">Max %</th><th className="p-3">Grade Point</th><th className="p-3">Branch</th><th className="p-3">Academic Year</th><th className="p-3">Description</th><th className="p-3">Result</th><th className="p-3 text-right">Actions</th>
            </tr></thead>
            <tbody className="divide-y divide-slate-100">
              {paged.length===0 && <tr><td colSpan={9}><EmptyState title="No grade ranges found" message="Add grade ranges or adjust filters." /></td></tr>}
              {paged.map(g=>(
                <tr key={g.id} className="hover:bg-slate-50/70">
                  <td className="p-3 font-bold text-slate-900">{g.gradeName}</td>
                  <td className="p-3">{g.min}</td><td className="p-3">{g.max}</td>
                  <td className="p-3">{g.gradePoint||'-'}</td>
                  <td className="p-3">{bname(g.branchId)}</td>
                  <td className="p-3">{g.academicYear}</td>
                  <td className="p-3 text-slate-600">{g.description}</td>
                  <td className="p-3"><Pill tone={g.resultStatus==='Pass'?'emerald':'rose'}>{g.resultStatus}</Pill></td>
                  <td className="p-3"><div className="flex justify-end gap-1">
                    <button onClick={()=>openEdit(g)} className="p-1.5 rounded-lg hover:bg-slate-100 text-blue-700"><Edit className="h-4 w-4"/></button>
                    <button onClick={()=>setConfirm(g)} className="p-1.5 rounded-lg hover:bg-rose-50 text-rose-600"><Trash2 className="h-4 w-4"/></button>
                  </div></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <Paginator page={page} setPage={setPage} total={filtered.length} pageSize={pageSize} label="grades" />
      </Panel>

      <Modal open={open} onClose={()=>setOpen(false)} title={editing?'Edit Grade Range':'Add Grade Range'} icon={Award}
        footer={<><button onClick={()=>setOpen(false)} className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-bold text-slate-600">Cancel</button><button onClick={save} className="rounded-xl bg-emerald-800 px-4 py-2 text-xs font-bold text-white">Save</button></>}>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <Field label="Branch" required><select value={form.branchId} onChange={e=>setForm(p=>({...p,branchId:e.target.value}))} className={selectClass}><option value="all">All Branches</option>{branchOpts.map(b=><option key={b.id} value={b.id}>{b.name}</option>)}</select></Field>
          <Field label="Academic Year" required><select value={form.academicYear} onChange={e=>setForm(p=>({...p,academicYear:e.target.value}))} className={selectClass}>{yearOpts.map(y=><option key={y}>{y}</option>)}</select></Field>
          <Field label="Grade Name" required error={errors.gradeName}><input value={form.gradeName} onChange={e=>setForm(p=>({...p,gradeName:e.target.value}))} className={inputClass}/></Field>
          <Field label="Grade Point (optional)"><input value={form.gradePoint} onChange={e=>setForm(p=>({...p,gradePoint:e.target.value}))} className={inputClass}/></Field>
          <Field label="Minimum Percentage" required error={errors.min}><input type="number" min="0" max="100" value={form.min} onChange={e=>setForm(p=>({...p,min:e.target.value}))} className={inputClass}/></Field>
          <Field label="Maximum Percentage" required error={errors.max}><input type="number" min="0" max="100" value={form.max} onChange={e=>setForm(p=>({...p,max:e.target.value}))} className={inputClass}/></Field>
          {errors.range && <div className="sm:col-span-2 text-[11px] font-semibold text-rose-600">{errors.range}</div>}
          <Field label="Result Status"><select value={form.resultStatus} onChange={e=>setForm(p=>({...p,resultStatus:e.target.value}))} className={selectClass}><option>Pass</option><option>Fail</option></select></Field>
          <Field label="Description" className="sm:col-span-2"><input value={form.description} onChange={e=>setForm(p=>({...p,description:e.target.value}))} className={inputClass}/></Field>
        </div>
      </Modal>

      <ConfirmDialog open={!!confirm} onClose={()=>setConfirm(null)} onConfirm={doDelete} title="Delete Grade Range?" message={confirm?`Delete grade "${confirm.gradeName}"?` : ''} confirmLabel="Delete" />
      <ToastHost toast={toast} onClose={clearToast} />
    </div>
  )
}