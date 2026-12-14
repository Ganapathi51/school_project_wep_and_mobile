import { db, get, run } from '../db.js'
import { isBranchScoped, ROLES } from '../auth/roles.js'
import { buildDesignationMap, isArabicStaffEmployee, isEmployeeActive } from '../utils/employeeSync.js'
import { generateArabicId, normalizeAcademicYear } from '../utils/arabicSync.js'
import { parseAdmissionData, validBranchId } from '../utils/helpers.js'

const VALID_ID = /^[a-zA-Z0-9_-]{1,64}$/

function isAdminOrSuperAdmin(user) {
  return Boolean(user && (user.role === ROLES.SUPER_ADMIN || user.role === ROLES.ADMIN))
}

function isArabicStaff(user) {
  return Boolean(user && user.role === ROLES.ARABIC_STAFF)
}

function resolveBranchScope(req, rawBranch, { requireSpecific = false } = {}) {
  const requested = String(rawBranch ?? 'all').trim() || 'all'
  if (requested !== 'all' && !validBranchId(requested)) {
    return { errorStatus: 400, message: 'Invalid branch ID.' }
  }
  if (isBranchScoped(req.user)) {
    const userBranch = String(req.user.branchId || '').trim()
    if (requested !== 'all' && requested !== userBranch) {
      return { errorStatus: 403, message: 'You do not have permission to access another campus.' }
    }
    if (requireSpecific && (!userBranch || userBranch === 'all')) {
      return { errorStatus: 400, message: 'A valid assigned branch is required.' }
    }
    return { branchId: userBranch }
  }
  if (requireSpecific && requested === 'all') {
    return { errorStatus: 400, message: 'Select a specific campus branch.' }
  }
  return { branchId: requested }
}

async function resolveAcademicYearsList(executor = db) {
  const [rows] = await executor.query(
    "SELECT record_data FROM system_settings_collections WHERE collection_key = 'sessions' LIMIT 1",
  )
  const rawSessions = rows[0] ? parseAdmissionData(rows[0].record_data) : []
  const years = Array.isArray(rawSessions)
    ? rawSessions.map((item) => normalizeAcademicYear(item?.name, '')).filter(Boolean)
    : []
  const currentRow = Array.isArray(rawSessions) ? rawSessions.find((item) => item?.isCurrent) : null
  const defaultYear = normalizeAcademicYear(currentRow?.name || years[0], '2026-2027')
  return {
    defaultYear,
    academicYears: [...new Set([defaultYear, ...years, '2026-2027', '2025-2026'])],
  }
}

async function loadBranchesMap(executor = db, user = null) {
  const [rows] = await executor.query(
    "SELECT id, code, branch_data FROM admin_branches WHERE id <> 'all' ORDER BY id ASC",
  )
  const allBranches = rows.map((row) => {
    const parsed = parseAdmissionData(row.branch_data) || {}
    return {
      id: String(row.id || parsed.id),
      name: String(parsed.name || parsed.shortName || row.id),
      shortName: String(parsed.shortName || parsed.name || row.id),
      code: String(parsed.code || row.code || row.id),
    }
  })
  const scoped = isBranchScoped(user)
    ? allBranches.filter((b) => b.id === String(user.branchId || ''))
    : allBranches
  return {
    branches: scoped,
    branchMap: new Map(allBranches.map((b) => [b.id, b])),
  }
}

async function loadStaffScope(executor, user, academicYear = '') {
  if (!isArabicStaff(user)) return null
  const empId = String(user?.employeeId || '').trim()
  if (!empId) {
    return { active: false, message: 'Your login is not linked to an employee record.', allowedClassIds: new Set(), classWideIds: new Set(), allowedSectionIds: new Set(), assignments: [] }
  }
  const [empRows] = await executor.execute('SELECT id, branch_id, record_data FROM employees WHERE id = ? LIMIT 1', [empId])
  if (!empRows.length) {
    return { active: false, message: 'Linked employee profile was not found.', allowedClassIds: new Set(), classWideIds: new Set(), allowedSectionIds: new Set(), assignments: [] }
  }
  const empData = parseAdmissionData(empRows[0].record_data)
  if (!isEmployeeActive(empData)) {
    return { active: false, message: 'Your employee account is currently inactive.', allowedClassIds: new Set(), classWideIds: new Set(), allowedSectionIds: new Set(), assignments: [] }
  }

  const branchId = String(user.branchId || empRows[0].branch_id || '').trim()
  const normalizedYear = academicYear ? normalizeAcademicYear(academicYear, '') : ''
  const [assignRows] = await executor.execute(
    `
      SELECT asa.*, ac.name AS class_name, asec.name AS section_name
      FROM arabic_staff_assignments asa
      INNER JOIN arabic_classes ac ON ac.id = asa.arabic_class_id
      LEFT JOIN arabic_sections asec ON asec.id = asa.arabic_section_id
      WHERE asa.employee_id = ?
        AND asa.branch_id = ?
        AND asa.status = 'Active'
        AND (? = '' OR asa.academic_year = '' OR asa.academic_year = ?)
    `,
    [empId, branchId, normalizedYear, normalizedYear],
  )

  const allowedClassIds = new Set()
  const classWideIds = new Set()
  const allowedSectionIds = new Set()

  for (const row of assignRows) {
    const clsId = String(row.arabic_class_id)
    allowedClassIds.add(clsId)
    if (!row.arabic_section_id) {
      classWideIds.add(clsId)
    } else {
      allowedSectionIds.add(String(row.arabic_section_id))
    }
  }

  if (classWideIds.size > 0) {
    const placeholders = [...classWideIds].map(() => '?').join(', ')
    const [secRows] = await executor.execute(
      `SELECT id FROM arabic_sections WHERE arabic_class_id IN (${placeholders}) AND branch_id = ?`,
      [...classWideIds, branchId],
    )
    for (const sr of secRows) {
      allowedSectionIds.add(String(sr.id))
    }
  }

  return {
    active: true,
    employeeId: empId,
    branchId,
    allowedClassIds,
    classWideIds,
    allowedSectionIds,
    assignments: assignRows,
  }
}

function canStaffAccessSection(staffScope, arabicClassId, arabicSectionId) {
  if (!staffScope) return true
  if (!staffScope.active) return false
  if (staffScope.classWideIds.has(String(arabicClassId))) return true
  return staffScope.allowedSectionIds.has(String(arabicSectionId))
}

function isActiveAcademicStudentRecord(student) {
  if (!student || student.trashed) return false
  const status = String(student.status || 'Active').trim()
  const accountStatus = String(student.accountStatus || 'Active').trim()
  return status !== 'Deactivated' && status !== 'Inactive' && accountStatus !== 'Deactivated'
}

