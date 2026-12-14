import { useEffect, useSyncExternalStore } from 'react'
import {
  initialRoutes,
  initialStoppages,
  initialVehicles,
  initialAssignments,
  initialStudentAllocations,
  initialDrivers,
  sharedStudents,
  sharedBranches,
  sharedAcademicYears,
} from './transportData'
import { parseJsonResponse } from '../lib/utils'

let state = {
  routes: [],
  stoppages: [],
  vehicles: [],
  assignments: [],
  studentAllocations: [],
  studentTransportControls: [],
  drivers: [],
  students: [],
  branches: [...sharedBranches],
  loaded: false,
  syncError: '',
}

const listeners = new Set()
let seq = 1000
let inFlightLoad = null
let saveQueue = Promise.resolve()

function emit() {
  listeners.forEach((l) => l())
}

function enqueuePersist(nextState) {
  const payload = {
    routes: nextState.routes,
    stoppages: nextState.stoppages,
    vehicles: nextState.vehicles,
    assignments: nextState.assignments,
    studentAllocations: nextState.studentAllocations,
  }
  saveQueue = saveQueue
    .then(async () => {
      const response = await fetch('/api/transport/state', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify(payload),
      })
      const data = await parseJsonResponse(response, 'Could not save Supervision / Transport changes to MySQL.')
      if (!response.ok) {
        throw new Error(data.message || 'Could not save Supervision / Transport changes to MySQL.')
      }
      if (state.syncError) {
        state = { ...state, syncError: '' }
        emit()
      }
    })
    .catch((error) => {
      state = {
        ...state,
        syncError: error?.message || 'Unable to save Supervision / Transport changes to MySQL.',
      }
      emit()
    })
}

function update(updater, { persist = true } = {}) {
  state = updater(state)
  emit()
  if (persist) {
    enqueuePersist(state)
  }
}

export function clearTransportSyncError() {
  if (!state.syncError) return
  state = { ...state, syncError: '' }
  emit()
}

export async function loadTransportStore({ force = false } = {}) {
  if (state.loaded && !force) return state
  if (inFlightLoad && !force) return inFlightLoad

  inFlightLoad = (async () => {
    try {
      const response = await fetch('/api/transport/bootstrap', { credentials: 'include' })
      if (response.status === 403) {
        state = { ...state, loaded: true, syncError: '' }
        emit()
        return state
      }
      const data = await parseJsonResponse(response, 'Failed to load Supervision / Transport data from MySQL.')
      if (!response.ok) {
        throw new Error(data.message || 'Failed to load Supervision / Transport data from MySQL.')
      }
      state = {
        ...state,
        routes: Array.isArray(data.routes) ? data.routes : state.routes,
        stoppages: Array.isArray(data.stoppages) ? data.stoppages : state.stoppages,
        vehicles: Array.isArray(data.vehicles) ? data.vehicles : state.vehicles,
        assignments: Array.isArray(data.assignments) ? data.assignments : state.assignments,
        studentAllocations: Array.isArray(data.studentAllocations)
          ? data.studentAllocations
          : state.studentAllocations,
        studentTransportControls: Array.isArray(data.studentTransportControls)
          ? data.studentTransportControls
          : state.studentTransportControls,
        drivers: Array.isArray(data.drivers) ? data.drivers : state.drivers,
        students: Array.isArray(data.students) ? data.students : state.students,
        branches: Array.isArray(data.branches) ? data.branches : state.branches,
        loaded: true,
        syncError: '',
      }
      emit()
      return state
    } catch (error) {
      state = {
        ...state,
        syncError: error?.message || 'Unable to load Supervision / Transport data from backend.',
      }
      emit()
      throw error
    } finally {
      inFlightLoad = null
    }
  })()

  return inFlightLoad
}

