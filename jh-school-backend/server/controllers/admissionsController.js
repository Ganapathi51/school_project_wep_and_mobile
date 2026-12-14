import crypto from 'node:crypto'
import { db, run } from '../db.js'
import { isBranchScoped } from '../auth/roles.js'
import { adminBranches } from '../../seed-data/adminData.js'
import { parseAdmissionData, validBranchId, validImageDataUrl } from '../utils/helpers.js'
import { syncStudentGuardiansToParents } from '../utils/parentSync.js'
import {
  countSectionOccupancy,
  isStudentOccupyingSeat,
  loadAcademicClassesAndSections,
  MAX_CAPACITY_ERROR,
  pickNextRepeatingSection,
  validateBranchClassSection,
} from '../utils/academicCapacity.js'

const DEFAULT_ADMISSION_OPTIONS = {
  classesByBranch: {},
  sections: ['A', 'B', 'C'],
  relations: ['Father', 'Mother', 'Guardian'],
  feesGroups: [
    'Term Tuition Fee',
    'Annual Comprehensive Fee',
    'RTE Free Scholarship',
    'Madarasa Boarding Fee',
  ],
}

function validAdmissionOptions(options) {
  if (!options || typeof options !== 'object' || Array.isArray(options)) return false
  if (options.classesByBranch !== undefined) {
    if (!options.classesByBranch || typeof options.classesByBranch !== 'object' || Array.isArray(options.classesByBranch)) return false
    for (const [branchId, classes] of Object.entries(options.classesByBranch)) {
      if (!validBranchId(branchId) || !Array.isArray(classes) || classes.length > 200 ||
        classes.some((value) => typeof value !== 'string' || !value.trim() || value.length > 100)) return false
    }
  }
  for (const key of ['sections', 'relations', 'feesGroups']) {
    const values = options[key]
    if (values !== undefined && (!Array.isArray(values) || values.length > 200 ||
      values.some((value) => typeof value !== 'string' || !value.trim() || value.length > 100))) return false
  }
  return Object.keys(options).some((key) => Object.hasOwn(DEFAULT_ADMISSION_OPTIONS, key))
}

function validAdmission(record) {
  return record && typeof record === 'object' && !Array.isArray(record) &&
    typeof record.id === 'string' && /^[a-zA-Z0-9_-]{1,80}$/.test(record.id) &&
    typeof record.registerNo === 'string' && record.registerNo.trim().length > 0 && record.registerNo.length <= 80 &&
    typeof record.name === 'string' && record.name.trim().length > 0 && record.name.length <= 200 &&
    validBranchId(record.branchId)
}

function validAdmissionCategory(category) {
  return category && typeof category === 'object' && !Array.isArray(category) &&
    typeof category.id === 'string' && /^[a-zA-Z0-9_-]{1,80}$/.test(category.id) &&
    typeof category.name === 'string' && category.name.trim().length > 0 && category.name.length <= 100 &&
    validBranchId(category.branchId)
}

function makeAdmissionHttpError(status, message, code = '') {
  const err = new Error(message)
  err.httpStatus = status
  if (code) err.code = code
  return err
}

