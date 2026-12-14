import { useEffect, useMemo, useState } from 'react'
import { useOutletContext } from 'react-router-dom'
import {
  AlertTriangle,
  BookOpen,
  CalendarDays,
  Clock,
  Copy,
  Filter,
  LayoutGrid,
  Plus,
  Printer,
  Sparkles,
  Trash2,
  Users,
} from 'lucide-react'
import { cn } from '../../../lib/utils'
import {
  addTimetableEntry,
  autoGenerateTimetable,
  clearSectionTimetable,
  copyTimetableToDay,
  copyTimetableToSection,
  deleteTimetableEntry,
  findClassSlotConflict,
  findTeacherTimeConflict,
  getAssignedSubjects,
  getSection,
  getSubject,
  getSubjectTeacherAllocations,
  getTeacher,
  updateTimetableEntry,
  useAcademicStore,
} from './academicStore'
import {
  defaultAcademicYear,
  formatTimeRange,
  teachingPeriods,
  timePeriods,
  toMinutes,
  weekDays,
} from './academicData'
import {
  buildTimetableLookup,
  getEmptyPeriods,
  subjectTone,
} from './academicScheduleUtils'
import {
  ConfirmDialog,
  EmptyState,
  Field,
  Modal,
  PageHeader,
  Panel,
  Pill,
  SummaryCard,
  ToastHost,
  inputClass,
  selectClass,
  useToast,
} from './AcademicUI'
import { escapeHtml, printAcademicDocument } from './academicPrint'

const initialFilters = {
  branchId: '',
  academicYear: defaultAcademicYear,
  classId: '',
  sectionId: '',
  viewMode: 'week',
  day: 'Monday',
}

const emptyEntryForm = {
  day: 'Monday',
  periodId: 'p1',
  startTime: '09:00',
  endTime: '09:45',
  subjectId: '',
  teacherId: '',
}

