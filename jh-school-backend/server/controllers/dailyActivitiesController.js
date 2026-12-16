import { db } from '../db.js'
import { isBranchScoped, ROLES } from '../auth/roles.js'
import { initialEmployees } from '../../seed-data/employeeData.js'
import { studentDirectory } from '../../seed-data/studentDirectoryData.js'
import {
  defaultCategories,
  defaultSettings,
  defaultStatuses,
  initialActivities,
} from '../../seed-data/dailyActivitiesData.js'
import { loadAcademicCatalog, parseAdmissionData } from '../utils/helpers.js'

const DAILY_ACTIVITIES_DEFAULTS = {
  activities: [],
  categories: defaultCategories,
  statuses: defaultStatuses,
  settings: defaultSettings,
}

export async function bootstrap(_req, res) {
  const [rows] = await db.query('SELECT collection_key, record_data FROM daily_activities_collections')
  const stored = Object.fromEntries(
    rows.map((row) => [row.collection_key, parseAdmissionData(row.record_data)]),
  )

  const catalog = await loadAcademicCatalog()
  const [studentRows] = await db.query('SELECT record_data FROM students ORDER BY created_at DESC')
  const liveStudents = studentRows.map((row) => parseAdmissionData(row.record_data))

  const [empRows] = await db.query('SELECT record_data FROM employees')
  const liveEmployees = empRows.map((row) => parseAdmissionData(row.record_data))

  return res.json({
    activities: Array.isArray(stored.activities) ? stored.activities : DAILY_ACTIVITIES_DEFAULTS.activities,
    categories: Array.isArray(stored.categories) ? stored.categories : DAILY_ACTIVITIES_DEFAULTS.categories,
    statuses: Array.isArray(stored.statuses) ? stored.statuses : DAILY_ACTIVITIES_DEFAULTS.statuses,
    settings: stored.settings && typeof stored.settings === 'object' && !Array.isArray(stored.settings)
      ? stored.settings
      : DAILY_ACTIVITIES_DEFAULTS.settings,
    branches: catalog.branches,
    classes: catalog.classes,
    sections: catalog.sections,
    students: liveStudents,
    employees: liveEmployees,
  })
}

export async function saveState(req, res) {
  const body = req.body || {}
  const arrayKeys = ['activities', 'categories', 'statuses'].filter((key) => Array.isArray(body[key]))
  const hasSettings = body.settings && typeof body.settings === 'object' && !Array.isArray(body.settings)
  if (arrayKeys.length === 0 && !hasSettings) {
    return res.status(400).json({ message: 'At least one daily activities collection is required.' })
  }
  const connection = await db.getConnection()
  try {
    await connection.beginTransaction()
    for (const key of arrayKeys) {
      await connection.execute(
        'INSERT INTO daily_activities_collections (collection_key, record_data) VALUES (?, ?) ON DUPLICATE KEY UPDATE record_data = VALUES(record_data)',
        [key, JSON.stringify(body[key])],
      )
    }
    if (hasSettings) {
      await connection.execute(
        'INSERT INTO daily_activities_collections (collection_key, record_data) VALUES (?, ?) ON DUPLICATE KEY UPDATE record_data = VALUES(record_data)',
        ['settings', JSON.stringify(body.settings)],
      )
    }
    await connection.commit()
  } catch (error) {
    await connection.rollback()
    throw error
  } finally {
    connection.release()
  }
  return res.json({ ok: true })
}

const VALID_SOURCES = new Set(['all', 'daily_activity', 'attendance', 'homework', 'exam'])
const VALID_ROLES_FILTER = new Set(['all', 'student', 'staff'])

function normStr(val) {
  return String(val || '').trim()
}

function normClass(val) {
  const raw = normStr(val).toLowerCase()
  if (!raw) return ''
  const romanMap = { i: '1', ii: '2', iii: '3', iv: '4', v: '5', vi: '6', vii: '7', viii: '8', ix: '9', x: '10', xi: '11', xii: '12' }
  const match = raw.match(/^(?:standard|std|class|grade)\s*[-:]?\s*([ivx]+|\d+)$/i)
  if (match) {
    const token = match[1].toLowerCase()
    return `grade-${romanMap[token] || token}`
  }
  return raw.replace(/\s+/g, ' ')
}

