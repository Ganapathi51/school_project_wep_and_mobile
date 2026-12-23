import crypto from 'node:crypto'
import { db } from '../db.js'
import { isBranchScoped, ROLES } from '../auth/roles.js'
import { moduleCatalog } from '../../seed-data/settingsData.js'
import { checkBranchAccess } from '../middleware/auth.js'
import { loadAcademicCatalog, parseAdmissionData, validBranchId } from '../utils/helpers.js'
import { buildTerm2WorkbookTemplate, CARE_TAKER_DEFAULT_RULES } from '../utils/staffDutyTemplates.js'
import { createNotificationRecord } from './notificationsController.js'

const VALID_PRIORITIES = new Set(['Low', 'Medium', 'High', 'Urgent'])
const VALID_STATUSES = new Set(['Pending', 'In Progress', 'Completed'])

function serializeDutyRow(row) {
  return {
    id: String(row.id),
    branchId: String(row.branch_id || '1'),
    employeeId: String(row.employee_id || ''),
    employeeName: String(row.employee_name || ''),
    title: String(row.title || ''),
    dutyType: String(row.duty_type || 'General Duty'),
    description: String(row.description || ''),
    priority: VALID_PRIORITIES.has(String(row.priority || '')) ? String(row.priority) : 'Medium',
    dueDate: String(row.due_date || ''),
    timeSlot: String(row.time_slot || ''),
    status: VALID_STATUSES.has(String(row.status || '')) ? String(row.status) : 'Pending',
    remarks: String(row.remarks || ''),
    assignedBy: String(row.assigned_by || ''),
    assignedByRole: String(row.assigned_by_role || 'super_admin'),
    createdAt: row.created_at ? new Date(row.created_at).toISOString() : new Date().toISOString(),
    updatedAt: row.updated_at ? new Date(row.updated_at).toISOString() : new Date().toISOString(),
  }
}

export async function isStaffDutiesEnabled(executor = db) {
  const [rows] = await executor.query(
    "SELECT record_data FROM system_settings_collections WHERE collection_key = 'modules' LIMIT 1",
  )
  if (!rows.length) {
    const def = moduleCatalog.find((m) => m.id === 'staff_duties')
    return def ? Boolean(def.enabled) : true
  }
  const modules = parseAdmissionData(rows[0].record_data)
  if (!Array.isArray(modules)) return true
  const found = modules.find((m) => String(m?.id || '') === 'staff_duties')
  if (!found) return true
  return Boolean(found.enabled)
}

async function loadActiveStaffList(req) {
  const [empRows] = await db.query('SELECT id, employee_id, branch_id, record_data FROM employees')
  const list = empRows
    .map((r) => {
      const meta = parseAdmissionData(r.record_data) || {}
      return {
        id: String(r.id || meta.id || ''),
        employeeId: String(r.employee_id || meta.employeeId || r.id || ''),
        name: String(meta.name || ''),
        role: String(meta.role || 'Staff'),
        branchId: String(r.branch_id || meta.branchId || '1'),
        status: String(meta.status || 'Active'),
        trashed: Boolean(meta.trashed),
      }
    })
    .filter((e) => !e.trashed && e.status !== 'Deactivated' && e.status !== 'Inactive' && e.name)

  if (isBranchScoped(req.user)) {
    return list.filter((e) => e.branchId === req.user.branchId)
  }
  return list
}

async function ensureDutySheetsTable() {
  await db.query(`
    CREATE TABLE IF NOT EXISTS staff_duty_sheets (
      sheet_key VARCHAR(120) NOT NULL PRIMARY KEY,
      branch_id VARCHAR(32) NOT NULL DEFAULT '1',
      sheet_type VARCHAR(32) NOT NULL DEFAULT 'roster',
      sheet_date VARCHAR(24) NOT NULL DEFAULT '',
      record_data LONGTEXT NOT NULL,
      updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
      INDEX staff_duty_sheets_branch_idx (branch_id, sheet_type, sheet_date)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
  `)
}

function emptyWorkbookForBranch(branchId) {
  return {
    branchId: String(branchId || '1'),
    term: 'TERM 2',
    rosterSlots: [],
    caretakers: [],
    caretakerAreas: [],
    washroomRounds: [],
    kgCare: [],
    caretakerRules: [...CARE_TAKER_DEFAULT_RULES],
    isTemplateLoaded: false,
  }
}