function uid(prefix) {
  seq += 1
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}-${seq}`
}

export function subscribeTransport(listener) {
  listeners.add(listener)
  return () => listeners.delete(listener)
}
export function getTransportSnapshot() {
  return state
}
export function useTransportStore() {
  const snapshot = useSyncExternalStore(subscribeTransport, getTransportSnapshot, getTransportSnapshot)
  useEffect(() => {
    loadTransportStore().catch(() => {})
  }, [])
  return snapshot
}
export function getTransportState() {
  return state
}

// Shared lookups
export const getStudents = () => state.students
export const getBranches = () => state.branches.filter((b) => b.id !== 'all')
export const getAllBranches = () => state.branches
export const getAcademicYears = () => sharedAcademicYears
export const getDrivers = () => state.drivers

export const getBranchName = (id) =>
  state.branches.find((b) => String(b.id) === String(id))?.shortName ||
  state.branches.find((b) => String(b.id) === String(id))?.name ||
  '—'
export const getRoute = (id) => state.routes.find((r) => r.id === id)
export const getVehicle = (id) => state.vehicles.find((v) => v.id === id)
export const getStoppage = (id) => state.stoppages.find((s) => s.id === id)
export const getDriver = (id) => state.drivers.find((d) => d.id === id)
export const getStudent = (id) => state.students.find((s) => s.id === id || s.admissionNo === id)

export const getStoppagesForRoute = (routeId) =>
  state.stoppages.filter((s) => s.routeId === routeId).sort((a, b) => Number(a.sequenceNumber) - Number(b.sequenceNumber))

export const getActiveAssignmentForVehicle = (vehicleId, ignoreId) =>
  state.assignments.find((a) => a.vehicleId === vehicleId && a.status === 'Active' && a.id !== ignoreId)

export const getActiveAssignmentForRoute = (routeId, ignoreId) =>
  state.assignments.find((a) => a.routeId === routeId && a.status === 'Active' && a.id !== ignoreId)

export const getActiveAssignmentForDriver = (driverId, ignoreId) =>
  state.assignments.find((a) => a.driverId === driverId && a.status === 'Active' && a.id !== ignoreId)

export const DEFAULT_CAPACITY_PER_TRIP = 30

export function getVehicleCapacityInfo(vehicle, allocations = state.studentAllocations) {
  const rawTrips = Number.parseInt(vehicle?.tripsPerDay ?? vehicle?.trips ?? 1, 10)
  const tripsPerDay = Number.isFinite(rawTrips) && rawTrips >= 1 ? rawTrips : 1
  const rawPerTrip = Number(vehicle?.capacityPerTrip)
  const rawSeating = Number(vehicle?.seatingCapacity)
  const capacityPerTrip = Number.isFinite(rawPerTrip) && rawPerTrip > 0
    ? Math.round(rawPerTrip)
    : (Number.isFinite(rawSeating) && rawSeating > 0 ? Math.max(1, Math.round(rawSeating / tripsPerDay)) : DEFAULT_CAPACITY_PER_TRIP)
  const totalCapacity = capacityPerTrip * tripsPerDay
  const activeForVehicle = (Array.isArray(allocations) ? allocations : []).filter(
    (a) => a && a.status === 'Active' && a.vehicleId === vehicle?.id,
  )
  const countsByTrip = new Map()
  for (const a of activeForVehicle) {
    const t = Math.max(1, Number.parseInt(a.tripNumber || 1, 10) || 1)
    countsByTrip.set(t, (countsByTrip.get(t) || 0) + 1)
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
    allocatedCount,
    availableSeats: Math.max(0, totalCapacity - allocatedCount),
    tripBreakdown,
  }
}

export const getAllocationsForVehicle = (vehicleId, academicYear) =>
  state.studentAllocations.filter(
    (a) => a.vehicleId === vehicleId && a.status === 'Active' && (!academicYear || a.academicYear === academicYear),
  )

export const getAllocationsForVehicleTrip = (vehicleId, tripNumber = 1, academicYear) =>
  state.studentAllocations.filter(
    (a) =>
      a.vehicleId === vehicleId &&
      a.status === 'Active' &&
      Math.max(1, Number.parseInt(a.tripNumber || 1, 10) || 1) === Number(tripNumber) &&
      (!academicYear || a.academicYear === academicYear),
  )

export const getAllocationsForRoute = (routeId, academicYear) =>
  state.studentAllocations.filter(
    (a) => a.routeId === routeId && a.status === 'Active' && (!academicYear || a.academicYear === academicYear),
  )

function dateOverlap(s1, e1, s2, e2) {
  const start1 = new Date(s1 || '1900-01-01')
  const end1 = e1 ? new Date(e1) : new Date('2999-12-31')
  const start2 = new Date(s2 || '1900-01-01')
  const end2 = e2 ? new Date(e2) : new Date('2999-12-31')
  return start1 <= end2 && start2 <= end1
}

export function hasOverlappingAssignment({ vehicleId, driverId, startDate, endDate, ignoreId }) {
  const conflicts = state.assignments.filter((a) => {
    if (a.status !== 'Active') return false
    if (ignoreId && a.id === ignoreId) return false
    if (!dateOverlap(startDate, endDate, a.startDate, a.endDate)) return false
    return a.vehicleId === vehicleId || a.driverId === driverId
  })
  return {
    vehicleConflict: conflicts.find((c) => c.vehicleId === vehicleId) || null,
    driverConflict: conflicts.find((c) => c.driverId === driverId) || null,
  }
}

// Routes
export function addRoute(payload) {
  const item = { id: uid('RT'), ...payload }
  update((s) => ({ ...s, routes: [item, ...s.routes] }))
  return item
}
export function updateRoute(id, payload) {
  update((s) => ({ ...s, routes: s.routes.map((r) => (r.id === id ? { ...r, ...payload } : r)) }))
}
export function deleteRoute(id) {
  update((s) => ({
    ...s,
    routes: s.routes.filter((r) => r.id !== id),
    stoppages: s.stoppages.filter((st) => st.routeId !== id),
    assignments: s.assignments.map((a) => (a.routeId === id ? { ...a, status: 'Inactive', history: [...(a.history || []), { at: new Date().toISOString().slice(0, 10), action: 'Route Deleted', detail: 'Route removed; assignment deactivated.' }] } : a)),
    studentAllocations: s.studentAllocations.map((a) => (a.routeId === id ? { ...a, status: 'Inactive' } : a)),
  }))
}

// Stoppages
export function addStoppage(payload) {
  const item = { id: uid('STP'), ...payload }
  update((s) => ({ ...s, stoppages: [item, ...s.stoppages] }))
  return item
}
export function updateStoppage(id, payload) {
  update((s) => ({ ...s, stoppages: s.stoppages.map((st) => (st.id === id ? { ...st, ...payload } : st)) }))
}
export function deleteStoppage(id) {
  update((s) => ({
    ...s,
    stoppages: s.stoppages.filter((st) => st.id !== id),
    studentAllocations: s.studentAllocations.map((a) => (a.stoppageId === id ? { ...a, status: 'Inactive' } : a)),
  }))
}
export function reorderStoppages(routeId, orderedIds) {
  update((s) => ({
    ...s,
    stoppages: s.stoppages.map((st) => {
      if (st.routeId !== routeId) return st
      const idx = orderedIds.indexOf(st.id)
      return idx >= 0 ? { ...st, sequenceNumber: idx + 1 } : st
    }),
  }))
}

// Vehicles
function normalizeVehiclePayload(payload, fallback = {}) {
  const merged = { ...fallback, ...payload }
  const tripsPerDay = Math.max(1, Number.parseInt(merged.tripsPerDay || 1, 10) || 1)
  const capacityPerTrip = Math.max(1, Number(merged.capacityPerTrip || merged.seatingCapacity || DEFAULT_CAPACITY_PER_TRIP) || DEFAULT_CAPACITY_PER_TRIP)
  return {
    ...payload,
    capacityPerTrip,
    tripsPerDay,
    seatingCapacity: capacityPerTrip * tripsPerDay,
  }
}

export function addVehicle(payload) {
  const item = { id: uid('VEH'), ...normalizeVehiclePayload(payload) }
  update((s) => ({ ...s, vehicles: [item, ...s.vehicles] }))
  return item
}
export function updateVehicle(id, payload) {
  update((s) => ({
    ...s,
    vehicles: s.vehicles.map((v) => (v.id === id ? { ...v, ...normalizeVehiclePayload(payload, v) } : v)),
  }))
}
export function deleteVehicle(id) {
  update((s) => ({
    ...s,
    vehicles: s.vehicles.filter((v) => v.id !== id),
    assignments: s.assignments.map((a) => (a.vehicleId === id ? { ...a, status: 'Inactive', history: [...(a.history || []), { at: new Date().toISOString().slice(0, 10), action: 'Vehicle Deleted', detail: 'Vehicle removed; assignment deactivated.' }] } : a)),
    studentAllocations: s.studentAllocations.map((a) => (a.vehicleId === id ? { ...a, status: 'Inactive' } : a)),
  }))
}

// Assignments
export function addAssignment(payload) {
  const item = { id: uid('ASN'), history: [], ...payload }
  item.history = [...(item.history || []), { at: item.startDate || new Date().toISOString().slice(0, 10), action: 'Assigned', detail: `Vehicle ${getVehicle(item.vehicleId)?.vehicleNumber || item.vehicleId} assigned to ${getRoute(item.routeId)?.routeName || item.routeId}.` }]
  update((s) => ({ ...s, assignments: [item, ...s.assignments] }))
  return item
}
export function updateAssignment(id, payload) {
  update((s) => ({
    ...s,
    assignments: s.assignments.map((a) => {
      if (a.id !== id) return a
      const changed = []
      if (payload.vehicleId && payload.vehicleId !== a.vehicleId) changed.push(`Vehicle changed to ${getVehicle(payload.vehicleId)?.vehicleNumber || payload.vehicleId}`)
      if (payload.driverId && payload.driverId !== a.driverId) changed.push(`Driver changed to ${getDriver(payload.driverId)?.name || payload.driverId}`)
      if (payload.status && payload.status !== a.status) changed.push(`Status set to ${payload.status}`)
      const history = changed.length ? [...(a.history || []), { at: new Date().toISOString().slice(0, 10), action: 'Updated', detail: changed.join('; ') }] : (a.history || [])
      return { ...a, ...payload, history }
    }),
  }))
}
export function removeAssignment(id) {
  update((s) => ({
    ...s,
    assignments: s.assignments.map((a) => (a.id === id ? { ...a, status: 'Inactive', history: [...(a.history || []), { at: new Date().toISOString().slice(0, 10), action: 'Removed', detail: 'Assignment removed.' }] } : a)),
  }))
}

// Student allocations
export function addStudentAllocation(payload) {
  const item = { id: uid('SAL'), ...payload }
  update((s) => ({ ...s, studentAllocations: [item, ...s.studentAllocations] }))
  return item
}
export function addStudentAllocationsBulk(items) {
  const withIds = items.map((p) => ({ id: uid('SAL'), ...p }))
  update((s) => ({ ...s, studentAllocations: [...withIds, ...s.studentAllocations] }))
  return withIds
}
export function updateStudentAllocation(id, payload) {
  update((s) => ({ ...s, studentAllocations: s.studentAllocations.map((a) => (a.id === id ? { ...a, ...payload } : a)) }))
}
export function removeStudentAllocation(id) {
  update((s) => ({ ...s, studentAllocations: s.studentAllocations.map((a) => (a.id === id ? { ...a, status: 'Inactive' } : a)) }))
}

export async function setStudentTransportControl({ studentId, admissionNo, override, reason = '' }) {
  const response = await fetch('/api/transport/student-control', {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    credentials: 'include',
    body: JSON.stringify({ studentId, admissionNo, override, reason }),
  })
  const data = await parseJsonResponse(response, 'Unable to update student transport control.')
  if (!response.ok) {
    throw new Error(data.message || 'Unable to update student transport control.')
  }
  await loadTransportStore({ force: true })
  return data
}
