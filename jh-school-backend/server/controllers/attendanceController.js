import crypto from 'node:crypto'
import { db } from '../db.js'
import { isBranchScoped, ROLES } from '../auth/roles.js'
import {
  initialDepartments,
  initialDesignations,
  initialEmployees,
} from '../../seed-data/employeeData.js'
import {
  initialExamHalls,
  initialExamSetups,
  initialExamTerms,
} from '../../seed-data/examData.js'
import {
  initialRoutes,
  initialStoppages,
  initialStudentAllocations,
  initialVehicles,
} from '../../seed-data/transportData.js'
import { defaultQrSettings } from '../../seed-data/qrAttendanceData.js'
import { loadAcademicCatalog, parseAdmissionData, validBranchId } from '../utils/helpers.js'
import {
  buildAttendanceWindowsSummary,
  canBypassAttendanceWindow,
  evaluateAttendanceEntryWindow,
} from '../utils/attendanceWindow.js'
import { enrichTransportRecords, evaluateStudentTransportAccess, loadTransportFeeControlSnapshot } from '../utils/transportAccess.js'

async function loadQrSettings() {
  const [[row]] = await db.query("SELECT settings_data FROM qr_attendance_settings WHERE id = 'default' LIMIT 1")
  const stored = row ? parseAdmissionData(row.settings_data) : null
  if (!stored || typeof stored !== 'object') return defaultQrSettings
  return {
    qr: { ...defaultQrSettings.qr, ...(stored.qr || {}) },
    attendance: { ...defaultQrSettings.attendance, ...(stored.attendance || {}) },
    school: { ...defaultQrSettings.school, ...(stored.school || {}) },
    transport: { ...defaultQrSettings.transport, ...(stored.transport || {}) },
    employee: { ...defaultQrSettings.employee, ...(stored.employee || {}) },
  }
}

export async function attendanceBootstrap(_req, res) {
  const catalog = await loadAcademicCatalog()

  const [empRows] = await db.query('SELECT record_data FROM employees')
  const employees = empRows.map((row) => parseAdmissionData(row.record_data))

  const [deptRows] = await db.query('SELECT record_data FROM employee_departments')
  const departments = deptRows.length > 0
    ? deptRows.map((row) => parseAdmissionData(row.record_data))
    : initialDepartments

  const [desigRows] = await db.query('SELECT record_data FROM employee_designations')
  const designations = desigRows.length > 0
    ? desigRows.map((row) => parseAdmissionData(row.record_data))
    : initialDesignations

  const [examRows] = await db.query("SELECT collection_key, record_data FROM exam_collections WHERE collection_key IN ('examTerms', 'examSetups', 'examHalls')")
  const examMap = Object.fromEntries(examRows.map((r) => [r.collection_key, parseAdmissionData(r.record_data)]))

  const [trRows] = await db.query("SELECT collection_key, record_data FROM transport_collections WHERE collection_key IN ('routes', 'vehicles', 'stoppages', 'studentAllocations')")
  const trMap = Object.fromEntries(trRows.map((r) => [r.collection_key, parseAdmissionData(r.record_data)]))
  const trSnapshot = await loadTransportFeeControlSnapshot(db)
  const rawTrAllocs = Array.isArray(trMap.studentAllocations) ? trMap.studentAllocations : []
  const settings = await loadQrSettings()

  return res.json({
    branches: catalog.branches,
    classes: catalog.classes,
    sections: catalog.sections,
    subjects: catalog.subjects,
    students: enrichTransportRecords(catalog.students, trSnapshot, 'id'),
    employees,
    departments,
    designations,
    examTerms: Array.isArray(examMap.examTerms) ? examMap.examTerms : [],
    examSetups: Array.isArray(examMap.examSetups) ? examMap.examSetups : [],
    examHalls: Array.isArray(examMap.examHalls) ? examMap.examHalls : [],
    routes: Array.isArray(trMap.routes) ? trMap.routes : [],
    vehicles: Array.isArray(trMap.vehicles) ? trMap.vehicles : [],
    stoppages: Array.isArray(trMap.stoppages) ? trMap.stoppages : [],
    studentAllocations: enrichTransportRecords(rawTrAllocs, trSnapshot, 'studentId'),
    settings,
    entryWindows: buildAttendanceWindowsSummary({ settings }),
  })
}

export async function getAttendanceRecords(req, res) {
  const type = String(req.query.type || '')
  const date = String(req.query.date || '')
  const contextKey = req.query.contextKey ? String(req.query.contextKey) : null
  if (!['student', 'employee', 'exam', 'vanbus'].includes(type) || !date) {
    return res.status(400).json({ message: 'Attendance type and date are required.' })
  }
  if (req.user?.role === ROLES.STUDENT && type === 'employee') {
    return res.status(403).json({ message: 'Students cannot access employee attendance records.' })
  }
  const [rows] = contextKey
    ? await db.execute(
      'SELECT record_data FROM attendance_records WHERE att_type = ? AND att_date = ? AND context_key = ?',
      [type, date, contextKey],
    )
    : await db.execute(
      'SELECT record_data FROM attendance_records WHERE att_type = ? AND att_date = ?',
      [type, date],
    )
  let records = rows.map((row) => parseAdmissionData(row.record_data))
  if (req.user?.role === ROLES.STUDENT) {
    records = records.filter((r) => String(r?.personId || r?.key || r?.id) === String(req.user.studentId))
  }
  return res.json({ records })
}

