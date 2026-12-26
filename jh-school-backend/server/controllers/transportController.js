import { db } from '../db.js'
import { adminBranches } from '../../seed-data/adminData.js'
import { studentDirectory } from '../../seed-data/studentDirectoryData.js'
import {
  initialAssignments,
  initialDrivers,
  initialRoutes,
  initialStoppages,
  initialStudentAllocations,
  initialVehicles,
} from '../../seed-data/transportData.js'
import { parseAdmissionData } from '../utils/helpers.js'
import { checkBranchAccess } from '../middleware/auth.js'
import { createNotificationRecord, resolveStudentIdentifiers } from './notificationsController.js'
import {
  computeVehicleCapacitySummary,
  enrichTransportRecords,
  loadTransportFeeControlSnapshot,
  normalizeOverrideMode,
  normalizeVehicleCapacity,
} from '../utils/transportAccess.js'

const TRANSPORT_DEFAULTS = {
  routes: [],
  stoppages: [],
  vehicles: [],
  assignments: [],
  studentAllocations: [],
  studentTransportControls: [],
}

export async function bootstrap(_req, res) {
  const [rows] = await db.query('SELECT collection_key, record_data FROM transport_collections')
  const stored = Object.fromEntries(
    rows.map((row) => [row.collection_key, parseAdmissionData(row.record_data)]),
  )

  const [empRows] = await db.query('SELECT record_data FROM employees')
  const drivers = []
  const seenDriverIds = new Set()
  for (const row of empRows) {
    const emp = parseAdmissionData(row.record_data)
    if (emp.role === 'Driver' && emp.id && !seenDriverIds.has(emp.id)) {
      seenDriverIds.add(emp.id)
      drivers.push({
        id: emp.id,
        name: emp.name,
        mobile: emp.mobile || '',
        branchId: String(emp.branchId || '1'),
        status: emp.status || 'Active',
        source: 'employee',
      })
    }
  }
  const [studentRows] = await db.query('SELECT record_data FROM students ORDER BY created_at DESC')
  const liveStudents = studentRows.map((row) => parseAdmissionData(row.record_data))

  const [branchRows] = await db.query('SELECT branch_data FROM admin_branches')
  const liveBranches = branchRows.length > 0
    ? branchRows.map((row) => parseAdmissionData(row.branch_data))
    : adminBranches

  const rawAllocations = Array.isArray(stored.studentAllocations)
    ? stored.studentAllocations
    : TRANSPORT_DEFAULTS.studentAllocations
  const rawVehicles = Array.isArray(stored.vehicles) ? stored.vehicles : TRANSPORT_DEFAULTS.vehicles
  const enrichedVehicles = rawVehicles.map((v) => ({
    ...v,
    ...computeVehicleCapacitySummary(v, rawAllocations),
  }))
  const snapshot = await loadTransportFeeControlSnapshot(db)
  const enrichedAllocations = enrichTransportRecords(rawAllocations, snapshot, 'studentId')
  const enrichedStudents = enrichTransportRecords(liveStudents, snapshot, 'id')

  const activeVehicles = enrichedVehicles.filter((v) => v.status === 'Active')
  const activeVans = activeVehicles.filter((v) => String(v.vehicleType || '').toLowerCase() === 'van')
  const fleetCapacitySummary = {
    totalVehicles: activeVehicles.length,
    totalVans: activeVans.length,
    totalTripCapacity: activeVehicles.reduce((sum, v) => sum + Number(v.totalCapacity || 0), 0),
    totalAllocated: activeVehicles.reduce((sum, v) => sum + Number(v.allocatedCount || 0), 0),
    totalAvailable: activeVehicles.reduce((sum, v) => sum + Number(v.availableSeats || 0), 0),
  }

  return res.json({
    routes: Array.isArray(stored.routes) ? stored.routes : TRANSPORT_DEFAULTS.routes,
    stoppages: Array.isArray(stored.stoppages) ? stored.stoppages : TRANSPORT_DEFAULTS.stoppages,
    vehicles: enrichedVehicles,
    assignments: Array.isArray(stored.assignments) ? stored.assignments : TRANSPORT_DEFAULTS.assignments,
    studentAllocations: enrichedAllocations,
    studentTransportControls: snapshot.controls,
    fleetCapacitySummary,
    drivers,
    students: enrichedStudents,
    branches: liveBranches,
  })
}

