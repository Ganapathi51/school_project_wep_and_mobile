import crypto from 'node:crypto'
import { db } from '../db.js'
import { ROLES, isBranchScoped } from '../auth/roles.js'
import { checkBranchAccess } from '../middleware/auth.js'
import { parseAdmissionData } from '../utils/helpers.js'

const VALID_BRANCH = (v) => String(v || '').trim()

const VALID_SOUND_PRESETS = new Set([
  'warm_chime',
  'school_bell',
  'crystal_ping',
  'soft_ding',
  'ascending_notes',
  'custom',
  'silent',
])

const DEFAULT_SOUND_SETTINGS = {
  homeworkNotificationsEnabled: true,
  soundPreset: 'warm_chime',
  customSoundName: '',
  customSoundMime: '',
  customSoundData: '',
}

function normalizeClassKey(value) {
  const raw = String(value || '').trim().toLowerCase()
  if (!raw) return ''
  const romanMap = {
    i: '1',
    ii: '2',
    iii: '3',
    iv: '4',
    v: '5',
    vi: '6',
    vii: '7',
    viii: '8',
    ix: '9',
    x: '10',
    xi: '11',
    xii: '12',
  }
  const match = raw.match(/^(?:standard|std|class|grade)\s*[-:]?\s*([ivx]+|\d+)$/i)
  if (match) {
    const token = match[1].toLowerCase()
    return `grade-${romanMap[token] || token}`
  }
  if (/^\d+$/.test(raw)) return `grade-${raw}`
  return raw.replace(/\s+/g, ' ')
}

function serializeSoundPreferenceRow(row) {
  if (!row) return { ...DEFAULT_SOUND_SETTINGS }
  const preset = VALID_SOUND_PRESETS.has(String(row.sound_preset || ''))
    ? String(row.sound_preset)
    : 'warm_chime'
  return {
    homeworkNotificationsEnabled: row.homework_notifications_enabled === undefined
      ? true
      : Boolean(row.homework_notifications_enabled),
    soundPreset: preset,
    customSoundName: String(row.custom_sound_name || ''),
    customSoundMime: String(row.custom_sound_mime || ''),
    customSoundData: String(row.custom_sound_data || ''),
  }
}

export function resolveUserSoundPrefKey(user) {
  if (!user) return 'global:default'
  const idPart = String(user.id || user.email || '').trim()
  return idPart ? `user:${idPart}` : 'global:default'
}

export async function resolveSoundSettings(executor, user) {
  const userKey = resolveUserSoundPrefKey(user)
  const [rows] = await executor.query(
    `SELECT pref_key, homework_notifications_enabled, sound_preset, custom_sound_name, custom_sound_mime, custom_sound_data
     FROM notification_sound_preferences
     WHERE pref_key IN (?, 'global:default')`,
    [userKey],
  )
  const byKey = Object.fromEntries(rows.map((r) => [r.pref_key, r]))
  const picked = byKey[userKey] || byKey['global:default'] || null
  return serializeSoundPreferenceRow(picked)
}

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
  let payload = null
  if (row.payload_json) {
    try {
      payload = typeof row.payload_json === 'string'
        ? JSON.parse(row.payload_json)
        : row.payload_json
    } catch {
      payload = null
    }
  }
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
    payload,
    soundPreset: payload?.soundPreset ? String(payload.soundPreset) : '',
    customSoundName: payload?.customSoundName ? String(payload.customSoundName) : '',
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
      `SELECT id, student_id, admission_no, branch_id, role_scope, title, message, type, category, status_tag, payload_json, is_read, created_at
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
      `SELECT id, student_id, admission_no, branch_id, role_scope, title, message, type, category, status_tag, payload_json, is_read, created_at
       FROM notifications
       WHERE branch_id IN (?, 'all') ${scopeClause}
       ORDER BY created_at DESC
       LIMIT 100`,
      [req.user.branchId],
    )
  } else if (branchParam && branchParam !== 'all') {
    ;[rows] = await db.query(
      `SELECT id, student_id, admission_no, branch_id, role_scope, title, message, type, category, status_tag, payload_json, is_read, created_at
       FROM notifications
       WHERE branch_id IN (?, 'all') ${scopeClause}
       ORDER BY created_at DESC
       LIMIT 100`,
      [branchParam],
    )
  } else {
    ;[rows] = await db.query(
      `SELECT id, student_id, admission_no, branch_id, role_scope, title, message, type, category, status_tag, payload_json, is_read, created_at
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

