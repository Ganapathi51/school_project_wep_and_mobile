import { parseAdmissionData } from './helpers.js'

const NON_TEACHING_KEYWORDS = [
  'driver',
  'caretaker',
  'transport',
  'attendance',
  'accountant',
  'receptionist',
  'office staff',
  'clerk',
  'peon',
  'watchman',
  'security',
  'cleaner',
  'helper',
  'cook',
  'nurse',
]

const ADMIN_PORTAL_ROLES = new Set(['principal', 'admin', 'director'])

export function isTeacherRole(emp) {
  return String(emp?.role || '').trim() === 'Teacher'
}

export function isEmployeeActive(emp) {
  if (!emp || emp.trashed) return false
  const status = String(emp.status || 'Active').trim()
  const accountStatus = String(emp.accountStatus || 'Active').trim()
  return status !== 'Inactive' && accountStatus !== 'Deactivated'
}

export function isActiveTeacherEmployee(emp) {
  return isTeacherRole(emp) && isEmployeeActive(emp)
}

export function isArabicStaffEmployee(emp, designationName = '') {
  const role = String(emp?.role || '').trim().toLowerCase()
  const desig = String(designationName || emp?.designationName || '').trim().toLowerCase()
  if (role === 'arabic staff' || role === 'arabic_staff' || role === 'arabic teacher') {
    return true
  }
  return role === 'teacher' && /\barabic\b/i.test(desig)
}

/**
 * Resolve the portal role for an employee record.
 * Strictly maps Arabic Staff / Arabic Teacher -> 'arabic_staff',
 * regular Teacher -> 'teacher', and Principal/Admin/Director -> 'admin'.
 * Non-teaching roles (Driver, Accountant, Receptionist, Office Staff, Caretaker, etc.)
 * return null so they never receive automatic teacher portal access.
 */
export function resolveEmployeePortalRole(record) {
  const role = String(record?.role || '').trim().toLowerCase()
  const designation = String(record?.designationName || record?.designation || '').trim().toLowerCase()

  if (NON_TEACHING_KEYWORDS.some((kw) => role.includes(kw) || designation.includes(kw))) {
    return null
  }
  if (isArabicStaffEmployee({ role }, designation)) {
    return 'arabic_staff'
  }
  if (role === 'teacher') {
    return 'teacher'
  }
  if (ADMIN_PORTAL_ROLES.has(role)) {
    return 'admin'
  }
  return null
}

export async function buildDesignationMap(dbConn) {
  const [rows] = await dbConn.query('SELECT id, record_data FROM employee_designations')
  const map = new Map()
  for (const row of rows) {
    const parsed = parseAdmissionData(row.record_data)
    if (parsed?.name) {
      map.set(String(row.id), String(parsed.name))
    }
  }
  return map
}

export async function buildLiveTeachersFromEmployees(
  dbConn,
  { branchId = null, branchScoped = false, includeInactive = false } = {},
) {
  const [desigMap, [empRows]] = await Promise.all([
    buildDesignationMap(dbConn),
    dbConn.query('SELECT id, employee_id, branch_id, record_data FROM employees ORDER BY created_at DESC'),
  ])

  const teachers = []
  const seenIds = new Set()
  const seenCodes = new Set()

  for (const row of empRows) {
    const emp = parseAdmissionData(row.record_data)
    if (!emp || emp.trashed) continue
    if (!isTeacherRole(emp)) continue
    if (!includeInactive && !isEmployeeActive(emp)) continue

    const empId = String(emp.id || row.id || '').trim()
    const empCode = String(emp.employeeId || row.employee_id || '').trim()
    const empBranchId = String(row.branch_id || emp.branchId || '').trim()

    if (!empId) continue
    if (branchScoped && branchId && empBranchId !== 'all' && empBranchId !== String(branchId)) {
      continue
    }

    const codeKey = empCode.toLowerCase()
    if (seenIds.has(empId) || (codeKey && seenCodes.has(codeKey))) continue
    seenIds.add(empId)
    if (codeKey) seenCodes.add(codeKey)

    const designationName = desigMap.get(String(emp.designationId || '')) || emp.designationName || emp.qualification || 'Teacher'

    teachers.push({
      id: empId,
      name: String(emp.name || ''),
      employeeId: empCode || empId,
      branchId: empBranchId,
      role: 'Teacher',
      designation: designationName,
      status: emp.status === 'Inactive' ? 'Inactive' : 'Active',
      accountStatus: emp.accountStatus === 'Deactivated' ? 'Deactivated' : 'Active',
      isActive: isEmployeeActive(emp),
    })
  }

  return teachers
}

/**
 * Synchronize academic_collections when an employee is deactivated, removed from Teacher role, or deleted.
 * Preserves existing allocation IDs when deactivating; cleans up dangling references on delete.
 */
export async function syncAcademicAssignmentsForEmployee(dbConn, empId, { mode = 'deactivate' } = {}) {
  const targetId = String(empId || '').trim()
  if (!targetId) return

  const [rows] = await dbConn.query(
    "SELECT collection_key, record_data FROM academic_collections WHERE collection_key IN ('teacherAllocations', 'sections', 'timetableEntries')",
  )
  if (!rows.length) return

  const stored = Object.fromEntries(rows.map((r) => [r.collection_key, parseAdmissionData(r.record_data)]))
  const updates = {}

  if (Array.isArray(stored.teacherAllocations)) {
    let changed = false
    let nextAllocations = stored.teacherAllocations
    if (mode === 'remove') {
      nextAllocations = stored.teacherAllocations.filter((item) => String(item?.teacherId || '') !== targetId)
      changed = nextAllocations.length !== stored.teacherAllocations.length
    } else {
      nextAllocations = stored.teacherAllocations.map((item) => {
        if (String(item?.teacherId || '') === targetId && item.status === 'Active') {
          changed = true
          return { ...item, status: 'Inactive' }
        }
        return item
      })
    }
    if (changed) updates.teacherAllocations = nextAllocations
  }

  const activeAllocations = updates.teacherAllocations || stored.teacherAllocations || []
  if (Array.isArray(stored.sections)) {
    let changed = false
    const nextSections = stored.sections.map((section) => {
      if (String(section?.classTeacherId || '') !== targetId) return section
      changed = true
      const replacement = activeAllocations.find(
        (alloc) =>
          String(alloc?.sectionId || '') === String(section.id) &&
          alloc.type === 'Class Teacher' &&
          alloc.status === 'Active' &&
          String(alloc?.teacherId || '') !== targetId,
      )
      return { ...section, classTeacherId: replacement ? replacement.teacherId : null }
    })
    if (changed) updates.sections = nextSections
  }

  if (Array.isArray(stored.timetableEntries)) {
    const nextTimetable = stored.timetableEntries.filter((entry) => String(entry?.teacherId || '') !== targetId)
    if (nextTimetable.length !== stored.timetableEntries.length) {
      updates.timetableEntries = nextTimetable
    }
  }

  for (const [key, value] of Object.entries(updates)) {
    await dbConn.execute(
      'INSERT INTO academic_collections (collection_key, record_data) VALUES (?, ?) ON DUPLICATE KEY UPDATE record_data = VALUES(record_data)',
      [key, JSON.stringify(value)],
    )
  }
}
