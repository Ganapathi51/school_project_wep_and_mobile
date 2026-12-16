import { useCallback, useEffect, useMemo, useState } from 'react'
import { useOutletContext } from 'react-router-dom'
import {
  AlertTriangle,
  CheckCircle2,
  ClipboardCheck,
  Loader2,
  Plus,
  Search,
  ShieldAlert,
  Trash2,
  X,
  XCircle,
} from 'lucide-react'
import { StudentDetailsModal } from '../../components/StudentDetailsModal'
import { parseJsonResponse } from '../../lib/utils'

const SEVERITY_BADGES = {
  Low: 'border-amber-200 bg-amber-50 text-amber-800',
  Medium: 'border-orange-200 bg-orange-50 text-orange-800',
  High: 'border-rose-200 bg-rose-50 text-rose-800',
}

const STATUS_BADGES = {
  Pending: 'border-amber-200 bg-amber-50 text-amber-800',
  Approved: 'border-emerald-200 bg-emerald-50 text-emerald-800',
  Rejected: 'border-slate-200 bg-slate-100 text-slate-600',
}

const DEFAULT_SEVERITY_MARKS = {
  Low: 1,
  Medium: 2,
  High: 5,
}

export function AdminIncidents() {
  const outletCtx = useOutletContext() || {}
  const selectedBranch = outletCtx.selectedBranch || 'all'

  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [toast, setToast] = useState(null)

  const [incidents, setIncidents] = useState([])
  const [students, setStudents] = useState([])
  const [faExams, setFaExams] = useState([])
  const [categories, setCategories] = useState(['Behaviour', 'Discipline', 'Attendance / Tardiness', 'Academic Integrity', 'Property / Safety', 'Uniform / Conduct', 'Other'])
  const [summary, setSummary] = useState({ total: 0, pending: 0, approved: 0, rejected: 0, totalFaMarksReduced: 0 })
  const [permissions, setPermissions] = useState({ canCreate: false, canApprove: false })
  const [severityDefaults, setSeverityDefaults] = useState(DEFAULT_SEVERITY_MARKS)

  const [searchQuery, setSearchQuery] = useState('')
  const [statusFilter, setStatusFilter] = useState('All')
  const [severityFilter, setSeverityFilter] = useState('All')

  const [createOpen, setCreateOpen] = useState(false)
  const [saving, setSaving] = useState(false)
  const [form, setForm] = useState({
    studentId: '',
    title: '',
    category: 'Behaviour',
    severity: 'Low',
    incidentDate: new Date().toISOString().slice(0, 10),
    faDeductionMarks: '1',
    targetExamId: '',
    targetSubject: '',
    description: '',
    actionTaken: '',
  })

  const [reviewModal, setReviewModal] = useState(null)
  const [reviewForm, setReviewForm] = useState({
    action: 'approve',
    faDeductionMarks: '1',
    targetExamId: '',
    targetSubject: '',
    reviewRemarks: '',
  })
  const [reviewing, setReviewing] = useState(false)
  const [viewingStudentId, setViewingStudentId] = useState(null)

  const showToast = (message, tone = 'success') => {
    setToast({ message, tone })
    setTimeout(() => setToast(null), 3500)
  }

  const loadBootstrap = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      const res = await fetch(`/api/incidents/bootstrap?branch=${encodeURIComponent(selectedBranch)}`, {
        credentials: 'same-origin',
      })
      const data = await parseJsonResponse(res, 'Could not load incident and behaviour reports.')
      setIncidents(Array.isArray(data.incidents) ? data.incidents : [])
      setStudents(Array.isArray(data.students) ? data.students : [])
      setFaExams(Array.isArray(data.faExams) ? data.faExams : [])
      if (Array.isArray(data.categories) && data.categories.length) setCategories(data.categories)
      if (data.severityDefaults) setSeverityDefaults(data.severityDefaults)
      if (data.summary) setSummary(data.summary)
      if (data.permissions) setPermissions(data.permissions)
    } catch (err) {
      setError(err?.message || 'Unable to load incident reports.')
    } finally {
      setLoading(false)
    }
  }, [selectedBranch])

  useEffect(() => {
    loadBootstrap()
  }, [loadBootstrap])

  const selectedExamObj = useMemo(
    () => faExams.find((ex) => String(ex.id) === String(form.targetExamId)) || null,
    [faExams, form.targetExamId],
  )

  const reviewExamObj = useMemo(
    () => faExams.find((ex) => String(ex.id) === String(reviewForm.targetExamId)) || null,
    [faExams, reviewForm.targetExamId],
  )

  const filteredIncidents = useMemo(() => {
    const q = searchQuery.trim().toLowerCase()
    return incidents.filter((inc) => {
      if (statusFilter !== 'All' && inc.status !== statusFilter) return false
      if (severityFilter !== 'All' && inc.severity !== severityFilter) return false
      if (!q) return true
      return (
        String(inc.studentName || '').toLowerCase().includes(q) ||
        String(inc.admissionNo || '').toLowerCase().includes(q) ||
        String(inc.title || '').toLowerCase().includes(q) ||
        String(inc.category || '').toLowerCase().includes(q) ||
        String(inc.reportedByName || '').toLowerCase().includes(q)
      )
    })
  }, [incidents, searchQuery, statusFilter, severityFilter])

  const handleSeverityChange = (nextSeverity) => {
    const def = severityDefaults[nextSeverity] ?? DEFAULT_SEVERITY_MARKS[nextSeverity] ?? 1
    setForm((prev) => ({
      ...prev,
      severity: nextSeverity,
      faDeductionMarks: String(def),
    }))
  }

  const handleCreateSubmit = async (e) => {
    e.preventDefault()
    if (!form.studentId || !form.title.trim()) {
      showToast('Please select a student and enter an incident title.', 'error')
      return
    }
    setSaving(true)
    try {
      const res = await fetch('/api/incidents', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'same-origin',
        body: JSON.stringify({
          studentId: form.studentId,
          title: form.title.trim(),
          category: form.category,
          severity: form.severity,
          incidentDate: form.incidentDate,
          faDeductionMarks: Number(form.faDeductionMarks || 0),
          targetExamId: form.targetExamId,
          targetSubject: form.targetSubject,
          description: form.description.trim(),
          actionTaken: form.actionTaken.trim(),
        }),
      })
      await parseJsonResponse(res, 'Could not submit incident report.')
      setCreateOpen(false)
      setForm({
        studentId: '',
        title: '',
        category: categories[0] || 'Behaviour',
        severity: 'Low',
        incidentDate: new Date().toISOString().slice(0, 10),
        faDeductionMarks: String(severityDefaults.Low ?? 1),
        targetExamId: '',
        targetSubject: '',
        description: '',
        actionTaken: '',
      })
      showToast('Incident report submitted as Pending for Admin approval.')
      await loadBootstrap()
    } catch (err) {
      showToast(err?.message || 'Failed to submit incident report.', 'error')
    } finally {
      setSaving(false)
    }
  }

  const openReviewModal = (incident, defaultAction = 'approve') => {
    setReviewModal(incident)
    setReviewForm({
      action: defaultAction,
      faDeductionMarks: String(incident.faDeductionMarks ?? severityDefaults[incident.severity] ?? 1),
      targetExamId: incident.targetExamId || '',
      targetSubject: incident.targetSubject || '',
      reviewRemarks: '',
    })
  }

  const handleReviewSubmit = async (e) => {
    e.preventDefault()
    if (!reviewModal) return
    setReviewing(true)
    try {
      const res = await fetch(`/api/incidents/${encodeURIComponent(reviewModal.id)}/review`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'same-origin',
        body: JSON.stringify({
          action: reviewForm.action,
          faDeductionMarks: reviewForm.action === 'approve' ? Number(reviewForm.faDeductionMarks || 0) : undefined,
          targetExamId: reviewForm.targetExamId,
          targetSubject: reviewForm.targetSubject,
          reviewRemarks: reviewForm.reviewRemarks.trim(),
        }),
      })
      const result = await parseJsonResponse(res, 'Could not review incident report.')
      setReviewModal(null)
      if (reviewForm.action === 'approve' && result.markUpdate) {
        showToast(
          `Approved! Formative Assessment (FA) marks reduced ${result.markUpdate.marksBefore} → ${result.markUpdate.marksAfter} (-${result.markUpdate.appliedReduction}) in ${result.markUpdate.targetExamName}.`,
        )
      } else {
        showToast('Incident report rejected with zero FA mark reduction.')
      }
      await loadBootstrap()
    } catch (err) {
      showToast(err?.message || 'Review failed.', 'error')
    } finally {
      setReviewing(false)
    }
  }

  const handleDelete = async (inc) => {
    if (!window.confirm(`Delete incident report "${inc.title}"?`)) return
    try {
      const res = await fetch(`/api/incidents/${encodeURIComponent(inc.id)}`, {
        method: 'DELETE',
        credentials: 'same-origin',
      })
      if (!res.ok) {
        await parseJsonResponse(res, 'Failed to delete incident report.')
      }
      showToast('Incident report deleted.')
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
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-amber-50 text-amber-700 border border-amber-200">
            <ShieldAlert className="h-6 w-6" />
          </div>
          <div>
            <h1 className="font-display text-xl font-bold text-slate-900">
              Incident &amp; Behaviour Management
            </h1>
            <p className="text-xs text-slate-500">
              Staff can submit student incident/behaviour reports. Formative Assessment (FA) marks are reduced automatically upon Admin approval (Low -1, Medium -2, High -5, min 0).
            </p>
          </div>
        </div>
        {permissions.canCreate && (
          <button
            type="button"
            onClick={() => setCreateOpen(true)}
            className="inline-flex items-center gap-2 rounded-xl bg-forest px-4 py-2.5 text-xs font-bold text-cream shadow-xs hover:bg-forest/90 cursor-pointer"
          >
            <Plus className="h-4 w-4" />
            Report Incident / Behaviour
          </button>
        )}
      </div>

      {/* Summary KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
          <p className="text-[10.5px] font-bold uppercase tracking-wider text-slate-400">Total Reports</p>
          <p className="mt-1 text-2xl font-black text-slate-900">{summary.total}</p>
        </div>
        <div className="rounded-2xl border border-amber-200 bg-amber-50/50 p-4 shadow-xs">
          <p className="text-[10.5px] font-bold uppercase tracking-wider text-amber-700">Pending Admin Approval</p>
          <p className="mt-1 text-2xl font-black text-amber-900">{summary.pending}</p>
        </div>
        <div className="rounded-2xl border border-emerald-200 bg-emerald-50/50 p-4 shadow-xs">
          <p className="text-[10.5px] font-bold uppercase tracking-wider text-emerald-700">Approved Reports</p>
          <p className="mt-1 text-2xl font-black text-emerald-900">{summary.approved}</p>
        </div>
        <div className="rounded-2xl border border-rose-200 bg-rose-50/50 p-4 shadow-xs">
          <p className="text-[10.5px] font-bold uppercase tracking-wider text-rose-700">FA Marks Reduced</p>
          <p className="mt-1 text-2xl font-black text-rose-900">-{summary.totalFaMarksReduced}</p>
        </div>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap items-center gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
        <div className="relative flex-1 min-w-[220px]">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search student, admission no, incident title, or staff..."
            className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2 pl-9 pr-3 text-xs text-slate-800 focus:border-forest focus:bg-white focus:outline-none"
          />
        </div>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-700"
        >
          <option value="All">All Statuses</option>
          <option value="Pending">Pending</option>
          <option value="Approved">Approved</option>
          <option value="Rejected">Rejected</option>
        </select>
        <select
          value={severityFilter}
          onChange={(e) => setSeverityFilter(e.target.value)}
          className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-700"
        >
          <option value="All">All Severities</option>
          <option value="Low">Low (Default -1 FA)</option>
          <option value="Medium">Medium (Default -2 FA)</option>
          <option value="High">High (Default -5 FA)</option>
        </select>
      </div>

      {/* Table */}
      <div className="rounded-2xl border border-slate-200 bg-white shadow-xs overflow-hidden">
        {loading ? (
          <div className="flex items-center justify-center gap-2 py-16 text-xs font-semibold text-slate-500">
            <Loader2 className="h-5 w-5 animate-spin text-emerald-700" />
            <span>Loading incident &amp; behaviour records...</span>
          </div>
        ) : error ? (
          <div className="p-8 text-center text-xs font-semibold text-rose-600">{error}</div>
        ) : filteredIncidents.length === 0 ? (
          <div className="p-12 text-center space-y-2">
            <ShieldAlert className="mx-auto h-8 w-8 text-slate-300" />
            <p className="text-sm font-bold text-slate-700">No incident or behaviour reports found</p>
            <p className="text-xs text-slate-400">
              {permissions.canCreate
                ? 'Use "Report Incident / Behaviour" to submit a new student report.'
                : 'No incident reports match the current filters.'}
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-slate-100 bg-slate-50 text-[10.5px] font-bold uppercase tracking-wider text-slate-500">
                <tr>
                  <th className="py-3 px-4">Student</th>
                  <th className="py-3 px-4">Incident &amp; Category</th>
                  <th className="py-3 px-4">Severity</th>
                  <th className="py-3 px-4">FA Marks Impact</th>
                  <th className="py-3 px-4">Reported By</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredIncidents.map((inc) => (
                  <tr key={inc.id} className="hover:bg-slate-50/70">
                    <td className="py-3 px-4">
                      <button
                        type="button"
                        onClick={() => setViewingStudentId(inc.studentId)}
                        className="font-bold text-slate-900 hover:text-emerald-700 hover:underline text-left cursor-pointer"
                      >
                        {inc.studentName}
                      </button>
                      <p className="text-[10.5px] text-slate-400 font-mono">
                        {inc.admissionNo} {inc.className ? `• ${inc.className} ${inc.section || ''}` : ''}
                      </p>
                    </td>
                    <td className="py-3 px-4 max-w-[260px]">
                      <p className="font-bold text-slate-900">{inc.title}</p>
                      <p className="text-[10.5px] text-slate-500">
                        {inc.category} • {inc.incidentDate}
                      </p>
                      {inc.description && (
                        <p className="mt-0.5 text-[11px] text-slate-500 line-clamp-2">{inc.description}</p>
                      )}
                    </td>
                    <td className="py-3 px-4">
                      <span className={`inline-block rounded-full border px-2.5 py-0.5 text-[10px] font-bold ${SEVERITY_BADGES[inc.severity] || SEVERITY_BADGES.Low}`}>
                        {inc.severity}
                      </span>
                    </td>
                    <td className="py-3 px-4">
                      {inc.status === 'Approved' ? (
                        <div>
                          <span className="font-mono font-bold text-rose-700">
                            -{inc.appliedReduction} FA
                          </span>
                          {inc.marksBefore != null && inc.marksAfter != null && (
                            <p className="text-[10.5px] font-mono text-slate-500">
                              {inc.marksBefore} &rarr; {inc.marksAfter} ({inc.targetExamName})
                            </p>
                          )}
                        </div>
                      ) : inc.status === 'Rejected' ? (
                        <span className="text-slate-400">0 (Rejected)</span>
                      ) : (
                        <span className="font-mono font-semibold text-amber-800">
                          Planned -{inc.faDeductionMarks} FA
                        </span>
                      )}
                    </td>
                    <td className="py-3 px-4">
                      <p className="font-semibold text-slate-800">{inc.reportedByName}</p>
                      <p className="text-[10px] uppercase text-slate-400">{inc.reportedByRole}</p>
                    </td>
                    <td className="py-3 px-4">
                      <span className={`inline-block rounded-full border px-2.5 py-0.5 text-[10px] font-bold ${STATUS_BADGES[inc.status] || STATUS_BADGES.Pending}`}>
                        {inc.status}
                      </span>
                      {inc.reviewedByName && (
                        <p className="mt-0.5 text-[10px] text-slate-400">By {inc.reviewedByName}</p>
                      )}
                    </td>
                    <td className="py-3 px-4 text-right">
                      <div className="inline-flex items-center gap-1.5">
                        {permissions.canApprove && inc.status === 'Pending' && (
                          <>
                            <button
                              type="button"
                              onClick={() => openReviewModal(inc, 'approve')}
                              className="inline-flex items-center gap-1 rounded-lg border border-emerald-200 bg-emerald-50 px-2.5 py-1 text-[10.5px] font-bold text-emerald-800 hover:bg-emerald-100 cursor-pointer"
                            >
                              <ClipboardCheck className="h-3.5 w-3.5" /> Approve
                            </button>
                            <button
                              type="button"
                              onClick={() => openReviewModal(inc, 'reject')}
                              className="inline-flex items-center gap-1 rounded-lg border border-rose-200 bg-rose-50 px-2.5 py-1 text-[10.5px] font-bold text-rose-700 hover:bg-rose-100 cursor-pointer"
                            >
                              <XCircle className="h-3.5 w-3.5" /> Reject
                            </button>
                          </>
                        )}
                        {inc.status !== 'Approved' && (permissions.canApprove || inc.status === 'Pending') && (
                          <button
                            type="button"
                            onClick={() => handleDelete(inc)}
                            title="Delete Pending Report"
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
        )}
      </div>

      {/* CREATE INCIDENT MODAL */}
      {createOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4 animate-fade-overlay">
          <form
            onSubmit={handleCreateSubmit}
            className="w-full max-w-xl max-h-[90vh] flex flex-col rounded-3xl border border-slate-200 bg-white shadow-2xl overflow-hidden animate-modal-pop"
          >
            <div className="flex items-center justify-between border-b border-slate-100 px-6 py-4">
              <div>
                <h2 className="font-display text-lg font-bold text-slate-900">Report Incident / Behaviour</h2>
                <p className="text-xs text-slate-500">Requires Admin approval before FA marks are reduced.</p>
              </div>
              <button
                type="button"
                onClick={() => setCreateOpen(false)}
                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-6 space-y-4 text-xs">
              <div>
                <label className="block font-bold text-slate-700 mb-1">Student *</label>
                <select
                  required
                  value={form.studentId}
                  onChange={(e) => setForm((p) => ({ ...p, studentId: e.target.value }))}
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-xs text-slate-900"
                >
                  <option value="">Select student...</option>
                  {students.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name} ({s.admissionNo || s.id}) — {s.class} {s.section}
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Incident Title *</label>
                  <input
                    required
                    type="text"
                    value={form.title}
                    onChange={(e) => setForm((p) => ({ ...p, title: e.target.value }))}
                    placeholder="e.g., Disrupted class during lecture"
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-900"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Date *</label>
                  <input
                    required
                    type="date"
                    value={form.incidentDate}
                    onChange={(e) => setForm((p) => ({ ...p, incidentDate: e.target.value }))}
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-900"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Category</label>
                  <select
                    value={form.category}
                    onChange={(e) => setForm((p) => ({ ...p, category: e.target.value }))}
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-900"
                  >
                    {categories.map((cat) => (
                      <option key={cat} value={cat}>{cat}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Severity Tier</label>
                  <select
                    value={form.severity}
                    onChange={(e) => handleSeverityChange(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-900"
                  >
                    <option value="Low">Low (-{severityDefaults.Low ?? 1} FA)</option>
                    <option value="Medium">Medium (-{severityDefaults.Medium ?? 2} FA)</option>
                    <option value="High">High (-{severityDefaults.High ?? 5} FA)</option>
                  </select>
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">FA Marks Deduction</label>
                  <input
                    type="number"
                    min="0"
                    max="100"
                    step="0.5"
                    required
                    value={form.faDeductionMarks}
                    onChange={(e) => setForm((p) => ({ ...p, faDeductionMarks: e.target.value }))}
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 font-mono text-xs text-slate-900"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Target FA Exam (Optional)</label>
                  <select
                    value={form.targetExamId}
                    onChange={(e) => setForm((p) => ({ ...p, targetExamId: e.target.value, targetSubject: '' }))}
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-900"
                  >
                    <option value="">Auto-select Formative Assessment (FA)</option>
                    {faExams.map((ex) => (
                      <option key={ex.id} value={ex.id}>
                        {ex.examName} {ex.isFaExam ? '(FA)' : ''}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Subject (Optional)</label>
                  <select
                    value={form.targetSubject}
                    onChange={(e) => setForm((p) => ({ ...p, targetSubject: e.target.value }))}
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-900"
                  >
                    <option value="">Auto-select Subject</option>
                    {(selectedExamObj?.subjects || []).map((sub, i) => (
                      <option key={i} value={sub.subject}>{sub.subject}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">Description / Observation</label>
                <textarea
                  rows={3}
                  value={form.description}
                  onChange={(e) => setForm((p) => ({ ...p, description: e.target.value }))}
                  placeholder="Describe the incident or behaviour observation..."
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-900"
                />
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">Immediate Action Taken</label>
                <input
                  type="text"
                  value={form.actionTaken}
                  onChange={(e) => setForm((p) => ({ ...p, actionTaken: e.target.value }))}
                  placeholder="e.g., Verbal warning issued"
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-900"
                />
              </div>
            </div>

            <div className="flex items-center justify-end gap-2.5 border-t border-slate-100 bg-slate-50/70 px-6 py-3.5">
              <button
                type="button"
                onClick={() => setCreateOpen(false)}
                className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving}
                className="inline-flex items-center gap-1.5 rounded-xl bg-forest px-5 py-2 text-xs font-bold text-cream hover:bg-forest/90 disabled:opacity-60 cursor-pointer"
              >
                {saving && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                Submit Report (Pending)
              </button>
            </div>
          </form>
        </div>
      )}

      {/* ADMIN REVIEW / APPROVE / REJECT MODAL */}
      {reviewModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4 animate-fade-overlay">
          <form
            onSubmit={handleReviewSubmit}
            className="w-full max-w-lg rounded-3xl border border-slate-200 bg-white shadow-2xl overflow-hidden animate-modal-pop"
          >
            <div className="flex items-center justify-between border-b border-slate-100 px-6 py-4">
              <div>
                <h2 className="font-display text-lg font-bold text-slate-900">
                  {reviewForm.action === 'approve' ? 'Approve & Deduct FA Marks' : 'Reject Incident Report'}
                </h2>
                <p className="text-xs text-slate-500">
                  {reviewModal.studentName} ({reviewModal.admissionNo}) • {reviewModal.title}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setReviewModal(null)}
                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="p-6 space-y-4 text-xs">
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setReviewForm((p) => ({ ...p, action: 'approve' }))}
                  className={`flex-1 rounded-xl border py-2 font-bold cursor-pointer ${
                    reviewForm.action === 'approve'
                      ? 'border-emerald-600 bg-emerald-50 text-emerald-800'
                      : 'border-slate-200 bg-white text-slate-600'
                  }`}
                >
                  Approve &amp; Reduce FA
                </button>
                <button
                  type="button"
                  onClick={() => setReviewForm((p) => ({ ...p, action: 'reject' }))}
                  className={`flex-1 rounded-xl border py-2 font-bold cursor-pointer ${
                    reviewForm.action === 'reject'
                      ? 'border-rose-600 bg-rose-50 text-rose-800'
                      : 'border-slate-200 bg-white text-slate-600'
                  }`}
                >
                  Reject (No Deduction)
                </button>
              </div>

              {reviewForm.action === 'approve' && (
                <>
                  <div className="rounded-xl border border-amber-200 bg-amber-50/70 p-3 text-[11.5px] text-amber-900">
                    Approving deducts the configured Formative Assessment (FA) marks from the student&apos;s FA exam marks (clamped at minimum 0).
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block font-bold text-slate-700 mb-1">FA Marks to Deduct</label>
                      <input
                        type="number"
                        min="0"
                        max="100"
                        step="0.5"
                        required
                        value={reviewForm.faDeductionMarks}
                        onChange={(e) => setReviewForm((p) => ({ ...p, faDeductionMarks: e.target.value }))}
                        className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 font-mono text-xs text-slate-900"
                      />
                    </div>
                    <div>
                      <label className="block font-bold text-slate-700 mb-1">Target FA Exam</label>
                      <select
                        value={reviewForm.targetExamId}
                        onChange={(e) => setReviewForm((p) => ({ ...p, targetExamId: e.target.value, targetSubject: '' }))}
                        className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-900"
                      >
                        <option value="">Auto-select FA Exam</option>
                        {faExams.map((ex) => (
                          <option key={ex.id} value={ex.id}>
                            {ex.examName} {ex.isFaExam ? '(FA)' : ''}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>
                  {reviewExamObj && reviewExamObj.subjects?.length > 0 && (
                    <div>
                      <label className="block font-bold text-slate-700 mb-1">Target Subject</label>
                      <select
                        value={reviewForm.targetSubject}
                        onChange={(e) => setReviewForm((p) => ({ ...p, targetSubject: e.target.value }))}
                        className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-900"
                      >
                        <option value="">Auto-select Subject</option>
                        {reviewExamObj.subjects.map((s, i) => (
                          <option key={i} value={s.subject}>{s.subject}</option>
                        ))}
                      </select>
                    </div>
                  )}
                </>
              )}

              <div>
                <label className="block font-bold text-slate-700 mb-1">Admin Review Remarks</label>
                <textarea
                  rows={2}
                  value={reviewForm.reviewRemarks}
                  onChange={(e) => setReviewForm((p) => ({ ...p, reviewRemarks: e.target.value }))}
                  placeholder="Optional remarks for record and parent notification..."
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-900"
                />
              </div>
            </div>

            <div className="flex items-center justify-end gap-2.5 border-t border-slate-100 bg-slate-50/70 px-6 py-3.5">
              <button
                type="button"
                onClick={() => setReviewModal(null)}
                className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-600 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={reviewing}
                className={`inline-flex items-center gap-1.5 rounded-xl px-5 py-2 text-xs font-bold text-white cursor-pointer ${
                  reviewForm.action === 'approve'
                    ? 'bg-emerald-700 hover:bg-emerald-800'
                    : 'bg-rose-600 hover:bg-rose-700'
                }`}
              >
                {reviewing && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                {reviewForm.action === 'approve' ? 'Confirm Approval & Deduct FA' : 'Confirm Reject'}
              </button>
            </div>
          </form>
        </div>
      )}

      {viewingStudentId && (
        <StudentDetailsModal
          studentId={viewingStudentId}
          onClose={() => setViewingStudentId(null)}
        />
      )}
    </div>
  )
}

export default AdminIncidents
