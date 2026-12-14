import { useSyncExternalStore } from 'react'
import { parseJsonResponse } from '../lib/utils'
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
} from './studentAccountingData'

function deepClone(o) {
  return JSON.parse(JSON.stringify(o))
}

let state = {
  paymentTypes: [],
  feesTypes: [],
  feesGroups: [],
  fineSetups: [],
  allocations: [],
  offlinePayments: [],
  invoices: [],
  reminderLogs: [],
  branches: saBranches.filter((b) => b.id !== 'all'),
  academicYears: saAcademicYears,
  classes: saClasses,
  sections: saSections,
  students: [],
  loading: false,
  hydrated: false,
  syncError: '',
}

const listeners = new Set()
let hydratePromise = null
let writeQueue = Promise.resolve()

function emit() {
  listeners.forEach((l) => l())
}

function uid(prefix) {
  return `${prefix}-${Date.now().toString(36).toUpperCase()}-${Math.random().toString(36).slice(2, 5).toUpperCase()}`
}

async function bootstrapSA(force = false) {
  if (hydratePromise && !force) return hydratePromise
  state = { ...state, loading: true, syncError: '' }
  emit()
  hydratePromise = fetch('/api/student-accounting/bootstrap', { credentials: 'same-origin' })
    .then(async (response) => {
      if (response.status === 403) return null
      const data = await parseJsonResponse(response, 'Unable to load Student Accounting data.')
      if (!response.ok) throw new Error(data.message || 'Unable to load Student Accounting data.')
      return data
    })
    .then((data) => {
      if (!data) {
        state = { ...state, loading: false, syncError: '' }
        emit()
        return
      }
      const cols = data.collections || {}
      state = {
        ...state,
        paymentTypes: Array.isArray(cols.paymentTypes) ? cols.paymentTypes : state.paymentTypes,
        feesTypes: Array.isArray(cols.feesTypes) ? cols.feesTypes : state.feesTypes,
        feesGroups: Array.isArray(cols.feesGroups) ? cols.feesGroups : state.feesGroups,
        fineSetups: Array.isArray(cols.fineSetups) ? cols.fineSetups : state.fineSetups,
        allocations: Array.isArray(cols.allocations) ? cols.allocations : state.allocations,
        offlinePayments: Array.isArray(cols.offlinePayments) ? cols.offlinePayments : state.offlinePayments,
        invoices: Array.isArray(cols.invoices) ? cols.invoices : state.invoices,
        reminderLogs: Array.isArray(cols.reminderLogs) ? cols.reminderLogs : state.reminderLogs,
        branches: Array.isArray(data.branches) && data.branches.length ? data.branches : state.branches,
        academicYears: Array.isArray(data.academicYears) && data.academicYears.length ? data.academicYears : state.academicYears,
        classes: Array.isArray(data.classes) && data.classes.length ? data.classes : state.classes,
        sections: Array.isArray(data.sections) && data.sections.length ? data.sections : state.sections,
        students: Array.isArray(data.students) && data.students.length ? data.students : state.students,
        loading: false,
        hydrated: true,
        syncError: '',
      }
      emit()
    })
    .catch((error) => {
      state = { ...state, loading: false, syncError: error.message || 'Unable to sync with server.' }
      emit()
    })
  return hydratePromise
}

function persistCollections(snapshot) {
  const payload = {
    paymentTypes: snapshot.paymentTypes,
    feesTypes: snapshot.feesTypes,
    feesGroups: snapshot.feesGroups,
    fineSetups: snapshot.fineSetups,
    allocations: snapshot.allocations,
    offlinePayments: snapshot.offlinePayments,
    invoices: snapshot.invoices,
    reminderLogs: snapshot.reminderLogs,
  }
  writeQueue = writeQueue.then(async () => {
    const response = await fetch('/api/student-accounting/collections', {
      method: 'PUT',
      credentials: 'same-origin',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ collections: payload }),
    })
    const data = await parseJsonResponse(response, 'Unable to save Student Accounting changes.')
    if (!response.ok) throw new Error(data.message || 'Unable to save Student Accounting changes.')
    if (state.syncError) {
      state = { ...state, syncError: '' }
      emit()
    }
  }).catch((error) => {
    state = { ...state, syncError: error.message || 'Unable to save Student Accounting changes.' }
    emit()
  })
}

function update(updater) {
  state = updater(state)
  emit()
  persistCollections(state)
}

export function subscribeSA(listener) {
  listeners.add(listener)
  if (!state.hydrated && !hydratePromise) {
    bootstrapSA()
  }
  return () => listeners.delete(listener)
}

export function getSASnapshot() {
  return state
}

export function useSAStore() {
  return useSyncExternalStore(subscribeSA, getSASnapshot, getSASnapshot)
}

export function refreshSAStore() {
  return bootstrapSA(true)
}

export function clearSASyncError() {
  if (!state.syncError) return
  state = { ...state, syncError: '' }
  emit()
}

