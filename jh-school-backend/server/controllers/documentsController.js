import crypto from 'node:crypto'
import { db } from '../db.js'
import { ROLES, isBranchScoped } from '../auth/roles.js'
import { checkBranchAccess } from '../middleware/auth.js'
import { parseAdmissionData, validBranchId } from '../utils/helpers.js'
import { createNotificationRecord } from './notificationsController.js'
import {
  buildExpiryReminderMessage,
  dispatchDueSchoolDocumentReminders,
  evaluateDocumentExpiry,
  parseYmdUtc,
} from '../utils/documentReminders.js'

const VALID_CATEGORIES = new Set(['student', 'employee', 'school'])
const MAX_DOCUMENT_DATA_LENGTH = 10_000_000 // ~7.5MB base64 data URL

function validAttachmentData(value) {
  if (value == null || value === '') return true
  if (typeof value !== 'string') return false
  if (value.length > MAX_DOCUMENT_DATA_LENGTH) return false
  return /^data:[a-zA-Z0-9.+/-]+;base64,/.test(value)
}

function serializeDocumentRow(row, remindersByDoc = new Map()) {
  const renewalHistory = row.renewal_history
    ? (typeof row.renewal_history === 'string' ? JSON.parse(row.renewal_history) : row.renewal_history)
    : []
  const evalResult = row.category === 'school' || row.expiry_date
    ? evaluateDocumentExpiry(row.expiry_date)
    : {
        hasExpiry: false,
        daysRemaining: null,
        expiryStatus: 'No Expiry',
        dueMilestone: null,
        needsRenewal: false,
        urgencyTone: 'slate',
      }
  const sentReminders = remindersByDoc.get(String(row.id)) || []
  const sentMilestones = [...new Set(sentReminders.map((r) => String(r.milestone)))]

  const effectiveStatus = evalResult.hasExpiry && evalResult.expiryStatus === 'Expired'
    ? 'Expired'
    : (evalResult.hasExpiry && evalResult.dueMilestone ? evalResult.expiryStatus : String(row.status || 'Active'))

  return {
    id: String(row.id),
    category: String(row.category),
    branchId: String(row.branch_id || '1'),
    ownerId: String(row.owner_id || ''),
    ownerName: String(row.owner_name || ''),
    docType: String(row.doc_type || ''),
    title: String(row.title || ''),
    documentNumber: String(row.document_number || ''),
    issueDate: String(row.issue_date || ''),
    expiryDate: String(row.expiry_date || ''),
    fileName: String(row.file_name || ''),
    fileType: String(row.file_type || ''),
    fileSize: Number(row.file_size || 0),
    hasFile: Boolean(row.has_file ?? (row.file_data ? 1 : 0)),
    notes: String(row.notes || ''),
    status: effectiveStatus,
    daysRemaining: evalResult.daysRemaining,
    expiryStatus: evalResult.expiryStatus,
    needsRenewal: evalResult.needsRenewal,
    urgencyTone: evalResult.urgencyTone,
    sentMilestones,
    renewalHistory: Array.isArray(renewalHistory) ? renewalHistory : [],
    createdBy: String(row.created_by || ''),
    updatedBy: String(row.updated_by || ''),
    createdAt: row.created_at ? new Date(row.created_at).toISOString() : '',
    updatedAt: row.updated_at ? new Date(row.updated_at).toISOString() : '',
  }
}