function emptyDailyLog(dateStr) {
  return {
    date: dateStr,
    rosterChecks: {},
    caretakerAreaChecks: {},
    washroomRoundChecks: {},
    principalSignOff: {
      signed: false,
      signedBy: '',
      signedAt: '',
      note: '',
    },
  }
}

async function resolveWorkbookBranchId(req, branches) {
  if (isBranchScoped(req.user)) {
    return String(req.user.branchId || '1')
  }
  const requested = String(req.query?.branchId || req.body?.branchId || 'all').trim()
  if (requested && requested !== 'all' && validBranchId(requested)) {
    return requested
  }
  const firstReal = (branches || []).find((b) => String(b.id) !== 'all')
  return String(firstReal?.id || '1')
}

async function loadWorkbookBundle(branchId, dateStr) {
  await ensureDutySheetsTable()
  const cleanBranch = String(branchId || '1')
  const cleanDate = /^\d{4}-\d{2}-\d{2}$/.test(String(dateStr || ''))
    ? String(dateStr)
    : new Date().toISOString().slice(0, 10)

  const rosterKey = `roster_${cleanBranch}`
  const logKey = `daily_${cleanBranch}_${cleanDate}`
  const [rows] = await db.query(
    'SELECT sheet_key, record_data FROM staff_duty_sheets WHERE sheet_key IN (?, ?)',
    [rosterKey, logKey],
  )
  const map = Object.fromEntries(rows.map((r) => [r.sheet_key, parseAdmissionData(r.record_data)]))
  const rawRoster = map[rosterKey]
  const workbook = rawRoster
    ? {
        ...emptyWorkbookForBranch(cleanBranch),
        ...rawRoster,
        branchId: cleanBranch,
        isTemplateLoaded: true,
      }
    : emptyWorkbookForBranch(cleanBranch)
  const dailyLog = {
    ...emptyDailyLog(cleanDate),
    ...(map[logKey] || {}),
    date: cleanDate,
  }
  return { ...workbook, dailyLog }
}

export async function bootstrap(req, res) {
  const enabled = await isStaffDutiesEnabled(db)
  const role = req.user?.role
  const canManage = role === ROLES.SUPER_ADMIN || role === ROLES.ADMIN
  const canToggleFeature = role === ROLES.SUPER_ADMIN
  const catalog = await loadAcademicCatalog()
  const employees = await loadActiveStaffList(req)
  const workbookBranchId = await resolveWorkbookBranchId(req, catalog.branches)
  const requestedDate = String(req.query?.date || new Date().toISOString().slice(0, 10)).slice(0, 10)

  if (!enabled) {
    return res.json({
      enabled: false,
      canManage,
      canToggleFeature,
      duties: [],
      employees: canManage ? employees : [],
      branches: catalog.branches,
      workbook: emptyWorkbookForBranch(workbookBranchId),
      message: 'Staff Duties feature is currently disabled by Super Admin.',
    })
  }

  let rows
  const requestedBranch = String(req.query?.branchId || 'all').trim()

  if (role === ROLES.TEACHER || role === ROLES.ARABIC_STAFF) {
    const myEmp = employees.find(
      (e) => e.id === String(req.user.employeeId || '') || e.employeeId === String(req.user.employeeId || ''),
    )
    const idA = String(req.user.employeeId || '__none__')
    const idB = String(myEmp?.employeeId || idA)
    const userBranch = String(req.user.branchId || myEmp?.branchId || '1')
    ;[rows] = await db.query(
      `SELECT * FROM staff_duties
       WHERE (employee_id IN (?, ?) OR (employee_id = 'ALL' AND branch_id = ?))
       ORDER BY FIELD(status, 'Pending', 'In Progress', 'Completed'), due_date ASC, created_at DESC`,
      [idA, idB, userBranch],
    )
  } else if (isBranchScoped(req.user)) {
    ;[rows] = await db.query(
      `SELECT * FROM staff_duties
       WHERE branch_id = ?
       ORDER BY FIELD(status, 'Pending', 'In Progress', 'Completed'), due_date ASC, created_at DESC`,
      [req.user.branchId],
    )
  } else if (requestedBranch && requestedBranch !== 'all' && validBranchId(requestedBranch)) {
    ;[rows] = await db.query(
      `SELECT * FROM staff_duties
       WHERE branch_id = ?
       ORDER BY FIELD(status, 'Pending', 'In Progress', 'Completed'), due_date ASC, created_at DESC`,
      [requestedBranch],
    )
  } else {
    ;[rows] = await db.query(
      `SELECT * FROM staff_duties
       ORDER BY FIELD(status, 'Pending', 'In Progress', 'Completed'), due_date ASC, created_at DESC`,
    )
  }

  const workbook = await loadWorkbookBundle(workbookBranchId, requestedDate).catch(() =>
    emptyWorkbookForBranch(workbookBranchId),
  )

  return res.json({
    enabled: true,
    canManage,
    canToggleFeature,
    duties: rows.map(serializeDutyRow),
    employees: canManage ? employees : [],
    branches: catalog.branches,
    workbook,
  })
}