export const getPaymentType = (id) => state.paymentTypes.find((x) => x.id === id)
export const getFeesType = (id) => state.feesTypes.find((x) => x.id === id)
export const getFeesGroup = (id) => state.feesGroups.find((x) => x.id === id)
export const getStudent = (idOrAdm) => state.students.find((s) => s.id === idOrAdm || s.admissionNo === idOrAdm)
export const activePaymentTypes = () => state.paymentTypes.filter((x) => x.status === 'Active')
export const activeFeesTypes = () => state.feesTypes.filter((x) => x.status === 'Active')
export const activeFeesGroups = () => state.feesGroups.filter((x) => x.status === 'Active')

export function addPaymentType(p) {
  const item = { id: uid('PT'), createdDate: new Date().toISOString().slice(0, 10), status: 'Active', ...p }
  update((s) => ({ ...s, paymentTypes: [item, ...s.paymentTypes] }))
  return item
}
export function updatePaymentType(id, p) {
  update((s) => ({ ...s, paymentTypes: s.paymentTypes.map((x) => (x.id === id ? { ...x, ...p } : x)) }))
}
export function deletePaymentType(id) {
  update((s) => ({ ...s, paymentTypes: s.paymentTypes.filter((x) => x.id !== id) }))
}

export function addFeesType(p) {
  const item = { id: uid('FT'), status: 'Active', ...p }
  update((s) => ({ ...s, feesTypes: [item, ...s.feesTypes] }))
  return item
}
export function updateFeesType(id, p) {
  update((s) => ({ ...s, feesTypes: s.feesTypes.map((x) => (x.id === id ? { ...x, ...p } : x)) }))
}
export function deleteFeesType(id) {
  update((s) => ({ ...s, feesTypes: s.feesTypes.filter((x) => x.id !== id) }))
}

export function addFeesGroup(p) {
  const item = { id: uid('FG'), createdDate: new Date().toISOString().slice(0, 10), status: 'Active', feeTypeIds: [], ...p }
  update((s) => ({ ...s, feesGroups: [item, ...s.feesGroups] }))
  return item
}
export function updateFeesGroup(id, p) {
  update((s) => ({ ...s, feesGroups: s.feesGroups.map((x) => (x.id === id ? { ...x, ...p } : x)) }))
}
export function deleteFeesGroup(id) {
  update((s) => ({ ...s, feesGroups: s.feesGroups.filter((x) => x.id !== id) }))
}

export function addFineSetup(p) {
  const item = { id: uid('FN'), status: 'Active', ...p }
  update((s) => ({ ...s, fineSetups: [item, ...s.fineSetups] }))
  return item
}
export function updateFineSetup(id, p) {
  update((s) => ({ ...s, fineSetups: s.fineSetups.map((x) => (x.id === id ? { ...x, ...p } : x)) }))
}
export function deleteFineSetup(id) {
  update((s) => ({ ...s, fineSetups: s.fineSetups.filter((x) => x.id !== id) }))
}

export function addAllocation(p) {
  const st = getStudent(p.studentId) || {}
  const item = {
    id: uid('AL'),
    paidAmount: 0,
    discount: 0,
    status: 'Allocated',
    remarks: '',
    branchId: st.branchId || p.branchId || '1',
    academicYear: st.academicYear || p.academicYear || '2026-2027',
    class: st.class || p.class || '',
    section: st.section || p.section || '',
    ...p,
  }
  update((s) => ({ ...s, allocations: [item, ...s.allocations] }))
  return item
}
export function updateAllocation(id, p) {
  update((s) => ({ ...s, allocations: s.allocations.map((x) => (x.id === id ? { ...x, ...p } : x)) }))
}
export function deleteAllocation(id) {
  update((s) => ({ ...s, allocations: s.allocations.filter((x) => x.id !== id) }))
}

function applyAllocationDelta(allocations, studentPool, admissionOrId, feesGroupId, deltaAmount) {
  if (!deltaAmount) return allocations
  const matchedStudent = studentPool.find((x) => x.id === admissionOrId || x.admissionNo === admissionOrId)
  const allocIdx = allocations.findIndex((a) => (
    (a.studentId === admissionOrId || (matchedStudent && (a.studentId === matchedStudent.id || a.studentId === matchedStudent.admissionNo)))
    && a.feesGroupId === feesGroupId
  ))
  if (allocIdx < 0) return allocations
  const a = allocations[allocIdx]
  const nextPaid = Math.max(0, (Number(a.paidAmount) || 0) + Number(deltaAmount || 0))
  const netTotal = Math.max(0, (Number(a.totalFees) || 0) - (Number(a.discount) || 0))
  const bal = Math.max(0, netTotal - nextPaid)
  const nextStatus = nextPaid <= 0 ? 'Unpaid' : (bal <= 0 ? 'Paid' : 'Partially Paid')
  return allocations.map((x, i) => (i === allocIdx ? { ...x, paidAmount: nextPaid, status: nextStatus } : x))
}