async function resolveAndValidateAdmissionPlacement(
  connection,
  record,
  { required = true, includePendingAdmissions = false } = {},
) {
  const branchId = String(record.branchId || '').trim()
  const [branchRows] = await connection.execute(
    "SELECT id, code, branch_data FROM admin_branches WHERE id = ? AND id <> 'all' LIMIT 1",
    [branchId],
  )
  if (!branchRows.length) {
    throw makeAdmissionHttpError(400, 'Selected school branch does not exist.')
  }

  const hasClassInput = Boolean(record.classId || String(record.classApplied || record.class || '').trim())
  const rawSectionId = String(record.sectionId || '').trim()
  const rawSectionName = String(record.section || '').trim()
  const hasPlacementInput = Boolean(hasClassInput || (rawSectionId && rawSectionId.toLowerCase() !== 'auto') || (rawSectionName && rawSectionName.toLowerCase() !== 'auto'))
  if (!required && !hasPlacementInput) {
    return { branchRow: branchRows[0], cls: null, sec: null, classes: [], sections: [] }
  }

  const { classes, sections } = await loadAcademicClassesAndSections(connection, { forUpdate: true })
  const wantsAutoSection = Boolean(
    hasClassInput &&
    (record.autoAssignSection === true ||
      rawSectionId.toLowerCase() === 'auto' ||
      rawSectionName.toLowerCase() === 'auto' ||
      (!rawSectionId && !rawSectionName)),
  )

  if (wantsAutoSection) {
    const [studentRows] = await connection.execute(
      'SELECT id, branch_id, record_data FROM students WHERE branch_id = ? FOR UPDATE',
      [branchId],
    )
    const admissionRows = includePendingAdmissions
      ? (await connection.execute(
          'SELECT id, branch_id, record_data FROM admission_records WHERE branch_id = ? FOR UPDATE',
          [branchId],
        ))[0]
      : []
    const picked = pickNextRepeatingSection({
      branchId,
      classId: record.classId,
      className: record.classApplied || record.class,
      classes,
      sections,
      studentRows,
      admissionRows,
    })
    if (picked.message) {
      throw makeAdmissionHttpError(picked.errorStatus || 400, picked.message)
    }
    return { branchRow: branchRows[0], cls: picked.cls, sec: picked.sec, classes, sections }
  }

  const validation = validateBranchClassSection({
    branchId,
    classId: record.classId,
    className: record.classApplied || record.class,
    sectionId: record.sectionId,
    sectionName: record.section,
    classes,
    sections,
  })
  if (validation.message) {
    throw makeAdmissionHttpError(validation.errorStatus || 400, validation.message)
  }

  return { branchRow: branchRows[0], cls: validation.cls, sec: validation.sec, classes, sections }
}

async function saveApprovedStudent(connection, admission, placement = null) {
  const admissionNo = admission.registerNo.trim()
  const photo = typeof admission.studentPhoto === 'string' ? admission.studentPhoto : ''
  if (!validImageDataUrl(photo)) throw makeAdmissionHttpError(400, 'The student photo is invalid. Remove it or upload a valid image and try again.')

  const resolvedPlacement =
    placement && placement.cls && placement.sec
      ? placement
      : await resolveAndValidateAdmissionPlacement(connection, admission, { required: true })
  const { branchRow, cls, sec, classes, sections } = resolvedPlacement

  const branchData = parseAdmissionData(branchRow?.branch_data) || {}
  const resolvedBranchCode = admission.branchCode || branchRow?.code || branchData?.code || admission.branchId

  const student = {
    ...admission,
    admissionNo,
    rollNo: admission.rollNo || admission.roll || '',
    branchId: String(admission.branchId),
    classId: String(cls.id),
    classApplied: cls.name,
    class: cls.name,
    sectionId: String(sec.id),
    section: sec.name,
    academicYear: String(admission.academicYear || '2026-2027').trim(),
    contact: admission.contact || admission.phone || admission.guardianMobile || '',
    branchCode: resolvedBranchCode || admission.branchName || admission.branchId,
    feeStatus: admission.feeStatus || 'Pending',
    attendance: admission.attendance || '100%',
    status: 'Active',
    accountStatus: admission.accountStatus || 'Active',
    studentPhoto: photo,
  }
  const { studentPhoto: _photo, ...storedStudent } = student
  const [existingRows] = await connection.execute(
    'SELECT id FROM students WHERE id = ? OR admission_no = ? LIMIT 1 FOR UPDATE',
    [student.id, admissionNo],
  )
  const existing = existingRows[0]
  if (existing && existing.id !== student.id) {
    throw makeAdmissionHttpError(409, 'This registration number already belongs to another student.', 'ER_DUP_ENTRY')
  }

  if (isStudentOccupyingSeat(student)) {
    const [branchStudentRows] = await connection.execute(
      'SELECT id, branch_id, record_data FROM students WHERE branch_id = ? FOR UPDATE',
      [student.branchId],
    )
    const occupancy = countSectionOccupancy(branchStudentRows, classes, sections, {
      excludeStudentId: student.id,
    })
    const capacity = Math.max(0, Number(sec.capacity || 0))
    const filled = occupancy.get(String(sec.id)) || 0
    const prevStudentRow = branchStudentRows.find((r) => String(r.id) === String(student.id))
    const prevRecord = prevStudentRow ? parseAdmissionData(prevStudentRow.record_data) : null
    const wasSameActiveSection = Boolean(
      prevRecord &&
      isStudentOccupyingSeat(prevRecord) &&
      String(prevRecord.sectionId || '') === String(sec.id),
    )
    if (!wasSameActiveSection && (capacity <= 0 || filled >= capacity)) {
      throw makeAdmissionHttpError(409, MAX_CAPACITY_ERROR)
    }
  }

  if (existing) {
    await connection.execute(
      'UPDATE students SET admission_no = ?, branch_id = ?, record_data = ?, photo_data = ? WHERE id = ?',
      [admissionNo, student.branchId, JSON.stringify(storedStudent), photo, student.id],
    )
  } else {
    await connection.execute(
      'INSERT INTO students (id, admission_no, branch_id, record_data, photo_data) VALUES (?, ?, ?, ?, ?)',
      [student.id, admissionNo, student.branchId, JSON.stringify(storedStudent), photo],
    )
  }
  await syncStudentGuardiansToParents(connection, student)
  return student
}