function resolveParticipantCountFallback(act, students) {
  if (!act || typeof act !== 'object') return 0
  if (act.participantType === 'Individual Students') {
    return Array.isArray(act.participantIds) ? act.participantIds.length : 0
  }
  const branchId = normStr(act.branchId)
  const classes = Array.isArray(act.classes) ? act.classes.map(normClass).filter(Boolean) : []
  const sections = Array.isArray(act.sections) ? act.sections.map((s) => normStr(s).toLowerCase()).filter(Boolean) : []
  const pool = students.filter((stu) => {
    if (stu.trashed || stu.status === 'Deactivated' || stu.status === 'Inactive') return false
    if (branchId && normStr(stu.branchId) !== branchId) return false
    if (classes.length && !classes.includes(normClass(stu.class || stu.className))) return false
    if (sections.length && !sections.includes(normStr(stu.section).toLowerCase())) return false
    return true
  })
  return pool.length || (Array.isArray(act.participantIds) ? act.participantIds.length : 0)
}

function matchesDateFilters(dateStr, { exactDate, from, to, monthPrefix }) {
  const d = normStr(dateStr).slice(0, 10)
  if (!d) return false
  if (monthPrefix && !d.startsWith(monthPrefix)) return false
  if (exactDate && d !== exactDate) return false
  if (from && d < from) return false
  if (to && d > to) return false
  return true
}

function matchesRoleFilter(entryRoleGroup, requestedRoleFilter) {
  if (!requestedRoleFilter || requestedRoleFilter === 'all') return true
  if (entryRoleGroup === 'both') return true
  return entryRoleGroup === requestedRoleFilter
}