export async function dashboard(req, res) {
  const scope = resolveBranchScope(req, req.query.branch)
  if (scope.errorStatus) return res.status(scope.errorStatus).json({ message: scope.message })

  const { defaultYear, academicYears } = await resolveAcademicYearsList(db)
  const academicYear = normalizeAcademicYear(req.query.academicYear, defaultYear)
  const { branches, branchMap } = await loadBranchesMap(db, req.user)
  const staffScope = await loadStaffScope(db, req.user, academicYear)
  if (staffScope && !staffScope.active) {
    return res.status(403).json({ message: staffScope.message })
  }

  const branchFilterSql = scope.branchId === 'all' ? '' : 'WHERE branch_id = ?'
  const branchParams = scope.branchId === 'all' ? [] : [scope.branchId]

  const [classRows] = await db.execute(
    `SELECT * FROM arabic_classes ${branchFilterSql} ORDER BY name ASC`,
    branchParams,
  )
  const [sectionRows] = await db.execute(
    `SELECT * FROM arabic_sections ${branchFilterSql} ORDER BY name ASC`,
    branchParams,
  )
  const [allocRows] = await db.execute(
    `
      SELECT * FROM arabic_student_allocations
      WHERE academic_year = ? AND status = 'Active'
      ${scope.branchId === 'all' ? '' : 'AND branch_id = ?'}
    `,
    scope.branchId === 'all' ? [academicYear] : [academicYear, scope.branchId],
  )
  const [staffAssignRows] = await db.execute(
    `
      SELECT * FROM arabic_staff_assignments
      WHERE status = 'Active'
      ${scope.branchId === 'all' ? '' : 'AND branch_id = ?'}
    `,
    branchParams,
  )
  const [studentRows] = await db.execute(
    `SELECT id, admission_no, branch_id, record_data FROM students ${branchFilterSql}`,
    branchParams,
  )

  const visibleClasses = staffScope
    ? classRows.filter((c) => staffScope.allowedClassIds.has(String(c.id)))
    : classRows
  const visibleSections = staffScope
    ? sectionRows.filter((s) => canStaffAccessSection(staffScope, s.arabic_class_id, s.id))
    : sectionRows
  const visibleAllocations = staffScope
    ? allocRows.filter((a) => canStaffAccessSection(staffScope, a.arabic_class_id, a.arabic_section_id))
    : allocRows

  const classMap = new Map(classRows.map((c) => [String(c.id), c]))
  const sectionFilledMap = new Map()
  const allocatedStudentIds = new Set()
  for (const alloc of allocRows) {
    allocatedStudentIds.add(String(alloc.student_id))
    const secId = String(alloc.arabic_section_id)
    sectionFilledMap.set(secId, (sectionFilledMap.get(secId) || 0) + 1)
  }

  let activeAcademicStudents = 0
  let unassignedEligibleStudents = 0
  const studentSummaryMap = new Map()
  for (const row of studentRows) {
    const rec = parseAdmissionData(row.record_data)
    if (!isActiveAcademicStudentRecord(rec)) continue
    activeAcademicStudents += 1
    const sid = String(rec.id || row.id)
    if (!allocatedStudentIds.has(sid)) {
      unassignedEligibleStudents += 1
    }
    studentSummaryMap.set(sid, {
      id: sid,
      name: String(rec.name || ''),
      admissionNo: String(rec.admissionNo || row.admission_no || sid),
      academicClass: String(rec.class || rec.classApplied || rec.className || ''),
      academicSection: String(rec.section || ''),
      branchId: String(row.branch_id),
    })
  }

  const sectionCounts = visibleSections.map((sec) => {
    const cls = classMap.get(String(sec.arabic_class_id))
    const filled = sectionFilledMap.get(String(sec.id)) || 0
    const cap = sec.capacity == null ? null : Number(sec.capacity)
    return {
      id: sec.id,
      branchId: sec.branch_id,
      branchName: branchMap.get(String(sec.branch_id))?.name || sec.branch_id,
      arabicClassId: sec.arabic_class_id,
      className: cls?.name || '',
      name: sec.name,
      code: sec.code,
      capacity: cap,
      filled,
      available: cap == null ? null : Math.max(0, cap - filled),
      status: sec.status,
    }
  })

  const uniqueActiveStaff = new Set(staffAssignRows.map((r) => String(r.employee_id))).size

  const [recentHistRows] = await db.execute(
    `
      SELECT * FROM arabic_allocation_history
      WHERE academic_year = ?
      ${scope.branchId === 'all' ? '' : 'AND branch_id = ?'}
      ORDER BY changed_at DESC
      LIMIT 30
    `,
    scope.branchId === 'all' ? [academicYear] : [academicYear, scope.branchId],
  )
  const visibleHistory = (staffScope
    ? recentHistRows.filter(
        (h) =>
          (h.new_arabic_section_id && canStaffAccessSection(staffScope, h.new_arabic_class_id, h.new_arabic_section_id)) ||
          (h.previous_arabic_section_id && canStaffAccessSection(staffScope, h.previous_arabic_class_id, h.previous_arabic_section_id)),
      )
    : recentHistRows
  ).slice(0, 10)

  const recentAllocations = [...visibleAllocations]
    .sort((a, b) => new Date(b.updated_at || b.allocated_at) - new Date(a.updated_at || a.allocated_at))
    .slice(0, 10)
    .map((alloc) => {
      const stu = studentSummaryMap.get(String(alloc.student_id))
      const cls = classMap.get(String(alloc.arabic_class_id))
      const sec = sectionRows.find((s) => String(s.id) === String(alloc.arabic_section_id))
      return {
        id: alloc.id,
        studentId: alloc.student_id,
        studentName: stu?.name || alloc.student_id,
        admissionNo: stu?.admissionNo || '',
        academicClass: stu?.academicClass || '',
        academicSection: stu?.academicSection || '',
        arabicClassId: alloc.arabic_class_id,
        arabicClassName: cls?.name || '',
        arabicSectionId: alloc.arabic_section_id,
        arabicSectionName: sec?.name || '',
        allocatedAt: alloc.allocated_at,
        updatedAt: alloc.updated_at,
      }
    })

  return res.json({
    branches,
    academicYears,
    academicYear,
    role: req.user.role,
    isStaffPortal: isArabicStaff(req.user),
    staffAssignments: staffScope ? staffScope.assignments : [],
    summary: {
      totalClasses: visibleClasses.length,
      activeClasses: visibleClasses.filter((c) => c.status === 'Active').length,
      totalSections: visibleSections.length,
      activeSections: visibleSections.filter((s) => s.status === 'Active').length,
      totalActiveArabicStudents: visibleAllocations.length,
      totalArabicStaff: staffScope ? (staffScope.assignments.length ? 1 : 0) : uniqueActiveStaff,
      activeAcademicStudents,
      unassignedEligibleStudents,
    },
    sectionCounts,
    recentAllocations,
    recentHistory: visibleHistory,
  })
}

export async function listClasses(req, res) {
  const scope = resolveBranchScope(req, req.query.branch)
  if (scope.errorStatus) return res.status(scope.errorStatus).json({ message: scope.message })

  const { defaultYear } = await resolveAcademicYearsList(db)
  const academicYear = normalizeAcademicYear(req.query.academicYear, defaultYear)
  const { branchMap } = await loadBranchesMap(db, req.user)
  const staffScope = await loadStaffScope(db, req.user, academicYear)
  if (staffScope && !staffScope.active) {
    return res.status(403).json({ message: staffScope.message })
  }

  const branchFilterSql = scope.branchId === 'all' ? '' : 'WHERE branch_id = ?'
  const branchParams = scope.branchId === 'all' ? [] : [scope.branchId]

  const [classes] = await db.execute(
    `SELECT * FROM arabic_classes ${branchFilterSql} ORDER BY name ASC`,
    branchParams,
  )
  const [sections] = await db.execute(
    `SELECT id, arabic_class_id, status FROM arabic_sections ${branchFilterSql}`,
    branchParams,
  )
  const [allocs] = await db.execute(
    `SELECT arabic_class_id FROM arabic_student_allocations WHERE academic_year = ? AND status = 'Active' ${scope.branchId === 'all' ? '' : 'AND branch_id = ?'}`,
    scope.branchId === 'all' ? [academicYear] : [academicYear, scope.branchId],
  )
  const [staffAssigns] = await db.execute(
    `SELECT arabic_class_id, employee_id FROM arabic_staff_assignments WHERE status = 'Active' ${scope.branchId === 'all' ? '' : 'AND branch_id = ?'}`,
    branchParams,
  )

  const filtered = staffScope
    ? classes.filter((c) => staffScope.allowedClassIds.has(String(c.id)))
    : classes

  const result = filtered
    .filter((c) => !req.query.status || req.query.status === 'All' || c.status === req.query.status)
    .map((c) => {
      const cid = String(c.id)
      const classStaff = new Set(
        staffAssigns.filter((a) => String(a.arabic_class_id) === cid).map((a) => String(a.employee_id)),
      )
      return {
        id: c.id,
        branchId: c.branch_id,
        branchName: branchMap.get(String(c.branch_id))?.name || c.branch_id,
        name: c.name,
        code: c.code,
        academicYear: c.academic_year || '',
        description: c.description || '',
        status: c.status,
        sectionsCount: sections.filter((s) => String(s.arabic_class_id) === cid).length,
        activeStudentsCount: allocs.filter((a) => String(a.arabic_class_id) === cid).length,
        staffCount: classStaff.size,
        createdAt: c.created_at,
        updatedAt: c.updated_at,
      }
    })

  return res.json({ classes: result })
}

export async function createClass(req, res) {
  if (!isAdminOrSuperAdmin(req.user)) {
    return res.status(403).json({ message: 'Only Admin or Super Admin can create Arabic classes.' })
  }
  const scope = resolveBranchScope(req, req.body?.branchId, { requireSpecific: true })
  if (scope.errorStatus) return res.status(scope.errorStatus).json({ message: scope.message })

  const name = String(req.body?.name || '').trim()
  if (!name || name.length > 100) {
    return res.status(400).json({ message: 'Arabic class name is required (max 100 characters).' })
  }
  const branchRow = await get("SELECT id FROM admin_branches WHERE id = ? AND id <> 'all' LIMIT 1", [scope.branchId])
  if (!branchRow) {
    return res.status(400).json({ message: 'Selected branch does not exist.' })
  }

  const id = VALID_ID.test(String(req.body?.id || '')) ? String(req.body.id) : generateArabicId('acls')
  const rawCode = String(req.body?.code || '').trim().toUpperCase().slice(0, 32)
  const code = rawCode || `ARB-${Date.now().toString(36).slice(-4).toUpperCase()}`
  const academicYear = req.body?.academicYear ? normalizeAcademicYear(req.body.academicYear, '') : ''
  const description = String(req.body?.description || '').trim().slice(0, 500)
  const status = req.body?.status === 'Inactive' ? 'Inactive' : 'Active'

  try {
    await run(
      'INSERT INTO arabic_classes (id, branch_id, name, code, academic_year, description, status) VALUES (?, ?, ?, ?, ?, ?, ?)',
      [id, scope.branchId, name, code, academicYear, description, status],
    )
    const created = await get('SELECT * FROM arabic_classes WHERE id = ?', [id])
    return res.status(201).json({ arabicClass: created })
  } catch (error) {
    if (error.code === 'ER_DUP_ENTRY') {
      return res.status(409).json({ message: `Arabic class "${name}" already exists in this branch.` })
    }
    throw error
  }
}

export async function updateClass(req, res) {
  if (!isAdminOrSuperAdmin(req.user)) {
    return res.status(403).json({ message: 'Only Admin or Super Admin can edit Arabic classes.' })
  }
  const existing = await get('SELECT * FROM arabic_classes WHERE id = ? LIMIT 1', [req.params.id])
  if (!existing) return res.status(404).json({ message: 'Arabic class not found.' })
  if (isBranchScoped(req.user) && String(existing.branch_id) !== String(req.user.branchId)) {
    return res.status(403).json({ message: 'You cannot modify Arabic classes from another campus.' })
  }

  const name = String(req.body?.name ?? existing.name).trim()
  if (!name || name.length > 100) {
    return res.status(400).json({ message: 'Arabic class name is required (max 100 characters).' })
  }
  const code = String(req.body?.code ?? existing.code).trim().toUpperCase().slice(0, 32)
  const description = String(req.body?.description ?? existing.description).trim().slice(0, 500)
  const status = req.body?.status === 'Inactive' ? 'Inactive' : 'Active'
  const academicYear =
    req.body?.academicYear !== undefined
      ? normalizeAcademicYear(req.body.academicYear, '')
      : existing.academic_year

  try {
    await run(
      'UPDATE arabic_classes SET name = ?, code = ?, academic_year = ?, description = ?, status = ? WHERE id = ?',
      [name, code, academicYear, description, status, existing.id],
    )
    const updated = await get('SELECT * FROM arabic_classes WHERE id = ?', [existing.id])
    return res.json({ arabicClass: updated })
  } catch (error) {
    if (error.code === 'ER_DUP_ENTRY') {
      return res.status(409).json({ message: `Arabic class "${name}" already exists in this branch.` })
    }
    throw error
  }
}

