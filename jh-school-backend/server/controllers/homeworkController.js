import { db, get } from '../db.js'
import { isBranchScoped, ROLES } from '../auth/roles.js'
import {
  homeworkAcademicYears,
  homeworkBranches,
  homeworkClasses,
  homeworkSections,
  homeworkSubjectsByClass,
} from '../../seed-data/homeworkData.js'
import { buildLiveTeachersFromEmployees } from '../utils/employeeSync.js'
import { loadAcademicCatalog, parseAdmissionData } from '../utils/helpers.js'
import { dispatchHomeworkAssignedNotifications } from './notificationsController.js'

const HOMEWORK_DEFAULTS = {
  assignments: [],
  submissions: [],
}

async function loadHomeworkCollections() {
  const [rows] = await db.query('SELECT collection_key, record_data FROM homework_collections')
  const stored = Object.fromEntries(rows.map((r) => [r.collection_key, parseAdmissionData(r.record_data)]))
  return {
    assignments: Array.isArray(stored.assignments) ? stored.assignments : HOMEWORK_DEFAULTS.assignments,
    submissions: Array.isArray(stored.submissions) ? stored.submissions : HOMEWORK_DEFAULTS.submissions,
  }
}

async function saveHomeworkCollections(assignments, submissions) {
  const connection = await db.getConnection()
  try {
    await connection.beginTransaction()
    if (Array.isArray(assignments)) {
      await connection.execute(
        'INSERT INTO homework_collections (collection_key, record_data) VALUES (?, ?) ON DUPLICATE KEY UPDATE record_data = VALUES(record_data)',
        ['assignments', JSON.stringify(assignments)],
      )
    }
    if (Array.isArray(submissions)) {
      await connection.execute(
        'INSERT INTO homework_collections (collection_key, record_data) VALUES (?, ?) ON DUPLICATE KEY UPDATE record_data = VALUES(record_data)',
        ['submissions', JSON.stringify(submissions)],
      )
    }
    await connection.commit()
  } catch (error) {
    await connection.rollback()
    throw error
  } finally {
    connection.release()
  }
}

export async function bootstrap(req, res) {
  const { assignments, submissions } = await loadHomeworkCollections()
  const catalog = await loadAcademicCatalog()

  let filteredAssignments = assignments
  let filteredSubmissions = submissions

  if (req.user?.role === ROLES.STUDENT) {
    const studentId = req.user.studentId
    let studentClass = null
    if (studentId) {
      const stuRow = await get('SELECT branch_id, record_data FROM students WHERE id = ?', [studentId])
      if (stuRow) {
        const parsed = parseAdmissionData(stuRow.record_data)
        studentClass = parsed?.class || parsed?.className || null
      }
    }
    filteredAssignments = assignments.filter((a) => {
      if (String(a.status || 'Published') === 'Draft') return false
      if (req.user.branchId && req.user.branchId !== 'all' && String(a.branchId || '1') !== req.user.branchId) {
        return false
      }
      if (studentClass && a.className && String(a.className) !== String(studentClass)) {
        return false
      }
      return true
    })
    filteredSubmissions = studentId
      ? submissions.filter((s) => String(s.studentId) === String(studentId))
      : []
  } else if (isBranchScoped(req.user)) {
    filteredAssignments = assignments.filter(
      (a) => String(a.branchId || '1') === req.user.branchId,
    )
    const allowedIds = new Set(filteredAssignments.map((a) => String(a.id)))
    filteredSubmissions = submissions.filter((s) => allowedIds.has(String(s.homeworkId)))
  }

  const [teachers, teacherDirectory] = await Promise.all([
    buildLiveTeachersFromEmployees(db, {
      branchId: req.user?.branchId,
      branchScoped: isBranchScoped(req.user),
      includeInactive: false,
    }),
    buildLiveTeachersFromEmployees(db, {
      branchId: req.user?.branchId,
      branchScoped: isBranchScoped(req.user),
      includeInactive: true,
    }),
  ])

  const teacherById = new Map()
  for (const t of teacherDirectory) {
    teacherById.set(String(t.id), t)
    if (t.employeeId) teacherById.set(String(t.employeeId), t)
  }

  const syncedAssignments = filteredAssignments.map((assignment) => {
    const matchedTeacher = assignment?.teacherId ? teacherById.get(String(assignment.teacherId)) : null
    return matchedTeacher ? { ...assignment, teacherName: matchedTeacher.name } : assignment
  })

  return res.json({
    assignments: syncedAssignments,
    submissions: filteredSubmissions,
    branches: catalog.branches.length > 0 ? catalog.branches : homeworkBranches,
    classes: catalog.classes.length > 0 ? catalog.classes : homeworkClasses,
    sections: catalog.sections.length > 0 ? catalog.sections : homeworkSections,
    academicYears: homeworkAcademicYears,
    subjectsByClass: homeworkSubjectsByClass,
    teachers,
    teacherDirectory,
    students: req.user?.role === ROLES.STUDENT ? [] : catalog.students,
  })
}