async function resolveOwnerDetails(category, ownerId, requestedBranchId) {
  if (category === 'school') {
    return {
      ownerId: '',
      ownerName: 'School Administration',
      branchId: validBranchId(requestedBranchId) && requestedBranchId !== 'all' ? String(requestedBranchId) : '1',
    }
  }
  const key = String(ownerId || '').trim()
  if (!key) return null

  if (category === 'student') {
    const [rows] = await db.execute(
      'SELECT id, admission_no, branch_id, record_data FROM students WHERE id = ? OR admission_no = ? LIMIT 1',
      [key, key],
    )
    if (!rows.length) return null
    const stu = parseAdmissionData(rows[0].record_data) || {}
    return {
      ownerId: String(rows[0].id),
      ownerName: `${stu.name || `${stu.firstName || ''} ${stu.lastName || ''}`.trim() || rows[0].admission_no} (${rows[0].admission_no})`,
      branchId: String(rows[0].branch_id || requestedBranchId || '1'),
    }
  }

  const [empRows] = await db.execute(
    'SELECT id, employee_id, branch_id, record_data FROM employees WHERE id = ? OR employee_id = ? LIMIT 1',
    [key, key],
  )
  if (!empRows.length) return null
  const emp = parseAdmissionData(empRows[0].record_data) || {}
  return {
    ownerId: String(empRows[0].id),
    ownerName: `${emp.name || empRows[0].employee_id} (${empRows[0].employee_id})`,
    branchId: String(empRows[0].branch_id || requestedBranchId || '1'),
  }
}

export async function bootstrapDocuments(req, res) {
  const scopeBranch = isBranchScoped(req.user)
    ? req.user.branchId
    : (req.query.branch && req.query.branch !== 'all' ? String(req.query.branch) : 'all')

  const autoDispatched = await dispatchDueSchoolDocumentReminders({
    executor: db,
    branchId: scopeBranch,
  })

  const docSql = scopeBranch !== 'all'
    ? `SELECT id, category, branch_id, owner_id, owner_name, doc_type, title, document_number,
              issue_date, expiry_date, file_name, file_type, file_size,
              (CASE WHEN file_data IS NOT NULL AND file_data <> '' THEN 1 ELSE 0 END) AS has_file,
              notes, status, renewal_history, created_by, updated_by, created_at, updated_at
       FROM documents WHERE branch_id = ? ORDER BY created_at DESC`
    : `SELECT id, category, branch_id, owner_id, owner_name, doc_type, title, document_number,
              issue_date, expiry_date, file_name, file_type, file_size,
              (CASE WHEN file_data IS NOT NULL AND file_data <> '' THEN 1 ELSE 0 END) AS has_file,
              notes, status, renewal_history, created_by, updated_by, created_at, updated_at
       FROM documents ORDER BY created_at DESC`
  const [docRows] = await db.query(docSql, scopeBranch !== 'all' ? [scopeBranch] : [])

  const remSql = scopeBranch !== 'all'
    ? 'SELECT id, document_id, branch_id, expiry_date, milestone, milestone_key, title, message, sent_by, sent_at FROM document_reminders WHERE branch_id = ? ORDER BY sent_at DESC LIMIT 200'
    : 'SELECT id, document_id, branch_id, expiry_date, milestone, milestone_key, title, message, sent_by, sent_at FROM document_reminders ORDER BY sent_at DESC LIMIT 200'
  const [remRows] = await db.query(remSql, scopeBranch !== 'all' ? [scopeBranch] : [])

  const remindersByDoc = new Map()
  const reminders = remRows.map((r) => {
    const item = {
      id: String(r.id),
      documentId: String(r.document_id),
      branchId: String(r.branch_id || '1'),
      expiryDate: String(r.expiry_date || ''),
      milestone: String(r.milestone || ''),
      title: String(r.title || ''),
      message: String(r.message || ''),
      sentBy: String(r.sent_by || 'System'),
      sentAt: r.sent_at ? new Date(r.sent_at).toISOString() : '',
    }
    const list = remindersByDoc.get(item.documentId) || []
    list.push(item)
    remindersByDoc.set(item.documentId, list)
    return item
  })

  const documents = docRows.map((row) => serializeDocumentRow(row, remindersByDoc))

  const [branchRows] = await db.query("SELECT branch_data FROM admin_branches WHERE id <> 'all' ORDER BY id ASC")
  const branches = branchRows.map((r) => {
    const b = parseAdmissionData(r.branch_data) || {}
    return { id: String(b.id), name: b.name, shortName: b.shortName || b.name, code: b.code }
  })

  const stuSql = scopeBranch !== 'all'
    ? 'SELECT id, admission_no, branch_id, record_data FROM students WHERE branch_id = ? ORDER BY created_at DESC'
    : 'SELECT id, admission_no, branch_id, record_data FROM students ORDER BY created_at DESC'
  const [studentRows] = await db.query(stuSql, scopeBranch !== 'all' ? [scopeBranch] : [])
  const students = studentRows
    .map((r) => {
      const s = parseAdmissionData(r.record_data) || {}
      return {
        id: String(r.id),
        admissionNo: String(r.admission_no || r.id),
        name: String(s.name || `${s.firstName || ''} ${s.lastName || ''}`.trim() || ''),
        class: String(s.class || s.className || ''),
        section: String(s.section || ''),
        branchId: String(r.branch_id || '1'),
        status: String(s.status || 'Active'),
      }
    })
    .filter((s) => s.status !== 'Deactivated')

  const empSql = scopeBranch !== 'all'
    ? 'SELECT id, employee_id, branch_id, record_data FROM employees WHERE branch_id = ? ORDER BY created_at DESC'
    : 'SELECT id, employee_id, branch_id, record_data FROM employees ORDER BY created_at DESC'
  const [empRows] = await db.query(empSql, scopeBranch !== 'all' ? [scopeBranch] : [])
  const employees = empRows
    .map((r) => {
      const e = parseAdmissionData(r.record_data) || {}
      return {
        id: String(r.id),
        employeeId: String(r.employee_id || r.id),
        name: String(e.name || ''),
        role: String(e.role || ''),
        branchId: String(r.branch_id || '1'),
        status: String(e.status || 'Active'),
      }
    })
    .filter((e) => e.status !== 'Deactivated' && !e.trashed)

  const schoolDocs = documents.filter((d) => d.category === 'school')
  const summary = {
    totalDocuments: documents.length,
    studentDocuments: documents.filter((d) => d.category === 'student').length,
    employeeDocuments: documents.filter((d) => d.category === 'employee').length,
    schoolDocuments: schoolDocs.length,
    expiredSchoolDocuments: schoolDocs.filter((d) => d.expiryStatus === 'Expired').length,
    expiring1Day: schoolDocs.filter((d) => d.expiryStatus === 'Expiring in 1 Day').length,
    expiring1Week: schoolDocs.filter((d) => d.expiryStatus === 'Expiring in 1 Week').length,
    expiring1Month: schoolDocs.filter((d) => d.expiryStatus === 'Expiring in 1 Month').length,
    autoRemindersDispatched: autoDispatched.length,
  }

  return res.json({
    documents,
    reminders,
    students,
    employees,
    branches,
    summary,
  })
}

