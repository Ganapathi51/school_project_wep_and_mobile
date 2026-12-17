import { useCallback, useEffect, useMemo, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import {
  CheckSquare,
  Loader2,
  Pencil,
  Plus,
  RotateCcw,
  Save,
  Search,
  ShieldCheck,
  SlidersHorizontal,
  UserCheck,
  Users,
} from 'lucide-react'
import { PortalUsersManager } from '../../../components/admin/PortalUsersManager'
import {
  Field,
  Modal,
  PageHeader,
  Panel,
  SummaryCard,
  ToastHost,
  inputClass,
  selectClass,
  useToast,
} from '../academic/AcademicUI'
import { SectionCard, SettingsTabs } from './SettingsUI'
import { ADMIN_MODULE_OPTIONS, ROLE_LABELS } from '../../../lib/roles'
import { parseJsonResponse } from '../../../lib/utils'
import {
  addRole,
  saveRolePermissions,
  updateRole,
  useSettingsStore,
} from '../../../data/settingsStore'
import {
  emptyPermissions,
  normalizeRolePermissionsMatrix,
  permissionActions,
  permissionModules,
} from '../../../data/settingsData'

const roleModalBlank = { name: '', description: '' }

function groupAssignableModules() {
  const groups = []
  const byGroup = new Map()
  for (const mod of ADMIN_MODULE_OPTIONS) {
    if (!byGroup.has(mod.group)) {
      const entry = { name: mod.group, items: [] }
      byGroup.set(mod.group, entry)
      groups.push(entry)
    }
    byGroup.get(mod.group).items.push(mod)
  }
  return groups
}

function sameModuleSet(a = [], b = []) {
  const sa = [...new Set(a)].sort()
  const sb = [...new Set(b)].sort()
  return sa.length === sb.length && sa.every((val, idx) => val === sb[idx])
}

export function RolePermission() {
  const { roles, hydrated } = useSettingsStore()
  const toast = useToast()
  const [searchParams, setSearchParams] = useSearchParams()

  const urlMode = searchParams.get('mode') === 'individual' ? 'individual' : 'role'
  const urlUserId = searchParams.get('userId') || ''

  const [permissionMode, setPermissionMode] = useState(urlMode)

  // Role-Based state
  const [selectedRoleId, setSelectedRoleId] = useState(roles[0]?.id || '')
  const [draft, setDraft] = useState(() => clonePermissions(roles[0]))
  const [roleModal, setRoleModal] = useState({ open: false, editing: null })
  const [roleForm, setRoleForm] = useState(roleModalBlank)
  const [errors, setErrors] = useState({})

  // Individual Staff state
  const [portalUsers, setPortalUsers] = useState([])
  const [employeesList, setEmployeesList] = useState([])
  const [branches, setBranches] = useState([])
  const [usersLoading, setUsersLoading] = useState(false)
  const [selectedBranchFilter, setSelectedBranchFilter] = useState('')
  const [selectedRoleFilter, setSelectedRoleFilter] = useState('')
  const [staffSearch, setStaffSearch] = useState('')
  const [selectedUserId, setSelectedUserId] = useState('')
  const [userDraftModules, setUserDraftModules] = useState([])
  const [savingIndividual, setSavingIndividual] = useState(false)
  const [usersRefreshKey, setUsersRefreshKey] = useState(0)

  const moduleGroups = useMemo(() => groupAssignableModules(), [])

  const loadPortalData = useCallback(async () => {
    setUsersLoading(true)
    try {
      const [usersRes, branchesRes, empRes] = await Promise.all([
        fetch('/api/users', { credentials: 'same-origin' }),
        fetch('/api/branches', { credentials: 'same-origin' }),
        fetch('/api/employees/bootstrap', { credentials: 'same-origin' }),
      ])
      if (usersRes.ok) {
        const uData = await parseJsonResponse(usersRes)
        if (Array.isArray(uData?.users)) setPortalUsers(uData.users)
      }
      if (branchesRes.ok) {
        const bData = await parseJsonResponse(branchesRes)
        if (Array.isArray(bData?.branches)) setBranches(bData.branches)
      }
      if (empRes.ok) {
        const eData = await parseJsonResponse(empRes)
        if (Array.isArray(eData?.employees)) setEmployeesList(eData.employees)
      }
    } catch {
      // Ignore transient network errors.
    } finally {
      setUsersLoading(false)
    }
  }, [])

  useEffect(() => {
    loadPortalData()
  }, [loadPortalData])

  useEffect(() => {
    setPermissionMode(urlMode)
    if (urlMode === 'individual' && urlUserId) {
      document.querySelector('main')?.scrollTo({ top: 0, behavior: 'smooth' })
    }
  }, [urlMode, urlUserId])

  const employeeCodeById = useMemo(() => {
    const map = new Map()
    for (const emp of employeesList) {
      if (emp?.id) map.set(String(emp.id), emp.employeeId || '')
    }
    return map
  }, [employeesList])

  const manageableUsers = useMemo(() => {
    const seen = new Set()
    const list = []
    for (const u of portalUsers) {
      if (!u || u.role === 'super_admin') continue
      const key = String(u.id)
      if (seen.has(key)) continue
      seen.add(key)
      list.push({
        ...u,
        employeeCode: u.employeeId ? (employeeCodeById.get(String(u.employeeId)) || '') : '',
      })
    }
    return list
  }, [portalUsers, employeeCodeById])

  const availableBranchOptions = useMemo(
    () => (branches || []).filter((b) => b && String(b.id) !== 'all'),
    [branches],
  )

  const staffRoleOptions = useMemo(() => {
    const opts = []
    const seen = new Set()
    for (const r of roles || []) {
      const code = r?.portalRole
      if (!code || code === 'super_admin' || seen.has(code)) continue
      seen.add(code)
      opts.push({
        value: code,
        label: code === 'admin' ? 'Branch Admin' : (r.name || ROLE_LABELS[code] || code),
      })
    }
    for (const u of manageableUsers) {
      if (u.role && u.role !== 'super_admin' && !seen.has(u.role)) {
        seen.add(u.role)
        opts.push({
          value: u.role,
          label: ROLE_LABELS[u.role] || u.role,
        })
      }
    }
    return opts
  }, [roles, manageableUsers])

  const filteredStaffUsers = useMemo(() => {
    if (!selectedBranchFilter || !selectedRoleFilter) return []
    const query = staffSearch.trim().toLowerCase()
    return manageableUsers.filter((u) => {
      if (String(u.branchId) !== String(selectedBranchFilter)) return false
      if (u.role !== selectedRoleFilter) return false
      if (!query) return true
      const name = String(u.displayName || '').toLowerCase()
      const email = String(u.email || '').toLowerCase()
      const empCode = String(u.employeeCode || '').toLowerCase()
      const empInternal = String(u.employeeId || '').toLowerCase()
      return (
        name.includes(query) ||
        email.includes(query) ||
        empCode.includes(query) ||
        empInternal.includes(query)
      )
    })
  }, [manageableUsers, selectedBranchFilter, selectedRoleFilter, staffSearch])

  useEffect(() => {
    if (!urlUserId || !manageableUsers.length) return
    const matched = manageableUsers.find((u) => String(u.id) === String(urlUserId))
    if (matched) {
      setSelectedBranchFilter(String(matched.branchId || ''))
      setSelectedRoleFilter(matched.role || '')
      setStaffSearch('')
      setSelectedUserId(String(matched.id))
      setUserDraftModules(
        Array.isArray(matched.allowedModules) ? [...matched.allowedModules] : [],
      )
    }
  }, [manageableUsers, urlUserId])

  const selectedUser = useMemo(
    () => filteredStaffUsers.find((u) => String(u.id) === String(selectedUserId)) || null,
    [filteredStaffUsers, selectedUserId],
  )

  useEffect(() => {
    if (selectedUser) {
      setUserDraftModules(
        Array.isArray(selectedUser.allowedModules) ? [...selectedUser.allowedModules] : [],
      )
    } else {
      setUserDraftModules([])
    }
  }, [selectedUser?.id, selectedUser?.allowedModules])

  const branchNameMap = useMemo(() => {
    const map = new Map()
    for (const b of branches) {
      if (b && b.id != null) map.set(String(b.id), b.name || `Branch ${b.id}`)
    }
    return map
  }, [branches])

  const formatBranch = (branchId) => {
    if (branchId === 'all') return 'All Branches'
    return branchNameMap.get(String(branchId)) || `Branch ${branchId}`
  }

  const formatUserRole = (roleCode) => ROLE_LABELS[roleCode] || roleCode

  const roleUserCounts = useMemo(() => {
    const counts = {}
    for (const u of portalUsers) {
      counts[u.role] = (counts[u.role] || 0) + 1
    }
    return counts
  }, [portalUsers])

  const role = roles.find((item) => item.id === selectedRoleId) || roles[0]
  const isProtectedSuperAdminRole = Boolean(
    role && (role.portalRole === 'super_admin' || role.id === 'role-super-admin'),
  )

  useEffect(() => {
    if (hydrated && role) {
      setDraft(clonePermissions(role))
    }
  }, [hydrated, role?.id])

  function clonePermissions(target) {
    return normalizeRolePermissionsMatrix(target?.permissions || emptyPermissions())
  }

  const switchMode = (nextMode) => {
    setPermissionMode(nextMode)
    const nextParams = new URLSearchParams(searchParams)
    if (nextMode === 'individual') {
      nextParams.set('mode', 'individual')
      if (selectedUserId) nextParams.set('userId', selectedUserId)
    } else {
      nextParams.delete('mode')
      nextParams.delete('userId')
    }
    setSearchParams(nextParams, { replace: true })
  }

  const handleBranchFilterChange = (nextBranch) => {
    setSelectedBranchFilter(nextBranch)
    setSelectedRoleFilter('')
    setSelectedUserId('')
    if (urlUserId) {
      const nextParams = new URLSearchParams(searchParams)
      nextParams.set('mode', 'individual')
      nextParams.delete('userId')
      setSearchParams(nextParams, { replace: true })
    }
  }

  const handleRoleFilterChange = (nextRole) => {
    setSelectedRoleFilter(nextRole)
    setSelectedUserId('')
    if (urlUserId) {
      const nextParams = new URLSearchParams(searchParams)
      nextParams.set('mode', 'individual')
      nextParams.delete('userId')
      setSearchParams(nextParams, { replace: true })
    }
  }

  const handleStaffSearchChange = (nextSearch) => {
    setStaffSearch(nextSearch)
  }

  const handleSelectIndividualUser = (userId) => {
    setSelectedUserId(userId)
    const nextParams = new URLSearchParams(searchParams)
    nextParams.set('mode', 'individual')
    if (userId) {
      nextParams.set('userId', userId)
    } else {
      nextParams.delete('userId')
    }
    setSearchParams(nextParams, { replace: true })
  }

  const handleRoleChange = (roleId) => {
    const nextRole = roles.find((item) => item.id === roleId)
    setSelectedRoleId(roleId)
    setDraft(clonePermissions(nextRole))
  }

  const toggleCell = (moduleId, action) => {
    if (isProtectedSuperAdminRole) return
    setDraft((prev) => ({
      ...prev,
      [moduleId]: { ...prev[moduleId], [action]: !prev[moduleId][action] },
    }))
  }

  const toggleModule = (moduleId) => {
    if (isProtectedSuperAdminRole) return
    setDraft((prev) => {
      const all = permissionActions.every((action) => prev[moduleId][action])
      return {
        ...prev,
        [moduleId]: permissionActions.reduce((acc, action) => {
          acc[action] = !all
          return acc
        }, {}),
      }
    })
  }

  const selectAll = (value) => {
    if (isProtectedSuperAdminRole) return
    setDraft(
      permissionModules.reduce((acc, mod) => {
        acc[mod.id] = permissionActions.reduce((p, action) => {
          p[action] = value
          return p
        }, {})
        return acc
      }, {}),
    )
  }

  const grantedCount = useMemo(
    () =>
      permissionModules.reduce(
        (total, mod) => total + permissionActions.filter((action) => draft[mod.id]?.[action]).length,
        0,
      ),
    [draft],
  )

  const dirty = useMemo(() => {
    if (!role) return false
    return JSON.stringify(draft) !== JSON.stringify(clonePermissions(role))
  }, [draft, role])

  const openAddRole = () => {
    setRoleForm(roleModalBlank)
    setErrors({})
    setRoleModal({ open: true, editing: null })
  }

  const openEditRole = () => {
    if (!role) return
    setRoleForm({ name: role.name, description: role.description || '' })
    setErrors({})
    setRoleModal({ open: true, editing: role })
  }

  const saveRoleDetails = () => {
    const nextErrors = {}
    const name = roleForm.name.trim()
    if (!name) nextErrors.name = 'Role name is required'
    const duplicate = roles.some(
      (item) => item.name.toLowerCase() === name.toLowerCase() && item.id !== roleModal.editing?.id,
    )
    if (name && duplicate) nextErrors.name = 'A role with this name already exists'
    setErrors(nextErrors)
    if (Object.keys(nextErrors).length) return

    if (roleModal.editing) {
      updateRole(roleModal.editing.id, { name, description: roleForm.description })
      toast.show('Role details updated')
    } else {
      const created = addRole({ name, description: roleForm.description, permissions: emptyPermissions() })
      if (created) {
        setSelectedRoleId(created.id)
        setDraft(clonePermissions({ permissions: created.permissions }))
      }
      toast.show('New role added')
    }
    setRoleModal({ open: false, editing: null })
  }

  const handleSaveRole = () => {
    if (!role) return
    if (isProtectedSuperAdminRole) {
      toast.show('Super Admin access is protected and always has full access.', 'warning')
      return
    }
    saveRolePermissions(role.id, draft)
    toast.show(`Role permissions saved for ${role.name}. Users without individual overrides will follow this setting.`)
    setTimeout(() => {
      loadPortalData()
      setUsersRefreshKey((k) => k + 1)
    }, 350)
  }

  const handleResetRole = () => {
    setDraft(clonePermissions(role))
    toast.show('Permissions reset to the last saved state', 'warning')
  }

  // Individual Staff Permission helpers
  const toggleUserModule = (modId) => {
    setUserDraftModules((prev) =>
      prev.includes(modId) ? prev.filter((id) => id !== modId) : [...prev, modId],
    )
  }

  const individualDirty = useMemo(() => {
    if (!selectedUser) return false
    return !sameModuleSet(userDraftModules, selectedUser.allowedModules || [])
  }, [userDraftModules, selectedUser])

  const handleSaveIndividual = async () => {
    if (!selectedUser) return
    setSavingIndividual(true)
    try {
      const response = await fetch(`/api/users/${encodeURIComponent(selectedUser.id)}/permissions`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'same-origin',
        body: JSON.stringify({ allowedModules: userDraftModules }),
      })
      const data = await parseJsonResponse(response)
      if (!response.ok) throw new Error(data.message || 'Could not update staff permissions')
      toast.show(`Individual permissions saved for ${selectedUser.displayName || selectedUser.email}`)
      await loadPortalData()
      setUsersRefreshKey((k) => k + 1)
    } catch (error) {
      toast.show(error.message || 'Could not update staff permissions', 'warning')
    } finally {
      setSavingIndividual(false)
    }
  }

  const handleResetToRoleDefault = async () => {
    if (!selectedUser) return
    setSavingIndividual(true)
    try {
      const response = await fetch(`/api/users/${encodeURIComponent(selectedUser.id)}/permissions`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'same-origin',
        body: JSON.stringify({ resetToRoleDefault: true }),
      })
      const data = await parseJsonResponse(response)
      if (!response.ok) throw new Error(data.message || 'Could not reset to role default')
      toast.show(`${selectedUser.displayName || selectedUser.email} now follows the ${formatUserRole(selectedUser.role)} role default`)
      await loadPortalData()
      setUsersRefreshKey((k) => k + 1)
    } catch (error) {
      toast.show(error.message || 'Could not reset to role default', 'warning')
    } finally {
      setSavingIndividual(false)
    }
  }

  const displayedRoleUserCount = useMemo(() => {
    if (!role) return 0
    if (role.portalRole && roleUserCounts[role.portalRole] !== undefined) {
      return roleUserCounts[role.portalRole]
    }
    return role.users || 0
  }, [role, roleUserCounts])

  return (
    <div className="mx-auto max-w-7xl space-y-4">
      <ToastHost toasts={toast.toasts} remove={toast.remove} />
      <PageHeader
        icon={ShieldCheck}
        title="Role Permission"
        subtitle="Manage role-based default permissions and individual staff module overrides"
      >
        {permissionMode === 'role' ? (
          <>
            <button type="button" onClick={openAddRole} className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50 cursor-pointer">
              <Plus className="h-4 w-4" /> Add Role
            </button>
            <button type="button" onClick={openEditRole} className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50 cursor-pointer">
              <Pencil className="h-4 w-4" /> Edit Role
            </button>
            <button
              type="button"
              onClick={handleSaveRole}
              disabled={isProtectedSuperAdminRole}
              className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-800 px-3.5 py-2 text-xs font-bold text-white hover:bg-emerald-700 disabled:opacity-50 cursor-pointer"
            >
              <Save className="h-4 w-4" /> Save Role Permissions
            </button>
          </>
        ) : (
          <button
            type="button"
            disabled={!selectedUser || savingIndividual}
            onClick={handleSaveIndividual}
            className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-800 px-3.5 py-2 text-xs font-bold text-white hover:bg-emerald-700 disabled:opacity-50 cursor-pointer"
          >
            <Save className="h-4 w-4" /> {savingIndividual ? 'Saving...' : 'Save Individual Permissions'}
          </button>
        )}
      </PageHeader>

      <SettingsTabs />

      {/* Permission Mode Switcher */}
      <Panel className="p-3">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="text-xs font-bold text-slate-900">Permission Management Mode</p>
            <p className="text-[11px] text-slate-500">
              Role-based permissions set the default for each role. Individual staff permissions override role defaults for that staff member only.
            </p>
          </div>
          <div className="inline-flex rounded-xl border border-slate-200 bg-slate-100 p-1 self-start sm:self-auto">
            <button
              type="button"
              onClick={() => switchMode('role')}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-bold transition-colors cursor-pointer ${
                permissionMode === 'role'
                  ? 'bg-emerald-800 text-white shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Users className="h-3.5 w-3.5" /> Role-Based Permissions
            </button>
            <button
              type="button"
              onClick={() => switchMode('individual')}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-bold transition-colors cursor-pointer ${
                permissionMode === 'individual'
                  ? 'bg-emerald-800 text-white shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <UserCheck className="h-3.5 w-3.5" /> Individual Staff Permissions
            </button>
          </div>
        </div>
      </Panel>

      {permissionMode === 'individual' ? (
        <div className="space-y-4">
          <div className="grid gap-4 lg:grid-cols-4">
            <div className="lg:col-span-3">
              <Panel className="p-4 space-y-4">
                <div className="grid gap-3 sm:grid-cols-2">
                  <Field label="Branch" required>
                    <select
                      className={selectClass}
                      value={selectedBranchFilter}
                      onChange={(e) => handleBranchFilterChange(e.target.value)}
                      disabled={usersLoading}
                    >
                      <option value="">Select Branch</option>
                      {availableBranchOptions.map((b) => (
                        <option key={b.id} value={String(b.id)}>
                          {b.name}
                        </option>
                      ))}
                    </select>
                  </Field>

                  <Field label="Staff Role" required>
                    <select
                      className={selectClass}
                      value={selectedRoleFilter}
                      onChange={(e) => handleRoleFilterChange(e.target.value)}
                      disabled={!selectedBranchFilter || usersLoading}
                    >
                      <option value="">
                        {!selectedBranchFilter ? 'Select a branch first' : 'Select Role'}
                      </option>
                      {staffRoleOptions.map((r) => (
                        <option key={r.value} value={r.value}>
                          {r.label}
                        </option>
                      ))}
                    </select>
                  </Field>
                </div>

                <div className="space-y-2 border-t border-slate-100 pt-3">
                  <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
                    <div className="sm:flex-1 space-y-2">
                      <Field label="Staff Member">
                        <div className="relative mb-2">
                          <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
                          <input
                            type="text"
                            value={staffSearch}
                            onChange={(e) => handleStaffSearchChange(e.target.value)}
                            placeholder="Search by name, email, or employee ID"
                            className={`${inputClass} pl-8`}
                          />
                        </div>
                        <select
                          className={selectClass}
                          value={selectedUser ? String(selectedUser.id) : ''}
                          onChange={(e) => handleSelectIndividualUser(e.target.value)}
                          disabled={usersLoading || !selectedBranchFilter || !selectedRoleFilter || filteredStaffUsers.length === 0}
                        >
                          {usersLoading ? (
                            <option value="">Loading staff accounts...</option>
                          ) : !selectedBranchFilter ? (
                            <option value="">Select a branch first</option>
                          ) : !selectedRoleFilter ? (
                            <option value="">Select a staff role first</option>
                          ) : filteredStaffUsers.length === 0 ? (
                            <option value="">No matching staff members found</option>
                          ) : (
                            <>
                              <option value="">Select Staff Member ({filteredStaffUsers.length} available)</option>
                              {filteredStaffUsers.map((u) => (
                                <option key={u.id} value={String(u.id)}>
                                  {u.displayName || u.email} · {u.email}{u.employeeCode ? ` · ${u.employeeCode}` : ''} {u.hasCustomPermissions ? '[Custom Override]' : '[Role Default]'}
                                </option>
                              ))}
                            </>
                          )}
                        </select>
                      </Field>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        disabled={!selectedUser}
                        onClick={() => setUserDraftModules(ADMIN_MODULE_OPTIONS.map((m) => m.id))}
                        className="rounded-lg border border-emerald-200 bg-emerald-50 px-2.5 py-1.5 text-[10px] font-bold text-emerald-800 hover:bg-emerald-100 disabled:opacity-50 cursor-pointer"
                      >
                        Select All
                      </button>
                      <button
                        type="button"
                        disabled={!selectedUser}
                        onClick={() => setUserDraftModules([])}
                        className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-[10px] font-bold text-slate-600 hover:bg-slate-50 disabled:opacity-50 cursor-pointer"
                      >
                        Clear All
                      </button>
                      <button
                        type="button"
                        disabled={!selectedUser || !selectedUser.hasCustomPermissions || savingIndividual}
                        onClick={handleResetToRoleDefault}
                        className="inline-flex items-center gap-1 rounded-lg border border-amber-200 bg-amber-50 px-2.5 py-1.5 text-[10px] font-bold text-amber-800 hover:bg-amber-100 disabled:opacity-50 cursor-pointer"
                      >
                        <RotateCcw className="h-3 w-3" /> Use Role Default
                      </button>
                    </div>
                  </div>

                  {usersLoading && (
                    <p className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-slate-500">
                      <Loader2 className="h-3.5 w-3.5 animate-spin text-emerald-700" /> Loading staff members...
                    </p>
                  )}

                  {!usersLoading && selectedBranchFilter && selectedRoleFilter && filteredStaffUsers.length === 0 && (
                    <p className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-[11px] font-semibold text-slate-600">
                      No matching staff members found for the selected branch, role, and search query.
                    </p>
                  )}
                </div>

                {selectedUser && (
                  <div className="grid gap-3 rounded-xl border border-slate-200/80 bg-slate-50/70 p-3 text-xs sm:grid-cols-2 lg:grid-cols-5">
                    <div>
                      <span className="block text-[10px] font-bold uppercase tracking-wide text-slate-400">Name</span>
                      <span className="font-semibold text-slate-900">{selectedUser.displayName || '—'}</span>
                    </div>
                    <div>
                      <span className="block text-[10px] font-bold uppercase tracking-wide text-slate-400">Email</span>
                      <span className="font-mono text-[11px] font-semibold text-slate-800 break-all">{selectedUser.email}</span>
                    </div>
                    <div>
                      <span className="block text-[10px] font-bold uppercase tracking-wide text-slate-400">Employee ID</span>
                      <span className="font-mono text-[11px] font-semibold text-slate-900">{selectedUser.employeeCode || selectedUser.employeeId || '—'}</span>
                    </div>
                    <div>
                      <span className="block text-[10px] font-bold uppercase tracking-wide text-slate-400">Role</span>
                      <span className="font-semibold text-slate-900">{formatUserRole(selectedUser.role)}</span>
                    </div>
                    <div>
                      <span className="block text-[10px] font-bold uppercase tracking-wide text-slate-400">Branch</span>
                      <span className="font-semibold text-slate-900">{formatBranch(selectedUser.branchId)}</span>
                    </div>
                  </div>
                )}

                {individualDirty && (
                  <p className="rounded-lg bg-amber-50 px-2.5 py-1.5 text-[10px] font-semibold text-amber-700">
                    You have unsaved individual permission changes for {selectedUser?.displayName || selectedUser?.email}.
                  </p>
                )}
              </Panel>
            </div>

            <SummaryCard
              label="Permission Scope"
              value={selectedUser ? (selectedUser.hasCustomPermissions ? 'Custom Override' : 'Role Default') : '—'}
              hint={
                selectedUser
                  ? `${userDraftModules.length} of ${ADMIN_MODULE_OPTIONS.length} modules enabled · Only affects this user`
                  : 'Select a staff member'
              }
              tone={selectedUser?.hasCustomPermissions ? 'amber' : 'emerald'}
              icon={SlidersHorizontal}
            />
          </div>

          <Panel>
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 px-4 py-3">
              <div className="flex items-center gap-2">
                <CheckSquare className="h-4 w-4 text-emerald-800" />
                <h2 className="text-sm font-bold text-slate-900">
                  Individual Module Access {selectedUser ? `— ${selectedUser.displayName || selectedUser.email}` : ''}
                </h2>
              </div>
              <span className="text-[10.5px] font-semibold text-slate-500">
                Changes apply only to this user and override {selectedUser ? formatUserRole(selectedUser.role) : 'role'} defaults
              </span>
            </div>

            {!selectedUser ? (
              <div className="px-4 py-8 text-center text-xs text-slate-500">
                {usersLoading
                  ? 'Loading staff accounts...'
                  : !selectedBranchFilter
                    ? 'Step 1: Select a branch above to load available staff roles and members.'
                    : !selectedRoleFilter
                      ? 'Step 2: Select a staff role above to filter matching staff members.'
                      : filteredStaffUsers.length === 0
                        ? 'No staff members match the selected branch, role, and search criteria.'
                        : 'Step 3: Select a staff member above to view and customize their permissions.'}
              </div>
            ) : (
              <div className="p-4 grid gap-4 sm:grid-cols-2">
                {moduleGroups.map((group) => (
                  <div key={group.name} className="rounded-xl border border-slate-200/80 bg-slate-50/40 p-3.5 space-y-2">
                    <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                      {group.name}
                    </p>
                    <div className="space-y-1">
                      {group.items.map((mod) => {
                        const checked = userDraftModules.includes(mod.id)
                        const roleDefaultHas = Array.isArray(selectedUser.roleDefaultModules)
                          ? selectedUser.roleDefaultModules.includes(mod.id)
                          : false
                        const differsFromRole = checked !== roleDefaultHas
                        return (
                          <label
                            key={mod.id}
                            className="flex items-center justify-between gap-2 rounded-lg bg-white px-2.5 py-2 text-xs font-medium text-slate-700 border border-slate-100 hover:border-emerald-200 cursor-pointer"
                          >
                            <span className="flex items-center gap-2">
                              <input
                                type="checkbox"
                                checked={checked}
                                onChange={() => toggleUserModule(mod.id)}
                                className="h-3.5 w-3.5 rounded border-slate-300 accent-emerald-700"
                              />
                              <span>{mod.label}</span>
                            </span>
                            {differsFromRole ? (
                              <span className="rounded-full bg-amber-50 border border-amber-200 px-2 py-0.5 text-[9.5px] font-bold text-amber-700">
                                {checked ? 'Added Override' : 'Removed Override'}
                              </span>
                            ) : (
                              <span className="text-[9.5px] font-medium text-slate-400">
                                Role: {roleDefaultHas ? 'On' : 'Off'}
                              </span>
                            )}
                          </label>
                        )
                      })}
                    </div>
                  </div>
                ))}
              </div>
            )}

            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 px-4 py-3">
              <p className="text-[10px] text-slate-400">
                Individual overrides stay intact even if the parent role permissions are updated later.
              </p>
              <div className="flex gap-2">
                <button
                  type="button"
                  disabled={!selectedUser}
                  onClick={() => setUserDraftModules(Array.isArray(selectedUser?.allowedModules) ? [...selectedUser.allowedModules] : [])}
                  className="rounded-xl border border-slate-200 px-3.5 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50 disabled:opacity-50 cursor-pointer"
                >
                  Discard Changes
                </button>
                <button
                  type="button"
                  disabled={!selectedUser || savingIndividual}
                  onClick={handleSaveIndividual}
                  className="rounded-xl bg-emerald-800 px-4 py-2 text-xs font-bold text-white hover:bg-emerald-700 disabled:opacity-50 cursor-pointer"
                >
                  {savingIndividual ? 'Saving...' : 'Save Individual Permissions'}
                </button>
              </div>
            </div>
          </Panel>
        </div>
      ) : (
        <>
          <div className="grid gap-4 lg:grid-cols-4">
            <div className="lg:col-span-3">
              <Panel className="p-4">
                <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
                  <Field label="Select Role" className="sm:max-w-xs">
                    <select className={selectClass} value={role?.id || ''} onChange={(e) => handleRoleChange(e.target.value)}>
                      {roles.map((item) => (
                        <option key={item.id} value={item.id}>{item.name}</option>
                      ))}
                    </select>
                  </Field>
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      disabled={isProtectedSuperAdminRole}
                      onClick={() => selectAll(true)}
                      className="rounded-lg border border-emerald-200 bg-emerald-50 px-2.5 py-1.5 text-[10px] font-bold text-emerald-800 hover:bg-emerald-100 disabled:opacity-50 cursor-pointer"
                    >
                      Select All
                    </button>
                    <button
                      type="button"
                      disabled={isProtectedSuperAdminRole}
                      onClick={() => selectAll(false)}
                      className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-[10px] font-bold text-slate-600 hover:bg-slate-50 disabled:opacity-50 cursor-pointer"
                    >
                      Deselect All
                    </button>
                    <button
                      type="button"
                      disabled={isProtectedSuperAdminRole}
                      onClick={handleResetRole}
                      className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-[10px] font-bold text-slate-600 hover:bg-slate-50 disabled:opacity-50 cursor-pointer"
                    >
                      <RotateCcw className="h-3 w-3" /> Reset
                    </button>
                  </div>
                </div>
                {isProtectedSuperAdminRole && (
                  <p className="mt-2 rounded-lg bg-emerald-50 border border-emerald-200 px-2.5 py-1.5 text-[10px] font-semibold text-emerald-800">
                    Super Admin access is protected and always has full access to all modules.
                  </p>
                )}
                {dirty && !isProtectedSuperAdminRole && (
                  <p className="mt-2 rounded-lg bg-amber-50 px-2.5 py-1.5 text-[10px] font-semibold text-amber-700">
                    You have unsaved permission changes.
                  </p>
                )}
              </Panel>
            </div>
            <SummaryCard
              label="Role Details"
              value={role?.name || '—'}
              hint={`${displayedRoleUserCount} assigned users · ${grantedCount} of ${permissionModules.length * permissionActions.length} permissions`}
              tone="emerald"
              icon={Users}
            />
          </div>

          <Panel>
            <div className="flex items-center gap-2 border-b border-slate-100 px-4 py-3">
              <CheckSquare className="h-4 w-4 text-emerald-800" />
              <h2 className="text-sm font-bold text-slate-900">Permission Matrix — {role?.name}</h2>
              <span className="ml-auto text-[10px] font-semibold text-slate-400">
                Applies by default to users in this role without individual overrides
              </span>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 text-[10px] font-bold uppercase tracking-wider text-slate-500">
                  <tr>
                    <th className="px-4 py-3">Module</th>
                    {permissionActions.map((action) => (
                      <th key={action} className="px-3 py-3 text-center capitalize">{action}</th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {permissionModules.map((mod) => {
                    const cells = draft[mod.id] || {}
                    const all = permissionActions.every((action) => cells[action])
                    const some = permissionActions.some((action) => cells[action])
                    return (
                      <tr key={mod.id} className="hover:bg-slate-50/70">
                        <td className="px-4 py-2.5">
                          <label className="flex items-center gap-2 font-semibold text-slate-700">
                            <input
                              type="checkbox"
                              checked={all}
                              disabled={isProtectedSuperAdminRole}
                              ref={(element) => {
                                if (element) element.indeterminate = some && !all
                              }}
                              onChange={() => toggleModule(mod.id)}
                              className="h-3.5 w-3.5 rounded border-slate-300 accent-emerald-700"
                            />
                            {mod.name}
                          </label>
                        </td>
                        {permissionActions.map((action) => (
                          <td key={action} className="px-3 py-2.5 text-center">
                            <input
                              type="checkbox"
                              checked={Boolean(cells[action])}
                              disabled={isProtectedSuperAdminRole}
                              onChange={() => toggleCell(mod.id, action)}
                              aria-label={`${mod.name} ${action}`}
                              className="h-3.5 w-3.5 rounded border-slate-300 accent-emerald-700"
                            />
                          </td>
                        ))}
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 px-4 py-3">
              <p className="text-[10px] text-slate-400">
                Role permissions are saved in the MariaDB database. Users with individual overrides keep their custom settings.
              </p>
              <div className="flex gap-2">
                <button
                  type="button"
                  disabled={isProtectedSuperAdminRole}
                  onClick={handleResetRole}
                  className="rounded-xl border border-slate-200 px-3.5 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50 disabled:opacity-50 cursor-pointer"
                >
                  Reset Permissions
                </button>
                <button
                  type="button"
                  disabled={isProtectedSuperAdminRole}
                  onClick={handleSaveRole}
                  className="rounded-xl bg-emerald-800 px-4 py-2 text-xs font-bold text-white hover:bg-emerald-700 disabled:opacity-50 cursor-pointer"
                >
                  Save Role Permissions
                </button>
              </div>
            </div>
          </Panel>

          <SectionCard icon={Users} title="Role Details" description="Summary of the selected role and its configuration.">
            {role ? (
              <div className="grid gap-3 text-xs text-slate-600 sm:grid-cols-2 lg:grid-cols-4">
                <p><span className="block text-[10px] font-bold uppercase tracking-wide text-slate-400">Role Name</span>{role.name}</p>
                <p><span className="block text-[10px] font-bold uppercase tracking-wide text-slate-400">Assigned Users</span>{displayedRoleUserCount} users</p>
                <p><span className="block text-[10px] font-bold uppercase tracking-wide text-slate-400">Modules with Access</span>{permissionModules.filter((mod) => permissionActions.some((action) => draft[mod.id]?.[action])).length}</p>
                <p><span className="block text-[10px] font-bold uppercase tracking-wide text-slate-400">Total Permissions</span>{grantedCount}</p>
                <p className="sm:col-span-2 lg:col-span-4"><span className="block text-[10px] font-bold uppercase tracking-wide text-slate-400">Description</span>{role.description || '—'}</p>
              </div>
            ) : (
              <p className="text-xs text-slate-500">No role selected.</p>
            )}
          </SectionCard>
        </>
      )}

      <PortalUsersManager
        branches={branches}
        refreshKey={usersRefreshKey}
        onNotify={(msg, type) => toast.show(msg, type)}
      />

      <Modal
        open={roleModal.open}
        onClose={() => setRoleModal({ open: false, editing: null })}
        title={roleModal.editing ? 'Edit Role' : 'Add Role'}
        subtitle="Role names are used across the permission matrix"
        icon={ShieldCheck}
        size="sm"
        footer={
          <>
            <button type="button" onClick={() => setRoleModal({ open: false, editing: null })} className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-bold text-slate-600 hover:bg-slate-50">Cancel</button>
            <button type="button" onClick={saveRoleDetails} className="rounded-xl bg-emerald-800 px-4 py-2 text-xs font-bold text-white hover:bg-emerald-700">{roleModal.editing ? 'Update Role' : 'Add Role'}</button>
          </>
        }
      >
        <div className="space-y-3">
          <Field label="Role Name" required error={errors.name}>
            <input className={inputClass} value={roleForm.name} onChange={(e) => setRoleForm({ ...roleForm, name: e.target.value })} placeholder="e.g. Vice Principal" />
          </Field>
          <Field label="Description">
            <textarea rows={3} className={inputClass} value={roleForm.description} onChange={(e) => setRoleForm({ ...roleForm, description: e.target.value })} placeholder="Briefly describe what this role can access" />
          </Field>
        </div>
      </Modal>
    </div>
  )
}
