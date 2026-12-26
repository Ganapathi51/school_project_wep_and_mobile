import crypto from 'node:crypto'
import { db } from '../db.js'
import { isBranchScoped, ROLES } from '../auth/roles.js'
import { loadAcademicCatalog, parseAdmissionData, validBranchId } from '../utils/helpers.js'

export const LEAVE_TYPES = [
  'Casual Leave',
  'Medical / Sick Leave',
  'Earned Leave',
  'Personal / Family Leave',
  'Half Day',
  'On Duty / Academic Leave',
]

const VALID_ISO_DATE = /^\d{4}-\d{2}-\d{2}$/

function parseUtcDay(isoDate) {
  const [y, m, d] = String(isoDate).split('-').map(Number)
  return Date.UTC(y, (m || 1) - 1, d || 1)
}

function enumerateIsoDates(fromDate, toDate, maxDays = 31) {
  const start = parseUtcDay(fromDate)
  const end = parseUtcDay(toDate)
  const out = []
  let cur = start
  let count = 0
  while (cur <= end && count < maxDays) {
    out.push(new Date(cur).toISOString().slice(0, 10))
    cur += 86400000
    count += 1
  }
  return out
}

function daysBetweenInclusive(fromDate, toDate) {
  const diff = Math.round((parseUtcDay(toDate) - parseUtcDay(fromDate)) / 86400000) + 1
  return Math.max(1, diff)
}

function serializeLeaveRow(row) {
  return {
    id: String(row.id),
    branchId: String(row.branch_id || '1'),
    applicantRole: String(row.applicant_role || ''),
    applicantUserId: row.applicant_user_id != null ? Number(row.applicant_user_id) : null,
    personId: String(row.person_id || ''),
    personName: String(row.person_name || ''),
    departmentOrClass: String(row.department_or_class || ''),
    leaveType: String(row.leave_type || 'Casual Leave'),
    fromDate: String(row.from_date || ''),
    toDate: String(row.to_date || ''),
    daysCount: Number(row.days_count || 1),
    reason: String(row.reason || ''),
    attachmentName: String(row.attachment_name || ''),
    status: String(row.status || 'Pending'),
    reviewedByUserId: row.reviewed_by_user_id != null ? Number(row.reviewed_by_user_id) : null,
    reviewedByName: String(row.reviewed_by_name || ''),
    reviewRemarks: String(row.review_remarks || ''),
    reviewedAt: row.reviewed_at ? new Date(row.reviewed_at).toISOString() : null,
    syncedToAttendance: Boolean(row.synced_to_attendance),
    createdAt: row.created_at ? new Date(row.created_at).toISOString() : null,
  }
}

export async function bootstrap(req, res) {
  const user = req.user
  const statusFilter = String(req.query.status || 'all').trim()
  const branchParam = req.query.branchId ? String(req.query.branchId).trim() : 'all'
  const canApprove = user.role === ROLES.SUPER_ADMIN || user.role === ROLES.ADMIN

  const [rowsResult, catalog, empRowsResult] = await Promise.all([
    db.query('SELECT * FROM leave_requests ORDER BY created_at DESC LIMIT 400'),
    loadAcademicCatalog(),
    db.query('SELECT id, employee_id, branch_id, record_data FROM employees'),
  ])

  const allRequests = rowsResult[0].map(serializeLeaveRow)
  const employees = empRowsResult[0]
    .map((r) => {
      const e = parseAdmissionData(r.record_data) || {}
      return {
        id: String(r.id || e.id || ''),
        employeeId: String(r.employee_id || e.employeeId || r.id || ''),
        name: String(e.name || ''),
        role: String(e.role || 'teacher'),
        branchId: String(r.branch_id || e.branchId || '1'),
        designationName: String(e.designationName || ''),
      }
    })
    .filter((e) => e.name)

  let scoped = allRequests
  if (user.role === ROLES.STUDENT) {
    scoped = allRequests.filter(
      (r) =>
        (r.applicantUserId != null && r.applicantUserId === Number(user.id)) ||
        (user.studentId && r.personId === String(user.studentId)),
    )
  } else if (user.role === ROLES.TEACHER || user.role === ROLES.ARABIC_STAFF) {
    scoped = allRequests.filter((r) => {
      const isMine =
        (r.applicantUserId != null && r.applicantUserId === Number(user.id)) ||
        (user.employeeId && r.personId === String(user.employeeId))
      const isBranchStudent =
        r.applicantRole === ROLES.STUDENT && String(r.branchId) === String(user.branchId || '1')
      return isMine || isBranchStudent
    })
  } else if (isBranchScoped(user)) {
    scoped = allRequests.filter((r) => String(r.branchId) === String(user.branchId))
  } else if (branchParam !== 'all' && validBranchId(branchParam)) {
    scoped = allRequests.filter((r) => String(r.branchId) === branchParam)
  }

  const counts = {
    total: scoped.length,
    pending: scoped.filter((r) => r.status === 'Pending').length,
    approved: scoped.filter((r) => r.status === 'Approved').length,
    rejected: scoped.filter((r) => r.status === 'Rejected').length,
  }

  const filtered =
    statusFilter !== 'all' && ['Pending', 'Approved', 'Rejected'].includes(statusFilter)
      ? scoped.filter((r) => r.status === statusFilter)
      : scoped

  return res.json({
    requests: filtered,
    counts,
    canApprove,
    leaveTypes: LEAVE_TYPES,
    branches: catalog.branches,
    students: user.role === ROLES.STUDENT
      ? catalog.students.filter((s) => String(s.id) === String(user.studentId || ''))
      : isBranchScoped(user)
        ? catalog.students.filter((s) => String(s.branchId) === String(user.branchId))
        : catalog.students,
    employees: user.role === ROLES.STUDENT
      ? []
      : isBranchScoped(user)
        ? employees.filter((e) => String(e.branchId) === String(user.branchId))
        : employees,
  })
}

