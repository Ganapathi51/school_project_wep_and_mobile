import { useEffect, useMemo, useState } from 'react'
import {
  ArrowDown,
  ArrowUp,
  Eye,
  FileInput,
  Pencil,
  RotateCcw,
  Save,
  Send,
} from 'lucide-react'
import {
  EmptyState,
  Field,
  Modal,
  PageHeader,
  Panel,
  SearchBox,
  SummaryCard,
  ToastHost,
  inputClass,
  selectClass,
  useToast,
} from '../academic/AcademicUI'
import { SettingsTabs, Toggle } from './SettingsUI'
import { saveAdmissionFields, useSettingsStore } from '../../../data/settingsStore'
import { admissionCategories, admissionFieldSeed } from '../../../data/settingsData'

const fieldTypeOptions = ['Text', 'Textarea', 'Number', 'Date', 'Email', 'Phone', 'Dropdown', 'File Upload']

function groupFields(fields) {
  return admissionCategories.map((category) => ({
    category,
    fields: fields
      .filter((field) => field.category === category)
      .sort((a, b) => Number(a.order) - Number(b.order)),
  }))
}

export function OnlineAdmissionField() {
  const { admissionFields, hydrated } = useSettingsStore()
  const toast = useToast()
  const [draft, setDraft] = useState(() => admissionFields.map((field) => ({ ...field })))

  useEffect(() => {
    if (hydrated) setDraft(admissionFields.map((field) => ({ ...field })))
  }, [hydrated, admissionFields])
  const [search, setSearch] = useState('')
  const [categoryFilter, setCategoryFilter] = useState('All')
  const [editing, setEditing] = useState(null)
  const [editForm, setEditForm] = useState(null)
  const [previewOpen, setPreviewOpen] = useState(false)

  const filtered = useMemo(() => {
    const query = search.toLowerCase()
    return draft.filter((field) => {
      const matchesQuery = !query || field.name.toLowerCase().includes(query) || (field.label || '').toLowerCase().includes(query)
      const matchesCategory = categoryFilter === 'All' || field.category === categoryFilter
      return matchesQuery && matchesCategory
    })
  }, [draft, search, categoryFilter])

  const grouped = useMemo(() => groupFields(filtered), [filtered])
  const visibleFields = draft.filter((field) => field.visible)
  const dirty = useMemo(() => JSON.stringify(draft) !== JSON.stringify(admissionFields), [draft, admissionFields])

  const patchField = (id, patch) => {
    setDraft((prev) => prev.map((field) => (field.id === id ? { ...field, ...patch } : field)))
  }

  const moveField = (field, direction) => {
    const siblings = draft
      .filter((item) => item.category === field.category)
      .sort((a, b) => Number(a.order) - Number(b.order))
    const index = siblings.findIndex((item) => item.id === field.id)
    const swapIndex = index + direction
    if (swapIndex < 0 || swapIndex >= siblings.length) return
    const other = siblings[swapIndex]
    setDraft((prev) => prev.map((item) => {
      if (item.id === field.id) return { ...item, order: other.order }
      if (item.id === other.id) return { ...item, order: field.order }
      return item
    }))
  }

  const openEdit = (field) => {
    setEditing(field)
    setEditForm({ ...field })
  }

  const saveEdit = () => {
    if (!editForm) return
    if (!editForm.label.trim()) {
      toast.show('Field label cannot be empty', 'error')
      return
    }
    patchField(editForm.id, { ...editForm, order: Number(editForm.order) || editForm.order })
    setEditing(null)
    setEditForm(null)
    toast.show('Admission field updated')
  }

  const handleSave = () => {
    saveAdmissionFields(draft)
    toast.show('Online admission field configuration saved')
  }

  const handleReset = () => {
    setDraft(admissionFieldSeed.map((field) => ({ ...field })))
    toast.show('Default admission form configuration loaded — save to apply', 'warning')
  }

  const renderPreviewInput = (field) => {
    if (field.type === 'Textarea') {
      return <textarea rows={2} disabled placeholder={`Enter ${field.label.toLowerCase()}`} className={inputClass} />
    }
    if (field.type === 'Dropdown') {
      return (
        <select disabled className={selectClass}>
          <option>Select {field.label.toLowerCase()}</option>
        </select>
      )
    }
    if (field.type === 'File Upload') {
      return <input type="file" disabled className={inputClass} />
    }
    const inputType = field.type === 'Date' ? 'date' : field.type === 'Number' ? 'number' : field.type === 'Email' ? 'email' : 'text'
    return <input type={inputType} disabled placeholder={`Enter ${field.label.toLowerCase()}`} className={inputClass} />
  }

  return (
    <div className="mx-auto max-w-7xl space-y-4">
      <ToastHost toasts={toast.toasts} remove={toast.remove} />
      <PageHeader icon={FileInput} title="Online Admission Field" subtitle="Configure the fields applicants see on the online admission form">
        <button type="button" onClick={() => setPreviewOpen(true)} className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50">
          <Eye className="h-4 w-4" /> Preview Form
        </button>
        <button type="button" onClick={handleReset} className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50">
          <RotateCcw className="h-4 w-4" /> Reset
        </button>
        <button type="button" onClick={handleSave} className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-800 px-3.5 py-2 text-xs font-bold text-white hover:bg-emerald-700">
          <Save className="h-4 w-4" /> Save Configuration
        </button>
      </PageHeader>

      <SettingsTabs />

      <div className="grid gap-3 sm:grid-cols-3">
        <SummaryCard label="Admission Fields" value={draft.length} hint="Across all form sections" tone="emerald" icon={FileInput} />
        <SummaryCard label="Visible Fields" value={visibleFields.length} hint="Shown to applicants" tone="blue" icon={Eye} />
        <SummaryCard label="Required Fields" value={draft.filter((field) => field.required && field.visible).length} hint="Mandatory on submission" tone="gold" icon={Send} />
      </div>

      {dirty && <p className="rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-[11px] font-semibold text-amber-700">Unsaved changes to the admission form. Preview reflects the current draft.</p>}

      <Panel>
        <div className="flex flex-col gap-3 border-b border-slate-100 p-4 sm:flex-row sm:items-center sm:justify-between">
          <SearchBox value={search} onChange={setSearch} placeholder="Search admission fields..." />
          <select className={selectClass} value={categoryFilter} onChange={(e) => setCategoryFilter(e.target.value)}>
            <option value="All">All Sections</option>
            {admissionCategories.map((category) => <option key={category}>{category}</option>)}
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
                <th className="px-4 py-3 text-center">Visible</th>
                <th className="px-4 py-3 text-center">Display Order</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {visibleFields.length === 0 && !grouped.some((group) => group.fields.length) ? (
                <tr>
                  <td colSpan={7} className="p-6">
                    <EmptyState icon={FileInput} title="No admission fields found" description="Adjust the search or section filter." />
                  </td>
                </tr>
              ) : (
                grouped.map((group) => (
                  group.fields.length > 0 && (
                    <FragmentRows
                      key={group.category}
                      group={group}
                      draft={draft}
                      patchField={patchField}
                      moveField={moveField}
                      openEdit={openEdit}
                    />
                  )
                ))
              )}
            </tbody>
          </table>
        </div>
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 px-4 py-3">
          <p className="text-[10px] text-slate-400">Use the arrows to reorder fields within each section.</p>
          <div className="flex gap-2">
            <button type="button" onClick={handleReset} className="rounded-xl border border-slate-200 px-3.5 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50">Reset</button>
            <button type="button" onClick={handleSave} className="rounded-xl bg-emerald-800 px-4 py-2 text-xs font-bold text-white hover:bg-emerald-700">Save Configuration</button>
          </div>
        </div>
      </Panel>

      <Modal
        open={Boolean(editing)}
        onClose={() => { setEditing(null); setEditForm(null) }}
        title="Edit Admission Field"
        subtitle={editing?.category}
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
            <Field label="Field Label" required>
              <input className={inputClass} value={editForm.label} onChange={(e) => setEditForm({ ...editForm, label: e.target.value })} />
            </Field>
            <Field label="Field Type">
              <select className={selectClass} value={editForm.type} onChange={(e) => setEditForm({ ...editForm, type: e.target.value })}>
                {fieldTypeOptions.map((type) => <option key={type}>{type}</option>)}
              </select>
            </Field>
            <Field label="Display Order">
              <input type="number" min="1" className={inputClass} value={editForm.order} onChange={(e) => setEditForm({ ...editForm, order: e.target.value })} />
            </Field>
            <Toggle label="Required Field" checked={editForm.required} onChange={(value) => setEditForm({ ...editForm, required: value })} />
            <Toggle label="Visible on Form" checked={editForm.visible} onChange={(value) => setEditForm({ ...editForm, visible: value })} />
          </div>
        )}
      </Modal>

      <Modal
        open={previewOpen}
        onClose={() => setPreviewOpen(false)}
        title="Online Admission Form Preview"
        subtitle="Applicant view using the currently enabled fields"
        icon={Eye}
        size="xl"
        footer={
          <>
            <button type="button" onClick={() => setPreviewOpen(false)} className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-bold text-slate-600 hover:bg-slate-50">Close Preview</button>
            <button type="button" disabled className="cursor-not-allowed rounded-xl bg-emerald-800/60 px-4 py-2 text-xs font-bold text-white">Submit (Preview)</button>
          </>
        }
      >
        <div className="space-y-4">
          <div className="rounded-xl border border-emerald-200 bg-emerald-50/60 p-3">
            <p className="text-xs font-bold text-emerald-900">Online Admission Application</p>
            <p className="text-[10px] text-emerald-700">Fields with an asterisk are required. This is a non-submitting preview.</p>
          </div>
          {admissionCategories.map((category) => {
            const fields = draft
              .filter((field) => field.category === category && field.visible)
              .sort((a, b) => Number(a.order) - Number(b.order))
            if (!fields.length) return null
            return (
              <div key={category}>
                <h4 className="mb-2 text-[11px] font-extrabold uppercase tracking-wider text-slate-500">{category}</h4>
                <div className="grid gap-3 sm:grid-cols-2">
                  {fields.map((field) => (
                    <Field key={field.id} label={field.label} required={field.required} hint={`${field.type} field`} className={field.type === 'Textarea' ? 'sm:col-span-2' : ''}>
                      {renderPreviewInput(field)}
                    </Field>
                  ))}
                </div>
              </div>
            )
          })}
          {visibleFields.length === 0 && <EmptyState title="No visible fields" description="Enable at least one field to preview the form." />}
        </div>
      </Modal>
    </div>
  )
}

