import { useEffect, useMemo, useState } from 'react'
import { useNavigate, useOutletContext } from 'react-router-dom'
import {
  AlertTriangle,
  BellRing,
  Building2,
  CheckCircle2,
  Clock,
  Download,
  Edit,
  FileCheck2,
  FileText,
  GraduationCap,
  History,
  Plus,
  RefreshCw,
  Send,
  ShieldAlert,
  Trash2,
  Users,
} from 'lucide-react'
import {
  createDocumentRecord,
  deleteDocumentRecord,
  downloadDocumentAttachment,
  renewDocumentRecord,
  runDocumentRemindersCheck,
  sendDocumentManualReminder,
  updateDocumentRecord,
  useDocumentsStore,
} from '../../data/documentsStore'
import {
  ConfirmDialog,
  EmptyState,
  Field,
  Modal,
  PageHeader,
  Panel,
  Paginator,
  SearchBox,
  SummaryCard,
  ToastHost,
  inputClass,
  selectClass,
  useToast,
} from './academic/AcademicUI'

const PAGE_SIZE = 10

const DOC_TYPES_BY_CATEGORY = {
  school: [
    'School Recognition Certificate',
    'Fire Safety NOC',
    'Building Stability Certificate',
    'Sanitary & Health Certificate',
    'Board / CBSE Affiliation Certificate',
    'Trust / Society Registration',
    'Land Lease / Ownership Deed',
    'Transport Fitness & Permit Bundle',
    'Other School Document',
  ],
  student: [
    'Birth Certificate',
    'Aadhar Card',
    'Transfer Certificate (TC)',
    'Community Certificate',
    'Previous Marksheet',
    'Medical Fitness Record',
    'Income Certificate',
    'Other Student Document',
  ],
  employee: [
    'Appointment Letter',
    'Qualification Certificate',
    'Aadhar / PAN Card',
    'Driving Licence',
    'Police Verification Certificate',
    'Experience Certificate',
    'Medical Fitness Certificate',
    'Other Employee Document',
  ],
}

const EXPIRY_BADGES = {
  Expired: 'border-rose-300 bg-rose-50 text-rose-800',
  'Expiring in 1 Day': 'border-rose-200 bg-rose-50 text-rose-700',
  'Expiring in 1 Week': 'border-amber-200 bg-amber-50 text-amber-800',
  'Expiring in 1 Month': 'border-blue-200 bg-blue-50 text-blue-800',
  Active: 'border-emerald-200 bg-emerald-50 text-emerald-700',
  'No Expiry': 'border-slate-200 bg-slate-100 text-slate-600',
}

function readFileAsDataUrl(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => resolve(String(reader.result || ''))
    reader.onerror = () => reject(new Error('Failed to read selected file.'))
    reader.readAsDataURL(file)
  })
}

function formatDaysLabel(doc) {
  if (!doc.expiryDate) return 'No expiry'
  if (doc.daysRemaining == null) return doc.expiryDate
  if (doc.daysRemaining < 0) {
    const d = Math.abs(doc.daysRemaining)
    return `Expired ${d}d ago`
  }
  if (doc.daysRemaining === 0) return 'Expires today'
  if (doc.daysRemaining === 1) return 'Expires in 1 day'
  return `${doc.daysRemaining} days left`
}

