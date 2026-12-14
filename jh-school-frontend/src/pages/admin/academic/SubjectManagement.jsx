import { useEffect, useMemo, useState } from 'react'
import { useOutletContext } from 'react-router-dom'
import {
  BookOpen,
  CheckCircle2,
  Edit,
  Filter,
  Languages,
  Plus,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react'
import { cn } from '../../../lib/utils'
import {
  addSubject,
  deleteSubject,
  updateSubject,
  useAcademicStore,
} from './academicStore'
import {
  ConfirmDialog,
  EmptyState,
  Field,
  PageHeader,
  Paginator,
  Panel,
  Pill,
  SearchBox,
  StatusBadge,
  SummaryCard,
  Tabs,
  ToastHost,
  inputClass,
  selectClass,
  useToast,
} from './AcademicUI'

const emptyForm = {
  name: '',
  code: '',
  type: 'Theory',
  description: '',
  status: 'Active',
}

const typeTones = {
  Theory: 'blue',
  Practical: 'emerald',
  Language: 'violet',
  Other: 'gold',
}

export function SubjectManagement() {
  const outletCtx = useOutletContext() || {}
  const store = useAcademicStore(outletCtx.branchesList)
  const { toast, notify, clearToast } = useToast()

  const [tab, setTab] = useState('list')
  const [search, setSearch] = useState('')
  const [typeFilter, setTypeFilter] = useState('all')
  const [statusFilter, setStatusFilter] = useState('all')
  const [page, setPage] = useState(1)

  const [form, setForm] = useState(emptyForm)
  const [editingId, setEditingId] = useState(null)
  const [errors, setErrors] = useState({})
  const [confirmState, setConfirmState] = useState(null)

  useEffect(() => {
    setPage(1)
  }, [search, typeFilter, statusFilter])

  const filtered = useMemo(() => {
    const query = search.trim().toLowerCase()
    return store.subjects.filter((subject) => {
      const matchesQuery =
        !query ||
        subject.name.toLowerCase().includes(query) ||
        subject.code.toLowerCase().includes(query) ||
        (subject.description || '').toLowerCase().includes(query)
      const matchesType = typeFilter === 'all' || subject.type === typeFilter
      const matchesStatus = statusFilter === 'all' || subject.status === statusFilter
      return matchesQuery && matchesType && matchesStatus
    })
  }, [store.subjects, search, typeFilter, statusFilter])

  const safePage = Math.min(page, Math.max(1, Math.ceil(filtered.length / 5)))
  const pageItems = filtered.slice((safePage - 1) * 5, safePage * 5)

  const usageCount = (subjectId) =>
    store.subjectAssignments.filter((item) => item.subjectIds.includes(subjectId)).length

  const resetForm = () => {
    setForm(emptyForm)
    setEditingId(null)
    setErrors({})
  }

  const openAdd = () => {
    resetForm()
    setTab('add')
  }

  const openEdit = (subject) => {
    setForm({
      name: subject.name,
      code: subject.code,
      type: subject.type,
      description: subject.description || '',
      status: subject.status,
    })
    setEditingId(subject.id)
    setErrors({})
    setTab('add')
  }

  const handleSubmit = (event) => {
    event.preventDefault()
    const nextErrors = {}
    if (!form.name.trim()) nextErrors.name = 'Subject name is required.'
    if (!form.code.trim()) nextErrors.code = 'Subject code is required.'
    if (!form.type) nextErrors.type = 'Subject type is required.'

    const duplicateName = store.subjects.find(
      (item) =>
        item.id !== editingId &&
        item.name.trim().toLowerCase() === form.name.trim().toLowerCase(),
    )
    if (duplicateName) nextErrors.name = 'A subject with this name already exists.'

    const duplicateCode = store.subjects.find(
      (item) =>
        item.id !== editingId &&
        item.code.trim().toUpperCase() === form.code.trim().toUpperCase(),
    )
    if (duplicateCode) nextErrors.code = 'This subject code is already in use.'

    if (Object.keys(nextErrors).length) {
      setErrors(nextErrors)
      notify('Please correct the highlighted fields before saving.', 'error')
      return
    }

    const payload = {
      name: form.name.trim(),
      code: form.code.trim().toUpperCase(),
      type: form.type,
      description: form.description.trim(),
      status: form.status,
    }

    if (editingId) {
      updateSubject(editingId, payload)
      notify('Subject updated successfully.')
    } else {
      addSubject(payload)
      notify('Subject created successfully.')
    }
    resetForm()
    setTab('list')
  }

  const handleDelete = () => {
    if (!confirmState) return
    deleteSubject(confirmState.id)
    notify(`Subject "${confirmState.name}" was deleted and removed from class assignments.`)
    setConfirmState(null)
  }

  const activeCount = store.subjects.filter((item) => item.status === 'Active').length
  const theoryCount = store.subjects.filter((item) => item.type === 'Theory').length
  const practicalCount = store.subjects.filter((item) => item.type === 'Practical').length
  const languageCount = store.subjects.filter((item) => item.type === 'Language').length

  return (
    <div className="space-y-5">
      <PageHeader
        icon={BookOpen}
        title="Subject Management"
        subtitle="Maintain the subject master used across class assignments, teacher allocation and timetables"
      >
        <button
          type="button"
          onClick={openAdd}
          className="flex items-center gap-2 rounded-xl bg-emerald-800 px-4 py-2.5 text-xs font-semibold text-white shadow-sm hover:bg-emerald-900"
        >
          <Plus className="h-4 w-4" />
          Add Subject
        </button>
      </PageHeader>

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <SummaryCard label="Total Subjects" value={store.subjects.length} hint={`${activeCount} active`} icon={BookOpen} />
        <SummaryCard label="Theory Subjects" value={theoryCount} hint="Classroom teaching" icon={Sparkles} tone="blue" />
        <SummaryCard label="Practical Subjects" value={practicalCount} hint="Lab / activity based" icon={CheckCircle2} tone="emerald" />
        <SummaryCard label="Language Subjects" value={languageCount} hint="Tamil, English, Arabic" icon={Languages} tone="gold" />
      </div>

      <Tabs
        active={tab}
        onChange={(nextTab) => {
          if (nextTab === 'add' && !editingId) resetForm()
          setTab(nextTab)
        }}
        tabs={[
          { key: 'list', label: 'Subject List', icon: BookOpen, count: store.subjects.length },
          { key: 'add', label: editingId ? 'Edit Subject' : 'Add Subject', icon: Plus },
        ]}
      />

      {tab === 'list' && (
        <>
          <Panel className="flex flex-col gap-3 p-4 md:flex-row md:items-center md:justify-between">
            <SearchBox
              value={search}
              onChange={setSearch}
              placeholder="Search subjects by name, code or description..."
              className="md:max-w-sm"
            />
            <div className="flex flex-wrap items-center gap-2">
              <Filter className="h-4 w-4 text-slate-400" />
              <select value={typeFilter} onChange={(e) => setTypeFilter(e.target.value)} className={cn(selectClass, 'mt-0 w-auto')}>
                <option value="all">All Subject Types</option>
                <option value="Theory">Theory</option>
                <option value="Practical">Practical</option>
                <option value="Language">Language</option>
                <option value="Other">Other</option>
              </select>
              <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} className={cn(selectClass, 'mt-0 w-auto')}>
                <option value="all">All Status</option>
                <option value="Active">Active</option>
                <option value="Inactive">Inactive</option>
              </select>
            </div>
          </Panel>

          <Panel className="overflow-hidden">
            {filtered.length === 0 ? (
              <EmptyState
                icon={BookOpen}
                title="No subjects found"
                message="Try a different search term or filter, or create a new subject in the subject master."
                action={
                  <button
                    type="button"
                    onClick={openAdd}
                    className="rounded-xl bg-emerald-800 px-4 py-2 text-xs font-bold text-white hover:bg-emerald-900"
                  >
                    Add Subject
                  </button>
                }
              />
            ) : (
              <>
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="border-b border-slate-200 bg-slate-50 font-semibold text-slate-600">
                      <tr>
                        <th className="px-4 py-3.5">SL No</th>
                        <th className="px-4 py-3.5">Subject Code</th>
                        <th className="px-4 py-3.5">Subject Name</th>
                        <th className="px-4 py-3.5">Subject Type</th>
                        <th className="px-4 py-3.5">Description</th>
                        <th className="px-4 py-3.5 text-center">Status</th>
                        <th className="px-4 py-3.5 text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {pageItems.map((subject, index) => (
                        <tr key={subject.id} className="transition-colors hover:bg-slate-50/70">
                          <td className="px-4 py-3.5 font-semibold text-slate-400">
                            {(safePage - 1) * 5 + index + 1}
                          </td>
                          <td className="px-4 py-3.5">
                            <span className="rounded border border-emerald-200 bg-emerald-50 px-1.5 py-0.5 font-mono text-[10px] font-bold text-emerald-800">
                              {subject.code}
                            </span>
                          </td>
                          <td className="px-4 py-3.5">
                            <div className="font-bold text-slate-900">{subject.name}</div>
                            <span className="text-[10px] text-slate-400">
                              Assigned to {usageCount(subject.id)} section
                              {usageCount(subject.id) === 1 ? '' : 's'}
                            </span>
                          </td>
                          <td className="px-4 py-3.5">
                            <Pill tone={typeTones[subject.type] || 'slate'}>{subject.type}</Pill>
                          </td>
                          <td className="max-w-[260px] px-4 py-3.5 text-slate-600">
                            <span className="line-clamp-2">{subject.description || '—'}</span>
                          </td>
                          <td className="px-4 py-3.5 text-center">
                            <StatusBadge status={subject.status} />
                          </td>
                          <td className="px-4 py-3.5">
                            <div className="flex items-center justify-end gap-1">
                              <button
                                type="button"
                                onClick={() => openEdit(subject)}
                                className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 hover:text-emerald-800"
                                title="Edit subject"
                              >
                                <Edit className="h-3.5 w-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() => setConfirmState(subject)}
                                className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                                title="Delete subject"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                <Paginator page={safePage} setPage={setPage} total={filtered.length} pageSize={5} label="subjects" />
              </>
            )}
          </Panel>
        </>
      )}

      {tab === 'add' && (
        <Panel className="p-5 sm:p-6">
          <div className="mb-5 flex items-start justify-between gap-3 border-b border-slate-100 pb-4">
            <div>
              <h2 className="text-sm font-bold text-slate-900">
                {editingId ? 'Edit Subject' : 'Add New Subject'}
              </h2>
              <p className="mt-0.5 text-[11px] text-slate-500">
                Subjects created here become available for class assignment and teacher allocation.
              </p>
            </div>
            {editingId && (
              <button
                type="button"
                onClick={() => {
                  resetForm()
                  setTab('list')
                }}
                className="rounded-lg border border-slate-200 p-1.5 text-slate-500 hover:bg-slate-50"
                title="Discard edit"
              >
                <X className="h-4 w-4" />
              </button>
            )}
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid gap-4 md:grid-cols-2">
              <Field label="Subject Name" required error={errors.name}>
                <input
                  type="text"
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  placeholder="e.g. Mathematics"
                  className={inputClass}
                />
              </Field>
              <Field label="Subject Code" required error={errors.code}>
                <input
                  type="text"
                  value={form.code}
                  onChange={(e) => setForm({ ...form, code: e.target.value.toUpperCase() })}
                  placeholder="e.g. MAT-103"
                  className={inputClass}
                />
              </Field>
              <Field label="Subject Type" required error={errors.type}>
                <select
                  value={form.type}
                  onChange={(e) => setForm({ ...form, type: e.target.value })}
                  className={selectClass}
                >
                  <option value="Theory">Theory</option>
                  <option value="Practical">Practical</option>
                  <option value="Language">Language</option>
                  <option value="Other">Other</option>
                </select>
              </Field>
              <Field label="Status">
                <select
                  value={form.status}
                  onChange={(e) => setForm({ ...form, status: e.target.value })}
                  className={selectClass}
                >
                  <option value="Active">Active</option>
                  <option value="Inactive">Inactive</option>
                </select>
              </Field>
            </div>
            <Field label="Description">
              <textarea
                rows={3}
                value={form.description}
                onChange={(e) => setForm({ ...form, description: e.target.value })}
                placeholder="Short description of the subject syllabus or purpose..."
                className={inputClass}
              />
            </Field>

            <div className="flex flex-wrap items-center justify-end gap-2 border-t border-slate-100 pt-4">
              <button
                type="button"
                onClick={() => {
                  resetForm()
                  setTab('list')
                }}
                className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-bold text-slate-600 hover:bg-slate-50"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="flex items-center gap-2 rounded-xl bg-emerald-800 px-5 py-2 text-xs font-bold text-white hover:bg-emerald-900"
              >
                <CheckCircle2 className="h-4 w-4" />
                {editingId ? 'Update Subject' : 'Save Subject'}
              </button>
            </div>
          </form>
        </Panel>
      )}

      <ConfirmDialog
        open={Boolean(confirmState)}
        onClose={() => setConfirmState(null)}
        onConfirm={handleDelete}
        title="Delete Subject"
        message={
          confirmState
            ? `Deleting "${confirmState.name}" will remove it from every class assignment and delete subject-teacher allocations and timetable periods that use it. This cannot be undone.`
            : ''
        }
        confirmLabel="Delete Subject"
      />

      <ToastHost toast={toast} onClose={clearToast} />
    </div>
  )
}
