import { useEffect, useMemo, useState } from 'react'
import { useOutletContext } from 'react-router-dom'
import { CalendarClock, Clock, Download, Edit, Laptop, Play, Plus, Power, Printer, Trash2 } from 'lucide-react'
import {
  addOnlineExam, addOnlineExamResult, deleteOnlineExam, updateOnlineExam, useOnlineExamStore,
} from '../../../data/onlineExamStore'
import { onlineExamSubjects, examStatuses } from '../../../data/onlineExamData'
import { getClassesForBranch, getSectionsForClass } from '../../../data/examCatalogUtils'
import { downloadTableCsv, openTablePrint } from '../../../lib/tableExport'
import {
  ConfirmDialog, EmptyState, Field, Modal, PageHeader, Paginator, Panel, Pill, SearchBox,
  SummaryCard, ToastHost, inputClass, selectClass, useToast,
} from '../academic/AcademicUI'

const empty = {
  title: '', groupId: '', branchId: '', className: '', section: '', subject: 'English',
  startDate: '', startTime: '09:00', duration: 30, totalMarks: 20, passMarks: 8,
  status: 'Active', instructions: '',
}

const toneFor = (status) => ({ Active: 'emerald', Scheduled: 'blue', Completed: 'slate', Inactive: 'rose' }[status] || 'slate')

