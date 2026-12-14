import { db } from '../db.js'
import { ROLES } from '../auth/roles.js'
import {
  initialAllocations,
  initialFeesGroups,
  initialFeesTypes,
  initialFineSetups,
  initialInvoices,
  initialOfflinePayments,
  initialPaymentTypes,
  initialReminderLogs,
  saAcademicYears,
  saBranches,
  saClasses,
  saSections,
  saStudents,
} from '../../seed-data/studentAccountingData.js'
import {
  initialAccounts,
  initialTransactions,
  initialVoucherHeads,
} from '../../seed-data/officeAccountingData.js'
import { parseAdmissionData } from '../utils/helpers.js'
import { createNotificationRecord, resolveStudentIdentifiers } from './notificationsController.js'

const SA_DEFAULTS = {
  paymentTypes: initialPaymentTypes,
  feesTypes: initialFeesTypes,
  feesGroups: initialFeesGroups,
  fineSetups: initialFineSetups,
  allocations: [],
  offlinePayments: [],
  invoices: [],
  reminderLogs: [],
}

const OA_DEFAULTS = {
  accounts: [],
  voucherHeads: [],
  transactions: [],
}

export async function saBootstrap(_req, res) {
  const [saRows] = await db.query('SELECT collection_key, record_data FROM student_accounting_collections')
  const saMap = Object.fromEntries(saRows.map((r) => [r.collection_key, parseAdmissionData(r.record_data)]))
  const collections = {}
  for (const [key, fallback] of Object.entries(SA_DEFAULTS)) {
    collections[key] = Array.isArray(saMap[key]) ? saMap[key] : fallback
  }
  const existingTypeIds = new Set(collections.feesTypes.map((ft) => String(ft?.id || '')))
  for (const ft of initialFeesTypes) {
    if (!existingTypeIds.has(String(ft.id))) {
      collections.feesTypes = [...collections.feesTypes, ft]
    }
  }

  const [branchRows] = await db.query("SELECT branch_data FROM admin_branches WHERE id <> 'all'")
  const branches = branchRows.length > 0
    ? branchRows.map((row) => {
      const b = parseAdmissionData(row.branch_data)
      return {
        id: String(b.id),
        name: b.name,
        shortName: b.shortName || b.name,
        code: b.code,
      }
    })
    : saBranches.filter((b) => b.id !== 'all')

  const [studentRows] = await db.query('SELECT record_data FROM students ORDER BY created_at DESC')
  const students = studentRows.length > 0
    ? studentRows.map((row) => {
      const s = parseAdmissionData(row.record_data)
      return {
        id: String(s.id),
        admissionNo: s.admissionNo || String(s.id),
        name: s.name || '',
        class: s.class || s.className || '',
        section: s.section || '',
        parentName: s.parentName || s.fatherName || 'Parent/Guardian',
        mobile: s.contact || s.mobile || '+91 90000 00000',
        branchId: String(s.branchId || '1'),
        academicYear: s.academicYear || saAcademicYears[saAcademicYears.length - 1],
      }
    })
    : []

  const [acadRows] = await db.query("SELECT collection_key, record_data FROM academic_collections WHERE collection_key IN ('classes', 'sections', 'sessions')")
  const acadMap = Object.fromEntries(acadRows.map((r) => [r.collection_key, parseAdmissionData(r.record_data)]))
  const classSet = new Set(saClasses)
  for (const c of acadMap.classes || []) { if (c?.name) classSet.add(c.name) }
  for (const s of students) { if (s?.class) classSet.add(s.class) }
  const sectionSet = new Set(saSections)
  for (const sec of acadMap.sections || []) { if (sec?.name) sectionSet.add(sec.name) }
  for (const s of students) { if (s?.section) sectionSet.add(s.section) }
  const yearSet = new Set(saAcademicYears)
  for (const sess of acadMap.sessions || []) {
    const val = typeof sess === 'string' ? sess : sess?.name
    if (val) yearSet.add(String(val).replace(' (Active)', ''))
  }

  return res.json({
    collections,
    branches,
    academicYears: [...yearSet],
    classes: [...classSet],
    sections: [...sectionSet],
    students,
  })
}