export async function toggleFeature(req, res) {
  if (req.user?.role !== ROLES.SUPER_ADMIN) {
    return res.status(403).json({ message: 'Only the Super Admin can enable or disable Staff Duties.' })
  }
  const body = req.body || {}
  if (typeof body.enabled !== 'boolean') {
    return res.status(400).json({ message: 'Boolean "enabled" value is required.' })
  }
  const enabled = body.enabled

  const [rows] = await db.query(
    "SELECT record_data FROM system_settings_collections WHERE collection_key = 'modules' LIMIT 1",
  )
  let modules = rows.length ? parseAdmissionData(rows[0].record_data) : [...moduleCatalog]
  if (!Array.isArray(modules)) modules = [...moduleCatalog]

  const baseCatalogMap = new Map(moduleCatalog.map((m) => [m.id, m]))
  const existingIds = new Set(modules.map((m) => String(m?.id || '')))
  for (const def of moduleCatalog) {
    if (!existingIds.has(def.id)) modules.push({ ...def })
  }

  let updated = false
  modules = modules.map((mod) => {
    if (String(mod?.id || '') === 'staff_duties') {
      updated = true
      return { ...(baseCatalogMap.get('staff_duties') || {}), ...mod, enabled }
    }
    return mod
  })
  if (!updated) {
    const def = baseCatalogMap.get('staff_duties') || {
      id: 'staff_duties',
      name: 'Staff Duties',
      icon: 'CheckSquare',
      category: 'Administration',
      description: 'Manual assignment and tracking of staff duties and campus tasks.',
    }
    modules.push({ ...def, enabled })
  }

  await db.execute(
    'INSERT INTO system_settings_collections (collection_key, record_data) VALUES (?, ?) ON DUPLICATE KEY UPDATE record_data = VALUES(record_data)',
    ['modules', JSON.stringify(modules)],
  )

  return res.json({ ok: true, enabled })
}

