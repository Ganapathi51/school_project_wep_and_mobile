import crypto from 'node:crypto'
import { createUser, db, get, hashPassword } from '../db.js'
import { DEFAULT_BRANCH_ADMIN_MODULES, isBranchScoped } from '../auth/roles.js'
import { employeeRoles } from '../../seed-data/employeeData.js'
import { buildDesignationMap, isEmployeeActive, resolveEmployeePortalRole } from '../utils/employeeSync.js'
import { parseAdmissionData, validBranchId, validImageDataUrl } from '../utils/helpers.js'

export const STAFF_DOCUMENT_TYPES = [
  'Aadhar / PAN Card',
  'Qualification Certificate',
  'Appointment Letter',
  'Driving Licence',
  'Police Verification Certificate',
  'Experience Certificate',
  'Medical Fitness Certificate',
  'Other Employee Document',
]

export const STANDARD_REQUIRED_STAFF_DOC_TYPES = [
  'Aadhar / PAN Card',
  'Qualification Certificate',
  'Appointment Letter',
]

const VALID_DOC_TYPE_SET = new Set(STAFF_DOCUMENT_TYPES)
const MAX_DOC_DATA_LENGTH = 10_000_000

export function computeRequiredDocTypes(roleName, designationName = '') {
  const combined = `${roleName || ''} ${designationName || ''}`.toLowerCase()
  const required = [...STANDARD_REQUIRED_STAFF_DOC_TYPES]
  if (combined.includes('driver')) {
    required.push('Driving Licence')
  }
  return required
}

export function evaluateStaffDocumentChecklist(roleName, designationName, docs = []) {
  const requiredDocTypes = computeRequiredDocTypes(roleName, designationName)
  const presentSet = new Set(
    (Array.isArray(docs) ? docs : [])
      .filter((d) => d && (d.title || d.documentNumber || d.fileData || d.fileName))
      .map((d) => String(d.docType || '').trim()),
  )
  const presentDocTypes = requiredDocTypes.filter((t) => presentSet.has(t))
  const missingDocTypes = requiredDocTypes.filter((t) => !presentSet.has(t))
  return {
    requiredDocTypes,
    presentDocTypes,
    missingDocTypes,
    isChecklistComplete: missingDocTypes.length === 0,
  }
}

function sanitizeIncomingDocuments(rawDocs = []) {
  if (!Array.isArray(rawDocs)) return []
  const cleaned = []
  for (const item of rawDocs) {
    if (!item || typeof item !== 'object') continue
    const docType = VALID_DOC_TYPE_SET.has(String(item.docType || '').trim())
      ? String(item.docType).trim()
      : 'Other Employee Document'
    const title = String(item.title || docType).trim()
    const documentNumber = String(item.documentNumber || '').trim()
    const issueDate = String(item.issueDate || '').trim()
    const expiryDate = String(item.expiryDate || '').trim()
    const fileName = String(item.fileName || '').trim()
    const fileType = String(item.fileType || '').trim()
    const fileSize = Math.max(0, Number(item.fileSize || 0) || 0)
    const fileData = typeof item.fileData === 'string' &&
      item.fileData.length <= MAX_DOC_DATA_LENGTH &&
      /^data:[a-zA-Z0-9.+/-]+;base64,/.test(item.fileData)
      ? item.fileData
      : ''
    const notes = String(item.notes || '').trim()
    if (!title && !documentNumber && !fileData) continue
    cleaned.push({
      id: /^[a-zA-Z0-9_-]{3,80}$/.test(String(item.id || ''))
        ? String(item.id)
        : `sdoc_${crypto.randomBytes(6).toString('hex')}`,
      docType,
      title: title.slice(0, 200),
      documentNumber: documentNumber.slice(0, 120),
      issueDate: issueDate.slice(0, 24),
      expiryDate: expiryDate.slice(0, 24),
      fileName: fileName.slice(0, 255),
      fileType: fileType.slice(0, 120),
      fileSize,
      fileData,
      notes: notes.slice(0, 500),
      verified: Boolean(item.verified),
    })
  }
  return cleaned
}

function stripDocFileData(docs = []) {
  return (Array.isArray(docs) ? docs : []).map(({ fileData, ...rest }) => ({
    ...rest,
    hasFile: Boolean(fileData || rest.hasFile),
  }))
}