export function AdminDocuments({ initialTab = 'school' }) {
  const outletCtx = useOutletContext() || {}
  const currentUser = outletCtx.currentUser || null
  const globalBranch = outletCtx.selectedBranch || 'all'
  const navigate = useNavigate()
  const store = useDocumentsStore(globalBranch)
  const { toast, notify, clearToast } = useToast()

  const isAuthorized = currentUser?.role === 'super_admin' || currentUser?.role === 'admin'
  const isBranchAdmin = currentUser?.role === 'admin'

  const [tab, setTab] = useState(initialTab)
  useEffect(() => setTab(initialTab), [initialTab])

  const [search, setSearch] = useState('')
  const [branchFilter, setBranchFilter] = useState(globalBranch)
  const [expiryFilter, setExpiryFilter] = useState('All')
  const [page, setPage] = useState(1)

  useEffect(() => {
    setBranchFilter(isBranchAdmin ? String(currentUser?.branchId || '1') : globalBranch)
    setPage(1)
  }, [globalBranch, isBranchAdmin, currentUser])

  const [formModal, setFormModal] = useState({ open: false, editing: null })
  const [form, setForm] = useState({
    category: 'school',
    branchId: '1',
    ownerId: '',
    docType: DOC_TYPES_BY_CATEGORY.school[0],
    title: '',
    documentNumber: '',
    issueDate: '',
    expiryDate: '',
    notes: '',
    fileName: '',
    fileType: '',
    fileSize: 0,
    fileData: undefined,
  })
  const [saving, setSaving] = useState(false)

  const [renewModal, setRenewModal] = useState({ open: false, doc: null })
  const [renewForm, setRenewForm] = useState({
    issueDate: new Date().toISOString().slice(0, 10),
    expiryDate: '',
    documentNumber: '',
    notes: '',
    fileName: '',
    fileType: '',
    fileSize: 0,
    fileData: undefined,
  })

  const [remindModal, setRemindModal] = useState({ open: false, doc: null })
  const [remindForm, setRemindForm] = useState({ milestone: '30d', message: '' })

  const [historyDoc, setHistoryDoc] = useState(null)
  const [deleting, setDeleting] = useState(null)

  const branchName = (id) => {
    const match = store.branches.find((b) => String(b.id) === String(id))
    return match ? (match.shortName || match.name) : `Branch ${id}`
  }

  const switchTab = (nextTab) => {
    setTab(nextTab)
    setPage(1)
    setExpiryFilter('All')
    navigate(`/admin/documents/${nextTab}`)
  }

  const filteredDocs = useMemo(() => {
    if (tab === 'reminders') return []
    const q = search.trim().toLowerCase()
    return store.documents.filter((d) => {
      if (d.category !== tab) return false
      if (branchFilter !== 'all' && String(d.branchId) !== String(branchFilter)) return false
      if (tab === 'school' && expiryFilter !== 'All' && d.expiryStatus !== expiryFilter) return false
      if (q) {
        const hay = `${d.title} ${d.docType} ${d.documentNumber} ${d.ownerName} ${d.notes}`.toLowerCase()
        if (!hay.includes(q)) return false
      }
      return true
    })
  }, [store.documents, tab, branchFilter, expiryFilter, search])

  const filteredReminders = useMemo(() => {
    const q = search.trim().toLowerCase()
    const docMap = new Map(store.documents.map((d) => [d.id, d]))
    return store.reminders
      .map((r) => ({ ...r, doc: docMap.get(r.documentId) || null }))
      .filter((r) => {
        if (branchFilter !== 'all' && String(r.branchId) !== String(branchFilter)) return false
        if (q) {
          const hay = `${r.title} ${r.message} ${r.doc?.title || ''} ${r.milestone}`.toLowerCase()
          if (!hay.includes(q)) return false
        }
        return true
      })
  }, [store.reminders, store.documents, branchFilter, search])

  const activeList = tab === 'reminders' ? filteredReminders : filteredDocs
  const totalPages = Math.max(1, Math.ceil(activeList.length / PAGE_SIZE))
  const safePage = Math.min(page, totalPages)
  const pageRows = activeList.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE)

  if (!isAuthorized) {
    return (
      <div className="max-w-3xl mx-auto p-6">
        <Panel className="p-8 text-center">
          <ShieldAlert className="h-10 w-10 text-rose-600 mx-auto mb-3" />
          <h2 className="text-base font-bold text-slate-900">Access Restricted</h2>
          <p className="text-xs text-slate-600 mt-1">Only Super Admin and Branch Admin are authorized to access Document Management.</p>
        </Panel>
      </div>
    )
  }

  const openAdd = (cat = tab === 'reminders' ? 'school' : tab) => {
    const defaultBranch = isBranchAdmin
      ? String(currentUser?.branchId || '1')
      : (branchFilter !== 'all' ? branchFilter : (store.branches[0]?.id || '1'))
    const docType = DOC_TYPES_BY_CATEGORY[cat]?.[0] || 'Other Document'
    setFormModal({ open: true, editing: null })
    setForm({
      category: cat,
      branchId: defaultBranch,
      ownerId: '',
      docType,
      title: '',
      documentNumber: '',
      issueDate: new Date().toISOString().slice(0, 10),
      expiryDate: '',
      notes: '',
      fileName: '',
      fileType: '',
      fileSize: 0,
      fileData: undefined,
    })
  }

  const openEdit = (doc) => {
    setFormModal({ open: true, editing: doc })
    setForm({
      category: doc.category,
      branchId: String(doc.branchId || '1'),
      ownerId: doc.ownerId || '',
      docType: doc.docType || DOC_TYPES_BY_CATEGORY[doc.category]?.[0] || '',
      title: doc.title || '',
      documentNumber: doc.documentNumber || '',
      issueDate: doc.issueDate || '',
      expiryDate: doc.expiryDate || '',
      notes: doc.notes || '',
      fileName: doc.fileName || '',
      fileType: doc.fileType || '',
      fileSize: doc.fileSize || 0,
      fileData: undefined,
    })
  }

  const handleFileSelect = async (e, target = 'main') => {
    const file = e.target.files?.[0]
    if (!file) return
    if (file.size > 6 * 1024 * 1024) {
      notify('File must be under 6 MB.', 'error')
      return
    }
    try {
      const dataUrl = await readFileAsDataUrl(file)
      if (target === 'renew') {
        setRenewForm((p) => ({ ...p, fileName: file.name, fileType: file.type, fileSize: file.size, fileData: dataUrl }))
      } else {
        setForm((p) => ({ ...p, fileName: file.name, fileType: file.type, fileSize: file.size, fileData: dataUrl }))
      }
    } catch (err) {
      notify(err.message || 'Unable to read file.', 'error')
    }
  }

  const saveForm = async (e) => {
    e.preventDefault()
    if (!form.title.trim()) {
      notify('Document title is required.', 'error')
      return
    }
    if (form.category !== 'school' && !form.ownerId) {
      notify(`Please select a ${form.category} record.`, 'error')
      return
    }
    if (form.category === 'school' && !form.expiryDate) {
      notify('Expiry date is required for school documents.', 'error')
      return
    }
    setSaving(true)
    try {
      const payload = {
        ...form,
        ...(form.fileData === undefined ? { fileData: undefined } : {}),
      }
      if (formModal.editing) {
        await updateDocumentRecord(formModal.editing.id, payload)
        notify('Document updated successfully.')
      } else {
        await createDocumentRecord(payload)
        notify('Document saved successfully.')
      }
      setFormModal({ open: false, editing: null })
    } catch (err) {
      notify(err.message || 'Unable to save document.', 'error')
    } finally {
      setSaving(false)
    }
  }

  const openRenew = (doc) => {
    setRenewModal({ open: true, doc })
    setRenewForm({
      issueDate: new Date().toISOString().slice(0, 10),
      expiryDate: '',
      documentNumber: doc.documentNumber || '',
      notes: '',
      fileName: '',
      fileType: '',
      fileSize: 0,
      fileData: undefined,
    })
  }

  const submitRenewal = async (e) => {
    e.preventDefault()
    if (!renewModal.doc) return
    if (!renewForm.expiryDate) {
      notify('New expiry date is required.', 'error')
      return
    }
    setSaving(true)
    try {
      await renewDocumentRecord(renewModal.doc.id, renewForm)
      notify(`School document "${renewModal.doc.title}" renewed successfully.`)
      setRenewModal({ open: false, doc: null })
    } catch (err) {
      notify(err.message || 'Failed to renew document.', 'error')
    } finally {
      setSaving(false)
    }
  }

  const openRemind = (doc) => {
    const milestone = doc.expiryStatus === 'Expired'
      ? 'expired'
      : doc.expiryStatus === 'Expiring in 1 Day'
        ? '1d'
        : doc.expiryStatus === 'Expiring in 1 Week'
          ? '7d'
          : '30d'
    setRemindModal({ open: true, doc })
    setRemindForm({ milestone, message: '' })
  }

  const submitManualReminder = async () => {
    if (!remindModal.doc) return
    setSaving(true)
    try {
      await sendDocumentManualReminder(remindModal.doc.id, remindForm)
      notify(`Renewal reminder sent for "${remindModal.doc.title}".`)
      setRemindModal({ open: false, doc: null })
    } catch (err) {
      notify(err.message || 'Failed to send reminder.', 'error')
    } finally {
      setSaving(false)
    }
  }

  const triggerDueReminderCheck = async () => {
    try {
      const res = await runDocumentRemindersCheck(branchFilter)
      notify(`Checked school documents: ${res.dispatchedCount} due reminder(s) sent.`)
    } catch (err) {
      notify(err.message || 'Reminder check failed.', 'error')
    }
  }

  const handleDownload = async (doc) => {
    try {
      const res = await downloadDocumentAttachment(doc.id)
      if (!res.fileData) {
        notify('No file attached to this document.', 'error')
        return
      }
      const a = document.createElement('a')
      a.href = res.fileData
      a.download = res.fileName || `${doc.title || 'document'}`
      document.body.appendChild(a)
      a.click()
      document.body.removeChild(a)
    } catch (err) {
      notify(err.message || 'Unable to download attachment.', 'error')
    }
  }

  const confirmDelete = async () => {
    if (!deleting) return
    try {
      await deleteDocumentRecord(deleting.id)
      notify(`Deleted "${deleting.title}".`)
      setDeleting(null)
    } catch (err) {
      notify(err.message || 'Unable to delete document.', 'error')
    }
  }

  const branchStudents = store.students.filter((s) => !form.branchId || form.branchId === 'all' || String(s.branchId) === String(form.branchId))
  const branchEmployees = store.employees.filter((emp) => !form.branchId || form.branchId === 'all' || String(emp.branchId) === String(form.branchId))

  return (
    <div className="space-y-5 max-w-7xl mx-auto">
      <ToastHost toast={toast} onClose={clearToast} />
      <PageHeader
        icon={FileText}
        title="Document Management"
        subtitle="Admin & Branch Admin portal for Student, Employee, and School Document expiry & renewal reminders"
      >
        <button
          type="button"
          onClick={triggerDueReminderCheck}
          className="inline-flex items-center gap-1.5 rounded-xl border border-amber-300 bg-amber-50 px-3 py-2 text-xs font-bold text-amber-800 hover:bg-amber-100"
        >
          <BellRing className="h-4 w-4" /> Check Expiry Reminders
        </button>
        <button
          type="button"
          onClick={() => openAdd(tab === 'reminders' ? 'school' : tab)}
          className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-800 px-4 py-2 text-xs font-bold text-white hover:bg-emerald-900"
        >
          <Plus className="h-4 w-4" /> Upload Document
        </button>
      </PageHeader>

      {store.summary.expiredSchoolDocuments > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-rose-300 bg-rose-50 px-4 py-3 text-xs text-rose-900">
          <div className="flex items-center gap-2.5">
            <AlertTriangle className="h-5 w-5 text-rose-600 shrink-0" />
            <div>
              <p className="font-bold">
                {store.summary.expiredSchoolDocuments} Expired School Document{store.summary.expiredSchoolDocuments === 1 ? '' : 's'} — Renewal Required
              </p>
              <p className="text-rose-700">Expired school documents must be renewed immediately to maintain compliance.</p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => { setTab('school'); setExpiryFilter('Expired'); setPage(1); navigate('/admin/documents/school') }}
            className="rounded-xl bg-rose-700 px-3 py-1.5 font-bold text-white hover:bg-rose-800"
          >
            View Expired & Renew
          </button>
        </div>
      )}

      <div className="grid grid-cols-2 lg:grid-cols-5 gap-3">
        <SummaryCard label="School Docs" value={store.summary.schoolDocuments} icon={Building2} tone="emerald" />
        <SummaryCard label="Expired (Must Renew)" value={store.summary.expiredSchoolDocuments} icon={AlertTriangle} tone="rose" />
        <SummaryCard label="Due in 1 Day / 1 Week" value={store.summary.expiring1Day + store.summary.expiring1Week} icon={Clock} tone="gold" />
        <SummaryCard label="Student Docs" value={store.summary.studentDocuments} icon={GraduationCap} tone="blue" />
        <SummaryCard label="Employee Docs" value={store.summary.employeeDocuments} icon={Users} tone="slate" />
      </div>

      <div className="flex flex-wrap gap-2">
        {[
          { key: 'school', label: 'School Documents & Expiry', icon: Building2 },
          { key: 'student', label: 'Student Documents', icon: GraduationCap },
          { key: 'employee', label: 'Employee Documents', icon: Users },
          { key: 'reminders', label: `Renewal Reminders (${store.reminders.length})`, icon: BellRing },
        ].map((item) => {
          const Icon = item.icon
          const active = tab === item.key
          return (
            <button
              key={item.key}
              type="button"
              onClick={() => switchTab(item.key)}
              className={`inline-flex items-center gap-2 rounded-xl border px-4 py-2 text-xs font-bold ${
                active ? 'border-emerald-800 bg-emerald-800 text-white' : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
              }`}
            >
              <Icon className="h-4 w-4" /> {item.label}
            </button>
          )
        })}
      </div>

      <Panel className="p-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <SearchBox value={search} onChange={(v) => { setSearch(v); setPage(1) }} placeholder="Search title, document no, student, employee..." />
          <select
            value={branchFilter}
            onChange={(e) => { setBranchFilter(e.target.value); setPage(1) }}
            disabled={isBranchAdmin}
            className={selectClass}
          >
            {!isBranchAdmin && <option value="all">All Branches</option>}
            {store.branches.map((b) => <option key={b.id} value={b.id}>{b.shortName || b.name}</option>)}
          </select>
          {tab === 'school' ? (
            <select value={expiryFilter} onChange={(e) => { setExpiryFilter(e.target.value); setPage(1) }} className={selectClass}>
              <option value="All">All Expiry Status</option>
              <option value="Expired">Expired (Renewal Required)</option>
              <option value="Expiring in 1 Day">Expiring in 1 Day</option>
              <option value="Expiring in 1 Week">Expiring in 1 Week</option>
              <option value="Expiring in 1 Month">Expiring in 1 Month</option>
              <option value="Active">Active (&gt; 30 days)</option>
            </select>
          ) : <div />}
          <button
            type="button"
            onClick={() => {
              setSearch('')
              setExpiryFilter('All')
              if (!isBranchAdmin) setBranchFilter(globalBranch)
              setPage(1)
            }}
            className="rounded-xl border border-slate-200 px-3 py-2 text-xs font-bold text-slate-600 hover:bg-slate-50"
          >
            Reset Filters
          </button>
        </div>
      </Panel>

      {tab !== 'reminders' ? (
        <Panel>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs min-w-[1150px]">
              <thead className="bg-slate-50 text-slate-600 border-b border-slate-200">
                <tr>
                  <th className="p-3">Title & Doc No</th>
                  <th className="p-3">Document Type</th>
                  {tab !== 'school' && <th className="p-3">{tab === 'student' ? 'Student' : 'Employee'}</th>}
                  <th className="p-3">Branch</th>
                  <th className="p-3">Issue Date</th>
                  <th className="p-3">Expiry Date</th>
                  <th className="p-3">Status & Alerts</th>
                  {tab === 'school' && <th className="p-3">Milestones Sent</th>}
                  <th className="p-3">File</th>
                  <th className="p-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {pageRows.length === 0 && (
                  <tr><td colSpan={tab === 'school' ? 9 : 9}><EmptyState title="No documents uploaded yet" message="Click Upload Document to add records." /></td></tr>
                )}
                {pageRows.map((d) => {
                  const badgeCls = EXPIRY_BADGES[d.expiryStatus] || EXPIRY_BADGES['No Expiry']
                  return (
                    <tr key={d.id} className="hover:bg-slate-50/70">
                      <td className="p-3">
                        <div className="font-semibold text-slate-900">{d.title}</div>
                        {d.documentNumber && <div className="font-mono text-[10px] text-slate-500">#{d.documentNumber}</div>}
                      </td>
                      <td className="p-3">{d.docType}</td>
                      {tab !== 'school' && <td className="p-3 font-medium text-slate-800">{d.ownerName || '—'}</td>}
                      <td className="p-3">{branchName(d.branchId)}</td>
                      <td className="p-3">{d.issueDate || '—'}</td>
                      <td className="p-3 font-medium">
                        <div>{d.expiryDate || '—'}</div>
                        {d.expiryDate && <div className={`text-[10px] font-bold ${d.daysRemaining < 0 ? 'text-rose-700' : d.daysRemaining <= 7 ? 'text-amber-700' : 'text-slate-500'}`}>{formatDaysLabel(d)}</div>}
                      </td>
                      <td className="p-3">
                        <span className={`inline-flex rounded-full border px-2 py-0.5 text-[10px] font-bold ${badgeCls}`}>
                          {d.expiryStatus === 'Expired' ? 'Expired — Must Renew' : d.expiryStatus}
                        </span>
                      </td>
                      {tab === 'school' && (
                        <td className="p-3">
                          <div className="flex flex-wrap gap-1">
                            {[
                              ['30d', '1M'],
                              ['7d', '1W'],
                              ['1d', '1D'],
                              ['expired', 'EXP'],
                            ].map(([mKey, label]) => {
                              const sent = (d.sentMilestones || []).includes(mKey)
                              return (
                                <span
                                  key={mKey}
                                  className={`rounded px-1.5 py-0.5 text-[10px] font-bold ${sent ? 'bg-emerald-100 text-emerald-800' : 'bg-slate-100 text-slate-400'}`}
                                  title={sent ? `${label} reminder sent` : `${label} not triggered yet`}
                                >
                                  {label}
                                </span>
                              )
                            })}
                          </div>
                        </td>
                      )}
                      <td className="p-3">
                        {d.hasFile ? (
                          <button type="button" onClick={() => handleDownload(d)} className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2 py-1 text-[11px] font-semibold text-blue-700 hover:bg-blue-50">
                            <Download className="h-3.5 w-3.5" /> {d.fileName ? d.fileName.slice(0, 14) : 'File'}
                          </button>
                        ) : <span className="text-slate-400">—</span>}
                      </td>
                      <td className="p-3">
                        <div className="flex justify-end gap-1">
                          {d.category === 'school' && (
                            <>
                              <button
                                type="button"
                                onClick={() => openRenew(d)}
                                className={`inline-flex items-center gap-1 rounded-lg px-2 py-1 text-[11px] font-bold text-white ${d.expiryStatus === 'Expired' ? 'bg-rose-700 hover:bg-rose-800' : 'bg-emerald-700 hover:bg-emerald-800'}`}
                                title="Renew School Document"
                              >
                                <RefreshCw className="h-3 w-3" /> Renew
                              </button>
                              <button type="button" onClick={() => openRemind(d)} title="Send Renewal Reminder" className="rounded-lg p-1.5 text-amber-700 hover:bg-amber-50"><Send className="h-4 w-4" /></button>
                              <button type="button" onClick={() => setHistoryDoc(d)} title="Renewal History" className="rounded-lg p-1.5 text-slate-600 hover:bg-slate-100"><History className="h-4 w-4" /></button>
                            </>
                          )}
                          <button type="button" onClick={() => openEdit(d)} title="Edit" className="rounded-lg p-1.5 text-blue-700 hover:bg-blue-50"><Edit className="h-4 w-4" /></button>
                          <button type="button" onClick={() => setDeleting(d)} title="Delete" className="rounded-lg p-1.5 text-rose-600 hover:bg-rose-50"><Trash2 className="h-4 w-4" /></button>
                        </div>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
          <Paginator page={safePage} setPage={setPage} total={filteredDocs.length} pageSize={PAGE_SIZE} label="documents" />
        </Panel>
      ) : (
        <Panel>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs min-w-[950px]">
              <thead className="bg-slate-50 text-slate-600 border-b border-slate-200">
                <tr>
                  <th className="p-3">Document</th>
                  <th className="p-3">Branch</th>
                  <th className="p-3">Milestone</th>
                  <th className="p-3">Expiry Date</th>
                  <th className="p-3">Reminder Message</th>
                  <th className="p-3">Sent By</th>
                  <th className="p-3">Sent At</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {pageRows.length === 0 && (
                  <tr><td colSpan={7}><EmptyState title="No renewal reminders yet" message="Automatic 1-month, 1-week, and 1-day reminders appear here when school documents near expiry." /></td></tr>
                )}
                {pageRows.map((r) => (
                  <tr key={r.id} className="hover:bg-slate-50/70">
                    <td className="p-3 font-semibold text-slate-900">{r.doc?.title || r.title}</td>
                    <td className="p-3">{branchName(r.branchId)}</td>
                    <td className="p-3">
                      <span className="rounded-full border border-amber-200 bg-amber-50 px-2 py-0.5 text-[10px] font-bold uppercase text-amber-800">{r.milestone}</span>
                    </td>
                    <td className="p-3 font-mono">{r.expiryDate}</td>
                    <td className="p-3 text-slate-700">{r.message}</td>
                    <td className="p-3">{r.sentBy}</td>
                    <td className="p-3">{r.sentAt ? new Date(r.sentAt).toLocaleString() : '—'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <Paginator page={safePage} setPage={setPage} total={filteredReminders.length} pageSize={PAGE_SIZE} label="reminders" />
        </Panel>
      )}

      {/* Upload / Edit Modal */}
      <Modal
        open={formModal.open}
        onClose={() => setFormModal({ open: false, editing: null })}
        title={formModal.editing ? 'Edit Document' : 'Upload Document'}
        icon={FileText}
        size="lg"
        footer={
          <>
            <button type="button" onClick={() => setFormModal({ open: false, editing: null })} className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-bold text-slate-600">Cancel</button>
            <button type="submit" form="doc-form" disabled={saving} className="rounded-xl bg-emerald-800 px-4 py-2 text-xs font-bold text-white hover:bg-emerald-900 disabled:opacity-50">{saving ? 'Saving...' : 'Save Document'}</button>
          </>
        }
      >
        <form id="doc-form" onSubmit={saveForm} className="space-y-3 text-xs">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Field label="Document Section" required>
              <select
                value={form.category}
                disabled={!!formModal.editing}
                onChange={(e) => {
                  const cat = e.target.value
                  setForm((p) => ({ ...p, category: cat, ownerId: '', docType: DOC_TYPES_BY_CATEGORY[cat]?.[0] || '' }))
                }}
                className={selectClass}
              >
                <option value="school">School Document</option>
                <option value="student">Student Document</option>
                <option value="employee">Employee Document</option>
              </select>
            </Field>
            <Field label="Branch" required>
              <select
                value={form.branchId}
                disabled={isBranchAdmin || (!!formModal.editing && form.category !== 'school')}
                onChange={(e) => setForm((p) => ({ ...p, branchId: e.target.value, ownerId: '' }))}
                className={selectClass}
              >
                {store.branches.map((b) => <option key={b.id} value={b.id}>{b.shortName || b.name}</option>)}
              </select>
            </Field>
            {form.category === 'student' && (
              <Field label="Select Student" required className="sm:col-span-2">
                <select value={form.ownerId} onChange={(e) => setForm((p) => ({ ...p, ownerId: e.target.value }))} className={selectClass}>
                  <option value="">Choose student...</option>
                  {branchStudents.map((s) => <option key={s.id} value={s.id}>{s.admissionNo} — {s.name} ({s.class} {s.section})</option>)}
                </select>
              </Field>
            )}
            {form.category === 'employee' && (
              <Field label="Select Employee" required className="sm:col-span-2">
                <select value={form.ownerId} onChange={(e) => setForm((p) => ({ ...p, ownerId: e.target.value }))} className={selectClass}>
                  <option value="">Choose employee...</option>
                  {branchEmployees.map((emp) => <option key={emp.id} value={emp.id}>{emp.employeeId} — {emp.name} ({emp.role})</option>)}
                </select>
              </Field>
            )}
            <Field label="Document Type" required>
              <select value={form.docType} onChange={(e) => setForm((p) => ({ ...p, docType: e.target.value }))} className={selectClass}>
                {(DOC_TYPES_BY_CATEGORY[form.category] || []).map((t) => <option key={t}>{t}</option>)}
              </select>
            </Field>
            <Field label="Document Title" required>
              <input value={form.title} onChange={(e) => setForm((p) => ({ ...p, title: e.target.value }))} placeholder="e.g. Fire Safety NOC 2026" className={inputClass} />
            </Field>
            <Field label="Certificate / Reference Number">
              <input value={form.documentNumber} onChange={(e) => setForm((p) => ({ ...p, documentNumber: e.target.value }))} placeholder="Optional reference number" className={inputClass} />
            </Field>
            <Field label="Issue Date">
              <input type="date" value={form.issueDate} onChange={(e) => setForm((p) => ({ ...p, issueDate: e.target.value }))} className={inputClass} />
            </Field>
            <Field label={form.category === 'school' ? 'Expiry Date (Tracks 1M / 1W / 1D Reminders)' : 'Expiry Date (Optional)'} required={form.category === 'school'}>
              <input type="date" value={form.expiryDate} onChange={(e) => setForm((p) => ({ ...p, expiryDate: e.target.value }))} className={inputClass} />
            </Field>
            <Field label="Attach File (PDF / Image, max 6 MB)">
              <input type="file" accept=".pdf,image/*,.doc,.docx" onChange={(e) => handleFileSelect(e, 'main')} className="mt-1 block w-full text-xs text-slate-600" />
              {form.fileName && <p className="mt-1 text-[10px] font-semibold text-emerald-700">Selected: {form.fileName}</p>}
            </Field>
          </div>
          <Field label="Notes / Remarks">
            <textarea rows={2} value={form.notes} onChange={(e) => setForm((p) => ({ ...p, notes: e.target.value }))} className={inputClass} />
          </Field>
        </form>
      </Modal>

      {/* Renew Expired / Expiring School Document Modal */}
      <Modal
        open={renewModal.open}
        onClose={() => setRenewModal({ open: false, doc: null })}
        title="Renew School Document"
        subtitle={renewModal.doc?.title}
        icon={RefreshCw}
        footer={
          <>
            <button type="button" onClick={() => setRenewModal({ open: false, doc: null })} className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-bold text-slate-600">Cancel</button>
            <button type="submit" form="renew-doc-form" disabled={saving} className="rounded-xl bg-emerald-800 px-4 py-2 text-xs font-bold text-white hover:bg-emerald-900 disabled:opacity-50">{saving ? 'Renewing...' : 'Confirm Renewal'}</button>
          </>
        }
      >
        {renewModal.doc && (
          <form id="renew-doc-form" onSubmit={submitRenewal} className="space-y-3 text-xs">
            <div className="rounded-xl border border-amber-200 bg-amber-50 p-3">
              <p><b>Previous Expiry:</b> {renewModal.doc.expiryDate || '—'} ({renewModal.doc.expiryStatus})</p>
              <p className="mt-0.5 text-amber-800">Renewing resets the 1-month, 1-week, and 1-day reminders to track the new expiry date.</p>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <Field label="New Issue Date" required><input type="date" value={renewForm.issueDate} onChange={(e) => setRenewForm((p) => ({ ...p, issueDate: e.target.value }))} className={inputClass} /></Field>
              <Field label="New Expiry Date" required><input type="date" value={renewForm.expiryDate} onChange={(e) => setRenewForm((p) => ({ ...p, expiryDate: e.target.value }))} className={inputClass} /></Field>
            </div>
            <Field label="Updated Certificate Number"><input value={renewForm.documentNumber} onChange={(e) => setRenewForm((p) => ({ ...p, documentNumber: e.target.value }))} className={inputClass} /></Field>
            <Field label="Upload Renewed Document Copy (optional)"><input type="file" accept=".pdf,image/*,.doc,.docx" onChange={(e) => handleFileSelect(e, 'renew')} className="mt-1 block w-full text-xs text-slate-600" /></Field>
            <Field label="Renewal Notes"><textarea rows={2} value={renewForm.notes} onChange={(e) => setRenewForm((p) => ({ ...p, notes: e.target.value }))} placeholder="e.g. Renewed with Fire Dept on..." className={inputClass} /></Field>
          </form>
        )}
      </Modal>

      {/* Send Reminder Modal */}
      <Modal
        open={remindModal.open}
        onClose={() => setRemindModal({ open: false, doc: null })}
        title="Send Document Renewal Reminder"
        subtitle={remindModal.doc?.title}
        icon={BellRing}
        footer={
          <>
            <button type="button" onClick={() => setRemindModal({ open: false, doc: null })} className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-bold text-slate-600">Cancel</button>
            <button type="button" onClick={submitManualReminder} disabled={saving} className="rounded-xl bg-amber-700 px-4 py-2 text-xs font-bold text-white hover:bg-amber-800 disabled:opacity-50">{saving ? 'Sending...' : 'Send Reminder'}</button>
          </>
        }
      >
        {remindModal.doc && (
          <div className="space-y-3 text-xs">
            <Field label="Reminder Milestone">
              <select value={remindForm.milestone} onChange={(e) => setRemindForm((p) => ({ ...p, milestone: e.target.value }))} className={selectClass}>
                <option value="30d">1 Month Before Expiry Reminder</option>
                <option value="7d">1 Week Before Expiry Reminder</option>
                <option value="1d">1 Day Before Expiry Reminder</option>
                <option value="expired">Expired — Immediate Renewal Reminder</option>
              </select>
            </Field>
            <Field label="Custom Reminder Message (optional)">
              <textarea rows={3} value={remindForm.message} onChange={(e) => setRemindForm((p) => ({ ...p, message: e.target.value }))} placeholder="Leave blank for standard milestone message" className={inputClass} />
            </Field>
          </div>
        )}
      </Modal>

      {/* Renewal History Modal */}
      <Modal
        open={!!historyDoc}
        onClose={() => setHistoryDoc(null)}
        title="Document Renewal History"
        subtitle={historyDoc?.title}
        icon={FileCheck2}
        footer={<button type="button" onClick={() => setHistoryDoc(null)} className="rounded-xl bg-slate-100 px-4 py-2 text-xs font-bold text-slate-700">Close</button>}
      >
        {historyDoc && (
          <div className="space-y-2 text-xs">
            {(historyDoc.renewalHistory || []).length === 0 ? (
              <p className="text-slate-500 py-4 text-center">No prior renewals recorded for this document.</p>
            ) : historyDoc.renewalHistory.map((h, i) => (
              <div key={i} className="rounded-xl border border-slate-200 p-3">
                <div className="flex justify-between font-bold text-slate-800">
                  <span>Renewed until {h.newExpiryDate}</span>
                  <span className="text-emerald-700">{h.renewedAt ? new Date(h.renewedAt).toLocaleDateString() : ''}</span>
                </div>
                <p className="text-slate-600 mt-1">Previous Expiry: {h.previousExpiryDate || '—'} • By {h.renewedBy || 'Admin'}</p>
                {h.notes && <p className="text-slate-500 mt-1">{h.notes}</p>}
              </div>
            ))}
          </div>
        )}
      </Modal>

      <ConfirmDialog
        open={!!deleting}
        onClose={() => setDeleting(null)}
        onConfirm={confirmDelete}
        title="Delete Document?"
        message={deleting ? `Delete "${deleting.title}"? This removes the document and its reminder logs.` : ''}
        confirmLabel="Delete"
      />
    </div>
  )
}
