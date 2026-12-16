import crypto from 'node:crypto'
import { db, get } from '../db.js'
import { isBranchScoped, ROLES } from '../auth/roles.js'
import { loadAcademicCatalog, parseAdmissionData, validBranchId } from '../utils/helpers.js'
import { createNotificationRecord, resolveStudentIdentifiers } from './notificationsController.js'

export const SEVERITY_DEFAULT_DEDUCTION = {
  Low: 1,
  Medium: 2,
  High: 5,
}

const VALID_SEVERITIES = new Set(['Low', 'Medium', 'High'])
const VALID_CATEGORIES = new Set([
  'Behaviour',
  'Discipline',
  'Attendance / Tardiness',
  'Academic Integrity',
  'Property / Safety',
  'Uniform / Conduct',
  'Other',
])

function isFaName(name) {
  return /\bfa\b|fa[-_\s]?\d|formative|internal/i.test(String(name || ''))
}

function serializeIncident(row) {
  return {
    id: String(row.id),
    branchId: String(row.branch_id || '1'),
    studentId: String(row.student_id),
    studentName: String(row.student_name || ''),
    admissionNo: String(row.admission_no || ''),
    className: String(row.class_name || ''),
    section: String(row.section || ''),
    title: String(row.title || ''),
    category: String(row.category || 'Behaviour'),
    severity: String(row.severity || 'Low'),
    incidentDate: String(row.incident_date || ''),
    description: String(row.description || ''),
    actionTaken: String(row.action_taken || ''),
    faDeductionMarks: Number(row.fa_deduction_marks ?? 1),
    targetExamId: String(row.target_exam_id || ''),
    targetExamName: String(row.target_exam_name || ''),
    targetSubject: String(row.target_subject || ''),
    appliedMarkId: String(row.applied_mark_id || ''),
    marksBefore: row.marks_before != null ? Number(row.marks_before) : null,
    marksAfter: row.marks_after != null ? Number(row.marks_after) : null,
    appliedReduction: Number(row.applied_reduction ?? 0),
    status: String(row.status || 'Pending'),
    reportedByUserId: row.reported_by_user_id != null ? Number(row.reported_by_user_id) : null,
    reportedByName: String(row.reported_by_name || ''),
    reportedByRole: String(row.reported_by_role || ''),
    reviewedByUserId: row.reviewed_by_user_id != null ? Number(row.reviewed_by_user_id) : null,
    reviewedByName: String(row.reviewed_by_name || ''),
    reviewRemarks: String(row.review_remarks || ''),
    reviewedAt: row.reviewed_at ? new Date(row.reviewed_at).toISOString() : null,
    createdAt: row.created_at ? new Date(row.created_at).toISOString() : null,
  }
}

async function loadExamCollections(executor = db) {
  const [rows] = await executor.query(
    "SELECT collection_key, record_data FROM exam_collections WHERE collection_key IN ('examSetups', 'examTerms')",
  )
  const stored = Object.fromEntries(rows.map((r) => [r.collection_key, parseAdmissionData(r.record_data)]))
  const examTerms = Array.isArray(stored.examTerms) ? stored.examTerms : []
  const examSetups = Array.isArray(stored.examSetups) ? stored.examSetups : []
  const termMap = new Map(examTerms.map((t) => [String(t.id), t]))
  const taggedSetups = examSetups.map((ex) => {
    const term = termMap.get(String(ex.examTermId || ''))
    const faTagged =
      ex.examCategory === 'FA' ||
      isFaName(ex.examName) ||
      isFaName(ex.name) ||
      isFaName(term?.name)
    return {
      id: String(ex.id),
      branchId: String(ex.branchId || '1'),
      academicYear: String(ex.academicYear || '2026-2027'),
      examName: String(ex.examName || ex.name || ex.id),
      termName: String(term?.name || ''),
      className: String(ex.className || ''),
      section: String(ex.section || ''),
      isFaExam: Boolean(faTagged),
      subjects: Array.isArray(ex.subjects) ? ex.subjects : [],
      startDate: String(ex.startDate || ''),
    }
  })
  return { examTerms, examSetups, taggedSetups }
}

