import { useEffect, useMemo, useState } from 'react'
import { useOutletContext } from 'react-router-dom'
import { Download, Edit, HelpCircle, ListChecks, Plus, Power, Trash2 } from 'lucide-react'
import {
  addQuestion, deleteQuestion, updateQuestion, useOnlineExamStore,
} from '../../../data/onlineExamStore'
import { onlineExamSubjects, questionTypes } from '../../../data/onlineExamData'
import { getClassesForBranch } from '../../../data/examCatalogUtils'
import { downloadTableCsv } from '../../../lib/tableExport'
import {
  ConfirmDialog, EmptyState, Field, Modal, PageHeader, Paginator, Panel, Pill, SearchBox,
  SummaryCard, ToastHost, inputClass, selectClass, useToast,
} from '../academic/AcademicUI'

const empty = {
  groupId: '', type: 'Multiple Choice', question: '', options: ['', '', '', ''],
  answer: '', marks: 2, className: '', subject: 'English', status: 'Active',
}

export function QuestionBank() {
  const outletCtx = useOutletContext() || {}
  const selectedBranch = outletCtx.selectedBranch || 'all'
  const store = useOnlineExamStore(outletCtx.branchesList)
  const classOpts = getClassesForBranch(store, selectedBranch)
  const subjectOpts = store.subjects?.length ? store.subjects : onlineExamSubjects
  const { toast, notify, clearToast } = useToast()
  const [search, setSearch] = useState('')
  const [groupFilter, setGroupFilter] = useState('all')
  const [typeFilter, setTypeFilter] = useState('all')
  const [page, setPage] = useState(1)
  const [open, setOpen] = useState(false)
  const [editing, setEditing] = useState(null)
  const [form, setForm] = useState(empty)
  const [errors, setErrors] = useState({})
  const [confirm, setConfirm] = useState(null)

  useEffect(() => { setPage(1) }, [search, groupFilter, typeFilter])

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase()
    return store.questions.filter((item) => {
      if (groupFilter !== 'all' && item.groupId !== groupFilter) return false
      if (typeFilter !== 'all' && item.type !== typeFilter) return false
      if (q && !item.question.toLowerCase().includes(q) && !(item.subject || '').toLowerCase().includes(q)) return false
      return true
    })
  }, [store.questions, search, groupFilter, typeFilter])

  const pageSize = 8
  const paged = filtered.slice((page - 1) * pageSize, page * pageSize)
  const groupName = (id) => store.questionGroups.find((g) => g.id === id)?.name || '—'
  const mcqCount = store.questions.filter((q) => q.type === 'Multiple Choice').length
  const shortCount = store.questions.filter((q) => q.type === 'Short Answer').length

  const openAdd = () => {
    setEditing(null)
    setForm({ ...empty, className: classOpts[0] || '', subject: subjectOpts[0] || empty.subject })
    setErrors({})
    setOpen(true)
  }
  const openEdit = (item) => {
    setEditing(item)
    setForm({
      ...empty,
      ...item,
      options: item.type === 'Multiple Choice' ? [...item.options, '', '', '', ''].slice(0, Math.max(4, item.options.length)) : ['', '', '', ''],
    })
    setErrors({})
    setOpen(true)
  }

  const changeGroup = (groupId) => {
    const group = store.questionGroups.find((g) => g.id === groupId)
    setForm((prev) => ({
      ...prev,
      groupId,
      className: group?.className || prev.className,
      subject: group?.subject || prev.subject,
    }))
  }

  const changeType = (type) => {
    setForm((prev) => ({
      ...prev,
      type,
      options: type === 'Multiple Choice' ? ['', '', '', ''] : type === 'True / False' ? ['True', 'False'] : [],
      answer: type === 'True / False' ? 'True' : '',
    }))
  }

  const validate = () => {
    const next = {}
    if (!form.groupId) next.groupId = 'Question group is required'
    if (!form.question.trim()) next.question = 'Question text is required'
    if (!form.answer.trim()) next.answer = 'Correct answer is required'
    if (!(Number(form.marks) > 0)) next.marks = 'Marks must be greater than zero'
    if (form.type === 'Multiple Choice') {
      const filled = form.options.map((o) => o.trim()).filter(Boolean)
      if (filled.length < 2) next.options = 'Provide at least two options'
      else if (!filled.includes(form.answer.trim())) next.answer = 'Answer must match one of the options'
    }
    setErrors(next)
    return Object.keys(next).length === 0
  }

  const save = () => {
    if (!validate()) { notify('Please fix validation errors', 'error'); return }
    const payload = {
      ...form,
      marks: Number(form.marks),
      options: form.type === 'Multiple Choice'
        ? form.options.map((o) => o.trim()).filter(Boolean)
        : form.type === 'True / False' ? ['True', 'False'] : [],
    }
    if (editing) { updateQuestion(editing.id, payload); notify('Question updated') }
    else { addQuestion(payload); notify('Question added') }
    setOpen(false)
  }

  const toggle = (item) => {
    updateQuestion(item.id, { status: item.status === 'Active' ? 'Inactive' : 'Active' })
    notify('Status updated')
  }

  const remove = () => {
    if (!confirm) return
    deleteQuestion(confirm.id)
    notify('Question deleted')
    setConfirm(null)
  }

  const exportRows = () => [
    ['Question', 'Group', 'Type', 'Class', 'Subject', 'Marks', 'Answer', 'Status'],
    ...filtered.map((q) => [q.question, groupName(q.groupId), q.type, q.className, q.subject, q.marks, q.answer, q.status]),
  ]

  return (
    <div className="space-y-5">
      <PageHeader icon={HelpCircle} title="Question Bank" subtitle="Maintain the reusable question pool for online quizzes and tests">
        <button onClick={() => downloadTableCsv('question-bank.csv', exportRows())} className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"><Download className="h-4 w-4" />Export</button>
        <button onClick={openAdd} className="inline-flex items-center gap-2 rounded-xl bg-emerald-800 px-4 py-2.5 text-xs font-semibold text-white hover:bg-emerald-900"><Plus className="h-4 w-4" />Add Question</button>
      </PageHeader>

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <SummaryCard label="Total Questions" value={store.questions.length} icon={HelpCircle} tone="emerald" />
        <SummaryCard label="Multiple Choice" value={mcqCount} icon={ListChecks} tone="blue" />
        <SummaryCard label="Short Answer" value={shortCount} icon={ListChecks} tone="gold" />
        <SummaryCard label="Question Groups" value={store.questionGroups.length} icon={ListChecks} tone="slate" />
      </div>

      <Panel className="p-4">
        <div className="grid grid-cols-1 gap-3 md:grid-cols-4">
          <SearchBox value={search} onChange={setSearch} placeholder="Search question or subject..." />
          <select value={groupFilter} onChange={(e) => setGroupFilter(e.target.value)} className={selectClass}>
            <option value="all">All Groups</option>
            {store.questionGroups.map((g) => <option key={g.id} value={g.id}>{g.name}</option>)}
          </select>
          <select value={typeFilter} onChange={(e) => setTypeFilter(e.target.value)} className={selectClass}>
            <option value="all">All Types</option>
            {questionTypes.map((t) => <option key={t}>{t}</option>)}
          </select>
          <button onClick={() => { setSearch(''); setGroupFilter('all'); setTypeFilter('all') }} className="rounded-xl border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50">Reset Filters</button>
        </div>
      </Panel>

      <Panel>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[980px] text-left text-xs">
            <thead className="border-b border-slate-200 bg-slate-50 text-slate-600"><tr>
              <th className="p-3">SL</th><th className="p-3">Question</th><th className="p-3">Group</th><th className="p-3">Type</th><th className="p-3">Class / Subject</th><th className="p-3">Marks</th><th className="p-3">Answer</th><th className="p-3">Status</th><th className="p-3 text-right">Actions</th>
            </tr></thead>
            <tbody className="divide-y divide-slate-100">
              {paged.length === 0 && <tr><td colSpan={9}><EmptyState title="No questions found" message="Add a question or adjust the filters." /></td></tr>}
              {paged.map((item, index) => (
                <tr key={item.id} className="hover:bg-slate-50/70">
                  <td className="p-3">{(page - 1) * pageSize + index + 1}</td>
                  <td className="p-3"><div className="max-w-[320px] truncate font-semibold text-slate-900">{item.question}</div><div className="text-[10px] text-slate-500">{item.options.length ? item.options.join(' · ') : 'Written answer'}</div></td>
                  <td className="p-3">{groupName(item.groupId)}</td>
                  <td className="p-3">{item.type}</td>
                  <td className="p-3">{item.className}<div className="text-[10px] text-slate-500">{item.subject}</div></td>
                  <td className="p-3">{item.marks}</td>
                  <td className="p-3 max-w-[160px] truncate text-emerald-800">{item.answer}</td>
                  <td className="p-3"><Pill tone={item.status === 'Active' ? 'emerald' : 'slate'}>{item.status}</Pill></td>
                  <td className="p-3"><div className="flex justify-end gap-1">
                    <button title="Activate/Deactivate" onClick={() => toggle(item)} className="rounded-lg p-1.5 text-slate-600 hover:bg-slate-100"><Power className="h-4 w-4" /></button>
                    <button title="Edit" onClick={() => openEdit(item)} className="rounded-lg p-1.5 text-blue-700 hover:bg-slate-100"><Edit className="h-4 w-4" /></button>
                    <button title="Delete" onClick={() => setConfirm(item)} className="rounded-lg p-1.5 text-rose-600 hover:bg-rose-50"><Trash2 className="h-4 w-4" /></button>
                  </div></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <Paginator page={page} setPage={setPage} total={filtered.length} pageSize={pageSize} label="questions" />
      </Panel>

      <Modal open={open} onClose={() => setOpen(false)} title={editing ? 'Edit Question' : 'Add Question'} icon={HelpCircle} size="lg"
        footer={<><button onClick={() => setOpen(false)} className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-bold text-slate-600">Cancel</button><button onClick={save} className="rounded-xl bg-emerald-800 px-4 py-2 text-xs font-bold text-white">Save Question</button></>}>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <Field label="Question Group" required error={errors.groupId}><select value={form.groupId} onChange={(e) => changeGroup(e.target.value)} className={selectClass}><option value="">Select group</option>{store.questionGroups.map((g) => <option key={g.id} value={g.id}>{g.name}</option>)}</select></Field>
          <Field label="Question Type"><select value={form.type} onChange={(e) => changeType(e.target.value)} className={selectClass}>{questionTypes.map((t) => <option key={t}>{t}</option>)}</select></Field>
          <Field label="Question" required error={errors.question} className="sm:col-span-2"><textarea rows={3} value={form.question} onChange={(e) => setForm((p) => ({ ...p, question: e.target.value }))} className={inputClass} placeholder="Enter the question text" /></Field>
          {form.type === 'Multiple Choice' && (
            <Field label="Options" required error={errors.options} className="sm:col-span-2">
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                {form.options.map((option, index) => (
                  <input key={index} value={option} onChange={(e) => setForm((p) => ({ ...p, options: p.options.map((o, i) => (i === index ? e.target.value : o)) }))} className={inputClass} placeholder={`Option ${index + 1}`} />
                ))}
              </div>
            </Field>
          )}
          {form.type === 'True / False' ? (
            <Field label="Correct Answer" required error={errors.answer}><select value={form.answer} onChange={(e) => setForm((p) => ({ ...p, answer: e.target.value }))} className={selectClass}><option>True</option><option>False</option></select></Field>
          ) : (
            <Field label="Correct Answer" required error={errors.answer}><input value={form.answer} onChange={(e) => setForm((p) => ({ ...p, answer: e.target.value }))} className={inputClass} placeholder={form.type === 'Multiple Choice' ? 'Must match one option' : 'Expected answer'} /></Field>
          )}
          <Field label="Marks" required error={errors.marks}><input type="number" min="1" value={form.marks} onChange={(e) => setForm((p) => ({ ...p, marks: e.target.value }))} className={inputClass} /></Field>
          <Field label="Class"><select value={form.className} onChange={(e) => setForm((p) => ({ ...p, className: e.target.value }))} className={selectClass}>{classOpts.map((c) => <option key={c}>{c}</option>)}</select></Field>
          <Field label="Subject"><select value={form.subject} onChange={(e) => setForm((p) => ({ ...p, subject: e.target.value }))} className={selectClass}>{subjectOpts.map((s) => <option key={s}>{s}</option>)}</select></Field>
          <Field label="Status"><select value={form.status} onChange={(e) => setForm((p) => ({ ...p, status: e.target.value }))} className={selectClass}><option>Active</option><option>Inactive</option></select></Field>
        </div>
      </Modal>

      <ConfirmDialog open={!!confirm} onClose={() => setConfirm(null)} onConfirm={remove} title="Delete Question?" message={confirm ? `Delete this question: "${confirm.question}"?` : ''} confirmLabel="Delete" />
      <ToastHost toast={toast} onClose={clearToast} />
    </div>
  )
}
