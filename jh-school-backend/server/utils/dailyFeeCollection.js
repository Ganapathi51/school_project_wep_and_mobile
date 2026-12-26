import { initialFeesGroups, initialFeesTypes, initialPaymentTypes } from '../../seed-data/studentAccountingData.js'

function localIsoDate(now = new Date()) {
  const yyyy = now.getFullYear()
  const mm = String(now.getMonth() + 1).padStart(2, '0')
  const dd = String(now.getDate()).padStart(2, '0')
  return `${yyyy}-${mm}-${dd}`
}

function normStr(val) {
  return String(val ?? '').trim()
}

function normLower(val) {
  return normStr(val).toLowerCase()
}

export function buildDailyFeeCollectionReport({
  offlinePayments = [],
  invoices = [],
  paymentTypes = [],
  feesGroups = [],
  feesTypes = [],
  students = [],
  branches = [],
  filters = {},
  todayStr = localIsoDate(),
} = {}) {
  const ptList = Array.isArray(paymentTypes) && paymentTypes.length ? paymentTypes : initialPaymentTypes
  const fgList = Array.isArray(feesGroups) && feesGroups.length ? feesGroups : initialFeesGroups
  const ftList = Array.isArray(feesTypes) && feesTypes.length ? feesTypes : initialFeesTypes

  const ptMap = new Map(ptList.map((p) => [normStr(p?.id), normStr(p?.name)]))
  const fgMap = new Map(fgList.map((g) => [normStr(g?.id), normStr(g?.name)]))
  const ftMap = new Map(ftList.map((t) => [normStr(t?.id), normStr(t?.name)]))
  const branchMap = new Map((branches || []).map((b) => [normStr(b?.id), normStr(b?.shortName || b?.name)]))
  const studentMap = new Map()
  for (const s of students || []) {
    if (s?.id) studentMap.set(normStr(s.id), s)
    if (s?.admissionNo) studentMap.set(normStr(s.admissionNo), s)
  }

  const normalizedRecords = []

  for (const p of offlinePayments || []) {
    const amt = Number(p?.amount || 0)
    if (amt <= 0) continue
    const st = studentMap.get(normStr(p?.admissionNo || p?.studentId))
    const ptId = normStr(p?.paymentTypeId)
    const fgId = normStr(p?.feesGroupId)
    const ftId = normStr(p?.feesTypeId)
    const paymentDate = normStr(p?.paymentDate || p?.date).slice(0, 10)
    if (!paymentDate) continue
    const branchId = normStr(p?.branchId || st?.branchId || '1')
    normalizedRecords.push({
      id: normStr(p?.id || `OFF-${normalizedRecords.length + 1}`),
      source: 'Offline Receipt',
      receiptNo: normStr(p?.receiptNo || p?.id || '-'),
      admissionNo: normStr(p?.admissionNo || st?.admissionNo || ''),
      studentName: normStr(p?.studentName || st?.name || 'Student'),
      branchId,
      branchName: branchMap.get(branchId) || `Campus ${branchId}`,
      className: normStr(p?.class || p?.className || st?.class || st?.className || ''),
      section: normStr(p?.section || st?.section || ''),
      paymentDate,
      paymentTypeId: ptId,
      paymentMode: normStr(p?.paymentMode || p?.mode || ptMap.get(ptId) || 'Cash'),
      feesGroupId: fgId,
      feesGroupName: normStr(p?.feesGroupName || fgMap.get(fgId) || 'General'),
      feesTypeId: ftId,
      feesTypeName: normStr(p?.feesTypeName || ftMap.get(ftId) || ''),
      amount: Number(amt.toFixed(2)),
      status: normStr(p?.status || 'Verified'),
      referenceNo: normStr(p?.referenceNo || p?.chequeNo || ''),
      remarks: normStr(p?.remarks || ''),
    })
  }

  for (const inv of invoices || []) {
    const amt = Number(inv?.paidAmount || inv?.paid || 0)
    if (amt <= 0) continue
    const st = studentMap.get(normStr(inv?.admissionNo || inv?.studentId))
    const ptId = normStr(inv?.paymentTypeId)
    const fgId = normStr(inv?.feesGroupId)
    const ftId = normStr(inv?.feesTypeId)
    const paymentDate = normStr(inv?.paymentDate || inv?.paidAt || inv?.updatedAt || inv?.date).slice(0, 10)
    if (!paymentDate) continue
    const branchId = normStr(inv?.branchId || st?.branchId || '1')
    normalizedRecords.push({
      id: normStr(inv?.id || `INV-${normalizedRecords.length + 1}`),
      source: 'Fee Invoice',
      receiptNo: normStr(inv?.receiptNo || inv?.invoiceNo || inv?.id || '-'),
      admissionNo: normStr(inv?.admissionNo || st?.admissionNo || ''),
      studentName: normStr(inv?.studentName || inv?.student || st?.name || 'Student'),
      branchId,
      branchName: branchMap.get(branchId) || `Campus ${branchId}`,
      className: normStr(inv?.class || inv?.className || st?.class || st?.className || ''),
      section: normStr(inv?.section || st?.section || ''),
      paymentDate,
      paymentTypeId: ptId,
      paymentMode: normStr(inv?.paymentMode || inv?.mode || ptMap.get(ptId) || 'Cash'),
      feesGroupId: fgId,
      feesGroupName: normStr(inv?.feesGroupName || fgMap.get(fgId) || 'General'),
      feesTypeId: ftId,
      feesTypeName: normStr(inv?.feesTypeName || ftMap.get(ftId) || ''),
      amount: Number(amt.toFixed(2)),
      status: normStr(inv?.status || 'Paid'),
      referenceNo: normStr(inv?.referenceNo || ''),
      remarks: normStr(inv?.remarks || ''),
    })
  }

  normalizedRecords.sort((a, b) => {
    const cmp = b.paymentDate.localeCompare(a.paymentDate)
    return cmp !== 0 ? cmp : b.receiptNo.localeCompare(a.receiptNo)
  })

  const fBranch = normStr(filters.branch || 'all')
  const fDate = normStr(filters.date || '')
  const fFrom = normStr(filters.from || '')
  const fTo = normStr(filters.to || '')
  const fClass = normStr(filters.className || 'all')
  const fMode = normLower(filters.paymentMode || 'all')
  const fGroup = normLower(filters.feesGroupId || 'all')
  const fType = normLower(filters.feesTypeId || 'all')
  const fStatus = normLower(filters.status || 'all')
  const fSearch = normLower(filters.search || '')

  const branchScopedRecords =
    fBranch && normLower(fBranch) !== 'all'
      ? normalizedRecords.filter((r) => r.branchId === fBranch)
      : normalizedRecords

  const todayRecords = branchScopedRecords.filter((r) => r.paymentDate === todayStr)
  const todayCollected = Number(todayRecords.reduce((s, r) => s + r.amount, 0).toFixed(2))

  const filtered = branchScopedRecords.filter((r) => {
    if (fDate && fDate !== 'all' && r.paymentDate !== fDate) return false
    if (fFrom && r.paymentDate < fFrom) return false
    if (fTo && r.paymentDate > fTo) return false
    if (fClass && normLower(fClass) !== 'all' && normLower(r.className) !== normLower(fClass)) return false
    if (fMode && fMode !== 'all') {
      const modeMatches = normLower(r.paymentMode) === fMode || normLower(r.paymentTypeId) === fMode
      if (!modeMatches) return false
    }
    if (fGroup && fGroup !== 'all') {
      const grpMatches = normLower(r.feesGroupId) === fGroup || normLower(r.feesGroupName) === fGroup
      if (!grpMatches) return false
    }
    if (fType && fType !== 'all') {
      const typeMatches = normLower(r.feesTypeId) === fType || normLower(r.feesTypeName) === fType
      if (!typeMatches) return false
    }
    if (fStatus && fStatus !== 'all' && normLower(r.status) !== fStatus) return false
    if (fSearch) {
      const hay = `${r.receiptNo} ${r.admissionNo} ${r.studentName} ${r.className} ${r.paymentMode} ${r.feesGroupName} ${r.feesTypeName} ${r.referenceNo}`.toLowerCase()
      if (!hay.includes(fSearch)) return false
    }
    return true
  })

  const totalCollected = Number(filtered.reduce((s, r) => s + r.amount, 0).toFixed(2))
  const verifiedCount = filtered.filter((r) => ['verified', 'paid'].includes(normLower(r.status))).length
  const pendingCount = filtered.filter((r) => ['pending verification', 'partially paid', 'pending'].includes(normLower(r.status))).length

  const byModeMap = new Map()
  const byDayMap = new Map()
  for (const r of filtered) {
    const mKey = r.paymentMode || 'Other'
    const mBucket = byModeMap.get(mKey) || { mode: mKey, amount: 0, count: 0 }
    mBucket.amount = Number((mBucket.amount + r.amount).toFixed(2))
    mBucket.count += 1
    byModeMap.set(mKey, mBucket)

    const dBucket = byDayMap.get(r.paymentDate) || { date: r.paymentDate, amount: 0, count: 0, cash: 0, digital: 0 }
    dBucket.amount = Number((dBucket.amount + r.amount).toFixed(2))
    dBucket.count += 1
    if (normLower(mKey).includes('cash')) {
      dBucket.cash = Number((dBucket.cash + r.amount).toFixed(2))
    } else {
      dBucket.digital = Number((dBucket.digital + r.amount).toFixed(2))
    }
    byDayMap.set(r.paymentDate, dBucket)
  }

  const dailyBreakdown = [...byDayMap.values()].sort((a, b) => b.date.localeCompare(a.date))
  const byMode = [...byModeMap.values()].sort((a, b) => b.amount - a.amount)

  const classOptions = [...new Set(branchScopedRecords.map((r) => r.className).filter(Boolean))].sort()
  const modeOptions = [...new Set([
    ...ptList.map((p) => normStr(p?.name)).filter(Boolean),
    ...branchScopedRecords.map((r) => r.paymentMode).filter(Boolean),
  ])]
  const statusOptions = [...new Set([
    'Paid',
    'Partially Paid',
    'Verified',
    'Pending Verification',
    ...branchScopedRecords.map((r) => r.status).filter(Boolean),
  ])]

  return {
    todayDate: todayStr,
    summary: {
      totalCollected,
      todayCollected,
      totalCount: filtered.length,
      todayCount: todayRecords.length,
      verifiedCount,
      pendingCount,
      averageReceipt: filtered.length > 0 ? Number((totalCollected / filtered.length).toFixed(2)) : 0,
      byMode,
      dailyBreakdown,
    },
    records: filtered,
    filterOptions: {
      branches,
      classes: classOptions,
      paymentModes: modeOptions,
      feesGroups: fgList.map((g) => ({ id: normStr(g?.id), name: normStr(g?.name) })).filter((g) => g.name),
      feesTypes: ftList.map((t) => ({ id: normStr(t?.id), name: normStr(t?.name) })).filter((t) => t.name),
      statuses: statusOptions,
    },
  }
}