export async function deleteClass(req, res) {
  if (!isAdminOrSuperAdmin(req.user)) {
    return res.status(403).json({ message: 'Only Admin or Super Admin can delete Arabic classes.' })
  }
  const existing = await get('SELECT * FROM arabic_classes WHERE id = ? LIMIT 1', [req.params.id])
  if (!existing) return res.status(404).json({ message: 'Arabic class not found.' })
  if (isBranchScoped(req.user) && String(existing.branch_id) !== String(req.user.branchId)) {
    return res.status(403).json({ message: 'You cannot delete Arabic classes from another campus.' })
  }

  const [secRow, allocRow, staffRow] = await Promise.all([
    get('SELECT COUNT(*) AS cnt FROM arabic_sections WHERE arabic_class_id = ?', [existing.id]),
    get('SELECT COUNT(*) AS cnt FROM arabic_student_allocations WHERE arabic_class_id = ?', [existing.id]),
    get('SELECT COUNT(*) AS cnt FROM arabic_staff_assignments WHERE arabic_class_id = ?', [existing.id]),
  ])
  if (Number(allocRow?.cnt || 0) > 0) {
    return res.status(409).json({ message: 'Cannot delete Arabic class because student allocations reference it. Deactivate it instead.' })
  }
  if (Number(secRow?.cnt || 0) > 0) {
    return res.status(409).json({ message: 'Cannot delete Arabic class while Arabic sections exist under it. Delete or deactivate sections first.' })
  }
  if (Number(staffRow?.cnt || 0) > 0) {
    return res.status(409).json({ message: 'Cannot delete Arabic class while staff assignments reference it. Remove staff assignments first.' })
  }

  await run('DELETE FROM arabic_classes WHERE id = ?', [existing.id])
  return res.status(204).end()
}

export async function listSections(req, res) {
  const scope = resolveBranchScope(req, req.query.branch)
  if (scope.errorStatus) return res.status(scope.errorStatus).json({ message: scope.message })

  const { defaultYear } = await resolveAcademicYearsList(db)
  const academicYear = normalizeAcademicYear(req.query.academicYear, defaultYear)
  const { branchMap } = await loadBranchesMap(db, req.user)
  const staffScope = await loadStaffScope(db, req.user, academicYear)
  if (staffScope && !staffScope.active) {
    return res.status(403).json({ message: staffScope.message })
  }

  const branchFilterSql = scope.branchId === 'all' ? '' : 'WHERE s.branch_id = ?'
  const branchParams = scope.branchId === 'all' ? [] : [scope.branchId]

  const [rows] = await db.execute(
    `
      SELECT s.*, c.name AS class_name, c.status AS class_status
      FROM arabic_sections s
      INNER JOIN arabic_classes c ON c.id = s.arabic_class_id
      ${branchFilterSql}
      ORDER BY c.name ASC, s.name ASC
    `,
    branchParams,
  )

  const [allocRows] = await db.execute(
    `
      SELECT arabic_section_id, COUNT(*) AS cnt
      FROM arabic_student_allocations
      WHERE academic_year = ? AND status = 'Active'
      ${scope.branchId === 'all' ? '' : 'AND branch_id = ?'}
      GROUP BY arabic_section_id
    `,
    scope.branchId === 'all' ? [academicYear] : [academicYear, scope.branchId],
  )
  const filledMap = new Map(allocRows.map((r) => [String(r.arabic_section_id), Number(r.cnt || 0)]))

  const [assignRows] = await db.execute(
    `
      SELECT asa.arabic_class_id, asa.arabic_section_id, asa.employee_id, e.record_data
      FROM arabic_staff_assignments asa
      INNER JOIN employees e ON e.id = asa.employee_id
      WHERE asa.status = 'Active'
      ${scope.branchId === 'all' ? '' : 'AND asa.branch_id = ?'}
    `,
    branchParams,
  )

  const filtered = rows.filter((sec) => {
    if (staffScope && !canStaffAccessSection(staffScope, sec.arabic_class_id, sec.id)) return false
    if (req.query.arabicClassId && req.query.arabicClassId !== 'all' && String(sec.arabic_class_id) !== String(req.query.arabicClassId)) {
      return false
    }
    if (req.query.status && req.query.status !== 'All' && sec.status !== req.query.status) {
      return false
    }
    return true
  })

  const sections = filtered.map((sec) => {
    const filled = filledMap.get(String(sec.id)) || 0
    const cap = sec.capacity == null ? null : Number(sec.capacity)
    const staffNames = [
      ...new Set(
        assignRows
          .filter(
            (a) =>
              String(a.arabic_class_id) === String(sec.arabic_class_id) &&
              (!a.arabic_section_id || String(a.arabic_section_id) === String(sec.id)),
          )
          .map((a) => parseAdmissionData(a.record_data)?.name)
          .filter(Boolean),
      ),
    ]

    return {
      id: sec.id,
      branchId: sec.branch_id,
      branchName: branchMap.get(String(sec.branch_id))?.name || sec.branch_id,
      arabicClassId: sec.arabic_class_id,
      className: sec.class_name,
      classStatus: sec.class_status,
      name: sec.name,
      code: sec.code,
      capacity: cap,
      filled,
      available: cap == null ? null : Math.max(0, cap - filled),
      assignedStaffNames: staffNames,
      staffCount: staffNames.length,
      status: sec.status,
      createdAt: sec.created_at,
      updatedAt: sec.updated_at,
    }
  })

  return res.json({ sections })
}

export async function createSection(req, res) {
  if (!isAdminOrSuperAdmin(req.user)) {
    return res.status(403).json({ message: 'Only Admin or Super Admin can create Arabic sections.' })
  }
  const arabicClassId = String(req.body?.arabicClassId || '').trim()
  const name = String(req.body?.name || '').trim()
  if (!arabicClassId || !name || name.length > 80) {
    return res.status(400).json({ message: 'Arabic class and section name are required.' })
  }

  const parentClass = await get('SELECT * FROM arabic_classes WHERE id = ? LIMIT 1', [arabicClassId])
  if (!parentClass) {
    return res.status(400).json({ message: 'Selected Arabic class does not exist.' })
  }
  if (isBranchScoped(req.user) && String(parentClass.branch_id) !== String(req.user.branchId)) {
    return res.status(403).json({ message: 'You cannot add sections to another campus Arabic class.' })
  }
  if (req.body?.branchId && String(req.body.branchId) !== String(parentClass.branch_id)) {
    return res.status(400).json({ message: 'Arabic section branch must match its parent Arabic class branch.' })
  }

  const capRaw = req.body?.capacity
  let capacity = null
  if (capRaw !== null && capRaw !== undefined && String(capRaw).trim() !== '') {
    const parsedCap = Number(capRaw)
    if (!Number.isInteger(parsedCap) || parsedCap <= 0 || parsedCap > 10000) {
      return res.status(400).json({ message: 'Section capacity must be a positive whole number or left blank for unlimited.' })
    }
    capacity = parsedCap
  }

  const id = VALID_ID.test(String(req.body?.id || '')) ? String(req.body.id) : generateArabicId('asec')
  const code = String(req.body?.code || '').trim().toUpperCase().slice(0, 40) || `SEC-${Date.now().toString(36).slice(-4).toUpperCase()}`
  const status = req.body?.status === 'Inactive' ? 'Inactive' : 'Active'

  try {
    await run(
      'INSERT INTO arabic_sections (id, branch_id, arabic_class_id, name, code, capacity, status) VALUES (?, ?, ?, ?, ?, ?, ?)',
      [id, parentClass.branch_id, parentClass.id, name, code, capacity, status],
    )
    const created = await get('SELECT * FROM arabic_sections WHERE id = ?', [id])
    return res.status(201).json({ arabicSection: created })
  } catch (error) {
    if (error.code === 'ER_DUP_ENTRY') {
      return res.status(409).json({ message: `Arabic section "${name}" already exists under ${parentClass.name}.` })
    }
    throw error
  }
}

export async function updateSection(req, res) {
  if (!isAdminOrSuperAdmin(req.user)) {
    return res.status(403).json({ message: 'Only Admin or Super Admin can edit Arabic sections.' })
  }
  const existing = await get('SELECT * FROM arabic_sections WHERE id = ? LIMIT 1', [req.params.id])
  if (!existing) return res.status(404).json({ message: 'Arabic section not found.' })
  if (isBranchScoped(req.user) && String(existing.branch_id) !== String(req.user.branchId)) {
    return res.status(403).json({ message: 'You cannot modify Arabic sections from another campus.' })
  }

  const name = String(req.body?.name ?? existing.name).trim()
  if (!name || name.length > 80) {
    return res.status(400).json({ message: 'Arabic section name is required.' })
  }
  const code = String(req.body?.code ?? existing.code).trim().toUpperCase().slice(0, 40)
  const status = req.body?.status === 'Inactive' ? 'Inactive' : 'Active'

  let capacity = existing.capacity
  if (req.body?.capacity !== undefined) {
    const capRaw = req.body.capacity
    if (capRaw === null || capRaw === '' || String(capRaw).trim() === '') {
      capacity = null
    } else {
      const parsedCap = Number(capRaw)
      if (!Number.isInteger(parsedCap) || parsedCap <= 0 || parsedCap > 10000) {
        return res.status(400).json({ message: 'Section capacity must be a positive whole number or blank for unlimited.' })
      }
      const [maxRows] = await db.execute(
        "SELECT COALESCE(MAX(year_cnt), 0) AS max_filled FROM (SELECT COUNT(*) AS year_cnt FROM arabic_student_allocations WHERE arabic_section_id = ? AND status = 'Active' GROUP BY academic_year) t",
        [existing.id],
      )
      const maxFilled = Number(maxRows[0]?.max_filled || 0)
      if (parsedCap < maxFilled) {
        return res.status(409).json({
          message: `Cannot reduce capacity below currently allocated students (${maxFilled}).`,
        })
      }
      capacity = parsedCap
    }
  }

  try {
    await run(
      'UPDATE arabic_sections SET name = ?, code = ?, capacity = ?, status = ? WHERE id = ?',
      [name, code, capacity, status, existing.id],
    )
    const updated = await get('SELECT * FROM arabic_sections WHERE id = ?', [existing.id])
    return res.json({ arabicSection: updated })
  } catch (error) {
    if (error.code === 'ER_DUP_ENTRY') {
      return res.status(409).json({ message: `Arabic section "${name}" already exists in this class.` })
    }
    throw error
  }
}

