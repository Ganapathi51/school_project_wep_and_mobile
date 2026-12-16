import { useCallback, useEffect, useMemo, useState } from 'react'
import { useOutletContext } from 'react-router-dom'
import {
  AlertTriangle,
  CheckCircle2,
  ClipboardCheck,
  Download,
  Edit2,
  FileCheck2,
  FilePlus2,
  FileText,
  Loader2,
  Plus,
  Search,
  Trash2,
  UserPlus,
  X,
} from 'lucide-react'
import { parseJsonResponse } from '../../lib/utils'

const STATUS_BADGES = {
  'Pending Review': 'border-amber-200 bg-amber-50 text-amber-800',
  Approved: 'border-emerald-200 bg-emerald-50 text-emerald-800',
  Rejected: 'border-rose-200 bg-rose-50 text-rose-700',
}

function readFileAsDataUrl(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => resolve(String(reader.result || ''))
    reader.onerror = () => reject(new Error('Could not read file.'))
    reader.readAsDataURL(file)
  })
}

export function AdminStaffAdmission() {
  const outletCtx = useOutletContext() || {}
  const selectedBranch = outletCtx.selectedBranch || 'all'

  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [toast, setToast] = useState(null)

  const [admissions, setAdmissions] = useState([])
  const [branches, setBranches] = useState([])
  const [departments, setDepartments] = useState([])
  const [designations, setDesignations] = useState([])
  const [roles, setRoles] = useState(['Teacher', 'Principal', 'Branch Admin', 'Arabic Staff', 'Accountant', 'Driver', 'Attender'])
  const [docTypes, setDocTypes] = useState([
    'Aadhar / PAN Card',
    'Qualification Certificate',
    'Appointment Letter',
    'Driving Licence',
    'Police Verification Certificate',
    'Experience Certificate',
    'Medical Fitness Certificate',
    'Other Employee Document',
  ])
  const [summary, setSummary] = useState({ total: 0, pendingReview: 0, approved: 0, rejected: 0 })

  const [searchQuery, setSearchQuery] = useState('')
  const [statusFilter, setStatusFilter] = useState('All')

  const [formOpen, setFormOpen] = useState(false)
  const [editingId, setEditingId] = useState(null)
  const [saving, setSaving] = useState(false)
  const [form, setForm] = useState({
    branchId: '',
    name: '',
    mobile: '',
    email: '',
    password: '',
    role: 'Teacher',
    departmentId: '',
    designationId: '',
    joiningDate: new Date().toISOString().slice(0, 10),
    qualification: '',
    gender: 'Male',
    dob: '',
    presentAddress: '',
    documents: [],
  })

  const [docDraft, setDocDraft] = useState({
    docType: 'Aadhar / PAN Card',
    title: '',
    documentNumber: '',
    issueDate: '',
    expiryDate: '',
    fileName: '',
    fileType: '',
    fileSize: 0,
    fileData: '',
    notes: '',
  })

  const [reviewModal, setReviewModal] = useState(null)
  const [reviewAction, setReviewAction] = useState('approve')
  const [reviewRemarks, setReviewRemarks] = useState('')
  const [reviewing, setReviewing] = useState(false)

  const showToast = (message, tone = 'success') => {
    setToast({ message, tone })
    setTimeout(() => setToast(null), 3800)
  }

  const loadBootstrap = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      const res = await fetch(`/api/staff-admissions/bootstrap?branch=${encodeURIComponent(selectedBranch)}`, {
        credentials: 'same-origin',
      })
      const data = await parseJsonResponse(res, 'Could not load staff admissions.')
      setAdmissions(Array.isArray(data.admissions) ? data.admissions : [])
      setBranches(Array.isArray(data.branches) ? data.branches : [])
      setDepartments(Array.isArray(data.departments) ? data.departments : [])
      setDesignations(Array.isArray(data.designations) ? data.designations : [])
      if (Array.isArray(data.roles) && data.roles.length) setRoles(data.roles)
      if (Array.isArray(data.docTypes) && data.docTypes.length) setDocTypes(data.docTypes)
      if (data.summary) setSummary(data.summary)
    } catch (err) {
      setError(err?.message || 'Unable to load staff admissions.')
    } finally {
      setLoading(false)
    }
  }, [selectedBranch])

  useEffect(() => {
    loadBootstrap()
  }, [loadBootstrap])

  const branchMap = useMemo(
    () => new Map(branches.map((b) => [String(b.id), b.name || b.shortName || b.code || `Branch ${b.id}`])),
    [branches],
  )
  const deptMap = useMemo(
    () => new Map(departments.map((d) => [String(d.id), d.name || d.id])),
    [departments],
  )

  const filteredDesignations = useMemo(() => {
    if (!form.departmentId) return designations
    return designations.filter((d) => String(d.departmentId) === String(form.departmentId))
  }, [designations, form.departmentId])

  const liveRequiredDocs = useMemo(() => {
    const base = ['Aadhar / PAN Card', 'Qualification Certificate', 'Appointment Letter']
    const desig = designations.find((d) => String(d.id) === String(form.designationId))
    if (`${form.role} ${desig?.name || ''}`.toLowerCase().includes('driver')) {
      base.push('Driving Licence')
    }
    return base
  }, [form.role, form.designationId, designations])

  const presentDocTypeSet = useMemo(
    () => new Set((form.documents || []).map((d) => d.docType)),
    [form.documents],
  )

  const filteredAdmissions = useMemo(() => {
    const q = searchQuery.trim().toLowerCase()
    return admissions.filter((a) => {
      if (statusFilter !== 'All' && a.status !== statusFilter) return false
      if (!q) return true
      return (
        String(a.name || '').toLowerCase().includes(q) ||
        String(a.applicationNo || '').toLowerCase().includes(q) ||
        String(a.mobile || '').toLowerCase().includes(q) ||
        String(a.role || '').toLowerCase().includes(q)
      )
    })
  }, [admissions, searchQuery, statusFilter])

  const openCreateModal = () => {
    setEditingId(null)
    const defaultDept = departments[0]?.id || ''
    const defaultDesig = designations.find((d) => String(d.departmentId) === String(defaultDept))?.id || designations[0]?.id || ''
    setForm({
      branchId: selectedBranch !== 'all' ? selectedBranch : (branches[0]?.id || '1'),
      name: '',
      mobile: '',
      email: '',
      password: '',
      role: roles[0] || 'Teacher',
      departmentId: defaultDept,
      designationId: defaultDesig,
      joiningDate: new Date().toISOString().slice(0, 10),
      qualification: '',
      gender: 'Male',
      dob: '',
      presentAddress: '',
      documents: [],
    })
    setDocDraft({
      docType: 'Aadhar / PAN Card',
      title: '',
      documentNumber: '',
      issueDate: '',
      expiryDate: '',
      fileName: '',
      fileType: '',
      fileSize: 0,
      fileData: '',
      notes: '',
    })
    setFormOpen(true)
  }

  const openEditModal = (adm) => {
    setEditingId(adm.id)
    setForm({
      branchId: adm.branchId || '1',
      name: adm.name || '',
      mobile: adm.mobile || '',
      email: adm.email || '',
      password: '',
      role: adm.role || 'Teacher',
      departmentId: adm.departmentId || '',
      designationId: adm.designationId || '',
      joiningDate: adm.joiningDate || '',
      qualification: adm.qualification || '',
      gender: adm.gender || 'Male',
      dob: adm.dob || '',
      presentAddress: adm.presentAddress || '',
      documents: Array.isArray(adm.documents) ? adm.documents : [],
    })
    setFormOpen(true)
  }

  const handleFilePick = async (e) => {
    const file = e.target.files?.[0]
    if (!file) return
    if (file.size > 5 * 1024 * 1024) {
      showToast('File size must be 5 MB or less.', 'error')
      return
    }
    try {
      const dataUrl = await readFileAsDataUrl(file)
      setDocDraft((prev) => ({
        ...prev,
        fileName: file.name,
        fileType: file.type,
        fileSize: file.size,
        fileData: dataUrl,
        title: prev.title || prev.docType,
      }))
    } catch (err) {
      showToast(err?.message || 'Failed to read file.', 'error')
    }
  }

  const addDraftDocument = () => {
    const title = (docDraft.title || docDraft.docType).trim()
    if (!title && !docDraft.documentNumber && !docDraft.fileData) {
      showToast('Enter a document title, document number, or upload a file.', 'error')
      return
    }
    setForm((prev) => ({
      ...prev,
      documents: [
        ...prev.documents,
        {
          id: `temp-${Date.now()}-${Math.random().toString(16).slice(2, 6)}`,
          ...docDraft,
          title,
        },
      ],
    }))
    setDocDraft({
      docType: docTypes.find((t) => !presentDocTypeSet.has(t) && t !== docDraft.docType) || 'Other Employee Document',
      title: '',
      documentNumber: '',
      issueDate: '',
      expiryDate: '',
      fileName: '',
      fileType: '',
      fileSize: 0,
      fileData: '',
      notes: '',
    })
  }

  const handleSaveAdmission = async (e) => {
    e.preventDefault()
    if (!form.name.trim() || !form.mobile.trim() || !form.departmentId || !form.designationId) {
      showToast('Name, mobile, department, and designation are required.', 'error')
      return
    }
    setSaving(true)
    try {
      const url = editingId
        ? `/api/staff-admissions/${encodeURIComponent(editingId)}`
        : '/api/staff-admissions'
      const res = await fetch(url, {
        method: editingId ? 'PUT' : 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'same-origin',
        body: JSON.stringify({
          ...form,
          resubmit: editingId ? true : undefined,
        }),
      })
      await parseJsonResponse(res, 'Could not save staff admission application.')
      setFormOpen(false)
      showToast(editingId ? 'Staff onboarding record & documents updated.' : 'Staff admission submitted as Pending Review.')
      await loadBootstrap()
    } catch (err) {
      showToast(err?.message || 'Save failed.', 'error')
    } finally {
      setSaving(false)
    }
  }

  const handleReviewSubmit = async (e) => {
    e.preventDefault()
    if (!reviewModal) return
    setReviewing(true)
    try {
      const res = await fetch(`/api/staff-admissions/${encodeURIComponent(reviewModal.id)}/review`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'same-origin',
        body: JSON.stringify({
          action: reviewAction,
          reviewRemarks: reviewRemarks.trim(),
        }),
      })
      const data = await parseJsonResponse(res, 'Failed to process approval.')
      setReviewModal(null)
      if (reviewAction === 'approve') {
        showToast(`Approved! Staff onboarded (${data.approvedEmployeeCode}) with ${data.syncedDocsCount} synced document(s).`)
      } else {
        showToast('Staff admission application rejected.')
      }
      await loadBootstrap()
    } catch (err) {
      showToast(err?.message || 'Approval check failed.', 'error')
    } finally {
      setReviewing(false)
    }
  }

  const handleDelete = async (adm) => {
    if (!window.confirm(`Delete staff admission "${adm.name}" (${adm.applicationNo})?`)) return
    try {
      const res = await fetch(`/api/staff-admissions/${encodeURIComponent(adm.id)}`, {
        method: 'DELETE',
        credentials: 'same-origin',
      })
      if (!res.ok) await parseJsonResponse(res, 'Delete failed.')
      showToast('Staff admission record removed.')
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
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-700 border border-emerald-200">
            <UserPlus className="h-6 w-6" />
          </div>
          <div>
            <h1 className="font-display text-xl font-bold text-slate-900">
              Staff Admission &amp; Documents Onboarding
            </h1>
            <p className="text-xs text-slate-500">
              Record staff onboarding applications &amp; mandatory documents (Aadhar/PAN, Qualification Certificate, Appointment Letter + Driving Licence for Drivers). Branch Admin or Super Admin approval activates the employee and syncs documents.
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={openCreateModal}
          className="inline-flex items-center gap-2 rounded-xl bg-forest px-4 py-2.5 text-xs font-bold text-cream shadow-xs hover:bg-forest/90 cursor-pointer"
        >
          <Plus className="h-4 w-4" />
          New Staff Admission
        </button>
      </div>

      {/* KPIs */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
          <p className="text-[10.5px] font-bold uppercase tracking-wider text-slate-400">Applications</p>
          <p className="mt-1 text-2xl font-black text-slate-900">{summary.total}</p>
        </div>
        <div className="rounded-2xl border border-amber-200 bg-amber-50/50 p-4 shadow-xs">
          <p className="text-[10.5px] font-bold uppercase tracking-wider text-amber-700">Pending Review</p>
          <p className="mt-1 text-2xl font-black text-amber-900">{summary.pendingReview}</p>
        </div>
        <div className="rounded-2xl border border-emerald-200 bg-emerald-50/50 p-4 shadow-xs">
          <p className="text-[10.5px] font-bold uppercase tracking-wider text-emerald-700">Approved &amp; Active</p>
          <p className="mt-1 text-2xl font-black text-emerald-900">{summary.approved}</p>
        </div>
        <div className="rounded-2xl border border-rose-200 bg-rose-50/50 p-4 shadow-xs">
          <p className="text-[10.5px] font-bold uppercase tracking-wider text-rose-700">Rejected</p>
          <p className="mt-1 text-2xl font-black text-rose-900">{summary.rejected}</p>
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
            placeholder="Search application no, staff name, mobile, role..."
            className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2 pl-9 pr-3 text-xs text-slate-800 focus:border-forest focus:bg-white focus:outline-none"
          />
        </div>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-700"
        >
          <option value="All">All Statuses</option>
          <option value="Pending Review">Pending Review</option>
          <option value="Approved">Approved</option>
          <option value="Rejected">Rejected</option>
        </select>
      </div>

      {/* Applications Table */}
      <div className="rounded-2xl border border-slate-200 bg-white shadow-xs overflow-hidden">
        {loading ? (
          <div className="flex items-center justify-center gap-2 py-16 text-xs font-semibold text-slate-500">
            <Loader2 className="h-5 w-5 animate-spin text-emerald-700" />
            <span>Loading staff admissions &amp; document checklists...</span>
          </div>
        ) : error ? (
          <div className="p-8 text-center text-xs font-semibold text-rose-600">{error}</div>
        ) : filteredAdmissions.length === 0 ? (
          <div className="p-12 text-center space-y-2">
            <FileCheck2 className="mx-auto h-8 w-8 text-slate-300" />
            <p className="text-sm font-bold text-slate-700">No staff admission records yet</p>
            <p className="text-xs text-slate-400">Click &quot;New Staff Admission&quot; to record staff details and upload onboarding documents.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-slate-100 bg-slate-50 text-[10.5px] font-bold uppercase tracking-wider text-slate-500">
                <tr>
                  <th className="py-3 px-4">Application No</th>
                  <th className="py-3 px-4">Staff Applicant</th>
                  <th className="py-3 px-4">Role &amp; Campus</th>
                  <th className="py-3 px-4">Required Documents</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredAdmissions.map((adm) => {
                  const chk = adm.checklist || {}
                  return (
                    <tr key={adm.id} className="hover:bg-slate-50/70">
                      <td className="py-3 px-4">
                        <span className="font-mono font-bold text-emerald-800">{adm.applicationNo}</span>
                        <p className="text-[10.5px] text-slate-400">Join: {adm.joiningDate || '—'}</p>
                      </td>
                      <td className="py-3 px-4">
                        <p className="font-bold text-slate-900">{adm.name}</p>
                        <p className="text-[10.5px] text-slate-500">
                          {adm.mobile}{adm.email ? ` • ${adm.email}` : ''}
                        </p>
                        {adm.qualification && <p className="text-[10px] text-slate-400">{adm.qualification}</p>}
                      </td>
                      <td className="py-3 px-4">
                        <p className="font-semibold text-slate-800">{adm.role}</p>
                        <p className="text-[10.5px] text-slate-500">
                          {deptMap.get(String(adm.departmentId)) || ''} {adm.designationName ? `• ${adm.designationName}` : ''}
                        </p>
                        <p className="text-[10px] text-slate-400">{branchMap.get(String(adm.branchId)) || `Branch ${adm.branchId}`}</p>
                      </td>
                      <td className="py-3 px-4">
                        <div className="space-y-1">
                          <span
                            className={`inline-block rounded-full border px-2 py-0.5 text-[10px] font-bold ${
                              chk.isChecklistComplete
                                ? 'border-emerald-200 bg-emerald-50 text-emerald-700'
                                : 'border-rose-200 bg-rose-50 text-rose-700'
                            }`}
                          >
                            {chk.isChecklistComplete
                              ? `Complete (${(chk.presentDocTypes || []).length}/${(chk.requiredDocTypes || []).length} req)`
                              : `Missing: ${(chk.missingDocTypes || []).join(', ')}`}
                          </span>
                          <p className="text-[10.5px] text-slate-500">
                            {(adm.documents || []).length} document(s) attached
                          </p>
                        </div>
                      </td>
                      <td className="py-3 px-4">
                        <span className={`inline-block rounded-full border px-2.5 py-0.5 text-[10px] font-bold ${STATUS_BADGES[adm.status] || STATUS_BADGES['Pending Review']}`}>
                          {adm.status}
                        </span>
                        {adm.reviewedByName && (
                          <p className="mt-0.5 text-[10px] text-slate-400">By {adm.reviewedByName}</p>
                        )}
                      </td>
                      <td className="py-3 px-4 text-right">
                        <div className="inline-flex items-center gap-1.5">
                          {adm.status !== 'Approved' && (
                            <button
                              type="button"
                              onClick={() => openEditModal(adm)}
                              title="Edit Details & Documents"
                              className="rounded-lg border border-slate-200 p-1.5 text-slate-600 hover:bg-slate-50 cursor-pointer"
                            >
                              <Edit2 className="h-3.5 w-3.5" />
                            </button>
                          )}
                          {adm.status === 'Pending Review' && (
                            <button
                              type="button"
                              onClick={() => {
                                setReviewModal(adm)
                                setReviewAction('approve')
                                setReviewRemarks('')
                              }}
                              className="inline-flex items-center gap-1 rounded-lg border border-emerald-200 bg-emerald-50 px-2.5 py-1 text-[10.5px] font-bold text-emerald-800 hover:bg-emerald-100 cursor-pointer"
                            >
                              <ClipboardCheck className="h-3.5 w-3.5" /> Review
                            </button>
                          )}
                          {adm.status !== 'Approved' && (
                            <button
                              type="button"
                              onClick={() => handleDelete(adm)}
                              title="Delete Application"
                              className="rounded-lg border border-slate-200 p-1.5 text-slate-500 hover:bg-rose-50 hover:text-rose-600 cursor-pointer"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* CREATE / EDIT STAFF ADMISSION MODAL */}
      {formOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-3 sm:p-5 animate-fade-overlay">
          <form
            onSubmit={handleSaveAdmission}
            className="w-full max-w-3xl max-h-[92vh] flex flex-col rounded-3xl border border-slate-200 bg-white shadow-2xl overflow-hidden animate-modal-pop"
          >
            <div className="flex items-center justify-between border-b border-slate-100 px-6 py-4">
              <div>
                <h2 className="font-display text-lg font-bold text-slate-900">
                  {editingId ? 'Edit Staff Admission & Onboarding Docs' : 'New Staff Admission & Onboarding'}
                </h2>
                <p className="text-xs text-slate-500">All staff admissions require Admin verification &amp; mandatory onboarding documents before activation.</p>
              </div>
              <button
                type="button"
                onClick={() => setFormOpen(false)}
                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-6 space-y-5 text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Campus Branch *</label>
                  <select
                    value={form.branchId}
                    onChange={(e) => setForm((p) => ({ ...p, branchId: e.target.value }))}
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-900"
                  >
                    {branches.map((b) => (
                      <option key={b.id} value={b.id}>{b.name || b.shortName || b.code}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Staff Role *</label>
                  <select
                    value={form.role}
                    onChange={(e) => setForm((p) => ({ ...p, role: e.target.value }))}
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-900"
                  >
                    {roles.map((r) => (
                      <option key={r} value={r}>{r}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Joining Date</label>
                  <input
                    type="date"
                    value={form.joiningDate}
                    onChange={(e) => setForm((p) => ({ ...p, joiningDate: e.target.value }))}
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-900"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Department *</label>
                  <select
                    required
                    value={form.departmentId}
                    onChange={(e) => setForm((p) => ({ ...p, departmentId: e.target.value }))}
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-900"
                  >
                    <option value="">Select department...</option>
                    {departments.map((d) => (
                      <option key={d.id} value={d.id}>{d.name}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Designation *</label>
                  <select
                    required
                    value={form.designationId}
                    onChange={(e) => setForm((p) => ({ ...p, designationId: e.target.value }))}
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-900"
                  >
                    <option value="">Select designation...</option>
                    {filteredDesignations.map((d) => (
                      <option key={d.id} value={d.id}>{d.name}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Full Name *</label>
                  <input
                    required
                    type="text"
                    value={form.name}
                    onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))}
                    placeholder="e.g., Imran Khan"
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-900"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Mobile *</label>
                  <input
                    required
                    type="text"
                    value={form.mobile}
                    onChange={(e) => setForm((p) => ({ ...p, mobile: e.target.value }))}
                    placeholder="10-digit mobile"
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 font-mono text-xs text-slate-900"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Qualification</label>
                  <input
                    type="text"
                    value={form.qualification}
                    onChange={(e) => setForm((p) => ({ ...p, qualification: e.target.value }))}
                    placeholder="e.g., M.Sc., B.Ed."
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-900"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Portal Email (Optional for Login)</label>
                  <input
                    type="email"
                    value={form.email}
                    onChange={(e) => setForm((p) => ({ ...p, email: e.target.value }))}
                    placeholder="staff@jhschool.edu"
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-900"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Portal Password (8+ chars, Optional)</label>
                  <input
                    type="password"
                    value={form.password}
                    onChange={(e) => setForm((p) => ({ ...p, password: e.target.value }))}
                    placeholder="Activated only upon Approval"
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-900"
                  />
                </div>
              </div>

              {/* Required Onboarding Document Checklist */}
              <div className="rounded-2xl border border-slate-200 bg-slate-50/70 p-4 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="text-xs font-bold text-slate-800 uppercase tracking-wider">
                    Required Onboarding Document Checklist
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {liveRequiredDocs.map((reqDoc) => {
                      const ok = presentDocTypeSet.has(reqDoc)
                      return (
                        <span
                          key={reqDoc}
                          className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[10px] font-bold ${
                            ok
                              ? 'bg-emerald-100 text-emerald-800'
                              : 'bg-amber-100 text-amber-800'
                          }`}
                        >
                          {ok ? <CheckCircle2 className="h-3 w-3" /> : null}
                          {reqDoc}
                        </span>
                      )
                    })}
                  </div>
                </div>

                {/* Add Document Row */}
                <div className="grid grid-cols-1 sm:grid-cols-4 gap-2.5 pt-2 border-t border-slate-200">
                  <select
                    value={docDraft.docType}
                    onChange={(e) => setDocDraft((p) => ({ ...p, docType: e.target.value }))}
                    className="rounded-xl border border-slate-200 bg-white px-2.5 py-2 text-xs text-slate-900"
                  >
                    {docTypes.map((dt) => (
                      <option key={dt} value={dt}>{dt}</option>
                    ))}
                  </select>
                  <input
                    type="text"
                    value={docDraft.documentNumber}
                    onChange={(e) => setDocDraft((p) => ({ ...p, documentNumber: e.target.value }))}
                    placeholder="Doc / Certificate No."
                    className="rounded-xl border border-slate-200 bg-white px-2.5 py-2 text-xs text-slate-900"
                  />
                  <label className="flex items-center justify-center rounded-xl border border-dashed border-slate-300 bg-white px-2.5 py-2 text-[11px] font-semibold text-slate-600 hover:border-forest cursor-pointer truncate">
                    <FilePlus2 className="mr-1.5 h-3.5 w-3.5 shrink-0" />
                    <span className="truncate">{docDraft.fileName || 'Upload PDF / Image'}</span>
                    <input type="file" className="hidden" accept=".pdf,image/*" onChange={handleFilePick} />
                  </label>
                  <button
                    type="button"
                    onClick={addDraftDocument}
                    className="rounded-xl bg-emerald-700 px-3 py-2 text-xs font-bold text-white hover:bg-emerald-800 cursor-pointer"
                  >
                    + Attach Doc
                  </button>
                </div>

                {(form.documents || []).length > 0 && (
                  <div className="divide-y divide-slate-200 rounded-xl border border-slate-200 bg-white overflow-hidden">
                    {form.documents.map((d, idx) => (
                      <div key={d.id || idx} className="flex items-center justify-between gap-2 px-3 py-2">
                        <div>
                          <p className="font-bold text-slate-900">{d.docType}</p>
                          <p className="text-[10.5px] text-slate-500">
                            {d.title}
                            {d.documentNumber ? ` • #${d.documentNumber}` : ''}
                            {d.fileName ? ` • ${d.fileName}` : ''}
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() =>
                            setForm((prev) => ({
                              ...prev,
                              documents: prev.documents.filter((_, i) => i !== idx),
                            }))
                          }
                          className="rounded-lg p-1 text-rose-600 hover:bg-rose-50 cursor-pointer"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>

            <div className="flex items-center justify-end gap-2.5 border-t border-slate-100 bg-slate-50/70 px-6 py-3.5">
              <button
                type="button"
                onClick={() => setFormOpen(false)}
                className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-600 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving}
                className="inline-flex items-center gap-1.5 rounded-xl bg-forest px-5 py-2 text-xs font-bold text-cream hover:bg-forest/90 disabled:opacity-60 cursor-pointer"
              >
                {saving && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                {editingId ? 'Save Changes' : 'Submit Staff Admission'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* ADMIN REVIEW & APPROVAL MODAL */}
      {reviewModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4 animate-fade-overlay">
          <form
            onSubmit={handleReviewSubmit}
            className="w-full max-w-lg rounded-3xl border border-slate-200 bg-white shadow-2xl overflow-hidden animate-modal-pop"
          >
            <div className="flex items-center justify-between border-b border-slate-100 px-6 py-4">
              <div>
                <h2 className="font-display text-lg font-bold text-slate-900">Review Staff Admission</h2>
                <p className="text-xs text-slate-500">
                  {reviewModal.name} ({reviewModal.applicationNo}) • {reviewModal.role}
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
              <div className="rounded-xl border border-slate-200 bg-slate-50 p-3 space-y-1.5">
                <p className="font-bold text-slate-800">Checklist Verification</p>
                {reviewModal.checklist?.isChecklistComplete ? (
                  <p className="text-emerald-700 font-semibold">
                    All required staff documents recorded ({(reviewModal.checklist.requiredDocTypes || []).join(', ')}).
                  </p>
                ) : (
                  <p className="text-rose-700 font-semibold">
                    Missing required document(s): {(reviewModal.checklist?.missingDocTypes || []).join(', ')}. Attach missing document(s) before approving.
                  </p>
                )}
              </div>

              {(reviewModal.documents || []).length > 0 && (
                <div className="space-y-1.5">
                  <p className="font-bold text-slate-700">Attached Documents ({reviewModal.documents.length})</p>
                  {reviewModal.documents.map((doc) => (
                    <div key={doc.id} className="flex items-center justify-between rounded-xl border border-slate-200 px-3 py-2">
                      <span className="flex items-center gap-1.5 font-semibold text-slate-800">
                        <FileText className="h-3.5 w-3.5 text-emerald-700" />
                        {doc.docType} {doc.documentNumber ? `(#${doc.documentNumber})` : ''}
                      </span>
                      {doc.hasFile && (
                        <a
                          href={`/api/staff-admissions/${encodeURIComponent(reviewModal.id)}/documents/${encodeURIComponent(doc.id)}/download`}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-700 hover:underline"
                        >
                          <Download className="h-3 w-3" /> File
                        </a>
                      )}
                    </div>
                  ))}
                </div>
              )}

              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setReviewAction('approve')}
                  className={`flex-1 rounded-xl border py-2 font-bold cursor-pointer ${
                    reviewAction === 'approve'
                      ? 'border-emerald-600 bg-emerald-50 text-emerald-800'
                      : 'border-slate-200 bg-white text-slate-600'
                  }`}
                >
                  Approve &amp; Activate Staff
                </button>
                <button
                  type="button"
                  onClick={() => setReviewAction('reject')}
                  className={`flex-1 rounded-xl border py-2 font-bold cursor-pointer ${
                    reviewAction === 'reject'
                      ? 'border-rose-600 bg-rose-50 text-rose-800'
                      : 'border-slate-200 bg-white text-slate-600'
                  }`}
                >
                  Reject Application
                </button>
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">Admin Review Remarks</label>
                <textarea
                  rows={2}
                  value={reviewRemarks}
                  onChange={(e) => setReviewRemarks(e.target.value)}
                  placeholder="Verification remarks..."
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
                disabled={reviewing || (reviewAction === 'approve' && !reviewModal.checklist?.isChecklistComplete)}
                className={`inline-flex items-center gap-1.5 rounded-xl px-5 py-2 text-xs font-bold text-white disabled:opacity-50 cursor-pointer ${
                  reviewAction === 'approve' ? 'bg-emerald-700 hover:bg-emerald-800' : 'bg-rose-600 hover:bg-rose-700'
                }`}
              >
                {reviewing && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                {reviewAction === 'approve' ? 'Approve & Sync Employee' : 'Confirm Reject'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  )
}

export default AdminStaffAdmission
