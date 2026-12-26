import { useCallback, useEffect, useState } from 'react'
import { CheckCircle2, Clock, RefreshCw, ShieldAlert, XCircle } from 'lucide-react'
import {
  fetchAttendanceApprovals,
  fetchAttendanceWindowStatus,
  reviewAttendanceApproval,
} from '../data/attendanceStore'
import { cn } from '../lib/utils'

export function AttendanceApprovalsPanel({
  attType = 'student',
  date,
  branchId = 'all',
  canApprove = false,
  refreshTrigger = 0,
  onNotify,
  onApproved,
}) {
  const [windowInfo, setWindowInfo] = useState(null)
  const [requests, setRequests] = useState([])
  const [filterStatus, setFilterStatus] = useState('Pending')
  const [loading, setLoading] = useState(true)
  const [busyId, setBusyId] = useState('')

  const loadAll = useCallback(async () => {
    setLoading(true)
    try {
      const [winRes, appRes] = await Promise.all([
        fetchAttendanceWindowStatus({ date }).catch(() => null),
        fetchAttendanceApprovals({ status: filterStatus, branchId }).catch(() => null),
      ])
      if (winRes?.windows) {
        setWindowInfo(winRes.windows[attType] || winRes.windows.student || null)
      }
      if (Array.isArray(appRes?.requests)) {
        setRequests(appRes.requests)
      }
    } finally {
      setLoading(false)
    }
  }, [attType, date, branchId, filterStatus])

  useEffect(() => {
    loadAll()
  }, [loadAll, refreshTrigger])

  const handleReview = async (reqItem, action) => {
    setBusyId(reqItem.id)
    try {
      const res = await reviewAttendanceApproval(reqItem.id, { action })
      onNotify?.(res.message || (action === 'approve' ? 'Attendance approved by Principal.' : 'Request rejected.'))
      await loadAll()
      if (action === 'approve') onApproved?.()
    } catch (error) {
      onNotify?.(error.message || 'Could not process approval request.', 'error')
    } finally {
      setBusyId('')
    }
  }

  const isClosed = Boolean(windowInfo?.enabled && windowInfo?.requiresApproval)

  return (
    <div className="space-y-3">
      {windowInfo && (
        <div
          className={cn(
            'flex flex-col sm:flex-row sm:items-center justify-between gap-2 rounded-2xl border px-4 py-3 text-xs',
            isClosed
              ? 'border-amber-200 bg-amber-50/80 text-amber-900'
              : 'border-emerald-200 bg-emerald-50/70 text-emerald-900',
          )}
        >
          <div className="flex items-center gap-2.5">
            <span
              className={cn(
                'flex h-8 w-8 shrink-0 items-center justify-center rounded-xl text-white',
                isClosed ? 'bg-amber-600' : 'bg-emerald-600',
              )}
            >
              {isClosed ? <ShieldAlert className="h-4 w-4" /> : <Clock className="h-4 w-4" />}
            </span>
            <div>
              <p className="font-bold">
                {isClosed
                  ? `Entry Window Closed (${windowInfo.windowMinutes} min after ${windowInfo.startTime} = ${windowInfo.cutoffTime})`
                  : `Entry Window Open (${windowInfo.windowMinutes} min after ${windowInfo.startTime}, until ${windowInfo.cutoffTime})`}
              </p>
              <p className="text-[11px] opacity-85">
                {isClosed
                  ? (canApprove
                      ? 'Teachers submitting now are queued for Principal approval. You can also save directly as Admin/Principal.'
                      : 'Submissions made after the 10-minute window require Principal approval before finalizing.')
                  : 'Teachers and staff can submit attendance directly within the configured time window.'}
              </p>
            </div>
          </div>
          <span
            className={cn(
              'inline-flex items-center gap-1 self-start sm:self-auto rounded-full px-2.5 py-1 text-[10.5px] font-bold',
              isClosed ? 'bg-amber-200/80 text-amber-900' : 'bg-emerald-200/70 text-emerald-900',
            )}
          >
            {isClosed ? 'Principal Approval Active' : `Window: ${windowInfo.windowMinutes} min`}
          </span>
        </div>
      )}

      {(requests.length > 0 || filterStatus !== 'Pending' || canApprove) && (
        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <ShieldAlert className="h-4 w-4 text-amber-600" />
              <h3 className="text-xs font-bold text-slate-900">
                Principal Approval Queue ({requests.length})
              </h3>
            </div>
            <div className="flex items-center gap-1.5">
              {['Pending', 'Approved', 'Rejected', 'all'].map((st) => (
                <button
                  key={st}
                  type="button"
                  onClick={() => setFilterStatus(st)}
                  className={cn(
                    'rounded-lg px-2.5 py-1 text-[11px] font-semibold cursor-pointer',
                    filterStatus === st
                      ? 'bg-slate-900 text-white'
                      : 'bg-slate-100 text-slate-600 hover:bg-slate-200',
                  )}
                >
                  {st === 'all' ? 'All' : st}
                </button>
              ))}
              <button
                type="button"
                onClick={loadAll}
                className="rounded-lg border border-slate-200 p-1.5 text-slate-600 hover:bg-slate-50 cursor-pointer"
                title="Refresh approvals"
              >
                <RefreshCw className={cn('h-3.5 w-3.5', loading && 'animate-spin')} />
              </button>
            </div>
          </div>

          {requests.length === 0 ? (
            <p className="text-xs text-slate-500 py-2">
              No {filterStatus === 'all' ? '' : filterStatus.toLowerCase() + ' '}late-attendance approval requests.
            </p>
          ) : (
            <div className="divide-y divide-slate-100 rounded-xl border border-slate-200 overflow-hidden">
              {requests.map((reqItem) => (
                <div
                  key={reqItem.id}
                  className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 px-3.5 py-2.5 text-xs bg-white"
                >
                  <div className="space-y-0.5">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-bold text-slate-900 capitalize">
                        {reqItem.attType} ({reqItem.sourceKind.toUpperCase()})
                      </span>
                      <span className="font-mono text-[11px] text-slate-500">{reqItem.attDate}</span>
                      <span className="rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-semibold text-slate-700">
                        {reqItem.rowCount} entry/entries
                      </span>
                      <span
                        className={cn(
                          'rounded-full px-2 py-0.5 text-[10px] font-bold',
                          reqItem.status === 'Approved'
                            ? 'bg-emerald-100 text-emerald-800'
                            : reqItem.status === 'Rejected'
                              ? 'bg-rose-100 text-rose-700'
                              : 'bg-amber-100 text-amber-800',
                        )}
                      >
                        {reqItem.status}
                      </span>
                    </div>
                    <p className="text-[11px] text-slate-600">
                      Requested by <strong>{reqItem.requestedBy}</strong> &middot; {reqItem.requestReason}
                    </p>
                  </div>

                  {canApprove && reqItem.status === 'Pending' && (
                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        disabled={busyId === reqItem.id}
                        onClick={() => handleReview(reqItem, 'approve')}
                        className="inline-flex items-center gap-1 rounded-lg bg-emerald-700 px-2.5 py-1.5 text-[11px] font-bold text-white hover:bg-emerald-800 disabled:opacity-50 cursor-pointer"
                      >
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        Approve
                      </button>
                      <button
                        type="button"
                        disabled={busyId === reqItem.id}
                        onClick={() => handleReview(reqItem, 'reject')}
                        className="inline-flex items-center gap-1 rounded-lg border border-rose-200 bg-rose-50 px-2.5 py-1.5 text-[11px] font-bold text-rose-700 hover:bg-rose-100 disabled:opacity-50 cursor-pointer"
                      >
                        <XCircle className="h-3.5 w-3.5" />
                        Reject
                      </button>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  )
}
