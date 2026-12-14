import { useEffect, useMemo, useRef, useState } from 'react'
import { Link, useNavigate, useOutletContext } from 'react-router-dom'
import {
  AlertCircle,
  Award,
  Briefcase,
  CheckCircle2,
  Eye,
  EyeOff,
  ImagePlus,
  Landmark,
  Loader2,
  Share2,
  ShieldCheck,
  Trash2,
  User,
  X,
} from 'lucide-react'
import { employeeRoles } from '../../data/employeeData'
import { employeeStoreActions, loadEmployeeStore, useEmployeeStore } from '../../data/employeeStore'
import { parseJsonResponse } from '../../lib/utils'

const initialForm = {
  branchId: '',
  role: '',
  joiningDate: '',
  designationId: '',
  departmentId: '',
  qualification: '',
  experienceDetails: '',
  totalExperience: '',
  name: '',
  gender: '',
  religion: '',
  bloodGroup: '',
  dob: '',
  mobile: '',
  email: '',
  presentAddress: '',
  permanentAddress: '',
  username: '',
  password: '',
  confirmPassword: '',
  facebook: '',
  twitter: '',
  linkedin: '',
  bankName: '',
  holderName: '',
  bankBranch: '',
  bankAddress: '',
  ifsc: '',
  accountNo: '',
}

const bloodGroups = ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-']

const inputBase =
  'w-full rounded-xl border bg-slate-50 px-3 py-2 text-xs text-slate-900 placeholder:text-slate-400 focus:bg-white focus:outline-none'

function fieldClass(error) {
  return `${inputBase} ${
    error ? 'border-rose-300 focus:border-rose-500' : 'border-slate-200 focus:border-emerald-600'
  }`
}

function FormField({ label, required, error, hint, children, className = '' }) {
  return (
    <div className={className}>
      <label className="mb-1 block text-[11px] font-semibold text-slate-700">
        {label}
        {required && <span className="text-rose-500"> *</span>}
      </label>
      {children}
      {error ? (
        <p className="mt-1 text-[10px] font-semibold text-rose-600">{error}</p>
      ) : hint ? (
        <p className="mt-1 text-[10px] text-slate-400">{hint}</p>
      ) : null}
    </div>
  )
}

function SectionCard({ icon: Icon, title, description, children }) {
  return (
    <section className="rounded-2xl border border-slate-200/90 bg-white p-4 shadow-xs sm:p-5">
      <div className="mb-4 flex items-start gap-2.5 border-b border-slate-100 pb-3">
        <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-success-bg text-success-dark border border-success/30">
          <Icon className="h-4 w-4" />
        </div>
        <div>
          <h2 className="text-sm font-bold text-slate-900">{title}</h2>
          <p className="text-[10.5px] text-slate-400">{description}</p>
        </div>
      </div>
      {children}
    </section>
  )
}

