import { useEffect, useMemo, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  AlertCircle,
  Award,
  CheckCircle2,
  Pencil,
  Plus,
  Search,
  Trash2,
  X,
} from 'lucide-react'
import { employeeStoreActions, loadEmployeeStore, useEmployeeStore } from '../../data/employeeStore'
import { getStatusStyle } from '../../lib/employeeUtils'

const emptyForm = {
  name: '',
  code: '',
  departmentId: '',
  description: '',
  status: 'Active',
}

export function AdminEmployeeDesignations() {
  const { departments, designations, employees } = useEmployeeStore()

  const [form, setForm] = useState(emptyForm)
  const [errors, setErrors] = useState({})
  const [editingId, setEditingId] = useState(null)
  const [searchTerm, setSearchTerm] = useState('')
  const [departmentFilter, setDepartmentFilter] = useState('All')
  const [deletingDesignation, setDeletingDesignation] = useState(null)
  const [feedback, setFeedback] = useState(null)
  const [loading, setLoading] = useState(true)

  const formRef = useRef(null)

  useEffect(() => {
    let active = true
    loadEmployeeStore()
      .catch((error) => {
        if (active) {
          setFeedback({
            type: 'error',
            message: error.message || 'Unable to load designations from MySQL.',
          })
        }
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => {
      active = false
    }
  }, [])

  useEffect(() => {
    if (!feedback) return
    const timer = setTimeout(() => setFeedback(null), 4500)
    return () => clearTimeout(timer)
  }, [feedback])

  const departmentName = (id) =>
    departments.find((department) => department.id === id)?.name || '—'

  const filteredDesignations = useMemo(() => {
    const query = searchTerm.trim().toLowerCase()
    return designations.filter((designation) => {
      const matchesSearch =
        !query ||
        designation.name.toLowerCase().includes(query) ||
        designation.code.toLowerCase().includes(query) ||
        (designation.description || '').toLowerCase().includes(query)
      const matchesDepartment =
        departmentFilter === 'All' || designation.departmentId === departmentFilter
      return matchesSearch && matchesDepartment
    })
  }, [designations, searchTerm, departmentFilter])

  const linkedEmployees = (id) =>
    employees.filter((employee) => employee.designationId === id).length

  const startEdit = (designation) => {
    setEditingId(designation.id)
    setErrors({})
    setForm({
      name: designation.name,
      code: designation.code,
      departmentId: designation.departmentId,
      description: designation.description || '',
      status: designation.status,
    })
    formRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }

  const cancelEdit = () => {
    setEditingId(null)
    setErrors({})
    setForm(emptyForm)
  }

  const submitForm = async (event) => {
    event.preventDefault()
    const nextErrors = {}
    const name = form.name.trim()
    const code = form.code.trim().toUpperCase()

    if (!name) nextErrors.name = 'Designation name is required.'
    if (!code) nextErrors.code = 'Designation code is required.'
    if (code && code.length > 10) nextErrors.code = 'Code must be 10 characters or fewer.'
    if (!form.departmentId) nextErrors.departmentId = 'Select a department.'

    const duplicate = designations.some(
      (designation) =>
        designation.code.toLowerCase() === code.toLowerCase() && designation.id !== editingId,
    )
    if (code && duplicate) nextErrors.code = 'This designation code is already in use.'

    setErrors(nextErrors)
    if (Object.keys(nextErrors).length > 0) return

    try {
      if (editingId) {
        await employeeStoreActions.updateDesignation(editingId, {
          name,
          code,
          departmentId: form.departmentId,
          description: form.description.trim(),
          status: form.status,
        })
        setFeedback({ type: 'success', message: `${name} was updated successfully.` })
      } else {
        await employeeStoreActions.addDesignation({
          name,
          code,
          departmentId: form.departmentId,
          description: form.description.trim(),
          status: form.status,
        })
        setFeedback({ type: 'success', message: `${name} was added to the designation list.` })
      }

      cancelEdit()
    } catch (error) {
      setFeedback({ type: 'error', message: error.message || 'Unable to save designation.' })
    }
  }

  const confirmDelete = async () => {
    if (!deletingDesignation) return
    const target = deletingDesignation
    try {
      await employeeStoreActions.deleteDesignation(target.id)
      setFeedback({
        type: 'success',
        message: `${target.name} was deleted from the designation list.`,
      })
      if (editingId === target.id) cancelEdit()
      setDeletingDesignation(null)
    } catch (error) {
      setFeedback({ type: 'error', message: error.message || 'Unable to delete designation.' })
    }
  }

  const inputClass =
    'w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-900 focus:border-emerald-600 focus:bg-white focus:outline-none'

  return (
    <div className="space-y-6 max-w-7xl mx-auto">
      {/* Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-emerald-700">
            <Link to="/admin/employee" className="hover:text-emerald-900">
              Employee Management
            </Link>{' '}
            / Designations
          </p>
          <h1 className="mt-1 font-display text-2xl font-bold text-slate-900 sm:text-3xl">
            Add Designation
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            Manage employee designations and map them to their departments.
          </p>
        </div>

        <div className="flex flex-wrap gap-2 self-start sm:self-auto">
          <Link
            to="/admin/employee/departments"
            className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-600 transition-colors hover:bg-slate-50"
          >
            Manage Departments
          </Link>
          <Link
            to="/admin/employee/add"
            className="inline-flex items-center gap-2 rounded-xl bg-forest px-4 py-2 text-xs font-bold text-cream shadow-xs transition-colors hover:bg-forest/90"
          >
            <Plus className="h-4 w-4 text-gold" />
            Add Employee
          </Link>
        </div>
      </div>

      {feedback && (
        <div
          className={`flex items-start gap-2.5 rounded-2xl border p-3.5 text-xs animate-modal-pop ${
            feedback.type === 'success'
              ? 'border-success/30 bg-success-bg text-success-dark'
              : 'border-rose-200 bg-rose-50 text-rose-700'
          }`}
        >
          {feedback.type === 'success' ? (
            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
          ) : (
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          )}
          <p className="flex-1 font-semibold">{feedback.message}</p>
          <button
            type="button"
            onClick={() => setFeedback(null)}
            className="rounded-md p-0.5 opacity-70 transition-opacity hover:opacity-100"
            title="Dismiss"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      )}

      {/* Summary */}
      <div className="grid grid-cols-3 gap-3">
        <div className="rounded-2xl border border-slate-200/90 bg-white p-3.5 shadow-xs">
          <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Designations</p>
          <p className="mt-1 text-xl font-bold text-slate-900">{designations.length}</p>
        </div>
        <div className="rounded-2xl border border-slate-200/90 bg-white p-3.5 shadow-xs">
          <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Active</p>
          <p className="mt-1 text-xl font-bold text-emerald-700">
            {designations.filter((designation) => designation.status === 'Active').length}
          </p>
        </div>
        <div className="rounded-2xl border border-slate-200/90 bg-white p-3.5 shadow-xs">
          <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Inactive</p>
          <p className="mt-1 text-xl font-bold text-slate-700">
            {designations.filter((designation) => designation.status === 'Inactive').length}
          </p>
        </div>
      </div>

      {/* Form */}
      <div
        ref={formRef}
        className="rounded-2xl border border-slate-200/90 bg-white p-4 shadow-xs sm:p-5 scroll-mt-6"
      >
        <div className="mb-4 flex items-center gap-2.5 border-b border-slate-100 pb-3">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-success-bg text-success-dark border border-success/30">
            <Award className="h-4 w-4" />
          </div>
          <div>
            <h2 className="text-sm font-bold text-slate-900">
              {editingId ? 'Edit Designation' : 'Add New Designation'}
            </h2>
            <p className="text-[10.5px] text-slate-400">
              Designations are separate from roles and departments.
            </p>
          </div>
        </div>

        <form onSubmit={submitForm} className="space-y-3 text-xs">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block font-semibold text-slate-700">Designation Name *</label>
              <input
                type="text"
                value={form.name}
                onChange={(event) => setForm({ ...form, name: event.target.value })}
                placeholder="e.g. Senior Teacher"
                className={inputClass}
              />
              {errors.name && (
                <p className="mt-1 text-[10px] font-semibold text-rose-600">{errors.name}</p>
              )}
            </div>

            <div>
              <label className="mb-1 block font-semibold text-slate-700">Designation Code *</label>
              <input
                type="text"
                value={form.code}
                onChange={(event) => setForm({ ...form, code: event.target.value.toUpperCase() })}
                placeholder="e.g. STE"
                maxLength={10}
                className={inputClass}
              />
              {errors.code && (
                <p className="mt-1 text-[10px] font-semibold text-rose-600">{errors.code}</p>
              )}
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block font-semibold text-slate-700">Department *</label>
              <select
                value={form.departmentId}
                onChange={(event) => setForm({ ...form, departmentId: event.target.value })}
                className={inputClass}
              >
                <option value="">Select Department</option>
                {departments.map((department) => (
                  <option key={department.id} value={department.id}>
                    {department.name}
                  </option>
                ))}
              </select>
              {errors.departmentId && (
                <p className="mt-1 text-[10px] font-semibold text-rose-600">{errors.departmentId}</p>
              )}
            </div>

            <div>
              <label className="mb-1 block font-semibold text-slate-700">Status</label>
              <select
                value={form.status}
                onChange={(event) => setForm({ ...form, status: event.target.value })}
                className={inputClass}
              >
                <option value="Active">Active</option>
                <option value="Inactive">Inactive</option>
              </select>
            </div>
          </div>

          <div>
            <label className="mb-1 block font-semibold text-slate-700">Description</label>
            <textarea
              rows={3}
              value={form.description}
              onChange={(event) => setForm({ ...form, description: event.target.value })}
              placeholder="Brief description of this designation..."
              className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-900 focus:border-emerald-600 focus:bg-white focus:outline-none"
            />
          </div>

          <div className="flex items-center justify-end gap-2.5 border-t border-slate-100 pt-3">
            <button
              type="button"
              onClick={cancelEdit}
              className="rounded-xl border border-slate-200 px-4 py-2 font-semibold text-slate-600 hover:bg-slate-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="rounded-xl bg-forest px-5 py-2 font-bold text-cream shadow-xs hover:bg-forest/90"
            >
              {editingId ? 'Update Designation' : 'Save Designation'}
            </button>
          </div>
        </form>
      </div>

      {/* List */}
      <div className="rounded-2xl border border-slate-200/90 bg-white shadow-xs overflow-hidden">
        <div className="flex flex-col gap-3 border-b border-slate-100 p-4 sm:flex-row sm:items-center sm:justify-between">
          <h2 className="text-xs font-bold text-slate-800">
            Existing Designations
            <span className="ml-2 rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-bold text-emerald-800 border border-emerald-200">
              {filteredDesignations.length}
            </span>
          </h2>

          <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                placeholder="Search designations..."
                value={searchTerm}
                onChange={(event) => setSearchTerm(event.target.value)}
                className="w-full rounded-xl border border-slate-200 bg-slate-50/70 py-1.5 pl-9 pr-3 text-xs text-slate-900 placeholder:text-slate-400 focus:border-emerald-600 focus:bg-white focus:outline-none sm:w-56"
              />
            </div>
            <select
              value={departmentFilter}
              onChange={(event) => setDepartmentFilter(event.target.value)}
              className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-medium text-slate-700 focus:outline-none"
            >
              <option value="All">All Departments</option>
              {departments.map((department) => (
                <option key={department.id} value={department.id}>
                  {department.name}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[840px] text-left text-xs">
            <thead className="border-b border-slate-200 bg-slate-50 text-[10px] font-bold uppercase tracking-wider text-slate-500">
              <tr>
                <th className="py-3 px-4">Designation Name</th>
                <th className="py-3 px-4">Code</th>
                <th className="py-3 px-4">Department</th>
                <th className="py-3 px-4">Description</th>
                <th className="py-3 px-4">Employees</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-slate-700">
              {loading ? (
                Array.from({ length: 4 }).map((_, index) => (
                  <tr key={index} className="animate-pulse">
                    <td className="py-3.5 px-4"><div className="h-3 w-28 rounded bg-slate-200" /></td>
                    <td className="py-3.5 px-4"><div className="h-5 w-12 rounded bg-slate-200" /></td>
                    <td className="py-3.5 px-4"><div className="h-3 w-24 rounded bg-slate-200" /></td>
                    <td className="py-3.5 px-4"><div className="h-3 w-44 rounded bg-slate-200" /></td>
                    <td className="py-3.5 px-4"><div className="h-3 w-12 rounded bg-slate-200" /></td>
                    <td className="py-3.5 px-4"><div className="h-5 w-16 rounded-full bg-slate-200" /></td>
                    <td className="py-3.5 px-4"><div className="ml-auto h-7 w-16 rounded bg-slate-200" /></td>
                  </tr>
                ))
              ) : filteredDesignations.length === 0 ? (
                <tr>
                  <td colSpan="7" className="py-12 text-center">
                    <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-slate-50 text-slate-400 border border-slate-200">
                      <Award className="h-6 w-6" />
                    </div>
                    <p className="mt-3 text-sm font-semibold text-slate-700">No designations found</p>
                    <p className="mt-1 text-xs text-slate-400">
                      Add a new designation or adjust your search.
                    </p>
                  </td>
                </tr>
              ) : (
                filteredDesignations.map((designation) => (
                  <tr key={designation.id} className="hover:bg-slate-50/80 transition-colors">
                    <td className="py-3 px-4 font-semibold text-slate-900">{designation.name}</td>
                    <td className="py-3 px-4">
                      <span className="rounded bg-slate-100 px-2 py-0.5 font-mono text-[10.5px] font-bold text-slate-700 border border-slate-200/60">
                        {designation.code}
                      </span>
                    </td>
                    <td className="py-3 px-4">
                      <span className="rounded bg-emerald-50 px-2 py-0.5 text-[10.5px] font-semibold text-emerald-800 border border-emerald-200">
                        {departmentName(designation.departmentId)}
                      </span>
                    </td>
                    <td className="max-w-[240px] py-3 px-4 text-[11px] text-slate-500">
                      <span className="line-clamp-2">{designation.description || '—'}</span>
                    </td>
                    <td className="py-3 px-4 text-[10.5px] font-semibold text-slate-500">
                      {linkedEmployees(designation.id)}
                    </td>
                    <td className="py-3 px-4">
                      <span
                        className={`inline-block rounded-full border px-2.5 py-0.5 text-[10px] font-bold ${getStatusStyle(designation.status)}`}
                      >
                        {designation.status}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-right">
                      <div className="flex items-center justify-end gap-1.5">
                        <button
                          type="button"
                          onClick={() => startEdit(designation)}
                          className="p-1.5 rounded-lg border border-slate-200 text-slate-600 transition-colors hover:bg-slate-50 hover:text-blue-600"
                          title="Edit Designation"
                        >
                          <Pencil className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeletingDesignation(designation)}
                          className="p-1.5 rounded-lg border border-slate-200 text-slate-600 transition-colors hover:bg-slate-50 hover:text-rose-600"
                          title="Delete Designation"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Delete Modal */}
      {deletingDesignation && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4 animate-fade-overlay">
          <div className="w-full max-w-sm rounded-3xl border border-slate-200 bg-white p-6 shadow-2xl space-y-4 animate-modal-pop text-center">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-rose-50 text-rose-600 border border-rose-100">
              <Trash2 className="h-6 w-6" />
            </div>
            <div>
              <h3 className="font-display text-lg font-bold text-slate-900">Delete Designation?</h3>
              <p className="mt-1 text-xs leading-relaxed text-slate-500">
                Delete <strong className="text-slate-900">{deletingDesignation.name}</strong> (
                {deletingDesignation.code})?{' '}
                {linkedEmployees(deletingDesignation.id) > 0
                  ? `${linkedEmployees(deletingDesignation.id)} employee(s) currently use this designation.`
                  : 'This designation is not linked to any employee records.'}
              </p>
            </div>
            <div className="flex items-center justify-center gap-2.5 pt-1">
              <button
                type="button"
                onClick={() => setDeletingDesignation(null)}
                className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-50"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={confirmDelete}
                className="rounded-xl bg-rose-600 px-5 py-2 text-xs font-bold text-white shadow-xs hover:bg-rose-700"
              >
                Yes, Delete
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
