import { useEffect, useMemo, useState } from 'react'
import { CheckSquare, Pencil, Plus, RotateCcw, Save, ShieldCheck, Users } from 'lucide-react'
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
import { parseJsonResponse } from '../../../lib/utils'
import {
  addRole,
  saveRolePermissions,
  updateRole,
  useSettingsStore,
} from '../../../data/settingsStore'
import {
  emptyPermissions,
  permissionActions,
  permissionModules,
} from '../../../data/settingsData'

const roleModalBlank = { name: '', description: '' }

export function RolePermission() {
  const { roles, hydrated } = useSettingsStore()
  const toast = useToast()
  const [selectedRoleId, setSelectedRoleId] = useState(roles[0]?.id || '')
  const [draft, setDraft] = useState(() => clonePermissions(roles[0]))
  const [roleModal, setRoleModal] = useState({ open: false, editing: null })
  const [roleForm, setRoleForm] = useState(roleModalBlank)
  const [errors, setErrors] = useState({})

  const role = roles.find((item) => item.id === selectedRoleId) || roles[0]

  useEffect(() => {
    if (hydrated && role) {
      setDraft(clonePermissions(role))
    }
  }, [hydrated, role?.id])

  function clonePermissions(target) {
    return JSON.parse(JSON.stringify(target?.permissions || emptyPermissions()))
  }

  const handleRoleChange = (roleId) => {
    const nextRole = roles.find((item) => item.id === roleId)
    setSelectedRoleId(roleId)
    setDraft(clonePermissions(nextRole))
  }

  const toggleCell = (moduleId, action) => {
    setDraft((prev) => ({
      ...prev,
      [moduleId]: { ...prev[moduleId], [action]: !prev[moduleId][action] },
    }))
  }

  const toggleModule = (moduleId) => {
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

  const dirty = useMemo(
    () => JSON.stringify(draft) !== JSON.stringify(role?.permissions || {}),
    [draft, role],
  )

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

  const handleSave = () => {
    if (!role) return
    saveRolePermissions(role.id, draft)
    toast.show(`Permissions saved for ${role.name}`)
  }

  const handleReset = () => {
    setDraft(clonePermissions(role))
    toast.show('Permissions reset to the last saved state', 'warning')
  }

  return (
    <div className="mx-auto max-w-7xl space-y-4">
      <ToastHost toasts={toast.toasts} remove={toast.remove} />
      <PageHeader icon={ShieldCheck} title="Role Permission" subtitle="Configure module-level access for each user role">
        <button type="button" onClick={openAddRole} className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50">
          <Plus className="h-4 w-4" /> Add Role
        </button>
        <button type="button" onClick={openEditRole} className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50">
          <Pencil className="h-4 w-4" /> Edit Role
        </button>
        <button type="button" onClick={handleSave} className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-800 px-3.5 py-2 text-xs font-bold text-white hover:bg-emerald-700">
          <Save className="h-4 w-4" /> Save Permissions
        </button>
      </PageHeader>

      <SettingsTabs />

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
                <button type="button" onClick={() => selectAll(true)} className="rounded-lg border border-emerald-200 bg-emerald-50 px-2.5 py-1.5 text-[10px] font-bold text-emerald-800 hover:bg-emerald-100">
                  Select All
                </button>
                <button type="button" onClick={() => selectAll(false)} className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-[10px] font-bold text-slate-600 hover:bg-slate-50">
                  Deselect All
                </button>
                <button type="button" onClick={handleReset} className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-[10px] font-bold text-slate-600 hover:bg-slate-50">
                  <RotateCcw className="h-3 w-3" /> Reset
                </button>
              </div>
            </div>
            {dirty && <p className="mt-2 rounded-lg bg-amber-50 px-2.5 py-1.5 text-[10px] font-semibold text-amber-700">You have unsaved permission changes.</p>}
          </Panel>
        </div>
        <SummaryCard
          label="Role Details"
          value={role?.name || '—'}
          hint={`${role?.users || 0} assigned users · ${grantedCount} of ${permissionModules.length * permissionActions.length} permissions`}
          tone="emerald"
          icon={Users}
        />
      </div>

      <Panel>
        <div className="flex items-center gap-2 border-b border-slate-100 px-4 py-3">
          <CheckSquare className="h-4 w-4 text-emerald-800" />
          <h2 className="text-sm font-bold text-slate-900">Permission Matrix</h2>
          <span className="ml-auto text-[10px] font-semibold text-slate-400">Module-wise selection supported</span>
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
          <p className="text-[10px] text-slate-400">Role permissions are saved in the MySQL database.</p>
          <div className="flex gap-2">
            <button type="button" onClick={handleReset} className="rounded-xl border border-slate-200 px-3.5 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50">Reset Permissions</button>
            <button type="button" onClick={handleSave} className="rounded-xl bg-emerald-800 px-4 py-2 text-xs font-bold text-white hover:bg-emerald-700">Save Permissions</button>
          </div>
        </div>
      </Panel>

      <SectionCard icon={Users} title="Role Details" description="Summary of the selected role and its configuration.">
        {role ? (
          <div className="grid gap-3 text-xs text-slate-600 sm:grid-cols-2 lg:grid-cols-4">
            <p><span className="block text-[10px] font-bold uppercase tracking-wide text-slate-400">Role Name</span>{role.name}</p>
            <p><span className="block text-[10px] font-bold uppercase tracking-wide text-slate-400">Assigned Users</span>{role.users} users</p>
            <p><span className="block text-[10px] font-bold uppercase tracking-wide text-slate-400">Modules with Access</span>{permissionModules.filter((mod) => permissionActions.some((action) => draft[mod.id]?.[action])).length}</p>
            <p><span className="block text-[10px] font-bold uppercase tracking-wide text-slate-400">Total Permissions</span>{grantedCount}</p>
            <p className="sm:col-span-2 lg:col-span-4"><span className="block text-[10px] font-bold uppercase tracking-wide text-slate-400">Description</span>{role.description || '—'}</p>
          </div>
        ) : (
          <p className="text-xs text-slate-500">No role selected.</p>
        )}
      </SectionCard>

      <PortalUsersManager onNotify={(msg, type) => toast.show(msg, type)} />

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
