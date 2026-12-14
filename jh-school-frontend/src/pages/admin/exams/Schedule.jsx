import { useEffect, useMemo, useState } from 'react'
import { CalendarDays, Download, Edit, Plus, Printer, Search, Trash2 } from 'lucide-react'
import { Link, useOutletContext } from 'react-router-dom'
import { examAcademicYears, calcDuration, hallName, termName, examName } from '../../../data/examData'
import { getClassesForBranch, getSectionsForClass } from '../../../data/examCatalogUtils'
import { useExamStore, updateSchedule, deleteSchedule } from '../../../data/examStore'
import { downloadTableCsv, openTablePrint } from '../../../lib/tableExport'
import {
  ConfirmDialog, EmptyState, Field, Modal, PageHeader, Panel, Paginator, SearchBox,
  SummaryCard, ToastHost, inputClass, selectClass, useToast,
} from '../academic/AcademicUI'

export function Schedule() {
  const outletCtx = useOutletContext() || {}
  const selectedBranch = outletCtx.selectedBranch || 'all'
  const store = useExamStore(outletCtx.branchesList)
  const { toast, notify, clearToast } = useToast()
  const [filters, setFilters] = useState({ branchId: selectedBranch, academicYear:'all', examTermId:'all', examId:'all', className:'all', section:'all' })
  const [search, setSearch] = useState('')
  const [page, setPage] = useState(1)
  const [editing, setEditing] = useState(null)
  const [form, setForm] = useState(null)
  const [errors, setErrors] = useState({})
  const [confirm, setConfirm] = useState(null)

  useEffect(() => {
    setFilters((p) => ({ ...p, branchId: selectedBranch, examTermId: 'all', examId: 'all', className: 'all', section: 'all' }))
  }, [selectedBranch])

  const terms = filters.branchId==='all' ? store.examTerms : store.examTerms.filter(t=>t.branchId===filters.branchId)
  const exams = store.examSetups.filter(e=> (filters.examTermId==='all'||e.examTermId===filters.examTermId) && (filters.branchId==='all'||e.branchId===filters.branchId))

  const filtered = useMemo(()=>{
    const q = search.trim().toLowerCase()
    return store.schedules.filter(s=>{
      if(filters.branchId!=='all' && s.branchId!==filters.branchId) return false
      if(filters.academicYear!=='all' && s.academicYear!==filters.academicYear) return false
      if(filters.examTermId!=='all' && s.examTermId!==filters.examTermId) return false
      if(filters.examId!=='all' && s.examId!==filters.examId) return false
      if(filters.className!=='all' && s.className!==filters.className) return false
      if(filters.section!=='all' && s.section!==filters.section) return false
      if(q){ const en=examName(s.examId, store.examSetups).toLowerCase(); if(!en.includes(q) && !s.subject.toLowerCase().includes(q)) return false }
      return true
    }).sort((a,b)=> (a.examDate+a.startTime).localeCompare(b.examDate+b.startTime))
  },[store.schedules, store.examSetups, filters, search])

  const pageSize=10
  const paged = filtered.slice((page-1)*pageSize,page*pageSize)

  const openEdit=(s)=>{
    setEditing(s)
    setForm({...s})
    setErrors({})
  }
  const validate=()=>{
    const e={}
    if(!form.subject) e.subject='Required'
    if(!form.examDate) e.examDate='Required'
    if(!form.startTime) e.startTime='Required'
    if(!form.endTime) e.endTime='Required'
    if(form.startTime && form.endTime && form.endTime <= form.startTime) e.endTime='End time must be after start time'
    const term = store.examTerms.find(t=>t.id===form.examTermId)
    if(term && form.examDate && (form.examDate < term.startDate || form.examDate > term.endDate)) e.examDate='Exam date must be within the configured exam term dates'
    const dup = store.schedules.find(sc=>sc.id!==form.id && sc.examId===form.examId && sc.className===form.className && (sc.section||'')===(form.section||'') && sc.subject===form.subject && sc.examDate===form.examDate)
    if(dup) e.duplicate='Duplicate schedule for same exam, class, section, subject and date'
    const hallConflict = store.schedules.find(sc=>sc.id!==form.id && sc.hallId && sc.hallId===form.hallId && sc.examDate===form.examDate && !(form.endTime <= sc.startTime || form.startTime >= sc.endTime))
    if(hallConflict) e.hall='Hall time conflict detected'
    const subjConflict = store.schedules.find(sc=>sc.id!==form.id && sc.examId===form.examId && sc.className===form.className && (sc.section||'')===(form.section||'') && sc.examDate===form.examDate && sc.subject!==form.subject && !(form.endTime <= sc.startTime || form.startTime >= sc.endTime))
    if(subjConflict) e.subjectConflict='Subject schedule conflict for the same class and section'
    setErrors(e); return Object.keys(e).length===0
  }
  const saveEdit=()=>{
    if(!validate()){notify('Please fix validation errors','error');return}
    updateSchedule(editing.id,{...form, duration: calcDuration(form.startTime, form.endTime)})
    notify('Schedule updated'); setEditing(null)
  }
  const doDelete=()=>{ if(confirm){ deleteSchedule(confirm.id); notify('Schedule deleted'); setConfirm(null)} }

  const examForForm = editing ? store.examSetups.find(e=>e.id===form?.examId) : null
  const subjectsForForm = examForForm?.subjects?.map(s=>s.subject) || []
  const hallsForForm = store.examHalls.filter(h=>h.branchId===form?.branchId && h.status==='Active')

  const branchOpts = store.branches || []
  const yearOpts = store.academicYears?.length ? store.academicYears : examAcademicYears
  const classOpts = getClassesForBranch(store, filters.branchId)
  const sectionOpts = getSectionsForClass(store, filters.branchId, filters.className === 'all' ? '' : filters.className)
  const todayIso = new Date().toISOString().slice(0, 10)

  const scheduleRowsForExport = () => [
    ['Date', 'Exam', 'Term', 'Subject', 'Class/Section', 'Start', 'End', 'Duration', 'Hall'],
    ...filtered.map((s) => [
      s.examDate,
      examName(s.examId, store.examSetups),
      termName(s.examTermId, store.examTerms),
      s.subject,
      `${s.className}${s.section ? ` - ${s.section}` : ''}`,
      s.startTime,
      s.endTime,
      s.duration,
      s.hallId ? hallName(s.hallId, store.examHalls) : '-',
    ]),
  ]

  const exportScheduleCsv = () => {
    if (!filtered.length) { notify('No schedules to export', 'error'); return }
    downloadTableCsv('exam-schedules.csv', scheduleRowsForExport())
    notify('Exam schedules exported to CSV')
  }

  const printSchedule = () => {
    if (!filtered.length) { notify('No schedules to print', 'error'); return }
    openTablePrint('Exam Schedule Timetable', scheduleRowsForExport())
  }

  return (
    <div className="space-y-5">
      <PageHeader icon={CalendarDays} title="Exam Schedule" subtitle="View and build examination timetables automatically or manually">
        <button onClick={exportScheduleCsv} className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"><Download className="h-3.5 w-3.5"/>CSV</button>
        <button onClick={printSchedule} className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"><Printer className="h-3.5 w-3.5"/>Print</button>
        <Link to="/admin/exams/add-schedule" className="inline-flex items-center gap-2 rounded-xl bg-emerald-800 px-4 py-2.5 text-xs font-semibold text-white hover:bg-emerald-900"><Plus className="h-4 w-4"/>Create Schedule (Auto / Manual)</Link>
      </PageHeader>

      <Panel className="p-4">
        <div className="grid grid-cols-1 md:grid-cols-4 lg:grid-cols-7 gap-3 text-xs">
          <SearchBox value={search} onChange={setSearch} placeholder="Search exam or subject..." />
          <select value={filters.branchId} onChange={e=>setFilters(p=>({...p,branchId:e.target.value,examTermId:'all',examId:'all',className:'all',section:'all'}))} className={selectClass}><option value="all">All Branches</option>{branchOpts.map(b=><option key={b.id} value={b.id}>{b.name}</option>)}</select>
          <select value={filters.academicYear} onChange={e=>setFilters(p=>({...p,academicYear:e.target.value}))} className={selectClass}><option value="all">All Years</option>{yearOpts.map(y=><option key={y}>{y}</option>)}</select>
          <select value={filters.examTermId} onChange={e=>setFilters(p=>({...p,examTermId:e.target.value,examId:'all'}))} className={selectClass}><option value="all">All Terms</option>{terms.map(t=><option key={t.id} value={t.id}>{t.name}</option>)}</select>
          <select value={filters.examId} onChange={e=>setFilters(p=>({...p,examId:e.target.value}))} className={selectClass}><option value="all">All Exams</option>{exams.map(e=><option key={e.id} value={e.id}>{e.examName}</option>)}</select>
          <select value={filters.className} onChange={e=>setFilters(p=>({...p,className:e.target.value,section:'all'}))} className={selectClass}><option value="all">All Classes</option>{classOpts.map(c=><option key={c}>{c}</option>)}</select>
          <select value={filters.section} onChange={e=>setFilters(p=>({...p,section:e.target.value}))} className={selectClass}><option value="all">All Sections</option>{sectionOpts.map(s=><option key={s}>{s}</option>)}</select>
        </div>
      </Panel>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <SummaryCard label="Total Schedules" value={store.schedules.length} icon={CalendarDays} tone="emerald" />
        <SummaryCard label="Filtered Results" value={filtered.length} icon={CalendarDays} tone="blue" />
        <SummaryCard label="Upcoming (by date)" value={filtered.filter(s=>s.examDate>=todayIso).length} icon={CalendarDays} tone="slate" />
      </div>

      <Panel>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs min-w-[1000px]">
            <thead className="bg-slate-50 text-slate-600 border-b border-slate-200"><tr>
              <th className="p-3">Date</th><th className="p-3">Exam</th><th className="p-3">Subject</th><th className="p-3">Class/Section</th><th className="p-3">Start</th><th className="p-3">End</th><th className="p-3">Duration</th><th className="p-3">Exam Hall</th><th className="p-3 text-right">Actions</th>
            </tr></thead>
            <tbody className="divide-y divide-slate-100">
              {paged.length===0 && <tr><td colSpan={9}><EmptyState title="No schedules found" message="Add schedules or adjust filters." action={<Link to="/admin/exams/add-schedule" className="text-emerald-800 font-semibold">Add Schedule</Link>} /></td></tr>}
              {paged.map(s=>(
                <tr key={s.id} className="hover:bg-slate-50/70">
                  <td className="p-3 font-medium">{s.examDate}</td>
                  <td className="p-3">{examName(s.examId, store.examSetups)}<div className="text-[10px] text-slate-500">{termName(s.examTermId, store.examTerms)}</div></td>
                  <td className="p-3 font-semibold text-slate-900">{s.subject}</td>
                  <td className="p-3">{s.className}{s.section?` - ${s.section}`:''}</td>
                  <td className="p-3">{s.startTime}</td><td className="p-3">{s.endTime}</td><td className="p-3">{s.duration}</td>
                  <td className="p-3">{s.hallId?hallName(s.hallId, store.examHalls):'-'}</td>
                  <td className="p-3"><div className="flex justify-end gap-1">
                    <button onClick={()=>openEdit(s)} className="p-1.5 rounded-lg hover:bg-slate-100 text-blue-700"><Edit className="h-4 w-4"/></button>
                    <button onClick={()=>setConfirm(s)} className="p-1.5 rounded-lg hover:bg-rose-50 text-rose-600"><Trash2 className="h-4 w-4"/></button>
                  </div></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <Paginator page={page} setPage={setPage} total={filtered.length} pageSize={pageSize} label="schedules" />
      </Panel>

      <Modal open={!!editing} onClose={()=>setEditing(null)} title="Edit Schedule" icon={CalendarDays} size="lg"
        footer={<><button onClick={()=>setEditing(null)} className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-bold text-slate-600">Cancel</button><button onClick={saveEdit} className="rounded-xl bg-emerald-800 px-4 py-2 text-xs font-bold text-white">Save Changes</button></>}>
        {form && <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
          <Field label="Subject" required error={errors.subject}><select value={form.subject} onChange={e=>setForm(p=>({...p,subject:e.target.value}))} className={selectClass}><option value="">Select</option>{subjectsForForm.map(s=><option key={s}>{s}</option>)}</select></Field>
          <Field label="Exam Date" required error={errors.examDate}><input type="date" value={form.examDate} onChange={e=>setForm(p=>({...p,examDate:e.target.value}))} className={inputClass}/></Field>
          <Field label="Start Time" required error={errors.startTime}><input type="time" value={form.startTime} onChange={e=>{const v=e.target.value; setForm(p=>({...p,startTime:v,duration:calcDuration(v,p.endTime)}))}} className={inputClass}/></Field>
          <Field label="End Time" required error={errors.endTime}><input type="time" value={form.endTime} onChange={e=>{const v=e.target.value; setForm(p=>({...p,endTime:v,duration:calcDuration(p.startTime,v)}))}} className={inputClass}/></Field>
          <Field label="Duration"><input value={form.duration||calcDuration(form.startTime,form.endTime)} readOnly className={inputClass}/></Field>
          <Field label="Exam Hall" error={errors.hall}><select value={form.hallId||''} onChange={e=>setForm(p=>({...p,hallId:e.target.value}))} className={selectClass}><option value="">Select</option>{hallsForForm.map(h=><option key={h.id} value={h.id}>{h.hallName} ({h.hallNumber})</option>)}</select></Field>
          <Field label="Max Marks"><input type="number" value={form.maxMarks||''} onChange={e=>setForm(p=>({...p,maxMarks:e.target.value}))} className={inputClass}/></Field>
          <Field label="Instructions" className="sm:col-span-2"><input value={form.instructions||''} onChange={e=>setForm(p=>({...p,instructions:e.target.value}))} className={inputClass}/></Field>
          {(errors.duplicate||errors.hall||errors.subjectConflict) && <div className="sm:col-span-2 text-rose-600 font-semibold space-y-0.5">{errors.duplicate&&<div>{errors.duplicate}</div>}{errors.hall&&<div>{errors.hall}</div>}{errors.subjectConflict&&<div>{errors.subjectConflict}</div>}</div>}
        </div>}
      </Modal>

      <ConfirmDialog open={!!confirm} onClose={()=>setConfirm(null)} onConfirm={doDelete} title="Delete Schedule?" message="This schedule entry will be removed." confirmLabel="Delete" />
      <ToastHost toast={toast} onClose={clearToast} />
    </div>
  )
}