async function resolveAndDeductFaMark(connection, incident, deduction, requestedExamId, requestedSubject) {
  const { examSetups, taggedSetups } = await loadExamCollections(connection)
  const studentIds = [...new Set([incident.student_id, incident.admission_no].filter(Boolean))]
  const placeholders = studentIds.map(() => '?').join(', ')

  const [existingMarkRows] = await connection.execute(
    `SELECT * FROM exam_marks WHERE student_id IN (${placeholders}) ORDER BY exam_date DESC, created_at DESC FOR UPDATE`,
    studentIds,
  )

  const setupById = new Map(taggedSetups.map((s) => [s.id, s]))
  const chosenExamId = String(requestedExamId || incident.target_exam_id || '').trim()
  const chosenSubject = String(requestedSubject || incident.target_subject || '').trim()
  const cleanSubj = chosenSubject.toLowerCase()

  let matchedMark = null
  if (chosenExamId) {
    matchedMark = existingMarkRows.find(
      (m) =>
        String(m.exam_id) === chosenExamId &&
        (!cleanSubj || String(m.subject_name || '').trim().toLowerCase() === cleanSubj),
    )
  } else {
    matchedMark = existingMarkRows.find((m) => {
      const setup = setupById.get(String(m.exam_id))
      return setup?.isFaExam && (!cleanSubj || String(m.subject_name || '').trim().toLowerCase() === cleanSubj)
    })
  }

  const noteTag = `[Behaviour Incident ${incident.id}: -${deduction} FA]`

  if (matchedMark) {
    const setup = setupById.get(String(matchedMark.exam_id))
    const marksBefore = Number(matchedMark.obtained_marks ?? 0)
    const marksAfter = Math.max(0, Number((marksBefore - deduction).toFixed(2)))
    const appliedReduction = Number((marksBefore - marksAfter).toFixed(2))
    const prevRemarks = String(matchedMark.remarks || '').trim()
    const nextRemarks = prevRemarks ? `${prevRemarks}; ${noteTag}` : noteTag

    await connection.execute(
      'UPDATE exam_marks SET obtained_marks = ?, remarks = ? WHERE id = ?',
      [marksAfter, nextRemarks.slice(0, 500), matchedMark.id],
    )

    return {
      appliedMarkId: String(matchedMark.id),
      targetExamId: String(matchedMark.exam_id),
      targetExamName: String(setup?.examName || matchedMark.exam_id),
      targetSubject: String(matchedMark.subject_name || chosenSubject || 'Formative Assessment'),
      marksBefore,
      marksAfter,
      appliedReduction,
    }
  }

  // No existing exam_marks row for this student & FA exam: locate an FA setup or create a default FA assessment record
  let targetSetup =
    (chosenExamId ? setupById.get(chosenExamId) : null) ||
    taggedSetups.find(
      (s) =>
        s.isFaExam &&
        s.branchId === String(incident.branch_id) &&
        (!s.className || s.className.toLowerCase() === String(incident.class_name || '').toLowerCase()),
    ) ||
    taggedSetups.find((s) => s.isFaExam && s.branchId === String(incident.branch_id)) ||
    taggedSetups.find((s) => s.isFaExam)

  if (!targetSetup) {
    const fallbackExamId = `EX-FA-${String(incident.branch_id || '1')}`
    const fallbackSetup = {
      id: fallbackExamId,
      branchId: String(incident.branch_id || '1'),
      academicYear: '2026-2027',
      examTermId: '',
      examCategory: 'FA',
      examName: 'FA-1 Formative Assessment',
      className: String(incident.class_name || ''),
      section: '',
      startDate: String(incident.incident_date || new Date().toISOString().slice(0, 10)),
      endDate: String(incident.incident_date || new Date().toISOString().slice(0, 10)),
      description: 'Formative Assessment (FA) internal marks including behaviour & discipline weighting',
      status: 'Active',
      subjects: [
        { subject: 'Formative Assessment', maxMarks: 20, passMarks: 7, duration: 'Term', examType: 'FA' },
      ],
    }
    const updatedSetups = [...examSetups, fallbackSetup]
    await connection.execute(
      "INSERT INTO exam_collections (collection_key, record_data) VALUES ('examSetups', ?) ON DUPLICATE KEY UPDATE record_data = VALUES(record_data)",
      [JSON.stringify(updatedSetups)],
    )
    targetSetup = {
      ...fallbackSetup,
      isFaExam: true,
    }
  }

  const matchingSubjCfg =
    (cleanSubj
      ? (targetSetup.subjects || []).find((s) => String(s?.subject || '').trim().toLowerCase() === cleanSubj)
      : null) || (targetSetup.subjects || [])[0]
  const resolvedSubject = chosenSubject || String(matchingSubjCfg?.subject || 'Formative Assessment')
  const baselineMax = Number(matchingSubjCfg?.maxMarks ?? 20)
  const marksBefore = Number.isFinite(baselineMax) && baselineMax > 0 ? baselineMax : 20
  const marksAfter = Math.max(0, Number((marksBefore - deduction).toFixed(2)))
  const appliedReduction = Number((marksBefore - marksAfter).toFixed(2))

  const newMarkId = `mk_${crypto.randomBytes(8).toString('hex')}`
  const examDate = String(incident.incident_date || targetSetup.startDate || new Date().toISOString().slice(0, 10))
  await connection.execute(
    'INSERT INTO exam_marks (id, exam_id, exam_date, subject_key, subject_name, student_id, obtained_marks, remarks, branch_id, class_name, section) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
    [
      newMarkId,
      targetSetup.id,
      examDate,
      resolvedSubject.toLowerCase().slice(0, 80),
      resolvedSubject.slice(0, 120),
      String(incident.student_id),
      marksAfter,
      noteTag.slice(0, 500),
      String(incident.branch_id || '1'),
      String(incident.class_name || ''),
      String(incident.section || ''),
    ],
  )

  return {
    appliedMarkId: newMarkId,
    targetExamId: targetSetup.id,
    targetExamName: targetSetup.examName,
    targetSubject: resolvedSubject,
    marksBefore,
    marksAfter,
    appliedReduction,
  }
}

