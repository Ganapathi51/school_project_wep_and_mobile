import { useCallback, useEffect, useMemo, useState } from 'react'
import { useOutletContext } from 'react-router-dom'
import {
  AlertTriangle,
  BookOpenCheck,
  CalendarDays,
  CheckCircle2,
  CheckSquare,
  ClipboardCheck,
  Clock,
  Download,
  Edit2,
  Lock,
  Plus,
  Power,
  Printer,
  ShieldCheck,
  Sparkles,
  Trash2,
  Users,
} from 'lucide-react'
import { cn, parseJsonResponse } from '../../lib/utils'
import { downloadTableCsv } from '../../lib/tableExport'
import { bootstrapSettings } from '../../data/settingsStore'
import {
  ConfirmDialog,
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
} from './academic/AcademicUI'

const DUTY_TYPES = [
  'Morning Assembly',
  'Gate Duty',
  'Step & Veranda Duty',
  'Bus / Van Escort Duty',
  'Exam Invigilation',
  'Lab & Library Supervision',
  'Board & Remote Incharge',
  'Restroom & Hygiene Check',
  'Playground Supervision',
  'Parent Helpdesk',
  'Administrative Task',
  'General Duty',
]

const ROSTER_CATEGORIES = [
  'Gate Duty',
  'Step & Veranda Duty',
  'Van Duty',
  'Board & Remote',
  'Restroom & Toilet',
  'Playground & Hygiene',
  'Excellence Kit & Abstract',
  'Student Toilet Rounds',
  'Prayer & Assembly',
  'Lunch & Classroom Check',
  'Cycle & Auto Stand',
  'General Duty',
]

const PRIORITIES = ['Low', 'Medium', 'High', 'Urgent']
const STATUSES = ['Pending', 'In Progress', 'Completed']

const priorityStyles = {
  Urgent: 'bg-rose-50 text-rose-700 border-rose-200',
  High: 'bg-amber-50 text-amber-800 border-amber-200',
  Medium: 'bg-blue-50 text-blue-700 border-blue-200',
  Low: 'bg-slate-100 text-slate-600 border-slate-200',
}

const statusStyles = {
  Completed: 'bg-success-bg text-success-dark border-success/30',
  'In Progress': 'bg-blue-50 text-blue-700 border-blue-200',
  Pending: 'bg-warning-bg text-warning-dark border-warning/30',
}

const checkPillStyles = {
  Done: 'border-emerald-300 bg-emerald-50 text-emerald-800',
  'Not Done': 'border-rose-300 bg-rose-50 text-rose-700',
  Pending: 'border-slate-200 bg-slate-50 text-slate-600',
}

const todayISO = () => new Date().toISOString().slice(0, 10)

const emptyTaskForm = (branchId) => ({
  branchId: branchId && branchId !== 'all' ? String(branchId) : '1',
  employeeId: '',
  title: '',
  dutyType: 'General Duty',
  priority: 'Medium',
  dueDate: todayISO(),
  timeSlot: '',
  description: '',
  status: 'Pending',
  remarks: '',
})

const emptyRosterForm = () => ({
  id: '',
  category: 'Gate Duty',
  checklistGroup: 'I. Gate & Arrival',
  area: '',
  zone: '',
  side: '',
  days: 'Daily (Mon - Sat)',
  inchargeNames: '',
  alternateNames: '',
  timeSlot: '',
  includeInChecklist: true,
})

function CheckStatusButtons({ current = 'Pending', disabled = false, onSelect }) {
  return (
    <div className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-white p-0.5">
      {['Done', 'Not Done', 'Pending'].map((opt) => (
        <button
          key={opt}
          type="button"
          disabled={disabled}
          onClick={() => onSelect(opt)}
          className={cn(
            'rounded-lg px-2 py-1 text-[10.5px] font-bold transition-colors cursor-pointer disabled:opacity-50',
            current === opt
              ? opt === 'Done'
                ? 'bg-emerald-700 text-white'
                : opt === 'Not Done'
                  ? 'bg-rose-600 text-white'
                  : 'bg-slate-700 text-white'
              : 'text-slate-600 hover:bg-slate-100',
          )}
        >
          {opt}
        </button>
      ))}
    </div>
  )
}

