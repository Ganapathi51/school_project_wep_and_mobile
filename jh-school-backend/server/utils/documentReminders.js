import crypto from 'node:crypto'
import { db } from '../db.js'
import { createNotificationRecord } from '../controllers/notificationsController.js'

export function parseYmdUtc(dateStr) {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(dateStr || '').trim())
  if (!match) return null
  const y = Number(match[1])
  const m = Number(match[2])
  const d = Number(match[3])
  const utc = Date.UTC(y, m - 1, d)
  const check = new Date(utc)
  if (check.getUTCFullYear() !== y || check.getUTCMonth() !== m - 1 || check.getUTCDate() !== d) {
    return null
  }
  return utc
}

export function getTodayUtcMs(referenceDate = new Date()) {
  const d = referenceDate instanceof Date ? referenceDate : new Date(referenceDate)
  return Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate())
}

export function computeDaysRemaining(expiryDateStr, referenceDate = new Date()) {
  const targetMs = parseYmdUtc(expiryDateStr)
  if (targetMs == null) return null
  const todayMs = getTodayUtcMs(referenceDate)
  return Math.round((targetMs - todayMs) / (24 * 60 * 60 * 1000))
}

export function evaluateDocumentExpiry(expiryDateStr, referenceDate = new Date()) {
  const daysRemaining = computeDaysRemaining(expiryDateStr, referenceDate)
  if (daysRemaining == null) {
    return {
      hasExpiry: false,
      daysRemaining: null,
      expiryStatus: 'No Expiry',
      dueMilestone: null,
      needsRenewal: false,
      urgencyTone: 'slate',
    }
  }
  if (daysRemaining < 0) {
    return {
      hasExpiry: true,
      daysRemaining,
      expiryStatus: 'Expired',
      dueMilestone: 'expired',
      needsRenewal: true,
      urgencyTone: 'rose',
    }
  }
  if (daysRemaining <= 1) {
    return {
      hasExpiry: true,
      daysRemaining,
      expiryStatus: 'Expiring in 1 Day',
      dueMilestone: '1d',
      needsRenewal: true,
      urgencyTone: 'rose',
    }
  }
  if (daysRemaining <= 7) {
    return {
      hasExpiry: true,
      daysRemaining,
      expiryStatus: 'Expiring in 1 Week',
      dueMilestone: '7d',
      needsRenewal: false,
      urgencyTone: 'amber',
    }
  }
  if (daysRemaining <= 30) {
    return {
      hasExpiry: true,
      daysRemaining,
      expiryStatus: 'Expiring in 1 Month',
      dueMilestone: '30d',
      needsRenewal: false,
      urgencyTone: 'blue',
    }
  }
  return {
    hasExpiry: true,
    daysRemaining,
    expiryStatus: 'Active',
    dueMilestone: null,
    needsRenewal: false,
    urgencyTone: 'emerald',
  }
}

export function buildExpiryReminderMessage({ title, documentNumber, expiryDate, daysRemaining, milestone }) {
  const docLabel = documentNumber ? `${title} (${documentNumber})` : title
  if (milestone === 'expired' || (daysRemaining != null && daysRemaining < 0)) {
    const overdueDays = Math.abs(Number(daysRemaining || 0))
    return {
      milestoneLabel: 'Expired',
      title: `Expired School Document: ${title}`,
      message: `School document "${docLabel}" expired on ${expiryDate} (${overdueDays} day${overdueDays === 1 ? '' : 's'} ago). Expired school documents must be renewed immediately.`,
    }
  }
  if (milestone === '1d') {
    const when = daysRemaining === 0 ? 'today' : 'in 1 day (tomorrow)'
    return {
      milestoneLabel: '1 Day Reminder',
      title: `1-Day Document Renewal Reminder: ${title}`,
      message: `School document "${docLabel}" expires ${when} on ${expiryDate}. Please renew before expiry.`,
    }
  }
  if (milestone === '7d') {
    return {
      milestoneLabel: '1 Week Reminder',
      title: `1-Week Document Renewal Reminder: ${title}`,
      message: `School document "${docLabel}" expires in ${daysRemaining} day(s) on ${expiryDate}. Please prepare renewal.`,
    }
  }
  return {
    milestoneLabel: '1 Month Reminder',
    title: `1-Month Document Renewal Reminder: ${title}`,
    message: `School document "${docLabel}" expires in ${daysRemaining} day(s) on ${expiryDate}. Plan renewal ahead of time.`,
  }
}