export async function myFees(req, res) {
  const requestedId = req.query.studentId ? String(req.query.studentId) : ''
  const studentId = req.user?.role === ROLES.STUDENT ? String(req.user.studentId || '') : requestedId
  if (!studentId) {
    return res.json({
      studentId: null,
      allocations: [],
      offlinePayments: [],
      invoices: [],
      feesGroups: [],
      feesTypes: [],
      summary: { totalFees: 0, paidAmount: 0, pendingAmount: 0 },
    })
  }

  const [studentMatches] = await db.execute(
    'SELECT id, admission_no FROM students WHERE id = ? OR admission_no = ? LIMIT 1',
    [studentId, studentId],
  )
  const idSet = new Set([studentId])
  if (studentMatches.length > 0) {
    if (studentMatches[0].id) idSet.add(String(studentMatches[0].id))
    if (studentMatches[0].admission_no) idSet.add(String(studentMatches[0].admission_no))
  }

  const [saRows] = await db.query('SELECT collection_key, record_data FROM student_accounting_collections')
  const saMap = Object.fromEntries(saRows.map((r) => [r.collection_key, parseAdmissionData(r.record_data)]))
  const allocationsAll = Array.isArray(saMap.allocations) ? saMap.allocations : []
  const paymentsAll = Array.isArray(saMap.offlinePayments) ? saMap.offlinePayments : []
  const invoicesAll = Array.isArray(saMap.invoices) ? saMap.invoices : []
  const feesGroups = Array.isArray(saMap.feesGroups) ? saMap.feesGroups : initialFeesGroups
  const storedFeesTypes = Array.isArray(saMap.feesTypes) ? saMap.feesTypes : initialFeesTypes
  const existingTypeIds = new Set(storedFeesTypes.map((ft) => String(ft?.id || '')))
  const feesTypes = [
    ...storedFeesTypes,
    ...initialFeesTypes.filter((ft) => !existingTypeIds.has(String(ft.id))),
  ]

  const belongsToStudent = (rec) =>
    idSet.has(String(rec?.studentId || '')) || idSet.has(String(rec?.admissionNo || ''))

  const allocations = allocationsAll.filter(belongsToStudent)
  const offlinePayments = paymentsAll.filter(belongsToStudent)
  const invoices = invoicesAll.filter(belongsToStudent)

  let totalFees = 0
  let paidAmount = 0
  let pendingAmount = 0
  for (const a of allocations) {
    const net = Math.max(0, Number(a.totalFees || 0) - Number(a.discount || 0))
    const paid = Number(a.paidAmount || 0)
    totalFees += net
    paidAmount += paid
    pendingAmount += Math.max(0, net - paid)
  }

  return res.json({
    studentId,
    allocations,
    offlinePayments,
    invoices,
    feesGroups,
    feesTypes,
    summary: {
      totalFees,
      paidAmount,
      pendingAmount,
    },
  })
}

function classifyFeeCategory(feesGroup, feesTypes = [], specificFeeTypeId = '') {
  const typeById = new Map(feesTypes.map((t) => [String(t?.id || ''), t]))
  const ids = [
    ...(Array.isArray(feesGroup?.feeTypeIds) ? feesGroup.feeTypeIds : []),
    ...(specificFeeTypeId ? [specificFeeTypeId] : []),
  ]
  const labels = ids
    .map((id) => {
      const t = typeById.get(String(id))
      return t ? `${t.name || ''} ${t.code || ''}`.toLowerCase() : String(id || '').toLowerCase()
    })
  if (feesGroup?.name) labels.push(String(feesGroup.name).toLowerCase())
  const joined = labels.join(' ')
  const hasExam = joined.includes('exam') || joined.includes('exm')
  const hasBook = joined.includes('book') || joined.includes('bok')
  if (hasExam && hasBook) return 'exam_and_book_fee'
  if (hasExam) return 'exam_fee'
  if (hasBook) return 'book_fee'
  return 'general_fee'
}