export async function mySummary(req, res) {
  const studentId = req.user?.role === ROLES.STUDENT
    ? String(req.user.studentId || '')
    : String(req.query.studentId || '')
  if (!studentId) {
    return res.json({
      studentId: null,
      totalWorkingDays: 0,
      daysPresent: 0,
      daysAbsent: 0,
      leaveDays: 0,
      percentage: 0,
      absencePercentage: 0,
      records: [],
    })
  }

  const [attRows] = await db.query(
    "SELECT att_date, record_data FROM attendance_records WHERE att_type = 'student' ORDER BY att_date DESC",
  )
  const [qrRows] = await db.query(
    "SELECT att_date, person_id, record_data FROM qr_attendance_records WHERE qr_type IN ('school', 'student') ORDER BY att_date DESC",
  )

  const byDate = new Map()
  for (const row of attRows) {
    const rec = parseAdmissionData(row.record_data)
    const idMatch = String(rec?.personId || rec?.key || rec?.id || '') === studentId
    if (!idMatch) continue
    byDate.set(String(row.att_date), {
      date: String(row.att_date),
      status: String(rec?.status || 'Present'),
      remark: String(rec?.remark || rec?.remarks || 'Morning Roll Call'),
    })
  }
  for (const row of qrRows) {
    if (String(row.person_id || '') !== studentId) continue
    const rec = parseAdmissionData(row.record_data)
    if (!byDate.has(String(row.att_date))) {
      byDate.set(String(row.att_date), {
        date: String(row.att_date),
        status: String(rec?.status || 'Present'),
        remark: 'QR Scan Attendance',
      })
    }
  }

  const records = [...byDate.values()].sort((a, b) => b.date.localeCompare(a.date))
  let daysPresent = 0
  let daysAbsent = 0
  let leaveDays = 0
  for (const r of records) {
    const st = r.status.toLowerCase()
    if (st === 'present' || st === 'late' || st === 'half day') {
      daysPresent += 1
    } else if (st === 'leave') {
      leaveDays += 1
    } else {
      daysAbsent += 1
    }
  }
  const totalWorkingDays = records.length
  const percentage = totalWorkingDays > 0
    ? Number(((daysPresent / totalWorkingDays) * 100).toFixed(1))
    : 0
  const absencePercentage = totalWorkingDays > 0
    ? Number(((daysAbsent / totalWorkingDays) * 100).toFixed(1))
    : 0

  return res.json({
    studentId,
    totalWorkingDays,
    daysPresent,
    daysAbsent,
    leaveDays,
    percentage,
    absencePercentage,
    records,
  })
}

export async function teacherSummary(req, res) {
  const employeeId = req.user?.role === ROLES.TEACHER
    ? String(req.user.employeeId || '')
    : String(req.query.employeeId || req.user?.employeeId || '')
  const branchScope = req.user?.branchId && req.user.branchId !== 'all'
    ? String(req.user.branchId)
    : (req.query.branch && req.query.branch !== 'all' ? String(req.query.branch) : 'all')

  const [empAttRows, empQrRows, stuAttRows, stuQrRows] = await Promise.all([
    db.query("SELECT att_date, record_data FROM attendance_records WHERE att_type = 'employee' ORDER BY att_date DESC"),
    db.query("SELECT att_date, person_id, record_data FROM qr_attendance_records WHERE qr_type = 'employee' ORDER BY att_date DESC"),
    branchScope !== 'all'
      ? db.query("SELECT att_date, record_data FROM attendance_records WHERE att_type = 'student' AND branch_id = ? ORDER BY att_date DESC LIMIT 500", [branchScope])
      : db.query("SELECT att_date, record_data FROM attendance_records WHERE att_type = 'student' ORDER BY att_date DESC LIMIT 500"),
    branchScope !== 'all'
      ? db.query("SELECT att_date, person_id, record_data FROM qr_attendance_records WHERE qr_type IN ('school', 'student') AND branch_id = ? ORDER BY att_date DESC LIMIT 500", [branchScope])
      : db.query("SELECT att_date, person_id, record_data FROM qr_attendance_records WHERE qr_type IN ('school', 'student') ORDER BY att_date DESC LIMIT 500"),
  ])

  const staffByDate = new Map()
  if (employeeId) {
    for (const row of empAttRows[0]) {
      const rec = parseAdmissionData(row.record_data)
      if (String(rec?.personId || rec?.key || rec?.id || rec?.employeeId || '') !== employeeId) continue
      staffByDate.set(String(row.att_date), String(rec?.status || 'Present'))
    }
    for (const row of empQrRows[0]) {
      if (String(row.person_id || '') !== employeeId) continue
      const rec = parseAdmissionData(row.record_data)
      if (!staffByDate.has(String(row.att_date))) {
        staffByDate.set(String(row.att_date), String(rec?.status || 'Present'))
      }
    }
  }

  let staffPresentDays = 0
  let staffAbsentDays = 0
  let staffLeaveDays = 0
  for (const statusRaw of staffByDate.values()) {
    const st = String(statusRaw).toLowerCase()
    if (st === 'present' || st === 'late' || st === 'half day') staffPresentDays += 1
    else if (st === 'leave') staffLeaveDays += 1
    else staffAbsentDays += 1
  }
  const staffTotalDays = staffByDate.size
  const staffAttendancePercentage = staffTotalDays > 0
    ? Number(((staffPresentDays / staffTotalDays) * 100).toFixed(1))
    : 0
  const staffAbsencePercentage = staffTotalDays > 0
    ? Number(((staffAbsentDays / staffTotalDays) * 100).toFixed(1))
    : 0

  let classTotalRecords = 0
  let classPresentCount = 0
  let classAbsentCount = 0
  const seenClassEntries = new Set()
  const countClassEntry = (key, statusRaw) => {
    if (seenClassEntries.has(key)) return
    seenClassEntries.add(key)
    classTotalRecords += 1
    const st = String(statusRaw || 'Present').toLowerCase()
    if (st === 'present' || st === 'late' || st === 'half day') classPresentCount += 1
    else if (st === 'absent') classAbsentCount += 1
  }
  for (const row of stuAttRows[0]) {
    const rec = parseAdmissionData(row.record_data)
    const pid = String(rec?.personId || rec?.key || rec?.id || Math.random())
    countClassEntry(`${row.att_date}:${pid}`, rec?.status)
  }
  for (const row of stuQrRows[0]) {
    const rec = parseAdmissionData(row.record_data)
    countClassEntry(`${row.att_date}:${row.person_id}`, rec?.status)
  }

  const classAttendancePercentage = classTotalRecords > 0
    ? Number(((classPresentCount / classTotalRecords) * 100).toFixed(1))
    : 0
  const classAbsencePercentage = classTotalRecords > 0
    ? Number(((classAbsentCount / classTotalRecords) * 100).toFixed(1))
    : 0

  return res.json({
    employeeId: employeeId || null,
    staffTotalDays,
    staffPresentDays,
    staffAbsentDays,
    staffLeaveDays,
    staffAttendancePercentage,
    staffAbsencePercentage,
    classTotalRecords,
    classPresentCount,
    classAbsentCount,
    classAttendancePercentage,
    classAbsencePercentage,
  })
}

