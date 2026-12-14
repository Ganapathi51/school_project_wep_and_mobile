import { useEffect, useSyncExternalStore } from 'react'
import { parseJsonResponse } from '../lib/utils'

let state = {
  documents: [],
  reminders: [],
  students: [],
  employees: [],
  branches: [],
  summary: {
    totalDocuments: 0,
    studentDocuments: 0,
    employeeDocuments: 0,
    schoolDocuments: 0,
    expiredSchoolDocuments: 0,
    expiring1Day: 0,
    expiring1Week: 0,
    expiring1Month: 0,
    autoRemindersDispatched: 0,
  },
  loading: false,
  loaded: false,
  error: '',
}

const listeners = new Set()
let lastBranch = 'all'

function emit() {
  listeners.forEach((l) => l())
}

export function subscribeDocuments(listener) {
  listeners.add(listener)
  return () => listeners.delete(listener)
}

export function getDocumentsSnapshot() {
  return state
}

export async function loadDocumentsBootstrap(branch = 'all') {
  lastBranch = branch || 'all'
  state = { ...state, loading: true, error: '' }
  emit()
  try {
    const res = await fetch(`/api/documents/bootstrap?branch=${encodeURIComponent(lastBranch)}`, {
      credentials: 'same-origin',
    })
    const data = await parseJsonResponse(res, 'Unable to load Document Management data.')
    if (!res.ok) {
      throw new Error(data.message || 'Unable to load Document Management data.')
    }
    state = {
      ...state,
      documents: Array.isArray(data.documents) ? data.documents : [],
      reminders: Array.isArray(data.reminders) ? data.reminders : [],
      students: Array.isArray(data.students) ? data.students : [],
      employees: Array.isArray(data.employees) ? data.employees : [],
      branches: Array.isArray(data.branches) ? data.branches : [],
      summary: data.summary || state.summary,
      loading: false,
      loaded: true,
      error: '',
    }
    emit()
    return state
  } catch (err) {
    state = {
      ...state,
      loading: false,
      error: err.message || 'Failed to load Document Management data.',
    }
    emit()
    throw err
  }
}

export function useDocumentsStore(branch = 'all') {
  const snap = useSyncExternalStore(subscribeDocuments, getDocumentsSnapshot, getDocumentsSnapshot)
  useEffect(() => {
    loadDocumentsBootstrap(branch).catch(() => {})
  }, [branch])
  return snap
}

export async function createDocumentRecord(payload) {
  const res = await fetch('/api/documents', {
    method: 'POST',
    credentials: 'same-origin',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  })
  const data = await parseJsonResponse(res, 'Unable to create document.')
  if (!res.ok) throw new Error(data.message || 'Unable to create document.')
  await loadDocumentsBootstrap(lastBranch)
  return data.document
}

export async function updateDocumentRecord(id, payload) {
  const res = await fetch(`/api/documents/${encodeURIComponent(id)}`, {
    method: 'PUT',
    credentials: 'same-origin',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  })
  const data = await parseJsonResponse(res, 'Unable to update document.')
  if (!res.ok) throw new Error(data.message || 'Unable to update document.')
  await loadDocumentsBootstrap(lastBranch)
  return data.document
}

export async function renewDocumentRecord(id, payload) {
  const res = await fetch(`/api/documents/${encodeURIComponent(id)}/renew`, {
    method: 'POST',
    credentials: 'same-origin',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  })
  const data = await parseJsonResponse(res, 'Unable to renew document.')
  if (!res.ok) throw new Error(data.message || 'Unable to renew document.')
  await loadDocumentsBootstrap(lastBranch)
  return data.document
}

export async function sendDocumentManualReminder(id, payload = {}) {
  const res = await fetch(`/api/documents/${encodeURIComponent(id)}/remind`, {
    method: 'POST',
    credentials: 'same-origin',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  })
  const data = await parseJsonResponse(res, 'Unable to send document reminder.')
  if (!res.ok) throw new Error(data.message || 'Unable to send document reminder.')
  await loadDocumentsBootstrap(lastBranch)
  return data
}

export async function runDocumentRemindersCheck(branchId = lastBranch) {
  const res = await fetch('/api/documents/run-reminders', {
    method: 'POST',
    credentials: 'same-origin',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ branchId }),
  })
  const data = await parseJsonResponse(res, 'Unable to check due reminders.')
  if (!res.ok) throw new Error(data.message || 'Unable to check due reminders.')
  await loadDocumentsBootstrap(lastBranch)
  return data
}

export async function deleteDocumentRecord(id) {
  const res = await fetch(`/api/documents/${encodeURIComponent(id)}`, {
    method: 'DELETE',
    credentials: 'same-origin',
  })
  const data = await parseJsonResponse(res, 'Unable to delete document.')
  if (!res.ok) throw new Error(data.message || 'Unable to delete document.')
  await loadDocumentsBootstrap(lastBranch)
}

export async function downloadDocumentAttachment(id) {
  const res = await fetch(`/api/documents/${encodeURIComponent(id)}/download`, {
    credentials: 'same-origin',
  })
  const data = await parseJsonResponse(res, 'Unable to download attachment.')
  if (!res.ok) throw new Error(data.message || 'Unable to download attachment.')
  return data
}