async function buildUnifiedActivityDataset(req, queryOpts = {}) {
  const isStudentUser = req.user?.role === ROLES.STUDENT
  const isStaffScoped = !isStudentUser && isBranchScoped(req.user)
  const requestedBranch = normStr(queryOpts.branchId || 'all')
  const effectiveBranch = isStudentUser
    ? normStr(req.user?.branchId || 'all')
    : (isStaffScoped ? normStr(req.user.branchId) : (requestedBranch || 'all'))

  const requestedSource = VALID_SOURCES.has(normStr(queryOpts.source)) ? normStr(queryOpts.source) : 'all'
  const requestedRole = isStudentUser
    ? 'student'
    : (VALID_ROLES_FILTER.has(normStr(queryOpts.roleFilter)) ? normStr(queryOpts.roleFilter) : 'all')

  const exactDate = normStr(queryOpts.date).slice(0, 10)
  const fromDate = normStr(queryOpts.from).slice(0, 10)
  const toDate = normStr(queryOpts.to).slice(0, 10)
  const monthPrefix = normStr(queryOpts.month).slice(0, 7)
  const filterClassRaw = normStr(queryOpts.className)
  const filterClassKey = filterClassRaw && filterClassRaw.toLowerCase() !== 'all' ? normClass(filterClassRaw) : ''
  const filterSectionRaw = normStr(queryOpts.section).toLowerCase()
  const filterSectionKey = filterSectionRaw && filterSectionRaw !== 'all' ? filterSectionRaw : ''
  const filterStatus = normStr(queryOpts.status)
  const filterAcademicYear = normStr(queryOpts.academicYear)
  const filterCategory = normStr(queryOpts.category)
  const searchQuery = normStr(queryOpts.search).toLowerCase()

  const [
    [daRows],
    [hwRows],
    [examRows],
    [onlineExamRows],
    [studentRows],
    [empRows],
    [attRows],
    [qrRows],
  ] = await Promise.all([
    db.query('SELECT collection_key, record_data FROM daily_activities_collections'),
    db.query('SELECT collection_key, record_data FROM homework_collections'),
    db.query('SELECT collection_key, record_data FROM exam_collections'),
    db.query('SELECT collection_key, record_data FROM online_exam_collections'),
    db.query('SELECT id, admission_no, branch_id, record_data FROM students'),
    db.query('SELECT id, employee_id, branch_id, record_data FROM employees'),
    db.query('SELECT att_type, att_date, branch_id, context_key, record_data FROM attendance_records'),
    db.query('SELECT qr_type, att_date, branch_id, person_id, record_data FROM qr_attendance_records'),
  ])

  const daMap = Object.fromEntries(daRows.map((r) => [r.collection_key, parseAdmissionData(r.record_data)]))
  const hwMap = Object.fromEntries(hwRows.map((r) => [r.collection_key, parseAdmissionData(r.record_data)]))
  const examMap = Object.fromEntries(examRows.map((r) => [r.collection_key, parseAdmissionData(r.record_data)]))
  const onlineExamMap = Object.fromEntries(onlineExamRows.map((r) => [r.collection_key, parseAdmissionData(r.record_data)]))

  const liveStudents = studentRows.map((r) => {
    const parsed = parseAdmissionData(r.record_data) || {}
    return {
      ...parsed,
      id: String(r.id || parsed.id || ''),
      admissionNo: String(r.admission_no || parsed.admissionNo || r.id || ''),
      branchId: String(r.branch_id || parsed.branchId || '1'),
    }
  })
  const liveEmployees = empRows.map((r) => {
    const parsed = parseAdmissionData(r.record_data) || {}
    return {
      ...parsed,
      id: String(r.id || parsed.id || ''),
      employeeId: String(r.employee_id || parsed.employeeId || r.id || ''),
      branchId: String(r.branch_id || parsed.branchId || '1'),
    }
  })
  const empById = new Map()
  for (const emp of liveEmployees) {
    if (emp.id) empById.set(emp.id, emp)
    if (emp.employeeId) empById.set(emp.employeeId, emp)
  }

  let currentStudent = null
  if (isStudentUser && req.user?.studentId) {
    currentStudent = liveStudents.find(
      (s) => s.id === String(req.user.studentId) || s.admissionNo === String(req.user.studentId),
    ) || null
  }
  const stuClassKey = currentStudent ? normClass(currentStudent.class || currentStudent.className) : ''
  const stuSectionKey = currentStudent ? normStr(currentStudent.section).toLowerCase() : ''
  const stuBranch = currentStudent ? normStr(currentStudent.branchId) : effectiveBranch

  const categories = Array.isArray(daMap.categories) ? daMap.categories : defaultCategories
  const categoryById = new Map(categories.map((c) => [String(c.id), c]))

  const rawEntries = []

  // 1. Daily Activities module logs (Co-curricular, Events, Teacher Diaries)
  const storedActivities = Array.isArray(daMap.activities) ? daMap.activities : []
  for (const act of storedActivities) {
    if (!act || typeof act !== 'object') continue
    const branchId = normStr(act.branchId || '1')
    if (effectiveBranch !== 'all' && branchId !== effectiveBranch) continue
    if (filterAcademicYear && filterAcademicYear !== 'All' && normStr(act.academicYear) !== filterAcademicYear) continue
    if (!matchesDateFilters(act.activityDate, { exactDate, from: fromDate, to: toDate, monthPrefix })) continue

    const actClasses = Array.isArray(act.classes) ? act.classes : []
    const actSections = Array.isArray(act.sections) ? act.sections : []
    if (filterClassKey && actClasses.length && !actClasses.some((c) => normClass(c) === filterClassKey)) continue
    if (filterSectionKey && actSections.length && !actSections.some((s) => normStr(s).toLowerCase() === filterSectionKey)) continue

    if (isStudentUser) {
      if (stuBranch && stuBranch !== 'all' && branchId !== stuBranch) continue
      const pIds = Array.isArray(act.participantIds) ? act.participantIds.map(String) : []
      const explicitMatch = currentStudent && pIds.includes(currentStudent.id)
      const classMatch = !stuClassKey || act.participantType === 'All Students' || actClasses.length === 0 || actClasses.some((c) => normClass(c) === stuClassKey)
      const secMatch = !stuSectionKey || actSections.length === 0 || actSections.some((s) => normStr(s).toLowerCase() === stuSectionKey)
      if (!explicitMatch && !(classMatch && secMatch)) continue
    }

    const catObj = categoryById.get(String(act.categoryId || ''))
    const categoryName = catObj?.name || normStr(act.categoryName || 'Activity')
    if (filterCategory && filterCategory !== 'All' && String(act.categoryId) !== filterCategory && categoryName !== filterCategory) {
      continue
    }

    const teacherObj = empById.get(normStr(act.assignedTeacherId))
    const actorName = teacherObj?.name || normStr(act.teacherName || 'Staff')
    const participantCount = isStudentUser ? 1 : resolveParticipantCountFallback(act, liveStudents)

    rawEntries.push({
      id: String(act.id || ''),
      source: 'daily_activity',
      sourceLabel: 'Daily Activity',
      roleGroup: act.assignedTeacherId || (act.supportingStaffIds || []).length > 0 ? 'both' : 'student',
      roleLabel: act.assignedTeacherId ? 'Students & Staff' : 'Students',
      categoryId: String(act.categoryId || ''),
      category: categoryName,
      title: normStr(act.activityName || 'Activity'),
      subtitle: normStr(act.description || act.venue || categoryName),
      date: normStr(act.activityDate).slice(0, 10),
      time: act.startTime ? `${act.startTime}${act.endTime ? ` - ${act.endTime}` : ''}` : '',
      branchId,
      className: actClasses.join(', ') || 'All Classes',
      section: actSections.join(', ') || 'All',
      venue: normStr(act.venue || '-'),
      actorName,
      participantCount,
      status: normStr(act.status || 'Planned'),
    })
  }

  // 2. Attendance Activities (Manual registers + QR Attendance)
  if (isStudentUser && currentStudent) {
    const myAttendanceByKey = new Map()
    for (const row of attRows) {
      const rec = parseAdmissionData(row.record_data)
      if (!rec) continue
      const attType = normStr(row.att_type || 'student')
      if (attType === 'employee') continue
      const pid = normStr(rec.personId || rec.key || rec.id)
      if (pid !== currentStudent.id && pid !== currentStudent.admissionNo) continue
      const d = normStr(row.att_date).slice(0, 10)
      if (!matchesDateFilters(d, { exactDate, from: fromDate, to: toDate, monthPrefix })) continue
      const key = `${attType}:${d}`
      myAttendanceByKey.set(key, {
        id: `ATT-${attType}-${d}-${currentStudent.id}`,
        source: 'attendance',
        sourceLabel: 'Attendance',
        roleGroup: 'student',
        roleLabel: 'Student',
        category: attType === 'van' ? 'Transport Attendance' : attType === 'exam' ? 'Exam Attendance' : 'Daily Attendance',
        title: `${attType === 'van' ? 'Bus/Van' : attType === 'exam' ? 'Exam' : 'School'} Attendance: ${normStr(rec.status || 'Present')}`,
        subtitle: normStr(rec.remark || rec.remarks || 'Roll Call Marked'),
        date: d,
        time: normStr(rec.time || ''),
        branchId: String(row.branch_id || currentStudent.branchId || '1'),
        className: normStr(currentStudent.class || currentStudent.className || 'Class'),
        section: normStr(currentStudent.section || 'A'),
        venue: 'Campus',
        actorName: currentStudent.name || 'Student',
        participantCount: 1,
        status: normStr(rec.status || 'Present'),
      })
    }
    for (const row of qrRows) {
      if (normStr(row.qr_type) === 'employee') continue
      const pid = normStr(row.person_id)
      if (pid !== currentStudent.id && pid !== currentStudent.admissionNo) continue
      const d = normStr(row.att_date).slice(0, 10)
      if (!matchesDateFilters(d, { exactDate, from: fromDate, to: toDate, monthPrefix })) continue
      const key = `${row.qr_type || 'student'}:${d}`
      if (!myAttendanceByKey.has(key)) {
        const rec = parseAdmissionData(row.record_data) || {}
        myAttendanceByKey.set(key, {
          id: `QR-${row.qr_type}-${d}-${pid}`,
          source: 'attendance',
          sourceLabel: 'Attendance',
          roleGroup: 'student',
          roleLabel: 'Student',
          category: 'QR Attendance',
          title: `QR Attendance: ${normStr(rec.status || 'Present')}`,
          subtitle: `Scanned via QR (${normStr(row.qr_type || 'school')})`,
          date: d,
          time: normStr(rec.scanTime || rec.time || ''),
          branchId: String(row.branch_id || '1'),
          className: normStr(currentStudent.class || currentStudent.className || 'Class'),
          section: normStr(currentStudent.section || 'A'),
          venue: 'QR Gate',
          actorName: currentStudent.name || 'Student',
          participantCount: 1,
          status: normStr(rec.status || 'Present'),
        })
      }
    }
    rawEntries.push(...myAttendanceByKey.values())
  } else {
    // Group manual & QR attendance logs by (sourceMode, attType, date, branch, context) for clear daily reporting
    const attSessions = new Map()
    for (const row of attRows) {
      const branchId = normStr(row.branch_id || '1')
      if (effectiveBranch !== 'all' && branchId !== effectiveBranch) continue
      const d = normStr(row.att_date).slice(0, 10)
      if (!matchesDateFilters(d, { exactDate, from: fromDate, to: toDate, monthPrefix })) continue
      const rec = parseAdmissionData(row.record_data) || {}
      const attType = normStr(row.att_type || 'student')
      const ctx = normStr(row.context_key || 'All')
      const [ctxClass, ctxSec] = ctx.includes('__') ? ctx.split('__') : [rec.className || ctx, rec.section || '']
      if (attType !== 'employee' && filterClassKey && ctxClass && normClass(ctxClass) !== filterClassKey) continue
      if (attType !== 'employee' && filterSectionKey && ctxSec && normStr(ctxSec).toLowerCase() !== filterSectionKey) continue

      const sessionKey = `manual:${attType}:${d}:${branchId}:${ctx}`
      if (!attSessions.has(sessionKey)) {
        attSessions.set(sessionKey, {
          id: `ATT-${attType}-${d}-${branchId}-${ctx}`.replace(/[^a-zA-Z0-9_-]/g, '_'),
          source: 'attendance',
          sourceLabel: 'Attendance',
          roleGroup: attType === 'employee' ? 'staff' : 'student',
          roleLabel: attType === 'employee' ? 'Teachers & Staff' : 'Students',
          category: attType === 'employee' ? 'Staff Attendance' : (attType === 'van' ? 'Transport Attendance' : attType === 'exam' ? 'Exam Attendance' : 'Student Attendance'),
          title: attType === 'employee'
            ? 'Staff & Teacher Attendance Register'
            : `${attType === 'van' ? 'Transport' : attType === 'exam' ? 'Exam' : 'Class'} Attendance${ctxClass && ctxClass !== 'All' ? ` (${ctxClass}${ctxSec ? ` - ${ctxSec}` : ''})` : ''}`,
          date: d,
          branchId,
          className: attType === 'employee' ? 'Staff' : (normStr(ctxClass) || 'All'),
          section: attType === 'employee' ? '-' : (normStr(ctxSec) || 'All'),
          present: 0,
          absent: 0,
          late: 0,
          total: 0,
        })
      }
      const bucket = attSessions.get(sessionKey)
      bucket.total += 1
      const st = normStr(rec.status || 'Present').toLowerCase()
      if (st === 'absent') bucket.absent += 1
      else if (st === 'late') { bucket.late += 1; bucket.present += 1 }
      else bucket.present += 1
    }

    for (const row of qrRows) {
      const branchId = normStr(row.branch_id || '1')
      if (effectiveBranch !== 'all' && branchId !== effectiveBranch) continue
      const d = normStr(row.att_date).slice(0, 10)
      if (!matchesDateFilters(d, { exactDate, from: fromDate, to: toDate, monthPrefix })) continue
      const rec = parseAdmissionData(row.record_data) || {}
      const qrType = normStr(row.qr_type || 'student')
      const isEmp = qrType === 'employee'
      const clsName = isEmp ? 'Staff' : normStr(rec.className || 'All')
      const secName = isEmp ? '-' : normStr(rec.section || 'All')
      if (!isEmp && filterClassKey && clsName !== 'All' && normClass(clsName) !== filterClassKey) continue
      if (!isEmp && filterSectionKey && secName !== 'All' && secName.toLowerCase() !== filterSectionKey) continue

      const sessionKey = `qr:${qrType}:${d}:${branchId}:${clsName}:${secName}`
      if (!attSessions.has(sessionKey)) {
        attSessions.set(sessionKey, {
          id: `QR-${qrType}-${d}-${branchId}-${clsName}-${secName}`.replace(/[^a-zA-Z0-9_-]/g, '_'),
          source: 'attendance',
          sourceLabel: 'Attendance',
          roleGroup: isEmp ? 'staff' : 'student',
          roleLabel: isEmp ? 'Teachers & Staff' : 'Students',
          category: isEmp ? 'QR Staff Check-In' : 'QR Student Attendance',
          title: isEmp ? 'QR Staff & Teacher Check-In' : `QR Attendance (${clsName}${secName !== 'All' ? ` - ${secName}` : ''})`,
          date: d,
          branchId,
          className: clsName,
          section: secName,
          present: 0,
          absent: 0,
          late: 0,
          total: 0,
        })
      }
      const bucket = attSessions.get(sessionKey)
      bucket.total += 1
      const st = normStr(rec.status || 'Present').toLowerCase()
      if (st === 'absent') bucket.absent += 1
      else bucket.present += 1
    }

    for (const bucket of attSessions.values()) {
      rawEntries.push({
        id: bucket.id,
        source: 'attendance',
        sourceLabel: 'Attendance',
        roleGroup: bucket.roleGroup,
        roleLabel: bucket.roleLabel,
        category: bucket.category,
        title: bucket.title,
        subtitle: `Present: ${bucket.present} • Absent: ${bucket.absent}${bucket.late ? ` • Late: ${bucket.late}` : ''} (Total ${bucket.total})`,
        date: bucket.date,
        time: 'Daily Roll',
        branchId: bucket.branchId,
        className: bucket.className,
        section: bucket.section,
        venue: 'Attendance Register',
        actorName: bucket.roleGroup === 'staff' ? 'HR / Admin' : 'Class Teacher',
        participantCount: bucket.present,
        totalCount: bucket.total,
        status: 'Completed',
      })
    }
  }

  // 3. Homework & Classwork assignments
  const hwAssignments = Array.isArray(hwMap.assignments) ? hwMap.assignments : []
  const hwSubmissions = Array.isArray(hwMap.submissions) ? hwMap.submissions : []
  for (const hw of hwAssignments) {
    if (!hw || typeof hw !== 'object') continue
    if (normStr(hw.status) === 'Draft') continue
    const branchId = normStr(hw.branchId || '1')
    if (effectiveBranch !== 'all' && branchId !== effectiveBranch) continue
    if (filterAcademicYear && filterAcademicYear !== 'All' && normStr(hw.academicYear) !== filterAcademicYear) continue
    const hwDate = normStr(hw.homeworkDate || hw.submissionDeadline).slice(0, 10)
    if (!matchesDateFilters(hwDate, { exactDate, from: fromDate, to: toDate, monthPrefix })) continue
    if (filterClassKey && normClass(hw.className) !== filterClassKey) continue
    if (filterSectionKey && hw.section && normStr(hw.section).toLowerCase() !== filterSectionKey) continue

    if (isStudentUser && currentStudent) {
      if (stuBranch && stuBranch !== 'all' && branchId !== stuBranch) continue
      if (stuClassKey && hw.className && normClass(hw.className) !== stuClassKey) continue
      if (stuSectionKey && hw.section && normStr(hw.section).toLowerCase() !== stuSectionKey) continue
    }

    const matchedSubs = hwSubmissions.filter((s) => String(s.homeworkId) === String(hw.id))
    const stuSubmitted = isStudentUser && currentStudent
      ? matchedSubs.some((s) => String(s.studentId) === currentStudent.id)
      : false

    rawEntries.push({
      id: `HW-ACT-${hw.id}`,
      source: 'homework',
      sourceLabel: 'Homework',
      roleGroup: isStudentUser ? 'student' : 'both',
      roleLabel: isStudentUser ? 'Student' : 'Students & Teachers',
      category: normStr(hw.homeworkType || 'Homework'),
      title: `${normStr(hw.subject)}: ${normStr(hw.title)}`,
      subtitle: isStudentUser
        ? `Due ${normStr(hw.submissionDeadline)} • ${stuSubmitted ? 'Submitted' : 'Pending Submission'}`
        : `Assigned by ${normStr(hw.teacherName || 'Teacher')} • ${matchedSubs.length} submission(s)`,
      date: hwDate,
      time: `Due ${normStr(hw.submissionDeadline || hwDate)}`,
      branchId,
      className: normStr(hw.className || 'Class'),
      section: normStr(hw.section || 'A'),
      venue: 'Classroom / Portal',
      actorName: normStr(hw.teacherName || 'Teacher'),
      participantCount: isStudentUser ? 1 : matchedSubs.length,
      status: isStudentUser
        ? (stuSubmitted ? 'Completed' : 'Ongoing')
        : (normStr(hw.status) === 'Completed' ? 'Completed' : 'Ongoing'),
    })
  }

  // 4. Exams & Online Tests
  const examSchedules = Array.isArray(examMap.schedules) ? examMap.schedules : []
  for (const sch of examSchedules) {
    if (!sch || typeof sch !== 'object') continue
    const branchId = normStr(sch.branchId || '1')
    if (effectiveBranch !== 'all' && branchId !== effectiveBranch) continue
    if (filterAcademicYear && filterAcademicYear !== 'All' && normStr(sch.academicYear) !== filterAcademicYear) continue
    const d = normStr(sch.examDate).slice(0, 10)
    if (!matchesDateFilters(d, { exactDate, from: fromDate, to: toDate, monthPrefix })) continue
    if (filterClassKey && sch.className && normClass(sch.className) !== filterClassKey) continue
    if (filterSectionKey && sch.section && normStr(sch.section).toLowerCase() !== filterSectionKey) continue
    if (isStudentUser && currentStudent) {
      if (stuBranch && stuBranch !== 'all' && branchId !== stuBranch) continue
      if (stuClassKey && sch.className && normClass(sch.className) !== stuClassKey) continue
    }
    rawEntries.push({
      id: `EX-SCH-${sch.id}`,
      source: 'exam',
      sourceLabel: 'Exam / Test',
      roleGroup: isStudentUser ? 'student' : 'both',
      roleLabel: isStudentUser ? 'Student' : 'Students & Staff',
      category: 'Written Exam',
      title: `${normStr(sch.subject || 'Subject')} Examination`,
      subtitle: `${normStr(sch.className || 'Class')} • Max Marks: ${sch.maxMarks ?? 100}`,
      date: d,
      time: sch.startTime ? `${sch.startTime}${sch.endTime ? ` - ${sch.endTime}` : ''}` : '',
      branchId,
      className: normStr(sch.className || 'All'),
      section: normStr(sch.section || 'All'),
      venue: normStr(sch.hallId || 'Exam Hall'),
      actorName: 'Exam Cell',
      participantCount: 1,
      status: d < new Date().toISOString().slice(0, 10) ? 'Completed' : 'Planned',
    })
  }

  const onlineExams = Array.isArray(onlineExamMap.onlineExams) ? onlineExamMap.onlineExams : []
  for (const oe of onlineExams) {
    if (!oe || typeof oe !== 'object' || normStr(oe.status) === 'Inactive') continue
    const branchId = normStr(oe.branchId || '1')
    if (effectiveBranch !== 'all' && branchId !== effectiveBranch) continue
    const d = normStr(oe.startDate).slice(0, 10)
    if (!matchesDateFilters(d, { exactDate, from: fromDate, to: toDate, monthPrefix })) continue
    if (filterClassKey && oe.className && normClass(oe.className) !== filterClassKey) continue
    if (filterSectionKey && oe.section && normStr(oe.section).toLowerCase() !== filterSectionKey) continue
    if (isStudentUser && currentStudent) {
      if (stuBranch && stuBranch !== 'all' && branchId !== stuBranch) continue
      if (stuClassKey && oe.className && normClass(oe.className) !== stuClassKey) continue
    }
    rawEntries.push({
      id: `OE-ACT-${oe.id}`,
      source: 'exam',
      sourceLabel: 'Exam / Test',
      roleGroup: isStudentUser ? 'student' : 'both',
      roleLabel: isStudentUser ? 'Student' : 'Students & Staff',
      category: 'Online Test',
      title: normStr(oe.title || 'Online Assessment'),
      subtitle: `${normStr(oe.subject || '')} • ${oe.duration || 30} mins (${oe.totalMarks || 20} marks)`,
      date: d,
      time: normStr(oe.startTime || ''),
      branchId,
      className: normStr(oe.className || 'All'),
      section: normStr(oe.section || 'All'),
      venue: 'Online Exam Portal',
      actorName: 'Academic Dept',
      participantCount: 1,
      status: normStr(oe.status) === 'Completed' ? 'Completed' : 'Planned',
    })
  }

  // Final filtering by source, roleFilter, status, search
  const filtered = rawEntries.filter((entry) => {
    if (requestedSource !== 'all' && entry.source !== requestedSource) return false
    if (!matchesRoleFilter(entry.roleGroup, requestedRole)) return false
    if (filterStatus && filterStatus !== 'All' && entry.status !== filterStatus) return false
    if (searchQuery) {
      const hay = `${entry.title} ${entry.subtitle} ${entry.category} ${entry.className} ${entry.actorName} ${entry.sourceLabel}`.toLowerCase()
      if (!hay.includes(searchQuery)) return false
    }
    return true
  })

  filtered.sort((a, b) => (b.date || '').localeCompare(a.date || ''))

  return {
    entries: filtered,
    roleScope: isStudentUser ? 'student' : (requestedRole || 'all'),
    effectiveBranch,
  }
}

