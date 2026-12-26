import { useState } from 'react'
import { useOutletContext } from 'react-router-dom'
import { AttendanceApprovalsPanel } from '../../components/AttendanceApprovalsPanel'
import { ToastHost, useToast } from './academic/AcademicUI'
import {
  Calendar,
  Check,
  CheckCircle2,
  Clock,
  Filter,
  UserCheck,
  Users,
  XCircle,
} from 'lucide-react'
import { adminBranches, classDistribution, liveStats } from '../../data/adminData'

export function AdminAttendance() {
  const outletCtx = useOutletContext() || {}
  const currentUser = outletCtx.currentUser || null
  const canApprove = !currentUser || currentUser.role === 'super_admin' || currentUser.role === 'admin'
  const { toast, notify, clearToast } = useToast()
  const selectedBranch = outletCtx.selectedBranch || 'all'
  const setSelectedBranch = outletCtx.setSelectedBranch || (() => {})
  const currentBranch =
    outletCtx.currentBranch ||
    adminBranches.find((b) => b.id === selectedBranch) ||
    adminBranches[0]

  const [selectedClass, setSelectedClass] = useState('Standard I')
  const [attendanceDate, setAttendanceDate] = useState('2026-11-13')

  const [studentList, setStudentList] = useState([])
  const presentCount = studentList.filter((s) => s.status === 'Present').length
  const absentCount = studentList.filter((s) => s.status === 'Absent').length
  const attendancePct = studentList.length
    ? Math.round((presentCount * 1000) / studentList.length) / 10
    : 0

  const toggleStatus = (id, newStatus) => {
    setStudentList((prev) =>
      prev.map((s) => (s.id === id ? { ...s, status: newStatus } : s)),
    )
  }

  const markAll = (status) => {
    setStudentList((prev) => prev.map((s) => ({ ...s, status })))
  }

  return (
    <div className="space-y-6 max-w-7xl mx-auto">
      <ToastHost toast={toast} onClose={clearToast} />
      <AttendanceApprovalsPanel
        attType="student"
        date={attendanceDate}
        branchId={selectedBranch}
        canApprove={canApprove}
        onNotify={notify}
      />
      {/* Branch Context Indicator */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 rounded-2xl bg-white border border-slate-200 p-4 shadow-xs">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-50 text-emerald-800 font-extrabold text-xs border border-emerald-200">
            {currentBranch.code}
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="text-xs font-bold text-slate-900">{currentBranch.name}</span>
              <span className="rounded-full bg-emerald-100 text-emerald-800 text-[9.5px] font-bold px-2 py-0.2">
                Today Rate: {currentBranch.stats?.attendancePercentage ?? 0}%
              </span>
            </div>
            <p className="text-[11px] text-slate-500">
              Campus: {currentBranch.location} &bull; Principal: {currentBranch.principal}
            </p>
          </div>
        </div>

        {/* Quick Branch Switcher */}
        <div className="flex items-center gap-1 bg-slate-50 p-1 rounded-xl border border-slate-200 self-start sm:self-auto">
          {adminBranches.map((b) => (
            <button
              key={b.id}
              onClick={() => setSelectedBranch(b.id)}
              className={`rounded-lg px-2.5 py-1 text-[10px] font-bold transition-all cursor-pointer ${
                selectedBranch === b.id
                  ? 'bg-emerald-800 text-white shadow-xs'
                  : 'text-slate-600 hover:bg-white hover:text-slate-900'
              }`}
            >
              {b.code}
            </button>
          ))}
        </div>
      </div>

      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="font-display text-2xl font-bold text-slate-900 sm:text-3xl">
            Daily Attendance Management
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            Real-time daily roll call for classroom and school van transport
          </p>
        </div>

        <div className="flex items-center gap-3">
          <input
            type="date"
            value={attendanceDate}
            onChange={(e) => setAttendanceDate(e.target.value)}
            className="rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs text-slate-800 shadow-2xs focus:outline-none"
          />
        </div>
      </div>

      {/* KPI Overview Grid: White Cards */}
      <div className="grid gap-4 sm:grid-cols-4">
        <div className="rounded-2xl border border-slate-200/90 bg-white p-4 shadow-xs">
          <p className="text-[10px] font-bold uppercase tracking-wider text-emerald-700">
            School Attendance
          </p>
          <p className="mt-2 font-display text-2xl font-bold text-slate-900">
            {attendancePct}%
          </p>
          <p className="text-[11px] text-slate-400 mt-0.5">
            {presentCount} / {studentList.length} Present
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200/90 bg-white p-4 shadow-xs">
          <p className="text-[10px] font-bold uppercase tracking-wider text-rose-600">
            Total Absent Today
          </p>
          <p className="mt-2 font-display text-2xl font-bold text-rose-600">
            {absentCount}
          </p>
          <p className="text-[11px] text-slate-400 mt-0.5">
            {absentCount > 0 ? 'Parent notices pending' : 'No absences logged'}
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200/90 bg-white p-4 shadow-xs">
          <p className="text-[10px] font-bold uppercase tracking-wider text-gold-700">
            Staff &amp; Teachers
          </p>
          <p className="mt-2 font-display text-2xl font-bold text-slate-900">
            0 / {currentBranch.stats?.teachersCount ?? 0}
          </p>
          <p className="text-[11px] text-slate-400 mt-0.5">No logs yet</p>
        </div>

        <div className="rounded-2xl border border-slate-200/90 bg-white p-4 shadow-xs">
          <p className="text-[10px] font-bold uppercase tracking-wider text-blue-700">
            Van / Transport
          </p>
          <p className="mt-2 font-display text-2xl font-bold text-slate-900">
            0 / {currentBranch.stats?.transportRoutes ?? 0} Vans
          </p>
          <p className="text-[11px] text-slate-400 mt-0.5">No trips checked</p>
        </div>
      </div>

      {/* Interactive Class Roll Call: White Card */}
      <div className="rounded-3xl border border-slate-200/90 bg-white p-6 shadow-xs space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-100 pb-4">
          <div className="flex items-center gap-3">
            <span className="text-xs font-semibold text-slate-600">Select Class:</span>
            <select
              value={selectedClass}
              onChange={(e) => setSelectedClass(e.target.value)}
              className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs text-slate-800 font-bold focus:outline-none"
            >
              {classDistribution.length === 0 ? (
                <option value={selectedClass} className="text-slate-800 bg-white">
                  No classes available
                </option>
              ) : (
                classDistribution.map((c) => (
                  <option key={c.name} value={c.name} className="text-slate-800 bg-white">
                    {c.name} ({c.count} students)
                  </option>
                ))
              )}
            </select>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => markAll('Present')}
              className="rounded-lg border border-emerald-300 bg-emerald-50 px-3 py-1 text-xs font-bold text-emerald-800 hover:bg-emerald-100"
            >
              Mark All Present
            </button>
            <button
              type="button"
              onClick={() => alert(`Attendance for ${selectedClass} saved successfully!`)}
              className="rounded-lg bg-forest px-4 py-1 text-xs font-bold text-cream shadow-xs hover:bg-forest/90"
            >
              Save Attendance
            </button>
          </div>
        </div>

        {/* Student Roll Call Cards */}
        {studentList.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-slate-200 bg-slate-50/50 p-8 text-center">
            <Users className="mx-auto h-7 w-7 text-slate-300" />
            <p className="mt-2 text-xs font-bold text-slate-700">No students loaded for roll call</p>
            <p className="mt-1 text-[11px] text-slate-400">
              Use Attendance &rarr; Student or QR Code Attendance for live student logs.
            </p>
          </div>
        ) : (
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
          {studentList.map((s) => (
            <div
              key={s.id}
              className={`rounded-2xl border p-4 transition-all ${
                s.status === 'Present'
                  ? 'border-emerald-200 bg-emerald-50/50'
                  : s.status === 'Absent'
                  ? 'border-rose-200 bg-rose-50/50'
                  : 'border-amber-200 bg-amber-50/50'
              }`}
            >
              <div className="flex items-center justify-between">
                <span className="font-mono text-[10px] text-slate-400">Roll: {s.id}</span>
                <span
                  className={`rounded-full px-2 py-0.5 text-[9px] font-bold ${
                    s.status === 'Present'
                      ? 'bg-emerald-600 text-white'
                      : s.status === 'Absent'
                      ? 'bg-rose-600 text-white'
                      : 'bg-amber-500 text-slate-900'
                  }`}
                >
                  {s.status}
                </span>
              </div>
              <p className="mt-2 text-xs font-bold text-slate-900 truncate">{s.name}</p>

              {/* Status Toggle Buttons */}
              <div className="mt-3 grid grid-cols-3 gap-1 pt-2 border-t border-slate-200/60">
                <button
                  type="button"
                  onClick={() => toggleStatus(s.id, 'Present')}
                  className={`rounded py-1 text-[10px] font-bold ${
                    s.status === 'Present'
                      ? 'bg-emerald-600 text-white shadow-2xs'
                      : 'bg-white text-emerald-700 border border-slate-200 hover:bg-emerald-50'
                  }`}
                >
                  P
                </button>
                <button
                  type="button"
                  onClick={() => toggleStatus(s.id, 'Absent')}
                  className={`rounded py-1 text-[10px] font-bold ${
                    s.status === 'Absent'
                      ? 'bg-rose-600 text-white shadow-2xs'
                      : 'bg-white text-rose-700 border border-slate-200 hover:bg-rose-50'
                  }`}
                >
                  A
                </button>
                <button
                  type="button"
                  onClick={() => toggleStatus(s.id, 'Late')}
                  className={`rounded py-1 text-[10px] font-bold ${
                    s.status === 'Late'
                      ? 'bg-amber-500 text-slate-900 shadow-2xs'
                      : 'bg-white text-amber-700 border border-slate-200 hover:bg-amber-50'
                  }`}
                >
                  L
                </button>
              </div>
            </div>
          ))}
          </div>
        )}
      </div>
    </div>
  )
}
