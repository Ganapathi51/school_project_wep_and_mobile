import { parseJsonResponse } from '../lib/utils'

export async function fetchAttendanceBootstrap() {
  const response = await fetch('/api/attendance/bootstrap', { credentials: 'include' })
  const data = await parseJsonResponse(response, 'Failed to load attendance data from MySQL.')
  if (!response.ok) {
    throw new Error(data.message || 'Failed to load attendance data from MySQL.')
  }
  return data
}

export async function fetchSavedAttendance({ type, date, contextKey }) {
  const params = new URLSearchParams({ type, date })
  if (contextKey) params.set('contextKey', contextKey)
  const response = await fetch(`/api/attendance/records?${params.toString()}`, {
    credentials: 'include',
  })
  const data = await parseJsonResponse(response, 'Failed to load saved attendance records.')
  if (!response.ok) {
    throw new Error(data.message || 'Failed to load saved attendance records.')
  }
  return Array.isArray(data.records) ? data.records : []
}

export async function saveAttendanceRecords({ type, date, branchId, contextKey, rows }) {
  const response = await fetch('/api/attendance/records', {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    credentials: 'include',
    body: JSON.stringify({ type, date, branchId, contextKey, rows }),
  })
  const data = await parseJsonResponse(response, 'Failed to save attendance to MySQL.')
  if (!response.ok) {
    throw new Error(data.message || 'Failed to save attendance to MySQL.')
  }
  return data
}

export async function markAttendanceByIdentifier(payload) {
  const response = await fetch('/api/attendance/mark-by-identifier', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    credentials: 'include',
    body: JSON.stringify(payload),
  })
  const data = await parseJsonResponse(response, 'Unable to mark attendance by QR or Roll Number.')
  if (!response.ok) {
    throw new Error(data.message || 'Unable to mark attendance by QR or Roll Number.')
  }
  return data
}