export async function dailyReport(req, res) {
  const { entries, roleScope, effectiveBranch } = await buildUnifiedActivityDataset(req, req.query || {})
  const todayStr = new Date().toISOString().slice(0, 10)
  const targetDate = normStr(req.query?.date).slice(0, 10)

  const summary = {
    total: entries.length,
    completed: entries.filter((e) => e.status === 'Completed').length,
    upcoming: entries.filter((e) => e.status !== 'Completed' && e.status !== 'Cancelled').length,
    cancelled: entries.filter((e) => e.status === 'Cancelled').length,
    todayCount: entries.filter((e) => e.date === (targetDate || todayStr)).length,
    bySource: {
      daily_activity: entries.filter((e) => e.source === 'daily_activity').length,
      attendance: entries.filter((e) => e.source === 'attendance').length,
      homework: entries.filter((e) => e.source === 'homework').length,
      exam: entries.filter((e) => e.source === 'exam').length,
    },
    byRole: {
      student: entries.filter((e) => e.roleGroup === 'student' || e.roleGroup === 'both').length,
      staff: entries.filter((e) => e.roleGroup === 'staff' || e.roleGroup === 'both').length,
    },
  }

  return res.json({
    branchId: effectiveBranch,
    roleScope,
    summary,
    entries,
  })
}