async function findBlockedVanBusPickups(rows, { isQr = false, defaultAttendanceType = 'Pickup' } = {}) {
  const trSnapshot = await loadTransportFeeControlSnapshot(db)
  const blockedNames = []
  for (const row of rows) {
    if (isQr) {
      const rowAttType = String(row?.attendanceType || defaultAttendanceType || 'Pickup')
      if (rowAttType === 'Drop' || String(row?.status || '') !== 'Boarded') continue
    } else if (row?.pickupAttendance !== 'Boarded') {
      continue
    }
    const personKey = String(row?.personId ?? row?.key ?? row?.admissionNo ?? row?.id ?? '').trim()
    if (!personKey || personKey === 'undefined' || personKey === 'null') continue
    const access = trSnapshot.buildSummaryForKey(personKey)
    if (!access.canUseTransport) {
      blockedNames.push(`${row?.name || access.studentName || row?.admissionNo || personKey} (${access.accessStatus})`)
    }
  }
  return blockedNames
}

async function applyAttendanceRowsToDb(
  connection,
  { sourceKind, attType, attDate, branchId, contextKey, rows, attendanceType, reviewedBy = '' },
) {
  const cleanDate = String(attDate).slice(0, 24)
  if (sourceKind === 'qr') {
    for (const row of rows) {
      const rawKey = row?.personId ?? row?.key ?? row?.id ?? ''
      const personKey = String(rawKey).trim()
      if (!personKey || personKey === 'undefined' || personKey === 'null') continue
      const rowAttType = String(row?.attendanceType || attendanceType || 'Pickup')
      const recordId =
        attType === 'vanbus'
          ? `${attType}:${cleanDate}:${rowAttType}:${personKey}`.slice(0, 158)
          : `${attType}:${cleanDate}:${personKey}`.slice(0, 158)
      const branch = validBranchId(row?.branchId || branchId) ? String(row?.branchId || branchId) : 'all'
      const normalized = {
        ...row,
        personId: personKey,
        date: cleanDate,
        verifiedBy: row?.verifiedBy || reviewedBy || 'Admin',
        ...(reviewedBy ? { approvedByPrincipal: reviewedBy, approvedAt: new Date().toISOString() } : {}),
      }
      await connection.execute(
        'INSERT INTO qr_attendance_records (id, qr_type, att_date, branch_id, person_id, record_data) VALUES (?, ?, ?, ?, ?, ?) ON DUPLICATE KEY UPDATE branch_id = VALUES(branch_id), record_data = VALUES(record_data)',
        [recordId, attType, cleanDate, branch, personKey.slice(0, 120), JSON.stringify(normalized)],
      )
    }
    return rows.length
  }

  const branch = validBranchId(branchId) ? String(branchId) : 'all'
  const ctx = String(contextKey || 'default').slice(0, 140)
  for (const row of rows) {
    if (!row?.key) continue
    const recordId = `${attType}:${cleanDate}:${attType === 'exam' ? ctx : 'day'}:${String(row.key)}`.slice(0, 158)
    const normalized = reviewedBy
      ? { ...row, approvedByPrincipal: reviewedBy, approvedAt: new Date().toISOString() }
      : row
    await connection.execute(
      'INSERT INTO attendance_records (id, att_type, att_date, branch_id, context_key, record_data) VALUES (?, ?, ?, ?, ?, ?) ON DUPLICATE KEY UPDATE branch_id = VALUES(branch_id), context_key = VALUES(context_key), record_data = VALUES(record_data)',
      [recordId, attType, cleanDate, branch, ctx, JSON.stringify(normalized)],
    )
  }
  return rows.length
}

async function createPendingApprovalRequest({
  sourceKind,
  attType,
  attDate,
  branchId,
  contextKey,
  rows,
  user,
  windowEval,
  attendanceType = null,
}) {
  const id = `APR-${Date.now().toString(36)}-${crypto.randomBytes(3).toString('hex')}`
  const requestedBy = String(user?.displayName || user?.name || user?.email || 'Teacher')
  const requestedByRole = String(user?.role || ROLES.TEACHER)
  const branch = validBranchId(branchId) ? String(branchId) : String(user?.branchId || '1')
  const ctx = String(contextKey || 'default').slice(0, 140)
  const cleanDate = String(attDate).slice(0, 24)
  const payloadData = {
    rows,
    ...(attendanceType ? { attendanceType } : {}),
    window: windowEval,
  }
  await db.execute(
    'INSERT INTO attendance_approval_requests (id, source_kind, att_type, att_date, branch_id, context_key, status, requested_by, requested_by_role, request_reason, payload_data) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
    [
      id,
      sourceKind,
      attType,
      cleanDate,
      branch,
      ctx,
      'Pending',
      requestedBy.slice(0, 160),
      requestedByRole.slice(0, 32),
      String(windowEval.reason || 'Submitted after entry window').slice(0, 500),
      JSON.stringify(payloadData),
    ],
  )
  return {
    requestId: id,
    requiresApproval: true,
    pendingApproval: true,
    status: 'Pending Approval',
    saved: 0,
    window: windowEval,
    message: `${windowEval.reason} Request #${id} queued for Principal approval.`,
  }
}

export async function saveAttendanceRecords(req, res) {
  const { type, date, branchId, contextKey, rows } = req.body || {}
  if (!['student', 'employee', 'exam', 'vanbus'].includes(type) || !date || !Array.isArray(rows) || rows.length === 0) {
    return res.status(400).json({ message: 'Valid attendance type, date, and rows are required.' })
  }
  const branch = validBranchId(branchId) ? String(branchId) : 'all'
  const ctx = String(contextKey || 'default').slice(0, 140)
  if (type === 'vanbus') {
    const blockedNames = await findBlockedVanBusPickups(rows, { isQr: false })
    if (blockedNames.length > 0) {
      return res.status(403).json({
        message: `Bus pickup blocked for students with pending fees unless manually enabled by Admin: ${blockedNames.slice(0, 3).join(', ')}${blockedNames.length > 3 ? ` (+${blockedNames.length - 3} more)` : ''}.`,
        blockedStudents: blockedNames,
      })
    }
  }

  const settings = await loadQrSettings()
  const windowEval = evaluateAttendanceEntryWindow({ type, date, settings })
  if (!canBypassAttendanceWindow(req.user) && windowEval.requiresApproval) {
    const pendingPayload = await createPendingApprovalRequest({
      sourceKind: 'attendance',
      attType: type,
      attDate: date,
      branchId: branch,
      contextKey: ctx,
      rows,
      user: req.user,
      windowEval,
    })
    return res.status(202).json(pendingPayload)
  }

  const connection = await db.getConnection()
  try {
    await connection.beginTransaction()
    await applyAttendanceRowsToDb(connection, {
      sourceKind: 'attendance',
      attType: type,
      attDate: date,
      branchId: branch,
      contextKey: ctx,
      rows,
    })
    await connection.commit()
  } catch (error) {
    await connection.rollback()
    throw error
  } finally {
    connection.release()
  }
  return res.json({ saved: rows.length, requiresApproval: false, window: windowEval })
}

