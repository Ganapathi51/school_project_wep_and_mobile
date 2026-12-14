import { isValidElement, useCallback, useEffect, useRef, useState } from 'react'
import {
  AlertTriangle,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Inbox,
  Plus,
  X,
} from 'lucide-react'
import { cn } from '../../../lib/utils'
import { clearAcademicSyncError, useAcademicStore } from './academicStore'
import { clearExamSyncError, useExamStore } from '../../../data/examStore'
import { clearOnlineExamSyncError, useOnlineExamStore } from '../../../data/onlineExamStore'
import { clearTransportSyncError, useTransportStore } from '../../../data/transportStore'
import { clearDailyActivitiesSyncError, useDailyActivitiesStore } from '../../../data/dailyActivitiesStore'
import { clearSASyncError, useSAStore } from '../../../data/studentAccountingStore'
import { clearOASyncError, useOAStore } from '../../../data/officeAccountingStore'
import { clearSettingsSyncError, useSettingsStore } from '../../../data/settingsStore'

export function PageHeader({ icon: Icon, title, subtitle, children, onAdd, addLabel = 'Add', className }) {
  return (
    <div
      className={cn(
        'flex flex-col gap-3 rounded-xl border border-slate-200 bg-white p-3.5 shadow-sm sm:flex-row sm:items-center sm:justify-between',
        className,
      )}
    >
      <div className="flex min-w-0 items-center gap-2.5">
        {Icon && (
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-emerald-50 text-emerald-800">
            <Icon className="h-4 w-4" />
          </span>
        )}
        <div className="min-w-0">
          <h1 className="truncate text-base font-bold tracking-tight text-slate-900">{title}</h1>
          {subtitle && <p className="mt-0.5 truncate text-[11px] text-slate-500">{subtitle}</p>}
        </div>
      </div>
      {(children || onAdd) && (
        <div className="flex flex-wrap items-center gap-2">
          {children}
          {onAdd && (
            <button
              type="button"
              onClick={onAdd}
              className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-emerald-800 px-3 text-[11px] font-bold text-white shadow-sm transition-colors hover:bg-emerald-700"
            >
              <Plus className="h-3.5 w-3.5" />
              {addLabel}
            </button>
          )}
        </div>
      )}
    </div>
  )
}

export function Tabs({ tabs, active, onChange }) {
  return (
    <div className="flex flex-wrap items-center gap-1 rounded-xl border border-slate-200 bg-white p-1 shadow-sm">
      {tabs.map((tab) => {
        const Icon = tab.icon
        return (
          <button
            key={tab.key}
            type="button"
            onClick={() => onChange(tab.key)}
            className={cn(
              'flex h-8 items-center gap-1.5 rounded-lg px-2.5 text-[11px] font-bold transition-colors',
              active === tab.key
                ? 'bg-emerald-800 text-white shadow-sm'
                : 'text-slate-600 hover:bg-slate-100',
            )}
          >
            {Icon && <Icon className="h-3.5 w-3.5" />}
            <span>{tab.label}</span>
            {typeof tab.count === 'number' && (
              <span
                className={cn(
                  'rounded-full px-1.5 py-0.5 text-[10px] font-black',
                  active === tab.key ? 'bg-white/20 text-white' : 'bg-slate-100 text-slate-600',
                )}
              >
                {tab.count}
              </span>
            )}
          </button>
        )
      })}
    </div>
  )
}

export function Panel({ className, children, title, action }) {
  return (
    <div className={cn('rounded-xl border border-slate-200 bg-white shadow-sm', className)}>
      {title && (
        <div className="flex items-center justify-between gap-2 border-b border-slate-100 px-3.5 py-2.5">
          <h2 className="text-sm font-bold text-slate-900">{title}</h2>
          {action}
        </div>
      )}
      {children}
    </div>
  )
}

const TONE_ALIASES = { green: 'success', red: 'rose', amber: 'gold', yellow: 'gold', default: 'slate', gray: 'slate' }

export function SummaryCard({ label, value, hint, tone = 'emerald', icon, className }) {
  const tones = {
    emerald: 'text-emerald-800 bg-emerald-50',
    success: 'text-success-dark bg-success-bg',
    gold: 'text-gold-700 bg-gold-50',
    blue: 'text-blue-700 bg-blue-50',
    rose: 'text-rose-600 bg-rose-50',
    slate: 'text-slate-700 bg-slate-100',
  }
  const Icon = icon
  const iconNode = isValidElement(icon) ? icon : Icon ? <Icon className="h-3.5 w-3.5" /> : null
  const toneCls = tones[tone] || tones[TONE_ALIASES[tone]] || tones.emerald
  return (
    <Panel className={cn('p-3.5', className)}>
      <div className="flex items-start justify-between gap-2">
        <span className="text-[11px] font-medium text-slate-500">{label}</span>
        {iconNode && (
          <span className={cn('flex h-7 w-7 items-center justify-center rounded-lg', toneCls)}>
            {iconNode}
          </span>
        )}
      </div>
      <p className="mt-1 text-xl font-bold text-slate-900">{value}</p>
      {hint && <span className="mt-0.5 block text-[10px] font-medium text-slate-400">{hint}</span>}
    </Panel>
  )
}