export async function deleteSection(req, res) {
  if (!isAdminOrSuperAdmin(req.user)) {
    return res.status(403).json({ message: 'Only Admin or Super Admin can delete Arabic sections.' })
  }
  const existing = await get('SELECT * FROM arabic_sections WHERE id = ? LIMIT 1', [req.params.id])
  if (!existing) return res.status(404).json({ message: 'Arabic section not found.' })
  if (isBranchScoped(req.user) && String(existing.branch_id) !== String(req.user.branchId)) {
    return res.status(403).json({ message: 'You cannot delete Arabic sections from another campus.' })
  }

  const [allocRow, staffRow] = await Promise.all([
    get('SELECT COUNT(*) AS cnt FROM arabic_student_allocations WHERE arabic_section_id = ?', [existing.id]),
    get('SELECT COUNT(*) AS cnt FROM arabic_staff_assignments WHERE arabic_section_id = ?', [existing.id]),
  ])
  if (Number(allocRow?.cnt || 0) > 0) {
    return res.status(409).json({ message: 'Cannot delete Arabic section because student allocations reference it. Deactivate it instead.' })
  }
  if (Number(staffRow?.cnt || 0) > 0) {
    return res.status(409).json({ message: 'Cannot delete Arabic section while staff assignments reference it. Remove staff assignments first.' })
  }

  await run('DELETE FROM arabic_sections WHERE id = ?', [existing.id])
  return res.status(204).end()
}

export async function listStaff(req, res) {
  if (!isAdminOrSuperAdmin(req.user)) {
    return res.status(403).json({ message: 'Only Admin or Super Admin can view the Arabic staff directory.' })
  }
  const scope = resolveBranchScope(req, req.query.branch)
  if (scope.errorStatus) return res.status(scope.errorStatus).json({ message: scope.message })

  const { branchMap } = await loadBranchesMap(db, req.user)
  const [desigMap, [empRows], [userRows], [assignRows]] = await Promise.all([
    buildDesignationMap(db),
    scope.branchId === 'all'
      ? db.query('SELECT id, employee_id, branch_id, record_data FROM employees ORDER BY created_at DESC')
      : db.execute('SELECT id, employee_id, branch_id, record_data FROM employees WHERE branch_id = ? ORDER BY created_at DESC', [scope.branchId]),
    db.query('SELECT id, email, role, employee_id, is_active FROM users WHERE employee_id IS NOT NULL'),
    db.query("SELECT employee_id, arabic_class_id, arabic_section_id FROM arabic_staff_assignments WHERE status = 'Active'"),
  ])

  const userByEmpId = new Map(userRows.map((u) => [String(u.employee_id), u]))
  const assignedEmpIds = new Set(assignRows.map((a) => String(a.employee_id)))

  const staff = []
  for (const row of empRows) {
    const emp = parseAdmissionData(row.record_data)
    if (!emp || emp.trashed) continue
    const designationName = desigMap.get(String(emp.designationId || '')) || emp.designationName || ''
    const isArabic = isArabicStaffEmployee(emp, designationName)
    if (!isArabic && !assignedEmpIds.has(String(row.id))) continue

    const linkedUser = userByEmpId.get(String(row.id))
    const empAssigns = assignRows.filter((a) => String(a.employee_id) === String(row.id))
    staff.push({
      id: String(row.id),
      employeeCode: String(emp.employeeId || row.employee_id || ''),
      name: String(emp.name || ''),
      role: String(emp.role || ''),
      designation: designationName || String(emp.role || ''),
      branchId: String(row.branch_id),
      branchName: branchMap.get(String(row.branch_id))?.name || String(row.branch_id),
      email: String(emp.email || linkedUser?.email || ''),
      mobile: String(emp.mobile || ''),
      status: emp.status === 'Inactive' ? 'Inactive' : 'Active',
      accountStatus: emp.accountStatus === 'Deactivated' ? 'Deactivated' : 'Active',
      isActive: isEmployeeActive(emp),
      portalRole: linkedUser?.role || null,
      portalLoginActive: Boolean(linkedUser && linkedUser.is_active !== 0),
      activeAssignmentsCount: empAssigns.length,
    })
  }

  return res.json({ staff })
}

export async function listStaffAssignments(req, res) {
  const scope = resolveBranchScope(req, req.query.branch)
  if (scope.errorStatus) return res.status(scope.errorStatus).json({ message: scope.message })

  const { defaultYear } = await resolveAcademicYearsList(db)
  const academicYear = normalizeAcademicYear(req.query.academicYear, defaultYear)
  const { branchMap } = await loadBranchesMap(db, req.user)

  const staffScope = await loadStaffScope(db, req.user, academicYear)
  if (staffScope && !staffScope.active) {
    return res.status(403).json({ message: staffScope.message })
  }

  const [desigMap, [rows], [allocRows], [secRows]] = await Promise.all([
    buildDesignationMap(db),
    db.execute(
      `
        SELECT asa.*, e.employee_id AS emp_code, e.record_data AS emp_record,
               ac.name AS class_name, asec.name AS section_name
        FROM arabic_staff_assignments asa
        INNER JOIN employees e ON e.id = asa.employee_id
        INNER JOIN arabic_classes ac ON ac.id = asa.arabic_class_id
        LEFT JOIN arabic_sections asec ON asec.id = asa.arabic_section_id
        ${scope.branchId === 'all' ? '' : 'WHERE asa.branch_id = ?'}
        ORDER BY asa.assigned_at DESC
      `,
      scope.branchId === 'all' ? [] : [scope.branchId],
    ),
    db.execute(
      `
        SELECT arabic_class_id, arabic_section_id, COUNT(*) AS cnt
        FROM arabic_student_allocations
        WHERE academic_year = ? AND status = 'Active'
        GROUP BY arabic_class_id, arabic_section_id
      `,
      [academicYear],
    ),
    db.query('SELECT id, arabic_class_id FROM arabic_sections'),
  ])

  const allocBySection = new Map(allocRows.map((r) => [String(r.arabic_section_id), Number(r.cnt || 0)]))
  const allocByClass = new Map()
  for (const r of allocRows) {
    const cid = String(r.arabic_class_id)
    allocByClass.set(cid, (allocByClass.get(cid) || 0) + Number(r.cnt || 0))
  }
  const secCountByClass = new Map()
  for (const s of secRows) {
    const cid = String(s.arabic_class_id)
    secCountByClass.set(cid, (secCountByClass.get(cid) || 0) + 1)
  }

  const visibleRows = staffScope
    ? rows.filter((r) => String(r.employee_id) === staffScope.employeeId)
    : rows

  const assignments = visibleRows.map((row) => {
    const emp = parseAdmissionData(row.emp_record) || {}
    const desigName = desigMap.get(String(emp.designationId || '')) || emp.designationName || ''
    const managedStudentsCount = row.arabic_section_id
      ? (allocBySection.get(String(row.arabic_section_id)) || 0)
      : (allocByClass.get(String(row.arabic_class_id)) || 0)
    return {
      id: row.id,
      branchId: row.branch_id,
      branchName: branchMap.get(String(row.branch_id))?.name || row.branch_id,
      employeeId: row.employee_id,
      employeeCode: row.emp_code || emp.employeeId || '',
      employeeName: String(emp.name || ''),
      designation: desigName || String(emp.role || ''),
      employeeActive: isEmployeeActive(emp),
      arabicClassId: row.arabic_class_id,
      className: row.class_name,
      arabicSectionId: row.arabic_section_id || null,
      sectionName: row.section_name || 'All Sections (Class Level)',
      academicYear: row.academic_year || '',
      status: row.status,
      managedStudentsCount,
      sectionsManagedCount: row.arabic_section_id ? 1 : (secCountByClass.get(String(row.arabic_class_id)) || 0),
      assignedAt: row.assigned_at,
      updatedAt: row.updated_at,
    }
  })

  return res.json({ assignments })
}

