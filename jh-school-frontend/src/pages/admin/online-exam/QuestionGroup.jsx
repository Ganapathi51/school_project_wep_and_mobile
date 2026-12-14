import { useEffect, useMemo, useState } from 'react'
import { useOutletContext } from 'react-router-dom'
import { Download, Edit, FolderOpen, ListChecks, Plus, Power, Trash2 } from 'lucide-react'
import {
  addQuestionGroup, deleteQuestionGroup, updateQuestionGroup, useOnlineExamStore,
} from '../../../data/onlineExamStore'
import { onlineExamSubjects } from '../../../data/onlineExamData'
import { getClassesForBranch } from '../../../data/examCatalogUtils'
import { downloadTableCsv } from '../../../lib/tableExport'
import {
  ConfirmDialog, EmptyState, Field, Modal, PageHeader, Paginator, Panel, Pill, SearchBox,
  SummaryCard, ToastHost, inputClass, selectClass, useToast,
} from '../academic/AcademicUI'

const empty = { name: '', subject: 'English', className: '', description: '', status: 'Active' }

export function QuestionGroup() {
  const outletCtx = useOutletContext() || {}
  const selectedBranch = outletCtx.selectedBranch || 'all'
  const store = useOnlineExamStore(outletCtx.branchesList)
  const classOpts = getClassesForBranch(store, selectedBranch)
  const subjectOpts = store.subjects?.length ? store.subjects : onlineExamSubjects
  const { toast, notify, clearToast } = useToast()
  const [search, setSearch] = useState('')
  const [classFilter, setClassFilter] = useState('all')
  const [page, setPage] = useState(1)
  const [open, setOpen] = useState(false)
  const [editing, setEditing] = useState(null)
  const [form, setForm] = useState(empty)
  const [errors, setErrors] = useState({})
  const [confirm, setConfirm] = useState(null)

  useEffect(() => { setPage(1) }, [search, classFilter])

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase()
    return store.questionGroups.filter((g) => {
      if (classFilter !== 'all' && g.className !== classFilter) return false
      if (q && !g.name.toLowerCase().includes(q) && !(g.description || '').toLowerCase().includes(q)) return false
      return true
    })
  }, [store.questionGroups, search, classFilter])

  const pageSize = 6
  const paged = filtered.slice((page - 1) * pageSize, page * pageSize)
  const active = store.questionGroups.filter((g) => g.status === 'Active').length
  const countFor = (groupId) => store.questions.filter((q) => q.groupId === groupId).length
  const examCountFor = (groupId) => store.onlineExams.filter((e) => e.groupId === groupId).length

  const openAdd = () => {
    setEditing(null)
    setForm({ ...empty, className: classOpts[0] || '', subject: subjectOpts[0] || empty.subject })
    setErrors({})
    setOpen(true)
  }
  const openEdit = (group) => { setEditing(group); setForm({ ...empty, ...group }); setErrors({}); setOpen(true) }

  const validate = () => {
    const next = {}
    if (!form.name.trim()) next.name = 'Group name is required'
    if (!form.subject) next.subject = 'Subject is required'
    if (!form.className) next.className = 'Class is required'
    const duplicate = store.questionGroups.find((g) => g.id !== editing?.id && g.name.trim().toLowerCase() === form.name.trim().toLowerCase() && g.className === form.className)
    if (duplicate) next.name = 'A group with this name already exists for the selected class'
    setErrors(next)
    return Object.keys(next).length === 0
  }

  const save = () => {
    if (!validate()) { notify('Please fix validation errors', 'error'); return }
    if (editing) { updateQuestionGroup(editing.id, form); notify('Question group updated') }
    else { addQuestionGroup(form); notify('Question group created') }
    setOpen(false)
  }

  const toggle = (group) => {
    updateQuestionGroup(group.id, { status: group.status === 'Active' ? 'Inactive' : 'Active' })
    notify('Status updated')
  }

  const remove = () => {
    if (!confirm) return
    deleteQuestionGroup(confirm.id)
    notify('Question group deleted')
    setConfirm(null)
  }

  const exportRows = () => [
    ['Group Name', 'Subject', 'Class', 'Description', 'Questions', 'Linked Quizzes', 'Status'],
    ...filtered.map((g) => [g.name, g.subject, g.className, g.description, countFor(g.id), examCountFor(g.id), g.status]),
  ]

  return (
    <div className="space-y-5">
      <PageHeader icon={FolderOpen} title="Question Group" subtitle="Organise question bank entries into reusable quiz groups">
        <button onClick={() => downloadTableCsv('question-groups.csv', exportRows())} className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"><Download className="h-4 w-4" />Export</button>
        <button onClick={openAdd} className="inline-flex items-center gap-2 rounded-xl bg-emerald-800 px-4 py-2.5 text-xs font-semibold text-white hover:bg-emerald-900"><Plus className="h-4 w-4" />Add Group</button>
      </PageHeader>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <SummaryCard label="Total Groups" value={store.questionGroups.length} icon={FolderOpen} tone="emerald" />
        <SummaryCard label="Active Groups" value={active} icon={Power} tone="blue" />
        <SummaryCard label="Total Questions" value={store.questions.length} icon={ListChecks} tone="gold" />
      </div>

      <Panel className="p-4">
        <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
          <SearchBox value={search} onChange={setSearch} placeholder="Search group name or description..." />
          <select value={classFilter} onChange={(e) => setClassFilter(e.target.value)} className={selectClass}>
            <option value="all">All Classes</option>
            {classOpts.map((c) => <option key={c}>{c}</option>)}
          </select>
          <button onClick={() => { setSearch(''); setClassFilter('all') }} className="rounded-xl border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50">Reset Filters</button>
        </div>
      </Panel>

      <Panel>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[860px] text-left text-xs">
            <thead className="border-b border-slate-200 bg-slate-50 text-slate-600"><tr>
              <th className="p-3">SL</th><th className="p-3">Group Name</th><th className="p-3">Subject</th><th className="p-3">Class</th><th className="p-3">Questions</th><th className="p-3">Quizzes</th><th className="p-3">Status</th><th className="p-3 text-right">Actions</th>
            </tr></thead>
            <tbody className="divide-y divide-slate-100">
              {paged.length === 0 && <tr><td colSpan={8}><EmptyState title="No question groups found" message="Add a group or adjust the filters." /></td></tr>}
              {paged.map((group, index) => (
                <tr key={group.id} className="hover:bg-slate-50/70">
                  <td className="p-3">{(page - 1) * pageSize + index + 1}</td>
                  <td className="p-3"><div className="font-semibold text-slate-900">{group.name}</div><div className="max-w-[280px] truncate text-[10px] text-slate-500">{group.description}</div></td>
                  <td className="p-3">{group.subject}</td>
                  <td className="p-3">{group.className}</td>
                  <td className="p-3">{countFor(group.id)}</td>
                  <td className="p-3">{examCountFor(group.id)}</td>
                  <td className="p-3"><Pill tone={group.status === 'Active' ? 'emerald' : 'slate'}>{group.status}</Pill></td>
                  <td className="p-3"><div className="flex justify-end gap-1">
                    <button title="Activate/Deactivate" onClick={() => toggle(group)} className="rounded-lg p-1.5 text-slate-600 hover:bg-slate-100"><Power className="h-4 w-4" /></button>
                    <button title="Edit" onClick={() => openEdit(group)} className="rounded-lg p-1.5 text-blue-700 hover:bg-slate-100"><Edit className="h-4 w-4" /></button>
                    <button title="Delete" onClick={() => setConfirm(group)} className="rounded-lg p-1.5 text-rose-600 hover:bg-rose-50"><Trash2 className="h-4 w-4" /></button>
                  </div></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <Paginator page={page} setPage={setPage} total={filtered.length} pageSize={pageSize} label="groups" />
      </Panel>

      <Modal open={open} onClose={() => setOpen(false)} title={editing ? 'Edit Question Group' : 'Add Question Group'} icon={FolderOpen}
        footer={<><button onClick={() => setOpen(false)} className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-bold text-slate-600">Cancel</button><button onClick={save} className="rounded-xl bg-emerald-800 px-4 py-2 text-xs font-bold text-white">Save Group</button></>}>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <Field label="Group Name" required error={errors.name} className="sm:col-span-2"><input value={form.name} onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))} className={inputClass} placeholder="e.g. Mathematics - Standard I" /></Field>
          <Field label="Subject" required error={errors.subject}><select value={form.subject} onChange={(e) => setForm((p) => ({ ...p, subject: e.target.value }))} className={selectClass}>{subjectOpts.map((s) => <option key={s}>{s}</option>)}</select></Field>
          <Field label="Class" required error={errors.className}><select value={form.className} onChange={(e) => setForm((p) => ({ ...p, className: e.target.value }))} className={selectClass}>{classOpts.map((c) => <option key={c}>{c}</option>)}</select></Field>
          <Field label="Status"><select value={form.status} onChange={(e) => setForm((p) => ({ ...p, status: e.target.value }))} className={selectClass}><option>Active</option><option>Inactive</option></select></Field>
          <Field label="Description" className="sm:col-span-2"><textarea rows={3} value={form.description} onChange={(e) => setForm((p) => ({ ...p, description: e.target.value }))} className={inputClass} /></Field>
        </div>
      </Modal>

      <ConfirmDialog open={!!confirm} onClose={() => setConfirm(null)} onConfirm={remove} title="Delete Question Group?" message={confirm ? `Delete "${confirm.name}"? All ${countFor(confirm.id)} questions in this group will also be removed. Linked quizzes will remain without a group.` : ''} confirmLabel="Delete" />
      <ToastHost toast={toast} onClose={clearToast} />
    </div>
  )
}
