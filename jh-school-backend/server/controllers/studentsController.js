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
    studentPhoto: photoData || '',
  }
}

export async function list(req, res) {
  if (req.user?.role === ROLES.STUDENT) {
    if (!req.user.studentId) return res.json({ students: [] })
    const row = await get('SELECT record_data, photo_data FROM students WHERE id = ?', [req.user.studentId])
    return res.json({
      students: row ? [normalizeStudentRecord(row.record_data, row.photo_data)] : [],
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
  return res.json({
    students: rows.map((row) => normalizeStudentRecord(row.record_data, row.photo_data)),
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

  return res.json({
    classes: activeClasses,
    sections: enrichedSections,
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

      const [targetBranchRows] = await connection.execute(
        'SELECT id, branch_id, record_data FROM students WHERE branch_id = ? FOR UPDATE',
        [targetBranchId],
      )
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
    await connection.execute('UPDATE users SET is_active = ? WHERE student_id = ?', [loginActive ? 1 : 0, record.id])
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