export async function createStaffAssignment(req, res) {
  if (!isAdminOrSuperAdmin(req.user)) {
    return res.status(403).json({ message: 'Only Admin or Super Admin can assign Arabic staff.' })
  }
  const employeeId = String(req.body?.employeeId || '').trim()
  const arabicClassId = String(req.body?.arabicClassId || '').trim()
  const rawSectionId = req.body?.arabicSectionId ? String(req.body.arabicSectionId).trim() : null
  const academicYear = req.body?.academicYear ? normalizeAcademicYear(req.body.academicYear, '') : ''

  if (!employeeId || !arabicClassId) {
    return res.status(400).json({ message: 'Employee and Arabic class are required.' })
  }

  const [empRow, classRow, desigMap] = await Promise.all([
    get('SELECT id, branch_id, record_data FROM employees WHERE id = ? LIMIT 1', [employeeId]),
    get('SELECT * FROM arabic_classes WHERE id = ? LIMIT 1', [arabicClassId]),
    buildDesignationMap(db),
  ])
  if (!empRow) return res.status(404).json({ message: 'Employee record not found.' })
  if (!classRow) return res.status(404).json({ message: 'Arabic class not found.' })

  const emp = parseAdmissionData(empRow.record_data)
  if (!isEmployeeActive(emp)) {
    return res.status(400).json({ message: 'Cannot assign an inactive or deactivated employee.' })
  }
  const designationName = desigMap.get(String(emp?.designationId || '')) || emp?.designationName || ''
  if (!isArabicStaffEmployee(emp, designationName)) {
    return res.status(400).json({
      message: 'Only employees with Arabic Staff role or Arabic Teacher designation can be assigned to Arabic classes.',
    })
  }
  if (isBranchScoped(req.user) && String(classRow.branch_id) !== String(req.user.branchId)) {
    return res.status(403).json({ message: 'You cannot manage Arabic staff assignments for another campus.' })
  }
  if (String(empRow.branch_id) !== String(classRow.branch_id)) {
    return res.status(400).json({ message: 'Staff member and Arabic class must belong to the same branch.' })
  }

  let sectionId = null
  if (rawSectionId) {
    const secRow = await get('SELECT * FROM arabic_sections WHERE id = ? LIMIT 1', [rawSectionId])
    if (!secRow || String(secRow.arabic_class_id) !== String(classRow.id)) {
      return res.status(400).json({ message: 'Selected Arabic section does not belong to this Arabic class.' })
    }
    sectionId = secRow.id
  }

  const sectionScope = sectionId || 'ALL'
  const existing = await get(
    'SELECT * FROM arabic_staff_assignments WHERE employee_id = ? AND arabic_class_id = ? AND section_scope = ? AND academic_year = ? LIMIT 1',
    [employeeId, classRow.id, sectionScope, academicYear],
  )
  if (existing) {
    if (existing.status === 'Active') {
      return res.status(409).json({ message: 'This staff member is already actively assigned to this Arabic scope.' })
    }
    await run(
      "UPDATE arabic_staff_assignments SET status = 'Active', assigned_by = ?, arabic_section_id = ? WHERE id = ?",
      [req.user.id, sectionId, existing.id],
    )
    const reactivated = await get('SELECT * FROM arabic_staff_assignments WHERE id = ?', [existing.id])
    return res.status(201).json({ assignment: reactivated })
  }

  const id = generateArabicId('asa')
  await run(
    `
      INSERT INTO arabic_staff_assignments
        (id, branch_id, employee_id, arabic_class_id, arabic_section_id, section_scope, academic_year, assigned_by, status)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'Active')
    `,
    [id, classRow.branch_id, employeeId, classRow.id, sectionId, sectionScope, academicYear, req.user.id],
  )
  const created = await get('SELECT * FROM arabic_staff_assignments WHERE id = ?', [id])
  return res.status(201).json({ assignment: created })
}

export async function updateStaffAssignment(req, res) {
  if (!isAdminOrSuperAdmin(req.user)) {
    return res.status(403).json({ message: 'Only Admin or Super Admin can modify Arabic staff assignments.' })
  }
  const existing = await get('SELECT * FROM arabic_staff_assignments WHERE id = ? LIMIT 1', [req.params.id])
  if (!existing) return res.status(404).json({ message: 'Staff assignment not found.' })
  if (isBranchScoped(req.user) && String(existing.branch_id) !== String(req.user.branchId)) {
    return res.status(403).json({ message: 'You cannot modify staff assignments from another campus.' })
  }

  const nextClassId = String(req.body?.arabicClassId || existing.arabic_class_id).trim()
  const nextSectionId =
    req.body?.arabicSectionId === undefined
      ? existing.arabic_section_id
      : (req.body.arabicSectionId ? String(req.body.arabicSectionId).trim() : null)
  const nextStatus = req.body?.status === 'Inactive' ? 'Inactive' : 'Active'
  const nextYear =
    req.body?.academicYear !== undefined
      ? normalizeAcademicYear(req.body.academicYear, '')
      : existing.academic_year

  const classRow = await get('SELECT * FROM arabic_classes WHERE id = ? LIMIT 1', [nextClassId])
  if (!classRow || String(classRow.branch_id) !== String(existing.branch_id)) {
    return res.status(400).json({ message: 'Selected Arabic class must belong to the same branch.' })
  }
  if (nextSectionId) {
    const secRow = await get('SELECT * FROM arabic_sections WHERE id = ? LIMIT 1', [nextSectionId])
    if (!secRow || String(secRow.arabic_class_id) !== nextClassId) {
      return res.status(400).json({ message: 'Selected Arabic section does not belong to this Arabic class.' })
    }
  }
  if (nextStatus === 'Active') {
    const empRow = await get('SELECT record_data FROM employees WHERE id = ? LIMIT 1', [existing.employee_id])
    const emp = empRow ? parseAdmissionData(empRow.record_data) : null
    if (!isEmployeeActive(emp)) {
      return res.status(400).json({ message: 'Cannot activate assignment for an inactive or deactivated employee.' })
    }
  }

  const nextScope = nextSectionId || 'ALL'
  try {
    await run(
      `
        UPDATE arabic_staff_assignments
        SET arabic_class_id = ?, arabic_section_id = ?, section_scope = ?, academic_year = ?, status = ?
        WHERE id = ?
      `,
      [nextClassId, nextSectionId, nextScope, nextYear, nextStatus, existing.id],
    )
    const updated = await get('SELECT * FROM arabic_staff_assignments WHERE id = ?', [existing.id])
    return res.json({ assignment: updated })
  } catch (error) {
    if (error.code === 'ER_DUP_ENTRY') {
      return res.status(409).json({ message: 'This staff member already has an assignment for that class/section scope.' })
    }
    throw error
  }
}

export async function deleteStaffAssignment(req, res) {
  if (!isAdminOrSuperAdmin(req.user)) {
    return res.status(403).json({ message: 'Only Admin or Super Admin can delete Arabic staff assignments.' })
  }
  const existing = await get('SELECT * FROM arabic_staff_assignments WHERE id = ? LIMIT 1', [req.params.id])
  if (!existing) return res.status(404).json({ message: 'Staff assignment not found.' })
  if (isBranchScoped(req.user) && String(existing.branch_id) !== String(req.user.branchId)) {
    return res.status(403).json({ message: 'You cannot delete staff assignments from another campus.' })
  }
  await run('DELETE FROM arabic_staff_assignments WHERE id = ?', [existing.id])
  return res.status(204).end()
}

export async function availableStudents(req, res) {
  const scope = resolveBranchScope(req, req.query.branch)
  if (scope.errorStatus) return res.status(scope.errorStatus).json({ message: scope.message })

  const { defaultYear } = await resolveAcademicYearsList(db)
  const academicYear = normalizeAcademicYear(req.query.academicYear, defaultYear)
  const { branchMap } = await loadBranchesMap(db, req.user)

  const staffScope = await loadStaffScope(db, req.user, academicYear)
  if (staffScope) {
    if (!staffScope.active) {
      return res.status(403).json({ message: staffScope.message })
    }
    if (staffScope.assignments.length === 0) {
      return res.json({ students: [], academicFilterOptions: { classes: [], sectionsByClass: {} } })
    }
  }

  const branchFilterSql = scope.branchId === 'all' ? '' : 'WHERE branch_id = ?'
  const branchParams = scope.branchId === 'all' ? [] : [scope.branchId]

  const [[stuRows], [allocRows]] = await Promise.all([
    db.execute(`SELECT id, admission_no, branch_id, record_data FROM students ${branchFilterSql} ORDER BY created_at DESC`, branchParams),
    db.execute(
      `
        SELECT a.*, ac.name AS class_name, asec.name AS section_name
        FROM arabic_student_allocations a
        INNER JOIN arabic_classes ac ON ac.id = a.arabic_class_id
        INNER JOIN arabic_sections asec ON asec.id = a.arabic_section_id
        WHERE a.academic_year = ?
        ${scope.branchId === 'all' ? '' : 'AND a.branch_id = ?'}
      `,
      scope.branchId === 'all' ? [academicYear] : [academicYear, scope.branchId],
    ),
  ])

  const allocByStudent = new Map(allocRows.map((a) => [String(a.student_id), a]))
  const filterClassSet = new Set()
  const filterSectionsByClass = new Map()

  const search = String(req.query.search || '').trim().toLowerCase()
  const filterAcadClass = String(req.query.academicClass || 'all').trim()
  const filterAcadSection = String(req.query.academicSection || 'all').trim()
  const onlyUnallocated = String(req.query.onlyUnallocated || '') === 'true'

  const students = []
  for (const row of stuRows) {
    const rec = parseAdmissionData(row.record_data)
    if (!isActiveAcademicStudentRecord(rec)) continue

    const sid = String(rec.id || row.id)
    const acadClass = String(rec.class || rec.classApplied || rec.className || '').trim()
    const acadSection = String(rec.section || '').trim()
    if (acadClass) {
      filterClassSet.add(acadClass)
      if (!filterSectionsByClass.has(acadClass)) filterSectionsByClass.set(acadClass, new Set())
      if (acadSection) filterSectionsByClass.get(acadClass).add(acadSection)
    }

    const existingAlloc = allocByStudent.get(sid)
    const isActiveAlloc = Boolean(existingAlloc && existingAlloc.status === 'Active')
    if (onlyUnallocated && isActiveAlloc) continue
    if (filterAcadClass !== 'all' && acadClass.toLowerCase() !== filterAcadClass.toLowerCase()) continue
    if (filterAcadSection !== 'all' && acadSection.toLowerCase() !== filterAcadSection.toLowerCase()) continue

    const admNo = String(rec.admissionNo || row.admission_no || sid)
    const stuName = String(rec.name || '')
    if (
      search &&
      !stuName.toLowerCase().includes(search) &&
      !admNo.toLowerCase().includes(search) &&
      !acadClass.toLowerCase().includes(search) &&
      !acadSection.toLowerCase().includes(search)
    ) {
      continue
    }

    students.push({
      id: sid,
      admissionNo: admNo,
      rollNo: String(rec.rollNo || ''),
      name: stuName,
      gender: String(rec.gender || ''),
      branchId: String(row.branch_id),
      branchName: branchMap.get(String(row.branch_id))?.name || String(row.branch_id),
      academicYear: normalizeAcademicYear(rec.academicYear, academicYear),
      academicClass: acadClass,
      academicSection: acadSection,
      status: String(rec.status || 'Active'),
      arabicAllocation: existingAlloc
        ? {
            id: existingAlloc.id,
            arabicClassId: existingAlloc.arabic_class_id,
            arabicClassName: existingAlloc.class_name,
            arabicSectionId: existingAlloc.arabic_section_id,
            arabicSectionName: existingAlloc.section_name,
            status: existingAlloc.status,
          }
        : null,
    })
  }

  return res.json({
    students,
    academicFilterOptions: {
      classes: [...filterClassSet].sort(),
      sectionsByClass: Object.fromEntries(
        [...filterSectionsByClass.entries()].map(([cls, set]) => [cls, [...set].sort()]),
      ),
    },
  })
}

