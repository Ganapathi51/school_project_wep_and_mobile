import { useCallback, useEffect, useMemo, useState } from 'react'
import { useOutletContext } from 'react-router-dom'
import { CalendarDays, CheckCircle2, Clock, Plus, RefreshCw, ShieldAlert, Trash2, XCircle } from 'lucide-react'
import {
  createLeaveRequest,
  deleteLeaveRequest,
  fetchLeaveBootstrap,
  reviewLeaveRequest,
} from '../../data/leaveStore'
import { cn } from '../../lib/utils'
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
} from './academic/AcademicUI'

const todayStr = new Date().toISOString().slice(0, 10)

const STATUS_BADGE = {
  Pending: 'bg-amber-50 text-amber-800 border-amber-200',
  Approved: 'bg-emerald-50 text-emerald-800 border-emerald-200',
  Rejected: 'bg-rose-50 text-rose-700 border-rose-200',
}

export function AdminLeaveRequests() {
  const outletCtx = useOutletContext() || {}
  const selectedBranch = outletCtx.selectedBranch || 'all'
  const currentUser = outletCtx.currentUser || null
  const { toast, notify, clearToast } = useToast()

  const [loading, setLoading] = useState(true)
  const [submitting, setSubmitting] = useState(false)
  const [requests, setRequests] = useState([])
  const [counts, setCounts] = useState({ total: 0, pending: 0, approved: 0, rejected: 0 })
  const [canApprove, setCanApprove] = useState(false)
  const [leaveTypes, setLeaveTypes] = useState([
    'Casual Leave',
    'Medical / Sick Leave',
    'Earned Leave',
    'Personal / Family Leave',
    'Half Day',
    'On Duty / Academic Leave',
  ])
  const [students, setStudents] = useState([])
  const [employees, setEmployees] = useState([])

  const [statusFilter, setStatusFilter] = useState('all')
  const [search, setSearch] = useState('')

  const [applyOpen, setApplyOpen] = useState(false)
  const [form, setForm] = useState({
    applicantMode: 'self', // self | student | employee
    personId: '',
    leaveType: 'Casual Leave',
    fromDate: todayStr,
    toDate: todayStr,
    reason: '',
  })

  const [reviewModal, setReviewModal] = useState(null) // { req, action: 'approve' | 'reject' }
  const [reviewRemarks, setReviewRemarks] = useState('')

  const loadData = useCallback(async () => {
    setLoading(true)
    try {
      const data = await fetchLeaveBootstrap({ status: statusFilter, branchId: selectedBranch })
      setRequests(Array.isArray(data.requests) ? data.requests : [])
      setCounts(data.counts || { total: 0, pending: 0, approved: 0, rejected: 0 })
      setCanApprove(Boolean(data.canApprove))
      if (Array.isArray(data.leaveTypes) && data.leaveTypes.length) setLeaveTypes(data.leaveTypes)
      setStudents(Array.isArray(data.students) ? data.students : [])
      setEmployees(Array.isArray(data.employees) ? data.employees : [])
    } catch (error) {
      notify(error.message || 'Could not load leave requests.', 'error')
    } finally {
      setLoading(false)
    }
  }, [statusFilter, selectedBranch, notify])

  useEffect(() => {
    loadData()
  }, [loadData])

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase()
    if (!q) return requests
    return requests.filter((r) =>
      `${r.personName} ${r.leaveType} ${r.reason} ${r.departmentOrClass} ${r.applicantRole}`
        .toLowerCase()
        .includes(q),
    )
  }, [requests, search])

  const isStudentUser = currentUser?.role === 'student'

  const handleApplySubmit = async (e) => {
    e.preventDefault()
    if (!form.reason.trim()) {
      notify('Please enter a leave reason.', 'error')
      return
    }
    if (form.toDate < form.fromDate) {
      notify('End date cannot be before start date.', 'error')
      return
    }
    setSubmitting(true)
    try {
      const payload = {
        leaveType: form.leaveType,
        fromDate: form.fromDate,
        toDate: form.toDate,
        reason: form.reason.trim(),
        branchId: selectedBranch !== 'all' ? selectedBranch : undefined,
      }
      if (!isStudentUser && form.applicantMode === 'student' && form.personId) {
        const stu = students.find((s) => String(s.id) === String(form.personId))
        payload.applicantRole = 'student'
        payload.personId = form.personId
        if (stu) {
          payload.personName = stu.name
          payload.departmentOrClass = [stu.className || stu.class, stu.section].filter(Boolean).join(' - ')
          payload.branchId = stu.branchId
        }
      } else if (canApprove && form.applicantMode === 'employee' && form.personId) {
        const emp = employees.find((x) => String(x.id) === String(form.personId))
        payload.applicantRole = emp?.role || 'teacher'
        payload.personId = form.personId
        if (emp) {
          payload.personName = emp.name
          payload.departmentOrClass = emp.designationName || emp.role || 'Staff'
          payload.branchId = emp.branchId
        }
      }

      const res = await createLeaveRequest(payload)
      notify(res.message || 'Leave request submitted for Principal approval.')
      setApplyOpen(false)
      setForm({ applicantMode: 'self', personId: '', leaveType: leaveTypes[0] || 'Casual Leave', fromDate: todayStr, toDate: todayStr, reason: '' })
      await loadData()
    } catch (error) {
      notify(error.message || 'Failed to submit leave request.', 'error')
    } finally {
      setSubmitting(false)
    }
  }

  const handleConfirmReview = async () => {
    if (!reviewModal) return
    setSubmitting(true)
    try {
      const res = await reviewLeaveRequest(reviewModal.req.id, {
        action: reviewModal.action,
        reviewRemarks: reviewRemarks.trim(),
      })
      notify(res.message || `Leave request ${reviewModal.action === 'approve' ? 'approved' : 'rejected'}.`)
      setReviewModal(null)
      setReviewRemarks('')
      await loadData()
    } catch (error) {
      notify(error.message || 'Failed to update leave request.', 'error')
    } finally {
      setSubmitting(false)
    }
  }

  const handleCancelOrDelete = async (reqItem) => {
    try {
      await deleteLeaveRequest(reqItem.id)
      notify('Leave request removed.')
      await loadData()
    } catch (error) {
      notify(error.message || 'Could not remove leave request.', 'error')
    }
  }

  return (
    <div className="space-y-5">
      <ToastHost toast={toast} onClose={clearToast} />
      <PageHeader
        icon={CalendarDays}
        title="Leave Management"
        subtitle={
          canApprove
            ? 'Review, approve, or reject student and staff leave applications (Principal Authority)'
            : 'Apply for leave and track Principal approval status'
        }
      >
        <button
          type="button"
          onClick={loadData}
          className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
        >
          <RefreshCw className={cn('h-3.5 w-3.5', loading && 'animate-spin')} />
          Refresh
        </button>
        <button
          type="button"
          onClick={() => setApplyOpen(true)}
          className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-800 px-4 py-2 text-xs font-bold text-white hover:bg-emerald-900"
        >
          <Plus className="h-4 w-4" />
          Apply Leave
        </button>
      </PageHeader>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <SummaryCard label="Total Requests" value={counts.total} icon={CalendarDays} tone="slate" />
        <SummaryCard label="Pending Principal Approval" value={counts.pending} icon={Clock} tone="gold" />
        <SummaryCard label="Approved" value={counts.approved} icon={CheckCircle2} tone="emerald" />
        <SummaryCard label="Rejected" value={counts.rejected} icon={XCircle} tone="rose" />
      </div>

      <Panel className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-1.5">
          {[
            { id: 'all', label: 'All' },
            { id: 'Pending', label: 'Pending Approval' },
            { id: 'Approved', label: 'Approved' },
            { id: 'Rejected', label: 'Rejected' },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setStatusFilter(tab.id)}
              className={cn(
                'rounded-xl px-3 py-1.5 text-xs font-bold transition-colors cursor-pointer',
                statusFilter === tab.id
                  ? 'bg-emerald-800 text-white'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200',
              )}
            >
              {tab.label}
            </button>
          ))}
        </div>
        <SearchBox
          value={search}
          onChange={setSearch}
          placeholder="Search applicant, class, type, or reason..."
          className="sm:w-72"
        />
      </Panel>

      {filtered.length === 0 ? (
        <Panel className="p-6">
          <EmptyState
            title="No leave requests found"
            message="Submit a leave request using Apply Leave or adjust filters."
          />
        </Panel>
      ) : (
        <div className="space-y-3">
          {filtered.map((reqItem) => {
            const isOwnPending =
              reqItem.status === 'Pending' &&
              currentUser?.id != null &&
              Number(reqItem.applicantUserId) === Number(currentUser.id)
            return (
              <Panel key={reqItem.id} className="p-4 space-y-2.5">
                <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                  <div className="space-y-1">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="text-sm font-bold text-slate-900">{reqItem.personName}</span>
                      <span className="rounded-md bg-slate-100 px-2 py-0.5 text-[10px] font-bold uppercase text-slate-700">
                        {reqItem.applicantRole}
                      </span>
                      {reqItem.departmentOrClass && (
                        <span className="text-xs text-slate-500">&middot; {reqItem.departmentOrClass}</span>
                      )}
                      <span className="rounded-md bg-blue-50 px-2 py-0.5 text-[10.5px] font-semibold text-blue-800">
                        {reqItem.leaveType}
                      </span>
                      <span
                        className={cn(
                          'rounded-full border px-2.5 py-0.5 text-[10.5px] font-bold',
                          STATUS_BADGE[reqItem.status] || STATUS_BADGE.Pending,
                        )}
                      >
                        {reqItem.status === 'Pending' ? 'Pending Principal Approval' : reqItem.status}
                      </span>
                      {reqItem.syncedToAttendance && (
                        <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] font-bold text-emerald-800">
                          Attendance Marked Leave
                        </span>
                      )}
                    </div>

                    <p className="text-xs font-mono text-slate-600">
                      {reqItem.fromDate} {reqItem.toDate !== reqItem.fromDate ? `to ${reqItem.toDate}` : ''} &middot;{' '}
                      <strong>{reqItem.daysCount} day(s)</strong>
                    </p>
                    <p className="text-xs text-slate-700">{reqItem.reason}</p>
                    {reqItem.reviewedByName && (
                      <p className="text-[11px] text-slate-500">
                        Reviewed by <strong>{reqItem.reviewedByName}</strong>
                        {reqItem.reviewRemarks ? ` — "${reqItem.reviewRemarks}"` : ''}
                      </p>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    {canApprove && reqItem.status === 'Pending' && (
                      <>
                        <button
                          type="button"
                          onClick={() => {
                            setReviewRemarks('')
                            setReviewModal({ req: reqItem, action: 'approve' })
                          }}
                          className="inline-flex items-center gap-1 rounded-xl bg-emerald-700 px-3 py-1.5 text-xs font-bold text-white hover:bg-emerald-800 cursor-pointer"
                        >
                          <CheckCircle2 className="h-3.5 w-3.5" />
                          Approve
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setReviewRemarks('')
                            setReviewModal({ req: reqItem, action: 'reject' })
                          }}
                          className="inline-flex items-center gap-1 rounded-xl border border-rose-200 bg-rose-50 px-3 py-1.5 text-xs font-bold text-rose-700 hover:bg-rose-100 cursor-pointer"
                        >
                          <XCircle className="h-3.5 w-3.5" />
                          Reject
                        </button>
                      </>
                    )}
                    {(canApprove || isOwnPending) && (
                      <button
                        type="button"
                        onClick={() => handleCancelOrDelete(reqItem)}
                        className="inline-flex items-center gap-1 rounded-xl border border-slate-200 px-2.5 py-1.5 text-xs font-semibold text-slate-600 hover:bg-slate-50 cursor-pointer"
                        title={canApprove ? 'Delete request' : 'Cancel pending request'}
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                        {canApprove ? 'Delete' : 'Cancel'}
                      </button>
                    )}
                  </div>
                </div>
              </Panel>
            )
          })}
        </div>
      )}

      <Modal
        open={applyOpen}
        onClose={() => setApplyOpen(false)}
        title="Apply for Leave"
        icon={CalendarDays}
        footer={
          <>
            <button
              type="button"
              onClick={() => setApplyOpen(false)}
              className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-bold text-slate-600"
            >
              Cancel
            </button>
            <button
              type="submit"
              form="apply-leave-form"
              disabled={submitting}
              className="rounded-xl bg-emerald-800 px-4 py-2 text-xs font-bold text-white hover:bg-emerald-900 disabled:opacity-60"
            >
              {submitting ? 'Submitting...' : 'Submit for Principal Approval'}
            </button>
          </>
        }
      >
        <form id="apply-leave-form" onSubmit={handleApplySubmit} className="space-y-3">
          {!isStudentUser && (
            <Field label="Applying For">
              <select
                value={form.applicantMode}
                onChange={(e) => setForm((p) => ({ ...p, applicantMode: e.target.value, personId: '' }))}
                className={selectClass}
              >
                <option value="self">Myself ({currentUser?.displayName || 'Self'})</option>
                <option value="student">Student</option>
                {canApprove && <option value="employee">Staff / Teacher</option>}
              </select>
            </Field>
          )}
          {!isStudentUser && form.applicantMode === 'student' && (
            <Field label="Select Student" required>
              <select
                value={form.personId}
                onChange={(e) => setForm((p) => ({ ...p, personId: e.target.value }))}
                className={selectClass}
                required
              >
                <option value="">Choose student...</option>
                {students.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name} ({s.className || s.class || ''} {s.section || ''})
                  </option>
                ))}
              </select>
            </Field>
          )}
          {canApprove && form.applicantMode === 'employee' && (
            <Field label="Select Staff / Teacher" required>
              <select
                value={form.personId}
                onChange={(e) => setForm((p) => ({ ...p, personId: e.target.value }))}
                className={selectClass}
                required
              >
                <option value="">Choose employee...</option>
                {employees.map((emp) => (
                  <option key={emp.id} value={emp.id}>
                    {emp.name} ({emp.role})
                  </option>
                ))}
              </select>
            </Field>
          )}
          <Field label="Leave Type" required>
            <select
              value={form.leaveType}
              onChange={(e) => setForm((p) => ({ ...p, leaveType: e.target.value }))}
              className={selectClass}
            >
              {leaveTypes.map((lt) => (
                <option key={lt} value={lt}>{lt}</option>
              ))}
            </select>
          </Field>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Field label="From Date" required>
              <input
                type="date"
                value={form.fromDate}
                onChange={(e) => setForm((p) => ({ ...p, fromDate: e.target.value }))}
                className={inputClass}
                required
              />
            </Field>
            <Field label="To Date" required>
              <input
                type="date"
                value={form.toDate}
                onChange={(e) => setForm((p) => ({ ...p, toDate: e.target.value }))}
                className={inputClass}
                required
              />
            </Field>
          </div>
          <Field label="Reason" required>
            <textarea
              rows={3}
              value={form.reason}
              onChange={(e) => setForm((p) => ({ ...p, reason: e.target.value }))}
              placeholder="Explain reason for leave..."
              className={inputClass}
              required
            />
          </Field>
        </form>
      </Modal>

      <Modal
        open={Boolean(reviewModal)}
        onClose={() => setReviewModal(null)}
        title={reviewModal?.action === 'approve' ? 'Approve Leave Request' : 'Reject Leave Request'}
        icon={ShieldAlert}
        footer={
          <>
            <button
              type="button"
              onClick={() => setReviewModal(null)}
              className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-bold text-slate-600"
            >
              Cancel
            </button>
            <button
              type="button"
              disabled={submitting}
              onClick={handleConfirmReview}
              className={cn(
                'rounded-xl px-4 py-2 text-xs font-bold text-white disabled:opacity-60',
                reviewModal?.action === 'approve'
                  ? 'bg-emerald-700 hover:bg-emerald-800'
                  : 'bg-rose-600 hover:bg-rose-700',
              )}
            >
              {submitting
                ? 'Saving...'
                : reviewModal?.action === 'approve'
                  ? 'Confirm Principal Approval'
                  : 'Confirm Rejection'}
            </button>
          </>
        }
      >
        {reviewModal && (
          <div className="space-y-3 text-xs">
            <p className="text-slate-700">
              Applicant: <strong>{reviewModal.req.personName}</strong> ({reviewModal.req.leaveType},{' '}
              {reviewModal.req.fromDate} to {reviewModal.req.toDate})
            </p>
            {reviewModal.action === 'approve' && reviewModal.req.personId && (
              <p className="rounded-xl border border-emerald-200 bg-emerald-50 p-2.5 text-emerald-800">
                Approving will also mark <strong>Leave</strong> in attendance records for the requested dates.
              </p>
            )}
            <Field label="Principal Review Remarks (Optional)">
              <textarea
                rows={3}
                value={reviewRemarks}
                onChange={(e) => setReviewRemarks(e.target.value)}
                placeholder="Add approval note or reason for rejection..."
                className={inputClass}
              />
            </Field>
          </div>
        )}
      </Modal>
    </div>
  )
}
