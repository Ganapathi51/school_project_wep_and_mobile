import { useEffect, useSyncExternalStore } from 'react'
import { defaultGradeRanges, examAcademicYears } from './examData'
import { normalizeBranchesList } from './examCatalogUtils'
import { parseJsonResponse } from '../lib/utils'

let state = {
  branches: [],
  classes: [],
  sections: [],
  classesByBranch: {},
  sectionsByBranch: {},
  sectionsByBranchClass: {},
  academicYears: [...examAcademicYears],
  subjectsMaster: [],
  examTerms: [],
  examHalls: [],
  examSetups: [],
  distributions: [],
  schedules: [],
  marksEntries: [],
  gradeRanges: [...defaultGradeRanges],
  students: [],
  reportCardConfig: { enabled: false, mode: 'selected', publishedExamIds: [], updatedAt: '', updatedBy: '' },
  reportCardPublished: false,
  unpublishedExamCount: 0,
  loaded: false,
  syncError: '',
}
const listeners = new Set()
let seq = 100
let inFlightLoad = null
let saveQueue = Promise.resolve()

function emit() { listeners.forEach((l) => l()) }

function enqueuePersist(nextState) {
  const payload = {
    examTerms: nextState.examTerms,
    examHalls: nextState.examHalls,
    examSetups: nextState.examSetups,
    distributions: nextState.distributions,
    schedules: nextState.schedules,
    gradeRanges: nextState.gradeRanges,
  }
  saveQueue = saveQueue
    .then(async () => {
      const response = await fetch('/api/exam/state', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify(payload),
      })
      const data = await parseJsonResponse(response, 'Could not save Exam Master changes to MySQL.')
      if (!response.ok) {
        throw new Error(data.message || 'Could not save Exam Master changes to MySQL.')
      }
      if (state.syncError) {
        state = { ...state, syncError: '' }
        emit()
      }
    })
    .catch((error) => {
      state = { ...state, syncError: error?.message || 'Unable to save Exam Master changes to MySQL.' }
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

export function clearExamSyncError() {
  if (!state.syncError) return
  state = { ...state, syncError: '' }
  emit()
}

export async function loadExamStore({ force = false } = {}) {
  if (state.loaded && !force) return state
  if (inFlightLoad && !force) return inFlightLoad

  inFlightLoad = (async () => {
    try {
      const response = await fetch('/api/exam/bootstrap', { credentials: 'include' })
      const data = await parseJsonResponse(response, 'Failed to load Exam Master data from MySQL.')
      if (!response.ok) {
        throw new Error(data.message || 'Failed to load Exam Master data from MySQL.')
      }
      state = {
        ...state,
        branches: Array.isArray(data.branches) ? data.branches : state.branches,
        classes: Array.isArray(data.classes) ? data.classes : state.classes,
        sections: Array.isArray(data.sections) ? data.sections : state.sections,
        classesByBranch: data.classesByBranch && typeof data.classesByBranch === 'object' ? data.classesByBranch : state.classesByBranch,
        sectionsByBranch: data.sectionsByBranch && typeof data.sectionsByBranch === 'object' ? data.sectionsByBranch : state.sectionsByBranch,
        sectionsByBranchClass: data.sectionsByBranchClass && typeof data.sectionsByBranchClass === 'object' ? data.sectionsByBranchClass : state.sectionsByBranchClass,
        academicYears: Array.isArray(data.academicYears) && data.academicYears.length ? data.academicYears : state.academicYears,
        subjectsMaster: Array.isArray(data.subjectsMaster) ? data.subjectsMaster : state.subjectsMaster,
        examTerms: Array.isArray(data.examTerms) ? data.examTerms : state.examTerms,
        examHalls: Array.isArray(data.examHalls) ? data.examHalls : state.examHalls,
        examSetups: Array.isArray(data.examSetups) ? data.examSetups : state.examSetups,
        distributions: Array.isArray(data.distributions) ? data.distributions : state.distributions,
        schedules: Array.isArray(data.schedules) ? data.schedules : state.schedules,
        marksEntries: Array.isArray(data.marksEntries) ? data.marksEntries : state.marksEntries,
        gradeRanges: Array.isArray(data.gradeRanges) ? data.gradeRanges : state.gradeRanges,
        students: Array.isArray(data.students) ? data.students : state.students,
        reportCardConfig: data.reportCardConfig && typeof data.reportCardConfig === 'object' ? data.reportCardConfig : state.reportCardConfig,
        reportCardPublished: typeof data.reportCardPublished === 'boolean' ? data.reportCardPublished : state.reportCardPublished,
        unpublishedExamCount: typeof data.unpublishedExamCount === 'number' ? data.unpublishedExamCount : state.unpublishedExamCount,
        loaded: true,
        syncError: '',
      }
      emit()
      return state
    } catch (error) {
      state = {
        ...state,
        syncError: error?.message || 'Unable to load Exam Master data from backend.',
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

export function syncExamBranches(branchesList) {
  const normalized = normalizeBranchesList(branchesList)
  if (!normalized) return
  const same =
    normalized.length === state.branches.length &&
    normalized.every((b, idx) => state.branches[idx]?.id === b.id && state.branches[idx]?.name === b.name && state.branches[idx]?.code === b.code)
  if (same) return
  state = { ...state, branches: normalized }
  emit()
}

export function subscribeExam(listener) { listeners.add(listener); return () => listeners.delete(listener) }
export function getExamSnapshot() { return state }
export function useExamStore(branchesList) {
  const snapshot = useSyncExternalStore(subscribeExam, getExamSnapshot, getExamSnapshot)
  useEffect(() => {
    loadExamStore({ force: true }).catch(() => {})
  }, [])
  useEffect(() => {
    if (Array.isArray(branchesList) && branchesList.length > 0) {
      syncExamBranches(branchesList)
    }
  }, [branchesList])
  return snapshot
}
export function getExamState() { return state }

// Exam Terms
export function addExamTerm(payload) { const item = { id: uid('ET'), ...payload }; update(s=>({...s, examTerms:[item,...s.examTerms]})); return item }
export function updateExamTerm(id, payload) { update(s=>({...s, examTerms: s.examTerms.map(t=>t.id===id?{...t,...payload}:t)})) }
export function deleteExamTerm(id) { update(s=>({...s, examTerms: s.examTerms.filter(t=>t.id!==id), examSetups: s.examSetups.filter(e=>e.examTermId!==id), schedules: s.schedules.filter(sc=>sc.examTermId!==id), distributions: s.distributions.filter(d=>d.examTermId!==id)})) }

// Exam Halls
export function addExamHall(payload) { const item={id:uid('EH'),...payload}; update(s=>({...s, examHalls:[item,...s.examHalls]})); return item }
export function updateExamHall(id,payload){ update(s=>({...s, examHalls:s.examHalls.map(h=>h.id===id?{...h,...payload}:h)})) }
export function deleteExamHall(id){ update(s=>({...s, examHalls:s.examHalls.filter(h=>h.id!==id), distributions:s.distributions.filter(d=>d.hallId!==id), schedules:s.schedules.map(sc=>sc.hallId===id?{...sc,hallId:''}:sc)})) }

// Exam Setups
export function addExamSetup(payload){ const item={id:uid('EX'), subjects:[], ...payload}; update(s=>({...s, examSetups:[item,...s.examSetups]})); return item }
export function updateExamSetup(id,payload){ update(s=>({...s, examSetups:s.examSetups.map(e=>e.id===id?{...e,...payload}:e)})) }
export function deleteExamSetup(id){ update(s=>({...s, examSetups:s.examSetups.filter(e=>e.id!==id), distributions:s.distributions.filter(d=>d.examId!==id), schedules:s.schedules.filter(sc=>sc.examId!==id), marksEntries:s.marksEntries.filter(m=>m.examId!==id)})) }

// Distributions (one record per hall assignment for an exam/class/section/date context; stores studentIds)
export function addDistribution(payload){ const item={id:uid('DIST'), studentIds:[], ...payload}; update(s=>({...s, distributions:[item,...s.distributions]})); return item }
export function updateDistribution(id,payload){ update(s=>({...s, distributions:s.distributions.map(d=>d.id===id?{...d,...payload}:d)})) }
export function deleteDistribution(id){ update(s=>({...s, distributions:s.distributions.filter(d=>d.id!==id)})) }

// Schedules
export function addSchedule(payload){ const item={id:uid('SCH'),...payload}; update(s=>({...s, schedules:[item,...s.schedules]})); return item }
export function addSchedulesBatch(list){ const items=list.map(payload=>({id:uid('SCH'),...payload})); update(s=>({...s, schedules:[...items,...s.schedules]})); return items }
export function updateSchedule(id,payload){ update(s=>({...s, schedules:s.schedules.map(sc=>sc.id===id?{...sc,...payload}:sc)})) }
export function deleteSchedule(id){ update(s=>({...s, schedules:s.schedules.filter(sc=>sc.id!==id)})) }

// Marks (dedicated transactional endpoints with DB unique constraint)
async function parseMarkResponse(response, fallbackMessage) {
  const data = await parseJsonResponse(response, fallbackMessage)
  if (!response.ok) {
    if (response.status === 409) {
      loadExamStore({ force: true }).catch(() => {})
    }
    const err = new Error(data.message || fallbackMessage)
    err.status = response.status
    err.duplicate = Boolean(data.duplicate || response.status === 409)
    throw err
  }
  return data
}

export async function createMarksEntryRecord(payload) {
  const response = await fetch('/api/exam/marks', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    credentials: 'include',
    body: JSON.stringify(payload),
  })
  const data = await parseMarkResponse(response, 'Could not save marks entry.')
  const created = data.mark
  if (created) {
    state = {
      ...state,
      marksEntries: [...state.marksEntries.filter((m) => m.id !== created.id), created],
      syncError: '',
    }
    emit()
  }
  return created
}

export async function bulkCreateMarksEntryRecords(payload) {
  const response = await fetch('/api/exam/marks/bulk', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    credentials: 'include',
    body: JSON.stringify(payload),
  })
  const data = await parseMarkResponse(response, 'Could not save bulk marks entries.')
  const createdList = Array.isArray(data.marks) ? data.marks : []
  if (createdList.length > 0) {
    const newIds = new Set(createdList.map((m) => m.id))
    state = {
      ...state,
      marksEntries: [...state.marksEntries.filter((m) => !newIds.has(m.id)), ...createdList],
      syncError: '',
    }
    emit()
  }
  return createdList
}

export async function updateMarksEntryRecord(id, payload) {
  const response = await fetch(`/api/exam/marks/${encodeURIComponent(id)}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    credentials: 'include',
    body: JSON.stringify(payload),
  })
  const data = await parseMarkResponse(response, 'Could not update marks entry.')
  const updated = data.mark
  if (updated) {
    state = {
      ...state,
      marksEntries: state.marksEntries.map((m) => (m.id === updated.id ? updated : m)),
      syncError: '',
    }
    emit()
  }
  return updated
}

export function upsertMarksEntry(examId, subject, studentId, obtainedMarks, remarks, examDate = '') {
  return createMarksEntryRecord({ examId, examDate, subject, studentId, obtainedMarks, remarks })
}
export function bulkUpsertMarks(examId, subject, rows, examDate = '') {
  return bulkCreateMarksEntryRecords({ examId, examDate, subject, entries: rows })
}
export function deleteMarksEntry(id){ update(s=>({...s, marksEntries:s.marksEntries.filter(m=>m.id!==id)})) }

// Grade Ranges
export function addGradeRange(payload){ const item={id:uid('GR'),...payload}; update(s=>({...s, gradeRanges:[item,...s.gradeRanges]})); return item }
export function updateGradeRange(id,payload){ update(s=>({...s, gradeRanges:s.gradeRanges.map(g=>g.id===id?{...g,...payload}:g)})) }
export function deleteGradeRange(id){ update(s=>({...s, gradeRanges:s.gradeRanges.filter(g=>g.id!==id)})) }

// Report Card Publish Control (Admin / Super Admin only)
export async function publishReportCards(payload) {
  const response = await fetch('/api/exam/report-cards/publish', {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    credentials: 'include',
    body: JSON.stringify(payload || {}),
  })
  const data = await parseJsonResponse(response, 'Could not update report card visibility.')
  if (!response.ok) {
    throw new Error(data.message || 'Could not update report card visibility.')
  }
  state = {
    ...state,
    reportCardConfig: data.reportCardConfig || state.reportCardConfig,
    reportCardPublished: typeof data.reportCardPublished === 'boolean' ? data.reportCardPublished : Boolean(data.reportCardConfig?.enabled),
    examSetups: Array.isArray(data.examSetups) ? data.examSetups : state.examSetups,
    syncError: '',
  }
  emit()
  return data
}
