import { useEffect, useRef, useState } from 'react'
import { Link, useOutletContext } from 'react-router-dom'
import {
  AlertCircle,
  ArrowLeft,
  CheckCircle2,
  Loader2,
  Power,
  Search,
  ShieldAlert,
  UserCheck,
  UserX,
  X,
} from 'lucide-react'
import { parseJsonResponse } from '../../lib/utils'
import { invalidateAcademicStore } from './academic/academicStore'

export function AdminStudentDeactivate() {
  const outletCtx = useOutletContext() || {}
  const selectedBranch = outletCtx.selectedBranch || 'all'

  const [students, setStudents] = useState([])
  const [searchTerm, setSearchTerm] = useState('')
  const [statusFilter, setStatusFilter] = useState('All')
  const [selectedIds, setSelectedIds] = useState([])
  const [showConfirm, setShowConfirm] = useState(false)
  const [confirmMode, setConfirmMode] = useState('Deactivated')
  const [processing, setProcessing] = useState(false)
  const [feedback, setFeedback] = useState(null)
  const [loading, setLoading] = useState(true)

  const selectAllRef = useRef(null)

  useEffect(() => {
    let active = true
    setLoading(true)
    fetch(`/api/students?branch=${encodeURIComponent(selectedBranch)}`, { credentials: 'same-origin' })
      .then(async (response) => {
        const data = await parseJsonResponse(response, 'Could not load students from server.')
        if (!response.ok) throw new Error(data.message || 'Could not load students.')
        return data
      })
      .then(({ students: records = [] }) => {
        if (!active) return
        const normalized = records
          .filter((r) => !r.trashed)
          .map((r) => ({
            ...r,
            admissionNo: r.admissionNo || r.registerNo || r.id,
            name: r.name || 'Unnamed student',
            class: r.class || r.classApplied || '—',
            section: r.section || '—',
            parentName: r.parentName || r.guardianName || '—',
            contact: r.contact || r.phone || '—',
            branchCode: r.branchCode || r.branchName || '—',
            avatarColor: r.avatarColor || 'bg-emerald-100 text-emerald-800',
            accountStatus: r.accountStatus || (r.status === 'Deactivated' ? 'Deactivated' : 'Active'),
          }))
        setStudents(normalized)
        setSelectedIds([])
      })
      .catch((error) => {
        if (active) setFeedback({ type: 'error', message: error.message })
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => { active = false }
  }, [selectedBranch])

  useEffect(() => {
    if (!feedback) return
    const timer = setTimeout(() => setFeedback(null), 4500)
    return () => clearTimeout(timer)
  }, [feedback])

  const filteredStudents = students.filter((student) => {
    const query = searchTerm.trim().toLowerCase()
    const matchesSearch =
      !query ||
      student.name.toLowerCase().includes(query) ||
      student.admissionNo.toLowerCase().includes(query)
    const matchesStatus = statusFilter === 'All' || student.accountStatus === statusFilter
    return matchesSearch && matchesStatus
  })

  const selectableStudents = filteredStudents
  const selectedStudents = students.filter((s) => selectedIds.includes(s.id))
  const selectedCount = selectedStudents.length
  const allSelected =
    selectableStudents.length > 0 && selectableStudents.every((s) => selectedIds.includes(s.id))
  const someSelected = selectableStudents.some((s) => selectedIds.includes(s.id))

  useEffect(() => {
    if (selectAllRef.current) {
      selectAllRef.current.indeterminate = someSelected && !allSelected
    }
  }, [someSelected, allSelected])

  const toggleSelectAll = () => {
    if (allSelected) {
      setSelectedIds((prev) =>
        prev.filter((id) => !selectableStudents.some((student) => student.id === id)),
      )
    } else {
      setSelectedIds((prev) => [
        ...new Set([...prev, ...selectableStudents.map((student) => student.id)]),
      ])
    }
  }

  const toggleOne = (student) => {
    setSelectedIds((prev) =>
      prev.includes(student.id) ? prev.filter((id) => id !== student.id) : [...prev, student.id],
    )
  }

  const applyAccountStatus = async (targetStudents, nextStatus) => {
    setProcessing(true)
    try {
      const updatedMap = new Map()
      for (const student of targetStudents) {
        const payload = {
          ...student,
          accountStatus: nextStatus,
          status: nextStatus === 'Deactivated' ? 'Deactivated' : 'Active',
        }
        const response = await fetch(`/api/students/${encodeURIComponent(student.id)}`, {
          method: 'PUT',
          credentials: 'same-origin',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload),
        })
        const result = await parseJsonResponse(response, 'Could not update student status.')
        if (!response.ok) throw new Error(result.message || 'Could not update student status.')
        updatedMap.set(student.id, result.student)
      }
      setStudents((prev) => prev.map((s) => updatedMap.get(s.id) || s))
      invalidateAcademicStore()
      setSelectedIds([])
      setShowConfirm(false)
      const count = targetStudents.length
      setFeedback({
        type: 'success',
        message: `${count} student account${count > 1 ? 's' : ''} ${
          nextStatus === 'Deactivated' ? 'deactivated' : 'reactivated'
        } successfully.`,
      })
    } catch (error) {
      setFeedback({ type: 'error', message: error.message || 'Failed to update student status.' })
    } finally {
      setProcessing(false)
    }
  }

  const openConfirm = (mode = 'Deactivated') => {
    if (selectedCount === 0) {
      setFeedback({ type: 'error', message: 'Select at least one student account first.' })
      return
    }
    setConfirmMode(mode)
    setShowConfirm(true)
  }

  const confirmDeactivation = () => {
    if (selectedCount === 0) {
      setShowConfirm(false)
      setFeedback({ type: 'error', message: 'No student accounts were selected.' })
      return
    }
    applyAccountStatus(selectedStudents, confirmMode)
  }

  const resetFilters = () => {
    setSearchTerm('')
    setStatusFilter('All')
  }

  return (
    <div className="space-y-6 max-w-7xl mx-auto">
      {/* Page Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <Link
            to="/admin/students"
            className="mb-2 inline-flex items-center gap-1.5 text-[11px] font-semibold text-emerald-700 hover:text-emerald-900"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Back to Student Directory
          </Link>
          <h1 className="font-display text-2xl font-bold text-slate-900 sm:text-3xl">
            Deactivate Student
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            Suspend student login access without deleting their academic records.
          </p>
        </div>

        <div className="flex items-center gap-2.5 self-start sm:self-auto">
          <span className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-[11px] font-bold text-slate-600 shadow-2xs">
            Selected: <span className="text-emerald-700">{selectedCount}</span>
          </span>
          <button
            type="button"
            onClick={() => openConfirm('Active')}
            disabled={selectedCount === 0}
            className="inline-flex items-center gap-2 rounded-xl border border-emerald-300 bg-emerald-50 px-3.5 py-2 text-xs font-bold text-emerald-800 shadow-xs transition-colors hover:bg-emerald-100 disabled:cursor-not-allowed disabled:opacity-40 cursor-pointer"
          >
            <UserCheck className="h-4 w-4" />
            Activate Selected
          </button>
          <button
            type="button"
            onClick={() => openConfirm('Deactivated')}
            disabled={selectedCount === 0}
            className="inline-flex items-center gap-2 rounded-xl bg-forest px-4 py-2 text-xs font-bold text-cream shadow-xs transition-colors hover:bg-forest/90 disabled:cursor-not-allowed disabled:opacity-40 cursor-pointer"
          >
            <UserX className="h-4 w-4 text-gold" />
            Deactivate Selected
            {selectedCount > 0 && (
              <span className="rounded-full bg-gold px-1.5 py-0.2 text-[9.5px] font-black text-emerald-950">
                {selectedCount}
              </span>
            )}
          </button>
        </div>
      </div>

      {/* Feedback Banner */}
      {feedback && (
        <div
          className={`flex items-start gap-2.5 rounded-2xl border p-3.5 text-xs animate-modal-pop ${
            feedback.type === 'success'
              ? 'border-success/30 bg-success-bg text-success-dark'
              : 'border-rose-200 bg-rose-50 text-rose-700'
          }`}
        >
          {feedback.type === 'success' ? (
            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
          ) : (
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          )}
          <p className="flex-1 font-semibold">{feedback.message}</p>
          <button
            type="button"
            onClick={() => setFeedback(null)}
            className="rounded-md p-0.5 opacity-70 transition-opacity hover:opacity-100"
            title="Dismiss"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      )}

      {/* Info Card */}
      <div className="flex items-start gap-3 rounded-2xl border border-amber-200 bg-amber-50/70 p-4">
        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-amber-100 text-amber-700 border border-amber-200">
          <ShieldAlert className="h-4 w-4" />
        </div>
        <div>
          <p className="text-xs font-bold text-amber-900">What happens when you deactivate an account?</p>
          <p className="mt-0.5 text-[11px] leading-relaxed text-amber-800/90">
            The student will no longer be able to sign in to the parent or student portal. Attendance,
            fees, marks and other academic history remain unchanged and can be reactivated later.
          </p>
        </div>
      </div>

      {/* Search & Filter */}
      <div className="rounded-2xl border border-slate-200/90 bg-white p-4 shadow-xs">
        <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
          <div className="relative flex-1 md:max-w-md">
            <Search className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              placeholder="Search by student name or admission number..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full rounded-xl border border-slate-200 bg-slate-50/70 py-2 pl-10 pr-4 text-xs text-slate-900 placeholder:text-slate-400 focus:border-emerald-600 focus:bg-white focus:outline-none"
            />
          </div>

          <div className="flex items-center gap-2">
            <span className="text-[11px] font-semibold text-slate-600">Account Status:</span>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-medium text-slate-800 focus:border-emerald-600 focus:bg-white focus:outline-none"
            >
              <option value="All" className="bg-white text-slate-800">All Accounts</option>
              <option value="Active" className="bg-white text-slate-800">Active</option>
              <option value="Deactivated" className="bg-white text-slate-800">Deactivated</option>
            </select>
            <button
              type="button"
              onClick={resetFilters}
              disabled={!searchTerm && statusFilter === 'All'}
              className="rounded-xl border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-600 transition-colors hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
            >
              Reset
            </button>
          </div>
        </div>
      </div>

      {/* Student List */}
      <div className="rounded-2xl border border-slate-200/90 bg-white shadow-xs overflow-hidden">
        <div className="flex items-center justify-between border-b border-slate-100 px-4 py-3">
          <h2 className="text-xs font-bold text-slate-800">
            Student Accounts
            <span className="ml-2 rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-bold text-emerald-800 border border-emerald-200">
              {filteredStudents.length}
            </span>
          </h2>
          <span className="text-[10px] font-medium text-slate-400">
            {selectedCount > 0 ? `${selectedCount} selected` : 'No selection'}
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[860px] text-left text-xs">
            <thead className="border-b border-slate-200 bg-slate-50 text-[10px] font-bold uppercase tracking-wider text-slate-500">
              <tr>
                <th className="w-10 py-3 pl-4 pr-2">
                  <input
                    ref={selectAllRef}
                    type="checkbox"
                    checked={allSelected}
                    onChange={toggleSelectAll}
                    disabled={selectableStudents.length === 0}
                    aria-label="Select all students"
                    className="h-4 w-4 cursor-pointer rounded border-slate-300 text-emerald-700 accent-emerald-700 disabled:cursor-not-allowed disabled:opacity-40"
                  />
                </th>
                <th className="py-3 px-4">Admission No</th>
                <th className="py-3 px-4">Student Name</th>
                <th className="py-3 px-4">Class</th>
                <th className="py-3 px-4">Section</th>
                <th className="py-3 px-4">Parent Name</th>
                <th className="py-3 px-4">Account Status</th>
                <th className="py-3 px-4 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-slate-700">
              {loading ? (
                Array.from({ length: 6 }).map((_, index) => (
                  <tr key={index} className="animate-pulse">
                    <td className="py-3.5 pl-4 pr-2">
                      <div className="h-4 w-4 rounded bg-slate-200" />
                    </td>
                    <td className="py-3.5 px-4"><div className="h-3 w-24 rounded bg-slate-200" /></td>
                    <td className="py-3.5 px-4">
                      <div className="flex items-center gap-2.5">
                        <div className="h-8 w-8 rounded-full bg-slate-200" />
                        <div className="h-3 w-32 rounded bg-slate-200" />
                      </div>
                    </td>
                    <td className="py-3.5 px-4"><div className="h-3 w-20 rounded bg-slate-200" /></td>
                    <td className="py-3.5 px-4"><div className="h-5 w-6 rounded bg-slate-200" /></td>
                    <td className="py-3.5 px-4"><div className="h-3 w-28 rounded bg-slate-200" /></td>
                    <td className="py-3.5 px-4"><div className="h-5 w-20 rounded-full bg-slate-200" /></td>
                    <td className="py-3.5 px-4"><div className="h-6 w-20 ml-auto rounded bg-slate-200" /></td>
                  </tr>
                ))
              ) : filteredStudents.length === 0 ? (
                <tr>
                  <td colSpan="8" className="py-14 text-center">
                    <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-slate-50 text-slate-400 border border-slate-200">
                      <UserX className="h-6 w-6" />
                    </div>
                    <p className="mt-3 text-sm font-semibold text-slate-700">No student accounts found</p>
                    <p className="mt-1 text-xs text-slate-400">
                      Try a different name, admission number or account status.
                    </p>
                  </td>
                </tr>
              ) : (
                filteredStudents.map((student) => {
                  const isChecked = selectedIds.includes(student.id)
                  const isActiveAcc = student.accountStatus === 'Active'
                  return (
                    <tr
                      key={student.id}
                      onClick={() => toggleOne(student)}
                      className={`cursor-pointer transition-colors hover:bg-slate-50/80 ${
                        isChecked ? 'bg-emerald-50/50' : ''
                      }`}
                    >
                      <td className="py-3 pl-4 pr-2">
                        <input
                          type="checkbox"
                          checked={isChecked}
                          onChange={() => toggleOne(student)}
                          onClick={(e) => e.stopPropagation()}
                          aria-label={`Select ${student.name}`}
                          className="h-4 w-4 cursor-pointer rounded border-slate-300 text-emerald-700 accent-emerald-700"
                        />
                      </td>
                      <td className="py-3 px-4">
                        <span className="font-mono text-[11px] font-bold text-emerald-800">
                          {student.admissionNo}
                        </span>
                      </td>
                      <td className="py-3 px-4">
                        <div className="flex items-center gap-2.5">
                          <div
                            className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-[11px] font-bold ${student.avatarColor}`}
                          >
                            {student.name
                              .split(' ')
                              .map((part) => part.charAt(0))
                              .slice(0, 2)
                              .join('')}
                          </div>
                          <div>
                            <p className="font-semibold text-slate-900">{student.name}</p>
                            <p className="text-[10px] text-slate-400">{student.branchCode}</p>
                          </div>
                        </div>
                      </td>
                      <td className="py-3 px-4">
                        <span className="rounded bg-slate-100 px-2 py-0.5 text-[11px] font-semibold text-slate-700 border border-slate-200/60">
                          {student.class}
                        </span>
                      </td>
                      <td className="py-3 px-4">
                        <span className="inline-flex h-6 w-6 items-center justify-center rounded-lg bg-emerald-50 text-[11px] font-bold text-emerald-800 border border-emerald-200">
                          {student.section}
                        </span>
                      </td>
                      <td className="py-3 px-4">
                        <p className="font-medium text-slate-800">{student.parentName}</p>
                        <p className="text-[10px] text-slate-400">{student.contact}</p>
                      </td>
                      <td className="py-3 px-4">
                        <span
                          className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[10px] font-bold ${
                            student.accountStatus === 'Active'
                              ? 'bg-success-bg text-success-dark border-success/30'
                              : 'bg-error-bg text-error border-error/30'
                          }`}
                        >
                          <span
                            className={`h-1.5 w-1.5 rounded-full ${
                              student.accountStatus === 'Active' ? 'bg-emerald-500' : 'bg-rose-500'
                            }`}
                          />
                          {student.accountStatus}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-right" onClick={(e) => e.stopPropagation()}>
                        <button
                          type="button"
                          disabled={processing}
                          onClick={() => applyAccountStatus([student], isActiveAcc ? 'Deactivated' : 'Active')}
                          className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1 text-[11px] font-semibold transition-colors cursor-pointer disabled:opacity-50 ${
                            isActiveAcc
                              ? 'border-amber-200 bg-amber-50 text-amber-800 hover:bg-amber-100'
                              : 'border-emerald-200 bg-emerald-50 text-emerald-800 hover:bg-emerald-100'
                          }`}
                        >
                          <Power className="h-3 w-3" />
                          {isActiveAcc ? 'Deactivate' : 'Activate'}
                        </button>
                      </td>
                    </tr>
                  )
                })
              )}
            </tbody>
          </table>
        </div>

        {/* Selection Footer */}
        <div className="flex flex-col gap-3 border-t border-slate-100 bg-slate-50/60 px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-[11px] font-medium text-slate-500">
            <span className="font-bold text-slate-700">{selectedCount}</span> student
            {selectedCount === 1 ? '' : 's'} selected
          </p>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => openConfirm('Active')}
              disabled={selectedCount === 0}
              className="inline-flex items-center justify-center gap-2 rounded-xl border border-emerald-300 bg-emerald-50 px-4 py-2 text-xs font-bold text-emerald-800 shadow-xs transition-colors hover:bg-emerald-100 disabled:cursor-not-allowed disabled:opacity-40 cursor-pointer"
            >
              <UserCheck className="h-4 w-4" />
              Activate Selected
            </button>
            <button
              type="button"
              onClick={() => openConfirm('Deactivated')}
              disabled={selectedCount === 0}
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-forest px-4 py-2 text-xs font-bold text-cream shadow-xs transition-colors hover:bg-forest/90 disabled:cursor-not-allowed disabled:opacity-40 cursor-pointer"
            >
              <UserX className="h-4 w-4 text-gold" />
              Deactivate Selected
            </button>
          </div>
        </div>
      </div>

      {/* Confirmation Modal */}
      {showConfirm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4 animate-fade-overlay">
          <div className="w-full max-w-sm rounded-3xl border border-slate-200 bg-white p-6 shadow-2xl space-y-4 animate-modal-pop">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-rose-50 text-rose-600 border border-rose-100">
              <ShieldAlert className="h-6 w-6" />
            </div>
            <div className="text-center">
              <h3 className="font-display text-lg font-bold text-slate-900">
                {confirmMode === 'Deactivated' ? 'Confirm Deactivation' : 'Confirm Reactivation'}
              </h3>
              <p className="mt-1 text-xs leading-relaxed text-slate-500">
                You are about to {confirmMode === 'Deactivated' ? 'deactivate' : 'reactivate'}{' '}
                <strong className="text-slate-900">
                  {selectedCount} student account{selectedCount === 1 ? '' : 's'}
                </strong>
                . {confirmMode === 'Deactivated' ? 'These students will lose portal access until reactivated.' : 'These students will regain portal access.'}
              </p>
            </div>

            <div className="rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-[11px] font-semibold text-amber-800 text-center">
              {selectedCount} selected &bull; Updates MySQL student &amp; login status
            </div>

            <div className="flex items-center justify-center gap-2.5 pt-1">
              <button
                type="button"
                onClick={() => setShowConfirm(false)}
                disabled={processing}
                className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-600 transition-colors hover:bg-slate-50 disabled:opacity-50"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={confirmDeactivation}
                disabled={processing}
                className={`inline-flex items-center gap-2 rounded-xl px-5 py-2 text-xs font-bold text-white shadow-xs transition-colors disabled:opacity-70 cursor-pointer ${
                  confirmMode === 'Deactivated' ? 'bg-rose-600 hover:bg-rose-700' : 'bg-emerald-600 hover:bg-emerald-700'
                }`}
              >
                {processing ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Updating...
                  </>
                ) : (
                  confirmMode === 'Deactivated' ? 'Confirm Deactivation' : 'Confirm Activation'
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
