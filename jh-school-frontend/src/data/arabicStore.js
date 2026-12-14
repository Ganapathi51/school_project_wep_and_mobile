import { parseJsonResponse } from '../lib/utils'

async function apiJson(url, options = {}) {
  const response = await fetch(url, {
    credentials: 'same-origin',
    headers: {
      ...(options.body ? { 'Content-Type': 'application/json' } : {}),
      ...(options.headers || {}),
    },
    ...options,
  })
  if (response.status === 204) return null
  const data = await parseJsonResponse(response, 'Unable to reach Arabic management API.')
  if (!response.ok) {
    throw new Error(data?.message || `Request failed (${response.status}).`)
  }
  return data
}

export function normalizeYearParam(selectedSession) {
  return String(selectedSession || '2026-2027')
    .replace(/\(Active\)/gi, '')
    .replace(/–/g, '-')
    .trim() || '2026-2027'
}

export const arabicApi = {
  getDashboard: ({ branch = 'all', academicYear = '' } = {}) =>
    apiJson(`/api/arabic/dashboard?branch=${encodeURIComponent(branch)}&academicYear=${encodeURIComponent(academicYear)}`),

  getClasses: ({ branch = 'all', academicYear = '', status = 'All' } = {}) =>
    apiJson(`/api/arabic/classes?branch=${encodeURIComponent(branch)}&academicYear=${encodeURIComponent(academicYear)}&status=${encodeURIComponent(status)}`),
  createClass: (payload) => apiJson('/api/arabic/classes', { method: 'POST', body: JSON.stringify(payload) }),
  updateClass: (id, payload) => apiJson(`/api/arabic/classes/${encodeURIComponent(id)}`, { method: 'PUT', body: JSON.stringify(payload) }),
  deleteClass: (id) => apiJson(`/api/arabic/classes/${encodeURIComponent(id)}`, { method: 'DELETE' }),

  getSections: ({ branch = 'all', arabicClassId = 'all', academicYear = '', status = 'All' } = {}) =>
    apiJson(`/api/arabic/sections?branch=${encodeURIComponent(branch)}&arabicClassId=${encodeURIComponent(arabicClassId)}&academicYear=${encodeURIComponent(academicYear)}&status=${encodeURIComponent(status)}`),
  createSection: (payload) => apiJson('/api/arabic/sections', { method: 'POST', body: JSON.stringify(payload) }),
  updateSection: (id, payload) => apiJson(`/api/arabic/sections/${encodeURIComponent(id)}`, { method: 'PUT', body: JSON.stringify(payload) }),
  deleteSection: (id) => apiJson(`/api/arabic/sections/${encodeURIComponent(id)}`, { method: 'DELETE' }),
  getSectionStudents: (id, academicYear = '') =>
    apiJson(`/api/arabic/sections/${encodeURIComponent(id)}/students?academicYear=${encodeURIComponent(academicYear)}`),

  getStaffDirectory: (branch = 'all') =>
    apiJson(`/api/arabic/staff?branch=${encodeURIComponent(branch)}`),
  getStaffAssignments: ({ branch = 'all', academicYear = '' } = {}) =>
    apiJson(`/api/arabic/staff-assignments?branch=${encodeURIComponent(branch)}&academicYear=${encodeURIComponent(academicYear)}`),
  createStaffAssignment: (payload) =>
    apiJson('/api/arabic/staff-assignments', { method: 'POST', body: JSON.stringify(payload) }),
  updateStaffAssignment: (id, payload) =>
    apiJson(`/api/arabic/staff-assignments/${encodeURIComponent(id)}`, { method: 'PUT', body: JSON.stringify(payload) }),
  deleteStaffAssignment: (id) =>
    apiJson(`/api/arabic/staff-assignments/${encodeURIComponent(id)}`, { method: 'DELETE' }),

  getAvailableStudents: ({
    branch = 'all',
    academicYear = '',
    academicClass = 'all',
    academicSection = 'all',
    search = '',
    onlyUnallocated = false,
  } = {}) =>
    apiJson(
      `/api/arabic/available-students?branch=${encodeURIComponent(branch)}&academicYear=${encodeURIComponent(academicYear)}&academicClass=${encodeURIComponent(academicClass)}&academicSection=${encodeURIComponent(academicSection)}&search=${encodeURIComponent(search)}&onlyUnallocated=${onlyUnallocated ? 'true' : 'false'}`,
    ),
  getAllocations: ({
    branch = 'all',
    academicYear = '',
    arabicClassId = 'all',
    arabicSectionId = 'all',
    status = 'Active',
    search = '',
  } = {}) =>
    apiJson(
      `/api/arabic/students?branch=${encodeURIComponent(branch)}&academicYear=${encodeURIComponent(academicYear)}&arabicClassId=${encodeURIComponent(arabicClassId)}&arabicSectionId=${encodeURIComponent(arabicSectionId)}&status=${encodeURIComponent(status)}&search=${encodeURIComponent(search)}`,
    ),
  allocateStudents: (payload) =>
    apiJson('/api/arabic/allocations', { method: 'POST', body: JSON.stringify(payload) }),
  reassignAllocation: (id, payload) =>
    apiJson(`/api/arabic/allocations/${encodeURIComponent(id)}/reassign`, { method: 'PUT', body: JSON.stringify(payload) }),
  deactivateAllocation: (id, payload = {}) =>
    apiJson(`/api/arabic/allocations/${encodeURIComponent(id)}/deactivate`, { method: 'PUT', body: JSON.stringify(payload) }),

  getHistory: ({ branch = 'all', academicYear = '', studentId = '', search = '' } = {}) =>
    apiJson(
      `/api/arabic/history?branch=${encodeURIComponent(branch)}&academicYear=${encodeURIComponent(academicYear)}&studentId=${encodeURIComponent(studentId)}&search=${encodeURIComponent(search)}`,
    ),
}
