import { useSyncExternalStore } from 'react'
import { parseJsonResponse } from '../lib/utils'
import {
  admissionFieldSeed,
  customFieldSeed,
  defaultGlobalSettings,
  defaultRoles,
  defaultSchoolSettings,
  defaultSessions,
  extractAllowedModulesFromMatrix,
  moduleCatalog,
  systemFieldSeed,
} from './settingsData'

function buildInitialState() {
  return {
    globalSettings: { ...defaultGlobalSettings },
    schoolSettings: { ...defaultSchoolSettings },
    roles: defaultRoles.map((role) => ({ ...role, permissions: { ...role.permissions } })),
    sessions: defaultSessions.map((s) => ({ ...s })),
    modules: moduleCatalog.map((m) => ({ ...m })),
    systemFields: systemFieldSeed.map((f) => ({ ...f })),
    admissionFields: admissionFieldSeed.map((f) => ({ ...f })),
    customFields: customFieldSeed.map((f) => ({ ...f, options: [...(f.options || [])] })),
    loading: false,
    hydrated: false,
    syncError: '',
  }
}

let state = buildInitialState()
const listeners = new Set()
let hydratePromise = null
let writeQueue = Promise.resolve()

function emit() {
  listeners.forEach((listener) => listener())
}

function uid(prefix) {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`
}

export async function bootstrapSettings(force = false) {
  if (hydratePromise && !force) return hydratePromise
  state = { ...state, loading: true, syncError: '' }
  emit()
  hydratePromise = fetch('/api/settings/bootstrap', { credentials: 'same-origin' })
    .then(async (response) => {
      if (response.status === 401 || response.status === 403) {
        if (response.status === 401) hydratePromise = null
        return null
      }
      const data = await parseJsonResponse(response, 'Unable to load settings.')
      if (!response.ok) throw new Error(data.message || 'Unable to load settings.')
      return data
    })
    .then((data) => {
      if (!data) {
        state = { ...state, loading: false, syncError: '' }
        emit()
        return
      }
      const cols = data.collections || {}
      state = {
        ...state,
        globalSettings: cols.globalSettings && typeof cols.globalSettings === 'object'
          ? { ...defaultGlobalSettings, ...cols.globalSettings }
          : state.globalSettings,
        schoolSettings: cols.schoolSettings && typeof cols.schoolSettings === 'object'
          ? { ...defaultSchoolSettings, ...cols.schoolSettings }
          : state.schoolSettings,
        roles: Array.isArray(cols.roles) ? cols.roles : state.roles,
        sessions: Array.isArray(cols.sessions) ? cols.sessions : state.sessions,
        modules: Array.isArray(cols.modules) ? cols.modules : state.modules,
        systemFields: Array.isArray(cols.systemFields) ? cols.systemFields : state.systemFields,
        admissionFields: Array.isArray(cols.admissionFields) ? cols.admissionFields : state.admissionFields,
        customFields: Array.isArray(cols.customFields) ? cols.customFields : state.customFields,
        loading: false,
        hydrated: true,
        syncError: '',
      }
      emit()
    })
    .catch((error) => {
      state = { ...state, loading: false, syncError: error.message || 'Unable to sync settings.' }
      emit()
    })
  return hydratePromise
}

function persistSettings(snapshot) {
  const payload = {
    globalSettings: snapshot.globalSettings,
    schoolSettings: snapshot.schoolSettings,
    roles: snapshot.roles,
    sessions: snapshot.sessions,
    modules: snapshot.modules,
    systemFields: snapshot.systemFields,
    admissionFields: snapshot.admissionFields,
    customFields: snapshot.customFields,
  }
  writeQueue = writeQueue.then(async () => {
    const response = await fetch('/api/settings/collections', {
      method: 'PUT',
      credentials: 'same-origin',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ collections: payload }),
    })
    const data = await parseJsonResponse(response, 'Unable to save settings.')
    if (!response.ok) throw new Error(data.message || 'Unable to save settings.')
    if (state.syncError) {
      state = { ...state, syncError: '' }
      emit()
    }
  }).catch((error) => {
    state = { ...state, syncError: error.message || 'Unable to save settings.' }
    emit()
  })
}

function setState(updater) {
  state = typeof updater === 'function' ? updater(state) : { ...state, ...updater }
  emit()
  persistSettings(state)
}

function subscribe(listener) {
  listeners.add(listener)
  if (!state.hydrated && !hydratePromise) {
    bootstrapSettings()
  }
  return () => listeners.delete(listener)
}

export function useSettingsStore() {
  return useSyncExternalStore(subscribe, () => state, () => state)
}

export function clearSettingsSyncError() {
  if (!state.syncError) return
  state = { ...state, syncError: '' }
  emit()
}

export const getSettingsState = () => state

export function saveGlobalSettings(values) {
  setState((s) => ({ ...s, globalSettings: { ...s.globalSettings, ...values } }))
}

export function resetGlobalSettings() {
  setState((s) => ({ ...s, globalSettings: { ...defaultGlobalSettings } }))
}

export function saveSchoolSettings(values) {
  setState((s) => ({ ...s, schoolSettings: { ...s.schoolSettings, ...values } }))
}

export function resetSchoolSettings() {
  setState((s) => ({ ...s, schoolSettings: { ...defaultSchoolSettings } }))
}

export function addRole(values) {
  let created = null
  setState((s) => {
    created = {
      id: uid('role-custom'),
      name: values.name,
      description: values.description || '',
      users: 0,
      permissions: values.permissions || {},
    }
    return {
      ...s,
      roles: [...s.roles, created],
    }
  })
  return created
}

export function updateRole(id, values) {
  setState((s) => ({
    ...s,
    roles: s.roles.map((role) => (role.id === id ? { ...role, ...values } : role)),
  }))
}

export function saveRolePermissions(roleId, permissions) {
  const cloned = JSON.parse(JSON.stringify(permissions))
  setState((s) => ({
    ...s,
    roles: s.roles.map((role) => {
      if (role.id !== roleId) return role
      if (role.portalRole === 'super_admin' || role.id === 'role-super-admin') {
        return { ...role, permissions: cloned, allowedModules: null }
      }
      return {
        ...role,
        permissions: cloned,
        allowedModules: extractAllowedModulesFromMatrix(cloned),
      }
    }),
  }))
}

export function addSession(values) {
  let created = null
  setState((s) => {
    const makeCurrent = Boolean(values.isCurrent)
    created = {
      id: uid('ses'),
      name: values.name,
      code: values.code,
      startDate: values.startDate,
      endDate: values.endDate,
      description: values.description || '',
      status: values.status || 'Inactive',
      isCurrent: makeCurrent,
    }
    const sessions = makeCurrent
      ? s.sessions.map((item) => ({ ...item, isCurrent: false }))
      : s.sessions
    return {
      ...s,
      sessions: [...sessions, created],
      schoolSettings: makeCurrent
        ? { ...s.schoolSettings, currentSession: created.id }
        : s.schoolSettings,
    }
  })
  return created
}

export function updateSession(id, values) {
  setState((s) => {
    const makeCurrent = Boolean(values.isCurrent)
    const sessions = s.sessions.map((item) => {
      if (item.id === id) {
        return { ...item, ...values, isCurrent: makeCurrent }
      }
      return makeCurrent ? { ...item, isCurrent: false } : item
    })
    return {
      ...s,
      sessions,
      schoolSettings: makeCurrent
        ? { ...s.schoolSettings, currentSession: id }
        : s.schoolSettings,
    }
  })
}

export function deleteSession(id) {
  setState((s) => {
    const removed = s.sessions.find((item) => item.id === id)
    const sessions = s.sessions.filter((item) => item.id !== id)
    if (removed?.isCurrent && sessions.length) {
      sessions[0] = { ...sessions[0], isCurrent: true }
    }
    const current = sessions.find((item) => item.isCurrent)
    return {
      ...s,
      sessions,
      schoolSettings: {
        ...s.schoolSettings,
        currentSession: current ? current.id : '',
      },
    }
  })
}

export function setCurrentSession(id) {
  setState((s) => {
    const target = s.sessions.find((item) => item.id === id)
    return {
      ...s,
      sessions: s.sessions.map((item) => ({ ...item, isCurrent: item.id === id })),
      schoolSettings: {
        ...s.schoolSettings,
        currentSession: target ? target.id : s.schoolSettings.currentSession,
      },
    }
  })
}

export function toggleSessionStatus(id) {
  setState((s) => ({
    ...s,
    sessions: s.sessions.map((item) => {
      if (item.id !== id) return item
      const status = item.status === 'Active' ? 'Inactive' : 'Active'
      return { ...item, status, isCurrent: status === 'Active' ? item.isCurrent : false }
    }),
  }))
}

export function setCurrentSessionId(sessionId) {
  setState((s) => ({
    ...s,
    schoolSettings: { ...s.schoolSettings, currentSession: sessionId },
    sessions: sessionId
      ? s.sessions.map((item) => ({ ...item, isCurrent: item.id === sessionId }))
      : s.sessions.map((item) => ({ ...item, isCurrent: false })),
  }))
}

export function toggleModule(id) {
  setState((s) => ({
    ...s,
    modules: s.modules.map((mod) => (mod.id === id ? { ...mod, enabled: !mod.enabled } : mod)),
  }))
}

export function saveSystemFields(fields) {
  setState((s) => ({ ...s, systemFields: fields.map((f) => ({ ...f })) }))
}

export function saveAdmissionFields(fields) {
  setState((s) => ({ ...s, admissionFields: fields.map((f) => ({ ...f })) }))
}

export function addCustomField(values) {
  let created = null
  setState((s) => {
    created = { ...values, id: uid('cf') }
    return {
      ...s,
      customFields: [...s.customFields, created],
    }
  })
  return created
}

export function updateCustomField(id, values) {
  setState((s) => ({
    ...s,
    customFields: s.customFields.map((f) => (f.id === id ? { ...f, ...values } : f)),
  }))
}

export function deleteCustomField(id) {
  setState((s) => ({ ...s, customFields: s.customFields.filter((f) => f.id !== id) }))
}

export function toggleCustomFieldStatus(id) {
  setState((s) => ({
    ...s,
    customFields: s.customFields.map((f) =>
      f.id === id ? { ...f, status: f.status === 'Active' ? 'Inactive' : 'Active' } : f,
    ),
  }))
}
