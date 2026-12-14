import { useSyncExternalStore } from 'react'
import {
  initialDepartments,
  initialDesignations,
  initialEmployees,
} from './employeeData'
import { parseJsonResponse } from '../lib/utils'
import { invalidateAcademicStore } from '../pages/admin/academic/academicStore'
import { invalidateHomeworkStore } from './homeworkStore'

let state = {
  branches: [],
  departments: [],
  designations: [],
  employees: [],
  loaded: false,
  error: '',
}

const listeners = new Set()
let inFlightLoad = null

function emit() {
  listeners.forEach((listener) => listener())
}

function update(nextState) {
  state = nextState
  emit()
}

function nextId(prefix) {
  const random = Math.random().toString(36).slice(2, 7)
  return `${prefix}-${Date.now()}-${random}`
}

export function useEmployeeStore() {
  return useSyncExternalStore(
    (listener) => {
      listeners.add(listener)
      return () => listeners.delete(listener)
    },
    () => state,
  )
}

export async function loadEmployeeStore({ force = false } = {}) {
  if (state.loaded && !force) return state
  if (inFlightLoad && !force) return inFlightLoad

  inFlightLoad = (async () => {
    try {
      const response = await fetch('/api/employees/bootstrap', { credentials: 'include' })
      const data = await parseJsonResponse(response, 'Failed to load employee records from database.')
      if (!response.ok) {
        throw new Error(data.message || 'Failed to load employee records from database.')
      }
      update({
        branches: Array.isArray(data.branches) ? data.branches : state.branches,
        departments: Array.isArray(data.departments) ? data.departments : [],
        designations: Array.isArray(data.designations) ? data.designations : [],
        employees: Array.isArray(data.employees) ? data.employees : [],
        loaded: true,
        error: '',
      })
      return state
    } catch (err) {
      update({
        ...state,
        error: err?.message || 'Unable to connect to employee backend.',
      })
      throw err
    } finally {
      inFlightLoad = null
    }
  })()

  return inFlightLoad
}