function serializeAdmissionRow(row, desigMap = new Map(), { includeFileData = false } = {}) {
  const parsedRecord = parseAdmissionData(row.record_data) || {}
  const { portalPassword: _omitPwd, password: _omitRawPwd, passwordHash: _omitHash, ...safeRecord } = parsedRecord
  const rawDocs = row.documents_data ? parseAdmissionData(row.documents_data) : []
  const docs = Array.isArray(rawDocs) ? rawDocs : []
  const designationName = desigMap.get(String(row.designation_id || '')) || String(parsedRecord.designationName || '')
  const checklist = evaluateStaffDocumentChecklist(row.role_name, designationName, docs)

  return {
    ...safeRecord,
    id: String(row.id),
    applicationNo: String(row.application_no),
    branchId: String(row.branch_id || '1'),
    name: String(row.applicant_name || safeRecord.name || ''),
    mobile: String(row.mobile || safeRecord.mobile || ''),
    email: String(row.email || safeRecord.email || ''),
    role: String(row.role_name || safeRecord.role || 'Teacher'),
    departmentId: String(row.department_id || safeRecord.departmentId || ''),
    designationId: String(row.designation_id || safeRecord.designationId || ''),
    designationName,
    joiningDate: String(row.joining_date || safeRecord.joiningDate || ''),
    qualification: String(row.qualification || safeRecord.qualification || ''),
    status: String(row.status || 'Pending Review'),
    profileImage: row.photo_data || '',
    documents: includeFileData ? docs : stripDocFileData(docs),
    checklist,
    hasPortalPassword: Boolean(parsedRecord.portalPassword),
    approvedEmployeeId: String(row.approved_employee_id || ''),
    reviewedByName: String(row.reviewed_by_name || ''),
    reviewRemarks: String(row.review_remarks || ''),
    reviewedAt: row.reviewed_at ? new Date(row.reviewed_at).toISOString() : null,
    createdByName: String(row.created_by_name || ''),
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
    return res.status(403).json({ message: 'You do not have permission to view staff admissions from another campus.' })
  }
  const effectiveBranch = branchScoped ? String(user.branchId) : requestedBranch

  const sql = effectiveBranch === 'all'
    ? 'SELECT * FROM staff_admissions ORDER BY created_at DESC'
    : 'SELECT * FROM staff_admissions WHERE branch_id = ? ORDER BY created_at DESC'
  const params = effectiveBranch === 'all' ? [] : [effectiveBranch]

  const [[rows], [branchRows], [deptRows], [desigRows], desigMap] = await Promise.all([
    db.execute(sql, params),
    db.query("SELECT branch_data FROM admin_branches WHERE id <> 'all' ORDER BY id ASC"),
    db.query('SELECT record_data FROM employee_departments ORDER BY created_at ASC'),
    db.query('SELECT record_data FROM employee_designations ORDER BY created_at ASC'),
    buildDesignationMap(db),
  ])

  const allBranches = branchRows.map((r) => parseAdmissionData(r.branch_data)).filter(Boolean)
  const branches = branchScoped
    ? allBranches.filter((b) => String(b.id) === String(user.branchId))
    : allBranches

  const admissions = rows.map((row) => serializeAdmissionRow(row, desigMap))
  return res.json({
    admissions,
    branches,
    departments: deptRows.map((r) => parseAdmissionData(r.record_data)).filter(Boolean),
    designations: desigRows.map((r) => parseAdmissionData(r.record_data)).filter(Boolean),
    roles: employeeRoles,
    docTypes: STAFF_DOCUMENT_TYPES,
    requiredDocTypes: STANDARD_REQUIRED_STAFF_DOC_TYPES,
    summary: {
      total: admissions.length,
      pendingReview: admissions.filter((a) => a.status === 'Pending Review').length,
      approved: admissions.filter((a) => a.status === 'Approved').length,
      rejected: admissions.filter((a) => a.status === 'Rejected').length,
    },
  })
}

