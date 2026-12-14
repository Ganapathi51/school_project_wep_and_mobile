import { useEffect, useMemo, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  AlertCircle,
  Building2,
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
  description: '',
  status: 'Active',
}

export function AdminEmployeeDepartments() {
  const { departments, designations, employees } = useEmployeeStore()

  const [form, setForm] = useState(emptyForm)
  const [errors, setErrors] = useState({})
  const [editingId, setEditingId] = useState(null)
  const [searchTerm, setSearchTerm] = useState('')
  const [statusFilter, setStatusFilter] = useState('All')
  const [deletingDepartment, setDeletingDepartment] = useState(null)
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
            message: error.message || 'Unable to load departments from MySQL.',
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

  const filteredDepartments = useMemo(() => {
    const query = searchTerm.trim().toLowerCase()
    return departments.filter((department) => {
      const matchesSearch =
        !query ||
        department.name.toLowerCase().includes(query) ||
        department.code.toLowerCase().includes(query) ||
        (department.description || '').toLowerCase().includes(query)
      const matchesStatus = statusFilter === 'All' || department.status === statusFilter
      return matchesSearch && matchesStatus
    })
  }, [departments, searchTerm, statusFilter])

  const linkedDesignations = (id) =>
    designations.filter((designation) => designation.departmentId === id).length
  const linkedEmployees = (id) =>
    employees.filter((employee) => employee.departmentId === id).length

  const startEdit = (department) => {
    setEditingId(department.id)
    setErrors({})
    setForm({
      name: department.name,
      code: department.code,
      description: department.description || '',
      status: department.status,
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

    if (!name) nextErrors.name = 'Department name is required.'
    if (!code) nextErrors.code = 'Department code is required.'
    if (code && code.length > 10) nextErrors.code = 'Code must be 10 characters or fewer.'

    const duplicate = departments.some(
      (department) =>
        department.code.toLowerCase() === code.toLowerCase() && department.id !== editingId,
    )
    if (code && duplicate) nextErrors.code = 'This department code is already in use.'

    setErrors(nextErrors)
    if (Object.keys(nextErrors).length > 0) return

    try {
      if (editingId) {
        await employeeStoreActions.updateDepartment(editingId, {
          name,
          code,
          description: form.description.trim(),
          status: form.status,
        })
        setFeedback({ type: 'success', message: `${name} was updated successfully.` })
      } else {
        await employeeStoreActions.addDepartment({
          name,
          code,
          description: form.description.trim(),
          status: form.status,
        })
        setFeedback({ type: 'success', message: `${name} was added to the department list.` })
      }

      cancelEdit()
    } catch (error) {
      setFeedback({ type: 'error', message: error.message || 'Unable to save department.' })
    }
  }

  const confirmDelete = async () => {
    if (!deletingDepartment) return
    const target = deletingDepartment
    try {
      await employeeStoreActions.deleteDepartment(target.id)
      setFeedback({
        type: 'success',
        message: `${target.name} was deleted from the department list.`,
      })
      if (editingId === target.id) cancelEdit()
      setDeletingDepartment(null)
    } catch (error) {
      setFeedback({ type: 'error', message: error.message || 'Unable to delete department.' })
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
            / Departments
          </p>
          <h1 className="mt-1 font-display text-2xl font-bold text-slate-900 sm:text-3xl">
            Add Department
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            Create and manage departments used across employee records and designations.
          </p>
        </div>

        <div className="flex flex-wrap gap-2 self-start sm:self-auto">
          <Link
            to="/admin/employee/designations"
            className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-600 transition-colors hover:bg-slate-50"
          >
            Manage Designations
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
          <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Departments</p>
          <p className="mt-1 text-xl font-bold text-slate-900">{departments.length}</p>
        </div>
        <div className="rounded-2xl border border-slate-200/90 bg-white p-3.5 shadow-xs">
          <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Active</p>
          <p className="mt-1 text-xl font-bold text-emerald-700">
            {departments.filter((department) => department.status === 'Active').length}
          </p>
        </div>
        <div className="rounded-2xl border border-slate-200/90 bg-white p-3.5 shadow-xs">
          <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Inactive</p>
          <p className="mt-1 text-xl font-bold text-slate-700">
            {departments.filter((department) => department.status === 'Inactive').length}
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
            <Building2 className="h-4 w-4" />
          </div>
          <div>
            <h2 className="text-sm font-bold text-slate-900">
              {editingId ? 'Edit Department' : 'Add New Department'}
            </h2>
            <p className="text-[10.5px] text-slate-400">
              Departments appear in the Add Employee and Add Designation forms.
            </p>
          </div>
        </div>

        <form onSubmit={submitForm} className="space-y-3 text-xs">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block font-semibold text-slate-700">Department Name *</label>
              <input
                type="text"
                value={form.name}
                onChange={(event) => setForm({ ...form, name: event.target.value })}
                placeholder="e.g. Academics"
                className={inputClass}
              />
              {errors.name && (
                <p className="mt-1 text-[10px] font-semibold text-rose-600">{errors.name}</p>
              )}
            </div>

            <div>
              <label className="mb-1 block font-semibold text-slate-700">Department Code *</label>
              <input
                type="text"
                value={form.code}
                onChange={(event) => setForm({ ...form, code: event.target.value.toUpperCase() })}
                placeholder="e.g. ACA"
                maxLength={10}
                className={inputClass}
              />
              {errors.code && (
                <p className="mt-1 text-[10px] font-semibold text-rose-600">{errors.code}</p>
              )}
            </div>
          </div>

          <div>
            <label className="mb-1 block font-semibold text-slate-700">Description</label>
            <textarea
              rows={3}
              value={form.description}
              onChange={(event) => setForm({ ...form, description: event.target.value })}
              placeholder="Brief description of this department's responsibilities..."
              className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-900 focus:border-emerald-600 focus:bg-white focus:outline-none"
            />
          </div>

          <div className="max-w-xs">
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
              {editingId ? 'Update Department' : 'Save Department'}
            </button>
          </div>
        </form>
      </div>

      {/* List */}
      <div className="rounded-2xl border border-slate-200/90 bg-white shadow-xs overflow-hidden">
        <div className="flex flex-col gap-3 border-b border-slate-100 p-4 sm:flex-row sm:items-center sm:justify-between">
          <h2 className="text-xs font-bold text-slate-800">
            Existing Departments
            <span className="ml-2 rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-bold text-emerald-800 border border-emerald-200">
              {filteredDepartments.length}
            </span>
          </h2>

          <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                placeholder="Search departments..."
                value={searchTerm}
                onChange={(event) => setSearchTerm(event.target.value)}
                className="w-full rounded-xl border border-slate-200 bg-slate-50/70 py-1.5 pl-9 pr-3 text-xs text-slate-900 placeholder:text-slate-400 focus:border-emerald-600 focus:bg-white focus:outline-none sm:w-56"
              />
            </div>
            <select
              value={statusFilter}
              onChange={(event) => setStatusFilter(event.target.value)}
              className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-medium text-slate-700 focus:outline-none"
            >
              <option value="All">All Statuses</option>
              <option value="Active">Active</option>
              <option value="Inactive">Inactive</option>
            </select>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[760px] text-left text-xs">
            <thead className="border-b border-slate-200 bg-slate-50 text-[10px] font-bold uppercase tracking-wider text-slate-500">
              <tr>
                <th className="py-3 px-4">Department Name</th>
                <th className="py-3 px-4">Code</th>
                <th className="py-3 px-4">Description</th>
                <th className="py-3 px-4">Linked</th>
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
                    <td className="py-3.5 px-4"><div className="h-3 w-52 rounded bg-slate-200" /></td>
                    <td className="py-3.5 px-4"><div className="h-3 w-16 rounded bg-slate-200" /></td>
                    <td className="py-3.5 px-4"><div className="h-5 w-16 rounded-full bg-slate-200" /></td>
                    <td className="py-3.5 px-4"><div className="ml-auto h-7 w-16 rounded bg-slate-200" /></td>
                  </tr>
                ))
              ) : filteredDepartments.length === 0 ? (
                <tr>
                  <td colSpan="6" className="py-12 text-center">
                    <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-slate-50 text-slate-400 border border-slate-200">
                      <Building2 className="h-6 w-6" />
                    </div>
                    <p className="mt-3 text-sm font-semibold text-slate-700">No departments found</p>
                    <p className="mt-1 text-xs text-slate-400">
                      Add a new department or adjust your search.
                    </p>
                  </td>
                </tr>
              ) : (
                filteredDepartments.map((department) => (
                  <tr key={department.id} className="hover:bg-slate-50/80 transition-colors">
                    <td className="py-3 px-4 font-semibold text-slate-900">{department.name}</td>
                    <td className="py-3 px-4">
                      <span className="rounded bg-slate-100 px-2 py-0.5 font-mono text-[10.5px] font-bold text-slate-700 border border-slate-200/60">
                        {department.code}
                      </span>
                    </td>
                    <td className="max-w-[280px] py-3 px-4 text-[11px] text-slate-500">
                      <span className="line-clamp-2">{department.description || '—'}</span>
                    </td>
                    <td className="py-3 px-4 text-[10.5px] font-semibold text-slate-500">
                      {linkedDesignations(department.id)} desig / {linkedEmployees(department.id)} emp
                    </td>
                    <td className="py-3 px-4">
                      <span
                        className={`inline-block rounded-full border px-2.5 py-0.5 text-[10px] font-bold ${getStatusStyle(department.status)}`}
                      >
                        {department.status}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-right">
                      <div className="flex items-center justify-end gap-1.5">
                        <button
                          type="button"
                          onClick={() => startEdit(department)}
                          className="p-1.5 rounded-lg border border-slate-200 text-slate-600 transition-colors hover:bg-slate-50 hover:text-blue-600"
                          title="Edit Department"
                        >
                          <Pencil className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeletingDepartment(department)}
                          className="p-1.5 rounded-lg border border-slate-200 text-slate-600 transition-colors hover:bg-slate-50 hover:text-rose-600"
                          title="Delete Department"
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
      {deletingDepartment && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4 animate-fade-overlay">
          <div className="w-full max-w-sm rounded-3xl border border-slate-200 bg-white p-6 shadow-2xl space-y-4 animate-modal-pop text-center">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-rose-50 text-rose-600 border border-rose-100">
              <Trash2 className="h-6 w-6" />
            </div>
            <div>
              <h3 className="font-display text-lg font-bold text-slate-900">Delete Department?</h3>
              <p className="mt-1 text-xs leading-relaxed text-slate-500">
                Delete <strong className="text-slate-900">{deletingDepartment.name}</strong> (
                {deletingDepartment.code})?{' '}
                {linkedDesignations(deletingDepartment.id) > 0 ||
                linkedEmployees(deletingDepartment.id) > 0 ? (
                  <>
                    {linkedDesignations(deletingDepartment.id)} designation(s) and{' '}
                    {linkedEmployees(deletingDepartment.id)} employee(s) are linked to this department.
                  </>
                ) : (
                  'This department is not linked to any records.'
                )}
              </p>
            </div>
            <div className="flex items-center justify-center gap-2.5 pt-1">
              <button
                type="button"
                onClick={() => setDeletingDepartment(null)}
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
