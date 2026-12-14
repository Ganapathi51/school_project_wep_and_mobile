import { useMemo, useState } from 'react'
import {
  Check,
  Eye,
  EyeOff,
  Image as ImageIcon,
  Layers,
  Plus,
  RotateCcw,
  Save,
  Sparkles,
  Trash2,
  Upload,
  X,
} from 'lucide-react'
import {
  cardPresets,
  createDefaultTemplateFields,
  demoCardData,
  getFieldCatalog,
  idCardBranches,
  idCardUsers,
  staticFieldCatalog,
} from '../../data/idCardData'
import { IdCardCanvas } from './IdCardCanvas'

const MAX_IMAGE_BYTES = 1.5 * 1024 * 1024

const TYPE_ICON = {
  text: Sparkles,
  photo: ImageIcon,
  logo: ImageIcon,
  band: Layers,
  line: Layers,
  qr: Layers,
}

const emptyForm = {
  branchId: '1',
  name: '',
  applicableUser: 'Student',
  widthMm: 55,
  heightMm: 88,
  backgroundImage: '',
  logo: '',
}

const buildNewField = (item, side, widthMm, heightMm, count) => {
  const type = item.type || (item.key.toLowerCase().includes('photo') ? 'photo' : 'text')
  return {
    id: `${side}-${item.key}-${Date.now().toString(36)}-${count}`,
    key: item.key,
    label: item.label,
    type,
    x: 3,
    y: Math.min(Math.max(heightMm - 8, 0), 4 + (count % 12) * 5),
    w: Math.min(item.w || 34, Math.max(widthMm - 6, 6)),
    h: item.h || 4,
    fontSize: item.fontSize ?? 2.6,
    color: item.color || (type === 'line' ? '#C9A34A' : '#0F3A78'),
    bold: Boolean(item.bold),
    align: item.align || 'left',
    showLabel: Boolean(item.showLabel),
    hideIfEmpty: type === 'text',
    visible: true,
  }
}

