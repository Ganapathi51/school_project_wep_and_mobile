import { useMemo, useState } from 'react'
import {
  Eye,
  FormInput,
  ListPlus,
  Pencil,
  Plus,
  Power,
  Trash2,
  X,
} from 'lucide-react'
import {
  ConfirmDialog,
  EmptyState,
  Field,
  Modal,
  PageHeader,
  Paginator,
  Panel,
  Pill,
  SearchBox,
  SummaryCard,
  ToastHost,
  inputClass,
  selectClass,
  useToast,
} from '../academic/AcademicUI'
import { SettingsTabs, Toggle } from './SettingsUI'
import {
  addCustomField,
  deleteCustomField,
  toggleCustomFieldStatus,
  updateCustomField,
  useSettingsStore,
} from '../../../data/settingsStore'
import { customFieldCategories, customFieldTypes } from '../../../data/settingsData'

const PAGE_SIZE = 5

const blankForm = (order) => ({
  fieldName: '',
  fieldLabel: '',
  fieldType: 'Text',
  category: 'Student',
  placeholder: '',
  helpText: '',
  defaultValue: '',
  options: [],
  required: false,
  visible: true,
  order,
  status: 'Active',
  description: '',
})

export function CustomField() {
  const { customFields } = useSettingsStore()
  const toast = useToast()
  const [search, setSearch] = useState('')
  const [categoryFilter, setCategoryFilter] = useState('All')
  const [typeFilter, setTypeFilter] = useState('All')
  const [page, setPage] = useState(1)
  const [modal, setModal] = useState({ open: false, editing: null })
  const [form, setForm] = useState(() => blankForm(1))
  const [errors, setErrors] = useState({})
  const [optionDraft, setOptionDraft] = useState('')
  const [view, setView] = useState(null)
  const [confirm, setConfirm] = useState(null)

  const filtered = useMemo(() => {
    const query = search.toLowerCase()
    return customFields
      .filter((field) => {
        const matchesQuery =
          !query ||
          field.fieldLabel.toLowerCase().includes(query) ||
          field.fieldName.toLowerCase().includes(query) ||
          field.category.toLowerCase().includes(query)
        const matchesCategory = categoryFilter === 'All' || field.category === categoryFilter
        const matchesType = typeFilter === 'All' || field.fieldType === typeFilter
        return matchesQuery && matchesCategory && matchesType
      })
      .sort((a, b) => Number(a.order) - Number(b.order))
  }, [customFields, search, categoryFilter, typeFilter])

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE))
  const safePage = Math.min(page, totalPages)
  const rows = filtered.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE)
  const needsOptions = form.fieldType === 'Dropdown' || form.fieldType === 'Radio Button'

  const nextOrder = () => customFields.reduce((max, field) => Math.max(max, Number(field.order) || 0), 0) + 1

  const openAdd = () => {
    setForm(blankForm(nextOrder()))
    setErrors({})
    setOptionDraft('')
    setModal({ open: true, editing: null })
  }

  const openEdit = (field) => {
    setForm({ ...field, options: [...(field.options || [])] })
    setErrors({})
    setOptionDraft('')
    setModal({ open: true, editing: field })
  }

  const set = (key, value) => {
    setForm((prev) => ({ ...prev, [key]: value }))
    setErrors((prev) => ({ ...prev, [key]: undefined }))
  }

  const addOption = () => {
    const text = optionDraft.trim()
    if (!text) return
    setForm((prev) => ({ ...prev, options: [...prev.options, text] }))
    setOptionDraft('')
  }

  const updateOption = (index, value) => {
    setForm((prev) => ({ ...prev, options: prev.options.map((option, i) => (i === index ? value : option)) }))
  }

  const removeOption = (index) => {
    setForm((prev) => ({ ...prev, options: prev.options.filter((_, i) => i !== index) }))
  }

  const validate = () => {
    const next = {}
    if (!form.fieldLabel.trim()) next.fieldLabel = 'Field label is required'
    if (!form.fieldName.trim()) next.fieldName = 'Field name is required'
    else if (!/^[a-z][a-z0-9_]*$/.test(form.fieldName.trim())) {
      next.fieldName = 'Use lowercase letters, numbers and underscores only'
    } else {
      const duplicate = customFields.some(
        (field) => field.fieldName === form.fieldName.trim() && field.id !== modal.editing?.id,
      )
      if (duplicate) next.fieldName = 'A custom field with this name already exists'
    }
    if (needsOptions && form.options.filter((option) => option.trim()).length === 0) {
      next.options = 'Add at least one option for this field type'
    }
    setErrors(next)
    return !Object.keys(next).length
  }

  const save = () => {
    if (!validate()) return
    const payload = {
      ...form,
      fieldLabel: form.fieldLabel.trim(),
      fieldName: form.fieldName.trim(),
      order: Number(form.order) || 1,
      options: needsOptions ? form.options.map((option) => option.trim()).filter(Boolean) : [],
    }
    if (modal.editing) {
      updateCustomField(modal.editing.id, payload)
      toast.show('Custom field updated')
    } else {
      addCustomField(payload)
      toast.show('Custom field added')
    }
    setModal({ open: false, editing: null })
  }

  const handleDelete = () => {
    if (!confirm) return
    deleteCustomField(confirm.id)
    setConfirm(null)
    if (view?.id === confirm.id) setView(null)
    toast.show('Custom field deleted')
  }

  const toggleStatus = (field) => {
    toggleCustomFieldStatus(field.id)
    toast.show(`${field.fieldLabel} ${field.status === 'Active' ? 'deactivated' : 'activated'}`)
  }

  return (
    <div className="mx-auto max-w-7xl space-y-4">
      <ToastHost toasts={toast.toasts} remove={toast.remove} />
      <PageHeader icon={FormInput} title="Custom Field" subtitle="Create additional student information fields with dynamic options" onAdd={openAdd} addLabel="Add Custom Field" />

      <SettingsTabs />

      <div className="grid gap-3 sm:grid-cols-3">
        <SummaryCard label="Custom Fields" value={customFields.length} hint="Additional student fields" tone="emerald" icon={FormInput} />
        <SummaryCard label="Active Fields" value={customFields.filter((field) => field.status === 'Active').length} hint="Available on student forms" tone="blue" icon={Power} />
        <SummaryCard label="Required Fields" value={customFields.filter((field) => field.required).length} hint="Mandatory during entry" tone="gold" icon={ListPlus} />
      </div>

      <Panel>
        <div className="flex flex-col gap-3 border-b border-slate-100 p-4 sm:flex-row sm:items-center sm:justify-between">
          <SearchBox value={search} onChange={(value) => { setSearch(value); setPage(1) }} placeholder="Search custom fields..." />
          <div className="flex flex-wrap gap-2">
            <select className={selectClass} value={categoryFilter} onChange={(e) => { setCategoryFilter(e.target.value); setPage(1) }}>
              <option value="All">All Categories</option>
              {customFieldCategories.map((category) => <option key={category}>{category}</option>)}
            </select>
            <select className={selectClass} value={typeFilter} onChange={(e) => { setTypeFilter(e.target.value); setPage(1) }}>
              <option value="All">All Types</option>
              {customFieldTypes.map((type) => <option key={type}>{type}</option>)}
            </select>
          </div>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 text-[10px] font-bold uppercase tracking-wider text-slate-500">
              <tr>
                <th className="px-4 py-3">S.No</th>
                <th className="px-4 py-3">Field Label</th>
                <th className="px-4 py-3">Field Name</th>
                <th className="px-4 py-3">Field Type</th>
                <th className="px-4 py-3">Category</th>
                <th className="px-4 py-3 text-center">Required</th>
                <th className="px-4 py-3 text-center">Visibility</th>
                <th className="px-4 py-3 text-center">Order</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {rows.length ? (
                rows.map((field, index) => (
                  <tr key={field.id} className="hover:bg-slate-50/70">
                    <td className="px-4 py-3 text-slate-500">{(safePage - 1) * PAGE_SIZE + index + 1}</td>
                    <td className="px-4 py-3 font-semibold text-slate-800">{field.fieldLabel}</td>
                    <td className="px-4 py-3 font-mono text-[11px] text-slate-500">{field.fieldName}</td>
                    <td className="px-4 py-3"><span className="rounded-md bg-slate-100 px-2 py-0.5 text-[10px] font-bold text-slate-600">{field.fieldType}</span></td>
                    <td className="px-4 py-3">{field.category}</td>
                    <td className="px-4 py-3 text-center">
                      <span className={`rounded-full border px-2 py-0.5 text-[10px] font-bold ${field.required ? 'border-success/30 bg-success-bg text-success-dark' : 'border-slate-200 bg-slate-100 text-slate-500'}`}>
                        {field.required ? 'Yes' : 'No'}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-center">
                      <span className={`rounded-full border px-2 py-0.5 text-[10px] font-bold ${field.visible ? 'border-blue-200 bg-blue-50 text-blue-700' : 'border-slate-200 bg-slate-100 text-slate-500'}`}>
                        {field.visible ? 'Visible' : 'Hidden'}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-center font-bold text-slate-600">{field.order}</td>
                    <td className="px-4 py-3"><Pill tone={field.status === 'Active' ? 'emerald' : 'slate'}>{field.status}</Pill></td>
                    <td className="px-4 py-3">
                      <div className="flex items-center justify-end gap-1">
                        <button type="button" onClick={() => setView(field)} className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 hover:text-blue-700" title="View field details">
                          <Eye className="h-4 w-4" />
                        </button>
                        <button type="button" onClick={() => openEdit(field)} className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 hover:text-emerald-700" title="Edit custom field">
                          <Pencil className="h-4 w-4" />
                        </button>
                        <button type="button" onClick={() => toggleStatus(field)} className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 hover:text-indigo-700" title="Activate / Deactivate">
                          <Power className="h-4 w-4" />
                        </button>
                        <button type="button" onClick={() => setConfirm(field)} className="rounded-lg p-1.5 text-slate-500 hover:bg-rose-50 hover:text-rose-700" title="Delete custom field">
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={10} className="p-6">
                    <EmptyState icon={FormInput} title="No custom fields found" description="Adjust the filters or add a new custom field." action={<button type="button" onClick={openAdd} className="rounded-xl bg-emerald-800 px-3.5 py-2 text-xs font-bold text-white">Add Custom Field</button>} />
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
        <Paginator page={safePage} setPage={setPage} total={filtered.length} pageSize={PAGE_SIZE} label="custom fields" />
      </Panel>

      <Modal
        open={modal.open}
        onClose={() => setModal({ open: false, editing: null })}
        title={modal.editing ? 'Edit Custom Field' : 'Add Custom Field'}
        subtitle="Field definitions are saved in the MySQL database"
        icon={FormInput}
        size="lg"
        footer={
          <>
            <button type="button" onClick={() => setModal({ open: false, editing: null })} className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-bold text-slate-600 hover:bg-slate-50">Cancel</button>
            <button type="button" onClick={save} className="rounded-xl bg-emerald-800 px-4 py-2 text-xs font-bold text-white hover:bg-emerald-700">{modal.editing ? 'Update Field' : 'Add Field'}</button>
          </>
        }
      >
        <div className="grid gap-3 sm:grid-cols-2">
          <Field label="Field Label" required error={errors.fieldLabel}>
            <input className={inputClass} value={form.fieldLabel} onChange={(e) => set('fieldLabel', e.target.value)} placeholder="e.g. Aadhaar Number" />
          </Field>
          <Field label="Field Name" required error={errors.fieldName} hint="Lowercase identifier, e.g. aadhaar_number">
            <input className={inputClass} value={form.fieldName} onChange={(e) => set('fieldName', e.target.value)} placeholder="aadhaar_number" />
          </Field>
          <Field label="Field Type">
            <select className={selectClass} value={form.fieldType} onChange={(e) => set('fieldType', e.target.value)}>
              {customFieldTypes.map((type) => <option key={type}>{type}</option>)}
            </select>
          </Field>
          <Field label="Field Category">
            <select className={selectClass} value={form.category} onChange={(e) => set('category', e.target.value)}>
              {customFieldCategories.map((category) => <option key={category}>{category}</option>)}
            </select>
          </Field>
          <Field label="Placeholder">
            <input className={inputClass} value={form.placeholder} onChange={(e) => set('placeholder', e.target.value)} />
          </Field>
          <Field label="Default Value">
            <input className={inputClass} value={form.defaultValue} onChange={(e) => set('defaultValue', e.target.value)} />
          </Field>
          <div className="sm:col-span-2">
            <Field label="Help Text">
              <input className={inputClass} value={form.helpText} onChange={(e) => set('helpText', e.target.value)} />
            </Field>
          </div>
          <Field label="Display Order">
            <input type="number" min="1" className={inputClass} value={form.order} onChange={(e) => set('order', e.target.value)} />
          </Field>
          <Field label="Status">
            <select className={selectClass} value={form.status} onChange={(e) => set('status', e.target.value)}>
              <option>Active</option>
              <option>Inactive</option>
            </select>
          </Field>
          <div className="sm:col-span-2">
            <Field label="Description">
              <textarea rows={2} className={inputClass} value={form.description} onChange={(e) => set('description', e.target.value)} />
            </Field>
          </div>
          <Toggle label="Required Field" description="Applicants must fill this field." checked={form.required} onChange={(value) => set('required', value)} />
          <Toggle label="Visible" description="Show this field on student forms." checked={form.visible} onChange={(value) => set('visible', value)} />

          {needsOptions && (
            <div className="sm:col-span-2">
              <div className="rounded-xl border border-slate-200 bg-slate-50/60 p-3">
                <div className="flex items-center justify-between">
                  <h4 className="text-[11px] font-bold text-slate-700">Field Options</h4>
                  <span className="text-[10px] text-slate-400">{form.options.length} option(s)</span>
                </div>
                {errors.options && <p className="mt-1 text-[10px] font-semibold text-rose-600">{errors.options}</p>}
                <div className="mt-2 space-y-2">
                  {form.options.map((option, index) => (
                    <div key={index} className="flex items-center gap-2">
                      <input
                        className={inputClass}
                        value={option}
                        onChange={(e) => updateOption(index, e.target.value)}
                        placeholder={`Option ${index + 1}`}
                      />
                      <button type="button" onClick={() => removeOption(index)} className="rounded-lg border border-slate-200 bg-white p-1.5 text-slate-500 hover:bg-rose-50 hover:text-rose-600" aria-label="Remove option">
                        <X className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
                <div className="mt-2 flex items-center gap-2">
                  <input
                    className={inputClass}
                    value={optionDraft}
                    onChange={(e) => setOptionDraft(e.target.value)}
                    onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); addOption() } }}
                    placeholder="Type an option and press Add"
                  />
                  <button type="button" onClick={addOption} className="inline-flex shrink-0 items-center gap-1 rounded-lg border border-emerald-200 bg-emerald-50 px-2.5 py-2 text-[10px] font-bold text-emerald-800 hover:bg-emerald-100">
                    <Plus className="h-3 w-3" /> Add
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      </Modal>

      <Modal
        open={Boolean(view)}
        onClose={() => setView(null)}
        title="Custom Field Details"
        subtitle={view?.fieldLabel}
        icon={Eye}
        size="sm"
        footer={<button type="button" onClick={() => setView(null)} className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-bold text-slate-600 hover:bg-slate-50">Close</button>}
      >
        {view && (
          <div className="space-y-2 text-xs text-slate-600">
            <p><span className="font-bold text-slate-500">Label:</span> {view.fieldLabel}</p>
            <p><span className="font-bold text-slate-500">Name:</span> <span className="font-mono">{view.fieldName}</span></p>
            <p><span className="font-bold text-slate-500">Type:</span> {view.fieldType}</p>
            <p><span className="font-bold text-slate-500">Category:</span> {view.category}</p>
            <p><span className="font-bold text-slate-500">Placeholder:</span> {view.placeholder || '—'}</p>
            <p><span className="font-bold text-slate-500">Help Text:</span> {view.helpText || '—'}</p>
            <p><span className="font-bold text-slate-500">Default Value:</span> {view.defaultValue || '—'}</p>
            <p><span className="font-bold text-slate-500">Required:</span> {view.required ? 'Yes' : 'No'}</p>
            <p><span className="font-bold text-slate-500">Visible:</span> {view.visible ? 'Yes' : 'No'}</p>
            <p><span className="font-bold text-slate-500">Display Order:</span> {view.order}</p>
            <p><span className="font-bold text-slate-500">Status:</span> {view.status}</p>
            {view.options?.length > 0 && (
              <div>
                <p className="font-bold text-slate-500">Options:</p>
                <ul className="mt-1 list-inside list-disc space-y-0.5">
                  {view.options.map((option) => <li key={option}>{option}</li>)}
                </ul>
              </div>
            )}
            <p><span className="font-bold text-slate-500">Description:</span> {view.description || '—'}</p>
          </div>
        )}
      </Modal>

      <ConfirmDialog
        open={Boolean(confirm)}
        onClose={() => setConfirm(null)}
        onConfirm={handleDelete}
        title="Delete Custom Field"
        message={confirm ? `Delete the custom field “${confirm.fieldLabel}”? This cannot be undone in this demo.` : ''}
        confirmLabel="Delete Field"
      />
    </div>
  )
}