async function resolvePersonForAttendance({
  type,
  personId,
  identifier,
  qrCode,
  barcode,
  vanBarcode,
  rollNo,
  branchId,
  className,
  section,
} = {}) {
  const rawPersonId = personId == null ? '' : String(personId).trim()
  const rawQr = qrCode == null ? '' : String(qrCode).trim()
  const rawBarcode = (barcode ?? vanBarcode) == null ? '' : String(barcode ?? vanBarcode).trim()
  const rawRoll = rollNo == null ? '' : String(rollNo).trim()
  const rawIdentifier = identifier == null ? '' : String(identifier).trim()

  if (type === 'employee') {
    const [empRows] = await db.query('SELECT id, employee_id, branch_id, record_data FROM employees')
    const emps = empRows.map((row) => {
      const e = parseAdmissionData(row.record_data) || {}
      const empId = String(e.employeeId || row.employee_id || row.id || '')
      return {
        id: String(row.id || e.id || empId),
        employeeId: empId,
        qrCode: `EMP-${empId}`,
        name: String(e.name || ''),
        branchId: String(row.branch_id || e.branchId || '1'),
        role: String(e.role || ''),
        status: String(e.status || 'Active'),
      }
    }).filter((e) => e.status !== 'Deactivated')

    const key = (rawPersonId || rawQr || rawIdentifier).toLowerCase()
    const stripped = key.replace(/^emp-/, '')
    const match = emps.find(
      (e) =>
        e.id.toLowerCase() === key ||
        e.employeeId.toLowerCase() === key ||
        e.employeeId.toLowerCase() === stripped ||
        e.qrCode.toLowerCase() === key,
    )
    if (!match) {
      return { errorStatus: 404, errorMessage: 'No active employee found matching that ID or QR code.' }
    }
    return { person: match, resolvedVia: rawQr || /^emp-/i.test(key) ? 'QR Code' : 'Employee ID' }
  }

  const [studentRows] = await db.query('SELECT id, admission_no, branch_id, record_data FROM students ORDER BY created_at DESC')
  const students = studentRows.map((row) => {
    const s = parseAdmissionData(row.record_data) || {}
    const id = String(row.id || s.id || '')
    const admissionNo = String(row.admission_no || s.admissionNo || id)
    const cleanRoll = String(s.rollNo || s.rollNumber || '').trim()
    return {
      id,
      admissionNo,
      rollNo: cleanRoll,
      qrCode: `STU-${admissionNo || id}`,
      vanBarcode: `VAN-${admissionNo || id}`,
      name: String(s.name || `${s.firstName || ''} ${s.lastName || ''}`.trim() || ''),
      branchId: String(row.branch_id || s.branchId || '1'),
      className: String(s.class || s.classApplied || s.className || '').trim(),
      section: String(s.section || '').trim(),
      status: String(s.status || 'Active'),
      trashed: Boolean(s.trashed),
    }
  }).filter((s) => !s.trashed && s.status !== 'Deactivated')

  const normRoll = (val) => {
    const s = String(val || '').trim().toLowerCase()
    if (!s) return ''
    return /^\d+$/.test(s) ? String(Number(s)) : s
  }

  // 1. Direct personId / qrCode / barcode / STU- or VAN-admission match across all students
  const directKey = (
    rawPersonId ||
    rawBarcode ||
    rawQr ||
    (rawIdentifier && /^(?:stu|van|bc)-/i.test(rawIdentifier) ? rawIdentifier : '')
  ).toLowerCase()
  if (directKey) {
    const stripped = directKey.replace(/^(?:stu|van|bc)-/, '')
    const directMatch = students.find(
      (s) =>
        s.id.toLowerCase() === directKey ||
        s.admissionNo.toLowerCase() === directKey ||
        s.admissionNo.toLowerCase() === stripped ||
        s.qrCode.toLowerCase() === directKey ||
        s.vanBarcode.toLowerCase() === directKey,
    )
    if (directMatch) {
      return {
        person: directMatch,
        resolvedVia:
          rawBarcode || /^(?:van|bc)-/i.test(directKey)
            ? 'Barcode'
            : rawQr || /^stu-/i.test(directKey)
              ? 'QR Code'
              : 'Admission No',
      }
    }
  }

  // 2. Scope-aware matching for Roll Number or flexible Identifier
  const scopedPool = students.filter((s) => {
    if (branchId && String(branchId) !== 'all' && String(branchId) !== 'All' && s.branchId !== String(branchId)) return false
    if (className && String(className) !== 'all' && String(className) !== 'All' && s.className !== String(className)) return false
    if (section && String(section) !== 'all' && String(section) !== 'All' && s.section !== String(section)) return false
    return true
  })

  const lookup = (rawRoll || rawIdentifier || rawPersonId).trim()
  const lookupLower = lookup.toLowerCase()
  const lookupNormRoll = normRoll(lookup)

  // Check exact admission/QR in scopedPool first, then Roll No match
  if (rawRoll) {
    const rollMatches = scopedPool.filter((s) => s.rollNo && (s.rollNo.toLowerCase() === lookupLower || normRoll(s.rollNo) === lookupNormRoll))
    if (rollMatches.length === 1) {
      return { person: rollMatches[0], resolvedVia: 'Roll Number' }
    }
    if (rollMatches.length > 1) {
      return {
        errorStatus: 409,
        errorMessage: `Multiple students have Roll Number "${lookup}". Select Class and Section or scan QR code.`,
      }
    }
    return { errorStatus: 404, errorMessage: `No student found with Roll Number "${lookup}" in selected scope.` }
  }

  const idMatch = scopedPool.find(
    (s) =>
      s.id.toLowerCase() === lookupLower ||
      s.admissionNo.toLowerCase() === lookupLower ||
      s.qrCode.toLowerCase() === lookupLower ||
      s.qrCode.toLowerCase() === `stu-${lookupLower}`,
  )
  if (idMatch) {
    return {
      person: idMatch,
      resolvedVia: /^stu-/i.test(lookup) ? 'QR Code' : 'Admission No',
    }
  }

  const rollMatches = scopedPool.filter((s) => s.rollNo && (s.rollNo.toLowerCase() === lookupLower || normRoll(s.rollNo) === lookupNormRoll))
  if (rollMatches.length === 1) {
    return { person: rollMatches[0], resolvedVia: 'Roll Number' }
  }
  if (rollMatches.length > 1) {
    return {
      errorStatus: 409,
      errorMessage: `Multiple students have Roll Number "${lookup}". Select Class and Section or scan QR code.`,
    }
  }

  // Fallback exact name match if unique
  const nameMatches = scopedPool.filter((s) => s.name.toLowerCase() === lookupLower)
  if (nameMatches.length === 1) {
    return { person: nameMatches[0], resolvedVia: 'Name' }
  }

  return {
    errorStatus: 404,
    errorMessage: `No student found matching QR code or Roll Number "${lookup}".`,
  }
}