export async function listAdmissions(req, res) {
  const branch = String(req.query.branch || 'all')
  if (branch !== 'all' && !validBranchId(branch)) return res.status(400).json({ message: 'Invalid branch.' })
  const [rows] = branch === 'all'
    ? await db.query('SELECT record_data FROM admission_records ORDER BY created_at DESC')
    : await db.execute("SELECT record_data FROM admission_records WHERE branch_id IN ('all', ?) ORDER BY created_at DESC", [branch])
  return res.json({ admissions: rows.map((row) => parseAdmissionData(row.record_data)) })
}

export async function createAdmission(req, res) {
  const record = req.body
  if (!validAdmission(record)) return res.status(400).json({ message: 'Student name, registration number and branch are required.' })
  if (isBranchScoped(req.user) && String(record.branchId) !== String(req.user.branchId)) {
    return res.status(403).json({ message: 'You can only create admissions for your assigned campus.' })
  }
  const isApproved = String(record.status).toLowerCase() === 'approved'
  const connection = await db.getConnection()
  try {
    await connection.beginTransaction()
    const placement = await resolveAndValidateAdmissionPlacement(connection, record, { required: isApproved })
    const { classes: _ignoreCls, sections: _ignoreSecs, ..._unused } = placement || {}
    const savedRecord = placement.cls && placement.sec
      ? {
          ...record,
          autoAssignSection: false,
          classId: String(placement.cls.id),
          classApplied: placement.cls.name,
          class: placement.cls.name,
          sectionId: String(placement.sec.id),
          section: placement.sec.name,
          academicYear: String(record.academicYear || '2026-2027').trim(),
        }
      : record
    await connection.execute('INSERT INTO admission_records (id, register_no, branch_id, record_data) VALUES (?, ?, ?, ?)',
      [savedRecord.id, savedRecord.registerNo.trim(), savedRecord.branchId, JSON.stringify(savedRecord)])
    if (isApproved) await saveApprovedStudent(connection, savedRecord, placement)
    await connection.commit()
    return res.status(201).json({ admission: savedRecord })
  } catch (error) {
    await connection.rollback()
    if (error.httpStatus) return res.status(error.httpStatus).json({ message: error.message })
    if (error.code === 'ER_DUP_ENTRY') return res.status(409).json({ message: 'This admission ID or registration number already exists.' })
    throw error
  } finally {
    connection.release()
  }
}

