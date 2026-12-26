import crypto from 'node:crypto'
import { db, run } from '../db.js'
import { ROLES, isBranchScoped } from '../auth/roles.js'
import { checkBranchAccess } from '../middleware/auth.js'
import { CERTIFICATE_PLACEHOLDERS, CERTIFICATE_TYPES } from '../../seed-data/certificateData.js'
import { parseAdmissionData, validBranchId, validImageDataUrl } from '../utils/helpers.js'

const VALID_ORIENTATIONS = new Set(['Portrait', 'Landscape'])
const VALID_USERS = new Set(['Student', 'Employee'])

function validColor(value, fallback) {
  const str = String(value || '').trim()
  return /^#[0-9a-fA-F]{3,8}$/.test(str) ? str : fallback
}

function validCertificateTemplate(tpl) {
  return (
    tpl &&
    typeof tpl === 'object' &&
    !Array.isArray(tpl) &&
    typeof tpl.name === 'string' &&
    tpl.name.trim().length > 0 &&
    tpl.name.trim().length <= 160 &&
    typeof tpl.certificateType === 'string' &&
    tpl.certificateType.trim().length > 0 &&
    VALID_USERS.has(tpl.applicableUser) &&
    validBranchId(tpl.branchId || '1') &&
    VALID_ORIENTATIONS.has(tpl.orientation || 'Portrait') &&
    typeof tpl.bodyTemplate === 'string' &&
    tpl.bodyTemplate.trim().length > 0 &&
    validImageDataUrl(tpl.logo) &&
    validImageDataUrl(tpl.backgroundImage) &&
    validImageDataUrl(tpl.principalSignature) &&
    validImageDataUrl(tpl.authorizedSignature) &&
    validImageDataUrl(tpl.sealImage)
  )
}

function serializeTemplateRow(row) {
  const base = parseAdmissionData(row.record_data) || {}
  return {
    ...base,
    id: String(row.id),
    branchId: String(row.branch_id || base.branchId || '1'),
    certificateType: String(row.certificate_type || base.certificateType || 'Bonafide Certificate'),
    applicableUser: String(row.applicable_user || base.applicableUser || 'Student'),
    logo: row.logo_data || '',
    backgroundImage: row.background_data || '',
    principalSignature: row.principal_sign_data || '',
    authorizedSignature: row.authorized_sign_data || '',
    sealImage: row.seal_data || '',
    createdAt: row.created_at ? new Date(row.created_at).toISOString() : base.createdAt || '',
    updatedAt: row.updated_at ? new Date(row.updated_at).toISOString() : base.updatedAt || '',
  }
}

function interpolateCertificateText(templateText, values) {
  return String(templateText || '').replace(/\{\{\s*([a-zA-Z0-9_]+)\s*\}\}/g, (_match, key) => {
    const val = values[key]
    return val !== undefined && val !== null && String(val).trim() !== '' ? String(val) : '—'
  })
}

