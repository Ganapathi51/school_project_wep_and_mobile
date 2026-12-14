import { useEffect, useMemo, useState } from 'react'
import { Link, useOutletContext } from 'react-router-dom'
import {
  AlertCircle,
  Briefcase,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Eye,
  Mail,
  Pencil,
  Phone,
  Plus,
  Search,
  Trash2,
  UserCheck,
  Users,
  UserX,
  X,
} from 'lucide-react'
import { adminBranches } from '../../data/adminData'
import { employeeRoles } from '../../data/employeeData'
import { employeeStoreActions, loadEmployeeStore, useEmployeeStore } from '../../data/employeeStore'
import {
  formatDate,
  getAccountStatusStyle,
  getBranch,
  getInitials,
  getStatusStyle,
} from '../../lib/employeeUtils'

const PAGE_SIZE = 8

const emptyEditForm = {
  name: '',
  role: 'Teacher',
  departmentId: '',
  designationId: '',
  branchId: '',
  mobile: '',
  email: '',
  joiningDate: '',
  status: 'Active',
}

export function AdminEmployee() {
  const outletCtx = useOutletContext() || {}
  const { employees, departments, designations, branches: storeBranches = [] } = useEmployeeStore()
  const branchesList =
    outletCtx.branchesLoaded && Array.isArray(outletCtx.branchesList) && outletCtx.branchesList.length
      ? outletCtx.branchesList
      : storeBranches.length
        ? storeBranches
        : Array.isArray(outletCtx.branchesList) && outletCtx.branchesList.length
          ? outletCtx.branchesList
          : adminBranches
  const selectedBranch = outletCtx.selectedBranch || 'all'
  const setSelectedBranch = outletCtx.setSelectedBranch || (() => {})
  const currentBranch =
    branchesList.find((branch) => String(branch.id) === String(selectedBranch)) ||
    outletCtx.currentBranch ||
    branchesList[0]

  const [loading, setLoading] = useState(true)
  const [searchTerm, setSearchTerm] = useState('')
  const [branchFilter, setBranchFilter] = useState(selectedBranch)
  useEffect(() => {
    setBranchFilter(selectedBranch)
  }, [selectedBranch])
  const [roleFilter, setRoleFilter] = useState('All')
  const [departmentFilter, setDepartmentFilter] = useState('All')
  const [designationFilter, setDesignationFilter] = useState('All')
  const [statusFilter, setStatusFilter] = useState('All')
  const [page, setPage] = useState(1)

  const [viewingEmployee, setViewingEmployee] = useState(null)
  const [editingEmployee, setEditingEmployee] = useState(null)
  const [editForm, setEditForm] = useState(emptyEditForm)
  const [editErrors, setEditErrors] = useState({})
  const [deletingEmployee, setDeletingEmployee] = useState(null)
  const [feedback, setFeedback] = useState(null)

  useEffect(() => {
    let active = true
    loadEmployeeStore()
      .catch((error) => {
        if (active) {
          setFeedback({
            type: 'error',
            message: error.message || 'Unable to load employees from MySQL.',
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

  useEffect(() => {
    setBranchFilter(selectedBranch)
  }, [selectedBranch])

  useEffect(() => {
    setPage(1)
  }, [searchTerm, branchFilter, roleFilter, departmentFilter, designationFilter, statusFilter])

  const departmentName = (id) =>
    departments.find((department) => department.id === id)?.name || '—'
  const designationName = (id) =>
    designations.find((designation) => designation.id === id)?.name || '—'

  const filteredEmployees = useMemo(() => {
    const query = searchTerm.trim().toLowerCase()
    return employees.filter((employee) => {
      const matchesSearch =
        !query ||
        employee.name.toLowerCase().includes(query) ||
        employee.employeeId.toLowerCase().includes(query) ||
        employee.mobile.toLowerCase().includes(query)
      const matchesBranch =
        branchFilter === 'all' ||
        String(employee.branchId) === String(branchFilter) ||
        employee.branchId === 'all'
      const matchesRole = roleFilter === 'All' || employee.role === roleFilter
      const matchesDepartment =
        departmentFilter === 'All' || employee.departmentId === departmentFilter
      const matchesDesignation =
        designationFilter === 'All' || employee.designationId === designationFilter
      const matchesStatus = statusFilter === 'All' || employee.status === statusFilter
      return (
        matchesSearch &&
        matchesBranch &&
        matchesRole &&
        matchesDepartment &&
        matchesDesignation &&
        matchesStatus
      )
    })
  }, [
    employees,
    searchTerm,
    branchFilter,
    roleFilter,
    departmentFilter,
    designationFilter,
    statusFilter,
  ])

  const totalPages = Math.max(1, Math.ceil(filteredEmployees.length / PAGE_SIZE))
  const currentPage = Math.min(page, totalPages)
  const startIndex = (currentPage - 1) * PAGE_SIZE
  const pageEmployees = filteredEmployees.slice(startIndex, startIndex + PAGE_SIZE)
  const visibleFrom = filteredEmployees.length === 0 ? 0 : startIndex + 1
  const visibleTo = Math.min(startIndex + PAGE_SIZE, filteredEmployees.length)

  const hasActiveFilters =
    searchTerm !== '' ||
    branchFilter !== selectedBranch ||
    roleFilter !== 'All' ||
    departmentFilter !== 'All' ||
    designationFilter !== 'All' ||
    statusFilter !== 'All'

  const resetFilters = () => {
    setSearchTerm('')
    setBranchFilter(selectedBranch)
    setRoleFilter('All')
    setDepartmentFilter('All')
    setDesignationFilter('All')
    setStatusFilter('All')
    setPage(1)
  }

  const stats = {
    total: employees.length,
    active: employees.filter((employee) => employee.status === 'Active').length,
    inactive: employees.filter((employee) => employee.status === 'Inactive').length,
    deactivated: employees.filter((employee) => employee.accountStatus === 'Deactivated').length,
  }

  const startEdit = (employee) => {
    setEditingEmployee(employee)
    setEditErrors({})
    setEditForm({
      name: employee.name,
      role: employee.role,
      departmentId: employee.departmentId,
      designationId: employee.designationId,
      branchId: employee.branchId,
      mobile: employee.mobile,
      email: employee.email || '',
      joiningDate: employee.joiningDate,
      status: employee.status,
    })
  }

  const isKnownBranchId = (id) =>
    branchesList.some((branch) => String(branch.id) === String(id))

  const submitEdit = async (event) => {
    event.preventDefault()
    const errors = {}
    if (!editForm.name.trim()) errors.name = 'Employee name is required.'
    if (!/^\+?[\d\s-]{7,}$/.test(editForm.mobile.trim()))
      errors.mobile = 'Enter a valid mobile number.'
    if (!editForm.role) errors.role = 'Select a role.'
    if (!editForm.branchId || !isKnownBranchId(editForm.branchId)) {
      errors.branchId = 'Select a valid branch before saving.'
    }
    if (!editForm.departmentId) errors.departmentId = 'Select a department.'
    if (!editForm.designationId) errors.designationId = 'Select a designation.'
    if (!editForm.joiningDate) errors.joiningDate = 'Joining date is required.'
    setEditErrors(errors)
    if (Object.keys(errors).length > 0) return

    try {
      const selectedDesignation = designations.find((item) => item.id === editForm.designationId)
      await employeeStoreActions.updateEmployee(editingEmployee.id, {
        ...editForm,
        designationName: selectedDesignation?.name || '',
      })
      setFeedback({
        type: 'success',
        message: `${editForm.name}'s employee record was updated successfully.`,
      })
      setEditingEmployee(null)
    } catch (error) {
      setFeedback({
        type: 'error',
        message: error.message || 'Failed to update employee record.',
      })
    }
  }

  const confirmDelete = async () => {
    if (!deletingEmployee) return
    const target = deletingEmployee
    try {
      await employeeStoreActions.deleteEmployee(target.id)
      setFeedback({
        type: 'success',
        message: `${target.name} (${target.employeeId}) was removed from the employee list.`,
      })
      setDeletingEmployee(null)
    } catch (error) {
      setFeedback({
        type: 'error',
        message: error.message || 'Failed to delete employee record.',
      })
    }
  }

  const inputClass =
    'w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-900 focus:border-emerald-600 focus:bg-white focus:outline-none'

  return (
    <div className="space-y-6 max-w-7xl mx-auto">
      {/* Branch Context */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 rounded-2xl bg-white border border-slate-200 p-4 shadow-xs">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-50 text-emerald-800 font-extrabold text-xs border border-emerald-200">
            {currentBranch.code}
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="text-xs font-bold text-slate-900">{currentBranch.name}</span>
              <span className="rounded-full bg-emerald-100 text-emerald-800 text-[9.5px] font-bold px-2 py-0.2">
                {employees.length} Staff
              </span>
            </div>
            <p className="text-[11px] text-slate-500">
              Campus: {currentBranch.location} &bull; Principal: {currentBranch.principal}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1 bg-slate-50 p-1 rounded-xl border border-slate-200 self-start sm:self-auto">
          {branchesList.map((branch) => (
            <button
              key={branch.id}
              onClick={() => setSelectedBranch(branch.id)}
              className={`rounded-lg px-2.5 py-1 text-[10px] font-bold transition-all cursor-pointer ${
                selectedBranch === branch.id
                  ? 'bg-emerald-800 text-white shadow-xs'
                  : 'text-slate-600 hover:bg-white hover:text-slate-900'
              }`}
            >
              {branch.code}
            </button>
          ))}
        </div>
      </div>

      {/* Page Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-emerald-700">
            Employee Management
          </p>
          <h1 className="mt-1 font-display text-2xl font-bold text-slate-900 sm:text-3xl">
            Employee List
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            Manage faculty, administration and support staff across all campuses.
          </p>
        </div>

        <Link
          to="/admin/employee/add"
          className="inline-flex items-center justify-center gap-2 self-start rounded-xl bg-forest px-4 py-2 text-xs font-bold text-cream shadow-xs transition-colors hover:bg-forest/90 sm:self-auto"
        >
          <Plus className="h-4 w-4 text-gold" />
          Add Employee
        </Link>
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
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <div className="rounded-2xl border border-slate-200/90 bg-white p-3.5 shadow-xs">
          <p className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-slate-400">
            <Users className="h-3.5 w-3.5" /> Total Staff
          </p>
          <p className="mt-1 text-xl font-bold text-slate-900">{stats.total}</p>
        </div>
        <div className="rounded-2xl border border-slate-200/90 bg-white p-3.5 shadow-xs">
          <p className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-slate-400">
            <UserCheck className="h-3.5 w-3.5" /> Active
          </p>
          <p className="mt-1 text-xl font-bold text-emerald-700">{stats.active}</p>
        </div>
        <div className="rounded-2xl border border-slate-200/90 bg-white p-3.5 shadow-xs">
          <p className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-slate-400">
            <UserX className="h-3.5 w-3.5" /> Inactive
          </p>
          <p className="mt-1 text-xl font-bold text-slate-700">{stats.inactive}</p>
        </div>
        <div className="rounded-2xl border border-slate-200/90 bg-white p-3.5 shadow-xs">
          <p className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-slate-400">
            <Briefcase className="h-3.5 w-3.5" /> Login Deactivated
          </p>
          <p className="mt-1 text-xl font-bold text-rose-600">{stats.deactivated}</p>
        </div>
      </div>

      {/* Search & Filters */}
      <div className="rounded-2xl border border-slate-200/90 bg-white p-4 shadow-xs space-y-3">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <div className="relative flex-1 lg:max-w-md">
            <Search className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              placeholder="Search by name, employee ID or mobile number..."
              value={searchTerm}
              onChange={(event) => setSearchTerm(event.target.value)}
              className="w-full rounded-xl border border-slate-200 bg-slate-50/70 py-2 pl-10 pr-4 text-xs text-slate-900 placeholder:text-slate-400 focus:border-emerald-600 focus:bg-white focus:outline-none"
            />
          </div>

          <button
            type="button"
            onClick={resetFilters}
            disabled={!hasActiveFilters}
            className="self-start rounded-xl border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-600 transition-colors hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40 lg:self-auto"
          >
            Reset Filters
          </button>
        </div>

        <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-5">
          <div>
            <label className="mb-1 block text-[10px] font-bold uppercase tracking-wider text-slate-400">
              Branch
            </label>
            <select
              value={branchFilter}
              onChange={(event) => setBranchFilter(event.target.value)}
              className={inputClass}
            >
              <option value="all">All Branches</option>
              {branchesList
                .filter((branch) => branch.id !== 'all')
                .map((branch) => (
                  <option key={branch.id} value={branch.id}>
                    {branch.name}
                  </option>
                ))}
            </select>
          </div>

          <div>
            <label className="mb-1 block text-[10px] font-bold uppercase tracking-wider text-slate-400">
              Role
            </label>
            <select
              value={roleFilter}
              onChange={(event) => setRoleFilter(event.target.value)}
              className={inputClass}
            >
              <option value="All">All Roles</option>
              {employeeRoles.map((role) => (
                <option key={role} value={role}>
                  {role}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="mb-1 block text-[10px] font-bold uppercase tracking-wider text-slate-400">
              Department
            </label>
            <select
              value={departmentFilter}
              onChange={(event) => setDepartmentFilter(event.target.value)}
              className={inputClass}
            >
              <option value="All">All Departments</option>
              {departments.map((department) => (
                <option key={department.id} value={department.id}>
                  {department.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="mb-1 block text-[10px] font-bold uppercase tracking-wider text-slate-400">
              Designation
            </label>
            <select
              value={designationFilter}
              onChange={(event) => setDesignationFilter(event.target.value)}
              className={inputClass}
            >
              <option value="All">All Designations</option>
              {designations.map((designation) => (
                <option key={designation.id} value={designation.id}>
                  {designation.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="mb-1 block text-[10px] font-bold uppercase tracking-wider text-slate-400">
              Status
            </label>
            <select
              value={statusFilter}
              onChange={(event) => setStatusFilter(event.target.value)}
              className={inputClass}
            >
              <option value="All">All Statuses</option>
              <option value="Active">Active</option>
              <option value="Inactive">Inactive</option>
            </select>
          </div>
        </div>
      </div>

      {/* Table */}
      <div className="rounded-2xl border border-slate-200/90 bg-white shadow-xs overflow-hidden">
        <div className="flex items-center justify-between border-b border-slate-100 px-4 py-3">
          <h2 className="text-xs font-bold text-slate-800">
            Employee Records
            <span className="ml-2 rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-bold text-emerald-800 border border-emerald-200">
              {filteredEmployees.length}
            </span>
          </h2>
          <span className="text-[10px] font-medium text-slate-400">
            {hasActiveFilters ? 'Filtered view' : 'All records'}
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[1200px] text-left text-xs">
            <thead className="border-b border-slate-200 bg-slate-50 text-[10px] font-bold uppercase tracking-wider text-slate-500">
              <tr>
                <th className="py-3 px-4">Profile</th>
                <th className="py-3 px-4">Employee ID</th>
                <th className="py-3 px-4">Employee Name</th>
                <th className="py-3 px-4">Role</th>
                <th className="py-3 px-4">Department</th>
                <th className="py-3 px-4">Designation</th>
                <th className="py-3 px-4">Branch</th>
                <th className="py-3 px-4">Mobile Number</th>
                <th className="py-3 px-4">Joining Date</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-slate-700">
              {loading ? (
                Array.from({ length: PAGE_SIZE }).map((_, index) => (
                  <tr key={index} className="animate-pulse">
                    <td className="py-3.5 px-4"><div className="h-9 w-9 rounded-full bg-slate-200" /></td>
                    <td className="py-3.5 px-4"><div className="h-3 w-20 rounded bg-slate-200" /></td>
                    <td className="py-3.5 px-4"><div className="h-3 w-32 rounded bg-slate-200" /></td>
                    <td className="py-3.5 px-4"><div className="h-5 w-16 rounded-full bg-slate-200" /></td>
                    <td className="py-3.5 px-4"><div className="h-3 w-24 rounded bg-slate-200" /></td>
                    <td className="py-3.5 px-4"><div className="h-3 w-24 rounded bg-slate-200" /></td>
                    <td className="py-3.5 px-4"><div className="h-3 w-16 rounded bg-slate-200" /></td>
                    <td className="py-3.5 px-4"><div className="h-3 w-24 rounded bg-slate-200" /></td>
                    <td className="py-3.5 px-4"><div className="h-3 w-20 rounded bg-slate-200" /></td>
                    <td className="py-3.5 px-4"><div className="h-5 w-16 rounded-full bg-slate-200" /></td>
                    <td className="py-3.5 px-4"><div className="ml-auto h-7 w-20 rounded bg-slate-200" /></td>
                  </tr>
                ))
              ) : pageEmployees.length === 0 ? (
                <tr>
                  <td colSpan="11" className="py-14 text-center">
                    <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-slate-50 text-slate-400 border border-slate-200">
                      <Users className="h-6 w-6" />
                    </div>
                    <p className="mt-3 text-sm font-semibold text-slate-700">No employees found</p>
                    <p className="mt-1 text-xs text-slate-400">
                      Try adjusting the search or filters to find the employee you need.
                    </p>
                  </td>
                </tr>
              ) : (
                pageEmployees.map((employee) => (
                  <tr key={employee.id} className="hover:bg-slate-50/80 transition-colors">
                    <td className="py-3 px-4">
                      {employee.profileImage ? (
                        <img
                          src={employee.profileImage}
                          alt={employee.name}
                          className="h-9 w-9 rounded-full object-cover border border-slate-200"
                        />
                      ) : (
                        <div
                          className={`flex h-9 w-9 items-center justify-center rounded-full text-[11px] font-bold ${employee.avatarColor}`}
                        >
                          {getInitials(employee.name)}
                        </div>
                      )}
                    </td>
                    <td className="py-3 px-4">
                      <span className="font-mono text-[11px] font-bold text-emerald-800">
                        {employee.employeeId}
                      </span>
                    </td>
                    <td className="py-3 px-4">
                      <p className="font-semibold text-slate-900">{employee.name}</p>
                      <p className="text-[10px] text-slate-400">{employee.email || employee.username}</p>
                    </td>
                    <td className="py-3 px-4">
                      <span className="rounded-full border border-emerald-200 bg-emerald-50 px-2 py-0.5 text-[10px] font-bold text-emerald-800">
                        {employee.role}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-slate-700">{departmentName(employee.departmentId)}</td>
                    <td className="py-3 px-4 text-slate-700">{designationName(employee.designationId)}</td>
                    <td className="py-3 px-4">
                      <div className="flex items-center gap-1.5">
                        <span className="font-mono text-[10.5px] font-bold text-slate-600">
                          {getBranch(employee.branchId, branchesList).code}
                        </span>
                        {!isKnownBranchId(employee.branchId) && (
                          <span
                            title={`Unmapped legacy branch ID: ${employee.branchId}`}
                            className="rounded bg-amber-50 px-1.5 py-0.5 text-[9.5px] font-semibold text-amber-700 border border-amber-200"
                          >
                            Unmapped
                          </span>
                        )}
                      </div>
                    </td>
                    <td className="py-3 px-4 font-medium text-slate-700">{employee.mobile}</td>
                    <td className="py-3 px-4 text-slate-600">{formatDate(employee.joiningDate)}</td>
                    <td className="py-3 px-4">
                      <span
                        className={`inline-block rounded-full border px-2.5 py-0.5 text-[10px] font-bold ${getStatusStyle(employee.status)}`}
                      >
                        {employee.status}
                      </span>
                      {employee.accountStatus === 'Deactivated' && (
                        <p className="mt-1 text-[9.5px] font-semibold text-rose-500">Login disabled</p>
                      )}
                    </td>
                    <td className="py-3 px-4 text-right">
                      <div className="flex items-center justify-end gap-1.5">
                        <button
                          type="button"
                          onClick={() => setViewingEmployee(employee)}
                          className="p-1.5 rounded-lg border border-slate-200 text-slate-600 transition-colors hover:bg-slate-50 hover:text-emerald-700"
                          title="View Employee"
                        >
                          <Eye className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => startEdit(employee)}
                          className="p-1.5 rounded-lg border border-slate-200 text-slate-600 transition-colors hover:bg-slate-50 hover:text-blue-600"
                          title="Edit Employee"
                        >
                          <Pencil className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeletingEmployee(employee)}
                          className="p-1.5 rounded-lg border border-slate-200 text-slate-600 transition-colors hover:bg-slate-50 hover:text-rose-600"
                          title="Delete Employee"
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

        <div className="flex flex-col gap-3 border-t border-slate-100 px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-[11px] font-medium text-slate-500">
            Showing <span className="font-bold text-slate-700">{visibleFrom}</span>–
            <span className="font-bold text-slate-700">{visibleTo}</span> of{' '}
            <span className="font-bold text-slate-700">{filteredEmployees.length}</span> employees
          </p>

          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => setPage(Math.max(1, currentPage - 1))}
              disabled={currentPage === 1}
              className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 text-slate-600 transition-colors hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
              title="Previous Page"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>

            {Array.from({ length: totalPages }).map((_, index) => {
              const pageNumber = index + 1
              return (
                <button
                  key={pageNumber}
                  type="button"
                  onClick={() => setPage(pageNumber)}
                  className={`inline-flex h-8 min-w-8 items-center justify-center rounded-lg px-2 text-xs font-bold transition-colors ${
                    currentPage === pageNumber
                      ? 'bg-forest text-cream shadow-xs'
                      : 'border border-slate-200 text-slate-600 hover:bg-slate-50'
                  }`}
                >
                  {pageNumber}
                </button>
              )
            })}

            <button
              type="button"
              onClick={() => setPage(Math.min(totalPages, currentPage + 1))}
              disabled={currentPage === totalPages}
              className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 text-slate-600 transition-colors hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
              title="Next Page"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      </div>

      {/* VIEW EMPLOYEE MODAL */}
      {viewingEmployee && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4 animate-fade-overlay">
          <div className="w-full max-w-2xl max-h-[92vh] overflow-y-auto rounded-3xl border border-slate-200 bg-white p-6 shadow-2xl space-y-5 animate-modal-pop">
            <div className="flex items-start justify-between border-b border-slate-100 pb-4">
              <div className="flex items-center gap-3">
                {viewingEmployee.profileImage ? (
                  <img
                    src={viewingEmployee.profileImage}
                    alt={viewingEmployee.name}
                    className="h-14 w-14 rounded-2xl object-cover border border-slate-200"
                  />
                ) : (
                  <div
                    className={`flex h-14 w-14 items-center justify-center rounded-2xl text-lg font-bold ${viewingEmployee.avatarColor}`}
                  >
                    {getInitials(viewingEmployee.name)}
                  </div>
                )}
                <div>
                  <h3 className="font-display text-xl font-bold text-slate-900">
                    {viewingEmployee.name}
                  </h3>
                  <p className="font-mono text-xs font-semibold text-emerald-800">
                    {viewingEmployee.employeeId} &bull; {viewingEmployee.role}
                  </p>
                  <div className="mt-1 flex flex-wrap gap-1.5">
                    <span className={`rounded-full border px-2 py-0.5 text-[9.5px] font-bold ${getStatusStyle(viewingEmployee.status)}`}>
                      {viewingEmployee.status}
                    </span>
                    <span className={`rounded-full border px-2 py-0.5 text-[9.5px] font-bold ${getAccountStatusStyle(viewingEmployee.accountStatus)}`}>
                      Login {viewingEmployee.accountStatus}
                    </span>
                  </div>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setViewingEmployee(null)}
                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="grid grid-cols-1 gap-3 text-xs sm:grid-cols-2">
              <div className="rounded-xl border border-slate-100 bg-slate-50 p-3">
                <p className="text-[10px] font-bold uppercase text-slate-400">Department</p>
                <p className="mt-1 font-semibold text-slate-900">{departmentName(viewingEmployee.departmentId)}</p>
              </div>
              <div className="rounded-xl border border-slate-100 bg-slate-50 p-3">
                <p className="text-[10px] font-bold uppercase text-slate-400">Designation</p>
                <p className="mt-1 font-semibold text-slate-900">{designationName(viewingEmployee.designationId)}</p>
              </div>
              <div className="rounded-xl border border-slate-100 bg-slate-50 p-3">
                <p className="text-[10px] font-bold uppercase text-slate-400">Branch</p>
                <p className="mt-1 font-semibold text-slate-900">{getBranch(viewingEmployee.branchId, branchesList).name}</p>
              </div>
              <div className="rounded-xl border border-slate-100 bg-slate-50 p-3">
                <p className="text-[10px] font-bold uppercase text-slate-400">Joining Date</p>
                <p className="mt-1 font-semibold text-slate-900">{formatDate(viewingEmployee.joiningDate)}</p>
              </div>
              <div className="rounded-xl border border-slate-100 bg-slate-50 p-3">
                <p className="text-[10px] font-bold uppercase text-slate-400">Mobile</p>
                <p className="mt-1 flex items-center gap-1.5 font-semibold text-slate-900">
                  <Phone className="h-3 w-3 text-slate-400" /> {viewingEmployee.mobile}
                </p>
              </div>
              <div className="rounded-xl border border-slate-100 bg-slate-50 p-3">
                <p className="text-[10px] font-bold uppercase text-slate-400">Email</p>
                <p className="mt-1 flex items-center gap-1.5 font-semibold text-slate-900">
                  <Mail className="h-3 w-3 text-slate-400" /> {viewingEmployee.email || '—'}
                </p>
              </div>
              <div className="rounded-xl border border-slate-100 bg-slate-50 p-3">
                <p className="text-[10px] font-bold uppercase text-slate-400">Qualification</p>
                <p className="mt-1 font-semibold text-slate-900">{viewingEmployee.qualification || '—'}</p>
              </div>
              <div className="rounded-xl border border-slate-100 bg-slate-50 p-3">
                <p className="text-[10px] font-bold uppercase text-slate-400">Total Experience</p>
                <p className="mt-1 font-semibold text-slate-900">{viewingEmployee.totalExperience || '—'}</p>
              </div>
              <div className="rounded-xl border border-slate-100 bg-slate-50 p-3 sm:col-span-2">
                <p className="text-[10px] font-bold uppercase text-slate-400">Present Address</p>
                <p className="mt-1 font-semibold text-slate-900">
                  {viewingEmployee.presentAddress || '—'}
                </p>
              </div>
              <div className="rounded-xl border border-slate-100 bg-slate-50 p-3 sm:col-span-2">
                <p className="text-[10px] font-bold uppercase text-slate-400">Experience Details</p>
                <p className="mt-1 text-slate-700">{viewingEmployee.experienceDetails || '—'}</p>
              </div>
            </div>

            <div className="flex items-center justify-end gap-2.5 border-t border-slate-100 pt-3">
              <button
                type="button"
                onClick={() => {
                  setViewingEmployee(null)
                  startEdit(viewingEmployee)
                }}
                className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-50"
              >
                Edit Record
              </button>
              <button
                type="button"
                onClick={() => setViewingEmployee(null)}
                className="rounded-xl bg-forest px-4 py-2 text-xs font-semibold text-cream hover:bg-forest/90"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* EDIT EMPLOYEE MODAL */}
      {editingEmployee && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4 animate-fade-overlay">
          <div className="w-full max-w-lg max-h-[92vh] overflow-y-auto rounded-3xl border border-slate-200 bg-white p-6 shadow-2xl space-y-4 animate-modal-pop">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <h3 className="font-display text-xl font-bold text-slate-900">Edit Employee</h3>
                <p className="font-mono text-[10.5px] font-semibold text-emerald-800">
                  {editingEmployee.employeeId} &bull; {editingEmployee.name}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setEditingEmployee(null)}
                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={submitEdit} className="space-y-3 text-xs">
              <div>
                <label className="mb-1 block font-semibold text-slate-700">Employee Name *</label>
                <input
                  type="text"
                  value={editForm.name}
                  onChange={(event) => setEditForm({ ...editForm, name: event.target.value })}
                  className={inputClass}
                />
                {editErrors.name && <p className="mt-1 text-[10px] font-semibold text-rose-600">{editErrors.name}</p>}
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block font-semibold text-slate-700">Role *</label>
                  <select
                    value={editForm.role}
                    onChange={(event) => setEditForm({ ...editForm, role: event.target.value })}
                    className={inputClass}
                  >
                    {employeeRoles.map((role) => (
                      <option key={role} value={role}>{role}</option>
                    ))}
                  </select>
                  {editErrors.role && <p className="mt-1 text-[10px] font-semibold text-rose-600">{editErrors.role}</p>}
                </div>
                <div>
                  <label className="mb-1 block font-semibold text-slate-700">Branch *</label>
                  <select
                    value={editForm.branchId}
                    onChange={(event) => {
                      setEditForm({ ...editForm, branchId: event.target.value })
                      if (editErrors.branchId) {
                        setEditErrors((prev) => ({ ...prev, branchId: undefined }))
                      }
                    }}
                    className={inputClass}
                  >
                    {!isKnownBranchId(editForm.branchId) && editForm.branchId && (
                      <option value={editForm.branchId} disabled>
                        Unmapped / Legacy Branch ({editForm.branchId})
                      </option>
                    )}
                    {branchesList
                      .filter((branch) => branch.id !== 'all')
                      .map((branch) => (
                        <option key={branch.id} value={branch.id}>{branch.name}</option>
                      ))}
                    <option value="all">All Campuses</option>
                  </select>
                  {!isKnownBranchId(editForm.branchId) && editForm.branchId && (
                    <p className="mt-1 text-[10px] font-semibold text-amber-700">
                      This employee has an invalid or unmapped branch ID ({editForm.branchId}). Please select a valid branch.
                    </p>
                  )}
                  {editErrors.branchId && (
                    <p className="mt-1 text-[10px] font-semibold text-rose-600">{editErrors.branchId}</p>
                  )}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block font-semibold text-slate-700">Department *</label>
                  <select
                    value={editForm.departmentId}
                    onChange={(event) => setEditForm({ ...editForm, departmentId: event.target.value })}
                    className={inputClass}
                  >
                    <option value="">Select Department</option>
                    {departments.map((department) => (
                      <option key={department.id} value={department.id}>{department.name}</option>
                    ))}
                  </select>
                  {editErrors.departmentId && <p className="mt-1 text-[10px] font-semibold text-rose-600">{editErrors.departmentId}</p>}
                </div>
                <div>
                  <label className="mb-1 block font-semibold text-slate-700">Designation *</label>
                  <select
                    value={editForm.designationId}
                    onChange={(event) => setEditForm({ ...editForm, designationId: event.target.value })}
                    className={inputClass}
                  >
                    <option value="">Select Designation</option>
                    {designations.map((designation) => (
                      <option key={designation.id} value={designation.id}>{designation.name}</option>
                    ))}
                  </select>
                  {editErrors.designationId && <p className="mt-1 text-[10px] font-semibold text-rose-600">{editErrors.designationId}</p>}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block font-semibold text-slate-700">Mobile *</label>
                  <input
                    type="text"
                    value={editForm.mobile}
                    onChange={(event) => setEditForm({ ...editForm, mobile: event.target.value })}
                    className={inputClass}
                  />
                  {editErrors.mobile && <p className="mt-1 text-[10px] font-semibold text-rose-600">{editErrors.mobile}</p>}
                </div>
                <div>
                  <label className="mb-1 block font-semibold text-slate-700">Joining Date *</label>
                  <input
                    type="date"
                    value={editForm.joiningDate}
                    onChange={(event) => setEditForm({ ...editForm, joiningDate: event.target.value })}
                    className={inputClass}
                  />
                  {editErrors.joiningDate && <p className="mt-1 text-[10px] font-semibold text-rose-600">{editErrors.joiningDate}</p>}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block font-semibold text-slate-700">Email</label>
                  <input
                    type="email"
                    value={editForm.email}
                    onChange={(event) => setEditForm({ ...editForm, email: event.target.value })}
                    className={inputClass}
                  />
                </div>
                <div>
                  <label className="mb-1 block font-semibold text-slate-700">Status</label>
                  <select
                    value={editForm.status}
                    onChange={(event) => setEditForm({ ...editForm, status: event.target.value })}
                    className={inputClass}
                  >
                    <option value="Active">Active</option>
                    <option value="Inactive">Inactive</option>
                  </select>
                </div>
              </div>

              <div className="flex items-center justify-end gap-2.5 border-t border-slate-100 pt-3">
                <button
                  type="button"
                  onClick={() => setEditingEmployee(null)}
                  className="rounded-xl border border-slate-200 px-4 py-2 font-semibold text-slate-600 hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="rounded-xl bg-forest px-5 py-2 font-bold text-cream shadow-xs hover:bg-forest/90"
                >
                  Update Employee
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* DELETE CONFIRMATION */}
      {deletingEmployee && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4 animate-fade-overlay">
          <div className="w-full max-w-sm rounded-3xl border border-slate-200 bg-white p-6 shadow-2xl space-y-4 animate-modal-pop text-center">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-rose-50 text-rose-600 border border-rose-100">
              <Trash2 className="h-6 w-6" />
            </div>
            <div>
              <h3 className="font-display text-lg font-bold text-slate-900">Delete Employee?</h3>
              <p className="mt-1 text-xs leading-relaxed text-slate-500">
                This will permanently remove{' '}
                <strong className="text-slate-900">{deletingEmployee.name}</strong> (
                {deletingEmployee.employeeId}) from the employee list. This action cannot be undone.
              </p>
            </div>
            <div className="flex items-center justify-center gap-2.5 pt-1">
              <button
                type="button"
                onClick={() => setDeletingEmployee(null)}
                className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-50"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={confirmDelete}
                className="rounded-xl bg-rose-600 px-5 py-2 text-xs font-bold text-white shadow-xs hover:bg-rose-700"
              >
                Yes, Delete Employee
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