export async function bootstrap(req, res) {
  const user = req.user
  const requestedBranch = String(req.query.branch || 'all').trim() || 'all'
  if (requestedBranch !== 'all' && !validBranchId(requestedBranch)) {
    return res.status(400).json({ message: 'Invalid branch ID.' })
  }

  const branchScoped = isBranchScoped(user)
  if (branchScoped && requestedBranch !== 'all' && requestedBranch !== String(user.branchId)) {
    return res.status(403).json({ message: 'You do not have permission to view another campus.' })
  }
  const effectiveBranch = branchScoped ? String(user.branchId) : requestedBranch

  let sql = 'SELECT * FROM student_incidents'
  const params = []
  const where = []

  if (user.role === ROLES.STUDENT) {
    where.push('(student_id = ? OR admission_no = ?)')
    params.push(String(user.studentId || ''), String(user.studentId || ''))
  } else if (effectiveBranch !== 'all') {
    where.push('branch_id = ?')
    params.push(effectiveBranch)
  }

  if (where.length) sql += ` WHERE ${where.join(' AND ')}`
  sql += ' ORDER BY created_at DESC'

  const [[incRows], { taggedSetups }, catalog] = await Promise.all([
    db.execute(sql, params),
    loadExamCollections(db),
    loadAcademicCatalog(),
  ])

  const incidents = incRows.map(serializeIncident)
  const students = user.role === ROLES.STUDENT
    ? []
    : (catalog.students || []).filter((s) => effectiveBranch === 'all' || String(s.branchId) === effectiveBranch)

  const faExams = taggedSetups.filter((ex) => {
    if (effectiveBranch !== 'all' && ex.branchId !== effectiveBranch) return false
    return true
  })

  const pending = incidents.filter((i) => i.status === 'Pending').length
  const approved = incidents.filter((i) => i.status === 'Approved').length
  const rejected = incidents.filter((i) => i.status === 'Rejected').length
  const totalFaMarksReduced = incidents
    .filter((i) => i.status === 'Approved')
    .reduce((sum, i) => sum + Number(i.appliedReduction || i.faDeductionMarks || 0), 0)

  return res.json({
    incidents,
    students,
    branches: branchScoped
      ? (catalog.branches || []).filter((b) => String(b.id) === String(user.branchId))
      : catalog.branches || [],
    faExams,
    severityDefaults: SEVERITY_DEFAULT_DEDUCTION,
    categories: [...VALID_CATEGORIES],
    summary: {
      total: incidents.length,
      pending,
      approved,
      rejected,
      totalFaMarksReduced: Number(totalFaMarksReduced.toFixed(2)),
    },
    permissions: {
      canCreate: user.role !== ROLES.STUDENT,
      canApprove: user.role === ROLES.SUPER_ADMIN || user.role === ROLES.ADMIN,
    },
  })
}