export async function createLeaveRequest(req, res) {
  const user = req.user
  const body = req.body || {}
  const leaveType = String(body.leaveType || 'Casual Leave').trim()
  const fromDate = String(body.fromDate || '').trim()
  const toDate = String(body.toDate || body.fromDate || '').trim()
  const reason = String(body.reason || '').trim()
  const attachmentName = String(body.attachmentName || '').trim().slice(0, 255)

  if (!VALID_ISO_DATE.test(fromDate) || !VALID_ISO_DATE.test(toDate) || toDate < fromDate) {
    return res.status(400).json({ message: 'Valid fromDate and toDate (YYYY-MM-DD, toDate >= fromDate) are required.' })
  }
  if (!reason) {
    return res.status(400).json({ message: 'Leave reason is required.' })
  }
  const safeLeaveType = LEAVE_TYPES.includes(leaveType) ? leaveType : (leaveType.slice(0, 64) || 'Casual Leave')
  const daysCount = daysBetweenInclusive(fromDate, toDate)

  let applicantRole = String(body.applicantRole || user.role || ROLES.TEACHER)
  let personId = String(body.personId || '').trim()
  let personName = String(body.personName || user.displayName || user.name || user.email || 'Applicant').trim()
  let departmentOrClass = String(body.departmentOrClass || '').trim()
  let branchId = validBranchId(body.branchId) && String(body.branchId) !== 'all'
    ? String(body.branchId)
    : (validBranchId(user.branchId) && String(user.branchId) !== 'all' ? String(user.branchId) : '1')

  if (user.role === ROLES.STUDENT) {
    applicantRole = ROLES.STUDENT
    personId = String(user.studentId || '')
    branchId = validBranchId(user.branchId) && String(user.branchId) !== 'all' ? String(user.branchId) : branchId
    if (personId) {
      const [[stuRow]] = await db.execute('SELECT branch_id, record_data FROM students WHERE id = ? LIMIT 1', [personId])
      if (stuRow) {
        const s = parseAdmissionData(stuRow.record_data) || {}
        personName = String(s.name || personName)
        departmentOrClass = [s.class || s.className, s.section].filter(Boolean).join(' - ')
        branchId = String(stuRow.branch_id || branchId)
      }
    }
  } else if (user.role === ROLES.TEACHER || user.role === ROLES.ARABIC_STAFF) {
    if (personId && body.applicantRole === ROLES.STUDENT) {
      const [[stuRow]] = await db.execute('SELECT id, branch_id, record_data FROM students WHERE id = ? LIMIT 1', [personId])
      if (stuRow) {
        const s = parseAdmissionData(stuRow.record_data) || {}
        applicantRole = ROLES.STUDENT
        personName = String(s.name || personName)
        departmentOrClass = [s.class || s.className, s.section].filter(Boolean).join(' - ')
        branchId = String(stuRow.branch_id || branchId)
      }
    } else {
      applicantRole = user.role
      personId = String(user.employeeId || '')
      if (personId) {
        const [[empRow]] = await db.execute('SELECT branch_id, record_data FROM employees WHERE id = ? LIMIT 1', [personId])
        if (empRow) {
          const e = parseAdmissionData(empRow.record_data) || {}
          personName = String(e.name || personName)
          departmentOrClass = String(e.designationName || e.role || 'Staff')
          branchId = String(empRow.branch_id || branchId)
        }
      }
    }
  }

  const id = `LV-${Date.now().toString(36)}-${crypto.randomBytes(3).toString('hex')}`
  await db.execute(
    'INSERT INTO leave_requests (id, branch_id, applicant_role, applicant_user_id, person_id, person_name, department_or_class, leave_type, from_date, to_date, days_count, reason, attachment_name, status) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
    [
      id,
      branchId,
      applicantRole.slice(0, 32),
      user.id != null ? Number(user.id) : null,
      personId.slice(0, 80),
      personName.slice(0, 200),
      departmentOrClass.slice(0, 160),
      safeLeaveType,
      fromDate,
      toDate,
      daysCount,
      reason.slice(0, 1000),
      attachmentName,
      'Pending',
    ],
  )

  const [[created]] = await db.execute('SELECT * FROM leave_requests WHERE id = ? LIMIT 1', [id])
  return res.status(201).json({
    request: serializeLeaveRow(created),
    message: 'Leave request submitted for Principal approval.',
  })
}

