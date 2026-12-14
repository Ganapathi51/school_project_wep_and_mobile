import crypto from 'node:crypto'
import { db } from '../db.js'
import { ROLES, isBranchScoped } from '../auth/roles.js'
import { checkBranchAccess } from '../middleware/auth.js'
import { parseAdmissionData } from '../utils/helpers.js'

const VALID_BRANCH = (v) => String(v || '').trim()

function formatTimeLabel(value) {
  const date = value ? new Date(value) : new Date()
  if (Number.isNaN(date.getTime())) return 'Just now'
  return date.toLocaleString('en-IN', {
    day: '2-digit',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
    hour12: true,
  })
}

export async function resolveStudentIdentifiers(executor, rawIdOrAdmission) {
  const key = String(rawIdOrAdmission || '').trim()
  if (!key) {
    return { studentId: '', admissionNo: '', branchId: '', studentName: '' }
  }
  const [rows] = await executor.execute(
    'SELECT id, admission_no, branch_id, record_data FROM students WHERE id = ? OR admission_no = ? LIMIT 1',
    [key, key],
  )
  if (!rows.length) {
    return { studentId: key, admissionNo: key, branchId: '', studentName: '' }
  }
  const row = rows[0]
  let meta = {}
  try {
    meta = parseAdmissionData(row.record_data) || {}
  } catch {
    meta = {}
  }
  const studentName = String(
    meta.name || `${meta.firstName || ''} ${meta.lastName || ''}`.trim() || '',
  ).trim()
  return {
    studentId: String(row.id || key),
    admissionNo: String(row.admission_no || row.id || key),
    branchId: String(row.branch_id || '1'),
    studentName,
  }
}

export async function createNotificationRecord(executor, opts = {}) {
  const id = String(
    opts.id || `NTF-${Date.now().toString(36)}-${crypto.randomBytes(3).toString('hex')}`,
  )
  const studentId = String(opts.studentId || '').trim()
  const admissionNo = String(opts.admissionNo || '').trim()
  const branchId = VALID_BRANCH(opts.branchId) || '1'
  const roleScope = String(opts.roleScope || 'student').trim() || 'student'
  const title = String(opts.title || 'School Notification').trim().slice(0, 200)
  const message = String(opts.message || '').trim()
  const type = String(opts.type || 'fee').trim().slice(0, 32)
  const category = String(opts.category || 'general').trim().slice(0, 64)
  const statusTag = String(opts.statusTag || '').trim().slice(0, 64)
  const payloadJson = opts.payload ? JSON.stringify(opts.payload) : null

  await executor.execute(
    `INSERT INTO notifications
      (id, student_id, admission_no, branch_id, role_scope, title, message, type, category, status_tag, payload_json, is_read)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0)`,
    [id, studentId, admissionNo, branchId, roleScope, title, message, type, category, statusTag, payloadJson],
  )

  const now = new Date()
  return {
    id,
    studentId,
    admissionNo,
    branchId,
    roleScope,
    title,
    message,
    type,
    category,
    statusTag,
    time: formatTimeLabel(now),
    isRead: false,
    createdAt: now.toISOString(),
  }
}

function serializeRow(row) {
  return {
    id: String(row.id),
    studentId: String(row.student_id || ''),
    admissionNo: String(row.admission_no || ''),
    branchId: String(row.branch_id || '1'),
    roleScope: String(row.role_scope || 'student'),
    title: String(row.title || ''),
    message: String(row.message || ''),
    type: String(row.type || 'fee'),
    category: String(row.category || 'general'),
    statusTag: String(row.status_tag || ''),
    time: formatTimeLabel(row.created_at),
    isRead: Boolean(row.is_read),
    createdAt: row.created_at ? new Date(row.created_at).toISOString() : new Date().toISOString(),
  }
}