export async function createIncident(req, res) {
  const user = req.user
  const body = req.body || {}
  const studentKey = String(body.studentId || '').trim()
  const title = String(body.title || '').trim()
  const category = VALID_CATEGORIES.has(String(body.category || '').trim())
    ? String(body.category).trim()
    : 'Behaviour'
  const severity = VALID_SEVERITIES.has(String(body.severity || '').trim())
    ? String(body.severity).trim()
    : 'Low'
  const incidentDate = /^\d{4}-\d{2}-\d{2}$/.test(String(body.incidentDate || '').trim())
    ? String(body.incidentDate).trim()
    : new Date().toISOString().slice(0, 10)
  const description = String(body.description || '').trim()
  const actionTaken = String(body.actionTaken || '').trim()
  const targetExamId = String(body.targetExamId || '').trim()
  const targetSubject = String(body.targetSubject || '').trim()

  const rawDeduction = body.faDeductionMarks
  const defaultDeduction = SEVERITY_DEFAULT_DEDUCTION[severity] ?? 1
  const faDeductionMarks = rawDeduction === undefined || rawDeduction === null || rawDeduction === ''
    ? defaultDeduction
    : Number(rawDeduction)

  if (!studentKey || !title) {
    return res.status(400).json({ message: 'Student and incident title are required.' })
  }
  if (!Number.isFinite(faDeductionMarks) || faDeductionMarks < 0 || faDeductionMarks > 100) {
    return res.status(400).json({ message: 'FA deduction marks must be between 0 and 100.' })
  }

  const stuRow = await get(
    'SELECT id, admission_no, branch_id, record_data FROM students WHERE id = ? OR admission_no = ? LIMIT 1',
    [studentKey, studentKey],
  )
  if (!stuRow) {
    return res.status(404).json({ message: 'Selected student was not found.' })
  }
  if (isBranchScoped(user) && String(stuRow.branch_id) !== String(user.branchId)) {
    return res.status(403).json({ message: 'You cannot report an incident for a student in another campus.' })
  }

  const parsedStu = parseAdmissionData(stuRow.record_data) || {}
  const studentName = String(
    parsedStu.name || `${parsedStu.firstName || ''} ${parsedStu.lastName || ''}`.trim() || stuRow.admission_no,
  )

  const id = `INC-${Date.now()}-${crypto.randomBytes(3).toString('hex')}`
  // Staff-created reports always start Pending until approved by Admin
  await db.execute(
    `INSERT INTO student_incidents (
       id, branch_id, student_id, student_name, admission_no, class_name, section,
       title, category, severity, incident_date, description, action_taken,
       fa_deduction_marks, target_exam_id, target_subject, status,
       reported_by_user_id, reported_by_name, reported_by_role
     ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'Pending', ?, ?, ?)`,
    [
      id,
      String(stuRow.branch_id || '1'),
      String(stuRow.id),
      studentName.slice(0, 200),
      String(stuRow.admission_no || ''),
      String(parsedStu.class || parsedStu.classApplied || ''),
      String(parsedStu.section || ''),
      title.slice(0, 200),
      category,
      severity,
      incidentDate,
      description,
      actionTaken,
      faDeductionMarks,
      targetExamId,
      targetSubject,
      user.id || null,
      String(user.displayName || user.email || 'Staff').slice(0, 160),
      String(user.role || 'teacher'),
    ],
  )

  const created = await get('SELECT * FROM student_incidents WHERE id = ? LIMIT 1', [id])
  return res.status(201).json({ incident: serializeIncident(created) })
}