export async function markByIdentifier(req, res) {
  const user = req.user
  const {
    date,
    branchId,
    className,
    section,
    contextKey,
    personId,
    identifier,
    qrCode,
    rollNo,
    status = 'Present',
    remarks = '',
    attendanceMode,
  } = req.body || {}

  const rawToken = String(identifier || qrCode || rollNo || personId || '').trim()
  if (!date || !rawToken) {
    return res.status(400).json({ message: 'Date and QR code or student roll number are required.' })
  }

  const resolved = await resolvePersonForAttendance({
    type: 'student',
    personId,
    identifier,
    qrCode,
    rollNo,
    branchId,
    className,
    section,
  })
  if (resolved.errorStatus) {
    return res.status(resolved.errorStatus).json({ message: resolved.errorMessage })
  }

  const stu = resolved.person
  const mode = String(attendanceMode || resolved.resolvedVia || 'Roll Number')
  const recordId = `student:${String(date).slice(0, 24)}:day:${stu.id}`.slice(0, 158)
  const effectiveBranch = validBranchId(stu.branchId) ? String(stu.branchId) : (validBranchId(branchId) ? String(branchId) : '1')
  const ctx = String(contextKey || `${effectiveBranch}:${stu.className || 'All'}:${stu.section || 'All'}`).slice(0, 140)

  const recordData = {
    key: stu.id,
    personId: stu.id,
    admissionNo: stu.admissionNo,
    rollNo: stu.rollNo || '',
    qrCode: stu.qrCode,
    name: stu.name,
    className: stu.className,
    section: stu.section,
    branchId: effectiveBranch,
    status: String(status || 'Present'),
    attendanceMode: mode,
    remarks: String(remarks || '').trim(),
    verifiedBy: String(user?.displayName || user?.name || user?.email || 'Staff'),
    updatedAt: new Date().toISOString(),
  }

  const settings = await loadQrSettings()
  const windowEval = evaluateAttendanceEntryWindow({ type: 'student', date, settings })
  if (!canBypassAttendanceWindow(user) && windowEval.requiresApproval) {
    const pendingPayload = await createPendingApprovalRequest({
      sourceKind: 'attendance',
      attType: 'student',
      attDate: date,
      branchId: effectiveBranch,
      contextKey: ctx,
      rows: [recordData],
      user,
      windowEval,
    })
    return res.status(202).json({
      ...pendingPayload,
      ok: true,
      record: { ...recordData, approvalStatus: 'Pending Approval' },
      matchedStudent: stu,
      resolvedVia: mode,
    })
  }

  await db.execute(
    'INSERT INTO attendance_records (id, att_type, att_date, branch_id, context_key, record_data) VALUES (?, ?, ?, ?, ?, ?) ON DUPLICATE KEY UPDATE branch_id = VALUES(branch_id), context_key = VALUES(context_key), record_data = VALUES(record_data)',
    [recordId, 'student', String(date).slice(0, 24), effectiveBranch, ctx, JSON.stringify(recordData)],
  )

  return res.json({
    ok: true,
    record: recordData,
    matchedStudent: stu,
    resolvedVia: mode,
    requiresApproval: false,
    window: windowEval,
  })
}

export async function qrBootstrap(req, res) {
  const catalog = await loadAcademicCatalog()
  const [studentPhotoRows] = await db.query('SELECT id, photo_data, record_data FROM students')
  const photoById = new Map()
  const fullStudentMap = new Map()
  for (const row of studentPhotoRows) {
    const parsed = parseAdmissionData(row.record_data)
    const id = String(row.id || parsed?.id || '')
    const photo = row.photo_data || parsed?.studentPhoto || parsed?.photo || ''
    if (id) {
      photoById.set(id, photo)
      fullStudentMap.set(id, { ...parsed, photo })
    }
  }
  const students = catalog.students.map((s) => {
    const full = fullStudentMap.get(String(s.id))
    return {
      ...s,
      rollNo: String(s.rollNo || full?.rollNo || full?.rollNumber || '').trim(),
      photo: photoById.get(String(s.id)) || full?.photo || '',
      academicYear: full?.academicYear || '2025-26',
      qrCode: `STU-${s.admissionNo || s.id}`,
      vanBarcode: `VAN-${s.admissionNo || s.id}`,
    }
  })

  const [empRows] = await db.query('SELECT record_data FROM employees')
  const employees = empRows
    .map((row) => parseAdmissionData(row.record_data))
    .map((emp) => ({
      ...emp,
      qrCode: `EMP-${emp.employeeId || emp.id}`,
    }))

  const [deptRows] = await db.query('SELECT record_data FROM employee_departments')
  const departments = deptRows.length > 0
    ? deptRows.map((row) => parseAdmissionData(row.record_data))
    : initialDepartments

  const [desigRows] = await db.query('SELECT record_data FROM employee_designations')
  const designations = desigRows.length > 0
    ? desigRows.map((row) => parseAdmissionData(row.record_data))
    : initialDesignations

  const [trRows] = await db.query("SELECT collection_key, record_data FROM transport_collections WHERE collection_key IN ('routes', 'vehicles', 'stoppages', 'studentAllocations')")
  const trMap = Object.fromEntries(trRows.map((r) => [r.collection_key, parseAdmissionData(r.record_data)]))

  const settings = await loadQrSettings()

  const isStudent = req.user?.role === ROLES.STUDENT
  const trSnapshot = await loadTransportFeeControlSnapshot(db)
  const rawTrAllocs = Array.isArray(trMap.studentAllocations) ? trMap.studentAllocations : []
  const scopedStudents = isStudent
    ? students.filter((s) => String(s.id) === String(req.user.studentId))
    : students

  const studentByKey = new Map()
  scopedStudents.forEach((s) => {
    studentByKey.set(String(s.id), s)
    if (s.admissionNo) studentByKey.set(String(s.admissionNo), s)
  })
  const enrichedAllocations = enrichTransportRecords(rawTrAllocs, trSnapshot, 'studentId').map((al) => {
    const stu = studentByKey.get(String(al.studentId || ''))
    const codeSeed = stu?.admissionNo || al.admissionNo || al.studentId
    return {
      ...al,
      qrCode: al.qrCode || (codeSeed ? `STU-${codeSeed}` : ''),
      vanBarcode: al.vanBarcode || (codeSeed ? `VAN-${codeSeed}` : ''),
    }
  })

  return res.json({
    settings,
    entryWindows: buildAttendanceWindowsSummary({ settings }),
    branches: catalog.branches,
    classes: catalog.classes,
    sections: catalog.sections,
    students: enrichTransportRecords(scopedStudents, trSnapshot, 'id'),
    employees: isStudent ? [] : employees,
    departments: isStudent ? [] : departments,
    designations: isStudent ? [] : designations,
    routes: Array.isArray(trMap.routes) ? trMap.routes : [],
    vehicles: Array.isArray(trMap.vehicles) ? trMap.vehicles : [],
    stoppages: Array.isArray(trMap.stoppages) ? trMap.stoppages : [],
    studentAllocations: enrichedAllocations,
  })
}