export async function bulkAdmissions(req, res) {
  const records = req.body?.admissions
  if (!Array.isArray(records) || records.length < 1 || records.length > 200 || !records.every(validAdmission)) {
    return res.status(400).json({ message: 'Provide 1 to 200 valid student admission records.' })
  }
  if (isBranchScoped(req.user) && records.some((r) => String(r.branchId) !== String(req.user.branchId))) {
    return res.status(403).json({ message: 'You can only import admissions into your assigned campus.' })
  }
  const connection = await db.getConnection()
  const savedRecords = []
  try {
    await connection.beginTransaction()
    for (const record of records) {
      const isApproved = String(record.status).toLowerCase() === 'approved'
      const placement = await resolveAndValidateAdmissionPlacement(connection, record, { required: isApproved })
      const savedRecord = placement.cls && placement.sec
        ? {
            ...record,
            classId: String(placement.cls.id),
            classApplied: placement.cls.name,
            class: placement.cls.name,
            sectionId: String(placement.sec.id),
            section: placement.sec.name,
            academicYear: String(record.academicYear || '2026-2027').trim(),
          }
        : record
      await connection.execute('INSERT INTO admission_records (id, register_no, branch_id, record_data) VALUES (?, ?, ?, ?)',
        [savedRecord.id, savedRecord.registerNo.trim(), savedRecord.branchId, JSON.stringify(savedRecord)])
      if (isApproved) await saveApprovedStudent(connection, savedRecord, placement)
      savedRecords.push(savedRecord)
    }
    await connection.commit()
    return res.status(201).json({ admissions: savedRecords })
  } catch (error) {
    await connection.rollback()
    if (error.httpStatus) return res.status(error.httpStatus).json({ message: error.message })
    if (error.code === 'ER_DUP_ENTRY') return res.status(409).json({ message: 'An admission ID or registration number in this import already exists.' })
    throw error
  } finally {
    connection.release()
  }
}

export async function updateAdmission(req, res) {
  const record = req.body
  if (!validAdmission(record) || record.id !== req.params.id) return res.status(400).json({ message: 'Invalid admission record.' })
  if (isBranchScoped(req.user) && String(record.branchId) !== String(req.user.branchId)) {
    return res.status(403).json({ message: 'You can only update admissions for your assigned campus.' })
  }
  const isApproved = String(record.status).toLowerCase() === 'approved'
  const connection = await db.getConnection()
  try {
    await connection.beginTransaction()
    const [currentRows] = await connection.execute('SELECT branch_id, record_data FROM admission_records WHERE id = ? FOR UPDATE', [record.id])
    if (!currentRows.length) {
      await connection.rollback()
      return res.status(404).json({ message: 'Admission record not found.' })
    }
    if (isBranchScoped(req.user) && String(currentRows[0].branch_id) !== String(req.user.branchId)) {
      await connection.rollback()
      return res.status(403).json({ message: 'You cannot update admissions from another campus.' })
    }
    const current = parseAdmissionData(currentRows[0].record_data)
    if (String(current.status).toLowerCase() === 'approved' && !isApproved) {
      await connection.rollback()
      return res.status(409).json({ message: 'This student is already enrolled. Manage their enrollment from Students.' })
    }
    const placement = await resolveAndValidateAdmissionPlacement(connection, record, { required: isApproved })
    const savedRecord = placement.cls && placement.sec
      ? {
          ...record,
          classId: String(placement.cls.id),
          classApplied: placement.cls.name,
          class: placement.cls.name,
          sectionId: String(placement.sec.id),
          section: placement.sec.name,
          academicYear: String(record.academicYear || current.academicYear || '2026-2027').trim(),
        }
      : record
    await connection.execute('UPDATE admission_records SET register_no = ?, branch_id = ?, record_data = ? WHERE id = ?',
      [savedRecord.registerNo.trim(), savedRecord.branchId, JSON.stringify(savedRecord), savedRecord.id])
    if (isApproved) await saveApprovedStudent(connection, savedRecord, placement)
    await connection.commit()
    return res.json({ admission: savedRecord })
  } catch (error) {
    await connection.rollback()
    if (error.httpStatus) return res.status(error.httpStatus).json({ message: error.message })
    if (error.code === 'ER_DUP_ENTRY') return res.status(409).json({ message: 'Another application or student already uses this registration number.' })
    throw error
  } finally {
    connection.release()
  }
}