export function OnlineExam() {
  const outletCtx = useOutletContext() || {}
  const selectedBranch = outletCtx.selectedBranch || 'all'
  const store = useOnlineExamStore(outletCtx.branchesList)
  const { toast, notify, clearToast } = useToast()
  const [search, setSearch] = useState('')
  const [classFilter, setClassFilter] = useState('all')
  const [statusFilter, setStatusFilter] = useState('all')
  const [page, setPage] = useState(1)
  const [open, setOpen] = useState(false)
  const [editing, setEditing] = useState(null)
  const [form, setForm] = useState(empty)
  const [errors, setErrors] = useState({})
  const [confirm, setConfirm] = useState(null)
  const [takingExam, setTakingExam] = useState(null)
  const [attemptStudentId, setAttemptStudentId] = useState('')
  const [answers, setAnswers] = useState({})
  const [secondsLeft, setSecondsLeft] = useState(0)
  const [attemptSummary, setAttemptSummary] = useState(null)

  useEffect(() => { setPage(1) }, [search, classFilter, statusFilter])

  useEffect(() => {
    if (!takingExam || attemptSummary || secondsLeft <= 0) return
    const timer = setInterval(() => setSecondsLeft((prev) => Math.max(0, prev - 1)), 1000)
    return () => clearInterval(timer)
  }, [takingExam, attemptSummary, secondsLeft])

  const branchOpts = store.branches || []
  const filterClassOpts = getClassesForBranch(store, selectedBranch)
  const formClassOpts = getClassesForBranch(store, form.branchId)
  const formSectionOpts = getSectionsForClass(store, form.branchId, form.className)
  const subjectOpts = store.subjects?.length ? store.subjects : onlineExamSubjects
  const branchName = (id) => branchOpts.find((b) => String(b.id) === String(id))?.name || `Branch ${id}`
  const defaultBranchId = selectedBranch !== 'all' ? selectedBranch : (branchOpts.length === 1 ? branchOpts[0].id : '')

  const quizQuestions = useMemo(
    () => (takingExam ? store.questions.filter((q) => q.groupId === takingExam.groupId && q.status !== 'Inactive') : []),
    [takingExam, store.questions],
  )

  const quizStudents = useMemo(() => {
    if (!takingExam) return []
    const allStudents = store.students || []
    const matched = allStudents.filter(
      (s) =>
        (!takingExam.branchId || String(s.branchId) === String(takingExam.branchId)) &&
        (!takingExam.className || s.className === takingExam.className) &&
        (!takingExam.section || s.section === takingExam.section),
    )
    return matched.length ? matched : allStudents
  }, [takingExam, store.students])

  const openQuizRunner = (exam) => {
    const qs = store.questions.filter((q) => q.groupId === exam.groupId && q.status !== 'Inactive')
    if (!qs.length) {
      notify('Add active questions to this group in Question Bank before launching the quiz.', 'error')
      return
    }
    const pool = (store.students || []).filter(
      (s) => s.className === exam.className && (!exam.section || s.section === exam.section),
    )
    setTakingExam(exam)
    setAttemptStudentId((pool[0] || store.students?.[0])?.id || '')
    setAnswers({})
    setAttemptSummary(null)
    setSecondsLeft(Math.max(1, Number(exam.duration) || 15) * 60)
  }

  const submitQuizAttempt = () => {
    if (!takingExam) return
    const student = (store.students || []).find((s) => s.id === attemptStudentId)
    if (!student) {
      notify('Select a student for this attempt.', 'error')
      return
    }
    const maxQuestionMarks = quizQuestions.reduce((sum, q) => sum + (Number(q.marks) || 1), 0) || 1
    let rawEarned = 0
    quizQuestions.forEach((q) => {
      const submitted = String(answers[q.id] || '').trim().toLowerCase()
      const expected = String(q.answer || '').trim().toLowerCase()
      if (submitted && expected && submitted === expected) {
        rawEarned += Number(q.marks) || 1
      }
    })
    const totalMarks = Number(takingExam.totalMarks) || maxQuestionMarks
    const obtainedMarks = Math.min(totalMarks, Math.round((rawEarned / maxQuestionMarks) * totalMarks))
    const percentage = Math.round((obtainedMarks / totalMarks) * 1000) / 10
    const grade = percentage >= 91 ? 'A1' : percentage >= 81 ? 'A2' : percentage >= 71 ? 'B1' : percentage >= 61 ? 'B2' : percentage >= 51 ? 'C1' : percentage >= 41 ? 'C2' : percentage >= 35 ? 'D' : 'E'
    const status = obtainedMarks >= (Number(takingExam.passMarks) || 0) ? 'Pass' : 'Fail'
    const now = new Date()
    const submittedAt = `${now.toISOString().slice(0, 10)} ${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`
    const created = addOnlineExamResult({
      examId: takingExam.id,
      studentId: student.id,
      admissionNo: student.admissionNo || student.id,
      studentName: student.name,
      className: student.className || takingExam.className,
      section: student.section || takingExam.section,
      branchId: String(student.branchId || takingExam.branchId || '1'),
      obtainedMarks,
      totalMarks,
      percentage,
      grade,
      status,
      submittedAt,
      remarks: 'Submitted via Online Quiz Runner',
    })
    setAttemptSummary(created)
    notify(`Attempt graded and saved to Exam Result (${obtainedMarks}/${totalMarks} · ${status}).`)
  }

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase()
    return store.onlineExams.filter((exam) => {
      if (classFilter !== 'all' && exam.className !== classFilter) return false
      if (statusFilter !== 'all' && exam.status !== statusFilter) return false
      if (q && !exam.title.toLowerCase().includes(q) && !(exam.subject || '').toLowerCase().includes(q)) return false
      return true
    })
  }, [store.onlineExams, search, classFilter, statusFilter])

  const pageSize = 6
  const paged = filtered.slice((page - 1) * pageSize, page * pageSize)
  const active = store.onlineExams.filter((e) => e.status === 'Active').length
  const scheduled = store.onlineExams.filter((e) => e.status === 'Scheduled').length
  const groupName = (id) => store.questionGroups.find((g) => g.id === id)?.name || '—'
  const questionCount = (groupId) => store.questions.filter((q) => q.groupId === groupId).length

  const openAdd = () => {
    const firstClasses = getClassesForBranch(store, defaultBranchId)
    const firstClass = firstClasses[0] || ''
    const firstSections = getSectionsForClass(store, defaultBranchId, firstClass)
    setEditing(null)
    setForm({
      ...empty,
      branchId: defaultBranchId,
      className: firstClass,
      section: firstSections[0] || '',
      subject: subjectOpts[0] || empty.subject,
    })
    setErrors({})
    setOpen(true)
  }
  const openEdit = (exam) => { setEditing(exam); setForm({ ...empty, ...exam }); setErrors({}); setOpen(true) }

  const validate = () => {
    const next = {}
    if (!form.title.trim()) next.title = 'Quiz title is required'
    if (!form.groupId) next.groupId = 'Question group is required'
    if (!form.className) next.className = 'Class is required'
    if (!form.startDate) next.startDate = 'Start date is required'
    if (!form.startTime) next.startTime = 'Start time is required'
    if (!(Number(form.duration) > 0)) next.duration = 'Duration must be greater than zero'
    if (!(Number(form.totalMarks) > 0)) next.totalMarks = 'Total marks must be greater than zero'
    if (Number(form.passMarks) > Number(form.totalMarks)) next.passMarks = 'Pass marks cannot exceed total marks'
    setErrors(next)
    return Object.keys(next).length === 0
  }

  const save = () => {
    if (!validate()) { notify('Please fix validation errors', 'error'); return }
    const payload = {
      ...form,
      duration: Number(form.duration),
      totalMarks: Number(form.totalMarks),
      passMarks: Number(form.passMarks),
    }
    if (editing) { updateOnlineExam(editing.id, payload); notify('Online quiz updated') }
    else { addOnlineExam(payload); notify('Online quiz created') }
    setOpen(false)
  }

  const toggle = (exam) => {
    updateOnlineExam(exam.id, { status: exam.status === 'Active' ? 'Inactive' : 'Active' })
    notify('Status updated')
  }

  const remove = () => {
    if (!confirm) return
    deleteOnlineExam(confirm.id)
    notify('Online quiz deleted')
    setConfirm(null)
  }

  const exportRows = () => [
    ['Title', 'Question Group', 'Class', 'Section', 'Subject', 'Date', 'Time', 'Duration (min)', 'Total Marks', 'Pass Marks', 'Status'],
    ...filtered.map((e) => [e.title, groupName(e.groupId), e.className, e.section, e.subject, e.startDate, e.startTime, e.duration, e.totalMarks, e.passMarks, e.status]),
  ]

  return (
    <div className="space-y-5">
      <PageHeader icon={Laptop} title="Online Quizzes & Tests" subtitle="Create and manage online quizzes, tests and their schedules">
        <button onClick={() => downloadTableCsv('online-exams.csv', exportRows())} className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"><Download className="h-4 w-4" />Export</button>
        <button onClick={() => openTablePrint('Online Quizzes & Tests', exportRows())} className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"><Printer className="h-4 w-4" />Print</button>
        <button onClick={openAdd} className="inline-flex items-center gap-2 rounded-xl bg-emerald-800 px-4 py-2.5 text-xs font-semibold text-white hover:bg-emerald-900"><Plus className="h-4 w-4" />Create Quiz</button>
      </PageHeader>

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <SummaryCard label="Total Quizzes" value={store.onlineExams.length} icon={Laptop} tone="emerald" />
        <SummaryCard label="Active" value={active} icon={Power} tone="blue" />
        <SummaryCard label="Scheduled" value={scheduled} icon={CalendarClock} tone="gold" />
        <SummaryCard label="Questions Available" value={store.questions.length} icon={Laptop} tone="slate" />
      </div>

      <Panel className="p-4">
        <div className="grid grid-cols-1 gap-3 md:grid-cols-4">
          <SearchBox value={search} onChange={setSearch} placeholder="Search quiz or subject..." />
          <select value={classFilter} onChange={(e) => setClassFilter(e.target.value)} className={selectClass}>
            <option value="all">All Classes</option>
            {filterClassOpts.map((c) => <option key={c}>{c}</option>)}
          </select>
          <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} className={selectClass}>
            <option value="all">All Statuses</option>
            {examStatuses.map((s) => <option key={s}>{s}</option>)}
          </select>
          <button onClick={() => { setSearch(''); setClassFilter('all'); setStatusFilter('all') }} className="rounded-xl border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50">Reset Filters</button>
        </div>
      </Panel>

      <Panel>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[980px] text-left text-xs">
            <thead className="border-b border-slate-200 bg-slate-50 text-slate-600"><tr>
              <th className="p-3">SL</th><th className="p-3">Quiz / Test</th><th className="p-3">Question Group</th><th className="p-3">Class</th><th className="p-3">Schedule</th><th className="p-3">Duration</th><th className="p-3">Marks</th><th className="p-3">Status</th><th className="p-3 text-right">Actions</th>
            </tr></thead>
            <tbody className="divide-y divide-slate-100">
              {paged.length === 0 && <tr><td colSpan={9}><EmptyState title="No online quizzes found" message="Create a quiz or adjust the filters." /></td></tr>}
              {paged.map((exam, index) => (
                <tr key={exam.id} className="hover:bg-slate-50/70">
                  <td className="p-3">{(page - 1) * pageSize + index + 1}</td>
                  <td className="p-3">
                    <div className="font-semibold text-slate-900">{exam.title}</div>
                    <div className="text-[10px] text-slate-500">{exam.subject} · {branchName(exam.branchId)}</div>
                  </td>
                  <td className="p-3">{groupName(exam.groupId)}<div className="text-[10px] text-slate-500">{questionCount(exam.groupId)} questions</div></td>
                  <td className="p-3">{exam.className} / {exam.section}</td>
                  <td className="p-3">{exam.startDate}<div className="text-[10px] text-slate-500">{exam.startTime}</div></td>
                  <td className="p-3">{exam.duration} min</td>
                  <td className="p-3">{exam.totalMarks}<div className="text-[10px] text-slate-500">Pass {exam.passMarks}</div></td>
                  <td className="p-3"><Pill tone={toneFor(exam.status)}>{exam.status}</Pill></td>
                  <td className="p-3"><div className="flex justify-end gap-1">
                    <button title="Preview / Take Quiz" onClick={() => openQuizRunner(exam)} className="rounded-lg p-1.5 text-emerald-700 hover:bg-emerald-50"><Play className="h-4 w-4" /></button>
                    <button title="Activate/Deactivate" onClick={() => toggle(exam)} className="rounded-lg p-1.5 text-slate-600 hover:bg-slate-100"><Power className="h-4 w-4" /></button>
                    <button title="Edit" onClick={() => openEdit(exam)} className="rounded-lg p-1.5 text-blue-700 hover:bg-slate-100"><Edit className="h-4 w-4" /></button>
                    <button title="Delete" onClick={() => setConfirm(exam)} className="rounded-lg p-1.5 text-rose-600 hover:bg-rose-50"><Trash2 className="h-4 w-4" /></button>
                  </div></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <Paginator page={page} setPage={setPage} total={filtered.length} pageSize={pageSize} label="quizzes" />
      </Panel>

      <Modal open={open} onClose={() => setOpen(false)} title={editing ? 'Edit Online Quiz' : 'Create Online Quiz'} icon={Laptop} size="lg"
        footer={<><button onClick={() => setOpen(false)} className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-bold text-slate-600">Cancel</button><button onClick={save} className="rounded-xl bg-emerald-800 px-4 py-2 text-xs font-bold text-white">Save Quiz</button></>}>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <Field label="Quiz Title" required error={errors.title} className="sm:col-span-2"><input value={form.title} onChange={(e) => setForm((p) => ({ ...p, title: e.target.value }))} className={inputClass} placeholder="e.g. General Knowledge Quiz - Standard I" /></Field>
          <Field label="Question Group" required error={errors.groupId}><select value={form.groupId} onChange={(e) => setForm((p) => ({ ...p, groupId: e.target.value }))} className={selectClass}><option value="">Select group</option>{store.questionGroups.map((g) => <option key={g.id} value={g.id}>{g.name}</option>)}</select></Field>
          <Field label="Branch"><select value={form.branchId} onChange={(e) => setForm((p) => ({ ...p, branchId: e.target.value, className: '', section: '' }))} className={selectClass}><option value="">Select</option>{branchOpts.map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}</select></Field>
          <Field label="Class" required error={errors.className}><select value={form.className} onChange={(e) => setForm((p) => ({ ...p, className: e.target.value, section: '' }))} className={selectClass}><option value="">Select</option>{formClassOpts.map((c) => <option key={c}>{c}</option>)}</select></Field>
          <Field label="Section"><select value={form.section} onChange={(e) => setForm((p) => ({ ...p, section: e.target.value }))} className={selectClass}><option value="">All/None</option>{formSectionOpts.map((s) => <option key={s}>{s}</option>)}</select></Field>
          <Field label="Subject"><select value={form.subject} onChange={(e) => setForm((p) => ({ ...p, subject: e.target.value }))} className={selectClass}>{subjectOpts.map((s) => <option key={s}>{s}</option>)}</select></Field>
          <Field label="Status"><select value={form.status} onChange={(e) => setForm((p) => ({ ...p, status: e.target.value }))} className={selectClass}>{examStatuses.map((s) => <option key={s}>{s}</option>)}</select></Field>
          <Field label="Start Date" required error={errors.startDate}><input type="date" value={form.startDate} onChange={(e) => setForm((p) => ({ ...p, startDate: e.target.value }))} className={inputClass} /></Field>
          <Field label="Start Time" required error={errors.startTime}><input type="time" value={form.startTime} onChange={(e) => setForm((p) => ({ ...p, startTime: e.target.value }))} className={inputClass} /></Field>
          <Field label="Duration (minutes)" required error={errors.duration}><input type="number" min="1" value={form.duration} onChange={(e) => setForm((p) => ({ ...p, duration: e.target.value }))} className={inputClass} /></Field>
          <Field label="Total Marks" required error={errors.totalMarks}><input type="number" min="1" value={form.totalMarks} onChange={(e) => setForm((p) => ({ ...p, totalMarks: e.target.value }))} className={inputClass} /></Field>
          <Field label="Pass Marks" required error={errors.passMarks}><input type="number" min="0" value={form.passMarks} onChange={(e) => setForm((p) => ({ ...p, passMarks: e.target.value }))} className={inputClass} /></Field>
          <Field label="Instructions" className="sm:col-span-2"><textarea rows={3} value={form.instructions} onChange={(e) => setForm((p) => ({ ...p, instructions: e.target.value }))} className={inputClass} /></Field>
        </div>
      </Modal>

      <Modal
        open={!!takingExam}
        onClose={() => setTakingExam(null)}
        title={takingExam ? `Interactive Quiz: ${takingExam.title}` : 'Quiz'}
        icon={Play}
        size="xl"
        footer={
          attemptSummary ? (
            <button onClick={() => setTakingExam(null)} className="rounded-xl bg-emerald-800 px-4 py-2 text-xs font-bold text-white">Done</button>
          ) : (
            <>
              <button onClick={() => setTakingExam(null)} className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-bold text-slate-600">Cancel</button>
              <button onClick={submitQuizAttempt} className="rounded-xl bg-emerald-800 px-4 py-2 text-xs font-bold text-white">Submit &amp; Auto-Grade</button>
            </>
          )
        }
      >
        {takingExam && (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-slate-50 p-3 text-xs">
              <div className="flex items-center gap-2">
                <span className="font-semibold text-slate-700">Student:</span>
                <select
                  value={attemptStudentId}
                  onChange={(e) => setAttemptStudentId(e.target.value)}
                  disabled={!!attemptSummary}
                  className={selectClass + ' w-64'}
                >
                  {quizStudents.map((s) => (
                    <option key={s.id} value={s.id}>{s.name} ({s.admissionNo})</option>
                  ))}
                </select>
              </div>
              <div className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1 font-mono text-xs font-bold text-slate-800">
                <Clock className="h-3.5 w-3.5 text-emerald-700" />
                {String(Math.floor(secondsLeft / 60)).padStart(2, '0')}:{String(secondsLeft % 60).padStart(2, '0')}
              </div>
            </div>

            {attemptSummary ? (
              <div className="rounded-2xl border border-emerald-200 bg-emerald-50/70 p-5 text-center space-y-2">
                <p className="text-sm font-bold text-slate-900">Quiz Submitted &amp; Graded</p>
                <p className="text-xs text-slate-600">
                  {attemptSummary.studentName} · Score: <span className="font-bold text-slate-900">{attemptSummary.obtainedMarks}/{attemptSummary.totalMarks}</span> ({attemptSummary.percentage}% · Grade {attemptSummary.grade})
                </p>
                <div><Pill tone={attemptSummary.status === 'Pass' ? 'emerald' : 'rose'}>{attemptSummary.status}</Pill></div>
              </div>
            ) : (
              <div className="space-y-3 max-h-[55vh] overflow-y-auto pr-1">
                {quizQuestions.map((q, idx) => (
                  <div key={q.id} className="rounded-xl border border-slate-200 p-3.5 space-y-2 text-xs">
                    <div className="flex items-start justify-between gap-2">
                      <p className="font-bold text-slate-900">{idx + 1}. {q.question}</p>
                      <span className="shrink-0 rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-bold text-slate-600">{q.marks}m</span>
                    </div>
                    {q.type === 'Short Answer' ? (
                      <input
                        value={answers[q.id] || ''}
                        onChange={(e) => setAnswers((p) => ({ ...p, [q.id]: e.target.value }))}
                        className={inputClass}
                        placeholder="Type answer..."
                      />
                    ) : (
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                        {(q.options || []).map((opt) => (
                          <label key={opt} className={`flex items-center gap-2 rounded-lg border px-3 py-2 cursor-pointer ${answers[q.id] === opt ? 'border-emerald-600 bg-emerald-50/60 font-semibold text-emerald-900' : 'border-slate-200 hover:bg-slate-50'}`}>
                            <input
                              type="radio"
                              name={`q-${q.id}`}
                              checked={answers[q.id] === opt}
                              onChange={() => setAnswers((p) => ({ ...p, [q.id]: opt }))}
                            />
                            <span>{opt}</span>
                          </label>
                        ))}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </Modal>

      <ConfirmDialog open={!!confirm} onClose={() => setConfirm(null)} onConfirm={remove} title="Delete Online Quiz?" message={confirm ? `Delete "${confirm.title}"? Its results and generated positions will also be removed.` : ''} confirmLabel="Delete" />
      <ToastHost toast={toast} onClose={clearToast} />
    </div>
  )
}
