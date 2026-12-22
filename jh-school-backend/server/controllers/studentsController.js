import crypto from 'node:crypto'
import { db, get, run } from '../db.js'
import { isBranchScoped, ROLES } from '../auth/roles.js'
import { parseAdmissionData, validBranchId, validImageDataUrl } from '../utils/helpers.js'
import { syncStudentGuardiansToParents } from '../utils/parentSync.js'
import { syncArabicAllocationsForStudent } from '../utils/arabicSync.js'
import { buildRoleScopedStudentDetails } from '../utils/studentDetailsBuilder.js'
import {
  countSectionOccupancy,
  enrichSectionsWithCapacity,
  isStudentOccupyingSeat,
  loadAcademicClassesAndSections,
  MAX_CAPACITY_ERROR,
  resolveStudentSectionId,
  validateBranchClassSection,
} from '../utils/academicCapacity.js'

function validStudent(record) {
  return (
    record &&
    typeof record === 'object' &&
    !Array.isArray(record) &&
    typeof record.id === 'string' &&
    /^[a-zA-Z0-9_-]{1,80}$/.test(record.id) &&
    typeof record.name === 'string' &&
    record.name.trim().length > 0 &&
    record.name.length <= 200 &&
    typeof record.admissionNo === 'string' &&
    record.admissionNo.trim().length > 0 &&
    record.admissionNo.length <= 80 &&
    validBranchId(record.branchId) &&
    validImageDataUrl(record.studentPhoto)
  )
}

function normalizeStudentRecord(data, photoData) {
  const parsed = parseAdmissionData(data)
  return {
    ...parsed,
    status: parsed.status === 'Approved' ? 'Active' : (parsed.status || 'Active'),
    accountStatus: parsed.accountStatus || (parsed.status === 'Deactivated' ? 'Deactivated' : 'Active'),
    studentPhoto: photoData || '',
  }
}

function buildStudentsSummary(students) {
  return students.reduce(
    (acc, stu) => {
      if (stu?.trashed) return acc
      acc.total += 1
      const status = String(stu.status || 'Active')
      const accountStatus = String(stu.accountStatus || 'Active')
      const gender = String(stu.gender || '').trim().toLowerCase()
      const feeStatus = String(stu.feeStatus || '').trim().toLowerCase()
      if (status === 'Active') acc.active += 1
      else if (status === 'Inactive') acc.inactive += 1
      if (accountStatus === 'Deactivated' || status === 'Deactivated') acc.deactivated += 1
      if (gender === 'male') acc.male += 1
      else if (gender === 'female') acc.female += 1
      if (feeStatus === 'pending' || feeStatus === 'overdue') acc.feePending += 1
      return acc
    },
    { total: 0, active: 0, inactive: 0, deactivated: 0, male: 0, female: 0, feePending: 0 },
  )
}

export async function list(req, res) {
  if (req.user?.role === ROLES.STUDENT) {
    if (!req.user.studentId) return res.json({ students: [], summary: buildStudentsSummary([]) })
    const row = await get('SELECT record_data, photo_data FROM students WHERE id = ?', [req.user.studentId])
    const list = row ? [normalizeStudentRecord(row.record_data, row.photo_data)] : []
    return res.json({
      students: list,
      summary: buildStudentsSummary(list),
    })
  }

  let branch = String(req.query.branch || 'all')
  if (branch !== 'all' && !validBranchId(branch)) return res.status(400).json({ message: 'Invalid branch.' })
  if (isBranchScoped(req.user)) {
    if (branch !== 'all' && branch !== req.user.branchId) {
      return res.status(403).json({ message: 'You do not have permission to access students from another campus.' })
    }
    branch = req.user.branchId
  }

  const [rows] = branch === 'all'
    ? await db.query('SELECT record_data, photo_data FROM students ORDER BY created_at DESC')
    : await db.execute('SELECT record_data, photo_data FROM students WHERE branch_id = ? ORDER BY created_at DESC', [branch])

  let students = rows
    .map((row) => normalizeStudentRecord(row.record_data, row.photo_data))
    .filter((stu) => !stu.trashed)

  const search = String(req.query.search || '').trim().toLowerCase()
  const classFilter = String(req.query.className || req.query.class || '').trim()
  const sectionFilter = String(req.query.section || '').trim()
  const statusFilter = String(req.query.status || '').trim()
  const genderFilter = String(req.query.gender || '').trim()
  const feeFilter = String(req.query.feeStatus || '').trim()

  if (search || (classFilter && classFilter !== 'All') || (sectionFilter && sectionFilter !== 'All') || (statusFilter && statusFilter !== 'All') || (genderFilter && genderFilter !== 'All') || (feeFilter && feeFilter !== 'All')) {
    students = students.filter((s) => {
      if (search) {
        const hay = `${s.name || ''} ${s.admissionNo || ''} ${s.rollNo || ''} ${s.parentName || ''} ${s.contact || ''}`.toLowerCase()
        if (!hay.includes(search)) return false
      }
      if (classFilter && classFilter !== 'All' && String(s.class || s.classApplied || '').trim().toLowerCase() !== classFilter.toLowerCase()) return false
      if (sectionFilter && sectionFilter !== 'All' && String(s.section || '').trim().toLowerCase() !== sectionFilter.toLowerCase()) return false
      if (statusFilter && statusFilter !== 'All' && String(s.status || '').trim().toLowerCase() !== statusFilter.toLowerCase()) return false
      if (genderFilter && genderFilter !== 'All' && String(s.gender || '').trim().toLowerCase() !== genderFilter.toLowerCase()) return false
      if (feeFilter && feeFilter !== 'All' && String(s.feeStatus || '').trim().toLowerCase() !== feeFilter.toLowerCase()) return false
      return true
    })
  }

  return res.json({
    students,
    summary: buildStudentsSummary(students),
  })
}

