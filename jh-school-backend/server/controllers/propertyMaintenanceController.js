import crypto from 'node:crypto'
import { db, get } from '../db.js'
import { isBranchScoped, ROLES } from '../auth/roles.js'
import { loadAcademicCatalog, parseAdmissionData, validBranchId } from '../utils/helpers.js'
import { isEmployeeActive } from '../utils/employeeSync.js'

export const MAINTENANCE_CATEGORIES = [
  'Building & Civil',
  'Electrical',
  'Plumbing & Water',
  'Furniture & Classroom',
  'IT & Lab Equipment',
  'HVAC & Fans',
  'Playground & Safety',
  'Security & Gate',
  'Other',
]

export const MAINTENANCE_PRIORITIES = ['Low', 'Medium', 'High', 'Urgent']

export const MAINTENANCE_STATUSES = [
  'Reported',
  'Approved',
  'In Progress',
  'Completed',
  'Verified',
  'Rejected',
]

const VALID_CATEGORY_SET = new Set(MAINTENANCE_CATEGORIES)
const VALID_PRIORITY_SET = new Set(MAINTENANCE_PRIORITIES)
const VALID_STATUS_SET = new Set(MAINTENANCE_STATUSES)

const ALLOWED_TRANSITIONS = {
  Reported: new Set(['Approved', 'In Progress', 'Rejected']),
  Approved: new Set(['In Progress', 'Completed', 'Verified', 'Rejected']),
  'In Progress': new Set(['Completed', 'Verified', 'Rejected']),
  Completed: new Set(['Verified', 'In Progress']),
  Verified: new Set([]),
  Rejected: new Set(['Reported', 'Approved']),
}

