import { useEffect, useMemo, useState } from 'react'
import { useOutletContext } from 'react-router-dom'
import {
  BookOpen,
  Building2,
  CheckCircle2,
  Edit,
  Eye,
  Filter,
  GraduationCap,
  Layers,
  Plus,
  School,
  Trash2,
  Users,
  X,
} from 'lucide-react'
import { cn } from '../../../lib/utils'
import {
  addClass,
  addSection,
  deleteClass,
  deleteSection,
  getTeacher,
  updateClass,
  updateSection,
  useAcademicStore,
} from './academicStore'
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
  Tabs,
  ToastHost,
  inputClass,
  selectClass,
  useToast,
} from './AcademicUI'

const emptyClassForm = {
  branchId: '',
  name: '',
  code: '',
  description: '',
  status: 'Active',
}

const emptySectionForm = {
  branchId: '',
  classId: '',
  name: '',
  code: '',
  capacity: 40,
  classTeacherId: '',
  status: 'Active',
}

export function ControlClasses() {
  const outletCtx = useOutletContext() || {}
  const selectedBranch = outletCtx.selectedBranch || 'all'
  const setSelectedBranch = outletCtx.setSelectedBranch || (() => {})
  const store = useAcademicStore(outletCtx.branchesList)
  const { toast, notify, clearToast } = useToast()

  const isAllBranches = selectedBranch === 'all'
  const defaultBranchId = useMemo(() => {
    if (
      !isAllBranches &&
      store.branches.some((branch) => String(branch.id) === String(selectedBranch))
    ) {
      return String(selectedBranch)
    }
    return ''
  }, [isAllBranches, selectedBranch, store.branches])

  const [activeTab, setActiveTab] = useState('list')

  const [classSearch, setClassSearch] = useState('')
  const [classBranch, setClassBranch] = useState(selectedBranch)
  const [classStatus, setClassStatus] = useState('all')
  const [classPage, setClassPage] = useState(1)

  const [classForm, setClassForm] = useState(() => ({
    ...emptyClassForm,
    branchId: defaultBranchId,
  }))
  const [editingClassId, setEditingClassId] = useState(null)
  const [classErrors, setClassErrors] = useState({})

  const [sectionSearch, setSectionSearch] = useState('')
  const [sectionBranch, setSectionBranch] = useState(
    selectedBranch === 'all' ? '' : String(selectedBranch),
  )
  const [sectionClass, setSectionClass] = useState('')
  const [sectionPage, setSectionPage] = useState(1)

  const [isSectionModalOpen, setIsSectionModalOpen] = useState(false)
  const [sectionForm, setSectionForm] = useState(emptySectionForm)
  const [editingSectionId, setEditingSectionId] = useState(null)
  const [sectionErrors, setSectionErrors] = useState({})

  const [viewClassId, setViewClassId] = useState(null)
  const [confirmState, setConfirmState] = useState(null)

  useEffect(() => {
    const validIds = new Set(store.branches.map((branch) => String(branch.id)))
    const scopedBranch =
      selectedBranch !== 'all' && validIds.has(String(selectedBranch)) ? String(selectedBranch) : 'all'
    setClassBranch(scopedBranch)
    setSectionBranch(scopedBranch === 'all' ? '' : scopedBranch)
    setSectionClass('')
  }, [selectedBranch, store.branches])

  useEffect(() => {
    if (editingClassId) return
    const validIds = new Set(store.branches.map((branch) => String(branch.id)))
    setClassForm((prev) => ({
      ...prev,
      branchId:
        !isAllBranches && validIds.has(String(selectedBranch)) ? String(selectedBranch) : '',
    }))
  }, [isAllBranches, selectedBranch, store.branches, editingClassId])

  const branchName = useMemo(
    () =>
      store.branches.reduce((acc, branch) => {
        const label = branch.shortName || branch.name
        acc[branch.id] = branch.code && branch.code !== label ? `${label} (${branch.code})` : label
        return acc
      }, {}),
    [store.branches],
  )

  const classNameMap = useMemo(
    () =>
      store.classes.reduce((acc, item) => {
        acc[item.id] = item.name
        return acc
      }, {}),
    [store.classes],
  )

  useEffect(() => {
    setClassPage(1)
  }, [classSearch, classBranch, classStatus])

  useEffect(() => {
    setSectionPage(1)
  }, [sectionSearch, sectionBranch, sectionClass])

  const filteredClasses = useMemo(() => {
    const query = classSearch.trim().toLowerCase()
    return store.classes.filter((item) => {
      const matchesQuery =
        !query ||
        item.name.toLowerCase().includes(query) ||
        item.code.toLowerCase().includes(query) ||
        (branchName[item.branchId] || '').toLowerCase().includes(query)
      const matchesBranch = classBranch === 'all' || item.branchId === classBranch
      const matchesStatus = classStatus === 'all' || item.status === classStatus
      return matchesQuery && matchesBranch && matchesStatus
    })
  }, [store.classes, classSearch, classBranch, classStatus, branchName])

  const safeClassPage = Math.min(classPage, Math.max(1, Math.ceil(filteredClasses.length / 5)))
  const classPageItems = filteredClasses.slice((safeClassPage - 1) * 5, safeClassPage * 5)

  const allSectionOptions = useMemo(
    () => store.classes.filter((item) => !sectionBranch || item.branchId === sectionBranch),
    [store.classes, sectionBranch],
  )

  const filteredSections = useMemo(() => {
    const query = sectionSearch.trim().toLowerCase()
    return store.sections.filter((item) => {
      const matchesQuery =
        !query ||
        item.name.toLowerCase().includes(query) ||
        item.code.toLowerCase().includes(query) ||
        (classNameMap[item.classId] || '').toLowerCase().includes(query)
      const matchesBranch = !sectionBranch || item.branchId === sectionBranch
      const matchesClass = !sectionClass || item.classId === sectionClass
      return matchesQuery && matchesBranch && matchesClass
    })
  }, [store.sections, sectionSearch, sectionBranch, sectionClass, classNameMap])

  const safeSectionPage = Math.min(sectionPage, Math.max(1, Math.ceil(filteredSections.length / 5)))
  const sectionPageItems = filteredSections.slice((safeSectionPage - 1) * 5, safeSectionPage * 5)

  const totalStudents = store.sections.reduce((sum, item) => sum + Number(item.assignedStudents || 0), 0)
  const activeClasses = store.classes.filter((item) => item.status === 'Active').length

  const resetClassForm = () => {
    setClassForm({ ...emptyClassForm, branchId: defaultBranchId })
    setEditingClassId(null)
    setClassErrors({})
  }

  const openAddClass = () => {
    resetClassForm()
    if (isAllBranches) {
      notify('Select a specific branch from the top selector before creating a new class.', 'error')
      return
    }
    setActiveTab('add')
  }

  const openEditClass = (classItem) => {
    setClassForm({
      branchId: classItem.branchId,
      name: classItem.name,
      code: classItem.code,
      description: classItem.description || '',
      status: classItem.status,
    })
    setEditingClassId(classItem.id)
    setClassErrors({})
    setActiveTab('add')
  }

  const handleClassSubmit = (event) => {
    event.preventDefault()
    if (!editingClassId && isAllBranches) {
      notify('Select a specific branch from the top selector before creating a new class.', 'error')
      return
    }
    const errors = {}
    if (!classForm.branchId) errors.branchId = 'Branch is required.'
    if (!classForm.name.trim()) errors.name = 'Class name is required.'

    const duplicateName = store.classes.find(
      (item) =>
        item.id !== editingClassId &&
        item.branchId === classForm.branchId &&
        item.name.trim().toLowerCase() === classForm.name.trim().toLowerCase(),
    )
    if (duplicateName) errors.name = 'A class with this name already exists in the selected branch.'

    const normalizedCode =
      classForm.code.trim().toUpperCase() || classForm.name.trim().slice(0, 5).toUpperCase().replace(/\s+/g, '')
    const duplicateCode = store.classes.find(
      (item) =>
        item.id !== editingClassId &&
        item.branchId === classForm.branchId &&
        item.code.toUpperCase() === normalizedCode.toUpperCase(),
    )
    if (duplicateCode) errors.code = 'This class code is already in use for the branch.'

    if (Object.keys(errors).length) {
      setClassErrors(errors)
      notify('Please correct the highlighted fields before saving.', 'error')
      return
    }

    const payload = {
      branchId: classForm.branchId,
      name: classForm.name.trim(),
      code: normalizedCode,
      description: classForm.description.trim(),
      status: classForm.status,
    }

    if (editingClassId) {
      updateClass(editingClassId, payload)
      notify('Class updated successfully.')
    } else {
      addClass(payload)
      notify('Class created successfully.')
    }

    resetClassForm()
    setActiveTab('list')
  }

  const resetSectionForm = () => {
    setSectionForm(emptySectionForm)
    setEditingSectionId(null)
    setSectionErrors({})
  }

  const openAddSection = (preset = {}) => {
    const targetBranch = preset.branchId || sectionBranch || defaultBranchId || ''
    if (!targetBranch) {
      notify('Select a specific branch before adding a section.', 'error')
      return
    }
    setSectionForm({
      ...emptySectionForm,
      branchId: targetBranch,
      classId: preset.classId || sectionClass || '',
    })
    setEditingSectionId(null)
    setSectionErrors({})
    setIsSectionModalOpen(true)
  }

  const openEditSection = (section) => {
    setSectionForm({
      branchId: section.branchId,
      classId: section.classId,
      name: section.name,
      code: section.code,
      capacity: section.capacity,
      classTeacherId: section.classTeacherId || '',
      status: section.status,
    })
    setEditingSectionId(section.id)
    setSectionErrors({})
    setIsSectionModalOpen(true)
  }

  const handleSectionSubmit = (event) => {
    event.preventDefault()
    const errors = {}
    if (!sectionForm.branchId) errors.branchId = 'Branch is required.'
    if (!sectionForm.classId) errors.classId = 'Class is required.'
    if (!sectionForm.name.trim()) errors.name = 'Section name is required.'
    if (!sectionForm.capacity || Number(sectionForm.capacity) <= 0) {
      errors.capacity = 'Capacity must be greater than zero.'
    }

    const duplicateSection = store.sections.find(
      (item) =>
        item.id !== editingSectionId &&
        item.classId === sectionForm.classId &&
        item.name.trim().toLowerCase() === sectionForm.name.trim().toLowerCase(),
    )
    if (duplicateSection) errors.name = 'This section already exists for the selected class.'

    const normalizedCode =
      sectionForm.code.trim().toUpperCase() ||
      `${classNameMap[sectionForm.classId]?.replace(/\s+/g, '').toUpperCase() || 'SEC'}-${sectionForm.name
        .trim()
        .toUpperCase()}`
    const duplicateCode = store.sections.find(
      (item) =>
        item.id !== editingSectionId &&
        item.classId === sectionForm.classId &&
        item.code.toUpperCase() === normalizedCode.toUpperCase(),
    )
    if (duplicateCode) errors.code = 'This section code is already in use for the class.'

    if (Object.keys(errors).length) {
      setSectionErrors(errors)
      notify('Please correct the highlighted fields before saving.', 'error')
      return
    }

    const payload = {
      branchId: sectionForm.branchId,
      classId: sectionForm.classId,
      name: sectionForm.name.trim().toUpperCase(),
      code: normalizedCode,
      capacity: Number(sectionForm.capacity),
      classTeacherId: sectionForm.classTeacherId || null,
      status: sectionForm.status,
    }

    if (editingSectionId) {
      updateSection(editingSectionId, payload)
      notify('Section updated successfully.')
    } else {
      addSection(payload)
      notify('Section created successfully.')
    }

    resetSectionForm()
    setIsSectionModalOpen(false)
  }

  const handleConfirm = () => {
    if (!confirmState) return
    if (confirmState.kind === 'class') {
      deleteClass(confirmState.item.id)
      notify(`Class "${confirmState.item.name}" and its related records were deleted.`)
      if (viewClassId === confirmState.item.id) setViewClassId(null)
    } else {
      deleteSection(confirmState.item.id)
      notify(`Section "${confirmState.item.name}" was deleted.`)
    }
    setConfirmState(null)
  }

  const viewedClass = store.classes.find((item) => item.id === viewClassId)
  const viewedSections = store.sections.filter((item) => item.classId === viewClassId)
  const formClasses = store.classes.filter(
    (item) => String(item.branchId) === String(sectionForm.branchId),
  )
  const branchTeachers = store.teachers.filter(
    (item) =>
      (String(item.branchId) === String(sectionForm.branchId) || String(item.branchId) === 'all') &&
      item.role === 'Teacher' &&
      item.isActive !== false,
  )

  return (
    <div className="space-y-5">
      <PageHeader
        icon={School}
        title="Control Classes"
        subtitle="Create classes, manage multiple sections and keep every campus roster organised"
      >
        <button
          type="button"
          disabled={isAllBranches}
          onClick={() => {
            setActiveTab('sections')
            openAddSection()
          }}
          title={isAllBranches ? 'Select a specific branch at the top to add a section' : 'Add Section'}
          className={cn(
            'flex items-center gap-2 rounded-xl border px-4 py-2.5 text-xs font-bold',
            isAllBranches
              ? 'cursor-not-allowed border-slate-200 bg-slate-100 text-slate-400'
              : 'border-emerald-200 bg-emerald-50 text-emerald-800 hover:bg-emerald-100',
          )}
        >
          <Layers className="h-4 w-4" />
          Add Section
        </button>
        <button
          type="button"
          disabled={isAllBranches}
          onClick={openAddClass}
          title={isAllBranches ? 'Select a specific branch at the top to create a class' : 'Add Class'}
          className={cn(
            'flex items-center gap-2 rounded-xl px-4 py-2.5 text-xs font-semibold shadow-sm',
            isAllBranches
              ? 'cursor-not-allowed bg-slate-200 text-slate-500'
              : 'bg-emerald-800 text-white hover:bg-emerald-900',
          )}
        >
          <Plus className="h-4 w-4" />
          Add Class
        </button>
      </PageHeader>

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <SummaryCard label="Total Classes" value={store.classes.length} hint={`${activeClasses} active`} icon={BookOpen} />
        <SummaryCard label="Total Sections" value={store.sections.length} hint="Across all branches" icon={Layers} tone="blue" />
        <SummaryCard label="Assigned Students" value={totalStudents} hint="Section roster total" icon={Users} tone="gold" />
        <SummaryCard label="Campuses" value={store.branches.length} hint="Academic branches" icon={Building2} tone="slate" />
      </div>

      {store.syncError && (
        <div role="alert" className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-2.5 text-xs font-semibold text-rose-700">
          {store.syncError}
        </div>
      )}

      <Tabs
        active={activeTab}
        onChange={(tab) => {
          if (tab === 'add' && !editingClassId) resetClassForm()
          setActiveTab(tab)
        }}
        tabs={[
          { key: 'list', label: 'Class List', icon: BookOpen, count: store.classes.length },
          { key: 'add', label: editingClassId ? 'Edit Class' : 'Add Class', icon: Plus },
          { key: 'sections', label: 'Class Sections', icon: Layers, count: store.sections.length },
        ]}
      />

      {activeTab === 'list' && (
        <>
          <Panel className="flex flex-col gap-3 p-4 md:flex-row md:items-center md:justify-between">
            <SearchBox
              value={classSearch}
              onChange={setClassSearch}
              placeholder="Search classes by name, code or branch..."
              className="md:max-w-sm"
            />
            <div className="flex flex-wrap items-center gap-2">
              <Filter className="h-4 w-4 text-slate-400" />
              <select value={classBranch} onChange={(e) => setClassBranch(e.target.value)} className={cn(selectClass, 'mt-0 w-auto')}>
                <option value="all">All Branches</option>
                {store.branches.map((branch) => (
                  <option key={branch.id} value={branch.id}>
                    {branch.name} ({branch.code})
                  </option>
                ))}
              </select>
              <select value={classStatus} onChange={(e) => setClassStatus(e.target.value)} className={cn(selectClass, 'mt-0 w-auto')}>
                <option value="all">All Status</option>
                <option value="Active">Active</option>
                <option value="Inactive">Inactive</option>
              </select>
            </div>
          </Panel>

          <Panel className="overflow-hidden">
            {filteredClasses.length === 0 ? (
              <EmptyState
                icon={BookOpen}
                title="No classes found"
                message={
                  isAllBranches
                    ? 'Select a specific branch from the top campus selector to create a new class.'
                    : 'Try adjusting the search or filters, or create a new class for this branch.'
                }
                action={
                  isAllBranches ? (
                    <div className="flex flex-wrap items-center justify-center gap-2">
                      {store.branches.map((branch) => (
                        <button
                          key={branch.id}
                          type="button"
                          onClick={() => setSelectedBranch(branch.id)}
                          className="rounded-xl bg-emerald-800 px-3.5 py-2 text-xs font-bold text-white hover:bg-emerald-900"
                        >
                          Switch to {branch.name} ({branch.code})
                        </button>
                      ))}
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={openAddClass}
                      className="rounded-xl bg-emerald-800 px-4 py-2 text-xs font-bold text-white hover:bg-emerald-900"
                    >
                      Add Class
                    </button>
                  )
                }
              />
            ) : (
              <>
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="border-b border-slate-200 bg-slate-50 font-semibold text-slate-600">
                      <tr>
                        <th className="px-4 py-3.5">SL No</th>
                        <th className="px-4 py-3.5">Branch</th>
                        <th className="px-4 py-3.5">Class Name</th>
                        <th className="px-4 py-3.5">Class Code</th>
                        <th className="px-4 py-3.5 text-center">Sections</th>
                        <th className="px-4 py-3.5 text-center">Status</th>
                        <th className="px-4 py-3.5 text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {classPageItems.map((classItem, index) => {
                        const sections = store.sections.filter((item) => item.classId === classItem.id)
                        const students = sections.reduce((sum, item) => sum + Number(item.assignedStudents || 0), 0)
                        return (
                          <tr key={classItem.id} className="transition-colors hover:bg-slate-50/70">
                            <td className="px-4 py-3.5 font-semibold text-slate-400">
                              {(safeClassPage - 1) * 5 + index + 1}
                            </td>
                            <td className="px-4 py-3.5">
                              <Pill tone="slate">{branchName[classItem.branchId]}</Pill>
                            </td>
                            <td className="px-4 py-3.5">
                              <div className="font-bold text-slate-900">{classItem.name}</div>
                              <span className="text-[10px] text-slate-400">
                                {classItem.description || 'No description'}
                              </span>
                            </td>
                            <td className="px-4 py-3.5">
                              <span className="rounded border border-emerald-200 bg-emerald-50 px-1.5 py-0.5 font-mono text-[10px] font-bold text-emerald-800">
                                {classItem.code}
                              </span>
                            </td>
                            <td className="px-4 py-3.5 text-center">
                              <div className="inline-flex flex-col items-center">
                                <span className="font-bold text-slate-800">{sections.length}</span>
                                <span className="text-[10px] text-slate-400">{students} students</span>
                              </div>
                            </td>
                            <td className="px-4 py-3.5 text-center">
                              <StatusBadge status={classItem.status} />
                            </td>
                            <td className="px-4 py-3.5">
                              <div className="flex items-center justify-end gap-1">
                                <button
                                  type="button"
                                  onClick={() => setViewClassId(classItem.id)}
                                  className="rounded-lg p-1.5 text-slate-500 hover:bg-emerald-50 hover:text-emerald-700"
                                  title="View class"
                                >
                                  <Eye className="h-3.5 w-3.5" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => openEditClass(classItem)}
                                  className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 hover:text-emerald-800"
                                  title="Edit class"
                                >
                                  <Edit className="h-3.5 w-3.5" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => {
                                    setSectionBranch(classItem.branchId)
                                    setSectionClass(classItem.id)
                                    setActiveTab('sections')
                                  }}
                                  className="rounded-lg p-1.5 text-slate-500 hover:bg-blue-50 hover:text-blue-700"
                                  title="Manage sections"
                                >
                                  <Layers className="h-3.5 w-3.5" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setConfirmState({ kind: 'class', item: classItem })}
                                  className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                                  title="Delete class"
                                >
                                  <Trash2 className="h-3.5 w-3.5" />
                                </button>
                              </div>
                            </td>
                          </tr>
                        )
                      })}
                    </tbody>
                  </table>
                </div>
                <Paginator page={safeClassPage} setPage={setClassPage} total={filteredClasses.length} pageSize={5} label="classes" />
              </>
            )}
          </Panel>
        </>
      )}

      {activeTab === 'add' && (
        <Panel className="p-5 sm:p-6">
          <div className="mb-5 flex items-start justify-between gap-3 border-b border-slate-100 pb-4">
            <div>
              <h2 className="text-sm font-bold text-slate-900">
                {editingClassId ? 'Edit Class Details' : 'Add New Class'}
              </h2>
              <p className="mt-0.5 text-[11px] text-slate-500">
                Classes are created once per branch. Add multiple sections after saving the class.
              </p>
            </div>
            {editingClassId && (
              <button
                type="button"
                onClick={() => {
                  resetClassForm()
                  setActiveTab('list')
                }}
                className="rounded-lg border border-slate-200 p-1.5 text-slate-500 hover:bg-slate-50"
                title="Discard edit"
              >
                <X className="h-4 w-4" />
              </button>
            )}
          </div>

          {isAllBranches && !editingClassId ? (
            <div className="rounded-2xl border border-amber-200 bg-amber-50 p-6 text-center space-y-3">
              <Building2 className="mx-auto h-8 w-8 text-amber-600" />
              <div>
                <h3 className="text-sm font-bold text-slate-900">
                  Select a specific branch before creating a class
                </h3>
                <p className="mt-1 text-xs text-slate-600">
                  You are currently viewing <strong>All Branches (Combined)</strong>. Choose the campus where you want to create this class:
                </p>
              </div>
              <div className="flex flex-wrap items-center justify-center gap-2 pt-1">
                {store.branches.map((branch) => (
                  <button
                    key={branch.id}
                    type="button"
                    onClick={() => setSelectedBranch(branch.id)}
                    className="inline-flex items-center gap-2 rounded-xl bg-emerald-800 px-4 py-2 text-xs font-bold text-white hover:bg-emerald-900"
                  >
                    <Building2 className="h-3.5 w-3.5" />
                    {branch.name} ({branch.code})
                  </button>
                ))}
              </div>
            </div>
          ) : (
          <form onSubmit={handleClassSubmit} className="space-y-4">
            <div className="grid gap-4 md:grid-cols-2">
              <Field
                label="Branch"
                required
                error={classErrors.branchId}
                hint={
                  classForm.branchId && branchName[classForm.branchId]
                    ? `Creating class under campus: ${branchName[classForm.branchId]}`
                    : 'Select which school branch this class belongs to.'
                }
              >
                <select
                  value={classForm.branchId}
                  onChange={(e) => setClassForm({ ...classForm, branchId: e.target.value })}
                  className={selectClass}
                  disabled={Boolean(editingClassId) || !isAllBranches}
                >
                  <option value="">Select branch</option>
                  {store.branches.map((branch) => (
                    <option key={branch.id} value={branch.id}>
                      {branch.name} ({branch.code})
                    </option>
                  ))}
                </select>
              </Field>
              <Field label="Class Name" required error={classErrors.name}>
                <input
                  type="text"
                  value={classForm.name}
                  onChange={(e) => setClassForm({ ...classForm, name: e.target.value })}
                  placeholder="e.g. LKG, UKG, Standard I"
                  className={inputClass}
                />
              </Field>
              <Field label="Class Code" error={classErrors.code} hint="Leave blank to generate automatically.">
                <input
                  type="text"
                  value={classForm.code}
                  onChange={(e) => setClassForm({ ...classForm, code: e.target.value.toUpperCase() })}
                  placeholder="e.g. STD-I"
                  className={inputClass}
                />
              </Field>
              <Field label="Status">
                <select
                  value={classForm.status}
                  onChange={(e) => setClassForm({ ...classForm, status: e.target.value })}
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
                value={classForm.description}
                onChange={(e) => setClassForm({ ...classForm, description: e.target.value })}
                placeholder="Short description about this class or grade level..."
                className={inputClass}
              />
            </Field>

            <div className="flex flex-wrap items-center justify-end gap-2 border-t border-slate-100 pt-4">
              <button
                type="button"
                onClick={() => {
                  resetClassForm()
                  setActiveTab('list')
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
                {editingClassId ? 'Update Class' : 'Save Class'}
              </button>
            </div>
          </form>
          )}
        </Panel>
      )}

      {activeTab === 'sections' && (
        <>
          <Panel className="flex flex-col gap-3 p-4 xl:flex-row xl:items-end xl:justify-between">
            <div className="grid flex-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
              <Field label="Branch">
                <select
                  value={sectionBranch}
                  onChange={(e) => {
                    setSectionBranch(e.target.value)
                    setSectionClass('')
                  }}
                  className={selectClass}
                >
                  <option value="">All branches</option>
                  {store.branches.map((branch) => (
                    <option key={branch.id} value={branch.id}>
                      {branch.shortName}
                    </option>
                  ))}
                </select>
              </Field>
              <Field label="Class">
                <select
                  value={sectionClass}
                  onChange={(e) => setSectionClass(e.target.value)}
                  className={selectClass}
                >
                  <option value="">All classes</option>
                  {allSectionOptions.map((classItem) => (
                    <option key={classItem.id} value={classItem.id}>
                      {classNameMap[classItem.id]} · {branchName[classItem.branchId]}
                    </option>
                  ))}
                </select>
              </Field>
              <Field label="Search" className="sm:col-span-2 lg:col-span-2">
                <SearchBox
                  value={sectionSearch}
                  onChange={setSectionSearch}
                  placeholder="Search section or code..."
                />
              </Field>
            </div>
            <button
              type="button"
              onClick={() => openAddSection()}
              className="flex items-center justify-center gap-2 rounded-xl bg-emerald-800 px-4 py-2 text-xs font-bold text-white hover:bg-emerald-900"
            >
              <Plus className="h-4 w-4" />
              Add Section
            </button>
          </Panel>

          <Panel className="overflow-hidden">
            {filteredSections.length === 0 ? (
              <EmptyState
                icon={Layers}
                title="No sections found"
                message="A class can contain multiple sections. Select a branch and class, then add the first section."
                action={
                  <button
                    type="button"
                    onClick={() => openAddSection()}
                    className="rounded-xl bg-emerald-800 px-4 py-2 text-xs font-bold text-white hover:bg-emerald-900"
                  >
                    Add Section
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
                        <th className="px-4 py-3.5">Branch</th>
                        <th className="px-4 py-3.5">Class</th>
                        <th className="px-4 py-3.5">Section</th>
                        <th className="px-4 py-3.5 text-center">Capacity</th>
                        <th className="px-4 py-3.5 text-center">Assigned Students</th>
                        <th className="px-4 py-3.5 text-center">Status</th>
                        <th className="px-4 py-3.5 text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {sectionPageItems.map((section, index) => {
                        const classTeacher = getTeacher(section.classTeacherId)
                        const utilization = section.capacity
                          ? Math.min(100, Math.round((Number(section.assignedStudents) / section.capacity) * 100))
                          : 0
                        return (
                          <tr key={section.id} className="transition-colors hover:bg-slate-50/70">
                            <td className="px-4 py-3.5 font-semibold text-slate-400">
                              {(safeSectionPage - 1) * 5 + index + 1}
                            </td>
                            <td className="px-4 py-3.5">
                              <Pill tone="slate">{branchName[section.branchId]}</Pill>
                            </td>
                            <td className="px-4 py-3.5 font-semibold text-slate-700">
                              {classNameMap[section.classId]}
                            </td>
                            <td className="px-4 py-3.5">
                              <div className="flex items-center gap-2">
                                <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-emerald-800 font-bold text-white">
                                  {section.name}
                                </span>
                                <div>
                                  <span className="block font-mono text-[10px] font-bold text-slate-500">
                                    {section.code}
                                  </span>
                                  <span className="text-[10px] text-slate-400">
                                    {classTeacher ? classTeacher.name : 'No class teacher'}
                                  </span>
                                </div>
                              </div>
                            </td>
                            <td className="px-4 py-3.5 text-center font-semibold text-slate-700">
                              {section.capacity}
                            </td>
                            <td className="px-4 py-3.5 text-center">
                              <div className="mx-auto w-24">
                                <div className="flex items-center justify-between text-[10px] font-semibold text-slate-600">
                                  <span>{section.assignedStudents}</span>
                                  <span className="text-slate-400">{utilization}%</span>
                                </div>
                                <div className="mt-1 h-1.5 w-full overflow-hidden rounded-full bg-slate-100">
                                  <div
                                    className={cn(
                                      'h-full rounded-full',
                                      utilization > 90 ? 'bg-rose-500' : utilization > 70 ? 'bg-amber-500' : 'bg-emerald-500',
                                    )}
                                    style={{ width: `${utilization}%` }}
                                  />
                                </div>
                              </div>
                            </td>
                            <td className="px-4 py-3.5 text-center">
                              <StatusBadge status={section.status} />
                            </td>
                            <td className="px-4 py-3.5">
                              <div className="flex items-center justify-end gap-1">
                                <button
                                  type="button"
                                  onClick={() => openEditSection(section)}
                                  className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 hover:text-emerald-800"
                                  title="Edit section"
                                >
                                  <Edit className="h-3.5 w-3.5" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => {
                                    setSectionBranch(section.branchId)
                                    setSectionClass(section.classId)
                                    openAddSection({ branchId: section.branchId, classId: section.classId })
                                  }}
                                  className="rounded-lg p-1.5 text-slate-500 hover:bg-emerald-50 hover:text-emerald-700"
                                  title="Add another section to this class"
                                >
                                  <Plus className="h-3.5 w-3.5" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setConfirmState({ kind: 'section', item: section })}
                                  className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                                  title="Delete section"
                                >
                                  <Trash2 className="h-3.5 w-3.5" />
                                </button>
                              </div>
                            </td>
                          </tr>
                        )
                      })}
                    </tbody>
                  </table>
                </div>
                <Paginator page={safeSectionPage} setPage={setSectionPage} total={filteredSections.length} pageSize={5} label="sections" />
              </>
            )}
          </Panel>
        </>
      )}

      <Modal
        open={isSectionModalOpen}
        onClose={() => {
          setIsSectionModalOpen(false)
          resetSectionForm()
        }}
        title={editingSectionId ? 'Edit Section' : 'Add New Section'}
        subtitle="Sections belong to a class and can have their own class teacher."
        icon={Layers}
        footer={
          <>
            <button
              type="button"
              onClick={() => {
                setIsSectionModalOpen(false)
                resetSectionForm()
              }}
              className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-bold text-slate-600 hover:bg-slate-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              form="section-form"
              className="rounded-xl bg-emerald-800 px-5 py-2 text-xs font-bold text-white hover:bg-emerald-900"
            >
              {editingSectionId ? 'Update Section' : 'Save Section'}
            </button>
          </>
        }
      >
        <form id="section-form" onSubmit={handleSectionSubmit} className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Branch" required error={sectionErrors.branchId}>
              <select
                value={sectionForm.branchId}
                onChange={(e) =>
                  setSectionForm({ ...sectionForm, branchId: e.target.value, classId: '', classTeacherId: '' })
                }
                className={selectClass}
                disabled={Boolean(editingSectionId)}
              >
                <option value="">Select branch</option>
                {store.branches.map((branch) => (
                  <option key={branch.id} value={branch.id}>
                    {branch.name} ({branch.code})
                  </option>
                ))}
              </select>
            </Field>
            <Field label="Class" required error={sectionErrors.classId}>
              <select
                value={sectionForm.classId}
                onChange={(e) => setSectionForm({ ...sectionForm, classId: e.target.value })}
                className={selectClass}
                disabled={!sectionForm.branchId || Boolean(editingSectionId)}
              >
                <option value="">Select class</option>
                {formClasses.map((classItem) => (
                  <option key={classItem.id} value={classItem.id}>
                    {classItem.name}
                  </option>
                ))}
              </select>
            </Field>
            <Field label="Section Name" required error={sectionErrors.name}>
              <input
                type="text"
                value={sectionForm.name}
                onChange={(e) => setSectionForm({ ...sectionForm, name: e.target.value.toUpperCase() })}
                placeholder="e.g. A, B, C"
                className={inputClass}
                maxLength={6}
              />
            </Field>
            <Field label="Section Code" error={sectionErrors.code} hint="Auto-generated when left blank.">
              <input
                type="text"
                value={sectionForm.code}
                onChange={(e) => setSectionForm({ ...sectionForm, code: e.target.value.toUpperCase() })}
                placeholder="e.g. LKG-A"
                className={inputClass}
              />
            </Field>
            <Field label="Capacity" error={sectionErrors.capacity}>
              <input
                type="number"
                min="1"
                value={sectionForm.capacity}
                onChange={(e) => setSectionForm({ ...sectionForm, capacity: e.target.value })}
                className={inputClass}
              />
            </Field>
            <Field label="Status">
              <select
                value={sectionForm.status}
                onChange={(e) => setSectionForm({ ...sectionForm, status: e.target.value })}
                className={selectClass}
              >
                <option value="Active">Active</option>
                <option value="Inactive">Inactive</option>
              </select>
            </Field>
          </div>
          <Field label="Class Teacher" hint="Optional reference. Active class teacher allocations are shown here.">
            <select
              value={sectionForm.classTeacherId}
              onChange={(e) => setSectionForm({ ...sectionForm, classTeacherId: e.target.value })}
              className={selectClass}
              disabled={!sectionForm.branchId}
            >
              <option value="">Not assigned</option>
              {branchTeachers.map((teacher) => (
                <option key={teacher.id} value={teacher.id}>
                  {teacher.name} · {teacher.employeeId}
                </option>
              ))}
            </select>
            {sectionForm.branchId && branchTeachers.length === 0 && (
              <span className="mt-1 block text-[10px] font-semibold text-amber-600">
                No active teachers found for this branch. Please add a teacher in Employee Management or verify the employee&apos;s branch assignment.
              </span>
            )}
          </Field>
        </form>
      </Modal>

      <Modal
        open={Boolean(viewedClass)}
        onClose={() => setViewClassId(null)}
        title={viewedClass ? `${viewedClass.name} · Class Overview` : ''}
        subtitle="Sections, roster strength and class teacher reference"
        icon={GraduationCap}
        size="lg"
        footer={
          <button
            type="button"
            onClick={() => setViewClassId(null)}
            className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-bold text-slate-600 hover:bg-slate-50"
          >
            Close
          </button>
        }
      >
        {viewedClass && (
          <div className="space-y-4">
            <div className="grid gap-3 sm:grid-cols-3">
              <div className="rounded-xl border border-slate-200 bg-slate-50 p-3">
                <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Branch</span>
                <p className="mt-1 text-xs font-bold text-slate-800">{branchName[viewedClass.branchId]}</p>
              </div>
              <div className="rounded-xl border border-slate-200 bg-slate-50 p-3">
                <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Class Code</span>
                <p className="mt-1 font-mono text-xs font-bold text-emerald-800">{viewedClass.code}</p>
              </div>
              <div className="rounded-xl border border-slate-200 bg-slate-50 p-3">
                <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Students</span>
                <p className="mt-1 text-xs font-bold text-slate-800">
                  {viewedSections.reduce((sum, item) => sum + Number(item.assignedStudents || 0), 0)} enrolled
                </p>
              </div>
            </div>
            {viewedClass.description && (
              <p className="rounded-xl border border-slate-200 bg-white p-3 text-[11px] leading-relaxed text-slate-600">
                {viewedClass.description}
              </p>
            )}
            <div className="overflow-hidden rounded-xl border border-slate-200">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 font-semibold text-slate-600">
                  <tr>
                    <th className="px-3 py-2.5">Section</th>
                    <th className="px-3 py-2.5 text-center">Capacity</th>
                    <th className="px-3 py-2.5 text-center">Students</th>
                    <th className="px-3 py-2.5">Class Teacher</th>
                    <th className="px-3 py-2.5 text-center">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {viewedSections.map((section) => {
                    const teacher = getTeacher(section.classTeacherId)
                    return (
                      <tr key={section.id}>
                        <td className="px-3 py-2.5 font-bold text-slate-800">
                          {section.name}
                          <span className="ml-1.5 font-mono text-[9px] font-semibold text-slate-400">
                            {section.code}
                          </span>
                        </td>
                        <td className="px-3 py-2.5 text-center text-slate-600">{section.capacity}</td>
                        <td className="px-3 py-2.5 text-center font-semibold text-slate-800">
                          {section.assignedStudents}
                        </td>
                        <td className="px-3 py-2.5 text-slate-600">{teacher ? teacher.name : '—'}</td>
                        <td className="px-3 py-2.5 text-center">
                          <StatusBadge status={section.status} />
                        </td>
                      </tr>
                    )
                  })}
                  {viewedSections.length === 0 && (
                    <tr>
                      <td colSpan={5} className="px-3 py-6 text-center text-[11px] text-slate-400">
                        No sections created for this class yet.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </Modal>

      <ConfirmDialog
        open={Boolean(confirmState)}
        onClose={() => setConfirmState(null)}
        onConfirm={handleConfirm}
        title={confirmState?.kind === 'class' ? 'Delete Class' : 'Delete Section'}
        message={
          confirmState?.kind === 'class'
            ? `Deleting "${confirmState.item.name}" will also remove all of its sections, subject assignments, teacher allocations and timetable entries. This cannot be undone.`
            : `Delete section "${confirmState?.item.name}" of ${classNameMap[confirmState?.item.classId] || ''}? Related allocations and timetable entries will also be removed.`
        }
        confirmLabel={confirmState?.kind === 'class' ? 'Delete Class' : 'Delete Section'}
      />

      <ToastHost toast={toast} onClose={clearToast} />
    </div>
  )
}