export async function removeAdmission(req, res) {
  const connection = await db.getConnection()
  try {
    await connection.beginTransaction()
    const [rows] = await connection.execute('SELECT record_data FROM admission_records WHERE id = ? FOR UPDATE', [req.params.id])
    if (!rows.length) {
      await connection.rollback()
      return res.status(404).json({ message: 'Admission record not found.' })
    }
    const record = parseAdmissionData(rows[0].record_data)
    if (String(record.status).toLowerCase() === 'approved') {
      await connection.rollback()
      return res.status(409).json({ message: 'This student is enrolled. Manage their record from Students.' })
    }
    await connection.execute('DELETE FROM admission_records WHERE id = ?', [req.params.id])
    await connection.commit()
  } catch (error) {
    await connection.rollback()
    throw error
  } finally {
    connection.release()
  }
  return res.status(204).end()
}

export async function listCategories(_req, res) {
  const [rows] = await db.query('SELECT category_data FROM admission_categories ORDER BY branch_id, created_at')
  return res.json({ categories: rows.map((row) => parseAdmissionData(row.category_data)) })
}

export async function getAdmissionOptions(_req, res) {
  const [rows] = await db.execute(
    "SELECT record_data FROM system_settings_collections WHERE collection_key = 'admissionOptions' LIMIT 1",
  )
  const stored = rows.length ? parseAdmissionData(rows[0].record_data) : {}
  return res.json({ options: { ...DEFAULT_ADMISSION_OPTIONS, ...stored } })
}

export async function saveAdmissionOptions(req, res) {
  const patch = req.body?.options || req.body
  if (!validAdmissionOptions(patch)) {
    return res.status(400).json({ message: 'Provide valid admission option lists.' })
  }
  const [rows] = await db.execute(
    "SELECT record_data FROM system_settings_collections WHERE collection_key = 'admissionOptions' LIMIT 1",
  )
  const current = rows.length ? parseAdmissionData(rows[0].record_data) : {}
  const options = { ...DEFAULT_ADMISSION_OPTIONS, ...current, ...patch }
  await db.execute(
    "INSERT INTO system_settings_collections (collection_key, record_data) VALUES ('admissionOptions', ?) ON DUPLICATE KEY UPDATE record_data = VALUES(record_data)",
    [JSON.stringify(options)],
  )
  return res.json({ options })
}

export async function createCategory(req, res) {
  const category = req.body
  if (!validAdmissionCategory(category)) return res.status(400).json({ message: 'Category name and branch are required.' })
  try {
    await run('INSERT INTO admission_categories (id, branch_id, category_data) VALUES (?, ?, ?)',
      [category.id, category.branchId, JSON.stringify(category)])
  } catch (error) {
    if (error.code === 'ER_DUP_ENTRY') return res.status(409).json({ message: 'This admission category ID already exists for the branch.' })
    throw error
  }
  return res.status(201).json({ category })
}

export async function updateCategory(req, res) {
  const category = req.body
  if (!validAdmissionCategory(category) || category.id !== req.params.id) return res.status(400).json({ message: 'Invalid admission category.' })
  const result = await run('UPDATE admission_categories SET branch_id = ?, category_data = ? WHERE id = ?',
    [category.branchId, JSON.stringify(category), category.id])
  if (!result.affectedRows) return res.status(404).json({ message: 'Admission category not found.' })
  return res.json({ category })
}

export async function removeCategory(req, res) {
  const result = await run('DELETE FROM admission_categories WHERE id = ?', [req.params.id])
  if (!result.affectedRows) return res.status(404).json({ message: 'Admission category not found.' })
  return res.status(204).end()
}