export async function saveQrSettings(req, res) {
  const payload = req.body?.settings && typeof req.body.settings === 'object' ? req.body.settings : defaultQrSettings
  const rawWinMin = Number(payload?.attendance?.entryWindowMinutes ?? defaultQrSettings.attendance.entryWindowMinutes)
  const merged = {
    qr: { ...defaultQrSettings.qr, ...(payload.qr || {}) },
    attendance: {
      ...defaultQrSettings.attendance,
      ...(payload.attendance || {}),
      entryWindowEnabled: payload?.attendance?.entryWindowEnabled !== false,
      entryWindowMinutes: Number.isFinite(rawWinMin) && rawWinMin >= 1 ? Math.round(rawWinMin) : 10,
    },
    school: { ...defaultQrSettings.school, ...(payload.school || {}) },
    transport: { ...defaultQrSettings.transport, ...(payload.transport || {}) },
    employee: { ...defaultQrSettings.employee, ...(payload.employee || {}) },
  }
  await db.execute(
    'INSERT INTO qr_attendance_settings (id, settings_data) VALUES (?, ?) ON DUPLICATE KEY UPDATE settings_data = VALUES(settings_data)',
    ['default', JSON.stringify(merged)],
  )
  return res.json({ settings: merged, entryWindows: buildAttendanceWindowsSummary({ settings: merged }) })
}

export async function getQrRecords(req, res) {
  const type = String(req.query.type || '')
  const date = req.query.date ? String(req.query.date) : null
  const from = req.query.from ? String(req.query.from) : null
  const to = req.query.to ? String(req.query.to) : null
  if (!['school', 'vanbus', 'employee'].includes(type)) {
    return res.status(400).json({ message: 'Valid QR attendance type is required.' })
  }
  if (req.user?.role === ROLES.STUDENT && type === 'employee') {
    return res.status(403).json({ message: 'Students cannot access employee attendance records.' })
  }
  let rows = []
  if (date) {
    const [result] = await db.execute(
      'SELECT record_data FROM qr_attendance_records WHERE qr_type = ? AND att_date = ?',
      [type, date],
    )
    rows = result
  } else if (from && to) {
    const [result] = await db.execute(
      'SELECT record_data FROM qr_attendance_records WHERE qr_type = ? AND att_date >= ? AND att_date <= ? ORDER BY att_date ASC',
      [type, from, to],
    )
    rows = result
  } else {
    const [result] = await db.execute(
      'SELECT record_data FROM qr_attendance_records WHERE qr_type = ? ORDER BY att_date DESC LIMIT 500',
      [type],
    )
    rows = result
  }
  let records = rows.map((r) => parseAdmissionData(r.record_data))
  if (req.user?.role === ROLES.STUDENT) {
    records = records.filter((r) => String(r?.personId || r?.key || r?.id) === String(req.user.studentId))
  }
  return res.json({ records })
}