export async function getDocumentsSummary(req, res) {
  const scopeBranch = isBranchScoped(req.user)
    ? req.user.branchId
    : (req.query.branch && req.query.branch !== 'all' ? String(req.query.branch) : 'all')

  await dispatchDueSchoolDocumentReminders({ executor: db, branchId: scopeBranch })

  const sql = scopeBranch !== 'all'
    ? "SELECT id, title, expiry_date FROM documents WHERE category = 'school' AND expiry_date <> '' AND branch_id = ?"
    : "SELECT id, title, expiry_date FROM documents WHERE category = 'school' AND expiry_date <> ''"
  const [rows] = await db.query(sql, scopeBranch !== 'all' ? [scopeBranch] : [])
  let expired = 0
  let dueSoon = 0
  for (const row of rows) {
    const ev = evaluateDocumentExpiry(row.expiry_date)
    if (ev.expiryStatus === 'Expired') expired += 1
    else if (ev.dueMilestone) dueSoon += 1
  }
  return res.json({ expired, dueSoon, totalAlerts: expired + dueSoon })
}

export async function downloadDocumentFile(req, res) {
  const id = String(req.params.id || '').trim()
  const [rows] = await db.execute(
    'SELECT id, branch_id, title, file_name, file_type, file_size, file_data FROM documents WHERE id = ? LIMIT 1',
    [id],
  )
  if (!rows.length) {
    return res.status(404).json({ message: 'Document not found.' })
  }
  const doc = rows[0]
  const accessCheck = checkBranchAccess(req.user, doc.branch_id)
  if (!accessCheck.allowed) {
    return res.status(403).json({ message: 'Branch access denied for this document.' })
  }
  return res.json({
    id: String(doc.id),
    title: String(doc.title || ''),
    fileName: String(doc.file_name || ''),
    fileType: String(doc.file_type || ''),
    fileSize: Number(doc.file_size || 0),
    fileData: String(doc.file_data || ''),
  })
}

