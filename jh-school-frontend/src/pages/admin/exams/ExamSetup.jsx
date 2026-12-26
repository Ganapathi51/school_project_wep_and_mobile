import { useEffect, useMemo, useState } from 'react'
import { useOutletContext } from 'react-router-dom'
import { BookOpen, Edit, Eye, EyeOff, Lock, Plus, Trash2, Unlock, X } from 'lucide-react'
import { examAcademicYears, examSubjectsMaster, termName } from '../../../data/examData'
import { getClassesForBranch, getSectionsForClass } from '../../../data/examCatalogUtils'
import { useExamStore, addExamSetup, updateExamSetup, deleteExamSetup, publishReportCards } from '../../../data/examStore'
import {
  ConfirmDialog, EmptyState, Field, Modal, PageHeader, Panel, Paginator, SearchBox,
  StatusBadge, SummaryCard, ToastHost, inputClass, selectClass, useToast, Pill,
} from '../academic/AcademicUI'

const empty = { branchId:'', academicYear:'2026-2027', examTermId:'', examName:'', className:'', section:'', startDate:'', endDate:'', description:'', status:'Active', subjects:[] }

export function ExamSetup() {
  const outletCtx = useOutletContext() || {}
  const selectedBranch = outletCtx.selectedBranch || 'all'
  const store = useExamStore(outletCtx.branchesList)
  const { toast, notify, clearToast } = useToast()
  const [search,setSearch]=useState('')
  const [branchFilter,setBranchFilter]=useState(selectedBranch)
  const [yearFilter,setYearFilter]=useState('all')
  const [termFilter,setTermFilter]=useState('all')
  const [classFilter,setClassFilter]=useState('all')
  const [page,setPage]=useState(1)
  const [open,setOpen]=useState(false)
  const [editing,setEditing]=useState(null)
  const [form,setForm]=useState(empty)
  const [errors,setErrors]=useState({})
  const [confirm,setConfirm]=useState(null)
  const [subjDraft,setSubjDraft]=useState({subject:'',maxMarks:'',passMarks:'',duration:'',examType:'Theory'})
  const [publishing,setPublishing]=useState(false)
  const currentUser = outletCtx.currentUser || null
  const canPublishReports = !currentUser || currentUser.role === 'super_admin' || currentUser.role === 'admin'

  useEffect(()=>{ setBranchFilter(selectedBranch) },[selectedBranch])
  useEffect(()=>{setPage(1)},[search,branchFilter,yearFilter,termFilter,classFilter])

  const branchOpts = store.branches || []
  const yearOpts = store.academicYears?.length ? store.academicYears : examAcademicYears
  const defaultBranchId = selectedBranch !== 'all' ? selectedBranch : (branchOpts.length === 1 ? branchOpts[0].id : '')

  const termsForFilter = store.examTerms
  const filtered = useMemo(()=>{
    const q=search.trim().toLowerCase()
    return store.examSetups.filter(e=>{
      if(branchFilter!=='all' && e.branchId!==branchFilter) return false
      if(yearFilter!=='all' && e.academicYear!==yearFilter) return false
      if(termFilter!=='all' && e.examTermId!==termFilter) return false
      if(classFilter!=='all' && e.className!==classFilter) return false
      if(q && !`${e.examName} ${e.className}`.toLowerCase().includes(q)) return false
      return true
    })
  },[store.examSetups,search,branchFilter,yearFilter,termFilter,classFilter])

  const pageSize=8
  const paged=filtered.slice((page-1)*pageSize,page*pageSize)
  const bname=(id)=>branchOpts.find(b=>String(b.id)===String(id))?.name||id

  const openAdd=()=>{setEditing(null);setForm({...empty, branchId: defaultBranchId, academicYear: yearOpts[0] || empty.academicYear});setErrors({});setSubjDraft({subject:'',maxMarks:'',passMarks:'',duration:'',examType:'Theory'});setOpen(true)}
  const openEdit=(e)=>{setEditing(e);setForm({...e, subjects:[...(e.subjects||[])]});setErrors({});setOpen(true)}

  const addSubjectToForm=()=>{
    const sd=subjDraft
    const errs={}
    if(!sd.subject) errs.s='Subject required'
    if(sd.maxMarks===''||Number(sd.maxMarks)<=0) errs.m='Max marks > 0'
    if(sd.passMarks===''||Number(sd.passMarks)<0) errs.p='Pass marks required'
    if(Number(sd.passMarks)>Number(sd.maxMarks)) errs.p='Pass marks cannot exceed maximum'
    if(form.subjects.some(s=>s.subject===sd.subject)) errs.s='Subject already added'
    if(Object.keys(errs).length){ setErrors(p=>({...p, subj: Object.values(errs).join('. ')})); return }
    setForm(p=>({...p, subjects:[...p.subjects,{subject:sd.subject,maxMarks:Number(sd.maxMarks),passMarks:Number(sd.passMarks),duration:sd.duration,examType:sd.examType}]}))
    setSubjDraft({subject:'',maxMarks:'',passMarks:'',duration:'',examType:'Theory'})
    setErrors(p=>({...p, subj:null}))
  }
  const removeSubject=(idx)=>setForm(p=>({...p, subjects:p.subjects.filter((_,i)=>i!==idx)}))

  const validate=()=>{
    const e={}
    if(!form.branchId) e.branchId='Required'
    if(!form.academicYear) e.academicYear='Required'
    if(!form.examTermId) e.examTermId='Required'
    if(!form.examName.trim()) e.examName='Required'
    if(!form.className) e.className='Required'
    if(!form.startDate) e.startDate='Required'
    if(!form.endDate) e.endDate='Required'
    if(form.startDate && form.endDate && form.endDate < form.startDate) e.endDate='End date must not be before start date'
    const dup = store.examSetups.find(x=>x.id!==(editing?.id) && x.examTermId===form.examTermId && x.className===form.className && x.examName.trim().toLowerCase()===form.examName.trim().toLowerCase())
    if(dup) e.examName='Duplicate exam name within the same term and class'
    if(!form.subjects.length) e.subjects='Add at least one subject configuration'
    setErrors(e); return Object.keys(e).length===0
  }
  const save=()=>{
    if(!validate()){notify('Please fix validation errors','error');return}
    if(editing){updateExamSetup(editing.id,form);notify('Exam updated')}
    else {addExamSetup(form);notify('Exam created')}
    setOpen(false)
  }
  const doDelete=()=>{if(confirm){deleteExamSetup(confirm.id);notify('Exam deleted');setConfirm(null)}}

  const reportCfg = store.reportCardConfig || { enabled: false, mode: 'selected', publishedExamIds: [] }
  const handleToggleGlobalReportCards = async () => {
    setPublishing(true)
    try {
      const nextEnabled = !reportCfg.enabled
      const res = await publishReportCards({
        enabled: nextEnabled,
        mode: nextEnabled ? 'all' : reportCfg.mode,
      })
      notify(res.message || (nextEnabled ? 'Report cards published to parents' : 'Report cards hidden from parents'))
    } catch (err) {
      notify(err.message || 'Could not update report card visibility', 'error')
    } finally {
      setPublishing(false)
    }
  }

  const handleToggleExamPublish = async (exam) => {
    setPublishing(true)
    try {
      const currentlyVisible = Boolean(reportCfg.enabled && exam.reportCardPublished !== false && (reportCfg.mode === 'all' || reportCfg.publishedExamIds?.includes(exam.id) || exam.reportCardPublished === true))
      const res = await publishReportCards({
        examId: exam.id,
        examPublished: !currentlyVisible,
      })
      notify(res.message || (!currentlyVisible ? `Published ${exam.examName} report card` : `Hidden ${exam.examName} report card`))
    } catch (err) {
      notify(err.message || 'Could not toggle exam report card', 'error')
    } finally {
      setPublishing(false)
    }
  }

  const termOptionsForForm = store.examTerms.filter(t=>!form.branchId || t.branchId===form.branchId)
  const filterClassOpts = getClassesForBranch(store, branchFilter)
  const formClassOpts = getClassesForBranch(store, form.branchId)
  const sectionOpts = getSectionsForClass(store, form.branchId, form.className)
  const subjectOpts = store.subjectsMaster?.length ? store.subjectsMaster : examSubjectsMaster

  return (
    <div className="space-y-5">
      <PageHeader icon={BookOpen} title="Exam Setup" subtitle="Create and configure examinations with subject marks">
        <button onClick={openAdd} className="inline-flex items-center gap-2 rounded-xl bg-emerald-800 px-4 py-2.5 text-xs font-semibold text-white hover:bg-emerald-900"><Plus className="h-4 w-4"/>Add Exam</button>
      </PageHeader>

      <div className={`rounded-2xl border p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${reportCfg.enabled ? 'border-emerald-200 bg-emerald-50/70' : 'border-amber-200 bg-amber-50/70'}`}>
        <div className="flex items-start gap-3">
          <div className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${reportCfg.enabled ? 'bg-emerald-600 text-white' : 'bg-amber-600 text-white'}`}>
            {reportCfg.enabled ? <Unlock className="h-4 w-4" /> : <Lock className="h-4 w-4" />}
          </div>
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <h3 className="text-xs font-bold text-slate-900">Parent &amp; Student Report Card Portal</h3>
              <span className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${reportCfg.enabled ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-800'}`}>
                {reportCfg.enabled ? 'Published to Parents' : 'Hidden from Parents'}
              </span>
            </div>
            <p className="text-[11px] text-slate-600 mt-0.5">
              {reportCfg.enabled
                ? 'Parents and students can view report cards for published exams below.'
                : 'Report cards are currently locked. Parents cannot view marks until Admin enables publishing.'}
            </p>
          </div>
        </div>
        {canPublishReports && (
          <button
            type="button"
            disabled={publishing}
            onClick={handleToggleGlobalReportCards}
            className={`inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-bold text-white shadow-xs transition-colors disabled:opacity-60 ${reportCfg.enabled ? 'bg-slate-800 hover:bg-slate-900' : 'bg-emerald-700 hover:bg-emerald-800'}`}
          >
            {reportCfg.enabled ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
            {publishing ? 'Updating...' : (reportCfg.enabled ? 'Hide All Report Cards' : 'Publish All to Parents')}
          </button>
        )}
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <SummaryCard label="Total Exams" value={store.examSetups.length} icon={BookOpen} tone="emerald" />
        <SummaryCard label="Active Exams" value={store.examSetups.filter(e=>e.status==='Active').length} icon={BookOpen} tone="blue" />
        <SummaryCard label="Configured Subjects" value={store.examSetups.reduce((s,e)=>s+(e.subjects?.length||0),0)} icon={BookOpen} tone="slate" />
      </div>

      <Panel className="p-4">
        <div className="grid grid-cols-1 md:grid-cols-5 gap-3">
          <SearchBox value={search} onChange={setSearch} placeholder="Search exam..." />
          <select value={branchFilter} onChange={e=>{setBranchFilter(e.target.value); setClassFilter('all')}} className={selectClass}><option value="all">All Branches</option>{branchOpts.map(b=><option key={b.id} value={b.id}>{b.name}</option>)}</select>
          <select value={yearFilter} onChange={e=>setYearFilter(e.target.value)} className={selectClass}><option value="all">All Years</option>{yearOpts.map(y=><option key={y}>{y}</option>)}</select>
          <select value={termFilter} onChange={e=>setTermFilter(e.target.value)} className={selectClass}><option value="all">All Terms</option>{termsForFilter.map(t=><option key={t.id} value={t.id}>{t.name}</option>)}</select>
          <select value={classFilter} onChange={e=>setClassFilter(e.target.value)} className={selectClass}><option value="all">All Classes</option>{filterClassOpts.map(c=><option key={c}>{c}</option>)}</select>
        </div>
      </Panel>

      <Panel>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs min-w-[1000px]">
            <thead className="bg-slate-50 text-slate-600 border-b border-slate-200"><tr>
              <th className="p-3">Exam Name</th><th className="p-3">Exam Term</th><th className="p-3">Academic Year</th><th className="p-3">Class</th><th className="p-3">Subjects</th><th className="p-3">Status</th><th className="p-3">Parent Portal</th><th className="p-3 text-right">Actions</th>
            </tr></thead>
            <tbody className="divide-y divide-slate-100">
              {paged.length===0 && <tr><td colSpan={8}><EmptyState title="No exams found" message="Create an exam using Exam Setup." /></td></tr>}
              {paged.map(e=>{
                const isExamPublished = Boolean(reportCfg.enabled && (reportCfg.mode === 'all' ? e.reportCardPublished !== false : (e.reportCardPublished === true || reportCfg.publishedExamIds?.includes(e.id))))
                return (
                <tr key={e.id} className="hover:bg-slate-50/70">
                  <td className="p-3 font-semibold text-slate-900">{e.examName}<div className="text-[10px] text-slate-500">{bname(e.branchId)}</div></td>
                  <td className="p-3">{termName(e.examTermId, store.examTerms)}</td>
                  <td className="p-3">{e.academicYear}</td>
                  <td className="p-3">{e.className}{e.section?` - ${e.section}`:''}</td>
                  <td className="p-3"><div className="flex flex-wrap gap-1">{(e.subjects||[]).map(s=><Pill key={s.subject} tone="blue">{s.subject}</Pill>)}</div></td>
                  <td className="p-3"><StatusBadge status={e.status} /></td>
                  <td className="p-3">
                    {canPublishReports ? (
                      <button
                        type="button"
                        disabled={publishing}
                        onClick={() => handleToggleExamPublish(e)}
                        className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[10.5px] font-bold border transition-colors ${isExamPublished ? 'bg-emerald-50 text-emerald-700 border-emerald-200 hover:bg-emerald-100' : 'bg-amber-50 text-amber-800 border-amber-200 hover:bg-amber-100'}`}
                      >
                        {isExamPublished ? <Unlock className="h-3 w-3" /> : <Lock className="h-3 w-3" />}
                        {isExamPublished ? 'Published' : 'Hidden'}
                      </button>
                    ) : (
                      <span className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[10.5px] font-bold ${isExamPublished ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-100 text-slate-600'}`}>
                        {isExamPublished ? 'Published' : 'Hidden'}
                      </span>
                    )}
                  </td>
                  <td className="p-3"><div className="flex justify-end gap-1">
                    <button onClick={()=>openEdit(e)} className="p-1.5 rounded-lg hover:bg-slate-100 text-blue-700"><Edit className="h-4 w-4"/></button>
                    <button onClick={()=>setConfirm(e)} className="p-1.5 rounded-lg hover:bg-rose-50 text-rose-600"><Trash2 className="h-4 w-4"/></button>
                  </div></td>
                </tr>
              )})}
            </tbody>
          </table>
        </div>
        <Paginator page={page} setPage={setPage} total={filtered.length} pageSize={pageSize} label="exams" />
      </Panel>

      <Modal open={open} onClose={()=>setOpen(false)} title={editing?'Edit Exam':'Add Exam'} icon={BookOpen} size="xl"
        footer={<><button onClick={()=>setOpen(false)} className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-bold text-slate-600">Cancel</button><button onClick={save} className="rounded-xl bg-emerald-800 px-4 py-2 text-xs font-bold text-white">Save Exam</button></>}>
        <div className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <Field label="Branch" required error={errors.branchId}><select value={form.branchId} onChange={e=>setForm(p=>({...p,branchId:e.target.value, examTermId:'', className:'', section:''}))} className={selectClass}><option value="">Select</option>{branchOpts.map(b=><option key={b.id} value={b.id}>{b.name}</option>)}</select></Field>
            <Field label="Academic Year" required error={errors.academicYear}><select value={form.academicYear} onChange={e=>setForm(p=>({...p,academicYear:e.target.value, examTermId:''}))} className={selectClass}>{yearOpts.map(y=><option key={y}>{y}</option>)}</select></Field>
            <Field label="Exam Term" required error={errors.examTermId}><select value={form.examTermId} onChange={e=>setForm(p=>({...p,examTermId:e.target.value}))} className={selectClass}><option value="">Select</option>{termOptionsForForm.filter(t=>!form.academicYear||t.academicYear===form.academicYear).map(t=><option key={t.id} value={t.id}>{t.name}</option>)}</select></Field>
            <Field label="Exam Name" required error={errors.examName} className="sm:col-span-2"><input value={form.examName} onChange={e=>setForm(p=>({...p,examName:e.target.value}))} className={inputClass}/></Field>
            <Field label="Class" required error={errors.className}><select value={form.className} onChange={e=>setForm(p=>({...p,className:e.target.value, section:''}))} className={selectClass}><option value="">Select</option>{formClassOpts.map(c=><option key={c}>{c}</option>)}</select></Field>
            <Field label="Section (optional)"><select value={form.section} onChange={e=>setForm(p=>({...p,section:e.target.value}))} className={selectClass}><option value="">All/None</option>{sectionOpts.map(s=><option key={s}>{s}</option>)}</select></Field>
            <Field label="Exam Start Date" required error={errors.startDate}><input type="date" value={form.startDate} onChange={e=>setForm(p=>({...p,startDate:e.target.value}))} className={inputClass}/></Field>
            <Field label="Exam End Date" required error={errors.endDate}><input type="date" value={form.endDate} onChange={e=>setForm(p=>({...p,endDate:e.target.value}))} className={inputClass}/></Field>
            <Field label="Status"><select value={form.status} onChange={e=>setForm(p=>({...p,status:e.target.value}))} className={selectClass}><option>Active</option><option>Inactive</option></select></Field>
            <Field label="Description" className="sm:col-span-3"><textarea rows={2} value={form.description} onChange={e=>setForm(p=>({...p,description:e.target.value}))} className={inputClass}/></Field>
          </div>

          <div className="rounded-xl border border-slate-200 p-3 space-y-3">
            <div className="flex items-center justify-between"><h4 className="text-xs font-bold text-slate-900">Subject Configuration</h4>{errors.subjects && <span className="text-[10px] text-rose-600 font-semibold">{errors.subjects}</span>}</div>
            <div className="grid grid-cols-2 sm:grid-cols-6 gap-2 items-end">
              <Field label="Subject"><select value={subjDraft.subject} onChange={e=>setSubjDraft(p=>({...p,subject:e.target.value}))} className={selectClass}><option value="">Select</option>{subjectOpts.map(s=><option key={s}>{s}</option>)}</select></Field>
              <Field label="Max Marks"><input type="number" min="1" value={subjDraft.maxMarks} onChange={e=>setSubjDraft(p=>({...p,maxMarks:e.target.value}))} className={inputClass}/></Field>
              <Field label="Pass Marks"><input type="number" min="0" value={subjDraft.passMarks} onChange={e=>setSubjDraft(p=>({...p,passMarks:e.target.value}))} className={inputClass}/></Field>
              <Field label="Duration"><input value={subjDraft.duration} onChange={e=>setSubjDraft(p=>({...p,duration:e.target.value}))} className={inputClass} placeholder="e.g. 2 hrs"/></Field>
              <Field label="Exam Type"><select value={subjDraft.examType} onChange={e=>setSubjDraft(p=>({...p,examType:e.target.value}))} className={selectClass}><option>Theory</option><option>Practical</option><option>Both</option></select></Field>
              <button type="button" onClick={addSubjectToForm} className="rounded-xl bg-slate-900 text-white px-3 py-2 text-xs font-semibold h-fit">Add Subject</button>
            </div>
            {errors.subj && <div className="text-[10px] text-rose-600 font-semibold">{errors.subj}</div>}
            <div className="overflow-x-auto">
              <table className="w-full text-xs text-left"><thead className="bg-slate-50 text-slate-600"><tr><th className="p-2">Subject</th><th className="p-2">Max</th><th className="p-2">Pass</th><th className="p-2">Duration</th><th className="p-2">Type</th><th className="p-2"></th></tr></thead>
              <tbody className="divide-y divide-slate-100">{form.subjects.map((s,i)=>(<tr key={s.subject}><td className="p-2 font-medium">{s.subject}</td><td className="p-2">{s.maxMarks}</td><td className="p-2">{s.passMarks}</td><td className="p-2">{s.duration}</td><td className="p-2">{s.examType}</td><td className="p-2 text-right"><button onClick={()=>removeSubject(i)} className="text-rose-600 p-1"><X className="h-3.5 w-3.5"/></button></td></tr>))}{form.subjects.length===0 && <tr><td colSpan={6} className="p-3 text-center text-slate-400">No subjects added</td></tr>}</tbody></table>
            </div>
          </div>
        </div>
      </Modal>

      <ConfirmDialog open={!!confirm} onClose={()=>setConfirm(null)} onConfirm={doDelete} title="Delete Exam?" message={confirm?`Delete "${confirm.examName}"? Related schedules, distributions and marks will be removed.`:''} confirmLabel="Delete" />
      <ToastHost toast={toast} onClose={clearToast} />
    </div>
  )
}