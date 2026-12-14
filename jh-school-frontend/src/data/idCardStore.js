import { useSyncExternalStore } from 'react'
import { initialIdCardTemplates } from './idCardData'
import { parseJsonResponse } from '../lib/utils'

let state = {
  templates: [],
  loaded: false,
  error: '',
}

const listeners = new Set()
let inFlightLoad = null

const subscribe = (listener) => {
  listeners.add(listener)
  return () => listeners.delete(listener)
}

const getSnapshot = () => state

const update = (nextState) => {
  state = nextState
  listeners.forEach((listener) => listener())
}

export function useIdCardStore() {
  return useSyncExternalStore(subscribe, getSnapshot, getSnapshot)
}

const nextId = (prefix) => {
  const random = Math.random().toString(36).slice(2, 7)
  return `${prefix}-${Date.now()}-${random}`
}

export async function loadIdCardStore({ force = false } = {}) {
  if (state.loaded && !force) return state
  if (inFlightLoad && !force) return inFlightLoad

  inFlightLoad = (async () => {
    try {
      const response = await fetch('/api/id-card-templates', { credentials: 'include' })
      const data = await parseJsonResponse(response, 'Failed to load ID card templates from MySQL.')
      if (!response.ok) {
        throw new Error(data.message || 'Failed to load ID card templates from MySQL.')
      }
      update({
        templates: Array.isArray(data.templates) ? data.templates : [],
        loaded: true,
        error: '',
      })
      return state
    } catch (error) {
      update({
        ...state,
        error: error?.message || 'Unable to connect to Card Management backend.',
      })
      throw error
    } finally {
      inFlightLoad = null
    }
  })()

  return inFlightLoad
}

export const idCardTemplateActions = {
  async addTemplate(template) {
    const payload = {
      ...template,
      id: nextId('tpl'),
      createdAt: new Date().toISOString(),
    }
    const response = await fetch('/api/id-card-templates', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include',
      body: JSON.stringify(payload),
    })
    const data = await parseJsonResponse(response, 'Could not create ID card template.')
    if (!response.ok) throw new Error(data.message || 'Could not create ID card template.')
    const created = data.template
    update({ ...state, templates: [created, ...state.templates], error: '' })
    return created
  },

  async updateTemplate(id, template) {
    const existing = state.templates.find((item) => item.id === id)
    if (!existing) throw new Error('Template not found.')
    const payload = { ...existing, ...template, id }
    const response = await fetch(`/api/id-card-templates/${encodeURIComponent(id)}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include',
      body: JSON.stringify(payload),
    })
    const data = await parseJsonResponse(response, 'Could not update ID card template.')
    if (!response.ok) throw new Error(data.message || 'Could not update ID card template.')
    const updated = data.template
    update({
      ...state,
      templates: state.templates.map((item) => (item.id === id ? updated : item)),
      error: '',
    })
    return updated
  },

  async duplicateTemplate(template) {
    const { id: _id, createdAt: _createdAt, ...rest } = template
    return this.addTemplate({
      ...rest,
      name: `${template.name} (Copy)`,
    })
  },

  async deleteTemplate(id) {
    const response = await fetch(`/api/id-card-templates/${encodeURIComponent(id)}`, {
      method: 'DELETE',
      credentials: 'include',
    })
    if (!response.ok) {
      const data = await parseJsonResponse(response, 'Could not delete ID card template.')
      throw new Error(data.message || 'Could not delete ID card template.')
    }
    update({
      ...state,
      templates: state.templates.filter((item) => item.id !== id),
      error: '',
    })
  },
}

export const issuedIdCardApi = {
  async list(userType) {
    const qs = userType ? `?userType=${encodeURIComponent(userType)}` : ''
    const response = await fetch(`/api/issued-id-cards${qs}`, { credentials: 'include' })
    const data = await parseJsonResponse(response, 'Failed to load issued ID cards.')
    if (!response.ok) throw new Error(data.message || 'Failed to load issued ID cards.')
    return Array.isArray(data.cards) ? data.cards : []
  },

  async issueBatch(payload) {
    const response = await fetch('/api/issued-id-cards/batch', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include',
      body: JSON.stringify(payload),
    })
    const data = await parseJsonResponse(response, 'Could not record issued ID cards.')
    if (!response.ok) throw new Error(data.message || 'Could not record issued ID cards.')
    return Array.isArray(data.cards) ? data.cards : []
  },

  async setStatus(id, status) {
    const response = await fetch(`/api/issued-id-cards/${encodeURIComponent(id)}/status`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include',
      body: JSON.stringify({ status }),
    })
    const data = await parseJsonResponse(response, 'Could not update card status.')
    if (!response.ok) throw new Error(data.message || 'Could not update card status.')
    return data
  },

  async remove(id) {
    const response = await fetch(`/api/issued-id-cards/${encodeURIComponent(id)}`, {
      method: 'DELETE',
      credentials: 'include',
    })
    if (!response.ok) {
      const data = await parseJsonResponse(response, 'Could not remove issued card record.')
      throw new Error(data.message || 'Could not remove issued card record.')
    }
  },
}
