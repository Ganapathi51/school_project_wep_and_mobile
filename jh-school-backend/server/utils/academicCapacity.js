import { parseAdmissionData } from './helpers.js'

const MAX_CAPACITY_ERROR = 'This section has reached its maximum capacity.'

/**
 * Determine whether a student record currently occupies a physical seat in a section.
 * Trashed, Inactive, and Deactivated students do not occupy seats.
 */
export function isStudentOccupyingSeat(student) {
  if (!student || student.trashed) return false
  const status = String(student.status || 'Active').trim()
  const accountStatus = String(student.accountStatus || 'Active').trim()
  if (status === 'Deactivated' || status === 'Inactive' || accountStatus === 'Deactivated') {
    return false
  }
  return true
}

/**
 * Read classes and sections from `academic_collections` on a connection or pool.
 * Pass `forUpdate = true` inside an open transaction to serialize concurrent seat checks.
 */
export async function loadAcademicClassesAndSections(executor, { forUpdate = false } = {}) {
  const sql = forUpdate
    ? "SELECT collection_key, record_data FROM academic_collections WHERE collection_key IN ('classes', 'sections') FOR UPDATE"
    : "SELECT collection_key, record_data FROM academic_collections WHERE collection_key IN ('classes', 'sections')"
  const [rows] = await executor.query(sql)
  const map = Object.fromEntries(rows.map((r) => [r.collection_key, parseAdmissionData(r.record_data)]))
  const classes = Array.isArray(map.classes) ? map.classes : []
  const sections = Array.isArray(map.sections) ? map.sections : []
  return { classes, sections }
}

/**
 * Resolve the single Academic section ID a student currently belongs to (if any).
 * Matches by explicit sectionId first, then safely falls back to branch + class + section names
 * so each student is counted at most once.
 */
export function resolveStudentSectionId(student, fallbackBranchId, classes, sections) {
  if (!student || typeof student !== 'object') return null
  const branchId = String(student.branchId || fallbackBranchId || '').trim()
  if (!branchId) return null

  const explicitSectionId = String(student.sectionId || '').trim()
  if (explicitSectionId) {
    const matchedById = sections.find(
      (sec) => sec && String(sec.id) === explicitSectionId && String(sec.branchId || '') === branchId,
    )
    return matchedById ? String(matchedById.id) : null
  }

  const explicitClassId = String(student.classId || '').trim()
  const className = String(student.class || student.classApplied || student.className || '').trim().toLowerCase()
  const sectionName = String(student.section || '').trim().toLowerCase()
  if (!sectionName) return null

  const matchedClass = explicitClassId
    ? classes.find((cls) => cls && String(cls.id) === explicitClassId && String(cls.branchId || '') === branchId)
    : classes.find(
        (cls) =>
          cls &&
          String(cls.branchId || '') === branchId &&
          String(cls.name || '').trim().toLowerCase() === className,
      )
  if (!matchedClass) return null

  const matchedSection = sections.find(
    (sec) =>
      sec &&
      String(sec.branchId || '') === branchId &&
      String(sec.classId || '') === String(matchedClass.id) &&
      String(sec.name || '').trim().toLowerCase() === sectionName,
  )
  return matchedSection ? String(matchedSection.id) : null
}

/**
 * Build a Map<sectionId, filledCount> from actual rows in the `students` table.
 * Optionally exclude a specific student ID (used during update/transfer checks so the student
 * being edited is never counted twice).
 */
export function countSectionOccupancy(studentRows, classes, sections, { excludeStudentId = '' } = {}) {
  const counts = new Map()
  const seenStudentIds = new Set()
  const excluded = String(excludeStudentId || '').trim()

  for (const row of studentRows) {
    const record = parseAdmissionData(row.record_data)
    const studentId = String(record?.id || row.id || '').trim()
    if (!studentId || studentId === excluded || seenStudentIds.has(studentId)) continue
    seenStudentIds.add(studentId)

    if (!isStudentOccupyingSeat(record)) continue
    const sectionId = resolveStudentSectionId(record, row.branch_id, classes, sections)
    if (!sectionId) continue
    counts.set(sectionId, (counts.get(sectionId) || 0) + 1)
  }

  return counts
}

/**
 * Enrich sections with live `filled`, `filledCount`, `assignedStudents`, and `available` counts.
 */
export function enrichSectionsWithCapacity(sections, classes, studentRows, { activeOnly = false, branchId = 'all' } = {}) {
  const activeClassIds = new Set(
    classes.filter((cls) => cls && cls.status !== 'Inactive').map((cls) => String(cls.id)),
  )
  const occupancyMap = countSectionOccupancy(studentRows, classes, sections)

  return sections
    .filter((sec) => {
      if (!sec) return false
      if (branchId && branchId !== 'all' && String(sec.branchId || '') !== String(branchId)) return false
      if (activeOnly) {
        if (sec.status === 'Inactive') return false
        if (!activeClassIds.has(String(sec.classId || ''))) return false
      }
      return true
    })
    .map((sec) => {
      const capacity = Math.max(0, Number(sec.capacity || 0))
      const filled = occupancyMap.get(String(sec.id)) || 0
      const available = Math.max(0, capacity - filled)
      return {
        ...sec,
        capacity,
        filled,
        filledCount: filled,
        assignedStudents: filled,
        available,
      }
    })
}

/**
 * Validate branch -> class -> section hierarchy for create/transfer operations.
 * Preserves existing class IDs and section IDs while rejecting mismatched or inactive selections.
 */