export async function listAllocations(req, res) {
  const scope = resolveBranchScope(req, req.query.branch)
  if (scope.errorStatus) return res.status(scope.errorStatus).json({ message: scope.message })

  const { defaultYear } = await resolveAcademicYearsList(db)
  const academicYear = normalizeAcademicYear(req.query.academicYear, defaultYear)
  const { branchMap } = await loadBranchesMap(db, req.user)
  const staffScope = await loadStaffScope(db, req.user, academicYear)
  if (staffScope && !staffScope.active) {
    return res.status(403).json({ message: staffScope.message })
  }

  const [rows] = await db.execute(
    `
      SELECT a.*, ac.name AS arabic_class_name, asec.name AS arabic_section_name,
             s.admission_no AS stu_adm_no, s.record_data AS stu_record
      FROM arabic_student_allocations a
      INNER JOIN arabic_classes ac ON ac.id = a.arabic_class_id
      INNER JOIN arabic_sections asec ON asec.id = a.arabic_section_id
      INNER JOIN students s ON s.id = a.student_id
      WHERE a.academic_year = ?
      ${scope.branchId === 'all' ? '' : 'AND a.branch_id = ?'}
      ORDER BY a.updated_at DESC
    `,
    scope.branchId === 'all' ? [academicYear] : [academicYear, scope.branchId],
  )

  const search = String(req.query.search || '').trim().toLowerCase()
  const filterClassId = String(req.query.arabicClassId || 'all').trim()
  const filterSectionId = String(req.query.arabicSectionId || 'all').trim()
  const filterStatus = String(req.query.status || 'Active').trim()

  const allocations = []
  for (const row of rows) {
    if (staffScope && !canStaffAccessSection(staffScope, row.arabic_class_id, row.arabic_section_id)) continue
    if (filterStatus !== 'All' && row.status !== filterStatus) continue
    if (filterClassId !== 'all' && String(row.arabic_class_id) !== filterClassId) continue
    if (filterSectionId !== 'all' && String(row.arabic_section_id) !== filterSectionId) continue

    const stu = parseAdmissionData(row.stu_record) || {}
    const studentName = String(stu.name || '')
    const admissionNo = String(stu.admissionNo || row.stu_adm_no || row.student_id)
    const academicClass = String(stu.class || stu.classApplied || stu.className || '')
    const academicSection = String(stu.section || '')

    if (
      search &&
      !studentName.toLowerCase().includes(search) &&
      !admissionNo.toLowerCase().includes(search) &&
      !academicClass.toLowerCase().includes(search) &&
      !academicSection.toLowerCase().includes(search) &&
      !String(row.arabic_class_name || '').toLowerCase().includes(search) &&
      !String(row.arabic_section_name || '').toLowerCase().includes(search)
    ) {
      continue
    }

    allocations.push({
      id: row.id,
      branchId: row.branch_id,
      branchName: branchMap.get(String(row.branch_id))?.name || row.branch_id,
      studentId: row.student_id,
      studentName,
      admissionNo,
      academicYear: row.academic_year,
      academicClass,
      academicSection,
      studentStatus: stu.status || 'Active',
      arabicClassId: row.arabic_class_id,
      arabicClassName: row.arabic_class_name,
      arabicSectionId: row.arabic_section_id,
      arabicSectionName: row.arabic_section_name,
      status: row.status,
      allocatedAt: row.allocated_at,
      updatedAt: row.updated_at,
    })
  }

  return res.json({ allocations })
}

export async function sectionStudents(req, res) {
  const { defaultYear } = await resolveAcademicYearsList(db)
  const academicYear = normalizeAcademicYear(req.query.academicYear, defaultYear)
  const secRow = await get(
    `
      SELECT s.*, c.name AS class_name
      FROM arabic_sections s
      INNER JOIN arabic_classes c ON c.id = s.arabic_class_id
      WHERE s.id = ? LIMIT 1
    `,
    [req.params.id],
  )
  if (!secRow) return res.status(404).json({ message: 'Arabic section not found.' })
  if (isBranchScoped(req.user) && String(secRow.branch_id) !== String(req.user.branchId)) {
    return res.status(403).json({ message: 'You cannot view Arabic sections from another campus.' })
  }

  const staffScope = await loadStaffScope(db, req.user, academicYear)
  if (staffScope && !canStaffAccessSection(staffScope, secRow.arabic_class_id, secRow.id)) {
    return res.status(403).json({ message: 'You do not have permission to view students in this Arabic section.' })
  }

  const [rows] = await db.execute(
    `
      SELECT a.*, s.admission_no AS stu_adm_no, s.record_data AS stu_record
      FROM arabic_student_allocations a
      INNER JOIN students s ON s.id = a.student_id
      WHERE a.arabic_section_id = ? AND a.academic_year = ? AND a.status = 'Active'
      ORDER BY a.updated_at DESC
    `,
    [secRow.id, academicYear],
  )

  const students = rows.map((row) => {
    const stu = parseAdmissionData(row.stu_record) || {}
    return {
      allocationId: row.id,
      studentId: row.student_id,
      name: String(stu.name || ''),
      admissionNo: String(stu.admissionNo || row.stu_adm_no || ''),
      academicClass: String(stu.class || stu.classApplied || stu.className || ''),
      academicSection: String(stu.section || ''),
      academicYear: row.academic_year,
      arabicClassId: row.arabic_class_id,
      arabicSectionId: row.arabic_section_id,
      allocatedAt: row.allocated_at,
    }
  })

  return res.json({
    section: {
      id: secRow.id,
      name: secRow.name,
      className: secRow.class_name,
      arabicClassId: secRow.arabic_class_id,
      branchId: secRow.branch_id,
      capacity: secRow.capacity == null ? null : Number(secRow.capacity),
      filled: students.length,
    },
    students,
  })
}

