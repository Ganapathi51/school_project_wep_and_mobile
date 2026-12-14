import { useEffect, useMemo, useRef, useState } from 'react'
import { Link, useOutletContext } from 'react-router-dom'
import {
  AlertCircle,
  ArrowLeft,
  CheckCircle2,
  Loader2,
  Search,
  ShieldAlert,
  UserCheck,
  UserX,
  X,
} from 'lucide-react'
import { employeeRoles } from '../../data/employeeData'
import { employeeStoreActions, loadEmployeeStore, useEmployeeStore } from '../../data/employeeStore'
import { getAccountStatusStyle, getBranch, getInitials } from '../../lib/employeeUtils'

export function AdminEmployeeDeactivate() {
  const outletCtx = useOutletContext() || {}
  const { employees, departments, designations, branches: storeBranches = [] } = useEmployeeStore()
  const branchesList =
    outletCtx.branchesLoaded && Array.isArray(outletCtx.branchesList) && outletCtx.branchesList.length
      ? outletCtx.branchesList
      : storeBranches

  const [loading, setLoading] = useState(true)
  const [searchTerm, setSearchTerm] = useState('')
  const [roleFilter, setRoleFilter] = useState('All')
  const [departmentFilter, setDepartmentFilter] = useState('All')
  const [branchFilter, setBranchFilter] = useState('all')
  const [statusFilter, setStatusFilter] = useState('All')
  const [selectedIds, setSelectedIds] = useState([])
  const [showConfirm, setShowConfirm] = useState(false)
  const [processing, setProcessing] = useState(false)
  const [feedback, setFeedback] = useState(null)

  const selectAllRef = useRef(null)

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
        (employee.username || '').toLowerCase().includes(query)
      const matchesRole = roleFilter === 'All' || employee.role === roleFilter
      const matchesDepartment =
        departmentFilter === 'All' || employee.departmentId === departmentFilter
      const matchesBranch =
        branchFilter === 'all' || employee.branchId === branchFilter || employee.branchId === 'all'
      const matchesStatus = statusFilter === 'All' || employee.accountStatus === statusFilter
      return matchesSearch && matchesRole && matchesDepartment && matchesBranch && matchesStatus
    })
  }, [employees, searchTerm, roleFilter, departmentFilter, branchFilter, statusFilter])

  const selectableEmployees = filteredEmployees.filter(
    (employee) => employee.accountStatus === 'Active',
  )
  const selectedEmployees = employees.filter((employee) => selectedIds.includes(employee.id))
  const selectedCount = selectedEmployees.length
  const allSelected =
    selectableEmployees.length > 0 &&
    selectableEmployees.every((employee) => selectedIds.includes(employee.id))
  const someSelected = selectableEmployees.some((employee) => selectedIds.includes(employee.id))

  useEffect(() => {
    if (selectAllRef.current) {
      selectAllRef.current.indeterminate = someSelected && !allSelected
    }
  }, [someSelected, allSelected])

  const toggleSelectAll = () => {
    if (allSelected) {
      setSelectedIds((previous) =>
        previous.filter((id) => !selectableEmployees.some((employee) => employee.id === id)),
      )
    } else {
      setSelectedIds((previous) => [
        ...new Set([...previous, ...selectableEmployees.map((employee) => employee.id)]),
      ])
    }
  }

  const toggleOne = (employee) => {
    if (employee.accountStatus !== 'Active') return
    setSelectedIds((previous) =>
      previous.includes(employee.id)
        ? previous.filter((id) => id !== employee.id)
        : [...previous, employee.id],
    )
  }

  const openConfirm = () => {
    if (selectedCount === 0) {
      setFeedback({ type: 'error', message: 'Select at least one employee login to deactivate.' })
      return
    }
    setShowConfirm(true)
  }

  const confirmDeactivation = async () => {
    if (selectedCount === 0) {
      setShowConfirm(false)
      setFeedback({ type: 'error', message: 'No employee logins were selected.' })
      return
    }

    const count = selectedCount
    const ids = [...selectedIds]
    setProcessing(true)

    try {
      await employeeStoreActions.setAccountStatus(ids, 'Deactivated')
      setSelectedIds([])
      setShowConfirm(false)
      setFeedback({
        type: 'success',
        message: `${count} employee login${count > 1 ? 's were' : ' was'} deactivated. Employee records remain unchanged.`,
      })
    } catch (error) {
      setShowConfirm(false)
      setFeedback({
        type: 'error',
        message: error.message || 'Failed to deactivate employee logins.',
      })
    } finally {
      setProcessing(false)
    }
  }

  const activateLogin = async (employee) => {
    try {
      await employeeStoreActions.setAccountStatus([employee.id], 'Active')
      setSelectedIds((previous) => previous.filter((id) => id !== employee.id))
      setFeedback({
        type: 'success',
        message: `Login access for ${employee.name} was activated successfully.`,
      })
    } catch (error) {
      setFeedback({
        type: 'error',
        message: error.message || 'Failed to activate employee login.',
      })
    }
  }

  const resetFilters = () => {
    setSearchTerm('')
    setRoleFilter('All')
    setDepartmentFilter('All')
    setBranchFilter('all')
    setStatusFilter('All')
  }

  const stats = {
    total: employees.length,
    active: employees.filter((employee) => employee.accountStatus === 'Active').length,
    deactivated: employees.filter((employee) => employee.accountStatus === 'Deactivated').length,
  }

  const inputClass =
    'rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-medium text-slate-800 focus:border-emerald-600 focus:bg-white focus:outline-none'

  return (
    <div className="space-y-6 max-w-7xl mx-auto">
      {/* Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <Link
            to="/admin/employee"
            className="mb-2 inline-flex items-center gap-1.5 text-[11px] font-semibold text-emerald-700 hover:text-emerald-900"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Back to Employee List
          </Link>
          <h1 className="font-display text-2xl font-bold text-slate-900 sm:text-3xl">
            Login Deactivate
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            Suspend employee portal logins without deleting employee records.
          </p>
        </div>

        <div className="flex items-center gap-2.5 self-start sm:self-auto">
          <span className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-[11px] font-bold text-slate-600 shadow-2xs">
            Selected: <span className="text-emerald-700">{selectedCount}</span>
          </span>
          <button
            type="button"
            onClick={openConfirm}
            disabled={selectedCount === 0}
            className="inline-flex items-center gap-2 rounded-xl bg-forest px-4 py-2 text-xs font-bold text-cream shadow-xs transition-colors hover:bg-forest/90 disabled:cursor-not-allowed disabled:opacity-40"
          >
            <UserX className="h-4 w-4 text-gold" />
            Deactivate Selected
            {selectedCount > 0 && (
              <span className="rounded-full bg-gold px-1.5 py-0.2 text-[9.5px] font-black text-emerald-950">
                {selectedCount}
              </span>
            )}
          </button>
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

      {/* Info */}
      <div className="flex items-start gap-3 rounded-2xl border border-amber-200 bg-amber-50/70 p-4">
        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-amber-100 text-amber-700 border border-amber-200">
          <ShieldAlert className="h-4 w-4" />
        </div>
        <div>
          <p className="text-xs font-bold text-amber-900">Login access only</p>
          <p className="mt-0.5 text-[11px] leading-relaxed text-amber-800/90">
            Deactivating a login blocks portal sign-in. Employment details, payroll, department and
            designation records stay intact, and access can be restored anytime using Activate Login.
          </p>
        </div>
      </div>

      {/* Summary */}
      <div className="grid grid-cols-3 gap-3">
        <div className="rounded-2xl border border-slate-200/90 bg-white p-3.5 shadow-xs">
          <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Total Logins</p>
          <p className="mt-1 text-xl font-bold text-slate-900">{stats.total}</p>
        </div>
        <div className="rounded-2xl border border-slate-200/90 bg-white p-3.5 shadow-xs">
          <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Active</p>
          <p className="mt-1 text-xl font-bold text-emerald-700">{stats.active}</p>
        </div>
        <div className="rounded-2xl border border-slate-200/90 bg-white p-3.5 shadow-xs">
          <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Deactivated</p>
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
              placeholder="Search by employee name, ID or username..."
              value={searchTerm}
              onChange={(event) => setSearchTerm(event.target.value)}
              className="w-full rounded-xl border border-slate-200 bg-slate-50/70 py-2 pl-10 pr-4 text-xs text-slate-900 placeholder:text-slate-400 focus:border-emerald-600 focus:bg-white focus:outline-none"
            />
          </div>

          <button
            type="button"
            onClick={resetFilters}
            disabled={
              !searchTerm &&
              roleFilter === 'All' &&
              departmentFilter === 'All' &&
              branchFilter === 'all' &&
              statusFilter === 'All'
            }
            className="self-start rounded-xl border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-600 transition-colors hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40 lg:self-auto"
          >
            Reset Filters
          </button>
        </div>

        <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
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

          <select
            value={statusFilter}
            onChange={(event) => setStatusFilter(event.target.value)}
            className={inputClass}
          >
            <option value="All">All Account Statuses</option>
            <option value="Active">Active</option>
            <option value="Deactivated">Deactivated</option>
          </select>
        </div>
      </div>

      {/* Table */}
      <div className="rounded-2xl border border-slate-200/90 bg-white shadow-xs overflow-hidden">
        <div className="flex items-center justify-between border-b border-slate-100 px-4 py-3">
          <h2 className="text-xs font-bold text-slate-800">
            Employee Login Accounts
            <span className="ml-2 rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-bold text-emerald-800 border border-emerald-200">
              {filteredEmployees.length}
            </span>
          </h2>
          <span className="text-[10px] font-medium text-slate-400">
            {selectedCount > 0 ? `${selectedCount} selected` : 'No selection'}
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[1080px] text-left text-xs">
            <thead className="border-b border-slate-200 bg-slate-50 text-[10px] font-bold uppercase tracking-wider text-slate-500">
              <tr>
                <th className="w-10 py-3 pl-4 pr-2">
                  <input
                    ref={selectAllRef}
                    type="checkbox"
                    checked={allSelected}
                    onChange={toggleSelectAll}
                    disabled={selectableEmployees.length === 0}
                    aria-label="Select all employees"
                    className="h-4 w-4 cursor-pointer rounded border-slate-300 text-emerald-700 accent-emerald-700 disabled:cursor-not-allowed disabled:opacity-40"
                  />
                </th>
                <th className="py-3 px-4">Employee ID</th>
                <th className="py-3 px-4">Employee Name</th>
                <th className="py-3 px-4">Role</th>
                <th className="py-3 px-4">Department</th>
                <th className="py-3 px-4">Designation</th>
                <th className="py-3 px-4">Branch</th>
                <th className="py-3 px-4">Username</th>
                <th className="py-3 px-4">Account Status</th>
                <th className="py-3 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-slate-700">
              {loading ? (
                Array.from({ length: 6 }).map((_, index) => (
                  <tr key={index} className="animate-pulse">
                    <td className="py-3.5 pl-4 pr-2"><div className="h-4 w-4 rounded bg-slate-200" /></td>
                    <td className="py-3.5 px-4"><div className="h-3 w-20 rounded bg-slate-200" /></td>
                    <td className="py-3.5 px-4">
                      <div className="flex items-center gap-2.5">
                        <div className="h-8 w-8 rounded-full bg-slate-200" />
                        <div className="h-3 w-28 rounded bg-slate-200" />
                      </div>
                    </td>
                    <td className="py-3.5 px-4"><div className="h-5 w-16 rounded-full bg-slate-200" /></td>
                    <td className="py-3.5 px-4"><div className="h-3 w-24 rounded bg-slate-200" /></td>
                    <td className="py-3.5 px-4"><div className="h-3 w-24 rounded bg-slate-200" /></td>
                    <td className="py-3.5 px-4"><div className="h-3 w-14 rounded bg-slate-200" /></td>
                    <td className="py-3.5 px-4"><div className="h-3 w-24 rounded bg-slate-200" /></td>
                    <td className="py-3.5 px-4"><div className="h-5 w-20 rounded-full bg-slate-200" /></td>
                    <td className="py-3.5 px-4"><div className="ml-auto h-7 w-24 rounded bg-slate-200" /></td>
                  </tr>
                ))
              ) : filteredEmployees.length === 0 ? (
                <tr>
                  <td colSpan="10" className="py-14 text-center">
                    <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-slate-50 text-slate-400 border border-slate-200">
                      <UserX className="h-6 w-6" />
                    </div>
                    <p className="mt-3 text-sm font-semibold text-slate-700">No employees found</p>
                    <p className="mt-1 text-xs text-slate-400">
                      Try a different name, ID, role, department or branch.
                    </p>
                  </td>
                </tr>
              ) : (
                filteredEmployees.map((employee) => {
                  const isSelectable = employee.accountStatus === 'Active'
                  const isChecked = selectedIds.includes(employee.id)
                  return (
                    <tr
                      key={employee.id}
                      onClick={() => toggleOne(employee)}
                      className={`transition-colors ${
                        isSelectable ? 'cursor-pointer hover:bg-slate-50/80' : ''
                      } ${isChecked ? 'bg-emerald-50/50' : ''}`}
                    >
                      <td className="py-3 pl-4 pr-2">
                        <input
                          type="checkbox"
                          checked={isChecked}
                          disabled={!isSelectable}
                          onChange={() => toggleOne(employee)}
                          onClick={(event) => event.stopPropagation()}
                          aria-label={`Select ${employee.name}`}
                          className="h-4 w-4 cursor-pointer rounded border-slate-300 text-emerald-700 accent-emerald-700 disabled:cursor-not-allowed disabled:opacity-40"
                        />
                      </td>
                      <td className="py-3 px-4">
                        <span className="font-mono text-[11px] font-bold text-emerald-800">
                          {employee.employeeId}
                        </span>
                      </td>
                      <td className="py-3 px-4">
                        <div className="flex items-center gap-2.5">
                          <div
                            className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-[10px] font-bold ${employee.avatarColor}`}
                          >
                            {getInitials(employee.name)}
                          </div>
                          <div>
                            <p className="font-semibold text-slate-900">{employee.name}</p>
                            <p className="text-[10px] text-slate-400">{employee.email || '—'}</p>
                          </div>
                        </div>
                      </td>
                      <td className="py-3 px-4">
                        <span className="rounded-full border border-emerald-200 bg-emerald-50 px-2 py-0.5 text-[10px] font-bold text-emerald-800">
                          {employee.role}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-slate-700">{departmentName(employee.departmentId)}</td>
                      <td className="py-3 px-4 text-slate-700">{designationName(employee.designationId)}</td>
                      <td className="py-3 px-4">
                        <span className="font-mono text-[10.5px] font-bold text-slate-600">
                          {getBranch(employee.branchId, branchesList).code}
                        </span>
                      </td>
                      <td className="py-3 px-4 font-mono text-[10.5px] font-semibold text-slate-600">
                        {employee.username || '—'}
                      </td>
                      <td className="py-3 px-4">
                        <span
                          className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[10px] font-bold ${getAccountStatusStyle(employee.accountStatus)}`}
                        >
                          <span
                            className={`h-1.5 w-1.5 rounded-full ${
                              employee.accountStatus === 'Active' ? 'bg-emerald-500' : 'bg-rose-500'
                            }`}
                          />
                          {employee.accountStatus}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-right">
                        {employee.accountStatus === 'Deactivated' ? (
                          <button
                            type="button"
                            onClick={(event) => {
                              event.stopPropagation()
                              activateLogin(employee)
                            }}
                            className="inline-flex items-center gap-1 rounded-lg border border-emerald-300 bg-emerald-50 px-2.5 py-1 text-[10.5px] font-bold text-emerald-800 hover:bg-emerald-100"
                            title="Activate Login"
                          >
                            <UserCheck className="h-3 w-3" /> Activate Login
                          </button>
                        ) : (
                          <span className="text-[10px] font-medium text-slate-400">—</span>
                        )}
                      </td>
                    </tr>
                  )
                })
              )}
            </tbody>
          </table>
        </div>

        {/* Selection Footer */}
        <div className="flex flex-col gap-3 border-t border-slate-100 bg-slate-50/60 px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-[11px] font-medium text-slate-500">
            <span className="font-bold text-slate-700">{selectedCount}</span> employee login
            {selectedCount === 1 ? '' : 's'} selected for deactivation
          </p>
          <button
            type="button"
            onClick={openConfirm}
            disabled={selectedCount === 0}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-forest px-4 py-2 text-xs font-bold text-cream shadow-xs transition-colors hover:bg-forest/90 disabled:cursor-not-allowed disabled:opacity-40"
          >
            <UserX className="h-4 w-4 text-gold" />
            Deactivate Selected
          </button>
        </div>
      </div>

      {/* Confirmation Modal */}
      {showConfirm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4 animate-fade-overlay">
          <div className="w-full max-w-md rounded-3xl border border-slate-200 bg-white p-6 shadow-2xl space-y-4 animate-modal-pop">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-rose-50 text-rose-600 border border-rose-100">
              <ShieldAlert className="h-6 w-6" />
            </div>
            <div className="text-center">
              <h3 className="font-display text-lg font-bold text-slate-900">
                Confirm Login Deactivation
              </h3>
              <p className="mt-1 text-xs leading-relaxed text-slate-500">
                You are about to deactivate{' '}
                <strong className="text-slate-900">
                  {selectedCount} employee login{selectedCount === 1 ? '' : 's'}
                </strong>
                . Selected employees will lose portal access until reactivated.
              </p>
            </div>

            <div className="rounded-xl border border-slate-200 bg-slate-50 p-2">
              <p className="px-1 pb-1 text-[10px] font-bold uppercase tracking-wider text-slate-400">
                Selected Employees
              </p>
              <div className="max-h-36 space-y-1 overflow-y-auto">
                {selectedEmployees.map((employee) => (
                  <div
                    key={employee.id}
                    className="flex items-center justify-between gap-2 rounded-lg bg-white px-2.5 py-1.5 border border-slate-100"
                  >
                    <span className="truncate text-[11px] font-semibold text-slate-800">
                      {employee.name}
                    </span>
                    <span className="shrink-0 font-mono text-[10px] font-bold text-slate-500">
                      {employee.employeeId}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            <div className="rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-center text-[10.5px] font-semibold text-amber-800">
              Login access only &bull; Employee records stay intact
            </div>

            <div className="flex items-center justify-center gap-2.5 pt-1">
              <button
                type="button"
                onClick={() => setShowConfirm(false)}
                disabled={processing}
                className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-600 transition-colors hover:bg-slate-50 disabled:opacity-50"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={confirmDeactivation}
                disabled={processing}
                className="inline-flex items-center gap-2 rounded-xl bg-rose-600 px-5 py-2 text-xs font-bold text-white shadow-xs transition-colors hover:bg-rose-700 disabled:opacity-70"
              >
                {processing ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" /> Deactivating...
                  </>
                ) : (
                  'Confirm Deactivation'
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