export const inputClass =
  'h-9 w-full rounded-lg border border-slate-200 bg-white px-3 text-xs text-slate-800 placeholder:text-slate-400 focus:border-emerald-600 focus:outline-none disabled:cursor-not-allowed disabled:bg-slate-50 disabled:text-slate-400'

export const selectClass = inputClass

export function Field({ label, required, hint, error, children, className }) {
  return (
    <label className={cn('block', className)}>
      <span className="text-[11px] font-bold text-slate-700">
        {label} {required && <span aria-hidden="true" className="text-rose-500">*</span>}
      </span>
      <div className="mt-1">{children}</div>
      {error ? (
        <span className="mt-1 block text-[10px] font-semibold text-rose-600">{error}</span>
      ) : (
        hint && <span className="mt-1 block text-[10px] text-slate-400">{hint}</span>
      )}
    </label>
  )
}

export function SearchBox({ value, onChange, placeholder, className }) {
  return (
    <div className={cn('relative w-full', className)}>
      <svg
        className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <circle cx="11" cy="11" r="8" />
        <path d="m21 21-4.3-4.3" />
      </svg>
      <input
        type="text"
        value={value}
        onChange={(event) => onChange(event.target.value)}
        placeholder={placeholder}
        aria-label={placeholder}
        className="h-9 w-full rounded-lg border border-slate-200 bg-slate-50 pl-9 pr-3 text-xs text-slate-800 placeholder:text-slate-400 focus:border-emerald-600 focus:bg-white focus:outline-none"
      />
    </div>
  )
}

export function Modal({ open, onClose, title, subtitle, icon: Icon, children, footer, size = 'md', width }) {
  const dialogRef = useRef(null)
  const onCloseRef = useRef(onClose)

  useEffect(() => {
    onCloseRef.current = onClose
  }, [onClose])

  useEffect(() => {
    if (!open) return undefined
    const previousFocus = document.activeElement
    const node = dialogRef.current
    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    node?.focus()
    const handleKeyDown = (event) => {
      if (event.key === 'Escape') {
        if (document.querySelector('[role="alertdialog"]')) return
        event.preventDefault()
        onCloseRef.current?.()
        return
      }
      if (document.querySelector('[role="alertdialog"]')) return
      if (event.key !== 'Tab' || !node) return
      const focusable = node.querySelectorAll(
        'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])',
      )
      if (!focusable.length) return
      const first = focusable[0]
      const last = focusable[focusable.length - 1]
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault()
        last.focus()
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault()
        first.focus()
      }
    }
    document.addEventListener('keydown', handleKeyDown)
    return () => {
      document.removeEventListener('keydown', handleKeyDown)
      document.body.style.overflow = previousOverflow
      previousFocus?.focus?.()
    }
  }, [open])

  if (!open) return null
  const sizes = {
    sm: 'max-w-sm',
    md: 'max-w-md',
    lg: 'max-w-xl',
    xl: 'max-w-3xl',
  }
  const widthCls = width || sizes[size] || sizes.md
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-3 backdrop-blur-sm"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onCloseRef.current?.()
      }}
    >
      <div
        ref={dialogRef}
        tabIndex={-1}
        role="dialog"
        aria-modal="true"
        aria-label={title}
        className={cn(
          'flex max-h-[min(92vh,52rem)] w-full flex-col overflow-hidden rounded-xl border border-slate-200 bg-white shadow-2xl outline-none animate-modal-pop',
          widthCls,
        )}
      >
        <div className="flex items-start justify-between gap-3 border-b border-slate-100 px-4 py-3">
          <div className="flex min-w-0 items-center gap-2.5">
            {Icon && (
              <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-emerald-50 text-emerald-800">
                <Icon className="h-3.5 w-3.5" />
              </span>
            )}
            <div className="min-w-0">
              <h3 className="text-sm font-bold text-slate-900">{title}</h3>
              {subtitle && <p className="text-[10.5px] text-slate-500">{subtitle}</p>}
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close dialog"
            className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-4 py-3">{children}</div>

        {footer && (
          <div className="flex flex-wrap items-center justify-end gap-2 border-t border-slate-100 px-4 py-2.5">
            {footer}
          </div>
        )}
      </div>
    </div>
  )
}