export async function createAllocations(req, res) {
  const { defaultYear } = await resolveAcademicYearsList(db)
  const academicYear = normalizeAcademicYear(req.body?.academicYear, defaultYear)
  const arabicSectionId = String(req.body?.arabicSectionId || '').trim()
  const remarks = String(req.body?.remarks || '').trim().slice(0, 500)

  const rawIds = Array.isArray(req.body?.studentIds)
    ? req.body.studentIds
    : (req.body?.studentId ? [req.body.studentId] : [])
  const studentIds = [...new Set(rawIds.map((id) => String(id || '').trim()).filter(Boolean))]

  if (!arabicSectionId || studentIds.length === 0) {
    return res.status(400).json({ message: 'Select an Arabic section and at least one student.' })
  }
  if (studentIds.length > 200) {
    return res.status(400).json({ message: 'You can allocate up to 200 students at a time.' })
  }

  const connection = await db.getConnection()
  try {
    await connection.beginTransaction()

    const [secRows] = await connection.execute(
      `
        SELECT s.*, c.id AS cls_id, c.name AS class_name, c.status AS class_status, c.branch_id AS cls_branch_id
        FROM arabic_sections s
        INNER JOIN arabic_classes c ON c.id = s.arabic_class_id
        WHERE s.id = ?
        FOR UPDATE
      `,
      [arabicSectionId],
    )
    if (!secRows.length) {
      await connection.rollback()
      return res.status(404).json({ message: 'Selected Arabic section was not found.' })
    }
    const targetSec = secRows[0]
    if (req.body?.arabicClassId && String(req.body.arabicClassId) !== String(targetSec.arabic_class_id)) {
      await connection.rollback()
      return res.status(400).json({ message: 'Selected Arabic section does not belong to the selected Arabic class.' })
    }
    if (targetSec.class_status !== 'Active' || targetSec.status !== 'Active') {
      await connection.rollback()
      return res.status(400).json({ message: 'Cannot allocate students into an inactive Arabic class or section.' })
    }

    const branchId = String(targetSec.branch_id)
    if (isBranchScoped(req.user) && branchId !== String(req.user.branchId)) {
      await connection.rollback()
      return res.status(403).json({ message: 'You cannot allocate students in another campus.' })
    }
    if (req.body?.branchId && req.body.branchId !== 'all' && String(req.body.branchId) !== branchId) {
      await connection.rollback()
      return res.status(400).json({ message: 'Selected branch does not match the target Arabic section branch.' })
    }

    const staffScope = await loadStaffScope(connection, req.user, academicYear)
    if (staffScope && !canStaffAccessSection(staffScope, targetSec.arabic_class_id, targetSec.id)) {
      await connection.rollback()
      return res.status(403).json({ message: 'You do not have permission to assign students to this Arabic section.' })
    }

    const placeholders = studentIds.map(() => '?').join(', ')
    const [stuRows] = await connection.execute(
      `SELECT id, admission_no, branch_id, record_data FROM students WHERE id IN (${placeholders}) FOR UPDATE`,
      studentIds,
    )
    const stuById = new Map(stuRows.map((row) => [String(row.id), row]))

    for (const sid of studentIds) {
      const stuRow = stuById.get(sid)
      if (!stuRow) {
        await connection.rollback()
        return res.status(404).json({ message: `Student "${sid}" was not found.` })
      }
      if (String(stuRow.branch_id) !== branchId) {
        await connection.rollback()
        return res.status(400).json({ message: 'All selected students must belong to the same branch as the Arabic section.' })
      }
      const stuData = parseAdmissionData(stuRow.record_data)
      if (!isActiveAcademicStudentRecord(stuData)) {
        await connection.rollback()
        return res.status(400).json({ message: `Student "${stuData?.name || sid}" is inactive or deactivated and cannot be allocated.` })
      }
    }

    const [existingAllocRows] = await connection.execute(
      `
        SELECT a.*, ac.name AS old_class_name, asec.name AS old_section_name
        FROM arabic_student_allocations a
        LEFT JOIN arabic_classes ac ON ac.id = a.arabic_class_id
        LEFT JOIN arabic_sections asec ON asec.id = a.arabic_section_id
        WHERE a.student_id IN (${placeholders}) AND a.academic_year = ?
        FOR UPDATE
      `,
      [...studentIds, academicYear],
    )
    const existingByStudent = new Map(existingAllocRows.map((r) => [String(r.student_id), r]))

    for (const sid of studentIds) {
      const existing = existingByStudent.get(sid)
      if (existing && existing.status === 'Active') {
        const stuName = parseAdmissionData(stuById.get(sid).record_data)?.name || sid
        await connection.rollback()
        return res.status(409).json({
          message: `Student "${stuName}" already has an active Arabic allocation (${existing.old_class_name} - ${existing.old_section_name}) for ${academicYear}. Use Reassign instead.`,
        })
      }
    }

    if (targetSec.capacity != null) {
      const [countRows] = await connection.execute(
        "SELECT COUNT(*) AS cnt FROM arabic_student_allocations WHERE arabic_section_id = ? AND academic_year = ? AND status = 'Active' FOR UPDATE",
        [targetSec.id, academicYear],
      )
      const currentFilled = Number(countRows[0]?.cnt || 0)
      const cap = Number(targetSec.capacity)
      if (currentFilled + studentIds.length > cap) {
        const remaining = Math.max(0, cap - currentFilled)
        await connection.rollback()
        return res.status(409).json({
          message: `Arabic section "${targetSec.name}" has capacity ${cap} and only ${remaining} available seat(s).`,
        })
      }
    }

    const [branchRows] = await connection.execute('SELECT branch_data FROM admin_branches WHERE id = ? LIMIT 1', [branchId])
    const branchName = String(parseAdmissionData(branchRows[0]?.branch_data)?.name || branchId)
    const createdOrUpdatedIds = []

    for (const sid of studentIds) {
      const stuRow = stuById.get(sid)
      const stu = parseAdmissionData(stuRow.record_data) || {}
      const existing = existingByStudent.get(sid)
      let allocId
      let actionType = 'Assigned'

      if (existing) {
        allocId = existing.id
        actionType = 'Reactivated'
        await connection.execute(
          `
            UPDATE arabic_student_allocations
            SET branch_id = ?, arabic_class_id = ?, arabic_section_id = ?, status = 'Active', updated_by = ?
            WHERE id = ?
          `,
          [branchId, targetSec.arabic_class_id, targetSec.id, req.user.id, allocId],
        )
      } else {
        allocId = generateArabicId('aloc')
        await connection.execute(
          `
            INSERT INTO arabic_student_allocations
              (id, branch_id, student_id, arabic_class_id, arabic_section_id, academic_year, status, allocated_by, updated_by)
            VALUES (?, ?, ?, ?, ?, ?, 'Active', ?, ?)
          `,
          [allocId, branchId, sid, targetSec.arabic_class_id, targetSec.id, academicYear, req.user.id, req.user.id],
        )
      }

      await connection.execute(
        `
          INSERT INTO arabic_allocation_history (
            id, allocation_id, branch_id, branch_name_snapshot,
            student_id, student_admission_no_snapshot, student_name_snapshot,
            academic_class_snapshot, academic_section_snapshot, academic_year,
            previous_arabic_class_id, previous_arabic_section_id,
            new_arabic_class_id, new_arabic_section_id,
            previous_class_name_snapshot, previous_section_name_snapshot,
            new_class_name_snapshot, new_section_name_snapshot,
            changed_by, staff_employee_id_snapshot, staff_name_snapshot,
            action_type, remarks
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        `,
        [
          generateArabicId('ahist'),
          allocId,
          branchId,
          branchName,
          sid,
          String(stu.admissionNo || stuRow.admission_no || ''),
          String(stu.name || ''),
          String(stu.class || stu.classApplied || stu.className || ''),
          String(stu.section || ''),
          academicYear,
          existing ? existing.arabic_class_id : null,
          existing ? existing.arabic_section_id : null,
          targetSec.arabic_class_id,
          targetSec.id,
          existing ? String(existing.old_class_name || '') : '',
          existing ? String(existing.old_section_name || '') : '',
          String(targetSec.class_name),
          String(targetSec.name),
          req.user.id,
          req.user.employeeId || null,
          String(req.user.displayName || req.user.email || ''),
          actionType,
          remarks,
        ],
      )

      createdOrUpdatedIds.push(allocId)
    }

    await connection.commit()
    return res.status(201).json({
      count: createdOrUpdatedIds.length,
      allocationIds: createdOrUpdatedIds,
      message: `${createdOrUpdatedIds.length} student${createdOrUpdatedIds.length === 1 ? '' : 's'} assigned to ${targetSec.class_name} - ${targetSec.name}.`,
    })
  } catch (error) {
    await connection.rollback()
    if (error.code === 'ER_DUP_ENTRY') {
      return res.status(409).json({ message: 'Duplicate allocation prevented: one of the selected students already has an allocation for this academic year.' })
    }
    throw error
  } finally {
    connection.release()
  }
}

