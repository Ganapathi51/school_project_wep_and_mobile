import { db } from '../db.js'
import { parseAdmissionData } from './helpers.js'

export const DEFAULT_CAPACITY_PER_TRIP = 30

export function normalizeVehicleCapacity(vehicle) {
  const rawTrips = Number.parseInt(vehicle?.tripsPerDay ?? vehicle?.trips ?? 1, 10)
  const tripsPerDay = Number.isFinite(rawTrips) && rawTrips >= 1 ? rawTrips : 1
  const rawPerTrip = Number(vehicle?.capacityPerTrip)
  const rawSeating = Number(vehicle?.seatingCapacity)
  const capacityPerTrip = Number.isFinite(rawPerTrip) && rawPerTrip > 0
    ? Math.round(rawPerTrip)
    : (Number.isFinite(rawSeating) && rawSeating > 0 ? Math.max(1, Math.round(rawSeating / tripsPerDay)) : DEFAULT_CAPACITY_PER_TRIP)
  const totalCapacity = capacityPerTrip * tripsPerDay
  return { capacityPerTrip, tripsPerDay, totalCapacity }
}

export function computeVehicleCapacitySummary(vehicle, studentAllocations = []) {
  const { capacityPerTrip, tripsPerDay, totalCapacity } = normalizeVehicleCapacity(vehicle)
  const vid = String(vehicle?.id || '')
  const activeForVehicle = studentAllocations.filter(
    (al) => al && al.status === 'Active' && String(al.vehicleId || '') === vid,
  )
  const countsByTrip = new Map()
  for (const al of activeForVehicle) {
    const trip = Math.max(1, Number.parseInt(al?.tripNumber || 1, 10) || 1)
    countsByTrip.set(trip, (countsByTrip.get(trip) || 0) + 1)
  }
  const tripBreakdown = []
  for (let t = 1; t <= tripsPerDay; t += 1) {
    const allocated = countsByTrip.get(t) || 0
    tripBreakdown.push({
      tripNumber: t,
      capacity: capacityPerTrip,
      allocated,
      available: Math.max(0, capacityPerTrip - allocated),
    })
  }
  const allocatedCount = activeForVehicle.length
  return {
    capacityPerTrip,
    tripsPerDay,
    totalCapacity,
    seatingCapacity: totalCapacity,
    allocatedCount,
    availableSeats: Math.max(0, totalCapacity - allocatedCount),
    tripBreakdown,
  }
}

const VALID_OVERRIDES = new Set(['auto', 'enabled', 'disabled'])

export function normalizeOverrideMode(value) {
  const mode = String(value || '').trim().toLowerCase()
  return VALID_OVERRIDES.has(mode) ? mode : 'auto'
}

function isTransportFeeGroup(feesGroup, feesTypesMap) {
  if (!feesGroup) return false
  if (String(feesGroup.name || '').toLowerCase().includes('transport')) return true
  const ids = Array.isArray(feesGroup.feeTypeIds) ? feesGroup.feeTypeIds : []
  return ids.some((id) => {
    const t = feesTypesMap.get(String(id))
    const label = t ? `${t.name || ''} ${t.code || ''}`.toLowerCase() : String(id || '').toLowerCase()
    return label.includes('transport') || label.includes('trn') || String(id) === 'FT-007'
  })
}