export async function scanQr(req, res) {
  const user = req.user
  const {
    type,
    date,
    branchId,
    className,
    section,
    personId,
    identifier,
    qrCode,
    barcode,
    vanBarcode,
    rollNo,
    attendanceType,
    attendanceMode,
    status: requestedStatus,
    scanTime: providedTime,
    verifiedBy,
    payload,
  } = req.body || {}
  const rawInputKey = String(personId ?? identifier ?? barcode ?? vanBarcode ?? qrCode ?? rollNo ?? '').trim()
  if (!['school', 'vanbus', 'employee'].includes(type) || !date || !rawInputKey || rawInputKey === 'undefined' || rawInputKey === 'null') {
    return res.status(400).json({ message: 'Attendance type, date, and QR code, barcode, or roll number are required.' })
  }

  const resolved = await resolvePersonForAttendance({
    type,
    personId,
    identifier,
    qrCode,
    barcode: barcode ?? vanBarcode,
    rollNo,
    branchId,
    className,
    section,
  })
  if (resolved.errorStatus) {
    return res.status(resolved.errorStatus).json({ message: resolved.errorMessage })
  }
  const matchedPerson = resolved.person
  const normalizedPersonId = String(matchedPerson.id)
  const resolvedMode = String(
    attendanceMode ||
      (type === 'vanbus' && resolved.resolvedVia !== 'Roll Number' ? 'Barcode' : resolved.resolvedVia) ||
      (type === 'vanbus' ? 'Barcode' : 'QR Code'),
  )

  const effectiveVanStatus = requestedStatus || (String(attendanceType || 'Pickup') === 'Drop' ? 'Dropped' : 'Boarded')
  if (type === 'vanbus' && String(attendanceType || 'Pickup') !== 'Drop' && effectiveVanStatus === 'Boarded') {
    const access = await evaluateStudentTransportAccess(normalizedPersonId, db)
    if (!access.canUseTransport) {
      return res.status(403).json({
        message: `Bus pickup denied for ${matchedPerson.name || payload?.name || normalizedPersonId}: ${access.accessStatus} (${access.accessReason}).`,
        blocked: true,
        transportAccess: access,
      })
    }
  }
  const settings = await loadQrSettings()
  const now = new Date()
  const hh = String(now.getHours()).padStart(2, '0')
  const mm = String(now.getMinutes()).padStart(2, '0')
  const scanTime = String(providedTime || `${hh}:${mm}`)

  const recordId = type === 'vanbus'
    ? `${type}:${date}:${String(attendanceType || 'Pickup')}:${normalizedPersonId}`.slice(0, 158)
    : `${type}:${date}:${normalizedPersonId}`.slice(0, 158)

  const [[existingRow]] = await db.execute(
    'SELECT record_data FROM qr_attendance_records WHERE id = ? LIMIT 1',
    [recordId],
  )
  const existing = existingRow ? parseAdmissionData(existingRow.record_data) : null

  if (existing && !settings.attendance?.allowMultipleScans && settings.attendance?.duplicateHandling === 'Ignore') {
    return res.status(409).json({
      message: 'Duplicate QR scan ignored according to QR Attendance Settings.',
      duplicate: true,
      record: existing,
    })
  }

  let computedStatus = requestedStatus
  if (!computedStatus) {
    const lateCutoff = settings.attendance?.lateAfter || '08:10'
    if (type === 'employee') {
      const empCutoff = settings.employee?.checkIn || lateCutoff
      computedStatus = scanTime > empCutoff ? 'Late' : 'Present'
    } else if (type === 'vanbus') {
      computedStatus = effectiveVanStatus
    } else {
      computedStatus = scanTime > lateCutoff ? 'Late' : (settings.attendance?.defaultStatus || 'Present')
    }
  }

  const nextRecord = {
    ...(existing || {}),
    ...(payload && typeof payload === 'object' ? payload : {}),
    key: normalizedPersonId,
    personId: normalizedPersonId,
    name: payload?.name || matchedPerson.name || existing?.name || '',
    admissionNo: payload?.admissionNo || matchedPerson.admissionNo || existing?.admissionNo || '',
    rollNo: payload?.rollNo || matchedPerson.rollNo || existing?.rollNo || '',
    qrCode: payload?.qrCode || matchedPerson.qrCode || existing?.qrCode || '',
    vanBarcode: payload?.vanBarcode || matchedPerson.vanBarcode || existing?.vanBarcode || '',
    className: payload?.className || matchedPerson.className || existing?.className || '',
    section: payload?.section || matchedPerson.section || existing?.section || '',
    date: String(date).slice(0, 24),
    branchId: validBranchId(matchedPerson.branchId) ? String(matchedPerson.branchId) : (validBranchId(branchId) ? String(branchId) : '1'),
    qrStatus: resolvedMode === 'Roll Number' ? 'Marked by Roll No' : 'Scanned',
    attendanceMode: resolvedMode,
    scanTime: existing && settings.attendance?.duplicateHandling === 'Ignore' ? existing.scanTime : scanTime,
    status: computedStatus,
    verifiedBy: String(
      verifiedBy ||
        user?.displayName ||
        user?.name ||
        (resolvedMode === 'Roll Number'
          ? 'Roll Number Entry'
          : resolvedMode === 'Barcode'
            ? 'Van Barcode Scanner'
            : 'QR Scanner Device'),
    ),
    updatedAt: new Date().toISOString(),
  }

  if (type === 'vanbus') {
    nextRecord.attendanceType = String(attendanceType || nextRecord.attendanceType || 'Pickup')
  }
  if (type === 'employee') {
    nextRecord.checkIn = existing?.checkIn && existing.checkIn !== '-' ? existing.checkIn : scanTime
    if (existing?.checkIn && existing.checkIn !== '-' && settings.attendance?.allowMultipleScans) {
      nextRecord.checkOut = scanTime
    } else {
      nextRecord.checkOut = nextRecord.checkOut || settings.employee?.checkOut || '16:00'
    }
  }

  const windowEval = evaluateAttendanceEntryWindow({ type, date, settings })
  if (!canBypassAttendanceWindow(user) && windowEval.requiresApproval) {
    const pendingPayload = await createPendingApprovalRequest({
      sourceKind: 'qr',
      attType: type,
      attDate: date,
      branchId: nextRecord.branchId,
      contextKey: `${type}:${nextRecord.branchId}:${nextRecord.className || 'All'}`,
      rows: [nextRecord],
      user,
      windowEval,
      attendanceType: type === 'vanbus' ? String(attendanceType || 'Pickup') : null,
    })
    return res.status(202).json({
      ...pendingPayload,
      record: { ...nextRecord, approvalStatus: 'Pending Approval' },
      matchedStudent: matchedPerson,
      resolvedVia: resolvedMode,
    })
  }

  await db.execute(
    'INSERT INTO qr_attendance_records (id, qr_type, att_date, branch_id, person_id, record_data) VALUES (?, ?, ?, ?, ?, ?) ON DUPLICATE KEY UPDATE branch_id = VALUES(branch_id), record_data = VALUES(record_data)',
    [recordId, type, String(date).slice(0, 24), nextRecord.branchId, normalizedPersonId.slice(0, 120), JSON.stringify(nextRecord)],
  )
  return res.json({
    record: nextRecord,
    updated: Boolean(existing),
    matchedStudent: matchedPerson,
    resolvedVia: resolvedMode,
    requiresApproval: false,
    window: windowEval,
  })
}

export async function saveQrRecords(req, res) {
  const user = req.user
  const { type, date, branchId, attendanceType, rows } = req.body || {}
  if (!['school', 'vanbus', 'employee'].includes(type) || !date || !Array.isArray(rows) || rows.length === 0) {
    return res.status(400).json({ message: 'Valid QR attendance type, date, and rows are required.' })
  }
  if (type === 'vanbus') {
    const blockedNames = await findBlockedVanBusPickups(rows, { isQr: true, defaultAttendanceType: attendanceType })
    if (blockedNames.length > 0) {
      return res.status(403).json({
        message: `Bus pickup blocked for students with pending fees unless manually enabled by Admin: ${blockedNames.slice(0, 3).join(', ')}.`,
        blockedStudents: blockedNames,
      })
    }
  }
  const settings = await loadQrSettings()
  const windowEval = evaluateAttendanceEntryWindow({ type, date, settings })
  if (!canBypassAttendanceWindow(user) && windowEval.requiresApproval) {
    const pendingPayload = await createPendingApprovalRequest({
      sourceKind: 'qr',
      attType: type,
      attDate: date,
      branchId: validBranchId(branchId) ? String(branchId) : 'all',
      contextKey: `${type}:${attendanceType || 'default'}`,
      rows,
      user,
      windowEval,
      attendanceType: type === 'vanbus' ? String(attendanceType || 'Pickup') : null,
    })
    return res.status(202).json(pendingPayload)
  }

  const connection = await db.getConnection()
  try {
    await connection.beginTransaction()
    await applyAttendanceRowsToDb(connection, {
      sourceKind: 'qr',
      attType: type,
      attDate: date,
      branchId,
      attendanceType,
      rows,
      reviewedBy: user?.name || '',
    })
    await connection.commit()
  } catch (error) {
    await connection.rollback()
    throw error
  } finally {
    connection.release()
  }
  return res.json({ saved: rows.length, requiresApproval: false, window: windowEval })
}