export async function listNotifications(req, res) {
  if (req.user.role === ROLES.STUDENT) {
    const resolved = await resolveStudentIdentifiers(db, req.user.studentId || '')
    const branchId = resolved.branchId || String(req.user.branchId || '1')
    const idCandidates = [resolved.studentId, resolved.admissionNo].filter(Boolean)
    const idA = idCandidates[0] || '__none__'
    const idB = idCandidates[1] || idA
    const [rows] = await db.query(
      `SELECT id, student_id, admission_no, branch_id, role_scope, title, message, type, category, status_tag, is_read, created_at
       FROM notifications
       WHERE role_scope IN ('student', 'parent', 'all')
         AND (
           student_id IN (?, ?)
           OR admission_no IN (?, ?)
           OR (student_id = '' AND admission_no = '' AND (branch_id = 'all' OR branch_id = ?))
         )
       ORDER BY created_at DESC
       LIMIT 80`,
      [idA, idB, idA, idB, branchId],
    )
    return res.json({ notifications: rows.map(serializeRow) })
  }

  const branchParam = req.query.branchId ? String(req.query.branchId) : ''
  const isDocAdmin = req.user.role === ROLES.SUPER_ADMIN || req.user.role === ROLES.ADMIN
  const scopeClause = isDocAdmin ? '' : "AND role_scope <> 'admin'"
  let rows
  if (isBranchScoped(req.user)) {
    ;[rows] = await db.query(
      `SELECT id, student_id, admission_no, branch_id, role_scope, title, message, type, category, status_tag, is_read, created_at
       FROM notifications
       WHERE branch_id IN (?, 'all') ${scopeClause}
       ORDER BY created_at DESC
       LIMIT 100`,
      [req.user.branchId],
    )
  } else if (branchParam && branchParam !== 'all') {
    ;[rows] = await db.query(
      `SELECT id, student_id, admission_no, branch_id, role_scope, title, message, type, category, status_tag, is_read, created_at
       FROM notifications
       WHERE branch_id IN (?, 'all') ${scopeClause}
       ORDER BY created_at DESC
       LIMIT 100`,
      [branchParam],
    )
  } else {
    ;[rows] = await db.query(
      `SELECT id, student_id, admission_no, branch_id, role_scope, title, message, type, category, status_tag, is_read, created_at
       FROM notifications
       WHERE 1=1 ${scopeClause}
       ORDER BY created_at DESC
       LIMIT 100`,
    )
  }

  return res.json({ notifications: rows.map(serializeRow) })
}

function buildReminderTitle(category) {
  switch (category) {
    case 'exam_fee':
      return 'Exam Fee Payment Reminder'
    case 'book_fee':
      return 'Book Fee Payment Reminder'
    case 'exam_and_book_fee':
      return 'Exam & Book Fee Payment Reminder'
    default:
      return 'Fee Payment Reminder'
  }
}

