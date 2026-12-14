import { useMemo, useState } from 'react'
import { useOutletContext } from 'react-router-dom'
import { Ban, Bus, CheckCircle2, RotateCcw, ShieldAlert, ShieldCheck, Users } from 'lucide-react'
import { adminBranches } from '../../../data/adminData'
import {
  getBranchName,
  getRoute,
  getStoppage,
  getVehicle,
  setStudentTransportControl,
  useTransportStore,
} from '../../../data/transportStore'
import {
  EmptyState,
  Field,
  Modal,
  PageHeader,
  Panel,
  Paginator,
  SearchBox,
  SummaryCard,
  ToastHost,
  inputClass,
  selectClass,
  useToast,
} from '../academic/AcademicUI'

const PAGE_SIZE = 12

const ACCESS_BADGE_MAP = {
  'Allowed (Fees Paid)': 'border-emerald-200 bg-emerald-50 text-emerald-800',
  'Allowed (No Dues)': 'border-emerald-200 bg-emerald-50 text-emerald-800',
  'Manually Allowed': 'border-blue-200 bg-blue-50 text-blue-800',
  'Blocked (Fees Pending)': 'border-rose-200 bg-rose-50 text-rose-800',
  'Disabled by Admin': 'border-slate-300 bg-slate-100 text-slate-800',
}

export function TransportAccessBadge({ access }) {
  if (!access) {
    return <span className="inline-flex rounded-full border border-slate-200 bg-slate-50 px-2 py-0.5 text-[10px] font-semibold text-slate-600">Checking...</span>
  }
  const style = ACCESS_BADGE_MAP[access.accessStatus] || (access.canUseTransport
    ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
    : 'border-rose-200 bg-rose-50 text-rose-800')
  return (
    <span className={`inline-flex rounded-full border px-2 py-0.5 text-[10px] font-bold ${style}`} title={access.accessReason || ''}>
      {access.accessStatus}
    </span>
  )
}