export async function getById(req, res) {
  if (req.user?.role === ROLES.STUDENT && req.params.id !== req.user.studentId) {
    return res.status(403).json({ message: 'Students can only view their own profile.' })
  }
  const row = await get('SELECT branch_id, record_data, photo_data FROM students WHERE id = ?', [req.params.id])
  if (!row) return res.status(404).json({ message: 'Student not found.' })
  if (isBranchScoped(req.user) && String(row.branch_id) !== req.user.branchId) {
    return res.status(403).json({ message: 'You do not have permission to view students from another campus.' })
  }
  return res.json({ student: normalizeStudentRecord(row.record_data, row.photo_data) })
}

export async function getFullDetails(req, res) {
  const result = await buildRoleScopedStudentDetails(req.user, req.params.id)
  if (result.errorStatus) {
    return res.status(result.errorStatus).json({ message: result.message })
  }
  return res.json(result)
}

export async function academicOptions(req, res) {
  let branch = String(req.query.branch || 'all')
  if (branch !== 'all' && !validBranchId(branch)) return res.status(400).json({ message: 'Invalid branch.' })
  if (isBranchScoped(req.user)) {
    if (branch !== 'all' && branch !== req.user.branchId) {
      return res.status(403).json({ message: 'You do not have permission to access academic options from another campus.' })
    }
    branch = req.user.branchId
  }

  const { classes, sections } = await loadAcademicClassesAndSections(db)
  const [studentRows] =
    branch === 'all'
      ? await db.query('SELECT id, branch_id, record_data FROM students')
      : await db.execute('SELECT id, branch_id, record_data FROM students WHERE branch_id = ?', [branch])

  const activeClasses = classes.filter(
    (cls) =>
      cls &&
      cls.status !== 'Inactive' &&
      (branch === 'all' || String(cls.branchId || '') === branch),
  )
  const enrichedSections = enrichSectionsWithCapacity(sections, classes, studentRows, {
    activeOnly: true,
    branchId: branch,
  })

  const [branchRows] = await db.query("SELECT id, code, branch_data FROM admin_branches WHERE id <> 'all' ORDER BY id ASC")
  const branches = branchRows
    .map((r) => {
      const parsed = parseAdmissionData(r.branch_data) || {}
      return {
        id: String(r.id || parsed.id || ''),
        code: String(parsed.code || r.code || r.id || ''),
        name: String(parsed.name || parsed.shortName || r.id || ''),
        shortName: String(parsed.shortName || parsed.name || r.id || ''),
      }
    })
    .filter((b) => !isBranchScoped(req.user) || b.id === String(req.user.branchId || ''))

  return res.json({
    classes: activeClasses,
    sections: enrichedSections,
    branches,
  })
}

