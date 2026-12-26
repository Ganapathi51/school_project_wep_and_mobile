import { useEffect, useState } from 'react'
import { parseJsonResponse } from '../lib/utils'

async function apiJson(url, options = {}) {
  const res = await fetch(url, {
    credentials: 'same-origin',
    headers: { 'Content-Type': 'application/json', ...(options.headers || {}) },
    ...options,
  })
  return parseJsonResponse(res)
}

const storeState = {
  loaded: false,
  loading: false,
  templates: [],
  issuedCertificates: [],
  certificateTypes: [
    'Bonafide Certificate',
    'Transfer Certificate (TC)',
    'Character & Conduct Certificate',
    'Merit / Achievement Certificate',
    'Experience Certificate',
    'Custom Certificate',
  ],
  placeholders: [],
  branches: [],
  students: [],
  employees: [],
}

const listeners = new Set()

function notify() {
  const snap = {
    loaded: storeState.loaded,
    loading: storeState.loading,
    templates: storeState.templates,
    issuedCertificates: storeState.issuedCertificates,
    certificateTypes: storeState.certificateTypes,
    placeholders: storeState.placeholders,
    branches: storeState.branches,
    students: storeState.students,
    employees: storeState.employees,
  }
  listeners.forEach((fn) => fn(snap))
}

let inFlight = null

export async function loadCertificatesBootstrap(branch = 'all', force = false) {
  if (inFlight && !force) return inFlight
  storeState.loading = true
  notify()
  inFlight = apiJson(`/api/certificate-templates/bootstrap?branch=${encodeURIComponent(branch)}`)
    .then((data) => {
      storeState.templates = Array.isArray(data.templates) ? data.templates : []
      storeState.issuedCertificates = Array.isArray(data.issuedCertificates) ? data.issuedCertificates : []
      if (Array.isArray(data.certificateTypes) && data.certificateTypes.length > 0) {
        storeState.certificateTypes = data.certificateTypes
      }
      if (Array.isArray(data.placeholders)) {
        storeState.placeholders = data.placeholders
      }
      storeState.branches = Array.isArray(data.branches) ? data.branches : []
      storeState.students = Array.isArray(data.students) ? data.students : []
      storeState.employees = Array.isArray(data.employees) ? data.employees : []
      storeState.loaded = true
      storeState.loading = false
      notify()
      return data
    })
    .catch((err) => {
      storeState.loading = false
      notify()
      throw err
    })
    .finally(() => {
      inFlight = null
    })
  return inFlight
}

export function useCertificatesStore(branch = 'all') {
  const [snap, setSnap] = useState(() => ({
    loaded: storeState.loaded,
    loading: storeState.loading,
    templates: storeState.templates,
    issuedCertificates: storeState.issuedCertificates,
    certificateTypes: storeState.certificateTypes,
    placeholders: storeState.placeholders,
    branches: storeState.branches,
    students: storeState.students,
    employees: storeState.employees,
  }))

  useEffect(() => {
    const listener = (next) => setSnap(next)
    listeners.add(listener)
    loadCertificatesBootstrap(branch, true).catch(() => {})
    return () => listeners.delete(listener)
  }, [branch])

  return snap
}

export const certificateActions = {
  async createTemplate(payload) {
    const res = await apiJson('/api/certificate-templates', {
      method: 'POST',
      body: JSON.stringify(payload),
    })
    if (res?.template) {
      storeState.templates = [res.template, ...storeState.templates]
      notify()
    }
    return res?.template
  },

  async updateTemplate(id, payload) {
    const res = await apiJson(`/api/certificate-templates/${encodeURIComponent(id)}`, {
      method: 'PUT',
      body: JSON.stringify(payload),
    })
    if (res?.template) {
      storeState.templates = storeState.templates.map((t) => (t.id === id ? res.template : t))
      notify()
    }
    return res?.template
  },

  async duplicateTemplate(tpl) {
    const copy = {
      ...tpl,
      id: undefined,
      name: `${tpl.name} (Copy)`,
    }
    return this.createTemplate(copy)
  },

  async deleteTemplate(id) {
    await apiJson(`/api/certificate-templates/${encodeURIComponent(id)}`, {
      method: 'DELETE',
    })
    storeState.templates = storeState.templates.filter((t) => t.id !== id)
    notify()
  },

  async issueBatch(payload) {
    const res = await apiJson('/api/issued-certificates/batch', {
      method: 'POST',
      body: JSON.stringify(payload),
    })
    const created = Array.isArray(res?.issuedCertificates) ? res.issuedCertificates : []
    if (created.length > 0) {
      storeState.issuedCertificates = [...created, ...storeState.issuedCertificates]
      notify()
    }
    return created
  },

  async updateIssuedStatus(id, status) {
    const res = await apiJson(`/api/issued-certificates/${encodeURIComponent(id)}/status`, {
      method: 'PUT',
      body: JSON.stringify({ status }),
    })
    storeState.issuedCertificates = storeState.issuedCertificates.map((c) =>
      c.id === id ? { ...c, status: res?.status || status } : c,
    )
    notify()
    return res
  },

  async deleteIssued(id) {
    await apiJson(`/api/issued-certificates/${encodeURIComponent(id)}`, {
      method: 'DELETE',
    })
    storeState.issuedCertificates = storeState.issuedCertificates.filter((c) => c.id !== id)
    notify()
  },
}
