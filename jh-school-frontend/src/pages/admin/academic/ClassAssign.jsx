import { useEffect, useMemo, useState } from 'react'
import { useOutletContext } from 'react-router-dom'
import {
  BookOpen,
  CheckCircle2,
  Filter,
  Layers,
  Save,
  Search,
  Trash2,
  UserCheck,
} from 'lucide-react'
import { cn } from '../../../lib/utils'
import {
  getSubjectTeacherAllocations,
  getTeacher,
  saveSubjectAssignment,
  useAcademicStore,
} from './academicStore'
import { defaultAcademicYear } from './academicData'
import {
  EmptyState,
  Field,
  PageHeader,
  Panel,
  Pill,
  SearchBox,
  StatusBadge,
  SummaryCard,
  ToastHost,
  selectClass,
  useToast,
} from './AcademicUI'

export function ClassAssign() {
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

  const [branchId, setBranchId] = useState(defaultBranchId)
  const [academicYear, setAcademicYear] = useState(defaultAcademicYear)
  const [classId, setClassId] = useState('')
  const [sectionId, setSectionId] = useState('')
  const [search, setSearch] = useState('')
  const [draft, setDraft] = useState([])
  const [ground, setGround] = useState(null)

  useEffect(() => {
    if (!defaultBranchId) return
    const validIds = new Set(store.branches.map((b) => String(b.id)))
    setBranchId((prev) =>
      selectedBranch !== 'all' && validIds.has(String(selectedBranch))
        ? String(selectedBranch)
        : validIds.has(String(prev))
          ? prev
          : defaultBranchId,
    )
  }, [selectedBranch, defaultBranchId, store.branches])

  const ready = Boolean(branchId && academicYear && classId && sectionId)

  const classes = useMemo(
    () => store.classes.filter((item) => item.branchId === branchId),
    [store.classes, branchId],
  )
  const sections = useMemo(
    () => store.sections.filter((item) => item.classId === classId),
    [store.sections, classId],
  )

  const selectedClass = store.classes.find((item) => item.id === classId)
  const selectedSection = store.sections.find((item) => item.id === sectionId)
  const branch = store.branches.find((item) => item.id === branchId)

  const assignment = ground
    ? store.subjectAssignments.find(
        (item) =>
          item.branchId === ground.branchId &&
          item.academicYear === ground.academicYear &&
          item.classId === ground.classId &&
          item.sectionId === ground.sectionId,
      )
    : null

  const savedSubjectIds = assignment ? assignment.subjectIds : []

  useEffect(() => {
    if (!ready) {
      setGround(null)
      setDraft([])
      return
    }
    const record = store.subjectAssignments.find(
      (item) =>
        item.branchId === branchId &&
        item.academicYear === academicYear &&
        item.classId === classId &&
        item.sectionId === sectionId,
    )
    setGround({ branchId, academicYear, classId, sectionId })
    setDraft(record ? [...record.subjectIds] : [])
  }, [ready, branchId, academicYear, classId, sectionId, store.subjectAssignments])

  const filteredSubjects = useMemo(() => {
    const query = search.trim().toLowerCase()
    return store.subjects.filter((subject) => {
      if (!query) return true
      return (
        subject.name.toLowerCase().includes(query) ||
        subject.code.toLowerCase().includes(query) ||
        subject.type.toLowerCase().includes(query)
      )
    })
  }, [store.subjects, search])

  const allVisibleSelected =
    filteredSubjects.length > 0 && filteredSubjects.every((subject) => draft.includes(subject.id))

  const toggleSubject = (subjectId) => {
    setDraft((prev) =>
      prev.includes(subjectId) ? prev.filter((id) => id !== subjectId) : [...prev, subjectId],
    )
  }

  const toggleSelectAll = () => {
    if (allVisibleSelected) {
      const visibleIds = new Set(filteredSubjects.map((item) => item.id))
      setDraft((prev) => prev.filter((id) => !visibleIds.has(id)))
    } else {
      setDraft((prev) => {
        const next = new Set(prev)
        filteredSubjects.forEach((subject) => next.add(subject.id))
        return Array.from(next)
      })
    }
  }

  const handleSave = () => {
    if (!ground) {
      notify('Select a branch, academic year, class and section before saving.', 'error')
      return
    }
    saveSubjectAssignment({ ...ground, subjectIds: draft })
    notify(
      `${draft.length} subject${draft.length === 1 ? '' : 's'} saved for ${selectedClass?.name} · Section ${selectedSection?.name}.`,
    )
  }

  const handleRemove = (subjectId) => {
    if (!ground) return
    const subject = store.subjects.find((item) => item.id === subjectId)
    const nextDraft = draft.filter((id) => id !== subjectId)
    setDraft(nextDraft)
    saveSubjectAssignment({ ...ground, subjectIds: nextDraft })
    notify(`${subject?.name || 'Subject'} removed from this class assignment.`)
  }

  const handleFilter = () => {
    if (!ready) {
      notify('Please select branch, academic year, class and section.', 'error')
      return
    }
    const record = store.subjectAssignments.find(
      (item) =>
        item.branchId === branchId &&
        item.academicYear === academicYear &&
        item.classId === classId &&
        item.sectionId === sectionId,
    )
    setGround({ branchId, academicYear, classId, sectionId })
    setDraft(record ? [...record.subjectIds] : [])
    notify('Class subject assignment loaded.')
  }

  const selectedCount = draft.length
  const assignedCount = savedSubjectIds.length
  const teacherAllocationCount = store.teacherAllocations.filter(
    (item) => item.type === 'Subject Teacher' && item.status === 'Active',
  ).length

  return (
    <div className="space-y-5">
      <PageHeader
        icon={Layers}
        title="Class Subject Assignment"
        subtitle="Choose the subjects taught for a specific class and section; these drive teacher allocation and timetables"
      >
        <button
          type="button"
          onClick={handleSave}
          disabled={!ground}
          className="flex items-center gap-2 rounded-xl bg-emerald-800 px-4 py-2.5 text-xs font-semibold text-white shadow-sm hover:bg-emerald-900 disabled:cursor-not-allowed disabled:opacity-50"
        >
          <Save className="h-4 w-4" />
          Save Assignment
        </button>
      </PageHeader>

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <SummaryCard label="Subjects in Master" value={store.subjects.length} hint="Available to assign" icon={BookOpen} />
        <SummaryCard label="Selected Subjects" value={selectedCount} hint="Current draft selection" icon={CheckCircle2} tone="emerald" />
        <SummaryCard label="Saved Assignments" value={assignedCount} hint="Currently assigned" icon={Layers} tone="blue" />
        <SummaryCard label="Subject Teachers" value={teacherAllocationCount} hint="Active allocations" icon={UserCheck} tone="gold" />
      </div>

      <Panel className="p-4">
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-5 xl:items-end">
          <Field label="Branch" required>
            <select
              value={branchId}
              onChange={(e) => {
                setBranchId(e.target.value)
                setClassId('')
                setSectionId('')
                setSearch('')
              }}
              className={selectClass}
            >
              <option value="">Select branch</option>
              {store.branches.map((item) => (
                <option key={item.id} value={item.id}>
                  {item.shortName}
                </option>
              ))}
            </select>
          </Field>
          <Field label="Academic Year" required>
            <select
              value={academicYear}
              onChange={(e) => setAcademicYear(e.target.value)}
              className={selectClass}
            >
              {store.academicYears.map((year) => (
                <option key={year} value={year}>
                  {year}
                </option>
              ))}
            </select>
          </Field>
          <Field label="Class" required>
            <select
              value={classId}
              onChange={(e) => {
                setClassId(e.target.value)
                setSectionId('')
                setSearch('')
              }}
              className={selectClass}
              disabled={!branchId}
            >
              <option value="">Select class</option>
              {classes.map((item) => (
                <option key={item.id} value={item.id}>
                  {item.name}
                </option>
              ))}
            </select>
          </Field>
          <Field label="Section" required>
            <select
              value={sectionId}
              onChange={(e) => {
                setSectionId(e.target.value)
                setSearch('')
              }}
              className={selectClass}
              disabled={!classId}
            >
              <option value="">Select section</option>
              {sections.map((item) => (
                <option key={item.id} value={item.id}>
                  {item.name} · {item.code}
                </option>
              ))}
            </select>
          </Field>
          <button
            type="button"
            onClick={handleFilter}
            className="flex items-center justify-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-2 text-xs font-bold text-emerald-800 hover:bg-emerald-100"
          >
            <Filter className="h-4 w-4" />
            Filter
          </button>
        </div>
        {ground && (
          <div className="mt-3 flex flex-wrap items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-[10.5px] font-semibold text-slate-600">
            <Pill tone="emerald">{branch?.shortName}</Pill>
            <span>{academicYear}</span>
            <span className="text-slate-300">/</span>
            <span>{selectedClass?.name}</span>
            <span className="text-slate-300">/</span>
            <span>Section {selectedSection?.name}</span>
            <span className="ml-auto text-slate-400">
              {selectedCount} selected · {assignedCount} saved
            </span>
          </div>
        )}
      </Panel>

      {!ground ? (
        <Panel>
          <EmptyState
            icon={Filter}
            title="Select a class and section"
            message="Choose the branch, academic year, class and section to view and assign subjects. Only assigned subjects appear in teacher allocation and class scheduling."
          />
        </Panel>
      ) : (
        <Panel className="overflow-hidden">
          <div className="flex flex-col gap-3 border-b border-slate-100 p-4 md:flex-row md:items-center md:justify-between">
            <div className="flex items-center gap-2">
              <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-emerald-50 text-emerald-800">
                <BookOpen className="h-4 w-4" />
              </span>
              <div>
                <p className="text-xs font-bold text-slate-900">
                  Available Subjects for {selectedClass?.name} · {selectedSection?.name}
                </p>
                <p className="text-[10px] text-slate-500">
                  Tick subjects to assign. Changes are saved together with the Save Assignment button.
                </p>
              </div>
            </div>
            <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
              <SearchBox
                value={search}
                onChange={setSearch}
                placeholder="Search subjects..."
                className="sm:w-60"
              />
              <span className="rounded-lg border border-emerald-200 bg-emerald-50 px-2.5 py-2 text-center text-[10.5px] font-bold text-emerald-800">
                {selectedCount} selected
              </span>
            </div>
          </div>

          {filteredSubjects.length === 0 ? (
            <EmptyState
              icon={Search}
              title="No subjects match your search"
              message="Clear the search or add a new subject from the Subject module."
            />
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-slate-200 bg-slate-50 font-semibold text-slate-600">
                  <tr>
                    <th className="w-12 px-4 py-3.5">
                      <input
                        type="checkbox"
                        checked={allVisibleSelected}
                        onChange={toggleSelectAll}
                        className="h-3.5 w-3.5 rounded border-slate-300 text-emerald-700 focus:ring-emerald-600"
                        title="Select all visible subjects"
                      />
                    </th>
                    <th className="px-4 py-3.5">Subject Code</th>
                    <th className="px-4 py-3.5">Subject Name</th>
                    <th className="px-4 py-3.5">Subject Type</th>
                    <th className="px-4 py-3.5">Assigned Teacher</th>
                    <th className="px-4 py-3.5 text-center">Status</th>
                    <th className="px-4 py-3.5 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredSubjects.map((subject) => {
                    const checked = draft.includes(subject.id)
                    const alreadySaved = savedSubjectIds.includes(subject.id)
                    const allocation = getSubjectTeacherAllocations(sectionId, subject.id).find(
                      (item) => item.academicYear === academicYear,
                    )
                    const teacher = allocation ? getTeacher(allocation.teacherId) : null
                    return (
                      <tr
                        key={subject.id}
                        className={cn(
                          'transition-colors hover:bg-slate-50/70',
                          checked && 'bg-emerald-50/30',
                        )}
                      >
                        <td className="px-4 py-3">
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={() => toggleSubject(subject.id)}
                            className="h-3.5 w-3.5 rounded border-slate-300 text-emerald-700 focus:ring-emerald-600"
                          />
                        </td>
                        <td className="px-4 py-3">
                          <span className="rounded border border-slate-200 bg-slate-50 px-1.5 py-0.5 font-mono text-[10px] font-bold text-slate-700">
                            {subject.code}
                          </span>
                        </td>
                        <td className="px-4 py-3">
                          <div className="flex items-center gap-2">
                            <span className="font-bold text-slate-900">{subject.name}</span>
                            {alreadySaved && <Pill tone="emerald">Assigned</Pill>}
                          </div>
                          <span className="text-[10px] text-slate-400">{subject.description}</span>
                        </td>
                        <td className="px-4 py-3">
                          <Pill tone={subject.type === 'Theory' ? 'blue' : subject.type === 'Language' ? 'violet' : 'gold'}>
                            {subject.type}
                          </Pill>
                        </td>
                        <td className="px-4 py-3">
                          {teacher ? (
                            <div className="flex items-center gap-1.5">
                              <UserCheck className="h-3.5 w-3.5 text-emerald-700" />
                              <div>
                                <p className="font-semibold text-slate-800">{teacher.name}</p>
                                <p className="text-[9.5px] font-mono text-slate-400">{teacher.employeeId}</p>
                              </div>
                            </div>
                          ) : (
                            <span className="text-[10.5px] font-semibold text-amber-600">Unassigned</span>
                          )}
                        </td>
                        <td className="px-4 py-3 text-center">
                          <StatusBadge status={subject.status} />
                        </td>
                        <td className="px-4 py-3 text-right">
                          {alreadySaved ? (
                            <button
                              type="button"
                              onClick={() => handleRemove(subject.id)}
                              className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-[10px] font-bold text-rose-600 hover:bg-rose-50"
                            >
                              <Trash2 className="h-3 w-3" />
                              Remove
                            </button>
                          ) : (
                            <span className="text-[10px] text-slate-300">—</span>
                          )}
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          )}

          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 bg-slate-50/60 px-4 py-3">
            <span className="text-[10.5px] font-medium text-slate-500">
              {selectedCount} of {store.subjects.length} subjects selected for this section
            </span>
            <button
              type="button"
              onClick={handleSave}
              className="flex items-center gap-2 rounded-xl bg-emerald-800 px-4 py-2 text-xs font-bold text-white hover:bg-emerald-900"
            >
              <Save className="h-4 w-4" />
              Save Assignment
            </button>
          </div>
        </Panel>
      )}

      <ToastHost toast={toast} onClose={clearToast} />
    </div>
  )
}