export async function create(req, res) {
  const student = req.body
  if (!validStudent(student)) {
    return res.status(400).json({ message: 'Student name, admission number, branch and a valid image are required.' })
  }
  const branchId = String(student.branchId)
  if (isBranchScoped(req.user) && branchId !== req.user.branchId) {
    return res.status(403).json({ message: 'You can only create students in your assigned campus.' })
  }

  const normalizedName = student.name.trim().toLowerCase()
  const normalizedAdm = student.admissionNo.trim().toLowerCase()
  const normalizedRoll = String(student.rollNo || '').trim().toLowerCase()
  const normalizedContact = String(student.contact || student.phone || '').trim()

  const connection = await db.getConnection()
  try {
    await connection.beginTransaction()

    const [branchCheck] = await connection.execute(
      "SELECT id FROM admin_branches WHERE id = ? AND id <> 'all' LIMIT 1",
      [branchId],
    )
    if (!branchCheck.length) {
      await connection.rollback()
      return res.status(400).json({ message: 'Selected school branch does not exist.' })
    }

    const { classes, sections } = await loadAcademicClassesAndSections(connection, { forUpdate: true })
    const validation = validateBranchClassSection({
      branchId,
      classId: student.classId,
      className: student.class,
      sectionId: student.sectionId,
      sectionName: student.section,
      classes,
      sections,
    })
    if (validation.message) {
      await connection.rollback()
      return res.status(validation.errorStatus || 400).json({ message: validation.message })
    }
    const { cls, sec } = validation

    const [branchRows] = await connection.execute(
      'SELECT id, admission_no, branch_id, record_data FROM students WHERE branch_id = ? FOR UPDATE',
      [branchId],
    )
    for (const row of branchRows) {
      const existing = parseAdmissionData(row.record_data)
      if (existing?.trashed) continue
      if (String(row.admission_no || '').trim().toLowerCase() === normalizedAdm) {
        await connection.rollback()
        return res.status(409).json({ message: 'A student with this admission number already exists.' })
      }
      const existingName = String(existing?.name || '').trim().toLowerCase()
      const existingContact = String(existing?.contact || existing?.phone || '').trim()
      const existingRoll = String(existing?.rollNo || existing?.roll || '').trim().toLowerCase()
      const sameClassSection =
        String(existing?.class || existing?.classApplied || '').trim().toLowerCase() === String(cls.name || '').trim().toLowerCase() &&
        String(existing?.section || '').trim().toLowerCase() === String(sec.name || '').trim().toLowerCase()
      if (
        existingName &&
        existingName === normalizedName &&
        ((normalizedContact && existingContact === normalizedContact) ||
          (sameClassSection && normalizedRoll && existingRoll === normalizedRoll))
      ) {
        await connection.rollback()
        return res.status(409).json({ message: 'This student is already enrolled in this campus.' })
      }
    }

    const record = {
      ...student,
      branchId,
      classId: String(cls.id),
      class: cls.name,
      sectionId: String(sec.id),
      section: sec.name,
      name: student.name.trim(),
      admissionNo: student.admissionNo.trim(),
      status: student.status === 'Approved' ? 'Active' : (student.status || 'Active'),
      accountStatus: student.accountStatus || (student.status === 'Deactivated' ? 'Deactivated' : 'Active'),
    }

    if (isStudentOccupyingSeat(record)) {
      const occupancy = countSectionOccupancy(branchRows, classes, sections)
      const capacity = Math.max(0, Number(sec.capacity || 0))
      const filled = occupancy.get(String(sec.id)) || 0
      if (capacity <= 0 || filled >= capacity) {
        await connection.rollback()
        return res.status(409).json({ message: MAX_CAPACITY_ERROR })
      }
    }

    const photo = record.studentPhoto || ''
    await connection.execute(
      'INSERT INTO students (id, admission_no, branch_id, record_data, photo_data) VALUES (?, ?, ?, ?, ?)',
      [record.id, record.admissionNo, record.branchId, JSON.stringify({ ...record, studentPhoto: '' }), photo],
    )
    await syncStudentGuardiansToParents(connection, record)
    await connection.commit()
    return res.status(201).json({ student: record })
  } catch (error) {
    await connection.rollback()
    if (error.code === 'ER_DUP_ENTRY') {
      return res.status(409).json({ message: 'This student ID or admission number already exists.' })
    }
    throw error
  } finally {
    connection.release()
  }
}