export function ClassSchedule() {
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

  const [filters, setFilters] = useState(() => ({
    ...initialFilters,
    branchId: defaultBranchId,
  }))
  const [ground, setGround] = useState(null)

  useEffect(() => {
    if (!defaultBranchId) return
    const validIds = new Set(store.branches.map((b) => String(b.id)))
    setFilters((prev) => {
      const targetBranch =
        selectedBranch !== 'all' && validIds.has(String(selectedBranch))
          ? String(selectedBranch)
          : validIds.has(String(prev.branchId))
            ? prev.branchId
            : defaultBranchId
      if (targetBranch === prev.branchId) return prev
      return { ...prev, branchId: targetBranch, classId: '', sectionId: '' }
    })
  }, [selectedBranch, defaultBranchId, store.branches])

  const [entryModalOpen, setEntryModalOpen] = useState(false)
  const [editingEntry, setEditingEntry] = useState(null)
  const [entryForm, setEntryForm] = useState(emptyEntryForm)
  const [entryErrors, setEntryErrors] = useState({})
  const [entryDeleteTarget, setEntryDeleteTarget] = useState(null)

  const [copyDayOpen, setCopyDayOpen] = useState(false)
  const [copyDayForm, setCopyDayForm] = useState({ fromDay: 'Monday', toDay: 'Tuesday' })

  const [copySectionOpen, setCopySectionOpen] = useState(false)
  const [copySectionForm, setCopySectionForm] = useState({ branchId: '', classId: '', sectionId: '' })
  const [copySectionError, setCopySectionError] = useState('')

  const [clearOpen, setClearOpen] = useState(false)
  const [autoOpen, setAutoOpen] = useState(false)
  const [autoForm, setAutoForm] = useState(() => ({
    days: [...weekDays],
    periodIds: teachingPeriods.map((p) => p.id),
    mode: 'fill-empty',
  }))

  const classes = store.classes.filter((item) => item.branchId === filters.branchId)
  const sections = store.sections.filter((item) => item.classId === filters.classId)

  const groundClass = ground ? store.classes.find((item) => item.id === ground.classId) : null
  const groundSection = ground ? getSection(ground.sectionId) : null
  const groundBranch = ground ? store.branches.find((item) => item.id === ground.branchId) : null

  const entries = useMemo(() => {
    if (!ground) return []
    return store.timetableEntries.filter(
      (item) =>
        item.branchId === ground.branchId &&
        item.academicYear === ground.academicYear &&
        item.classId === ground.classId &&
        item.sectionId === ground.sectionId,
    )
  }, [store.timetableEntries, ground])

  const lookup = useMemo(() => buildTimetableLookup(entries), [entries])
  const days = ground?.viewMode === 'day' ? [ground.day] : weekDays
  const assignedPeriods = entries.length
  const totalSlots = weekDays.length * teachingPeriods.length
  const freeSlots = Math.max(0, totalSlots - assignedPeriods)
  const workingDays = new Set(entries.map((entry) => entry.day)).size

  const formSubjects = ground
    ? getAssignedSubjects(ground.classId, ground.sectionId, ground.academicYear)
    : []
  const formTeachers = useMemo(() => {
    if (!ground || !entryForm.subjectId) return []
    return getSubjectTeacherAllocations(ground.sectionId, entryForm.subjectId, {
      academicYear: ground.academicYear,
    })
      .map((allocation) => getTeacher(allocation.teacherId))
      .filter(Boolean)
  }, [store.teacherAllocations, store.teachers, ground, entryForm.subjectId])

  const updateFilters = (patch) => {
    setFilters((prev) => {
      const next = { ...prev, ...patch }
      if ('branchId' in patch) {
        next.classId = ''
        next.sectionId = ''
      }
      if ('classId' in patch) next.sectionId = ''
      return next
    })
  }

  const handleViewTimetable = () => {
    if (!filters.branchId || !filters.classId || !filters.sectionId) {
      notify('Select branch, class and section to view the timetable.', 'error')
      return
    }
    if (filters.viewMode === 'day' && !filters.day) {
      notify('Select a day for the daily timetable view.', 'error')
      return
    }
    setGround({ ...filters })
    notify('Class timetable loaded.')
  }

  const openAddEntry = (day, periodId) => {
    if (!ground) return
    const available = getEmptyPeriods(entries, day, teachingPeriods)
    let period = teachingPeriods.find((item) => item.id === periodId)
    if (!period) period = available[0] || teachingPeriods[0]
    if (period && lookup[`${day}-${period.id}`]) {
      openEditEntry(lookup[`${day}-${period.id}`])
      return
    }
    setEditingEntry(null)
    setEntryForm({
      day,
      periodId: period.id,
      startTime: period.start,
      endTime: period.end,
      subjectId: '',
      teacherId: '',
    })
    setEntryErrors({})
    setEntryModalOpen(true)
  }

  const openEditEntry = (entry) => {
    setEditingEntry(entry)
    setEntryForm({
      day: entry.day,
      periodId: entry.periodId,
      startTime: entry.startTime,
      endTime: entry.endTime,
      subjectId: entry.subjectId,
      teacherId: entry.teacherId,
    })
    setEntryErrors({})
    setEntryModalOpen(true)
  }

  const handleFormChange = (patch) => {
    setEntryForm((prev) => {
      const next = { ...prev, ...patch }
      if ('periodId' in patch) {
        const period = timePeriods.find((item) => item.id === patch.periodId)
        if (period) {
          next.startTime = period.start
          next.endTime = period.end
        }
      }
      if ('subjectId' in patch) next.teacherId = ''
      return next
    })
    setEntryErrors({})
  }

  const handleEntrySubmit = (event) => {
    event.preventDefault()
    if (!ground) return
    const nextErrors = {}
    if (!entryForm.day) nextErrors.day = 'Day is required.'
    if (!entryForm.periodId) nextErrors.periodId = 'Period is required.'
    if (!entryForm.subjectId) nextErrors.subjectId = 'Subject is required.'
    if (!entryForm.teacherId) nextErrors.teacherId = 'Teacher is required.'
    if (!entryForm.startTime || !entryForm.endTime) {
      nextErrors.startTime = 'Start and end time are required.'
    } else if (entryForm.startTime >= entryForm.endTime) {
      nextErrors.startTime = 'End time must be later than the start time.'
    }

    const subjectAssigned = formSubjects.some((subject) => subject.id === entryForm.subjectId)
    if (entryForm.subjectId && !subjectAssigned) {
      nextErrors.subjectId = 'This subject is not assigned to the selected class and section.'
    }

    if (entryForm.subjectId && entryForm.teacherId) {
      const isAllocated = getSubjectTeacherAllocations(
        ground.sectionId,
        entryForm.subjectId,
        { academicYear: ground.academicYear },
      ).some((allocation) => allocation.teacherId === entryForm.teacherId)
      if (!isAllocated) {
        nextErrors.teacherId = 'Selected teacher is not allocated to this subject and section.'
      }
    }

    if (!nextErrors.periodId) {
      const classConflict = findClassSlotConflict({
        sectionId: ground.sectionId,
        day: entryForm.day,
        periodId: entryForm.periodId,
        ignoreId: editingEntry?.id,
        academicYear: ground.academicYear,
      })
      if (classConflict) {
        const conflictSubject = getSubject(classConflict.subjectId)
        nextErrors.periodId = `This period is already scheduled${
          conflictSubject ? ` with ${conflictSubject.name}` : ''
        } for the class.`
      } else {
        const overlappingClassPeriod = entries.find((entry) => {
          if (entry.id === editingEntry?.id || entry.day !== entryForm.day) return false
          return (
            toMinutes(entry.startTime) < toMinutes(entryForm.endTime) &&
            toMinutes(entryForm.startTime) < toMinutes(entry.endTime)
          )
        })
        if (overlappingClassPeriod) {
          nextErrors.startTime = 'This time overlaps with another period already scheduled for the class.'
        }
      }
    }

    if (!nextErrors.teacherId && entryForm.teacherId) {
      const teacherConflict = findTeacherTimeConflict({
        teacherId: entryForm.teacherId,
        day: entryForm.day,
        startTime: entryForm.startTime,
        endTime: entryForm.endTime,
        ignoreId: editingEntry?.id,
        academicYear: ground.academicYear,
      })
      if (teacherConflict) {
        const teacher = getTeacher(entryForm.teacherId)
        const otherClass = store.classes.find((item) => item.id === teacherConflict.classId)
        const otherSection = getSection(teacherConflict.sectionId)
        nextErrors.teacherId = `${teacher?.name || 'Teacher'} is already scheduled with ${
          otherClass?.name || 'another class'
        } · ${otherSection?.name || ''} at this time.`
      }
    }

    if (Object.keys(nextErrors).length) {
      setEntryErrors(nextErrors)
      notify('Please resolve the timetable conflicts before saving.', 'error')
      return
    }

    const payload = {
      branchId: ground.branchId,
      academicYear: ground.academicYear,
      classId: ground.classId,
      sectionId: ground.sectionId,
      day: entryForm.day,
      periodId: entryForm.periodId,
      startTime: entryForm.startTime,
      endTime: entryForm.endTime,
      subjectId: entryForm.subjectId,
      teacherId: entryForm.teacherId,
    }

    if (editingEntry) {
      updateTimetableEntry(editingEntry.id, payload)
      notify('Timetable period updated.')
    } else {
      addTimetableEntry(payload)
      notify('Timetable period added.')
    }
    setEntryModalOpen(false)
    setEditingEntry(null)
  }

  const handleDeleteEntry = () => {
    if (!entryDeleteTarget) return
    deleteTimetableEntry(entryDeleteTarget.id)
    notify('Timetable period deleted.')
    setEntryDeleteTarget(null)
    setEntryModalOpen(false)
    setEditingEntry(null)
  }

  const openCopyDay = () => {
    const fromDay = ground?.viewMode === 'day' ? ground.day : weekDays[0]
    const nextIndex = (weekDays.indexOf(fromDay) + 1) % weekDays.length
    setCopyDayForm({ fromDay, toDay: weekDays[nextIndex] })
    setCopyDayOpen(true)
  }

  const handleCopyDay = (event) => {
    event.preventDefault()
    if (!ground) return
    if (copyDayForm.fromDay === copyDayForm.toDay) {
      notify('Source day and target day must be different.', 'error')
      return
    }
    const result = copyTimetableToDay({
      sectionId: ground.sectionId,
      fromDay: copyDayForm.fromDay,
      toDay: copyDayForm.toDay,
      academicYear: ground.academicYear,
    })
    if (!result.copied && !result.skipped) {
      notify(`No periods found on ${copyDayForm.fromDay} to copy.`, 'warning')
    } else if (result.skipped) {
      notify(
        `${result.copied} period(s) copied to ${copyDayForm.toDay}. ${result.skipped} skipped due to teacher availability.`,
        'warning',
      )
    } else {
      notify(`${result.copied} period(s) copied to ${copyDayForm.toDay}.`)
    }
    setCopyDayOpen(false)
  }

  const openCopySection = () => {
    setCopySectionForm({ branchId: ground?.branchId || '', classId: '', sectionId: '' })
    setCopySectionError('')
    setCopySectionOpen(true)
  }

  const handleCopySection = (event) => {
    event.preventDefault()
    if (!ground) return
    if (!copySectionForm.classId || !copySectionForm.sectionId) {
      setCopySectionError('Select the target class and section.')
      return
    }
    if (copySectionForm.sectionId === ground.sectionId) {
      setCopySectionError('Choose a different section from the current timetable.')
      return
    }
    const result = copyTimetableToSection({
      fromSectionId: ground.sectionId,
      targetClassId: copySectionForm.classId,
      targetSectionId: copySectionForm.sectionId,
      academicYear: ground.academicYear,
    })
    if (!result.copied && !result.skipped) {
      notify('No periods were available to copy.', 'warning')
    } else if (result.skipped) {
      notify(
        `${result.copied} period(s) copied. ${result.skipped} skipped because the subject is not assigned or the teacher is busy.`,
        'warning',
      )
    } else {
      notify(`${result.copied} period(s) copied to the selected section.`)
    }
    setCopySectionOpen(false)
    setCopySectionError('')
  }

  const handlePrint = () => {
    if (!ground) return
    const header = ['Period', 'Time', ...days]
    const rows = timePeriods.map((period) => {
      if (period.type === 'break') {
        return [
          `<strong>${escapeHtml(period.label)}</strong>`,
          escapeHtml(formatTimeRange(period.start, period.end)),
          ...days.map(() => ({ html: '<span class="muted">BREAK</span>' })),
        ]
      }
      return [
        `<strong>${escapeHtml(period.label)}</strong>`,
        escapeHtml(formatTimeRange(period.start, period.end)),
        ...days.map((day) => {
          const entry = lookup[`${day}-${period.id}`]
          if (!entry) return { html: '<span class="free">Free</span>' }
          const subject = getSubject(entry.subjectId)
          const teacher = getTeacher(entry.teacherId)
          return {
            html: `<div class="subject">${escapeHtml(subject?.name || 'Subject')}</div><div class="teacher">${escapeHtml(
              teacher?.name || 'Teacher',
            )}</div><div class="muted">${escapeHtml(
              formatTimeRange(entry.startTime, entry.endTime),
            )}</div>`,
          }
        }),
      ]
    })
    const headerHtml = header.map((item) => `<th>${escapeHtml(item)}</th>`).join('')
    const bodyHtml = `<table><thead><tr>${headerHtml}</tr></thead><tbody>${rows
      .map((row) => `<tr>${row.map((cell) => `<td>${cell?.html || escapeHtml(cell)}</td>`).join('')}</tr>`)
      .join('')}</tbody></table>`
    const opened = printAcademicDocument({
      title: 'Class Timetable',
      subtitle: `${groundBranch?.shortName} · ${groundClass?.name} · Section ${groundSection?.name}`,
      meta: [
        ['Branch', groundBranch?.name || '—'],
        ['Academic Year', ground.academicYear],
        ['Class & Section', `${groundClass?.name || '—'} · ${groundSection?.name || '—'}`],
        ['View', ground.viewMode === 'day' ? ground.day : 'Weekly timetable'],
      ],
      bodyHtml,
    })
    notify(opened ? 'Print preview opened.' : 'Please allow pop-ups to print the timetable.', opened ? 'success' : 'error')
  }

  const handleClear = () => {
    if (!ground) return
    clearSectionTimetable(ground.sectionId, ground.academicYear)
    notify('Timetable cleared for the selected section.', 'warning')
    setClearOpen(false)
  }

  const openAutoGenerate = () => {
    setAutoForm({
      days: ground?.viewMode === 'day' ? [ground.day] : [...weekDays],
      periodIds: teachingPeriods.map((p) => p.id),
      mode: entries.length === 0 ? 'replace' : 'fill-empty',
    })
    setAutoOpen(true)
  }

  const handleAutoGenerate = (event) => {
    event.preventDefault()
    if (!ground) return
    if (!autoForm.days.length) {
      notify('Select at least one day to generate the timetable.', 'error')
      return
    }
    if (!autoForm.periodIds.length) {
      notify('Select at least one teaching period.', 'error')
      return
    }
    const result = autoGenerateTimetable({
      branchId: ground.branchId,
      classId: ground.classId,
      sectionId: ground.sectionId,
      academicYear: ground.academicYear,
      days: autoForm.days,
      periodIds: autoForm.periodIds,
      mode: autoForm.mode,
    })
    if (result.missingSubjects) {
      notify('Assign subjects to this class and section in Class Assign first.', 'error')
      return
    }
    if (!result.created && result.missingAllocations) {
      notify('Allocate Subject Teachers in Assign Class Teacher before auto-generating.', 'error')
      return
    }
    if (!result.created) {
      notify('No free slots could be filled due to teacher availability or existing entries.', 'warning')
    } else if (result.skipped || result.missingAllocations) {
      notify(
        `Auto-generated ${result.created} period(s). ${result.skipped} slot(s) skipped due to teacher conflicts.`,
        'warning',
      )
    } else {
      notify(`Automatically scheduled ${result.created} conflict-free period(s).`)
    }
    setAutoOpen(false)
  }

  const defaultAddDay =
    ground?.viewMode === 'day'
      ? ground.day
      : weekDays.find((day) => getEmptyPeriods(entries, day, teachingPeriods).length) || 'Monday'

  const copySectionClasses = store.classes.filter((item) => item.branchId === copySectionForm.branchId)
  const copySectionSections = store.sections.filter((item) => item.classId === copySectionForm.classId)

  return (
    <div className="space-y-5">
      <PageHeader
        icon={CalendarDays}
        title="Class Schedule"
        subtitle="Build weekly timetables automatically or manually using assigned subjects and teachers"
      >
        <button
          type="button"
          onClick={openAutoGenerate}
          disabled={!ground}
          className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-xs font-bold text-emerald-800 hover:bg-emerald-100 disabled:cursor-not-allowed disabled:opacity-50"
        >
          <Sparkles className="h-4 w-4" />
          Auto Generate
        </button>
        <button
          type="button"
          onClick={() => ground && openAddEntry(defaultAddDay)}
          disabled={!ground}
          className="flex items-center gap-2 rounded-xl bg-emerald-800 px-4 py-2.5 text-xs font-semibold text-white shadow-sm hover:bg-emerald-900 disabled:cursor-not-allowed disabled:opacity-50"
        >
          <Plus className="h-4 w-4" />
          Add Period (Manual)
        </button>
      </PageHeader>

      <Panel className="p-4">
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-7 xl:items-end">
          <Field label="Branch" required>
            <select
              value={filters.branchId}
              onChange={(e) => updateFilters({ branchId: e.target.value })}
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
          <Field label="Academic Year" required>
            <select
              value={filters.academicYear}
              onChange={(e) => updateFilters({ academicYear: e.target.value })}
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
              value={filters.classId}
              onChange={(e) => updateFilters({ classId: e.target.value })}
              className={selectClass}
              disabled={!filters.branchId}
            >
              <option value="">Select class</option>
              {classes.map((classItem) => (
                <option key={classItem.id} value={classItem.id}>
                  {classItem.name}
                </option>
              ))}
            </select>
          </Field>
          <Field label="Section" required>
            <select
              value={filters.sectionId}
              onChange={(e) => updateFilters({ sectionId: e.target.value })}
              className={selectClass}
              disabled={!filters.classId}
            >
              <option value="">Select section</option>
              {sections.map((section) => (
                <option key={section.id} value={section.id}>
                  {section.name} · {section.code}
                </option>
              ))}
            </select>
          </Field>
          <Field label="View">
            <select
              value={filters.viewMode}
              onChange={(e) => updateFilters({ viewMode: e.target.value })}
              className={selectClass}
            >
              <option value="week">Weekly</option>
              <option value="day">Daily</option>
            </select>
          </Field>
          <Field label="Day">
            <select
              value={filters.day}
              onChange={(e) => updateFilters({ day: e.target.value })}
              className={selectClass}
              disabled={filters.viewMode !== 'day'}
            >
              {weekDays.map((day) => (
                <option key={day} value={day}>
                  {day}
                </option>
              ))}
            </select>
          </Field>
          <button
            type="button"
            onClick={handleViewTimetable}
            className="flex items-center justify-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-2 text-xs font-bold text-emerald-800 hover:bg-emerald-100"
          >
            <Filter className="h-4 w-4" />
            View Timetable
          </button>
        </div>
      </Panel>

      {!ground ? (
        <Panel>
          <EmptyState
            icon={CalendarDays}
            title="View a class timetable"
            message="Select a branch, academic year, class and section, then click View Timetable to open the weekly grid."
          />
        </Panel>
      ) : (
        <>
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            <SummaryCard label="Assigned Periods" value={assignedPeriods} hint="This week" icon={BookOpen} />
            <SummaryCard label="Free Periods" value={freeSlots} hint="Across Monday to Saturday" icon={Clock} tone="gold" />
            <SummaryCard label="Working Days" value={workingDays} hint="Days with periods" icon={CalendarDays} tone="blue" />
            <SummaryCard label="Subjects Used" value={new Set(entries.map((entry) => entry.subjectId)).size} hint={`${formSubjects.length} assigned to class`} icon={LayoutGrid} tone="slate" />
          </div>

          <Panel className="flex flex-col gap-3 p-4 lg:flex-row lg:items-center lg:justify-between">
            <div className="flex flex-wrap items-center gap-2 text-[10.5px] font-semibold text-slate-600">
              <Pill tone="emerald">{groundBranch?.shortName}</Pill>
              <span>{ground.academicYear}</span>
              <span className="text-slate-300">/</span>
              <span>{groundClass?.name}</span>
              <span className="text-slate-300">/</span>
              <span>Section {groundSection?.name}</span>
              <Pill tone="blue">{ground.viewMode === 'day' ? ground.day : 'Weekly'}</Pill>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={openAutoGenerate}
                className="flex items-center gap-1.5 rounded-lg border border-emerald-200 bg-emerald-50 px-2.5 py-1.5 text-[10.5px] font-bold text-emerald-800 hover:bg-emerald-100"
              >
                <Sparkles className="h-3.5 w-3.5" />
                Auto Generate
              </button>
              <button
                type="button"
                onClick={openCopyDay}
                className="flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-[10.5px] font-bold text-slate-600 hover:bg-slate-50"
              >
                <Copy className="h-3.5 w-3.5" />
                Copy to Day
              </button>
              <button
                type="button"
                onClick={openCopySection}
                className="flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-[10.5px] font-bold text-slate-600 hover:bg-slate-50"
              >
                <Users className="h-3.5 w-3.5" />
                Copy to Section
              </button>
              <button
                type="button"
                onClick={handlePrint}
                className="flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-[10.5px] font-bold text-slate-600 hover:bg-slate-50"
              >
                <Printer className="h-3.5 w-3.5" />
                Print
              </button>
              <button
                type="button"
                onClick={() => setClearOpen(true)}
                className="flex items-center gap-1.5 rounded-lg border border-rose-200 bg-rose-50 px-2.5 py-1.5 text-[10.5px] font-bold text-rose-600 hover:bg-rose-100"
              >
                <Trash2 className="h-3.5 w-3.5" />
                Clear
              </button>
            </div>
          </Panel>

          {assignedPeriods === 0 && (
            <div className="flex items-start gap-2 rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-[11px] font-medium text-amber-800">
              <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
              No periods are scheduled yet. Click any empty cell to add a period, or use Copy to Day/Section.
            </div>
          )}

          <Panel className="overflow-hidden">
            <div className="flex flex-col gap-2 border-b border-slate-100 px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <p className="text-xs font-bold text-slate-900">
                  {groundClass?.name} · Section {groundSection?.name} — {ground.viewMode === 'day' ? `${ground.day} Schedule` : 'Weekly Timetable'}
                </p>
                <p className="text-[10px] text-slate-500">
                  Click a subject card to edit, or an empty cell to add a new period.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-1.5">
                {store.subjects.slice(0, 6).map((subject) => {
                  const tone = subjectTone(subject.id, store.subjects)
                  return (
                    <span key={subject.id} className="inline-flex items-center gap-1 text-[9.5px] font-semibold text-slate-500">
                      <span className={cn('h-2 w-2 rounded-full', tone.dot)} />
                      {subject.name}
                    </span>
                  )
                })}
              </div>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[920px] border-collapse text-xs">
                <thead>
                  <tr className="bg-slate-50 text-slate-600">
                    <th className="sticky left-0 z-10 w-44 border-b border-r border-slate-200 bg-slate-50 px-3 py-2.5 text-left text-[10.5px] font-bold uppercase tracking-wider">
                      Time / Period
                    </th>
                    {days.map((day) => (
                      <th
                        key={day}
                        className="border-b border-r border-slate-200 px-3 py-2.5 text-center text-[10.5px] font-bold uppercase tracking-wider last:border-r-0"
                      >
                        {day}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {timePeriods.map((period) =>
                    period.type === 'break' ? (
                      <tr key={period.id} className="bg-slate-50/80">
                        <td className="sticky left-0 z-10 border-b border-r border-slate-200 bg-slate-50 px-3 py-2">
                          <span className="text-[10.5px] font-bold text-slate-600">{period.label}</span>
                          <span className="block text-[9px] text-slate-400">
                            {formatTimeRange(period.start, period.end)}
                          </span>
                        </td>
                        {days.map((day) => (
                          <td
                            key={day}
                            className="border-b border-r border-slate-200 px-3 py-2 text-center text-[9px] font-bold uppercase tracking-[0.16em] text-slate-400 last:border-r-0"
                          >
                            {period.label}
                          </td>
                        ))}
                      </tr>
                    ) : (
                      <tr key={period.id}>
                        <td className="sticky left-0 z-10 border-b border-r border-slate-200 bg-white px-3 py-2.5">
                          <span className="block text-[11px] font-bold text-slate-800">{period.label}</span>
                          <span className="block text-[9.5px] font-medium text-slate-400">
                            {formatTimeRange(period.start, period.end)}
                          </span>
                        </td>
                        {days.map((day) => {
                          const entry = lookup[`${day}-${period.id}`]
                          const subject = entry ? getSubject(entry.subjectId) : null
                          const teacher = entry ? getTeacher(entry.teacherId) : null
                          const tone = entry ? subjectTone(entry.subjectId, store.subjects) : null
                          return (
                            <td key={day} className="border-b border-r border-slate-100 p-1 align-top last:border-r-0">
                              {entry ? (
                                <button
                                  type="button"
                                  onClick={() => openEditEntry(entry)}
                                  className={cn(
                                    'group flex h-[78px] w-full flex-col rounded-lg border p-2 text-left transition-colors',
                                    tone.card,
                                  )}
                                  title="Edit this period"
                                >
                                  <div className="flex items-center gap-1.5">
                                    <span className={cn('h-1.5 w-1.5 shrink-0 rounded-full', tone.dot)} />
                                    <span className={cn('truncate text-[11px] font-bold leading-tight', tone.text)}>
                                      {subject?.name || 'Subject'}
                                    </span>
                                  </div>
                                  <span className={cn('mt-1 truncate pl-3 text-[9.5px] font-medium', tone.sub)}>
                                    {teacher?.name || 'Teacher'}
                                  </span>
                                  <span className="mt-auto pl-3 text-[8.5px] font-medium text-slate-400">
                                    {formatTimeRange(entry.startTime, entry.endTime)}
                                  </span>
                                </button>
                              ) : (
                                <button
                                  type="button"
                                  onClick={() => openAddEntry(day, period.id)}
                                  className="flex h-[78px] w-full flex-col items-center justify-center gap-1 rounded-lg border border-dashed border-slate-200 text-[9.5px] font-semibold text-slate-400 transition-colors hover:border-emerald-400 hover:bg-emerald-50/50 hover:text-emerald-700"
                                >
                                  <Plus className="h-3.5 w-3.5" />
                                  Add Period
                                </button>
                              )}
                            </td>
                          )
                        })}
                      </tr>
                    ),
                  )}
                </tbody>
              </table>
            </div>
          </Panel>
        </>
      )}

      <Modal
        open={entryModalOpen}
        onClose={() => {
          setEntryModalOpen(false)
          setEditingEntry(null)
        }}
        title={editingEntry ? 'Edit Timetable Period' : 'Add Timetable Period'}
        subtitle="Subject and teacher options are restricted by the class subject assignment and teacher allocation."
        icon={Clock}
        size="lg"
        footer={
          <>
            {editingEntry && (
              <button
                type="button"
                onClick={() => setEntryDeleteTarget(editingEntry)}
                className="mr-auto flex items-center gap-1.5 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-bold text-rose-600 hover:bg-rose-100"
              >
                <Trash2 className="h-3.5 w-3.5" />
                Delete Period
              </button>
            )}
            <button
              type="button"
              onClick={() => {
                setEntryModalOpen(false)
                setEditingEntry(null)
              }}
              className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-bold text-slate-600 hover:bg-slate-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              form="timetable-entry-form"
              className="rounded-xl bg-emerald-800 px-5 py-2 text-xs font-bold text-white hover:bg-emerald-900"
            >
              {editingEntry ? 'Update Period' : 'Save Period'}
            </button>
          </>
        }
      >
        {ground && (
          <form id="timetable-entry-form" onSubmit={handleEntrySubmit} className="space-y-4">
            <div className="grid gap-2 rounded-xl border border-slate-200 bg-slate-50 p-3 text-[10px] sm:grid-cols-4">
              <div>
                <span className="block font-bold uppercase tracking-wider text-slate-400">Branch</span>
                <span className="font-semibold text-slate-700">{groundBranch?.shortName}</span>
              </div>
              <div>
                <span className="block font-bold uppercase tracking-wider text-slate-400">Academic Year</span>
                <span className="font-semibold text-slate-700">{ground.academicYear}</span>
              </div>
              <div>
                <span className="block font-bold uppercase tracking-wider text-slate-400">Class</span>
                <span className="font-semibold text-slate-700">{groundClass?.name}</span>
              </div>
              <div>
                <span className="block font-bold uppercase tracking-wider text-slate-400">Section</span>
                <span className="font-semibold text-slate-700">{groundSection?.name}</span>
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <Field label="Day" required error={entryErrors.day}>
                <select
                  value={entryForm.day}
                  onChange={(e) => handleFormChange({ day: e.target.value })}
                  className={selectClass}
                >
                  {weekDays.map((day) => (
                    <option key={day} value={day}>
                      {day}
                    </option>
                  ))}
                </select>
              </Field>
              <Field label="Period" required error={entryErrors.periodId}>
                <select
                  value={entryForm.periodId}
                  onChange={(e) => handleFormChange({ periodId: e.target.value })}
                  className={selectClass}
                >
                  {teachingPeriods.map((period) => (
                    <option key={period.id} value={period.id}>
                      {period.label}
                    </option>
                  ))}
                </select>
              </Field>
              <Field label="Start Time" required error={entryErrors.startTime}>
                <input
                  type="time"
                  value={entryForm.startTime}
                  onChange={(e) => handleFormChange({ startTime: e.target.value })}
                  className={inputClass}
                />
              </Field>
              <Field label="End Time" required>
                <input
                  type="time"
                  value={entryForm.endTime}
                  onChange={(e) => handleFormChange({ endTime: e.target.value })}
                  className={inputClass}
                />
              </Field>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <Field
                label="Subject"
                required
                error={entryErrors.subjectId}
                hint={`${formSubjects.length} subject(s) assigned to this class & section`}
              >
                <select
                  value={entryForm.subjectId}
                  onChange={(e) => handleFormChange({ subjectId: e.target.value })}
                  className={selectClass}
                >
                  <option value="">Select subject</option>
                  {formSubjects.map((subject) => (
                    <option key={subject.id} value={subject.id}>
                      {subject.name} · {subject.code}
                    </option>
                  ))}
                </select>
              </Field>
              <Field
                label="Teacher"
                required
                error={entryErrors.teacherId}
                hint="Teachers allocated to the selected subject and section"
              >
                <select
                  value={entryForm.teacherId}
                  onChange={(e) => handleFormChange({ teacherId: e.target.value })}
                  className={selectClass}
                  disabled={!entryForm.subjectId}
                >
                  <option value="">Select teacher</option>
                  {formTeachers.map((teacher) => (
                    <option key={teacher.id} value={teacher.id}>
                      {teacher.name} · {teacher.employeeId}
                    </option>
                  ))}
                </select>
                {entryForm.subjectId && formTeachers.length === 0 && (
                  <span className="mt-1 block text-[10px] font-semibold text-amber-600">
                    No subject teacher is allocated. Add one from Assign Class Teacher first.
                  </span>
                )}
              </Field>
            </div>

            {entryForm.subjectId && formSubjects.length === 0 && (
              <div className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-[10.5px] font-medium text-amber-800">
                No subjects are currently assigned to this class and section. Use Subject → Class Assign to
                add subjects before scheduling periods.
              </div>
            )}
          </form>
        )}
      </Modal>

      <Modal
        open={copyDayOpen}
        onClose={() => setCopyDayOpen(false)}
        title="Copy Timetable to Another Day"
        subtitle="Existing periods on the target day for this section will be replaced."
        icon={Copy}
        footer={
          <>
            <button
              type="button"
              onClick={() => setCopyDayOpen(false)}
              className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-bold text-slate-600 hover:bg-slate-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              form="copy-day-form"
              className="rounded-xl bg-emerald-800 px-5 py-2 text-xs font-bold text-white hover:bg-emerald-900"
            >
              Copy Periods
            </button>
          </>
        }
      >
        <form id="copy-day-form" onSubmit={handleCopyDay} className="grid gap-4 sm:grid-cols-2">
          <Field label="Copy From Day" required>
            <select
              value={copyDayForm.fromDay}
              onChange={(e) => setCopyDayForm({ ...copyDayForm, fromDay: e.target.value })}
              className={selectClass}
            >
              {weekDays.map((day) => (
                <option key={day} value={day}>
                  {day}
                </option>
              ))}
            </select>
          </Field>
          <Field label="Copy To Day" required>
            <select
              value={copyDayForm.toDay}
              onChange={(e) => setCopyDayForm({ ...copyDayForm, toDay: e.target.value })}
              className={selectClass}
            >
              {weekDays.map((day) => (
                <option key={day} value={day}>
                  {day}
                </option>
              ))}
            </select>
          </Field>
          <p className="sm:col-span-2 rounded-xl border border-slate-200 bg-slate-50 p-3 text-[10.5px] leading-relaxed text-slate-600">
            Periods whose teacher is already engaged in another section on the target day will be skipped
            automatically to keep the teacher schedule conflict-free.
          </p>
        </form>
      </Modal>

      <Modal
        open={copySectionOpen}
        onClose={() => setCopySectionOpen(false)}
        title="Copy Timetable to Another Section"
        subtitle="The target section's current timetable will be replaced where subjects and teachers are available."
        icon={Copy}
        footer={
          <>
            <button
              type="button"
              onClick={() => setCopySectionOpen(false)}
              className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-bold text-slate-600 hover:bg-slate-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              form="copy-section-form"
              className="rounded-xl bg-emerald-800 px-5 py-2 text-xs font-bold text-white hover:bg-emerald-900"
            >
              Copy Timetable
            </button>
          </>
        }
      >
        <form id="copy-section-form" onSubmit={handleCopySection} className="space-y-4">
          <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-[10.5px] font-medium text-emerald-800">
            Copying from <strong>{groundClass?.name} · Section {groundSection?.name}</strong>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Target Branch" required>
              <select
                value={copySectionForm.branchId}
                onChange={(e) =>
                  setCopySectionForm({ branchId: e.target.value, classId: '', sectionId: '' })
                }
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
            <Field label="Target Class" required>
              <select
                value={copySectionForm.classId}
                onChange={(e) =>
                  setCopySectionForm({ ...copySectionForm, classId: e.target.value, sectionId: '' })
                }
                className={selectClass}
                disabled={!copySectionForm.branchId}
              >
                <option value="">Select class</option>
                {copySectionClasses.map((classItem) => (
                  <option key={classItem.id} value={classItem.id}>
                    {classItem.name}
                  </option>
                ))}
              </select>
            </Field>
            <Field label="Target Section" required error={copySectionError} className="sm:col-span-2">
              <select
                value={copySectionForm.sectionId}
                onChange={(e) =>
                  setCopySectionForm({ ...copySectionForm, sectionId: e.target.value })
                }
                className={selectClass}
                disabled={!copySectionForm.classId}
              >
                <option value="">Select section</option>
                {copySectionSections.map((section) => (
                  <option key={section.id} value={section.id}>
                    {section.name} · {section.code}
                  </option>
                ))}
              </select>
            </Field>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(entryDeleteTarget)}
        onClose={() => setEntryDeleteTarget(null)}
        onConfirm={handleDeleteEntry}
        title="Delete Timetable Period"
        message="Remove this period from the timetable? The teacher and subject allocations are not affected."
        confirmLabel="Delete Period"
      />

      <ConfirmDialog
        open={clearOpen}
        onClose={() => setClearOpen(false)}
        onConfirm={handleClear}
        title="Clear Entire Timetable"
        message={`This will remove all scheduled periods for ${groundClass?.name} · Section ${groundSection?.name}. This action cannot be undone.`}
        confirmLabel="Clear Timetable"
      />

      <Modal
        open={autoOpen}
        onClose={() => setAutoOpen(false)}
        title="Auto Generate Class Timetable"
        subtitle="Distributes assigned subjects evenly across conflict-free teacher slots"
        icon={Sparkles}
        size="lg"
        footer={
          <>
            <button
              type="button"
              onClick={() => setAutoOpen(false)}
              className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-bold text-slate-600 hover:bg-slate-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              form="auto-timetable-form"
              className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-800 px-5 py-2 text-xs font-bold text-white hover:bg-emerald-900"
            >
              <Sparkles className="h-3.5 w-3.5" />
              Generate Timetable
            </button>
          </>
        }
      >
        <form id="auto-timetable-form" onSubmit={handleAutoGenerate} className="space-y-4">
          <div className="rounded-xl border border-slate-200 bg-slate-50 p-3 text-xs text-slate-600">
            Assigned Subjects: <strong className="text-slate-900">{formSubjects.length}</strong> &bull; Existing Periods:{' '}
            <strong className="text-slate-900">{entries.length}</strong>. Any period can be edited or removed manually afterwards.
          </div>

          <Field label="Generation Mode">
            <select
              value={autoForm.mode}
              onChange={(e) => setAutoForm((prev) => ({ ...prev, mode: e.target.value }))}
              className={selectClass}
            >
              <option value="fill-empty">Fill Empty Slots Only (Keep Manual Entries)</option>
              <option value="replace">Replace &amp; Regenerate Selected Days</option>
            </select>
          </Field>

          <Field label="Working Days">
            <div className="mt-1 flex flex-wrap gap-2">
              {weekDays.map((day) => {
                const checked = autoForm.days.includes(day)
                return (
                  <button
                    key={day}
                    type="button"
                    onClick={() =>
                      setAutoForm((prev) => ({
                        ...prev,
                        days: checked ? prev.days.filter((d) => d !== day) : [...prev.days, day],
                      }))
                    }
                    className={cn(
                      'rounded-lg border px-2.5 py-1.5 text-[11px] font-semibold transition-colors',
                      checked
                        ? 'border-emerald-600 bg-emerald-50 text-emerald-800'
                        : 'border-slate-200 bg-white text-slate-500 hover:bg-slate-50',
                    )}
                  >
                    {day}
                  </button>
                )
              })}
            </div>
          </Field>

          <Field label="Teaching Periods">
            <div className="mt-1 grid grid-cols-2 sm:grid-cols-4 gap-2">
              {teachingPeriods.map((period) => {
                const checked = autoForm.periodIds.includes(period.id)
                return (
                  <button
                    key={period.id}
                    type="button"
                    onClick={() =>
                      setAutoForm((prev) => ({
                        ...prev,
                        periodIds: checked
                          ? prev.periodIds.filter((id) => id !== period.id)
                          : [...prev.periodIds, period.id],
                      }))
                    }
                    className={cn(
                      'rounded-lg border px-2.5 py-1.5 text-left text-[11px] font-semibold transition-colors',
                      checked
                        ? 'border-emerald-600 bg-emerald-50 text-emerald-800'
                        : 'border-slate-200 bg-white text-slate-500 hover:bg-slate-50',
                    )}
                  >
                    <div>{period.label}</div>
                    <div className="text-[10px] font-normal opacity-80">{period.start}–{period.end}</div>
                  </button>
                )
              })}
            </div>
          </Field>
        </form>
      </Modal>

      <ToastHost toast={toast} onClose={clearToast} />
    </div>
  )
}