export async function saveState(req, res) {
  const body = req.body || {}
  const hasAssignments = Array.isArray(body.assignments)
  const hasSubmissions = Array.isArray(body.submissions)
  if (!hasAssignments && !hasSubmissions) {
    return res.status(400).json({ message: 'At least one homework collection is required.' })
  }
  const previous = hasAssignments ? await loadHomeworkCollections() : { assignments: [] }
  const prevStatusById = new Map(
    previous.assignments.map((a) => [String(a.id), String(a.status || 'Published')]),
  )

  await saveHomeworkCollections(
    hasAssignments ? body.assignments : null,
    hasSubmissions ? body.submissions : null,
  )

  let notificationsSent = 0
  if (hasAssignments && body.notifyStudents !== false) {
    for (const hw of body.assignments) {
      const nextStatus = String(hw?.status || 'Published')
      if (nextStatus === 'Draft') continue
      const prevStatus = prevStatusById.get(String(hw?.id))
      if (!prevStatus || prevStatus === 'Draft') {
        const result = await dispatchHomeworkAssignedNotifications(db, hw, {
          user: req.user,
          soundPreset: body.notificationSound,
        })
        notificationsSent += result.total
      }
    }
  }

  return res.json({ ok: true, notificationsSent })
}

export async function createAssignment(req, res) {
  const body = req.body || {}
  const title = typeof body.title === 'string' ? body.title.trim() : ''
  const className = typeof body.className === 'string' ? body.className.trim() : ''
  const subject = typeof body.subject === 'string' ? body.subject.trim() : ''
  if (!title || !className || !subject) {
    return res.status(400).json({ message: 'Title, class name, and subject are required.' })
  }
  const branchId = isBranchScoped(req.user)
    ? req.user.branchId
    : String(body.branchId && body.branchId !== 'all' ? body.branchId : '1')

  const { assignments, submissions } = await loadHomeworkCollections()
  const rawTeacherId = String(body.teacherId || req.user?.employeeId || '').trim()
  let resolvedTeacherName = String(body.teacherName || req.user?.displayName || 'Teacher')
  if (rawTeacherId) {
    const empRow = await get(
      'SELECT record_data FROM employees WHERE id = ? OR employee_id = ? LIMIT 1',
      [rawTeacherId, rawTeacherId],
    )
    if (empRow) {
      const emp = parseAdmissionData(empRow.record_data)
      if (emp?.name) resolvedTeacherName = String(emp.name)
    }
  }
  const newAssignment = {
    id: typeof body.id === 'string' && body.id.trim() ? body.id.trim() : `HW-${Date.now()}`,
    title,
    branchId,
    academicYear: String(body.academicYear || '2026-2027'),
    className,
    section: String(body.section || 'A'),
    subject,
    teacherId: rawTeacherId,
    teacherName: resolvedTeacherName,
    homeworkDate: String(body.homeworkDate || new Date().toISOString().slice(0, 10)),
    submissionDeadline: String(body.submissionDeadline || new Date().toISOString().slice(0, 10)),
    description: String(body.description || '').trim(),
    homeworkType: String(body.homeworkType || 'Assignment'),
    attachment: body.attachment || null,
    maxMarks: Number(body.maxMarks || 20),
    allowFileSubmission: body.allowFileSubmission !== false,
    allowTextSubmission: Boolean(body.allowTextSubmission),
    status: String(body.status || 'Published'),
  }

  const nextAssignments = [newAssignment, ...assignments]
  await saveHomeworkCollections(nextAssignments, submissions)
  const notificationsSent = await dispatchHomeworkAssignedNotifications(db, newAssignment, {
    user: req.user,
    soundPreset: body.notificationSound,
    customSoundName: body.customSoundName,
    sendNotification: body.notifyStudents !== false,
  })
  return res.status(201).json({
    assignment: newAssignment,
    notificationsSent: notificationsSent.total,
    studentNotificationsSent: notificationsSent.studentCount,
  })
}

