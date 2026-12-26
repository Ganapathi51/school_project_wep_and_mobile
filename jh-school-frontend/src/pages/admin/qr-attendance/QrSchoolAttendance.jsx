import { useCallback, useEffect, useMemo, useState } from 'react'
import { useOutletContext } from 'react-router-dom'
import { Download, Eye, QrCode, RotateCcw, Save, ScanLine, Search } from 'lucide-react'
import { AttendanceApprovalsPanel } from '../../../components/AttendanceApprovalsPanel'
import { Modal, PageHeader, Paginator, SummaryCard, ToastHost, useToast } from '../academic/AcademicUI'
import {
  defaultQrSettings,
  getQrSchoolRows,
  qrAcademicYears,
  qrBranches,
  qrClasses,
  qrSchoolStatuses,
  qrSections,
} from '../../../data/qrAttendanceData'
import { fetchQrBootstrap, fetchQrRecords, saveQrAttendanceRows, submitQrScan } from '../../../data/qrAttendanceStore'
import { downloadTableCsv } from '../../../lib/tableExport'
import QrPassVisual from './QrPassVisual'

const PAGE_SIZE = 8
const todayStr = new Date().toISOString().slice(0, 10)
const statusStyle = {
  Present: 'bg-emerald-100 text-emerald-700',
  Late: 'bg-amber-100 text-amber-700',
  Absent: 'bg-rose-100 text-rose-700',
  'Half Day': 'bg-violet-100 text-violet-700',
  Pending: 'bg-slate-100 text-slate-600',
}

function Avatar({ name, photo }) {
  if (photo) {
    return <img src={photo} alt={name} className="h-9 w-9 rounded-full border border-slate-200 object-cover" />
  }
  const init = (name || 'S').split(' ').map((p) => p[0]).slice(0, 2).join('').toUpperCase()
  return (
    <span className="inline-flex h-9 w-9 items-center justify-center rounded-full bg-primary/10 text-xs font-bold text-primary">
      {init}
    </span>
  )
}