export function AdminStaffDuties() {
  const outletCtx = useOutletContext() || {}
  const globalBranch = outletCtx.selectedBranch || 'all'
  const currentUser = outletCtx.currentUser || null
  const isSuperAdmin = currentUser?.role === 'super_admin'

  const { toast, notify, clearToast } = useToast()

  const [activeTab, setActiveTab] = useState('roster')
  const [loading, setLoading] = useState(true)
  const [enabled, setEnabled] = useState(true)
  const [canManage, setCanManage] = useState(false)
  const [canToggleFeature, setCanToggleFeature] = useState(false)
  const [duties, setDuties] = useState([])
  const [employees, setEmployees] = useState([])
  const [branches, setBranches] = useState([])
  const [selectedDate, setSelectedDate] = useState(todayISO())
  const [workbook, setWorkbook] = useState(null)

  const [search, setSearch] = useState('')
  const [branchFilter, setBranchFilter] = useState(globalBranch)
  const [statusFilter, setStatusFilter] = useState('All')
  const [priorityFilter, setPriorityFilter] = useState('All')
  const [typeFilter, setTypeFilter] = useState('All')
  const [rosterCategoryFilter, setRosterCategoryFilter] = useState('All')

  // Task Modal State
  const [modalOpen, setModalOpen] = useState(false)
  const [editing, setEditing] = useState(null)
  const [form, setForm] = useState(() => emptyTaskForm(globalBranch))
  const [saving, setSaving] = useState(false)
  const [togglingFeature, setTogglingFeature] = useState(false)
  const [deleting, setDeleting] = useState(null)

  // Roster Slot & Caretaker Modals
  const [rosterModalOpen, setRosterModalOpen] = useState(false)
  const [rosterForm, setRosterForm] = useState(() => emptyRosterForm())
  const [caretakerModalOpen, setCaretakerModalOpen] = useState(false)
  const [newCaretakerArea, setNewCaretakerArea] = useState({ caretaker: '', taskLabel: '', floor: 'Ground Floor' })
  const [newRuleText, setNewRuleText] = useState('')
  const [principalNote, setPrincipalNote] = useState('')
  const [savingWorkbook, setSavingWorkbook] = useState(false)

  useEffect(() => {
    setBranchFilter(globalBranch)
  }, [globalBranch])

  const effectiveBranchId = useMemo(() => {
    if (branchFilter && branchFilter !== 'all') return String(branchFilter)
    const firstReal = branches.find((b) => String(b.id) !== 'all')
    return String(workbook?.branchId || firstReal?.id || '1')
  }, [branchFilter, branches, workbook?.branchId])

  const loadDuties = useCallback(async () => {
    setLoading(true)
    try {
      const params = new URLSearchParams()
      if (branchFilter && branchFilter !== 'all') params.set('branchId', branchFilter)
      if (selectedDate) params.set('date', selectedDate)
      const qs = params.toString() ? `?${params.toString()}` : ''
      const response = await fetch(`/api/staff-duties/bootstrap${qs}`, { credentials: 'include' })
      const data = await parseJsonResponse(response, 'Failed to load staff duties.')
      if (!response.ok) throw new Error(data?.message || 'Failed to load staff duties.')
      setEnabled(data.enabled !== false)
      setCanManage(Boolean(data.canManage))
      setCanToggleFeature(Boolean(data.canToggleFeature))
      setDuties(Array.isArray(data.duties) ? data.duties : [])
      setEmployees(Array.isArray(data.employees) ? data.employees : [])
      setBranches(Array.isArray(data.branches) ? data.branches : [])
      setWorkbook(data.workbook || null)
      setPrincipalNote(data.workbook?.dailyLog?.principalSignOff?.note || '')
    } catch (err) {
      notify(err?.message || 'Unable to load staff duties.', 'error')
    } finally {
      setLoading(false)
    }
  }, [branchFilter, selectedDate])

  useEffect(() => {
    loadDuties()
  }, [loadDuties])

  const handleToggleFeature = async (nextEnabled) => {
    if (!canToggleFeature || togglingFeature) return
    setTogglingFeature(true)
    try {
      const response = await fetch('/api/staff-duties/feature', {
        method: 'PUT',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ enabled: nextEnabled }),
      })
      const data = await parseJsonResponse(response, 'Unable to update feature status.')
      if (!response.ok) throw new Error(data?.message || 'Unable to update feature status.')
      setEnabled(Boolean(data.enabled))
      notify(data.enabled ? 'Staff Duties enabled by Super Admin.' : 'Staff Duties disabled by Super Admin.')
      bootstrapSettings(true).catch(() => {})
      await loadDuties()
    } catch (err) {
      notify(err?.message || 'Unable to toggle Staff Duties.', 'error')
    } finally {
      setTogglingFeature(false)
    }
  }

  const persistWorkbookRoster = async (nextWorkbookPatch, toastMsg = 'Duty roster saved.') => {
    setSavingWorkbook(true)
    try {
      const payload = {
        branchId: effectiveBranchId,
        date: selectedDate,
        term: workbook?.term || 'TERM 2',
        rosterSlots: workbook?.rosterSlots || [],
        caretakers: workbook?.caretakers || [],
        caretakerAreas: workbook?.caretakerAreas || [],
        washroomRounds: workbook?.washroomRounds || [],
        kgCare: workbook?.kgCare || [],
        caretakerRules: workbook?.caretakerRules || [],
        ...nextWorkbookPatch,
      }
      const response = await fetch('/api/staff-duties/workbook/roster', {
        method: 'PUT',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      })
      const data = await parseJsonResponse(response, 'Unable to save duty roster.')
      if (!response.ok) throw new Error(data?.message || 'Unable to save duty roster.')
      setWorkbook(data.workbook)
      notify(toastMsg)
    } catch (err) {
      notify(err?.message || 'Failed to save duty roster.', 'error')
    } finally {
      setSavingWorkbook(false)
    }
  }

  const handleLoadTerm2Template = async () => {
    setSavingWorkbook(true)
    try {
      const response = await fetch('/api/staff-duties/workbook/load-template', {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ branchId: effectiveBranchId, date: selectedDate }),
      })
      const data = await parseJsonResponse(response, 'Unable to load Term 2 duty template.')
      if (!response.ok) throw new Error(data?.message || 'Unable to load Term 2 duty template.')
      setWorkbook(data.workbook)
      notify('Term 2 Staff Daily Duty, Checklist & Caretaker Schedule template loaded!')
    } catch (err) {
      notify(err?.message || 'Unable to load template.', 'error')
    } finally {
      setSavingWorkbook(false)
    }
  }

  const handleDailyCheckUpdate = async ({ section, itemKey, status, staffName, signed, note }) => {
    setSavingWorkbook(true)
    try {
      const response = await fetch('/api/staff-duties/workbook/daily-log', {
        method: 'PUT',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          branchId: effectiveBranchId,
          date: selectedDate,
          section,
          itemKey,
          status,
          staffName,
          signed,
          note,
        }),
      })
      const data = await parseJsonResponse(response, 'Unable to update checklist item.')
      if (!response.ok) throw new Error(data?.message || 'Unable to update checklist item.')
      setWorkbook((prev) => (prev ? { ...prev, dailyLog: data.dailyLog } : prev))
      notify(section === 'principalSignOff' ? 'Principal sign-off updated.' : `Marked ${status}.`)
    } catch (err) {
      notify(err?.message || 'Unable to update checklist item.', 'error')
    } finally {
      setSavingWorkbook(false)
    }
  }

  const rosterSlots = workbook?.rosterSlots || []
  const caretakers = workbook?.caretakers || []
  const caretakerAreas = workbook?.caretakerAreas || []
  const washroomRounds = workbook?.washroomRounds || []
  const kgCare = workbook?.kgCare || []
  const caretakerRules = workbook?.caretakerRules || []
  const dailyLog = workbook?.dailyLog || {}

  const filteredRosterSlots = useMemo(() => {
    const q = search.trim().toLowerCase()
    return rosterSlots.filter((slot) => {
      if (rosterCategoryFilter !== 'All' && slot.category !== rosterCategoryFilter) return false
      if (!q) return true
      return `${slot.category} ${slot.area} ${slot.zone} ${slot.side} ${slot.days} ${slot.inchargeNames} ${slot.alternateNames}`
        .toLowerCase()
        .includes(q)
    })
  }, [rosterSlots, rosterCategoryFilter, search])

  const groupedRoster = useMemo(() => {
    const groups = new Map()
    for (const slot of filteredRosterSlots) {
      const key = slot.category || 'General Duty'
      if (!groups.has(key)) groups.set(key, [])
      groups.get(key).push(slot)
    }
    return [...groups.entries()]
  }, [filteredRosterSlots])

  const checklistGroups = useMemo(() => {
    const groups = new Map()
    for (const slot of rosterSlots) {
      if (!slot.includeInChecklist) continue
      const key = slot.checklistGroup || slot.category || 'General Duties'
      if (!groups.has(key)) groups.set(key, [])
      groups.get(key).push(slot)
    }
    return [...groups.entries()]
  }, [rosterSlots])

  const checklistStats = useMemo(() => {
    const checklistItems = rosterSlots.filter((s) => s.includeInChecklist)
    const checks = dailyLog.rosterChecks || {}
    let done = 0
    let notDone = 0
    for (const item of checklistItems) {
      const st = checks[item.id]?.status || 'Pending'
      if (st === 'Done') done += 1
      else if (st === 'Not Done') notDone += 1
    }
    return {
      total: checklistItems.length,
      done,
      notDone,
      pending: Math.max(0, checklistItems.length - done - notDone),
    }
  }, [rosterSlots, dailyLog.rosterChecks])

  const branchEmployees = useMemo(() => {
    if (!form.branchId || form.branchId === 'all') return employees
    return employees.filter((e) => String(e.branchId) === String(form.branchId))
  }, [employees, form.branchId])

  const filteredDuties = useMemo(() => {
    const q = search.trim().toLowerCase()
    return duties.filter((d) => {
      if (statusFilter !== 'All' && d.status !== statusFilter) return false
      if (priorityFilter !== 'All' && d.priority !== priorityFilter) return false
      if (typeFilter !== 'All' && d.dutyType !== typeFilter) return false
      if (q) {
        const hay = `${d.title} ${d.employeeName} ${d.dutyType} ${d.description} ${d.assignedBy}`.toLowerCase()
        if (!hay.includes(q)) return false
      }
      return true
    })
  }, [duties, search, statusFilter, priorityFilter, typeFilter])

  const summary = useMemo(
    () => ({
      total: duties.length,
      pending: duties.filter((d) => d.status === 'Pending').length,
      inProgress: duties.filter((d) => d.status === 'In Progress').length,
      completed: duties.filter((d) => d.status === 'Completed').length,
    }),
    [duties],
  )

  const openAdd = () => {
    setEditing(null)
    setForm(emptyTaskForm(effectiveBranchId))
    setModalOpen(true)
  }

  const openEdit = (duty) => {
    setEditing(duty)
    setForm({
      branchId: duty.branchId || effectiveBranchId,
      employeeId: duty.employeeId || '',
      title: duty.title || '',
      dutyType: duty.dutyType || 'General Duty',
      priority: duty.priority || 'Medium',
      dueDate: duty.dueDate || todayISO(),
      timeSlot: duty.timeSlot || '',
      description: duty.description || '',
      status: duty.status || 'Pending',
      remarks: duty.remarks || '',
    })
    setModalOpen(true)
  }

  const saveDuty = async (e) => {
    e.preventDefault()
    if (!form.title.trim()) {
      notify('Duty title is required.', 'error')
      return
    }
    if (!form.employeeId) {
      notify('Select a staff member to assign this duty.', 'error')
      return
    }
    setSaving(true)
    try {
      const url = editing ? `/api/staff-duties/${encodeURIComponent(editing.id)}` : '/api/staff-duties'
      const method = editing ? 'PUT' : 'POST'
      const response = await fetch(url, {
        method,
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(form),
      })
      const data = await parseJsonResponse(response, 'Failed to save staff duty.')
      if (!response.ok) throw new Error(data?.message || 'Failed to save staff duty.')
      setModalOpen(false)
      notify(editing ? 'Staff duty updated.' : 'Staff duty assigned successfully.')
      await loadDuties()
    } catch (err) {
      notify(err?.message || 'Unable to save staff duty.', 'error')
    } finally {
      setSaving(false)
    }
  }

  const quickCycleStatus = async (duty) => {
    const nextStatus =
      duty.status === 'Pending'
        ? 'In Progress'
        : (duty.status === 'In Progress' ? 'Completed' : 'Pending')
    try {
      const response = await fetch(`/api/staff-duties/${encodeURIComponent(duty.id)}`, {
        method: 'PUT',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: nextStatus }),
      })
      const data = await parseJsonResponse(response, 'Failed to update status.')
      if (!response.ok) throw new Error(data?.message || 'Failed to update status.')
      setDuties((prev) => prev.map((d) => (d.id === duty.id ? data.duty : d)))
      notify(`Duty marked as ${nextStatus}`)
    } catch (err) {
      notify(err?.message || 'Unable to update status.', 'error')
    }
  }

  const confirmDelete = async () => {
    if (!deleting) return
    try {
      const response = await fetch(`/api/staff-duties/${encodeURIComponent(deleting.id)}`, {
        method: 'DELETE',
        credentials: 'include',
      })
      if (!response.ok && response.status !== 204) {
        const data = await parseJsonResponse(response, 'Failed to delete duty.')
        throw new Error(data?.message || 'Failed to delete duty.')
      }
      setDuties((prev) => prev.filter((d) => d.id !== deleting.id))
      setDeleting(null)
      notify('Staff duty deleted.')
    } catch (err) {
      notify(err?.message || 'Unable to delete staff duty.', 'error')
    }
  }

  const handleSaveRosterSlot = async (e) => {
    e.preventDefault()
    if (!rosterForm.area.trim()) {
      notify('Duty area / title is required.', 'error')
      return
    }
    const nextSlot = {
      ...rosterForm,
      id: rosterForm.id || `rst-${Date.now().toString(36)}`,
      area: rosterForm.area.trim(),
    }
    const nextSlots = rosterForm.id
      ? rosterSlots.map((s) => (s.id === rosterForm.id ? nextSlot : s))
      : [...rosterSlots, nextSlot]
    await persistWorkbookRoster({ rosterSlots: nextSlots }, rosterForm.id ? 'Duty slot updated.' : 'Duty slot added.')
    setRosterModalOpen(false)
  }

  const handleDeleteRosterSlot = async (slotId) => {
    const nextSlots = rosterSlots.filter((s) => s.id !== slotId)
    await persistWorkbookRoster({ rosterSlots: nextSlots }, 'Duty slot removed.')
  }

  const handleAddCaretakerArea = async (e) => {
    e.preventDefault()
    const caretaker = newCaretakerArea.caretaker.trim()
    const taskLabel = newCaretakerArea.taskLabel.trim()
    if (!caretaker || !taskLabel) {
      notify('Caretaker name and area/room label are required.', 'error')
      return
    }
    const nextCaretakers = caretakers.includes(caretaker) ? caretakers : [...caretakers, caretaker]
    const nextAreas = [
      ...caretakerAreas,
      {
        id: `ct-${Date.now().toString(36)}`,
        caretaker,
        taskLabel,
        floor: newCaretakerArea.floor.trim() || 'Campus',
      },
    ]
    await persistWorkbookRoster(
      { caretakers: nextCaretakers, caretakerAreas: nextAreas },
      'Caretaker cleaning assignment added.',
    )
    setNewCaretakerArea({ caretaker: '', taskLabel: '', floor: 'Ground Floor' })
    setCaretakerModalOpen(false)
  }

  const handleDeleteCaretakerArea = async (areaId) => {
    await persistWorkbookRoster(
      { caretakerAreas: caretakerAreas.filter((a) => a.id !== areaId) },
      'Caretaker assignment removed.',
    )
  }

  const handleAddRule = async (e) => {
    e.preventDefault()
    const text = newRuleText.trim()
    if (!text) return
    await persistWorkbookRoster({ caretakerRules: [...caretakerRules, text] }, 'Rule added.')
    setNewRuleText('')
  }

  const handleRemoveRule = async (idx) => {
    await persistWorkbookRoster(
      { caretakerRules: caretakerRules.filter((_, i) => i !== idx) },
      'Rule removed.',
    )
  }

  const exportCsv = () => {
    try {
      if (activeTab === 'roster' || activeTab === 'checklist') {
        const head = ['Category', 'Group', 'Duty Area', 'Zone / Landmark', 'Side', 'Days', 'Incharge Staff', 'Alternate Staff', 'Time Slot', 'Daily Status', 'Signed By']
        const rows = rosterSlots.map((s) => {
          const chk = dailyLog.rosterChecks?.[s.id]
          return [
            s.category,
            s.checklistGroup,
            s.area,
            s.zone || '-',
            s.side || '-',
            s.days || '-',
            s.inchargeNames || '-',
            s.alternateNames || '-',
            s.timeSlot || '-',
            chk?.status || 'Pending',
            chk?.signedBy ? `${chk.signedBy} (${chk.signedAt})` : '-',
          ]
        })
        downloadTableCsv(`staff-duty-sheet-${selectedDate}.csv`, [head, ...rows])
        notify('Daily duty sheet exported to CSV.')
        return
      }
      const head = ['ID', 'Duty Title', 'Staff Member', 'Duty Type', 'Priority', 'Due Date', 'Time Slot', 'Status', 'Assigned By']
      const rows = filteredDuties.map((d) => [
        d.id,
        d.title,
        d.employeeName,
        d.dutyType,
        d.priority,
        d.dueDate || '-',
        d.timeSlot || '-',
        d.status,
        d.assignedBy || '-',
      ])
      downloadTableCsv('staff-duties.csv', [head, ...rows])
      notify('Staff duties CSV exported.')
    } catch (err) {
      notify(err?.message || 'Export failed.', 'error')
    }
  }

  const dayLabel = useMemo(() => {
    try {
      return new Date(`${selectedDate}T00:00:00`).toLocaleDateString('en-US', { weekday: 'long' })
    } catch {
      return ''
    }
  }, [selectedDate])

  return (
    <div className="space-y-5">
      <ToastHost toast={toast} onClose={clearToast} />

      <PageHeader
        icon={CheckSquare}
        title="Staff Daily Duties, Checklist & Caretakers"
        subtitle="Term duty roster (Gate, Step, Van, Board, Kit, Toilet), daily signed checklist & Caretaker cleaning schedule."
      >
        {canToggleFeature && (
          <button
            type="button"
            disabled={togglingFeature}
            onClick={() => handleToggleFeature(!enabled)}
            className={cn(
              'inline-flex items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-bold transition-colors cursor-pointer',
              enabled
                ? 'border-emerald-200 bg-emerald-50 text-emerald-800 hover:bg-emerald-100'
                : 'border-rose-200 bg-rose-50 text-rose-700 hover:bg-rose-100',
            )}
          >
            <Power className="h-3.5 w-3.5" />
            <span>{enabled ? 'Feature Enabled' : 'Feature Disabled'}</span>
          </button>
        )}
        {enabled && (
          <>
            <button
              type="button"
              onClick={exportCsv}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
            >
              <Download className="h-3.5 w-3.5" /> CSV
            </button>
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
            >
              <Printer className="h-3.5 w-3.5" /> Print Sheet
            </button>
          </>
        )}
        {canManage && enabled && (
          <>
            <button
              type="button"
              disabled={savingWorkbook}
              onClick={handleLoadTerm2Template}
              className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-300 bg-emerald-50 px-3 py-2 text-xs font-bold text-emerald-900 hover:bg-emerald-100 cursor-pointer disabled:opacity-50"
            >
              <Sparkles className="h-3.5 w-3.5 text-emerald-700" /> Load Term 2 School Template
            </button>
            <button
              type="button"
              onClick={openAdd}
              className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-800 px-4 py-2 text-xs font-bold text-white hover:bg-emerald-900 cursor-pointer"
            >
              <Plus className="h-4 w-4" /> Assign Task
            </button>
          </>
        )}
      </PageHeader>

      {!enabled ? (
        <Panel className="p-8 text-center">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-rose-50 text-rose-600 mb-3">
            <Lock className="h-6 w-6" />
          </div>
          <h3 className="text-base font-bold text-slate-900">Staff Duties Feature is Disabled</h3>
          <p className="mt-1 text-xs text-slate-500 max-w-md mx-auto">
            The Super Admin controls whether Staff Duties, Daily Checklist &amp; Caretaker Schedules are enabled.
          </p>
          {isSuperAdmin && (
            <button
              type="button"
              disabled={togglingFeature}
              onClick={() => handleToggleFeature(true)}
              className="mt-4 inline-flex items-center gap-2 rounded-xl bg-emerald-800 px-4 py-2 text-xs font-bold text-white hover:bg-emerald-900 cursor-pointer"
            >
              <Power className="h-4 w-4" /> Enable Staff Duties Now
            </button>
          )}
        </Panel>
      ) : (
        <>
          {/* KPI Summary Strip */}
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <SummaryCard
              label={`${workbook?.term || 'TERM 2'} Roster Slots`}
              value={rosterSlots.length}
              hint="Gate, Step, Van, Board & Classrooms"
              tone="emerald"
              icon={CalendarDays}
            />
            <SummaryCard
              label="Checklist Signed Today"
              value={`${checklistStats.done}/${checklistStats.total}`}
              hint={`${checklistStats.pending} pending • ${checklistStats.notDone} flagged`}
              tone="blue"
              icon={ClipboardCheck}
            />
            <SummaryCard
              label="Caretaker Areas"
              value={caretakerAreas.length}
              hint={`${caretakers.length} Caretakers • ${washroomRounds.length} timed rounds`}
              tone="gold"
              icon={Users}
            />
            <SummaryCard
              label="Individual Ad-hoc Tasks"
              value={summary.total}
              hint={`${summary.pending} Pending • ${summary.completed} Completed`}
              tone="slate"
              icon={CheckSquare}
            />
          </div>

          {/* 4-Tab Bar + Branch/Date Controls */}
          <Panel className="p-3.5">
            <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
              <div className="flex flex-wrap items-center gap-1.5">
                {[
                  { id: 'roster', label: 'Daily Duty Roster (Term 2)', icon: CalendarDays },
                  { id: 'checklist', label: 'Daily Signed Checklist', icon: ClipboardCheck },
                  { id: 'caretaker', label: 'Care Taker & Cleaning Sheet', icon: Users },
                  { id: 'tasks', label: `Individual Tasks (${summary.total})`, icon: CheckSquare },
                ].map((tab) => {
                  const Icon = tab.icon
                  const active = activeTab === tab.id
                  return (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => setActiveTab(tab.id)}
                      className={cn(
                        'inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-bold transition-colors cursor-pointer',
                        active
                          ? 'bg-emerald-800 text-white shadow-xs'
                          : 'border border-slate-200 bg-slate-50 text-slate-700 hover:bg-white',
                      )}
                    >
                      <Icon className="h-3.5 w-3.5" />
                      <span>{tab.label}</span>
                    </button>
                  )
                })}
              </div>

              <div className="flex flex-wrap items-center gap-2 text-xs">
                {branches.length > 0 && (
                  <select
                    value={branchFilter}
                    onChange={(e) => setBranchFilter(e.target.value)}
                    className={cn(selectClass, 'w-auto min-w-[160px]')}
                  >
                    <option value="all">All Campuses (View)</option>
                    {branches.filter((b) => b.id !== 'all').map((b) => (
                      <option key={b.id} value={b.id}>{b.name}</option>
                    ))}
                  </select>
                )}
                <div className="flex items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-2.5 py-1.5">
                  <CalendarDays className="h-3.5 w-3.5 text-emerald-700" />
                  <input
                    type="date"
                    value={selectedDate}
                    onChange={(e) => setSelectedDate(e.target.value)}
                    className="bg-transparent text-xs font-bold text-slate-800 focus:outline-none"
                  />
                  {dayLabel && (
                    <span className="rounded-md bg-emerald-100 px-1.5 py-0.5 text-[10px] font-bold text-emerald-800">
                      {dayLabel}
                    </span>
                  )}
                </div>
              </div>
            </div>
          </Panel>

          {/* TAB 1: DAILY DUTY ROSTER (TERM 2) */}
          {activeTab === 'roster' && (
            <div className="space-y-4">
              <Panel className="p-4">
                <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                  <div className="flex flex-1 flex-wrap items-center gap-3">
                    <div className="w-full sm:w-72">
                      <SearchBox value={search} onChange={setSearch} placeholder="Search staff, gate, van, floor, area..." />
                    </div>
                    <select
                      value={rosterCategoryFilter}
                      onChange={(e) => setRosterCategoryFilter(e.target.value)}
                      className={cn(selectClass, 'w-full sm:w-52')}
                    >
                      <option value="All">All Duty Categories</option>
                      {ROSTER_CATEGORIES.map((c) => (
                        <option key={c} value={c}>{c}</option>
                      ))}
                    </select>
                  </div>
                  {canManage && (
                    <button
                      type="button"
                      onClick={() => {
                        setRosterForm(emptyRosterForm())
                        setRosterModalOpen(true)
                      }}
                      className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-800 px-3.5 py-2 text-xs font-bold text-white hover:bg-emerald-900 cursor-pointer"
                    >
                      <Plus className="h-3.5 w-3.5" /> Add Roster Slot
                    </button>
                  )}
                </div>
              </Panel>

              {loading ? (
                <Panel className="p-8 text-center text-xs text-slate-500">Loading daily duty roster...</Panel>
              ) : groupedRoster.length === 0 ? (
                <Panel className="p-8 text-center space-y-3">
                  <EmptyState
                    icon={CalendarDays}
                    title="No Staff Daily Duty Roster Configured Yet"
                    description="Load the Term 2 School Duty Template (Morning/Evening Gate, Steps, Van 1–3, Board, Kit, Toilets & Caretakers) or add custom roster slots."
                  />
                  {canManage && (
                    <button
                      type="button"
                      disabled={savingWorkbook}
                      onClick={handleLoadTerm2Template}
                      className="inline-flex items-center gap-2 rounded-xl bg-emerald-800 px-4 py-2 text-xs font-bold text-white hover:bg-emerald-900 cursor-pointer"
                    >
                      <Sparkles className="h-4 w-4" /> Load Term 2 Duty Template Now
                    </button>
                  )}
                </Panel>
              ) : (
                groupedRoster.map(([category, items]) => (
                  <Panel key={category} className="overflow-hidden">
                    <div className="flex items-center justify-between border-b border-slate-100 bg-slate-50/80 px-4 py-2.5">
                      <h3 className="text-xs font-extrabold uppercase tracking-wider text-emerald-900">
                        {category}
                      </h3>
                      <span className="rounded-full bg-white border border-slate-200 px-2.5 py-0.5 text-[10px] font-bold text-slate-600">
                        {items.length} slot(s)
                      </span>
                    </div>
                    <div className="overflow-x-auto">
                      <table className="w-full text-left text-xs min-w-[820px]">
                        <thead className="border-b border-slate-100 bg-white text-[10px] font-bold uppercase tracking-wider text-slate-400">
                          <tr>
                            <th className="p-3">Duty Area</th>
                            <th className="p-3">Floor / Zone / Side</th>
                            <th className="p-3">Days</th>
                            <th className="p-3">Incharge Staff(s)</th>
                            <th className="p-3">Alternate Staff</th>
                            <th className="p-3">Timing</th>
                            {canManage && <th className="p-3 text-right">Actions</th>}
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                          {items.map((slot) => (
                            <tr key={slot.id} className="hover:bg-slate-50/60">
                              <td className="p-3 font-bold text-slate-900">{slot.area}</td>
                              <td className="p-3 text-slate-600">
                                {[slot.zone, slot.side].filter(Boolean).join(' • ') || '—'}
                              </td>
                              <td className="p-3">
                                <span className="rounded-lg bg-sky-50 border border-sky-200 px-2 py-0.5 text-[10.5px] font-bold text-sky-800">
                                  {slot.days || 'Daily'}
                                </span>
                              </td>
                              <td className="p-3 font-semibold text-emerald-900">{slot.inchargeNames || '—'}</td>
                              <td className="p-3 text-slate-600">{slot.alternateNames || '—'}</td>
                              <td className="p-3 text-slate-500 whitespace-nowrap">{slot.timeSlot || '—'}</td>
                              {canManage && (
                                <td className="p-3 text-right">
                                  <div className="inline-flex items-center gap-1">
                                    <button
                                      type="button"
                                      onClick={() => {
                                        setRosterForm({ ...emptyRosterForm(), ...slot })
                                        setRosterModalOpen(true)
                                      }}
                                      className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 hover:text-blue-700 cursor-pointer"
                                      title="Edit slot"
                                    >
                                      <Edit2 className="h-3.5 w-3.5" />
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => handleDeleteRosterSlot(slot.id)}
                                      className="p-1.5 rounded-lg text-slate-500 hover:bg-rose-50 hover:text-rose-600 cursor-pointer"
                                      title="Delete slot"
                                    >
                                      <Trash2 className="h-3.5 w-3.5" />
                                    </button>
                                  </div>
                                </td>
                              )}
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </Panel>
                ))
              )}
            </div>
          )}

          {/* TAB 2: DAILY SIGNED CHECKLIST (DUTY SHEET) */}
          {activeTab === 'checklist' && (
            <div className="space-y-4">
              {checklistGroups.length === 0 ? (
                <Panel className="p-8 text-center space-y-3">
                  <EmptyState
                    icon={ClipboardCheck}
                    title="No Daily Checklist Items Configured"
                    description="Load the Term 2 Template or mark roster slots as included in Daily Checklist."
                  />
                </Panel>
              ) : (
                <>
                  {checklistGroups.map(([groupTitle, items]) => (
                    <Panel key={groupTitle} className="overflow-hidden">
                      <div className="flex items-center justify-between border-b border-slate-100 bg-emerald-50/70 px-4 py-2.5">
                        <h3 className="text-xs font-extrabold uppercase tracking-wider text-emerald-900">
                          {groupTitle}
                        </h3>
                        <span className="text-[10.5px] font-semibold text-emerald-800">
                          {selectedDate} ({dayLabel})
                        </span>
                      </div>
                      <div className="divide-y divide-slate-100">
                        {items.map((item, index) => {
                          const entry = dailyLog.rosterChecks?.[item.id] || {}
                          const st = entry.status || 'Pending'
                          return (
                            <div
                              key={item.id}
                              className="flex flex-col gap-3 p-3.5 sm:flex-row sm:items-center sm:justify-between hover:bg-slate-50/60"
                            >
                              <div className="space-y-0.5">
                                <div className="flex flex-wrap items-center gap-2">
                                  <span className="text-[11px] font-mono font-bold text-slate-400">#{index + 1}</span>
                                  <span className="text-xs font-bold text-slate-900">{item.area}</span>
                                  {(item.zone || item.side) && (
                                    <span className="rounded bg-slate-100 px-2 py-0.5 text-[10px] font-semibold text-slate-600">
                                      {[item.zone, item.side].filter(Boolean).join(' • ')}
                                    </span>
                                  )}
                                </div>
                                <p className="text-[11px] text-slate-600">
                                  Incharge: <strong className="text-emerald-800">{item.inchargeNames || 'Assigned Staff'}</strong>
                                  {item.timeSlot ? ` • Slot: ${item.timeSlot}` : ''}
                                </p>
                                {entry.signedBy && (
                                  <p className="text-[10.5px] font-semibold text-emerald-700">
                                    Signed by {entry.signedBy} at {entry.signedAt}
                                  </p>
                                )}
                              </div>
                              <div className="flex flex-wrap items-center gap-2.5">
                                <span className={cn('rounded-full border px-2.5 py-0.5 text-[10px] font-bold', checkPillStyles[st] || checkPillStyles.Pending)}>
                                  {st}
                                </span>
                                <CheckStatusButtons
                                  current={st}
                                  disabled={savingWorkbook}
                                  onSelect={(nextStatus) =>
                                    handleDailyCheckUpdate({
                                      section: 'roster',
                                      itemKey: item.id,
                                      status: nextStatus,
                                    })
                                  }
                                />
                              </div>
                            </div>
                          )
                        })}
                      </div>
                    </Panel>
                  ))}

                  {/* Principal Daily Verification & Sign-Off */}
                  <Panel className="p-4 border-emerald-200 bg-emerald-50/40">
                    <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                      <div className="space-y-1">
                        <div className="flex items-center gap-2">
                          <ShieldCheck className="h-4 w-4 text-emerald-800" />
                          <h3 className="text-xs font-extrabold uppercase tracking-wider text-emerald-950">
                            Principal&apos;s Daily Signature &amp; Sign-Off ({selectedDate})
                          </h3>
                        </div>
                        {dailyLog.principalSignOff?.signed ? (
                          <p className="text-xs font-semibold text-emerald-800">
                            Verified &amp; Signed by {dailyLog.principalSignOff.signedBy} ({dailyLog.principalSignOff.signedAt})
                          </p>
                        ) : (
                          <p className="text-xs text-slate-600">
                            Pending Principal review after verifying all sections ({checklistStats.done}/{checklistStats.total} done).
                          </p>
                        )}
                      </div>
                      {canManage && (
                        <div className="flex flex-wrap items-center gap-2">
                          <input
                            type="text"
                            value={principalNote}
                            onChange={(e) => setPrincipalNote(e.target.value)}
                            placeholder="Principal inspection remarks..."
                            className={cn(inputClass, 'w-56 bg-white')}
                          />
                          <button
                            type="button"
                            disabled={savingWorkbook}
                            onClick={() =>
                              handleDailyCheckUpdate({
                                section: 'principalSignOff',
                                signed: !dailyLog.principalSignOff?.signed,
                                note: principalNote,
                              })
                            }
                            className={cn(
                              'rounded-xl px-4 py-2 text-xs font-bold cursor-pointer',
                              dailyLog.principalSignOff?.signed
                                ? 'border border-amber-300 bg-amber-50 text-amber-900 hover:bg-amber-100'
                                : 'bg-emerald-800 text-white hover:bg-emerald-900',
                            )}
                          >
                            {dailyLog.principalSignOff?.signed ? 'Revoke Sign-Off' : 'Sign Off Duty Sheet'}
                          </button>
                        </div>
                      )}
                    </div>
                  </Panel>
                </>
              )}
            </div>
          )}

          {/* TAB 3: CARETAKER / AAYA CLEANING SCHEDULE & RULES */}
          {activeTab === 'caretaker' && (
            <div className="space-y-4">
              {/* Classroom & Facility Cleaning Schedule */}
              <Panel className="overflow-hidden">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 bg-slate-50 px-4 py-3">
                  <div>
                    <h3 className="text-xs font-extrabold uppercase tracking-wider text-slate-800">
                      Classroom &amp; Facility Cleaning Schedule ({selectedDate})
                    </h3>
                    <p className="text-[11px] text-slate-500">
                      Daily DONE / NOT DONE verification grouped by Caretaker (Aaya)
                    </p>
                  </div>
                  {canManage && (
                    <button
                      type="button"
                      onClick={() => setCaretakerModalOpen(true)}
                      className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-800 px-3 py-1.5 text-xs font-bold text-white hover:bg-emerald-900 cursor-pointer"
                    >
                      <Plus className="h-3.5 w-3.5" /> Add Cleaning Area
                    </button>
                  )}
                </div>
                {caretakerAreas.length === 0 ? (
                  <div className="p-8 text-center">
                    <EmptyState
                      icon={Users}
                      title="No Caretaker Assignments Loaded"
                      description="Load the Term 2 Template or add Caretaker cleaning areas above."
                    />
                  </div>
                ) : (
                  <div className="grid gap-4 p-4 md:grid-cols-2">
                    {(caretakers.length ? caretakers : [...new Set(caretakerAreas.map((a) => a.caretaker))]).map((ctName) => {
                      const areas = caretakerAreas.filter((a) => a.caretaker === ctName)
                      if (!areas.length) return null
                      return (
                        <div key={ctName} className="rounded-2xl border border-slate-200 bg-white overflow-hidden">
                          <div className="flex items-center justify-between bg-emerald-900 px-3.5 py-2 text-white">
                            <span className="text-xs font-extrabold uppercase tracking-wider">{ctName}</span>
                            <span className="text-[10.5px] font-semibold text-emerald-100">
                              {areas.filter((a) => dailyLog.caretakerAreaChecks?.[a.id]?.status === 'Done').length}/{areas.length} Done
                            </span>
                          </div>
                          <div className="divide-y divide-slate-100">
                            {areas.map((area) => {
                              const st = dailyLog.caretakerAreaChecks?.[area.id]?.status || 'Pending'
                              return (
                                <div key={area.id} className="flex items-center justify-between gap-2 px-3 py-2 text-xs">
                                  <div className="min-w-0">
                                    <p className="font-bold text-slate-800 truncate">{area.taskLabel}</p>
                                    {area.floor && <p className="text-[10px] text-slate-400">{area.floor}</p>}
                                  </div>
                                  <div className="flex items-center gap-1.5 shrink-0">
                                    <CheckStatusButtons
                                      current={st}
                                      disabled={savingWorkbook}
                                      onSelect={(nextStatus) =>
                                        handleDailyCheckUpdate({
                                          section: 'caretakerArea',
                                          itemKey: area.id,
                                          status: nextStatus,
                                        })
                                      }
                                    />
                                    {canManage && (
                                      <button
                                        type="button"
                                        onClick={() => handleDeleteCaretakerArea(area.id)}
                                        className="p-1 text-slate-400 hover:text-rose-600 cursor-pointer"
                                        title="Remove area"
                                      >
                                        <Trash2 className="h-3.5 w-3.5" />
                                      </button>
                                    )}
                                  </div>
                                </div>
                              )
                            })}
                          </div>
                        </div>
                      )
                    })}
                  </div>
                )}
              </Panel>

              {/* Timed Student Toilet Cleaning Schedule + KG Care */}
              <div className="grid gap-4 lg:grid-cols-2">
                <Panel className="overflow-hidden">
                  <div className="border-b border-slate-100 bg-slate-50 px-4 py-3">
                    <h3 className="text-xs font-extrabold uppercase tracking-wider text-slate-800">
                      Timed Student Washroom Inspection Rounds
                    </h3>
                  </div>
                  <div className="divide-y divide-slate-100 text-xs">
                    {washroomRounds.map((round) => {
                      const gfKey = `${round.id}_gf`
                      const sfKey = `${round.id}_sf`
                      const gfSt = dailyLog.washroomRoundChecks?.[gfKey]?.status || 'Pending'
                      const sfSt = dailyLog.washroomRoundChecks?.[sfKey]?.status || 'Pending'
                      return (
                        <div key={round.id} className="p-3 space-y-2">
                          <div className="flex items-center justify-between">
                            <span className="rounded-lg bg-sky-50 border border-sky-200 px-2 py-0.5 font-mono text-[11px] font-bold text-sky-900">
                              {round.timeSlot}
                            </span>
                          </div>
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <span>Ground Floor: <strong className="text-slate-900">{round.groundFloorStaff}</strong></span>
                            <CheckStatusButtons
                              current={gfSt}
                              disabled={savingWorkbook}
                              onSelect={(st) =>
                                handleDailyCheckUpdate({
                                  section: 'washroomRound',
                                  itemKey: gfKey,
                                  status: st,
                                  staffName: round.groundFloorStaff,
                                })
                              }
                            />
                          </div>
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <span>Second Floor: <strong className="text-slate-900">{round.secondFloorStaff}</strong></span>
                            <CheckStatusButtons
                              current={sfSt}
                              disabled={savingWorkbook}
                              onSelect={(st) =>
                                handleDailyCheckUpdate({
                                  section: 'washroomRound',
                                  itemKey: sfKey,
                                  status: st,
                                  staffName: round.secondFloorStaff,
                                })
                              }
                            />
                          </div>
                        </div>
                      )
                    })}
                    {washroomRounds.length === 0 && (
                      <p className="p-6 text-center text-slate-400">No timed washroom rounds configured.</p>
                    )}
                  </div>
                </Panel>

                {/* KG Care Taking & Caretaker Conduct Rules */}
                <Panel className="overflow-hidden">
                  <div className="border-b border-slate-100 bg-slate-50 px-4 py-3 flex items-center gap-2">
                    <BookOpenCheck className="h-4 w-4 text-emerald-700" />
                    <h3 className="text-xs font-extrabold uppercase tracking-wider text-slate-800">
                      KG Care Taking &amp; Conduct Rules
                    </h3>
                  </div>
                  <div className="p-4 space-y-4 text-xs">
                    {kgCare.length > 0 && (
                      <div className="grid grid-cols-2 gap-2">
                        {kgCare.map((kg) => (
                          <div key={kg.id} className="rounded-xl border border-slate-200 bg-slate-50/70 p-2.5">
                            <p className="text-[10px] font-bold uppercase text-slate-400">{kg.classGroup}</p>
                            <p className="font-bold text-slate-900">{kg.caretaker}</p>
                          </div>
                        ))}
                      </div>
                    )}
                    <div className="space-y-1.5">
                      <p className="text-[11px] font-extrabold uppercase tracking-wider text-slate-500">
                        Caretaker / Aaya Rules
                      </p>
                      <ol className="space-y-1.5">
                        {caretakerRules.map((rule, idx) => (
                          <li key={idx} className="flex items-start justify-between gap-2 rounded-lg border border-slate-100 bg-slate-50/50 px-2.5 py-1.5">
                            <span className="text-slate-700">
                              <strong className="text-emerald-800 mr-1.5">{idx + 1}.</strong>
                              {rule}
                            </span>
                            {canManage && (
                              <button
                                type="button"
                                onClick={() => handleRemoveRule(idx)}
                                className="text-slate-400 hover:text-rose-600 shrink-0 cursor-pointer"
                                title="Remove rule"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </button>
                            )}
                          </li>
                        ))}
                      </ol>
                      {canManage && (
                        <form onSubmit={handleAddRule} className="flex gap-2 pt-2">
                          <input
                            value={newRuleText}
                            onChange={(e) => setNewRuleText(e.target.value)}
                            placeholder="Add conduct or cleaning rule..."
                            className={inputClass}
                          />
                          <button
                            type="submit"
                            className="rounded-xl bg-emerald-800 px-3 py-2 font-bold text-white hover:bg-emerald-900 shrink-0 cursor-pointer"
                          >
                            Add
                          </button>
                        </form>
                      )}
                    </div>
                  </div>
                </Panel>
              </div>
            </div>
          )}

          {/* TAB 4: INDIVIDUAL AD-HOC TASK ASSIGNMENTS */}
          {activeTab === 'tasks' && (
            <>
              <Panel className="p-4">
                <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                  <SearchBox value={search} onChange={setSearch} placeholder="Search duty, staff, notes..." />
                  <select value={typeFilter} onChange={(e) => setTypeFilter(e.target.value)} className={selectClass}>
                    <option value="All">All Duty Types</option>
                    {DUTY_TYPES.map((t) => <option key={t} value={t}>{t}</option>)}
                  </select>
                  <select value={priorityFilter} onChange={(e) => setPriorityFilter(e.target.value)} className={selectClass}>
                    <option value="All">All Priorities</option>
                    {PRIORITIES.map((p) => <option key={p} value={p}>{p}</option>)}
                  </select>
                  <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} className={selectClass}>
                    <option value="All">All Statuses</option>
                    {STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
                  </select>
                </div>
              </Panel>

              <Panel className="overflow-hidden">
                {loading ? (
                  <div className="p-8 text-center text-xs text-slate-500">Loading staff duties...</div>
                ) : filteredDuties.length === 0 ? (
                  <EmptyState
                    icon={CheckSquare}
                    title="No Individual Tasks Found"
                    description={canManage ? 'Click "+ Assign Task" to manually assign a duty or task to a staff member.' : 'No tasks are currently assigned to you.'}
                  />
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-xs min-w-[960px]">
                      <thead className="bg-slate-50 text-slate-600 border-b border-slate-200">
                        <tr>
                          <th className="p-3">Duty / Task</th>
                          <th className="p-3">Staff Member</th>
                          <th className="p-3">Type</th>
                          <th className="p-3">Priority</th>
                          <th className="p-3">Due Date / Time</th>
                          <th className="p-3">Assigned By</th>
                          <th className="p-3">Status</th>
                          <th className="p-3 text-right">Actions</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {filteredDuties.map((duty) => (
                          <tr key={duty.id} className="hover:bg-slate-50/70">
                            <td className="p-3 max-w-[260px]">
                              <div className="font-semibold text-slate-900">{duty.title}</div>
                              {duty.description && <div className="text-[11px] text-slate-500 line-clamp-1">{duty.description}</div>}
                            </td>
                            <td className="p-3 font-medium text-slate-800">{duty.employeeName || '-'}</td>
                            <td className="p-3 text-slate-600">{duty.dutyType}</td>
                            <td className="p-3">
                              <span className={cn('inline-flex rounded-full border px-2 py-0.5 text-[10px] font-bold', priorityStyles[duty.priority] || priorityStyles.Medium)}>
                                {duty.priority}
                              </span>
                            </td>
                            <td className="p-3 whitespace-nowrap text-slate-600">
                              {duty.dueDate || '-'}{duty.timeSlot ? ` • ${duty.timeSlot}` : ''}
                            </td>
                            <td className="p-3 text-slate-600">{duty.assignedBy || '-'}</td>
                            <td className="p-3">
                              <button
                                type="button"
                                onClick={() => quickCycleStatus(duty)}
                                className={cn('inline-flex rounded-full border px-2.5 py-0.5 text-[10px] font-bold cursor-pointer', statusStyles[duty.status] || statusStyles.Pending)}
                                title="Click to update status"
                              >
                                {duty.status}
                              </button>
                            </td>
                            <td className="p-3 text-right">
                              <div className="flex items-center justify-end gap-1">
                                {canManage && (
                                  <>
                                    <button onClick={() => openEdit(duty)} className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 hover:text-blue-700" title="Edit">
                                      <Edit2 className="h-4 w-4" />
                                    </button>
                                    <button onClick={() => setDeleting(duty)} className="p-1.5 rounded-lg text-slate-500 hover:bg-rose-50 hover:text-rose-600" title="Delete">
                                      <Trash2 className="h-4 w-4" />
                                    </button>
                                  </>
                                )}
                              </div>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </Panel>
            </>
          )}
        </>
      )}

      {/* ASSIGN / EDIT INDIVIDUAL DUTY MODAL */}
      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? 'Edit Staff Duty' : 'Assign Staff Duty / Task'}
        icon={CheckSquare}
        size="lg"
      >
        <form onSubmit={saveDuty} className="space-y-4 text-xs">
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="Branch *">
              <select
                value={form.branchId}
                onChange={(e) => setForm((f) => ({ ...f, branchId: e.target.value, employeeId: '' }))}
                className={selectClass}
              >
                {branches.filter((b) => b.id !== 'all').map((b) => (
                  <option key={b.id} value={b.id}>{b.name}</option>
                ))}
              </select>
            </Field>
            <Field label="Assign To Staff Member *">
              <select
                value={form.employeeId}
                onChange={(e) => setForm((f) => ({ ...f, employeeId: e.target.value }))}
                className={selectClass}
              >
                <option value="">Select staff member</option>
                <option value="ALL">All Branch Staff</option>
                {branchEmployees.map((emp) => (
                  <option key={emp.id} value={emp.id}>
                    {emp.name} ({emp.role})
                  </option>
                ))}
              </select>
            </Field>
            <Field label="Duty / Task Title *">
              <input
                value={form.title}
                onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))}
                className={inputClass}
                placeholder="e.g. Morning Gate Supervision"
              />
            </Field>
            <Field label="Duty Type">
              <select value={form.dutyType} onChange={(e) => setForm((f) => ({ ...f, dutyType: e.target.value }))} className={selectClass}>
                {DUTY_TYPES.map((t) => <option key={t} value={t}>{t}</option>)}
              </select>
            </Field>
            <Field label="Priority">
              <select value={form.priority} onChange={(e) => setForm((f) => ({ ...f, priority: e.target.value }))} className={selectClass}>
                {PRIORITIES.map((p) => <option key={p} value={p}>{p}</option>)}
              </select>
            </Field>
            <Field label="Due Date">
              <input type="date" value={form.dueDate} onChange={(e) => setForm((f) => ({ ...f, dueDate: e.target.value }))} className={inputClass} />
            </Field>
            <Field label="Time Slot">
              <input value={form.timeSlot} onChange={(e) => setForm((f) => ({ ...f, timeSlot: e.target.value }))} className={inputClass} placeholder="e.g. 08:00 AM - 09:00 AM" />
            </Field>
            <Field label="Status">
              <select value={form.status} onChange={(e) => setForm((f) => ({ ...f, status: e.target.value }))} className={selectClass}>
                {STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
              </select>
            </Field>
          </div>
          <Field label="Instructions / Task Notes">
            <textarea
              rows={3}
              value={form.description}
              onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
              className={inputClass}
              placeholder="Enter detailed instructions for this duty..."
            />
          </Field>
          <div className="flex justify-end gap-2 border-t border-slate-100 pt-3">
            <button type="button" onClick={() => setModalOpen(false)} className="rounded-xl border border-slate-200 px-4 py-2 font-semibold text-slate-700">
              Cancel
            </button>
            <button disabled={saving} type="submit" className="rounded-xl bg-emerald-800 px-4 py-2 font-bold text-white hover:bg-emerald-900 disabled:opacity-60">
              {saving ? 'Saving...' : (editing ? 'Update Duty' : 'Assign Duty')}
            </button>
          </div>
        </form>
      </Modal>

      {/* ADD / EDIT ROSTER SLOT MODAL */}
      <Modal
        open={rosterModalOpen}
        onClose={() => setRosterModalOpen(false)}
        title={rosterForm.id ? 'Edit Daily Roster Slot' : 'Add Daily Roster Slot'}
        icon={CalendarDays}
        size="lg"
      >
        <form onSubmit={handleSaveRosterSlot} className="space-y-3 text-xs">
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="Duty Category *">
              <select
                value={rosterForm.category}
                onChange={(e) => setRosterForm((f) => ({ ...f, category: e.target.value }))}
                className={selectClass}
              >
                {ROSTER_CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
              </select>
            </Field>
            <Field label="Duty Area / Name *">
              <input
                value={rosterForm.area}
                onChange={(e) => setRosterForm((f) => ({ ...f, area: e.target.value }))}
                className={inputClass}
                placeholder="e.g. Morning Gate Duty / Step Duty 1st Floor"
              />
            </Field>
            <Field label="Floor / Zone / Landmark">
              <input
                value={rosterForm.zone}
                onChange={(e) => setRosterForm((f) => ({ ...f, zone: e.target.value }))}
                className={inputClass}
                placeholder="e.g. Near Principal Office"
              />
            </Field>
            <Field label="Side / Wing">
              <input
                value={rosterForm.side}
                onChange={(e) => setRosterForm((f) => ({ ...f, side: e.target.value }))}
                className={inputClass}
                placeholder="e.g. Right Side / Left Side"
              />
            </Field>
            <Field label="Schedule Days">
              <input
                value={rosterForm.days}
                onChange={(e) => setRosterForm((f) => ({ ...f, days: e.target.value }))}
                className={inputClass}
                placeholder="e.g. Mon - Wed / Daily (Mon - Sat)"
              />
            </Field>
            <Field label="Timing / Shift">
              <input
                value={rosterForm.timeSlot}
                onChange={(e) => setRosterForm((f) => ({ ...f, timeSlot: e.target.value }))}
                className={inputClass}
                placeholder="e.g. 08:00 AM - 08:45 AM"
              />
            </Field>
            <Field label="Incharge Staff(s) *">
              <input
                value={rosterForm.inchargeNames}
                onChange={(e) => setRosterForm((f) => ({ ...f, inchargeNames: e.target.value }))}
                className={inputClass}
                placeholder="e.g. Rathi Baby, Jothi Lakshmi"
              />
            </Field>
            <Field label="Alternate Staff(s)">
              <input
                value={rosterForm.alternateNames}
                onChange={(e) => setRosterForm((f) => ({ ...f, alternateNames: e.target.value }))}
                className={inputClass}
                placeholder="Optional backup staff"
              />
            </Field>
          </div>
          <label className="flex items-center gap-2 pt-1 cursor-pointer">
            <input
              type="checkbox"
              checked={Boolean(rosterForm.includeInChecklist)}
              onChange={(e) => setRosterForm((f) => ({ ...f, includeInChecklist: e.target.checked }))}
              className="h-4 w-4 rounded border-slate-300 text-emerald-700"
            />
            <span className="font-semibold text-slate-700">Include in Daily Signed Checklist (Duty Sheet)</span>
          </label>
          <div className="flex justify-end gap-2 border-t border-slate-100 pt-3">
            <button type="button" onClick={() => setRosterModalOpen(false)} className="rounded-xl border border-slate-200 px-4 py-2 font-semibold text-slate-700">
              Cancel
            </button>
            <button disabled={savingWorkbook} type="submit" className="rounded-xl bg-emerald-800 px-4 py-2 font-bold text-white hover:bg-emerald-900">
              Save Slot
            </button>
          </div>
        </form>
      </Modal>

      {/* ADD CARETAKER CLEANING AREA MODAL */}
      <Modal
        open={caretakerModalOpen}
        onClose={() => setCaretakerModalOpen(false)}
        title="Add Caretaker Cleaning Area"
        icon={Users}
        size="md"
      >
        <form onSubmit={handleAddCaretakerArea} className="space-y-3 text-xs">
          <Field label="Caretaker / Aaya Name *">
            <input
              value={newCaretakerArea.caretaker}
              onChange={(e) => setNewCaretakerArea((s) => ({ ...s, caretaker: e.target.value }))}
              className={inputClass}
              placeholder="e.g. Vasu, Kalai, Rajeswari, Saba"
            />
          </Field>
          <Field label="Classroom / Office / Van Area *">
            <input
              value={newCaretakerArea.taskLabel}
              onChange={(e) => setNewCaretakerArea((s) => ({ ...s, taskLabel: e.target.value }))}
              className={inputClass}
              placeholder="e.g. LKG Z, V / Principal Office / Van 1"
            />
          </Field>
          <Field label="Floor / Wing">
            <input
              value={newCaretakerArea.floor}
              onChange={(e) => setNewCaretakerArea((s) => ({ ...s, floor: e.target.value }))}
              className={inputClass}
              placeholder="e.g. Ground Floor / 1st Floor"
            />
          </Field>
          <div className="flex justify-end gap-2 border-t border-slate-100 pt-3">
            <button type="button" onClick={() => setCaretakerModalOpen(false)} className="rounded-xl border border-slate-200 px-4 py-2 font-semibold text-slate-700">
              Cancel
            </button>
            <button disabled={savingWorkbook} type="submit" className="rounded-xl bg-emerald-800 px-4 py-2 font-bold text-white hover:bg-emerald-900">
              Add Area
            </button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(deleting)}
        onClose={() => setDeleting(null)}
        onConfirm={confirmDelete}
        title="Delete Staff Duty"
        message={deleting ? `Remove "${deleting.title}" assigned to ${deleting.employeeName}?` : ''}
        confirmLabel="Delete"
      />
    </div>
  )
}