export async function createStaffAdmission(req, res) {
  const user = req.user
  const body = req.body || {}
  const name = String(body.name || '').trim()
  const mobile = String(body.mobile || '').trim()
  const email = String(body.email || '').trim().toLowerCase()
  const roleName = String(body.role || 'Teacher').trim()
  const departmentId = String(body.departmentId || '').trim()
  const designationId = String(body.designationId || '').trim()
  const joiningDate = String(body.joiningDate || new Date().toISOString().slice(0, 10)).trim()
  const qualification = String(body.qualification || '').trim()
  const photo = String(body.profileImage || '')

  let branchId = String(body.branchId || user.branchId || '1').trim()
  if (branchId === 'all' || !validBranchId(branchId)) branchId = '1'
  if (isBranchScoped(user)) {
    if (body.branchId && String(body.branchId) !== 'all' && String(body.branchId) !== String(user.branchId)) {
      return res.status(403).json({ message: 'You can only admit staff for your assigned campus.' })
    }
    branchId = String(user.branchId)
  }

  if (!name || !mobile || !departmentId || !designationId) {
    return res.status(400).json({ message: 'Staff name, mobile, department, and designation are required.' })
  }
  if (!validImageDataUrl(photo)) {
    return res.status(400).json({ message: 'Invalid profile photo format.' })
  }

  const branchExists = await get('SELECT id FROM admin_branches WHERE id = ? LIMIT 1', [branchId])
  if (!branchExists) {
    return res.status(400).json({ message: 'Selected campus branch does not exist.' })
  }

  const documents = sanitizeIncomingDocuments(body.documents)
  const portalPassword = typeof body.password === 'string' && body.password.length >= 8 ? body.password : ''

  const id = `SADM-${Date.now()}-${crypto.randomBytes(3).toString('hex')}`
  const dateTag = new Date().toISOString().slice(0, 10).replace(/-/g, '')
  const applicationNo = `STF-${dateTag}-${crypto.randomBytes(2).toString('hex').toUpperCase()}`

  const payloadRecord = {
    name,
    mobile,
    email,
    role: roleName,
    departmentId,
    designationId,
    joiningDate,
    qualification,
    gender: String(body.gender || '').trim(),
    dob: String(body.dob || '').trim(),
    bloodGroup: String(body.bloodGroup || '').trim(),
    religion: String(body.religion || '').trim(),
    presentAddress: String(body.presentAddress || '').trim(),
    permanentAddress: String(body.permanentAddress || '').trim(),
    totalExperience: String(body.totalExperience || '').trim(),
    experienceDetails: String(body.experienceDetails || '').trim(),
    bankName: String(body.bankName || '').trim(),
    holderName: String(body.holderName || '').trim(),
    accountNo: String(body.accountNo || '').trim(),
    ifsc: String(body.ifsc || '').trim(),
    portalPassword,
  }

  await db.execute(
    `INSERT INTO staff_admissions (
       id, branch_id, application_no, applicant_name, mobile, email, role_name,
       department_id, designation_id, joining_date, qualification, status,
       record_data, photo_data, documents_data, created_by_name
     ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'Pending Review', ?, ?, ?, ?)`,
    [
      id,
      branchId,
      applicationNo,
      name.slice(0, 200),
      mobile.slice(0, 40),
      email.slice(0, 254),
      roleName.slice(0, 120),
      departmentId.slice(0, 80),
      designationId.slice(0, 80),
      joiningDate.slice(0, 24),
      qualification.slice(0, 200),
      JSON.stringify(payloadRecord),
      photo,
      JSON.stringify(documents),
      String(user.displayName || user.email || 'Admin').slice(0, 160),
    ],
  )

  const [created, desigMap] = await Promise.all([
    get('SELECT * FROM staff_admissions WHERE id = ? LIMIT 1', [id]),
    buildDesignationMap(db),
  ])
  return res.status(201).json({ admission: serializeAdmissionRow(created, desigMap) })
}