export async function update(req, res) {
  const student = req.body
  if (!validStudent(student) || student.id !== req.params.id) {
    return res.status(400).json({ message: 'Valid student ID, name, admission number and branch are required.' })
  }
  const targetBranchId = String(student.branchId)

  const connection = await db.getConnection()
  try {
    await connection.beginTransaction()

    const [existingRows] = await connection.execute(
      'SELECT id, branch_id, record_data FROM students WHERE id = ? FOR UPDATE',
      [req.params.id],
    )
    if (!existingRows.length) {
      await connection.rollback()
      return res.status(404).json({ message: 'Student not found.' })
    }
    const existingRow = existingRows[0]
    const prevRecord = parseAdmissionData(existingRow.record_data) || {}

    if (isBranchScoped(req.user)) {
      if (String(existingRow.branch_id) !== req.user.branchId) {
        await connection.rollback()
        return res.status(403).json({ message: 'You cannot modify students from another campus.' })
      }
      if (targetBranchId !== req.user.branchId) {
        await connection.rollback()
        return res.status(403).json({ message: 'You cannot move students to another campus.' })
      }
    }

    if (targetBranchId !== String(existingRow.branch_id)) {
      const [branchCheck] = await connection.execute(
        "SELECT id FROM admin_branches WHERE id = ? AND id <> 'all' LIMIT 1",
        [targetBranchId],
      )
      if (!branchCheck.length) {
        await connection.rollback()
        return res.status(400).json({ message: 'Selected school branch does not exist.' })
      }
    }

    const { classes, sections } = await loadAcademicClassesAndSections(connection, { forUpdate: true })
    const prevSectionId = resolveStudentSectionId(prevRecord, existingRow.branch_id, classes, sections)

    const prevBranch = String(existingRow.branch_id || prevRecord.branchId || '')
    const prevClass = String(prevRecord.class || prevRecord.classApplied || '').trim()
    const prevSection = String(prevRecord.section || '').trim()
    const nextClass = String(student.class || student.classApplied || '').trim()
    const nextSection = String(student.section || '').trim()

    const sameLegacyPlacement =
      !student.classId &&
      !student.sectionId &&
      !prevSectionId &&
      targetBranchId === prevBranch &&
      nextClass.toLowerCase() === prevClass.toLowerCase() &&
      nextSection.toLowerCase() === prevSection.toLowerCase()

    const record = {
      ...student,
      branchId: targetBranchId,
      name: student.name.trim(),
      admissionNo: student.admissionNo.trim(),
      status: student.status === 'Approved' ? 'Active' : (student.status || 'Active'),
      accountStatus: student.accountStatus || (student.status === 'Deactivated' ? 'Deactivated' : 'Active'),
    }

    const [targetBranchRows] = await connection.execute(
      'SELECT id, admission_no, branch_id, record_data FROM students WHERE branch_id = ? FOR UPDATE',
      [targetBranchId],
    )
    const normalizedTargetAdm = record.admissionNo.trim().toLowerCase()
    const duplicateAdm = targetBranchRows.find((r) => {
      if (String(r.id) === String(record.id)) return false
      const parsedRow = parseAdmissionData(r.record_data)
      if (parsedRow?.trashed) return false
      return String(r.admission_no || parsedRow?.admissionNo || '').trim().toLowerCase() === normalizedTargetAdm
    })
    if (duplicateAdm) {
      await connection.rollback()
      return res.status(409).json({ message: 'A student with this admission number already exists in the selected campus.' })
    }

    if (!sameLegacyPlacement) {
      const validation = validateBranchClassSection({
        branchId: targetBranchId,
        classId: student.classId,
        className: student.class,
        sectionId: student.sectionId,
        sectionName: student.section,
        classes,
        sections,
      })
      if (validation.message) {
        await connection.rollback()
        return res.status(validation.errorStatus || 400).json({ message: validation.message })
      }
      const { cls, sec } = validation
      record.classId = String(cls.id)
      record.class = cls.name
      record.sectionId = String(sec.id)
      record.section = sec.name

      const otherOccupancy = countSectionOccupancy(targetBranchRows, classes, sections, {
        excludeStudentId: record.id,
      })
      const capacity = Math.max(0, Number(sec.capacity || 0))
      const otherFilled = otherOccupancy.get(String(sec.id)) || 0
      const willOccupy = isStudentOccupyingSeat(record)
      const wasOccupyingSameSection = isStudentOccupyingSeat(prevRecord) && prevSectionId === String(sec.id)

      if (willOccupy && !wasOccupyingSameSection && (capacity <= 0 || otherFilled >= capacity)) {
        await connection.rollback()
        return res.status(409).json({ message: MAX_CAPACITY_ERROR })
      }
    }

    const photo = record.studentPhoto || ''
    await connection.execute(
      'UPDATE students SET admission_no = ?, branch_id = ?, record_data = ?, photo_data = ? WHERE id = ?',
      [record.admissionNo, record.branchId, JSON.stringify({ ...record, studentPhoto: '' }), photo, record.id],
    )
    const loginActive = record.accountStatus !== 'Deactivated' && record.status !== 'Deactivated'
    await connection.execute(
      'UPDATE users SET display_name = ?, branch_id = ?, is_active = ? WHERE student_id = ?',
      [record.name, record.branchId, loginActive ? 1 : 0, record.id],
    )
    if (!loginActive) {
      await connection.execute('DELETE s FROM sessions s INNER JOIN users u ON u.id = s.user_id WHERE u.student_id = ?', [record.id])
    }
    await syncStudentGuardiansToParents(connection, record)
    await syncArabicAllocationsForStudent(connection, record, {
      prevBranchId: existingRow.branch_id,
      mode: 'update',
      actor: req.user,
    })
    await connection.commit()
    return res.json({ student: record })
  } catch (error) {
    await connection.rollback()
    if (error.code === 'ER_DUP_ENTRY') return res.status(409).json({ message: 'This admission number already exists.' })
    throw error
  } finally {
    connection.release()
  }
}