export async function bootstrapCertificates(req, res) {
  const scopeBranch = isBranchScoped(req.user)
    ? String(req.user.branchId || '1')
    : (req.query.branch && req.query.branch !== 'all' ? String(req.query.branch) : 'all')

  const [tplRows, issuedRows, branchRows, stuRows, empRows] = await Promise.all([
    db.query('SELECT * FROM certificate_templates ORDER BY created_at DESC'),
    scopeBranch !== 'all'
      ? db.query('SELECT * FROM issued_certificates WHERE branch_id = ? ORDER BY created_at DESC', [scopeBranch])
      : db.query('SELECT * FROM issued_certificates ORDER BY created_at DESC'),
    db.query("SELECT branch_data FROM admin_branches WHERE id <> 'all' ORDER BY id ASC"),
    scopeBranch !== 'all'
      ? db.query('SELECT id, admission_no, branch_id, record_data, photo_data FROM students WHERE branch_id = ? ORDER BY created_at DESC', [scopeBranch])
      : db.query('SELECT id, admission_no, branch_id, record_data, photo_data FROM students ORDER BY created_at DESC'),
    scopeBranch !== 'all'
      ? db.query('SELECT id, employee_id, branch_id, record_data, photo_data FROM employees WHERE branch_id = ? ORDER BY created_at DESC', [scopeBranch])
      : db.query('SELECT id, employee_id, branch_id, record_data, photo_data FROM employees ORDER BY created_at DESC'),
  ])

  const branches = branchRows[0].map((r) => {
    const b = parseAdmissionData(r.branch_data) || {}
    return {
      id: String(b.id),
      name: String(b.name || ''),
      shortName: String(b.shortName || b.name || ''),
      code: String(b.code || ''),
    }
  })

  const students = stuRows[0]
    .map((r) => {
      const s = parseAdmissionData(r.record_data) || {}
      return {
        id: String(r.id),
        admissionNo: String(r.admission_no || r.id),
        name: String(s.name || `${s.firstName || ''} ${s.lastName || ''}`.trim() || ''),
        className: String(s.class || s.className || ''),
        section: String(s.section || ''),
        parentName: String(s.parentName || s.fatherName || ''),
        dob: String(s.dob || s.dateOfBirth || ''),
        academicYear: String(s.academicYear || '2026-2027'),
        branchId: String(r.branch_id || '1'),
        photo: r.photo_data || s.studentPhoto || s.photo || '',
        status: String(s.status || 'Active'),
        trashed: Boolean(s.trashed),
      }
    })
    .filter((s) => !s.trashed && s.status !== 'Deactivated')

  const employees = empRows[0]
    .map((r) => {
      const e = parseAdmissionData(r.record_data) || {}
      return {
        id: String(r.id),
        employeeId: String(r.employee_id || r.id),
        name: String(e.name || ''),
        role: String(e.designation || e.role || 'Staff'),
        department: String(e.department || 'Administration'),
        branchId: String(r.branch_id || '1'),
        photo: r.photo_data || e.profileImage || '',
        status: String(e.status || 'Active'),
        trashed: Boolean(e.trashed),
      }
    })
    .filter((e) => !e.trashed && e.status !== 'Deactivated')

  const templates = tplRows[0].map(serializeTemplateRow)
  const issuedCertificates = issuedRows[0].map((row) => ({
    ...parseAdmissionData(row.record_data),
    id: String(row.id),
    certificateNo: String(row.certificate_no),
    templateId: String(row.template_id),
    certificateType: String(row.certificate_type),
    applicableUser: String(row.applicable_user),
    holderId: String(row.holder_id),
    branchId: String(row.branch_id || '1'),
    issueDate: String(row.issue_date || ''),
    expiryDate: String(row.expiry_date || ''),
    status: String(row.status || 'Issued'),
    createdAt: row.created_at ? new Date(row.created_at).toISOString() : '',
  }))

  return res.json({
    templates,
    issuedCertificates,
    certificateTypes: CERTIFICATE_TYPES,
    placeholders: CERTIFICATE_PLACEHOLDERS,
    branches,
    students,
    employees,
  })
}

export async function listCertificateTemplates(_req, res) {
  const [rows] = await db.query('SELECT * FROM certificate_templates ORDER BY created_at DESC')
  return res.json({ templates: rows.map(serializeTemplateRow) })
}