export function ConfirmDialog({
  open,
  onClose,
  onConfirm,
  title = 'Are you sure?',
  message,
  confirmLabel = 'Yes, Confirm',
  tone = 'danger',
}) {
  const onCloseRef = useRef(onClose)

  useEffect(() => {
    onCloseRef.current = onClose
  }, [onClose])

  useEffect(() => {
    if (!open) return undefined
    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    const handleKeyDown = (event) => {
      if (event.key === 'Escape') onCloseRef.current?.()
    }
    document.addEventListener('keydown', handleKeyDown)
    return () => {
      document.removeEventListener('keydown', handleKeyDown)
      document.body.style.overflow = previousOverflow
    }
  }, [open])

  if (!open) return null
  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm">
      <div
        role="alertdialog"
        aria-modal="true"
        aria-label={title}
        className="w-full max-w-sm rounded-xl border border-slate-200 bg-white p-4 text-center shadow-2xl animate-modal-pop"
      >
        <div
          className={cn(
            'mx-auto flex h-10 w-10 items-center justify-center rounded-xl',
            tone === 'danger' ? 'bg-rose-50 text-rose-600' : 'bg-amber-50 text-amber-600',
          )}
        >
          <AlertTriangle className="h-5 w-5" />
        </div>
        <h3 className="mt-2.5 text-sm font-bold text-slate-900">{title}</h3>
        <p className="mt-1 text-xs leading-relaxed text-slate-500">{message}</p>
        <div className="mt-4 flex items-center justify-center gap-2">
          <button
            type="button"
            onClick={onClose}
            className="h-9 rounded-lg border border-slate-200 px-3 text-xs font-bold text-slate-600 hover:bg-slate-50"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={onConfirm}
            className={cn(
              'h-9 rounded-lg px-3 text-xs font-bold text-white',
              tone === 'danger'
                ? 'bg-rose-600 hover:bg-rose-700'
                : 'bg-amber-600 hover:bg-amber-700',
            )}
          >
            {confirmLabel}
          </button>
        </div>
      </div>
    </div>
  )
}

export function StatusBadge({ status }) {
  const active = status === 'Active'
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] font-bold',
        active
          ? 'border-success/30 bg-success-bg text-success-dark'
          : 'border-slate-200 bg-slate-100 text-slate-400',
      )}
    >
      <span className={cn('h-1.5 w-1.5 rounded-full', active ? 'bg-success' : 'bg-slate-400')} />
      {status}
    </span>
  )
}

export function Pill({ children, tone = 'slate', className }) {
  const tones = {
    slate: 'border-slate-200 bg-slate-100 text-slate-400',
    emerald: 'border-success/30 bg-success-bg text-success-dark',
    success: 'border-success/30 bg-success-bg text-success-dark',
    gold: 'border-warning/30 bg-warning-bg text-warning-dark',
    warning: 'border-warning/30 bg-warning-bg text-warning-dark',
    blue: 'border-info/30 bg-info-bg text-info',
    info: 'border-info/30 bg-info-bg text-info',
    violet: 'border-violet-200 bg-violet-50 text-violet-700',
    rose: 'border-error/30 bg-error-bg text-error',
    error: 'border-error/30 bg-error-bg text-error',
  }
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] font-bold',
        tones[tone],
        className,
      )}
    >
      {children}
    </span>
  )
}

export function EmptyState({ icon: Icon = Inbox, title, message, description, action }) {
  const text = message ?? description
  return (
    <div className="flex flex-col items-center justify-center px-4 py-8 text-center">
      <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-slate-100 text-slate-400">
        <Icon className="h-5 w-5" />
      </span>
      <h3 className="mt-2 text-sm font-bold text-slate-900">{title}</h3>
      {text && <p className="mt-1 max-w-md text-xs leading-relaxed text-slate-500">{text}</p>}
      {action && <div className="mt-4">{action}</div>}
    </div>
  )
}

export function Paginator({ page, setPage, total, pageSize = 5, label = 'records' }) {
  const totalPages = Math.max(1, Math.ceil(total / pageSize))
  const current = Math.min(page, totalPages)
  const start = total === 0 ? 0 : (current - 1) * pageSize + 1
  const end = Math.min(current * pageSize, total)

  const pages = []
  const windowStart = Math.max(1, Math.min(current - 2, totalPages - 4))
  const windowEnd = Math.min(totalPages, windowStart + 4)
  for (let i = windowStart; i <= windowEnd; i += 1) pages.push(i)

  return (
    <div className="flex flex-col items-center justify-between gap-2 border-t border-slate-100 px-3 py-2.5 sm:flex-row">
      <span className="text-[10.5px] font-medium text-slate-500">
        Showing <span className="font-bold text-slate-700">{start}</span>–
        <span className="font-bold text-slate-700">{end}</span> of {total} {label}
      </span>
      <div className="flex items-center gap-1">
        <button
          type="button"
          onClick={() => setPage(Math.max(1, current - 1))}
          disabled={current === 1}
          className="rounded-lg border border-slate-200 p-1.5 text-slate-500 hover:bg-slate-50 disabled:opacity-40"
        >
          <ChevronLeft className="h-3.5 w-3.5" />
        </button>
        {pages.map((item) => (
          <button
            key={item}
            type="button"
            onClick={() => setPage(item)}
            className={cn(
              'h-7 min-w-7 rounded-lg px-2 text-[11px] font-bold transition-colors',
              item === current
                ? 'bg-emerald-800 text-white'
                : 'border border-slate-200 text-slate-600 hover:bg-slate-50',
            )}
          >
            {item}
          </button>
        ))}
        <button
          type="button"
          onClick={() => setPage(Math.min(totalPages, current + 1))}
          disabled={current === totalPages}
          className="rounded-lg border border-slate-200 p-1.5 text-slate-500 hover:bg-slate-50 disabled:opacity-40"
        >
          <ChevronRight className="h-3.5 w-3.5" />
        </button>
      </div>
    </div>
  )
}