function serializeMaintenance(row) {
  return {
    id: String(row.id),
    branchId: String(row.branch_id || '1'),
    propertyName: String(row.property_name || ''),
    category: String(row.category || 'Building & Civil'),
    location: String(row.location || ''),
    issueTitle: String(row.issue_title || ''),
    description: String(row.description || ''),
    priority: String(row.priority || 'Medium'),
    reportedDate: String(row.reported_date || ''),
    targetDate: String(row.target_date || ''),
    estimatedCost: Number(row.estimated_cost ?? 0),
    actualCost: Number(row.actual_cost ?? 0),
    assignedToEmployeeId: String(row.assigned_to_employee_id || ''),
    assignedToName: String(row.assigned_to_name || ''),
    vendorName: String(row.vendor_name || ''),
    vendorPhone: String(row.vendor_phone || ''),
    status: String(row.status || 'Reported'),
    reportedByUserId: row.reported_by_user_id != null ? Number(row.reported_by_user_id) : null,
    reportedByName: String(row.reported_by_name || ''),
    reportedByRole: String(row.reported_by_role || ''),
    approvedByName: String(row.approved_by_name || ''),
    completionNotes: String(row.completion_notes || ''),
    completedAt: row.completed_at ? new Date(row.completed_at).toISOString() : null,
    verifiedAt: row.verified_at ? new Date(row.verified_at).toISOString() : null,
    createdAt: row.created_at ? new Date(row.created_at).toISOString() : null,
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

  const sql = effectiveBranch === 'all'
    ? 'SELECT * FROM property_maintenance ORDER BY created_at DESC'
    : 'SELECT * FROM property_maintenance WHERE branch_id = ? ORDER BY created_at DESC'
  const params = effectiveBranch === 'all' ? [] : [effectiveBranch]

  const [[rows], [empRows], catalog] = await Promise.all([
    db.execute(sql, params),
    db.execute(
      effectiveBranch === 'all'
        ? 'SELECT id, branch_id, record_data FROM employees'
        : 'SELECT id, branch_id, record_data FROM employees WHERE branch_id = ?',
      effectiveBranch === 'all' ? [] : [effectiveBranch],
    ),
    loadAcademicCatalog(),
  ])

  const records = rows.map(serializeMaintenance)
  const employees = empRows
    .map((r) => {
      const parsed = parseAdmissionData(r.record_data)
      if (!parsed || !isEmployeeActive(parsed)) return null
      return {
        id: String(r.id),
        branchId: String(r.branch_id || '1'),
        name: String(parsed.name || parsed.employeeId || r.id),
        designation: String(parsed.designation || parsed.role || ''),
      }
    })
    .filter(Boolean)

  const pendingCount = records.filter((r) => r.status === 'Reported').length
  const activeCount = records.filter((r) => r.status === 'Approved' || r.status === 'In Progress').length
  const completedCount = records.filter((r) => r.status === 'Completed' || r.status === 'Verified').length
  const totalActualCost = records.reduce((sum, r) => sum + Number(r.actualCost || 0), 0)

  const isAdmin = user.role === ROLES.SUPER_ADMIN || user.role === ROLES.ADMIN
  return res.json({
    records,
    employees,
    branches: branchScoped
      ? (catalog.branches || []).filter((b) => String(b.id) === String(user.branchId))
      : catalog.branches || [],
    categories: MAINTENANCE_CATEGORIES,
    priorities: MAINTENANCE_PRIORITIES,
    statuses: MAINTENANCE_STATUSES,
    summary: {
      total: records.length,
      reported: pendingCount,
      activeRepairs: activeCount,
      completed: completedCount,
      totalSpend: Number(totalActualCost.toFixed(2)),
    },
    permissions: {
      canReport: true,
      canManage: isAdmin,
    },
  })
}

export async function createMaintenanceRequest(req, res) {
  const user = req.user
  const body = req.body || {}
  const propertyName = String(body.propertyName || '').trim()
  const issueTitle = String(body.issueTitle || '').trim()
  const location = String(body.location || '').trim()
  const category = VALID_CATEGORY_SET.has(String(body.category || '').trim())
    ? String(body.category).trim()
    : 'Building & Civil'
  const priority = VALID_PRIORITY_SET.has(String(body.priority || '').trim())
    ? String(body.priority).trim()
    : 'Medium'
  const description = String(body.description || '').trim()
  const reportedDate = /^\d{4}-\d{2}-\d{2}$/.test(String(body.reportedDate || '').trim())
    ? String(body.reportedDate).trim()
    : new Date().toISOString().slice(0, 10)
  const targetDate = /^\d{4}-\d{2}-\d{2}$/.test(String(body.targetDate || '').trim())
    ? String(body.targetDate).trim()
    : ''
  const estimatedCost = Math.max(0, Number(body.estimatedCost || 0) || 0)

  let branchId = String(body.branchId || user.branchId || '1').trim()
  if (branchId === 'all' || !validBranchId(branchId)) branchId = '1'
  if (isBranchScoped(user)) {
    if (body.branchId && String(body.branchId) !== 'all' && String(body.branchId) !== String(user.branchId)) {
      return res.status(403).json({ message: 'You can only report maintenance for your assigned campus.' })
    }
    branchId = String(user.branchId)
  }

  if (!propertyName || !issueTitle) {
    return res.status(400).json({ message: 'Property / Asset name and Issue title are required.' })
  }

  const id = `MNT-${Date.now()}-${crypto.randomBytes(3).toString('hex')}`
  // Every submitted maintenance request starts at 'Reported' (Pending Admin approval & assignment)
  await db.execute(
    `INSERT INTO property_maintenance (
       id, branch_id, property_name, category, location, issue_title, description,
       priority, reported_date, target_date, estimated_cost, actual_cost,
       status, reported_by_user_id, reported_by_name, reported_by_role
     ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0, 'Reported', ?, ?, ?)`,
    [
      id,
      branchId,
      propertyName.slice(0, 200),
      category,
      location.slice(0, 200),
      issueTitle.slice(0, 200),
      description,
      priority,
      reportedDate,
      targetDate,
      estimatedCost,
      user.id || null,
      String(user.displayName || user.email || 'Staff').slice(0, 160),
      String(user.role || 'teacher'),
    ],
  )

  const created = await get('SELECT * FROM property_maintenance WHERE id = ? LIMIT 1', [id])
  return res.status(201).json({ record: serializeMaintenance(created) })
}

export async function updateMaintenanceWorkflow(req, res) {
  const user = req.user
  const id = String(req.params.id || '').trim()
  const body = req.body || {}

  const existing = await get('SELECT * FROM property_maintenance WHERE id = ? LIMIT 1', [id])
  if (!existing) return res.status(404).json({ message: 'Maintenance record not found.' })

  if (isBranchScoped(user) && String(existing.branch_id) !== String(user.branchId)) {
    return res.status(403).json({ message: 'You cannot manage maintenance records from another campus.' })
  }

  const nextStatus = body.status ? String(body.status).trim() : String(existing.status)
  if (!VALID_STATUS_SET.has(nextStatus)) {
    return res.status(400).json({ message: 'Invalid maintenance status.' })
  }
  if (nextStatus !== existing.status) {
    const allowedNext = ALLOWED_TRANSITIONS[existing.status] || new Set()
    if (!allowedNext.has(nextStatus)) {
      return res.status(409).json({
        message: `Cannot transition maintenance record from ${existing.status} to ${nextStatus}.`,
      })
    }
  }

  const assignedToEmployeeId = body.assignedToEmployeeId !== undefined
    ? String(body.assignedToEmployeeId || '').trim()
    : String(existing.assigned_to_employee_id || '')
  let assignedToName = body.assignedToName !== undefined
    ? String(body.assignedToName || '').trim()
    : String(existing.assigned_to_name || '')
  if (assignedToEmployeeId && !assignedToName) {
    const empRow = await get('SELECT record_data FROM employees WHERE id = ? LIMIT 1', [assignedToEmployeeId])
    const parsedEmp = empRow ? parseAdmissionData(empRow.record_data) : null
    if (parsedEmp?.name) assignedToName = String(parsedEmp.name)
  }

  const vendorName = body.vendorName !== undefined ? String(body.vendorName || '').trim() : String(existing.vendor_name || '')
  const vendorPhone = body.vendorPhone !== undefined ? String(body.vendorPhone || '').trim() : String(existing.vendor_phone || '')
  const estimatedCost = body.estimatedCost !== undefined ? Math.max(0, Number(body.estimatedCost || 0) || 0) : Number(existing.estimated_cost || 0)
  const actualCost = body.actualCost !== undefined ? Math.max(0, Number(body.actualCost || 0) || 0) : Number(existing.actual_cost || 0)
  const targetDate = body.targetDate !== undefined ? String(body.targetDate || '').trim() : String(existing.target_date || '')
  const completionNotes = body.completionNotes !== undefined ? String(body.completionNotes || '').trim() : String(existing.completion_notes || '')
  const priority = body.priority && VALID_PRIORITY_SET.has(String(body.priority).trim())
    ? String(body.priority).trim()
    : String(existing.priority || 'Medium')

  const reviewerName = String(user.displayName || user.email || 'Admin').slice(0, 160)
  const approvedByName = existing.approved_by_name || (nextStatus !== 'Reported' ? reviewerName : '')

  await db.execute(
    `UPDATE property_maintenance
     SET priority = ?,
         target_date = ?,
         estimated_cost = ?,
         actual_cost = ?,
         assigned_to_employee_id = ?,
         assigned_to_name = ?,
         vendor_name = ?,
         vendor_phone = ?,
         status = ?,
         approved_by_name = ?,
         completion_notes = ?,
         completed_at = CASE WHEN ? = 'Completed' AND completed_at IS NULL THEN NOW() ELSE completed_at END,
         verified_at = CASE WHEN ? = 'Verified' THEN NOW() ELSE verified_at END
     WHERE id = ?`,
    [
      priority,
      targetDate,
      estimatedCost,
      actualCost,
      assignedToEmployeeId,
      assignedToName.slice(0, 160),
      vendorName.slice(0, 160),
      vendorPhone.slice(0, 40),
      nextStatus,
      approvedByName,
      completionNotes,
      nextStatus,
      nextStatus,
      id,
    ],
  )

  const updated = await get('SELECT * FROM property_maintenance WHERE id = ? LIMIT 1', [id])
  return res.json({ record: serializeMaintenance(updated) })
}

export async function removeMaintenanceRequest(req, res) {
  const user = req.user
  const id = String(req.params.id || '').trim()
  const existing = await get('SELECT * FROM property_maintenance WHERE id = ? LIMIT 1', [id])
  if (!existing) return res.status(404).json({ message: 'Maintenance record not found.' })

  if (isBranchScoped(user) && String(existing.branch_id) !== String(user.branchId)) {
    return res.status(403).json({ message: 'You cannot delete maintenance records from another campus.' })
  }

  const isAdmin = user.role === ROLES.SUPER_ADMIN || user.role === ROLES.ADMIN
  const isOwnerReported = existing.status === 'Reported' && Number(existing.reported_by_user_id) === Number(user.id)
  if (!isAdmin && !isOwnerReported) {
    return res.status(403).json({ message: 'Only Admin or the reporting staff (while status is Reported) can delete this record.' })
  }
  if (existing.status === 'Completed' || existing.status === 'Verified') {
    return res.status(409).json({ message: 'Completed or Verified maintenance records cannot be deleted.' })
  }

  await db.execute('DELETE FROM property_maintenance WHERE id = ?', [id])
  return res.status(204).end()
}