export async function createDocument(req, res) {
  const {
    category,
    branchId,
    ownerId,
    docType,
    title,
    documentNumber,
    issueDate,
    expiryDate,
    fileName,
    fileType,
    fileSize,
    fileData,
    notes,
  } = req.body || {}

  const normCat = String(category || '').trim().toLowerCase()
  if (!VALID_CATEGORIES.has(normCat)) {
    return res.status(400).json({ message: 'Document category must be student, employee, or school.' })
  }
  if (!String(title || '').trim() || !String(docType || '').trim()) {
    return res.status(400).json({ message: 'Document title and type are required.' })
  }
  if (normCat === 'school' && !parseYmdUtc(expiryDate)) {
    return res.status(400).json({ message: 'A valid expiry date (YYYY-MM-DD) is required for school documents.' })
  }
  if (expiryDate && !parseYmdUtc(expiryDate)) {
    return res.status(400).json({ message: 'Invalid expiry date format (expected YYYY-MM-DD).' })
  }
  if (!validAttachmentData(fileData)) {
    return res.status(400).json({ message: 'Invalid attachment file format or file exceeds size limit.' })
  }

  const owner = await resolveOwnerDetails(normCat, ownerId, branchId)
  if (!owner) {
    return res.status(400).json({
      message: normCat === 'student'
        ? 'Valid student selection is required for student documents.'
        : 'Valid employee selection is required for employee documents.',
    })
  }
  const targetBranch = normCat === 'school'
    ? (isBranchScoped(req.user) ? req.user.branchId : owner.branchId)
    : owner.branchId
  const accessCheck = checkBranchAccess(req.user, targetBranch)
  if (!accessCheck.allowed) {
    return res.status(403).json({ message: 'Branch access denied for this document.' })
  }

  const id = `DOC-${Date.now().toString(36).toUpperCase()}-${crypto.randomBytes(2).toString('hex').toUpperCase()}`
  const evalResult = normCat === 'school' || expiryDate ? evaluateDocumentExpiry(expiryDate) : null
  const status = evalResult?.expiryStatus === 'Expired'
    ? 'Expired'
    : (evalResult?.dueMilestone ? evalResult.expiryStatus : 'Active')
  const actor = req.user.displayName || req.user.email || 'Admin'

  await db.execute(
    `INSERT INTO documents
      (id, category, branch_id, owner_id, owner_name, doc_type, title, document_number,
       issue_date, expiry_date, file_name, file_type, file_size, file_data, notes, status, renewal_history, created_by, updated_by)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      id,
      normCat,
      targetBranch,
      owner.ownerId,
      owner.ownerName,
      String(docType).trim(),
      String(title).trim(),
      String(documentNumber || '').trim(),
      String(issueDate || '').trim(),
      String(expiryDate || '').trim(),
      String(fileName || '').trim(),
      String(fileType || '').trim(),
      Math.max(0, Number(fileSize || 0)),
      fileData ? String(fileData) : '',
      String(notes || '').trim(),
      status,
      JSON.stringify([]),
      actor,
      actor,
    ],
  )

  if (normCat === 'school') {
    await dispatchDueSchoolDocumentReminders({ executor: db, branchId: targetBranch })
  }

  const [[saved]] = await db.execute('SELECT * FROM documents WHERE id = ? LIMIT 1', [id])
  return res.status(201).json({ document: serializeDocumentRow(saved) })
}

export async function updateDocument(req, res) {
  const id = String(req.params.id || '').trim()
  const [existingRows] = await db.execute('SELECT * FROM documents WHERE id = ? LIMIT 1', [id])
  if (!existingRows.length) {
    return res.status(404).json({ message: 'Document not found.' })
  }
  const existing = existingRows[0]
  const accessCheck = checkBranchAccess(req.user, existing.branch_id)
  if (!accessCheck.allowed) {
    return res.status(403).json({ message: 'Branch access denied for this document.' })
  }

  const body = req.body || {}
  const nextTitle = body.title !== undefined ? String(body.title).trim() : existing.title
  const nextDocType = body.docType !== undefined ? String(body.docType).trim() : existing.doc_type
  const nextExpiry = body.expiryDate !== undefined ? String(body.expiryDate).trim() : existing.expiry_date
  if (!nextTitle || !nextDocType) {
    return res.status(400).json({ message: 'Document title and type are required.' })
  }
  if (existing.category === 'school' && !parseYmdUtc(nextExpiry)) {
    return res.status(400).json({ message: 'A valid expiry date (YYYY-MM-DD) is required for school documents.' })
  }
  if (nextExpiry && !parseYmdUtc(nextExpiry)) {
    return res.status(400).json({ message: 'Invalid expiry date format.' })
  }
  if (body.fileData !== undefined && !validAttachmentData(body.fileData)) {
    return res.status(400).json({ message: 'Invalid attachment file format or file exceeds size limit.' })
  }

  let owner = {
    ownerId: existing.owner_id,
    ownerName: existing.owner_name,
    branchId: existing.branch_id,
  }
  if (body.ownerId !== undefined && body.ownerId !== existing.owner_id) {
    const resolved = await resolveOwnerDetails(existing.category, body.ownerId, body.branchId || existing.branch_id)
    if (!resolved) {
      return res.status(400).json({ message: 'Invalid student or employee specified.' })
    }
    const nextCheck = checkBranchAccess(req.user, resolved.branchId)
    if (!nextCheck.allowed) {
      return res.status(403).json({ message: 'Branch access denied for target record.' })
    }
    owner = resolved
  } else if (existing.category === 'school' && body.branchId && !isBranchScoped(req.user) && validBranchId(body.branchId) && body.branchId !== 'all') {
    owner.branchId = String(body.branchId)
  }

  const nextFileName = body.fileData !== undefined ? String(body.fileName || '') : existing.file_name
  const nextFileType = body.fileData !== undefined ? String(body.fileType || '') : existing.file_type
  const nextFileSize = body.fileData !== undefined ? Math.max(0, Number(body.fileSize || 0)) : existing.file_size
  const nextFileData = body.fileData !== undefined ? String(body.fileData || '') : existing.file_data
  const actor = req.user.displayName || req.user.email || 'Admin'

  await db.execute(
    `UPDATE documents
     SET branch_id = ?, owner_id = ?, owner_name = ?, doc_type = ?, title = ?, document_number = ?,
         issue_date = ?, expiry_date = ?, file_name = ?, file_type = ?, file_size = ?, file_data = ?, notes = ?, updated_by = ?
     WHERE id = ?`,
    [
      owner.branchId,
      owner.ownerId,
      owner.ownerName,
      nextDocType,
      nextTitle,
      body.documentNumber !== undefined ? String(body.documentNumber).trim() : existing.document_number,
      body.issueDate !== undefined ? String(body.issueDate).trim() : existing.issue_date,
      nextExpiry,
      nextFileName,
      nextFileType,
      nextFileSize,
      nextFileData,
      body.notes !== undefined ? String(body.notes).trim() : existing.notes,
      actor,
      id,
    ],
  )

  if (existing.category === 'school') {
    await dispatchDueSchoolDocumentReminders({ executor: db, branchId: owner.branchId })
  }

  const [[updated]] = await db.execute('SELECT * FROM documents WHERE id = ? LIMIT 1', [id])
  return res.json({ document: serializeDocumentRow(updated) })
}

export async function renewDocument(req, res) {
  const id = String(req.params.id || '').trim()
  const [rows] = await db.execute('SELECT * FROM documents WHERE id = ? LIMIT 1', [id])
  if (!rows.length) {
    return res.status(404).json({ message: 'Document not found.' })
  }
  const existing = rows[0]
  const accessCheck = checkBranchAccess(req.user, existing.branch_id)
  if (!accessCheck.allowed) {
    return res.status(403).json({ message: 'Branch access denied for this document.' })
  }

  const { issueDate, expiryDate, documentNumber, notes, fileName, fileType, fileSize, fileData } = req.body || {}
  const nextExpiryMs = parseYmdUtc(expiryDate)
  if (!nextExpiryMs) {
    return res.status(400).json({ message: 'A valid new expiry date (YYYY-MM-DD) is required to renew.' })
  }
  const ev = evaluateDocumentExpiry(expiryDate)
  if (ev.daysRemaining < 0) {
    return res.status(400).json({ message: 'New expiry date cannot be in the past when renewing a document.' })
  }
  if (fileData !== undefined && !validAttachmentData(fileData)) {
    return res.status(400).json({ message: 'Invalid attachment file format or exceeds size limit.' })
  }

  const prevHistory = existing.renewal_history
    ? (typeof existing.renewal_history === 'string' ? JSON.parse(existing.renewal_history) : existing.renewal_history)
    : []
  const actor = req.user.displayName || req.user.email || 'Admin'
  const renewalEntry = {
    renewedAt: new Date().toISOString(),
    renewedBy: actor,
    previousIssueDate: existing.issue_date || '',
    previousExpiryDate: existing.expiry_date || '',
    previousDocumentNumber: existing.document_number || '',
    newIssueDate: String(issueDate || new Date().toISOString().slice(0, 10)).trim(),
    newExpiryDate: String(expiryDate).trim(),
    notes: String(notes || 'Document renewed').trim(),
  }
  const nextHistory = [renewalEntry, ...(Array.isArray(prevHistory) ? prevHistory : [])]

  await db.execute(
    `UPDATE documents
     SET issue_date = ?, expiry_date = ?, document_number = ?, notes = ?,
         file_name = ?, file_type = ?, file_size = ?, file_data = ?,
         status = 'Active', renewal_history = ?, updated_by = ?
     WHERE id = ?`,
    [
      renewalEntry.newIssueDate,
      renewalEntry.newExpiryDate,
      documentNumber !== undefined && String(documentNumber).trim() ? String(documentNumber).trim() : existing.document_number,
      notes !== undefined ? String(notes).trim() : existing.notes,
      fileData ? String(fileName || existing.file_name || '') : existing.file_name,
      fileData ? String(fileType || existing.file_type || '') : existing.file_type,
      fileData ? Math.max(0, Number(fileSize || 0)) : existing.file_size,
      fileData ? String(fileData) : existing.file_data,
      JSON.stringify(nextHistory),
      actor,
      id,
    ],
  )

  await createNotificationRecord(db, {
    branchId: String(existing.branch_id || '1'),
    roleScope: 'admin',
    title: `School Document Renewed: ${existing.title}`,
    message: `School document "${existing.title}" has been renewed until ${renewalEntry.newExpiryDate} by ${actor}.`,
    type: 'notice',
    category: 'school_document_renewed',
    statusTag: 'Renewed',
    payload: { documentId: id, newExpiryDate: renewalEntry.newExpiryDate },
  })

  await dispatchDueSchoolDocumentReminders({ executor: db, branchId: existing.branch_id })
  const [[updated]] = await db.execute('SELECT * FROM documents WHERE id = ? LIMIT 1', [id])
  return res.json({ ok: true, document: serializeDocumentRow(updated) })
}

export async function sendDocumentRenewalReminder(req, res) {
  const id = String(req.params.id || '').trim()
  const [rows] = await db.execute('SELECT * FROM documents WHERE id = ? LIMIT 1', [id])
  if (!rows.length) {
    return res.status(404).json({ message: 'Document not found.' })
  }
  const doc = rows[0]
  const accessCheck = checkBranchAccess(req.user, doc.branch_id)
  if (!accessCheck.allowed) {
    return res.status(403).json({ message: 'Branch access denied for this document.' })
  }
  if (!doc.expiry_date) {
    return res.status(400).json({ message: 'This document has no expiry date configured.' })
  }

  const evalResult = evaluateDocumentExpiry(doc.expiry_date)
  const requestedMilestone = String(req.body?.milestone || evalResult.dueMilestone || 'manual').trim()
  const content = buildExpiryReminderMessage({
    title: doc.title,
    documentNumber: doc.document_number,
    expiryDate: doc.expiry_date,
    daysRemaining: evalResult.daysRemaining ?? 0,
    milestone: requestedMilestone === '30d' || requestedMilestone === '7d' || requestedMilestone === '1d' || requestedMilestone === 'expired'
      ? requestedMilestone
      : (evalResult.dueMilestone || '30d'),
  })

  const customMessage = String(req.body?.message || '').trim() || content.message
  const actor = req.user.displayName || req.user.email || 'Admin'
  const remId = `DREM-${Date.now().toString(36)}-${crypto.randomBytes(3).toString('hex')}`
  const milestoneKey = `manual-${Date.now()}-${crypto.randomBytes(2).toString('hex')}`

  await db.execute(
    `INSERT INTO document_reminders
      (id, document_id, branch_id, expiry_date, milestone, milestone_key, title, message, sent_by)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [remId, doc.id, String(doc.branch_id || '1'), doc.expiry_date, requestedMilestone, milestoneKey, content.title, customMessage, actor],
  )

  const notification = await createNotificationRecord(db, {
    branchId: String(doc.branch_id || '1'),
    roleScope: 'admin',
    title: content.title,
    message: customMessage,
    type: 'notice',
    category: 'school_document_expiry',
    statusTag: requestedMilestone,
    payload: {
      documentId: doc.id,
      expiryDate: doc.expiry_date,
      milestone: requestedMilestone,
      daysRemaining: evalResult.daysRemaining,
    },
  })

  return res.status(201).json({
    ok: true,
    reminder: {
      id: remId,
      documentId: doc.id,
      branchId: String(doc.branch_id || '1'),
      expiryDate: doc.expiry_date,
      milestone: requestedMilestone,
      title: content.title,
      message: customMessage,
      sentBy: actor,
      sentAt: new Date().toISOString(),
    },
    notification,
  })
}

export async function runDocumentExpiryReminders(req, res) {
  const scopeBranch = isBranchScoped(req.user)
    ? req.user.branchId
    : (req.body?.branchId && req.body.branchId !== 'all' ? String(req.body.branchId) : 'all')
  const referenceDate = req.body?.referenceDate ? new Date(req.body.referenceDate) : new Date()
  const dispatched = await dispatchDueSchoolDocumentReminders({
    executor: db,
    branchId: scopeBranch,
    referenceDate,
  })
  return res.json({ ok: true, dispatchedCount: dispatched.length, dispatched })
}

export async function deleteDocument(req, res) {
  const id = String(req.params.id || '').trim()
  const [rows] = await db.execute('SELECT id, branch_id FROM documents WHERE id = ? LIMIT 1', [id])
  if (!rows.length) {
    return res.status(404).json({ message: 'Document not found.' })
  }
  const accessCheck = checkBranchAccess(req.user, rows[0].branch_id)
  if (!accessCheck.allowed) {
    return res.status(403).json({ message: 'Branch access denied for this document.' })
  }
  await db.execute('DELETE FROM document_reminders WHERE document_id = ?', [id])
  await db.execute('DELETE FROM documents WHERE id = ?', [id])
  return res.json({ ok: true })
}