export async function loadTransportFeeControlSnapshot(executor = db) {
  const [studentRows] = await executor.query(
    'SELECT id, admission_no, branch_id, record_data FROM students ORDER BY created_at DESC',
  )
  const [saRows] = await executor.query(
    "SELECT collection_key, record_data FROM student_accounting_collections WHERE collection_key IN ('allocations', 'feesGroups', 'feesTypes')",
  )
  const [trRows] = await executor.query(
    "SELECT collection_key, record_data FROM transport_collections WHERE collection_key IN ('studentAllocations', 'studentTransportControls')",
  )

  const saMap = Object.fromEntries(saRows.map((r) => [r.collection_key, parseAdmissionData(r.record_data)]))
  const trMap = Object.fromEntries(trRows.map((r) => [r.collection_key, parseAdmissionData(r.record_data)]))

  const feeAllocations = Array.isArray(saMap.allocations) ? saMap.allocations : []
  const feesGroups = Array.isArray(saMap.feesGroups) ? saMap.feesGroups : []
  const feesTypes = Array.isArray(saMap.feesTypes) ? saMap.feesTypes : []
  const studentAllocations = Array.isArray(trMap.studentAllocations) ? trMap.studentAllocations : []
  const controls = Array.isArray(trMap.studentTransportControls) ? trMap.studentTransportControls : []

  const fgById = new Map(feesGroups.map((g) => [String(g?.id || ''), g]))
  const ftById = new Map(feesTypes.map((t) => [String(t?.id || ''), t]))

  const students = studentRows.map((row) => {
    const parsed = parseAdmissionData(row.record_data) || {}
    return {
      ...parsed,
      id: String(row.id || parsed.id || ''),
      admissionNo: String(row.admission_no || parsed.admissionNo || row.id || ''),
      branchId: String(row.branch_id || parsed.branchId || '1'),
      name: String(parsed.name || `${parsed.firstName || ''} ${parsed.lastName || ''}`.trim() || ''),
    }
  })

  const studentByKey = new Map()
  for (const s of students) {
    if (s.id) studentByKey.set(s.id, s)
    if (s.admissionNo) studentByKey.set(s.admissionNo, s)
  }

  const controlByKey = new Map()
  for (const ctrl of controls) {
    if (!ctrl || typeof ctrl !== 'object') continue
    if (ctrl.studentId) controlByKey.set(String(ctrl.studentId), ctrl)
    if (ctrl.admissionNo) controlByKey.set(String(ctrl.admissionNo), ctrl)
  }

  const transportAllocByKey = new Map()
  for (const al of studentAllocations) {
    if (!al || al.status !== 'Active') continue
    const key = String(al.studentId || '')
    if (!key) continue
    transportAllocByKey.set(key, al)
    const stu = studentByKey.get(key)
    if (stu?.id) transportAllocByKey.set(stu.id, al)
    if (stu?.admissionNo) transportAllocByKey.set(stu.admissionNo, al)
  }

  const buildSummaryForKey = (rawKey) => {
    const key = String(rawKey || '').trim()
    const stu = studentByKey.get(key)
    const idCandidates = new Set([key])
    if (stu?.id) idCandidates.add(stu.id)
    if (stu?.admissionNo) idCandidates.add(stu.admissionNo)

    const matchedAllocs = feeAllocations.filter(
      (a) => idCandidates.has(String(a?.studentId || '')) || idCandidates.has(String(a?.admissionNo || '')),
    )

    let totalFees = 0
    let paidAmount = 0
    let pendingAmount = 0
    let transportPending = 0
    let hasOverdue = false

    for (const a of matchedAllocs) {
      const net = Math.max(0, Number(a?.totalFees || 0) - Number(a?.discount || 0))
      const paid = Math.max(0, Number(a?.paidAmount || 0))
      const rem = Math.max(0, net - paid)
      totalFees += net
      paidAmount += paid
      pendingAmount += rem
      if (rem > 0 && String(a?.status || '').trim().toLowerCase() === 'overdue') {
        hasOverdue = true
      }
      const fg = fgById.get(String(a?.feesGroupId || ''))
      if (rem > 0 && isTransportFeeGroup(fg, ftById)) {
        transportPending += rem
      }
    }

    let ctrl = controlByKey.get(key)
    if (!ctrl && stu?.id) ctrl = controlByKey.get(stu.id)
    if (!ctrl && stu?.admissionNo) ctrl = controlByKey.get(stu.admissionNo)

    const manualOverride = normalizeOverrideMode(ctrl?.override)
    const overrideReason = String(ctrl?.reason || '').trim()
    const feePaid = pendingAmount <= 0
    const feeStatus = pendingAmount > 0
      ? (hasOverdue ? 'Overdue' : 'Pending')
      : (matchedAllocs.length > 0 ? 'Paid' : 'No Dues')

    let canUseTransport = true
    let accessStatus = 'Allowed'
    let accessReason = 'All fees paid'

    if (manualOverride === 'enabled') {
      canUseTransport = true
      accessStatus = 'Manually Allowed'
      accessReason = overrideReason || (pendingAmount > 0
        ? `Manually enabled by admin (₹${pendingAmount.toLocaleString('en-IN')} pending)`
        : 'Manually enabled by admin')
    } else if (manualOverride === 'disabled') {
      canUseTransport = false
      accessStatus = 'Disabled by Admin'
      accessReason = overrideReason || 'Transport disabled manually by admin'
    } else if (pendingAmount > 0) {
      canUseTransport = false
      accessStatus = 'Blocked (Fees Pending)'
      accessReason = `Pending fees ₹${pendingAmount.toLocaleString('en-IN')} — admin approval required`
    } else {
      canUseTransport = true
      accessStatus = feeStatus === 'Paid' ? 'Allowed (Fees Paid)' : 'Allowed (No Dues)'
      accessReason = feeStatus === 'Paid' ? 'All allocated fees paid' : 'No pending fees'
    }

    const activeTransportAlloc = transportAllocByKey.get(key) ||
      (stu?.id ? transportAllocByKey.get(stu.id) : null) ||
      (stu?.admissionNo ? transportAllocByKey.get(stu.admissionNo) : null)

    return {
      studentId: stu?.id || key,
      admissionNo: stu?.admissionNo || key,
      studentName: stu?.name || '',
      branchId: stu?.branchId || '1',
      totalFees,
      paidAmount,
      pendingAmount,
      transportPending,
      feePaid,
      feeStatus,
      manualOverride,
      overrideReason,
      updatedBy: ctrl?.updatedBy || '',
      updatedAt: ctrl?.updatedAt || '',
      hasTransportAllocation: Boolean(activeTransportAlloc),
      canUseTransport,
      accessStatus,
      accessReason,
    }
  }

  return {
    students,
    studentAllocations,
    controls,
    buildSummaryForKey,
  }
}

export async function evaluateStudentTransportAccess(rawKey, executor = db) {
  const snapshot = await loadTransportFeeControlSnapshot(executor)
  return {
    ...snapshot.buildSummaryForKey(rawKey),
    snapshot,
  }
}

export function enrichTransportRecords(records = [], snapshot, idField = 'studentId') {
  if (!Array.isArray(records) || !snapshot) return records
  return records.map((item) => {
    const key = String(item?.[idField] || item?.admissionNo || item?.id || '').trim()
    if (!key) return item
    return {
      ...item,
      transportAccess: snapshot.buildSummaryForKey(key),
    }
  })
}