export async function createDuty(req, res) {
  const enabled = await isStaffDutiesEnabled(db)
  if (!enabled) {
    return res.status(403).json({
      message: 'Staff Duties feature is currently disabled by Super Admin.',
    })
  }

  const body = req.body || {}
  const title = String(body.title || '').trim()
  const employeeIdRaw = String(body.employeeId || '').trim()
  if (!title) {
    return res.status(400).json({ message: 'Duty title is required.' })
  }
  if (!employeeIdRaw) {
    return res.status(400).json({ message: 'Please select a staff member to assign this duty.' })
  }

  const employees = await loadActiveStaffList(req)
  const matchedEmp = employeeIdRaw === 'ALL'
    ? null
    : employees.find((e) => e.id === employeeIdRaw || e.employeeId === employeeIdRaw)

  if (employeeIdRaw !== 'ALL' && !matchedEmp) {
    return res.status(404).json({ message: 'Selected active staff member not found.' })
  }

  const requestedBranch = isBranchScoped(req.user)
    ? req.user.branchId
    : String(body.branchId && body.branchId !== 'all' ? body.branchId : (matchedEmp?.branchId || '1'))

  if (!validBranchId(requestedBranch)) {
    return res.status(400).json({ message: 'Valid branchId is required.' })
  }
  const branchCheck = checkBranchAccess(req.user, requestedBranch)
  if (!branchCheck.allowed) {
    return res.status(403).json({ message: 'You cannot assign duties to staff in another branch.' })
  }

  const id = String(body.id || `DUTY-${Date.now().toString(36)}-${crypto.randomBytes(2).toString('hex')}`).slice(0, 80)
  const employeeId = matchedEmp ? matchedEmp.id : 'ALL'
  const employeeName = matchedEmp ? matchedEmp.name : 'All Branch Staff'
  const dutyType = String(body.dutyType || 'General Duty').trim().slice(0, 80) || 'General Duty'
  const description = String(body.description || '').trim()
  const priority = VALID_PRIORITIES.has(String(body.priority || '')) ? String(body.priority) : 'Medium'
  const dueDate = String(body.dueDate || new Date().toISOString().slice(0, 10)).trim().slice(0, 24)
  const timeSlot = String(body.timeSlot || '').trim().slice(0, 64)
  const status = VALID_STATUSES.has(String(body.status || '')) ? String(body.status) : 'Pending'
  const remarks = String(body.remarks || '').trim()
  const assignedBy = String(req.user?.displayName || req.user?.email || 'Admin').slice(0, 160)
  const assignedByRole = String(req.user?.role || 'super_admin').slice(0, 32)

  await db.execute(
    `INSERT INTO staff_duties
      (id, branch_id, employee_id, employee_name, title, duty_type, description, priority, due_date, time_slot, status, remarks, assigned_by, assigned_by_role)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      id,
      requestedBranch,
      employeeId,
      employeeName,
      title.slice(0, 200),
      dutyType,
      description,
      priority,
      dueDate,
      timeSlot,
      status,
      remarks,
      assignedBy,
      assignedByRole,
    ],
  )

  await createNotificationRecord(db, {
    studentId: '',
    admissionNo: '',
    branchId: requestedBranch,
    roleScope: 'staff',
    title: `Staff Duty Assigned: ${title.slice(0, 120)}`,
    message: `${employeeName} assigned "${title}" (${dutyType}, Priority: ${priority})${dueDate ? ` on ${dueDate}` : ''}.`,
    type: 'notice',
    category: 'staff_duty',
    statusTag: priority,
    payload: { dutyId: id, employeeId, employeeName, dutyType, priority, dueDate },
  }).catch(() => {})

  const [savedRows] = await db.query('SELECT * FROM staff_duties WHERE id = ? LIMIT 1', [id])
  return res.status(201).json({ duty: serializeDutyRow(savedRows[0]) })
}

export async function updateDuty(req, res) {
  const enabled = await isStaffDutiesEnabled(db)
  if (!enabled) {
    return res.status(403).json({
      message: 'Staff Duties feature is currently disabled by Super Admin.',
    })
  }

  const id = String(req.params.id || '').trim()
  const [rows] = await db.query('SELECT * FROM staff_duties WHERE id = ? LIMIT 1', [id])
  if (!rows.length) {
    return res.status(404).json({ message: 'Staff duty not found.' })
  }
  const existing = rows[0]
  const branchCheck = checkBranchAccess(req.user, existing.branch_id)
  if (!branchCheck.allowed) {
    return res.status(403).json({ message: 'You cannot modify duties from another branch.' })
  }

  const body = req.body || {}
  const role = req.user?.role

  if (role === ROLES.TEACHER || role === ROLES.ARABIC_STAFF) {
    const empId = String(req.user?.employeeId || '')
    if (
      String(existing.employee_id) !== empId &&
      String(existing.employee_id) !== 'ALL'
    ) {
      return res.status(403).json({ message: 'You can only update duties assigned to you.' })
    }
    const nextStatus = VALID_STATUSES.has(String(body.status || ''))
      ? String(body.status)
      : String(existing.status)
    const nextRemarks = body.remarks === undefined ? String(existing.remarks || '') : String(body.remarks || '').trim()
    await db.execute('UPDATE staff_duties SET status = ?, remarks = ? WHERE id = ?', [nextStatus, nextRemarks, id])
    const [updatedRows] = await db.query('SELECT * FROM staff_duties WHERE id = ? LIMIT 1', [id])
    return res.json({ duty: serializeDutyRow(updatedRows[0]) })
  }

  const nextTitle = body.title === undefined ? existing.title : String(body.title || '').trim()
  if (!nextTitle) {
    return res.status(400).json({ message: 'Duty title cannot be empty.' })
  }

  let nextEmployeeId = String(existing.employee_id)
  let nextEmployeeName = String(existing.employee_name)
  if (body.employeeId !== undefined) {
    const rawEmp = String(body.employeeId || '').trim()
    if (rawEmp === 'ALL') {
      nextEmployeeId = 'ALL'
      nextEmployeeName = 'All Branch Staff'
    } else {
      const employees = await loadActiveStaffList(req)
      const matched = employees.find((e) => e.id === rawEmp || e.employeeId === rawEmp)
      if (!matched) {
        return res.status(404).json({ message: 'Selected staff member not found.' })
      }
      nextEmployeeId = matched.id
      nextEmployeeName = matched.name
    }
  }

  const nextStatus = body.status === undefined
    ? existing.status
    : (VALID_STATUSES.has(String(body.status)) ? String(body.status) : existing.status)
  const nextPriority = body.priority === undefined
    ? existing.priority
    : (VALID_PRIORITIES.has(String(body.priority)) ? String(body.priority) : existing.priority)
  const nextDutyType = body.dutyType === undefined ? existing.duty_type : String(body.dutyType || 'General Duty').trim().slice(0, 80)
  const nextDesc = body.description === undefined ? existing.description : String(body.description || '').trim()
  const nextDueDate = body.dueDate === undefined ? existing.due_date : String(body.dueDate || '').trim().slice(0, 24)
  const nextTimeSlot = body.timeSlot === undefined ? existing.time_slot : String(body.timeSlot || '').trim().slice(0, 64)
  const nextRemarks = body.remarks === undefined ? existing.remarks : String(body.remarks || '').trim()

  await db.execute(
    `UPDATE staff_duties
     SET employee_id = ?, employee_name = ?, title = ?, duty_type = ?, description = ?, priority = ?, due_date = ?, time_slot = ?, status = ?, remarks = ?
     WHERE id = ?`,
    [
      nextEmployeeId,
      nextEmployeeName,
      nextTitle.slice(0, 200),
      nextDutyType,
      nextDesc,
      nextPriority,
      nextDueDate,
      nextTimeSlot,
      nextStatus,
      nextRemarks,
      id,
    ],
  )
  const [updatedRows] = await db.query('SELECT * FROM staff_duties WHERE id = ? LIMIT 1', [id])
  return res.json({ duty: serializeDutyRow(updatedRows[0]) })
}

export async function removeDuty(req, res) {
  const enabled = await isStaffDutiesEnabled(db)
  if (!enabled) {
    return res.status(403).json({
      message: 'Staff Duties feature is currently disabled by Super Admin.',
    })
  }

  const id = String(req.params.id || '').trim()
  const [rows] = await db.query('SELECT * FROM staff_duties WHERE id = ? LIMIT 1', [id])
  if (!rows.length) {
    return res.status(404).json({ message: 'Staff duty not found.' })
  }
  const branchCheck = checkBranchAccess(req.user, rows[0].branch_id)
  if (!branchCheck.allowed) {
    return res.status(403).json({ message: 'You cannot delete duties from another branch.' })
  }

  await db.execute('DELETE FROM staff_duties WHERE id = ?', [id])
  return res.status(204).end()
}

export async function saveWorkbookRoster(req, res) {
  const enabled = await isStaffDutiesEnabled(db)
  if (!enabled) {
    return res.status(403).json({ message: 'Staff Duties feature is currently disabled by Super Admin.' })
  }
  const catalog = await loadAcademicCatalog()
  const branchId = await resolveWorkbookBranchId(req, catalog.branches)
  const branchCheck = checkBranchAccess(req.user, branchId)
  if (!branchCheck.allowed) {
    return res.status(403).json({ message: 'You cannot modify duty sheets for another campus.' })
  }

  const body = req.body || {}
  const sanitizeList = (arr, limit = 250) => (Array.isArray(arr) ? arr.slice(0, limit) : [])
  const payload = {
    branchId,
    term: String(body.term || 'TERM 2').trim().slice(0, 64) || 'TERM 2',
    rosterSlots: sanitizeList(body.rosterSlots).map((slot, idx) => ({
      id: String(slot?.id || `rst-${Date.now().toString(36)}-${idx}`).slice(0, 80),
      category: String(slot?.category || 'General Duty').trim().slice(0, 80),
      checklistGroup: String(slot?.checklistGroup || slot?.category || 'General Duties').trim().slice(0, 80),
      area: String(slot?.area || '').trim().slice(0, 160),
      zone: String(slot?.zone || '').trim().slice(0, 120),
      side: String(slot?.side || '').trim().slice(0, 64),
      days: String(slot?.days || 'Daily (Mon - Sat)').trim().slice(0, 64),
      inchargeNames: String(slot?.inchargeNames || '').trim().slice(0, 240),
      alternateNames: String(slot?.alternateNames || '').trim().slice(0, 240),
      timeSlot: String(slot?.timeSlot || '').trim().slice(0, 80),
      includeInChecklist: Boolean(slot?.includeInChecklist),
    })).filter((s) => s.area),
    caretakers: sanitizeList(body.caretakers, 40)
      .map((c) => String(c || '').trim().slice(0, 80))
      .filter(Boolean),
    caretakerAreas: sanitizeList(body.caretakerAreas).map((a, idx) => ({
      id: String(a?.id || `ct-${Date.now().toString(36)}-${idx}`).slice(0, 80),
      caretaker: String(a?.caretaker || '').trim().slice(0, 80),
      taskLabel: String(a?.taskLabel || '').trim().slice(0, 140),
      floor: String(a?.floor || '').trim().slice(0, 80),
    })).filter((a) => a.caretaker && a.taskLabel),
    washroomRounds: sanitizeList(body.washroomRounds, 24).map((w, idx) => ({
      id: String(w?.id || `wr-${Date.now().toString(36)}-${idx}`).slice(0, 80),
      timeSlot: String(w?.timeSlot || '').trim().slice(0, 40),
      groundFloorStaff: String(w?.groundFloorStaff || '').trim().slice(0, 120),
      secondFloorStaff: String(w?.secondFloorStaff || '').trim().slice(0, 120),
    })).filter((w) => w.timeSlot),
    kgCare: sanitizeList(body.kgCare, 40).map((k, idx) => ({
      id: String(k?.id || `kg-${Date.now().toString(36)}-${idx}`).slice(0, 80),
      classGroup: String(k?.classGroup || '').trim().slice(0, 80),
      caretaker: String(k?.caretaker || '').trim().slice(0, 80),
    })).filter((k) => k.classGroup),
    caretakerRules: sanitizeList(body.caretakerRules, 50)
      .map((r) => String(r || '').trim().slice(0, 300))
      .filter(Boolean),
    updatedBy: String(req.user?.displayName || req.user?.email || 'Admin'),
    updatedAt: new Date().toISOString(),
  }

  await ensureDutySheetsTable()
  const sheetKey = `roster_${branchId}`
  await db.execute(
    `INSERT INTO staff_duty_sheets (sheet_key, branch_id, sheet_type, sheet_date, record_data)
     VALUES (?, ?, 'roster', '', ?)
     ON DUPLICATE KEY UPDATE record_data = VALUES(record_data)`,
    [sheetKey, branchId, JSON.stringify(payload)],
  )
  const dateStr = String(body.date || req.query?.date || new Date().toISOString().slice(0, 10)).slice(0, 10)
  const workbook = await loadWorkbookBundle(branchId, dateStr)
  return res.json({ workbook })
}

export async function loadWorkbookTemplate(req, res) {
  const enabled = await isStaffDutiesEnabled(db)
  if (!enabled) {
    return res.status(403).json({ message: 'Staff Duties feature is currently disabled by Super Admin.' })
  }
  const catalog = await loadAcademicCatalog()
  const branchId = await resolveWorkbookBranchId(req, catalog.branches)
  const branchCheck = checkBranchAccess(req.user, branchId)
  if (!branchCheck.allowed) {
    return res.status(403).json({ message: 'You cannot load duty templates for another campus.' })
  }

  const template = buildTerm2WorkbookTemplate(branchId)
  const payload = {
    branchId,
    ...template,
    updatedBy: String(req.user?.displayName || req.user?.email || 'Admin'),
    updatedAt: new Date().toISOString(),
  }
  await ensureDutySheetsTable()
  await db.execute(
    `INSERT INTO staff_duty_sheets (sheet_key, branch_id, sheet_type, sheet_date, record_data)
     VALUES (?, ?, 'roster', '', ?)
     ON DUPLICATE KEY UPDATE record_data = VALUES(record_data)`,
    [`roster_${branchId}`, branchId, JSON.stringify(payload)],
  )
  const dateStr = String(req.body?.date || req.query?.date || new Date().toISOString().slice(0, 10)).slice(0, 10)
  const workbook = await loadWorkbookBundle(branchId, dateStr)
  return res.status(201).json({ workbook })
}

export async function updateWorkbookDailyLog(req, res) {
  const enabled = await isStaffDutiesEnabled(db)
  if (!enabled) {
    return res.status(403).json({ message: 'Staff Duties feature is currently disabled by Super Admin.' })
  }
  const catalog = await loadAcademicCatalog()
  const branchId = await resolveWorkbookBranchId(req, catalog.branches)
  const branchCheck = checkBranchAccess(req.user, branchId)
  if (!branchCheck.allowed) {
    return res.status(403).json({ message: 'You cannot update daily duty logs for another campus.' })
  }

  const body = req.body || {}
  const dateStr = /^\d{4}-\d{2}-\d{2}$/.test(String(body.date || ''))
    ? String(body.date)
    : new Date().toISOString().slice(0, 10)

  await ensureDutySheetsTable()
  const logKey = `daily_${branchId}_${dateStr}`
  const [rows] = await db.query('SELECT record_data FROM staff_duty_sheets WHERE sheet_key = ? LIMIT 1', [logKey])
  const currentLog = {
    ...emptyDailyLog(dateStr),
    ...(rows[0] ? parseAdmissionData(rows[0].record_data) : {}),
    date: dateStr,
  }

  const actorName = String(req.user?.displayName || req.user?.email || 'Staff').trim()
  const nowTime = new Date().toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', hour12: true })
  const section = String(body.section || '').trim()
  const itemKey = String(body.itemKey || '').trim().slice(0, 120)
  const status = ['Pending', 'Done', 'Not Done'].includes(String(body.status || ''))
    ? String(body.status)
    : 'Done'

  if (section === 'principalSignOff') {
    if (req.user?.role !== ROLES.SUPER_ADMIN && req.user?.role !== ROLES.ADMIN) {
      return res.status(403).json({ message: 'Only Admin or Super Admin can sign off the Principal Checklist.' })
    }
    const signed = Boolean(body.signed)
    currentLog.principalSignOff = {
      signed,
      signedBy: signed ? actorName : '',
      signedAt: signed ? `${dateStr} ${nowTime}` : '',
      note: String(body.note || '').trim().slice(0, 240),
    }
  } else if (section === 'roster' && itemKey) {
    currentLog.rosterChecks[itemKey] = {
      status,
      signedBy: status === 'Pending' ? '' : (String(body.signedBy || '').trim() || actorName),
      signedAt: status === 'Pending' ? '' : (String(body.signedAt || '').trim() || nowTime),
      remarks: String(body.remarks || '').trim().slice(0, 200),
    }
  } else if (section === 'caretakerArea' && itemKey) {
    currentLog.caretakerAreaChecks[itemKey] = {
      status,
      checkedBy: status === 'Pending' ? '' : actorName,
      checkedAt: status === 'Pending' ? '' : nowTime,
      remarks: String(body.remarks || '').trim().slice(0, 200),
    }
  } else if (section === 'washroomRound' && itemKey) {
    currentLog.washroomRoundChecks[itemKey] = {
      status,
      staffName: String(body.staffName || '').trim() || actorName,
      signedAt: status === 'Pending' ? '' : nowTime,
      remarks: String(body.remarks || '').trim().slice(0, 200),
    }
  } else {
    return res.status(400).json({ message: 'Valid checklist section and itemKey are required.' })
  }

  await db.execute(
    `INSERT INTO staff_duty_sheets (sheet_key, branch_id, sheet_type, sheet_date, record_data)
     VALUES (?, ?, 'daily_log', ?, ?)
     ON DUPLICATE KEY UPDATE record_data = VALUES(record_data)`,
    [logKey, branchId, dateStr, JSON.stringify(currentLog)],
  )
  return res.json({ dailyLog: currentLog })
}