export async function reviewLeaveRequest(req, res) {
  const user = req.user
  if (user.role !== ROLES.SUPER_ADMIN && user.role !== ROLES.ADMIN) {
    return res.status(403).json({ message: 'Only Principal or Admin can approve or reject leave requests.' })
  }
  const id = String(req.params.id || '').trim()
  const action = String(req.body?.action || '').trim().toLowerCase()
  const reviewRemarks = String(req.body?.reviewRemarks || '').trim().slice(0, 500)
  if (!id || !['approve', 'reject'].includes(action)) {
    return res.status(400).json({ message: 'Valid request ID and action (approve or reject) are required.' })
  }

  const [[existing]] = await db.execute('SELECT * FROM leave_requests WHERE id = ? LIMIT 1', [id])
  if (!existing) {
    return res.status(404).json({ message: 'Leave request not found.' })
  }
  if (isBranchScoped(user) && String(existing.branch_id) !== String(user.branchId)) {
    return res.status(403).json({ message: 'Cannot review leave requests from another campus.' })
  }
  if (existing.status !== 'Pending') {
    return res.status(409).json({ message: `This leave request has already been ${existing.status.toLowerCase()}.` })
  }

  const reviewerName = String(user.displayName || user.name || user.email || 'Principal').slice(0, 160)
  const nextStatus = action === 'approve' ? 'Approved' : 'Rejected'

  const connection = await db.getConnection()
  let syncedDays = 0
  try {
    await connection.beginTransaction()
    if (action === 'approve' && existing.person_id) {
      const attType = existing.applicant_role === ROLES.STUDENT ? 'student' : 'employee'
      const dates = enumerateIsoDates(existing.from_date, existing.to_date, 31)
      const ctxKey = `${existing.branch_id}:principal-leave`
      for (const dateStr of dates) {
        const recordId = `${attType}:${dateStr}:day:${existing.person_id}`.slice(0, 158)
        const recordData = {
          key: String(existing.person_id),
          personId: String(existing.person_id),
          name: String(existing.person_name),
          branchId: String(existing.branch_id),
          status: 'Leave',
          leaveRequestId: id,
          leaveType: String(existing.leave_type),
          remarks: `Principal Approved Leave: ${existing.leave_type}`,
          approvedByPrincipal: reviewerName,
          approvedAt: new Date().toISOString(),
        }
        await connection.execute(
          'INSERT INTO attendance_records (id, att_type, att_date, branch_id, context_key, record_data) VALUES (?, ?, ?, ?, ?, ?) ON DUPLICATE KEY UPDATE branch_id = VALUES(branch_id), context_key = VALUES(context_key), record_data = VALUES(record_data)',
          [recordId, attType, dateStr, String(existing.branch_id), ctxKey, JSON.stringify(recordData)],
        )
        syncedDays += 1
      }
    }

    await connection.execute(
      'UPDATE leave_requests SET status = ?, reviewed_by_user_id = ?, reviewed_by_name = ?, review_remarks = ?, reviewed_at = NOW(), synced_to_attendance = ? WHERE id = ?',
      [nextStatus, user.id != null ? Number(user.id) : null, reviewerName, reviewRemarks, syncedDays > 0 ? 1 : 0, id],
    )
    await connection.commit()
  } catch (error) {
    await connection.rollback()
    throw error
  } finally {
    connection.release()
  }

  const [[updated]] = await db.execute('SELECT * FROM leave_requests WHERE id = ? LIMIT 1', [id])
  return res.json({
    request: serializeLeaveRow(updated),
    syncedDays,
    message:
      action === 'approve'
        ? `Leave approved by Principal${syncedDays > 0 ? ` (${syncedDays} attendance day(s) marked Leave)` : ''}.`
        : 'Leave request rejected by Principal.',
  })
}

export async function removeLeaveRequest(req, res) {
  const user = req.user
  const id = String(req.params.id || '').trim()
  const [[existing]] = await db.execute('SELECT * FROM leave_requests WHERE id = ? LIMIT 1', [id])
  if (!existing) {
    return res.status(404).json({ message: 'Leave request not found.' })
  }
  const isPrincipal = user.role === ROLES.SUPER_ADMIN || user.role === ROLES.ADMIN
  if (isPrincipal) {
    if (isBranchScoped(user) && String(existing.branch_id) !== String(user.branchId)) {
      return res.status(403).json({ message: 'Cannot delete leave requests from another campus.' })
    }
  } else {
    const isOwner = existing.applicant_user_id != null && Number(existing.applicant_user_id) === Number(user.id)
    if (!isOwner || existing.status !== 'Pending') {
      return res.status(403).json({ message: 'You can only cancel your own pending leave requests.' })
    }
  }
  await db.execute('DELETE FROM leave_requests WHERE id = ?', [id])
  return res.status(204).end()
}