export async function updateAssignment(req, res) {
  const id = String(req.params.id || '')
  const body = req.body || {}
  const { assignments, submissions } = await loadHomeworkCollections()
  const index = assignments.findIndex((a) => String(a.id) === id)
  if (index === -1) {
    return res.status(404).json({ message: 'Homework assignment not found.' })
  }
  if (isBranchScoped(req.user) && String(assignments[index].branchId || '1') !== req.user.branchId) {
    return res.status(403).json({ message: 'You cannot modify homework from another campus.' })
  }
  const previousStatus = String(assignments[index].status || 'Published')
  const updated = { ...assignments[index], ...body, id }
  const nextAssignments = [...assignments]
  nextAssignments[index] = updated
  await saveHomeworkCollections(nextAssignments, submissions)

  let notificationsSent = { total: 0, studentCount: 0 }
  const nextStatus = String(updated.status || 'Published')
  if (
    body.notifyStudents !== false &&
    nextStatus !== 'Draft' &&
    (previousStatus === 'Draft' || body.resendNotification === true)
  ) {
    notificationsSent = await dispatchHomeworkAssignedNotifications(db, updated, {
      user: req.user,
      soundPreset: body.notificationSound,
      customSoundName: body.customSoundName,
    })
  }

  return res.json({
    assignment: updated,
    notificationsSent: notificationsSent.total,
    studentNotificationsSent: notificationsSent.studentCount,
  })
}

export async function removeAssignment(req, res) {
  const id = String(req.params.id || '')
  const { assignments, submissions } = await loadHomeworkCollections()
  const target = assignments.find((a) => String(a.id) === id)
  if (!target) {
    return res.status(404).json({ message: 'Homework assignment not found.' })
  }
  if (isBranchScoped(req.user) && String(target.branchId || '1') !== req.user.branchId) {
    return res.status(403).json({ message: 'You cannot delete homework from another campus.' })
  }
  const nextAssignments = assignments.filter((a) => String(a.id) !== id)
  const nextSubmissions = submissions.filter((s) => String(s.homeworkId) !== id)
  await saveHomeworkCollections(nextAssignments, nextSubmissions)
  return res.status(204).end()
}

export async function submitHomework(req, res) {
  const homeworkId = String(req.params.id || '')
  const body = req.body || {}
  const studentId = req.user?.role === ROLES.STUDENT ? req.user.studentId : body.studentId
  if (!studentId) {
    return res.status(400).json({ message: 'Student ID is required to submit homework.' })
  }
  const { assignments, submissions } = await loadHomeworkCollections()
  const hw = assignments.find((a) => String(a.id) === homeworkId)
  if (!hw) {
    return res.status(404).json({ message: 'Homework assignment not found.' })
  }
  const nowDate = new Date().toISOString().slice(0, 10)
  const existingIdx = submissions.findIndex(
    (s) => String(s.homeworkId) === homeworkId && String(s.studentId) === String(studentId),
  )
  const record = {
    id: existingIdx !== -1 ? submissions[existingIdx].id : `SUB-${homeworkId}-${studentId}`,
    homeworkId,
    studentId: String(studentId),
    studentName: String(body.studentName || req.user?.displayName || 'Student'),
    status: 'Submitted',
    submittedDate: nowDate,
    fileName: body.fileName ? String(body.fileName) : null,
    remarks: body.remarks ? String(body.remarks) : '',
  }
  const nextSubmissions = [...submissions]
  if (existingIdx !== -1) {
    nextSubmissions[existingIdx] = { ...nextSubmissions[existingIdx], ...record }
  } else {
    nextSubmissions.unshift(record)
  }
  await saveHomeworkCollections(assignments, nextSubmissions)
  return res.json({ submission: record })
}