export function validateBranchClassSection({
  branchId,
  classId,
  className,
  sectionId,
  sectionName,
  classes,
  sections,
}) {
  const cleanBranchId = String(branchId || '').trim()
  const cleanClassId = String(classId || '').trim()
  const cleanClassName = String(className || '').trim()
  const cleanSectionId = String(sectionId || '').trim()
  const cleanSectionName = String(sectionName || '').trim()

  let cls = null
  if (cleanClassId) {
    cls = classes.find((item) => item && String(item.id) === cleanClassId) || null
    if (!cls) {
      return { errorStatus: 400, message: 'Selected class does not exist in Academic Management.' }
    }
    if (String(cls.branchId || '') !== cleanBranchId) {
      return { errorStatus: 400, message: 'Selected class does not belong to the selected branch.' }
    }
  } else if (cleanClassName) {
    cls =
      classes.find(
        (item) =>
          item &&
          String(item.branchId || '') === cleanBranchId &&
          item.status !== 'Inactive' &&
          String(item.name || '').trim().toLowerCase() === cleanClassName.toLowerCase(),
      ) || null
  }

  if (!cls) {
    return {
      errorStatus: 400,
      message: 'Please select a valid active class created in Academic Management for this branch.',
    }
  }
  if (cls.status === 'Inactive') {
    return { errorStatus: 400, message: 'Selected class is inactive and cannot accept students.' }
  }

  let sec = null
  if (cleanSectionId) {
    sec = sections.find((item) => item && String(item.id) === cleanSectionId) || null
    if (!sec) {
      return { errorStatus: 400, message: 'Selected section does not exist in Academic Management.' }
    }
    if (String(sec.branchId || '') !== cleanBranchId) {
      return { errorStatus: 400, message: 'Selected section does not belong to the selected branch.' }
    }
    if (String(sec.classId || '') !== String(cls.id)) {
      return { errorStatus: 400, message: 'Selected section does not belong to the selected class.' }
    }
  } else if (cleanSectionName) {
    sec =
      sections.find(
        (item) =>
          item &&
          String(item.branchId || '') === cleanBranchId &&
          String(item.classId || '') === String(cls.id) &&
          item.status !== 'Inactive' &&
          String(item.name || '').trim().toLowerCase() === cleanSectionName.toLowerCase(),
      ) || null
  }

  if (!sec) {
    return {
      errorStatus: 400,
      message: 'Please select a valid active section belonging to the selected class.',
    }
  }
  if (sec.status === 'Inactive') {
    return { errorStatus: 400, message: 'Selected section is inactive and cannot accept students.' }
  }

  return { cls, sec }
}

export { MAX_CAPACITY_ERROR }

/**
 * Pick the next active section in repeating order (e.g. 1->A, 2->B, 3->C, 4->A, 5->B, 6->C)
 * while respecting active status and maximum seat capacity.
 */
export function pickNextRepeatingSection({
  branchId,
  classId,
  className,
  classes,
  sections,
  studentRows = [],
  admissionRows = [],
}) {
  const cleanBranchId = String(branchId || '').trim()
  const cleanClassId = String(classId || '').trim()
  const cleanClassName = String(className || '').trim()

  const cls = cleanClassId
    ? classes.find((item) => item && String(item.id) === cleanClassId && String(item.branchId || '') === cleanBranchId) || null
    : classes.find(
        (item) =>
          item &&
          String(item.branchId || '') === cleanBranchId &&
          item.status !== 'Inactive' &&
          String(item.name || '').trim().toLowerCase() === cleanClassName.toLowerCase(),
      ) || null

  if (!cls) {
    return {
      errorStatus: 400,
      message: 'Please select a valid active class created in Academic Management for this branch.',
    }
  }
  if (cls.status === 'Inactive') {
    return { errorStatus: 400, message: 'Selected class is inactive and cannot accept students.' }
  }

  const classSections = sections
    .filter(
      (sec) =>
        sec &&
        String(sec.branchId || '') === cleanBranchId &&
        String(sec.classId || '') === String(cls.id) &&
        sec.status !== 'Inactive',
    )
    .sort((a, b) =>
      String(a.name || '').localeCompare(String(b.name || ''), undefined, {
        numeric: true,
        sensitivity: 'base',
      }),
    )

  if (classSections.length === 0) {
    return { errorStatus: 400, message: 'No active sections exist for this class in Academic Management.' }
  }

  const physicalOccupancy = countSectionOccupancy(studentRows, classes, sections)
  const seenStudentIds = new Set(studentRows.map((r) => String(r?.id || '')).filter(Boolean))
  const combinedCounts = new Map(physicalOccupancy)

  for (const row of admissionRows) {
    const adm = parseAdmissionData(row.record_data)
    if (!adm || adm.trashed) continue
    const admId = String(adm.id || row.id || '').trim()
    if (!admId || seenStudentIds.has(admId)) continue
    const statusLower = String(adm.status || '').trim().toLowerCase()
    if (statusLower === 'rejected') continue
    const secId = resolveStudentSectionId(adm, row.branch_id, classes, sections)
    if (!secId) continue
    combinedCounts.set(secId, (combinedCounts.get(secId) || 0) + 1)
  }

  const availableSections = classSections.filter((sec) => {
    const capacity = Math.max(0, Number(sec.capacity || 0))
    const filled = physicalOccupancy.get(String(sec.id)) || 0
    return capacity > 0 && filled < capacity
  })

  if (availableSections.length === 0) {
    return { errorStatus: 409, message: MAX_CAPACITY_ERROR }
  }

  let chosen = availableSections[0]
  let minAssigned = combinedCounts.get(String(chosen.id)) || 0
  for (let i = 1; i < availableSections.length; i += 1) {
    const candidate = availableSections[i]
    const count = combinedCounts.get(String(candidate.id)) || 0
    if (count < minAssigned) {
      chosen = candidate
      minAssigned = count
    }
  }

  return { cls, sec: chosen }
}