export async function remove(req, res) {
  const connection = await db.getConnection()
  try {
    await connection.beginTransaction()
    const [rows] = await connection.execute(
      'SELECT id, branch_id, record_data FROM students WHERE id = ? FOR UPDATE',
      [req.params.id],
    )
    if (!rows.length) {
      await connection.rollback()
      return res.status(404).json({ message: 'Student not found.' })
    }
    const existing = rows[0]
    if (isBranchScoped(req.user) && String(existing.branch_id) !== req.user.branchId) {
      await connection.rollback()
      return res.status(403).json({ message: 'You cannot delete students from another campus.' })
    }

    const prevRecord = parseAdmissionData(existing.record_data) || { id: req.params.id }
    await syncArabicAllocationsForStudent(connection, { ...prevRecord, id: req.params.id, branchId: existing.branch_id }, {
      prevBranchId: existing.branch_id,
      mode: 'delete',
      actor: req.user,
    })

    const [delRes] = await connection.execute('DELETE FROM students WHERE id = ?', [req.params.id])
    if (!delRes.affectedRows) {
      await connection.rollback()
      return res.status(404).json({ message: 'Student not found.' })
    }
    await connection.execute('DELETE FROM sessions WHERE user_id IN (SELECT id FROM users WHERE student_id = ?)', [req.params.id])
    await connection.execute('DELETE FROM users WHERE student_id = ?', [req.params.id])
    await connection.commit()
    return res.status(204).end()
  } catch (error) {
    await connection.rollback()
    throw error
  } finally {
    connection.release()
  }
}

export async function bulkUpdateStatus(req, res) {
  const rawIds = Array.isArray(req.body?.studentIds) ? req.body.studentIds : []
  const studentIds = [...new Set(rawIds.map((id) => String(id || '').trim()).filter((id) => /^[a-zA-Z0-9_-]{1,80}$/.test(id)))]
  const targetStatus = String(req.body?.status || '').trim()
  if (!studentIds.length || studentIds.length > 250) {
    return res.status(400).json({ message: 'Select between 1 and 250 students.' })
  }
  if (!['Active', 'Inactive', 'Deactivated'].includes(targetStatus)) {
    return res.status(400).json({ message: 'Status must be Active, Inactive, or Deactivated.' })
  }

  const targetAccountStatus =
    req.body?.accountStatus === 'Deactivated' || targetStatus === 'Deactivated'
      ? 'Deactivated'
      : 'Active'
  const loginActive = targetAccountStatus !== 'Deactivated' && targetStatus !== 'Deactivated'

  const connection = await db.getConnection()
  try {
    await connection.beginTransaction()
    const placeholders = studentIds.map(() => '?').join(',')
    const [rows] = await connection.execute(
      `SELECT id, branch_id, record_data, photo_data FROM students WHERE id IN (${placeholders}) FOR UPDATE`,
      studentIds,
    )
    if (!rows.length) {
      await connection.rollback()
      return res.status(404).json({ message: 'No matching students found.' })
    }

    const updatedStudents = []
    for (const row of rows) {
      if (isBranchScoped(req.user) && String(row.branch_id) !== req.user.branchId) {
        await connection.rollback()
        return res.status(403).json({ message: 'You cannot modify students from another campus.' })
      }
      const prev = parseAdmissionData(row.record_data) || {}
      const updated = {
        ...prev,
        id: String(row.id),
        branchId: String(row.branch_id || prev.branchId || ''),
        status: targetStatus,
        accountStatus: targetAccountStatus,
        updatedAt: new Date().toISOString(),
      }
      await connection.execute(
        'UPDATE students SET record_data = ? WHERE id = ?',
        [JSON.stringify({ ...updated, studentPhoto: '' }), updated.id],
      )
      await connection.execute('UPDATE users SET is_active = ? WHERE student_id = ?', [loginActive ? 1 : 0, updated.id])
      if (!loginActive) {
        await connection.execute('DELETE s FROM sessions s INNER JOIN users u ON u.id = s.user_id WHERE u.student_id = ?', [updated.id])
      }
      await syncArabicAllocationsForStudent(connection, updated, {
        prevBranchId: row.branch_id,
        mode: 'update',
        actor: req.user,
      })
      updatedStudents.push({ ...updated, studentPhoto: row.photo_data || '' })
    }

    await connection.commit()
    return res.json({ updatedCount: updatedStudents.length, students: updatedStudents })
  } catch (error) {
    await connection.rollback()
    throw error
  } finally {
    connection.release()
  }
}