export async function monthlyReport(req, res) {
  const now = new Date()
  const rawMonth = normStr(req.query?.month)
  const month = /^\d{4}-\d{2}$/.test(rawMonth)
    ? rawMonth
    : `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`
  const [yearNum, monthNum] = month.split('-').map((n) => parseInt(n, 10))
  const daysInMonth = new Date(yearNum, monthNum, 0).getDate()

  const { entries, roleScope, effectiveBranch } = await buildUnifiedActivityDataset(req, {
    ...(req.query || {}),
    month,
  })

  const byDay = Array.from({ length: daysInMonth }, (_, i) => ({
    day: i + 1,
    date: `${month}-${String(i + 1).padStart(2, '0')}`,
    total: 0,
    dailyActivity: 0,
    attendance: 0,
    homework: 0,
    exam: 0,
  }))

  const bySourceMap = new Map()
  const byCategoryMap = new Map()

  for (const entry of entries) {
    const dayInt = parseInt((entry.date || '').slice(8, 10), 10)
    if (dayInt >= 1 && dayInt <= daysInMonth) {
      const dBucket = byDay[dayInt - 1]
      dBucket.total += 1
      if (entry.source === 'daily_activity') dBucket.dailyActivity += 1
      else if (entry.source === 'attendance') dBucket.attendance += 1
      else if (entry.source === 'homework') dBucket.homework += 1
      else if (entry.source === 'exam') dBucket.exam += 1
    }

    const sKey = entry.sourceLabel || entry.source
    if (!bySourceMap.has(sKey)) {
      bySourceMap.set(sKey, { source: entry.source, label: sKey, count: 0, completed: 0, participants: 0 })
    }
    const sb = bySourceMap.get(sKey)
    sb.count += 1
    sb.participants += Number(entry.participantCount || 0)
    if (entry.status === 'Completed') sb.completed += 1

    const cKey = entry.category || 'General'
    if (!byCategoryMap.has(cKey)) {
      byCategoryMap.set(cKey, { category: cKey, sourceLabel: sKey, count: 0, completed: 0, cancelled: 0, participants: 0 })
    }
    const cb = byCategoryMap.get(cKey)
    cb.count += 1
    cb.participants += Number(entry.participantCount || 0)
    if (entry.status === 'Completed') cb.completed += 1
    if (entry.status === 'Cancelled') cb.cancelled += 1
  }

  const totalParticipants = entries.reduce((sum, e) => sum + Number(e.participantCount || 0), 0)
  const completedCount = entries.filter((e) => e.status === 'Completed').length
  const cancelledCount = entries.filter((e) => e.status === 'Cancelled').length
  const categoryBreakdown = [...byCategoryMap.values()].sort((a, b) => b.count - a.count)

  return res.json({
    month,
    branchId: effectiveBranch,
    roleScope,
    summary: {
      totalActivities: entries.length,
      completedCount,
      cancelledCount,
      totalParticipants,
      mostActiveCategory: categoryBreakdown[0]?.category || '-',
      studentActivityCount: entries.filter((e) => e.roleGroup === 'student' || e.roleGroup === 'both').length,
      staffActivityCount: entries.filter((e) => e.roleGroup === 'staff' || e.roleGroup === 'both').length,
    },
    bySource: [...bySourceMap.values()].sort((a, b) => b.count - a.count),
    byCategory: categoryBreakdown,
    byDay,
    entries,
  })
}
