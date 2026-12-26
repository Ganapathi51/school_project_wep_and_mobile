import { useEffect, useMemo, useState } from 'react'
import { useOutletContext } from 'react-router-dom'
import {
  Award,
  CheckCircle2,
  Copy,
  Download,
  Edit,
  Eye,
  FilePlus2,
  Printer,
  RotateCcw,
  Save,
  ShieldCheck,
  Trash2,
  Upload,
} from 'lucide-react'
import { CertificateCanvas, printIssuedCertificates } from '../../components/admin/CertificateCanvas'
import { certificateActions, loadCertificatesBootstrap, useCertificatesStore } from '../../data/certificatesStore'
import { downloadTableCsv } from '../../lib/tableExport'
import {
  ConfirmDialog,
  EmptyState,
  Field,
  Modal,
  PageHeader,
  Panel,
  Paginator,
  Pill,
  SearchBox,
  SummaryCard,
  ToastHost,
  inputClass,
  selectClass,
  useToast,
} from './academic/AcademicUI'

const DEFAULT_FORM = {
  name: '',
  certificateType: 'Bonafide Certificate',
  applicableUser: 'Student',
  branchId: '1',
  orientation: 'Portrait',
  primaryColor: '#0F3A78',
  accentColor: '#B45309',
  headerTitle: 'JH SCHOOL',
  headerSubtitle: 'RECOGNISED SCHOOL CAMPUS',
  certificateHeading: 'BONAFIDE CERTIFICATE',
  bodyTemplate:
    'This is to certify that {{name}}, Ward of {{parentName}}, bearing ID {{admissionNo}}, is a bonafide member of {{branchName}} in {{class}} ({{section}}) for academic year {{academicYear}}.',
  footerNote: 'Issued on {{date}} • Ref No: {{certificateNo}}',
  leftSignLabel: 'Class Teacher',
  rightSignLabel: 'Principal',
  showQrVerification: true,
  showSchoolSeal: true,
  showBorder: true,
  logo: '',
  backgroundImage: '',
  principalSignature: '',
  authorizedSignature: '',
  sealImage: '',
}

const COLOR_PRESETS = [
  { label: 'Royal Navy & Gold', primary: '#0F3A78', accent: '#B45309' },
  { label: 'Crimson & Gold', primary: '#7F1D1D', accent: '#B45309' },
  { label: 'Emerald & Amber', primary: '#065F46', accent: '#D97706' },
  { label: 'Indigo & Sky', primary: '#1E3A8A', accent: '#0284C7' },
  { label: 'Slate & Teal', primary: '#1E293B', accent: '#0F766E' },
]

function readImageFile(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => resolve(String(reader.result || ''))
    reader.onerror = () => reject(new Error('Failed to read image file.'))
    reader.readAsDataURL(file)
  })
}

