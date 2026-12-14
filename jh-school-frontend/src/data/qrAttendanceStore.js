import { parseJsonResponse } from '../lib/utils'

async function readCheckedJson(response, fallbackError) {
  const data = await parseJsonResponse(response, fallbackError)
  if (!response.ok) {
    throw new Error(data?.message || fallbackError)
  }
  return data
}

export async function fetchQrBootstrap() {
  const response = await fetch('/api/qr-attendance/bootstrap', { credentials: 'include' })
  return readCheckedJson(response, 'Unable to load QR attendance data.')
}

export async function saveQrSettings(settings) {
  const response = await fetch('/api/qr-attendance/settings', {
    method: 'PUT',
    credentials: 'include',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ settings }),
  })
  return readCheckedJson(response, 'Unable to save QR attendance settings.')
}

export async function fetchQrRecords({ type, date, from, to }) {
  const params = new URLSearchParams({ type })
  if (date) params.set('date', date)
  if (from) params.set('from', from)
  if (to) params.set('to', to)
  const response = await fetch(`/api/qr-attendance/records?${params.toString()}`, { credentials: 'include' })
  const data = await readCheckedJson(response, 'Unable to load saved QR attendance records.')
  return data.records || []
}

export async function submitQrScan(payload) {
  const response = await fetch('/api/qr-attendance/scan', {
    method: 'POST',
    credentials: 'include',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  })
  return readCheckedJson(response, 'Unable to record attendance scan.')
}

export async function saveQrAttendanceRows({ type, date, branchId, attendanceType, rows }) {
  const response = await fetch('/api/qr-attendance/records', {
    method: 'PUT',
    credentials: 'include',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ type, date, branchId, attendanceType, rows }),
  })
  return readCheckedJson(response, 'Unable to save QR attendance records.')
}