export function IdCardDesigner({ initialTemplate, onSave, onCancel }) {
  const [form, setForm] = useState(() =>
    initialTemplate
      ? {
          branchId: initialTemplate.branchId,
          name: initialTemplate.name,
          applicableUser: initialTemplate.applicableUser,
          widthMm: initialTemplate.widthMm,
          heightMm: initialTemplate.heightMm,
          backgroundImage: initialTemplate.backgroundImage || '',
          logo: initialTemplate.logo || '',
        }
      : { ...emptyForm },
  )
  const [front, setFront] = useState(
    () =>
      initialTemplate?.front ||
      createDefaultTemplateFields('Student', 55, 88).front,
  )
  const [back, setBack] = useState(
    () =>
      initialTemplate?.back ||
      createDefaultTemplateFields('Student', 55, 88).back,
  )
  const [side, setSide] = useState('front')
  const [selectedId, setSelectedId] = useState(null)
  const [previewOpen, setPreviewOpen] = useState(false)
  const [errors, setErrors] = useState({})

  const fields = side === 'front' ? front : back
  const selectedField = fields.find((field) => field.id === selectedId) || null
  const dynamicCatalog = useMemo(
    () => getFieldCatalog(form.applicableUser),
    [form.applicableUser],
  )
  const scale = Number(form.widthMm) > Number(form.heightMm) ? 3.9 : 5
  const widthMm = Number(form.widthMm) || 55
  const heightMm = Number(form.heightMm) || 88

  const setFields = (updater) => {
    if (side === 'front') setFront(updater)
    else setBack(updater)
  }

  const updateField = (id, patch) => {
    setFields((previous) =>
      previous.map((field) => (field.id === id ? { ...field, ...patch } : field)),
    )
  }

  const removeField = (id) => {
    setFields((previous) => previous.filter((field) => field.id !== id))
    if (selectedId === id) setSelectedId(null)
  }

  const addField = (item) => {
    const newField = buildNewField(item, side, widthMm, heightMm, fields.length)
    setFields((previous) => [...previous, newField])
    setSelectedId(newField.id)
  }

  const resetLayout = () => {
    const seeded = createDefaultTemplateFields(form.applicableUser, widthMm, heightMm)
    setFront(seeded.front)
    setBack(seeded.back)
    setSelectedId(null)
  }

  const handleUserChange = (user) => {
    const seeded = createDefaultTemplateFields(user, widthMm, heightMm)
    setForm((previous) => ({ ...previous, applicableUser: user }))
    setFront(seeded.front)
    setBack(seeded.back)
    setSide('front')
    setSelectedId(null)
  }

  const handlePresetChange = (value) => {
    const preset = cardPresets.find((item) => item.label === value)
    if (!preset) return
    setForm((previous) => ({
      ...previous,
      widthMm: preset.widthMm,
      heightMm: preset.heightMm,
    }))
  }

  const handleImageUpload = (event, key) => {
    const file = event.target.files?.[0]
    event.target.value = ''
    if (!file) return
    if (!file.type.startsWith('image/')) {
      setErrors((previous) => ({ ...previous, [key]: 'Please choose a PNG, JPG or WEBP image.' }))
      return
    }
    if (file.size > MAX_IMAGE_BYTES) {
      setErrors((previous) => ({ ...previous, [key]: 'Image must be smaller than 1.5 MB.' }))
      return
    }
    const reader = new FileReader()
    reader.onload = () => {
      setForm((previous) => ({ ...previous, [key]: reader.result }))
      setErrors((previous) => ({ ...previous, [key]: '' }))
    }
    reader.readAsDataURL(file)
  }

  const validate = () => {
    const nextErrors = {}
    if (!form.branchId) nextErrors.branchId = 'Select a branch.'
    if (!form.name.trim()) nextErrors.name = 'Template name is required.'
    if (!form.applicableUser) nextErrors.applicableUser = 'Choose the applicable user.'
    if (!widthMm || widthMm < 30 || widthMm > 120) nextErrors.widthMm = 'Width must be 30–120 mm.'
    if (!heightMm || heightMm < 30 || heightMm > 120) {
      nextErrors.heightMm = 'Height must be 30–120 mm.'
    }
    setErrors(nextErrors)
    return Object.keys(nextErrors).length === 0
  }

  const handleSave = () => {
    if (!validate()) return
    onSave({
      ...form,
      name: form.name.trim(),
      widthMm,
      heightMm,
      front,
      back,
    })
  }

  const inputClass =
    'mt-1 w-full rounded-xl border border-slate-200 bg-slate-50/70 px-3 py-2 text-xs font-medium text-slate-800 focus:border-emerald-600 focus:bg-white focus:outline-none'
  const labelText = 'text-[11px] font-bold text-slate-700'

  return (
    <div className="space-y-5">
      {/* Basic details */}
      <div className="rounded-2xl border border-slate-200/90 bg-white p-5 shadow-xs">
        <div className="flex items-center gap-2 border-b border-slate-100 pb-3">
          <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700">
            <Layers className="h-4 w-4" />
          </span>
          <div>
            <h2 className="text-sm font-bold text-slate-900">Basic Details</h2>
            <p className="text-[11px] text-slate-500">
              Template identity, size and background artwork
            </p>
          </div>
        </div>

        <div className="mt-4 grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          <div>
            <label className={labelText}>Branch *</label>
            <select
              value={form.branchId}
              onChange={(event) =>
                setForm((previous) => ({ ...previous, branchId: event.target.value }))
              }
              className={inputClass}
            >
              {idCardBranches.map((branch) => (
                <option key={branch.id} value={branch.id}>
                  {branch.name}
                </option>
              ))}
            </select>
            {errors.branchId && <p className="mt-1 text-[10px] font-semibold text-rose-600">{errors.branchId}</p>}
          </div>

          <div>
            <label className={labelText}>Template Name *</label>
            <input
              type="text"
              value={form.name}
              placeholder="e.g. Student Classic Blue (Vertical)"
              onChange={(event) =>
                setForm((previous) => ({ ...previous, name: event.target.value }))
              }
              className={inputClass}
            />
            {errors.name && <p className="mt-1 text-[10px] font-semibold text-rose-600">{errors.name}</p>}
          </div>

          <div>
            <label className={labelText}>Applicable User *</label>
            <select
              value={form.applicableUser}
              onChange={(event) => handleUserChange(event.target.value)}
              className={inputClass}
            >
              {idCardUsers.map((user) => (
                <option key={user} value={user}>
                  {user}
                </option>
              ))}
            </select>
            <p className="mt-1 text-[10px] text-slate-400">
              Fields reload to match the selected user type.
            </p>
          </div>

          <div>
            <label className={labelText}>Card Size Preset</label>
            <select
              value=""
              onChange={(event) => handlePresetChange(event.target.value)}
              className={inputClass}
            >
              <option value="">Custom size…</option>
              {cardPresets.map((preset) => (
                <option key={preset.label} value={preset.label}>
                  {preset.label}
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className={labelText}>Card Width (mm) *</label>
              <input
                type="number"
                min="30"
                max="120"
                step="0.5"
                value={form.widthMm}
                onChange={(event) =>
                  setForm((previous) => ({ ...previous, widthMm: event.target.value }))
                }
                className={inputClass}
              />
              {errors.widthMm && <p className="mt-1 text-[10px] font-semibold text-rose-600">{errors.widthMm}</p>}
            </div>
            <div>
              <label className={labelText}>Card Height (mm) *</label>
              <input
                type="number"
                min="30"
                max="120"
                step="0.5"
                value={form.heightMm}
                onChange={(event) =>
                  setForm((previous) => ({ ...previous, heightMm: event.target.value }))
                }
                className={inputClass}
              />
              {errors.heightMm && <p className="mt-1 text-[10px] font-semibold text-rose-600">{errors.heightMm}</p>}
            </div>
          </div>

          <div>
            <label className={labelText}>Background Image</label>
            <div className="mt-1 flex items-center gap-2">
              <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-[11px] font-bold text-slate-700 hover:bg-slate-50">
                <Upload className="h-3.5 w-3.5 text-emerald-700" /> Upload
                <input
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={(event) => handleImageUpload(event, 'backgroundImage')}
                />
              </label>
              {form.backgroundImage && (
                <button
                  type="button"
                  onClick={() => setForm((previous) => ({ ...previous, backgroundImage: '' }))}
                  className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                  title="Remove background"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              )}
              <span className="truncate text-[10px] text-slate-400">PNG / JPG · max 1.5 MB</span>
            </div>
            {errors.backgroundImage && (
              <p className="mt-1 text-[10px] font-semibold text-rose-600">{errors.backgroundImage}</p>
            )}
          </div>

          <div>
            <label className={labelText}>School Logo</label>
            <div className="mt-1 flex items-center gap-2">
              <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-[11px] font-bold text-slate-700 hover:bg-slate-50">
                <Upload className="h-3.5 w-3.5 text-emerald-700" /> Upload Logo
                <input
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={(event) => handleImageUpload(event, 'logo')}
                />
              </label>
              {form.logo && (
                <button
                  type="button"
                  onClick={() => setForm((previous) => ({ ...previous, logo: '' }))}
                  className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                  title="Remove logo"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              )}
              <span className="truncate text-[10px] text-slate-400">Defaults to school emblem</span>
            </div>
            {errors.logo && <p className="mt-1 text-[10px] font-semibold text-rose-600">{errors.logo}</p>}
          </div>
        </div>
      </div>

      {/* Designer */}
      <div className="rounded-2xl border border-slate-200/90 bg-white shadow-xs">
        <div className="flex flex-col gap-3 border-b border-slate-100 p-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="text-sm font-bold text-slate-900">Template Design Area</h2>
            <p className="text-[11px] text-slate-500">
              Add fields, then drag to position and use the corner handle to resize.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={resetLayout}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 px-3 py-1.5 text-[11px] font-bold text-slate-600 hover:bg-slate-50"
            >
              <RotateCcw className="h-3.5 w-3.5" /> Reset Layout
            </button>
            <div className="flex rounded-xl border border-slate-200 bg-slate-50 p-0.5">
              {['front', 'back'].map((value) => (
                <button
                  key={value}
                  type="button"
                  onClick={() => {
                    setSide(value)
                    setSelectedId(null)
                  }}
                  className={`rounded-lg px-3 py-1.5 text-[11px] font-bold capitalize transition-colors ${
                    side === value
                      ? 'bg-white text-emerald-800 shadow-2xs'
                      : 'text-slate-500 hover:text-slate-700'
                  }`}
                >
                  {value} Side ({value === 'front' ? front.length : back.length})
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="grid gap-4 p-4 lg:grid-cols-[230px_minmax(0,1fr)_250px]">
          {/* Palette */}
          <div className="space-y-3">
            <div className="rounded-xl border border-slate-200 bg-slate-50/60 p-3">
              <p className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
                {form.applicableUser} Dynamic Fields
              </p>
              <div className="mt-2 space-y-1.5">
                {dynamicCatalog.map((item) => (
                  <button
                    key={item.key}
                    type="button"
                    onClick={() => addField(item)}
                    className="flex w-full items-center justify-between gap-2 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-[11px] font-semibold text-slate-700 hover:border-emerald-300 hover:bg-emerald-50/50"
                  >
                    <span className="truncate">{item.label}</span>
                    <Plus className="h-3 w-3 shrink-0 text-emerald-700" />
                  </button>
                ))}
              </div>
            </div>

            <div className="rounded-xl border border-slate-200 bg-slate-50/60 p-3">
              <p className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
                Labels, Logo &amp; Decorations
              </p>
              <div className="mt-2 space-y-1.5">
                {staticFieldCatalog.map((item) => (
                  <button
                    key={item.key}
                    type="button"
                    onClick={() => addField(item)}
                    className="flex w-full items-center justify-between gap-2 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-[11px] font-semibold text-slate-700 hover:border-emerald-300 hover:bg-emerald-50/50"
                  >
                    <span className="truncate">{item.label}</span>
                    <Plus className="h-3 w-3 shrink-0 text-emerald-700" />
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Stage */}
          <div className="rounded-xl border border-slate-200 bg-[radial-gradient(#cbd5e1_1px,transparent_1px)] [background-size:16px_16px] p-4">
            <div className="flex min-h-[520px] items-center justify-center overflow-auto">
              <div className="rounded-lg border border-slate-300 bg-white shadow-xl">
                <IdCardCanvas
                  template={{ ...form, widthMm, heightMm, front, back }}
                  data={demoCardData[form.applicableUser]}
                  side={side}
                  scale={scale}
                  interactive
                  selectedFieldId={selectedId}
                  onSelectField={setSelectedId}
                  onFieldUpdate={updateField}
                />
              </div>
            </div>
            <p className="mt-2 text-center text-[10px] font-medium text-slate-400">
              {side} side · {widthMm} × {heightMm} mm · {fields.length} elements · drag to move
            </p>
          </div>

          {/* Inspector */}
          <div className="space-y-3">
            <div className="rounded-xl border border-slate-200 bg-slate-50/60 p-3">
              <p className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
                Layers · {side}
              </p>
              <div className="mt-2 max-h-52 space-y-1 overflow-y-auto pr-1">
                {fields.length === 0 && (
                  <p className="rounded-lg bg-white p-2 text-[10px] text-slate-400">
                    No elements yet. Add fields from the left palette.
                  </p>
                )}
                {[...fields].reverse().map((field) => {
                  const Icon = TYPE_ICON[field.type] || Sparkles
                  return (
                    <div
                      key={field.id}
                      className={`flex items-center gap-1.5 rounded-lg border px-2 py-1.5 ${
                        selectedId === field.id
                          ? 'border-emerald-300 bg-emerald-50'
                          : 'border-slate-200 bg-white'
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() => setSelectedId(field.id)}
                        className="flex min-w-0 flex-1 items-center gap-1.5 text-left"
                      >
                        <Icon className="h-3 w-3 shrink-0 text-emerald-700" />
                        <span className="truncate text-[10.5px] font-semibold text-slate-700">
                          {field.label}
                        </span>
                      </button>
                      <button
                        type="button"
                        onClick={() => updateField(field.id, { visible: field.visible === false })}
                        className="rounded p-0.5 text-slate-400 hover:text-emerald-700"
                        title={field.visible === false ? 'Show field' : 'Hide field'}
                      >
                        {field.visible === false ? (
                          <EyeOff className="h-3 w-3" />
                        ) : (
                          <Eye className="h-3 w-3" />
                        )}
                      </button>
                      <button
                        type="button"
                        onClick={() => removeField(field.id)}
                        className="rounded p-0.5 text-slate-400 hover:text-rose-600"
                        title="Delete field"
                      >
                        <Trash2 className="h-3 w-3" />
                      </button>
                    </div>
                  )
                })}
              </div>
            </div>

            <div className="rounded-xl border border-slate-200 bg-slate-50/60 p-3">
              <p className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
                Field Properties
              </p>
              {!selectedField ? (
                <p className="mt-2 rounded-lg bg-white p-2 text-[10px] text-slate-400">
                  Select an element inside the card to adjust its position, size and style.
                </p>
              ) : (
                <div className="mt-2 space-y-2">
                  {selectedField.type === 'text' && (
                    <div>
                      <label className="text-[10px] font-bold text-slate-600">Label / Field Name</label>
                      <input
                        type="text"
                        value={selectedField.label}
                        onChange={(event) =>
                          updateField(selectedField.id, { label: event.target.value })
                        }
                        className="mt-0.5 w-full rounded-lg border border-slate-200 bg-white px-2 py-1.5 text-[11px] text-slate-800 focus:border-emerald-600 focus:outline-none"
                      />
                    </div>
                  )}

                  <div className="grid grid-cols-2 gap-2">
                    {[
                      ['x', 'X (mm)'],
                      ['y', 'Y (mm)'],
                      ['w', 'Width (mm)'],
                      ['h', 'Height (mm)'],
                    ].map(([key, label]) => (
                      <div key={key}>
                        <label className="text-[10px] font-bold text-slate-600">{label}</label>
                        <input
                          type="number"
                          step="0.5"
                          min="0"
                          max={key === 'x' || key === 'w' ? widthMm : heightMm}
                          value={selectedField[key]}
                          onChange={(event) =>
                            updateField(selectedField.id, {
                              [key]: Math.max(0, Number(event.target.value) || 0),
                            })
                          }
                          className="mt-0.5 w-full rounded-lg border border-slate-200 bg-white px-2 py-1.5 text-[11px] text-slate-800 focus:border-emerald-600 focus:outline-none"
                        />
                      </div>
                    ))}
                  </div>

                  {selectedField.type === 'text' && (
                    <>
                      <div className="grid grid-cols-2 gap-2">
                        <div>
                          <label className="text-[10px] font-bold text-slate-600">Font Size (mm)</label>
                          <input
                            type="number"
                            step="0.1"
                            min="1"
                            max="12"
                            value={selectedField.fontSize}
                            onChange={(event) =>
                              updateField(selectedField.id, {
                                fontSize: Number(event.target.value) || 1,
                              })
                            }
                            className="mt-0.5 w-full rounded-lg border border-slate-200 bg-white px-2 py-1.5 text-[11px] text-slate-800 focus:border-emerald-600 focus:outline-none"
                          />
                        </div>
                        <div>
                          <label className="text-[10px] font-bold text-slate-600">Align</label>
                          <select
                            value={selectedField.align || 'left'}
                            onChange={(event) =>
                              updateField(selectedField.id, { align: event.target.value })
                            }
                            className="mt-0.5 w-full rounded-lg border border-slate-200 bg-white px-2 py-1.5 text-[11px] text-slate-800 focus:border-emerald-600 focus:outline-none"
                          >
                            <option value="left">Left</option>
                            <option value="center">Center</option>
                            <option value="right">Right</option>
                          </select>
                        </div>
                      </div>

                      <div className="flex items-center gap-2">
                        <label className="text-[10px] font-bold text-slate-600">Color</label>
                        <input
                          type="color"
                          value={selectedField.color || '#0F3A78'}
                          onChange={(event) =>
                            updateField(selectedField.id, { color: event.target.value })
                          }
                          className="h-7 w-10 cursor-pointer rounded border border-slate-200 bg-white"
                        />
                        <button
                          type="button"
                          onClick={() =>
                            updateField(selectedField.id, { bold: !selectedField.bold })
                          }
                          className={`rounded-lg border px-2.5 py-1 text-[10px] font-bold ${
                            selectedField.bold
                              ? 'border-emerald-300 bg-emerald-50 text-emerald-800'
                              : 'border-slate-200 bg-white text-slate-600'
                          }`}
                        >
                          Bold
                        </button>
                      </div>

                      <label className="flex items-center gap-2 text-[10.5px] font-semibold text-slate-600">
                        <input
                          type="checkbox"
                          checked={Boolean(selectedField.showLabel)}
                          onChange={(event) =>
                            updateField(selectedField.id, { showLabel: event.target.checked })
                          }
                          className="h-3.5 w-3.5 accent-emerald-700"
                        />
                        Show label before value
                      </label>

                      <label className="flex items-center gap-2 text-[10.5px] font-semibold text-slate-600">
                        <input
                          type="checkbox"
                          checked={selectedField.hideIfEmpty !== false}
                          onChange={(event) =>
                            updateField(selectedField.id, {
                              hideIfEmpty: event.target.checked,
                            })
                          }
                          className="h-3.5 w-3.5 accent-emerald-700"
                        />
                        Hide when value is empty
                      </label>
                    </>
                  )}

                  {(selectedField.type === 'band' || selectedField.type === 'line') && (
                    <div className="flex items-center gap-2">
                      <label className="text-[10px] font-bold text-slate-600">Fill Color</label>
                      <input
                        type="color"
                        value={selectedField.color || '#0F3A78'}
                        onChange={(event) =>
                          updateField(selectedField.id, { color: event.target.value })
                        }
                        className="h-7 w-10 cursor-pointer rounded border border-slate-200 bg-white"
                      />
                    </div>
                  )}

                  <button
                    type="button"
                    onClick={() => removeField(selectedField.id)}
                    className="inline-flex w-full items-center justify-center gap-1.5 rounded-lg border border-rose-200 bg-rose-50 px-2 py-1.5 text-[10.5px] font-bold text-rose-700 hover:bg-rose-100"
                  >
                    <Trash2 className="h-3 w-3" /> Remove Element
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Actions */}
      <div className="sticky bottom-3 z-20 flex flex-col gap-3 rounded-2xl border border-slate-200 bg-white/95 p-3.5 shadow-lg backdrop-blur sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-2 text-[11px] font-medium text-slate-500">
          <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-emerald-50 text-emerald-700">
            <Check className="h-3.5 w-3.5" />
          </span>
          {initialTemplate ? 'Editing existing template' : 'Creating a new template'} ·{' '}
          {form.applicableUser} · {front.length + back.length} elements
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onCancel}
            className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-bold text-slate-600 hover:bg-slate-50"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={() => setPreviewOpen(true)}
            className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-2 text-xs font-bold text-emerald-800 hover:bg-emerald-100"
          >
            <Eye className="h-4 w-4" /> Preview
          </button>
          <button
            type="button"
            onClick={handleSave}
            className="inline-flex items-center gap-2 rounded-xl bg-forest px-5 py-2 text-xs font-bold text-cream shadow-xs hover:bg-forest/90"
          >
            <Save className="h-4 w-4 text-gold" /> Save Template
          </button>
        </div>
      </div>

      {/* Preview modal */}
      {previewOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-xs animate-fade-overlay">
          <div className="max-h-[92vh] w-full max-w-4xl overflow-y-auto rounded-3xl border border-slate-200 bg-white p-5 shadow-2xl animate-modal-pop">
            <div className="flex items-start justify-between gap-3 border-b border-slate-100 pb-3">
              <div>
                <h3 className="text-sm font-bold text-slate-900">Template Preview</h3>
                <p className="text-[11px] text-slate-500">
                  {form.name || 'Untitled template'} · {form.applicableUser} · {widthMm} ×{' '}
                  {heightMm} mm
                </p>
              </div>
              <button
                type="button"
                onClick={() => setPreviewOpen(false)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="flex flex-wrap items-center justify-center gap-6 py-5">
              {['front', 'back'].map((value) => (
                <div key={value} className="text-center">
                  <p className="mb-2 text-[10px] font-bold uppercase tracking-wider text-slate-400">
                    {value} side
                  </p>
                  <div className="inline-flex rounded-2xl border border-slate-200 bg-slate-100 p-3">
                    <div className="overflow-hidden rounded-[2mm] shadow-lg">
                      <IdCardCanvas
                        template={{ ...form, widthMm, heightMm, front, back }}
                        data={demoCardData[form.applicableUser]}
                        side={value}
                        scale={widthMm > heightMm ? 1.15 : 1.6}
                      />
                    </div>
                  </div>
                </div>
              ))}
            </div>

            <div className="flex items-center justify-end gap-2 border-t border-slate-100 pt-3">
              <button
                type="button"
                onClick={() => setPreviewOpen(false)}
                className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-bold text-slate-600 hover:bg-slate-50"
              >
                Close
              </button>
              <button
                type="button"
                onClick={() => {
                  setPreviewOpen(false)
                  handleSave()
                }}
                className="inline-flex items-center gap-2 rounded-xl bg-forest px-5 py-2 text-xs font-bold text-cream hover:bg-forest/90"
              >
                <Save className="h-4 w-4 text-gold" /> Save Template
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