export async function updateStaffAdmission(req, res) {
  const user = req.user
  const id = String(req.params.id || '').trim()
  const existing = await get('SELECT * FROM staff_admissions WHERE id = ? LIMIT 1', [id])
  if (!existing) return res.status(404).json({ message: 'Staff admission application not found.' })

  if (isBranchScoped(user) && String(existing.branch_id) !== String(user.branchId)) {
    return res.status(403).json({ message: 'You cannot modify applications from another campus.' })
  }
  if (existing.status === 'Approved') {
    return res.status(409).json({ message: 'Approved staff admission cannot be edited here. Manage via Employees or Documents.' })
  }

  const body = req.body || {}
  const prevRecord = parseAdmissionData(existing.record_data) || {}
  const prevDocs = existing.documents_data ? parseAdmissionData(existing.documents_data) : []

  const incomingDocs = Array.isArray(body.documents) ? body.documents : null
  let nextDocs = Array.isArray(prevDocs) ? prevDocs : []
  if (incomingDocs) {
    const prevById = new Map(nextDocs.map((d) => [String(d.id), d]))
    nextDocs = sanitizeIncomingDocuments(incomingDocs).map((d) => {
      if (!d.fileData && prevById.get(d.id)?.fileData) {
        return { ...d, fileData: prevById.get(d.id).fileData }
      }
      return d
    })
  }

  const name = body.name !== undefined ? String(body.name).trim() : String(existing.applicant_name)
  const mobile = body.mobile !== undefined ? String(body.mobile).trim() : String(existing.mobile)
  const email = body.email !== undefined ? String(body.email).trim().toLowerCase() : String(existing.email)
  const roleName = body.role !== undefined ? String(body.role).trim() : String(existing.role_name)
  const departmentId = body.departmentId !== undefined ? String(body.departmentId).trim() : String(existing.department_id)
  const designationId = body.designationId !== undefined ? String(body.designationId).trim() : String(existing.designation_id)
  const joiningDate = body.joiningDate !== undefined ? String(body.joiningDate).trim() : String(existing.joining_date)
  const qualification = body.qualification !== undefined ? String(body.qualification).trim() : String(existing.qualification)
  const photo = body.profileImage !== undefined ? (body.profileImage || '') : (existing.photo_data || '')

  if (!validImageDataUrl(photo)) {
    return res.status(400).json({ message: 'Invalid profile photo format.' })
  }

  const nextRecord = {
    ...prevRecord,
    name,
    mobile,
    email,
    role: roleName,
    departmentId,
    designationId,
    joiningDate,
    qualification,
    ...(body.gender !== undefined ? { gender: String(body.gender || '').trim() } : {}),
    ...(body.dob !== undefined ? { dob: String(body.dob || '').trim() } : {}),
    ...(body.presentAddress !== undefined ? { presentAddress: String(body.presentAddress || '').trim() } : {}),
    ...(typeof body.password === 'string' && body.password.length >= 8 ? { portalPassword: body.password } : {}),
  }

  const nextStatus = existing.status === 'Rejected' && body.resubmit ? 'Pending Review' : existing.status

  await db.execute(
    `UPDATE staff_admissions
     SET applicant_name = ?, mobile = ?, email = ?, role_name = ?, department_id = ?,
         designation_id = ?, joining_date = ?, qualification = ?, status = ?,
         record_data = ?, photo_data = ?, documents_data = ?
     WHERE id = ?`,
    [
      name.slice(0, 200),
      mobile.slice(0, 40),
      email.slice(0, 254),
      roleName.slice(0, 120),
      departmentId.slice(0, 80),
      designationId.slice(0, 80),
      joiningDate.slice(0, 24),
      qualification.slice(0, 200),
      nextStatus,
      JSON.stringify(nextRecord),
      photo,
      JSON.stringify(nextDocs),
      id,
    ],
  )

  const [updated, desigMap] = await Promise.all([
    get('SELECT * FROM staff_admissions WHERE id = ? LIMIT 1', [id]),
    buildDesignationMap(db),
  ])
  return res.json({ admission: serializeAdmissionRow(updated, desigMap) })
}

