import { useEffect, useMemo, useState } from 'react'
import { Eye, EyeOff, ListChecks, Pencil, RotateCcw, Save, ShieldCheck } from 'lucide-react'
import {
  EmptyState,
  Field,
  Modal,
  PageHeader,
  Paginator,
  Panel,
  SearchBox,
  SummaryCard,
  ToastHost,
  inputClass,
  selectClass,
  useToast,
} from '../academic/AcademicUI'
import { SettingsTabs, Toggle } from './SettingsUI'
import { saveSystemFields, useSettingsStore } from '../../../data/settingsStore'
import { systemFieldSeed } from '../../../data/settingsData'

const PAGE_SIZE = 10
const fieldTypes = ['Text', 'Textarea', 'Number', 'Date', 'Email', 'Phone', 'Dropdown', 'File Upload']

export function SystemStudentField() {
  const { systemFields, hydrated } = useSettingsStore()
  const toast = useToast()
  const [draft, setDraft] = useState(() => systemFields.map((field) => ({ ...field })))

  useEffect(() => {
    if (hydrated) setDraft(systemFields.map((field) => ({ ...field })))
  }, [hydrated, systemFields])
  const [search, setSearch] = useState('')
  const [typeFilter, setTypeFilter] = useState('All')
  const [page, setPage] = useState(1)
  const [editing, setEditing] = useState(null)
  const [editForm, setEditForm] = useState(null)

  const filtered = useMemo(() => {
    const query = search.toLowerCase()
    return draft.filter((field) => {
      const matchesQuery = !query || field.name.toLowerCase().includes(query)
      const matchesType = typeFilter === 'All' || field.type === typeFilter
      return matchesQuery && matchesType
    })
  }, [draft, search, typeFilter])

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE))
  const safePage = Math.min(page, totalPages)
  const rows = filtered.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE)

  const dirty = useMemo(() => JSON.stringify(draft) !== JSON.stringify(systemFields), [draft, systemFields])

  const patchField = (id, patch) => {
    setDraft((prev) => prev.map((field) => (field.id === id ? { ...field, ...patch } : field)))
  }

  const openEdit = (field) => {
    setEditing(field)
    setEditForm({ ...field })
  }

  const saveEdit = () => {
    if (!editForm) return
    patchField(editForm.id, editForm)
    setEditing(null)
    setEditForm(null)
    toast.show(`${editForm.name} configuration updated`)
  }

  const handleSave = () => {
    saveSystemFields(draft)
    toast.show('Student field configuration saved')
  }

  const handleReset = () => {
    setDraft(systemFieldSeed.map((field) => ({ ...field })))
    setPage(1)
    toast.show('Default student field configuration loaded — save to apply', 'warning')
  }

  return (
    <div className="mx-auto max-w-7xl space-y-4">
      <ToastHost toasts={toast.toasts} remove={toast.remove} />
      <PageHeader icon={ListChecks} title="System Student Field" subtitle="Configure visibility, requirement and editability of standard student fields">
        <button type="button" onClick={handleReset} className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50">
          <RotateCcw className="h-4 w-4" /> Reset
        </button>
        <button type="button" onClick={handleSave} className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-800 px-3.5 py-2 text-xs font-bold text-white hover:bg-emerald-700">
          <Save className="h-4 w-4" /> Save Configuration
        </button>
      </PageHeader>

      <SettingsTabs />

      <div className="grid gap-3 sm:grid-cols-3">
        <SummaryCard label="Standard Fields" value={draft.length} hint="Available on the student form" tone="emerald" icon={ListChecks} />
        <SummaryCard label="Required Fields" value={draft.filter((field) => field.required).length} hint="Mandatory during admission" tone="blue" icon={ShieldCheck} />
        <SummaryCard label="Visible Fields" value={draft.filter((field) => field.visible).length} hint="Currently shown on forms" tone="gold" icon={Eye} />
      </div>

      {dirty && <p className="rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-[11px] font-semibold text-amber-700">Unsaved field configuration changes. Click Save Configuration to apply.</p>}

      <Panel>
        <div className="flex flex-col gap-3 border-b border-slate-100 p-4 sm:flex-row sm:items-center sm:justify-between">
          <SearchBox value={search} onChange={(value) => { setSearch(value); setPage(1) }} placeholder="Search student fields..." />
          <select className={selectClass} value={typeFilter} onChange={(e) => { setTypeFilter(e.target.value); setPage(1) }}>
            <option value="All">All Field Types</option>
            {Array.from(new Set(draft.map((field) => field.type))).map((type) => (
              <option key={type}>{type}</option>
            ))}
          </select>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 text-[10px] font-bold uppercase tracking-wider text-slate-500">
              <tr>
                <th className="px-4 py-3">S.No</th>
                <th className="px-4 py-3">Field Name</th>
                <th className="px-4 py-3">Field Type</th>
                <th className="px-4 py-3 text-center">Required</th>
                <th className="px-4 py-3 text-center">Visibility</th>
                <th className="px-4 py-3 text-center">Editable</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {rows.length ? (
                rows.map((field, index) => (
                  <tr key={field.id} className="hover:bg-slate-50/70">
                    <td className="px-4 py-2.5 text-slate-500">{(safePage - 1) * PAGE_SIZE + index + 1}</td>
                    <td className="px-4 py-2.5 font-semibold text-slate-800">{field.name}</td>
                    <td className="px-4 py-2.5"><span className="rounded-md bg-slate-100 px-2 py-0.5 text-[10px] font-bold text-slate-600">{field.type}</span></td>
                    <td className="px-4 py-2.5 text-center">
                      <button
                        type="button"
                        role="switch"
                        aria-checked={field.required}
                        aria-label={`Toggle required for ${field.name}`}
                        onClick={() => patchField(field.id, { required: !field.required })}
                        className={`relative inline-flex h-5 w-9 items-center rounded-full transition-colors ${field.required ? 'bg-emerald-700' : 'bg-slate-300'}`}
                      >
                        <span className={`inline-block h-4 w-4 transform rounded-full bg-white shadow transition-transform ${field.required ? 'translate-x-[18px]' : 'translate-x-0.5'}`} />
                      </button>
                    </td>
                    <td className="px-4 py-2.5 text-center">
                      <button
                        type="button"
                        onClick={() => patchField(field.id, { visible: !field.visible })}
                        className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] font-bold ${field.visible ? 'border-success/30 bg-success-bg text-success-dark' : 'border-slate-200 bg-slate-100 text-slate-500'}`}
                      >
                        {field.visible ? <Eye className="h-3 w-3" /> : <EyeOff className="h-3 w-3" />}
                        {field.visible ? 'Visible' : 'Hidden'}
                      </button>
                    </td>
                    <td className="px-4 py-2.5 text-center">
                      <select
                        className="rounded-lg border border-slate-200 bg-white px-2 py-1 text-[10px] font-bold text-slate-600 focus:border-emerald-600 focus:outline-none"
                        value={field.editable ? 'Yes' : 'No'}
                        onChange={(e) => patchField(field.id, { editable: e.target.value === 'Yes' })}
                      >
                        <option>Yes</option>
                        <option>No</option>
                      </select>
                    </td>
                    <td className="px-4 py-2.5">
                      <div className="flex justify-end">
                        <button type="button" onClick={() => openEdit(field)} className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 hover:text-emerald-700" title="Edit field configuration">
                          <Pencil className="h-4 w-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={7} className="p-6">
                    <EmptyState icon={ListChecks} title="No fields found" description="Try a different search term or field type." />
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
        <Paginator page={safePage} setPage={setPage} total={filtered.length} pageSize={PAGE_SIZE} label="fields" />
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 px-4 py-3">
          <p className="text-[10px] text-slate-400">Changes apply to the student form preview only — no backend is connected.</p>
          <div className="flex gap-2">
            <button type="button" onClick={handleReset} className="rounded-xl border border-slate-200 px-3.5 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50">Reset</button>
            <button type="button" onClick={handleSave} className="rounded-xl bg-emerald-800 px-4 py-2 text-xs font-bold text-white hover:bg-emerald-700">Save Configuration</button>
          </div>
        </div>
      </Panel>

      <Modal
        open={Boolean(editing)}
        onClose={() => { setEditing(null); setEditForm(null) }}
        title="Edit Student Field"
        subtitle={editing?.name}
        icon={Pencil}
        size="sm"
        footer={
          <>
            <button type="button" onClick={() => { setEditing(null); setEditForm(null) }} className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-bold text-slate-600 hover:bg-slate-50">Cancel</button>
            <button type="button" onClick={saveEdit} className="rounded-xl bg-emerald-800 px-4 py-2 text-xs font-bold text-white hover:bg-emerald-700">Update Field</button>
          </>
        }
      >
        {editForm && (
          <div className="space-y-3">
            <Field label="Field Name">
              <input className={inputClass} value={editForm.name} onChange={(e) => setEditForm({ ...editForm, name: e.target.value })} />
            </Field>
            <Field label="Field Type">
              <select className={selectClass} value={editForm.type} onChange={(e) => setEditForm({ ...editForm, type: e.target.value })}>
                {fieldTypes.map((type) => <option key={type}>{type}</option>)}
              </select>
            </Field>
            <Toggle label="Required Field" description="Must be filled while creating or editing a student." checked={editForm.required} onChange={(value) => setEditForm({ ...editForm, required: value })} />
            <Toggle label="Visible on Form" description="Hide the field without deleting its configuration." checked={editForm.visible} onChange={(value) => setEditForm({ ...editForm, visible: value })} />
            <Toggle label="Editable" description="Allow staff to change this value after admission." checked={editForm.editable} onChange={(value) => setEditForm({ ...editForm, editable: value })} />
          </div>
        )}
      </Modal>
    </div>
  )
}
