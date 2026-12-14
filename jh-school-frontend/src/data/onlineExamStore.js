import { useEffect, useSyncExternalStore } from 'react'
import { normalizeBranchesList } from './examCatalogUtils'
import { parseJsonResponse } from '../lib/utils'

let state = {
  branches: [],
  classes: [],
  sections: [],
  classesByBranch: {},
  sectionsByBranch: {},
  sectionsByBranchClass: {},
  subjects: [],
  students: [],
  questionGroups: [],
  questions: [],
  onlineExams: [],
  results: [],
  positions: {},
  loaded: false,
  syncError: '',
}
const listeners = new Set()
let seq = 100
let inFlightLoad = null
let saveQueue = Promise.resolve()

function emit() { listeners.forEach((listener) => listener()) }

function enqueuePersist(nextState) {
  const payload = {
    questionGroups: nextState.questionGroups,
    questions: nextState.questions,
    onlineExams: nextState.onlineExams,
    results: nextState.results,
    positions: nextState.positions,
  }
  saveQueue = saveQueue
    .then(async () => {
      const response = await fetch('/api/online-exam/state', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify(payload),
      })
      const data = await parseJsonResponse(response, 'Could not save Online Exam changes to MySQL.')
      if (!response.ok) {
        throw new Error(data.message || 'Could not save Online Exam changes to MySQL.')
      }
      if (state.syncError) {
        state = { ...state, syncError: '' }
        emit()
      }
    })
    .catch((error) => {
      state = { ...state, syncError: error?.message || 'Unable to save Online Exam changes to MySQL.' }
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

export function clearOnlineExamSyncError() {
  if (!state.syncError) return
  state = { ...state, syncError: '' }
  emit()
}

export async function loadOnlineExamStore({ force = false } = {}) {
  if (state.loaded && !force) return state
  if (inFlightLoad && !force) return inFlightLoad

  inFlightLoad = (async () => {
    try {
      const response = await fetch('/api/online-exam/bootstrap', { credentials: 'include' })
      const data = await parseJsonResponse(response, 'Failed to load Online Exam data from MySQL.')
      if (!response.ok) {
        throw new Error(data.message || 'Failed to load Online Exam data from MySQL.')
      }
      state = {
        ...state,
        branches: Array.isArray(data.branches) ? data.branches : state.branches,
        classes: Array.isArray(data.classes) ? data.classes : state.classes,
        sections: Array.isArray(data.sections) ? data.sections : state.sections,
        classesByBranch: data.classesByBranch && typeof data.classesByBranch === 'object' ? data.classesByBranch : state.classesByBranch,
        sectionsByBranch: data.sectionsByBranch && typeof data.sectionsByBranch === 'object' ? data.sectionsByBranch : state.sectionsByBranch,
        sectionsByBranchClass: data.sectionsByBranchClass && typeof data.sectionsByBranchClass === 'object' ? data.sectionsByBranchClass : state.sectionsByBranchClass,
        subjects: Array.isArray(data.subjects) ? data.subjects : state.subjects,
        students: Array.isArray(data.students) ? data.students : state.students,
        questionGroups: Array.isArray(data.questionGroups) ? data.questionGroups : state.questionGroups,
        questions: Array.isArray(data.questions) ? data.questions : state.questions,
        onlineExams: Array.isArray(data.onlineExams) ? data.onlineExams : state.onlineExams,
        results: Array.isArray(data.results) ? data.results : state.results,
        positions: data.positions && typeof data.positions === 'object' ? data.positions : state.positions,
        loaded: true,
        syncError: '',
      }
      emit()
      return state
    } catch (error) {
      state = {
        ...state,
        syncError: error?.message || 'Unable to load Online Exam data from backend.',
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

export function syncOnlineExamBranches(branchesList) {
  const normalized = normalizeBranchesList(branchesList)
  if (!normalized) return
  const same =
    normalized.length === state.branches.length &&
    normalized.every((b, idx) => state.branches[idx]?.id === b.id && state.branches[idx]?.name === b.name && state.branches[idx]?.code === b.code)
  if (same) return
  state = { ...state, branches: normalized }
  emit()
}

export function subscribeOnlineExam(listener) { listeners.add(listener); return () => listeners.delete(listener) }
export function getOnlineExamSnapshot() { return state }
export function useOnlineExamStore(branchesList) {
  const snapshot = useSyncExternalStore(subscribeOnlineExam, getOnlineExamSnapshot, getOnlineExamSnapshot)
  useEffect(() => {
    loadOnlineExamStore({ force: true }).catch(() => {})
  }, [])
  useEffect(() => {
    if (Array.isArray(branchesList) && branchesList.length > 0) {
      syncOnlineExamBranches(branchesList)
    }
  }, [branchesList])
  return snapshot
}

// Question Groups
export function addQuestionGroup(payload) {
  const item = { id: uid('QG'), ...payload }
  update((s) => ({ ...s, questionGroups: [item, ...s.questionGroups] }))
  return item
}
export function updateQuestionGroup(id, payload) {
  update((s) => ({ ...s, questionGroups: s.questionGroups.map((g) => (g.id === id ? { ...g, ...payload } : g)) }))
}
export function deleteQuestionGroup(id) {
  update((s) => ({
    ...s,
    questionGroups: s.questionGroups.filter((g) => g.id !== id),
    questions: s.questions.filter((q) => q.groupId !== id),
    onlineExams: s.onlineExams.map((e) => (e.groupId === id ? { ...e, groupId: '' } : e)),
  }))
}

// Questions
export function addQuestion(payload) {
  const item = { id: uid('QB'), options: [], ...payload }
  update((s) => ({ ...s, questions: [item, ...s.questions] }))
  return item
}
export function updateQuestion(id, payload) {
  update((s) => ({ ...s, questions: s.questions.map((q) => (q.id === id ? { ...q, ...payload } : q)) }))
}
export function deleteQuestion(id) {
  update((s) => ({ ...s, questions: s.questions.filter((q) => q.id !== id) }))
}

// Online Exams
export function addOnlineExam(payload) {
  const item = { id: uid('OE'), ...payload }
  update((s) => ({ ...s, onlineExams: [item, ...s.onlineExams] }))
  return item
}
export function updateOnlineExam(id, payload) {
  update((s) => ({ ...s, onlineExams: s.onlineExams.map((e) => (e.id === id ? { ...e, ...payload } : e)) }))
}
export function deleteOnlineExam(id) {
  update((s) => {
    const positions = { ...s.positions }
    delete positions[id]
    return {
      ...s,
      onlineExams: s.onlineExams.filter((e) => e.id !== id),
      results: s.results.filter((r) => r.examId !== id),
      positions,
    }
  })
}

// Results
export function addOnlineExamResult(payload) {
  const item = { id: uid('RES'), ...payload }
  update((s) => ({
    ...s,
    results: [item, ...s.results.filter((r) => !(r.examId === payload.examId && r.studentId === payload.studentId))],
  }))
  return item
}
export function updateResult(id, payload) {
  update((s) => ({ ...s, results: s.results.map((r) => (r.id === id ? { ...r, ...payload } : r)) }))
}

// Positions
export function savePositions(examId, rows) {
  update((s) => ({ ...s, positions: { ...s.positions, [examId]: rows } }))
}