export async function reviewIncident(req, res) {
  const user = req.user
  const incidentId = String(req.params.id || '').trim()
  const body = req.body || {}
  const action = String(body.action || '').trim().toLowerCase()
  const reviewRemarks = String(body.reviewRemarks || '').trim()

  if (action !== 'approve' && action !== 'reject') {
    return res.status(400).json({ message: 'Review action must be approve or reject.' })
  }

  const connection = await db.getConnection()
  let updatedRow = null
  let markUpdate = null

  try {
    await connection.beginTransaction()
    const [rows] = await connection.execute(
      'SELECT * FROM student_incidents WHERE id = ? LIMIT 1 FOR UPDATE',
      [incidentId],
    )
    if (!rows.length) {
      await connection.rollback()
      return res.status(404).json({ message: 'Incident report not found.' })
    }
    const existing = rows[0]

    if (isBranchScoped(user) && String(existing.branch_id) !== String(user.branchId)) {
      await connection.rollback()
      return res.status(403).json({ message: 'You cannot review incident reports from another campus.' })
    }

    if (existing.status !== 'Pending') {
      await connection.rollback()
      return res.status(409).json({
        message: `Incident report was already ${existing.status}. Duplicate review is not allowed.`,
      })
    }

    if (action === 'reject') {
      await connection.execute(
        `UPDATE student_incidents
         SET status = 'Rejected', reviewed_by_user_id = ?, reviewed_by_name = ?, review_remarks = ?, reviewed_at = NOW()
         WHERE id = ?`,
        [
          user.id || null,
          String(user.displayName || user.email || 'Admin').slice(0, 160),
          reviewRemarks,
          incidentId,
        ],
      )
      await connection.commit()
    } else {
      const overrideDeduction =
        body.faDeductionMarks !== undefined && body.faDeductionMarks !== null && body.faDeductionMarks !== ''
          ? Number(body.faDeductionMarks)
          : Number(existing.fa_deduction_marks ?? SEVERITY_DEFAULT_DEDUCTION[existing.severity] ?? 1)

      if (!Number.isFinite(overrideDeduction) || overrideDeduction < 0 || overrideDeduction > 100) {
        await connection.rollback()
        return res.status(400).json({ message: 'FA deduction marks must be between 0 and 100.' })
      }

      markUpdate = await resolveAndDeductFaMark(
        connection,
        existing,
        overrideDeduction,
        body.targetExamId,
        body.targetSubject,
      )

      await connection.execute(
        `UPDATE student_incidents
         SET status = 'Approved',
             fa_deduction_marks = ?,
             target_exam_id = ?,
             target_exam_name = ?,
             target_subject = ?,
             applied_mark_id = ?,
             marks_before = ?,
             marks_after = ?,
             applied_reduction = ?,
             reviewed_by_user_id = ?,
             reviewed_by_name = ?,
             review_remarks = ?,
             reviewed_at = NOW()
         WHERE id = ?`,
        [
          overrideDeduction,
          markUpdate.targetExamId,
          markUpdate.targetExamName,
          markUpdate.targetSubject,
          markUpdate.appliedMarkId,
          markUpdate.marksBefore,
          markUpdate.marksAfter,
          markUpdate.appliedReduction,
          user.id || null,
          String(user.displayName || user.email || 'Admin').slice(0, 160),
          reviewRemarks,
          incidentId,
        ],
      )
      await connection.commit()
    }

    updatedRow = await get('SELECT * FROM student_incidents WHERE id = ? LIMIT 1', [incidentId])
  } catch (error) {
    await connection.rollback()
    throw error
  } finally {
    connection.release()
  }

  if (action === 'approve' && updatedRow) {
    try {
      const identifiers = await resolveStudentIdentifiers(updatedRow.student_id)
      const stu = identifiers[0]
      if (stu) {
        await createNotificationRecord({
          branchId: String(updatedRow.branch_id || '1'),
          targetRole: 'student',
          targetUserId: stu.id,
          targetStudentId: stu.id,
          targetAdmissionNo: stu.admissionNo,
          category: 'incident',
          priority: updatedRow.severity === 'High' ? 'high' : 'normal',
          title: `Behaviour / Incident Approved: ${updatedRow.title}`,
          message: `Incident (${updatedRow.severity}) approved by Admin. Formative Assessment (FA) marks adjusted from ${markUpdate.marksBefore} to ${markUpdate.marksAfter} (-${markUpdate.appliedReduction}) in ${markUpdate.targetExamName}.`,
          metadata: {
            incidentId: updatedRow.id,
            appliedReduction: markUpdate.appliedReduction,
            marksBefore: markUpdate.marksBefore,
            marksAfter: markUpdate.marksAfter,
            targetExamId: markUpdate.targetExamId,
          },
          createdBy: String(user.displayName || user.email || 'Admin'),
        })
      }
    } catch {
      // Notification failure must not roll back approved incident & FA deduction
    }
  }

  return res.json({
    incident: serializeIncident(updatedRow),
    markUpdate,
  })
}

export async function removeIncident(req, res) {
  const user = req.user
  const id = String(req.params.id || '').trim()
  const existing = await get('SELECT * FROM student_incidents WHERE id = ? LIMIT 1', [id])
  if (!existing) return res.status(404).json({ message: 'Incident report not found.' })

  if (isBranchScoped(user) && String(existing.branch_id) !== String(user.branchId)) {
    return res.status(403).json({ message: 'You cannot delete reports from another campus.' })
  }

  const isAdmin = user.role === ROLES.SUPER_ADMIN || user.role === ROLES.ADMIN
  const isOwnerPending = existing.status === 'Pending' && Number(existing.reported_by_user_id) === Number(user.id)
  if (!isAdmin && !isOwnerPending) {
    return res.status(403).json({ message: 'Only Admin or the reporting staff (while Pending) can delete this report.' })
  }
  if (existing.status === 'Approved') {
    return res.status(409).json({ message: 'Approved incident reports with applied FA mark deductions cannot be deleted.' })
  }

  await db.execute('DELETE FROM student_incidents WHERE id = ?', [id])
  return res.status(204).end()
}
