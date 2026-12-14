import { NavLink } from 'react-router-dom'
import { Upload, X } from 'lucide-react'
import { SETTINGS_TABS } from '../../../data/settingsData'
import { cn } from '../../../lib/utils'
import { inputClass } from '../academic/AcademicUI'

export function SettingsTabs() {
  return (
    <div className="flex gap-1 overflow-x-auto rounded-xl border border-slate-200 bg-white p-1 shadow-sm">
      {SETTINGS_TABS.map((tab) => (
        <NavLink
          key={tab.to}
          to={tab.to}
          className={({ isActive }) =>
            cn(
              'whitespace-nowrap rounded-lg px-2.5 py-1.5 text-[11px] font-bold transition-colors',
              isActive
                ? 'bg-emerald-800 text-white shadow-sm'
                : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900',
            )
          }
        >
          {tab.label}
        </NavLink>
      ))}
    </div>
  )
}

export function SectionCard({ title, description, icon: Icon, action, children, className }) {
  return (
    <section className={cn('rounded-xl border border-slate-200 bg-white shadow-sm', className)}>
      <div className="flex flex-col gap-2 border-b border-slate-100 px-3.5 py-2.5 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-start gap-2.5">
          {Icon && (
            <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-emerald-50 text-emerald-800">
              <Icon className="h-4 w-4" />
            </span>
          )}
          <div>
            <h2 className="text-sm font-bold text-slate-900">{title}</h2>
            {description && <p className="text-[11px] text-slate-500">{description}</p>}
          </div>
        </div>
        {action}
      </div>
      <div className="p-3.5">{children}</div>
    </section>
  )
}

export function Toggle({ checked, onChange, label, description, disabled = false }) {
  return (
    <div className="flex items-start justify-between gap-3 rounded-lg border border-slate-200 bg-slate-50/60 px-3 py-2">
      <div className="min-w-0">
        {label && <p className="text-[11px] font-bold text-slate-700">{label}</p>}
        {description && <p className="mt-0.5 text-[10px] leading-relaxed text-slate-500">{description}</p>}
      </div>
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        aria-label={label || 'Toggle'}
        disabled={disabled}
        onClick={() => onChange(!checked)}
        className={cn(
          'relative mt-0.5 inline-flex h-5 w-9 shrink-0 items-center rounded-full transition-colors',
          checked ? 'bg-emerald-700' : 'bg-slate-300',
          disabled && 'cursor-not-allowed opacity-50',
        )}
      >
        <span
          className={cn(
            'inline-block h-4 w-4 transform rounded-full bg-white shadow transition-transform',
            checked ? 'translate-x-[18px]' : 'translate-x-0.5',
          )}
        />
      </button>
    </div>
  )
}

export function FilePreviewField({ label, value, onFile, onClear, hint, accept = 'image/*' }) {
  return (
    <div>
      <span className="text-[11px] font-bold text-slate-700">{label}</span>
      <div className="mt-1 flex items-center gap-3 rounded-xl border border-dashed border-slate-300 bg-slate-50/60 p-2.5">
        <span className="flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-lg border border-slate-200 bg-white">
          {value ? (
            <img src={value} alt={label} className="h-full w-full object-contain" />
          ) : (
            <Upload className="h-4 w-4 text-slate-400" />
          )}
        </span>
        <div className="min-w-0 flex-1">
          <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-[10px] font-bold text-slate-700 hover:bg-slate-50">
            <Upload className="h-3 w-3" />
            Choose file
            <input
              type="file"
              accept={accept}
              className="hidden"
              onChange={(event) => {
                const file = event.target.files?.[0]
                if (file) {
                  const reader = new FileReader()
                  reader.onload = () => onFile(String(reader.result || ''), file.name)
                  reader.readAsDataURL(file)
                }
                event.target.value = ''
              }}
            />
          </label>
          <p className="mt-1 truncate text-[10px] text-slate-400">{hint || 'PNG, JPG or SVG. Max 2 MB.'}</p>
        </div>
        {value && (
          <button
            type="button"
            onClick={onClear}
            className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-rose-600"
            aria-label={`Remove ${label}`}
          >
            <X className="h-3.5 w-3.5" />
          </button>
        )}
      </div>
    </div>
  )
}

export function ColorField({ label, value, onChange }) {
  return (
    <label className="block">
      <span className="text-[11px] font-bold text-slate-700">{label}</span>
      <div className="mt-1 flex items-center gap-2">
        <input
          type="color"
          value={value}
          onChange={(event) => onChange(event.target.value)}
          className="h-9 w-12 cursor-pointer rounded-lg border border-slate-200 bg-white p-1"
        />
        <input
          value={value}
          onChange={(event) => onChange(event.target.value)}
          className={cn(inputClass, 'flex-1 uppercase')}
        />
      </div>
    </label>
  )
}
