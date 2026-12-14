import { useEffect, useState } from 'react'
import { CalendarPlus, Plus, Sparkles, Trash2 } from 'lucide-react'
import { Link, useNavigate, useOutletContext } from 'react-router-dom'
import { examAcademicYears, calcDuration } from '../../../data/examData'
import { getClassesForBranch, getSectionsForClass } from '../../../data/examCatalogUtils'
import { useExamStore, addSchedulesBatch } from '../../../data/examStore'
import { Field, PageHeader, Panel, ToastHost, inputClass, selectClass, useToast, Pill } from '../academic/AcademicUI'

const rowEmpty = () => ({ subject:'', examDate:'', startTime:'', endTime:'', duration:'', hallId:'', maxMarks:'', instructions:'' })

export function AddSchedule() {
  const outletCtx = useOutletContext() || {}
  const selectedBranch = outletCtx.selectedBranch || 'all'
  const store = useExamStore(outletCtx.branchesList)
  const { toast, notify, clearToast } = useToast()
  const navigate = useNavigate()
  const [ctx, setCtx] = useState({ branchId: selectedBranch !== 'all' ? selectedBranch : '', academicYear:'2026-2027', examTermId:'', examId:'', className:'', section:'' })
  const [creationMode, setCreationMode] = useState('manual')
  const [autoCfg, setAutoCfg] = useState({
    startDate: '',
    endDate: '',
    startTime: '09:30',
    endTime: '11:30',
    examsPerDay: '1',
    slotTwoStart: '14:00',
    slotTwoEnd: '16:00',
    hallId: '',
    skipSundays: true,
  })
  const [rows, setRows] = useState([rowEmpty()])
  const [rowErrors, setRowErrors] = useState({})

  useEffect(() => {
    if (selectedBranch !== 'all') {
      setCtx((p) => (p.branchId === selectedBranch ? p : { ...p, branchId: selectedBranch, examTermId: '', examId: '', className: '', section: '' }))
    }
  }, [selectedBranch])

  const terms = store.examTerms.filter(t=>t.branchId===ctx.branchId && t.academicYear===ctx.academicYear)
  const exams = store.examSetups.filter(e=>e.branchId===ctx.branchId && e.academicYear===ctx.academicYear && e.examTermId===ctx.examTermId)
  const selectedExam = exams.find(e=>e.id===ctx.examId)
  const subjects = selectedExam?.subjects?.map(s=>s.subject) || []
  const halls = store.examHalls.filter(h=>h.branchId===ctx.branchId && h.status==='Active')
  const selectedTerm = store.examTerms.find(t=>t.id===ctx.examTermId)

  useEffect(() => {
    const start = selectedExam?.startDate || selectedTerm?.startDate || ''
    const end = selectedExam?.endDate || selectedTerm?.endDate || ''
    setAutoCfg((prev) => ({
      ...prev,
      startDate: start || prev.startDate,
      endDate: end || prev.endDate,
    }))
  }, [selectedExam?.id, selectedExam?.startDate, selectedExam?.endDate, selectedTerm?.id, selectedTerm?.startDate, selectedTerm?.endDate])

  const setCtxField=(k,v)=> setCtx(p=>{
    const n={...p,[k]:v}
    if(k==='branchId'||k==='academicYear'){n.examTermId='';n.examId='';n.className='';n.section=''}
    if(k==='examTermId'){n.examId='';n.className='';n.section=''}
    if(k==='examId'){ const ex=exams.find(e=>e.id===v); if(ex){n.className=ex.className; n.section=ex.section||''} }
    if(k==='className'){ n.section='' }
    return n
  })

  const updateRow=(i,patch)=> setRows(rs=>rs.map((r,idx)=>{
    if(idx!==i) return r
    const nr={...r,...patch}
    if('startTime' in patch || 'endTime' in patch) nr.duration = calcDuration(nr.startTime, nr.endTime)
    if('subject' in patch && selectedExam){ const sc=selectedExam.subjects.find(s=>s.subject===patch.subject); if(sc && !nr.maxMarks) nr.maxMarks=sc.maxMarks }
    return nr
  }))

  const addRow=()=> setRows(rs=>[...rs,rowEmpty()])
  const removeRow=(i)=> setRows(rs=> rs.length===1?rs:rs.filter((_,idx)=>idx!==i))

  const handleAutoGenerate = () => {
    if (!ctx.branchId || !ctx.academicYear || !ctx.examTermId || !ctx.examId || !ctx.className) {
      notify('Select Branch, Academic Year, Exam Term, Exam, and Class before generating.', 'error')
      return
    }
    const configuredSubjects = selectedExam?.subjects || []
    if (!configuredSubjects.length) {
      notify('Selected exam has no subjects configured in Exam Setup.', 'error')
      return
    }
    const minDate = autoCfg.startDate || selectedExam?.startDate || selectedTerm?.startDate || ''
    const maxDate = autoCfg.endDate || selectedExam?.endDate || selectedTerm?.endDate || ''
    if (!minDate || !maxDate || maxDate < minDate) {
      notify('Provide valid Start and End dates within the Exam Term range.', 'error')
      return
    }
    if (!autoCfg.startTime || !autoCfg.endTime || autoCfg.endTime <= autoCfg.startTime) {
      notify('Morning Slot end time must be after start time.', 'error')
      return
    }
    const slots = [{ startTime: autoCfg.startTime, endTime: autoCfg.endTime }]
    if (autoCfg.examsPerDay === '2') {
      if (!autoCfg.slotTwoStart || !autoCfg.slotTwoEnd || autoCfg.slotTwoEnd <= autoCfg.slotTwoStart) {
        notify('Afternoon Slot end time must be after start time.', 'error')
        return
      }
      slots.push({ startTime: autoCfg.slotTwoStart, endTime: autoCfg.slotTwoEnd })
    }

    const alreadyScheduled = new Set(
      store.schedules
        .filter((sc) => sc.examId === ctx.examId && sc.className === ctx.className && (sc.section || '') === (ctx.section || ''))
        .map((sc) => sc.subject),
    )
    const pendingSubjects = configuredSubjects.filter((s) => !alreadyScheduled.has(s.subject))
    if (!pendingSubjects.length) {
      notify('All subjects for this exam and class are already scheduled.', 'warning')
      return
    }

    const dates = []
    const cur = new Date(`${minDate}T00:00:00`)
    const last = new Date(`${maxDate}T00:00:00`)
    while (cur <= last && dates.length < 180) {
      if (!autoCfg.skipSundays || cur.getDay() !== 0) {
        const y = cur.getFullYear()
        const m = String(cur.getMonth() + 1).padStart(2, '0')
        const d = String(cur.getDate()).padStart(2, '0')
        const iso = `${y}-${m}-${d}`
        if (!selectedTerm || (iso >= selectedTerm.startDate && iso <= selectedTerm.endDate)) {
          dates.push(iso)
        }
      }
      cur.setDate(cur.getDate() + 1)
    }

    const occupiedSchedules = [...store.schedules]
    const generated = []
    const unscheduled = []

    const hasTimeOverlap = (s1, e1, s2, e2) => !(e1 <= s2 || s1 >= e2)

    pendingSubjects.forEach((subjCfg) => {
      let placed = null
      for (const examDate of dates) {
        for (const slot of slots) {
          const classBusy = occupiedSchedules.some(
            (sc) =>
              sc.examId === ctx.examId &&
              sc.className === ctx.className &&
              (sc.section || '') === (ctx.section || '') &&
              sc.examDate === examDate &&
              hasTimeOverlap(slot.startTime, slot.endTime, sc.startTime, sc.endTime),
          )
          if (classBusy) continue

          let chosenHallId = ''
          if (autoCfg.hallId) {
            const hallBusy = occupiedSchedules.some(
              (sc) =>
                sc.hallId === autoCfg.hallId &&
                sc.examDate === examDate &&
                hasTimeOverlap(slot.startTime, slot.endTime, sc.startTime, sc.endTime),
            )
            if (hallBusy) continue
            chosenHallId = autoCfg.hallId
          } else if (halls.length > 0) {
            const freeHall = halls.find(
              (h) =>
                !occupiedSchedules.some(
                  (sc) =>
                    sc.hallId === h.id &&
                    sc.examDate === examDate &&
                    hasTimeOverlap(slot.startTime, slot.endTime, sc.startTime, sc.endTime),
                ),
            )
            if (!freeHall) continue
            chosenHallId = freeHall.id
          }

          placed = {
            subject: subjCfg.subject,
            examDate,
            startTime: slot.startTime,
            endTime: slot.endTime,
            duration: calcDuration(slot.startTime, slot.endTime),
            hallId: chosenHallId,
            maxMarks: subjCfg.maxMarks ? String(subjCfg.maxMarks) : '',
            instructions: '',
          }
          break
        }
        if (placed) break
      }

      if (placed) {
        generated.push(placed)
        occupiedSchedules.push({
          ...ctx,
          ...placed,
        })
      } else {
        unscheduled.push(subjCfg.subject)
      }
    })

    if (!generated.length) {
      notify('Could not auto-generate slots within the selected dates/halls. Widen date range or edit manually.', 'error')
      return
    }
    setRows(generated)
    setRowErrors({})
    if (unscheduled.length) {
      notify(
        `Generated ${generated.length} schedule(s). Could not fit: ${unscheduled.join(', ')}.`,
        'warning',
      )
    } else {
      notify(`Automatically generated ${generated.length} exam schedule(s). Review below and click Save Schedules.`)
    }
  }

  const validateAll=()=>{
    const errs={}
    let ok=true
    if(!ctx.branchId||!ctx.academicYear||!ctx.examTermId||!ctx.examId||!ctx.className){ ok=false; errs._ctx='Please select Branch, Academic Year, Exam Term, Exam and Class' }
    const seen = new Set()
    rows.forEach((r,i)=>{
      const e={}
      if(!r.subject) e.subject='Subject is required'
      if(!r.examDate) e.examDate='Exam date is required'
      if(!r.startTime) e.startTime='Start time required'
      if(!r.endTime) e.endTime='End time required'
      if(r.startTime && r.endTime && r.endTime <= r.startTime) e.endTime='End time must be after start time'
      if(selectedTerm && r.examDate && (r.examDate < selectedTerm.startDate || r.examDate > selectedTerm.endDate)) e.examDate='Date must be within exam term dates'
      const key = `${ctx.examId}|${ctx.className}|${ctx.section}|${r.subject}|${r.examDate}`
      if(r.subject && r.examDate){ if(seen.has(key)) e.duplicate='Duplicate in this batch (same exam/class/section/subject/date)'; seen.add(key) }
      // existing duplicate
      const dup = store.schedules.find(sc=>sc.examId===ctx.examId && sc.className===ctx.className && (sc.section||'')===(ctx.section||'') && sc.subject===r.subject && sc.examDate===r.examDate)
      if(dup) e.duplicate='Duplicate schedule exists for same exam/class/section/subject/date'
      // hall conflict (existing + batch same hall/date/time)
      if(r.hallId && r.examDate && r.startTime && r.endTime){
        const hallConflict = store.schedules.find(sc=>sc.hallId===r.hallId && sc.examDate===r.examDate && !(r.endTime <= sc.startTime || r.startTime >= sc.endTime))
        if(hallConflict) e.hall='Hall time conflict with existing schedule'
        const batchHall = rows.find((rr,idx)=> idx!==i && rr.hallId===r.hallId && rr.examDate===r.examDate && rr.startTime && rr.endTime && !(r.endTime <= rr.startTime || r.startTime >= rr.endTime))
        if(batchHall) e.hall='Hall time conflict in this batch'
      }
      // subject schedule conflict for same class/section (different subject same time)
      if(r.examDate && r.startTime && r.endTime){
        const subjConflict = store.schedules.find(sc=>sc.examId===ctx.examId && sc.className===ctx.className && (sc.section||'')===(ctx.section||'') && sc.examDate===r.examDate && sc.subject!==r.subject && !(r.endTime <= sc.startTime || r.startTime >= sc.endTime))
        if(subjConflict) e.subjectConflict='Subject schedule conflict for same class/section/time'
        const batchSubj = rows.find((rr,idx)=> idx!==i && rr.examDate===r.examDate && rr.subject && rr.subject!==r.subject && rr.startTime && rr.endTime && !(r.endTime <= rr.startTime || r.startTime >= rr.endTime))
        if(batchSubj) e.subjectConflict='Subject schedule conflict in this batch'
      }
      if(Object.keys(e).length){ errs[i]=e; ok=false }
    })
    setRowErrors(errs); return ok
  }

  const save=()=>{
    if(!validateAll()){ notify('Please fix validation errors and conflicts','error'); return }
    const batch = rows.map(r=>({ ...ctx, ...r, maxMarks: r.maxMarks?Number(r.maxMarks): (selectedExam?.subjects?.find(s=>s.subject===r.subject)?.maxMarks || ''), duration: calcDuration(r.startTime,r.endTime) }))
    addSchedulesBatch(batch)
    notify(`${rows.length} schedule(s) added successfully`)
    navigate('/admin/exams/schedule')
  }

  const branchOpts = store.branches || []
  const yearOpts = store.academicYears?.length ? store.academicYears : examAcademicYears
  const classOpts = getClassesForBranch(store, ctx.branchId)
  const sectionOpts = getSectionsForClass(store, ctx.branchId, ctx.className)

  return (
    <div className="space-y-5">
      <PageHeader icon={CalendarPlus} title="Add Schedule" subtitle="Create exam timetables automatically or manually per subject" />

      <Panel className="p-4 space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 text-xs">
          <Field label="Branch" required><select value={ctx.branchId} onChange={e=>setCtxField('branchId',e.target.value)} className={selectClass}><option value="">Select</option>{branchOpts.map(b=><option key={b.id} value={b.id}>{b.name}</option>)}</select></Field>
          <Field label="Academic Year" required><select value={ctx.academicYear} onChange={e=>setCtxField('academicYear',e.target.value)} className={selectClass}>{yearOpts.map(y=><option key={y}>{y}</option>)}</select></Field>
          <Field label="Exam Term" required><select value={ctx.examTermId} onChange={e=>setCtxField('examTermId',e.target.value)} className={selectClass}><option value="">Select</option>{terms.map(t=><option key={t.id} value={t.id}>{t.name}</option>)}</select></Field>
          <Field label="Exam" required hint="Depends on selected exam term"><select value={ctx.examId} onChange={e=>setCtxField('examId',e.target.value)} className={selectClass}><option value="">Select</option>{exams.map(ex=><option key={ex.id} value={ex.id}>{ex.examName}</option>)}</select></Field>
          <Field label="Class" required><select value={ctx.className} onChange={e=>setCtxField('className',e.target.value)} className={selectClass}><option value="">Select</option>{classOpts.map(c=><option key={c}>{c}</option>)}</select></Field>
          <Field label="Section"><select value={ctx.section} onChange={e=>setCtxField('section',e.target.value)} className={selectClass}><option value="">All/None</option>{sectionOpts.map(s=><option key={s}>{s}</option>)}</select></Field>
        </div>
        {selectedTerm && <div className="text-xs text-slate-600">Term dates: <Pill tone="blue">{selectedTerm.startDate}</Pill> to <Pill tone="blue">{selectedTerm.endDate}</Pill> (schedules must fall within this range)</div>}
        {rowErrors._ctx && <div className="text-xs font-semibold text-rose-600">{rowErrors._ctx}</div>}
      </Panel>

      <Panel className="p-4 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setCreationMode('manual')}
              className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-bold transition-colors ${
                creationMode === 'manual'
                  ? 'bg-emerald-800 text-white shadow-xs'
                  : 'border border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
              }`}
            >
              <Plus className="h-3.5 w-3.5" />
              Manual Timetable
            </button>
            <button
              type="button"
              onClick={() => setCreationMode('auto')}
              className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-bold transition-colors ${
                creationMode === 'auto'
                  ? 'bg-emerald-800 text-white shadow-xs'
                  : 'border border-emerald-200 bg-emerald-50 text-emerald-800 hover:bg-emerald-100'
              }`}
            >
              <Sparkles className="h-3.5 w-3.5" />
              Automatic Timetable
            </button>
          </div>
          {creationMode === 'manual' && (
            <button onClick={addRow} className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 px-3 py-1.5 text-xs font-semibold hover:bg-slate-50">
              <Plus className="h-3.5 w-3.5"/>Add Subject Schedule
            </button>
          )}
        </div>

        {creationMode === 'auto' && (
          <div className="rounded-2xl border border-emerald-200 bg-emerald-50/50 p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="text-xs font-bold text-emerald-950">Automatic Exam Timetable Generator</h3>
                <p className="text-[11px] text-emerald-800/80">
                  Schedules all unscheduled subjects for the selected exam without hall or class time conflicts. You can adjust any row manually below before saving.
                </p>
              </div>
              <button
                type="button"
                onClick={handleAutoGenerate}
                className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-800 px-4 py-2 text-xs font-bold text-white hover:bg-emerald-900 shadow-xs"
              >
                <Sparkles className="h-3.5 w-3.5" />
                Generate Timetable
              </button>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
              <Field label="Start Date" required><input type="date" value={autoCfg.startDate} onChange={e=>setAutoCfg(p=>({...p,startDate:e.target.value}))} className={inputClass}/></Field>
              <Field label="End Date" required><input type="date" value={autoCfg.endDate} onChange={e=>setAutoCfg(p=>({...p,endDate:e.target.value}))} className={inputClass}/></Field>
              <Field label="Exams Per Day">
                <select value={autoCfg.examsPerDay} onChange={e=>setAutoCfg(p=>({...p,examsPerDay:e.target.value}))} className={selectClass}>
                  <option value="1">1 Exam / Day</option>
                  <option value="2">2 Exams / Day</option>
                </select>
              </Field>
              <Field label="Exam Hall">
                <select value={autoCfg.hallId} onChange={e=>setAutoCfg(p=>({...p,hallId:e.target.value}))} className={selectClass}>
                  <option value="">Auto-pick conflict-free hall</option>
                  {halls.map(h=><option key={h.id} value={h.id}>{h.hallName} ({h.hallNumber})</option>)}
                </select>
              </Field>
              <Field label="Slot 1 Start"><input type="time" value={autoCfg.startTime} onChange={e=>setAutoCfg(p=>({...p,startTime:e.target.value}))} className={inputClass}/></Field>
              <Field label="Slot 1 End"><input type="time" value={autoCfg.endTime} onChange={e=>setAutoCfg(p=>({...p,endTime:e.target.value}))} className={inputClass}/></Field>
              {autoCfg.examsPerDay === '2' && (
                <>
                  <Field label="Slot 2 Start"><input type="time" value={autoCfg.slotTwoStart} onChange={e=>setAutoCfg(p=>({...p,slotTwoStart:e.target.value}))} className={inputClass}/></Field>
                  <Field label="Slot 2 End"><input type="time" value={autoCfg.slotTwoEnd} onChange={e=>setAutoCfg(p=>({...p,slotTwoEnd:e.target.value}))} className={inputClass}/></Field>
                </>
              )}
              <div className="flex items-end pb-2">
                <label className="inline-flex items-center gap-2 text-xs font-semibold text-slate-700 cursor-pointer">
                  <input type="checkbox" checked={autoCfg.skipSundays} onChange={e=>setAutoCfg(p=>({...p,skipSundays:e.target.checked}))} className="rounded border-slate-300 text-emerald-700"/>
                  Skip Sundays
                </label>
              </div>
            </div>
          </div>
        )}

        <div className="flex items-center justify-between pt-1">
          <h3 className="text-sm font-bold text-slate-900">Subject Schedules ({rows.length})</h3>
          {creationMode === 'auto' && (
            <button onClick={addRow} className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 px-3 py-1.5 text-xs font-semibold hover:bg-slate-50">
              <Plus className="h-3.5 w-3.5"/>Add Row Manually
            </button>
          )}
        </div>
        {!ctx.examId && <div className="text-xs text-slate-500">Select an exam to load configured subjects.</div>}
        <div className="space-y-3">
          {rows.map((r,i)=>{ const e=rowErrors[i]||{}; return (
            <div key={i} className="rounded-xl border border-slate-200 p-3">
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
                <Field label="Subject" required error={e.subject}><select value={r.subject} onChange={ev=>updateRow(i,{subject:ev.target.value})} className={selectClass}><option value="">Select</option>{subjects.map(s=><option key={s}>{s}</option>)}</select></Field>
                <Field label="Exam Date" required error={e.examDate}><input type="date" value={r.examDate} onChange={ev=>updateRow(i,{examDate:ev.target.value})} className={inputClass}/></Field>
                <Field label="Start Time" required error={e.startTime}><input type="time" value={r.startTime} onChange={ev=>updateRow(i,{startTime:ev.target.value})} className={inputClass}/></Field>
                <Field label="End Time" required error={e.endTime}><input type="time" value={r.endTime} onChange={ev=>updateRow(i,{endTime:ev.target.value})} className={inputClass}/></Field>
                <Field label="Duration (auto)"><input value={r.duration} readOnly className={inputClass} placeholder="Auto-calculated"/></Field>
                <Field label="Exam Hall" error={e.hall}><select value={r.hallId} onChange={ev=>updateRow(i,{hallId:ev.target.value})} className={selectClass}><option value="">Select</option>{halls.map(h=><option key={h.id} value={h.id}>{h.hallName} ({h.hallNumber})</option>)}</select></Field>
                <Field label="Maximum Marks"><input type="number" value={r.maxMarks} onChange={ev=>updateRow(i,{maxMarks:ev.target.value})} className={inputClass}/></Field>
                <Field label="Instructions"><input value={r.instructions} onChange={ev=>updateRow(i,{instructions:ev.target.value})} className={inputClass}/></Field>
              </div>
              {(e.duplicate||e.subjectConflict) && <div className="mt-2 text-[11px] font-semibold text-rose-600 space-y-0.5">{e.duplicate&&<div>{e.duplicate}</div>}{e.subjectConflict&&<div>{e.subjectConflict}</div>}</div>}
              <div className="mt-2 flex justify-end"><button onClick={()=>removeRow(i)} disabled={rows.length===1} className="inline-flex items-center gap-1 text-xs text-rose-600 disabled:opacity-40"><Trash2 className="h-3.5 w-3.5"/>Remove</button></div>
            </div>
          )})}
        </div>
        <div className="flex items-center gap-2 pt-2 border-t border-slate-100">
          <button onClick={save} className="rounded-xl bg-emerald-800 text-white px-5 py-2.5 text-xs font-semibold hover:bg-emerald-900">Save Schedules</button>
          <Link to="/admin/exams/schedule" className="rounded-xl border border-slate-200 px-4 py-2.5 text-xs font-semibold text-slate-700 hover:bg-slate-50">Cancel</Link>
        </div>
      </Panel>

      <ToastHost toast={toast} onClose={clearToast} />
    </div>
  )
}