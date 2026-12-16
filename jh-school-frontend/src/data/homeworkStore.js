import { buildSubmissionsForHomework } from './homeworkData'
import { parseJsonResponse } from '../lib/utils'

let assignments = []
let submissions = []
let teachers = []
let teacherDirectory = []
let loaded = false
let inFlightLoad = null
const listeners = new Set()

function emit() { listeners.forEach((l) => l()) }
export function subscribe(listener) { listeners.add(listener); return () => listeners.delete(listener) }
export function getAssignments() { return assignments }
export function getSubmissions() { return submissions }
export function getHomeworkTeachers() { return teachers }
export function getHomeworkTeacherDirectory() { return teacherDirectory }

export function invalidateHomeworkStore() {
  loaded = false
}

function notifyRefreshSignal() {
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent('jh-notifications-refresh'))
  }
}

export async function loadHomeworkStore({ force = false } = {}) {
  if (loaded && !force) return { assignments, submissions, teachers, teacherDirectory }
  if (inFlightLoad && !force) return inFlightLoad

  inFlightLoad = (async () => {
    try {
      const response = await fetch('/api/homework/bootstrap', { credentials: 'include' })
      const data = await parseJsonResponse(response, 'Failed to load homework data from backend.')
      if (!response.ok) throw new Error(data.message || 'Failed to load homework data from backend.')
      teachers = Array.isArray(data.teachers) ? data.teachers : []
      teacherDirectory = Array.isArray(data.teacherDirectory) ? data.teacherDirectory : teachers
      if (Array.isArray(data.assignments) && (data.assignments.length > 0 || assignments.length === 0 || force)) {
        assignments = data.assignments
      }
      if (Array.isArray(data.submissions) && (data.submissions.length > 0 || submissions.length === 0 || force)) {
        submissions = data.submissions
      }
      loaded = true
      emit()
      return { assignments, submissions, teachers, teacherDirectory }
    } finally {
      inFlightLoad = null
    }
  })()

  return inFlightLoad
}

export async function addAssignment(hw) {
  const response = await fetch('/api/homework', {
    method: 'POST',
    credentials: 'include',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(hw),
  })
  const data = await parseJsonResponse(response, 'Failed to save homework assignment.')
  if (!response.ok) {
    throw new Error(data?.message || 'Failed to save homework assignment.')
  }
  const saved = data.assignment || hw
  assignments = [saved, ...assignments.filter((a) => String(a.id) !== String(saved.id))]
  submissions = [...buildSubmissionsForHomework(saved), ...submissions]
  emit()
  if (String(saved.status || 'Published') !== 'Draft' && hw.notifyStudents !== false) {
    notifyRefreshSignal()
  }
  return {
    assignment: saved,
    notificationsSent: Number(data.notificationsSent || 0),
    studentNotificationsSent: Number(data.studentNotificationsSent || 0),
  }
}

export async function updateAssignment(id, patch) {
  const response = await fetch(`/api/homework/${encodeURIComponent(id)}`, {
    method: 'PUT',
    credentials: 'include',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(patch),
  })
  const data = await parseJsonResponse(response, 'Failed to update homework assignment.')
  if (!response.ok) {
    throw new Error(data?.message || 'Failed to update homework assignment.')
  }
  const saved = data.assignment || { ...patch, id }
  assignments = assignments.map((a) => (String(a.id) === String(id) ? { ...a, ...saved } : a))
  const hw = assignments.find((a) => String(a.id) === String(id))
  if (hw) {
    const existing = {}
    submissions.filter((s) => s.homeworkId === id).forEach((s) => { existing[`${id}__${s.studentId}`] = s })
    const rebuilt = buildSubmissionsForHomework(hw, existing)
    const others = submissions.filter((s) => s.homeworkId !== id)
    submissions = [...rebuilt, ...others]
  }
  emit()
  if (Number(data.notificationsSent || 0) > 0) {
    notifyRefreshSignal()
  }
  return {
    assignment: saved,
    notificationsSent: Number(data.notificationsSent || 0),
    studentNotificationsSent: Number(data.studentNotificationsSent || 0),
  }
}

export async function deleteAssignment(id) {
  const response = await fetch(`/api/homework/${encodeURIComponent(id)}`, {
    method: 'DELETE',
    credentials: 'include',
  })
  if (!response.ok && response.status !== 204) {
    const data = await parseJsonResponse(response, 'Failed to delete homework assignment.')
    throw new Error(data?.message || 'Failed to delete homework assignment.')
  }
  assignments = assignments.filter((a) => String(a.id) !== String(id))
  submissions = submissions.filter((s) => String(s.homeworkId) !== String(id))
  emit()
}

export function updateSubmission(submissionId, patch) {
  submissions = submissions.map((s) => (s.id === submissionId ? { ...s, ...patch } : s))
  emit()
}

export function nextHomeworkId() {
  const nums = assignments.map((a) => parseInt((a.id || '').replace(/\D/g, ''), 10)).filter((n) => !isNaN(n))
  const n = (nums.length ? Math.max(...nums) : 0) + 1
  return `HW-${String(n).padStart(3, '0')}`
}
