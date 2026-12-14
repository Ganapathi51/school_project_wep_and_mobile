import { useMemo, useRef, useState } from 'react'
import { useOutletContext } from 'react-router-dom'
import {
  BookOpen,
  CheckCircle2,
  Download,
  Edit,
  ExternalLink,
  FileSpreadsheet,
  Globe,
  Link2,
  Plus,
  Trash2,
  Upload,
} from 'lucide-react'
import { downloadTableCsv, downloadTableExcel } from '../../../lib/tableExport'
import {
  addSyllabusItem,
  deleteSyllabusItem,
  importSyllabusExcelRows,
  saveSyllabusIntegrationList,
  updateSyllabusItem,
  useAcademicStore,
} from './academicStore'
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
} from './AcademicUI'

const PAGE_SIZE = 10
const PROVIDERS = ['Google Sheets', 'Excel Online', 'Custom App URL']
const TERMS = ['Term 1', 'Term 2', 'Term 3', 'Annual']
const STATUSES = ['Not Started', 'In Progress', 'Completed']

function parseDelimitedText(text, delimiter = ',') {
  const rows = []
  let row = []
  let cell = ''
  let inQuotes = false
  const cleaned = String(text || '').replace(/^\uFEFF/, '')
  for (let i = 0; i < cleaned.length; i += 1) {
    const ch = cleaned[i]
    const next = cleaned[i + 1]
    if (ch === '"') {
      if (inQuotes && next === '"') {
        cell += '"'
        i += 1
      } else {
        inQuotes = !inQuotes
      }
    } else if (!inQuotes && ch === delimiter) {
      row.push(cell.trim())
      cell = ''
    } else if (!inQuotes && (ch === '\n' || ch === '\r')) {
      if (ch === '\r' && next === '\n') i += 1
      row.push(cell.trim())
      if (row.some((v) => v !== '')) rows.push(row)
      row = []
      cell = ''
    } else {
      cell += ch
    }
  }
  row.push(cell.trim())
  if (row.some((v) => v !== '')) rows.push(row)
  return rows
}

function parseSpreadsheetFileContent(text) {
  const trimmed = String(text || '').trim()
  if (!trimmed) return []

  let rawGrid = []
  if (/<table[\s>]/i.test(trimmed)) {
    const doc = new DOMParser().parseFromString(trimmed, 'text/html')
    const trs = Array.from(doc.querySelectorAll('table tr'))
    rawGrid = trs.map((tr) => Array.from(tr.querySelectorAll('th,td')).map((td) => td.textContent?.trim() || ''))
  } else {
    const firstLine = trimmed.split(/\r?\n/)[0] || ''
    const delimiter = firstLine.includes('\t') ? '\t' : ','
    rawGrid = parseDelimitedText(trimmed, delimiter)
  }

  if (rawGrid.length < 2) return []
  const headers = rawGrid[0].map((h) => h.toLowerCase().replace(/[^a-z0-9]/g, ''))

  const pick = (obj, keys) => {
    for (const k of keys) {
      if (obj[k] !== undefined && obj[k] !== '') return obj[k]
    }
    return ''
  }

  return rawGrid.slice(1).map((cells) => {
    const mapped = {}
    headers.forEach((h, idx) => {
      mapped[h] = cells[idx] ?? ''
    })
    const pctRaw = pick(mapped, ['completionpct', 'completion', 'progress', 'pct'])
    const pctNum = Math.max(0, Math.min(100, Math.round(Number(String(pctRaw).replace(/[^0-9.]/g, '')) || 0)))
    return {
      className: pick(mapped, ['classname', 'class', 'grade']),
      subjectName: pick(mapped, ['subjectname', 'subject']),
      subjectCode: pick(mapped, ['subjectcode', 'code']),
      term: pick(mapped, ['term', 'semester']) || 'Term 1',
      unitTitle: pick(mapped, ['unittitle', 'unit', 'title', 'unitchapter', 'chapter']),
      chapters: pick(mapped, ['chapters', 'topics', 'lessons', 'description']),
      completionPct: pctNum,
      targetDate: pick(mapped, ['targetdate', 'duedate', 'date']),
      status: pick(mapped, ['status']) || (pctNum >= 100 ? 'Completed' : pctNum > 0 ? 'In Progress' : 'Not Started'),
      provider: pick(mapped, ['provider', 'thirdpartyapp', 'app']) || 'Google Sheets',
      externalUrl: pick(mapped, ['externalurl', 'url', 'link', 'externallink', 'spreadsheeturl']),
    }
  }).filter((r) => r.className || r.subjectName || r.unitTitle)
}