export async function createCertificateTemplate(req, res) {
  const tpl = req.body || {}
  if (!validCertificateTemplate(tpl)) {
    return res.status(400).json({
      message: 'Template name, certificate type, recipient type (Student/Employee), branch, body text, and valid artwork are required.',
    })
  }
  const branchId = isBranchScoped(req.user)
    ? String(req.user.branchId || '1')
    : String(tpl.branchId || '1')
  const id =
    typeof tpl.id === 'string' && /^[a-zA-Z0-9_-]{3,80}$/.test(tpl.id)
      ? tpl.id
      : `CERT-TPL-${Date.now().toString(36).toUpperCase()}-${crypto.randomBytes(2).toString('hex').toUpperCase()}`

  const record = {
    id,
    name: tpl.name.trim(),
    certificateType: tpl.certificateType.trim(),
    applicableUser: tpl.applicableUser,
    branchId,
    orientation: tpl.orientation || 'Portrait',
    pageSize: 'A4',
    primaryColor: validColor(tpl.primaryColor, '#0F3A78'),
    accentColor: validColor(tpl.accentColor, '#B45309'),
    headerTitle: String(tpl.headerTitle || 'JH SCHOOL').trim(),
    headerSubtitle: String(tpl.headerSubtitle || '').trim(),
    certificateHeading: String(tpl.certificateHeading || tpl.certificateType.toUpperCase()).trim(),
    bodyTemplate: tpl.bodyTemplate.trim(),
    footerNote: String(tpl.footerNote || '').trim(),
    leftSignLabel: String(tpl.leftSignLabel || 'Class Teacher').trim(),
    rightSignLabel: String(tpl.rightSignLabel || 'Principal').trim(),
    showQrVerification: tpl.showQrVerification !== false,
    showSchoolSeal: tpl.showSchoolSeal !== false,
    showBorder: tpl.showBorder !== false,
    createdAt: new Date().toISOString(),
  }

  try {
    await run(
      `INSERT INTO certificate_templates
        (id, branch_id, certificate_type, applicable_user, record_data, logo_data, background_data, principal_sign_data, authorized_sign_data, seal_data)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        id,
        branchId,
        record.certificateType,
        record.applicableUser,
        JSON.stringify(record),
        tpl.logo || '',
        tpl.backgroundImage || '',
        tpl.principalSignature || '',
        tpl.authorizedSignature || '',
        tpl.sealImage || '',
      ],
    )
  } catch (error) {
    if (error.code === 'ER_DUP_ENTRY') {
      return res.status(409).json({ message: 'This certificate template ID already exists.' })
    }
    throw error
  }

  return res.status(201).json({
    template: {
      ...record,
      logo: tpl.logo || '',
      backgroundImage: tpl.backgroundImage || '',
      principalSignature: tpl.principalSignature || '',
      authorizedSignature: tpl.authorizedSignature || '',
      sealImage: tpl.sealImage || '',
    },
  })
}

export async function updateCertificateTemplate(req, res) {
  const id = String(req.params.id || '').trim()
  const tpl = req.body || {}
  if (!validCertificateTemplate(tpl)) {
    return res.status(400).json({
      message: 'Template name, certificate type, recipient type, body text, and valid artwork are required.',
    })
  }
  const branchId = isBranchScoped(req.user)
    ? String(req.user.branchId || '1')
    : String(tpl.branchId || '1')
  const record = {
    id,
    name: tpl.name.trim(),
    certificateType: tpl.certificateType.trim(),
    applicableUser: tpl.applicableUser,
    branchId,
    orientation: tpl.orientation || 'Portrait',
    pageSize: 'A4',
    primaryColor: validColor(tpl.primaryColor, '#0F3A78'),
    accentColor: validColor(tpl.accentColor, '#B45309'),
    headerTitle: String(tpl.headerTitle || 'JH SCHOOL').trim(),
    headerSubtitle: String(tpl.headerSubtitle || '').trim(),
    certificateHeading: String(tpl.certificateHeading || tpl.certificateType.toUpperCase()).trim(),
    bodyTemplate: tpl.bodyTemplate.trim(),
    footerNote: String(tpl.footerNote || '').trim(),
    leftSignLabel: String(tpl.leftSignLabel || 'Class Teacher').trim(),
    rightSignLabel: String(tpl.rightSignLabel || 'Principal').trim(),
    showQrVerification: tpl.showQrVerification !== false,
    showSchoolSeal: tpl.showSchoolSeal !== false,
    showBorder: tpl.showBorder !== false,
    updatedAt: new Date().toISOString(),
  }

  const result = await run(
    `UPDATE certificate_templates
     SET branch_id = ?, certificate_type = ?, applicable_user = ?, record_data = ?,
         logo_data = ?, background_data = ?, principal_sign_data = ?, authorized_sign_data = ?, seal_data = ?
     WHERE id = ?`,
    [
      branchId,
      record.certificateType,
      record.applicableUser,
      JSON.stringify(record),
      tpl.logo || '',
      tpl.backgroundImage || '',
      tpl.principalSignature || '',
      tpl.authorizedSignature || '',
      tpl.sealImage || '',
      id,
    ],
  )
  if (!result.affectedRows) {
    return res.status(404).json({ message: 'Certificate template not found.' })
  }
  return res.json({
    template: {
      ...record,
      logo: tpl.logo || '',
      backgroundImage: tpl.backgroundImage || '',
      principalSignature: tpl.principalSignature || '',
      authorizedSignature: tpl.authorizedSignature || '',
      sealImage: tpl.sealImage || '',
    },
  })
}

export async function removeCertificateTemplate(req, res) {
  const result = await run('DELETE FROM certificate_templates WHERE id = ?', [String(req.params.id || '').trim()])
  if (!result.affectedRows) {
    return res.status(404).json({ message: 'Certificate template not found.' })
  }
  return res.status(204).end()
}

export async function listIssuedCertificates(req, res) {
  const scopeBranch = isBranchScoped(req.user)
    ? String(req.user.branchId || '1')
    : (req.query.branch && req.query.branch !== 'all' ? String(req.query.branch) : 'all')
  const [rows] = scopeBranch !== 'all'
    ? await db.execute('SELECT * FROM issued_certificates WHERE branch_id = ? ORDER BY created_at DESC', [scopeBranch])
    : await db.query('SELECT * FROM issued_certificates ORDER BY created_at DESC')

  return res.json({
    issuedCertificates: rows.map((row) => ({
      ...parseAdmissionData(row.record_data),
      id: String(row.id),
      certificateNo: String(row.certificate_no),
      templateId: String(row.template_id),
      certificateType: String(row.certificate_type),
      applicableUser: String(row.applicable_user),
      holderId: String(row.holder_id),
      branchId: String(row.branch_id || '1'),
      issueDate: String(row.issue_date || ''),
      expiryDate: String(row.expiry_date || ''),
      status: String(row.status || 'Issued'),
      createdAt: row.created_at ? new Date(row.created_at).toISOString() : '',
    })),
  })
}

export async function batchIssueCertificates(req, res) {
  const { templateId, branchId, issueDate, expiryDate, remarks, holders } = req.body || {}
  if (!templateId || !Array.isArray(holders) || holders.length === 0) {
    return res.status(400).json({ message: 'Template and at least one recipient are required.' })
  }
  const [tplRows] = await db.execute('SELECT * FROM certificate_templates WHERE id = ? LIMIT 1', [String(templateId)])
  if (!tplRows.length) {
    return res.status(404).json({ message: 'Selected certificate template was not found.' })
  }
  const template = serializeTemplateRow(tplRows[0])
  const targetBranch = isBranchScoped(req.user)
    ? String(req.user.branchId || '1')
    : String(branchId && branchId !== 'all' ? branchId : template.branchId || '1')
  const accessCheck = checkBranchAccess(req.user, targetBranch)
  if (!accessCheck.allowed) {
    return res.status(403).json({ message: 'Branch access denied for issuing certificates.' })
  }

  const [branchRows] = await db.query("SELECT id, branch_data FROM admin_branches WHERE id <> 'all'")
  const branchNameById = new Map(
    branchRows.map((r) => {
      const b = parseAdmissionData(r.branch_data) || {}
      return [String(r.id), String(b.name || b.shortName || 'JH School')]
    }),
  )

  const [existingRows] = await db.query('SELECT certificate_no FROM issued_certificates')
  let maxSeq = existingRows.reduce((max, row) => {
    const n = Number.parseInt(String(row.certificate_no || '').replace(/\D+/g, ''), 10)
    return Number.isNaN(n) ? max : Math.max(max, n)
  }, 1000)

  const todayYmd = String(issueDate || new Date().toISOString().slice(0, 10)).slice(0, 24)
  const cleanExpiry = String(expiryDate || '').slice(0, 24)
  const actor = req.user?.displayName || req.user?.email || 'Admin'
  const prefix = template.applicableUser === 'Employee' ? 'JH-EMP-CERT' : 'JH-CERT'
  const issued = []

  for (const holder of holders) {
    maxSeq += 1
    const id = `ICERT-${Date.now().toString(36).toUpperCase()}-${crypto.randomBytes(2).toString('hex').toUpperCase()}`
    const certificateNo = `${prefix}-${maxSeq}`
    const holderBranch = String(holder.branchId || targetBranch || '1')
    const branchName = branchNameById.get(holderBranch) || template.headerTitle || 'JH School'
    const values = {
      name: holder.holderName || holder.name || 'Recipient',
      admissionNo: holder.admissionNo || holder.employeeId || holder.holderId || '',
      class: holder.className || holder.role || '',
      section: holder.section || holder.department || '',
      parentName: holder.parentName || '',
      dob: holder.dob || '',
      academicYear: holder.academicYear || '2026-2027',
      branchName,
      date: todayYmd,
      certificateNo,
      remarks: holder.remarks || remarks || 'Good & Exemplary Conduct',
    }
    const renderedBody = interpolateCertificateText(template.bodyTemplate, values)
    const renderedFooter = interpolateCertificateText(template.footerNote, values)

    const record = {
      holderName: values.name,
      admissionNo: values.admissionNo,
      className: values.class,
      section: values.section,
      parentName: values.parentName,
      dob: values.dob,
      academicYear: values.academicYear,
      branchName,
      templateName: template.name,
      certificateHeading: template.certificateHeading,
      orientation: template.orientation,
      primaryColor: template.primaryColor,
      accentColor: template.accentColor,
      renderedBody,
      renderedFooter,
      remarks: values.remarks,
      qrValue: `CERT:${certificateNo}`,
      issuedBy: actor,
    }

    await run(
      `INSERT INTO issued_certificates
        (id, certificate_no, template_id, certificate_type, applicable_user, holder_id, branch_id, issue_date, expiry_date, status, record_data)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 'Issued', ?)`,
      [
        id,
        certificateNo,
        template.id,
        template.certificateType,
        template.applicableUser,
        String(holder.holderId || holder.id || values.admissionNo),
        holderBranch,
        todayYmd,
        cleanExpiry,
        JSON.stringify(record),
      ],
    )

    issued.push({
      id,
      certificateNo,
      templateId: template.id,
      certificateType: template.certificateType,
      applicableUser: template.applicableUser,
      holderId: String(holder.holderId || holder.id || values.admissionNo),
      branchId: holderBranch,
      issueDate: todayYmd,
      expiryDate: cleanExpiry,
      status: 'Issued',
      ...record,
    })
  }

  return res.status(201).json({ issuedCertificates: issued, count: issued.length })
}

export async function updateIssuedCertificateStatus(req, res) {
  const id = String(req.params.id || '').trim()
  const status = String(req.body?.status || '').trim()
  if (!['Issued', 'Revoked'].includes(status)) {
    return res.status(400).json({ message: 'Status must be Issued or Revoked.' })
  }
  const result = await run('UPDATE issued_certificates SET status = ? WHERE id = ?', [status, id])
  if (!result.affectedRows) {
    return res.status(404).json({ message: 'Issued certificate not found.' })
  }
  return res.json({ ok: true, id, status })
}

export async function removeIssuedCertificate(req, res) {
  const result = await run('DELETE FROM issued_certificates WHERE id = ?', [String(req.params.id || '').trim()])
  if (!result.affectedRows) {
    return res.status(404).json({ message: 'Issued certificate not found.' })
  }
  return res.status(204).end()
}