function FragmentRows({ group, patchField, moveField, openEdit }) {
  return (
    <>
      <tr className="bg-slate-50/80">
        <td colSpan={7} className="px-4 py-2 text-[10px] font-extrabold uppercase tracking-wider text-slate-500">{group.category}</td>
      </tr>
      {group.fields.map((field, index) => (
        <tr key={field.id} className="hover:bg-slate-50/70">
          <td className="px-4 py-2.5 text-slate-500">{index + 1}</td>
          <td className="px-4 py-2.5">
            <p className="font-semibold text-slate-800">{field.label}</p>
            <p className="text-[10px] text-slate-400">{field.name}</p>
          </td>
          <td className="px-4 py-2.5"><span className="rounded-md bg-slate-100 px-2 py-0.5 text-[10px] font-bold text-slate-600">{field.type}</span></td>
          <td className="px-4 py-2.5 text-center">
            <button
              type="button"
              role="switch"
              aria-checked={field.required}
              aria-label={`Toggle required for ${field.label}`}
              onClick={() => patchField(field.id, { required: !field.required })}
              className={`relative inline-flex h-5 w-9 items-center rounded-full transition-colors ${field.required ? 'bg-emerald-700' : 'bg-slate-300'}`}
            >
              <span className={`inline-block h-4 w-4 transform rounded-full bg-white shadow transition-transform ${field.required ? 'translate-x-[18px]' : 'translate-x-0.5'}`} />
            </button>
          </td>
          <td className="px-4 py-2.5 text-center">
            <button
              type="button"
              role="switch"
              aria-checked={field.visible}
              aria-label={`Toggle visibility for ${field.label}`}
              onClick={() => patchField(field.id, { visible: !field.visible })}
              className={`relative inline-flex h-5 w-9 items-center rounded-full transition-colors ${field.visible ? 'bg-emerald-700' : 'bg-slate-300'}`}
            >
              <span className={`inline-block h-4 w-4 transform rounded-full bg-white shadow transition-transform ${field.visible ? 'translate-x-[18px]' : 'translate-x-0.5'}`} />
            </button>
          </td>
          <td className="px-4 py-2.5">
            <div className="flex items-center justify-center gap-1">
              <button type="button" onClick={() => moveField(field, -1)} disabled={index === 0} className="rounded-lg border border-slate-200 p-1 text-slate-500 hover:bg-slate-100 disabled:opacity-30" title="Move up">
                <ArrowUp className="h-3 w-3" />
              </button>
              <span className="min-w-6 text-center text-[11px] font-bold text-slate-600">{field.order}</span>
              <button type="button" onClick={() => moveField(field, 1)} disabled={index === group.fields.length - 1} className="rounded-lg border border-slate-200 p-1 text-slate-500 hover:bg-slate-100 disabled:opacity-30" title="Move down">
                <ArrowDown className="h-3 w-3" />
              </button>
            </div>
          </td>
          <td className="px-4 py-2.5">
            <div className="flex justify-end">
              <button type="button" onClick={() => openEdit(field)} className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 hover:text-emerald-700" title="Edit field label and order">
                <Pencil className="h-4 w-4" />
              </button>
            </div>
          </td>
        </tr>
      ))}
    </>
  )
}
