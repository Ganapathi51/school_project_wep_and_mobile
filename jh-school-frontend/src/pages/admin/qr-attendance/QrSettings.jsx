import { useEffect, useState } from 'react'
import { RotateCcw, Save } from 'lucide-react'
import { PageHeader, ToastHost, useToast } from '../academic/AcademicUI'
import { defaultQrSettings } from '../../../data/qrAttendanceData'
import { fetchQrBootstrap, saveQrSettings } from '../../../data/qrAttendanceStore'

const inputCls = 'mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700 outline-none focus:border-primary'

function ToggleRow({ label, checked, onChange }) {
  return (
    <label className="flex items-center justify-between rounded-xl border border-slate-100 bg-slate-50/70 px-3 py-2.5 text-sm text-slate-700">
      <span className="font-medium">{label}</span>
      <input
        type="checkbox"
        checked={checked}
        onChange={(e) => onChange(e.target.checked)}
        className="h-4 w-4 accent-primary"
      />
    </label>
  )
}

export function QrSettings() {
  const { toast, notify, clearToast } = useToast()
  const [settings, setSettings] = useState(defaultQrSettings)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    let active = true
    fetchQrBootstrap()
      .then((data) => {
        if (!active) return
        if (data?.settings) setSettings(data.settings)
      })
      .catch((error) => {
        if (active) notify(error.message || 'Unable to load saved QR settings.', 'error')
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => { active = false }
  }, [notify])

  const updateGroup = (group, patch) => {
    setSettings((prev) => ({
      ...prev,
      [group]: { ...prev[group], ...patch },
    }))
  }

  const handleSave = async (e) => {
    e.preventDefault()
    setSaving(true)
    try {
      const result = await saveQrSettings(settings)
      if (result?.settings) setSettings(result.settings)
      notify('QR Code Attendance settings saved successfully.')
    } catch (error) {
      notify(error.message || 'Failed to save QR settings.', 'error')
    } finally {
      setSaving(false)
    }
  }

  const handleReset = async () => {
    setSaving(true)
    try {
      const result = await saveQrSettings(defaultQrSettings)
      setSettings(result?.settings || defaultQrSettings)
      notify('Settings reset to default values.', 'warning')
    } catch (error) {
      setSettings(defaultQrSettings)
      notify(error.message || 'Reset locally; server update failed.', 'error')
    } finally {
      setSaving(false)
    }
  }

  return (
    <form onSubmit={handleSave} className="space-y-6">
      <ToastHost toast={toast} onClose={clearToast} />
      <PageHeader
        title="QR Code Attendance Settings"
        subtitle="Configure QR code generation, scan rules, school hours, van/bus attendance, and employee QR schedules"
      >
        <button
          type="button"
          disabled={saving || loading}
          onClick={handleReset}
          className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-slate-600 hover:bg-slate-50 disabled:opacity-60"
        >
          <RotateCcw className="h-4 w-4" /> Reset Defaults
        </button>
        <button
          type="submit"
          disabled={saving || loading}
          className="inline-flex items-center gap-1.5 rounded-xl bg-primary px-4 py-2 text-sm font-semibold text-white shadow-sm hover:bg-primary/90 disabled:opacity-60"
        >
          <Save className="h-4 w-4" /> {saving ? 'Saving...' : 'Save Settings'}
        </button>
      </PageHeader>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <div className="space-y-3 rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm">
          <h2 className="text-sm font-bold text-slate-900">QR Generation Settings</h2>
          <ToggleRow label="Enable QR Attendance" checked={settings.qr.enabled} onChange={(v) => updateGroup('qr', { enabled: v })} />
          <div>
            <label className="text-xs font-semibold text-slate-500">QR Code Target Type</label>
            <select value={settings.qr.type} onChange={(e) => updateGroup('qr', { type: e.target.value })} className={inputCls}>
              <option value="Student">Student</option>
              <option value="Employee">Employee</option>
              <option value="Both">Both</option>
            </select>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-xs font-semibold text-slate-500">QR Code Format</label>
              <select value={settings.qr.format} onChange={(e) => updateGroup('qr', { format: e.target.value })} className={inputCls}>
                <option value="QR Code">QR Code</option>
                <option value="Barcode">Barcode</option>
              </select>
            </div>
            <div>
              <label className="text-xs font-semibold text-slate-500">QR Size</label>
              <select value={settings.qr.size} onChange={(e) => updateGroup('qr', { size: e.target.value })} className={inputCls}>
                <option value="Small">Small</option>
                <option value="Medium">Medium</option>
                <option value="Large">Large</option>
              </select>
            </div>
          </div>
          <ToggleRow label="QR Code Expiry Enabled" checked={settings.qr.expiryEnabled} onChange={(v) => updateGroup('qr', { expiryEnabled: v })} />
          {settings.qr.expiryEnabled && (
            <div>
              <label className="text-xs font-semibold text-slate-500">Expiry Days</label>
              <input
                type="number"
                min={1}
                value={settings.qr.expiryDays}
                onChange={(e) => updateGroup('qr', { expiryDays: Number(e.target.value) || 30 })}
                className={inputCls}
              />
            </div>
          )}
        </div>

        <div className="space-y-3 rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm">
          <h2 className="text-sm font-bold text-slate-900">Attendance & Duplicate Scan Rules</h2>
          <div>
            <label className="text-xs font-semibold text-slate-500">Default Attendance Status</label>
            <select value={settings.attendance.defaultStatus} onChange={(e) => updateGroup('attendance', { defaultStatus: e.target.value })} className={inputCls}>
              <option value="Present">Present</option>
              <option value="Late">Late</option>
            </select>
          </div>
          <ToggleRow label="Allow Multiple Scans Per Day" checked={settings.attendance.allowMultipleScans} onChange={(v) => updateGroup('attendance', { allowMultipleScans: v })} />
          <div>
            <label className="text-xs font-semibold text-slate-500">Duplicate Scan Handling</label>
            <select value={settings.attendance.duplicateHandling} onChange={(e) => updateGroup('attendance', { duplicateHandling: e.target.value })} className={inputCls}>
              <option value="Ignore">Ignore</option>
              <option value="Update Scan Time">Update Scan Time</option>
            </select>
          </div>
          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className="text-xs font-semibold text-slate-500">Scan Start Time</label>
              <input type="time" value={settings.attendance.startTime} onChange={(e) => updateGroup('attendance', { startTime: e.target.value })} className={inputCls} />
            </div>
            <div>
              <label className="text-xs font-semibold text-slate-500">Scan End Time</label>
              <input type="time" value={settings.attendance.endTime} onChange={(e) => updateGroup('attendance', { endTime: e.target.value })} className={inputCls} />
            </div>
            <div>
              <label className="text-xs font-semibold text-slate-500">Mark Late After</label>
              <input type="time" value={settings.attendance.lateAfter} onChange={(e) => updateGroup('attendance', { lateAfter: e.target.value })} className={inputCls} />
            </div>
          </div>
          <div className="rounded-xl border border-emerald-200/80 bg-emerald-50/50 p-3 space-y-2.5">
            <ToggleRow
              label="Require Principal Approval After Entry Time Window"
              checked={settings.attendance.entryWindowEnabled !== false}
              onChange={(v) => updateGroup('attendance', { entryWindowEnabled: v })}
            />
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="text-xs font-semibold text-slate-600">
                  Entry Window Duration (Minutes)
                </label>
                <input
                  type="number"
                  min={1}
                  max={720}
                  value={settings.attendance.entryWindowMinutes ?? 10}
                  onChange={(e) => updateGroup('attendance', { entryWindowMinutes: Math.max(1, Number(e.target.value) || 10) })}
                  className={inputCls}
                />
              </div>
              <div className="flex flex-col justify-end text-[11px] text-slate-600 pb-1">
                <span>
                  Student / QR allowed for <strong>{settings.attendance.entryWindowMinutes ?? 10} min</strong> after{' '}
                  <strong>{settings.attendance.startTime}</strong>; late teacher entries go to Principal Approval.
                </span>
              </div>
            </div>
          </div>
        </div>

        <div className="space-y-3 rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm">
          <h2 className="text-sm font-bold text-slate-900">School QR Settings</h2>
          <ToggleRow label="School QR Attendance Enabled" checked={settings.school.enabled} onChange={(v) => updateGroup('school', { enabled: v })} />
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-xs font-semibold text-slate-500">School Start Time</label>
              <input type="time" value={settings.school.startTime} onChange={(e) => updateGroup('school', { startTime: e.target.value })} className={inputCls} />
            </div>
            <div>
              <label className="text-xs font-semibold text-slate-500">School End Time</label>
              <input type="time" value={settings.school.endTime} onChange={(e) => updateGroup('school', { endTime: e.target.value })} className={inputCls} />
            </div>
          </div>
        </div>

        <div className="space-y-3 rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm">
          <h2 className="text-sm font-bold text-slate-900">Van / Bus Barcode & Employee QR Settings</h2>
          <ToggleRow label="Van / Bus Barcode Attendance Enabled" checked={settings.transport.enabled} onChange={(v) => updateGroup('transport', { enabled: v })} />
          <div className="grid grid-cols-2 gap-3">
            <ToggleRow label="Pickup Scan Active" checked={settings.transport.pickup} onChange={(v) => updateGroup('transport', { pickup: v })} />
            <ToggleRow label="Drop Scan Active" checked={settings.transport.drop} onChange={(v) => updateGroup('transport', { drop: v })} />
          </div>
          <ToggleRow label="Employee QR Attendance Enabled" checked={settings.employee.enabled} onChange={(v) => updateGroup('employee', { enabled: v })} />
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-xs font-semibold text-slate-500">Employee Check-In</label>
              <input type="time" value={settings.employee.checkIn} onChange={(e) => updateGroup('employee', { checkIn: e.target.value })} className={inputCls} />
            </div>
            <div>
              <label className="text-xs font-semibold text-slate-500">Employee Check-Out</label>
              <input type="time" value={settings.employee.checkOut} onChange={(e) => updateGroup('employee', { checkOut: e.target.value })} className={inputCls} />
            </div>
          </div>
        </div>
      </div>
    </form>
  )
}
