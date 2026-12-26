import { useCallback, useEffect, useMemo, useState } from 'react'
import { Download, Eye, QrCode, RotateCcw, Save, ScanLine, Search } from 'lucide-react'
import { Modal, PageHeader, Paginator, SummaryCard, ToastHost, useToast } from '../academic/AcademicUI'
import {
  defaultQrSettings,
  getQrVanRows,
  qrBranches,
  qrClasses,
  qrRoutes,
  qrSections,
  qrStoppages,
  qrVanAttendanceTypes,
  qrVanStatuses,
  qrVehicles,
} from '../../../data/qrAttendanceData'
import { fetchQrBootstrap, fetchQrRecords, saveQrAttendanceRows, submitQrScan } from '../../../data/qrAttendanceStore'
import { downloadTableCsv } from '../../../lib/tableExport'
import { BarcodeVisual } from './QrPassVisual'

const PAGE_SIZE = 8
const todayStr = new Date().toISOString().slice(0, 10)
const statusStyle = {
  Boarded: 'bg-sky-100 text-sky-700',
  Dropped: 'bg-emerald-100 text-emerald-700',
  Absent: 'bg-rose-100 text-rose-700',
  Pending: 'bg-slate-100 text-slate-600',
}

function Avatar({ name, photo }) {
  if (photo) {
    return <img src={photo} alt={name} className="h-9 w-9 rounded-full border border-slate-200 object-cover" />
  }
  const init = (name || 'S').split(' ').map((p) => p[0]).slice(0, 2).join('').toUpperCase()
  return <span className="inline-flex h-9 w-9 items-center justify-center rounded-full bg-sky-100 text-xs font-bold text-sky-700">{init}</span>
}