function isSafeHttpUrl(url) {
  try {
    const parsed = new URL(String(url || '').trim())
    return parsed.protocol === 'https:' || parsed.protocol === 'http:'
  } catch {
    return false
  }
}

export function SyllabusExcelIntegration() {
  const outletCtx = useOutletContext() || {}
  const currentUser = outletCtx.currentUser || null
  const globalBranch = outletCtx.selectedBranch || 'all'
  const isReadOnlyStudent = currentUser?.role === 'student'
  const canEdit = !isReadOnlyStudent

  const store = useAcademicStore()
  const { toast, notify, clearToast } = useToast()
  const fileInputRef = useRef(null)

  const [branchFilter, setBranchFilter] = useState(globalBranch)
  const [classFilter, setClassFilter] = useState('All')
  const [termFilter, setTermFilter] = useState('All')
  const [statusFilter, setStatusFilter] = useState('All')
  const [search, setSearch] = useState('')
  const [page, setPage] = useState(1)

  const [itemModal, setItemModal] = useState({ open: false, editing: null })
  const [itemForm, setItemForm] = useState({
    branchId: '1',
    academicYear: '2026-2027',
    className: '',
    subjectName: '',
    subjectCode: '',
    term: 'Term 1',
    unitTitle: '',
    chapters: '',
    completionPct: '0',
    targetDate: '',
    status: 'Not Started',
    provider: 'Google Sheets',
    externalUrl: '',
  })

  const [linkModal, setLinkModal] = useState({ open: false, editing: null })
  const [linkForm, setLinkForm] = useState({
    name: '',
    provider: 'Google Sheets',
    url: 'https://sheets.new',
    branchId: 'all',
    description: '',
  })

  const [importPreview, setImportPreview] = useState(null)
  const [importing, setImporting] = useState(false)
  const [deleting, setDeleting] = useState(null)

  const classOptions = useMemo(() => {
    const set = new Set()
    for (const c of store.classes) if (c?.name) set.add(c.name)
    for (const s of store.syllabusItems) if (s?.className) set.add(s.className)
    return [...set]
  }, [store.classes, store.syllabusItems])

  const filteredItems = useMemo(() => {
    const q = search.trim().toLowerCase()
    return store.syllabusItems.filter((item) => {
      if (branchFilter !== 'all' && String(item.branchId || '1') !== String(branchFilter)) return false
      if (classFilter !== 'All' && item.className !== classFilter) return false
      if (termFilter !== 'All' && item.term !== termFilter) return false
      if (statusFilter !== 'All' && item.status !== statusFilter) return false
      if (q) {
        const hay = `${item.className} ${item.subjectName} ${item.subjectCode} ${item.unitTitle} ${item.chapters} ${item.provider}`.toLowerCase()
        if (!hay.includes(q)) return false
      }
      return true
    })
  }, [store.syllabusItems, branchFilter, classFilter, termFilter, statusFilter, search])

  const totalPages = Math.max(1, Math.ceil(filteredItems.length / PAGE_SIZE))
  const safePage = Math.min(page, totalPages)
  const pageRows = filteredItems.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE)

  const integrations = store.syllabusIntegrations.filter(
    (link) => branchFilter === 'all' || link.branchId === 'all' || String(link.branchId) === String(branchFilter),
  )

  const buildExportMatrix = (rows = filteredItems) => [
    ['Class', 'Subject', 'Subject Code', 'Term', 'Unit Title', 'Chapters / Topics', 'Completion %', 'Target Date', 'Status', 'Third-Party App', 'External URL'],
    ...rows.map((r) => [
      r.className || '',
      r.subjectName || '',
      r.subjectCode || '',
      r.term || '',
      r.unitTitle || '',
      r.chapters || '',
      String(r.completionPct ?? 0),
      r.targetDate || '',
      r.status || '',
      r.provider || '',
      r.externalUrl || '',
    ]),
  ]

  const handleDownloadTemplate = () => {
    const sample = [
      ['Class', 'Subject', 'Subject Code', 'Term', 'Unit Title', 'Chapters / Topics', 'Completion %', 'Target Date', 'Status', 'Third-Party App', 'External URL'],
      ['Standard I', 'Mathematics', 'MAT101', 'Term 1', 'Unit 1: Numbers & Counting', 'Place value, Addition, Subtraction', '100', '2026-08-15', 'Completed', 'Google Sheets', 'https://sheets.new'],
      ['Standard I', 'Science', 'SCI102', 'Term 1', 'Unit 1: Living Things', 'Plants, Animals, Habitats', '50', '2026-09-10', 'In Progress', 'Excel Online', 'https://www.office.com/launch/excel'],
    ]
    downloadTableCsv('syllabus-excel-template.csv', sample)
    notify('Downloaded Syllabus Excel/CSV import template.')
  }

  const handleExportExcel = () => {
    downloadTableExcel('syllabus-curriculum-export.xls', 'School Syllabus & Curriculum Export', buildExportMatrix())
    notify('Exported syllabus data to Excel (.xls).')
  }

  const handleExportCsv = () => {
    downloadTableCsv('syllabus-curriculum-export.csv', buildExportMatrix())
    notify('Exported syllabus data to CSV.')
  }

  const launchExternalApp = (url, appName = 'Third-Party App') => {
    if (!isSafeHttpUrl(url)) {
      notify('Configure a valid http:// or https:// URL before launching.', 'error')
      return
    }
    window.open(url, '_blank', 'noopener,noreferrer')
    notify(`Opened ${appName} in a new tab.`)
  }

  const exportAndLaunch = (url, appName) => {
    handleExportExcel()
    launchExternalApp(url, appName)
  }

  const onFilePick = async (e) => {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (!file) return
    try {
      const text = await file.text()
      const parsed = parseSpreadsheetFileContent(text)
      if (parsed.length === 0) {
        notify('No valid syllabus rows found. Export from Excel as CSV or HTML XLS using the template columns.', 'error')
        return
      }
      setImportPreview({ fileName: file.name, rows: parsed })
    } catch (err) {
      notify(err.message || 'Unable to parse spreadsheet file.', 'error')
    }
  }

  const confirmImport = async () => {
    if (!importPreview?.rows?.length) return
    setImporting(true)
    try {
      const targetBranch = branchFilter !== 'all' ? branchFilter : (store.branches[0]?.id || '1')
      const rows = importPreview.rows.map((r) => ({ ...r, branchId: targetBranch }))
      const res = await importSyllabusExcelRows(rows)
      notify(`Imported ${res.importedCount} syllabus item(s) from Excel/CSV.`)
      setImportPreview(null)
    } catch (err) {
      notify(err.message || 'Import failed.', 'error')
    } finally {
      setImporting(false)
    }
  }

  const openAddItem = () => {
    setItemModal({ open: true, editing: null })
    setItemForm({
      branchId: branchFilter !== 'all' ? branchFilter : (store.branches[0]?.id || '1'),
      academicYear: store.academicYears[0] || '2026-2027',
      className: classOptions[0] || '',
      subjectName: store.subjects[0]?.name || '',
      subjectCode: store.subjects[0]?.code || '',
      term: 'Term 1',
      unitTitle: '',
      chapters: '',
      completionPct: '0',
      targetDate: '',
      status: 'Not Started',
      provider: 'Google Sheets',
      externalUrl: '',
    })
  }

  const openEditItem = (row) => {
    setItemModal({ open: true, editing: row })
    setItemForm({
      branchId: String(row.branchId || '1'),
      academicYear: row.academicYear || '2026-2027',
      className: row.className || '',
      subjectName: row.subjectName || '',
      subjectCode: row.subjectCode || '',
      term: row.term || 'Term 1',
      unitTitle: row.unitTitle || '',
      chapters: row.chapters || '',
      completionPct: String(row.completionPct ?? 0),
      targetDate: row.targetDate || '',
      status: row.status || 'Not Started',
      provider: row.provider || 'Google Sheets',
      externalUrl: row.externalUrl || '',
    })
  }

  const saveItem = (e) => {
    e.preventDefault()
    if (!itemForm.className.trim() || !itemForm.subjectName.trim() || !itemForm.unitTitle.trim()) {
      notify('Class, Subject, and Unit Title are required.', 'error')
      return
    }
    if (itemForm.externalUrl.trim() && !isSafeHttpUrl(itemForm.externalUrl.trim())) {
      notify('External App URL must start with http:// or https://', 'error')
      return
    }
    const payload = {
      ...itemForm,
      completionPct: Number(itemForm.completionPct || 0),
      externalUrl: itemForm.externalUrl.trim(),
    }
    if (itemModal.editing) {
      updateSyllabusItem(itemModal.editing.id, payload)
      notify('Syllabus item updated.')
    } else {
      addSyllabusItem(payload)
      notify('Syllabus item added.')
    }
    setItemModal({ open: false, editing: null })
  }

  const openAddLink = () => {
    setLinkModal({ open: true, editing: null })
    setLinkForm({
      name: '',
      provider: 'Google Sheets',
      url: 'https://sheets.new',
      branchId: branchFilter,
      description: '',
    })
  }

  const openEditLink = (link) => {
    setLinkModal({ open: true, editing: link })
    setLinkForm({
      name: link.name || '',
      provider: link.provider || 'Google Sheets',
      url: link.url || '',
      branchId: link.branchId || 'all',
      description: link.description || '',
    })
  }

  const saveLink = async (e) => {
    e.preventDefault()
    if (!linkForm.name.trim() || !isSafeHttpUrl(linkForm.url)) {
      notify('Valid App Name and http:// or https:// URL are required.', 'error')
      return
    }
    try {
      const next = linkModal.editing
        ? store.syllabusIntegrations.map((l) => (l.id === linkModal.editing.id ? { ...l, ...linkForm } : l))
        : [{ id: `EXT-${Date.now().toString(36).toUpperCase()}`, ...linkForm }, ...store.syllabusIntegrations]
      await saveSyllabusIntegrationList(next)
      notify('Third-party Excel link saved.')
      setLinkModal({ open: false, editing: null })
    } catch (err) {
      notify(err.message || 'Unable to save integration link.', 'error')
    }
  }

  const removeLink = async (id) => {
    try {
      const next = store.syllabusIntegrations.filter((l) => l.id !== id)
      await saveSyllabusIntegrationList(next)
      notify('Third-party link removed.')
    } catch (err) {
      notify(err.message || 'Unable to remove link.', 'error')
    }
  }

  const summary = useMemo(() => {
    const total = filteredItems.length
    const completed = filteredItems.filter((i) => i.status === 'Completed' || Number(i.completionPct) >= 100).length
    const inProgress = filteredItems.filter((i) => i.status === 'In Progress').length
    const linked = filteredItems.filter((i) => i.externalUrl).length
    return { total, completed, inProgress, linked }
  }, [filteredItems])

  return (
    <div className="space-y-5 max-w-7xl mx-auto">
      <ToastHost toast={toast} onClose={clearToast} />
      <PageHeader
        icon={FileSpreadsheet}
        title="Syllabus & Excel Integration"
        subtitle="Import/Export Syllabus Excel workbooks and navigate directly to Google Sheets, Excel Online, or custom external apps"
      >
        <button type="button" onClick={handleDownloadTemplate} className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50">
          <Download className="h-3.5 w-3.5" /> Template
        </button>
        <button type="button" onClick={handleExportExcel} className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs font-bold text-emerald-800 hover:bg-emerald-100">
          <FileSpreadsheet className="h-3.5 w-3.5" /> Export Excel
        </button>
        <button type="button" onClick={handleExportCsv} className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50">
          <Download className="h-3.5 w-3.5" /> CSV
        </button>
        {canEdit && (
          <>
            <input ref={fileInputRef} type="file" accept=".csv,.tsv,.xls,text/csv,text/tab-separated-values" className="hidden" onChange={onFilePick} />
            <button type="button" onClick={() => fileInputRef.current?.click()} className="inline-flex items-center gap-1.5 rounded-xl border border-blue-200 bg-blue-50 px-3 py-2 text-xs font-bold text-blue-800 hover:bg-blue-100">
              <Upload className="h-3.5 w-3.5" /> Import Excel / CSV
            </button>
            <button type="button" onClick={openAddItem} className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-800 px-4 py-2 text-xs font-bold text-white hover:bg-emerald-900">
              <Plus className="h-4 w-4" /> Add Syllabus
            </button>
          </>
        )}
      </PageHeader>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <SummaryCard label="Syllabus Units" value={summary.total} icon={BookOpen} tone="emerald" />
        <SummaryCard label="Completed Units" value={summary.completed} icon={CheckCircle2} tone="blue" />
        <SummaryCard label="In Progress" value={summary.inProgress} icon={FileSpreadsheet} tone="gold" />
        <SummaryCard label="External App Links" value={summary.linked + integrations.length} icon={Globe} tone="slate" />
      </div>

      {/* Third-Party Application Navigation Cards */}
      <Panel className="p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="text-xs font-bold text-slate-900 uppercase tracking-wide flex items-center gap-1.5">
              <Link2 className="h-4 w-4 text-emerald-700" /> Connected Third-Party Spreadsheet / Syllabus Apps
            </h3>
            <p className="text-[11px] text-slate-500">Launch external spreadsheet workspaces or export Syllabus data directly into Google Sheets, Excel Online, or a custom URL.</p>
          </div>
          {canEdit && (
            <button type="button" onClick={openAddLink} className="inline-flex items-center gap-1 rounded-xl border border-slate-200 px-3 py-1.5 text-xs font-bold text-slate-700 hover:bg-slate-50">
              <Plus className="h-3.5 w-3.5" /> Add Third-Party App Link
            </button>
          )}
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
          {integrations.map((link) => (
            <div key={link.id} className="rounded-xl border border-slate-200 bg-slate-50/70 p-3 flex flex-col justify-between gap-3">
              <div>
                <div className="flex items-center justify-between gap-2">
                  <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] font-bold text-emerald-800">{link.provider}</span>
                  {canEdit && (
                    <div className="flex gap-1">
                      <button type="button" onClick={() => openEditLink(link)} className="rounded p-1 text-slate-500 hover:bg-white hover:text-blue-700" title="Edit URL"><Edit className="h-3.5 w-3.5" /></button>
                      <button type="button" onClick={() => removeLink(link.id)} className="rounded p-1 text-slate-500 hover:bg-white hover:text-rose-600" title="Remove"><Trash2 className="h-3.5 w-3.5" /></button>
                    </div>
                  )}
                </div>
                <p className="mt-1.5 font-bold text-xs text-slate-900">{link.name}</p>
                {link.description && <p className="mt-0.5 text-[11px] text-slate-500 line-clamp-2">{link.description}</p>}
                <p className="mt-1 font-mono text-[10px] text-slate-400 truncate" title={link.url}>{link.url}</p>
              </div>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => launchExternalApp(link.url, link.name)}
                  className="inline-flex flex-1 items-center justify-center gap-1 rounded-lg bg-emerald-800 px-3 py-1.5 text-[11px] font-bold text-white hover:bg-emerald-900"
                >
                  Open App <ExternalLink className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => exportAndLaunch(link.url, link.name)}
                  className="inline-flex items-center justify-center gap-1 rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-[11px] font-bold text-slate-700 hover:bg-slate-100"
                  title="Download .xls Excel file and open third-party app"
                >
                  Export & Open
                </button>
              </div>
            </div>
          ))}
        </div>
      </Panel>

      {/* Filters & Syllabus Table */}
      <Panel className="p-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
          <SearchBox value={search} onChange={(v) => { setSearch(v); setPage(1) }} placeholder="Search class, subject, unit..." />
          <select value={branchFilter} onChange={(e) => { setBranchFilter(e.target.value); setPage(1) }} className={selectClass}>
            <option value="all">All Branches</option>
            {store.branches.map((b) => <option key={b.id} value={b.id}>{b.shortName || b.name}</option>)}
          </select>
          <select value={classFilter} onChange={(e) => { setClassFilter(e.target.value); setPage(1) }} className={selectClass}>
            <option value="All">All Classes</option>
            {classOptions.map((c) => <option key={c} value={c}>{c}</option>)}
          </select>
          <select value={termFilter} onChange={(e) => { setTermFilter(e.target.value); setPage(1) }} className={selectClass}>
            <option value="All">All Terms</option>
            {TERMS.map((t) => <option key={t}>{t}</option>)}
          </select>
          <select value={statusFilter} onChange={(e) => { setStatusFilter(e.target.value); setPage(1) }} className={selectClass}>
            <option value="All">All Status</option>
            {STATUSES.map((s) => <option key={s}>{s}</option>)}
          </select>
        </div>
      </Panel>

      <Panel>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs min-w-[1100px]">
            <thead className="bg-slate-50 text-slate-600 border-b border-slate-200">
              <tr>
                <th className="p-3">Class</th>
                <th className="p-3">Subject</th>
                <th className="p-3">Term</th>
                <th className="p-3">Unit / Syllabus</th>
                <th className="p-3">Progress</th>
                <th className="p-3">Target Date</th>
                <th className="p-3">Status</th>
                <th className="p-3">Third-Party Sheet / App</th>
                {canEdit && <th className="p-3 text-right">Actions</th>}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {pageRows.length === 0 && (
                <tr><td colSpan={canEdit ? 9 : 8}><EmptyState title="No syllabus units recorded" message="Add syllabus units manually or import an Excel/CSV sheet." /></td></tr>
              )}
              {pageRows.map((row) => (
                <tr key={row.id} className="hover:bg-slate-50/70">
                  <td className="p-3 font-semibold text-slate-900">{row.className}</td>
                  <td className="p-3">
                    <div className="font-semibold text-slate-800">{row.subjectName}</div>
                    {row.subjectCode && <div className="font-mono text-[10px] text-slate-500">{row.subjectCode}</div>}
                  </td>
                  <td className="p-3">{row.term}</td>
                  <td className="p-3">
                    <div className="font-semibold text-slate-900">{row.unitTitle}</div>
                    {row.chapters && <div className="text-[11px] text-slate-500">{row.chapters}</div>}
                  </td>
                  <td className="p-3 font-bold text-emerald-800">{row.completionPct ?? 0}%</td>
                  <td className="p-3">{row.targetDate || '—'}</td>
                  <td className="p-3">
                    <span className={`inline-flex rounded-full border px-2 py-0.5 text-[10px] font-bold ${
                      row.status === 'Completed'
                        ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
                        : row.status === 'In Progress'
                          ? 'border-amber-200 bg-amber-50 text-amber-800'
                          : 'border-slate-200 bg-slate-100 text-slate-600'
                    }`}>
                      {row.status}
                    </span>
                  </td>
                  <td className="p-3">
                    {row.externalUrl ? (
                      <button
                        type="button"
                        onClick={() => launchExternalApp(row.externalUrl, row.provider || row.unitTitle)}
                        className="inline-flex items-center gap-1 rounded-lg border border-blue-200 bg-blue-50 px-2.5 py-1 text-[11px] font-bold text-blue-800 hover:bg-blue-100"
                      >
                        {row.provider || 'Open Sheet'} <ExternalLink className="h-3 w-3" />
                      </button>
                    ) : <span className="text-slate-400">{row.provider || '—'}</span>}
                  </td>
                  {canEdit && (
                    <td className="p-3">
                      <div className="flex justify-end gap-1">
                        <button type="button" onClick={() => openEditItem(row)} className="rounded-lg p-1.5 text-blue-700 hover:bg-blue-50" title="Edit"><Edit className="h-4 w-4" /></button>
                        <button type="button" onClick={() => setDeleting(row)} className="rounded-lg p-1.5 text-rose-600 hover:bg-rose-50" title="Delete"><Trash2 className="h-4 w-4" /></button>
                      </div>
                    </td>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <Paginator page={safePage} setPage={setPage} total={filteredItems.length} pageSize={PAGE_SIZE} label="units" />
      </Panel>

      {/* Add / Edit Syllabus Modal */}
      <Modal
        open={itemModal.open}
        onClose={() => setItemModal({ open: false, editing: null })}
        title={itemModal.editing ? 'Edit Syllabus Item' : 'Add Syllabus Unit'}
        icon={BookOpen}
        size="lg"
        footer={
          <>
            <button type="button" onClick={() => setItemModal({ open: false, editing: null })} className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-bold text-slate-600">Cancel</button>
            <button type="submit" form="syllabus-item-form" className="rounded-xl bg-emerald-800 px-4 py-2 text-xs font-bold text-white hover:bg-emerald-900">Save Unit</button>
          </>
        }
      >
        <form id="syllabus-item-form" onSubmit={saveItem} className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
          <Field label="Class" required><input value={itemForm.className} onChange={(e) => setItemForm((p) => ({ ...p, className: e.target.value }))} placeholder="e.g. Standard I" className={inputClass} /></Field>
          <Field label="Subject" required><input value={itemForm.subjectName} onChange={(e) => setItemForm((p) => ({ ...p, subjectName: e.target.value }))} placeholder="e.g. Mathematics" className={inputClass} /></Field>
          <Field label="Subject Code"><input value={itemForm.subjectCode} onChange={(e) => setItemForm((p) => ({ ...p, subjectCode: e.target.value }))} placeholder="e.g. MAT101" className={inputClass} /></Field>
          <Field label="Term"><select value={itemForm.term} onChange={(e) => setItemForm((p) => ({ ...p, term: e.target.value }))} className={selectClass}>{TERMS.map((t) => <option key={t}>{t}</option>)}</select></Field>
          <Field label="Unit Title" required className="sm:col-span-2"><input value={itemForm.unitTitle} onChange={(e) => setItemForm((p) => ({ ...p, unitTitle: e.target.value }))} placeholder="e.g. Unit 1: Algebra Basics" className={inputClass} /></Field>
          <Field label="Chapters / Topics" className="sm:col-span-2"><textarea rows={2} value={itemForm.chapters} onChange={(e) => setItemForm((p) => ({ ...p, chapters: e.target.value }))} className={inputClass} /></Field>
          <Field label="Completion (%)"><input type="number" min="0" max="100" value={itemForm.completionPct} onChange={(e) => setItemForm((p) => ({ ...p, completionPct: e.target.value }))} className={inputClass} /></Field>
          <Field label="Target Date"><input type="date" value={itemForm.targetDate} onChange={(e) => setItemForm((p) => ({ ...p, targetDate: e.target.value }))} className={inputClass} /></Field>
          <Field label="Status"><select value={itemForm.status} onChange={(e) => setItemForm((p) => ({ ...p, status: e.target.value }))} className={selectClass}>{STATUSES.map((s) => <option key={s}>{s}</option>)}</select></Field>
          <Field label="Third-Party App"><select value={itemForm.provider} onChange={(e) => setItemForm((p) => ({ ...p, provider: e.target.value }))} className={selectClass}>{PROVIDERS.map((pr) => <option key={pr}>{pr}</option>)}</select></Field>
          <Field label="External Spreadsheet / App URL (optional)" className="sm:col-span-2"><input type="url" value={itemForm.externalUrl} onChange={(e) => setItemForm((p) => ({ ...p, externalUrl: e.target.value }))} placeholder="https://docs.google.com/spreadsheets/..." className={inputClass} /></Field>
        </form>
      </Modal>

      {/* Third-Party App URL Modal */}
      <Modal
        open={linkModal.open}
        onClose={() => setLinkModal({ open: false, editing: null })}
        title={linkModal.editing ? 'Edit Third-Party App Link' : 'Add Third-Party Excel App Link'}
        icon={Globe}
        footer={
          <>
            <button type="button" onClick={() => setLinkModal({ open: false, editing: null })} className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-bold text-slate-600">Cancel</button>
            <button type="submit" form="ext-link-form" className="rounded-xl bg-emerald-800 px-4 py-2 text-xs font-bold text-white hover:bg-emerald-900">Save Link</button>
          </>
        }
      >
        <form id="ext-link-form" onSubmit={saveLink} className="space-y-3 text-xs">
          <Field label="Provider" required>
            <select value={linkForm.provider} onChange={(e) => setLinkForm((p) => ({ ...p, provider: e.target.value }))} className={selectClass}>
              {PROVIDERS.map((pr) => <option key={pr}>{pr}</option>)}
            </select>
          </Field>
          <Field label="Workspace / App Name" required>
            <input value={linkForm.name} onChange={(e) => setLinkForm((p) => ({ ...p, name: e.target.value }))} placeholder="e.g. Academic Year 2026 Syllabus Sheet" className={inputClass} />
          </Field>
          <Field label="External URL (https://...)" required>
            <input type="url" value={linkForm.url} onChange={(e) => setLinkForm((p) => ({ ...p, url: e.target.value }))} placeholder="https://docs.google.com/spreadsheets/..." className={inputClass} />
          </Field>
          <Field label="Description">
            <textarea rows={2} value={linkForm.description} onChange={(e) => setLinkForm((p) => ({ ...p, description: e.target.value }))} className={inputClass} />
          </Field>
        </form>
      </Modal>

      {/* Import Preview Modal */}
      <Modal
        open={!!importPreview}
        onClose={() => setImportPreview(null)}
        title="Confirm Excel / CSV Syllabus Import"
        subtitle={importPreview?.fileName}
        icon={Upload}
        size="lg"
        footer={
          <>
            <button type="button" onClick={() => setImportPreview(null)} className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-bold text-slate-600">Cancel</button>
            <button type="button" onClick={confirmImport} disabled={importing} className="rounded-xl bg-emerald-800 px-4 py-2 text-xs font-bold text-white hover:bg-emerald-900 disabled:opacity-50">{importing ? 'Importing...' : `Import ${importPreview?.rows?.length || 0} Row(s)`}</button>
          </>
        }
      >
        {importPreview && (
          <div className="max-h-72 overflow-auto text-xs border border-slate-200 rounded-xl">
            <table className="w-full text-left">
              <thead className="bg-slate-50"><tr><th className="p-2">Class</th><th className="p-2">Subject</th><th className="p-2">Unit</th><th className="p-2">Progress</th><th className="p-2">External Link</th></tr></thead>
              <tbody className="divide-y divide-slate-100">
                {importPreview.rows.map((r, i) => (
                  <tr key={i}>
                    <td className="p-2">{r.className}</td>
                    <td className="p-2">{r.subjectName}</td>
                    <td className="p-2 font-semibold">{r.unitTitle}</td>
                    <td className="p-2">{r.completionPct}%</td>
                    <td className="p-2 truncate max-w-[160px]">{r.externalUrl || '—'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Modal>

      <ConfirmDialog
        open={!!deleting}
        onClose={() => setDeleting(null)}
        onConfirm={() => {
          deleteSyllabusItem(deleting.id)
          notify('Syllabus unit deleted.')
          setDeleting(null)
        }}
        title="Delete Syllabus Unit?"
        message={deleting ? `Delete "${deleting.unitTitle}"?` : ''}
        confirmLabel="Delete"
      />
    </div>
  )
}