export async function getPublicAcademicOptions(_req, res) {
  const [[branchRows], { classes, sections }, [catRows]] = await Promise.all([
    db.query("SELECT id, code, branch_data FROM admin_branches WHERE id <> 'all' ORDER BY id ASC"),
    loadAcademicClassesAndSections(db),
    db.query('SELECT branch_id, category_data FROM admission_categories ORDER BY branch_id, created_at'),
  ])

  const branches = branchRows.map((row) => {
    const b = parseAdmissionData(row.branch_data) || {}
    return {
      id: String(row.id || b.id),
      name: String(b.name || b.shortName || row.id),
      shortName: String(b.shortName || b.name || row.id),
      code: String(b.code || row.code || row.id),
    }
  })

  const activeClasses = classes
    .filter((cls) => cls && cls.status !== 'Inactive')
    .map((cls) => ({
      id: String(cls.id),
      branchId: String(cls.branchId || ''),
      name: String(cls.name || ''),
      code: String(cls.code || ''),
    }))
  const activeClassIdSet = new Set(activeClasses.map((c) => c.id))

  const activeSections = sections
    .filter((sec) => sec && sec.status !== 'Inactive' && activeClassIdSet.has(String(sec.classId || '')))
    .map((sec) => ({
      id: String(sec.id),
      branchId: String(sec.branchId || ''),
      classId: String(sec.classId || ''),
      name: String(sec.name || ''),
      code: String(sec.code || ''),
    }))

  const categories = catRows.map((row) => {
    const c = parseAdmissionData(row.category_data) || {}
    return {
      id: String(c.id || ''),
      branchId: String(row.branch_id || c.branchId || ''),
      name: String(c.name || ''),
    }
  })

  return res.json({
    branches,
    classes: activeClasses,
    sections: activeSections,
    categories,
  })
}

function buildNextOnlineTokenNumber(rows, year) {
  const prefix = `TKN-${year}-`
  let maxSeq = 0
  for (const row of rows) {
    const rec = parseAdmissionData(row.record_data)
    const token = String(rec?.tokenNumber || '').trim().toUpperCase()
    if (!token) continue
    const match = token.match(/^TKN-(\d{4})-(\d+)$/)
    if (match && match[1] === String(year)) {
      const seq = parseInt(match[2], 10)
      if (Number.isFinite(seq) && seq > maxSeq) maxSeq = seq
    } else if (!match) {
      const trailing = token.match(/(\d+)$/)
      if (trailing) {
        const seq = parseInt(trailing[1], 10)
        if (Number.isFinite(seq) && seq > maxSeq) maxSeq = seq
      }
    }
  }
  return `${prefix}${String(maxSeq + 1).padStart(4, '0')}`
}