export function TransportFeeControl() {
  const outletCtx = useOutletContext() || {}
  const globalBranch = outletCtx.selectedBranch || 'all'
  const store = useTransportStore()
  const { toast, notify, clearToast } = useToast()

  const [branchFilter, setBranchFilter] = useState(globalBranch)
  const [scopeFilter, setScopeFilter] = useState('transport_or_dues') // transport_only | transport_or_dues | all
  const [accessFilter, setAccessFilter] = useState('All') // All | blocked | allowed | manual
  const [search, setSearch] = useState('')
  const [page, setPage] = useState(1)
  const [busyId, setBusyId] = useState('')
  const [reasonModal, setReasonModal] = useState({ open: false, row: null, override: 'enabled', reason: '' })

  const branches = adminBranches.filter((b) => b.id !== 'all')

  const rows = useMemo(() => {
    const activeAllocByStudent = new Map()
    for (const al of store.studentAllocations) {
      if (al.status === 'Active' && al.studentId) {
        activeAllocByStudent.set(String(al.studentId), al)
      }
    }

    const q = search.trim().toLowerCase()
    return store.students
      .filter((s) => s.status !== 'Deactivated')
      .map((s) => {
        const alloc = activeAllocByStudent.get(String(s.id)) || activeAllocByStudent.get(String(s.admissionNo || ''))
        const access = alloc?.transportAccess || s.transportAccess || {
          studentId: s.id,
          admissionNo: s.admissionNo || s.id,
          totalFees: 0,
          paidAmount: 0,
          pendingAmount: 0,
          feeStatus: 'No Dues',
          manualOverride: 'auto',
          canUseTransport: true,
          accessStatus: 'Allowed (No Dues)',
          accessReason: 'No pending fees',
          overrideReason: '',
        }
        const route = alloc ? getRoute(alloc.routeId) : null
        const vehicle = alloc ? getVehicle(alloc.vehicleId) : null
        const stoppage = alloc ? getStoppage(alloc.stoppageId) : null
        return { student: s, alloc, access, route, vehicle, stoppage }
      })
      .filter((r) => {
        if (branchFilter !== 'all' && String(r.student.branchId || '1') !== String(branchFilter)) return false
        if (scopeFilter === 'transport_only' && !r.alloc) return false
        if (scopeFilter === 'transport_or_dues' && !r.alloc && !(r.access.pendingAmount > 0) && r.access.manualOverride === 'auto') {
          return false
        }
        if (accessFilter === 'blocked' && r.access.canUseTransport) return false
        if (accessFilter === 'allowed' && !r.access.canUseTransport) return false
        if (accessFilter === 'manual' && r.access.manualOverride === 'auto') return false
        if (q) {
          const hay = `${r.student.admissionNo || ''} ${r.student.name || ''} ${r.student.parentName || ''} ${r.route?.routeName || ''} ${r.vehicle?.vehicleNumber || ''}`.toLowerCase()
          if (!hay.includes(q)) return false
        }
        return true
      })
  }, [store.students, store.studentAllocations, store.routes, store.vehicles, store.stoppages, branchFilter, scopeFilter, accessFilter, search])

  const totalPages = Math.max(1, Math.ceil(rows.length / PAGE_SIZE))
  const safePage = Math.min(page, totalPages)
  const pageRows = rows.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE)

  const summary = useMemo(() => ({
    total: rows.length,
    allowed: rows.filter((r) => r.access.canUseTransport).length,
    blocked: rows.filter((r) => !r.access.canUseTransport).length,
    manualAllowed: rows.filter((r) => r.access.manualOverride === 'enabled').length,
    manualDisabled: rows.filter((r) => r.access.manualOverride === 'disabled').length,
  }), [rows])

  const applyOverride = async (row, override, reason = '') => {
    const targetId = row.student.id
    setBusyId(targetId)
    try {
      await setStudentTransportControl({
        studentId: row.student.id,
        admissionNo: row.student.admissionNo || row.student.id,
        override,
        reason,
      })
      const msg = override === 'enabled'
        ? `Manually enabled bus transport for ${row.student.name}.`
        : override === 'disabled'
          ? `Disabled bus transport for ${row.student.name}.`
          : `Reset ${row.student.name} to automatic fee-based transport control.`
      notify(msg)
    } catch (err) {
      notify(err.message || 'Unable to update student transport access.', 'error')
    } finally {
      setBusyId('')
    }
  }

  const openReasonModal = (row, override) => {
    setReasonModal({
      open: true,
      row,
      override,
      reason: row.access.overrideReason || '',
    })
  }

  const saveModalOverride = async () => {
    if (!reasonModal.row) return
    const { row, override, reason } = reasonModal
    setReasonModal({ open: false, row: null, override: 'enabled', reason: '' })
    await applyOverride(row, override, reason)
  }

  return (
    <div className="space-y-5 max-w-7xl mx-auto">
      <ToastHost toast={toast} onClose={clearToast} />
      <PageHeader
        icon={ShieldCheck}
        title="Transport Fee Control"
        subtitle="Allow bus pickup only when fees are paid, or manually enable / disable individual students"
      />

      <div className="grid grid-cols-2 lg:grid-cols-5 gap-3">
        <SummaryCard label="Students Shown" value={summary.total} icon={Users} tone="slate" />
        <SummaryCard label="Pickup Allowed" value={summary.allowed} icon={CheckCircle2} tone="emerald" />
        <SummaryCard label="Blocked (Pending / Disabled)" value={summary.blocked} icon={ShieldAlert} tone="rose" />
        <SummaryCard label="Manually Allowed" value={summary.manualAllowed} icon={Bus} tone="blue" />
        <SummaryCard label="Manually Disabled" value={summary.manualDisabled} icon={Ban} tone="gold" />
      </div>

      <Panel className="p-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
          <SearchBox value={search} onChange={(v) => { setSearch(v); setPage(1) }} placeholder="Search student, admission no, route..." />
          <select value={branchFilter} onChange={(e) => { setBranchFilter(e.target.value); setPage(1) }} className={selectClass}>
            <option value="all">All Branches</option>
            {branches.map((b) => <option key={b.id} value={b.id}>{b.shortName || b.name}</option>)}
          </select>
          <select value={scopeFilter} onChange={(e) => { setScopeFilter(e.target.value); setPage(1) }} className={selectClass}>
            <option value="transport_or_dues">Transport Allocated & Fee Dues</option>
            <option value="transport_only">Transport Allocated Only</option>
            <option value="all">All Active Students</option>
          </select>
          <select value={accessFilter} onChange={(e) => { setAccessFilter(e.target.value); setPage(1) }} className={selectClass}>
            <option value="All">All Access States</option>
            <option value="blocked">Blocked / Disabled</option>
            <option value="allowed">Allowed</option>
            <option value="manual">Manual Override Active</option>
          </select>
          <button
            type="button"
            onClick={() => { setBranchFilter(globalBranch); setScopeFilter('transport_or_dues'); setAccessFilter('All'); setSearch(''); setPage(1) }}
            className="rounded-xl border border-slate-200 px-3 py-2 text-xs font-bold text-slate-600 hover:bg-slate-50"
          >
            Reset Filters
          </button>
        </div>
      </Panel>

      <Panel>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs min-w-[1250px]">
            <thead className="bg-slate-50 text-slate-600 border-b border-slate-200">
              <tr>
                <th className="p-3">Admission No</th>
                <th className="p-3">Student Name</th>
                <th className="p-3">Branch</th>
                <th className="p-3">Class / Sec</th>
                <th className="p-3">Assigned Route / Bus</th>
                <th className="p-3">Fee Status</th>
                <th className="p-3">Pending Fee</th>
                <th className="p-3">Control Mode</th>
                <th className="p-3">Bus Pickup Access</th>
                <th className="p-3 text-right">Manual Controls</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {pageRows.length === 0 && (
                <tr><td colSpan={10}><EmptyState title="No students found" message="Adjust filters or allocate students to transport routes." /></td></tr>
              )}
              {pageRows.map((r) => {
                const isBusy = busyId === r.student.id
                const mode = r.access.manualOverride
                return (
                  <tr key={r.student.id} className="hover:bg-slate-50/70">
                    <td className="p-3 font-mono">{r.student.admissionNo || r.student.id}</td>
                    <td className="p-3 font-semibold text-slate-900">{r.student.name || '—'}</td>
                    <td className="p-3">{getBranchName(r.student.branchId)}</td>
                    <td className="p-3">{r.student.class || r.student.className || '—'} {r.student.section ? `- ${r.student.section}` : ''}</td>
                    <td className="p-3">
                      {r.alloc ? (
                        <div>
                          <div className="font-semibold text-slate-800">{r.route?.routeName || 'Assigned Route'}</div>
                          <div className="text-[11px] text-slate-500">{r.vehicle?.vehicleNumber || ''} {r.stoppage?.stoppageName ? `• ${r.stoppage.stoppageName}` : ''}</div>
                        </div>
                      ) : <span className="text-slate-400">Not allocated</span>}
                    </td>
                    <td className="p-3">
                      <span className={`inline-flex rounded-full border px-2 py-0.5 text-[10px] font-bold ${r.access.pendingAmount > 0 ? 'border-amber-200 bg-amber-50 text-amber-800' : 'border-emerald-200 bg-emerald-50 text-emerald-700'}`}>
                        {r.access.feeStatus}
                      </span>
                    </td>
                    <td className="p-3 font-semibold text-rose-700">
                      {r.access.pendingAmount > 0 ? `₹${Number(r.access.pendingAmount).toLocaleString('en-IN')}` : '₹0'}
                    </td>
                    <td className="p-3">
                      <span className="font-semibold capitalize text-slate-700">
                        {mode === 'enabled' ? 'Manual Allow' : mode === 'disabled' ? 'Manual Disable' : 'Auto (Fee Check)'}
                      </span>
                      {r.access.overrideReason && <div className="text-[10px] text-slate-500 max-w-[160px] truncate" title={r.access.overrideReason}>{r.access.overrideReason}</div>}
                    </td>
                    <td className="p-3"><TransportAccessBadge access={r.access} /></td>
                    <td className="p-3">
                      <div className="flex justify-end gap-1.5">
                        <button
                          type="button"
                          disabled={isBusy || mode === 'enabled'}
                          onClick={() => openReasonModal(r, 'enabled')}
                          className="inline-flex items-center gap-1 rounded-lg bg-emerald-700 px-2.5 py-1 text-[11px] font-bold text-white hover:bg-emerald-800 disabled:opacity-40"
                          title="Manually allow transport pickup even if fees are pending"
                        >
                          <CheckCircle2 className="h-3.5 w-3.5" /> Enable
                        </button>
                        <button
                          type="button"
                          disabled={isBusy || mode === 'disabled'}
                          onClick={() => openReasonModal(r, 'disabled')}
                          className="inline-flex items-center gap-1 rounded-lg bg-rose-600 px-2.5 py-1 text-[11px] font-bold text-white hover:bg-rose-700 disabled:opacity-40"
                          title="Manually disable transport for this student"
                        >
                          <Ban className="h-3.5 w-3.5" /> Disable
                        </button>
                        {mode !== 'auto' && (
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => applyOverride(r, 'auto', '')}
                            className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2 py-1 text-[11px] font-semibold text-slate-600 hover:bg-slate-100 disabled:opacity-40"
                            title="Reset to automatic fee-based control"
                          >
                            <RotateCcw className="h-3.5 w-3.5" /> Auto
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
        <Paginator page={safePage} setPage={setPage} total={rows.length} pageSize={PAGE_SIZE} label="students" />
      </Panel>

      <Modal
        open={reasonModal.open}
        onClose={() => setReasonModal({ open: false, row: null, override: 'enabled', reason: '' })}
        title={reasonModal.override === 'enabled' ? 'Manually Enable Student Transport' : 'Manually Disable Student Transport'}
        subtitle={reasonModal.row ? `${reasonModal.row.student.name} (${reasonModal.row.student.admissionNo || reasonModal.row.student.id})` : ''}
        icon={ShieldCheck}
        footer={
          <>
            <button type="button" onClick={() => setReasonModal({ open: false, row: null, override: 'enabled', reason: '' })} className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-bold text-slate-600">Cancel</button>
            <button type="button" onClick={saveModalOverride} className={`rounded-xl px-4 py-2 text-xs font-bold text-white ${reasonModal.override === 'enabled' ? 'bg-emerald-800 hover:bg-emerald-900' : 'bg-rose-700 hover:bg-rose-800'}`}>
              {reasonModal.override === 'enabled' ? 'Confirm Enable Transport' : 'Confirm Disable Transport'}
            </button>
          </>
        }
      >
        {reasonModal.row && (
          <div className="space-y-3 text-xs">
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-3">
              <p><span className="text-slate-500">Current Fee Status:</span> <b>{reasonModal.row.access.feeStatus}</b> ({reasonModal.row.access.pendingAmount > 0 ? `₹${Number(reasonModal.row.access.pendingAmount).toLocaleString('en-IN')} pending` : 'No dues'})</p>
              <p className="mt-1"><span className="text-slate-500">Action:</span> {reasonModal.override === 'enabled' ? 'Student will be allowed to board the bus regardless of pending fees.' : 'Student will be blocked from boarding the bus even if fees are paid.'}</p>
            </div>
            <Field label="Reason / Approval Note (optional)">
              <input
                value={reasonModal.reason}
                onChange={(e) => setReasonModal((m) => ({ ...m, reason: e.target.value }))}
                placeholder={reasonModal.override === 'enabled' ? 'e.g. Parent promised fee payment on 15th' : 'e.g. Temporary transport hold requested by admin'}
                className={inputClass}
              />
            </Field>
          </div>
        )}
      </Modal>
    </div>
  )
}