export async function dispatchDueSchoolDocumentReminders({ executor = db, branchId = null, referenceDate = new Date() } = {}) {
  const query = branchId && branchId !== 'all'
    ? "SELECT id, branch_id, doc_type, title, document_number, expiry_date FROM documents WHERE category = 'school' AND expiry_date <> '' AND branch_id = ?"
    : "SELECT id, branch_id, doc_type, title, document_number, expiry_date FROM documents WHERE category = 'school' AND expiry_date <> ''"
  const params = branchId && branchId !== 'all' ? [String(branchId)] : []
  const [docs] = await executor.query(query, params)

  const dispatched = []
  for (const doc of docs) {
    const evaluation = evaluateDocumentExpiry(doc.expiry_date, referenceDate)
    if (!evaluation.dueMilestone) continue

    const milestone = evaluation.dueMilestone
    const milestoneKey = milestone
    const [existing] = await executor.execute(
      'SELECT id FROM document_reminders WHERE document_id = ? AND expiry_date = ? AND milestone_key = ? LIMIT 1',
      [doc.id, doc.expiry_date, milestoneKey],
    )
    if (existing.length > 0) continue

    const content = buildExpiryReminderMessage({
      title: doc.title,
      documentNumber: doc.document_number,
      expiryDate: doc.expiry_date,
      daysRemaining: evaluation.daysRemaining,
      milestone,
    })

    const remId = `DREM-${Date.now().toString(36)}-${crypto.randomBytes(3).toString('hex')}`
    await executor.execute(
      `INSERT IGNORE INTO document_reminders
        (id, document_id, branch_id, expiry_date, milestone, milestone_key, title, message, sent_by)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'System')`,
      [remId, doc.id, String(doc.branch_id || '1'), doc.expiry_date, milestone, milestoneKey, content.title, content.message],
    )

    await createNotificationRecord(executor, {
      branchId: String(doc.branch_id || '1'),
      roleScope: 'admin',
      title: content.title,
      message: content.message,
      type: 'notice',
      category: 'school_document_expiry',
      statusTag: milestone,
      payload: {
        documentId: doc.id,
        docType: doc.doc_type,
        expiryDate: doc.expiry_date,
        milestone,
        daysRemaining: evaluation.daysRemaining,
      },
    })

    dispatched.push({
      id: remId,
      documentId: doc.id,
      title: content.title,
      milestone,
      expiryDate: doc.expiry_date,
      branchId: String(doc.branch_id || '1'),
    })
  }
  return dispatched
}