export async function reviewStaffAdmission(req, res) {
  const user = req.user
  const id = String(req.params.id || '').trim()
  const body = req.body || {}
  const action = String(body.action || '').trim().toLowerCase()
  const reviewRemarks = String(body.reviewRemarks || '').trim()

  if (action !== 'approve' && action !== 'reject') {
    return res.status(400).json({ message: 'Action must be approve or reject.' })
  }

  const connection = await db.getConnection()
  let empRecord = null
  let createdPortalUser = false
  let syncedDocsCount = 0

  try {
    await connection.beginTransaction()
    const [rows] = await connection.execute('SELECT * FROM staff_admissions WHERE id = ? LIMIT 1 FOR UPDATE', [id])
    if (!rows.length) {
      await connection.rollback()
      return res.status(404).json({ message: 'Staff admission application not found.' })
    }
    const existing = rows[0]

    if (isBranchScoped(user) && String(existing.branch_id) !== String(user.branchId)) {
      await connection.rollback()
      return res.status(403).json({ message: 'You cannot review staff admissions from another campus.' })
    }
    if (existing.status !== 'Pending Review') {
      await connection.rollback()
      return res.status(409).json({ message: `Staff admission was already ${existing.status}.` })
    }

    const reviewerName = String(user.displayName || user.email || 'Admin').slice(0, 160)

    if (action === 'reject') {
      await connection.execute(
        `UPDATE staff_admissions
         SET status = 'Rejected', reviewed_by_name = ?, review_remarks = ?, reviewed_at = NOW()
         WHERE id = ?`,
        [reviewerName, reviewRemarks, id],
      )
      await connection.commit()
    } else {
      const parsedRecord = parseAdmissionData(existing.record_data) || {}
      const docs = existing.documents_data ? parseAdmissionData(existing.documents_data) : []
      const desigMap = await buildDesignationMap(connection)
      const designationName = desigMap.get(String(existing.designation_id || '')) || ''
      const checklist = evaluateStaffDocumentChecklist(existing.role_name, designationName, docs)

      if (!checklist.isChecklistComplete) {
        await connection.rollback()
        return res.status(400).json({
          message: `Missing required staff documents: ${checklist.missingDocTypes.join(', ')}`,
          missingDocTypes: checklist.missingDocTypes,
        })
      }

      const [empIdRows] = await connection.query('SELECT employee_id FROM employees')
      const maxNum = empIdRows.reduce((max, r) => {
        const num = Number.parseInt(String(r.employee_id || '').replace(/\D+/g, ''), 10)
        return Number.isNaN(num) ? max : Math.max(max, num)
      }, 0)
      const employeeCode = `EMP-${String(maxNum + 1).padStart(3, '0')}`
      const employeeRecordId = `emp-${Date.now()}-${crypto.randomBytes(2).toString('hex')}`

      const portalPassword =
        typeof body.portalPassword === 'string' && body.portalPassword.length >= 8
          ? body.portalPassword
          : (typeof parsedRecord.portalPassword === 'string' && parsedRecord.portalPassword.length >= 8
              ? parsedRecord.portalPassword
              : '')
      const loginEmail = String(existing.email || '').trim().toLowerCase()
      const portalRole = resolveEmployeePortalRole({
        role: existing.role_name,
        designationName,
      })

      if (portalRole && loginEmail && /^\S+@\S+\.\S+$/.test(loginEmail) && portalPassword) {
        const [dupEmailRows] = await connection.execute('SELECT id FROM users WHERE email = ? LIMIT 1', [loginEmail])
        if (dupEmailRows.length) {
          await connection.rollback()
          return res.status(409).json({ message: 'A portal user account with this staff email already exists.' })
        }
      }

      const { portalPassword: _omitPwd, password: _omitRawPwd, ...cleanStaff } = parsedRecord
      empRecord = {
        ...cleanStaff,
        id: employeeRecordId,
        employeeId: employeeCode,
        branchId: String(existing.branch_id || '1'),
        name: String(existing.applicant_name),
        mobile: String(existing.mobile || ''),
        email: loginEmail,
        role: String(existing.role_name),
        departmentId: String(existing.department_id),
        designationId: String(existing.designation_id),
        designationName,
        joiningDate: String(existing.joining_date || ''),
        qualification: String(existing.qualification || ''),
        status: 'Active',
        accountStatus: 'Active',
        admissionApplicationNo: existing.application_no,
        profileImage: '',
        ...(portalPassword ? { passwordHash: hashPassword(portalPassword) } : {}),
      }

      await connection.execute(
        'INSERT INTO employees (id, employee_id, branch_id, record_data, photo_data) VALUES (?, ?, ?, ?, ?)',
        [employeeRecordId, employeeCode, String(existing.branch_id || '1'), JSON.stringify(empRecord), existing.photo_data || ''],
      )

      // Sync onboarding documents into central documents table
      for (const doc of Array.isArray(docs) ? docs : []) {
        const docId = `DOC-EMP-${Date.now()}-${crypto.randomBytes(3).toString('hex')}`
        await connection.execute(
          `INSERT INTO documents (
             id, category, branch_id, owner_id, owner_name, doc_type, title, document_number,
             issue_date, expiry_date, file_name, file_type, file_size, file_data, notes, status,
             renewal_history, created_by, updated_by
           ) VALUES (?, 'employee', ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'Active', '[]', ?, ?)`,
          [
            docId,
            String(existing.branch_id || '1'),
            employeeRecordId,
            `${existing.applicant_name} (${employeeCode})`.slice(0, 160),
            String(doc.docType || 'Other Employee Document').slice(0, 100),
            String(doc.title || doc.docType || 'Staff Document').slice(0, 200),
            String(doc.documentNumber || '').slice(0, 120),
            String(doc.issueDate || '').slice(0, 24),
            String(doc.expiryDate || '').slice(0, 24),
            String(doc.fileName || '').slice(0, 255),
            String(doc.fileType || '').slice(0, 120),
            Number(doc.fileSize || 0),
            String(doc.fileData || ''),
            String(doc.notes || `Onboarded via ${existing.application_no}`),
            reviewerName,
            reviewerName,
          ],
        )
        syncedDocsCount += 1
      }

      const sanitizedRecordForAdmission = { ...cleanStaff, hasPortalPassword: Boolean(portalPassword) }
      await connection.execute(
        `UPDATE staff_admissions
         SET status = 'Approved',
             approved_employee_id = ?,
             reviewed_by_name = ?,
             review_remarks = ?,
             reviewed_at = NOW(),
             record_data = ?
         WHERE id = ?`,
        [employeeRecordId, reviewerName, reviewRemarks, JSON.stringify(sanitizedRecordForAdmission), id],
      )

      await connection.commit()

      if (portalRole && loginEmail && /^\S+@\S+\.\S+$/.test(loginEmail) && portalPassword) {
        await createUser(loginEmail, portalPassword, {
          role: portalRole,
          displayName: String(existing.applicant_name),
          branchId: String(existing.branch_id || '1'),
          employeeId: employeeRecordId,
          isActive: isEmployeeActive(empRecord),
          ...(portalRole === 'admin' ? { allowedModules: [...DEFAULT_BRANCH_ADMIN_MODULES] } : {}),
        })
        createdPortalUser = true
      }
    }
  } catch (error) {
    await connection.rollback()
    throw error
  } finally {
    connection.release()
  }

  const [updatedRow, desigMap] = await Promise.all([
    get('SELECT * FROM staff_admissions WHERE id = ? LIMIT 1', [id]),
    buildDesignationMap(db),
  ])

  return res.json({
    admission: serializeAdmissionRow(updatedRow, desigMap),
    approvedEmployeeId: empRecord?.id || '',
    approvedEmployeeCode: empRecord?.employeeId || '',
    syncedDocsCount,
    createdPortalUser,
  })
}