export const employeeStoreActions = {
  async addDepartment(department) {
    const payload = { ...department, id: nextId('dept') }
    const response = await fetch('/api/employee-departments', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include',
      body: JSON.stringify(payload),
    })
    const data = await parseJsonResponse(response, 'Could not add department.')
    if (!response.ok) throw new Error(data.message || 'Could not add department.')
    const created = data.department
    update({
      ...state,
      departments: [...state.departments, created],
      error: '',
    })
    return created
  },

  async updateDepartment(id, patch) {
    const existing = state.departments.find((department) => department.id === id)
    if (!existing) throw new Error('Department not found.')
    const payload = { ...existing, ...patch, id }
    const response = await fetch(`/api/employee-departments/${encodeURIComponent(id)}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include',
      body: JSON.stringify(payload),
    })
    const data = await parseJsonResponse(response, 'Could not update department.')
    if (!response.ok) throw new Error(data.message || 'Could not update department.')
    const updated = data.department
    update({
      ...state,
      departments: state.departments.map((department) =>
        department.id === id ? updated : department,
      ),
      error: '',
    })
    return updated
  },

  async deleteDepartment(id) {
    const response = await fetch(`/api/employee-departments/${encodeURIComponent(id)}`, {
      method: 'DELETE',
      credentials: 'include',
    })
    if (!response.ok) {
      const data = await parseJsonResponse(response, 'Could not delete department.')
      throw new Error(data.message || 'Could not delete department.')
    }
    update({
      ...state,
      departments: state.departments.filter((department) => department.id !== id),
      error: '',
    })
  },

  async addDesignation(designation) {
    const payload = { ...designation, id: nextId('desig') }
    const response = await fetch('/api/employee-designations', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include',
      body: JSON.stringify(payload),
    })
    const data = await parseJsonResponse(response, 'Could not add designation.')
    if (!response.ok) throw new Error(data.message || 'Could not add designation.')
    const created = data.designation
    update({
      ...state,
      designations: [...state.designations, created],
      error: '',
    })
    return created
  },

  async updateDesignation(id, patch) {
    const existing = state.designations.find((designation) => designation.id === id)
    if (!existing) throw new Error('Designation not found.')
    const payload = { ...existing, ...patch, id }
    const response = await fetch(`/api/employee-designations/${encodeURIComponent(id)}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include',
      body: JSON.stringify(payload),
    })
    const data = await parseJsonResponse(response, 'Could not update designation.')
    if (!response.ok) throw new Error(data.message || 'Could not update designation.')
    const updated = data.designation
    update({
      ...state,
      designations: state.designations.map((designation) =>
        designation.id === id ? updated : designation,
      ),
      error: '',
    })
    invalidateAcademicStore()
    invalidateHomeworkStore()
    return updated
  },

  async deleteDesignation(id) {
    const response = await fetch(`/api/employee-designations/${encodeURIComponent(id)}`, {
      method: 'DELETE',
      credentials: 'include',
    })
    if (!response.ok) {
      const data = await parseJsonResponse(response, 'Could not delete designation.')
      throw new Error(data.message || 'Could not delete designation.')
    }
    update({
      ...state,
      designations: state.designations.filter((designation) => designation.id !== id),
      error: '',
    })
  },

  async addEmployee(employee) {
    const nextNumber =
      state.employees.reduce((max, item) => {
        const numeric = Number.parseInt(String(item.employeeId || '').replace(/\D+/g, ''), 10)
        return Number.isNaN(numeric) ? max : Math.max(max, numeric)
      }, 0) + 1
    const employeeId = `EMP-${String(nextNumber).padStart(3, '0')}`
    const payload = { ...employee, id: nextId('emp'), employeeId }
    const response = await fetch('/api/employees', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include',
      body: JSON.stringify(payload),
    })
    const data = await parseJsonResponse(response, 'Could not add employee.')
    if (!response.ok) throw new Error(data.message || 'Could not add employee.')
    const created = data.employee
    update({
      ...state,
      employees: [created, ...state.employees],
      error: '',
    })
    invalidateAcademicStore()
    invalidateHomeworkStore()
    return created
  },

  async updateEmployee(id, patch) {
    const existing = state.employees.find((employee) => employee.id === id)
    if (!existing) throw new Error('Employee not found.')
    const payload = { ...existing, ...patch, id }
    const response = await fetch(`/api/employees/${encodeURIComponent(id)}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include',
      body: JSON.stringify(payload),
    })
    const data = await parseJsonResponse(response, 'Could not update employee.')
    if (!response.ok) throw new Error(data.message || 'Could not update employee.')
    const updated = data.employee
    update({
      ...state,
      employees: state.employees.map((employee) => (employee.id === id ? updated : employee)),
      error: '',
    })
    invalidateAcademicStore()
    invalidateHomeworkStore()
    return updated
  },

  async deleteEmployee(id) {
    const response = await fetch(`/api/employees/${encodeURIComponent(id)}`, {
      method: 'DELETE',
      credentials: 'include',
    })
    if (!response.ok) {
      const data = await parseJsonResponse(response, 'Could not delete employee.')
      throw new Error(data.message || 'Could not delete employee.')
    }
    update({
      ...state,
      employees: state.employees.filter((employee) => employee.id !== id),
      error: '',
    })
    invalidateAcademicStore()
    invalidateHomeworkStore()
  },

  async setAccountStatus(ids, accountStatus) {
    const response = await fetch('/api/employees/account-status', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include',
      body: JSON.stringify({ ids, accountStatus }),
    })
    const data = await parseJsonResponse(response, 'Could not update employee login access.')
    if (!response.ok) throw new Error(data.message || 'Could not update employee login access.')
    const idSet = new Set(data.updatedIds || ids)
    update({
      ...state,
      employees: state.employees.map((employee) =>
        idSet.has(employee.id) ? { ...employee, accountStatus: data.accountStatus || accountStatus } : employee,
      ),
      error: '',
    })
    invalidateAcademicStore()
    invalidateHomeworkStore()
  },
}