export async function buildDocumentExpirySnapshot({
  executor = db,
  branchId = 'all',
  limit = 20,
  referenceDate = new Date(),
} = {}) {
  const scopeBranch = branchId && branchId !== 'all' ? String(branchId) : 'all'

  let branchNameById = new Map()
  try {
    const [branchRows] = await executor.query(
      "SELECT id, branch_data FROM admin_branches WHERE id <> 'all'",
    )
    for (const r of branchRows) {
      let b = {}
      try {
        b = typeof r.branch_data === 'string' ? JSON.parse(r.branch_data) : (r.branch_data || {})
      } catch {
        b = {}
      }
      branchNameById.set(String(r.id), String(b.shortName || b.name || `Branch ${r.id}`))
    }
  } catch {
    branchNameById = new Map()
  }

  const docSql =
    scopeBranch !== 'all'
      ? `SELECT id, category, branch_id, owner_id, owner_name, doc_type, title, document_number, expiry_date, status
         FROM documents WHERE expiry_date <> '' AND branch_id = ?`
      : `SELECT id, category, branch_id, owner_id, owner_name, doc_type, title, document_number, expiry_date, status
         FROM documents WHERE expiry_date <> ''`
  const [docRows] = await executor.query(docSql, scopeBranch !== 'all' ? [scopeBranch] : [])

  const alerts = []
  for (const row of docRows) {
    const ev = evaluateDocumentExpiry(row.expiry_date, referenceDate)
    if (!ev.hasExpiry) continue
    if (ev.expiryStatus !== 'Expired' && !ev.dueMilestone) continue

    const bId = String(row.branch_id || '1')
    alerts.push({
      id: String(row.id),
      source: 'documents',
      category: String(row.category || 'school'),
      branchId: bId,
      branchName: branchNameById.get(bId) || `Campus ${bId}`,
      ownerId: String(row.owner_id || ''),
      ownerName: String(row.owner_name || 'School Administration'),
      docType: String(row.doc_type || ''),
      title: String(row.title || row.doc_type || 'Document'),
      documentNumber: String(row.document_number || ''),
      expiryDate: String(row.expiry_date || ''),
      daysRemaining: ev.daysRemaining,
      expiryStatus: ev.expiryStatus,
      dueMilestone: ev.dueMilestone,
      urgencyTone: ev.urgencyTone,
      needsRenewal: ev.needsRenewal,
      status: ev.expiryStatus === 'Expired' ? 'Expired' : ev.expiryStatus,
    })
  }

  // Also check any persisted transport vehicle/driver certificate expiry dates
  try {
    const [trRows] = await executor.query(
      "SELECT collection_key, record_data FROM transport_collections WHERE collection_key IN ('vehicles', 'drivers')",
    )
    const parseJson = (v) => {
      try {
        return typeof v === 'string' ? JSON.parse(v) : v
      } catch {
        return null
      }
    }
    const trMap = Object.fromEntries(trRows.map((r) => [r.collection_key, parseJson(r.record_data)]))
    const vehicles = Array.isArray(trMap.vehicles) ? trMap.vehicles : []
    const drivers = Array.isArray(trMap.drivers) ? trMap.drivers : []

    const vehicleFields = [
      ['insuranceExpiryDate', 'Vehicle Insurance'],
      ['fitnessExpiryDate', 'Vehicle Fitness Certificate'],
      ['permitExpiryDate', 'Route Permit'],
      ['pollutionCertificateExpiryDate', 'Pollution (PUC) Certificate'],
      ['taxExpiryDate', 'Road Tax'],
    ]
    for (const v of vehicles) {
      const bId = String(v.branchId || '1')
      if (scopeBranch !== 'all' && bId !== scopeBranch) continue
      const vehicleLabel = String(v.vehicleNo || v.registrationNo || v.id || 'School Vehicle')
      for (const [field, label] of vehicleFields) {
        const ymd = String(v[field] || '').trim()
        if (!ymd) continue
        const ev = evaluateDocumentExpiry(ymd, referenceDate)
        if (!ev.hasExpiry || (ev.expiryStatus !== 'Expired' && !ev.dueMilestone)) continue
        alerts.push({
          id: `TR-VEH-${v.id || vehicleLabel}-${field}`,
          source: 'transport',
          category: 'transport',
          branchId: bId,
          branchName: branchNameById.get(bId) || `Campus ${bId}`,
          ownerId: String(v.id || ''),
          ownerName: vehicleLabel,
          docType: label,
          title: `${vehicleLabel} • ${label}`,
          documentNumber: String(v.registrationNo || ''),
          expiryDate: ymd,
          daysRemaining: ev.daysRemaining,
          expiryStatus: ev.expiryStatus,
          dueMilestone: ev.dueMilestone,
          urgencyTone: ev.urgencyTone,
          needsRenewal: ev.needsRenewal,
          status: ev.expiryStatus === 'Expired' ? 'Expired' : ev.expiryStatus,
        })
      }
    }
    for (const d of drivers) {
      const bId = String(d.branchId || '1')
      if (scopeBranch !== 'all' && bId !== scopeBranch) continue
      const ymd = String(d.licenceExpiryDate || '').trim()
      if (!ymd) continue
      const ev = evaluateDocumentExpiry(ymd, referenceDate)
      if (!ev.hasExpiry || (ev.expiryStatus !== 'Expired' && !ev.dueMilestone)) continue
      const driverName = String(d.name || d.id || 'Driver')
      alerts.push({
        id: `TR-DRV-${d.id || driverName}`,
        source: 'transport',
        category: 'transport',
        branchId: bId,
        branchName: branchNameById.get(bId) || `Campus ${bId}`,
        ownerId: String(d.id || ''),
        ownerName: driverName,
        docType: 'Driver Licence',
        title: `${driverName} • Driving Licence`,
        documentNumber: String(d.licenceNo || ''),
        expiryDate: ymd,
        daysRemaining: ev.daysRemaining,
        expiryStatus: ev.expiryStatus,
        dueMilestone: ev.dueMilestone,
        urgencyTone: ev.urgencyTone,
        needsRenewal: ev.needsRenewal,
        status: ev.expiryStatus === 'Expired' ? 'Expired' : ev.expiryStatus,
      })
    }
  } catch {
    // Ignore transport lookup errors so document summary still succeeds.
  }

  alerts.sort((a, b) => (a.daysRemaining ?? 9999) - (b.daysRemaining ?? 9999))

  const expired = alerts.filter((item) => item.expiryStatus === 'Expired').length
  const expiring1Day = alerts.filter((item) => item.expiryStatus === 'Expiring in 1 Day').length
  const expiring1Week = alerts.filter((item) => item.expiryStatus === 'Expiring in 1 Week').length
  const expiring1Month = alerts.filter((item) => item.expiryStatus === 'Expiring in 1 Month').length
  const dueSoon = expiring1Day + expiring1Week + expiring1Month

  return {
    expired,
    expiring1Day,
    expiring1Week,
    expiring1Month,
    dueSoon,
    totalAlerts: expired + dueSoon,
    items: limit > 0 ? alerts.slice(0, limit) : alerts,
  }
}
