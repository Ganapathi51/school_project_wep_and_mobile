import { useMemo, useState } from 'react'
import {
  BarChart3,
  BookOpen,
  Bus,
  Calendar,
  CalendarCheck,
  CheckCircle2,
  CheckSquare,
  Eye,
  FileEdit,
  GraduationCap,
  Home,
  Library,
  MessageSquare,
  QrCode,
  Receipt,
  BadgeDollarSign,
  Users,
  LayoutGrid,
  XCircle,
} from 'lucide-react'
import {
  ConfirmDialog,
  EmptyState,
  Modal,
  PageHeader,
  Panel,
  Pill,
  SearchBox,
  SummaryCard,
  ToastHost,
  selectClass,
  useToast,
} from '../academic/AcademicUI'
import { SettingsTabs, Toggle } from './SettingsUI'
import { toggleModule, useSettingsStore } from '../../../data/settingsStore'

const iconMap = {
  GraduationCap,
  Users,
  BookOpen,
  CalendarCheck,
  QrCode,
  Calendar,
  Receipt,
  BadgeDollarSign,
  Bus,
  BarChart3,
  Library,
  Home,
  MessageSquare,
  FileEdit,
  CheckSquare,
}

export function Modules() {
  const { modules } = useSettingsStore()
  const toast = useToast()
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState('All')
  const [confirmDisable, setConfirmDisable] = useState(null)
  const [info, setInfo] = useState(null)

  const filtered = useMemo(() => {
    const query = search.toLowerCase()
    return modules.filter((mod) => {
      const matchesQuery =
        !query ||
        mod.name.toLowerCase().includes(query) ||
        mod.description.toLowerCase().includes(query) ||
        mod.category.toLowerCase().includes(query)
      const enabledMatch =
        statusFilter === 'All' ||
        (statusFilter === 'Enabled' && mod.enabled) ||
        (statusFilter === 'Disabled' && !mod.enabled)
      return matchesQuery && enabledMatch
    })
  }, [modules, search, statusFilter])

  const enabled = modules.filter((mod) => mod.enabled).length

  const requestToggle = (mod) => {
    if (mod.enabled) {
      setConfirmDisable(mod)
      return
    }
    toggleModule(mod.id)
    toast.show(`${mod.name} enabled`)
  }

  const confirmDisableModule = () => {
    if (!confirmDisable) return
    toggleModule(confirmDisable.id)
    toast.show(`${confirmDisable.name} disabled`, 'warning')
    setConfirmDisable(null)
  }

  return (
    <div className="mx-auto max-w-7xl space-y-4">
      <ToastHost toasts={toast.toasts} remove={toast.remove} />
      <PageHeader icon={LayoutGrid} title="Modules" subtitle="Enable or disable ERP modules for this institution" />

      <SettingsTabs />

      <div className="grid gap-3 sm:grid-cols-3">
        <SummaryCard label="Total Modules" value={modules.length} hint="Registered application modules" tone="emerald" icon={LayoutGrid} />
        <SummaryCard label="Enabled Modules" value={enabled} hint="Visible in the admin panel" tone="blue" icon={CheckCircle2} />
        <SummaryCard label="Disabled Modules" value={modules.length - enabled} hint="Hidden from day-to-day use" tone="rose" icon={XCircle} />
      </div>

      <Panel className="p-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <SearchBox value={search} onChange={setSearch} placeholder="Search module name, category..." />
          <select className={selectClass} value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
            <option value="All">All Modules</option>
            <option>Enabled</option>
            <option>Disabled</option>
          </select>
        </div>
      </Panel>

      {filtered.length ? (
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {filtered.map((mod) => {
            const Icon = iconMap[mod.icon] || LayoutGrid
            return (
              <div key={mod.id} className="flex flex-col rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2.5">
                    <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-50 text-emerald-800">
                      <Icon className="h-5 w-5" />
                    </span>
                    <div>
                      <h3 className="text-sm font-bold text-slate-900">{mod.name}</h3>
                      <p className="text-[10px] font-semibold uppercase tracking-wide text-slate-400">{mod.category}</p>
                    </div>
                  </div>
                  <Pill tone={mod.enabled ? 'emerald' : 'slate'}>{mod.enabled ? 'Enabled' : 'Disabled'}</Pill>
                </div>
                <p className="mt-3 flex-1 text-[11px] leading-relaxed text-slate-500">{mod.description}</p>
                <div className="mt-3 flex items-center justify-between border-t border-slate-100 pt-3">
                  <Toggle checked={mod.enabled} onChange={() => requestToggle(mod)} label={mod.enabled ? 'Module enabled' : 'Module disabled'} />
                  <button type="button" onClick={() => setInfo(mod)} className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 hover:text-blue-700" title="View module information">
                    <Eye className="h-4 w-4" />
                  </button>
                </div>
              </div>
            )
          })}
        </div>
      ) : (
        <Panel>
          <EmptyState icon={LayoutGrid} title="No modules found" description="Try a different search term or status filter." />
        </Panel>
      )}

      <Modal
        open={Boolean(info)}
        onClose={() => setInfo(null)}
        title="Module Information"
        subtitle={info?.name}
        icon={info ? iconMap[info.icon] || LayoutGrid : LayoutGrid}
        size="sm"
        footer={<button type="button" onClick={() => setInfo(null)} className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-bold text-slate-600 hover:bg-slate-50">Close</button>}
      >
        {info && (
          <div className="space-y-3 text-xs text-slate-600">
            <div className="flex items-center gap-3 rounded-xl bg-slate-50 p-3">
              <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-white text-emerald-800 shadow-sm">
                {(() => {
                  const Icon = iconMap[info.icon] || LayoutGrid
                  return <Icon className="h-5 w-5" />
                })()}
              </span>
              <div>
                <p className="font-bold text-slate-900">{info.name}</p>
                <p className="text-[10px] uppercase tracking-wide text-slate-400">{info.category}</p>
              </div>
            </div>
            <p>{info.description}</p>
            <p><span className="font-bold text-slate-500">Status:</span> {info.enabled ? 'Enabled' : 'Disabled'}</p>
            <p><span className="font-bold text-slate-500">Module ID:</span> <span className="font-mono">{info.id}</span></p>
            <div className="rounded-lg border border-amber-200 bg-amber-50 p-2.5 text-[10px] text-amber-700">
              Toggling modules only changes this frontend display state. Routes and existing functionality remain untouched.
            </div>
          </div>
        )}
      </Modal>

      <ConfirmDialog
        open={Boolean(confirmDisable)}
        onClose={() => setConfirmDisable(null)}
        onConfirm={confirmDisableModule}
        title="Disable Module"
        message={confirmDisable ? `Disable ${confirmDisable.name}? Staff will no longer see this module in the demo menu state.` : ''}
        confirmLabel="Disable Module"
      />
    </div>
  )
}
