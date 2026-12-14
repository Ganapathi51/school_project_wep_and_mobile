import { useEffect, useMemo, useState } from 'react'
import {
  CheckCircle2,
  ChevronDown,
  Copy,
  FileArchive,
  Info,
  School,
  Send,
  Ticket,
  UserRound,
  Users,
} from 'lucide-react'
import { PageHero } from '../components/PageHero'
import { Button } from '../components/ui/button'
import {
  Field,
  inputClass,
  selectClass,
  textareaClass,
} from '../components/ui/form'
import { Reveal } from '../components/ui/reveal'
import {
  bloodGroupOptions,
  genderOptions,
  schemeOptions,
} from '../data/admission'
import { isValidMobile10Digits, parseJsonResponse, sanitizeMobile10Digits } from '../lib/utils'

const formatDate = (date) => {
  const day = String(date.getDate()).padStart(2, '0')
  const month = String(date.getMonth() + 1).padStart(2, '0')
  return `${day}-${month}-${date.getFullYear()}`
}

const initialState = {
  branchId: '',
  schoolName: '',
  classId: '',
  studentClass: '',
  sectionId: '',
  section: '',
  admissionDate: formatDate(new Date()),
  scheme: 'REGULAR',
  firstName: '',
  lastName: '',
  gender: '',
  birthday: '',
  bloodGroup: '',
  contactNo: '',
  email: '',
  motherTongue: '',
  religion: '',
  caste: '',
  presentAddress: '',
  permanentAddress: '',
  city: '',
  state: '',
  studentPhoto: '',
  guardianName: '',
  guardianRelation: '',
  fatherName: '',
  motherName: '',
  documents: '',
}

function SectionTitle({ icon: Icon, children }) {
  return (
    <div className="mt-10 flex items-center gap-3 border-b border-forest/10 pb-3 first:mt-0">
      <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-50 text-emerald">
        <Icon className="h-4 w-4" aria-hidden="true" />
      </span>
      <h3 className="font-display text-2xl font-semibold text-forest">
        {children}
      </h3>
    </div>
  )
}

function Select({ id, name, value, onChange, children, required, disabled }) {
  return (
    <div className="relative">
      <select
        id={id}
        name={name}
        value={value}
        onChange={onChange}
        disabled={disabled}
        className={selectClass}
        required={required}
      >
        {children}
      </select>
      <ChevronDown
        className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted"
        aria-hidden="true"
      />
    </div>
  )
}

const ONLINE_TOKEN_STORAGE_KEY = 'jh_last_online_admission_token'