export async function downloadOnboardingDocument(req, res) {
  const user = req.user
  const id = String(req.params.id || '').trim()
  const docId = String(req.params.docId || '').trim()

  const row = await get('SELECT branch_id, documents_data FROM staff_admissions WHERE id = ? LIMIT 1', [id])
  if (!row) return res.status(404).json({ message: 'Staff admission record not found.' })
  if (isBranchScoped(user) && String(row.branch_id) !== String(user.branchId)) {
    return res.status(403).json({ message: 'You cannot access documents from another campus.' })
  }

  const docs = row.documents_data ? parseAdmissionData(row.documents_data) : []
  const doc = (Array.isArray(docs) ? docs : []).find((d) => String(d.id) === docId)
  if (!doc || !doc.fileData) {
    return res.status(404).json({ message: 'No file uploaded for this document.' })
  }
  const match = String(doc.fileData).match(/^data:([^;]+);base64,(.+)$/)
  if (!match) return res.status(400).json({ message: 'Stored file payload is invalid.' })

  const mime = match[1]
  const buf = Buffer.from(match[2], 'base64')
  res.setHeader('Content-Type', mime)
  res.setHeader('Content-Disposition', `attachment; filename="${encodeURIComponent(doc.fileName || doc.title || 'document')}"`)
  return res.send(buf)
}

export async function removeStaffAdmission(req, res) {
  const user = req.user
  const id = String(req.params.id || '').trim()
  const existing = await get('SELECT branch_id, status FROM staff_admissions WHERE id = ? LIMIT 1', [id])
  if (!existing) return res.status(404).json({ message: 'Staff admission record not found.' })

  if (isBranchScoped(user) && String(existing.branch_id) !== String(user.branchId)) {
    return res.status(403).json({ message: 'You cannot delete records from another campus.' })
  }
  if (existing.status === 'Approved') {
    return res.status(409).json({ message: 'Approved staff admission records cannot be deleted.' })
  }

  await db.execute('DELETE FROM staff_admissions WHERE id = ?', [id])
  return res.status(204).end()
}