export async function getWindowStatus(req, res) {
  const settings = await loadQrSettings()
  const date = req.query.date ? String(req.query.date).slice(0, 10) : undefined
  const windows = buildAttendanceWindowsSummary({ settings, date })

  const branchClause = isBranchScoped(req.user)
    ? 'AND branch_id = ?'
    : ''
  const params = isBranchScoped(req.user) ? [String(req.user.branchId)] : []
  const [[countRow]] = await db.execute(
    `SELECT COUNT(*) AS cnt FROM attendance_approval_requests WHERE status = 'Pending' ${branchClause}`,
    params,
  )
  return res.json({
    settings,
    windows,
    pendingCount: Number(countRow?.cnt || 0),
    canBypassWindow: canBypassAttendanceWindow(req.user),
  })
}

export async function listAttendanceApprovals(req, res) {
  const status = String(req.query.status || 'all').trim()
  const branchParam = req.query.branchId ? String(req.query.branchId) : 'all'
  const effectiveBranch = isBranchScoped(req.user)
    ? String(req.user.branchId)
    : (branchParam !== 'all' && validBranchId(branchParam) ? branchParam : null)

  let sql = 'SELECT id, source_kind, att_type, att_date, branch_id, context_key, status, requested_by, requested_by_role, request_reason, reviewed_by, reviewed_at, review_notes, payload_data, created_at FROM attendance_approval_requests WHERE 1=1'
  const params = []
  if (effectiveBranch) {
    sql += ' AND branch_id = ?'
    params.push(effectiveBranch)
  }
  if (status !== 'all' && ['Pending', 'Approved', 'Rejected'].includes(status)) {
    sql += ' AND status = ?'
    params.push(status)
  }
  if (req.user?.role === ROLES.TEACHER) {
    const teacherName = String(req.user?.displayName || req.user?.name || req.user?.email || '')
    sql += ' AND requested_by = ?'
    params.push(teacherName)
  }
  sql += ' ORDER BY created_at DESC LIMIT 200'

  const [rows] = await db.execute(sql, params)
  const requests = rows.map((r) => {
    const payload = parseAdmissionData(r.payload_data) || {}
    return {
      id: r.id,
      sourceKind: r.source_kind,
      attType: r.att_type,
      attDate: r.att_date,
      branchId: r.branch_id,
      contextKey: r.context_key,
      status: r.status,
      requestedBy: r.requested_by,
      requestedByRole: r.requested_by_role,
      requestReason: r.request_reason,
      reviewedBy: r.reviewed_by || '',
      reviewedAt: r.reviewed_at || null,
      reviewNotes: r.review_notes || '',
      rowCount: Array.isArray(payload.rows) ? payload.rows.length : 0,
      window: payload.window || null,
      rows: Array.isArray(payload.rows) ? payload.rows : [],
      createdAt: r.created_at,
    }
  })

  const pending = requests.filter((x) => x.status === 'Pending').length
  const approved = requests.filter((x) => x.status === 'Approved').length
  const rejected = requests.filter((x) => x.status === 'Rejected').length
  return res.json({
    requests,
    counts: { pending, approved, rejected },
  })
}

export async function reviewAttendanceApproval(req, res) {
  if (!canBypassAttendanceWindow(req.user)) {
    return res.status(403).json({ message: 'Principal or Admin role is required to approve or reject attendance.' })
  }
  const id = String(req.params.id || '').trim()
  const action = String(req.body?.action || '').trim().toLowerCase()
  const reviewNotes = String(req.body?.reviewNotes || '').trim().slice(0, 500)
  if (!id || !['approve', 'reject'].includes(action)) {
    return res.status(400).json({ message: 'Valid request ID and action (approve or reject) are required.' })
  }

  const [[existing]] = await db.execute(
    'SELECT * FROM attendance_approval_requests WHERE id = ? LIMIT 1',
    [id],
  )
  if (!existing) {
    return res.status(404).json({ message: 'Attendance approval request not found.' })
  }
  if (isBranchScoped(req.user) && String(existing.branch_id) !== String(req.user.branchId)) {
    return res.status(403).json({ message: 'Cannot review attendance approval requests from another branch.' })
  }
  if (existing.status !== 'Pending') {
    return res.status(409).json({ message: `This request has already been ${existing.status.toLowerCase()}.` })
  }

  const payload = parseAdmissionData(existing.payload_data) || {}
  const rows = Array.isArray(payload.rows) ? payload.rows : []
  const reviewer = String(req.user?.displayName || req.user?.name || req.user?.email || 'Principal')
  const nextStatus = action === 'approve' ? 'Approved' : 'Rejected'

  const connection = await db.getConnection()
  try {
    await connection.beginTransaction()
    let appliedCount = 0
    if (action === 'approve' && rows.length > 0) {
      appliedCount = await applyAttendanceRowsToDb(connection, {
        sourceKind: existing.source_kind,
        attType: existing.att_type,
        attDate: existing.att_date,
        branchId: existing.branch_id,
        contextKey: existing.context_key,
        rows,
        attendanceType: payload.attendanceType || null,
        reviewedBy: reviewer,
      })
    }
    await connection.execute(
      'UPDATE attendance_approval_requests SET status = ?, reviewed_by = ?, reviewed_at = NOW(), review_notes = ? WHERE id = ?',
      [nextStatus, reviewer.slice(0, 160), reviewNotes, id],
    )
    await connection.commit()

    return res.json({
      id,
      status: nextStatus,
      reviewedBy: reviewer,
      reviewNotes,
      appliedCount,
      message:
        action === 'approve'
          ? `Approved by Principal and applied ${appliedCount} attendance record(s).`
          : 'Attendance request rejected.',
    })
  } catch (error) {
    await connection.rollback()
    throw error
  } finally {
    connection.release()
  }
}