export async function setStudentTransportControl(req, res) {
  const { studentId, admissionNo, override, reason } = req.body || {}
  const rawKey = String(studentId || admissionNo || '').trim()
  if (!rawKey) {
    return res.status(400).json({ message: 'Student ID or Admission Number is required.' })
  }
  const normalizedOverride = normalizeOverrideMode(override)
  const resolved = await resolveStudentIdentifiers(db, rawKey)
  if (!resolved.studentId && !resolved.admissionNo) {
    return res.status(404).json({ message: 'Student not found.' })
  }
  const targetBranch = resolved.branchId || String(req.user.branchId || '1')
  const accessCheck = checkBranchAccess(req.user, targetBranch)
  if (!accessCheck.allowed) {
    return res.status(403).json({ message: 'Branch access denied for this student.' })
  }

  const connection = await db.getConnection()
  try {
    await connection.beginTransaction()
    const [[row]] = await connection.execute(
      "SELECT record_data FROM transport_collections WHERE collection_key = 'studentTransportControls' LIMIT 1",
    )
    const existing = row ? parseAdmissionData(row.record_data) : []
    const list = Array.isArray(existing) ? existing : []
    const filtered = list.filter((item) => {
      const sId = String(item?.studentId || '')
      const adm = String(item?.admissionNo || '')
      return sId !== resolved.studentId && sId !== resolved.admissionNo && adm !== resolved.studentId && adm !== resolved.admissionNo
    })

    const updatedControl = {
      studentId: resolved.studentId || rawKey,
      admissionNo: resolved.admissionNo || rawKey,
      branchId: targetBranch,
      override: normalizedOverride,
      reason: String(reason || '').trim(),
      updatedBy: req.user.displayName || req.user.email || 'Admin',
      updatedAt: new Date().toISOString(),
    }
    const nextList = [updatedControl, ...filtered]

    await connection.execute(
      'INSERT INTO transport_collections (collection_key, record_data) VALUES (?, ?) ON DUPLICATE KEY UPDATE record_data = VALUES(record_data)',
      ['studentTransportControls', JSON.stringify(nextList)],
    )

    if (normalizedOverride === 'enabled' || normalizedOverride === 'disabled') {
      const label = normalizedOverride === 'enabled' ? 'Enabled' : 'Disabled'
      const studentName = resolved.studentName || resolved.admissionNo || rawKey
      await createNotificationRecord(connection, {
        studentId: resolved.studentId || rawKey,
        admissionNo: resolved.admissionNo || rawKey,
        branchId: targetBranch,
        roleScope: 'student',
        title: `School Transport ${label} by Admin`,
        message: normalizedOverride === 'enabled'
          ? `School bus transport has been manually enabled for ${studentName}${updatedControl.reason ? ` (${updatedControl.reason})` : ''}.`
          : `School bus transport has been disabled for ${studentName}${updatedControl.reason ? ` (${updatedControl.reason})` : ''}. Kindly contact the school office or clear pending dues.`,
        type: 'fee',
        category: 'transport_control',
        statusTag: label,
        payload: {
          override: normalizedOverride,
          reason: updatedControl.reason,
          updatedBy: updatedControl.updatedBy,
        },
      })
    }

    await connection.commit()
    const snapshot = await loadTransportFeeControlSnapshot(db)
    return res.json({
      ok: true,
      control: updatedControl,
      access: snapshot.buildSummaryForKey(resolved.studentId || rawKey),
    })
  } catch (error) {
    await connection.rollback()
    throw error
  } finally {
    connection.release()
  }
}