export function QrSchoolAttendance() {
  const outletCtx = useOutletContext() || {}
  const currentUser = outletCtx.currentUser || null
  const canApprove = currentUser?.role === 'super_admin' || currentUser?.role === 'admin'
  const { toast, notify, clearToast } = useToast()
  const [approvalRefresh, setApprovalRefresh] = useState(0)
  const [draft, setDraft] = useState({ branch: 'all', className: 'all', section: 'all', date: todayStr, academicYear: 'all', status: 'all', search: '' })
  const [applied, setApplied] = useState({ branch: 'all', className: 'all', section: 'all', date: todayStr, academicYear: 'all', status: 'all', search: '' })
  const [page, setPage] = useState(1)
  const [viewRow, setViewRow] = useState(null)

  const [catalog, setCatalog] = useState({
    branches: qrBranches,
    classes: qrClasses,
    sections: qrSections,
    students: [],
    settings: defaultQrSettings,
  })
  const [savedByPerson, setSavedByPerson] = useState({})
  const [editedRows, setEditedRows] = useState({})
  const [scanInput, setScanInput] = useState('')
  const [scanMode, setScanMode] = useState('auto') // auto | QR Code | Roll Number
  const [scanning, setScanning] = useState(false)
  const [saving, setSaving] = useState(false)

  const loadRecordsForDate = useCallback(async (date) => {
    try {
      const records = await fetchQrRecords({ type: 'school', date })
      const map = {}
      for (const r of records) {
        const key = String(r.personId || r.key || r.id || '')
        if (key) map[key] = r
      }
      setSavedByPerson(map)
      setEditedRows({})
    } catch (error) {
      notify(error.message || 'Unable to load saved school QR records.', 'error')
    }
  }, [notify])

  useEffect(() => {
    let active = true
    fetchQrBootstrap()
      .then((data) => {
        if (!active) return
        setCatalog({
          branches: data.branches?.length ? data.branches : qrBranches,
          classes: data.classes?.length ? data.classes : qrClasses,
          sections: data.sections?.length ? data.sections : qrSections,
          students: data.students || [],
          settings: data.settings || defaultQrSettings,
        })
      })
      .catch((error) => {
        if (active) notify(error.message || 'Unable to load QR attendance catalog.', 'error')
      })
    loadRecordsForDate(todayStr)
    return () => { active = false }
  }, [loadRecordsForDate, notify])

  const branchNameById = useMemo(
    () => new Map(catalog.branches.map((b) => [String(b.id), b.name])),
    [catalog.branches],
  )

  const baseRows = useMemo(() => {
    if (catalog.students.length > 0) {
      return catalog.students.map((s) => ({
        key: String(s.id),
        personId: String(s.id),
        id: s.id,
        name: s.name,
        photo: s.photo || '',
        admissionNo: s.admissionNo || String(s.id),
        rollNo: String(s.rollNo || s.rollNumber || '').trim(),
        qrCode: s.qrCode || `STU-${s.admissionNo || s.id}`,
        branchId: String(s.branchId || '1'),
        branchName: branchNameById.get(String(s.branchId || '1')) || 'Main Campus',
        className: s.className || 'Grade 1',
        section: s.section || 'A',
        academicYear: s.academicYear || '2025-26',
        qrStatus: 'Active',
        scanTime: '-',
        status: 'Pending',
        verifiedBy: '-',
      }))
    }
    return getQrSchoolRows(applied.date).map((r) => ({
      ...r,
      key: String(r.id),
      personId: String(r.id),
      qrCode: `STU-${r.admissionNo || r.id}`,
    }))
  }, [applied.date, branchNameById, catalog.students])

  const allRows = useMemo(() => {
    return baseRows.map((row) => {
      const saved = savedByPerson[row.personId]
      const edited = editedRows[row.personId]
      return {
        ...row,
        ...(saved || {}),
        ...(edited || {}),
      }
    })
  }, [baseRows, editedRows, savedByPerson])

  const filtered = useMemo(() => {
    const q = applied.search.trim().toLowerCase()
    return allRows.filter((r) => {
      if (applied.branch !== 'all' && String(r.branchId) !== String(applied.branch)) return false
      if (applied.className !== 'all' && r.className !== applied.className) return false
      if (applied.section !== 'all' && r.section !== applied.section) return false
      if (applied.academicYear !== 'all' && r.academicYear !== applied.academicYear) return false
      if (applied.status !== 'all' && r.status !== applied.status) return false
      if (q && ![r.name, r.admissionNo, r.rollNo, r.qrCode, r.verifiedBy].some((v) => String(v || '').toLowerCase().includes(q))) return false
      return true
    })
  }, [allRows, applied])

  const safePage = Math.min(page, Math.max(1, Math.ceil(filtered.length / PAGE_SIZE)))
  const visible = filtered.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE)
  const pendingCount = Object.keys(editedRows).length

  const summary = useMemo(() => ([
    { label: 'Total Students', value: filtered.length, tone: 'slate' },
    { label: 'Present via QR', value: filtered.filter((r) => r.status === 'Present').length, tone: 'emerald' },
    { label: 'Late via QR', value: filtered.filter((r) => r.status === 'Late').length, tone: 'amber' },
    { label: 'Absent / Pending', value: filtered.filter((r) => r.status === 'Absent' || r.status === 'Pending').length, tone: 'rose' },
  ]), [filtered])

  const handleSearch = (e) => {
    e.preventDefault()
    setApplied({ ...draft })
    setPage(1)
    if (draft.date !== applied.date) {
      loadRecordsForDate(draft.date)
    }
    notify('School QR Attendance records updated.')
  }

  const handleReset = () => {
    const clean = { branch: 'all', className: 'all', section: 'all', date: todayStr, academicYear: 'all', status: 'all', search: '' }
    setDraft(clean)
    setApplied(clean)
    setPage(1)
    loadRecordsForDate(todayStr)
    notify('Filters reset.', 'warning')
  }

  const recordQuickScan = async (targetRow, overrides = {}) => {
    if (!targetRow) return
    setScanning(true)
    try {
      const result = await submitQrScan({
        type: 'school',
        date: applied.date,
        branchId: targetRow.branchId,
        personId: targetRow.personId,
        attendanceMode: overrides.attendanceMode || 'QR Code',
        payload: {
          name: targetRow.name,
          admissionNo: targetRow.admissionNo,
          rollNo: targetRow.rollNo || '',
          qrCode: targetRow.qrCode,
          className: targetRow.className,
          section: targetRow.section,
          academicYear: targetRow.academicYear,
        },
      })
      if (result?.record) {
        const key = String(result.record.personId || targetRow.personId)
        setSavedByPerson((prev) => ({ ...prev, [key]: result.record }))
        setEditedRows((prev) => {
          const next = { ...prev }
          delete next[key]
          return next
        })
        notify(`${result.record.name || targetRow.name} marked ${result.record.status} at ${result.record.scanTime} (${result.record.attendanceMode || 'QR Code'}).`)
      }
    } catch (error) {
      notify(error.message || 'Unable to process attendance scan.', 'error')
    } finally {
      setScanning(false)
    }
  }

  const handleScanSubmit = async (e) => {
    e.preventDefault()
    const raw = scanInput.trim()
    const query = raw.toLowerCase()
    if (!query) {
      notify('Scan a QR code or enter a Student Roll Number.', 'warning')
      return
    }
    const normRoll = (val) => {
      const s = String(val || '').trim().toLowerCase()
      return /^\d+$/.test(s) ? String(Number(s)) : s
    }
    // Scope roll-number local match to active class/section filters when set
    const scopedPool = filtered.length > 0 && (applied.className !== 'all' || applied.section !== 'all' || applied.branch !== 'all')
      ? filtered
      : allRows

    let match = null
    if (scanMode !== 'Roll Number') {
      match = scopedPool.find((r) => (
        String(r.qrCode || '').toLowerCase() === query
        || String(r.admissionNo || '').toLowerCase() === query
        || String(r.personId || '').toLowerCase() === query
      ))
    }
    if (!match && scanMode !== 'QR Code') {
      const qNorm = normRoll(raw)
      const rollMatches = scopedPool.filter((r) => r.rollNo && (String(r.rollNo).toLowerCase() === query || normRoll(r.rollNo) === qNorm))
      if (rollMatches.length === 1) {
        match = rollMatches[0]
      } else if (rollMatches.length > 1) {
        notify(`Multiple students have Roll No "${raw}". Select Class and Section first, or scan QR Code.`, 'warning')
        return
      }
    }
    if (match) {
      const resolvedMode = scanMode !== 'auto'
        ? scanMode
        : (match.rollNo && (String(match.rollNo).toLowerCase() === query || normRoll(match.rollNo) === normRoll(raw)) ? 'Roll Number' : 'QR Code')
      await recordQuickScan(match, { attendanceMode: resolvedMode })
      setScanInput('')
      return
    }

    // Fallback to backend resolver (supports STU- prefix, admission no, or unique rollNo)
    setScanning(true)
    try {
      const result = await submitQrScan({
        type: 'school',
        date: applied.date,
        branchId: applied.branch,
        className: applied.className,
        section: applied.section,
        ...(scanMode === 'Roll Number' ? { rollNo: raw, attendanceMode: 'Roll Number' } : scanMode === 'QR Code' ? { qrCode: raw, attendanceMode: 'QR Code' } : { identifier: raw }),
      })
      if (result?.requiresApproval) {
        notify(result.message || 'Entry window closed. Submitted for Principal approval.', 'warning')
        setApprovalRefresh((n) => n + 1)
        setScanInput('')
      } else if (result?.record) {
        const key = String(result.record.personId)
        setSavedByPerson((prev) => ({ ...prev, [key]: result.record }))
        notify(`${result.record.name} marked ${result.record.status} at ${result.record.scanTime} (${result.record.attendanceMode || 'QR Code'}).`)
        setScanInput('')
      }
    } catch (error) {
      notify(error.message || `No student found matching "${raw}".`, 'error')
    } finally {
      setScanning(false)
    }
  }

  const handleInlineStatus = (row, nextStatus) => {
    const now = new Date()
    const fallbackTime = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`
    setEditedRows((prev) => ({
      ...prev,
      [row.personId]: {
        ...row,
        status: nextStatus,
        qrStatus: nextStatus === 'Pending' ? 'Not Scanned' : 'Scanned',
        scanTime: nextStatus === 'Pending' || nextStatus === 'Absent' ? '-' : (row.scanTime && row.scanTime !== '-' ? row.scanTime : fallbackTime),
      },
    }))
  }

  const handleSaveChanges = async () => {
    const rowsToSave = Object.values(editedRows)
    if (rowsToSave.length === 0) {
      notify('No unsaved changes to save.', 'warning')
      return
    }
    setSaving(true)
    try {
      const res = await saveQrAttendanceRows({
        type: 'school',
        date: applied.date,
        branchId: applied.branch,
        rows: rowsToSave,
      })
      if (res?.requiresApproval) {
        setEditedRows({})
        notify(res.message || 'Entry window closed. Submitted for Principal approval.', 'warning')
        setApprovalRefresh((n) => n + 1)
      } else {
        setSavedByPerson((prev) => {
          const next = { ...prev }
          for (const r of rowsToSave) next[r.personId] = r
          return next
        })
        setEditedRows({})
        notify(`Saved ${rowsToSave.length} school QR attendance record(s) to database.`)
      }
    } catch (error) {
      notify(error.message || 'Failed to save QR attendance changes.', 'error')
    } finally {
      setSaving(false)
    }
  }

  const handleExportCsv = () => {
    if (filtered.length === 0) {
      notify('No records available to export.', 'warning')
      return
    }
    downloadTableCsv(`qr-school-attendance-${applied.date}.csv`, [
      ['Student Name', 'Roll No', 'Admission No', 'QR Code', 'Branch', 'Class', 'Section', 'Academic Year', 'QR Status', 'Scan Time', 'Status', 'Verified By'],
      ...filtered.map((r) => [r.name, r.rollNo || '', r.admissionNo, r.qrCode, r.branchName, r.className, r.section, r.academicYear, r.qrStatus, r.scanTime, r.status, r.verifiedBy]),
    ])
    notify('School QR Attendance CSV exported.')
  }

  return (
    <div className="space-y-6">
      <ToastHost toast={toast} onClose={clearToast} />
      <PageHeader
        title="School QR Attendance"
        subtitle="Scan student QR passes or update daily QR check-in attendance records"
      >
        <button
          type="button"
          onClick={handleExportCsv}
          className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
        >
          <Download className="h-3.5 w-3.5" /> Export CSV
        </button>
        <button
          type="button"
          disabled={saving || pendingCount === 0}
          onClick={handleSaveChanges}
          className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2 text-xs font-semibold text-white shadow-sm hover:bg-emerald-700 disabled:opacity-50"
        >
          <Save className="h-3.5 w-3.5" /> {saving ? 'Saving...' : `Save Changes${pendingCount ? ` (${pendingCount})` : ''}`}
        </button>
      </PageHeader>

      <AttendanceApprovalsPanel
        attType="school"
        date={applied.date}
        branchId={applied.branch}
        canApprove={canApprove}
        refreshTrigger={approvalRefresh}
        onNotify={notify}
        onApproved={() => loadRecordsForDate(applied.date)}
      />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {summary.map((item) => (
          <SummaryCard key={item.label} label={item.label} value={item.value} tone={item.tone} />
        ))}
      </div>

      <form onSubmit={handleScanSubmit} className="flex flex-wrap items-center gap-3 rounded-2xl border border-primary/20 bg-primary/5 p-4 shadow-sm">
        <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wide text-primary">
          <ScanLine className="h-4 w-4" /> QR / Roll No Scanner
        </div>
        <select
          value={scanMode}
          onChange={(e) => setScanMode(e.target.value)}
          className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700"
        >
          <option value="auto">Auto (QR or Roll No)</option>
          <option value="QR Code">QR Code Only</option>
          <option value="Roll Number">Roll Number Only</option>
        </select>
        <input
          value={scanInput}
          onChange={(e) => setScanInput(e.target.value)}
          placeholder={scanMode === 'Roll Number' ? 'Enter Student Roll No (e.g. 01, 14)...' : 'Scan QR code (STU-1001) or enter Student Roll No...'}
          className="min-w-[260px] flex-1 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm outline-none focus:border-primary"
        />
        <button
          type="submit"
          disabled={scanning || !catalog.settings.qr?.enabled || !catalog.settings.school?.enabled}
          className="inline-flex items-center gap-1.5 rounded-xl bg-primary px-4 py-2 text-xs font-semibold text-white hover:bg-primary/90 disabled:opacity-60"
        >
          <QrCode className="h-4 w-4" /> {scanning ? 'Marking...' : 'Mark Present'}
        </button>
        <span className="text-xs text-slate-500">
          Duplicate rule: <strong className="text-slate-700">{catalog.settings.attendance?.duplicateHandling || 'Ignore'}</strong> · Late after <strong className="text-slate-700">{catalog.settings.attendance?.lateAfter || '08:10'}</strong>
        </span>
      </form>

      <form onSubmit={handleSearch} className="grid grid-cols-1 gap-3 rounded-2xl border border-slate-200/80 bg-white p-4 shadow-sm md:grid-cols-4 xl:grid-cols-7">
        <select value={draft.branch} onChange={(e) => setDraft({ ...draft, branch: e.target.value })} className="rounded-xl border border-slate-200 px-3 py-2 text-sm">
          <option value="all">All Branches</option>
          {catalog.branches.map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}
        </select>
        <select value={draft.className} onChange={(e) => setDraft({ ...draft, className: e.target.value })} className="rounded-xl border border-slate-200 px-3 py-2 text-sm">
          <option value="all">All Classes</option>
          {catalog.classes.map((c) => <option key={c} value={c}>{c}</option>)}
        </select>
        <select value={draft.section} onChange={(e) => setDraft({ ...draft, section: e.target.value })} className="rounded-xl border border-slate-200 px-3 py-2 text-sm">
          <option value="all">All Sections</option>
          {catalog.sections.map((s) => <option key={s} value={s}>{s}</option>)}
        </select>
        <input type="date" value={draft.date} onChange={(e) => setDraft({ ...draft, date: e.target.value })} className="rounded-xl border border-slate-200 px-3 py-2 text-sm" />
        <select value={draft.academicYear} onChange={(e) => setDraft({ ...draft, academicYear: e.target.value })} className="rounded-xl border border-slate-200 px-3 py-2 text-sm">
          <option value="all">All Years</option>
          {qrAcademicYears.map((y) => <option key={y} value={y}>{y}</option>)}
        </select>
        <select value={draft.status} onChange={(e) => setDraft({ ...draft, status: e.target.value })} className="rounded-xl border border-slate-200 px-3 py-2 text-sm">
          <option value="all">All Status</option>
          {qrSchoolStatuses.map((s) => <option key={s} value={s}>{s}</option>)}
        </select>
        <div className="flex gap-2">
          <button type="submit" className="inline-flex flex-1 items-center justify-center gap-1 rounded-xl bg-primary px-3 py-2 text-sm font-semibold text-white hover:bg-primary/90">
            <Search className="h-4 w-4" /> Search
          </button>
          <button type="button" onClick={handleReset} className="inline-flex items-center justify-center rounded-xl border border-slate-200 px-3 py-2 text-slate-600 hover:bg-slate-50" title="Reset">
            <RotateCcw className="h-4 w-4" />
          </button>
        </div>
        <div className="md:col-span-4 xl:col-span-7">
          <input
            value={draft.search}
            onChange={(e) => setDraft({ ...draft, search: e.target.value })}
            placeholder="Quick search student name or admission no..."
            className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-primary"
          />
        </div>
      </form>

      <div className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-slate-200 bg-slate-50/80 text-xs uppercase text-slate-500">
              <tr>
                <th className="px-4 py-3">Photo</th>
                <th className="px-4 py-3">Student Name</th>
                <th className="px-4 py-3">Roll No</th>
                <th className="px-4 py-3">Admission No</th>
                <th className="px-4 py-3">Branch</th>
                <th className="px-4 py-3">Class</th>
                <th className="px-4 py-3">Section</th>
                <th className="px-4 py-3">Academic Year</th>
                <th className="px-4 py-3">QR Code Status</th>
                <th className="px-4 py-3">Scan Time</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">Verified By</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {visible.map((r) => (
                <tr key={r.personId} className="hover:bg-slate-50/70">
                  <td className="px-4 py-3"><Avatar name={r.name} photo={r.photo} /></td>
                  <td className="px-4 py-3 font-medium text-slate-900">{r.name}</td>
                  <td className="px-4 py-3 font-mono text-xs font-semibold text-slate-700">{r.rollNo || '—'}</td>
                  <td className="px-4 py-3 font-mono text-xs text-slate-600">{r.admissionNo}</td>
                  <td className="px-4 py-3 text-slate-600">{r.branchName}</td>
                  <td className="px-4 py-3 text-slate-600">{r.className}</td>
                  <td className="px-4 py-3 text-slate-600">{r.section}</td>
                  <td className="px-4 py-3 text-slate-600">{r.academicYear}</td>
                  <td className="px-4 py-3">
                    <span className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-semibold ${r.qrStatus === 'Scanned' ? 'bg-sky-100 text-sky-700' : 'bg-slate-100 text-slate-600'}`}>
                      <QrCode className="h-3 w-3" /> {r.qrStatus}
                    </span>
                  </td>
                  <td className="px-4 py-3 font-mono text-xs text-slate-600">{r.scanTime}</td>
                  <td className="px-4 py-3">
                    <select
                      value={r.status}
                      onChange={(e) => handleInlineStatus(r, e.target.value)}
                      className={`rounded-full px-2.5 py-0.5 text-xs font-semibold outline-none ${statusStyle[r.status] || 'bg-slate-100 text-slate-600'}`}
                    >
                      {qrSchoolStatuses.map((s) => <option key={s} value={s}>{s}</option>)}
                    </select>
                  </td>
                  <td className="px-4 py-3 text-slate-600">{r.verifiedBy}</td>
                  <td className="px-4 py-3 text-right">
                    <div className="inline-flex items-center gap-1.5">
                      <button
                        type="button"
                        disabled={scanning}
                        onClick={() => recordQuickScan(r)}
                        className="inline-flex items-center gap-1 rounded-lg border border-primary/30 bg-primary/5 px-2.5 py-1 text-xs font-semibold text-primary hover:bg-primary/10 disabled:opacity-50"
                      >
                        <ScanLine className="h-3.5 w-3.5" /> Scan
                      </button>
                      <button type="button" onClick={() => setViewRow(r)} className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1 text-xs font-medium text-slate-600 hover:bg-slate-50">
                        <Eye className="h-3.5 w-3.5" /> View
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
              {visible.length === 0 && (
                <tr><td colSpan={13} className="px-4 py-10 text-center text-sm text-slate-400">No school QR attendance records matched your filter.</td></tr>
              )}
            </tbody>
          </table>
        </div>
        <Paginator page={safePage} setPage={setPage} total={filtered.length} pageSize={PAGE_SIZE} label="records" />
      </div>

      <Modal open={!!viewRow} onClose={() => setViewRow(null)} title="School QR Attendance Details">
        {viewRow && (
          <div className="space-y-4 text-sm">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                <Avatar name={viewRow.name} photo={viewRow.photo} />
                <div>
                  <p className="font-bold text-slate-900">{viewRow.name}</p>
                  <p className="text-xs text-slate-500">Admission #{viewRow.admissionNo} · {viewRow.branchName}</p>
                </div>
              </div>
              <QrPassVisual code={viewRow.qrCode || `STU-${viewRow.admissionNo}`} />
            </div>
            <div className="grid grid-cols-2 gap-3 rounded-xl bg-slate-50 p-3 text-xs">
              <div><span className="text-slate-400">Class & Section:</span> <strong className="text-slate-700">{viewRow.className} ({viewRow.section})</strong></div>
              <div><span className="text-slate-400">Academic Year:</span> <strong className="text-slate-700">{viewRow.academicYear}</strong></div>
              <div><span className="text-slate-400">Date:</span> <strong className="text-slate-700">{applied.date}</strong></div>
              <div><span className="text-slate-400">Scan Time:</span> <strong className="text-slate-700">{viewRow.scanTime}</strong></div>
              <div><span className="text-slate-400">Status:</span> <strong className="text-slate-700">{viewRow.status}</strong></div>
              <div><span className="text-slate-400">Verified By:</span> <strong className="text-slate-700">{viewRow.verifiedBy}</strong></div>
            </div>
          </div>
        )}
      </Modal>
    </div>
  )
}