export function Admission() {
  const [form, setForm] = useState(initialState)
  const [academicOptions, setAcademicOptions] = useState({ branches: [], classes: [], sections: [], categories: [] })
  const [optionsLoading, setOptionsLoading] = useState(true)
  const [photoPreview, setPhotoPreview] = useState(null)
  const [error, setError] = useState('')
  const [status, setStatus] = useState('')
  const [submittedToken, setSubmittedToken] = useState(() => {
    try {
      const saved = sessionStorage.getItem(ONLINE_TOKEN_STORAGE_KEY)
      return saved ? JSON.parse(saved) : null
    } catch {
      return null
    }
  })
  const [tokenCopied, setTokenCopied] = useState(false)

  useEffect(() => {
    let active = true
    setOptionsLoading(true)
    fetch('/api/admissions/public-options')
      .then((res) => parseJsonResponse(res, 'Unable to load classes and sections.'))
      .then((data) => {
        if (!active || !data) return
        const branches = Array.isArray(data.branches) ? data.branches : []
        const classes = Array.isArray(data.classes) ? data.classes : []
        const sections = Array.isArray(data.sections) ? data.sections : []
        const categories = Array.isArray(data.categories) ? data.categories : []
        setAcademicOptions({ branches, classes, sections, categories })
        if (branches.length > 0) {
          setForm((prev) => ({
            ...prev,
            branchId: prev.branchId || String(branches[0].id),
            schoolName: prev.schoolName || String(branches[0].name),
          }))
        }
      })
      .catch(() => {})
      .finally(() => {
        if (active) setOptionsLoading(false)
      })
    return () => { active = false }
  }, [])

  const branchClasses = useMemo(
    () => academicOptions.classes.filter((cls) => !form.branchId || String(cls.branchId) === String(form.branchId)),
    [academicOptions.classes, form.branchId],
  )

  const classSections = useMemo(() => {
    if (!form.classId) return []
    return academicOptions.sections.filter(
      (sec) =>
        (!form.branchId || String(sec.branchId) === String(form.branchId)) &&
        String(sec.classId) === String(form.classId),
    )
  }, [academicOptions.sections, form.branchId, form.classId])

  const branchSchemes = useMemo(() => {
    const names = academicOptions.categories
      .filter((c) => !form.branchId || String(c.branchId) === String(form.branchId))
      .map((c) => c.name)
      .filter(Boolean)
    return names.length ? [...new Set(names)] : schemeOptions
  }, [academicOptions.categories, form.branchId])

  const handleBranchChange = (event) => {
    const nextBranchId = event.target.value
    const branchObj = academicOptions.branches.find((b) => String(b.id) === String(nextBranchId))
    setForm((current) => ({
      ...current,
      branchId: nextBranchId,
      schoolName: branchObj?.name || current.schoolName,
      classId: '',
      studentClass: '',
      sectionId: '',
      section: '',
    }))
    setError('')
    setStatus('')
  }

  const handleClassSelectChange = (event) => {
    const nextClassId = event.target.value
    const clsObj = branchClasses.find((c) => String(c.id) === String(nextClassId))
    const matchingSections = academicOptions.sections.filter(
      (sec) =>
        (!form.branchId || String(sec.branchId) === String(form.branchId)) &&
        String(sec.classId) === String(nextClassId),
    )
    setForm((current) => ({
      ...current,
      classId: nextClassId,
      studentClass: clsObj?.name || '',
      sectionId: matchingSections.length > 0 ? 'auto' : '',
      section: matchingSections.length > 0 ? 'auto' : '',
    }))
    setError('')
    setStatus('')
  }

  const handleSectionSelectChange = (event) => {
    const nextSectionId = event.target.value
    if (nextSectionId === 'auto') {
      setForm((current) => ({
        ...current,
        sectionId: 'auto',
        section: 'auto',
      }))
      setError('')
      setStatus('')
      return
    }
    const secObj = classSections.find((s) => String(s.id) === String(nextSectionId))
    setForm((current) => ({
      ...current,
      sectionId: nextSectionId,
      section: secObj?.name || '',
    }))
    setError('')
    setStatus('')
  }

  const handleChange = (event) => {
    const { name, value } = event.target
    const nextValue = name === 'contactNo' ? sanitizeMobile10Digits(value) : value
    setForm((current) => ({ ...current, [name]: nextValue }))
    setError('')
    setStatus('')
  }

  const handleFile = (event) => {
    const { name, files } = event.target
    if (files && files[0]) {
      setForm((current) => ({
        ...current,
        [name]: files[0].name,
      }))
      if (name === 'studentPhoto') {
        setPhotoPreview(URL.createObjectURL(files[0]))
      }
    }
    setError('')
    setStatus('')
  }

  const handleSubmit = async (event) => {
    event.preventDefault()

    const requiredFields = {
      Branch: form.branchId,
      Class: form.classId,
      Section: form.sectionId,
      'First Name': form.firstName,
      'Last Name': form.lastName,
      Gender: form.gender,
      'Date of Birth': form.birthday,
      'Contact No': form.contactNo,
      'Permanent Address': form.permanentAddress,
      'Father Name': form.fatherName,
      'Mother Name': form.motherName,
    }

    const missing = Object.entries(requiredFields)
      .filter(([, value]) => !String(value || '').trim())
      .map(([label]) => label)

    if (missing.length > 0) {
      setError(`Please complete the required fields: ${missing.join(', ')}.`)
      return
    }
    if (!isValidMobile10Digits(form.contactNo)) {
      setError('Contact No must be a valid 10-digit mobile number.')
      return
    }

    try {
      const response = await fetch('/api/admissions/online', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(form),
      })
      const contentType = response.headers.get('content-type') || ''
      if (!contentType.includes('application/json')) {
        throw new Error('The admission service is unavailable. Please try again later.')
      }
      const text = await response.text()
      const result = text ? JSON.parse(text) : {}
      if (!response.ok) throw new Error(result.message || 'Could not submit your application.')
      const receipt = {
        tokenNumber: result.tokenNumber || result.application?.tokenNumber || '',
        registerNo: result.registerNo || result.application?.registerNo || '',
        name: result.application?.name || `${form.firstName.trim()} ${form.lastName.trim()}`,
        branchName: result.application?.branchName || form.schoolName || '',
        classApplied: result.application?.classApplied || form.studentClass || '',
        section: result.application?.section || result.section || (form.section === 'auto' ? '' : form.section),
        admissionDate: result.application?.admissionDate || form.admissionDate || '',
      }
      setSubmittedToken(receipt)
      setTokenCopied(false)
      try {
        sessionStorage.setItem(ONLINE_TOKEN_STORAGE_KEY, JSON.stringify(receipt))
      } catch {
        // Ignore session storage errors
      }
      setStatus(
        receipt.tokenNumber
          ? `Application submitted. Token No: ${receipt.tokenNumber}${receipt.section ? ` · Assigned Section: ${receipt.classApplied} - ${receipt.section}` : ''} (Reference No: ${receipt.registerNo}).`
          : `Application submitted. Your reference number is ${receipt.registerNo}. The school will contact you.`,
      )
      setError('')
      const defaultBranch = academicOptions.branches[0]
      setForm({
        ...initialState,
        branchId: defaultBranch ? String(defaultBranch.id) : '',
        schoolName: defaultBranch ? String(defaultBranch.name) : '',
      })
      setPhotoPreview(null)
    } catch (submitError) {
      setError(submitError.message)
    }
  }

  return (
    <>
      <PageHero title="Online Admission" current="Online Admission" />

      <section className="section-space">
        <div className="container-site max-w-5xl">
          <Reveal>
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <h2 className="font-display text-3xl font-semibold leading-tight text-forest sm:text-4xl">
                  Make An Admission
                </h2>
                <p className="mt-1 text-xs text-muted">
                  Academic Year 2026–2027 Registration Portal
                </p>
              </div>
              <span className="inline-flex items-center gap-1.5 rounded-full border border-gold/40 bg-gold-50 px-4 py-1.5 text-[11px] font-semibold uppercase tracking-[0.16em] text-gold-700">
                <span className="h-2 w-2 rounded-full bg-gold animate-pulse" />
                Admissions Open
              </span>
            </div>

            {/* Application Steps Indicator */}
            {submittedToken?.tokenNumber && (
              <div
                role="status"
                className="mt-6 rounded-3xl border-2 border-emerald-500/40 bg-emerald-50/90 p-5 sm:p-6 shadow-md"
              >
                <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                  <div className="flex items-start gap-3.5">
                    <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-emerald text-cream shadow-sm">
                      <Ticket className="h-5 w-5" aria-hidden="true" />
                    </span>
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="inline-flex items-center gap-1 text-xs font-bold uppercase tracking-wider text-emerald">
                          <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                          Online Admission Token Generated
                        </span>
                      </div>
                      <p className="mt-1 font-mono text-2xl sm:text-3xl font-extrabold tracking-wide text-forest">
                        {submittedToken.tokenNumber}
                      </p>
                      <p className="mt-1 text-xs text-forest/80">
                        Reference No: <strong className="font-mono">{submittedToken.registerNo}</strong>
                        {submittedToken.name ? ` · Applicant: ${submittedToken.name}` : ''}
                        {submittedToken.classApplied
                          ? ` (${submittedToken.classApplied}${submittedToken.section ? ` - ${submittedToken.section}` : ''})`
                          : ''}
                      </p>
                    </div>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        navigator.clipboard?.writeText(submittedToken.tokenNumber).catch(() => {})
                        setTokenCopied(true)
                        setTimeout(() => setTokenCopied(false), 2000)
                      }}
                      className="inline-flex items-center gap-1.5 rounded-xl border border-emerald/30 bg-white px-3.5 py-2 text-xs font-semibold text-forest hover:bg-emerald-100/60 transition-colors cursor-pointer"
                    >
                      <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                      {tokenCopied ? 'Token Copied' : 'Copy Token'}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setSubmittedToken(null)
                        try {
                          sessionStorage.removeItem(ONLINE_TOKEN_STORAGE_KEY)
                        } catch {
                          // Ignore
                        }
                      }}
                      className="rounded-xl border border-forest/15 bg-white/80 px-3 py-2 text-xs font-semibold text-muted hover:text-forest transition-colors cursor-pointer"
                    >
                      Dismiss
                    </button>
                  </div>
                </div>
              </div>
            )}

            <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-4">
              <div className="flex items-center gap-2.5 rounded-2xl border border-emerald/30 bg-emerald-50/60 p-3 shadow-sm">
                <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-emerald text-xs font-bold text-cream">
                  1
                </span>
                <div>
                  <p className="text-[10px] font-bold uppercase tracking-wider text-emerald">Step 1</p>
                  <p className="text-xs font-semibold text-forest">Academic</p>
                </div>
              </div>

              <div className="flex items-center gap-2.5 rounded-2xl border border-forest/10 bg-white p-3 shadow-sm">
                <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-forest/10 text-xs font-bold text-forest">
                  2
                </span>
                <div>
                  <p className="text-[10px] font-bold uppercase tracking-wider text-muted">Step 2</p>
                  <p className="text-xs font-semibold text-forest">Student Info</p>
                </div>
              </div>

              <div className="flex items-center gap-2.5 rounded-2xl border border-forest/10 bg-white p-3 shadow-sm">
                <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-forest/10 text-xs font-bold text-forest">
                  3
                </span>
                <div>
                  <p className="text-[10px] font-bold uppercase tracking-wider text-muted">Step 3</p>
                  <p className="text-xs font-semibold text-forest">Guardians</p>
                </div>
              </div>

              <div className="flex items-center gap-2.5 rounded-2xl border border-forest/10 bg-white p-3 shadow-sm">
                <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-forest/10 text-xs font-bold text-forest">
                  4
                </span>
                <div>
                  <p className="text-[10px] font-bold uppercase tracking-wider text-muted">Step 4</p>
                  <p className="text-xs font-semibold text-forest">Upload &amp; Submit</p>
                </div>
              </div>
            </div>

            <form
              className="mt-6 rounded-3xl border border-forest/10 bg-white p-6 shadow-card sm:p-8 lg:p-10"
              onSubmit={handleSubmit}
              noValidate
            >
              <SectionTitle icon={School}>Academic Details</SectionTitle>
              <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                <Field label="School / Campus" htmlFor="branch-id" required>
                  <Select
                    id="branch-id"
                    name="branchId"
                    value={form.branchId}
                    onChange={handleBranchChange}
                    disabled={optionsLoading}
                    required
                  >
                    <option value="">{optionsLoading ? 'Loading campuses...' : '-- Select Branch --'}</option>
                    {academicOptions.branches.map((branch) => (
                      <option key={branch.id} value={branch.id}>
                        {branch.name}
                      </option>
                    ))}
                  </Select>
                </Field>

                <Field label="Class" htmlFor="student-class" required>
                  <Select
                    id="student-class"
                    name="classId"
                    value={form.classId}
                    onChange={handleClassSelectChange}
                    disabled={!form.branchId || optionsLoading}
                    required
                  >
                    <option value="">
                      {!form.branchId
                        ? 'Select a branch first'
                        : branchClasses.length === 0
                          ? 'No classes available'
                          : '-- Select Class --'}
                    </option>
                    {branchClasses.map((cls) => (
                      <option key={cls.id} value={cls.id}>
                        {cls.name}
                      </option>
                    ))}
                  </Select>
                </Field>

                <Field label="Section" htmlFor="student-section" required>
                  <Select
                    id="student-section"
                    name="sectionId"
                    value={form.sectionId}
                    onChange={handleSectionSelectChange}
                    disabled={!form.classId || optionsLoading}
                    required
                  >
                    <option value="">
                      {!form.classId
                        ? 'Select a class first'
                        : classSections.length === 0
                          ? 'No sections available'
                          : '-- Select Section --'}
                    </option>
                    {form.classId && classSections.length > 0 && (
                      <option value="auto">Automatic Assign (Repeating Order: A → B → C)</option>
                    )}
                    {classSections.map((sec) => (
                      <option key={sec.id} value={sec.id}>
                        {sec.name}
                      </option>
                    ))}
                  </Select>
                </Field>

                <Field
                  label="Application Date"
                  htmlFor="admission-date"
                >
                  <input
                    id="admission-date"
                    name="admissionDate"
                    type="text"
                    className={`${inputClass} !bg-cream !text-muted`}
                    value={form.admissionDate}
                    readOnly
                  />
                </Field>

                <Field label="Scheme" htmlFor="scheme">
                  <Select
                    id="scheme"
                    name="scheme"
                    value={form.scheme}
                    onChange={handleChange}
                  >
                    {branchSchemes.map((option) => (
                      <option key={option} value={option}>
                        {option}
                      </option>
                    ))}
                  </Select>
                </Field>
              </div>

              <SectionTitle icon={UserRound}>Student Details</SectionTitle>
              <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                <Field label="First Name" htmlFor="first-name" required>
                  <input
                    id="first-name"
                    name="firstName"
                    type="text"
                    className={inputClass}
                    value={form.firstName}
                    onChange={handleChange}
                    autoComplete="given-name"
                    required
                  />
                </Field>

                <Field label="Last Name" htmlFor="last-name" required>
                  <input
                    id="last-name"
                    name="lastName"
                    type="text"
                    className={inputClass}
                    value={form.lastName}
                    onChange={handleChange}
                    autoComplete="family-name"
                    required
                  />
                </Field>

                <Field label="Gender" htmlFor="gender" required>
                  <Select
                    id="gender"
                    name="gender"
                    value={form.gender}
                    onChange={handleChange}
                    required
                  >
                    <option value="">Select</option>
                    {genderOptions.map((option) => (
                      <option key={option} value={option}>
                        {option}
                      </option>
                    ))}
                  </Select>
                </Field>

                <Field label="Date of Birth" htmlFor="birthday" required>
                  <input
                    id="birthday"
                    name="birthday"
                    type="date"
                    className={inputClass}
                    value={form.birthday}
                    onChange={handleChange}
                    required
                  />
                </Field>

                <Field label="Blood Group" htmlFor="blood-group">
                  <Select
                    id="blood-group"
                    name="bloodGroup"
                    value={form.bloodGroup}
                    onChange={handleChange}
                  >
                    <option value="">Select</option>
                    {bloodGroupOptions.map((option) => (
                      <option key={option} value={option}>
                        {option}
                      </option>
                    ))}
                  </Select>
                </Field>

                <Field label="Contact No (10 digits)" htmlFor="contact-no" required>
                  <input
                    id="contact-no"
                    name="contactNo"
                    type="tel"
                    inputMode="numeric"
                    maxLength={10}
                    pattern="[0-9]{10}"
                    title="Enter a valid 10-digit mobile number"
                    placeholder="9840123456"
                    className={inputClass}
                    value={form.contactNo}
                    onChange={handleChange}
                    autoComplete="tel"
                    required
                  />
                </Field>

                <Field label="Email" htmlFor="student-email">
                  <input
                    id="student-email"
                    name="email"
                    type="email"
                    className={inputClass}
                    value={form.email}
                    onChange={handleChange}
                    autoComplete="email"
                  />
                </Field>

                <Field label="Mother Tongue" htmlFor="mother-tongue">
                  <input
                    id="mother-tongue"
                    name="motherTongue"
                    type="text"
                    className={inputClass}
                    value={form.motherTongue}
                    onChange={handleChange}
                  />
                </Field>

                <Field label="Religion" htmlFor="religion">
                  <input
                    id="religion"
                    name="religion"
                    type="text"
                    className={inputClass}
                    value={form.religion}
                    onChange={handleChange}
                  />
                </Field>

                <Field label="Caste" htmlFor="caste">
                  <input
                    id="caste"
                    name="caste"
                    type="text"
                    className={inputClass}
                    value={form.caste}
                    onChange={handleChange}
                  />
                </Field>

                <Field label="City" htmlFor="city">
                  <input
                    id="city"
                    name="city"
                    type="text"
                    className={inputClass}
                    value={form.city}
                    onChange={handleChange}
                    autoComplete="address-level2"
                  />
                </Field>

                <Field label="State" htmlFor="state">
                  <input
                    id="state"
                    name="state"
                    type="text"
                    className={inputClass}
                    value={form.state}
                    onChange={handleChange}
                    autoComplete="address-level1"
                  />
                </Field>

                <Field
                  label="Present Address"
                  htmlFor="present-address"
                  className="sm:col-span-2 lg:col-span-3"
                >
                  <textarea
                    id="present-address"
                    name="presentAddress"
                    rows="2"
                    className={textareaClass}
                    placeholder="Enter Present Address"
                    value={form.presentAddress}
                    onChange={handleChange}
                  />
                </Field>

                <Field
                  label="Permanent Address"
                  htmlFor="permanent-address"
                  required
                  className="sm:col-span-2 lg:col-span-3"
                >
                  <textarea
                    id="permanent-address"
                    name="permanentAddress"
                    rows="2"
                    className={textareaClass}
                    placeholder="Enter Permanent Address"
                    value={form.permanentAddress}
                    onChange={handleChange}
                    required
                  />
                </Field>

                <Field
                  label="Student Photo (Passport Size)"
                  htmlFor="student-photo"
                  className="sm:col-span-2 lg:col-span-3"
                >
                  <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
                    {photoPreview ? (
                      <div className="relative h-20 w-20 shrink-0 overflow-hidden rounded-2xl border-2 border-gold shadow-md">
                        <img
                          src={photoPreview}
                          alt="Student Preview"
                          className="h-full w-full object-cover"
                        />
                      </div>
                    ) : (
                      <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl border border-dashed border-forest/20 bg-cream text-muted">
                        <UserRound className="h-7 w-7 text-forest/30" />
                      </div>
                    )}
                    <input
                      id="student-photo"
                      name="studentPhoto"
                      type="file"
                      accept=".jpg,.jpeg,.png,.bmp"
                      onChange={handleFile}
                      className="block w-full text-[12px] text-muted file:mr-3 file:rounded-full file:border-0 file:bg-emerald file:px-4 file:py-2 file:text-[11px] file:font-semibold file:text-cream hover:file:bg-emerald-700"
                    />
                  </div>
                </Field>
              </div>

              <SectionTitle icon={Users}>Guardian Details</SectionTitle>
              <div className="mt-5 grid gap-4 sm:grid-cols-2">
                <Field label="Guardian Name" htmlFor="guardian-name">
                  <input
                    id="guardian-name"
                    name="guardianName"
                    type="text"
                    className={inputClass}
                    placeholder="eg. Father Name / Mother Name"
                    value={form.guardianName}
                    onChange={handleChange}
                  />
                </Field>

                <Field label="Relation" htmlFor="guardian-relation">
                  <input
                    id="guardian-relation"
                    name="guardianRelation"
                    type="text"
                    className={inputClass}
                    placeholder="eg. Father / Mother"
                    value={form.guardianRelation}
                    onChange={handleChange}
                  />
                </Field>

                <Field label="Father Name" htmlFor="father-name" required>
                  <input
                    id="father-name"
                    name="fatherName"
                    type="text"
                    className={inputClass}
                    value={form.fatherName}
                    onChange={handleChange}
                    required
                  />
                </Field>

                <Field label="Mother Name" htmlFor="mother-name" required>
                  <input
                    id="mother-name"
                    name="motherName"
                    type="text"
                    className={inputClass}
                    value={form.motherName}
                    onChange={handleChange}
                    required
                  />
                </Field>
              </div>

              <SectionTitle icon={FileArchive}>Upload Documents</SectionTitle>
              <div className="mt-5">
                <Field
                  label="Upload Documents (Attach Both Birth Certificate & Aadhar)"
                  htmlFor="documents"
                >
                  <input
                    id="documents"
                    name="documents"
                    type="file"
                    onChange={handleFile}
                    className="block w-full text-[12px] text-muted file:mr-3 file:rounded-full file:border-0 file:bg-emerald file:px-4 file:py-2 file:text-[11px] file:font-semibold file:text-cream hover:file:bg-emerald-700"
                  />
                </Field>
              </div>

              <div className="mt-8 flex items-start gap-2.5 rounded-2xl border border-gold/30 bg-gold-50/60 p-4 text-[11.5px] leading-5 text-forest/75">
                <Info
                  className="mt-0.5 h-4 w-4 shrink-0 text-gold-600"
                  aria-hidden="true"
                />
                <p>The application details will be saved to the school admissions queue. The selected upload file names are recorded; file contents are not uploaded yet.</p>
              </div>

              <div className="mt-6">
                <Button type="submit" size="lg">
                  Submit
                  <Send className="h-4 w-4" aria-hidden="true" />
                </Button>

                {error && (
                  <p
                    className="mt-3 text-[12px] font-medium text-red-700"
                    role="alert"
                  >
                    {error}
                  </p>
                )}
                {status && (
                  <div
                    role="status"
                    className="mt-4 rounded-2xl border border-emerald/30 bg-emerald-50/70 px-4 py-3 text-[12.5px] font-medium text-forest"
                  >
                    {status}
                    {submittedToken?.tokenNumber && (
                      <div className="mt-1 flex flex-wrap items-center gap-2 text-xs">
                        <span>Your Application Token Number:</span>
                        <span className="rounded-lg bg-emerald px-2.5 py-0.5 font-mono font-bold text-cream">
                          {submittedToken.tokenNumber}
                        </span>
                      </div>
                    )}
                  </div>
                )}
              </div>
            </form>
          </Reveal>
        </div>
      </section>
    </>
  )
}
