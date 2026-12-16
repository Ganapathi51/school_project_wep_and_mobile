import { useCallback, useEffect, useMemo, useState } from 'react'
import { useOutletContext } from 'react-router-dom'
import {
  AlertTriangle,
  Banknote,
  Calculator,
  CheckCircle2,
  ClipboardCheck,
  Edit2,
  Eye,
  Loader2,
  Play,
  Receipt,
  Search,
  Trash2,
  Wallet,
  X,
} from 'lucide-react'
import { parseJsonResponse } from '../../lib/utils'

const STATUS_BADGES = {
  Draft: 'border-amber-200 bg-amber-50 text-amber-800',
  Approved: 'border-sky-200 bg-sky-50 text-sky-800',
  Paid: 'border-emerald-200 bg-emerald-50 text-emerald-800',
}

function fmtMoney(val) {
  return `₹${Number(val || 0).toLocaleString('en-IN', { minimumFractionDigits: 0, maximumFractionDigits: 2 })}`
}

export function AdminStaffSalary() {
  const outletCtx = useOutletContext() || {}
  const selectedBranch = outletCtx.selectedBranch || 'all'

  const [month, setMonth] = useState(new Date().toISOString().slice(0, 7))
  const [activeTab, setActiveTab] = useState('payroll')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [toast, setToast] = useState(null)

  const [employees, setEmployees] = useState([])
  const [payslips, setPayslips] = useState([])
  const [summary, setSummary] = useState({})
  const [permissions, setPermissions] = useState({ canManage: false })
  const [searchQuery, setSearchQuery] = useState('')
  const [statusFilter, setStatusFilter] = useState('All')

  // Generate Payroll Config Modal
  const [generateOpen, setGenerateOpen] = useState(false)
  const [genForm, setGenForm] = useState({
    workingDays: '26',
    paidLeaveAllowance: '1',
    latePenaltyEnabled: true,
  })
  const [generating, setGenerating] = useState(false)

  // Salary Structure Modal
  const [structModal, setStructModal] = useState(null)
  const [structForm, setStructForm] = useState({
    basicSalary: '0',
    hra: '0',
    daTa: '0',
    specialAllowance: '0',
    pfDeduction: '0',
    esiDeduction: '0',
    professionalTax: '0',
    paidLeaveAllowance: '1',
  })
  const [savingStruct, setSavingStruct] = useState(false)

  // Payslip Adjust / Approve / Pay Modal
  const [adjustModal, setAdjustModal] = useState(null)
  const [adjustForm, setAdjustForm] = useState({
    bonus: '0',
    loanAdvance: '0',
    otherDeduction: '0',
    lopDays: '0',
    status: 'Draft',
    remarks: '',
  })
  const [savingAdjust, setSavingAdjust] = useState(false)

  // Payslip Detail View Modal
  const [viewingPayslip, setViewingPayslip] = useState(null)

  const showToast = (message, tone = 'success') => {
    setToast({ message, tone })
    setTimeout(() => setToast(null), 3500)
  }

  const loadBootstrap = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      const res = await fetch(
        `/api/salary/bootstrap?branch=${encodeURIComponent(selectedBranch)}&month=${encodeURIComponent(month)}`,
        { credentials: 'same-origin' },
      )
      const data = await parseJsonResponse(res, 'Could not load salary & payroll data.')
      setEmployees(Array.isArray(data.employees) ? data.employees : [])
      setPayslips(Array.isArray(data.payslips) ? data.payslips : [])
      setSummary(data.summary || {})
      setPermissions(data.permissions || { canManage: false })
    } catch (err) {
      setError(err?.message || 'Unable to load payroll records.')
    } finally {
      setLoading(false)
    }
  }, [selectedBranch, month])

  useEffect(() => {
    loadBootstrap()
  }, [loadBootstrap])

  const filteredPayslips = useMemo(() => {
    const q = searchQuery.trim().toLowerCase()
    return payslips.filter((p) => {
      if (statusFilter !== 'All' && p.status !== statusFilter) return false
      if (!q) return true
      return (
        String(p.employeeName || '').toLowerCase().includes(q) ||
        String(p.employeeCode || '').toLowerCase().includes(q) ||
        String(p.designation || '').toLowerCase().includes(q)
      )
    })
  }, [payslips, searchQuery, statusFilter])

  const filteredEmployees = useMemo(() => {
    const q = searchQuery.trim().toLowerCase()
    return employees.filter((e) => {
      if (!q) return true
      return (
        String(e.name || '').toLowerCase().includes(q) ||
        String(e.employeeId || '').toLowerCase().includes(q) ||
        String(e.designation || '').toLowerCase().includes(q)
      )
    })
  }, [employees, searchQuery])

  const openStructModal = (emp) => {
    const s = emp.structure || {}
    setStructModal(emp)
    setStructForm({
      basicSalary: String(s.basicSalary ?? 0),
      hra: String(s.hra ?? 0),
      daTa: String(s.daTa ?? 0),
      specialAllowance: String(s.specialAllowance ?? 0),
      pfDeduction: String(s.pfDeduction ?? 0),
      esiDeduction: String(s.esiDeduction ?? 0),
      professionalTax: String(s.professionalTax ?? 0),
      paidLeaveAllowance: String(s.paidLeaveAllowance ?? 1),
    })
  }

  const structPreview = useMemo(() => {
    const gross =
      (Number(structForm.basicSalary) || 0) +
      (Number(structForm.hra) || 0) +
      (Number(structForm.daTa) || 0) +
      (Number(structForm.specialAllowance) || 0)
    const ded =
      (Number(structForm.pfDeduction) || 0) +
      (Number(structForm.esiDeduction) || 0) +
      (Number(structForm.professionalTax) || 0)
    return { gross, ded, net: Math.max(0, gross - ded) }
  }, [structForm])

  const handleSaveStructure = async (e) => {
    e.preventDefault()
    if (!structModal) return
    setSavingStruct(true)
    try {
      const res = await fetch(`/api/salary/structures/${encodeURIComponent(structModal.id)}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'same-origin',
        body: JSON.stringify({
          basicSalary: Number(structForm.basicSalary || 0),
          hra: Number(structForm.hra || 0),
          daTa: Number(structForm.daTa || 0),
          specialAllowance: Number(structForm.specialAllowance || 0),
          pfDeduction: Number(structForm.pfDeduction || 0),
          esiDeduction: Number(structForm.esiDeduction || 0),
          professionalTax: Number(structForm.professionalTax || 0),
          paidLeaveAllowance: Number(structForm.paidLeaveAllowance ?? 1),
        }),
      })
      await parseJsonResponse(res, 'Failed to save salary structure.')
      setStructModal(null)
      showToast(`Salary structure saved for ${structModal.name}.`)
      await loadBootstrap()
    } catch (err) {
      showToast(err?.message || 'Save failed.', 'error')
    } finally {
      setSavingStruct(false)
    }
  }

  const handleGeneratePayroll = async (e) => {
    e.preventDefault()
    setGenerating(true)
    try {
      const res = await fetch('/api/salary/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'same-origin',
        body: JSON.stringify({
          month,
          branchId: selectedBranch,
          workingDays: Number(genForm.workingDays || 26),
          paidLeaveAllowance: Number(genForm.paidLeaveAllowance ?? 1),
          latePenaltyEnabled: genForm.latePenaltyEnabled,
        }),
      })
      const result = await parseJsonResponse(res, 'Failed to generate monthly payroll.')
      setGenerateOpen(false)
      showToast(
        `Calculated ${result.generatedCount} Draft payslip(s) for ${month}${result.skippedLocked ? ` (${result.skippedLocked} already Approved/Paid skipped)` : ''}.`,
      )
      setActiveTab('payroll')
      await loadBootstrap()
    } catch (err) {
      showToast(err?.message || 'Payroll generation failed.', 'error')
    } finally {
      setGenerating(false)
    }
  }

  const openAdjustModal = (p) => {
    setAdjustModal(p)
    setAdjustForm({
      bonus: String(p.bonus ?? 0),
      loanAdvance: String(p.loanAdvance ?? 0),
      otherDeduction: String(p.otherDeduction ?? 0),
      lopDays: String(p.lopDays ?? 0),
      status: p.status === 'Draft' ? 'Approved' : (p.status === 'Approved' ? 'Paid' : 'Paid'),
      remarks: p.remarks || '',
    })
  }

  const handleSaveAdjust = async (e) => {
    e.preventDefault()
    if (!adjustModal) return
    setSavingAdjust(true)
    try {
      const isPaidLocked = adjustModal.status === 'Paid'
      const res = await fetch(`/api/salary/payslips/${encodeURIComponent(adjustModal.id)}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'same-origin',
        body: JSON.stringify(
          isPaidLocked
            ? { status: adjustForm.status, remarks: adjustForm.remarks.trim() }
            : {
                bonus: Number(adjustForm.bonus || 0),
                loanAdvance: Number(adjustForm.loanAdvance || 0),
                otherDeduction: Number(adjustForm.otherDeduction || 0),
                lopDays: Number(adjustForm.lopDays || 0),
                status: adjustForm.status,
                remarks: adjustForm.remarks.trim(),
              },
        ),
      })
      await parseJsonResponse(res, 'Failed to update payslip.')
      setAdjustModal(null)
      showToast(`Payslip updated (${adjustForm.status}).`)
      await loadBootstrap()
    } catch (err) {
      showToast(err?.message || 'Update failed.', 'error')
    } finally {
      setSavingAdjust(false)
    }
  }

  const handleDeletePayslip = async (p) => {
    if (!window.confirm(`Delete Draft payslip for ${p.employeeName}?`)) return
    try {
      const res = await fetch(`/api/salary/payslips/${encodeURIComponent(p.id)}`, {
        method: 'DELETE',
        credentials: 'same-origin',
      })
      if (!res.ok) await parseJsonResponse(res, 'Failed to delete payslip.')
      showToast('Draft payslip removed.')
      await loadBootstrap()
    } catch (err) {
      showToast(err?.message || 'Delete failed.', 'error')
    }
  }

  return (
    <div className="space-y-6">
      {toast && (
        <div
          className={`fixed bottom-5 right-5 z-50 flex items-center gap-2 rounded-xl px-4 py-3 text-xs font-bold text-white shadow-xl animate-modal-pop ${
            toast.tone === 'error' ? 'bg-rose-600' : 'bg-emerald-700'
          }`}
        >
          {toast.tone === 'error' ? <AlertTriangle className="h-4 w-4" /> : <CheckCircle2 className="h-4 w-4" />}
          <span>{toast.message}</span>
        </div>
      )}

      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
        <div className="flex items-center gap-3.5">
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-700 border border-emerald-200">
            <Calculator className="h-6 w-6" />
          </div>
          <div>
            <h1 className="font-display text-xl font-bold text-slate-900">
              {permissions.canManage ? 'Staff Salary Calculation & Monthly Payroll' : 'My Salary & Payslips'}
            </h1>
            <p className="text-xs text-slate-500">
              {permissions.canManage
                ? 'Monthly Basic + HRA + DA/TA + Special Allowance minus PF/ESI/PT/Loan and attendance pro-rata LOP (Absent + excess Leave + optional 3 Lates = 0.5 day LOP).'
                : 'View your monthly salary breakdown, attendance deductions, and approved/paid payslips.'}
            </p>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2.5">
          <input
            type="month"
            value={month}
            onChange={(e) => setMonth(e.target.value)}
            className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-bold text-slate-800"
          />
          {permissions.canManage && (
            <button
              type="button"
              onClick={() => setGenerateOpen(true)}
              className="inline-flex items-center gap-2 rounded-xl bg-forest px-4 py-2.5 text-xs font-bold text-cream shadow-xs hover:bg-forest/90 cursor-pointer"
            >
              <Play className="h-3.5 w-3.5" />
              Calculate Monthly Payroll
            </button>
          )}
        </div>
      </div>

      {/* KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
          <p className="text-[10.5px] font-bold uppercase tracking-wider text-slate-400">
            {permissions.canManage ? 'Payslips Generated' : 'Total Payslips'}
          </p>
          <p className="mt-1 text-2xl font-black text-slate-900">
            {permissions.canManage ? (summary.generatedCount ?? payslips.length) : (summary.totalPayslips ?? payslips.length)}
          </p>
          {permissions.canManage && (
            <p className="text-[11px] text-slate-500">{summary.configuredStructures ?? 0} of {summary.totalEmployees ?? 0} structures configured</p>
          )}
        </div>
        <div className="rounded-2xl border border-sky-200 bg-sky-50/50 p-4 shadow-xs">
          <p className="text-[10.5px] font-bold uppercase tracking-wider text-sky-700">Gross + Bonus</p>
          <p className="mt-1 text-xl font-black font-mono text-sky-950">{fmtMoney(summary.totalGross)}</p>
        </div>
        <div className="rounded-2xl border border-rose-200 bg-rose-50/50 p-4 shadow-xs">
          <p className="text-[10.5px] font-bold uppercase tracking-wider text-rose-700">Total Deductions &amp; LOP</p>
          <p className="mt-1 text-xl font-black font-mono text-rose-900">-{fmtMoney(summary.totalDeductions)}</p>
        </div>
        <div className="rounded-2xl border border-emerald-200 bg-emerald-50/50 p-4 shadow-xs">
          <p className="text-[10.5px] font-bold uppercase tracking-wider text-emerald-700">Net Payable</p>
          <p className="mt-1 text-xl font-black font-mono text-emerald-900">{fmtMoney(summary.totalNetPayable)}</p>
          <p className="text-[11px] text-emerald-700">{summary.paidCount ?? 0} Paid</p>
        </div>
      </div>

      {/* Tabs & Filters */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setActiveTab('payroll')}
            className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-bold cursor-pointer ${
              activeTab === 'payroll'
                ? 'bg-forest text-cream'
                : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
            }`}
          >
            <Receipt className="h-3.5 w-3.5" /> Monthly Payslips ({payslips.length})
          </button>
          {permissions.canManage && (
            <button
              type="button"
              onClick={() => setActiveTab('structures')}
              className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-bold cursor-pointer ${
                activeTab === 'structures'
                  ? 'bg-forest text-cream'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              <Wallet className="h-3.5 w-3.5" /> Salary Structures ({employees.length})
            </button>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="relative min-w-[200px]">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search staff name or code..."
              className="w-full rounded-xl border border-slate-200 bg-slate-50 py-1.5 pl-8 pr-3 text-xs text-slate-800"
            />
          </div>
          {activeTab === 'payroll' && (
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-semibold text-slate-700"
            >
              <option value="All">All Statuses</option>
              <option value="Draft">Draft</option>
              <option value="Approved">Approved</option>
              <option value="Paid">Paid</option>
            </select>
          )}
        </div>
      </div>

      {/* Main Content Table */}
      <div className="rounded-2xl border border-slate-200 bg-white shadow-xs overflow-hidden">
        {loading ? (
          <div className="flex items-center justify-center gap-2 py-16 text-xs font-semibold text-slate-500">
            <Loader2 className="h-5 w-5 animate-spin text-emerald-700" />
            <span>Loading payroll data...</span>
          </div>
        ) : error ? (
          <div className="p-8 text-center text-xs font-semibold text-rose-600">{error}</div>
        ) : activeTab === 'payroll' ? (
          filteredPayslips.length === 0 ? (
            <div className="p-12 text-center space-y-2">
              <Banknote className="mx-auto h-8 w-8 text-slate-300" />
              <p className="text-sm font-bold text-slate-700">No payslips generated for {month}</p>
              <p className="text-xs text-slate-400">
                {permissions.canManage
                  ? 'First configure staff Salary Structures, then click "Calculate Monthly Payroll" to compute net salaries from attendance.'
                  : 'Your monthly payslip will appear once payroll is generated by Administration.'}
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-slate-100 bg-slate-50 text-[10.5px] font-bold uppercase tracking-wider text-slate-500">
                  <tr>
                    <th className="py-3 px-4">Staff Member</th>
                    <th className="py-3 px-4">Attendance &amp; LOP</th>
                    <th className="py-3 px-4">Gross + Bonus</th>
                    <th className="py-3 px-4">Deductions (Stat + LOP)</th>
                    <th className="py-3 px-4">Net Payable</th>
                    <th className="py-3 px-4">Status</th>
                    <th className="py-3 px-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredPayslips.map((p) => (
                    <tr key={p.id} className="hover:bg-slate-50/70">
                      <td className="py-3 px-4">
                        <p className="font-bold text-slate-900">{p.employeeName}</p>
                        <p className="text-[10.5px] text-slate-500 font-mono">
                          {p.employeeCode}{p.designation ? ` • ${p.designation}` : ''}
                        </p>
                      </td>
                      <td className="py-3 px-4">
                        <p className="font-semibold text-slate-800">
                          P: {p.presentDays} • A: {p.absentDays} • L: {p.leaveDays} • Late: {p.lateDays}
                        </p>
                        <p className="text-[10.5px] text-rose-700 font-semibold">
                          LOP Days: {p.lopDays} / {p.workingDays}
                        </p>
                      </td>
                      <td className="py-3 px-4 font-mono">
                        <p className="font-bold text-slate-900">{fmtMoney(p.grossSalary + p.bonus)}</p>
                        {p.bonus > 0 && <p className="text-[10px] text-emerald-700">+{fmtMoney(p.bonus)} bonus</p>}
                      </td>
                      <td className="py-3 px-4 font-mono">
                        <p className="font-bold text-rose-700">-{fmtMoney(p.totalDeductions)}</p>
                        <p className="text-[10px] text-slate-400">
                          LOP: {fmtMoney(p.lopDeduction)}
                        </p>
                      </td>
                      <td className="py-3 px-4 font-mono text-sm font-black text-emerald-800">
                        {fmtMoney(p.netPayable)}
                      </td>
                      <td className="py-3 px-4">
                        <span className={`inline-block rounded-full border px-2.5 py-0.5 text-[10px] font-bold ${STATUS_BADGES[p.status] || STATUS_BADGES.Draft}`}>
                          {p.status}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-right">
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => setViewingPayslip(p)}
                            title="View Payslip Breakdown"
                            className="rounded-lg border border-slate-200 p-1.5 text-slate-600 hover:bg-slate-50 cursor-pointer"
                          >
                            <Eye className="h-3.5 w-3.5" />
                          </button>
                          {permissions.canManage && p.status !== 'Paid' && (
                            <button
                              type="button"
                              onClick={() => openAdjustModal(p)}
                              className="inline-flex items-center gap-1 rounded-lg border border-emerald-200 bg-emerald-50 px-2.5 py-1 text-[10.5px] font-bold text-emerald-800 hover:bg-emerald-100 cursor-pointer"
                            >
                              <ClipboardCheck className="h-3.5 w-3.5" /> Adjust / Pay
                            </button>
                          )}
                          {permissions.canManage && p.status === 'Draft' && (
                            <button
                              type="button"
                              onClick={() => handleDeletePayslip(p)}
                              title="Delete Draft"
                              className="rounded-lg border border-slate-200 p-1.5 text-slate-500 hover:bg-rose-50 hover:text-rose-600 cursor-pointer"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-slate-100 bg-slate-50 text-[10.5px] font-bold uppercase tracking-wider text-slate-500">
                <tr>
                  <th className="py-3 px-4">Staff Member</th>
                  <th className="py-3 px-4">Basic + Allowances</th>
                  <th className="py-3 px-4">Monthly Gross</th>
                  <th className="py-3 px-4">PF / ESI / PT</th>
                  <th className="py-3 px-4">Paid Leave Limit</th>
                  <th className="py-3 px-4">{month} Attendance</th>
                  <th className="py-3 px-4 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredEmployees.map((emp) => {
                  const s = emp.structure
                  const att = emp.attendance || {}
                  return (
                    <tr key={emp.id} className="hover:bg-slate-50/70">
                      <td className="py-3 px-4">
                        <p className="font-bold text-slate-900">{emp.name}</p>
                        <p className="text-[10.5px] text-slate-500 font-mono">
                          {emp.employeeId} • {emp.designation}
                        </p>
                      </td>
                      <td className="py-3 px-4 font-mono">
                        {s ? `${fmtMoney(s.basicSalary)} + ${fmtMoney(s.hra + s.daTa + s.specialAllowance)}` : <span className="text-slate-400">Not configured</span>}
                      </td>
                      <td className="py-3 px-4 font-mono font-bold text-slate-900">
                        {s ? fmtMoney(s.grossSalary) : '—'}
                      </td>
                      <td className="py-3 px-4 font-mono text-rose-700">
                        {s ? fmtMoney(s.pfDeduction + s.esiDeduction + s.professionalTax) : '—'}
                      </td>
                      <td className="py-3 px-4">
                        {s ? `${s.paidLeaveAllowance} day(s)` : '1 day (default)'}
                      </td>
                      <td className="py-3 px-4 text-[11px] text-slate-600">
                        P: {att.presentDays || 0} • A: {att.absentDays || 0} • L: {att.leaveDays || 0} • Late: {att.lateDays || 0}
                      </td>
                      <td className="py-3 px-4 text-right">
                        <button
                          type="button"
                          onClick={() => openStructModal(emp)}
                          className="inline-flex items-center gap-1 rounded-lg border border-sky-200 bg-sky-50 px-2.5 py-1 text-[10.5px] font-bold text-sky-800 hover:bg-sky-100 cursor-pointer"
                        >
                          <Edit2 className="h-3.5 w-3.5" /> Configure
                        </button>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* GENERATE MONTHLY PAYROLL MODAL */}
      {generateOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4 animate-fade-overlay">
          <form
            onSubmit={handleGeneratePayroll}
            className="w-full max-w-md rounded-3xl border border-slate-200 bg-white shadow-2xl overflow-hidden animate-modal-pop"
          >
            <div className="flex items-center justify-between border-b border-slate-100 px-6 py-4">
              <div>
                <h2 className="font-display text-lg font-bold text-slate-900">Calculate Monthly Payroll</h2>
                <p className="text-xs text-slate-500">Month: {month} • Attendance auto-pulled from registers &amp; QR.</p>
              </div>
              <button type="button" onClick={() => setGenerateOpen(false)} className="rounded-lg p-1.5 text-slate-400 cursor-pointer">
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="p-6 space-y-4 text-xs">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Working Days in Month</label>
                  <input
                    type="number"
                    min="1"
                    max="31"
                    required
                    value={genForm.workingDays}
                    onChange={(e) => setGenForm((p) => ({ ...p, workingDays: e.target.value }))}
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 font-mono text-xs text-slate-900"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Paid Leave Allowance</label>
                  <input
                    type="number"
                    min="0"
                    step="0.5"
                    required
                    value={genForm.paidLeaveAllowance}
                    onChange={(e) => setGenForm((p) => ({ ...p, paidLeaveAllowance: e.target.value }))}
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 font-mono text-xs text-slate-900"
                  />
                </div>
              </div>
              <label className="flex items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 p-3 font-semibold text-slate-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={genForm.latePenaltyEnabled}
                  onChange={(e) => setGenForm((p) => ({ ...p, latePenaltyEnabled: e.target.checked }))}
                />
                <span>Convert 3 Late arrivals into 0.5 day LOP deduction</span>
              </label>
            </div>
            <div className="flex items-center justify-end gap-2.5 border-t border-slate-100 bg-slate-50/70 px-6 py-3.5">
              <button type="button" onClick={() => setGenerateOpen(false)} className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-600 cursor-pointer">
                Cancel
              </button>
              <button type="submit" disabled={generating} className="inline-flex items-center gap-1.5 rounded-xl bg-forest px-5 py-2 text-xs font-bold text-cream cursor-pointer">
                {generating && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                Run Calculation
              </button>
            </div>
          </form>
        </div>
      )}

      {/* CONFIGURE SALARY STRUCTURE MODAL */}
      {structModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4 animate-fade-overlay">
          <form
            onSubmit={handleSaveStructure}
            className="w-full max-w-xl rounded-3xl border border-slate-200 bg-white shadow-2xl overflow-hidden animate-modal-pop"
          >
            <div className="flex items-center justify-between border-b border-slate-100 px-6 py-4">
              <div>
                <h2 className="font-display text-lg font-bold text-slate-900">Salary Structure: {structModal.name}</h2>
                <p className="text-xs text-slate-500">{structModal.employeeId} • {structModal.designation}</p>
              </div>
              <button type="button" onClick={() => setStructModal(null)} className="rounded-lg p-1.5 text-slate-400 cursor-pointer">
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="p-6 space-y-4 text-xs">
              <p className="font-bold text-emerald-800 uppercase tracking-wider">Earnings (Monthly ₹)</p>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Basic Pay</label>
                  <input type="number" min="0" step="0.01" required value={structForm.basicSalary} onChange={(e) => setStructForm((p) => ({ ...p, basicSalary: e.target.value }))} className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 font-mono" />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">HRA</label>
                  <input type="number" min="0" step="0.01" value={structForm.hra} onChange={(e) => setStructForm((p) => ({ ...p, hra: e.target.value }))} className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 font-mono" />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">DA / TA</label>
                  <input type="number" min="0" step="0.01" value={structForm.daTa} onChange={(e) => setStructForm((p) => ({ ...p, daTa: e.target.value }))} className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 font-mono" />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Special Allow.</label>
                  <input type="number" min="0" step="0.01" value={structForm.specialAllowance} onChange={(e) => setStructForm((p) => ({ ...p, specialAllowance: e.target.value }))} className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 font-mono" />
                </div>
              </div>

              <p className="font-bold text-rose-800 uppercase tracking-wider pt-2">Standard Deductions &amp; Leave Policy</p>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">PF</label>
                  <input type="number" min="0" step="0.01" value={structForm.pfDeduction} onChange={(e) => setStructForm((p) => ({ ...p, pfDeduction: e.target.value }))} className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 font-mono" />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">ESI</label>
                  <input type="number" min="0" step="0.01" value={structForm.esiDeduction} onChange={(e) => setStructForm((p) => ({ ...p, esiDeduction: e.target.value }))} className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 font-mono" />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Prof. Tax</label>
                  <input type="number" min="0" step="0.01" value={structForm.professionalTax} onChange={(e) => setStructForm((p) => ({ ...p, professionalTax: e.target.value }))} className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 font-mono" />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Paid Leaves/Mo</label>
                  <input type="number" min="0" step="0.5" value={structForm.paidLeaveAllowance} onChange={(e) => setStructForm((p) => ({ ...p, paidLeaveAllowance: e.target.value }))} className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 font-mono" />
                </div>
              </div>

              <div className="flex items-center justify-between rounded-2xl border border-emerald-200 bg-emerald-50/70 p-3.5 font-mono">
                <span>Gross: <strong>{fmtMoney(structPreview.gross)}</strong></span>
                <span>Std Ded: <strong className="text-rose-700">-{fmtMoney(structPreview.ded)}</strong></span>
                <span>Base Net: <strong className="text-emerald-800">{fmtMoney(structPreview.net)}</strong></span>
              </div>
            </div>
            <div className="flex items-center justify-end gap-2.5 border-t border-slate-100 bg-slate-50/70 px-6 py-3.5">
              <button type="button" onClick={() => setStructModal(null)} className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-600 cursor-pointer">
                Cancel
              </button>
              <button type="submit" disabled={savingStruct} className="inline-flex items-center gap-1.5 rounded-xl bg-forest px-5 py-2 text-xs font-bold text-cream cursor-pointer">
                {savingStruct && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                Save Structure
              </button>
            </div>
          </form>
        </div>
      )}

      {/* ADJUST / APPROVE / PAY MODAL */}
      {adjustModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4 animate-fade-overlay">
          <form
            onSubmit={handleSaveAdjust}
            className="w-full max-w-lg rounded-3xl border border-slate-200 bg-white shadow-2xl overflow-hidden animate-modal-pop"
          >
            <div className="flex items-center justify-between border-b border-slate-100 px-6 py-4">
              <div>
                <h2 className="font-display text-lg font-bold text-slate-900">Adjust &amp; Approve Payslip</h2>
                <p className="text-xs text-slate-500">{adjustModal.employeeName} • {adjustModal.payrollMonth}</p>
              </div>
              <button type="button" onClick={() => setAdjustModal(null)} className="rounded-lg p-1.5 text-slate-400 cursor-pointer">
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="p-6 space-y-4 text-xs">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Bonus / Overtime (₹)</label>
                  <input type="number" min="0" step="0.01" value={adjustForm.bonus} onChange={(e) => setAdjustForm((p) => ({ ...p, bonus: e.target.value }))} className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 font-mono" />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Loan / Advance Ded. (₹)</label>
                  <input type="number" min="0" step="0.01" value={adjustForm.loanAdvance} onChange={(e) => setAdjustForm((p) => ({ ...p, loanAdvance: e.target.value }))} className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 font-mono" />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Other Deduction (₹)</label>
                  <input type="number" min="0" step="0.01" value={adjustForm.otherDeduction} onChange={(e) => setAdjustForm((p) => ({ ...p, otherDeduction: e.target.value }))} className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 font-mono" />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Override LOP Days</label>
                  <input type="number" min="0" step="0.5" value={adjustForm.lopDays} onChange={(e) => setAdjustForm((p) => ({ ...p, lopDays: e.target.value }))} className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 font-mono" />
                </div>
              </div>
              <div>
                <label className="block font-bold text-slate-700 mb-1">Payslip Status</label>
                <select value={adjustForm.status} onChange={(e) => setAdjustForm((p) => ({ ...p, status: e.target.value }))} className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 font-semibold">
                  <option value="Draft">Keep as Draft</option>
                  <option value="Approved">Approve Payslip</option>
                  <option value="Paid">Mark Paid</option>
                </select>
              </div>
              <div>
                <label className="block font-bold text-slate-700 mb-1">Remarks</label>
                <input type="text" value={adjustForm.remarks} onChange={(e) => setAdjustForm((p) => ({ ...p, remarks: e.target.value }))} placeholder="Adjustment or payment ref..." className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2" />
              </div>
            </div>
            <div className="flex items-center justify-end gap-2.5 border-t border-slate-100 bg-slate-50/70 px-6 py-3.5">
              <button type="button" onClick={() => setAdjustModal(null)} className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-600 cursor-pointer">
                Cancel
              </button>
              <button type="submit" disabled={savingAdjust} className="inline-flex items-center gap-1.5 rounded-xl bg-forest px-5 py-2 text-xs font-bold text-cream cursor-pointer">
                {savingAdjust && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                Save &amp; Recalculate
              </button>
            </div>
          </form>
        </div>
      )}

      {/* VIEW PAYSLIP BREAKDOWN MODAL */}
      {viewingPayslip && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4 animate-fade-overlay">
          <div className="w-full max-w-lg rounded-3xl border border-slate-200 bg-white p-6 shadow-2xl space-y-4 animate-modal-pop text-xs">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <h3 className="font-display text-lg font-bold text-slate-900">Payslip — {viewingPayslip.payrollMonth}</h3>
                <p className="text-slate-500">{viewingPayslip.employeeName} ({viewingPayslip.employeeCode}) • {viewingPayslip.designation}</p>
              </div>
              <button type="button" onClick={() => setViewingPayslip(null)} className="rounded-lg p-1.5 text-slate-400 cursor-pointer">
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="rounded-xl border border-emerald-200 bg-emerald-50/40 p-3.5 space-y-1.5">
                <p className="font-bold text-emerald-800 uppercase">Earnings</p>
                <div className="flex justify-between"><span>Basic Salary</span><span className="font-mono font-bold">{fmtMoney(viewingPayslip.basicSalary)}</span></div>
                <div className="flex justify-between"><span>HRA</span><span className="font-mono font-bold">{fmtMoney(viewingPayslip.hra)}</span></div>
                <div className="flex justify-between"><span>DA / TA</span><span className="font-mono font-bold">{fmtMoney(viewingPayslip.daTa)}</span></div>
                <div className="flex justify-between"><span>Special Allowance</span><span className="font-mono font-bold">{fmtMoney(viewingPayslip.specialAllowance)}</span></div>
                <div className="flex justify-between"><span>Bonus / OT</span><span className="font-mono font-bold">{fmtMoney(viewingPayslip.bonus)}</span></div>
              </div>
              <div className="rounded-xl border border-rose-200 bg-rose-50/40 p-3.5 space-y-1.5">
                <p className="font-bold text-rose-800 uppercase">Deductions</p>
                <div className="flex justify-between"><span>PF</span><span className="font-mono font-bold">{fmtMoney(viewingPayslip.pfDeduction)}</span></div>
                <div className="flex justify-between"><span>ESI</span><span className="font-mono font-bold">{fmtMoney(viewingPayslip.esiDeduction)}</span></div>
                <div className="flex justify-between"><span>Prof. Tax</span><span className="font-mono font-bold">{fmtMoney(viewingPayslip.professionalTax)}</span></div>
                <div className="flex justify-between"><span>Loan / Other</span><span className="font-mono font-bold">{fmtMoney(viewingPayslip.loanAdvance + viewingPayslip.otherDeduction)}</span></div>
                <div className="flex justify-between text-rose-700"><span>LOP ({viewingPayslip.lopDays}d)</span><span className="font-mono font-bold">{fmtMoney(viewingPayslip.lopDeduction)}</span></div>
              </div>
            </div>
            <div className="flex items-center justify-between rounded-2xl bg-forest px-5 py-3.5 text-cream">
              <span className="font-bold uppercase">Net Payable ({viewingPayslip.status})</span>
              <span className="text-lg font-black font-mono">{fmtMoney(viewingPayslip.netPayable)}</span>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

export default AdminStaffSalary