export async function reassignAllocation(req, res) {
  const targetSectionId = String(req.body?.targetArabicSectionId || req.body?.arabicSectionId || '').trim()
  const targetClassIdInput = String(req.body?.targetArabicClassId || req.body?.arabicClassId || '').trim()
  const remarks = String(req.body?.remarks || '').trim().slice(0, 500)
  if (!targetSectionId) {
    return res.status(400).json({ message: 'Target Arabic section is required.' })
  }

  const connection = await db.getConnection()
  try {
    await connection.beginTransaction()

    const [allocRows] = await connection.execute(
      `
        SELECT a.*, prev_cls.name AS prev_class_name, prev_sec.name AS prev_section_name,
               s.admission_no AS stu_adm_no, s.branch_id AS stu_branch_id, s.record_data AS stu_record
        FROM arabic_student_allocations a
        LEFT JOIN arabic_classes prev_cls ON prev_cls.id = a.arabic_class_id
        LEFT JOIN arabic_sections prev_sec ON prev_sec.id = a.arabic_section_id
        INNER JOIN students s ON s.id = a.student_id
        WHERE a.id = ?
        FOR UPDATE
      `,
      [req.params.id],
    )
    if (!allocRows.length) {
      await connection.rollback()
      return res.status(404).json({ message: 'Arabic allocation record not found.' })
    }

    const current = allocRows[0]
    const stuData = parseAdmissionData(current.stu_record) || {}
    if (!isActiveAcademicStudentRecord(stuData)) {
      await connection.rollback()
      return res.status(400).json({ message: 'Cannot reassign an inactive or deactivated student.' })
    }

    const branchId = String(current.branch_id)
    if (isBranchScoped(req.user) && branchId !== String(req.user.branchId)) {
      await connection.rollback()
      return res.status(403).json({ message: 'You cannot reassign students from another campus.' })
    }
    if (String(current.stu_branch_id) !== branchId) {
      await connection.rollback()
      return res.status(400).json({ message: 'Student branch mismatch. Allocate student in their current branch.' })
    }

    const [targetSecRows] = await connection.execute(
      `
        SELECT s.*, c.name AS class_name, c.status AS class_status
        FROM arabic_sections s
        INNER JOIN arabic_classes c ON c.id = s.arabic_class_id
        WHERE s.id = ?
        FOR UPDATE
      `,
      [targetSectionId],
    )
    if (!targetSecRows.length) {
      await connection.rollback()
      return res.status(404).json({ message: 'Destination Arabic section not found.' })
    }
    const targetSec = targetSecRows[0]
    if (targetClassIdInput && targetClassIdInput !== String(targetSec.arabic_class_id)) {
      await connection.rollback()
      return res.status(400).json({ message: 'Destination Arabic section does not belong to the selected Arabic class.' })
    }
    if (String(targetSec.branch_id) !== branchId) {
      await connection.rollback()
      return res.status(400).json({ message: 'Destination Arabic section must be in the same branch.' })
    }
    if (targetSec.class_status !== 'Active' || targetSec.status !== 'Active') {
      await connection.rollback()
      return res.status(400).json({ message: 'Cannot move a student into an inactive Arabic class or section.' })
    }

    if (current.status === 'Active' && String(current.arabic_section_id) === String(targetSec.id)) {
      await connection.rollback()
      return res.status(400).json({ message: 'Student is already assigned to this Arabic section.' })
    }

    const staffScope = await loadStaffScope(connection, req.user, current.academic_year)
    if (staffScope) {
      const canSource = current.status !== 'Active' || canStaffAccessSection(staffScope, current.arabic_class_id, current.arabic_section_id)
      const canTarget = canStaffAccessSection(staffScope, targetSec.arabic_class_id, targetSec.id)
      if (!canSource || !canTarget) {
        await connection.rollback()
        return res.status(403).json({
          message: 'You only have permission to move students between Arabic sections assigned to you.',
        })
      }
    }

    if (targetSec.capacity != null) {
      const [cntRows] = await connection.execute(
        "SELECT COUNT(*) AS cnt FROM arabic_student_allocations WHERE arabic_section_id = ? AND academic_year = ? AND status = 'Active' FOR UPDATE",
        [targetSec.id, current.academic_year],
      )
      const filled = Number(cntRows[0]?.cnt || 0)
      if (filled >= Number(targetSec.capacity)) {
        await connection.rollback()
        return res.status(409).json({
          message: `Destination Arabic section "${targetSec.name}" has reached its capacity (${targetSec.capacity}).`,
        })
      }
    }

    const actionType = current.status === 'Active' ? 'Reassigned' : 'Reactivated'
    await connection.execute(
      `
        UPDATE arabic_student_allocations
        SET arabic_class_id = ?, arabic_section_id = ?, status = 'Active', updated_by = ?
        WHERE id = ?
      `,
      [targetSec.arabic_class_id, targetSec.id, req.user.id, current.id],
    )

    const [branchRows] = await connection.execute('SELECT branch_data FROM admin_branches WHERE id = ? LIMIT 1', [branchId])
    const branchName = String(parseAdmissionData(branchRows[0]?.branch_data)?.name || branchId)

    await connection.execute(
      `
        INSERT INTO arabic_allocation_history (
          id, allocation_id, branch_id, branch_name_snapshot,
          student_id, student_admission_no_snapshot, student_name_snapshot,
          academic_class_snapshot, academic_section_snapshot, academic_year,
          previous_arabic_class_id, previous_arabic_section_id,
          new_arabic_class_id, new_arabic_section_id,
          previous_class_name_snapshot, previous_section_name_snapshot,
          new_class_name_snapshot, new_section_name_snapshot,
          changed_by, staff_employee_id_snapshot, staff_name_snapshot,
          action_type, remarks
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `,
      [
        generateArabicId('ahist'),
        current.id,
        branchId,
        branchName,
        current.student_id,
        String(stuData.admissionNo || current.stu_adm_no || ''),
        String(stuData.name || ''),
        String(stuData.class || stuData.classApplied || stuData.className || ''),
        String(stuData.section || ''),
        current.academic_year,
        current.arabic_class_id,
        current.arabic_section_id,
        targetSec.arabic_class_id,
        targetSec.id,
        String(current.prev_class_name || ''),
        String(current.prev_section_name || ''),
        String(targetSec.class_name),
        String(targetSec.name),
        req.user.id,
        req.user.employeeId || null,
        String(req.user.displayName || req.user.email || ''),
        actionType,
        remarks,
      ],
    )

    await connection.commit()
    return res.json({
      allocationId: current.id,
      actionType,
      arabicClassId: targetSec.arabic_class_id,
      arabicClassName: targetSec.class_name,
      arabicSectionId: targetSec.id,
      arabicSectionName: targetSec.name,
      message: `${stuData.name || 'Student'} moved to ${targetSec.class_name} - ${targetSec.name}.`,
    })
  } catch (error) {
    await connection.rollback()
    throw error
  } finally {
    connection.release()
  }
}

export async function deactivateAllocation(req, res) {
  const remarks = String(req.body?.remarks || '').trim().slice(0, 500) || 'Deactivated from Arabic section'
  const connection = await db.getConnection()
  try {
    await connection.beginTransaction()
    const [allocRows] = await connection.execute(
      `
        SELECT a.*, prev_cls.name AS prev_class_name, prev_sec.name AS prev_section_name,
               s.admission_no AS stu_adm_no, s.record_data AS stu_record
        FROM arabic_student_allocations a
        LEFT JOIN arabic_classes prev_cls ON prev_cls.id = a.arabic_class_id
        LEFT JOIN arabic_sections prev_sec ON prev_sec.id = a.arabic_section_id
        INNER JOIN students s ON s.id = a.student_id
        WHERE a.id = ?
        FOR UPDATE
      `,
      [req.params.id],
    )
    if (!allocRows.length) {
      await connection.rollback()
      return res.status(404).json({ message: 'Arabic allocation record not found.' })
    }
    const current = allocRows[0]
    if (isBranchScoped(req.user) && String(current.branch_id) !== String(req.user.branchId)) {
      await connection.rollback()
      return res.status(403).json({ message: 'You cannot modify allocations from another campus.' })
    }
    const staffScope = await loadStaffScope(connection, req.user, current.academic_year)
    if (staffScope && !canStaffAccessSection(staffScope, current.arabic_class_id, current.arabic_section_id)) {
      await connection.rollback()
      return res.status(403).json({ message: 'You do not have permission to deactivate students in this Arabic section.' })
    }
    if (current.status === 'Inactive') {
      await connection.rollback()
      return res.status(400).json({ message: 'This Arabic allocation is already inactive.' })
    }

    await connection.execute(
      "UPDATE arabic_student_allocations SET status = 'Inactive', updated_by = ? WHERE id = ?",
      [req.user.id, current.id],
    )
    const stuData = parseAdmissionData(current.stu_record) || {}
    const [branchRows] = await connection.execute('SELECT branch_data FROM admin_branches WHERE id = ? LIMIT 1', [current.branch_id])
    const branchName = String(parseAdmissionData(branchRows[0]?.branch_data)?.name || current.branch_id)

    await connection.execute(
      `
        INSERT INTO arabic_allocation_history (
          id, allocation_id, branch_id, branch_name_snapshot,
          student_id, student_admission_no_snapshot, student_name_snapshot,
          academic_class_snapshot, academic_section_snapshot, academic_year,
          previous_arabic_class_id, previous_arabic_section_id,
          new_arabic_class_id, new_arabic_section_id,
          previous_class_name_snapshot, previous_section_name_snapshot,
          new_class_name_snapshot, new_section_name_snapshot,
          changed_by, staff_employee_id_snapshot, staff_name_snapshot,
          action_type, remarks
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, NULL, NULL, ?, ?, '', '', ?, ?, ?, 'Deactivated', ?)
      `,
      [
        generateArabicId('ahist'),
        current.id,
        current.branch_id,
        branchName,
        current.student_id,
        String(stuData.admissionNo || current.stu_adm_no || ''),
        String(stuData.name || ''),
        String(stuData.class || stuData.classApplied || stuData.className || ''),
        String(stuData.section || ''),
        current.academic_year,
        current.arabic_class_id,
        current.arabic_section_id,
        String(current.prev_class_name || ''),
        String(current.prev_section_name || ''),
        req.user.id,
        req.user.employeeId || null,
        String(req.user.displayName || req.user.email || ''),
        remarks,
      ],
    )
    await connection.commit()
    return res.json({ ok: true, message: `${stuData.name || 'Student'} removed from active Arabic section.` })
  } catch (error) {
    await connection.rollback()
    throw error
  } finally {
    connection.release()
  }
}

export async function listHistory(req, res) {
  const scope = resolveBranchScope(req, req.query.branch)
  if (scope.errorStatus) return res.status(scope.errorStatus).json({ message: scope.message })

  const { defaultYear } = await resolveAcademicYearsList(db)
  const academicYear = req.query.academicYear === 'all'
    ? 'all'
    : normalizeAcademicYear(req.query.academicYear, defaultYear)
  const staffScope = await loadStaffScope(db, req.user, academicYear === 'all' ? '' : academicYear)
  if (staffScope && !staffScope.active) {
    return res.status(403).json({ message: staffScope.message })
  }

  const studentId = req.params.id ? String(req.params.id).trim() : String(req.query.studentId || '').trim()
  const conditions = []
  const params = []

  if (scope.branchId !== 'all') {
    conditions.push('branch_id = ?')
    params.push(scope.branchId)
  }
  if (academicYear !== 'all') {
    conditions.push('academic_year = ?')
    params.push(academicYear)
  }
  if (studentId) {
    conditions.push('student_id = ?')
    params.push(studentId)
  }

  const whereSql = conditions.length ? `WHERE ${conditions.join(' AND ')}` : ''
  const [rows] = await db.execute(
    `SELECT * FROM arabic_allocation_history ${whereSql} ORDER BY changed_at DESC LIMIT 300`,
    params,
  )

  const search = String(req.query.search || '').trim().toLowerCase()
  const filtered = rows.filter((h) => {
    if (staffScope) {
      const okNew = h.new_arabic_section_id && canStaffAccessSection(staffScope, h.new_arabic_class_id, h.new_arabic_section_id)
      const okPrev = h.previous_arabic_section_id && canStaffAccessSection(staffScope, h.previous_arabic_class_id, h.previous_arabic_section_id)
      if (!okNew && !okPrev) return false
    }
    if (search) {
      const hay = [
        h.student_name_snapshot,
        h.student_admission_no_snapshot,
        h.previous_class_name_snapshot,
        h.previous_section_name_snapshot,
        h.new_class_name_snapshot,
        h.new_section_name_snapshot,
        h.staff_name_snapshot,
      ]
        .join(' ')
        .toLowerCase()
      if (!hay.includes(search)) return false
    }
    return true
  })

  return res.json({ history: filtered })
}