export async function myTransportStatus(req, res) {
  const requestedId = req.query.studentId ? String(req.query.studentId) : ''
  const rawKey = req.user?.role === 'student' ? String(req.user.studentId || '') : requestedId
  if (!rawKey) {
    return res.json({ access: null, allocation: null, qrCode: '', vanBarcode: '' })
  }
  const snapshot = await loadTransportFeeControlSnapshot(db)
  const access = snapshot.buildSummaryForKey(rawKey)
  const alloc = snapshot.studentAllocations.find((al) => {
    const k = String(al?.studentId || '')
    return al?.status === 'Active' && (k === access.studentId || k === access.admissionNo || k === rawKey)
  }) || null
  const codeSeed = String(access?.admissionNo || alloc?.admissionNo || access?.studentId || rawKey).trim()
  const qrCode = codeSeed ? `STU-${codeSeed}` : ''
  const vanBarcode = codeSeed ? `VAN-${codeSeed}` : ''
  return res.json({
    access: access ? { ...access, qrCode, vanBarcode } : null,
    allocation: alloc ? { ...alloc, qrCode, vanBarcode } : null,
    qrCode,
    vanBarcode,
  })
}

export async function saveState(req, res) {
  const body = req.body || {}
  const keys = Object.keys(TRANSPORT_DEFAULTS).filter((key) => Array.isArray(body[key]))
  if (keys.length === 0) {
    return res.status(400).json({ message: 'At least one transport collection is required.' })
  }
  const connection = await db.getConnection()
  try {
    await connection.beginTransaction()
    const [existingRows] = await connection.execute(
      "SELECT collection_key, record_data FROM transport_collections WHERE collection_key IN ('vehicles', 'studentAllocations')",
    )
    const existingMap = Object.fromEntries(
      existingRows.map((r) => [r.collection_key, parseAdmissionData(r.record_data)]),
    )
    const nextVehiclesRaw = Array.isArray(body.vehicles) ? body.vehicles : (existingMap.vehicles || [])
    const nextVehicles = nextVehiclesRaw.map((v) => {
      const cap = normalizeVehicleCapacity(v)
      return {
        ...v,
        capacityPerTrip: cap.capacityPerTrip,
        tripsPerDay: cap.tripsPerDay,
        seatingCapacity: cap.totalCapacity,
      }
    })
    const nextAllocsRaw = Array.isArray(body.studentAllocations) ? body.studentAllocations : (existingMap.studentAllocations || [])
    const nextAllocs = nextAllocsRaw.map((al) => ({
      ...al,
      tripNumber: Math.max(1, Number.parseInt(al?.tripNumber || 1, 10) || 1),
    }))

    if (Array.isArray(body.studentAllocations)) {
      const vehicleById = new Map(nextVehicles.map((v) => [String(v.id), v]))
      const prevAllocById = new Map((Array.isArray(existingMap.studentAllocations) ? existingMap.studentAllocations : []).map((a) => [String(a?.id), a]))
      const countsByVehTrip = new Map()
      for (const al of nextAllocs) {
        if (al.status !== 'Active') continue
        const key = `${al.vehicleId}|${al.tripNumber}`
        countsByVehTrip.set(key, (countsByVehTrip.get(key) || 0) + 1)
      }
      for (const al of nextAllocs) {
        if (al.status !== 'Active') continue
        const prev = prevAllocById.get(String(al.id))
        const isChanged = !prev || prev.status !== 'Active' || prev.vehicleId !== al.vehicleId || Number(prev.tripNumber || 1) !== al.tripNumber
        if (!isChanged) continue
        const veh = vehicleById.get(String(al.vehicleId))
        if (!veh) continue
        if (al.tripNumber > veh.tripsPerDay) {
          await connection.rollback()
          return res.status(400).json({
            message: `${veh.vehicleNumber || veh.id} only operates ${veh.tripsPerDay} trip(s) per day.`,
          })
        }
        const used = countsByVehTrip.get(`${al.vehicleId}|${al.tripNumber}`) || 0
        if (used > veh.capacityPerTrip) {
          await connection.rollback()
          return res.status(400).json({
            message: `${veh.vehicleNumber || veh.id} Trip ${al.tripNumber} is at full capacity (${veh.capacityPerTrip} students/trip).`,
          })
        }
      }
    }

    for (const key of keys) {
      const valueToSave = key === 'vehicles' ? nextVehicles : key === 'studentAllocations' ? nextAllocs : body[key]
      await connection.execute(
        'INSERT INTO transport_collections (collection_key, record_data) VALUES (?, ?) ON DUPLICATE KEY UPDATE record_data = VALUES(record_data)',
        [key, JSON.stringify(valueToSave)],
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