export async function submitOnlineAdmission(req, res) {
  const form = req.body
  const required = ['firstName', 'lastName', 'gender', 'birthday', 'contactNo', 'permanentAddress', 'fatherName', 'motherName']
  if (!form || typeof form !== 'object' || required.some((key) => typeof form[key] !== 'string' || !form[key].trim())) {
    return res.status(400).json({ message: 'Complete all required student and guardian fields.' })
  }

  const [branchRows] = await db.query("SELECT id, code, branch_data FROM admin_branches WHERE id <> 'all' ORDER BY id ASC")
  const schoolName = String(form.schoolName || '').trim()
  let resolvedBranchRow = form.branchId
    ? branchRows.find((b) => String(b.id) === String(form.branchId))
    : branchRows.find((b) => {
        const parsed = parseAdmissionData(b.branch_data) || {}
        return String(parsed.name || '').toLowerCase() === schoolName.toLowerCase()
      })
  if (!resolvedBranchRow && branchRows.length > 0) {
    resolvedBranchRow = branchRows.find((b) => {
      const parsed = parseAdmissionData(b.branch_data) || {}
      return schoolName && String(parsed.name || '').toUpperCase().includes(schoolName.toUpperCase())
    }) || branchRows[0]
  }
  const branch = resolvedBranchRow ? String(resolvedBranchRow.id) : (schoolName.toUpperCase().includes('MADARASA') ? '2' : schoolName.toUpperCase().includes('RAHA') ? '3' : '1')
  const branchInfo = resolvedBranchRow ? parseAdmissionData(resolvedBranchRow.branch_data) : adminBranches.find((item) => item.id === branch)

  const hasPlacement = Boolean(form.classId || form.sectionId || form.studentClass || form.section)
  const now = Date.now()
  const year = new Date(now).getFullYear()
  const id = `ADM-${now}-${crypto.randomBytes(3).toString('hex')}`
  const registerNo = `APP-${year}-${String(now).slice(-6)}-${crypto.randomBytes(2).toString('hex')}`
  const record = {
    id,
    registerNo,
    tokenNumber: '',
    roll: '',
    name: `${form.firstName.trim()} ${form.lastName.trim()}`,
    branchId: branch,
    branchName: branchInfo?.name || schoolName || branch,
    classId: String(form.classId || ''),
    classApplied: String(form.studentClass || ''),
    sectionId: String(form.sectionId || ''),
    section: String(form.section || ''),
    autoAssignSection:
      form.autoAssignSection === true ||
      String(form.sectionId || '').trim().toLowerCase() === 'auto' ||
      String(form.section || '').trim().toLowerCase() === 'auto' ||
      (!String(form.sectionId || '').trim() && !String(form.section || '').trim()),
    academicYear: String(form.academicYear || '2026-2027').trim(),
    admissionDate: String(form.admissionDate || new Date().toISOString().slice(0, 10)),
    dob: String(form.birthday),
    gender: String(form.gender),
    bloodGroup: String(form.bloodGroup || ''),
    religion: String(form.religion || ''),
    motherTongue: String(form.motherTongue || ''),
    caste: String(form.caste || ''),
    email: String(form.email || ''),
    phone: String(form.contactNo),
    state: String(form.state || ''),
    city: String(form.city || ''),
    address: String(form.permanentAddress),
    presentAddress: String(form.presentAddress || ''),
    parentName: String(form.fatherName || form.guardianName || ''),
    motherName: String(form.motherName),
    guardianName: String(form.guardianName || ''),
    guardianRelation: String(form.guardianRelation || ''),
    category: String(form.scheme || 'REGULAR'),
    categoryId: '',
    status: 'Pending',
    route: '',
    applicationSource: 'Online',
    studentPhoto: String(form.studentPhoto || ''),
    documents: String(form.documents || ''),
  }

  const connection = await db.getConnection()
  try {
    await connection.beginTransaction()
    if (hasPlacement) {
      const placement = await resolveAndValidateAdmissionPlacement(
        connection,
        record,
        { required: true, includePendingAdmissions: true },
      )
      record.classId = String(placement.cls.id)
      record.classApplied = placement.cls.name
      record.sectionId = String(placement.sec.id)
      record.section = placement.sec.name
    }
    record.autoAssignSection = false
    const [existingRows] = await connection.query('SELECT record_data FROM admission_records FOR UPDATE')
    record.tokenNumber = buildNextOnlineTokenNumber(existingRows, year)
    await connection.execute(
      'INSERT INTO admission_records (id, register_no, branch_id, record_data) VALUES (?, ?, ?, ?)',
      [record.id, record.registerNo, record.branchId, JSON.stringify(record)],
    )
    await connection.commit()
  } catch (error) {
    await connection.rollback()
    if (error.httpStatus) return res.status(error.httpStatus).json({ message: error.message })
    if (error.code === 'ER_DUP_ENTRY') return res.status(409).json({ message: 'This application could not be submitted because its registration number already exists. Please try again.' })
    throw error
  } finally {
    connection.release()
  }
  return res.status(201).json({
    message: 'Application submitted successfully.',
    registerNo: record.registerNo,
    tokenNumber: record.tokenNumber,
    section: record.section,
    application: {
      id: record.id,
      name: record.name,
      registerNo: record.registerNo,
      tokenNumber: record.tokenNumber,
      branchName: record.branchName,
      classApplied: record.classApplied,
      section: record.section,
      admissionDate: record.admissionDate,
    },
  })
}
