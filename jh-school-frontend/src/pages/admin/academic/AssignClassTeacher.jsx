import { useEffect, useMemo, useState } from 'react'
import { useOutletContext } from 'react-router-dom'
import {
  BookOpen,
  Edit,
  Filter,
  Layers,
  Plus,
  Trash2,
  UserCheck,
  Users,
} from 'lucide-react'
import { cn } from '../../../lib/utils'
import {
  addTeacherAllocation,
  deleteTeacherAllocation,
  findActiveClassTeacher,
  findDuplicateAllocation,
  getAssignedSubjects,
  getSubject,
  getTeacher,
  updateTeacherAllocation,
  useAcademicStore,
} from './academicStore'
import { defaultAcademicYear } from './academicData'
import {
  ConfirmDialog,
  EmptyState,
  Field,
  Modal,
  PageHeader,
  Paginator,
  Panel,
  Pill,
  SearchBox,
  StatusBadge,
  SummaryCard,
  ToastHost,
  inputClass,
  selectClass,
  useToast,
} from './AcademicUI'

const today = new Date().toISOString().slice(0, 10)

const emptyForm = {
  branchId: '',
  classId: '',
  sectionId: '',
  teacherId: '',
  type: 'Class Teacher',
  subjectId: '',
  academicYear: defaultAcademicYear,
  effectiveFrom: today,
  status: 'Active',
}