export async function bulkPromote(req, res) {
  const rawIds = Array.isArray(req.body?.studentIds) ? req.body.studentIds : []
  const studentIds = [...new Set(rawIds.map((id) => String(id || '').trim()).filter((id) => /^[a-zA-Z0-9_-]{1,80}$/.test(id)))]
  const targetBranchId = String(req.body?.targetBranchId || req.body?.branchId || '').trim()
  const targetAcademicYear = String(req.body?.academicYear || '').trim()

  if (!studentIds.length || studentIds.length > 250) {
    return res.status(400).json({ message: 'Select between 1 and 250 students to promote or transfer.' })
  }
  if (!validBranchId(targetBranchId) || targetBranchId === 'all') {
    return res.status(400).json({ message: 'Please select a valid target school branch.' })
  }
  if (isBranchScoped(req.user) && targetBranchId !== req.user.branchId) {
    return res.status(403).json({ message: 'You cannot promote or transfer students to another campus.' })
  }

  const connection = await db.getConnection()
  try {
    await connection.beginTransaction()

    const [branchRows] = await connection.execute(
      "SELECT id, code, branch_data FROM admin_branches WHERE id = ? AND id <> 'all' LIMIT 1",
      [targetBranchId],
    )
    if (!branchRows.length) {
      await connection.rollback()
      return res.status(400).json({ message: 'Target school branch does not exist.' })
    }
    const branchParsed = parseAdmissionData(branchRows[0].branch_data) || {}
    const targetBranchCode = String(branchParsed.code || branchRows[0].code || targetBranchId)

    const { classes, sections } = await loadAcademicClassesAndSections(connection, { forUpdate: true })
    const validation = validateBranchClassSection({
      branchId: targetBranchId,
      classId: req.body?.targetClassId || req.body?.classId,
      className: req.body?.targetClass || req.body?.class,
      sectionId: req.body?.targetSectionId || req.body?.sectionId,
      sectionName: req.body?.targetSection || req.body?.section,
      classes,
      sections,
    })
    if (validation.message) {
      await connection.rollback()
      return res.status(validation.errorStatus || 400).json({ message: validation.message })
    }
    const { cls, sec } = validation

    const placeholders = studentIds.map(() => '?').join(',')
    const [selectedRows] = await connection.execute(
      `SELECT id, admission_no, branch_id, record_data, photo_data FROM students WHERE id IN (${placeholders}) FOR UPDATE`,
      studentIds,
    )
    if (!selectedRows.length) {
      await connection.rollback()
      return res.status(404).json({ message: 'No matching students found.' })
    }
    for (const row of selectedRows) {
      if (isBranchScoped(req.user) && String(row.branch_id) !== req.user.branchId) {
        await connection.rollback()
        return res.status(403).json({ message: 'You cannot promote students from another campus.' })
      }
    }

    const [targetBranchRows] = await connection.execute(
      'SELECT id, admission_no, branch_id, record_data FROM students WHERE branch_id = ? FOR UPDATE',
      [targetBranchId],
    )
    const selectedIdSet = new Set(selectedRows.map((r) => String(r.id)))

    if (targetBranchId) {
      const existingAdmSet = new Set()
      for (const r of targetBranchRows) {
        if (selectedIdSet.has(String(r.id))) continue
        const p = parseAdmissionData(r.record_data)
        if (p?.trashed) continue
        existingAdmSet.add(String(r.admission_no || p?.admissionNo || '').trim().toLowerCase())
      }
      for (const row of selectedRows) {
        if (String(row.branch_id) === targetBranchId) continue
        const adm = String(row.admission_no || '').trim().toLowerCase()
        if (adm && existingAdmSet.has(adm)) {
          await connection.rollback()
          return res.status(409).json({
            message: `Admission number "${row.admission_no}" already exists in the target branch.`,
          })
        }
      }
    }

    const baseOccupancy = countSectionOccupancy(targetBranchRows, classes, sections)
    let targetFilled = baseOccupancy.get(String(sec.id)) || 0
    for (const row of selectedRows) {
      const prev = parseAdmissionData(row.record_data) || {}
      const prevSecId = resolveStudentSectionId(prev, row.branch_id, classes, sections)
      if (isStudentOccupyingSeat(prev) && prevSecId === String(sec.id) && String(row.branch_id) === targetBranchId) {
        targetFilled = Math.max(0, targetFilled - 1)
      }
    }
    const newlyOccupying = selectedRows.filter((row) => isStudentOccupyingSeat(parseAdmissionData(row.record_data))).length
    const capacity = Math.max(0, Number(sec.capacity || 0))
    if (newlyOccupying > 0 && targetFilled + newlyOccupying > capacity) {
      await connection.rollback()
      return res.status(409).json({
        message: `Target section ${sec.name} only has ${Math.max(0, capacity - targetFilled)} seat(s) left (${newlyOccupying} requested).`,
      })
    }

    const promotedStudents = []
    for (const row of selectedRows) {
      const prev = parseAdmissionData(row.record_data) || {}
      const updated = {
        ...prev,
        id: String(row.id),
        admissionNo: String(prev.admissionNo || row.admission_no || row.id),
        branchId: targetBranchId,
        branchCode: targetBranchCode,
        classId: String(cls.id),
        class: cls.name,
        sectionId: String(sec.id),
        section: sec.name,
        academicYear: targetAcademicYear || prev.academicYear || '2026-2027',
        promotedFromClass: prev.class || '',
        promotedFromSection: prev.section || '',
        promotedAt: new Date().toISOString(),
        studentPhoto: row.photo_data || '',
      }
      await connection.execute(
        'UPDATE students SET branch_id = ?, record_data = ? WHERE id = ?',
        [targetBranchId, JSON.stringify({ ...updated, studentPhoto: '' }), updated.id],
      )
      await connection.execute('UPDATE users SET branch_id = ? WHERE student_id = ?', [targetBranchId, updated.id])
      await syncStudentGuardiansToParents(connection, updated)
      await syncArabicAllocationsForStudent(connection, updated, {
        prevBranchId: row.branch_id,
        mode: 'update',
        actor: req.user,
      })
      promotedStudents.push(updated)
    }

    await connection.commit()
    return res.json({ promotedCount: promotedStudents.length, students: promotedStudents })
  } catch (error) {
    await connection.rollback()
    throw error
  } finally {
    connection.release()
  }
}