export function QrVanBusAttendance() {
  const { toast, notify, clearToast } = useToast()
  const [draft, setDraft] = useState({ branch: 'all', className: 'all', section: 'all', route: 'all', vehicle: 'all', stoppage: 'all', attendanceType: 'Pickup', date: todayStr, status: 'all', search: '' })
  const [applied, setApplied] = useState({ branch: 'all', className: 'all', section: 'all', route: 'all', vehicle: 'all', stoppage: 'all', attendanceType: 'Pickup', date: todayStr, status: 'all', search: '' })
  const [page, setPage] = useState(1)
  const [viewRow, setViewRow] = useState(null)

  const [catalog, setCatalog] = useState({
    branches: qrBranches,
    classes: qrClasses,
    sections: qrSections,
    routes: qrRoutes,
    vehicles: qrVehicles,
    stoppages: qrStoppages,
    students: [],
    studentAllocations: [],
    settings: defaultQrSettings,
  })
  const [savedMap, setSavedMap] = useState({})
  const [editedMap, setEditedMap] = useState({})
  const [scanInput, setScanInput] = useState('')
  const [scanning, setScanning] = useState(false)
  const [saving, setSaving] = useState(false)

  const loadRecordsForDate = useCallback(async (date) => {
    try {
      const records = await fetchQrRecords({ type: 'vanbus', date })
      const map = {}
      for (const r of records) {
        const key = `${r.attendanceType || 'Pickup'}:${r.personId || r.key || r.id}`
        map[key] = r
      }
      setSavedMap(map)
      setEditedMap({})
    } catch (error) {
      notify(error.message || 'Unable to load Van/Bus barcode records.', 'error')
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
          routes: data.routes?.length ? data.routes : qrRoutes,
          vehicles: data.vehicles?.length ? data.vehicles : qrVehicles,
          stoppages: data.stoppages?.length ? data.stoppages : qrStoppages,
          students: data.students || [],
          studentAllocations: data.studentAllocations || [],
          settings: data.settings || defaultQrSettings,
        })
      })
      .catch((error) => {
        if (active) notify(error.message || 'Unable to load transport QR catalog.', 'error')
      })
    loadRecordsForDate(todayStr)
    return () => { active = false }
  }, [loadRecordsForDate, notify])

  const branchNameById = useMemo(
    () => new Map(catalog.branches.map((b) => [String(b.id), b.name])),
    [catalog.branches],
  )

  const baseRows = useMemo(() => {
    const studentById = new Map(catalog.students.map((s) => [String(s.id), s]))
    const studentByName = new Map(catalog.students.map((s) => [String(s.name || '').toLowerCase(), s]))
    const routeById = new Map(catalog.routes.map((r) => [String(r.id), r]))
    const vehicleById = new Map(catalog.vehicles.map((v) => [String(v.id), v]))
    const stoppageById = new Map(catalog.stoppages.map((st) => [String(st.id), st]))

    if (catalog.studentAllocations.length > 0) {
      return catalog.studentAllocations.map((alloc, idx) => {
        const stu = studentById.get(String(alloc.studentId))
          || studentByName.get(String(alloc.studentName || '').toLowerCase())
        const route = routeById.get(String(alloc.routeId)) || catalog.routes[idx % catalog.routes.length]
        const vehicle = vehicleById.get(String(alloc.vehicleId || route?.vehicleId)) || catalog.vehicles[idx % catalog.vehicles.length]
        const stoppage = stoppageById.get(String(alloc.stoppageId)) || catalog.stoppages[idx % catalog.stoppages.length]
        const personId = String(stu?.id || alloc.studentId || alloc.id || `alloc-${idx + 1}`)
        const branchId = String(stu?.branchId || alloc.branchId || route?.branchId || '1')
        const transportAccess = alloc.transportAccess || stu?.transportAccess || { canUseTransport: true, accessStatus: 'Allowed', accessReason: '' }
        return {
          key: personId,
          personId,
          id: personId,
          name: stu?.name || alloc.studentName || `Student ${idx + 1}`,
          photo: stu?.photo || '',
          admissionNo: stu?.admissionNo || alloc.admissionNo || personId,
          rollNo: String(stu?.rollNo || alloc.rollNo || '').trim(),
          qrCode: stu?.qrCode || `STU-${stu?.admissionNo || personId}`,
          vanBarcode: stu?.vanBarcode || alloc.vanBarcode || `VAN-${stu?.admissionNo || personId}`,
          branchId,
          branchName: branchNameById.get(branchId) || 'Main Campus',
          className: stu?.className || alloc.className || 'Grade 1',
          section: stu?.section || alloc.section || 'A',
          routeId: String(route?.id || ''),
          routeName: route?.routeName || route?.name || alloc.routeName || 'Route 1',
          vehicleId: String(vehicle?.id || ''),
          vehicleNo: vehicle?.vehicleNo || vehicle?.registrationNo || alloc.vehicleNo || 'JH-01-BUS-01',
          stoppageId: String(stoppage?.id || ''),
          stoppageName: stoppage?.stopName || stoppage?.name || alloc.stoppageName || 'Main Gate',
          attendanceType: applied.attendanceType,
          scanTime: '-',
          status: 'Pending',
          qrStatus: 'Not Scanned',
          verifiedBy: '-',
          transportAccess,
        }
      })
    }

    return getQrVanRows(applied.date, applied.attendanceType).map((r) => ({
      ...r,
      key: String(r.id),
      personId: String(r.id),
      qrCode: `STU-${r.admissionNo || r.id}`,
      vanBarcode: `VAN-${r.admissionNo || r.id}`,
    }))
  }, [applied.attendanceType, applied.date, branchNameById, catalog])

  const allRows = useMemo(() => {
    return baseRows.map((row) => {
      const compositeKey = `${applied.attendanceType}:${row.personId}`
      const saved = savedMap[compositeKey]
      const edited = editedMap[compositeKey]
      return {
        ...row,
        attendanceType: applied.attendanceType,
        ...(saved || {}),
        ...(edited || {}),
      }
    })
  }, [applied.attendanceType, baseRows, editedMap, savedMap])

  const filtered = useMemo(() => {
    const q = applied.search.trim().toLowerCase()
    return allRows.filter((r) => {
      if (applied.branch !== 'all' && String(r.branchId) !== String(applied.branch)) return false
      if (applied.className !== 'all' && r.className !== applied.className) return false
      if (applied.section !== 'all' && r.section !== applied.section) return false
      if (applied.route !== 'all' && String(r.routeId) !== String(applied.route)) return false
      if (applied.vehicle !== 'all' && String(r.vehicleId) !== String(applied.vehicle)) return false
      if (applied.stoppage !== 'all' && String(r.stoppageId) !== String(applied.stoppage)) return false
      if (applied.status !== 'all' && r.status !== applied.status) return false
      if (q && ![r.name, r.admissionNo, r.rollNo, r.vanBarcode, r.qrCode, r.routeName, r.vehicleNo, r.stoppageName].some((v) => String(v || '').toLowerCase().includes(q))) return false
      return true
    })
  }, [allRows, applied])

  const safePage = Math.min(page, Math.max(1, Math.ceil(filtered.length / PAGE_SIZE)))
  const visible = filtered.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE)
  const pendingCount = Object.keys(editedMap).length

  const summary = useMemo(() => ([
    { label: 'Total Assigned', value: filtered.length, tone: 'slate' },
    { label: 'Boarded (Barcode)', value: filtered.filter((r) => r.status === 'Boarded').length, tone: 'blue' },
    { label: 'Dropped (Barcode)', value: filtered.filter((r) => r.status === 'Dropped').length, tone: 'emerald' },
    { label: 'Pending / Absent', value: filtered.filter((r) => r.status === 'Pending' || r.status === 'Absent').length, tone: 'amber' },
  ]), [filtered])

  const handleSearch = (e) => {
    e.preventDefault()
    setApplied({ ...draft })
    setPage(1)
    if (draft.date !== applied.date) {
      loadRecordsForDate(draft.date)
    }
    notify('Van / Bus Barcode Attendance records updated.')
  }

  const handleReset = () => {
    const clean = { branch: 'all', className: 'all', section: 'all', route: 'all', vehicle: 'all', stoppage: 'all', attendanceType: 'Pickup', date: todayStr, status: 'all', search: '' }
    setDraft(clean)
    setApplied(clean)
    setPage(1)
    loadRecordsForDate(todayStr)
    notify('Filters reset.', 'warning')
  }

  const recordVanScan = async (targetRow) => {
    if (!targetRow) return
    const isBlockedPickup = applied.attendanceType !== 'Drop' && targetRow.transportAccess?.canUseTransport === false
    if (isBlockedPickup) {
      notify(`Bus pickup denied for ${targetRow.name}: ${targetRow.transportAccess.accessStatus}. ${targetRow.transportAccess.accessReason || ''}`, 'error')
      return
    }
    setScanning(true)
    const defaultStatus = applied.attendanceType === 'Drop' ? 'Dropped' : 'Boarded'
    try {
      const result = await submitQrScan({
        type: 'vanbus',
        date: applied.date,
        branchId: targetRow.branchId,
        personId: targetRow.personId,
        barcode: targetRow.vanBarcode,
        attendanceType: applied.attendanceType,
        attendanceMode: 'Barcode',
        status: defaultStatus,
        payload: {
          name: targetRow.name,
          admissionNo: targetRow.admissionNo,
          qrCode: targetRow.qrCode,
          vanBarcode: targetRow.vanBarcode,
          className: targetRow.className,
          section: targetRow.section,
          routeName: targetRow.routeName,
          vehicleNo: targetRow.vehicleNo,
          stoppageName: targetRow.stoppageName,
        },
      })
      if (result?.record) {
        const cKey = `${applied.attendanceType}:${targetRow.personId}`
        setSavedMap((prev) => ({ ...prev, [cKey]: result.record }))
        setEditedMap((prev) => {
          const next = { ...prev }
          delete next[cKey]
          return next
        })
        notify(`${targetRow.name} (${applied.attendanceType}) marked ${result.record.status} via Van Barcode at ${result.record.scanTime}.`)
      }
    } catch (error) {
      notify(error.message || 'Unable to record Van/Bus barcode scan.', 'error')
    } finally {
      setScanning(false)
    }
  }

  const handleScanSubmit = async (e) => {
    e.preventDefault()
    const query = scanInput.trim().toLowerCase()
    if (!query) {
      notify('Enter or scan a student Van Barcode, Roll No, or name.', 'warning')
      return
    }
    const normRoll = (v) => (/^\d+$/.test(String(v || '').trim()) ? String(Number(String(v).trim())) : String(v || '').trim().toLowerCase())
    const match = allRows.find((r) => (
      String(r.vanBarcode || '').toLowerCase() === query
      || String(r.qrCode || '').toLowerCase() === query
      || String(r.admissionNo || '').toLowerCase() === query
      || String(r.personId || '').toLowerCase() === query
      || (r.rollNo && (String(r.rollNo).toLowerCase() === query || normRoll(r.rollNo) === normRoll(query)))
      || String(r.name || '').toLowerCase().includes(query)
    ))
    if (!match) {
      notify(`No transport-assigned student matched "${scanInput.trim()}".`, 'error')
      return
    }
    await recordVanScan(match)
    setScanInput('')
  }

  const handleInlineStatus = (row, nextStatus) => {
    if (applied.attendanceType !== 'Drop' && nextStatus === 'Boarded' && row.transportAccess?.canUseTransport === false) {
      notify(`Bus pickup blocked for ${row.name}: ${row.transportAccess.accessStatus}. Enable transport manually in Transport Fee Control.`, 'error')
      return
    }
    const now = new Date()
    const fallbackTime = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`
    const cKey = `${applied.attendanceType}:${row.personId}`
    setEditedMap((prev) => ({
      ...prev,
      [cKey]: {
        ...row,
        attendanceType: applied.attendanceType,
        status: nextStatus,
        qrStatus: nextStatus === 'Pending' ? 'Not Scanned' : 'Scanned',
        scanTime: nextStatus === 'Pending' || nextStatus === 'Absent' ? '-' : (row.scanTime && row.scanTime !== '-' ? row.scanTime : fallbackTime),
      },
    }))
  }

  const handleSaveChanges = async () => {
    const rowsToSave = Object.values(editedMap)
    if (rowsToSave.length === 0) {
      notify('No unsaved changes to save.', 'warning')
      return
    }
    setSaving(true)
    try {
      await saveQrAttendanceRows({
        type: 'vanbus',
        date: applied.date,
        branchId: applied.branch,
        attendanceType: applied.attendanceType,
        rows: rowsToSave,
      })
      setSavedMap((prev) => {
        const next = { ...prev }
        for (const r of rowsToSave) next[`${r.attendanceType || applied.attendanceType}:${r.personId}`] = r
        return next
      })
      setEditedMap({})
      notify(`Saved ${rowsToSave.length} Van / Bus barcode attendance record(s).`)
    } catch (error) {
      notify(error.message || 'Unable to save Van / Bus barcode attendance.', 'error')
    } finally {
      setSaving(false)
    }
  }

  const handleExportCsv = () => {
    if (filtered.length === 0) {
      notify('No records available to export.', 'warning')
      return
    }
    downloadTableCsv(`van-barcode-attendance-${applied.date}.csv`, [
      ['Student Name', 'Admission No', 'Van Barcode', 'Class', 'Section', 'Route', 'Vehicle No', 'Stoppage', 'Type', 'Scan Time', 'Mode', 'Status'],
      ...filtered.map((r) => [r.name, r.admissionNo, r.vanBarcode, r.className, r.section, r.routeName, r.vehicleNo, r.stoppageName, r.attendanceType, r.scanTime, r.attendanceMode || 'Barcode', r.status]),
    ])
    notify('Van / Bus Barcode Attendance CSV exported.')
  }

  return (
    <div className="space-y-6">
      <ToastHost toast={toast} onClose={clearToast} />
      <PageHeader
        title="Van / Bus Barcode Attendance"
        subtitle="Track student transport pickup & drop barcode scans by route, vehicle, and stoppage"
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

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {summary.map((item) => (
          <SummaryCard key={item.label} label={item.label} value={item.value} tone={item.tone} />
        ))}
      </div>

      <form onSubmit={handleScanSubmit} className="flex flex-wrap items-center gap-3 rounded-2xl border border-sky-200/80 bg-sky-50/70 p-4 shadow-sm">
        <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wide text-sky-700">
          <ScanLine className="h-4 w-4" /> Bus Barcode Scanner ({applied.attendanceType})
        </div>
        <input
          value={scanInput}
          onChange={(e) => setScanInput(e.target.value)}
          placeholder="Scan van barcode (VAN-1001), Admission No, Roll No, or Name..."
          className="min-w-[260px] flex-1 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm outline-none focus:border-primary"
        />
        <button
          type="submit"
          disabled={scanning || !catalog.settings.transport?.enabled}
          className="inline-flex items-center gap-1.5 rounded-xl bg-primary px-4 py-2 text-xs font-semibold text-white hover:bg-primary/90 disabled:opacity-60"
        >
          <ScanLine className="h-4 w-4" /> {scanning ? 'Scanning...' : `Scan Barcode (${applied.attendanceType})`}
        </button>
      </form>

      <form onSubmit={handleSearch} className="grid grid-cols-1 gap-3 rounded-2xl border border-slate-200/80 bg-white p-4 shadow-sm md:grid-cols-3 xl:grid-cols-5">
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
        <select value={draft.route} onChange={(e) => setDraft({ ...draft, route: e.target.value })} className="rounded-xl border border-slate-200 px-3 py-2 text-sm">
          <option value="all">All Routes</option>
          {catalog.routes.map((r) => <option key={r.id} value={r.id}>{r.routeName || r.name}</option>)}
        </select>
        <select value={draft.vehicle} onChange={(e) => setDraft({ ...draft, vehicle: e.target.value })} className="rounded-xl border border-slate-200 px-3 py-2 text-sm">
          <option value="all">All Vehicles</option>
          {catalog.vehicles.map((v) => <option key={v.id} value={v.id}>{v.vehicleNo || v.registrationNo}</option>)}
        </select>
        <select value={draft.stoppage} onChange={(e) => setDraft({ ...draft, stoppage: e.target.value })} className="rounded-xl border border-slate-200 px-3 py-2 text-sm">
          <option value="all">All Stoppages</option>
          {catalog.stoppages.map((st) => <option key={st.id} value={st.id}>{st.stopName || st.name}</option>)}
        </select>
        <select value={draft.attendanceType} onChange={(e) => setDraft({ ...draft, attendanceType: e.target.value })} className="rounded-xl border border-slate-200 px-3 py-2 text-sm">
          {qrVanAttendanceTypes.map((t) => <option key={t} value={t}>{t}</option>)}
        </select>
        <input type="date" value={draft.date} onChange={(e) => setDraft({ ...draft, date: e.target.value })} className="rounded-xl border border-slate-200 px-3 py-2 text-sm" />
        <select value={draft.status} onChange={(e) => setDraft({ ...draft, status: e.target.value })} className="rounded-xl border border-slate-200 px-3 py-2 text-sm">
          <option value="all">All Status</option>
          {qrVanStatuses.map((s) => <option key={s} value={s}>{s}</option>)}
        </select>
        <div className="flex gap-2">
          <button type="submit" className="inline-flex flex-1 items-center justify-center gap-1 rounded-xl bg-primary px-3 py-2 text-sm font-semibold text-white hover:bg-primary/90">
            <Search className="h-4 w-4" /> Search
          </button>
          <button type="button" onClick={handleReset} className="inline-flex items-center justify-center rounded-xl border border-slate-200 px-3 py-2 text-slate-600 hover:bg-slate-50" title="Reset">
            <RotateCcw className="h-4 w-4" />
          </button>
        </div>
        <div className="md:col-span-3 xl:col-span-5">
          <input
            value={draft.search}
            onChange={(e) => setDraft({ ...draft, search: e.target.value })}
            placeholder="Quick search student, admission no, route, or vehicle..."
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
                <th className="px-4 py-3">Admission No</th>
                <th className="px-4 py-3">Van Barcode</th>
                <th className="px-4 py-3">Class & Section</th>
                <th className="px-4 py-3">Route</th>
                <th className="px-4 py-3">Vehicle No</th>
                <th className="px-4 py-3">Stoppage</th>
                <th className="px-4 py-3">Fee / Access</th>
                <th className="px-4 py-3">Type</th>
                <th className="px-4 py-3">Scan Time</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {visible.map((r) => (
                <tr key={`${r.attendanceType}:${r.personId}`} className="hover:bg-slate-50/70">
                  <td className="px-4 py-3"><Avatar name={r.name} photo={r.photo} /></td>
                  <td className="px-4 py-3 font-medium text-slate-900">{r.name}</td>
                  <td className="px-4 py-3 font-mono text-xs text-slate-600">{r.admissionNo}</td>
                  <td className="px-4 py-3 font-mono text-xs font-semibold text-indigo-700">{r.vanBarcode}</td>
                  <td className="px-4 py-3 text-slate-600">{r.className} ({r.section})</td>
                  <td className="px-4 py-3 text-slate-600">{r.routeName}</td>
                  <td className="px-4 py-3 font-mono text-xs text-slate-600">{r.vehicleNo}</td>
                  <td className="px-4 py-3 text-slate-600">{r.stoppageName}</td>
                  <td className="px-4 py-3">
                    <span
                      className={`inline-flex rounded-full px-2 py-0.5 text-[10px] font-bold ${r.transportAccess?.canUseTransport === false ? 'bg-rose-100 text-rose-700' : 'bg-emerald-100 text-emerald-700'}`}
                      title={r.transportAccess?.accessReason || ''}
                    >
                      {r.transportAccess?.accessStatus || 'Allowed'}
                    </span>
                  </td>
                  <td className="px-4 py-3"><span className="rounded-lg bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-700">{r.attendanceType}</span></td>
                  <td className="px-4 py-3 font-mono text-xs text-slate-600">{r.scanTime}</td>
                  <td className="px-4 py-3">
                    <select
                      value={r.status}
                      onChange={(e) => handleInlineStatus(r, e.target.value)}
                      className={`rounded-full px-2.5 py-0.5 text-xs font-semibold outline-none ${statusStyle[r.status] || 'bg-slate-100 text-slate-600'}`}
                    >
                      {qrVanStatuses.map((s) => (
                        <option key={s} value={s} disabled={applied.attendanceType !== 'Drop' && s === 'Boarded' && r.transportAccess?.canUseTransport === false}>
                          {s}{applied.attendanceType !== 'Drop' && s === 'Boarded' && r.transportAccess?.canUseTransport === false ? ' (Blocked)' : ''}
                        </option>
                      ))}
                    </select>
                  </td>
                  <td className="px-4 py-3 text-right">
                    <div className="inline-flex items-center gap-1.5">
                      <button
                        type="button"
                        disabled={scanning}
                        onClick={() => recordVanScan(r)}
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
                <tr><td colSpan={13} className="px-4 py-10 text-center text-sm text-slate-400">No Van / Bus barcode attendance records matched your filter.</td></tr>
              )}
            </tbody>
          </table>
        </div>
        <Paginator page={safePage} setPage={setPage} total={filtered.length} pageSize={PAGE_SIZE} label="records" />
      </div>

      <Modal open={!!viewRow} onClose={() => setViewRow(null)} title="Van / Bus Barcode Pass & Scan Details">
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
              <BarcodeVisual code={viewRow.vanBarcode || `VAN-${viewRow.admissionNo}`} />
            </div>
            <div className="grid grid-cols-2 gap-3 rounded-xl bg-slate-50 p-3 text-xs">
              <div><span className="text-slate-400">Route:</span> <strong className="text-slate-700">{viewRow.routeName}</strong></div>
              <div><span className="text-slate-400">Vehicle:</span> <strong className="text-slate-700">{viewRow.vehicleNo}</strong></div>
              <div><span className="text-slate-400">Stoppage:</span> <strong className="text-slate-700">{viewRow.stoppageName}</strong></div>
              <div><span className="text-slate-400">Type:</span> <strong className="text-slate-700">{viewRow.attendanceType}</strong></div>
              <div><span className="text-slate-400">Scan Time:</span> <strong className="text-slate-700">{viewRow.scanTime}</strong></div>
              <div><span className="text-slate-400">Mode / Status:</span> <strong className="text-slate-700">{viewRow.attendanceMode || 'Barcode'} · {viewRow.status}</strong></div>
            </div>
          </div>
        )}
      </Modal>
    </div>
  )
}