export function AssignClassTeacher() {
  const outletCtx = useOutletContext() || {}
  const selectedBranch = outletCtx.selectedBranch || 'all'
  const store = useAcademicStore(outletCtx.branchesList)
  const { toast, notify, clearToast } = useToast()

  const defaultBranchId = useMemo(() => {
    if (
      selectedBranch !== 'all' &&
      store.branches.some((branch) => String(branch.id) === String(selectedBranch))
    ) {
      return String(selectedBranch)
    }
    return String(store.branches[0]?.id || '')
  }, [selectedBranch, store.branches])

  const [search, setSearch] = useState('')
  const [branchFilter, setBranchFilter] = useState(selectedBranch)
  const [classFilter, setClassFilter] = useState('')
  const [sectionFilter, setSectionFilter] = useState('')
  const [typeFilter, setTypeFilter] = useState('all')
  const [statusFilter, setStatusFilter] = useState('all')
  const [page, setPage] = useState(1)

  useEffect(() => {
    const validIds = new Set(store.branches.map((b) => String(b.id)))
    setBranchFilter(selectedBranch !== 'all' && validIds.has(String(selectedBranch)) ? String(selectedBranch) : 'all')
  }, [selectedBranch, store.branches])

  const [modalOpen, setModalOpen] = useState(false)
  const [editingId, setEditingId] = useState(null)
  const [form, setForm] = useState(emptyForm)
  const [errors, setErrors] = useState({})
  const [confirmState, setConfirmState] = useState(null)

  const branchName = useMemo(
    () =>
      store.branches.reduce((acc, branch) => {
        acc[branch.id] = branch.shortName
        return acc
      }, {}),
    [store.branches],
  )

  const classMap = useMemo(
    () =>
      store.classes.reduce((acc, item) => {
        acc[item.id] = item
        return acc
      }, {}),
    [store.classes],
  )

  const sectionMap = useMemo(
    () =>
      store.sections.reduce((acc, item) => {
        acc[item.id] = item
        return acc
      }, {}),
    [store.sections],
  )

  useEffect(() => {
    setPage(1)
  }, [search, branchFilter, classFilter, sectionFilter, typeFilter, statusFilter])

  useEffect(() => {
    setClassFilter('')
    setSectionFilter('')
  }, [branchFilter])

  const filterClasses = useMemo(
    () =>
      store.classes.filter(
        (item) => branchFilter === 'all' || String(item.branchId) === String(branchFilter),
      ),
    [store.classes, branchFilter],
  )

  const filterSections = useMemo(() => {
    if (classFilter) return store.sections.filter((item) => item.classId === classFilter)
    return store.sections.filter(
      (item) => branchFilter === 'all' || String(item.branchId) === String(branchFilter),
    )
  }, [store.sections, classFilter, branchFilter])

  const rows = useMemo(() => {
    const query = search.trim().toLowerCase()
    return store.teacherAllocations
      .map((allocation) => {
        const teacher = getTeacher(allocation.teacherId)
        const section = sectionMap[allocation.sectionId]
        const classItem = classMap[allocation.classId]
        return {
          ...allocation,
          teacher,
          section,
          classItem,
          subject: allocation.subjectId ? getSubject(allocation.subjectId) : null,
        }
      })
      .filter((row) => {
        const matchesQuery =
          !query ||
          (row.teacher?.name || '').toLowerCase().includes(query) ||
          (row.teacher?.employeeId || '').toLowerCase().includes(query) ||
          (classMap[row.classId]?.name || '').toLowerCase().includes(query)
        const matchesBranch = branchFilter === 'all' || String(row.branchId) === String(branchFilter)
        const matchesClass = !classFilter || row.classId === classFilter
        const matchesSection = !sectionFilter || row.sectionId === sectionFilter
        const matchesType = typeFilter === 'all' || row.type === typeFilter
        const matchesStatus = statusFilter === 'all' || row.status === statusFilter
        return (
          matchesQuery &&
          matchesBranch &&
          matchesClass &&
          matchesSection &&
          matchesType &&
          matchesStatus
        )
      })
  }, [store.teacherAllocations, search, branchFilter, classFilter, sectionFilter, typeFilter, statusFilter, classMap, sectionMap, store.teachers, store.subjects])

  const safePage = Math.min(page, Math.max(1, Math.ceil(rows.length / 5)))
  const pageItems = rows.slice((safePage - 1) * 5, safePage * 5)

  const formClasses = store.classes.filter(
    (item) => String(item.branchId) === String(form.branchId),
  )
  const formSections = store.sections.filter(
    (item) => String(item.classId) === String(form.classId),
  )
  const formTeachers = store.teachers.filter(
    (item) =>
      (String(item.branchId) === String(form.branchId) || String(item.branchId) === 'all') &&
      item.role === 'Teacher' &&
      item.isActive !== false,
  )
  const formSubjects = getAssignedSubjects(form.classId, form.sectionId, form.academicYear)
  const selectedTeacher = getTeacher(form.teacherId)
  const selectedSection = form.sectionId ? sectionMap[form.sectionId] : null
  const selectedClass = form.classId ? classMap[form.classId] : null

  const classTeacherCount = store.teacherAllocations.filter(
    (item) => item.type === 'Class Teacher' && item.status === 'Active',
  ).length
  const subjectTeacherCount = store.teacherAllocations.filter(
    (item) => item.type === 'Subject Teacher' && item.status === 'Active',
  ).length

  const openAdd = () => {
    setEditingId(null)
    setForm({ ...emptyForm, branchId: defaultBranchId })
    setErrors({})
    setModalOpen(true)
  }

  const openEdit = (allocation) => {
    setEditingId(allocation.id)
    setForm({
      branchId: allocation.branchId,
      classId: allocation.classId,
      sectionId: allocation.sectionId,
      teacherId: allocation.teacherId,
      type: allocation.type,
      subjectId: allocation.subjectId || '',
      academicYear: allocation.academicYear || defaultAcademicYear,
      effectiveFrom: allocation.effectiveFrom || today,
      status: allocation.status,
    })
    setErrors({})
    setModalOpen(true)
  }

  const updateForm = (patch) => {
    setForm((prev) => {
      const next = { ...prev, ...patch }
      if ('branchId' in patch) {
        next.classId = ''
        next.sectionId = ''
        next.teacherId = ''
        next.subjectId = ''
      }
      if ('classId' in patch) {
        next.sectionId = ''
        next.subjectId = ''
      }
      if ('sectionId' in patch) {
        next.subjectId = ''
      }
      if ('type' in patch && patch.type === 'Class Teacher') {
        next.subjectId = ''
      }
      return next
    })
    setErrors({})
  }

  const handleSubmit = (event) => {
    event.preventDefault()
    const nextErrors = {}

    if (!form.branchId) nextErrors.branchId = 'Branch is required.'
    if (!form.classId) nextErrors.classId = 'Class is required.'
    if (!form.sectionId) nextErrors.sectionId = 'Section is required.'
    if (!form.teacherId) nextErrors.teacherId = 'Teacher is required.'
    if (!form.type) nextErrors.type = 'Allocation type is required.'
    if (form.type === 'Subject Teacher' && !form.subjectId) {
      nextErrors.subjectId = 'Subject is required for subject teacher allocation.'
    }
    if (form.type === 'Subject Teacher' && form.subjectId) {
      const assignedIds = getAssignedSubjects(
        form.classId,
        form.sectionId,
        form.academicYear,
      ).map((item) => item.id)
      if (!assignedIds.includes(form.subjectId)) {
        nextErrors.subjectId = 'This subject is not assigned to the selected class and section.'
      }
    }
    if (!form.effectiveFrom) nextErrors.effectiveFrom = 'Effective date is required.'

    if (form.type === 'Class Teacher' && form.status === 'Active') {
      const existingClassTeacher = findActiveClassTeacher(
        form.sectionId,
        editingId,
        form.academicYear,
      )
      if (existingClassTeacher && existingClassTeacher.teacherId !== form.teacherId) {
        nextErrors.teacherId =
          'This section already has an active class teacher. Remove or edit the existing allocation first.'
      }
    }

    if (!Object.keys(nextErrors).length) {
      const duplicate = findDuplicateAllocation({
        sectionId: form.sectionId,
        teacherId: form.teacherId,
        type: form.type,
        subjectId: form.type === 'Subject Teacher' ? form.subjectId : null,
        ignoreId: editingId,
        academicYear: form.academicYear,
      })
      if (duplicate && form.status === 'Active') {
        nextErrors.teacherId =
          form.type === 'Class Teacher'
            ? 'This teacher already has an active class teacher allocation for the section.'
            : 'This teacher already has an active allocation for the selected subject and section.'
      }
    }

    if (Object.keys(nextErrors).length) {
      setErrors(nextErrors)
      notify('Please review the allocation details and try again.', 'error')
      return
    }

    const payload = {
      branchId: form.branchId,
      classId: form.classId,
      sectionId: form.sectionId,
      teacherId: form.teacherId,
      type: form.type,
      subjectId: form.type === 'Subject Teacher' ? form.subjectId : null,
      academicYear: form.academicYear,
      effectiveFrom: form.effectiveFrom,
      status: form.status,
    }

    if (editingId) {
      updateTeacherAllocation(editingId, payload)
      notify('Teacher allocation updated successfully.')
    } else {
      addTeacherAllocation(payload)
      notify('Teacher allocation saved successfully.')
    }

    setModalOpen(false)
    setEditingId(null)
    setForm(emptyForm)
  }

  const handleRemove = () => {
    if (!confirmState) return
    deleteTeacherAllocation(confirmState.id)
    notify(
      `${confirmState.type} allocation for ${getTeacher(confirmState.teacherId)?.name || 'teacher'} was removed.`,
    )
    setConfirmState(null)
  }

  return (
    <div className="space-y-5">
      <PageHeader
        icon={UserCheck}
        title="Assign Class Teacher"
        subtitle="Allocate class teachers and subject teachers to every class and section"
      >
        <button
          type="button"
          onClick={openAdd}
          className="flex items-center gap-2 rounded-xl bg-emerald-800 px-4 py-2.5 text-xs font-semibold text-white shadow-sm hover:bg-emerald-900"
        >
          <Plus className="h-4 w-4" />
          Add Allocation
        </button>
      </PageHeader>

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <SummaryCard label="Total Allocations" value={store.teacherAllocations.length} hint="Class + subject teachers" icon={Users} />
        <SummaryCard label="Class Teachers" value={classTeacherCount} hint="One per section" icon={UserCheck} tone="blue" />
        <SummaryCard label="Subject Teachers" value={subjectTeacherCount} hint="Across all subjects" icon={BookOpen} tone="gold" />
        <SummaryCard label="Active Teachers" value={store.teachers.filter((t) => t.role === 'Teacher').length} hint="Available for allocation" icon={Layers} tone="slate" />
      </div>

      <Panel className="flex flex-col gap-3 p-4">
        <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-6">
          <div className="xl:col-span-2">
            <SearchBox
              value={search}
              onChange={setSearch}
              placeholder="Search teacher name or employee ID..."
            />
          </div>
          <select
            value={branchFilter}
            onChange={(e) => setBranchFilter(e.target.value)}
            className={cn(selectClass, 'mt-0')}
          >
            <option value="all">All Branches</option>
            {store.branches.map((branch) => (
              <option key={branch.id} value={branch.id}>
                {branch.shortName}
              </option>
            ))}
          </select>
          <select
            value={classFilter}
            onChange={(e) => {
              setClassFilter(e.target.value)
              setSectionFilter('')
            }}
            className={cn(selectClass, 'mt-0')}
          >
            <option value="">All Classes</option>
            {filterClasses.map((classItem) => (
              <option key={classItem.id} value={classItem.id}>
                {classItem.name}
              </option>
            ))}
          </select>
          <select
            value={sectionFilter}
            onChange={(e) => setSectionFilter(e.target.value)}
            className={cn(selectClass, 'mt-0')}
          >
            <option value="">All Sections</option>
            {filterSections.map((section) => (
              <option key={section.id} value={section.id}>
                {classMap[section.classId]?.name} · {section.name}
              </option>
            ))}
          </select>
          <select
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value)}
            className={cn(selectClass, 'mt-0')}
          >
            <option value="all">All Allocation Types</option>
            <option value="Class Teacher">Class Teacher</option>
            <option value="Subject Teacher">Subject Teacher</option>
          </select>
        </div>
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-[10.5px] font-medium text-slate-500">
            <Filter className="h-3.5 w-3.5 text-slate-400" />
            {rows.length} allocation{rows.length === 1 ? '' : 's'} match the current filters
          </div>
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-[11px] font-semibold text-slate-700 focus:border-emerald-600 focus:outline-none"
          >
            <option value="all">All Status</option>
            <option value="Active">Active</option>
            <option value="Inactive">Inactive</option>
          </select>
        </div>
      </Panel>

      <Panel className="overflow-hidden">
        {rows.length === 0 ? (
          <EmptyState
            icon={UserCheck}
            title="No teacher allocations found"
            message="Adjust the filters or create a new class teacher or subject teacher allocation."
            action={
              <button
                type="button"
                onClick={openAdd}
                className="rounded-xl bg-emerald-800 px-4 py-2 text-xs font-bold text-white hover:bg-emerald-900"
              >
                Add Allocation
              </button>
            }
          />
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-slate-200 bg-slate-50 font-semibold text-slate-600">
                  <tr>
                    <th className="px-3 py-3.5">SL No</th>
                    <th className="px-3 py-3.5">Branch</th>
                    <th className="px-3 py-3.5">Class</th>
                    <th className="px-3 py-3.5">Section</th>
                    <th className="px-3 py-3.5">Teacher Name</th>
                    <th className="px-3 py-3.5">Employee ID</th>
                    <th className="px-3 py-3.5">Allocation Type</th>
                    <th className="px-3 py-3.5">Subject</th>
                    <th className="px-3 py-3.5 text-center">Status</th>
                    <th className="px-3 py-3.5 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {pageItems.map((row, index) => (
                    <tr key={row.id} className="transition-colors hover:bg-slate-50/70">
                      <td className="px-3 py-3 font-semibold text-slate-400">
                        {(safePage - 1) * 5 + index + 1}
                      </td>
                      <td className="px-3 py-3">
                        <Pill tone="slate">{branchName[row.branchId]}</Pill>
                      </td>
                      <td className="px-3 py-3 font-semibold text-slate-700">
                        {row.classItem?.name || '—'}
                      </td>
                      <td className="px-3 py-3">
                        <span className="flex h-6 w-6 items-center justify-center rounded-md bg-emerald-800 text-[10px] font-bold text-white">
                          {row.section?.name || '—'}
                        </span>
                      </td>
                      <td className="px-3 py-3">
                        <div className="flex items-center gap-1.5 font-bold text-slate-900">
                          <span>{row.teacher?.name || 'Unknown'}</span>
                          {row.teacher && row.teacher.isActive === false && (
                            <span className="rounded bg-rose-50 px-1.5 py-0.5 text-[9.5px] font-semibold text-rose-600 border border-rose-200">
                              Inactive
                            </span>
                          )}
                        </div>
                        <span className="text-[10px] text-slate-400">
                          {row.teacher?.designation || 'Teacher'}
                        </span>
                      </td>
                      <td className="px-3 py-3">
                        <span className="rounded border border-slate-200 bg-slate-50 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-slate-600">
                          {row.teacher?.employeeId || '—'}
                        </span>
                      </td>
                      <td className="px-3 py-3">
                        <Pill tone={row.type === 'Class Teacher' ? 'emerald' : 'blue'}>
                          {row.type}
                        </Pill>
                      </td>
                      <td className="px-3 py-3">
                        {row.subject ? (
                          <div>
                            <span className="font-semibold text-slate-700">{row.subject.name}</span>
                            <span className="block font-mono text-[9.5px] text-slate-400">
                              {row.subject.code}
                            </span>
                          </div>
                        ) : (
                          <span className="text-slate-300">—</span>
                        )}
                      </td>
                      <td className="px-3 py-3 text-center">
                        <StatusBadge status={row.status} />
                      </td>
                      <td className="px-3 py-3">
                        <div className="flex items-center justify-end gap-1">
                          <button
                            type="button"
                            onClick={() => openEdit(row)}
                            className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 hover:text-emerald-800"
                            title="Edit allocation"
                          >
                            <Edit className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmState(row)}
                            className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                            title="Remove allocation"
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
            <Paginator page={safePage} setPage={setPage} total={rows.length} pageSize={5} label="allocations" />
          </>
        )}
      </Panel>

      <Modal
        open={modalOpen}
        onClose={() => {
          setModalOpen(false)
          setEditingId(null)
        }}
        title={editingId ? 'Edit Teacher Allocation' : 'Add Teacher Allocation'}
        subtitle="Class teacher and subject teacher allocations are stored against the section."
        icon={UserCheck}
        size="lg"
        footer={
          <>
            <button
              type="button"
              onClick={() => {
                setModalOpen(false)
                setEditingId(null)
              }}
              className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-bold text-slate-600 hover:bg-slate-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              form="allocation-form"
              className="rounded-xl bg-emerald-800 px-5 py-2 text-xs font-bold text-white hover:bg-emerald-900"
            >
              {editingId ? 'Update Allocation' : 'Save Allocation'}
            </button>
          </>
        }
      >
        <form id="allocation-form" onSubmit={handleSubmit} className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-3">
            <Field label="Branch" required error={errors.branchId}>
              <select
                value={form.branchId}
                onChange={(e) => updateForm({ branchId: e.target.value })}
                className={selectClass}
              >
                <option value="">Select branch</option>
                {store.branches.map((branch) => (
                  <option key={branch.id} value={branch.id}>
                    {branch.shortName}
                  </option>
                ))}
              </select>
            </Field>
            <Field label="Class" required error={errors.classId}>
              <select
                value={form.classId}
                onChange={(e) => updateForm({ classId: e.target.value })}
                className={selectClass}
                disabled={!form.branchId}
              >
                <option value="">Select class</option>
                {formClasses.map((classItem) => (
                  <option key={classItem.id} value={classItem.id}>
                    {classItem.name}
                  </option>
                ))}
              </select>
            </Field>
            <Field label="Section" required error={errors.sectionId}>
              <select
                value={form.sectionId}
                onChange={(e) => updateForm({ sectionId: e.target.value })}
                className={selectClass}
                disabled={!form.classId}
              >
                <option value="">Select section</option>
                {formSections.map((section) => (
                  <option key={section.id} value={section.id}>
                    {section.name} · {section.code}
                  </option>
                ))}
              </select>
            </Field>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Teacher" required error={errors.teacherId}>
              <select
                value={form.teacherId}
                onChange={(e) => updateForm({ teacherId: e.target.value })}
                className={selectClass}
                disabled={!form.branchId}
              >
                <option value="">Select teacher</option>
                {formTeachers.map((teacher) => (
                  <option key={teacher.id} value={teacher.id}>
                    {teacher.name} · {teacher.employeeId}
                  </option>
                ))}
              </select>
              {form.branchId && formTeachers.length === 0 && (
                <span className="mt-1 block text-[10px] font-semibold text-amber-600">
                  No active teachers found for this branch. Please add a teacher in Employee Management or verify the employee&apos;s branch assignment.
                </span>
              )}
            </Field>
            <Field label="Allocation Type" required error={errors.type}>
              <select
                value={form.type}
                onChange={(e) => updateForm({ type: e.target.value })}
                className={selectClass}
              >
                <option value="Class Teacher">Class Teacher</option>
                <option value="Subject Teacher">Subject Teacher</option>
              </select>
            </Field>
          </div>

          {form.type === 'Subject Teacher' ? (
            <Field
              label="Subject"
              required
              error={errors.subjectId}
              hint="Only subjects assigned to the selected class and section are listed."
            >
              <select
                value={form.subjectId}
                onChange={(e) => updateForm({ subjectId: e.target.value })}
                className={selectClass}
                disabled={!form.sectionId}
              >
                <option value="">Select subject</option>
                {formSubjects.map((subject) => (
                  <option key={subject.id} value={subject.id}>
                    {subject.name} · {subject.code}
                  </option>
                ))}
              </select>
              {form.sectionId && formSubjects.length === 0 && (
                <span className="mt-1 block text-[10px] font-semibold text-amber-600">
                  No subjects are assigned to this section yet. Use Subject → Class Assign first.
                </span>
              )}
            </Field>
          ) : (
            <div className="rounded-xl border border-emerald-200 bg-emerald-50/70 p-3">
              <p className="flex items-center gap-1.5 text-[11px] font-bold text-emerald-900">
                <UserCheck className="h-3.5 w-3.5" />
                Class Teacher allocation
              </p>
              <p className="mt-1 text-[10.5px] leading-relaxed text-emerald-800">
                A section can have only one active class teacher. The selected teacher will be shown as the
                class teacher for {selectedClass?.name || 'the class'} {selectedSection ? `· Section ${selectedSection.name}` : ''}.
              </p>
            </div>
          )}

          <div className="grid gap-4 sm:grid-cols-3">
            <Field label="Academic Year">
              <select
                value={form.academicYear}
                onChange={(e) => updateForm({ academicYear: e.target.value })}
                className={selectClass}
              >
                {store.academicYears.map((year) => (
                  <option key={year} value={year}>
                    {year}
                  </option>
                ))}
              </select>
            </Field>
            <Field label="Effective From" required error={errors.effectiveFrom}>
              <input
                type="date"
                value={form.effectiveFrom}
                onChange={(e) => updateForm({ effectiveFrom: e.target.value })}
                className={inputClass}
              />
            </Field>
            <Field label="Status">
              <select
                value={form.status}
                onChange={(e) => updateForm({ status: e.target.value })}
                className={selectClass}
              >
                <option value="Active">Active</option>
                <option value="Inactive">Inactive</option>
              </select>
            </Field>
          </div>

          {selectedTeacher && (
            <div className="flex items-center gap-3 rounded-xl border border-slate-200 bg-slate-50 p-3">
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-forest text-xs font-bold text-gold-200">
                {selectedTeacher.name
                  .split(' ')
                  .slice(0, 2)
                  .map((part) => part[0])
                  .join('')}
              </span>
              <div className="text-[10.5px]">
                <p className="font-bold text-slate-900">{selectedTeacher.name}</p>
                <p className="text-slate-500">
                  {selectedTeacher.employeeId} · {selectedTeacher.designation} · {branchName[String(selectedTeacher.branchId)] || (String(selectedTeacher.branchId) === 'all' ? 'All Campuses' : 'Unmapped Branch')}
                </p>
              </div>
            </div>
          )}
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(confirmState)}
        onClose={() => setConfirmState(null)}
        onConfirm={handleRemove}
        title="Remove Teacher Allocation"
        message={
          confirmState
            ? `Remove ${confirmState.type.toLowerCase()} allocation for ${getTeacher(confirmState.teacherId)?.name} from ${classMap[confirmState.classId]?.name} · Section ${sectionMap[confirmState.sectionId]?.name}?`
            : ''
        }
        confirmLabel="Remove Allocation"
      />

      <ToastHost toast={toast} onClose={clearToast} />
    </div>
  )
}
