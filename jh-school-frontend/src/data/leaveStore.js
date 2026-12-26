import { parseJsonResponse } from '../lib/utils'

async function readCheckedJson(response, fallbackError) {
  if (response.status === 204) return {}
  const data = await parseJsonResponse(response, fallbackError)
  if (!response.ok) {
    throw new Error(data?.message || fallbackError)
  }
  return data
}

export async function fetchLeaveBootstrap({ status = 'all', branchId = 'all' } = {}) {
  const params = new URLSearchParams({ status, branchId })
  const response = await fetch(`/api/leave-requests/bootstrap?${params.toString()}`, {
    credentials: 'include',
  })
  return readCheckedJson(response, 'Unable to load leave requests.')
}

export async function createLeaveRequest(payload) {
  const response = await fetch('/api/leave-requests', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    credentials: 'include',
    body: JSON.stringify(payload),
  })
  return readCheckedJson(response, 'Unable to submit leave request.')
}

export async function reviewLeaveRequest(id, { action, reviewRemarks = '' }) {
  const response = await fetch(`/api/leave-requests/${encodeURIComponent(id)}/review`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    credentials: 'include',
    body: JSON.stringify({ action, reviewRemarks }),
  })
  return readCheckedJson(response, 'Unable to review leave request.')
}

export async function deleteLeaveRequest(id) {
  const response = await fetch(`/api/leave-requests/${encodeURIComponent(id)}`, {
    method: 'DELETE',
    credentials: 'include',
  })
  return readCheckedJson(response, 'Unable to delete leave request.')
}
