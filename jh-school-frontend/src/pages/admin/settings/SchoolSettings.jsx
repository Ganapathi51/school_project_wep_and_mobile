import { useEffect, useState } from 'react'
import {
  BadgeCheck,
  Building2,
  CalendarRange,
  Eye,
  GraduationCap,
  Image as ImageIcon,
  RotateCcw,
  Save,
  School,
  Users,
} from 'lucide-react'
import {
  EmptyState,
  Field,
  Modal,
  PageHeader,
  ToastHost,
  inputClass,
  selectClass,
  useToast,
} from '../academic/AcademicUI'
import { FilePreviewField, SectionCard, SettingsTabs } from './SettingsUI'
import {
  boardOptions,
  defaultSchoolSettings,
  mediumOptions,
  schoolTypeOptions,
  workingDaysOptions,
} from '../../../data/settingsData'
import {
  resetSchoolSettings,
  saveSchoolSettings,
  setCurrentSessionId,
  useSettingsStore,
} from '../../../data/settingsStore'

export function SchoolSettings() {
  const { schoolSettings, sessions, hydrated } = useSettingsStore()
  const toast = useToast()
  const [form, setForm] = useState({ ...schoolSettings })
  const [errors, setErrors] = useState({})
  const [previewOpen, setPreviewOpen] = useState(false)

  useEffect(() => {
    if (hydrated) setForm({ ...schoolSettings })
  }, [hydrated, schoolSettings])

  const set = (key, value) => {
    setForm((prev) => ({ ...prev, [key]: value }))
    setErrors((prev) => ({ ...prev, [key]: undefined }))
  }

  const currentSession = sessions.find((session) => session.id === form.currentSession)

  const handleSave = () => {
    const nextErrors = {}
    if (!form.schoolName.trim()) nextErrors.schoolName = 'School name is required'
    if (!form.schoolEmail.trim()) nextErrors.schoolEmail = 'School email is required'
    if (!form.schoolPhone.trim()) nextErrors.schoolPhone = 'School phone is required'
    setErrors(nextErrors)
    if (Object.keys(nextErrors).length) {
      toast.show('Please complete the required school details', 'error')
      return
    }
    saveSchoolSettings(form)
    if (form.currentSession) setCurrentSessionId(form.currentSession)
    toast.show('School settings saved successfully')
  }

  const handleReset = () => {
    resetSchoolSettings()
    setForm({ ...defaultSchoolSettings })
    setErrors({})
    toast.show('School settings restored to defaults', 'warning')
  }

  const preview = () => {
    if (!form.schoolName.trim()) {
      toast.show('Add a school name before previewing', 'error')
      return
    }
    setPreviewOpen(true)
  }

  return (
    <div className="mx-auto max-w-7xl space-y-4">
      <ToastHost toasts={toast.toasts} remove={toast.remove} />
      <PageHeader icon={School} title="School Settings" subtitle="Manage institution profile, branding assets and academic identity">
        <button type="button" onClick={preview} className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50">
          <Eye className="h-4 w-4" /> Preview School
        </button>
        <button type="button" onClick={handleReset} className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50">
          <RotateCcw className="h-4 w-4" /> Reset
        </button>
        <button type="button" onClick={handleSave} className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-800 px-3.5 py-2 text-xs font-bold text-white hover:bg-emerald-700">
          <Save className="h-4 w-4" /> Save Changes
        </button>
      </PageHeader>

      <SettingsTabs />

      <SectionCard icon={Building2} title="School Information" description="Primary institution identity and location details.">
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          <Field label="School Name" required error={errors.schoolName}>
            <input className={inputClass} value={form.schoolName} onChange={(e) => set('schoolName', e.target.value)} />
          </Field>
          <Field label="School Code">
            <input className={inputClass} value={form.schoolCode} onChange={(e) => set('schoolCode', e.target.value)} />
          </Field>
          <Field label="School Email" required error={errors.schoolEmail}>
            <input className={inputClass} value={form.schoolEmail} onChange={(e) => set('schoolEmail', e.target.value)} />
          </Field>
          <Field label="School Phone Number" required error={errors.schoolPhone}>
            <input className={inputClass} value={form.schoolPhone} onChange={(e) => set('schoolPhone', e.target.value)} />
          </Field>
          <Field label="Alternate Phone Number">
            <input className={inputClass} value={form.alternatePhone} onChange={(e) => set('alternatePhone', e.target.value)} />
          </Field>
          <Field label="Website">
            <input className={inputClass} value={form.website} onChange={(e) => set('website', e.target.value)} />
          </Field>
          <div className="sm:col-span-2 lg:col-span-3">
            <Field label="School Address">
              <textarea rows={2} className={inputClass} value={form.address} onChange={(e) => set('address', e.target.value)} />
            </Field>
          </div>
          <Field label="City">
            <input className={inputClass} value={form.city} onChange={(e) => set('city', e.target.value)} />
          </Field>
          <Field label="State">
            <input className={inputClass} value={form.state} onChange={(e) => set('state', e.target.value)} />
          </Field>
          <Field label="Country">
            <input className={inputClass} value={form.country} onChange={(e) => set('country', e.target.value)} />
          </Field>
          <Field label="PIN Code">
            <input className={inputClass} value={form.pinCode} onChange={(e) => set('pinCode', e.target.value)} />
          </Field>
        </div>
      </SectionCard>

      <SectionCard icon={GraduationCap} title="Academic Information" description="Board, medium and session configuration for the institution.">
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          <Field label="School Type">
            <select className={selectClass} value={form.schoolType} onChange={(e) => set('schoolType', e.target.value)}>
              {schoolTypeOptions.map((option) => <option key={option}>{option}</option>)}
            </select>
          </Field>
          <Field label="Board / Affiliation">
            <select className={selectClass} value={form.board} onChange={(e) => set('board', e.target.value)}>
              {boardOptions.map((option) => <option key={option}>{option}</option>)}
            </select>
          </Field>
          <Field label="Medium of Instruction">
            <select className={selectClass} value={form.medium} onChange={(e) => set('medium', e.target.value)}>
              {mediumOptions.map((option) => <option key={option}>{option}</option>)}
            </select>
          </Field>
          <Field label="Established Year">
            <input className={inputClass} value={form.establishedYear} onChange={(e) => set('establishedYear', e.target.value)} />
          </Field>
          <Field label="Current Academic Session" hint={currentSession?.isCurrent ? 'Marked as current in Session Settings' : 'Select from available academic sessions'}>
            <select className={selectClass} value={form.currentSession} onChange={(e) => set('currentSession', e.target.value)}>
              <option value="">Select session</option>
              {sessions.map((session) => (
                <option key={session.id} value={session.id}>
                  {session.name} {session.isCurrent ? '(Current)' : ''}
                </option>
              ))}
            </select>
          </Field>
          <Field label="School Working Days">
            <select className={selectClass} value={form.workingDays} onChange={(e) => set('workingDays', e.target.value)}>
              {workingDaysOptions.map((option) => <option key={option}>{option}</option>)}
            </select>
          </Field>
        </div>
      </SectionCard>

      <SectionCard icon={ImageIcon} title="School Branding" description="Upload logos, signatures and stamps used on documents.">
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          <FilePreviewField label="School Logo" value={form.logo} onFile={(url) => set('logo', url)} onClear={() => set('logo', '')} />
          <FilePreviewField label="School Header Logo" value={form.headerLogo} onFile={(url) => set('headerLogo', url)} onClear={() => set('headerLogo', '')} />
          <FilePreviewField label="Principal Signature" value={form.principalSignature} onFile={(url) => set('principalSignature', url)} onClear={() => set('principalSignature', '')} hint="PNG with transparent background recommended." />
          <FilePreviewField label="School Stamp" value={form.schoolStamp} onFile={(url) => set('schoolStamp', url)} onClear={() => set('schoolStamp', '')} hint="Square image up to 2 MB." />
          <FilePreviewField label="School Banner" value={form.schoolBanner} onFile={(url) => set('schoolBanner', url)} onClear={() => set('schoolBanner', '')} hint="Wide banner, at least 1200px." />
        </div>
      </SectionCard>

      <SectionCard icon={Users} title="Contact Information" description="Primary points of contact for the school.">
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <Field label="Principal Name">
            <input className={inputClass} value={form.principalName} onChange={(e) => set('principalName', e.target.value)} />
          </Field>
          <Field label="Contact Person">
            <input className={inputClass} value={form.contactPerson} onChange={(e) => set('contactPerson', e.target.value)} />
          </Field>
          <Field label="Contact Email">
            <input className={inputClass} value={form.contactEmail} onChange={(e) => set('contactEmail', e.target.value)} />
          </Field>
          <Field label="Contact Number">
            <input className={inputClass} value={form.contactNumber} onChange={(e) => set('contactNumber', e.target.value)} />
          </Field>
        </div>
      </SectionCard>

      <SectionCard icon={BadgeCheck} title="Other Information" description="Supplementary school details used in reports and documents.">
        <div className="grid gap-3 sm:grid-cols-2">
          <div className="sm:col-span-2">
            <Field label="School Description">
              <textarea rows={3} className={inputClass} value={form.description} onChange={(e) => set('description', e.target.value)} />
            </Field>
          </div>
          <Field label="School Motto">
            <input className={inputClass} value={form.motto} onChange={(e) => set('motto', e.target.value)} />
          </Field>
          <Field label="School Registration Number">
            <input className={inputClass} value={form.registrationNumber} onChange={(e) => set('registrationNumber', e.target.value)} />
          </Field>
        </div>
        <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-4">
          <p className="text-[10px] text-slate-400">Branding previews update instantly as files are selected.</p>
          <div className="flex gap-2">
            <button type="button" onClick={handleReset} className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 px-3.5 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50">
              <RotateCcw className="h-4 w-4" /> Reset
            </button>
            <button type="button" onClick={handleSave} className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-800 px-4 py-2 text-xs font-bold text-white hover:bg-emerald-700">
              <Save className="h-4 w-4" /> Save Changes
            </button>
          </div>
        </div>
      </SectionCard>

      <Modal
        open={previewOpen}
        onClose={() => setPreviewOpen(false)}
        title="School Information Preview"
        subtitle="How the institution profile appears on documents"
        icon={CalendarRange}
        size="lg"
        footer={<button type="button" onClick={() => setPreviewOpen(false)} className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-bold text-slate-600 hover:bg-slate-50">Close</button>}
      >
        {!form.schoolName.trim() ? (
          <EmptyState title="Nothing to preview" description="Add school information first." />
        ) : (
          <div className="overflow-hidden rounded-xl border border-slate-200">
            {form.schoolBanner && <img src={form.schoolBanner} alt="School banner" className="h-32 w-full object-cover" />}
            <div className="space-y-3 bg-white p-4">
              <div className="flex items-center gap-3">
                {form.logo && <img src={form.logo} alt="Logo" className="h-16 w-16 rounded-xl border border-slate-200 bg-white object-contain p-1" />}
                <div>
                  <h3 className="text-base font-bold text-slate-900">{form.schoolName}</h3>
                  <p className="text-[11px] text-slate-500">{form.motto}</p>
                  <p className="text-[10px] text-slate-400">{form.registrationNumber}</p>
                </div>
              </div>
              <div className="grid gap-2 text-[11px] text-slate-600 sm:grid-cols-2">
                <p><span className="font-bold">Code:</span> {form.schoolCode}</p>
                <p><span className="font-bold">Type:</span> {form.schoolType}</p>
                <p><span className="font-bold">Board:</span> {form.board}</p>
                <p><span className="font-bold">Medium:</span> {form.medium}</p>
                <p><span className="font-bold">Session:</span> {currentSession ? currentSession.name : '—'}</p>
                <p><span className="font-bold">Working Days:</span> {form.workingDays}</p>
                <p className="sm:col-span-2"><span className="font-bold">Address:</span> {form.address}, {form.city}, {form.state} – {form.pinCode}, {form.country}</p>
                <p><span className="font-bold">Phone:</span> {form.schoolPhone}</p>
                <p><span className="font-bold">Email:</span> {form.schoolEmail}</p>
                <p><span className="font-bold">Principal:</span> {form.principalName}</p>
                <p><span className="font-bold">Website:</span> {form.website}</p>
              </div>
              {form.description && <p className="rounded-lg bg-slate-50 p-3 text-[11px] leading-relaxed text-slate-600">{form.description}</p>}
            </div>
          </div>
        )}
      </Modal>
    </div>
  )
}