export async function getSoundSettings(req, res) {
  const settings = await resolveSoundSettings(db, req.user)
  return res.json({ settings })
}

export async function updateSoundSettings(req, res) {
  const body = req.body || {}
  const existing = await resolveSoundSettings(db, req.user)

  const enabled = body.homeworkNotificationsEnabled === undefined
    ? existing.homeworkNotificationsEnabled
    : Boolean(body.homeworkNotificationsEnabled)

  const customSoundData = body.customSoundData === undefined
    ? existing.customSoundData
    : String(body.customSoundData || '').trim()

  if (customSoundData) {
    if (customSoundData.length > 2_000_000) {
      return res.status(400).json({ message: 'Custom audio file is too large (max ~1.4 MB).' })
    }
    if (!/^data:(?:audio\/[a-zA-Z0-9.+-]+|application\/ogg);base64,[A-Za-z0-9+/=]+$/i.test(customSoundData)) {
      return res.status(400).json({ message: 'Custom sound must be a valid base64 audio data URL.' })
    }
  }

  let requestedPreset = body.soundPreset === undefined
    ? existing.soundPreset
    : String(body.soundPreset || '').trim()

  if (!VALID_SOUND_PRESETS.has(requestedPreset)) {
    return res.status(400).json({ message: 'Invalid notification sound preset.' })
  }

  const customSoundName = body.customSoundName === undefined
    ? existing.customSoundName
    : String(body.customSoundName || '').trim().slice(0, 255)
  const customSoundMime = body.customSoundMime === undefined
    ? existing.customSoundMime
    : String(body.customSoundMime || '').trim().slice(0, 120)

  if (requestedPreset === 'custom' && !customSoundData && !customSoundName) {
    requestedPreset = 'warm_chime'
  }

  const userKey = resolveUserSoundPrefKey(req.user)
  const userId = String(req.user?.id || req.user?.email || '').slice(0, 80)
  const role = String(req.user?.role || 'student').slice(0, 32)
  const branchId = VALID_BRANCH(req.user?.branchId) || '1'

  await db.execute(
    `INSERT INTO notification_sound_preferences
      (pref_key, user_id, role, branch_id, homework_notifications_enabled, sound_preset, custom_sound_name, custom_sound_mime, custom_sound_data)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
     ON DUPLICATE KEY UPDATE
       user_id = VALUES(user_id),
       role = VALUES(role),
       branch_id = VALUES(branch_id),
       homework_notifications_enabled = VALUES(homework_notifications_enabled),
       sound_preset = VALUES(sound_preset),
       custom_sound_name = VALUES(custom_sound_name),
       custom_sound_mime = VALUES(custom_sound_mime),
       custom_sound_data = VALUES(custom_sound_data)`,
    [
      userKey,
      userId,
      role,
      branchId,
      enabled ? 1 : 0,
      requestedPreset,
      customSoundName,
      customSoundMime,
      customSoundData || null,
    ],
  )

  const canSetGlobalDefault = [ROLES.SUPER_ADMIN, ROLES.ADMIN, ROLES.TEACHER].includes(req.user?.role)
  if (body.applyAsDefault === true && canSetGlobalDefault) {
    await db.execute(
      `INSERT INTO notification_sound_preferences
        (pref_key, user_id, role, branch_id, homework_notifications_enabled, sound_preset, custom_sound_name, custom_sound_mime, custom_sound_data)
       VALUES ('global:default', ?, ?, 'all', ?, ?, ?, ?, ?)
       ON DUPLICATE KEY UPDATE
         user_id = VALUES(user_id),
         role = VALUES(role),
         homework_notifications_enabled = VALUES(homework_notifications_enabled),
         sound_preset = VALUES(sound_preset),
         custom_sound_name = VALUES(custom_sound_name),
         custom_sound_mime = VALUES(custom_sound_mime),
         custom_sound_data = VALUES(custom_sound_data)`,
      [
        userId,
        role,
        enabled ? 1 : 0,
        requestedPreset,
        customSoundName,
        customSoundMime,
        customSoundData || null,
      ],
    )
  }

  return res.json({
    settings: {
      homeworkNotificationsEnabled: enabled,
      soundPreset: requestedPreset,
      customSoundName,
      customSoundMime,
      customSoundData,
    },
  })
}