export async function sendFeeReminders(req, res) {
  const rawList = Array.isArray(req.body?.reminders)
    ? req.body.reminders
    : (req.body && (req.body.studentId || req.body.admissionNo) ? [req.body] : [])

  if (rawList.length === 0) {
    return res.status(400).json({ message: 'At least one fee reminder item is required.' })
  }

  const sharedMessage = String(req.body?.message || '').trim()
  const sharedChannel = String(req.body?.reminderType || 'Parent App Notification').trim()
  const created = []

  for (const item of rawList) {
    const rawKey = String(item.studentId || item.admissionNo || '').trim()
    if (!rawKey) continue
    const resolved = await resolveStudentIdentifiers(db, rawKey)
    const targetBranch = String(item.branchId || resolved.branchId || req.user.branchId || '1')
    const branchCheck = checkBranchAccess(req.user, targetBranch)
    if (!branchCheck.allowed) {
      return res.status(403).json({ message: 'Branch access denied for one or more selected students.' })
    }

    const category = String(item.feeCategory || 'general_fee').trim()
    const title = String(item.title || buildReminderTitle(category)).trim()
    const studentName = String(item.studentName || resolved.studentName || resolved.admissionNo || rawKey).trim()
    const outstanding = Number(item.outstanding || 0)
    const feesGroupName = String(item.feesGroupName || '').trim()
    const dueDate = String(item.dueDate || '').trim()
    const feeLabel = category === 'exam_fee'
      ? 'Exam Fee'
      : category === 'book_fee'
        ? 'Book Fee'
        : category === 'exam_and_book_fee'
          ? 'Exam & Book Fee'
          : (feesGroupName || 'School Fee')

    const baseMsg = String(item.message || sharedMessage || '').trim()
    const detailsParts = []
    if (feesGroupName) detailsParts.push(feesGroupName)
    if (outstanding > 0) detailsParts.push(`Pending ₹${outstanding.toLocaleString('en-IN')}`)
    if (dueDate) detailsParts.push(`Due ${dueDate}`)
    const detailsSuffix = detailsParts.length ? ` (${detailsParts.join(' • ')})` : ''
    const message = baseMsg
      ? `${baseMsg}${baseMsg.includes('₹') || !detailsSuffix ? '' : detailsSuffix}`
      : `Dear Parent, pending ${feeLabel} payment for ${studentName}${detailsSuffix}. Please pay at the earliest.`

    const saved = await createNotificationRecord(db, {
      studentId: resolved.studentId || rawKey,
      admissionNo: String(item.admissionNo || resolved.admissionNo || rawKey),
      branchId: targetBranch,
      roleScope: 'student',
      title,
      message,
      type: 'fee',
      category,
      statusTag: 'Pending',
      payload: {
        feesGroupId: item.feesGroupId || '',
        feesGroupName,
        feeCategory: category,
        outstanding,
        dueDate,
        channel: String(item.reminderType || sharedChannel),
        sentBy: req.user.email || '',
      },
    })
    created.push(saved)
  }

  return res.status(201).json({
    sentCount: created.length,
    notifications: created,
  })
}

export async function markNotificationRead(req, res) {
  const id = String(req.params.id || '').trim()
  if (!id) {
    return res.status(400).json({ message: 'Notification id is required.' })
  }

  if (req.user.role === ROLES.STUDENT) {
    const resolved = await resolveStudentIdentifiers(db, req.user.studentId || '')
    const idCandidates = [resolved.studentId, resolved.admissionNo].filter(Boolean)
    const idA = idCandidates[0] || '__none__'
    const idB = idCandidates[1] || idA
    await db.query(
      `UPDATE notifications
       SET is_read = 1
       WHERE id = ?
         AND (student_id IN (?, ?) OR admission_no IN (?, ?) OR (student_id = '' AND admission_no = ''))`,
      [id, idA, idB, idA, idB],
    )
  } else if (isBranchScoped(req.user)) {
    await db.query(
      "UPDATE notifications SET is_read = 1 WHERE id = ? AND branch_id IN (?, 'all')",
      [id, req.user.branchId],
    )
  } else {
    await db.query('UPDATE notifications SET is_read = 1 WHERE id = ?', [id])
  }

  return res.json({ ok: true, id })
}

export async function clearNotifications(req, res) {
  if (req.user.role === ROLES.STUDENT) {
    const resolved = await resolveStudentIdentifiers(db, req.user.studentId || '')
    const idCandidates = [resolved.studentId, resolved.admissionNo].filter(Boolean)
    const idA = idCandidates[0] || '__none__'
    const idB = idCandidates[1] || idA
    await db.query(
      'DELETE FROM notifications WHERE student_id IN (?, ?) OR admission_no IN (?, ?)',
      [idA, idB, idA, idB],
    )
  } else if (isBranchScoped(req.user)) {
    await db.query('DELETE FROM notifications WHERE branch_id = ?', [req.user.branchId])
  } else {
    await db.query('DELETE FROM notifications')
  }

  return res.json({ ok: true })
}
