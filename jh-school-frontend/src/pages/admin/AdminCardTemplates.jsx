import { useEffect, useMemo, useState } from 'react'
import {
  AlertCircle,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Copy,
  CreditCard,
  Download,
  Edit,
  Eye,
  FileSpreadsheet,
  FileText,
  Image as ImageIcon,
  Plus,
  Printer,
  Search,
  Trash2,
  X,
} from 'lucide-react'
import {
  cardPresets,
  formatCardDate,
  idCardBranches,
  idCardUsers,
} from '../../data/idCardData'
import { idCardTemplateActions, loadIdCardStore, useIdCardStore } from '../../data/idCardStore'
import { IdCardCanvas } from '../../components/admin/IdCardCanvas'
import { IdCardDesigner } from '../../components/admin/IdCardDesigner'
import {
  copyTableRows,
  downloadTableCsv,
  downloadTableExcel,
  openTablePrint,
} from '../../lib/tableExport'

const PAGE_SIZE = 8

const branchLabel = (id) =>
  idCardBranches.find((branch) => branch.id === id)?.name || 'All Branches'

export function AdminCardTemplates() {
  const { templates } = useIdCardStore()

  const [activeTab, setActiveTab] = useState('list')
  const [editingId, setEditingId] = useState(null)
  const [searchTerm, setSearchTerm] = useState('')
  const [page, setPage] = useState(1)
  const [exportOpen, setExportOpen] = useState(false)
  const [viewing, setViewing] = useState(null)
  const [deleting, setDeleting] = useState(null)
  const [feedback, setFeedback] = useState(null)

  useEffect(() => {
    loadIdCardStore().catch((error) =>
      setFeedback({ type: 'error', message: error.message || 'Unable to load templates.' }),
    )
  }, [])

  useEffect(() => {
    if (!feedback) return
    const timer = setTimeout(() => setFeedback(null), 4500)
    return () => clearTimeout(timer)
  }, [feedback])

  useEffect(() => {
    setPage(1)
  }, [searchTerm, activeTab])

  const editingTemplate = templates.find((template) => template.id === editingId) || null

  const filteredTemplates = useMemo(() => {
    const query = searchTerm.trim().toLowerCase()
    return templates.filter(
      (template) =>
        !query ||
        template.name.toLowerCase().includes(query) ||
        template.applicableUser.toLowerCase().includes(query) ||
        branchLabel(template.branchId).toLowerCase().includes(query),
    )
  }, [templates, searchTerm])

  const totalPages = Math.max(1, Math.ceil(filteredTemplates.length / PAGE_SIZE))
  const currentPage = Math.min(page, totalPages)
  const pageTemplates = filteredTemplates.slice(
    (currentPage - 1) * PAGE_SIZE,
    currentPage * PAGE_SIZE,
  )

  const stats = {
    total: templates.length,
    student: templates.filter((template) => template.applicableUser === 'Student').length,
    employee: templates.filter((template) => template.applicableUser === 'Employee').length,
  }

  const openCreate = () => {
    setEditingId(null)
    setActiveTab('add')
  }

  const openEdit = (template) => {
    setEditingId(template.id)
    setActiveTab('add')
  }

  const handleSave = async (data) => {
    try {
      if (editingId) {
        await idCardTemplateActions.updateTemplate(editingId, data)
        setFeedback({
          type: 'success',
          message: `Template "${data.name}" updated successfully.`,
        })
      } else {
        await idCardTemplateActions.addTemplate(data)
        setFeedback({
          type: 'success',
          message: `Template "${data.name}" created successfully and is now available for generation.`,
        })
      }
      setEditingId(null)
      setActiveTab('list')
      setPage(1)
    } catch (error) {
      setFeedback({
        type: 'error',
        message: error.message || 'Unable to save ID card template.',
      })
    }
  }

  const handleDuplicate = async (template) => {
    try {
      const created = await idCardTemplateActions.duplicateTemplate(template)
      setFeedback({
        type: 'success',
        message: `Template "${created.name}" duplicated successfully.`,
      })
    } catch (error) {
      setFeedback({
        type: 'error',
        message: error.message || 'Unable to duplicate template.',
      })
    }
  }

  const handleCancel = () => {
    setEditingId(null)
    setActiveTab('list')
  }

  const handleDelete = async () => {
    if (!deleting) return
    const target = deleting
    try {
      await idCardTemplateActions.deleteTemplate(target.id)
      setFeedback({ type: 'success', message: `Template "${target.name}" deleted.` })
      setDeleting(null)
    } catch (error) {
      setFeedback({ type: 'error', message: error.message || 'Unable to delete template.' })
    }
  }

  const exportRows = [
    ['SL', 'Branch', 'Name', 'Applicable User', 'Page Layout', 'Width (mm)', 'Height (mm)', 'Created At'],
    ...filteredTemplates.map((template, index) => [
      index + 1,
      branchLabel(template.branchId),
      template.name,
      template.applicableUser,
      `Width: ${template.widthMm}mm Height: ${template.heightMm}mm`,
      template.widthMm,
      template.heightMm,
      formatCardDate(template.createdAt),
    ]),
  ]

  const runExport = (action) => {
    setExportOpen(false)
    if (filteredTemplates.length === 0) {
      setFeedback({ type: 'error', message: 'There are no templates to export.' })
      return
    }
    try {
      if (action === 'copy') {
        copyTableRows(exportRows)
          .then(() => setFeedback({ type: 'success', message: 'Template list copied to clipboard.' }))
          .catch((error) =>
            setFeedback({ type: 'error', message: error.message || 'Copy failed.' }),
          )
        return
      }
      if (action === 'csv') {
        downloadTableCsv('id-card-templates.csv', exportRows)
        setFeedback({ type: 'success', message: 'CSV file downloaded.' })
        return
      }
      if (action === 'excel') {
        downloadTableExcel('id-card-templates.xls', 'ID Card Templates', exportRows)
        setFeedback({ type: 'success', message: 'Excel file downloaded.' })
        return
      }
      openTablePrint('ID Card Templates', exportRows)
    } catch (error) {
      setFeedback({ type: 'error', message: error.message || 'Export failed.' })
    }
  }

  return (
    <div className="space-y-6 max-w-7xl mx-auto">
      {/* Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <h1 className="font-display text-2xl font-bold text-slate-900 sm:text-3xl">
            ID Card Template
          </h1>
          <p className="mt-1 text-xs text-slate-500">
            Design reusable Student and Employee ID card templates with dynamic fields, artwork and
            front / back layouts.
          </p>
        </div>
        <div className="flex items-center gap-2 self-start">
          <span className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-[11px] font-bold text-slate-600 shadow-2xs">
            <CreditCard className="h-3.5 w-3.5 text-emerald-700" /> {stats.total} Templates
          </span>
          {activeTab === 'list' && (
            <button
              type="button"
              onClick={openCreate}
              className="inline-flex items-center gap-2 rounded-xl bg-forest px-4 py-2 text-xs font-bold text-cream shadow-xs transition-colors hover:bg-forest/90"
            >
              <Plus className="h-4 w-4 text-gold" /> Create Template
            </button>
          )}
        </div>
      </div>

      {feedback && (
        <div
          className={`flex items-start gap-2.5 rounded-2xl border p-3.5 text-xs ${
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
            className="opacity-70 hover:opacity-100"
            title="Dismiss"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      )}

      {/* Tabs */}
      <div className="flex items-center gap-4 border-b border-slate-200">
        {[
          { id: 'list', label: 'ID Card List', icon: CreditCard },
          { id: 'add', label: editingTemplate ? 'Edit ID Card' : 'Add ID Card', icon: Plus },
        ].map((tab) => {
          const Icon = tab.icon
          const isActive = activeTab === tab.id
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => {
                if (tab.id === 'add') openCreate()
                else {
                  setEditingId(null)
                  setActiveTab('list')
                }
              }}
              className={`flex items-center gap-2 border-b-2 pb-3 text-xs font-bold transition-colors ${
                isActive
                  ? 'border-emerald-700 text-emerald-800'
                  : 'border-transparent text-slate-500 hover:text-slate-700'
              }`}
            >
              <Icon className="h-4 w-4" />
              {tab.label}
            </button>
          )
        })}
      </div>

      {activeTab === 'list' ? (
        <>
          {/* Stats */}
          <div className="grid grid-cols-3 gap-3">
            <div className="rounded-2xl border border-slate-200/90 bg-white p-4 shadow-xs">
              <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                Total Templates
              </p>
              <p className="mt-1 text-xl font-bold text-slate-900">{stats.total}</p>
              <p className="text-[10px] font-medium text-slate-500">Reusable ID card layouts</p>
            </div>
            <div className="rounded-2xl border border-slate-200/90 bg-white p-4 shadow-xs">
              <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                Student Templates
              </p>
              <p className="mt-1 text-xl font-bold text-emerald-700">{stats.student}</p>
              <p className="text-[10px] font-medium text-slate-500">Used in student generation</p>
            </div>
            <div className="rounded-2xl border border-slate-200/90 bg-white p-4 shadow-xs">
              <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                Employee Templates
              </p>
              <p className="mt-1 text-xl font-bold text-gold-700">{stats.employee}</p>
              <p className="text-[10px] font-medium text-slate-500">Used in employee generation</p>
            </div>
          </div>

          {/* Toolbar */}
          <div className="flex flex-col gap-3 rounded-2xl border border-slate-200/90 bg-white p-4 shadow-xs sm:flex-row sm:items-center sm:justify-between">
            <div className="relative w-full sm:max-w-sm">
              <Search className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={searchTerm}
                onChange={(event) => setSearchTerm(event.target.value)}
                placeholder="Search by template name, branch or user type..."
                className="w-full rounded-xl border border-slate-200 bg-slate-50/70 py-2 pl-10 pr-4 text-xs text-slate-900 placeholder:text-slate-400 focus:border-emerald-600 focus:bg-white focus:outline-none"
              />
            </div>

            <div className="relative self-start sm:self-auto">
              <button
                type="button"
                onClick={() => setExportOpen((value) => !value)}
                className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50"
              >
                <Download className="h-4 w-4 text-emerald-700" /> Export
              </button>
              {exportOpen && (
                <>
                  <button
                    type="button"
                    aria-label="Close export menu"
                    className="fixed inset-0 z-10 cursor-default"
                    onClick={() => setExportOpen(false)}
                  />
                  <div className="absolute right-0 z-20 mt-1 w-44 overflow-hidden rounded-xl border border-slate-200 bg-white py-1 shadow-lg">
                    {[
                      { id: 'copy', label: 'Copy', icon: Copy },
                      { id: 'excel', label: 'Excel', icon: FileSpreadsheet },
                      { id: 'csv', label: 'CSV', icon: FileText },
                      { id: 'pdf', label: 'PDF', icon: FileText },
                      { id: 'print', label: 'Print', icon: Printer },
                    ].map((item) => {
                      const Icon = item.icon
                      return (
                        <button
                          key={item.id}
                          type="button"
                          onClick={() => runExport(item.id)}
                          className="flex w-full items-center gap-2 px-3 py-2 text-left text-[11px] font-semibold text-slate-600 hover:bg-emerald-50 hover:text-emerald-800"
                        >
                          <Icon className="h-3.5 w-3.5" /> {item.label}
                        </button>
                      )
                    })}
                  </div>
                </>
              )}
            </div>
          </div>

          {/* Table */}
          <div className="overflow-hidden rounded-2xl border border-slate-200/90 bg-white shadow-xs">
            <div className="overflow-x-auto">
              <table className="w-full min-w-[1040px] text-left text-xs">
                <thead className="border-b border-slate-200 bg-slate-50 text-[10px] font-bold uppercase tracking-wider text-slate-500">
                  <tr>
                    <th className="py-3 pl-4 pr-3">SL</th>
                    <th className="py-3 px-3">Branch</th>
                    <th className="py-3 px-3">Name</th>
                    <th className="py-3 px-3">Applicable User</th>
                    <th className="py-3 px-3">Page Layout</th>
                    <th className="py-3 px-3">Background Image</th>
                    <th className="py-3 px-3">Created At</th>
                    <th className="py-3 px-4 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-slate-700">
                  {pageTemplates.length === 0 ? (
                    <tr>
                      <td colSpan="8" className="py-14 text-center">
                        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl border border-slate-200 bg-slate-50 text-slate-400">
                          <CreditCard className="h-6 w-6" />
                        </div>
                        <p className="mt-3 text-sm font-semibold text-slate-700">
                          No templates found
                        </p>
                        <p className="mt-1 text-xs text-slate-400">
                          Create a template or adjust your search.
                        </p>
                      </td>
                    </tr>
                  ) : (
                    pageTemplates.map((template, index) => (
                      <tr key={template.id} className="hover:bg-slate-50/70">
                        <td className="py-3 pl-4 pr-3 font-semibold text-slate-500">
                          {(currentPage - 1) * PAGE_SIZE + index + 1}
                        </td>
                        <td className="py-3 px-3">
                          <span className="text-[11px] font-semibold text-slate-700">
                            {branchLabel(template.branchId)}
                          </span>
                        </td>
                        <td className="py-3 px-3">
                          <p className="font-bold text-slate-900">{template.name}</p>
                          <p className="text-[10px] text-slate-400">
                            {template.front.length + template.back.length} elements ·{' '}
                            {template.front.length} front / {template.back.length} back
                          </p>
                        </td>
                        <td className="py-3 px-3">
                          <span
                            className={`inline-flex rounded-full border px-2.5 py-0.5 text-[10px] font-bold ${
                              template.applicableUser === 'Student'
                                ? 'border-success/30 bg-success-bg text-success-dark'
                                : 'border-amber-200 bg-amber-50 text-amber-800'
                            }`}
                          >
                            {template.applicableUser}
                          </span>
                        </td>
                        <td className="py-3 px-3">
                          <p className="text-[11px] font-semibold text-slate-700">
                            Width: {template.widthMm}mm
                          </p>
                          <p className="text-[11px] text-slate-500">
                            Height: {template.heightMm}mm
                          </p>
                        </td>
                        <td className="py-3 px-3">
                          {template.backgroundImage ? (
                            <div className="flex items-center gap-2">
                              <img
                                src={template.backgroundImage}
                                alt="Background"
                                className="h-8 w-12 rounded-md border border-slate-200 object-cover"
                              />
                              <span className="text-[10px] font-semibold text-emerald-700">
                                Custom
                              </span>
                            </div>
                          ) : (
                            <span className="inline-flex items-center gap-1 rounded-lg border border-dashed border-slate-200 px-2 py-1 text-[10px] font-medium text-slate-400">
                              <ImageIcon className="h-3 w-3" /> None
                            </span>
                          )}
                        </td>
                        <td className="py-3 px-3 text-[11px] font-medium text-slate-600">
                          {formatCardDate(template.createdAt)}
                        </td>
                        <td className="py-3 px-4">
                          <div className="flex items-center justify-end gap-1">
                            <button
                              type="button"
                              onClick={() => setViewing(template)}
                              className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-[10.5px] font-bold text-emerald-800 hover:bg-emerald-50"
                              title="View Template"
                            >
                              <Eye className="h-3.5 w-3.5" /> View
                            </button>
                            <button
                              type="button"
                              onClick={() => openEdit(template)}
                              className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-[10.5px] font-bold text-slate-600 hover:bg-slate-100"
                              title="Edit Template"
                            >
                              <Edit className="h-3.5 w-3.5" /> Edit
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDuplicate(template)}
                              className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-[10.5px] font-bold text-sky-700 hover:bg-sky-50"
                              title="Duplicate Template"
                            >
                              <Copy className="h-3.5 w-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => setDeleting(template)}
                              className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-[10.5px] font-bold text-rose-600 hover:bg-rose-50"
                              title="Delete Template"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>

            <div className="flex flex-col gap-3 border-t border-slate-100 bg-slate-50/60 px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
              <p className="text-[11px] font-medium text-slate-500">
                Showing{' '}
                <span className="font-bold text-slate-700">
                  {filteredTemplates.length === 0 ? 0 : (currentPage - 1) * PAGE_SIZE + 1}–
                  {Math.min(currentPage * PAGE_SIZE, filteredTemplates.length)}
                </span>{' '}
                of <span className="font-bold text-slate-700">{filteredTemplates.length}</span>{' '}
                templates
              </p>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setPage(Math.max(1, currentPage - 1))}
                  disabled={currentPage === 1}
                  className="rounded-lg border border-slate-200 bg-white p-1.5 text-slate-600 hover:bg-slate-50 disabled:opacity-40"
                >
                  <ChevronLeft className="h-3.5 w-3.5" />
                </button>
                {Array.from({ length: totalPages }).map((_, index) => (
                  <button
                    key={index}
                    type="button"
                    onClick={() => setPage(index + 1)}
                    className={`h-7 w-7 rounded-lg text-[11px] font-bold ${
                      currentPage === index + 1
                        ? 'bg-forest text-cream'
                        : 'border border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                    }`}
                  >
                    {index + 1}
                  </button>
                ))}
                <button
                  type="button"
                  onClick={() => setPage(Math.min(totalPages, currentPage + 1))}
                  disabled={currentPage === totalPages}
                  className="rounded-lg border border-slate-200 bg-white p-1.5 text-slate-600 hover:bg-slate-50 disabled:opacity-40"
                >
                  <ChevronRight className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          </div>
        </>
      ) : (
        <IdCardDesigner
          key={editingId || 'new-template'}
          initialTemplate={editingTemplate}
          onSave={handleSave}
          onCancel={handleCancel}
        />
      )}

      {/* View template modal */}
      {viewing && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-xs animate-fade-overlay">
          <div className="max-h-[92vh] w-full max-w-4xl overflow-y-auto rounded-3xl border border-slate-200 bg-white p-5 shadow-2xl animate-modal-pop">
            <div className="flex items-start justify-between gap-3 border-b border-slate-100 pb-3">
              <div>
                <h3 className="text-sm font-bold text-slate-900">{viewing.name}</h3>
                <p className="text-[11px] text-slate-500">
                  {branchLabel(viewing.branchId)} · {viewing.applicableUser} template ·{' '}
                  {viewing.widthMm} × {viewing.heightMm} mm
                </p>
              </div>
              <button
                type="button"
                onClick={() => setViewing(null)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="flex flex-wrap items-center justify-center gap-6 py-5">
              {['front', 'back'].map((side) => (
                <div key={side} className="text-center">
                  <p className="mb-2 text-[10px] font-bold uppercase tracking-wider text-slate-400">
                    {side} side
                  </p>
                  <div className="inline-flex rounded-2xl border border-slate-200 bg-slate-100 p-3">
                    <div className="overflow-hidden rounded-[2mm] shadow-lg">
                      <IdCardCanvas
                        template={viewing}
                        side={side}
                        scale={viewing.widthMm > viewing.heightMm ? 1.15 : 1.6}
                      />
                    </div>
                  </div>
                </div>
              ))}
            </div>

            <div className="grid grid-cols-2 gap-2 rounded-xl border border-slate-200 bg-slate-50 p-3 text-[11px] sm:grid-cols-4">
              <div>
                <p className="text-[9.5px] font-bold uppercase tracking-wider text-slate-400">
                  Created
                </p>
                <p className="font-semibold text-slate-700">
                  {formatCardDate(viewing.createdAt)}
                </p>
              </div>
              <div>
                <p className="text-[9.5px] font-bold uppercase tracking-wider text-slate-400">
                  Front Fields
                </p>
                <p className="font-semibold text-slate-700">{viewing.front.length}</p>
              </div>
              <div>
                <p className="text-[9.5px] font-bold uppercase tracking-wider text-slate-400">
                  Back Fields
                </p>
                <p className="font-semibold text-slate-700">{viewing.back.length}</p>
              </div>
              <div>
                <p className="text-[9.5px] font-bold uppercase tracking-wider text-slate-400">
                  Background
                </p>
                <p className="font-semibold text-slate-700">
                  {viewing.backgroundImage ? 'Custom image' : 'Default'}
                </p>
              </div>
            </div>

            <div className="mt-4 flex items-center justify-end gap-2 border-t border-slate-100 pt-3">
              <button
                type="button"
                onClick={() => setViewing(null)}
                className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-bold text-slate-600 hover:bg-slate-50"
              >
                Close
              </button>
              <button
                type="button"
                onClick={() => {
                  const template = viewing
                  setViewing(null)
                  openEdit(template)
                }}
                className="inline-flex items-center gap-1.5 rounded-xl bg-forest px-4 py-2 text-xs font-bold text-cream hover:bg-forest/90"
              >
                <Edit className="h-3.5 w-3.5 text-gold" /> Edit Template
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Delete confirmation */}
      {deleting && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-xs animate-fade-overlay">
          <div className="w-full max-w-sm rounded-3xl border border-slate-200 bg-white p-6 text-center shadow-2xl animate-modal-pop">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl border border-rose-100 bg-rose-50 text-rose-600">
              <Trash2 className="h-6 w-6" />
            </div>
            <h3 className="mt-3 text-sm font-bold text-slate-900">Delete ID Card Template</h3>
            <p className="mt-1 text-xs leading-relaxed text-slate-500">
              Are you sure you want to delete{' '}
              <span className="font-semibold text-slate-800">{deleting.name}</span>? Existing cards
              already generated are not affected.
            </p>
            <div className="mt-5 flex items-center justify-center gap-2">
              <button
                type="button"
                onClick={() => setDeleting(null)}
                className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-bold text-slate-600 hover:bg-slate-50"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleDelete}
                className="rounded-xl bg-rose-600 px-4 py-2 text-xs font-bold text-white hover:bg-rose-700"
              >
                Delete Template
              </button>
            </div>
          </div>
        </div>
      )}

      {/* size preset hint (kept for clarity of supported layouts) */}
      <p className="sr-only">
        Supported layouts: {cardPresets.map((preset) => preset.label).join(', ')} and custom sizes.
        Applicable users: {idCardUsers.join(', ')}.
      </p>
    </div>
  )
}
