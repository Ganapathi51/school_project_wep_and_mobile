import { useEffect, useMemo, useState } from 'react'
import { useOutletContext } from 'react-router-dom'
import {
  AlertTriangle,
  CalendarDays,
  CheckCircle2,
  Clock,
  Coffee,
  Filter,
  Printer,
  Users,
} from 'lucide-react'
import { cn } from '../../../lib/utils'
import {
  getSection,
  getSubject,
  getTeacher,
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
import { buildTimetableLookup, subjectTone } from './academicScheduleUtils'
import {
  EmptyState,
  Field,
  PageHeader,
  Panel,
  Pill,
  SearchBox,
  SummaryCard,
  ToastHost,
  selectClass,
  useToast,
} from './AcademicUI'
import { escapeHtml, printAcademicDocument } from './academicPrint'

const initialFilters = {
  branchId: '',
  academicYear: defaultAcademicYear,
  teacherId: '',
  viewMode: 'week',
  day: 'Monday',
}

export function TeacherSchedule() {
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
  const [teacherSearch, setTeacherSearch] = useState('')
  const [ground, setGround] = useState(null)
  const [detailDay, setDetailDay] = useState('Monday')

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
      return { ...prev, branchId: targetBranch, teacherId: '' }
    })
  }, [selectedBranch, defaultBranchId, store.branches])

  useEffect(() => {
    setDetailDay(filters.day)
  }, [filters.day])

  const filteredTeachers = useMemo(() => {
    const query = teacherSearch.trim().toLowerCase()
    return store.teachers.filter((teacher) => {
      if (teacher.role !== 'Teacher' || teacher.isActive === false) return false
      if (
        filters.branchId &&
        String(teacher.branchId) !== String(filters.branchId) &&
        String(teacher.branchId) !== 'all'
      ) {
        return false
      }
      if (!query) return true
      return (
        teacher.name.toLowerCase().includes(query) ||
        teacher.employeeId.toLowerCase().includes(query) ||
        (teacher.designation || '').toLowerCase().includes(query)
      )
    })
  }, [store.teachers, filters.branchId, teacherSearch])

  const updateFilters = (patch) => {
    setFilters((prev) => {
      const next = { ...prev, ...patch }
      if ('branchId' in patch) next.teacherId = ''
      return next
    })
  }

  const handleView = () => {
    if (!filters.branchId || !filters.teacherId) {
      notify('Select a branch and teacher to view the schedule.', 'error')
      return
    }
    setGround({ ...filters })
    setDetailDay(filters.day)
    notify('Teacher schedule loaded.')
  }

  const teacher = ground ? getTeacher(ground.teacherId) : null
  const branch = ground ? store.branches.find((item) => item.id === ground.branchId) : null

  const entries = useMemo(() => {
    if (!ground) return []
    return store.timetableEntries.filter(
      (item) =>
        item.teacherId === ground.teacherId && item.academicYear === ground.academicYear,
    )
  }, [store.timetableEntries, ground])

  const lookup = useMemo(() => buildTimetableLookup(entries), [entries])

  const conflictInfo = useMemo(() => {
    const ids = new Set()
    const pairs = []
    weekDays.forEach((day) => {
      const dayEntries = entries.filter((item) => item.day === day)
      dayEntries.forEach((first, index) => {
        dayEntries.slice(index + 1).forEach((second) => {
          const overlaps =
            toMinutes(first.startTime) < toMinutes(second.endTime) &&
            toMinutes(second.startTime) < toMinutes(first.endTime)
          if (overlaps) {
            ids.add(first.id)
            ids.add(second.id)
            pairs.push({ day, first, second })
          }
        })
      })
    })
    return { ids, pairs }
  }, [entries])

  const days = ground?.viewMode === 'day' ? [ground.day] : weekDays
  const assignedPeriods = entries.length
  const workingDays = new Set(entries.map((entry) => entry.day)).size
  const freePeriods = Math.max(0, weekDays.length * teachingPeriods.length - assignedPeriods)
  const dailyEntries = useMemo(
    () => entries.filter((entry) => entry.day === detailDay),
    [entries, detailDay],
  )
  const dailyLookup = useMemo(() => buildTimetableLookup(dailyEntries), [dailyEntries])

  const handlePrint = () => {
    if (!ground) return
    const printDays = ground.viewMode === 'day' ? [ground.day] : weekDays
    const header = ['Period', 'Time', ...printDays]
    const rows = timePeriods.map((period) => {
      if (period.type === 'break') {
        return [
          `<strong>${escapeHtml(period.label)}</strong>`,
          escapeHtml(formatTimeRange(period.start, period.end)),
          ...printDays.map(() => ({ html: '<span class="muted">BREAK</span>' })),
        ]
      }
      return [
        `<strong>${escapeHtml(period.label)}</strong>`,
        escapeHtml(formatTimeRange(period.start, period.end)),
        ...printDays.map((day) => {
          const entry = lookup[`${day}-${period.id}`]
          if (!entry) return { html: '<span class="free">Free</span>' }
          const classItem = store.classes.find((item) => item.id === entry.classId)
          const section = getSection(entry.sectionId)
          const subject = getSubject(entry.subjectId)
          const conflict = conflictInfo.ids.has(entry.id)
          return {
            html: `<div class="subject">${escapeHtml(classItem?.name || 'Class')} - ${escapeHtml(
              section?.name || '',
            )}</div><div class="teacher">${escapeHtml(subject?.name || 'Subject')}</div><div class="muted">${escapeHtml(
              formatTimeRange(entry.startTime, entry.endTime),
            )}${conflict ? ' · CONFLICT' : ''}</div>`,
          }
        }),
      ]
    })
    const headerHtml = header.map((item) => `<th>${escapeHtml(item)}</th>`).join('')
    const bodyHtml = `<table><thead><tr>${headerHtml}</tr></thead><tbody>${rows
      .map((row) => `<tr>${row.map((cell) => `<td>${cell?.html || escapeHtml(cell)}</td>`).join('')}</tr>`)
      .join('')}</tbody></table>`
    const opened = printAcademicDocument({
      title: 'Teacher Schedule',
      subtitle: `${teacher?.name || 'Teacher'} · ${teacher?.employeeId || ''}`,
      meta: [
        ['Branch', branch?.name || '—'],
        ['Academic Year', ground.academicYear],
        ['Teacher', teacher?.name || '—'],
        ['Employee ID', teacher?.employeeId || '—'],
        ['Total Periods', String(assignedPeriods)],
        ['Conflicts', String(conflictInfo.pairs.length)],
      ],
      bodyHtml,
    })
    notify(
      opened ? 'Print preview opened.' : 'Please allow pop-ups to print the schedule.',
      opened ? 'success' : 'error',
    )
  }

  const selectedOutsideFiltered =
    filters.teacherId && !filteredTeachers.some((item) => item.id === filters.teacherId)
      ? (store.teacherDirectory || store.teachers).filter(
          (item) => item.id === filters.teacherId && item.role === 'Teacher',
        )
      : []
  const teacherOptions = [...filteredTeachers, ...selectedOutsideFiltered]

  return (
    <div className="space-y-5">
      <PageHeader
        icon={Users}
        title="Teacher Schedule"
        subtitle="Review each teacher's weekly timetable generated automatically from class schedules"
      >
        <button
          type="button"
          onClick={handlePrint}
          disabled={!ground}
          className="flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-xs font-semibold text-slate-700 shadow-sm hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50"
        >
          <Printer className="h-4 w-4" />
          Print Schedule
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
              {store.branches.map((item) => (
                <option key={item.id} value={item.id}>
                  {item.shortName}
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
          <Field label="Search Teacher" className="xl:col-span-1">
            <SearchBox
              value={teacherSearch}
              onChange={setTeacherSearch}
              placeholder="Name or employee ID..."
            />
          </Field>
          <Field label="Teacher" required>
            <select
              value={filters.teacherId}
              onChange={(e) => updateFilters({ teacherId: e.target.value })}
              className={selectClass}
              disabled={!filters.branchId}
            >
              <option value="">Select teacher</option>
              {teacherOptions.map((item) => (
                <option key={item.id} value={item.id}>
                  {item.name} · {item.employeeId}
                </option>
              ))}
            </select>
            {filters.branchId && teacherOptions.length === 0 && (
              <span className="mt-1 block text-[10px] font-semibold text-amber-600">
                No active teachers found for this branch. Please add a teacher in Employee Management or verify the employee&apos;s branch assignment.
              </span>
            )}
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
            onClick={handleView}
            className="flex items-center justify-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-2 text-xs font-bold text-emerald-800 hover:bg-emerald-100"
          >
            <Filter className="h-4 w-4" />
            View Schedule
          </button>
        </div>
        {filters.branchId && filteredTeachers.length === 0 && (
          <p className="mt-2 text-[10.5px] font-semibold text-amber-600">
            No teachers match the current branch and search.
          </p>
        )}
      </Panel>

      {!ground ? (
        <Panel>
          <EmptyState
            icon={Users}
            title="View a teacher schedule"
            message="Select a branch and a teacher, then click View Schedule. Teacher periods come directly from the Class Schedule module."
          />
        </Panel>
      ) : (
        <>
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            <SummaryCard label="Total Assigned Periods" value={assignedPeriods} hint="Across the week" icon={Clock} />
            <SummaryCard label="Total Working Days" value={workingDays} hint="Days with classes" icon={CalendarDays} tone="blue" />
            <SummaryCard label="Free Periods" value={freePeriods} hint="Available teaching slots" icon={Coffee} tone="gold" />
            <SummaryCard
              label="Schedule Conflicts"
              value={conflictInfo.pairs.length}
              hint={conflictInfo.pairs.length ? 'Needs attention' : 'No overlaps detected'}
              icon={AlertTriangle}
              tone={conflictInfo.pairs.length ? 'rose' : 'emerald'}
            />
          </div>

          {conflictInfo.pairs.length > 0 && (
            <div className="rounded-2xl border border-rose-200 bg-rose-50 p-4">
              <div className="flex items-center gap-2">
                <AlertTriangle className="h-4 w-4 text-rose-600" />
                <p className="text-xs font-bold text-rose-800">
                  Teacher conflict detected — overlapping periods in different classes
                </p>
              </div>
              <div className="mt-2 space-y-1.5">
                {conflictInfo.pairs.map((pair, index) => {
                  const firstClass = store.classes.find((item) => item.id === pair.first.classId)
                  const firstSection = getSection(pair.first.sectionId)
                  const secondClass = store.classes.find((item) => item.id === pair.second.classId)
                  const secondSection = getSection(pair.second.sectionId)
                  return (
                    <p key={`${pair.first.id}-${pair.second.id}-${index}`} className="text-[10.5px] leading-relaxed text-rose-700">
                      <strong>{pair.day}</strong> · {formatTimeRange(pair.first.startTime, pair.first.endTime)} —{' '}
                      {firstClass?.name} {firstSection?.name} vs {secondClass?.name} {secondSection?.name}
                    </p>
                  )
                })}
              </div>
            </div>
          )}

          <Panel className="flex flex-col gap-3 p-4 lg:flex-row lg:items-center lg:justify-between">
            <div className="flex flex-wrap items-center gap-2 text-[10.5px] font-semibold text-slate-600">
              <Pill tone="emerald">{branch?.shortName}</Pill>
              <span>{ground.academicYear}</span>
              <span className="text-slate-300">/</span>
              <span>{teacher?.name}</span>
              <span className="font-mono text-[9.5px] text-slate-400">{teacher?.employeeId}</span>
              <Pill tone="blue">{ground.viewMode === 'day' ? ground.day : 'Weekly'}</Pill>
            </div>
            <div className="flex flex-wrap items-center gap-1.5 text-[9.5px] font-semibold text-slate-500">
              <span className="inline-flex items-center gap-1">
                <span className="h-2 w-2 rounded-full bg-emerald-500" /> Scheduled
              </span>
              <span className="inline-flex items-center gap-1">
                <span className="h-2 w-2 rounded-full bg-slate-300" /> Free
              </span>
              <span className="inline-flex items-center gap-1">
                <span className="h-2 w-2 rounded-full bg-rose-500" /> Conflict
              </span>
            </div>
          </Panel>

          <Panel className="overflow-hidden">
            <div className="border-b border-slate-100 px-4 py-3">
              <p className="text-xs font-bold text-slate-900">
                {teacher?.name} — {ground.viewMode === 'day' ? `${ground.day} Schedule` : 'Weekly Timetable'}
              </p>
              <p className="text-[10px] text-slate-500">
                Class, section and subject are filled automatically from timetable entries.
              </p>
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
                          const classItem = entry
                            ? store.classes.find((item) => item.id === entry.classId)
                            : null
                          const section = entry ? getSection(entry.sectionId) : null
                          const isConflict = entry ? conflictInfo.ids.has(entry.id) : false
                          const tone = entry ? subjectTone(entry.subjectId, store.subjects) : null
                          return (
                            <td key={day} className="border-b border-r border-slate-100 p-1 align-top last:border-r-0">
                              {entry ? (
                                <div
                                  className={cn(
                                    'flex h-[80px] flex-col rounded-lg border p-2',
                                    isConflict ? 'border-rose-300 bg-rose-50' : tone.card,
                                  )}
                                >
                                  <div className="flex items-center gap-1.5">
                                    {isConflict && <AlertTriangle className="h-3 w-3 shrink-0 text-rose-600" />}
                                    <span
                                      className={cn(
                                        'truncate text-[11px] font-bold leading-tight',
                                        isConflict ? 'text-rose-900' : tone.text,
                                      )}
                                    >
                                      {classItem?.name || 'Class'} - {section?.name || ''}
                                    </span>
                                  </div>
                                  <span
                                    className={cn(
                                      'mt-0.5 truncate text-[9.5px] font-medium',
                                      isConflict ? 'text-rose-700' : tone.sub,
                                    )}
                                  >
                                    {subject?.name || 'Subject'}
                                  </span>
                                  <span className="mt-auto text-[8.5px] font-medium text-slate-400">
                                    {formatTimeRange(entry.startTime, entry.endTime)}
                                  </span>
                                </div>
                              ) : (
                                <div className="flex h-[80px] flex-col items-center justify-center gap-0.5 rounded-lg border border-dashed border-slate-200 bg-slate-50/40 text-[9px] font-semibold uppercase tracking-wider text-slate-400">
                                  <Coffee className="h-3.5 w-3.5" />
                                  Free
                                </div>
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

          <Panel className="overflow-hidden">
            <div className="flex flex-col gap-2 border-b border-slate-100 px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex items-center gap-2">
                <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-blue-50 text-blue-700">
                  <CheckCircle2 className="h-4 w-4" />
                </span>
                <div>
                  <p className="text-xs font-bold text-slate-900">Daily Schedule</p>
                  <p className="text-[10px] text-slate-500">
                    {dailyEntries.length} period(s) on {detailDay}
                  </p>
                </div>
              </div>
              <select
                value={detailDay}
                onChange={(e) => setDetailDay(e.target.value)}
                className={cn(selectClass, 'mt-0 w-auto')}
              >
                {weekDays.map((day) => (
                  <option key={day} value={day}>
                    {day}
                  </option>
                ))}
              </select>
            </div>
            <div className="grid gap-2 p-4 sm:grid-cols-2 xl:grid-cols-3">
              {timePeriods.map((period) => {
                const entry = dailyLookup[`${detailDay}-${period.id}`]
                if (period.type === 'break') {
                  return (
                    <div
                      key={period.id}
                      className="flex items-center justify-between rounded-xl border border-dashed border-slate-200 bg-slate-50 px-3 py-2 text-[10px] font-bold uppercase tracking-wider text-slate-400"
                    >
                      <span>{period.label}</span>
                      <span className="font-mono text-[9px] normal-case tracking-normal">
                        {formatTimeRange(period.start, period.end)}
                      </span>
                    </div>
                  )
                }
                if (!entry) {
                  return (
                    <div
                      key={period.id}
                      className="flex items-center justify-between rounded-xl border border-dashed border-slate-200 bg-white px-3 py-2"
                    >
                      <div>
                        <p className="text-[10.5px] font-bold text-slate-500">{period.label}</p>
                        <p className="text-[9.5px] text-slate-400">
                          {formatTimeRange(period.start, period.end)}
                        </p>
                      </div>
                      <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[9px] font-bold uppercase tracking-wider text-slate-400">
                        Free
                      </span>
                    </div>
                  )
                }
                const subject = getSubject(entry.subjectId)
                const classItem = store.classes.find((item) => item.id === entry.classId)
                const section = getSection(entry.sectionId)
                const conflict = conflictInfo.ids.has(entry.id)
                return (
                  <div
                    key={period.id}
                    className={cn(
                      'rounded-xl border px-3 py-2',
                      conflict ? 'border-rose-300 bg-rose-50' : 'border-emerald-200 bg-emerald-50/60',
                    )}
                  >
                    <div className="flex items-center justify-between">
                      <p className="text-[10.5px] font-bold text-slate-800">{period.label}</p>
                      {conflict && <AlertTriangle className="h-3.5 w-3.5 text-rose-600" />}
                    </div>
                    <p className="mt-1 text-[11px] font-bold text-slate-900">
                      {classItem?.name} - {section?.name}
                    </p>
                    <p className="text-[10px] font-medium text-slate-600">{subject?.name}</p>
                    <p className="mt-1 text-[9px] text-slate-400">
                      {formatTimeRange(entry.startTime, entry.endTime)}
                    </p>
                  </div>
                )
              })}
            </div>
          </Panel>
        </>
      )}

      <ToastHost toast={toast} onClose={clearToast} />
    </div>
  )
}