export function AdminEmployeeAdd() {
  const navigate = useNavigate()
  const outletCtx = useOutletContext() || {}
  const { currentUser, selectedBranch } = outletCtx
  const { branches: storeBranches = [], departments, designations, employees } = useEmployeeStore()

  const [branches, setBranches] = useState(() =>
    outletCtx.branchesLoaded && Array.isArray(outletCtx.branchesList)
      ? outletCtx.branchesList
      : storeBranches,
  )
  const [branchesLoading, setBranchesLoading] = useState(
    !(outletCtx.branchesLoaded && Array.isArray(outletCtx.branchesList)) && storeBranches.length === 0,
  )
  const [form, setForm] = useState(initialForm)
  const [errors, setErrors] = useState({})
  const [skipBank, setSkipBank] = useState(false)
  const [showPassword, setShowPassword] = useState(false)
  const [showConfirmPassword, setShowConfirmPassword] = useState(false)
  const [profileImage, setProfileImage] = useState(null)
  const [dragActive, setDragActive] = useState(false)
  const [feedback, setFeedback] = useState(null)
  const [submitting, setSubmitting] = useState(false)

  const fileInputRef = useRef(null)
  const topRef = useRef(null)

  useEffect(() => {
    if (outletCtx.branchesLoaded && Array.isArray(outletCtx.branchesList) && outletCtx.branchesList.length) {
      setBranches(outletCtx.branchesList)
      setBranchesLoading(false)
    }
  }, [outletCtx.branchesLoaded, outletCtx.branchesList])

  useEffect(() => {
    let active = true
    loadEmployeeStore()
      .then((loaded) => {
        if (active && Array.isArray(loaded?.branches) && loaded.branches.length) {
          setBranches((prev) => (prev.length ? prev : loaded.branches))
          setBranchesLoading(false)
        }
      })
      .catch(() => {})

    fetch('/api/branches', { credentials: 'same-origin' })
      .then(async (response) => {
        const data = await parseJsonResponse(response, 'Failed to load branches from backend.')
        if (!response.ok) throw new Error(data.message || 'Failed to load branches from backend.')
        return data
      })
      .then(({ branches: serverBranches }) => {
        if (active && Array.isArray(serverBranches)) {
          setBranches(serverBranches)
        }
      })
      .catch(() => {})
      .finally(() => {
        if (active) setBranchesLoading(false)
      })

    return () => {
      active = false
    }
  }, [])

  const availableBranches = useMemo(() => {
    const source = branches.length ? branches : storeBranches
    return source.filter((branch) => {
      if (!branch || branch.id === 'all') return false
      if (currentUser?.branchId && currentUser.branchId !== 'all') {
        return String(branch.id) === String(currentUser.branchId)
      }
      return true
    })
  }, [branches, storeBranches, currentUser?.branchId])

  useEffect(() => {
    const scopedBranchId =
      currentUser?.branchId && currentUser.branchId !== 'all'
        ? String(currentUser.branchId)
        : selectedBranch && selectedBranch !== 'all'
          ? String(selectedBranch)
          : ''
    if (!scopedBranchId) return
    if (availableBranches.some((branch) => String(branch.id) === scopedBranchId)) {
      setForm((previous) =>
        previous.branchId ? previous : { ...previous, branchId: scopedBranchId },
      )
    }
  }, [availableBranches, currentUser?.branchId, selectedBranch])

  const availableDesignations = form.departmentId
    ? designations.filter((designation) => designation.departmentId === form.departmentId)
    : designations

  const updateField = (field, value) => {
    setForm((previous) => ({ ...previous, [field]: value }))
    if (errors[field]) {
      setErrors((previous) => {
        const next = { ...previous }
        delete next[field]
        return next
      })
    }
    if (feedback?.type === 'error') setFeedback(null)
  }

  const updateDepartment = (value) => {
    setForm((previous) => ({ ...previous, departmentId: value, designationId: '' }))
    setErrors((previous) => {
      const next = { ...previous }
      delete next.departmentId
      delete next.designationId
      return next
    })
  }

  const processFile = (file) => {
    if (!file) return
    const supported = ['image/jpeg', 'image/png', 'image/webp']
    if (!supported.includes(file.type)) {
      setErrors((previous) => ({
        ...previous,
        profile: 'Unsupported format. Please upload a JPG, PNG or WEBP image.',
      }))
      return
    }
    if (file.size > 2 * 1024 * 1024) {
      setErrors((previous) => ({
        ...previous,
        profile: 'Image is too large. Maximum supported size is 2 MB.',
      }))
      return
    }

    const reader = new FileReader()
    reader.onload = () => {
      setProfileImage(String(reader.result))
      setErrors((previous) => {
        const next = { ...previous }
        delete next.profile
        return next
      })
    }
    reader.readAsDataURL(file)
  }

  const removeImage = () => {
    setProfileImage(null)
    if (fileInputRef.current) fileInputRef.current.value = ''
  }

  const validate = () => {
    const next = {}
    if (!form.branchId) next.branchId = 'Select a branch.'
    if (!form.role) next.role = 'Select a role.'
    if (!form.joiningDate) next.joiningDate = 'Joining date is required.'
    if (!form.designationId) next.designationId = 'Select a designation.'
    if (!form.departmentId) next.departmentId = 'Select a department.'
    if (!form.qualification.trim()) next.qualification = 'Qualification is required.'

    if (!form.name.trim()) next.name = 'Employee name is required.'
    if (!form.mobile.trim()) {
      next.mobile = 'Mobile number is required.'
    } else if (!/^\+?[\d\s-]{7,}$/.test(form.mobile.trim())) {
      next.mobile = 'Enter a valid mobile number.'
    }
    if (form.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) {
      next.email = 'Enter a valid email address.'
    }
    if (!form.presentAddress.trim()) next.presentAddress = 'Present address is required.'

    if (!form.username.trim()) {
      next.username = 'Username is required.'
    } else if (
      employees.some(
        (employee) => employee.username?.toLowerCase() === form.username.trim().toLowerCase(),
      )
    ) {
      next.username = 'This username is already taken.'
    }
    const portalEligibleRole = ['Teacher', 'Arabic Staff', 'Principal', 'Admin', 'Director'].includes(form.role)
    if (!form.password) {
      next.password = 'Password is required.'
    } else if (form.email.trim() && portalEligibleRole && form.password.length < 8) {
      next.password = 'Password must be at least 8 characters to activate portal login.'
    } else if (form.password.length < 6) {
      next.password = 'Password must be at least 6 characters.'
    }
    if (!form.confirmPassword) {
      next.confirmPassword = 'Please retype the password.'
    } else if (form.password !== form.confirmPassword) {
      next.confirmPassword = 'Passwords do not match.'
    }

    if (!skipBank) {
      if (!form.bankName.trim()) next.bankName = 'Bank name is required.'
      if (!form.holderName.trim()) next.holderName = 'Account holder name is required.'
      if (!form.bankBranch.trim()) next.bankBranch = 'Bank branch is required.'
      if (!form.ifsc.trim()) {
        next.ifsc = 'IFSC code is required.'
      } else if (!/^[A-Z]{4}0[A-Z0-9]{6}$/.test(form.ifsc.trim().toUpperCase())) {
        next.ifsc = 'Enter a valid IFSC code, e.g. SBIN0001234.'
      }
      if (!form.accountNo.trim()) {
        next.accountNo = 'Account number is required.'
      } else if (!/^\d{9,18}$/.test(form.accountNo.trim())) {
        next.accountNo = 'Account number must be 9–18 digits.'
      }
    }

    return next
  }

  const resetForm = () => {
    const scopedBranchId =
      currentUser?.branchId && currentUser.branchId !== 'all'
        ? String(currentUser.branchId)
        : selectedBranch && selectedBranch !== 'all'
          ? String(selectedBranch)
          : ''
    const validScoped =
      scopedBranchId && availableBranches.some((branch) => String(branch.id) === scopedBranchId)
        ? scopedBranchId
        : ''
    setForm({ ...initialForm, branchId: validScoped })
    setErrors({})
    setSkipBank(false)
    setShowPassword(false)
    setShowConfirmPassword(false)
    setProfileImage(null)
    if (fileInputRef.current) fileInputRef.current.value = ''
  }

  const saveEmployee = async (mode) => {
    const nextErrors = validate()
    setErrors(nextErrors)
    if (Object.keys(nextErrors).length > 0) {
      setFeedback({
        type: 'error',
        message: `Please fix ${Object.keys(nextErrors).length} highlighted field(s) before saving.`,
      })
      topRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })
      return
    }

    setSubmitting(true)
    setFeedback(null)

    const selectedDesignation = designations.find((item) => item.id === form.designationId)
    const employee = {
      name: form.name.trim(),
      role: form.role,
      departmentId: form.departmentId,
      designationId: form.designationId,
      designationName: selectedDesignation?.name || '',
      branchId: form.branchId,
      mobile: form.mobile.trim(),
      email: form.email.trim(),
      joiningDate: form.joiningDate,
      status: 'Active',
      accountStatus: 'Active',
      username: form.username.trim(),
      password: form.password,
      gender: form.gender,
      religion: form.religion.trim(),
      bloodGroup: form.bloodGroup,
      dob: form.dob,
      qualification: form.qualification.trim(),
      experienceDetails: form.experienceDetails.trim(),
      totalExperience: form.totalExperience.trim(),
      presentAddress: form.presentAddress.trim(),
      permanentAddress: form.permanentAddress.trim(),
      profileImage,
      social: {
        facebook: form.facebook.trim(),
        twitter: form.twitter.trim(),
        linkedin: form.linkedin.trim(),
      },
      bank: {
        skipped: skipBank,
        bankName: skipBank ? '' : form.bankName.trim(),
        holderName: skipBank ? '' : form.holderName.trim(),
        branch: skipBank ? '' : form.bankBranch.trim(),
        address: skipBank ? '' : form.bankAddress.trim(),
        ifsc: skipBank ? '' : form.ifsc.trim().toUpperCase(),
        accountNo: skipBank ? '' : form.accountNo.trim(),
      },
      avatarColor:
        form.gender === 'Female'
          ? 'bg-rose-100 text-rose-800'
          : form.gender === 'Other'
            ? 'bg-purple-100 text-purple-800'
            : 'bg-emerald-100 text-emerald-800',
    }

    try {
      const created = await employeeStoreActions.addEmployee(employee)

      if (mode === 'another') {
        setFeedback({
          type: 'success',
          message: `${created.name} (${created.employeeId}) was added successfully. You can add another employee.`,
        })
        resetForm()
        topRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })
      } else {
        navigate('/admin/employee')
      }
    } catch (error) {
      setFeedback({
        type: 'error',
        message: error.message || 'Unable to save employee record.',
      })
      topRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })
    } finally {
      setSubmitting(false)
    }
  }

  const errorCount = Object.keys(errors).length

  return (
    <div ref={topRef} className="space-y-6 max-w-5xl mx-auto scroll-mt-6">
      {/* Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-emerald-700">
            <Link to="/admin/employee" className="hover:text-emerald-900">
              Employee Management
            </Link>{' '}
            / Add Employee
          </p>
          <h1 className="mt-1 font-display text-2xl font-bold text-slate-900 sm:text-3xl">
            Add Employee
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            Register a new staff member with employment, personal and login details.
          </p>
        </div>

        <Link
          to="/admin/employee"
          className="self-start rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-600 transition-colors hover:bg-slate-50"
        >
          Back to Employee List
        </Link>
      </div>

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

      {errorCount > 0 && (
        <div className="rounded-2xl border border-rose-200 bg-rose-50 px-4 py-2.5 text-[11px] font-semibold text-rose-700">
          {errorCount} field(s) need attention. Please review the highlighted inputs below.
        </div>
      )}

      <form onSubmit={(event) => { event.preventDefault(); saveEmployee('save') }} className="space-y-5">
        {/* A. Employment Details */}
        <SectionCard
          icon={Briefcase}
          title="A. Employment Details"
          description="Branch, role and academic staffing information."
        >
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <FormField label="Branch" required error={errors.branchId}>
              <select
                value={form.branchId}
                onChange={(event) => updateField('branchId', event.target.value)}
                className={fieldClass(errors.branchId)}
              >
                <option value="">
                  {branchesLoading && availableBranches.length === 0
                    ? 'Loading branches...'
                    : 'Select Branch'}
                </option>
                {availableBranches.map((branch) => (
                  <option key={branch.id} value={branch.id}>
                    {branch.name}
                  </option>
                ))}
              </select>
            </FormField>

            <FormField label="Role" required error={errors.role}>
              <select
                value={form.role}
                onChange={(event) => updateField('role', event.target.value)}
                className={fieldClass(errors.role)}
              >
                <option value="">Select Role</option>
                {employeeRoles.map((role) => (
                  <option key={role} value={role}>
                    {role}
                  </option>
                ))}
              </select>
            </FormField>

            <FormField label="Joining Date" required error={errors.joiningDate}>
              <input
                type="date"
                value={form.joiningDate}
                onChange={(event) => updateField('joiningDate', event.target.value)}
                className={fieldClass(errors.joiningDate)}
              />
            </FormField>

            <FormField
              label="Department"
              required
              error={errors.departmentId}
              hint="Departments are managed from Add Department."
            >
              <select
                value={form.departmentId}
                onChange={(event) => updateDepartment(event.target.value)}
                className={fieldClass(errors.departmentId)}
              >
                <option value="">Select Department</option>
                {departments.map((department) => (
                  <option key={department.id} value={department.id}>
                    {department.name}
                  </option>
                ))}
              </select>
            </FormField>

            <FormField
              label="Designation"
              required
              error={errors.designationId}
              hint={
                availableDesignations.length === 0
                  ? 'No designations for this department yet. Add one from Add Designation.'
                  : 'Designations are managed from Add Designation.'
              }
            >
              <select
                value={form.designationId}
                onChange={(event) => updateField('designationId', event.target.value)}
                className={fieldClass(errors.designationId)}
              >
                <option value="">Select Designation</option>
                {availableDesignations.map((designation) => (
                  <option key={designation.id} value={designation.id}>
                    {designation.name} ({designation.code})
                  </option>
                ))}
              </select>
            </FormField>

            <FormField label="Qualification" required error={errors.qualification}>
              <input
                type="text"
                value={form.qualification}
                onChange={(event) => updateField('qualification', event.target.value)}
                placeholder="e.g. M.Sc., B.Ed"
                className={fieldClass(errors.qualification)}
              />
            </FormField>

            <FormField label="Total Experience" hint="Years / months of total experience.">
              <input
                type="text"
                value={form.totalExperience}
                onChange={(event) => updateField('totalExperience', event.target.value)}
                placeholder="e.g. 3 years 6 months"
                className={fieldClass()}
              />
            </FormField>

            <FormField label="Experience Details" className="sm:col-span-2">
              <textarea
                rows={3}
                value={form.experienceDetails}
                onChange={(event) => updateField('experienceDetails', event.target.value)}
                placeholder="Previous schools, subjects handled, responsibilities..."
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-900 placeholder:text-slate-400 focus:border-emerald-600 focus:bg-white focus:outline-none"
              />
            </FormField>
          </div>
        </SectionCard>

        {/* B. Employee Details */}
        <SectionCard
          icon={User}
          title="B. Employee Details"
          description="Personal information, contact details and profile photo."
        >
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <FormField label="Name" required error={errors.name}>
              <input
                type="text"
                value={form.name}
                onChange={(event) => updateField('name', event.target.value)}
                placeholder="e.g. Nithya S."
                className={fieldClass(errors.name)}
              />
            </FormField>

            <FormField label="Gender">
              <select
                value={form.gender}
                onChange={(event) => updateField('gender', event.target.value)}
                className={fieldClass()}
              >
                <option value="">Select Gender</option>
                <option value="Male">Male</option>
                <option value="Female">Female</option>
                <option value="Other">Other</option>
              </select>
            </FormField>

            <FormField label="Religion">
              <input
                type="text"
                value={form.religion}
                onChange={(event) => updateField('religion', event.target.value)}
                placeholder="e.g. Islam"
                className={fieldClass()}
              />
            </FormField>

            <FormField label="Blood Group">
              <select
                value={form.bloodGroup}
                onChange={(event) => updateField('bloodGroup', event.target.value)}
                className={fieldClass()}
              >
                <option value="">Select Blood Group</option>
                {bloodGroups.map((group) => (
                  <option key={group} value={group}>
                    {group}
                  </option>
                ))}
              </select>
            </FormField>

            <FormField label="Date of Birth">
              <input
                type="date"
                value={form.dob}
                onChange={(event) => updateField('dob', event.target.value)}
                className={fieldClass()}
              />
            </FormField>

            <FormField label="Mobile No" required error={errors.mobile}>
              <input
                type="text"
                value={form.mobile}
                onChange={(event) => updateField('mobile', event.target.value)}
                placeholder="+91 98421 00000"
                className={fieldClass(errors.mobile)}
              />
            </FormField>

            <FormField label="Email" error={errors.email} className="sm:col-span-2">
              <input
                type="email"
                value={form.email}
                onChange={(event) => updateField('email', event.target.value)}
                placeholder="name@thejhschool.com"
                className={fieldClass(errors.email)}
              />
            </FormField>

            <FormField label="Present Address" required error={errors.presentAddress}>
              <textarea
                rows={2}
                value={form.presentAddress}
                onChange={(event) => updateField('presentAddress', event.target.value)}
                placeholder="Street, area, city, pincode"
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-900 placeholder:text-slate-400 focus:border-emerald-600 focus:bg-white focus:outline-none"
              />
            </FormField>

            <FormField label="Permanent Address">
              <textarea
                rows={2}
                value={form.permanentAddress}
                onChange={(event) => updateField('permanentAddress', event.target.value)}
                placeholder="Leave blank if same as present address"
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-900 placeholder:text-slate-400 focus:border-emerald-600 focus:bg-white focus:outline-none"
              />
            </FormField>

            <FormField label="Profile Picture" error={errors.profile} className="sm:col-span-2">
              <div
                onDragOver={(event) => {
                  event.preventDefault()
                  setDragActive(true)
                }}
                onDragLeave={() => setDragActive(false)}
                onDrop={(event) => {
                  event.preventDefault()
                  setDragActive(false)
                  processFile(event.dataTransfer.files?.[0])
                }}
                className={`flex flex-col items-center justify-center gap-2 rounded-2xl border-2 border-dashed px-4 py-6 text-center transition-colors ${
                  dragActive
                    ? 'border-emerald-500 bg-emerald-50/70'
                    : 'border-slate-300 bg-slate-50/60'
                }`}
              >
                {profileImage ? (
                  <>
                    <img
                      src={profileImage}
                      alt="Profile preview"
                      className="h-20 w-20 rounded-2xl border border-slate-200 object-cover"
                    />
                    <p className="text-[11px] font-semibold text-slate-700">Profile picture ready</p>
                    <div className="flex flex-wrap items-center justify-center gap-2">
                      <button
                        type="button"
                        onClick={() => fileInputRef.current?.click()}
                        className="rounded-lg border border-emerald-300 bg-emerald-50 px-3 py-1.5 text-[10.5px] font-bold text-emerald-800 hover:bg-emerald-100"
                      >
                        Replace Image
                      </button>
                      <button
                        type="button"
                        onClick={removeImage}
                        className="inline-flex items-center gap-1 rounded-lg border border-rose-200 bg-rose-50 px-3 py-1.5 text-[10.5px] font-bold text-rose-700 hover:bg-rose-100"
                      >
                        <Trash2 className="h-3 w-3" /> Remove
                      </button>
                    </div>
                  </>
                ) : (
                  <>
                    <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-white text-emerald-700 border border-slate-200">
                      <ImagePlus className="h-5 w-5" />
                    </div>
                    <p className="text-[11px] font-semibold text-slate-700">
                      Drag and drop a file here or click to upload
                    </p>
                    <p className="text-[10px] text-slate-400">JPG, PNG or WEBP up to 2 MB</p>
                    <button
                      type="button"
                      onClick={() => fileInputRef.current?.click()}
                      className="mt-1 rounded-lg bg-forest px-3 py-1.5 text-[10.5px] font-bold text-cream hover:bg-forest/90"
                    >
                      Choose Image
                    </button>
                  </>
                )}
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/png,image/jpeg,image/webp"
                  className="hidden"
                  onChange={(event) => processFile(event.target.files?.[0])}
                />
              </div>
            </FormField>
          </div>
        </SectionCard>

        {/* C. Login Details */}
        <SectionCard
          icon={ShieldCheck}
          title="C. Login Details"
          description="Portal credentials. Teachers and Admins receive portal access when a valid email and 8+ character password are provided; non-teaching roles do not receive Teacher Portal access."
        >
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <FormField label="Username" required error={errors.username}>
              <input
                type="text"
                value={form.username}
                onChange={(event) => updateField('username', event.target.value)}
                placeholder="e.g. nithya.principal"
                className={fieldClass(errors.username)}
              />
            </FormField>

            <div className="hidden sm:block" />

            <FormField label="Password" required error={errors.password}>
              <div className="relative">
                <input
                  type={showPassword ? 'text' : 'password'}
                  value={form.password}
                  onChange={(event) => updateField('password', event.target.value)}
                  placeholder="Minimum 6 characters"
                  className={`${fieldClass(errors.password)} pr-10`}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((value) => !value)}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-md p-1 text-slate-400 hover:text-slate-700"
                  title={showPassword ? 'Hide password' : 'Show password'}
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </FormField>

            <FormField label="Retype Password" required error={errors.confirmPassword}>
              <div className="relative">
                <input
                  type={showConfirmPassword ? 'text' : 'password'}
                  value={form.confirmPassword}
                  onChange={(event) => updateField('confirmPassword', event.target.value)}
                  placeholder="Re-enter password"
                  className={`${fieldClass(errors.confirmPassword)} pr-10`}
                />
                <button
                  type="button"
                  onClick={() => setShowConfirmPassword((value) => !value)}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-md p-1 text-slate-400 hover:text-slate-700"
                  title={showConfirmPassword ? 'Hide password' : 'Show password'}
                >
                  {showConfirmPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </FormField>

            {form.password && form.confirmPassword && (
              <div className="sm:col-span-2">
                {form.password === form.confirmPassword ? (
                  <p className="flex items-center gap-1.5 text-[10.5px] font-semibold text-emerald-700">
                    <CheckCircle2 className="h-3.5 w-3.5" /> Passwords match.
                  </p>
                ) : (
                  <p className="flex items-center gap-1.5 text-[10.5px] font-semibold text-rose-600">
                    <AlertCircle className="h-3.5 w-3.5" /> Passwords do not match.
                  </p>
                )}
              </div>
            )}
          </div>
        </SectionCard>

        {/* D. Social Links */}
        <SectionCard
          icon={Share2}
          title="D. Social Links"
          description="Optional social profiles for the employee record."
        >
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <FormField label="Facebook">
              <input
                type="url"
                value={form.facebook}
                onChange={(event) => updateField('facebook', event.target.value)}
                placeholder="https://facebook.com/..."
                className={fieldClass()}
              />
            </FormField>
            <FormField label="Twitter">
              <input
                type="url"
                value={form.twitter}
                onChange={(event) => updateField('twitter', event.target.value)}
                placeholder="https://twitter.com/..."
                className={fieldClass()}
              />
            </FormField>
            <FormField label="LinkedIn">
              <input
                type="url"
                value={form.linkedin}
                onChange={(event) => updateField('linkedin', event.target.value)}
                placeholder="https://linkedin.com/in/..."
                className={fieldClass()}
              />
            </FormField>
          </div>
        </SectionCard>

        {/* E. Bank Details */}
        <SectionCard
          icon={Landmark}
          title="E. Bank Details"
          description="Salary account information used for payroll."
        >
          <label className="mb-4 flex cursor-pointer items-start gap-2.5 rounded-xl border border-slate-200 bg-slate-50/70 p-3">
            <input
              type="checkbox"
              checked={skipBank}
              onChange={(event) => {
                setSkipBank(event.target.checked)
                setErrors((previous) => {
                  const next = { ...previous }
                  ;['bankName', 'holderName', 'bankBranch', 'ifsc', 'accountNo'].forEach((key) => {
                    delete next[key]
                  })
                  return next
                })
              }}
              className="mt-0.5 h-4 w-4 cursor-pointer rounded border-slate-300 accent-emerald-700"
            />
            <span>
              <span className="block text-[11px] font-bold text-slate-800">Skip Bank Details</span>
              <span className="block text-[10px] text-slate-500">
                Check this if bank information will be added later. Bank fields will be hidden.
              </span>
            </span>
          </label>

          {skipBank ? (
            <div className="rounded-xl border border-dashed border-slate-300 bg-slate-50/60 p-4 text-center text-[11px] font-medium text-slate-500">
              Bank details are skipped for this employee.
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <FormField label="Bank Name" required error={errors.bankName}>
                <input
                  type="text"
                  value={form.bankName}
                  onChange={(event) => updateField('bankName', event.target.value)}
                  placeholder="e.g. State Bank of India"
                  className={fieldClass(errors.bankName)}
                />
              </FormField>
              <FormField label="Holder Name" required error={errors.holderName}>
                <input
                  type="text"
                  value={form.holderName}
                  onChange={(event) => updateField('holderName', event.target.value)}
                  placeholder="Account holder name"
                  className={fieldClass(errors.holderName)}
                />
              </FormField>
              <FormField label="Bank Branch" required error={errors.bankBranch}>
                <input
                  type="text"
                  value={form.bankBranch}
                  onChange={(event) => updateField('bankBranch', event.target.value)}
                  placeholder="e.g. Lalpet Main"
                  className={fieldClass(errors.bankBranch)}
                />
              </FormField>
              <FormField label="Bank Address">
                <input
                  type="text"
                  value={form.bankAddress}
                  onChange={(event) => updateField('bankAddress', event.target.value)}
                  placeholder="Branch address"
                  className={fieldClass()}
                />
              </FormField>
              <FormField label="IFSC Code" required error={errors.ifsc}>
                <input
                  type="text"
                  value={form.ifsc}
                  onChange={(event) => updateField('ifsc', event.target.value.toUpperCase())}
                  placeholder="e.g. SBIN0001234"
                  className={fieldClass(errors.ifsc)}
                />
              </FormField>
              <FormField label="Account No" required error={errors.accountNo}>
                <input
                  type="text"
                  inputMode="numeric"
                  value={form.accountNo}
                  onChange={(event) => updateField('accountNo', event.target.value)}
                  placeholder="Bank account number"
                  className={fieldClass(errors.accountNo)}
                />
              </FormField>
            </div>
          )}
        </SectionCard>

        {/* Actions */}
        <div className="sticky bottom-0 z-10 rounded-2xl border border-slate-200/90 bg-white/95 p-4 shadow-lg backdrop-blur">
          <div className="flex flex-col-reverse gap-2.5 sm:flex-row sm:items-center sm:justify-end">
            <button
              type="button"
              onClick={() => navigate('/admin/employee')}
              disabled={submitting}
              className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-50 disabled:opacity-50"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={() => saveEmployee('another')}
              disabled={submitting}
              className="rounded-xl border border-emerald-300 bg-emerald-50 px-4 py-2 text-xs font-bold text-emerald-800 hover:bg-emerald-100 disabled:opacity-60"
            >
              Save &amp; Add Another
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-forest px-5 py-2 text-xs font-bold text-cream shadow-xs hover:bg-forest/90 disabled:opacity-70"
            >
              {submitting ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" /> Saving...
                </>
              ) : (
                <>
                  <Award className="h-4 w-4 text-gold" /> Save Employee
                </>
              )}
            </button>
          </div>
        </div>
      </form>
    </div>
  )
}