export function AdminCertificates({ initialTab = 'templates' }) {
  const outletCtx = useOutletContext() || {}
  const globalBranch = outletCtx.selectedBranch || 'all'
  const store = useCertificatesStore(globalBranch)
  const { toast, notify, clearToast } = useToast()

  const [tab, setTab] = useState(initialTab)
  useEffect(() => setTab(initialTab), [initialTab])

  const [search, setSearch] = useState('')
  const [typeFilter, setTypeFilter] = useState('all')
  const [page, setPage] = useState(1)
  const [editingId, setEditingId] = useState(null)
  const [form, setForm] = useState(DEFAULT_FORM)
  const [savingTpl, setSavingTpl] = useState(false)
  const [viewingTpl, setViewingTpl] = useState(null)
  const [deletingTpl, setDeletingTpl] = useState(null)

  // Issue workflow state
  const [issueTplId, setIssueTplId] = useState('')
  const [issueDate, setIssueDate] = useState(() => new Date().toISOString().slice(0, 10))
  const [issueExpiry, setIssueExpiry] = useState('')
  const [issueRemarks, setIssueRemarks] = useState('Good & Exemplary Conduct')
  const [recipientSearch, setRecipientSearch] = useState('')
  const [selectedHolderIds, setSelectedHolderIds] = useState([])
  const [issuing, setIssuing] = useState(false)
  const [viewingIssued, setViewingIssued] = useState(null)

  useEffect(() => {
    if (!issueTplId && store.templates.length > 0) {
      setIssueTplId(store.templates[0].id)
    }
  }, [store.templates, issueTplId])

  useEffect(() => {
    setPage(1)
  }, [search, typeFilter, tab])

  const templatesById = useMemo(
    () => new Map(store.templates.map((t) => [t.id, t])),
    [store.templates],
  )
  const branchNameById = useMemo(
    () => new Map(store.branches.map((b) => [String(b.id), b.name])),
    [store.branches],
  )

  const filteredTemplates = useMemo(() => {
    const q = search.trim().toLowerCase()
    return store.templates.filter((t) => {
      if (typeFilter !== 'all' && t.certificateType !== typeFilter) return false
      if (q && ![t.name, t.certificateType, t.applicableUser].some((v) => String(v || '').toLowerCase().includes(q))) return false
      return true
    })
  }, [store.templates, search, typeFilter])

  const filteredIssued = useMemo(() => {
    const q = search.trim().toLowerCase()
    return store.issuedCertificates.filter((c) => {
      if (typeFilter !== 'all' && c.certificateType !== typeFilter) return false
      if (q && ![c.certificateNo, c.holderName, c.admissionNo, c.certificateType, c.templateName].some((v) => String(v || '').toLowerCase().includes(q))) return false
      return true
    })
  }, [store.issuedCertificates, search, typeFilter])

  const issueTemplate = templatesById.get(issueTplId) || store.templates[0] || null
  const recipientsPool = useMemo(() => {
    if (!issueTemplate) return []
    const base = issueTemplate.applicableUser === 'Employee' ? store.employees : store.students
    const q = recipientSearch.trim().toLowerCase()
    return base.filter((p) => {
      const code = p.admissionNo || p.employeeId || p.id
      return !q || [p.name, code, p.className, p.role, p.section].some((v) => String(v || '').toLowerCase().includes(q))
    })
  }, [issueTemplate, store.students, store.employees, recipientSearch])

  const previewRecipient = useMemo(() => {
    if (!recipientsPool.length) return {}
    const pick = recipientsPool.find((p) => selectedHolderIds.includes(p.id)) || recipientsPool[0]
    return {
      name: pick.name,
      admissionNo: pick.admissionNo || pick.employeeId || pick.id,
      class: pick.className || pick.role || '',
      section: pick.section || pick.department || '',
      parentName: pick.parentName || '',
      dob: pick.dob || '',
      academicYear: pick.academicYear || '2026-2027',
      branchName: branchNameById.get(String(pick.branchId || '1')) || 'JH School',
      date: issueDate,
      remarks: issueRemarks,
    }
  }, [recipientsPool, selectedHolderIds, branchNameById, issueDate, issueRemarks])

  const openCreateDesigner = () => {
    setEditingId(null)
    setForm({
      ...DEFAULT_FORM,
      branchId: globalBranch !== 'all' ? globalBranch : (store.branches[0]?.id || '1'),
    })
    setTab('designer')
  }

  const openEditDesigner = (tpl) => {
    setEditingId(tpl.id)
    setForm({ ...DEFAULT_FORM, ...tpl })
    setTab('designer')
  }

  const appendPlaceholder = (token) => {
    setForm((prev) => ({
      ...prev,
      bodyTemplate: `${prev.bodyTemplate}${prev.bodyTemplate.endsWith(' ') ? '' : ' '}${token}`,
    }))
  }

  const handleUploadImage = async (field, e) => {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (!file) return
    try {
      const dataUrl = await readImageFile(file)
      setForm((prev) => ({ ...prev, [field]: dataUrl }))
    } catch (err) {
      notify(err.message || 'Could not load image.', 'error')
    }
  }

  const handleSaveTemplate = async (e) => {
    e.preventDefault()
    if (!form.name.trim() || !form.bodyTemplate.trim()) {
      notify('Template name and body content are required.', 'error')
      return
    }
    setSavingTpl(true)
    try {
      if (editingId) {
        await certificateActions.updateTemplate(editingId, form)
        notify(`Certificate template "${form.name}" updated.`)
      } else {
        await certificateActions.createTemplate(form)
        notify(`Certificate template "${form.name}" created.`)
      }
      setEditingId(null)
      setTab('templates')
    } catch (err) {
      notify(err.message || 'Unable to save certificate template.', 'error')
    } finally {
      setSavingTpl(false)
    }
  }

  const handleDuplicate = async (tpl) => {
    try {
      const created = await certificateActions.duplicateTemplate(tpl)
      notify(`Duplicated "${created?.name || tpl.name}".`)
    } catch (err) {
      notify(err.message || 'Failed to duplicate template.', 'error')
    }
  }

  const handleDeleteTemplate = async () => {
    if (!deletingTpl) return
    try {
      await certificateActions.deleteTemplate(deletingTpl.id)
      notify('Certificate template deleted.')
      setDeletingTpl(null)
    } catch (err) {
      notify(err.message || 'Unable to delete template.', 'error')
    }
  }

  const toggleHolder = (id) => {
    setSelectedHolderIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id],
    )
  }

  const handleIssueSelected = async (andPrint = false) => {
    if (!issueTemplate) {
      notify('Select a certificate template first.', 'error')
      return
    }
    if (selectedHolderIds.length === 0) {
      notify('Select at least one recipient to issue certificate.', 'error')
      return
    }
    const holders = recipientsPool
      .filter((p) => selectedHolderIds.includes(p.id))
      .map((p) => ({
        holderId: p.id,
        holderName: p.name,
        admissionNo: p.admissionNo || p.employeeId || p.id,
        className: p.className || p.role || '',
        section: p.section || p.department || '',
        parentName: p.parentName || '',
        dob: p.dob || '',
        academicYear: p.academicYear || '2026-2027',
        branchId: p.branchId || '1',
        remarks: issueRemarks,
      }))

    setIssuing(true)
    try {
      const issued = await certificateActions.issueBatch({
        templateId: issueTemplate.id,
        branchId: globalBranch !== 'all' ? globalBranch : issueTemplate.branchId,
        issueDate,
        expiryDate: issueExpiry,
        remarks: issueRemarks,
        holders,
      })
      notify(`Issued ${issued.length} certificate(s) successfully.`)
      setSelectedHolderIds([])
      if (andPrint && issued.length > 0) {
        printIssuedCertificates(issued, templatesById)
      }
      setTab('issued')
    } catch (err) {
      notify(err.message || 'Failed to issue certificates.', 'error')
    } finally {
      setIssuing(false)
    }
  }

  const handleToggleIssuedStatus = async (cert) => {
    const nextStatus = cert.status === 'Revoked' ? 'Issued' : 'Revoked'
    try {
      await certificateActions.updateIssuedStatus(cert.id, nextStatus)
      notify(`Certificate ${cert.certificateNo} marked ${nextStatus}.`)
    } catch (err) {
      notify(err.message || 'Unable to update status.', 'error')
    }
  }

  const handleExportIssuedCsv = () => {
    if (!filteredIssued.length) return notify('No issued certificates to export.', 'warning')
    downloadTableCsv('issued-certificates.csv', [
      ['Certificate No', 'Type', 'Template', 'Recipient', 'ID / Adm No', 'Class / Role', 'Issue Date', 'Status'],
      ...filteredIssued.map((c) => [c.certificateNo, c.certificateType, c.templateName, c.holderName, c.admissionNo, c.className, c.issueDate, c.status]),
    ])
    notify('Issued certificates CSV exported.')
  }

  const pageSize = 8
  const safePage = Math.min(page, Math.max(1, Math.ceil((tab === 'issued' ? filteredIssued.length : filteredTemplates.length) / pageSize)))
  const visibleTemplates = filteredTemplates.slice((safePage - 1) * pageSize, safePage * pageSize)
  const visibleIssued = filteredIssued.slice((safePage - 1) * pageSize, safePage * pageSize)

  return (
    <div className="space-y-5">
      <ToastHost toast={toast} onClose={clearToast} />
      <PageHeader
        icon={Award}
        title="Certificate Templates & Issuing"
        subtitle="Create reusable formal certificate templates, customize borders/signatures, and issue printable certificates"
      >
        <button
          type="button"
          onClick={() => loadCertificatesBootstrap(globalBranch, true)}
          className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
        >
          <RotateCcw className="h-3.5 w-3.5" /> Refresh
        </button>
        <button
          type="button"
          onClick={openCreateDesigner}
          className="inline-flex items-center gap-1.5 rounded-xl bg-primary px-4 py-2 text-xs font-semibold text-white hover:bg-primary/90"
        >
          <FilePlus2 className="h-4 w-4" /> New Template
        </button>
      </PageHeader>

      {/* Summary KPIs */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <SummaryCard label="Total Templates" value={store.templates.length} tone="slate" />
        <SummaryCard label="Student Templates" value={store.templates.filter((t) => t.applicableUser === 'Student').length} tone="blue" />
        <SummaryCard label="Staff Templates" value={store.templates.filter((t) => t.applicableUser === 'Employee').length} tone="emerald" />
        <SummaryCard label="Issued Certificates" value={store.issuedCertificates.length} tone="amber" />
      </div>

      {/* Navigation Tabs */}
      <div className="flex flex-wrap gap-2 rounded-2xl border border-slate-200/80 bg-white p-2 shadow-xs">
        {[
          { id: 'templates', label: 'Templates Library' },
          { id: 'designer', label: editingId ? 'Edit Template' : 'Template Designer' },
          { id: 'issue', label: 'Issue Certificate' },
          { id: 'issued', label: `Issued History (${store.issuedCertificates.length})` },
        ].map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => {
              if (item.id === 'designer' && tab !== 'designer' && !editingId) {
                openCreateDesigner()
              } else {
                setTab(item.id)
              }
            }}
            className={`rounded-xl px-4 py-2 text-xs font-bold transition-colors ${
              tab === item.id ? 'bg-primary text-white shadow-xs' : 'text-slate-600 hover:bg-slate-100'
            }`}
          >
            {item.label}
          </button>
        ))}
      </div>

      {/* TAB 1: TEMPLATES LIST */}
      {tab === 'templates' && (
        <Panel className="p-4 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <SearchBox value={search} onChange={setSearch} placeholder="Search templates by name or type..." className="sm:w-72" />
            <select value={typeFilter} onChange={(e) => setTypeFilter(e.target.value)} className={`${selectClass} sm:w-64`}>
              <option value="all">All Certificate Types</option>
              {store.certificateTypes.map((ct) => (
                <option key={ct} value={ct}>{ct}</option>
              ))}
            </select>
          </div>

          {visibleTemplates.length === 0 ? (
            <EmptyState title="No certificate templates found" message="Create a new certificate template or adjust filters." />
          ) : (
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              {visibleTemplates.map((tpl) => (
                <div key={tpl.id} className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-4 shadow-xs space-y-3">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="text-sm font-bold text-slate-900">{tpl.name}</h3>
                        <Pill tone={tpl.applicableUser === 'Student' ? 'blue' : 'emerald'}>{tpl.applicableUser}</Pill>
                      </div>
                      <p className="mt-0.5 text-xs font-semibold text-slate-500">
                        {tpl.certificateType} · {tpl.orientation} {tpl.pageSize || 'A4'}
                      </p>
                    </div>
                    <div className="flex items-center gap-1">
                      <span className="h-4 w-4 rounded-full border border-slate-200" style={{ backgroundColor: tpl.primaryColor }} />
                      <span className="h-4 w-4 rounded-full border border-slate-200" style={{ backgroundColor: tpl.accentColor }} />
                    </div>
                  </div>

                  <p className="line-clamp-2 rounded-xl bg-slate-50 p-2.5 text-xs text-slate-600 font-serif">
                    {tpl.bodyTemplate}
                  </p>

                  <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-100">
                    <button
                      type="button"
                      onClick={() => {
                        setIssueTplId(tpl.id)
                        setSelectedHolderIds([])
                        setTab('issue')
                      }}
                      className="inline-flex items-center gap-1 rounded-lg bg-emerald-50 px-3 py-1.5 text-xs font-bold text-emerald-700 hover:bg-emerald-100"
                    >
                      <CheckCircle2 className="h-3.5 w-3.5" /> Issue Now
                    </button>
                    <div className="flex items-center gap-1">
                      <button type="button" onClick={() => setViewingTpl(tpl)} className="rounded-lg p-1.5 text-slate-600 hover:bg-slate-100" title="Preview">
                        <Eye className="h-4 w-4" />
                      </button>
                      <button type="button" onClick={() => openEditDesigner(tpl)} className="rounded-lg p-1.5 text-blue-700 hover:bg-blue-50" title="Edit">
                        <Edit className="h-4 w-4" />
                      </button>
                      <button type="button" onClick={() => handleDuplicate(tpl)} className="rounded-lg p-1.5 text-slate-600 hover:bg-slate-100" title="Duplicate">
                        <Copy className="h-4 w-4" />
                      </button>
                      <button type="button" onClick={() => setDeletingTpl(tpl)} className="rounded-lg p-1.5 text-rose-600 hover:bg-rose-50" title="Delete">
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
          <Paginator page={safePage} setPage={setPage} total={filteredTemplates.length} pageSize={pageSize} label="templates" />
        </Panel>
      )}

      {/* TAB 2: VISUAL TEMPLATE DESIGNER */}
      {tab === 'designer' && (
        <div className="grid grid-cols-1 gap-5 xl:grid-cols-12">
          <form onSubmit={handleSaveTemplate} className="xl:col-span-6 space-y-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h2 className="text-sm font-bold text-slate-900">
                {editingId ? 'Edit Certificate Template' : 'Create Certificate Template'}
              </h2>
              {editingId && (
                <button type="button" onClick={openCreateDesigner} className="text-xs font-semibold text-primary hover:underline">
                  Reset to New
                </button>
              )}
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <Field label="Template Name" required>
                <input
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  className={inputClass}
                  placeholder="e.g. Bonafide Certificate 2026"
                />
              </Field>
              <Field label="Certificate Type" required>
                <select
                  value={form.certificateType}
                  onChange={(e) =>
                    setForm((prev) => ({
                      ...prev,
                      certificateType: e.target.value,
                      certificateHeading: e.target.value.toUpperCase(),
                    }))
                  }
                  className={selectClass}
                >
                  {store.certificateTypes.map((ct) => (
                    <option key={ct} value={ct}>{ct}</option>
                  ))}
                </select>
              </Field>
              <Field label="Applicable Recipient" required>
                <select
                  value={form.applicableUser}
                  onChange={(e) => setForm({ ...form, applicableUser: e.target.value })}
                  className={selectClass}
                >
                  <option value="Student">Student</option>
                  <option value="Employee">Employee / Staff</option>
                </select>
              </Field>
              <Field label="Campus / Branch">
                <select
                  value={form.branchId}
                  onChange={(e) => setForm({ ...form, branchId: e.target.value })}
                  className={selectClass}
                >
                  {store.branches.map((b) => (
                    <option key={b.id} value={b.id}>{b.name}</option>
                  ))}
                </select>
              </Field>
              <Field label="Page Orientation">
                <select
                  value={form.orientation}
                  onChange={(e) => setForm({ ...form, orientation: e.target.value })}
                  className={selectClass}
                >
                  <option value="Portrait">A4 Portrait</option>
                  <option value="Landscape">A4 Landscape</option>
                </select>
              </Field>
              <Field label="Theme Color Preset">
                <select
                  value={`${form.primaryColor}|${form.accentColor}`}
                  onChange={(e) => {
                    const [primaryColor, accentColor] = e.target.value.split('|')
                    setForm((prev) => ({ ...prev, primaryColor, accentColor }))
                  }}
                  className={selectClass}
                >
                  {COLOR_PRESETS.map((p) => (
                    <option key={p.label} value={`${p.primary}|${p.accent}`}>{p.label}</option>
                  ))}
                </select>
              </Field>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <Field label="School / Header Title">
                <input value={form.headerTitle} onChange={(e) => setForm({ ...form, headerTitle: e.target.value })} className={inputClass} />
              </Field>
              <Field label="Certificate Heading Banner">
                <input value={form.certificateHeading} onChange={(e) => setForm({ ...form, certificateHeading: e.target.value })} className={inputClass} />
              </Field>
              <Field label="Header Subtitle">
                <input value={form.headerSubtitle} onChange={(e) => setForm({ ...form, headerSubtitle: e.target.value })} className={inputClass} />
              </Field>
              <Field label="Footer Note">
                <input value={form.footerNote} onChange={(e) => setForm({ ...form, footerNote: e.target.value })} className={inputClass} />
              </Field>
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                Body Copy (Click placeholders to insert)
              </label>
              <div className="mb-2 flex flex-wrap gap-1.5">
                {store.placeholders.map((ph) => (
                  <button
                    key={ph.token}
                    type="button"
                    onClick={() => appendPlaceholder(ph.token)}
                    className="rounded-lg border border-blue-200 bg-blue-50 px-2 py-0.5 text-[10.5px] font-mono font-semibold text-blue-800 hover:bg-blue-100"
                    title={ph.label}
                  >
                    {ph.token}
                  </button>
                ))}
              </div>
              <textarea
                rows={4}
                value={form.bodyTemplate}
                onChange={(e) => setForm({ ...form, bodyTemplate: e.target.value })}
                className={`${inputClass} font-serif leading-relaxed`}
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <Field label="Left Signatory Label">
                <input value={form.leftSignLabel} onChange={(e) => setForm({ ...form, leftSignLabel: e.target.value })} className={inputClass} />
              </Field>
              <Field label="Right Signatory Label">
                <input value={form.rightSignLabel} onChange={(e) => setForm({ ...form, rightSignLabel: e.target.value })} className={inputClass} />
              </Field>
            </div>

            <div className="flex flex-wrap gap-4 text-xs font-semibold text-slate-700">
              <label className="inline-flex items-center gap-2 cursor-pointer">
                <input type="checkbox" checked={form.showBorder} onChange={(e) => setForm({ ...form, showBorder: e.target.checked })} />
                Formal Ornamental Border
              </label>
              <label className="inline-flex items-center gap-2 cursor-pointer">
                <input type="checkbox" checked={form.showQrVerification} onChange={(e) => setForm({ ...form, showQrVerification: e.target.checked })} />
                QR Verification Code
              </label>
              <label className="inline-flex items-center gap-2 cursor-pointer">
                <input type="checkbox" checked={form.showSchoolSeal} onChange={(e) => setForm({ ...form, showSchoolSeal: e.target.checked })} />
                Official School Seal
              </label>
            </div>

            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 pt-1">
              {[
                { key: 'logo', label: 'School Logo' },
                { key: 'principalSignature', label: 'Principal Sign' },
                { key: 'authorizedSignature', label: 'Auth Sign' },
                { key: 'sealImage', label: 'Seal / Watermark' },
              ].map((img) => (
                <label key={img.key} className="flex cursor-pointer flex-col items-center justify-center gap-1 rounded-xl border border-dashed border-slate-300 bg-slate-50 px-2 py-2.5 text-center text-[11px] font-semibold text-slate-600 hover:border-primary hover:text-primary">
                  <Upload className="h-3.5 w-3.5" />
                  <span>{form[img.key] ? `Replace ${img.label}` : img.label}</span>
                  <input type="file" accept="image/*" className="hidden" onChange={(e) => handleUploadImage(img.key, e)} />
                </label>
              ))}
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={() => setTab('templates')} className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-50">
                Cancel
              </button>
              <button type="submit" disabled={savingTpl} className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-700 px-5 py-2 text-xs font-bold text-white hover:bg-emerald-800 disabled:opacity-50">
                <Save className="h-4 w-4" /> {savingTpl ? 'Saving...' : editingId ? 'Update Template' : 'Save Template'}
              </button>
            </div>
          </form>

          <div className="xl:col-span-6 space-y-3">
            <div className="rounded-2xl border border-slate-200 bg-slate-100/70 p-4">
              <p className="mb-3 text-xs font-bold uppercase tracking-wider text-slate-500">Live Certificate Preview</p>
              <CertificateCanvas template={form} />
            </div>
          </div>
        </div>
      )}

      {/* TAB 3: ISSUE CERTIFICATE */}
      {tab === 'issue' && (
        <div className="grid grid-cols-1 gap-5 xl:grid-cols-12">
          <div className="xl:col-span-5 space-y-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
            <Field label="Select Certificate Template" required>
              <select
                value={issueTplId}
                onChange={(e) => {
                  setIssueTplId(e.target.value)
                  setSelectedHolderIds([])
                }}
                className={selectClass}
              >
                {store.templates.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.name} ({t.applicableUser})
                  </option>
                ))}
              </select>
            </Field>

            <div className="grid grid-cols-2 gap-3">
              <Field label="Issue Date" required>
                <input type="date" value={issueDate} onChange={(e) => setIssueDate(e.target.value)} className={inputClass} />
              </Field>
              <Field label="Optional Expiry Date">
                <input type="date" value={issueExpiry} onChange={(e) => setIssueExpiry(e.target.value)} className={inputClass} />
              </Field>
            </div>

            <Field label="Conduct / Remarks ({{remarks}})">
              <input value={issueRemarks} onChange={(e) => setIssueRemarks(e.target.value)} className={inputClass} placeholder="e.g. Good & Exemplary Conduct" />
            </Field>

            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-slate-700">
                  Select Recipients ({selectedHolderIds.length} selected)
                </span>
                <button
                  type="button"
                  onClick={() =>
                    setSelectedHolderIds(
                      selectedHolderIds.length === recipientsPool.length
                        ? []
                        : recipientsPool.map((p) => p.id),
                    )
                  }
                  className="text-xs font-semibold text-primary hover:underline"
                >
                  {selectedHolderIds.length === recipientsPool.length ? 'Clear All' : 'Select All'}
                </button>
              </div>
              <SearchBox value={recipientSearch} onChange={setRecipientSearch} placeholder="Search name, ID, class..." />
              <div className="max-h-64 divide-y divide-slate-100 overflow-y-auto rounded-xl border border-slate-200">
                {recipientsPool.map((p) => {
                  const checked = selectedHolderIds.includes(p.id)
                  const code = p.admissionNo || p.employeeId || p.id
                  return (
                    <label key={p.id} className="flex cursor-pointer items-center gap-3 px-3 py-2 text-xs hover:bg-slate-50">
                      <input type="checkbox" checked={checked} onChange={() => toggleHolder(p.id)} />
                      <div className="min-w-0 flex-1">
                        <p className="font-bold text-slate-900 truncate">{p.name}</p>
                        <p className="text-[11px] text-slate-500">
                          {code} · {p.className || p.role} {p.section || p.department ? `(${p.section || p.department})` : ''}
                        </p>
                      </div>
                    </label>
                  )
                })}
                {recipientsPool.length === 0 && (
                  <p className="p-4 text-center text-xs text-slate-400">No recipients available.</p>
                )}
              </div>
            </div>

            <div className="flex flex-wrap gap-2 pt-2">
              <button
                type="button"
                disabled={issuing || selectedHolderIds.length === 0}
                onClick={() => handleIssueSelected(false)}
                className="flex-1 rounded-xl bg-primary px-4 py-2.5 text-xs font-bold text-white hover:bg-primary/90 disabled:opacity-50"
              >
                {issuing ? 'Issuing...' : `Issue (${selectedHolderIds.length})`}
              </button>
              <button
                type="button"
                disabled={issuing || selectedHolderIds.length === 0}
                onClick={() => handleIssueSelected(true)}
                className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-emerald-700 px-4 py-2.5 text-xs font-bold text-white hover:bg-emerald-800 disabled:opacity-50"
              >
                <Printer className="h-4 w-4" /> Issue &amp; Print
              </button>
            </div>
          </div>

          <div className="xl:col-span-7 rounded-2xl border border-slate-200 bg-slate-100/70 p-4">
            <p className="mb-3 text-xs font-bold uppercase tracking-wider text-slate-500">
              Recipient Preview ({previewRecipient.name || 'Sample'})
            </p>
            {issueTemplate ? (
              <CertificateCanvas template={issueTemplate} recipient={previewRecipient} />
            ) : (
              <EmptyState title="No template selected" message="Create a certificate template first." />
            )}
          </div>
        </div>
      )}

      {/* TAB 4: ISSUED HISTORY */}
      {tab === 'issued' && (
        <Panel className="p-4 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <SearchBox value={search} onChange={setSearch} placeholder="Search certificate no, holder name, type..." className="sm:w-72" />
            <div className="flex items-center gap-2">
              <button type="button" onClick={handleExportIssuedCsv} className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50">
                <Download className="h-3.5 w-3.5" /> Export CSV
              </button>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-slate-200 bg-slate-50 text-slate-600">
                <tr>
                  <th className="p-3">Cert No</th>
                  <th className="p-3">Type / Template</th>
                  <th className="p-3">Recipient</th>
                  <th className="p-3">Issue Date</th>
                  <th className="p-3">Status</th>
                  <th className="p-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {visibleIssued.map((cert) => (
                  <tr key={cert.id} className="hover:bg-slate-50/70">
                    <td className="p-3 font-mono font-bold text-primary">{cert.certificateNo}</td>
                    <td className="p-3">
                      <p className="font-semibold text-slate-900">{cert.certificateType}</p>
                      <p className="text-[11px] text-slate-400">{cert.templateName}</p>
                    </td>
                    <td className="p-3">
                      <p className="font-semibold text-slate-800">{cert.holderName}</p>
                      <p className="text-[11px] text-slate-400">{cert.admissionNo} · {cert.className}</p>
                    </td>
                    <td className="p-3 font-mono text-slate-600">{cert.issueDate}</td>
                    <td className="p-3">
                      <Pill tone={cert.status === 'Issued' ? 'emerald' : 'rose'}>{cert.status}</Pill>
                    </td>
                    <td className="p-3 text-right">
                      <div className="inline-flex items-center gap-1">
                        <button type="button" onClick={() => setViewingIssued(cert)} className="rounded-lg p-1.5 text-slate-600 hover:bg-slate-100" title="Preview">
                          <Eye className="h-4 w-4" />
                        </button>
                        <button type="button" onClick={() => printIssuedCertificates([cert], templatesById)} className="rounded-lg p-1.5 text-blue-700 hover:bg-blue-50" title="Print">
                          <Printer className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleToggleIssuedStatus(cert)}
                          className="rounded-lg border border-slate-200 px-2 py-1 text-[11px] font-semibold text-slate-700 hover:bg-slate-50"
                        >
                          {cert.status === 'Issued' ? 'Revoke' : 'Restore'}
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
                {visibleIssued.length === 0 && (
                  <tr><td colSpan={6}><EmptyState title="No issued certificates yet" message="Use the Issue Certificate tab to issue from a template." /></td></tr>
                )}
              </tbody>
            </table>
          </div>
          <Paginator page={safePage} setPage={setPage} total={filteredIssued.length} pageSize={pageSize} label="certificates" />
        </Panel>
      )}

      {/* Template Preview Modal */}
      <Modal open={!!viewingTpl} onClose={() => setViewingTpl(null)} title={viewingTpl?.name || 'Template Preview'} icon={ShieldCheck}>
        {viewingTpl && <CertificateCanvas template={viewingTpl} />}
      </Modal>

      {/* Issued Certificate Preview Modal */}
      <Modal
        open={!!viewingIssued}
        onClose={() => setViewingIssued(null)}
        title={viewingIssued ? `${viewingIssued.certificateType} (${viewingIssued.certificateNo})` : ''}
        icon={Award}
        footer={
          viewingIssued && (
            <button
              type="button"
              onClick={() => printIssuedCertificates([viewingIssued], templatesById)}
              className="inline-flex items-center gap-1.5 rounded-xl bg-primary px-4 py-2 text-xs font-bold text-white"
            >
              <Printer className="h-4 w-4" /> Print Certificate
            </button>
          )
        }
      >
        {viewingIssued && (
          <CertificateCanvas
            template={templatesById.get(viewingIssued.templateId) || { ...DEFAULT_FORM, ...viewingIssued }}
            recipient={viewingIssued}
          />
        )}
      </Modal>

      <ConfirmDialog
        open={!!deletingTpl}
        onClose={() => setDeletingTpl(null)}
        onConfirm={handleDeleteTemplate}
        title="Delete certificate template?"
        message={`This will permanently remove "${deletingTpl?.name || ''}". Previously issued certificates remain in history.`}
        confirmLabel="Delete Template"
        tone="danger"
      />
    </div>
  )
}
