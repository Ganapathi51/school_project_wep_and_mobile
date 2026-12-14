import { useEffect, useMemo, useState } from 'react'
import { useOutletContext } from 'react-router-dom'
import { ArrowRightLeft, Edit, Plus, Printer, Trash2, Users } from 'lucide-react'
import { examAcademicYears, hallName, termName, examName } from '../../../data/examData'
import { getClassesForBranch, getSectionsForClass } from '../../../data/examCatalogUtils'
import { useExamStore, addDistribution, updateDistribution, deleteDistribution } from '../../../data/examStore'
import { openTablePrint } from '../../../lib/tableExport'
import {
  ConfirmDialog, EmptyState, Field, Modal, PageHeader, Panel, SummaryCard, ToastHost,
  inputClass, selectClass, useToast, Pill,
} from '../academic/AcademicUI'

export function Distribution() {
  const outletCtx = useOutletContext() || {}
  const selectedBranch = outletCtx.selectedBranch || 'all'
  const store = useExamStore(outletCtx.branchesList)
  const { toast, notify, clearToast } = useToast()
  const [f,setF]=useState({ branchId: selectedBranch !== 'all' ? selectedBranch : '', academicYear:'2026-2027', examTermId:'', examId:'', className:'', section:'', hallId:'', examDate:'', capacity:'' })
  const [selected,setSelected]=useState([])
  const [editingId,setEditingId]=useState(null)
  const [confirm,setConfirm]=useState(null)

  useEffect(() => {
    if (selectedBranch !== 'all') {
      setF((p) => (p.branchId === selectedBranch ? p : { ...p, branchId: selectedBranch, examTermId: '', examId: '', className: '', section: '', hallId: '' }))
    }
  }, [selectedBranch])

  const terms = store.examTerms.filter(t=>t.branchId===f.branchId && t.academicYear===f.academicYear)
  const exams = store.examSetups.filter(e=>e.branchId===f.branchId && e.academicYear===f.academicYear && e.examTermId===f.examTermId)
  const halls = store.examHalls.filter(h=>h.branchId===f.branchId && h.status==='Active')
  const selectedHall = halls.find(h=>h.id===f.hallId)
  const hallCapacity = Number(f.capacity) || selectedHall?.capacity || 0

  const studentsSource = store.students || []
  const studentsPool = useMemo(()=> studentsSource.filter(s=>
    (!f.branchId || s.branchId===f.branchId) &&
    (!f.className || s.className===f.className) &&
    (!f.section || s.section===f.section) && s.status!=='Deactivated'
  ),[studentsSource, f.branchId, f.className, f.section])

  // distributions for selected exam
  const examDistributions = store.distributions.filter(d=>d.examId===f.examId)
  const assignedInExam = new Set(examDistributions.flatMap(d=>d.studentIds||[]))
  const totalStudents = studentsPool.length
  const assignedStudents = studentsPool.filter(s=>assignedInExam.has(s.id)).length
  const unassignedStudents = totalStudents - assignedStudents
  const totalHallsUsed = new Set(examDistributions.map(d=>d.hallId)).size

  const assignedInOtherHalls = (studentId) => examDistributions.some(d=>d.id!==editingId && (d.studentIds||[]).includes(studentId))

  const toggleStudent=(id)=>{
    if(!editingId && assignedInOtherHalls(id)) return
    setSelected(prev=> prev.includes(id)?prev.filter(x=>x!==id): (prev.length < (hallCapacity||9999) ? [...prev,id] : prev))
  }
  const selectUnassigned=()=>{
    const avail = studentsPool.filter(s=>!assignedInExam.has(s.id) || selected.includes(s.id)).map(s=>s.id)
    setSelected(avail.slice(0, hallCapacity||avail.length))
  }

  const resetForm=()=>{setEditingId(null);setSelected([]); setF(p=>({...p, hallId:'', examDate:'', capacity:''}))}

  const save=()=>{
    if(!f.branchId||!f.academicYear||!f.examTermId||!f.examId||!f.className||!f.section||!f.hallId||!f.examDate){ notify('Please select all required fields','error'); return }
    if(!hallCapacity){ notify('Hall capacity is required','error'); return }
    if(selected.length===0){ notify('Select at least one student','error'); return }
    if(selected.length > hallCapacity){ notify('Cannot assign more students than hall capacity','error'); return }
    // conflict: student in multiple halls for same exam
    const conflict = selected.find(id => examDistributions.some(d=>d.id!==editingId && (d.studentIds||[]).includes(id)))
    if(conflict){ notify('A selected student is already assigned to another hall for this examination','error'); return }
    const payload={ branchId:f.branchId, academicYear:f.academicYear, examTermId:f.examTermId, examId:f.examId, className:f.className, section:f.section, hallId:f.hallId, examDate:f.examDate, studentIds:selected }
    if(editingId){ updateDistribution(editingId,payload); notify('Hall assignment updated') } else { addDistribution(payload); notify('Students assigned to hall') }
    resetForm()
  }

  const editDist=(d)=>{
    setEditingId(d.id)
    setF({ branchId:d.branchId, academicYear:d.academicYear, examTermId:d.examTermId, examId:d.examId, className:d.className, section:d.section, hallId:d.hallId, examDate:d.examDate, capacity:String(store.examHalls.find(h=>h.id===d.hallId)?.capacity||'') })
    setSelected([...(d.studentIds||[])])
  }
  const doDelete=()=>{ if(confirm){ deleteDistribution(confirm.id); notify('Distribution removed'); if(editingId===confirm.id) resetForm(); setConfirm(null)} }

  const branchOpts = store.branches || []
  const yearOpts = store.academicYears?.length ? store.academicYears : examAcademicYears
  const classOpts = getClassesForBranch(store, f.branchId)
  const sectionOpts = getSectionsForClass(store, f.branchId, f.className)

  const printHallSeating = (dist) => {
    const hall = hallName(dist.hallId, store.examHalls)
    const exName = examName(dist.examId, store.examSetups)
    const rows = [
      ['Seat #', 'Admission No', 'Roll No', 'Student Name', 'Class', 'Section'],
      ...(dist.studentIds || []).map((id, idx) => {
        const st = studentsSource.find((s) => s.id === id)
        return [
          idx + 1,
          st?.admissionNo || id,
          st?.rollNo || '-',
          st?.name || id,
          st?.className || dist.className,
          st?.section || dist.section,
        ]
      }),
    ]
    openTablePrint(`${exName} — ${hall} (${dist.examDate})`, rows)
  }

  return (
    <div className="space-y-5">
      <PageHeader icon={ArrowRightLeft} title="Distribution" subtitle="Distribute students across examination halls" />

      <Panel className="p-4 space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
          <Field label="Branch" required><select value={f.branchId} onChange={e=>setF(p=>({...p,branchId:e.target.value,examTermId:'',examId:'',className:'',section:'',hallId:''}))} className={selectClass}><option value="">Select</option>{branchOpts.map(b=><option key={b.id} value={b.id}>{b.name}</option>)}</select></Field>
          <Field label="Academic Year" required><select value={f.academicYear} onChange={e=>setF(p=>({...p,academicYear:e.target.value,examTermId:'',examId:''}))} className={selectClass}>{yearOpts.map(y=><option key={y}>{y}</option>)}</select></Field>
          <Field label="Exam Term" required><select value={f.examTermId} onChange={e=>setF(p=>({...p,examTermId:e.target.value,examId:''}))} className={selectClass}><option value="">Select</option>{terms.map(t=><option key={t.id} value={t.id}>{t.name}</option>)}</select></Field>
          <Field label="Exam" required><select value={f.examId} onChange={e=>{const ex=exams.find(x=>x.id===e.target.value); setF(p=>({...p,examId:e.target.value, className: ex?.className || '', section: ex?.section || ''}))}} className={selectClass}><option value="">Select</option>{exams.map(e=><option key={e.id} value={e.id}>{e.examName}</option>)}</select></Field>
          <Field label="Class" required><select value={f.className} onChange={e=>setF(p=>({...p,className:e.target.value, section:''}))} className={selectClass}><option value="">Select</option>{classOpts.map(c=><option key={c}>{c}</option>)}</select></Field>
          <Field label="Section" required><select value={f.section} onChange={e=>setF(p=>({...p,section:e.target.value}))} className={selectClass}><option value="">Select</option>{sectionOpts.map(s=><option key={s}>{s}</option>)}</select></Field>
          <Field label="Exam Hall" required><select value={f.hallId} onChange={e=>{const id=e.target.value; const h=halls.find(x=>x.id===id); setF(p=>({...p,hallId:id, capacity:h?String(h.capacity):p.capacity}))}} className={selectClass}><option value="">Select</option>{halls.map(h=><option key={h.id} value={h.id}>{h.hallName} ({h.hallNumber}) - Cap {h.capacity}</option>)}</select></Field>
          <Field label="Exam Date" required><input type="date" value={f.examDate} onChange={e=>setF(p=>({...p,examDate:e.target.value}))} className={inputClass}/></Field>
          <Field label="Seating Capacity" required><input type="number" min="1" value={f.capacity} onChange={e=>setF(p=>({...p,capacity:e.target.value}))} className={inputClass} placeholder={selectedHall?String(selectedHall.capacity):''}/></Field>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button onClick={save} className="rounded-xl bg-emerald-800 text-white px-4 py-2 text-xs font-semibold hover:bg-emerald-900">{editingId?'Update Assignment':'Assign Students to Hall'}</button>
          <button onClick={selectUnassigned} className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50">Select Unassigned (up to capacity)</button>
          {editingId && <button onClick={resetForm} className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-700">Cancel Edit</button>}
        </div>
      </Panel>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        <SummaryCard label="Total Students" value={totalStudents} icon={Users} tone="slate" />
        <SummaryCard label="Assigned Students" value={assignedStudents} icon={Users} tone="emerald" />
        <SummaryCard label="Unassigned Students" value={unassignedStudents} icon={Users} tone="rose" />
        <SummaryCard label="Total Halls Used" value={totalHallsUsed} icon={Users} tone="blue" />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <Panel className="p-4">
          <div className="flex items-center justify-between mb-3"><h3 className="text-sm font-bold text-slate-900">Students (select to assign)</h3><span className="text-xs text-slate-500">Selected: {selected.length} / {hallCapacity||'—'}</span></div>
          <div className="max-h-80 overflow-y-auto border border-slate-200 rounded-xl">
            {studentsPool.length===0 ? <EmptyState title="No students" message="Select branch, class and section to load students." /> : (
              <table className="w-full text-xs text-left"><thead className="bg-slate-50 sticky top-0"><tr><th className="p-2 w-10"></th><th className="p-2">Student</th><th className="p-2">Admission No</th><th className="p-2">Status</th></tr></thead>
              <tbody className="divide-y divide-slate-100">{studentsPool.map(s=>{const inOther=!editingId?assignedInOtherHalls(s.id):examDistributions.some(d=>d.id!==editingId && (d.studentIds||[]).includes(s.id)); const checked=selected.includes(s.id); return (
                <tr key={s.id} className={inOther?'opacity-50':''}><td className="p-2"><input type="checkbox" checked={checked} disabled={inOther || (!checked && selected.length>=hallCapacity && hallCapacity>0)} onChange={()=>toggleStudent(s.id)} /></td><td className="p-2 font-medium">{s.name}<div className="text-[10px] text-slate-500">Roll: {s.rollNo}</div></td><td className="p-2">{s.admissionNo}</td><td className="p-2">{inOther ? <Pill tone="rose">Assigned</Pill> : checked ? <Pill tone="emerald">Selected</Pill> : <Pill tone="slate">Unassigned</Pill>}</td></tr>
              )})}</tbody></table>
            )}
          </div>
        </Panel>

        <Panel className="p-4">
          <h3 className="text-sm font-bold text-slate-900 mb-3">Hall Assignments (for selected exam)</h3>
          {!f.examId ? <EmptyState title="Select an exam" message="Choose exam to view distributions." /> : examDistributions.length===0 ? <EmptyState title="No distributions yet" message="Assign students to halls for this exam." /> : (
            <div className="space-y-3 max-h-80 overflow-y-auto">
              {examDistributions.map(d=>{ const hall=store.examHalls.find(h=>h.id===d.hallId); const cap=hall?.capacity||0; return (
                <div key={d.id} className="rounded-xl border border-slate-200 p-3 text-xs">
                  <div className="flex items-start justify-between gap-2"><div><div className="font-bold text-slate-900">{hallName(d.hallId, store.examHalls)}</div><div className="text-slate-500">{d.className}-{d.section} • {d.examDate}</div></div>
                    <div className="flex gap-1"><button title="Print Seating List" onClick={()=>printHallSeating(d)} className="p-1.5 rounded-lg hover:bg-slate-100 text-emerald-700"><Printer className="h-4 w-4"/></button><button onClick={()=>editDist(d)} className="p-1.5 rounded-lg hover:bg-slate-100 text-blue-700"><Edit className="h-4 w-4"/></button><button onClick={()=>setConfirm(d)} className="p-1.5 rounded-lg hover:bg-rose-50 text-rose-600"><Trash2 className="h-4 w-4"/></button></div></div>
                  <div className="mt-2 flex flex-wrap gap-2"><Pill tone="blue">Capacity: {cap}</Pill><Pill tone="emerald">Assigned: {(d.studentIds||[]).length}</Pill><Pill tone={cap-(d.studentIds||[]).length<0?'rose':'slate'}>Remaining: {Math.max(0,cap-(d.studentIds||[]).length)}</Pill></div>
                  <div className="mt-2 text-slate-600">{(d.studentIds||[]).map(id=>studentsSource.find(s=>s.id===id)?.name||id).slice(0,6).join(', ')}{(d.studentIds||[]).length>6?` +${(d.studentIds||[]).length-6} more`:''}</div>
                </div>
              )})}
            </div>
          )}
        </Panel>
      </div>

      <ConfirmDialog open={!!confirm} onClose={()=>setConfirm(null)} onConfirm={doDelete} title="Remove Distribution?" message="This will unassign students from the selected hall for this exam." confirmLabel="Remove" />
      <ToastHost toast={toast} onClose={clearToast} />
    </div>
  )
}