function normalizeStatusTag(rawStatus) {
  const s = String(rawStatus || '').trim().toLowerCase()
  if (s === 'paid' || s === 'verified') return 'Paid'
  if (s === 'partially paid') return 'Partially Paid'
  if (s === 'rejected') return 'Rejected'
  if (s === 'overdue') return 'Overdue'
  return 'Pending'
}

async function emitPaymentStatusChangeNotifications(connection, prevMap, nextPayload) {
  const feesGroups = Array.isArray(nextPayload.feesGroups)
    ? nextPayload.feesGroups
    : (Array.isArray(prevMap.feesGroups) ? prevMap.feesGroups : initialFeesGroups)
  const feesTypes = Array.isArray(nextPayload.feesTypes)
    ? nextPayload.feesTypes
    : (Array.isArray(prevMap.feesTypes) ? prevMap.feesTypes : initialFeesTypes)
  const fgById = new Map(feesGroups.map((g) => [String(g?.id || ''), g]))

  const prevAllocById = new Map((Array.isArray(prevMap.allocations) ? prevMap.allocations : []).map((a) => [String(a?.id || ''), a]))
  const nextAllocations = Array.isArray(nextPayload.allocations) ? nextPayload.allocations : []
  const allocByStudentAndGroup = new Map()
  for (const a of nextAllocations) {
    allocByStudentAndGroup.set(`${String(a?.studentId || '')}|${String(a?.feesGroupId || '')}`, a)
  }

  const prevPaymentsById = new Map((Array.isArray(prevMap.offlinePayments) ? prevMap.offlinePayments : []).map((p) => [String(p?.id || ''), p]))
  const nextPayments = Array.isArray(nextPayload.offlinePayments) ? nextPayload.offlinePayments : []
  const notifiedKeys = new Set()
  const markNotified = (studentId, admissionNo, fgId) => {
    if (studentId) notifiedKeys.add(`${studentId}|${fgId || ''}`)
    if (admissionNo) notifiedKeys.add(`${admissionNo}|${fgId || ''}`)
  }

  for (const nextPay of nextPayments) {
    const id = String(nextPay?.id || '')
    if (!id) continue
    const prevPay = prevPaymentsById.get(id)
    const nextRawStatus = String(nextPay?.status || '').trim()
    const prevRawStatus = String(prevPay?.status || '').trim()
    if (prevPay && prevRawStatus === nextRawStatus) continue

    const rawStudentKey = String(nextPay?.admissionNo || nextPay?.studentId || '').trim()
    if (!rawStudentKey) continue
    const resolved = await resolveStudentIdentifiers(connection, rawStudentKey)
    const fg = fgById.get(String(nextPay?.feesGroupId || ''))
    const fgName = fg?.name || 'School Fees'
    const category = classifyFeeCategory(fg, feesTypes, nextPay?.feesTypeId)
    const studentName = String(nextPay?.studentName || resolved.studentName || resolved.admissionNo || rawStudentKey).trim()
    const amount = Number(nextPay?.amount || 0)
    const receiptNo = String(nextPay?.receiptNo || '').trim()

    const matchedAlloc =
      allocByStudentAndGroup.get(`${resolved.studentId}|${nextPay?.feesGroupId || ''}`) ||
      allocByStudentAndGroup.get(`${resolved.admissionNo}|${nextPay?.feesGroupId || ''}`)
    const netTotal = matchedAlloc
      ? Math.max(0, Number(matchedAlloc.totalFees || 0) - Number(matchedAlloc.discount || 0))
      : Number(nextPay?.totalFees || 0)
    const paidAfter = matchedAlloc ? Number(matchedAlloc.paidAmount || 0) : amount
    const remaining = Math.max(0, netTotal - paidAfter)
    const allocStatus = matchedAlloc ? String(matchedAlloc.status || '') : ''

    let title = 'Fee Payment Status Updated'
    let message = `Payment status for ${studentName} (${fgName}) changed to ${nextRawStatus}.`
    let statusTag = normalizeStatusTag(nextRawStatus)

    if (statusTag === 'Rejected') {
      title = 'Fee Payment Rejected'
      message = `Payment${receiptNo ? ` (${receiptNo})` : ''} of ₹${amount.toLocaleString('en-IN')} for ${fgName} (${studentName}) was rejected. Please check with the school office.`
    } else if (statusTag === 'Pending') {
      title = 'Fee Payment Pending Verification'
      message = `Offline payment${receiptNo ? ` (${receiptNo})` : ''} of ₹${amount.toLocaleString('en-IN')} for ${fgName} (${studentName}) is pending verification.`
    } else if (statusTag === 'Paid') {
      const effectiveStatus = allocStatus === 'Partially Paid' || remaining > 0 ? 'Partially Paid' : 'Paid'
      statusTag = effectiveStatus
      title = effectiveStatus === 'Partially Paid'
        ? 'Fee Payment Verified (Partially Paid)'
        : 'Fee Payment Verified & Paid'
      message = effectiveStatus === 'Partially Paid'
        ? `Payment${receiptNo ? ` (${receiptNo})` : ''} of ₹${amount.toLocaleString('en-IN')} for ${fgName} is verified. Remaining balance: ₹${remaining.toLocaleString('en-IN')}.`
        : `Payment${receiptNo ? ` (${receiptNo})` : ''} of ₹${amount.toLocaleString('en-IN')} for ${fgName} (${studentName}) has been verified and marked Paid.`
    }

    await createNotificationRecord(connection, {
      studentId: resolved.studentId || rawStudentKey,
      admissionNo: String(nextPay?.admissionNo || resolved.admissionNo || rawStudentKey),
      branchId: String(nextPay?.branchId || resolved.branchId || '1'),
      roleScope: 'student',
      title,
      message,
      type: 'fee',
      category,
      statusTag,
      payload: {
        source: 'offlinePayment',
        paymentId: id,
        receiptNo,
        feesGroupId: nextPay?.feesGroupId || '',
        status: statusTag,
        amount,
        remaining,
      },
    })
    markNotified(resolved.studentId, resolved.admissionNo, nextPay?.feesGroupId)
  }

  for (const nextAlloc of nextAllocations) {
    const id = String(nextAlloc?.id || '')
    if (!id) continue
    const prevAlloc = prevAllocById.get(id)
    const nextStatus = String(nextAlloc?.status || '').trim()
    const prevStatus = String(prevAlloc?.status || '').trim()
    if (prevAlloc && prevStatus === nextStatus) continue

    const rawStudentKey = String(nextAlloc?.studentId || nextAlloc?.admissionNo || '').trim()
    if (!rawStudentKey) continue
    const resolved = await resolveStudentIdentifiers(connection, rawStudentKey)
    const fgId = String(nextAlloc?.feesGroupId || '')
    if (notifiedKeys.has(`${resolved.studentId}|${fgId}`) || notifiedKeys.has(`${resolved.admissionNo}|${fgId}`)) {
      continue
    }

    const fg = fgById.get(fgId)
    const fgName = fg?.name || 'School Fees'
    const category = classifyFeeCategory(fg, feesTypes)
    const studentName = String(resolved.studentName || resolved.admissionNo || rawStudentKey).trim()
    const netTotal = Math.max(0, Number(nextAlloc?.totalFees || 0) - Number(nextAlloc?.discount || 0))
    const paidAmount = Number(nextAlloc?.paidAmount || 0)
    const balance = Math.max(0, netTotal - paidAmount)
    const statusTag = normalizeStatusTag(nextStatus)

    let title = 'Fee Status Updated'
    let message = `Fee status for ${studentName} (${fgName}) is now ${nextStatus}.`
    if (statusTag === 'Paid') {
      title = 'Fee Payment Completed (Paid)'
      message = `${fgName} fees of ₹${netTotal.toLocaleString('en-IN')} for ${studentName} have been paid in full.`
    } else if (statusTag === 'Partially Paid') {
      title = 'Fee Partially Paid'
      message = `Partial payment of ₹${paidAmount.toLocaleString('en-IN')} received for ${fgName} (${studentName}). Remaining balance: ₹${balance.toLocaleString('en-IN')}.`
    } else if (statusTag === 'Overdue') {
      title = 'Fee Payment Overdue'
      message = `${fgName} balance of ₹${balance.toLocaleString('en-IN')} for ${studentName} is overdue${nextAlloc?.dueDate ? ` (Due ${nextAlloc.dueDate})` : ''}.`
    } else {
      title = prevAlloc ? 'Fee Status Updated: Pending' : 'New Fee Allocated (Pending)'
      message = `${fgName} fee of ₹${balance.toLocaleString('en-IN')} is pending for ${studentName}${nextAlloc?.dueDate ? ` (Due ${nextAlloc.dueDate})` : ''}.`
    }

    await createNotificationRecord(connection, {
      studentId: resolved.studentId || rawStudentKey,
      admissionNo: String(resolved.admissionNo || rawStudentKey),
      branchId: String(nextAlloc?.branchId || resolved.branchId || '1'),
      roleScope: 'student',
      title,
      message,
      type: 'fee',
      category,
      statusTag,
      payload: {
        source: 'allocation',
        allocationId: id,
        feesGroupId: fgId,
        status: nextStatus || statusTag,
        paidAmount,
        balance,
      },
    })
    markNotified(resolved.studentId, resolved.admissionNo, fgId)
  }

  const prevInvoicesById = new Map((Array.isArray(prevMap.invoices) ? prevMap.invoices : []).map((inv) => [String(inv?.id || ''), inv]))
  const nextInvoices = Array.isArray(nextPayload.invoices) ? nextPayload.invoices : []
  for (const nextInv of nextInvoices) {
    const id = String(nextInv?.id || '')
    if (!id) continue
    const prevInv = prevInvoicesById.get(id)
    const nextStatus = String(nextInv?.status || '').trim()
    const prevStatus = String(prevInv?.status || '').trim()
    if (prevInv && prevStatus === nextStatus) continue

    const rawStudentKey = String(nextInv?.admissionNo || nextInv?.studentId || '').trim()
    if (!rawStudentKey) continue
    const resolved = await resolveStudentIdentifiers(connection, rawStudentKey)
    const fgId = String(nextInv?.feesGroupId || '')
    if (notifiedKeys.has(`${resolved.studentId}|${fgId}`) || notifiedKeys.has(`${resolved.admissionNo}|${fgId}`)) {
      continue
    }

    const fg = fgById.get(fgId)
    const fgName = fg?.name || 'School Fees'
    const category = classifyFeeCategory(fg, feesTypes)
    const studentName = String(nextInv?.studentName || resolved.studentName || resolved.admissionNo || rawStudentKey).trim()
    const paidAmount = Number(nextInv?.paidAmount || 0)
    const balance = Number(nextInv?.balance || 0)
    const statusTag = normalizeStatusTag(nextStatus)

    const title = statusTag === 'Paid'
      ? 'Fee Invoice Paid'
      : statusTag === 'Partially Paid'
        ? 'Fee Invoice Partially Paid'
        : 'Fee Invoice Payment Pending'
    const message = statusTag === 'Paid'
      ? `Invoice ${nextInv?.receiptNo || id} for ${fgName} (${studentName}) of ₹${paidAmount.toLocaleString('en-IN')} is paid.`
      : `Invoice ${nextInv?.receiptNo || id} for ${fgName} (${studentName}): ₹${paidAmount.toLocaleString('en-IN')} paid, balance ₹${balance.toLocaleString('en-IN')} (${statusTag}).`

    await createNotificationRecord(connection, {
      studentId: resolved.studentId || rawStudentKey,
      admissionNo: String(nextInv?.admissionNo || resolved.admissionNo || rawStudentKey),
      branchId: String(nextInv?.branchId || resolved.branchId || '1'),
      roleScope: 'student',
      title,
      message,
      type: 'fee',
      category,
      statusTag,
      payload: {
        source: 'invoice',
        invoiceId: id,
        receiptNo: nextInv?.receiptNo || '',
        feesGroupId: fgId,
        status: nextStatus || statusTag,
        paidAmount,
        balance,
      },
    })
    markNotified(resolved.studentId, resolved.admissionNo, fgId)
  }
}