export function useToast() {
  const [toast, setToast] = useState(null)

  useEffect(() => {
    if (!toast) return undefined
    const timer = setTimeout(() => setToast(null), 3200)
    return () => clearTimeout(timer)
  }, [toast])

  const notify = useCallback((message, type = 'success') => {
    setToast({ id: Date.now(), message, type })
  }, [])

  const clearToast = useCallback(() => {
    setToast(null)
  }, [])

  return {
    toast,
    notify,
    show: notify,
    toasts: toast ? [toast] : [],
    remove: clearToast,
    clearToast,
  }
}

export function ToastHost({ toast, onClose, toasts, remove }) {
  const { syncError } = useAcademicStore()
  const { syncError: examSyncError } = useExamStore()
  const { syncError: onlineSyncError } = useOnlineExamStore()
  const { syncError: transportSyncError } = useTransportStore()
  const { syncError: daSyncError } = useDailyActivitiesStore()
  const { syncError: saSyncError } = useSAStore()
  const { syncError: oaSyncError } = useOAStore()
  const { syncError: settingsSyncError } = useSettingsStore()
  const active =
    toast ??
    (Array.isArray(toasts) ? toasts[toasts.length - 1] : null) ??
    (syncError
      ? { type: 'error', message: syncError, clear: clearAcademicSyncError }
      : examSyncError
        ? { type: 'error', message: examSyncError, clear: clearExamSyncError }
        : onlineSyncError
          ? { type: 'error', message: onlineSyncError, clear: clearOnlineExamSyncError }
          : transportSyncError
            ? { type: 'error', message: transportSyncError, clear: clearTransportSyncError }
            : daSyncError
              ? { type: 'error', message: daSyncError, clear: clearDailyActivitiesSyncError }
              : saSyncError
                ? { type: 'error', message: saSyncError, clear: clearSASyncError }
                : oaSyncError
                  ? { type: 'error', message: oaSyncError, clear: clearOASyncError }
                  : settingsSyncError
                    ? { type: 'error', message: settingsSyncError, clear: clearSettingsSyncError }
                    : null)
  if (!active) return null
  toast = active
  onClose = active.clear || onClose || remove || (() => {})
  const error = toast.type === 'error'
  const warning = toast.type === 'warning'
  return (
    <div className="fixed bottom-4 right-4 z-[70] w-[calc(100%-2rem)] max-w-sm animate-fade-up" role="status" aria-live="polite">
      <div
        className={cn(
          'flex items-start gap-2.5 rounded-xl border bg-white px-3.5 py-2.5 shadow-2xl',
          error
            ? 'border-rose-200'
            : warning
              ? 'border-amber-200'
              : 'border-emerald-200',
        )}
      >
        <span
          className={cn(
            'mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-lg',
            error
              ? 'bg-rose-50 text-rose-600'
              : warning
                ? 'bg-amber-50 text-amber-600'
                : 'bg-emerald-50 text-emerald-700',
          )}
        >
          {error || warning ? (
            <AlertTriangle className="h-3.5 w-3.5" />
          ) : (
            <CheckCircle2 className="h-3.5 w-3.5" />
          )}
        </span>
        <div className="min-w-0 flex-1">
          <p className="text-xs font-bold text-slate-900">
            {error ? 'Action failed' : warning ? 'Please check' : 'Success'}
          </p>
          <p className="mt-0.5 text-[11px] leading-relaxed text-slate-600">{toast.message}</p>
        </div>
        <button
          type="button"
          onClick={onClose}
          className="rounded-lg p-1 text-slate-400 hover:bg-slate-100"
        >
          <X className="h-3.5 w-3.5" />
        </button>
      </div>
    </div>
  )
}

export function FilterGrid({ children, className }) {
  return <Panel className={cn('p-3.5', className)}>{children}</Panel>
}