export function addOfflinePayment(p) {
  const receiptSuffix = Date.now().toString().slice(-5)
  const item = { id: uid('OP'), receiptNo: `RCP-${new Date().getFullYear()}-${receiptSuffix}`, status: 'Pending Verification', ...p }
  update((s) => {
    const creditDelta = item.status === 'Verified' ? Number(item.amount || 0) : 0
    const allocations = applyAllocationDelta(s.allocations, s.students, item.admissionNo, item.feesGroupId, creditDelta)
    const remaining = Math.max(0, (Number(p.outstanding) || 0) - Number(p.amount || 0))
    const inv = {
      id: `INV-${item.receiptNo}`,
      receiptNo: item.receiptNo,
      admissionNo: p.admissionNo,
      studentName: p.studentName,
      class: p.class,
      section: p.section,
      branchId: String(p.branchId || '1'),
      academicYear: p.academicYear || '2026-2027',
      feesGroupId: p.feesGroupId,
      totalAmount: Number(p.totalFees) || 0,
      paidAmount: Number(p.amount) || 0,
      balance: remaining,
      fineAmount: Number(p.fineAmount) || 0,
      discountAmount: Number(p.discountAmount) || 0,
      paymentDate: p.paymentDate,
      paymentTypeId: p.paymentTypeId,
      referenceNo: p.referenceNo || '',
      status: item.status === 'Rejected' ? 'Unpaid' : (remaining <= 0 ? 'Paid' : 'Partially Paid'),
    }
    return { ...s, offlinePayments: [item, ...s.offlinePayments], allocations, invoices: [inv, ...s.invoices] }
  })
  return item
}

export function updateOfflinePayment(id, p) {
  update((s) => {
    const prev = s.offlinePayments.find((x) => x.id === id)
    if (!prev) return s
    const nextItem = { ...prev, ...p }
    const prevCredit = prev.status === 'Verified' ? Number(prev.amount || 0) : 0
    const nextCredit = nextItem.status === 'Verified' ? Number(nextItem.amount || 0) : 0
    const allocations = applyAllocationDelta(s.allocations, s.students, nextItem.admissionNo, nextItem.feesGroupId, nextCredit - prevCredit)
    const offlinePayments = s.offlinePayments.map((x) => (x.id === id ? nextItem : x))
    const invoices = s.invoices.map((inv) => (
      inv.receiptNo === prev.receiptNo
        ? {
          ...inv,
          paidAmount: Number(nextItem.amount || 0),
          paymentDate: nextItem.paymentDate,
          paymentTypeId: nextItem.paymentTypeId,
          referenceNo: nextItem.referenceNo || '',
          status: nextItem.status === 'Rejected' ? 'Unpaid' : (inv.balance <= 0 ? 'Paid' : 'Partially Paid'),
        }
        : inv
    ))
    return { ...s, offlinePayments, allocations, invoices }
  })
}

export function deleteOfflinePayment(id) {
  update((s) => {
    const prev = s.offlinePayments.find((x) => x.id === id)
    const allocations = prev && prev.status === 'Verified'
      ? applyAllocationDelta(s.allocations, s.students, prev.admissionNo, prev.feesGroupId, -Number(prev.amount || 0))
      : s.allocations
    return { ...s, offlinePayments: s.offlinePayments.filter((x) => x.id !== id), allocations }
  })
}

export function recordInvoicePayment(p) {
  const receiptSuffix = Date.now().toString().slice(-5)
  const item = { id: uid('INV'), receiptNo: p.receiptNo || `RCP-${new Date().getFullYear()}-${receiptSuffix}`, ...p }
  update((s) => ({
    ...s,
    allocations: applyAllocationDelta(s.allocations, s.students, p.admissionNo, p.feesGroupId, Number(p.paidAmount || 0)),
    invoices: [item, ...s.invoices],
  }))
  return item
}

export function addReminderLog(p) {
  const item = { id: uid('RM-LOG'), date: new Date().toISOString().slice(0, 10), status: 'Sent', ...p }
  update((s) => ({ ...s, reminderLogs: [item, ...s.reminderLogs] }))
  return item
}

export async function sendFeeRemindersToParents(reminders = []) {
  const items = Array.isArray(reminders) ? reminders : [reminders]
  if (items.length === 0) {
    return { sentCount: 0, notifications: [] }
  }
  const response = await fetch('/api/notifications/fee-reminders', {
    method: 'POST',
    credentials: 'same-origin',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ reminders: items }),
  })
  const data = await parseJsonResponse(response, 'Unable to send fee reminders.')
  if (!response.ok) {
    throw new Error(data.message || 'Unable to send fee reminders.')
  }

  const today = new Date().toISOString().slice(0, 10)
  const sentNotifications = Array.isArray(data.notifications) ? data.notifications : []
  const newLogs = items.map((item, idx) => ({
    id: uid('RM-LOG'),
    admissionNo: item.admissionNo || item.studentId,
    studentId: item.studentId || '',
    feesGroupId: item.feesGroupId || '',
    feeCategory: item.feeCategory || 'general_fee',
    message: sentNotifications[idx]?.message || item.message || '',
    type: item.reminderType || 'Parent App Notification',
    date: today,
    status: 'Sent',
  }))

  update((s) => ({
    ...s,
    reminderLogs: [...newLogs, ...s.reminderLogs],
  }))

  return {
    sentCount: Number(data.sentCount || sentNotifications.length || items.length),
    notifications: sentNotifications,
  }
}