export async function dispatchHomeworkAssignedNotifications(executor, assignment, options = {}) {
  if (!assignment || String(assignment.status || 'Published') === 'Draft' || options.sendNotification === false) {
    return { studentCount: 0, staffCount: 0, total: 0 }
  }

  const branchId = VALID_BRANCH(assignment.branchId) || '1'
  const targetClassRaw = String(assignment.className || '').trim()
  const targetClassKey = normalizeClassKey(targetClassRaw)
  const targetSection = String(assignment.section || '').trim().toLowerCase()
  const subject = String(assignment.subject || 'General').trim()
  const title = String(assignment.title || 'New Homework').trim()
  const dueDate = String(assignment.submissionDeadline || assignment.homeworkDate || '').trim()
  const teacherName = String(assignment.teacherName || 'Teacher').trim()
  const sectionSuffix = assignment.section ? ` (${assignment.section})` : ''

  const resolvedSound = options.user
    ? await resolveSoundSettings(executor, options.user)
    : { ...DEFAULT_SOUND_SETTINGS }
  const requestedPreset = options.soundPreset && VALID_SOUND_PRESETS.has(String(options.soundPreset))
    ? String(options.soundPreset)
    : resolvedSound.soundPreset
  const customSoundName = options.customSoundName !== undefined
    ? String(options.customSoundName || '')
    : resolvedSound.customSoundName

  const notifTitle = `New Homework: ${subject}`
  const notifMessage = `${title} for ${targetClassRaw}${sectionSuffix} has been assigned by ${teacherName}${dueDate ? `. Due: ${dueDate}.` : '.'}`
  const payload = {
    homeworkId: String(assignment.id || ''),
    title,
    subject,
    className: targetClassRaw,
    section: String(assignment.section || ''),
    dueDate,
    teacherName,
    soundPreset: requestedPreset,
    customSoundName,
  }

  const [studentRows] = await executor.query(
    'SELECT id, admission_no, branch_id, record_data FROM students WHERE branch_id = ?',
    [branchId],
  )

  const seenStudentKeys = new Set()
  const matchedStudents = []

  for (const row of studentRows) {
    let meta = {}
    try {
      meta = parseAdmissionData(row.record_data) || {}
    } catch {
      meta = {}
    }
    const status = String(meta.status || 'Active').trim()
    const accountStatus = String(meta.accountStatus || 'Active').trim()
    if (meta.trashed || status === 'Inactive' || status === 'Deactivated' || accountStatus === 'Deactivated') {
      continue
    }

    const stuClassRaw = String(meta.class || meta.className || '').trim()
    if (!stuClassRaw || normalizeClassKey(stuClassRaw) !== targetClassKey) {
      continue
    }

    const stuSection = String(meta.section || '').trim().toLowerCase()
    if (targetSection && stuSection && stuSection !== targetSection) {
      continue
    }

    const sid = String(row.id || '').trim()
    if (!sid || seenStudentKeys.has(sid)) continue
    seenStudentKeys.add(sid)
    matchedStudents.push({
      studentId: sid,
      admissionNo: String(row.admission_no || meta.admissionNo || sid).trim(),
      branchId: String(row.branch_id || branchId),
    })
  }

  let studentCount = 0
  for (const stu of matchedStudents) {
    await createNotificationRecord(executor, {
      studentId: stu.studentId,
      admissionNo: stu.admissionNo,
      branchId: stu.branchId,
      roleScope: 'student',
      title: notifTitle,
      message: notifMessage,
      type: 'homework',
      category: 'homework_assigned',
      statusTag: 'New Homework',
      payload,
    })
    studentCount++
  }

  await createNotificationRecord(executor, {
    studentId: '',
    admissionNo: '',
    branchId,
    roleScope: 'staff',
    title: notifTitle,
    message: `${notifMessage} (${studentCount} student${studentCount === 1 ? '' : 's'} notified)`,
    type: 'homework',
    category: 'homework_assigned',
    statusTag: 'Assigned',
    payload: {
      ...payload,
      notifiedStudentCount: studentCount,
    },
  })

  return {
    studentCount,
    staffCount: 1,
    total: studentCount + 1,
  }
}
