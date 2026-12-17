import { useEffect, useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { CheckSquare, KeyRound, Pencil, ShieldCheck, SlidersHorizontal, Trash2, UserPlus } from 'lucide-react'
import {
  ACCOUNTS_ONLY_MODULES,
  ADMIN_MODULE_OPTIONS,
  ALL_BRANCH_ADMIN_MODULES,
} from '../../lib/roles'
import { parseJsonResponse } from '../../lib/utils'
import { Field, Modal, inputClass, selectClass } from '../../pages/admin/academic/AcademicUI'

const MODULE_LABEL_MAP = new Map(ADMIN_MODULE_OPTIONS.map((m) => [m.id, m.label]))

function groupModules() {
  const groups = []
  const byGroup = new Map()
  for (const mod of ADMIN_MODULE_OPTIONS) {
    if (mod.id === 'dashboard') continue
    if (!byGroup.has(mod.group)) {
      const entry = { name: mod.group, items: [] }
      byGroup.set(mod.group, entry)
      groups.push(entry)
    }
    byGroup.get(mod.group).items.push(mod)
  }
  return groups
}

function summarizeModules(user) {
  if (user.role === 'super_admin') return 'All Access (Super Admin)'
  const list = Array.isArray(user.allowedModules) ? user.allowedModules : ACCOUNTS_ONLY_MODULES
  const scopeLabel = user.hasCustomPermissions ? 'Custom' : 'Role Default'
  if (list.length === 0) return `No Modules Enabled (${scopeLabel})`
  if (list.length >= ALL_BRANCH_ADMIN_MODULES.length) return `All ${list.length} Modules (${scopeLabel})`
  return `${list.length} modules (${scopeLabel}): ${list.slice(0, 3).map((id) => MODULE_LABEL_MAP.get(id) || id).join(', ')}${list.length > 3 ? ` +${list.length - 3}` : ''}`
}

export function PortalUsersManager({
  branches = [],
  onNotify,
  createForBranchId = '',
  onCreateForBranchHandled,
  refreshKey = 0,
}) {
  const navigate = useNavigate()
  const [users, setUsers] = useState([])
  const [loading, setLoading] = useState(false)
  const [modalOpen, setModalOpen] = useState(false)
  const [editingUser, setEditingUser] = useState(null)
  const [saving, setSaving] = useState(false)

  const campusOptions = useMemo(() => {
    const filtered = (branches || []).filter((b) => b && b.id !== 'all')
    if (filtered.length > 0) return filtered
    return [
      { id: '1', name: 'JH School (Main Campus)' },
      { id: '2', name: 'IH Madarasa' },
      { id: '3', name: 'RAHA Higher Foundation' },
    ]
  }, [branches])

  const [form, setForm] = useState({
    email: '',
    password: '',
    displayName: '',
    role: 'admin',
    branchId: '1',
    isActive: true,
    allowedModules: [...ACCOUNTS_ONLY_MODULES],
  })

  const moduleGroups = useMemo(() => groupModules(), [])

  const notify = (msg, type = 'success') => {
    if (typeof onNotify === 'function') onNotify(msg, type)
  }

  const loadUsers = async () => {
    setLoading(true)
    try {
      const response = await fetch('/api/users', { credentials: 'same-origin' })
      if (!response.ok) return
      const data = await parseJsonResponse(response)
      if (Array.isArray(data?.users)) setUsers(data.users)
    } catch {
      // Ignore network/offline errors.
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadUsers()
  }, [refreshKey])

  useEffect(() => {
    if (!createForBranchId) return
    if (!campusOptions.some((branch) => String(branch.id) === String(createForBranchId))) {
      if (typeof onNotify === 'function') {
        onNotify('This branch is not available for login creation.', 'warning')
      }
    } else {
      setEditingUser(null)
      setForm({
        email: '',
        password: '',
        displayName: '',
        role: 'admin',
        branchId: String(createForBranchId),
        isActive: true,
        allowedModules: [...ACCOUNTS_ONLY_MODULES],
      })
      setModalOpen(true)
    }
    onCreateForBranchHandled?.('')
  }, [createForBranchId, campusOptions, onNotify, onCreateForBranchHandled])

  const openCreateModal = (branchId = '') => {
    setEditingUser(null)
    setForm({
      email: '',
      password: '',
      displayName: '',
      role: 'admin',
      branchId: String(branchId || campusOptions[0]?.id || '1'),
      isActive: true,
      allowedModules: [...ACCOUNTS_ONLY_MODULES],
    })
    setModalOpen(true)
  }

  const openEditModal = (targetUser) => {
    setEditingUser(targetUser)
    setForm({
      email: targetUser.email || '',
      password: '',
      displayName: targetUser.displayName || '',
      role: targetUser.role || 'admin',
      branchId: String(targetUser.branchId || '1'),
      isActive: targetUser.isActive !== false,
      allowedModules: Array.isArray(targetUser.allowedModules)
        ? [...targetUser.allowedModules]
        : [...ACCOUNTS_ONLY_MODULES],
    })
    setModalOpen(true)
  }

  const toggleModule = (modId) => {
    setForm((prev) => {
      const exists = prev.allowedModules.includes(modId)
      return {
        ...prev,
        allowedModules: exists
          ? prev.allowedModules.filter((id) => id !== modId)
          : [...prev.allowedModules, modId],
      }
    })
  }

  const handleSave = async () => {
    if (!editingUser) {
      if (!form.email.trim() || form.password.length < 8) {
        notify('Valid email and min 8-char password are required', 'warning')
        return
      }
    } else if (form.password && form.password.length < 8) {
      notify('New password must be at least 8 characters long', 'warning')
      return
    }

    setSaving(true)
    try {
      const url = editingUser ? `/api/users/${editingUser.id}` : '/api/users'
      const method = editingUser ? 'PATCH' : 'POST'
      const payload = editingUser
        ? {
            displayName: form.displayName,
            branchId: form.branchId,
            isActive: form.isActive,
            ...(form.password ? { password: form.password } : {}),
          }
        : {
            email: form.email,
            password: form.password,
            displayName: form.displayName,
            role: form.role,
            branchId: form.branchId,
            ...(form.role === 'admin' ? { allowedModules: form.allowedModules } : {}),
          }

      const response = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        credentials: 'same-origin',
        body: JSON.stringify(payload),
      })
      const data = await parseJsonResponse(response)
      if (!response.ok) throw new Error(data.message || 'Could not save user account')
      notify(editingUser ? `Updated credentials & details for ${data.user.email}` : `Created login for ${data.user.email}`)
      setModalOpen(false)
      await loadUsers()
    } catch (error) {
      notify(error.message || 'Could not save user account', 'warning')
    } finally {
      setSaving(false)
    }
  }

  const handleToggleActive = async (targetUser) => {
    try {
      const response = await fetch(`/api/users/${targetUser.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'same-origin',
        body: JSON.stringify({ isActive: !targetUser.isActive }),
      })
      const data = await parseJsonResponse(response)
      if (!response.ok) throw new Error(data.message || 'Could not update user status')
      notify(`${targetUser.email} ${data.user.isActive ? 'activated' : 'deactivated'}`)
      await loadUsers()
    } catch (error) {
      notify(error.message || 'Could not update status', 'warning')
    }
  }

  const handleDelete = async (targetUser) => {
    try {
      const response = await fetch(`/api/users/${targetUser.id}`, {
        method: 'DELETE',
        credentials: 'same-origin',
      })
      if (!response.ok) {
        const data = await parseJsonResponse(response)
        throw new Error(data.message || 'Could not delete login')
      }
      notify(`Deleted login ${targetUser.email}`)
      await loadUsers()
    } catch (error) {
      notify(error.message || 'Could not delete login', 'warning')
    }
  }

  const branchName = (branchId) => {
    if (branchId === 'all') return 'All Branches'
    const found = campusOptions.find((b) => String(b.id) === String(branchId))
    return found ? `${found.name}` : `Branch ${branchId}`
  }

  return (
    <div className="rounded-2xl border border-slate-200/80 bg-white shadow-xs overflow-hidden">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 px-5 py-4">
        <div className="flex items-center gap-3">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700 border border-emerald-200">
            <KeyRound className="h-4 w-4" />
          </div>
          <div>
            <h2 className="text-sm font-bold text-slate-900">Branch Admin &amp; Portal Logins</h2>
            <p className="text-[11px] text-slate-500">
              Create Branch Admin accounts (defaults to Accounts / Finance only) and customize what modules each Branch Admin can access.
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => openCreateModal()}
          className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-800 px-3.5 py-2 text-xs font-bold text-white hover:bg-emerald-700 transition-colors cursor-pointer self-start sm:self-auto"
        >
          <UserPlus className="h-3.5 w-3.5" /> Create Branch Admin
        </button>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-left text-xs">
          <thead className="bg-slate-50 text-[10px] font-bold uppercase tracking-wider text-slate-500 border-b border-slate-100">
            <tr>
              <th className="px-4 py-2.5">Email</th>
              <th className="px-4 py-2.5">Name</th>
              <th className="px-4 py-2.5">Role</th>
              <th className="px-4 py-2.5">Branch</th>
              <th className="px-4 py-2.5">Visible Modules</th>
              <th className="px-4 py-2.5">Status</th>
              <th className="px-4 py-2.5 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {users.map((u) => (
              <tr key={u.id} className="hover:bg-slate-50/70">
                <td className="px-4 py-2.5 font-mono text-[11px] font-semibold text-slate-800">{u.email}</td>
                <td className="px-4 py-2.5 text-slate-700">{u.displayName || '—'}</td>
                <td className="px-4 py-2.5">
                  <span className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                    u.role === 'super_admin'
                      ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                      : u.role === 'arabic_staff'
                        ? 'bg-amber-50 text-amber-700 border border-amber-200'
                        : 'bg-blue-50 text-blue-700 border border-blue-200'
                  }`}>
                    {u.role === 'super_admin' ? 'Super Admin' : u.role === 'admin' ? 'Branch Admin' : u.role === 'arabic_staff' ? 'Arabic Staff' : u.role}
                  </span>
                </td>
                <td className="px-4 py-2.5 text-slate-600">{branchName(u.branchId)}</td>
                <td className="px-4 py-2.5 text-[11px] text-slate-600 max-w-xs">{summarizeModules(u)}</td>
                <td className="px-4 py-2.5">
                  <span className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${u.isActive ? 'bg-emerald-50 text-emerald-700' : 'bg-rose-50 text-rose-700'}`}>
                    {u.isActive ? 'Active' : 'Disabled'}
                  </span>
                </td>
                <td className="px-4 py-2.5 text-right">
                  {u.role === 'super_admin' ? (
                    <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-slate-400">
                      <ShieldCheck className="h-3 w-3" /> Full Access
                    </span>
                  ) : (
                    <div className="inline-flex flex-wrap items-center justify-end gap-1.5">
                      <button
                        type="button"
                        onClick={() => openEditModal(u)}
                        className="inline-flex items-center gap-1 rounded-lg border border-sky-200 bg-sky-50 px-2.5 py-1 text-[10px] font-bold text-sky-700 hover:bg-sky-100 cursor-pointer"
                      >
                        <KeyRound className="h-3 w-3" /> Edit Credentials
                      </button>
                      <button
                        type="button"
                        onClick={() => navigate(`/admin/settings/role-permission?mode=individual&userId=${encodeURIComponent(u.id)}`)}
                        className="inline-flex items-center gap-1 rounded-lg border border-emerald-200 bg-emerald-50 px-2.5 py-1 text-[10px] font-bold text-emerald-700 hover:bg-emerald-100 cursor-pointer"
                      >
                        <SlidersHorizontal className="h-3 w-3" /> Edit Access
                      </button>
                      <button
                        type="button"
                        onClick={() => handleToggleActive(u)}
                        className="rounded-lg border border-slate-200 px-2.5 py-1 text-[10px] font-bold text-slate-700 hover:bg-slate-50 cursor-pointer"
                      >
                        {u.isActive ? 'Disable' : 'Activate'}
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDelete(u)}
                        title="Delete user"
                        className="rounded-lg border border-rose-200 bg-rose-50 p-1 text-rose-600 hover:bg-rose-100 cursor-pointer"
                      >
                        <Trash2 className="h-3 w-3" />
                      </button>
                    </div>
                  )}
                </td>
              </tr>
            ))}
            {users.length === 0 && (
              <tr>
                <td colSpan={7} className="px-4 py-6 text-center text-slate-400">
                  {loading ? 'Loading login accounts...' : 'No portal login records found.'}
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editingUser ? `Edit Credentials: ${editingUser.email}` : 'Create Branch Admin Account'}
        subtitle={
          editingUser
            ? 'Update assigned branch, display name, or login password'
            : 'Choose assigned branch and which sections to show (defaults to Accounts Only)'
        }
        icon={editingUser ? Pencil : UserPlus}
        size="lg"
        footer={
          <>
            <button type="button" onClick={() => setModalOpen(false)} className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-bold text-slate-600 hover:bg-slate-50">
              Cancel
            </button>
            <button
              type="button"
              disabled={saving}
              onClick={handleSave}
              className="rounded-xl bg-emerald-800 px-4 py-2 text-xs font-bold text-white hover:bg-emerald-700 disabled:opacity-50"
            >
              {saving ? 'Saving...' : editingUser ? 'Save Changes' : 'Create Account'}
            </button>
          </>
        }
      >
        <div className="space-y-4">
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="Username (Email)" required={!editingUser}>
              <input
                type="email"
                disabled={Boolean(editingUser)}
                className={inputClass}
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                placeholder="accounts.branch1@jhschool.local"
              />
            </Field>
            <Field label={editingUser ? 'New Password (optional)' : 'Password (min 8 chars)'} required={!editingUser}>
              <input
                type="password"
                className={inputClass}
                value={form.password}
                onChange={(e) => setForm({ ...form, password: e.target.value })}
                placeholder={editingUser ? 'Leave blank to keep existing password' : '••••••••'}
              />
            </Field>
            <Field label="Display Name">
              <input
                className={inputClass}
                value={form.displayName}
                onChange={(e) => setForm({ ...form, displayName: e.target.value })}
                placeholder="e.g. Branch 1 Accounts Admin"
              />
            </Field>
            <div className="grid grid-cols-2 gap-2">
              <Field label="Role">
                <select
                  disabled={Boolean(editingUser)}
                  className={selectClass}
                  value={form.role}
                  onChange={(e) => setForm({ ...form, role: e.target.value })}
                >
                  <option value="admin">Branch Admin</option>
                  <option value="arabic_staff">Arabic Staff</option>
                  <option value="teacher">Teacher</option>
                  <option value="student">Student</option>
                </select>
              </Field>
              <Field label="Assigned Branch">
                <select
                  className={selectClass}
                  value={form.branchId}
                  onChange={(e) => setForm({ ...form, branchId: e.target.value })}
                >
                  {campusOptions.map((b) => (
                    <option key={b.id} value={String(b.id)}>
                      {b.name}
                    </option>
                  ))}
                </select>
              </Field>
            </div>
          </div>

          {!editingUser && form.role === 'admin' && (
            <div className="rounded-2xl border border-slate-200 bg-slate-50/70 p-4 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 pb-2.5">
                <div className="flex items-center gap-2">
                  <CheckSquare className="h-4 w-4 text-emerald-700" />
                  <div>
                    <p className="text-xs font-bold text-slate-900">
                      Allowed Modules ({form.allowedModules.length} selected)
                    </p>
                    <p className="text-[10.5px] text-slate-500">
                      Dashboard is reserved for Super Admin. Other checked sections appear in this Branch Admin&apos;s sidebar &amp; API access.
                    </p>
                  </div>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  <button
                    type="button"
                    onClick={() => setForm((f) => ({ ...f, allowedModules: [...ACCOUNTS_ONLY_MODULES] }))}
                    className="rounded-lg border border-emerald-300 bg-emerald-50 px-2.5 py-1 text-[10px] font-bold text-emerald-800 hover:bg-emerald-100 cursor-pointer"
                  >
                    Accounts Only (Default)
                  </button>
                  <button
                    type="button"
                    onClick={() => setForm((f) => ({ ...f, allowedModules: [...ALL_BRANCH_ADMIN_MODULES] }))}
                    className="rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-[10px] font-bold text-slate-700 hover:bg-slate-100 cursor-pointer"
                  >
                    Select All
                  </button>
                  <button
                    type="button"
                    onClick={() => setForm((f) => ({ ...f, allowedModules: [] }))}
                    className="rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-[10px] font-bold text-slate-500 hover:bg-slate-100 cursor-pointer"
                  >
                    Clear
                  </button>
                </div>
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                {moduleGroups.map((group) => (
                  <div key={group.name} className="rounded-xl border border-slate-200/80 bg-white p-3 space-y-1.5">
                    <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                      {group.name}
                    </p>
                    {group.items.map((mod) => {
                      const checked = form.allowedModules.includes(mod.id)
                      return (
                        <label
                          key={mod.id}
                          className="flex items-center gap-2 rounded-lg px-1.5 py-1 text-[11.5px] font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
                        >
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={() => toggleModule(mod.id)}
                            disabled={mod.id === 'dashboard'}
                            className="h-3.5 w-3.5 rounded border-slate-300 accent-emerald-700"
                          />
                          <span>{mod.label}</span>
                        </label>
                      )
                    })}
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </Modal>
    </div>
  )
}