export async function bulkImport(req, res) {
  const rawRows = Array.isArray(req.body?.rows) ? req.body.rows : []
  const defaultBranchId = String(req.body?.branchId || '').trim()

  if (!rawRows.length || rawRows.length > 250) {
    return res.status(400).json({ message: 'Provide between 1 and 250 student rows to import.' })
  }

  const connection = await db.getConnection()
  try {
    await connection.beginTransaction()

    const [branchRows] = await connection.execute("SELECT id, code, branch_data FROM admin_branches WHERE id <> 'all'")
    const branchesById = new Map()
    for (const r of branchRows) {
      const parsed = parseAdmissionData(r.branch_data) || {}
      branchesById.set(String(r.id), {
        id: String(r.id),
        code: String(parsed.code || r.code || r.id),
        name: String(parsed.name || r.id),
      })
    }

    const { classes, sections } = await loadAcademicClassesAndSections(connection, { forUpdate: true })
    const [allStudentRows] = await connection.execute(
      'SELECT id, admission_no, branch_id, record_data FROM students FOR UPDATE',
    )
    const sectionOccupancy = countSectionOccupancy(allStudentRows, classes, sections)
    const existingAdmByBranch = new Map()
    for (const row of allStudentRows) {
      const parsed = parseAdmissionData(row.record_data)
      if (parsed?.trashed) continue
      const bId = String(row.branch_id || '')
      if (!existingAdmByBranch.has(bId)) existingAdmByBranch.set(bId, new Set())
      const adm = String(row.admission_no || parsed?.admissionNo || '').trim().toLowerCase()
      if (adm) existingAdmByBranch.get(bId).add(adm)
    }

    const imported = []
    const errors = []

    for (let i = 0; i < rawRows.length; i++) {
      const raw = rawRows[i] && typeof rawRows[i] === 'object' ? rawRows[i] : {}
      const rowNumber = i + 1
      const branchId = String(raw.branchId || defaultBranchId || '').trim()
      const name = String(raw.name || '').trim()
      const admissionNo = String(raw.admissionNo || raw.rollNo || '').trim()
      const contact = String(raw.contact || raw.phone || '').replace(/\D/g, '')

      if (!name || !admissionNo) {
        errors.push({ rowNumber, admissionNo, message: 'Name and admissionNo are required.' })
        continue
      }
      if (!branchesById.has(branchId)) {
        errors.push({ rowNumber, admissionNo, message: 'Invalid or unknown branchId.' })
        continue
      }
      if (isBranchScoped(req.user) && branchId !== req.user.branchId) {
        errors.push({ rowNumber, admissionNo, message: 'Cannot import students into another campus.' })
        continue
      }
      if (contact && !/^\d{10}$/.test(contact)) {
        errors.push({ rowNumber, admissionNo, message: 'Contact must be a 10-digit mobile number.' })
        continue
      }

      if (!existingAdmByBranch.has(branchId)) existingAdmByBranch.set(branchId, new Set())
      const branchAdmSet = existingAdmByBranch.get(branchId)
      if (branchAdmSet.has(admissionNo.toLowerCase())) {
        errors.push({ rowNumber, admissionNo, message: 'Duplicate admission number in branch.' })
        continue
      }

      const validation = validateBranchClassSection({
        branchId,
        classId: raw.classId,
        className: raw.class || raw.className,
        sectionId: raw.sectionId,
        sectionName: raw.section,
        classes,
        sections,
      })
      if (validation.message) {
        errors.push({ rowNumber, admissionNo, message: validation.message })
        continue
      }
      const { cls, sec } = validation

      const status = ['Active', 'Inactive', 'Deactivated'].includes(String(raw.status || ''))
        ? String(raw.status)
        : 'Active'
      const accountStatus = status === 'Deactivated' ? 'Deactivated' : 'Active'
      const occupies = status === 'Active'
      if (occupies) {
        const cap = Math.max(0, Number(sec.capacity || 0))
        const filled = sectionOccupancy.get(String(sec.id)) || 0
        if (cap <= 0 || filled >= cap) {
          errors.push({ rowNumber, admissionNo, message: `${sec.name} has reached maximum capacity (${cap}).` })
          continue
        }
        sectionOccupancy.set(String(sec.id), filled + 1)
      }

      const id =
        typeof raw.id === 'string' && /^[a-zA-Z0-9_-]{1,80}$/.test(raw.id)
          ? raw.id
          : `JH-${Date.now()}-${crypto.randomUUID().slice(0, 8)}`
      const branchInfo = branchesById.get(branchId)
      const gender = String(raw.gender || 'Male').trim() || 'Male'
      const record = {
        id,
        admissionNo,
        rollNo: String(raw.rollNo || admissionNo).trim(),
        name,
        gender,
        classId: String(cls.id),
        class: cls.name,
        sectionId: String(sec.id),
        section: sec.name,
        branchId,
        branchCode: branchInfo.code,
        parentName: String(raw.parentName || 'Parent / Guardian').trim(),
        contact: contact || '',
        email: String(raw.email || '').trim(),
        dob: String(raw.dob || '').trim(),
        academicYear: String(raw.academicYear || '2026-2027').trim(),
        feeStatus: String(raw.feeStatus || 'Pending').trim(),
        attendance: String(raw.attendance || '100%').trim(),
        status,
        accountStatus,
        avatarColor: gender.toLowerCase() === 'female' ? 'bg-rose-100 text-rose-800' : 'bg-emerald-100 text-emerald-800',
        studentPhoto: '',
      }

      await connection.execute(
        'INSERT INTO students (id, admission_no, branch_id, record_data, photo_data) VALUES (?, ?, ?, ?, ?)',
        [record.id, record.admissionNo, record.branchId, JSON.stringify({ ...record, studentPhoto: '' }), ''],
      )
      await syncStudentGuardiansToParents(connection, record)
      branchAdmSet.add(admissionNo.toLowerCase())
      imported.push(record)
    }

    if (imported.length === 0) {
      await connection.rollback()
      return res.status(400).json({
        message: errors[0]?.message || 'No valid student rows could be imported.',
        importedCount: 0,
        skippedCount: errors.length,
        errors,
      })
    }

    await connection.commit()
    return res.status(201).json({
      importedCount: imported.length,
      skippedCount: errors.length,
      students: imported,
      errors,
    })
  } catch (error) {
    await connection.rollback()
    throw error
  } finally {
    connection.release()
  }
}