export async function saveSaCollections(req, res) {
  const payload = req.body?.state || req.body?.collections || req.body || {}
  const entries = Object.entries(SA_DEFAULTS).filter(([key]) => Array.isArray(payload[key]))
  if (entries.length === 0) {
    return res.status(400).json({ message: 'Valid Student Accounting collection payload is required.' })
  }
  const connection = await db.getConnection()
  try {
    await connection.beginTransaction()
    const [prevRows] = await connection.execute(
      "SELECT collection_key, record_data FROM student_accounting_collections WHERE collection_key IN ('allocations', 'offlinePayments', 'invoices', 'feesGroups', 'feesTypes')",
    )
    const prevMap = Object.fromEntries(
      prevRows.map((r) => [r.collection_key, parseAdmissionData(r.record_data)]),
    )
    for (const [key] of entries) {
      await connection.execute(
        'INSERT INTO student_accounting_collections (collection_key, record_data) VALUES (?, ?) ON DUPLICATE KEY UPDATE record_data = VALUES(record_data)',
        [key, JSON.stringify(payload[key])],
      )
    }
    await emitPaymentStatusChangeNotifications(connection, prevMap, payload)
    await connection.commit()
  } catch (error) {
    await connection.rollback()
    throw error
  } finally {
    connection.release()
  }
  return res.json({ ok: true })
}

