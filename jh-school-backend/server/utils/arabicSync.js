import crypto from 'node:crypto'
import { parseAdmissionData } from './helpers.js'

export function generateArabicId(prefix = 'arb') {
  const rand = crypto.randomBytes(4).toString('hex')
  return `${prefix}-${Date.now().toString(36)}-${rand}`
}

export function normalizeAcademicYear(value, fallback = '2026-2027') {
  const clean = String(value || '')
    .replace(/\(Active\)/gi, '')
    .replace(/–/g, '-')
    .trim()
  return clean || fallback
}

export async function syncArabicAssignmentsForEmployee(
  executor,
  employeeId,
  { mode = 'deactivate', branchId = null, isArabicEligible = true } = {},
) {
  const empId = String(employeeId || '').trim()
  if (!empId) return

  if (mode === 'deactivate' || !isArabicEligible) {
    await executor.execute(
      "UPDATE arabic_staff_assignments SET status = 'Inactive' WHERE employee_id = ? AND status = 'Active'",
      [empId],
    )
    return
  }

  if (mode === 'branch_changed' && branchId) {
    await executor.execute(
      "UPDATE arabic_staff_assignments SET status = 'Inactive' WHERE employee_id = ? AND branch_id <> ? AND status = 'Active'",
      [empId, String(branchId)],
    )
  }
}

export async function syncArabicAllocationsForStudent(
  connection,
  studentRecord,
  { prevBranchId = '', mode = 'update', actor = null } = {},
) {
  const studentId = String(studentRecord?.id || '').trim()
  if (!studentId) return 0

  const status = String(studentRecord?.status || 'Active').trim()
  const accountStatus = String(studentRecord?.accountStatus || 'Active').trim()
  const isInactive =
    mode === 'delete' ||
    Boolean(studentRecord?.trashed) ||
    status === 'Deactivated' ||
    status === 'Inactive' ||
    accountStatus === 'Deactivated'

  const nextBranchId = String(studentRecord?.branchId || prevBranchId || '').trim()
  const branchTransferred = Boolean(prevBranchId && nextBranchId && String(prevBranchId) !== nextBranchId)

  if (!isInactive && !branchTransferred) {
    return 0
  }

  const sql = isInactive
    ? `
      SELECT a.*, ac.name AS class_name, asec.name AS section_name
      FROM arabic_student_allocations a
      LEFT JOIN arabic_classes ac ON ac.id = a.arabic_class_id
      LEFT JOIN arabic_sections asec ON asec.id = a.arabic_section_id
      WHERE a.student_id = ? AND a.status = 'Active'
      FOR UPDATE
    `
    : `
      SELECT a.*, ac.name AS class_name, asec.name AS section_name
      FROM arabic_student_allocations a
      LEFT JOIN arabic_classes ac ON ac.id = a.arabic_class_id
      LEFT JOIN arabic_sections asec ON asec.id = a.arabic_section_id
      WHERE a.student_id = ? AND a.branch_id <> ? AND a.status = 'Active'
      FOR UPDATE
    `

  const params = isInactive ? [studentId] : [studentId, nextBranchId]
  const [activeRows] = await connection.execute(sql, params)
  if (!activeRows.length) return 0

  const branchNameCache = new Map()
  const [branchRows] = await connection.query("SELECT id, branch_data FROM admin_branches WHERE id <> 'all'")
  for (const br of branchRows) {
    const parsed = parseAdmissionData(br.branch_data) || {}
    branchNameCache.set(String(br.id), String(parsed.name || parsed.shortName || br.id))
  }

  const remarks =
    mode === 'delete'
      ? 'Student record deleted from school management.'
      : isInactive
        ? 'Student account deactivated or marked inactive.'
        : `Student transferred from branch ${branchNameCache.get(String(prevBranchId)) || prevBranchId} to ${branchNameCache.get(nextBranchId) || nextBranchId}.`

  for (const alloc of activeRows) {
    await connection.execute(
      "UPDATE arabic_student_allocations SET status = 'Inactive', updated_by = ? WHERE id = ?",
      [actor?.id || null, alloc.id],
    )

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
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'Deactivated', ?)
      `,
      [
        generateArabicId('ahist'),
        alloc.id,
        String(alloc.branch_id),
        branchNameCache.get(String(alloc.branch_id)) || String(alloc.branch_id),
        studentId,
        String(studentRecord?.admissionNo || ''),
        String(studentRecord?.name || 'Unknown Student'),
        String(studentRecord?.class || studentRecord?.classApplied || studentRecord?.className || ''),
        String(studentRecord?.section || ''),
        String(alloc.academic_year),
        alloc.arabic_class_id,
        alloc.arabic_section_id,
        null,
        null,
        String(alloc.class_name || ''),
        String(alloc.section_name || ''),
        '',
        '',
        actor?.id || null,
        actor?.employeeId || null,
        String(actor?.displayName || actor?.email || 'System'),
        remarks,
      ],
    )
  }

  return activeRows.length
}
