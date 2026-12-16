import { useEffect, useSyncExternalStore } from 'react'
import {
  initialActivities,
  defaultCategories,
  defaultStatuses,
  defaultSettings,
  daStudents,
  daBranches,
  daClasses,
  daSections,
  daEmployees,
} from './dailyActivitiesData'
import { parseJsonResponse } from '../lib/utils'

const LS_KEY = 'jh_daily_activities_v1'
function deepClone(obj) { return JSON.parse(JSON.stringify(obj)) }

let state = {
  activities: [],
  categories: deepClone(defaultCategories),
  statuses: deepClone(defaultStatuses),
  settings: deepClone(defaultSettings),
  branches: [...daBranches],
  classes: [...daClasses],
  sections: [...daSections],
  students: [],
  employees: [],
  loaded: false,
  syncError: '',
}

const listeners = new Set()
let seq = 1000
let inFlightLoad = null
let saveQueue = Promise.resolve()

function emit() { listeners.forEach((l) => l()) }

function enqueuePersist(nextState) {
  const payload = {
    activities: nextState.activities,
    categories: nextState.categories,
    statuses: nextState.statuses,
    settings: nextState.settings,
  }
  saveQueue = saveQueue
    .then(async () => {
      const response = await fetch('/api/daily-activities/state', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify(payload),
      })
      const data = await parseJsonResponse(response, 'Could not save Daily Activities changes to MySQL.')
      if (!response.ok) {
        throw new Error(data.message || 'Could not save Daily Activities changes to MySQL.')
      }
      if (state.syncError) {
        state = { ...state, syncError: '' }
        emit()
      }
    })
    .catch((error) => {
      state = {
        ...state,
        syncError: error?.message || 'Unable to save Daily Activities changes to MySQL.',
      }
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

export function clearDailyActivitiesSyncError() {
  if (!state.syncError) return
  state = { ...state, syncError: '' }
  emit()
}

export async function loadDailyActivitiesStore({ force = false } = {}) {
  if (state.loaded && !force) return state
  if (inFlightLoad && !force) return inFlightLoad

  inFlightLoad = (async () => {
    try {
      const response = await fetch('/api/daily-activities/bootstrap', { credentials: 'include' })
      const data = await parseJsonResponse(response, 'Failed to load Daily Activities data from MySQL.')
      if (!response.ok) {
        throw new Error(data.message || 'Failed to load Daily Activities data from MySQL.')
      }
      state = {
        ...state,
        activities: Array.isArray(data.activities) ? data.activities : state.activities,
        categories: Array.isArray(data.categories) ? data.categories : state.categories,
        statuses: Array.isArray(data.statuses) ? data.statuses : state.statuses,
        settings: data.settings && typeof data.settings === 'object' ? data.settings : state.settings,
        branches: Array.isArray(data.branches) ? data.branches : state.branches,
        classes: Array.isArray(data.classes) ? data.classes : state.classes,
        sections: Array.isArray(data.sections) ? data.sections : state.sections,
        students: Array.isArray(data.students) ? data.students : state.students,
        employees: Array.isArray(data.employees) ? data.employees : state.employees,
        loaded: true,
        syncError: '',
      }
      emit()
      return state
    } catch (error) {
      state = {
        ...state,
        syncError: error?.message || 'Unable to load Daily Activities data from backend.',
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

export function subscribeDA(listener) { listeners.add(listener); return () => listeners.delete(listener) }
export function getDASnapshot() { return state }
export function useDailyActivitiesStore() {
  const snapshot = useSyncExternalStore(subscribeDA, getDASnapshot, getDASnapshot)
  useEffect(() => {
    loadDailyActivitiesStore().catch(() => {})
  }, [])
  return snapshot
}

export const getCategory = (id) => state.categories.find((c) => c.id === id)
export const getStatusDef = (name) => state.statuses.find((s) => s.name === name)
export const getActiveCategories = () => state.categories.filter((c) => c.status === 'Active')
export const getActiveStatuses = () => state.statuses.filter((s) => s.active)

export function resolveParticipantIds({ participantType, classes = [], sections = [], branchId, participantIds = [] }) {
  if (participantType === 'Individual Students') return [...(participantIds || [])]
  let pool = (state.students || daStudents).filter((s) => s.status !== 'Deactivated')
  if (branchId) pool = pool.filter((s) => String(s.branchId) === String(branchId))
  if ((participantType === 'Selected Classes' || participantType === 'Selected Sections' || participantType === 'All Students') && classes?.length) {
    pool = pool.filter((s) => classes.includes(s.class || s.className))
  }
  if ((participantType === 'Selected Sections' || participantType === 'All Students') && sections?.length) {
    pool = pool.filter((s) => sections.includes(s.section))
  }
  return [...new Set(pool.map((s) => s.id))]
}

export function getParticipantCount(activity) { return resolveParticipantIds(activity).length }

export function getParticipantsForActivity(activity) {
  const ids = new Set(resolveParticipantIds(activity))
  return (state.students || daStudents).filter((s) => ids.has(s.id))
}

export function addActivity(payload) {
  const item = { id: uid('ACT'), ...payload }
  update((s) => ({ ...s, activities: [item, ...s.activities] }))
  return item
}
export function updateActivity(id, payload) {
  update((s) => ({ ...s, activities: s.activities.map((a) => (a.id === id ? { ...a, ...payload } : a)) }))
}
export function deleteActivity(id) {
  update((s) => ({ ...s, activities: s.activities.filter((a) => a.id !== id) }))
}

export function addCategory(payload) {
  const item = { id: uid('CAT'), status: 'Active', ...payload }
  update((s) => ({ ...s, categories: [...s.categories, item] }))
  return item
}
export function updateCategory(id, payload) {
  update((s) => ({ ...s, categories: s.categories.map((c) => (c.id === id ? { ...c, ...payload } : c)) }))
}
export function deleteCategory(id) {
  const used = state.activities.some((a) => a.categoryId === id)
  if (used) return { ok: false, reason: 'Category is used by existing activities.' }
  update((s) => ({ ...s, categories: s.categories.filter((c) => c.id !== id) }))
  return { ok: true }
}

export function addStatus(payload) {
  const item = { id: uid('ST'), active: true, system: false, color: 'slate', ...payload }
  update((s) => ({ ...s, statuses: [...s.statuses, item] }))
  return item
}
export function updateStatusDef(id, payload) {
  update((s) => ({ ...s, statuses: s.statuses.map((st) => (st.id === id ? { ...st, ...payload } : st)) }))
}
export function deleteStatusDef(id) {
  const st = state.statuses.find((s) => s.id === id)
  if (!st) return { ok: false, reason: 'Status not found.' }
  if (st.system) return { ok: false, reason: 'Default system status cannot be deleted.' }
  const used = state.activities.some((a) => a.status === st.name)
  if (used) return { ok: false, reason: 'Status is in use by activities.' }
  update((s) => ({ ...s, statuses: s.statuses.filter((x) => x.id !== id) }))
  return { ok: true }
}

export function saveSettings(partial) {
  update((s) => {
    const merged = { ...s.settings }
    Object.keys(partial).forEach((k) => { merged[k] = { ...merged[k], ...partial[k] } })
    return { ...s, settings: merged }
  })
}
export function resetSettings() { update((s) => ({ ...s, settings: deepClone(defaultSettings) })) }
export function resetAllToDefaults() {
  update((s) => ({
    ...s,
    activities: deepClone(initialActivities),
    categories: deepClone(defaultCategories),
    statuses: deepClone(defaultStatuses),
    settings: deepClone(defaultSettings),
  }))
}

export async function fetchDailyActivitiesReport(params = {}) {
  const sp = new URLSearchParams()
  Object.entries(params).forEach(([k, v]) => {
    if (v !== undefined && v !== null && v !== '') sp.set(k, String(v))
  })
  const qs = sp.toString()
  const response = await fetch(`/api/daily-activities/report${qs ? `?${qs}` : ''}`, {
    credentials: 'include',
  })
  const data = await parseJsonResponse(response, 'Unable to load Daily Activities Report.')
  if (!response.ok) {
    throw new Error(data?.message || 'Unable to load Daily Activities Report.')
  }
  return data
}

export async function fetchDailyActivitiesMonthlyReport(params = {}) {
  const sp = new URLSearchParams()
  Object.entries(params).forEach(([k, v]) => {
    if (v !== undefined && v !== null && v !== '') sp.set(k, String(v))
  })
  const qs = sp.toString()
  const response = await fetch(`/api/daily-activities/monthly-report${qs ? `?${qs}` : ''}`, {
    credentials: 'include',
  })
  const data = await parseJsonResponse(response, 'Unable to load Monthly Activity Report.')
  if (!response.ok) {
    throw new Error(data?.message || 'Unable to load Monthly Activity Report.')
  }
  return data
}

export { LS_KEY as DA_LS_KEY }