export async function oaBootstrap(_req, res) {
  const [oaRows] = await db.query('SELECT collection_key, record_data FROM office_accounting_collections')
  const oaMap = Object.fromEntries(oaRows.map((r) => [r.collection_key, parseAdmissionData(r.record_data)]))
  const collections = {}
  for (const [key, fallback] of Object.entries(OA_DEFAULTS)) {
    collections[key] = Array.isArray(oaMap[key]) ? oaMap[key] : fallback
  }

  const [branchRows] = await db.query("SELECT branch_data FROM admin_branches WHERE id <> 'all'")
  const branches = branchRows.length > 0
    ? branchRows.map((row) => {
      const b = parseAdmissionData(row.branch_data)
      return {
        id: String(b.id),
        name: b.name,
        shortName: b.shortName || b.name,
        code: b.code,
      }
    })
    : []

  return res.json({ collections, branches })
}

export async function saveOaCollections(req, res) {
  const payload = req.body?.state || req.body?.collections || req.body || {}
  const entries = Object.entries(OA_DEFAULTS).filter(([key]) => Array.isArray(payload[key]))
  if (entries.length === 0) {
    return res.status(400).json({ message: 'Valid Office Accounting collection payload is required.' })
  }
  const connection = await db.getConnection()
  try {
    await connection.beginTransaction()
    for (const [key] of entries) {
      await connection.execute(
        'INSERT INTO office_accounting_collections (collection_key, record_data) VALUES (?, ?) ON DUPLICATE KEY UPDATE record_data = VALUES(record_data)',
        [key, JSON.stringify(payload[key])],
      )
    }
    await connection.commit()
  } catch (error) {
    await connection.rollback()
    throw error
  } finally {
    connection.release()
  }
  return res.json({ ok: true })
}
