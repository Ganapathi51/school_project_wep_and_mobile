import { useEffect, useState } from 'react'
import {
  Building2,
  Globe2,
  Image as ImageIcon,
  LayoutGrid,
  Mail,
  Palette,
  RotateCcw,
  Save,
  Settings,
  SlidersHorizontal,
  Trash2,
  Upload,
  Volume2,
} from 'lucide-react'
import {
  NOTIFICATION_SOUND_PRESETS,
  playNotificationSound,
  readCustomAudioFile,
  saveSoundSettings,
} from '../../../lib/notificationSound'
import {
  Field,
  Modal,
  PageHeader,
  ToastHost,
  inputClass,
  selectClass,
  useToast,
} from '../academic/AcademicUI'
import { ColorField, FilePreviewField, SectionCard, SettingsTabs, Toggle } from './SettingsUI'
import {
  currencyOptions,
  dateFormatOptions,
  dashboardLayoutOptions,
  defaultGlobalSettings,
  languageOptions,
  numberFormatOptions,
  sidebarThemeOptions,
  themeOptions,
  timeFormatOptions,
  timeZoneOptions,
} from '../../../data/settingsData'
import { resetGlobalSettings, saveGlobalSettings, useSettingsStore } from '../../../data/settingsStore'

export function GlobalSettings() {
  const { globalSettings, hydrated } = useSettingsStore()
  const toast = useToast()
  const [form, setForm] = useState({ ...globalSettings })
  const [errors, setErrors] = useState({})
  const [previewOpen, setPreviewOpen] = useState(false)

  useEffect(() => {
    if (hydrated) setForm({ ...globalSettings })
  }, [hydrated, globalSettings])

  const set = (key, value) => {
    setForm((prev) => ({ ...prev, [key]: value }))
    setErrors((prev) => ({ ...prev, [key]: undefined }))
  }

  const handleSave = () => {
    const nextErrors = {}
    if (!form.applicationName.trim()) nextErrors.applicationName = 'Application name is required'
    if (!form.applicationUrl.trim()) nextErrors.applicationUrl = 'Application URL is required'
    if (!form.supportEmail.trim()) nextErrors.supportEmail = 'Support email is required'
    setErrors(nextErrors)
    if (Object.keys(nextErrors).length) {
      toast.show('Please fix the highlighted fields before saving', 'error')
      return
    }
    saveGlobalSettings(form)
    saveSoundSettings(
      {
        homeworkNotificationsEnabled: form.notifications !== false,
        soundPreset: form.defaultHomeworkSoundPreset || 'warm_chime',
        customSoundName: form.customNotificationSoundName || '',
        customSoundData: form.customNotificationSoundData || '',
      },
      { applyAsDefault: true },
    ).catch(() => {})
    toast.show('Global settings saved successfully')
  }

  const handleSoundUpload = async (event) => {
    const file = event.target.files?.[0]
    event.target.value = ''
    if (!file) return
    try {
      const uploaded = await readCustomAudioFile(file)
      setForm((prev) => ({
        ...prev,
        defaultHomeworkSoundPreset: 'custom',
        customNotificationSoundName: uploaded.name,
        customNotificationSoundData: uploaded.dataUrl,
      }))
      toast.show(`Loaded custom sound: ${uploaded.name}`)
    } catch (err) {
      toast.show(err?.message || 'Unable to load custom sound file', 'error')
    }
  }

  const handleReset = () => {
    resetGlobalSettings()
    setForm({ ...defaultGlobalSettings })
    setErrors({})
    toast.show('Global settings restored to defaults', 'warning')
  }

  const previewLogo = () => {
    if (!form.logo && !form.favicon) {
      toast.show('Upload a logo or favicon to preview', 'error')
      return
    }
    setPreviewOpen(true)
  }

  return (
    <div className="mx-auto max-w-7xl space-y-4">
      <ToastHost toasts={toast.toasts} remove={toast.remove} />
      <PageHeader icon={Settings} title="Global Settings" subtitle="Configure application-wide branding, localization and system preferences">
        <button
          type="button"
          onClick={previewLogo}
          className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50"
        >
          <ImageIcon className="h-4 w-4" /> Preview Logo
        </button>
        <button
          type="button"
          onClick={handleReset}
          className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50"
        >
          <RotateCcw className="h-4 w-4" /> Reset
        </button>
        <button
          type="button"
          onClick={handleSave}
          className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-800 px-3.5 py-2 text-xs font-bold text-white hover:bg-emerald-700"
        >
          <Save className="h-4 w-4" /> Save Settings
        </button>
      </PageHeader>

      <SettingsTabs />

      <SectionCard icon={Building2} title="General Configuration" description="Core identity and regional defaults for the ERP.">
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          <Field label="Application Name" required error={errors.applicationName}>
            <input className={inputClass} value={form.applicationName} onChange={(e) => set('applicationName', e.target.value)} />
          </Field>
          <Field label="Application Title">
            <input className={inputClass} value={form.applicationTitle} onChange={(e) => set('applicationTitle', e.target.value)} />
          </Field>
          <Field label="Application URL" required error={errors.applicationUrl}>
            <input className={inputClass} value={form.applicationUrl} onChange={(e) => set('applicationUrl', e.target.value)} />
          </Field>
          <FilePreviewField label="School Logo" value={form.logo} onFile={(url) => set('logo', url)} onClear={() => set('logo', '')} />
          <FilePreviewField label="Favicon" value={form.favicon} onFile={(url) => set('favicon', url)} onClear={() => set('favicon', '')} />
          <Field label="Default Language">
            <select className={selectClass} value={form.defaultLanguage} onChange={(e) => set('defaultLanguage', e.target.value)}>
              {languageOptions.map((option) => <option key={option}>{option}</option>)}
            </select>
          </Field>
          <Field label="Default Time Zone">
            <select className={selectClass} value={form.defaultTimeZone} onChange={(e) => set('defaultTimeZone', e.target.value)}>
              {timeZoneOptions.map((option) => <option key={option}>{option}</option>)}
            </select>
          </Field>
          <Field label="Date Format">
            <select className={selectClass} value={form.dateFormat} onChange={(e) => set('dateFormat', e.target.value)}>
              {dateFormatOptions.map((option) => <option key={option}>{option}</option>)}
            </select>
          </Field>
          <Field label="Time Format">
            <select className={selectClass} value={form.timeFormat} onChange={(e) => set('timeFormat', e.target.value)}>
              {timeFormatOptions.map((option) => <option key={option}>{option}</option>)}
            </select>
          </Field>
        </div>
      </SectionCard>

      <SectionCard icon={Palette} title="Appearance Settings" description="Theme colours and dashboard presentation options.">
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          <Field label="Application Theme">
            <select className={selectClass} value={form.theme} onChange={(e) => set('theme', e.target.value)}>
              {themeOptions.map((option) => <option key={option}>{option}</option>)}
            </select>
          </Field>
          <ColorField label="Primary Color" value={form.primaryColor} onChange={(value) => set('primaryColor', value)} />
          <ColorField label="Secondary Color" value={form.secondaryColor} onChange={(value) => set('secondaryColor', value)} />
          <Field label="Sidebar Theme">
            <select className={selectClass} value={form.sidebarTheme} onChange={(e) => set('sidebarTheme', e.target.value)}>
              {sidebarThemeOptions.map((option) => <option key={option}>{option}</option>)}
            </select>
          </Field>
          <Field label="Dashboard Layout">
            <select className={selectClass} value={form.dashboardLayout} onChange={(e) => set('dashboardLayout', e.target.value)}>
              {dashboardLayoutOptions.map((option) => <option key={option}>{option}</option>)}
            </select>
          </Field>
          <Toggle
            label="Enable Dark Mode"
            description="Apply a dark palette across the admin panel."
            checked={form.darkMode}
            onChange={(value) => set('darkMode', value)}
          />
        </div>
      </SectionCard>

      <SectionCard icon={Globe2} title="Localization Settings" description="Currency and number formatting used in fees and accounting.">
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          <Field label="Currency Type">
            <select className={selectClass} value={form.currencyType} onChange={(e) => set('currencyType', e.target.value)}>
              {currencyOptions.map((option) => <option key={option}>{option}</option>)}
            </select>
          </Field>
          <Field label="Currency Symbol">
            <input className={inputClass} value={form.currencySymbol} onChange={(e) => set('currencySymbol', e.target.value)} />
          </Field>
          <Field label="Currency Position">
            <select className={selectClass} value={form.currencyPosition} onChange={(e) => set('currencyPosition', e.target.value)}>
              <option>Before</option>
              <option>After</option>
            </select>
          </Field>
          <Field label="Number Format">
            <select className={selectClass} value={form.numberFormat} onChange={(e) => set('numberFormat', e.target.value)}>
              {numberFormatOptions.map((option) => <option key={option}>{option}</option>)}
            </select>
          </Field>
          <Field label="Language">
            <select className={selectClass} value={form.language} onChange={(e) => set('language', e.target.value)}>
              {languageOptions.map((option) => <option key={option}>{option}</option>)}
            </select>
          </Field>
        </div>
      </SectionCard>

      <SectionCard icon={SlidersHorizontal} title="System Preferences" description="Notification, maintenance and logging behaviour.">
        <div className="grid gap-3 sm:grid-cols-2">
          <Toggle label="Enable Notifications" description="Show in-app alerts and reminder banners." checked={form.notifications} onChange={(value) => set('notifications', value)} />
          <Toggle label="Enable Maintenance Mode" description="Display a maintenance notice on the public website." checked={form.maintenanceMode} onChange={(value) => set('maintenanceMode', value)} />
          <Toggle label="Enable Application Logs" description="Record admin activity for audit purposes." checked={form.applicationLogs} onChange={(value) => set('applicationLogs', value)} />
          <Field label="Default Pagination Limit">
            <select className={selectClass} value={form.paginationLimit} onChange={(e) => set('paginationLimit', e.target.value)}>
              {['5', '10', '25', '50', '100'].map((option) => <option key={option} value={option}>{option} records / page</option>)}
            </select>
          </Field>
          <Field label="Homework Notification Sound">
            <div className="flex gap-2">
              <select
                className={selectClass}
                value={form.defaultHomeworkSoundPreset || 'warm_chime'}
                onChange={(e) => set('defaultHomeworkSoundPreset', e.target.value)}
              >
                {NOTIFICATION_SOUND_PRESETS.map((preset) => (
                  <option key={preset.id} value={preset.id}>{preset.label}</option>
                ))}
              </select>
              <button
                type="button"
                onClick={() =>
                  playNotificationSound(
                    {
                      homeworkNotificationsEnabled: true,
                      soundPreset: form.defaultHomeworkSoundPreset || 'warm_chime',
                      customSoundName: form.customNotificationSoundName || '',
                      customSoundData: form.customNotificationSoundData || '',
                    },
                    form.defaultHomeworkSoundPreset || 'warm_chime',
                  )
                }
                className="inline-flex shrink-0 items-center gap-1 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50"
              >
                <Volume2 className="h-3.5 w-3.5 text-emerald-700" /> Test
              </button>
            </div>
          </Field>
          <Field label="Custom Notification Audio (MP3, WAV, OGG - max 1 MB)">
            <div className="flex flex-wrap items-center gap-2">
              <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-dashed border-slate-300 bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100">
                <Upload className="h-3.5 w-3.5 text-emerald-700" />
                <span>{form.customNotificationSoundName ? 'Replace Audio' : 'Upload Custom Sound'}</span>
                <input type="file" accept="audio/*,.mp3,.wav,.ogg,.m4a,.aac" className="hidden" onChange={handleSoundUpload} />
              </label>
              {form.customNotificationSoundName && (
                <div className="inline-flex items-center gap-2 rounded-lg border border-emerald-200 bg-emerald-50 px-2.5 py-1.5 text-[11px] font-semibold text-emerald-900">
                  <span className="max-w-[160px] truncate">{form.customNotificationSoundName}</span>
                  <button
                    type="button"
                    onClick={() =>
                      setForm((prev) => ({
                        ...prev,
                        customNotificationSoundName: '',
                        customNotificationSoundData: '',
                        defaultHomeworkSoundPreset: prev.defaultHomeworkSoundPreset === 'custom' ? 'warm_chime' : prev.defaultHomeworkSoundPreset,
                      }))
                    }
                    className="text-rose-600 hover:text-rose-700"
                    title="Remove custom audio"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              )}
            </div>
          </Field>
        </div>
      </SectionCard>

      <SectionCard icon={Mail} title="Contact Information" description="Support channels shown to staff and parents.">
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          <Field label="Support Email" required error={errors.supportEmail}>
            <input className={inputClass} value={form.supportEmail} onChange={(e) => set('supportEmail', e.target.value)} />
          </Field>
          <Field label="Support Phone">
            <input className={inputClass} value={form.supportPhone} onChange={(e) => set('supportPhone', e.target.value)} />
          </Field>
          <Field label="Website URL">
            <input className={inputClass} value={form.website} onChange={(e) => set('website', e.target.value)} />
          </Field>
        </div>
        <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-4">
          <p className="text-[10px] text-slate-400">Changes are persisted to the MySQL database.</p>
          <div className="flex gap-2">
            <button type="button" onClick={handleReset} className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 px-3.5 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50">
              <RotateCcw className="h-4 w-4" /> Reset Settings
            </button>
            <button type="button" onClick={handleSave} className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-800 px-4 py-2 text-xs font-bold text-white hover:bg-emerald-700">
              <Save className="h-4 w-4" /> Save Settings
            </button>
          </div>
        </div>
      </SectionCard>

      <Modal
        open={previewOpen}
        onClose={() => setPreviewOpen(false)}
        title="Brand Preview"
        subtitle="Preview of the uploaded application branding"
        icon={LayoutGrid}
        size="sm"
        footer={<button type="button" onClick={() => setPreviewOpen(false)} className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-bold text-slate-600 hover:bg-slate-50">Close</button>}
      >
        <div className="space-y-4 text-center">
          <div className="flex items-center justify-center gap-4">
            {form.logo && <img src={form.logo} alt="School logo" className="h-20 w-20 rounded-2xl border border-slate-200 bg-white object-contain p-2" />}
            {form.favicon && <img src={form.favicon} alt="Favicon" className="h-10 w-10 rounded-lg border border-slate-200 bg-white object-contain p-1" />}
          </div>
          <div>
            <p className="text-sm font-bold text-slate-900">{form.applicationName}</p>
            <p className="text-[11px] text-slate-500">{form.applicationTitle}</p>
          </div>
          <div className="rounded-xl bg-slate-50 p-3 text-left text-[11px] text-slate-600">
            <p><span className="font-bold">URL:</span> {form.applicationUrl}</p>
            <p className="mt-1"><span className="font-bold">Language:</span> {form.defaultLanguage} · <span className="font-bold">Theme:</span> {form.theme}</p>
            <p className="mt-1"><span className="font-bold">Currency:</span> {form.currencySymbol} ({form.currencyPosition})</p>
          </div>
        </div>
      </Modal>
    </div>
  )
}
