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
      if (Array.isArray(data.assignments) && (data.assignments.length > 0 || assignments.length === 0)) {
        assignments = data.assignments
      }
      if (Array.isArray(data.submissions) && (data.submissions.length > 0 || submissions.length === 0)) {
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

export function addAssignment(hw) {
  assignments = [hw, ...assignments]
  // create submission records for matching students
  submissions = [...buildSubmissionsForHomework(hw), ...submissions]
  emit()
}
export function updateAssignment(id, patch) {
  assignments = assignments.map((a) => (a.id === id ? { ...a, ...patch } : a))
  // if class/section/branch changed, rebuild submissions for that homework preserving existing by student where possible? simpler: ensure all matching students exist
  const hw = assignments.find((a) => a.id === id)
  if (hw) {
    const existing = {}
    submissions.filter((s) => s.homeworkId === id).forEach((s) => { existing[`${id}__${s.studentId}`] = s })
    const rebuilt = buildSubmissionsForHomework(hw, existing)
    const others = submissions.filter((s) => s.homeworkId !== id)
    submissions = [...rebuilt, ...others]
  }
  emit()
}
export function deleteAssignment(id) {
  assignments = assignments.filter((a) => a.id !== id)
  submissions = submissions.filter((s) => s.homeworkId !== id)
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
