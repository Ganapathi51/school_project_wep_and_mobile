import { useEffect, useMemo, useRef, useState } from 'react'
import { Link, useOutletContext, useSearchParams } from 'react-router-dom'
import {
  ArrowRightLeft,
  ArrowUpDown,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Download,
  Edit2,
  Eye,
  GraduationCap,
  LayoutGrid,
  LayoutList,
  Plus,
  Power,
  Printer,
  RotateCcw,
  Search,
  Sparkles,
  Trash2,
  Upload,
  UserCheck,
  UserX,
  X,
} from 'lucide-react'
import { adminBranches } from '../../data/adminData'
import { directoryStatuses } from '../../data/studentDirectoryData'
import { invalidateAcademicStore } from './academic/academicStore'
import { isValidMobile10Digits, parseJsonResponse, sanitizeMobile10Digits } from '../../lib/utils'
import { StudentDetailsModal } from '../../components/StudentDetailsModal'

const PAGE_SIZE = 10

function csvEscapeCell(value) {
  const str = String(value ?? '')
  if (/[",\n\r]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`
  }
  return str
}

function parseCsvText(text) {
  const rows = []
  let row = []
  let cell = ''
  let inQuotes = false
  const clean = String(text || '').replace(/^\uFEFF/, '')
  for (let i = 0; i < clean.length; i++) {
    const ch = clean[i]
    const next = clean[i + 1]
    if (inQuotes) {
      if (ch === '"' && next === '"') {
        cell += '"'
        i++
      } else if (ch === '"') {
        inQuotes = false
      } else {
        cell += ch
      }
    } else if (ch === '"') {
      inQuotes = true
    } else if (ch === ',') {
      row.push(cell.trim())
      cell = ''
    } else if (ch === '\n' || ch === '\r') {
      if (ch === '\r' && next === '\n') i++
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

function openPrintableStudentIdCard(student, branchName) {
  const win = window.open('', '_blank', 'width=520,height=680')
  if (!win) return
  const esc = (s) =>
    String(s ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
  const photoHtml = student.studentPhoto
    ? `<img src="${esc(student.studentPhoto)}" style="width:92px;height:92px;border-radius:16px;object-fit:cover;border:2px solid #065f46;" />`
    : `<div style="width:92px;height:92px;border-radius:16px;background:#064e3b;color:#facc15;display:flex;align-items:center;justify-content:center;font-size:34px;font-weight:800;">${esc(String(student.name || 'S').charAt(0).toUpperCase())}</div>`
  win.document.write(`<!doctype html><html><head><title>ID Card - ${esc(student.name)}</title>
  <style>
    body{font-family:system-ui,-apple-system,sans-serif;background:#f8fafc;display:flex;justify-content:center;align-items:center;min-height:100vh;margin:0;padding:24px;}
    .card{width:350px;background:#fff;border:2px solid #064e3b;border-radius:20px;overflow:hidden;box-shadow:0 12px 30px rgba(0,0,0,.12);}
    .hdr{background:linear-gradient(135deg,#064e3b,#065f46);color:#fff;padding:16px 20px;text-align:center;}
    .hdr h2{margin:0;font-size:15px;letter-spacing:.04em;}
    .hdr p{margin:4px 0 0;font-size:11px;color:#fde68a;}
    .body{padding:20px;display:flex;flex-direction:column;align-items:center;gap:12px;}
    .name{font-size:18px;font-weight:800;color:#0f172a;margin:4px 0 0;text-align:center;}
    .adm{font-family:monospace;font-size:12px;font-weight:700;color:#065f46;background:#ecfdf5;padding:4px 10px;border-radius:999px;border:1px solid #a7f3d0;}
    .grid{width:100%;display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-top:6px;font-size:11.5px;}
    .cell{background:#f8fafc;border:1px solid #e2e8f0;border-radius:10px;padding:7px 9px;}
    .lbl{display:block;font-size:9.5px;text-transform:uppercase;color:#64748b;font-weight:700;}
    .val{font-weight:700;color:#0f172a;}
    .ftr{background:#f1f5f9;padding:10px 16px;text-align:center;font-size:10.5px;color:#475569;border-top:1px solid #e2e8f0;}
    @media print{body{background:#fff;padding:0;}.card{box-shadow:none;}}
  </style></head><body>
  <div class="card">
    <div class="hdr"><h2>JH SCHOOL OF EXCELLENCE</h2><p>${esc(branchName || student.branchCode || 'Official Student Identity Card')} • ${esc(student.academicYear || '2026-2027')}</p></div>
    <div class="body">
      ${photoHtml}
      <div class="name">${esc(student.name)}</div>
      <div class="adm">ID: ${esc(student.admissionNo || student.id)}</div>
      <div class="grid">
        <div class="cell"><span class="lbl">Class &amp; Sec</span><span class="val">${esc(student.class)} (${esc(student.section)})</span></div>
        <div class="cell"><span class="lbl">Roll No</span><span class="val">${esc(student.rollNo || '—')}</span></div>
        <div class="cell"><span class="lbl">Parent</span><span class="val">${esc(student.parentName || '—')}</span></div>
        <div class="cell"><span class="lbl">Phone</span><span class="val">${esc(student.contact || '—')}</span></div>
        <div class="cell"><span class="lbl">Blood Group</span><span class="val">${esc(student.bloodGroup || '—')}</span></div>
        <div class="cell"><span class="lbl">Status</span><span class="val">${esc(student.status || 'Active')}</span></div>
      </div>
    </div>
    <div class="ftr">Authorized Campus Identity Card • Valid for Academic Session ${esc(student.academicYear || '2026-2027')}</div>
  </div>
  <script>window.onload=function(){setTimeout(function(){window.print()},250)}</script>
  </body></html>`)
  win.document.close()
}

const statusStyles = {
  Active: 'bg-success-bg text-success-dark border-success/30',
  Inactive: 'bg-slate-100 text-slate-400 border-slate-200',
  Deactivated: 'bg-error-bg text-error border-error/30',
}

function StudentAcademicFields({
  branchObj,
  availableClasses,
  availableSections,
  formData,
  academicLoading,
  editingStudent,
  selectedSectionInfo,
  isTargetSectionFull,
  onClassChange,
  onSectionChange,
  onGenderChange,
}) {
  const isLegacyClass = Boolean(editingStudent && formData.classId === '__legacy__')
  const isLegacySection = Boolean(editingStudent && formData.sectionId === '__legacy__')

  return (
    <div className="rounded-xl border border-slate-200 bg-slate-50/80 p-3 space-y-2.5">
      <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-600">
        <span>
          Selected Branch:{' '}
          <strong className="text-slate-900">
            {branchObj
              ? `${branchObj.name}${branchObj.code ? ` (${branchObj.code})` : ''}`
              : formData.branchCode || 'None selected'}
          </strong>
        </span>
        <span>
          Classes: <strong className="text-slate-900">{availableClasses.length}</strong> &bull; Sections:{' '}
          <strong className="text-slate-900">{availableSections.length}</strong>
        </span>
      </div>

      <div className="grid grid-cols-3 gap-3">
        <div>
          <label className="block text-slate-700 font-semibold mb-1">Class *</label>
          <select
            required
            disabled={!formData.branchId || academicLoading}
            value={formData.classId}
            onChange={(e) => onClassChange(e.target.value)}
            className="w-full rounded-xl border border-slate-200 bg-white p-2.5 text-slate-900 focus:border-emerald-600 focus:outline-none disabled:bg-slate-100 disabled:text-slate-400"
          >
            <option value="">
              {!formData.branchId
                ? 'Select branch first'
                : availableClasses.length === 0
                  ? 'No classes found'
                  : 'Select class'}
            </option>
            {isLegacyClass && (
              <option value="__legacy__">{editingStudent.class} (Current Record)</option>
            )}
            {availableClasses.map((cls) => (
              <option key={cls.id} value={String(cls.id)}>{cls.name}</option>
            ))}
          </select>
        </div>
        <div>
          <label className="block text-slate-700 font-semibold mb-1">Section *</label>
          <select
            required
            disabled={!formData.classId || (!isLegacyClass && availableSections.length === 0)}
            value={formData.sectionId}
            onChange={(e) => onSectionChange(e.target.value)}
            className="w-full rounded-xl border border-slate-200 bg-white p-2.5 text-slate-900 focus:border-emerald-600 focus:outline-none disabled:bg-slate-100 disabled:text-slate-400"
          >
            <option value="">
              {!formData.classId
                ? 'Select class first'
                : !isLegacyClass && availableSections.length === 0
                  ? 'No sections available'
                  : 'Select section'}
            </option>
            {isLegacySection && (
              <option value="__legacy__">{editingStudent.section} (Current Record)</option>
            )}
            {availableSections.map((sec) => (
              <option key={sec.id} value={String(sec.id)}>
                {sec.name} ({sec.filled}/{sec.capacity} filled)
              </option>
            ))}
          </select>
        </div>
        <div>
          <label className="block text-slate-700 font-semibold mb-1">Gender</label>
          <select
            value={formData.gender}
            onChange={(e) => onGenderChange(e.target.value)}
            className="w-full rounded-xl border border-slate-200 bg-white p-2.5 text-slate-900 focus:outline-none"
          >
            <option value="Male">Male</option>
            <option value="Female">Female</option>
          </select>
        </div>
      </div>

      {formData.branchId && !academicLoading && availableClasses.length === 0 && !isLegacyClass && (
        <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] font-medium text-amber-800 bg-amber-50 border border-amber-200 rounded-lg px-2.5 py-2">
          <span>No active classes found for this branch in Academic Management yet.</span>
          <Link to="/admin/academic" className="font-bold text-emerald-800 underline hover:text-emerald-950">
            Open Academic Setup &rarr;
          </Link>
        </div>
      )}
      {formData.classId && !isLegacyClass && !academicLoading && availableSections.length === 0 && (
        <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] font-medium text-amber-800 bg-amber-50 border border-amber-200 rounded-lg px-2.5 py-2">
          <span>No active sections exist for the selected class.</span>
          <Link to="/admin/academic" className="font-bold text-emerald-800 underline hover:text-emerald-950">
            Add Sections &rarr;
          </Link>
        </div>
      )}

      {selectedSectionInfo && (
        <div className={`rounded-lg border px-3 py-2 text-[11px] ${isTargetSectionFull ? 'border-rose-200 bg-rose-50 text-rose-800' : 'border-emerald-200 bg-emerald-50/70 text-emerald-900'}`}>
          <div className="grid grid-cols-4 gap-2 text-center">
            <div>
              <span className="block text-[9.5px] uppercase opacity-75">Section</span>
              <strong className="font-bold">{selectedSectionInfo.name}</strong>
            </div>
            <div>
              <span className="block text-[9.5px] uppercase opacity-75">Capacity</span>
              <strong className="font-bold">{selectedSectionInfo.capacity}</strong>
            </div>
            <div>
              <span className="block text-[9.5px] uppercase opacity-75">Filled</span>
              <strong className="font-bold">{selectedSectionInfo.filled}</strong>
            </div>
            <div>
              <span className="block text-[9.5px] uppercase opacity-75">Available</span>
              <strong className="font-bold">{selectedSectionInfo.available}</strong>
            </div>
          </div>
          {isTargetSectionFull && (
            <p className="mt-1.5 font-semibold text-rose-700 text-center">
              This section has reached its maximum capacity.
            </p>
          )}
        </div>
      )}
    </div>
  )
}

function StudentExtendedFields({ formData, setFormData, open, onToggle }) {
  return (
    <div className="rounded-xl border border-slate-200 bg-slate-50/60 overflow-hidden">
      <button
        type="button"
        onClick={onToggle}
        className="w-full flex items-center justify-between px-3 py-2 text-[11px] font-bold text-slate-700 hover:bg-slate-100/80 cursor-pointer"
      >
        <span className="inline-flex items-center gap-1.5">
          <Sparkles className="h-3.5 w-3.5 text-emerald-700" />
          Additional Profile Details (DOB, Blood Group, Email, Address)
        </span>
        <span className="text-[10px] font-semibold text-emerald-700">{open ? 'Hide' : 'Show'}</span>
      </button>
      {open && (
        <div className="p-3 pt-1 space-y-2.5 border-t border-slate-200/70">
          <div className="grid grid-cols-3 gap-2.5">
            <div>
              <label className="block text-slate-700 font-semibold mb-1">Date of Birth</label>
              <input
                type="date"
                value={formData.dob || ''}
                onChange={(e) => setFormData({ ...formData, dob: e.target.value })}
                className="w-full rounded-xl border border-slate-200 bg-white p-2 text-slate-900 focus:border-emerald-600 focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-slate-700 font-semibold mb-1">Blood Group</label>
              <select
                value={formData.bloodGroup || ''}
                onChange={(e) => setFormData({ ...formData, bloodGroup: e.target.value })}
                className="w-full rounded-xl border border-slate-200 bg-white p-2 text-slate-900 focus:border-emerald-600 focus:outline-none"
              >
                <option value="">Select</option>
                {['A+', 'A-', 'B+', 'B-', 'O+', 'O-', 'AB+', 'AB-'].map((bg) => (
                  <option key={bg} value={bg}>{bg}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-slate-700 font-semibold mb-1">Email</label>
              <input
                type="email"
                placeholder="student@email.com"
                value={formData.email || ''}
                onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                className="w-full rounded-xl border border-slate-200 bg-white p-2 text-slate-900 focus:border-emerald-600 focus:outline-none"
              />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-2.5">
            <div>
              <label className="block text-slate-700 font-semibold mb-1">Mother Name</label>
              <input
                type="text"
                placeholder="e.g. Ayesha Begum"
                value={formData.motherName || ''}
                onChange={(e) => setFormData({ ...formData, motherName: e.target.value })}
                className="w-full rounded-xl border border-slate-200 bg-white p-2 text-slate-900 focus:border-emerald-600 focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-slate-700 font-semibold mb-1">Previous School</label>
              <input
                type="text"
                placeholder="Optional"
                value={formData.previousSchool || ''}
                onChange={(e) => setFormData({ ...formData, previousSchool: e.target.value })}
                className="w-full rounded-xl border border-slate-200 bg-white p-2 text-slate-900 focus:border-emerald-600 focus:outline-none"
              />
            </div>
          </div>
          <div>
            <label className="block text-slate-700 font-semibold mb-1">Residential Address</label>
            <input
              type="text"
              placeholder="Door No, Street, Town, District"
              value={formData.presentAddress || ''}
              onChange={(e) => setFormData({ ...formData, presentAddress: e.target.value })}
              className="w-full rounded-xl border border-slate-200 bg-white p-2 text-slate-900 focus:border-emerald-600 focus:outline-none"
            />
          </div>
        </div>
      )}
    </div>
  )
}

export function AdminStudents() {
  const [searchParams, setSearchParams] = useSearchParams()
  const outletCtx = useOutletContext() || {}
  const selectedBranch = outletCtx.selectedBranch || 'all'
  const setSelectedBranch = outletCtx.setSelectedBranch || (() => { })
  const branchesList = Array.isArray(outletCtx.branchesList) && outletCtx.branchesList.length
    ? outletCtx.branchesList
    : adminBranches
  const currentBranch =
    outletCtx.currentBranch ||
    branchesList.find((b) => String(b.id) === String(selectedBranch)) ||
    branchesList[0]

  const [students, setStudents] = useState([])
  const [studentsLoadError, setStudentsLoadError] = useState('')
  const [academicClasses, setAcademicClasses] = useState([])
  const [academicSections, setAcademicSections] = useState([])
  const [academicLoading, setAcademicLoading] = useState(false)

  const refreshAcademicOptions = async (branch = selectedBranch) => {
    setAcademicLoading(true)
    try {
      const response = await fetch(
        `/api/students/academic-options?branch=${encodeURIComponent(branch)}`,
        { credentials: 'same-origin' },
      )
      const data = await parseJsonResponse(response, 'Could not load academic classes and sections.')
      if (!response.ok) throw new Error(data.message || 'Could not load academic classes and sections.')
      setAcademicClasses(Array.isArray(data.classes) ? data.classes : [])
      setAcademicSections(Array.isArray(data.sections) ? data.sections : [])
    } catch (error) {
      setStudentsLoadError(error.message)
    } finally {
      setAcademicLoading(false)
    }
  }

  // Directory filters & view modes
  const [searchTerm, setSearchTerm] = useState('')
  const [branchFilter, setBranchFilter] = useState(selectedBranch)
  const [classFilter, setClassFilter] = useState('All')
  const [sectionFilter, setSectionFilter] = useState('All')
  const [statusFilter, setStatusFilter] = useState('All')
  const [genderFilter, setGenderFilter] = useState('All')
  const [feeFilter, setFeeFilter] = useState('All')
  const [sortBy, setSortBy] = useState('newest')
  const [viewMode, setViewMode] = useState('table')
  const [page, setPage] = useState(1)
  const [selectedIds, setSelectedIds] = useState([])
  const [bannerToast, setBannerToast] = useState(null)

  // Modals state
  const [showAddModal, setShowAddModal] = useState(false)
  const [showExtendedFields, setShowExtendedFields] = useState(false)
  const [editingStudent, setEditingStudent] = useState(null)
  const [deletingStudent, setDeletingStudent] = useState(null)
  const [activeModalStudent, setActiveModalStudent] = useState(null)
  const [showPromoteModal, setShowPromoteModal] = useState(false)
  const [promoteForm, setPromoteForm] = useState({
    targetBranchId: '',
    targetClassId: '',
    targetClass: '',
    targetSectionId: '',
    targetSection: '',
    academicYear: '2026-2027',
  })
  const [bulkProcessing, setBulkProcessing] = useState(false)
  const [showImportModal, setShowImportModal] = useState(false)
  const [importBranchId, setImportBranchId] = useState('')
  const [importRows, setImportRows] = useState([])
  const [importSummary, setImportSummary] = useState(null)
  const selectAllRef = useRef(null)

  const realBranches = useMemo(
    () => branchesList.filter((b) => String(b.id) !== 'all'),
    [branchesList],
  )
  const defaultRealBranchId = realBranches[0] ? String(realBranches[0].id) : ''

  useEffect(() => {
    if (!bannerToast) return undefined
    const t = setTimeout(() => setBannerToast(null), 5000)
    return () => clearTimeout(t)
  }, [bannerToast])

  // Student profiles and their photos are stored in the MySQL students table.
  useEffect(() => {
    let active = true
    fetch(`/api/students?branch=${encodeURIComponent(selectedBranch)}`, { credentials: 'same-origin' })
      .then(async (response) => {
        const data = await parseJsonResponse(response, 'Could not load student records from the server.')
        if (!response.ok) throw new Error(data.message || 'Could not load student records.')
        return data
      })
      .then(({ students: records = [] }) => {
        if (!active) return
        const profiles = records.map((record) => ({
          ...record,
          admissionNo: record.admissionNo || record.registerNo || record.id,
          rollNo: record.rollNo || record.roll || '—',
          name: record.name || 'Unnamed student',
          gender: record.gender || '—',
          class: record.class || record.classApplied || '—',
          section: record.section || '—',
          parentName: record.parentName || record.guardianName || '—',
          contact: record.phone || record.contact || '—',
          feeStatus: record.feeStatus || '—',
          attendance: record.attendance || '—',
          status: record.status === 'Approved' ? 'Active' : (record.status || 'Active'),
          accountStatus: record.accountStatus || 'Active',
          branchCode: record.branchCode || record.branchName || '—',
          avatarColor: record.avatarColor || 'bg-emerald-100 text-emerald-800',
        }))
        setStudents(profiles.filter((item) => !item.trashed))
        setStudentsLoadError('')
      })
      .catch((error) => { if (active) setStudentsLoadError(error.message) })
    refreshAcademicOptions(selectedBranch)
    return () => { active = false }
  }, [selectedBranch])

  const closeAddModal = () => {
    setShowAddModal(false)
    if (searchParams.get('action')) {
      const newParams = new URLSearchParams(searchParams)
      newParams.delete('action')
      setSearchParams(newParams)
    }
  }

  useEffect(() => {
    if (searchParams.get('action') === 'add') {
      const nextBranchId = selectedBranch === 'all' ? '' : String(selectedBranch)
      setFormData((current) => ({
        ...current,
        branchId: nextBranchId,
        classId: '',
        class: '',
        sectionId: '',
        section: '',
      }))
      refreshAcademicOptions(selectedBranch)
      setShowAddModal(true)
    }
  }, [searchParams, selectedBranch])

  useEffect(() => {
    setBranchFilter(selectedBranch)
    setPage(1)
  }, [selectedBranch])

  useEffect(() => {
    setPage(1)
  }, [searchTerm, branchFilter, classFilter, sectionFilter, statusFilter, genderFilter, feeFilter, sortBy])

  const classOptions = useMemo(() => {
    const branchScopedAcademic = academicClasses
      .filter((c) => branchFilter === 'all' || String(c.branchId) === String(branchFilter))
      .map((c) => String(c.name || '').trim())
      .filter(Boolean)
    const studentCls = students
      .filter((s) => branchFilter === 'all' || String(s.branchId) === String(branchFilter))
      .map((s) => String(s.class || '').trim())
      .filter((v) => v && v !== '—')
    return [...new Set([...branchScopedAcademic, ...studentCls])]
  }, [academicClasses, students, branchFilter])

  const sectionOptions = useMemo(() => {
    const branchScopedSections = academicSections
      .filter((sec) => branchFilter === 'all' || String(sec.branchId) === String(branchFilter))
      .map((sec) => String(sec.name || '').trim())
      .filter(Boolean)
    const studentSec = students
      .filter((s) => branchFilter === 'all' || String(s.branchId) === String(branchFilter))
      .map((s) => String(s.section || '').trim())
      .filter((v) => v && v !== '—')
    return [...new Set([...branchScopedSections, ...studentSec])]
  }, [academicSections, students, branchFilter])

  const [formData, setFormData] = useState({
    id: '',
    branchId: '',
    admissionNo: '',
    rollNo: '',
    name: '',
    gender: 'Male',
    classId: '',
    class: '',
    sectionId: '',
    section: '',
    parentName: '',
    motherName: '',
    contact: '',
    email: '',
    dob: '',
    bloodGroup: '',
    presentAddress: '',
    previousSchool: '',
    academicYear: '2026-2027',
    feeStatus: 'Pending',
    attendance: '100%',
    status: 'Active',
    accountStatus: 'Active',
    studentPhoto: '',
  })

  const formBranchObj = useMemo(
    () => branchesList.find((b) => String(b.id) === String(formData.branchId) && String(b.id) !== 'all') || null,
    [branchesList, formData.branchId],
  )

  const availableFormClasses = useMemo(() => {
    if (!formData.branchId || formData.branchId === 'all') return []
    return academicClasses.filter(
      (c) => String(c.branchId) === String(formData.branchId) && c.status !== 'Inactive',
    )
  }, [academicClasses, formData.branchId])

  const availableFormSections = useMemo(() => {
    if (!formData.branchId || !formData.classId || formData.classId === '__legacy__') return []
    return academicSections.filter(
      (s) =>
        String(s.branchId) === String(formData.branchId) &&
        String(s.classId) === String(formData.classId) &&
        s.status !== 'Inactive',
    )
  }, [academicSections, formData.branchId, formData.classId])

  const selectedSectionInfo = useMemo(() => {
    if (!formData.sectionId || formData.sectionId === '__legacy__') return null
    return (
      availableFormSections.find((s) => String(s.id) === String(formData.sectionId)) || null
    )
  }, [availableFormSections, formData.sectionId])

  const editingLegacyUnchanged = useMemo(() => {
    if (!editingStudent) return false
    return (
      formData.classId === '__legacy__' &&
      formData.sectionId === '__legacy__' &&
      String(formData.branchId) === String(editingStudent.branchId) &&
      String(formData.class || '').trim() === String(editingStudent.class || '').trim() &&
      String(formData.section || '').trim() === String(editingStudent.section || '').trim()
    )
  }, [editingStudent, formData])

  const isTargetSectionFull = useMemo(() => {
    if (editingLegacyUnchanged || !selectedSectionInfo) return false
    const nextStatus = String(formData.status || 'Active')
    const nextAccountStatus = String(formData.accountStatus || 'Active')
    const willOccupy =
      nextStatus !== 'Deactivated' &&
      nextStatus !== 'Inactive' &&
      nextAccountStatus !== 'Deactivated'
    if (!willOccupy) return false

    if (editingStudent) {
      const prevStatus = String(editingStudent.status || 'Active')
      const prevAccount = String(editingStudent.accountStatus || 'Active')
      const prevOccupied =
        !editingStudent.trashed &&
        prevStatus !== 'Deactivated' &&
        prevStatus !== 'Inactive' &&
        prevAccount !== 'Deactivated'
      const matchedPrevClass = academicClasses.find(
        (c) =>
          String(c.branchId) === String(editingStudent.branchId) &&
          (String(c.id) === String(editingStudent.classId || '') ||
            String(c.name || '').trim().toLowerCase() === String(editingStudent.class || '').trim().toLowerCase()),
      )
      const prevSectionId = editingStudent.sectionId
        ? String(editingStudent.sectionId)
        : String(
            academicSections.find(
              (s) =>
                matchedPrevClass &&
                String(s.branchId) === String(editingStudent.branchId) &&
                String(s.classId) === String(matchedPrevClass.id) &&
                String(s.name || '').trim().toLowerCase() === String(editingStudent.section || '').trim().toLowerCase(),
            )?.id || '',
          )
      if (prevOccupied && prevSectionId && prevSectionId === String(selectedSectionInfo.id)) {
        return false
      }
    }

    return selectedSectionInfo.available <= 0
  }, [
    editingLegacyUnchanged,
    selectedSectionInfo,
    formData.status,
    formData.accountStatus,
    editingStudent,
    academicClasses,
    academicSections,
  ])

  const handlePhotoFileChange = (event) => {
    const file = event.target.files?.[0]
    if (!file) return
    if (file.size > 10 * 1024 * 1024) {
      setStudentsLoadError('Student photo must be 10 MB or smaller.')
      event.target.value = ''
      return
    }
    setStudentsLoadError('')
    const reader = new FileReader()
    reader.onload = () => {
      const dataUrl = String(reader.result || '')
      const img = new Image()
      img.onload = () => {
        const maxSize = 640
        const scale = Math.min(1, maxSize / Math.max(img.width || maxSize, img.height || maxSize))
        const width = Math.max(1, Math.round((img.width || maxSize) * scale))
        const height = Math.max(1, Math.round((img.height || maxSize) * scale))
        const canvas = document.createElement('canvas')
        canvas.width = width
        canvas.height = height
        const ctx = canvas.getContext('2d')
        if (!ctx) {
          setFormData((current) => ({ ...current, studentPhoto: dataUrl }))
          return
        }
        ctx.drawImage(img, 0, 0, width, height)
        const compressed = canvas.toDataURL('image/jpeg', 0.85)
        setFormData((current) => ({ ...current, studentPhoto: compressed }))
      }
      img.onerror = () => {
        setFormData((current) => ({ ...current, studentPhoto: dataUrl }))
      }
      img.src = dataUrl
    }
    reader.readAsDataURL(file)
  }

  const resetForm = () => {
    setShowExtendedFields(false)
    setFormData({
      id: '',
      branchId: '',
      admissionNo: '',
      rollNo: '',
      name: '',
      gender: 'Male',
      classId: '',
      class: '',
      sectionId: '',
      section: '',
      parentName: '',
      motherName: '',
      contact: '',
      email: '',
      dob: '',
      bloodGroup: '',
      presentAddress: '',
      previousSchool: '',
      academicYear: '2026-2027',
      feeStatus: 'Pending',
      attendance: '100%',
      status: 'Active',
      accountStatus: 'Active',
      studentPhoto: '',
    })
  }

  const handleFormBranchChange = (nextBranchId) => {
    setStudentsLoadError('')
    setFormData((current) => ({
      ...current,
      branchId: nextBranchId,
      classId: '',
      class: '',
      sectionId: '',
      section: '',
    }))
  }

  const handleFormClassChange = (nextClassId) => {
    setStudentsLoadError('')
    if (nextClassId === '__legacy__' && editingStudent) {
      setFormData((current) => ({
        ...current,
        classId: '__legacy__',
        class: editingStudent.class,
        sectionId: '__legacy__',
        section: editingStudent.section,
      }))
      return
    }
    const chosenClass = availableFormClasses.find((c) => String(c.id) === String(nextClassId))
    setFormData((current) => ({
      ...current,
      classId: chosenClass ? String(chosenClass.id) : '',
      class: chosenClass ? chosenClass.name : '',
      sectionId: '',
      section: '',
    }))
  }

  const handleFormSectionChange = (nextSectionId) => {
    setStudentsLoadError('')
    if (nextSectionId === '__legacy__' && editingStudent) {
      setFormData((current) => ({
        ...current,
        sectionId: '__legacy__',
        section: editingStudent.section,
      }))
      return
    }
    const chosenSection = availableFormSections.find((s) => String(s.id) === String(nextSectionId))
    setFormData((current) => ({
      ...current,
      sectionId: chosenSection ? String(chosenSection.id) : '',
      section: chosenSection ? chosenSection.name : '',
    }))
  }

  const handleAddStudent = async (e) => {
    e.preventDefault()
    if (!isValidMobile10Digits(formData.contact)) {
      setStudentsLoadError('Contact Phone must be a valid 10-digit mobile number.')
      return
    }
    const newId = `JH-${Date.now()}-${crypto.randomUUID().slice(0, 8)}`
    const branchId = String(formData.branchId || '')
    const branch = branchesList.find((item) => String(item.id) === branchId && branchId !== 'all')
    if (!branch) {
      setStudentsLoadError('Create or select a school branch before adding a student.')
      return
    }
    if (!formData.classId || !formData.sectionId || formData.classId === '__legacy__' || formData.sectionId === '__legacy__') {
      setStudentsLoadError('Please select a valid class and section created in Academic Management.')
      return
    }
    if (isTargetSectionFull) {
      setStudentsLoadError('This section has reached its maximum capacity.')
      return
    }
    const cleanName = formData.name.trim().toLowerCase()
    const cleanAdm = (formData.admissionNo || formData.rollNo).trim()
    const cleanRoll = (formData.rollNo || cleanAdm).trim()
    if (!cleanAdm) {
      setStudentsLoadError('Admission Number is required.')
      return
    }
    const cleanContact = String(formData.contact || '').trim()
    const duplicate = students.find((s) => {
      if (String(s.branchId || '') !== branchId) return false
      if (String(s.admissionNo || '').trim().toLowerCase() === cleanAdm.toLowerCase()) return true
      const sameName = String(s.name || '').trim().toLowerCase() === cleanName
      const sameContact = cleanContact && String(s.contact || '').trim() === cleanContact
      const sameClassRoll =
        String(s.class || '').trim().toLowerCase() === String(formData.class || '').trim().toLowerCase() &&
        String(s.section || '').trim().toLowerCase() === String(formData.section || '').trim().toLowerCase() &&
        cleanRoll &&
        String(s.rollNo || '').trim().toLowerCase() === cleanRoll.toLowerCase()
      return sameName && (sameContact || sameClassRoll)
    })
    if (duplicate) {
      setStudentsLoadError(`Student "${duplicate.name}" (${duplicate.admissionNo}) already exists in ${branch.name}.`)
      return
    }
    const newStudent = {
      ...formData,
      id: newId,
      admissionNo: cleanAdm,
      rollNo: cleanRoll,
      status: formData.status || 'Active',
      accountStatus: formData.accountStatus || (formData.status === 'Deactivated' ? 'Deactivated' : 'Active'),
      branchId,
      branchCode: branch?.code || branch?.shortName || branchId,
      avatarColor:
        formData.gender === 'Male'
          ? 'bg-emerald-100 text-emerald-800'
          : 'bg-rose-100 text-rose-800',
    }
    try {
      const response = await fetch('/api/students', {
        method: 'POST',
        credentials: 'same-origin',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(newStudent),
      })
      const result = await parseJsonResponse(response, 'Could not save student.')
      if (!response.ok) throw new Error(result.message || 'Could not save student.')
      setStudents((current) => [result.student, ...current])
      invalidateAcademicStore()
      await refreshAcademicOptions(selectedBranch)
      setStudentsLoadError('')
      setBannerToast({ type: 'success', message: `${result.student.name} enrolled successfully.` })
      closeAddModal()
      resetForm()
    } catch (error) {
      setStudentsLoadError(error.message)
      refreshAcademicOptions(selectedBranch)
    }
  }

  const handleEditStudent = async (e) => {
    e.preventDefault()
    if (!editingStudent) return
    if (!isValidMobile10Digits(formData.contact)) {
      setStudentsLoadError('Contact Phone must be a valid 10-digit mobile number.')
      return
    }
    if (!editingLegacyUnchanged && (!formData.classId || !formData.sectionId || formData.classId === '__legacy__' || formData.sectionId === '__legacy__')) {
      setStudentsLoadError('Please select a valid class and section created in Academic Management.')
      return
    }
    if (isTargetSectionFull) {
      setStudentsLoadError('This section has reached its maximum capacity.')
      return
    }
    const targetBranchId = String(formData.branchId || editingStudent.branchId || defaultRealBranchId)
    const targetBranchObj = branchesList.find((b) => String(b.id) === targetBranchId && String(b.id) !== 'all')
    const updatedRecord = {
      ...editingStudent,
      ...formData,
      classId: editingLegacyUnchanged ? '' : formData.classId,
      sectionId: editingLegacyUnchanged ? '' : formData.sectionId,
      class: editingLegacyUnchanged ? editingStudent.class : formData.class,
      section: editingLegacyUnchanged ? editingStudent.section : formData.section,
      admissionNo: (formData.admissionNo || editingStudent.admissionNo || formData.rollNo || editingStudent.id).trim(),
      rollNo: (formData.rollNo || editingStudent.rollNo || formData.admissionNo || '').trim(),
      branchId: targetBranchId,
      branchCode: targetBranchObj?.code || formData.branchCode || editingStudent.branchCode || targetBranchId,
    }
    try {
      const response = await fetch(`/api/students/${encodeURIComponent(editingStudent.id)}`, {
        method: 'PUT',
        credentials: 'same-origin',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(updatedRecord),
      })
      const result = await parseJsonResponse(response, 'Could not update student.')
      if (!response.ok) throw new Error(result.message || 'Could not update student.')
      setStudents((prev) => prev.map((s) => (s.id === editingStudent.id ? result.student : s)))
      invalidateAcademicStore()
      await refreshAcademicOptions(selectedBranch)
      setStudentsLoadError('')
      setBannerToast({ type: 'success', message: `${result.student.name} updated.` })
      setEditingStudent(null)
    } catch (error) {
      setStudentsLoadError(error.message)
      refreshAcademicOptions(selectedBranch)
    }
  }

  const startEdit = (student) => {
    setStudentsLoadError('')
    setShowExtendedFields(false)
    refreshAcademicOptions(selectedBranch)
    setEditingStudent(student)
    const branchId = String(student.branchId || defaultRealBranchId)
    const matchedClass = academicClasses.find(
      (c) =>
        String(c.branchId) === branchId &&
        c.status !== 'Inactive' &&
        (String(c.id) === String(student.classId || '') ||
          String(c.name || '').trim().toLowerCase() === String(student.class || '').trim().toLowerCase()),
    )
    const matchedSection = matchedClass
      ? academicSections.find(
          (s) =>
            String(s.branchId) === branchId &&
            String(s.classId) === String(matchedClass.id) &&
            s.status !== 'Inactive' &&
            (String(s.id) === String(student.sectionId || '') ||
              String(s.name || '').trim().toLowerCase() === String(student.section || '').trim().toLowerCase()),
        )
      : null
    const isLegacyUnmapped = !matchedClass && Boolean(String(student.class || '').trim() && student.class !== '—')
    setFormData({
      id: student.id,
      admissionNo: student.admissionNo || student.id,
      rollNo: student.rollNo && student.rollNo !== '—' ? student.rollNo : (student.admissionNo || ''),
      name: student.name,
      gender: student.gender,
      classId: matchedClass ? String(matchedClass.id) : (isLegacyUnmapped ? '__legacy__' : ''),
      class: matchedClass ? matchedClass.name : (student.class || ''),
      sectionId: matchedSection ? String(matchedSection.id) : (isLegacyUnmapped ? '__legacy__' : ''),
      section: matchedSection ? matchedSection.name : (isLegacyUnmapped ? student.section : ''),
      parentName: student.parentName,
      motherName: student.motherName || '',
      contact: sanitizeMobile10Digits(student.contact),
      email: student.email || '',
      dob: student.dob || '',
      bloodGroup: student.bloodGroup || '',
      presentAddress: student.presentAddress || student.address || '',
      previousSchool: student.previousSchool || '',
      feeStatus: student.feeStatus,
      attendance: student.attendance,
      status: student.status === 'Approved' ? 'Active' : (student.status || 'Active'),
      accountStatus: student.accountStatus || 'Active',
      academicYear: student.academicYear || '2026-2027',
      branchId: branchId || defaultRealBranchId,
      branchCode: student.branchCode || realBranches.find((b) => String(b.id) === branchId)?.code || '',
      studentPhoto: student.studentPhoto || '',
    })
  }

  const handleToggleDeactivate = async (student) => {
    const isCurrentlyDeactivated =
      student.status === 'Deactivated' || student.accountStatus === 'Deactivated'
    const updatedRecord = {
      ...student,
      status: isCurrentlyDeactivated ? 'Active' : 'Deactivated',
      accountStatus: isCurrentlyDeactivated ? 'Active' : 'Deactivated',
    }
    try {
      const response = await fetch(`/api/students/${encodeURIComponent(student.id)}`, {
        method: 'PUT',
        credentials: 'same-origin',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(updatedRecord),
      })
      const result = await parseJsonResponse(response, 'Could not update student status.')
      if (!response.ok) throw new Error(result.message || 'Could not update student status.')
      setStudents((prev) => prev.map((s) => (s.id === student.id ? result.student : s)))
      if (activeModalStudent?.id === student.id) setActiveModalStudent(result.student)
      invalidateAcademicStore()
      await refreshAcademicOptions(selectedBranch)
      setStudentsLoadError('')
    } catch (error) {
      setStudentsLoadError(error.message)
    }
  }

  const confirmDelete = async () => {
    if (!deletingStudent) return
    try {
      const response = await fetch(`/api/students/${encodeURIComponent(deletingStudent.id)}`, {
        method: 'DELETE',
        credentials: 'same-origin',
      })
      if (!response.ok) {
        const result = await parseJsonResponse(response, 'Could not delete student.')
        throw new Error(result.message || 'Could not delete student.')
      }
      setStudents((prev) => prev.filter((s) => s.id !== deletingStudent.id))
      if (activeModalStudent?.id === deletingStudent.id) setActiveModalStudent(null)
      invalidateAcademicStore()
      await refreshAcademicOptions(selectedBranch)
      setStudentsLoadError('')
      setDeletingStudent(null)
    } catch (error) {
      setStudentsLoadError(error.message)
    }
  }

  const filteredStudents = useMemo(() => {
    const query = searchTerm.trim().toLowerCase()
    const list = students.filter((student) => {
      const matchesSearch =
        !query ||
        String(student.name || '').toLowerCase().includes(query) ||
        String(student.admissionNo || '').toLowerCase().includes(query) ||
        String(student.rollNo || '').toLowerCase().includes(query) ||
        String(student.parentName || '').toLowerCase().includes(query) ||
        String(student.contact || '').toLowerCase().includes(query) ||
        String(student.id || '').toLowerCase().includes(query)
      const matchesBranch = branchFilter === 'all' || String(student.branchId) === String(branchFilter)
      const matchesClass = classFilter === 'All' || student.class === classFilter
      const matchesSection = sectionFilter === 'All' || student.section === sectionFilter
      const matchesStatus = statusFilter === 'All' || student.status === statusFilter
      const matchesGender =
        genderFilter === 'All' || String(student.gender || '').toLowerCase() === genderFilter.toLowerCase()
      const matchesFee =
        feeFilter === 'All' || String(student.feeStatus || '').toLowerCase() === feeFilter.toLowerCase()
      return matchesSearch && matchesBranch && matchesClass && matchesSection && matchesStatus && matchesGender && matchesFee
    })

    if (sortBy === 'name_asc') {
      return [...list].sort((a, b) => String(a.name || '').localeCompare(String(b.name || '')))
    }
    if (sortBy === 'name_desc') {
      return [...list].sort((a, b) => String(b.name || '').localeCompare(String(a.name || '')))
    }
    if (sortBy === 'admission_asc') {
      return [...list].sort((a, b) => String(a.admissionNo || '').localeCompare(String(b.admissionNo || ''), undefined, { numeric: true }))
    }
    if (sortBy === 'class_asc') {
      return [...list].sort((a, b) => `${a.class}-${a.section}`.localeCompare(`${b.class}-${b.section}`, undefined, { numeric: true }))
    }
    return list
  }, [students, searchTerm, branchFilter, classFilter, sectionFilter, statusFilter, genderFilter, feeFilter, sortBy])

  const totalPages = Math.max(1, Math.ceil(filteredStudents.length / PAGE_SIZE))
  const currentPage = Math.min(page, totalPages)
  const startIndex = (currentPage - 1) * PAGE_SIZE
  const pageStudents = filteredStudents.slice(startIndex, startIndex + PAGE_SIZE)
  const visibleFrom = filteredStudents.length === 0 ? 0 : startIndex + 1
  const visibleTo = Math.min(startIndex + PAGE_SIZE, filteredStudents.length)

  const allPageSelected = pageStudents.length > 0 && pageStudents.every((s) => selectedIds.includes(s.id))
  const somePageSelected = pageStudents.some((s) => selectedIds.includes(s.id))

  useEffect(() => {
    if (selectAllRef.current) {
      selectAllRef.current.indeterminate = somePageSelected && !allPageSelected
    }
  }, [somePageSelected, allPageSelected])

  const toggleSelectOne = (id) => {
    setSelectedIds((prev) => (prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]))
  }

  const toggleSelectPage = () => {
    if (allPageSelected) {
      setSelectedIds((prev) => prev.filter((id) => !pageStudents.some((s) => s.id === id)))
    } else {
      setSelectedIds((prev) => [...new Set([...prev, ...pageStudents.map((s) => s.id)])])
    }
  }

  const handleBulkStatus = async (nextStatus) => {
    if (!selectedIds.length) return
    setBulkProcessing(true)
    try {
      const response = await fetch('/api/students/bulk-status', {
        method: 'POST',
        credentials: 'same-origin',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ studentIds: selectedIds, status: nextStatus }),
      })
      const result = await parseJsonResponse(response, 'Bulk status update failed.')
      if (!response.ok) throw new Error(result.message || 'Bulk status update failed.')
      const updatedMap = new Map((result.students || []).map((s) => [s.id, s]))
      setStudents((prev) => prev.map((s) => updatedMap.get(s.id) || s))
      setSelectedIds([])
      invalidateAcademicStore()
      await refreshAcademicOptions(selectedBranch)
      setBannerToast({
        type: 'success',
        message: `${result.updatedCount || selectedIds.length} student(s) marked ${nextStatus}.`,
      })
    } catch (error) {
      setBannerToast({ type: 'error', message: error.message })
    } finally {
      setBulkProcessing(false)
    }
  }

  const openPromoteModal = () => {
    const firstSel = students.find((s) => selectedIds.includes(s.id))
    const initBranch =
      (selectedBranch !== 'all' ? String(selectedBranch) : '') ||
      String(firstSel?.branchId || defaultRealBranchId)
    setPromoteForm({
      targetBranchId: initBranch,
      targetClassId: '',
      targetClass: '',
      targetSectionId: '',
      targetSection: '',
      academicYear: '2026-2027',
    })
    refreshAcademicOptions(selectedBranch)
    setShowPromoteModal(true)
  }

  const promoteClasses = useMemo(() => {
    if (!promoteForm.targetBranchId) return []
    return academicClasses.filter(
      (c) => String(c.branchId) === String(promoteForm.targetBranchId) && c.status !== 'Inactive',
    )
  }, [academicClasses, promoteForm.targetBranchId])

  const promoteSections = useMemo(() => {
    if (!promoteForm.targetBranchId || !promoteForm.targetClassId) return []
    return academicSections.filter(
      (s) =>
        String(s.branchId) === String(promoteForm.targetBranchId) &&
        String(s.classId) === String(promoteForm.targetClassId) &&
        s.status !== 'Inactive',
    )
  }, [academicSections, promoteForm.targetBranchId, promoteForm.targetClassId])

  const handleBulkPromote = async (e) => {
    e.preventDefault()
    if (!selectedIds.length) return
    if (!promoteForm.targetBranchId || !promoteForm.targetClassId || !promoteForm.targetSectionId) {
      setBannerToast({ type: 'error', message: 'Please choose target branch, class, and section.' })
      return
    }
    setBulkProcessing(true)
    try {
      const response = await fetch('/api/students/bulk-promote', {
        method: 'POST',
        credentials: 'same-origin',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          studentIds: selectedIds,
          targetBranchId: promoteForm.targetBranchId,
          targetClassId: promoteForm.targetClassId,
          targetClass: promoteForm.targetClass,
          targetSectionId: promoteForm.targetSectionId,
          targetSection: promoteForm.targetSection,
          academicYear: promoteForm.academicYear,
        }),
      })
      const result = await parseJsonResponse(response, 'Bulk promote/transfer failed.')
      if (!response.ok) throw new Error(result.message || 'Bulk promote/transfer failed.')
      const updatedMap = new Map((result.students || []).map((s) => [s.id, s]))
      setStudents((prev) => prev.map((s) => updatedMap.get(s.id) || s))
      setSelectedIds([])
      setShowPromoteModal(false)
      invalidateAcademicStore()
      await refreshAcademicOptions(selectedBranch)
      setBannerToast({
        type: 'success',
        message: `${result.promotedCount || selectedIds.length} student(s) promoted/transferred successfully.`,
      })
    } catch (error) {
      setBannerToast({ type: 'error', message: error.message })
    } finally {
      setBulkProcessing(false)
    }
  }

  const handleExportCsv = () => {
    const exportList = selectedIds.length
      ? filteredStudents.filter((s) => selectedIds.includes(s.id))
      : filteredStudents
    if (!exportList.length) {
      setBannerToast({ type: 'error', message: 'No student records to export.' })
      return
    }
    const headers = [
      'AdmissionNo',
      'RollNo',
      'Name',
      'Gender',
      'Class',
      'Section',
      'Branch',
      'ParentName',
      'Contact',
      'Email',
      'AcademicYear',
      'FeeStatus',
      'Attendance',
      'Status',
      'PortalLogin',
    ]
    const csvRows = [
      headers.join(','),
      ...exportList.map((s) =>
        [
          s.admissionNo,
          s.rollNo,
          s.name,
          s.gender,
          s.class,
          s.section,
          s.branchCode || s.branchId,
          s.parentName,
          s.contact,
          s.email || '',
          s.academicYear || '2026-2027',
          s.feeStatus || '',
          s.attendance || '',
          s.status || 'Active',
          s.accountStatus || 'Active',
        ]
          .map(csvEscapeCell)
          .join(','),
      ),
    ]
    const blob = new Blob([`\uFEFF${csvRows.join('\n')}`], { type: 'text/csv;charset=utf-8;' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `jh-students-${new Date().toISOString().slice(0, 10)}.csv`
    document.body.appendChild(a)
    a.click()
    document.body.removeChild(a)
    URL.revokeObjectURL(url)
    setBannerToast({ type: 'success', message: `Exported ${exportList.length} student record(s) to CSV.` })
  }

  const downloadCsvTemplate = () => {
    const sampleClass = academicClasses.find((c) => c.status !== 'Inactive')?.name || 'Class 1'
    const sampleSection = academicSections.find((s) => s.status !== 'Inactive')?.name || 'A'
    const lines = [
      'admissionNo,rollNo,name,gender,class,section,parentName,contact,email,academicYear,feeStatus,status',
      `ADM-2026-101,101,Ayaan Ahmed,Male,${sampleClass},${sampleSection},Imran Ahmed,9876543210,ayaan@example.com,2026-2027,Paid,Active`,
      `ADM-2026-102,102,Zoya Fathima,Female,${sampleClass},${sampleSection},Salman Khan,9876543211,zoya@example.com,2026-2027,Pending,Active`,
    ]
    const blob = new Blob([`\uFEFF${lines.join('\n')}`], { type: 'text/csv;charset=utf-8;' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = 'jh-students-import-template.csv'
    document.body.appendChild(a)
    a.click()
    document.body.removeChild(a)
    URL.revokeObjectURL(url)
  }

  const handleCsvFileSelect = async (event) => {
    const file = event.target.files?.[0]
    if (!file) return
    const text = await file.text()
    const matrix = parseCsvText(text)
    if (matrix.length < 2) {
      setImportRows([])
      setImportSummary({ message: 'CSV must include a header row and at least 1 student row.', errors: [] })
      return
    }
    const headers = matrix[0].map((h) => h.trim().toLowerCase().replace(/[^a-z0-9]/g, ''))
    const colIndex = (aliases) => headers.findIndex((h) => aliases.includes(h))
    const idx = {
      admissionNo: colIndex(['admissionno', 'admissionnumber', 'admno', 'registerno']),
      rollNo: colIndex(['rollno', 'roll', 'rollnumber']),
      name: colIndex(['name', 'studentname', 'fullname']),
      gender: colIndex(['gender', 'sex']),
      class: colIndex(['class', 'classname', 'grade']),
      section: colIndex(['section', 'sec']),
      parentName: colIndex(['parentname', 'guardianname', 'fathername', 'parent']),
      contact: colIndex(['contact', 'phone', 'mobile', 'mobilenumber']),
      email: colIndex(['email', 'emailaddress']),
      academicYear: colIndex(['academicyear', 'session', 'year']),
      feeStatus: colIndex(['feestatus', 'feesstatus', 'fees']),
      status: colIndex(['status']),
    }
    const parsed = matrix.slice(1).map((cols) => ({
      admissionNo: idx.admissionNo >= 0 ? cols[idx.admissionNo] || '' : '',
      rollNo: idx.rollNo >= 0 ? cols[idx.rollNo] || '' : '',
      name: idx.name >= 0 ? cols[idx.name] || '' : '',
      gender: idx.gender >= 0 ? cols[idx.gender] || 'Male' : 'Male',
      class: idx.class >= 0 ? cols[idx.class] || '' : '',
      section: idx.section >= 0 ? cols[idx.section] || '' : '',
      parentName: idx.parentName >= 0 ? cols[idx.parentName] || '' : '',
      contact: idx.contact >= 0 ? cols[idx.contact] || '' : '',
      email: idx.email >= 0 ? cols[idx.email] || '' : '',
      academicYear: idx.academicYear >= 0 ? cols[idx.academicYear] || '2026-2027' : '2026-2027',
      feeStatus: idx.feeStatus >= 0 ? cols[idx.feeStatus] || 'Pending' : 'Pending',
      status: idx.status >= 0 ? cols[idx.status] || 'Active' : 'Active',
    }))
    setImportRows(parsed)
    setImportSummary(null)
  }

  const handleBulkImportSubmit = async () => {
    if (!importBranchId || !importRows.length) return
    setBulkProcessing(true)
    try {
      const response = await fetch('/api/students/bulk-import', {
        method: 'POST',
        credentials: 'same-origin',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ branchId: importBranchId, rows: importRows }),
      })
      const result = await parseJsonResponse(response, 'CSV import failed.')
      if (!response.ok && !result.importedCount) {
        setImportSummary(result)
        return
      }
      if (Array.isArray(result.students) && result.students.length) {
        setStudents((prev) => [...result.students, ...prev])
        invalidateAcademicStore()
        await refreshAcademicOptions(selectedBranch)
      }
      setImportSummary(result)
      setBannerToast({
        type: 'success',
        message: `Imported ${result.importedCount} student(s)${result.skippedCount ? ` (${result.skippedCount} skipped)` : ''}.`,
      })
    } catch (error) {
      setImportSummary({ message: error.message, errors: [] })
    } finally {
      setBulkProcessing(false)
    }
  }

  const hasActiveFilters =
    searchTerm !== '' ||
    branchFilter !== selectedBranch ||
    classFilter !== 'All' ||
    sectionFilter !== 'All' ||
    statusFilter !== 'All' ||
    genderFilter !== 'All' ||
    feeFilter !== 'All' ||
    sortBy !== 'newest' ||
    page !== 1

  const resetFilters = () => {
    setSearchTerm('')
    setBranchFilter(selectedBranch)
    setClassFilter('All')
    setSectionFilter('All')
    setStatusFilter('All')
    setGenderFilter('All')
    setFeeFilter('All')
    setSortBy('newest')
    setPage(1)
  }

  const branchScopedStudents = useMemo(
    () => students.filter((s) => branchFilter === 'all' || String(s.branchId) === String(branchFilter)),
    [students, branchFilter],
  )

  const stats = useMemo(
    () => ({
      total: branchScopedStudents.length,
      active: branchScopedStudents.filter((s) => s.status === 'Active').length,
      male: branchScopedStudents.filter((s) => String(s.gender || '').toLowerCase() === 'male').length,
      female: branchScopedStudents.filter((s) => String(s.gender || '').toLowerCase() === 'female').length,
      feePending: branchScopedStudents.filter((s) => ['pending', 'overdue'].includes(String(s.feeStatus || '').toLowerCase())).length,
      deactivated: branchScopedStudents.filter((s) => s.accountStatus === 'Deactivated' || s.status === 'Deactivated').length,
    }),
    [branchScopedStudents],
  )

  return (
    <div className="space-y-6 max-w-7xl mx-auto">
      {/* Branch Context Indicator */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 rounded-2xl bg-white border border-slate-200 p-4 shadow-xs">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-800 font-extrabold text-xs border border-emerald-200">
            {currentBranch.code}
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="text-xs font-bold text-slate-900">{currentBranch.name}</span>
              <span className="rounded-full bg-emerald-100 text-emerald-800 text-[9.5px] font-bold px-2 py-0.2">
                {students.length} Enrolled
              </span>
            </div>
            <p className="text-[11px] text-slate-500">
              Campus: {currentBranch.location} &bull; Principal: {currentBranch.principal}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1 bg-slate-50 p-1 rounded-xl border border-slate-200 self-start sm:self-auto">
          {branchesList.map((b) => (
            <button
              key={b.id}
              onClick={() => setSelectedBranch(b.id)}
              className={`rounded-lg px-2.5 py-1 text-[10px] font-bold transition-all cursor-pointer ${String(selectedBranch) === String(b.id)
                  ? 'bg-emerald-800 text-white shadow-xs'
                  : 'text-slate-600 hover:bg-white hover:text-slate-900'
                }`}
            >
              {b.code}
            </button>
          ))}
        </div>
      </div>

      {/* Header & Controls */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="font-display text-2xl font-bold text-slate-900 sm:text-3xl">
            Student Directory
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            Browse and manage all student records across campuses
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => {
              setImportBranchId(selectedBranch === 'all' ? defaultRealBranchId : String(selectedBranch))
              setImportRows([])
              setImportSummary(null)
              refreshAcademicOptions(selectedBranch)
              setShowImportModal(true)
            }}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-bold text-slate-700 shadow-2xs hover:bg-slate-50 cursor-pointer"
          >
            <Upload className="h-3.5 w-3.5 text-emerald-700" />
            <span>Import CSV</span>
          </button>
          <button
            type="button"
            onClick={handleExportCsv}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-bold text-slate-700 shadow-2xs hover:bg-slate-50 cursor-pointer"
          >
            <Download className="h-3.5 w-3.5 text-sky-700" />
            <span>{selectedIds.length ? `Export (${selectedIds.length})` : 'Export CSV'}</span>
          </button>
          <button
            type="button"
            onClick={() => {
              setStudentsLoadError('')
              setShowExtendedFields(false)
              refreshAcademicOptions(selectedBranch)
              const nextAdm = `ADM-${new Date().getFullYear()}-${String(students.length + 101)}`
              setFormData({
                id: '',
                branchId: selectedBranch === 'all' ? defaultRealBranchId : String(selectedBranch),
                admissionNo: nextAdm,
                rollNo: `${students.length + 101}`,
                name: '',
                gender: 'Male',
                classId: '',
                class: '',
                sectionId: '',
                section: '',
                parentName: '',
                motherName: '',
                contact: '',
                email: '',
                dob: '',
                bloodGroup: '',
                presentAddress: '',
                previousSchool: '',
                academicYear: '2026-2027',
                feeStatus: 'Paid',
                attendance: '100%',
                status: 'Active',
                accountStatus: 'Active',
                studentPhoto: '',
              })
              setShowAddModal(true)
            }}
            className="inline-flex items-center gap-2 rounded-xl bg-forest px-4 py-2 text-xs font-bold text-cream shadow-xs hover:bg-forest/90 transition-colors cursor-pointer"
          >
            <Plus className="h-4 w-4 text-gold" />
            <span>Add Student</span>
          </button>
        </div>
      </div>

      {bannerToast && (
        <div
          className={`flex items-center justify-between gap-3 rounded-2xl border px-4 py-3 text-xs font-semibold shadow-xs ${
            bannerToast.type === 'success'
              ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
              : 'border-rose-200 bg-rose-50 text-rose-700'
          }`}
        >
          <div className="flex items-center gap-2">
            <CheckCircle2 className="h-4 w-4 shrink-0" />
            <span>{bannerToast.message}</span>
          </div>
          <button type="button" onClick={() => setBannerToast(null)} className="rounded p-0.5 hover:bg-black/5 cursor-pointer">
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      )}

      {/* Summary Strip */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
            <button type="button" onClick={resetFilters} className="text-left rounded-2xl border border-slate-200/90 bg-white p-3.5 shadow-xs hover:border-emerald-300 transition-colors cursor-pointer">
              <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Total Students</p>
              <p className="mt-1 text-xl font-bold text-slate-900">{stats.total}</p>
              <p className="text-[10px] text-slate-500 mt-0.5">Boys {stats.male} &bull; Girls {stats.female}</p>
            </button>
            <button type="button" onClick={() => setStatusFilter(statusFilter === 'Active' ? 'All' : 'Active')} className="text-left rounded-2xl border border-slate-200/90 bg-white p-3.5 shadow-xs hover:border-emerald-300 transition-colors cursor-pointer">
              <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Active</p>
              <p className="mt-1 text-xl font-bold text-emerald-700">{stats.active}</p>
              <p className="text-[10px] text-emerald-700/80 mt-0.5">Click to filter</p>
            </button>
            <button type="button" onClick={() => setFeeFilter(feeFilter === 'Pending' ? 'All' : 'Pending')} className="text-left rounded-2xl border border-slate-200/90 bg-white p-3.5 shadow-xs hover:border-amber-300 transition-colors cursor-pointer">
              <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Fee Pending / Due</p>
              <p className="mt-1 text-xl font-bold text-amber-600">{stats.feePending}</p>
              <p className="text-[10px] text-slate-500 mt-0.5">Includes Overdue</p>
            </button>
            <button type="button" onClick={() => setStatusFilter(statusFilter === 'Deactivated' ? 'All' : 'Deactivated')} className="text-left rounded-2xl border border-slate-200/90 bg-white p-3.5 shadow-xs hover:border-rose-300 transition-colors cursor-pointer">
              <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Login Deactivated</p>
              <p className="mt-1 text-xl font-bold text-rose-600">{stats.deactivated}</p>
              <p className="text-[10px] text-slate-500 mt-0.5">Suspended access</p>
            </button>
            <div className="rounded-2xl border border-slate-200/90 bg-white p-3.5 shadow-xs col-span-2 sm:col-span-1">
              <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Filtered View</p>
              <p className="mt-1 text-xl font-bold text-sky-700">{filteredStudents.length}</p>
              <p className="text-[10px] text-slate-500 mt-0.5">{selectedIds.length} selected</p>
            </div>
          </div>

          {/* Search & Filters */}
          <div className="rounded-2xl border border-slate-200/90 bg-white p-4 shadow-xs space-y-3">
            <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
              <div className="relative flex-1 lg:max-w-md">
                <Search className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  type="text"
                  placeholder="Search by name, admission no, roll no, parent or phone..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 bg-slate-50/70 py-2 pl-10 pr-4 text-xs text-slate-900 placeholder:text-slate-400 focus:border-emerald-600 focus:bg-white focus:outline-none"
                />
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <div className="flex items-center gap-1 rounded-xl border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs">
                  <ArrowUpDown className="h-3.5 w-3.5 text-slate-400" />
                  <select
                    value={sortBy}
                    onChange={(e) => setSortBy(e.target.value)}
                    className="bg-transparent text-xs font-semibold text-slate-700 focus:outline-none"
                  >
                    <option value="newest">Newest First</option>
                    <option value="name_asc">Name (A–Z)</option>
                    <option value="name_desc">Name (Z–A)</option>
                    <option value="admission_asc">Admission No</option>
                    <option value="class_asc">Class & Section</option>
                  </select>
                </div>

                <div className="inline-flex rounded-xl border border-slate-200 bg-slate-50 p-0.5">
                  <button
                    type="button"
                    onClick={() => setViewMode('table')}
                    title="Table view"
                    className={`rounded-lg p-1.5 cursor-pointer ${viewMode === 'table' ? 'bg-white text-emerald-800 shadow-2xs' : 'text-slate-500'}`}
                  >
                    <LayoutList className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setViewMode('cards')}
                    title="Card grid view"
                    className={`rounded-lg p-1.5 cursor-pointer ${viewMode === 'cards' ? 'bg-white text-emerald-800 shadow-2xs' : 'text-slate-500'}`}
                  >
                    <LayoutGrid className="h-3.5 w-3.5" />
                  </button>
                </div>

                <button
                  type="button"
                  onClick={resetFilters}
                  disabled={!hasActiveFilters}
                  className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-600 transition-colors hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40 cursor-pointer"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  Reset
                </button>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3 md:grid-cols-6">
              <div>
                <label className="mb-1 block text-[10px] font-bold uppercase tracking-wider text-slate-400">
                  Branch
                </label>
                <select
                  value={branchFilter}
                  onChange={(e) => setBranchFilter(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-medium text-slate-800 focus:border-emerald-600 focus:bg-white focus:outline-none"
                >
                  <option value="all" className="bg-white text-slate-800">All Branches</option>
                  {branchesList
                    .filter((b) => b.id !== 'all')
                    .map((b) => (
                      <option key={b.id} value={b.id} className="bg-white text-slate-800">
                        {b.name}
                      </option>
                    ))}
                </select>
              </div>

              <div>
                <label className="mb-1 block text-[10px] font-bold uppercase tracking-wider text-slate-400">
                  Class
                </label>
                <select
                  value={classFilter}
                  onChange={(e) => setClassFilter(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-medium text-slate-800 focus:border-emerald-600 focus:bg-white focus:outline-none"
                >
                  <option value="All" className="bg-white text-slate-800">All Classes</option>
                  {classOptions.map((c) => (
                    <option key={c} value={c} className="bg-white text-slate-800">
                      {c}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="mb-1 block text-[10px] font-bold uppercase tracking-wider text-slate-400">
                  Section
                </label>
                <select
                  value={sectionFilter}
                  onChange={(e) => setSectionFilter(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-medium text-slate-800 focus:border-emerald-600 focus:bg-white focus:outline-none"
                >
                  <option value="All" className="bg-white text-slate-800">All Sections</option>
                  {sectionOptions.map((s) => (
                    <option key={s} value={s} className="bg-white text-slate-800">
                      Section {s}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="mb-1 block text-[10px] font-bold uppercase tracking-wider text-slate-400">
                  Status
                </label>
                <select
                  value={statusFilter}
                  onChange={(e) => setStatusFilter(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-medium text-slate-800 focus:border-emerald-600 focus:bg-white focus:outline-none"
                >
                  <option value="All" className="bg-white text-slate-800">All Statuses</option>
                  {directoryStatuses.map((s) => (
                    <option key={s} value={s} className="bg-white text-slate-800">
                      {s}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="mb-1 block text-[10px] font-bold uppercase tracking-wider text-slate-400">
                  Gender
                </label>
                <select
                  value={genderFilter}
                  onChange={(e) => setGenderFilter(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-medium text-slate-800 focus:border-emerald-600 focus:bg-white focus:outline-none"
                >
                  <option value="All">All Genders</option>
                  <option value="Male">Male</option>
                  <option value="Female">Female</option>
                </select>
              </div>

              <div>
                <label className="mb-1 block text-[10px] font-bold uppercase tracking-wider text-slate-400">
                  Fee Status
                </label>
                <select
                  value={feeFilter}
                  onChange={(e) => setFeeFilter(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-medium text-slate-800 focus:border-emerald-600 focus:bg-white focus:outline-none"
                >
                  <option value="All">All Fees</option>
                  <option value="Paid">Paid</option>
                  <option value="Pending">Pending</option>
                  <option value="Overdue">Overdue</option>
                </select>
              </div>
            </div>
          </div>

          {/* Bulk Action Bar */}
          {selectedIds.length > 0 && (
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-emerald-200 bg-emerald-50/90 px-4 py-3 shadow-xs">
              <div className="flex items-center gap-2 text-xs font-bold text-emerald-950">
                <span className="inline-flex h-6 min-w-6 items-center justify-center rounded-full bg-forest px-2 text-[11px] font-extrabold text-gold">
                  {selectedIds.length}
                </span>
                <span>student(s) selected</span>
                <button
                  type="button"
                  onClick={() => setSelectedIds([])}
                  className="ml-1 text-[11px] font-semibold text-slate-600 underline hover:text-slate-900 cursor-pointer"
                >
                  Clear
                </button>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  disabled={bulkProcessing}
                  onClick={openPromoteModal}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-forest px-3 py-1.5 text-[11px] font-bold text-cream hover:bg-forest/90 disabled:opacity-50 cursor-pointer"
                >
                  <ArrowRightLeft className="h-3.5 w-3.5 text-gold" />
                  Promote / Transfer
                </button>
                <button
                  type="button"
                  disabled={bulkProcessing}
                  onClick={() => handleBulkStatus('Active')}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-300 bg-white px-3 py-1.5 text-[11px] font-bold text-emerald-800 hover:bg-emerald-100 disabled:opacity-50 cursor-pointer"
                >
                  <UserCheck className="h-3.5 w-3.5" />
                  Activate
                </button>
                <button
                  type="button"
                  disabled={bulkProcessing}
                  onClick={() => handleBulkStatus('Deactivated')}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-amber-300 bg-white px-3 py-1.5 text-[11px] font-bold text-amber-800 hover:bg-amber-50 disabled:opacity-50 cursor-pointer"
                >
                  <UserX className="h-3.5 w-3.5" />
                  Deactivate
                </button>
                <button
                  type="button"
                  disabled={bulkProcessing}
                  onClick={handleExportCsv}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3 py-1.5 text-[11px] font-bold text-slate-700 hover:bg-slate-50 disabled:opacity-50 cursor-pointer"
                >
                  <Download className="h-3.5 w-3.5" />
                  Export Selected
                </button>
              </div>
            </div>
          )}

          {/* Directory Table / Cards */}
          <div className="rounded-2xl border border-slate-200/90 bg-white shadow-xs overflow-hidden">
            <div className="flex items-center justify-between border-b border-slate-100 px-4 py-3">
              <h2 className="text-xs font-bold text-slate-800">
                Student Records
                <span className="ml-2 rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-bold text-emerald-800 border border-emerald-200">
                  {filteredStudents.length}
                </span>
              </h2>
              <span className="text-[10px] font-medium text-slate-400">
                {hasActiveFilters ? 'Filtered view' : 'All records'}
              </span>
            </div>

            {viewMode === 'cards' ? (
              pageStudents.length === 0 ? (
                <div className="py-14 text-center">
                  <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-slate-50 text-slate-400 border border-slate-200">
                    <GraduationCap className="h-6 w-6" />
                  </div>
                  <p className="mt-3 text-sm font-semibold text-slate-700">No students found</p>
                  <p className="mt-1 text-xs text-slate-400">
                    {studentsLoadError || 'No student records are available from the database for these filters.'}
                  </p>
                </div>
              ) : (
                <div className="grid grid-cols-1 gap-3 p-4 sm:grid-cols-2 lg:grid-cols-3">
                  {pageStudents.map((s) => {
                    const checked = selectedIds.includes(s.id)
                    return (
                      <div
                        key={s.id}
                        className={`rounded-2xl border p-4 transition-all space-y-3 ${
                          checked ? 'border-emerald-500 bg-emerald-50/30 shadow-xs' : 'border-slate-200 bg-white hover:border-slate-300'
                        }`}
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div className="flex items-center gap-3 min-w-0">
                            <input
                              type="checkbox"
                              checked={checked}
                              onChange={() => toggleSelectOne(s.id)}
                              className="h-4 w-4 rounded border-slate-300 text-emerald-700 focus:ring-emerald-600 cursor-pointer"
                            />
                            {s.studentPhoto ? (
                              <img src={s.studentPhoto} alt={s.name} className="h-10 w-10 rounded-full object-cover border border-slate-200 shrink-0" />
                            ) : (
                              <div className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-xs font-bold ${s.avatarColor}`}>
                                {s.name.split(' ').map((part) => part.charAt(0)).slice(0, 2).join('')}
                              </div>
                            )}
                            <div className="min-w-0">
                              <button
                                type="button"
                                onClick={() => setActiveModalStudent(s)}
                                className="text-xs font-bold text-slate-900 hover:text-emerald-700 hover:underline truncate block text-left cursor-pointer"
                              >
                                {s.name}
                              </button>
                              <p className="font-mono text-[10.5px] font-semibold text-emerald-800">{s.admissionNo}</p>
                            </div>
                          </div>
                          <span className={`inline-block rounded-full border px-2 py-0.5 text-[10px] font-bold shrink-0 ${statusStyles[s.status] || statusStyles.Inactive}`}>
                            {s.status}
                          </span>
                        </div>
                        <div className="grid grid-cols-2 gap-2 text-[11px] rounded-xl bg-slate-50 p-2.5">
                          <div><span className="text-slate-400">Class:</span> <strong className="text-slate-800">{s.class} ({s.section})</strong></div>
                          <div><span className="text-slate-400">Fees:</span> <strong className="text-slate-800">{s.feeStatus || '—'}</strong></div>
                          <div className="truncate"><span className="text-slate-400">Parent:</span> <strong className="text-slate-800">{s.parentName}</strong></div>
                          <div><span className="text-slate-400">Phone:</span> <strong className="font-mono text-slate-800">{s.contact}</strong></div>
                        </div>
                        <div className="flex items-center justify-between pt-1 border-t border-slate-100">
                          <span className="text-[10px] font-semibold text-slate-400">{s.branchCode} &bull; Roll {s.rollNo}</span>
                          <div className="flex items-center gap-1">
                            <button type="button" onClick={() => setActiveModalStudent(s)} className="p-1.5 rounded-lg border border-slate-200 text-slate-600 hover:text-emerald-700 cursor-pointer" title="View"><Eye className="h-3.5 w-3.5" /></button>
                            <button type="button" onClick={() => startEdit(s)} className="p-1.5 rounded-lg border border-slate-200 text-slate-600 hover:text-blue-600 cursor-pointer" title="Edit"><Edit2 className="h-3.5 w-3.5" /></button>
                            <button type="button" onClick={() => openPrintableStudentIdCard(s, s.branchCode)} className="p-1.5 rounded-lg border border-slate-200 text-slate-600 hover:text-emerald-700 cursor-pointer" title="Print ID Card"><Printer className="h-3.5 w-3.5" /></button>
                            <button type="button" onClick={() => setDeletingStudent(s)} className="p-1.5 rounded-lg border border-slate-200 text-slate-600 hover:text-rose-600 cursor-pointer" title="Delete"><Trash2 className="h-3.5 w-3.5" /></button>
                          </div>
                        </div>
                      </div>
                    )
                  })}
                </div>
              )
            ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[1060px] text-left text-xs">
                <thead className="border-b border-slate-200 bg-slate-50 text-[10px] font-bold uppercase tracking-wider text-slate-500">
                  <tr>
                    <th className="py-3 pl-4 pr-2 w-10">
                      <input
                        ref={selectAllRef}
                        type="checkbox"
                        checked={allPageSelected}
                        onChange={toggleSelectPage}
                        className="h-4 w-4 rounded border-slate-300 text-emerald-700 focus:ring-emerald-600 cursor-pointer"
                        title="Select all on page"
                      />
                    </th>
                    <th className="py-3 px-4">Photo</th>
                    <th className="py-3 px-4">Admission No</th>
                    <th className="py-3 px-4">Student Name</th>
                    <th className="py-3 px-4">Class</th>
                    <th className="py-3 px-4">Section</th>
                    <th className="py-3 px-4">Parent / Guardian</th>
                    <th className="py-3 px-4">Mobile Number</th>
                    <th className="py-3 px-4">Status</th>
                    <th className="py-3 px-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-slate-700">
                  {pageStudents.length === 0 ? (
                    <tr>
                      <td colSpan="10" className="py-14 text-center">
                        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-slate-50 text-slate-400 border border-slate-200">
                          <GraduationCap className="h-6 w-6" />
                        </div>
                        <p className="mt-3 text-sm font-semibold text-slate-700">No students found</p>
                        <p className="mt-1 text-xs text-slate-400">
                          {studentsLoadError || 'No student records are available from the database for these filters.'}
                        </p>
                      </td>
                    </tr>
                  ) : (
                    pageStudents.map((s) => (
                      <tr key={s.id} className={`hover:bg-slate-50/80 transition-colors ${selectedIds.includes(s.id) ? 'bg-emerald-50/40' : ''}`}>
                        <td className="py-3 pl-4 pr-2">
                          <input
                            type="checkbox"
                            checked={selectedIds.includes(s.id)}
                            onChange={() => toggleSelectOne(s.id)}
                            className="h-4 w-4 rounded border-slate-300 text-emerald-700 focus:ring-emerald-600 cursor-pointer"
                          />
                        </td>
                        <td className="py-3 px-4">
                          {s.studentPhoto ? (
                            <img
                              src={s.studentPhoto}
                              alt={s.name}
                              className="h-9 w-9 rounded-full object-cover border border-slate-200"
                            />
                          ) : (
                            <div
                              className={`flex h-9 w-9 items-center justify-center rounded-full text-xs font-bold ${s.avatarColor}`}
                            >
                              {s.name
                                .split(' ')
                                .map((part) => part.charAt(0))
                                .slice(0, 2)
                                .join('')}
                            </div>
                          )}
                        </td>
                        <td className="py-3 px-4">
                          <span className="font-mono text-[11px] font-bold text-emerald-800">
                            {s.admissionNo}
                          </span>
                          <p className="text-[10px] font-normal text-slate-400">Roll: {s.rollNo}</p>
                        </td>
                        <td className="py-3 px-4">
                          <button
                            type="button"
                            onClick={() => setActiveModalStudent(s)}
                            className="font-semibold text-slate-900 hover:text-emerald-700 hover:underline text-left cursor-pointer"
                          >
                            {s.name}
                          </button>
                          <p className="text-[10px] text-slate-400">{s.gender}</p>
                        </td>
                        <td className="py-3 px-4">
                          <span className="rounded bg-slate-100 px-2 py-0.5 text-[11px] font-semibold text-slate-700 border border-slate-200/60">
                            {s.class}
                          </span>
                        </td>
                        <td className="py-3 px-4">
                          <span className="inline-flex h-6 w-6 items-center justify-center rounded-lg bg-emerald-50 text-[11px] font-bold text-emerald-800 border border-emerald-200">
                            {s.section}
                          </span>
                        </td>
                        <td className="py-3 px-4">
                          <p className="font-medium text-slate-800">{s.parentName}</p>
                          <p className="text-[10px] text-slate-400">{s.branchCode}</p>
                        </td>
                        <td className="py-3 px-4 font-medium text-slate-700">{s.contact}</td>
                        <td className="py-3 px-4">
                          <span
                            className={`inline-block rounded-full border px-2.5 py-0.5 text-[10px] font-bold ${statusStyles[s.status] || statusStyles.Inactive
                              }`}
                          >
                            {s.status}
                          </span>
                          {s.accountStatus === 'Deactivated' && (
                            <p className="mt-1 text-[9.5px] font-semibold text-rose-500">Login disabled</p>
                          )}
                        </td>
                        <td className="py-3 px-4 text-right">
                          <div className="flex items-center justify-end gap-1.5">
                            <button
                              type="button"
                              onClick={() => setActiveModalStudent(s)}
                              className="p-1.5 rounded-lg border border-slate-200 text-slate-600 hover:text-emerald-700 hover:bg-slate-50 transition-colors"
                              title="View Student"
                            >
                              <Eye className="h-3.5 w-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => startEdit(s)}
                              className="p-1.5 rounded-lg border border-slate-200 text-slate-600 hover:text-blue-600 hover:bg-slate-50 transition-colors cursor-pointer"
                              title="Edit Student"
                            >
                              <Edit2 className="h-3.5 w-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => handleToggleDeactivate(s)}
                              className={`p-1.5 rounded-lg border transition-colors cursor-pointer ${
                                s.status === 'Deactivated' || s.accountStatus === 'Deactivated'
                                  ? 'border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-100'
                                  : 'border-amber-200 bg-amber-50 text-amber-700 hover:bg-amber-100'
                              }`}
                              title={
                                s.status === 'Deactivated' || s.accountStatus === 'Deactivated'
                                  ? 'Activate Student'
                                  : 'Deactivate Student'
                              }
                            >
                              <Power className="h-3.5 w-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => setDeletingStudent(s)}
                              className="p-1.5 rounded-lg border border-slate-200 text-slate-600 hover:text-rose-600 hover:bg-slate-50 transition-colors cursor-pointer"
                              title="Delete Student"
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
            )}

            {/* Pagination */}
            <div className="flex flex-col gap-3 border-t border-slate-100 px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
              <p className="text-[11px] font-medium text-slate-500">
                Showing <span className="font-bold text-slate-700">{visibleFrom}</span>–
                <span className="font-bold text-slate-700">{visibleTo}</span> of{' '}
                <span className="font-bold text-slate-700">{filteredStudents.length}</span> students
              </p>

              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => setPage(Math.max(1, currentPage - 1))}
                  disabled={currentPage === 1}
                  className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 text-slate-600 transition-colors hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
                  title="Previous Page"
                >
                  <ChevronLeft className="h-4 w-4" />
                </button>

                {Array.from({ length: totalPages }).map((_, index) => {
                  const pageNumber = index + 1
                  return (
                    <button
                      key={pageNumber}
                      type="button"
                      onClick={() => setPage(pageNumber)}
                      className={`inline-flex h-8 min-w-8 items-center justify-center rounded-lg px-2 text-xs font-bold transition-colors ${currentPage === pageNumber
                          ? 'bg-forest text-cream shadow-xs'
                          : 'border border-slate-200 text-slate-600 hover:bg-slate-50'
                        }`}
                    >
                      {pageNumber}
                    </button>
                  )
                })}

                <button
                  type="button"
                  onClick={() => setPage(Math.min(totalPages, currentPage + 1))}
                  disabled={currentPage === totalPages}
                  className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 text-slate-600 transition-colors hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
                  title="Next Page"
                >
                  <ChevronRight className="h-4 w-4" />
                </button>
              </div>
            </div>
          </div>

      {/* ADD STUDENT DIALOG BOX */}
      {showAddModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4 animate-fade-overlay">
          <div className="w-full max-w-lg max-h-[92vh] overflow-y-auto rounded-3xl border border-slate-200 bg-white p-6 shadow-2xl space-y-4 animate-modal-pop">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="font-display text-xl font-bold text-slate-900">
                + Add New Student
              </h3>
              <button
                type="button"
                onClick={closeAddModal}
                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700 cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleAddStudent} className="space-y-3 text-xs">
              <div>
                <label className="block text-slate-700 font-semibold mb-1">School Branch *</label>
                <select
                  required
                  value={formData.branchId}
                  onChange={(e) => handleFormBranchChange(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 p-2.5 text-slate-900 focus:border-emerald-600 focus:bg-white focus:outline-none"
                >
                  <option value="">Select a branch</option>
                  {branchesList.filter((branch) => String(branch.id) !== 'all').map((branch) => (
                    <option key={branch.id} value={String(branch.id)}>
                      {branch.name}{branch.code ? ` (${branch.code})` : ''}
                    </option>
                  ))}
                </select>
              </div>
              <div className="grid grid-cols-3 gap-3">
                <div className="col-span-3 sm:col-span-1">
                  <label className="block text-slate-700 font-semibold mb-1">Student Full Name *</label>
                  <input
                    type="text"
                    required
                    value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    placeholder="e.g. Mohammed Zayan"
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 p-2.5 text-slate-900 focus:border-emerald-600 focus:bg-white focus:outline-none"
                  />
                </div>
                <div className="col-span-2 sm:col-span-1">
                  <label className="block text-slate-700 font-semibold mb-1">Admission No *</label>
                  <input
                    type="text"
                    required
                    value={formData.admissionNo || ''}
                    onChange={(e) => setFormData({ ...formData, admissionNo: e.target.value })}
                    placeholder="e.g. ADM-2026-109"
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 p-2.5 text-slate-900 font-mono focus:border-emerald-600 focus:bg-white focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-slate-700 font-semibold mb-1">Roll No</label>
                  <input
                    type="text"
                    value={formData.rollNo}
                    onChange={(e) => setFormData({ ...formData, rollNo: e.target.value })}
                    placeholder="e.g. 109"
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 p-2.5 text-slate-900 focus:border-emerald-600 focus:bg-white focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block text-slate-700 font-semibold mb-1">Student Photo</label>
                <input
                  type="file"
                  accept="image/*"
                  onChange={handlePhotoFileChange}
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 p-2.5 text-slate-700"
                />
                {formData.studentPhoto && (
                  <div className="mt-2 flex items-center gap-3">
                    <img src={formData.studentPhoto} alt="Student preview" className="h-16 w-16 rounded-xl object-cover border border-slate-200" />
                    <button
                      type="button"
                      onClick={() => setFormData((current) => ({ ...current, studentPhoto: '' }))}
                      className="text-[11px] font-semibold text-rose-600 hover:underline cursor-pointer"
                    >
                      Remove Photo
                    </button>
                  </div>
                )}
              </div>

              {studentsLoadError && <p role="alert" className="rounded-lg bg-rose-50 p-2 text-rose-700">{studentsLoadError}</p>}

              <StudentAcademicFields
                branchObj={formBranchObj}
                availableClasses={availableFormClasses}
                availableSections={availableFormSections}
                formData={formData}
                academicLoading={academicLoading}
                editingStudent={null}
                selectedSectionInfo={selectedSectionInfo}
                isTargetSectionFull={isTargetSectionFull}
                onClassChange={handleFormClassChange}
                onSectionChange={handleFormSectionChange}
                onGenderChange={(gender) => setFormData({ ...formData, gender })}
              />

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-700 font-semibold mb-1">Guardian Name *</label>
                  <input
                    type="text"
                    required
                    value={formData.parentName}
                    onChange={(e) => setFormData({ ...formData, parentName: e.target.value })}
                    placeholder="e.g. Ibrahim Ali"
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 p-2.5 text-slate-900 focus:border-emerald-600 focus:bg-white focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-slate-700 font-semibold mb-1">Contact Phone * (10 digits)</label>
                  <input
                    type="tel"
                    inputMode="numeric"
                    maxLength={10}
                    pattern="[0-9]{10}"
                    title="Enter a valid 10-digit mobile number"
                    required
                    value={formData.contact}
                    onChange={(e) => setFormData({ ...formData, contact: sanitizeMobile10Digits(e.target.value) })}
                    placeholder="9842100000"
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 p-2.5 text-slate-900 font-mono focus:border-emerald-600 focus:bg-white focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-700 font-semibold mb-1">Fee Status</label>
                  <select
                    value={formData.feeStatus}
                    onChange={(e) => setFormData({ ...formData, feeStatus: e.target.value })}
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 p-2.5 text-slate-900 focus:outline-none"
                  >
                    <option value="Paid">Paid</option>
                    <option value="Pending">Pending</option>
                    <option value="Overdue">Overdue</option>
                  </select>
                </div>
                <div>
                  <label className="block text-slate-700 font-semibold mb-1">Initial Attendance %</label>
                  <input
                    type="text"
                    value={formData.attendance}
                    onChange={(e) => setFormData({ ...formData, attendance: e.target.value })}
                    placeholder="100%"
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 p-2.5 text-slate-900 focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-700 font-semibold mb-1">Student Status</label>
                  <select
                    value={formData.status || 'Active'}
                    onChange={(e) => {
                      const nextStatus = e.target.value
                      setFormData({
                        ...formData,
                        status: nextStatus,
                        accountStatus: nextStatus === 'Deactivated' ? 'Deactivated' : formData.accountStatus || 'Active',
                      })
                    }}
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 p-2.5 text-slate-900 focus:outline-none"
                  >
                    <option value="Active">Active</option>
                    <option value="Inactive">Inactive</option>
                    <option value="Deactivated">Deactivated</option>
                  </select>
                </div>
                <div>
                  <label className="block text-slate-700 font-semibold mb-1">Portal Login Access</label>
                  <select
                    value={formData.accountStatus || 'Active'}
                    onChange={(e) => setFormData({ ...formData, accountStatus: e.target.value })}
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 p-2.5 text-slate-900 focus:outline-none"
                  >
                    <option value="Active">Active (Allowed)</option>
                    <option value="Deactivated">Deactivated (Blocked)</option>
                  </select>
                </div>
              </div>

              <StudentExtendedFields
                formData={formData}
                setFormData={setFormData}
                open={showExtendedFields}
                onToggle={() => setShowExtendedFields((v) => !v)}
              />

              <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={closeAddModal}
                  className="rounded-xl border border-slate-200 px-4 py-2 font-semibold text-slate-600 hover:bg-slate-50 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isTargetSectionFull}
                  className="rounded-xl bg-forest px-5 py-2 font-bold text-cream hover:bg-forest/90 shadow-xs disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  Save Student
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* EDIT STUDENT DIALOG BOX */}
      {editingStudent && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4 animate-fade-overlay">
          <div className="w-full max-w-lg max-h-[92vh] overflow-y-auto rounded-3xl border border-slate-200 bg-white p-6 shadow-2xl space-y-4 animate-modal-pop">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="font-display text-xl font-bold text-slate-900">
                Edit Student Details: {editingStudent.name}
              </h3>
              <button
                type="button"
                onClick={() => setEditingStudent(null)}
                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleEditStudent} className="space-y-3 text-xs">
              <div>
                <label className="block text-slate-700 font-semibold mb-1">School Branch *</label>
                <select
                  required
                  value={formData.branchId}
                  onChange={(e) => handleFormBranchChange(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 p-2.5 text-slate-900 focus:border-emerald-600 focus:bg-white focus:outline-none"
                >
                  <option value="">Select a branch</option>
                  {realBranches.map((branch) => (
                    <option key={branch.id} value={String(branch.id)}>
                      {branch.name}{branch.code ? ` (${branch.code})` : ''}
                    </option>
                  ))}
                </select>
              </div>
              <div className="grid grid-cols-3 gap-3">
                <div className="col-span-3 sm:col-span-1">
                  <label className="block text-slate-700 font-semibold mb-1">Student Full Name *</label>
                  <input
                    type="text"
                    required
                    value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 p-2.5 text-slate-900 focus:border-emerald-600 focus:bg-white focus:outline-none"
                  />
                </div>
                <div className="col-span-2 sm:col-span-1">
                  <label className="block text-slate-700 font-semibold mb-1">Admission No *</label>
                  <input
                    type="text"
                    required
                    value={formData.admissionNo || ''}
                    onChange={(e) => setFormData({ ...formData, admissionNo: e.target.value })}
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 p-2.5 text-slate-900 font-mono focus:border-emerald-600 focus:bg-white focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-slate-700 font-semibold mb-1">Roll No</label>
                  <input
                    type="text"
                    value={formData.rollNo}
                    onChange={(e) => setFormData({ ...formData, rollNo: e.target.value })}
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 p-2.5 text-slate-900 focus:border-emerald-600 focus:bg-white focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block text-slate-700 font-semibold mb-1">Student Photo</label>
                <input
                  type="file"
                  accept="image/*"
                  onChange={handlePhotoFileChange}
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 p-2.5 text-slate-700"
                />
                {formData.studentPhoto && (
                  <div className="mt-2 flex items-center gap-3">
                    <img src={formData.studentPhoto} alt="Student preview" className="h-16 w-16 rounded-xl object-cover border border-slate-200" />
                    <button
                      type="button"
                      onClick={() => setFormData((current) => ({ ...current, studentPhoto: '' }))}
                      className="text-[11px] font-semibold text-rose-600 hover:underline cursor-pointer"
                    >
                      Remove Photo
                    </button>
                  </div>
                )}
              </div>

              {studentsLoadError && <p role="alert" className="rounded-lg bg-rose-50 p-2 text-rose-700">{studentsLoadError}</p>}

              <StudentAcademicFields
                branchObj={formBranchObj}
                availableClasses={availableFormClasses}
                availableSections={availableFormSections}
                formData={formData}
                academicLoading={academicLoading}
                editingStudent={editingStudent}
                selectedSectionInfo={selectedSectionInfo}
                isTargetSectionFull={isTargetSectionFull}
                onClassChange={handleFormClassChange}
                onSectionChange={handleFormSectionChange}
                onGenderChange={(gender) => setFormData({ ...formData, gender })}
              />

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-700 font-semibold mb-1">Guardian Name</label>
                  <input
                    type="text"
                    required
                    value={formData.parentName}
                    onChange={(e) => setFormData({ ...formData, parentName: e.target.value })}
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 p-2.5 text-slate-900 focus:border-emerald-600 focus:bg-white focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-slate-700 font-semibold mb-1">Contact Phone (10 digits)</label>
                  <input
                    type="tel"
                    inputMode="numeric"
                    maxLength={10}
                    pattern="[0-9]{10}"
                    title="Enter a valid 10-digit mobile number"
                    placeholder="9842100000"
                    required
                    value={formData.contact}
                    onChange={(e) => setFormData({ ...formData, contact: sanitizeMobile10Digits(e.target.value) })}
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 p-2.5 text-slate-900 font-mono focus:border-emerald-600 focus:bg-white focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block text-slate-700 font-semibold mb-1">Fee Status</label>
                  <select
                    value={formData.feeStatus}
                    onChange={(e) => setFormData({ ...formData, feeStatus: e.target.value })}
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 p-2.5 text-slate-900 focus:outline-none"
                  >
                    <option value="Paid">Paid</option>
                    <option value="Pending">Pending</option>
                    <option value="Overdue">Overdue</option>
                  </select>
                </div>
                <div>
                  <label className="block text-slate-700 font-semibold mb-1">Academic Year</label>
                  <input
                    type="text"
                    placeholder="e.g. 2026-2027"
                    value={formData.academicYear || ''}
                    onChange={(e) => setFormData({ ...formData, academicYear: e.target.value })}
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 p-2.5 text-slate-900 focus:border-emerald-600 focus:bg-white focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-slate-700 font-semibold mb-1">Attendance Record</label>
                  <input
                    type="text"
                    value={formData.attendance}
                    onChange={(e) => setFormData({ ...formData, attendance: e.target.value })}
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 p-2.5 text-slate-900 focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-700 font-semibold mb-1">Student Status</label>
                  <select
                    value={formData.status || 'Active'}
                    onChange={(e) => {
                      const nextStatus = e.target.value
                      setFormData({
                        ...formData,
                        status: nextStatus,
                        accountStatus: nextStatus === 'Deactivated' ? 'Deactivated' : formData.accountStatus || 'Active',
                      })
                    }}
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 p-2.5 text-slate-900 focus:outline-none"
                  >
                    <option value="Active">Active</option>
                    <option value="Inactive">Inactive</option>
                    <option value="Deactivated">Deactivated</option>
                  </select>
                </div>
                <div>
                  <label className="block text-slate-700 font-semibold mb-1">Portal Login Access</label>
                  <select
                    value={formData.accountStatus || 'Active'}
                    onChange={(e) => setFormData({ ...formData, accountStatus: e.target.value })}
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 p-2.5 text-slate-900 focus:outline-none"
                  >
                    <option value="Active">Active (Allowed)</option>
                    <option value="Deactivated">Deactivated (Blocked)</option>
                  </select>
                </div>
              </div>

              <StudentExtendedFields
                formData={formData}
                setFormData={setFormData}
                open={showExtendedFields}
                onToggle={() => setShowExtendedFields((v) => !v)}
              />

              <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setEditingStudent(null)}
                  className="rounded-xl border border-slate-200 px-4 py-2 font-semibold text-slate-600 hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isTargetSectionFull}
                  className="rounded-xl bg-forest px-5 py-2 font-bold text-cream hover:bg-forest/90 shadow-xs disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  Update Student
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* BULK PROMOTE / TRANSFER MODAL */}
      {showPromoteModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4 animate-fade-overlay">
          <div className="w-full max-w-md rounded-3xl border border-slate-200 bg-white p-6 shadow-2xl space-y-4 animate-modal-pop">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div className="flex items-center gap-2">
                <ArrowRightLeft className="h-5 w-5 text-emerald-700" />
                <h3 className="font-display text-lg font-bold text-slate-900">
                  Promote / Transfer ({selectedIds.length})
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setShowPromoteModal(false)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700 cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <form onSubmit={handleBulkPromote} className="space-y-3 text-xs">
              <div>
                <label className="block text-slate-700 font-semibold mb-1">Target Campus *</label>
                <select
                  required
                  value={promoteForm.targetBranchId}
                  onChange={(e) =>
                    setPromoteForm((f) => ({
                      ...f,
                      targetBranchId: e.target.value,
                      targetClassId: '',
                      targetClass: '',
                      targetSectionId: '',
                      targetSection: '',
                    }))
                  }
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 p-2.5 text-slate-900 focus:outline-none"
                >
                  <option value="">Select target branch</option>
                  {realBranches.map((b) => (
                    <option key={b.id} value={String(b.id)}>{b.name} ({b.code})</option>
                  ))}
                </select>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-700 font-semibold mb-1">Target Class *</label>
                  <select
                    required
                    value={promoteForm.targetClassId}
                    onChange={(e) => {
                      const cls = promoteClasses.find((c) => String(c.id) === e.target.value)
                      setPromoteForm((f) => ({
                        ...f,
                        targetClassId: cls ? String(cls.id) : '',
                        targetClass: cls ? cls.name : '',
                        targetSectionId: '',
                        targetSection: '',
                      }))
                    }}
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 p-2.5 text-slate-900 focus:outline-none"
                  >
                    <option value="">Select class</option>
                    {promoteClasses.map((c) => (
                      <option key={c.id} value={String(c.id)}>{c.name}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-slate-700 font-semibold mb-1">Target Section *</label>
                  <select
                    required
                    value={promoteForm.targetSectionId}
                    onChange={(e) => {
                      const sec = promoteSections.find((s) => String(s.id) === e.target.value)
                      setPromoteForm((f) => ({
                        ...f,
                        targetSectionId: sec ? String(sec.id) : '',
                        targetSection: sec ? sec.name : '',
                      }))
                    }}
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 p-2.5 text-slate-900 focus:outline-none"
                  >
                    <option value="">Select section</option>
                    {promoteSections.map((s) => (
                      <option key={s.id} value={String(s.id)}>
                        {s.name} ({s.available} left)
                      </option>
                    ))}
                  </select>
                </div>
              </div>
              <div>
                <label className="block text-slate-700 font-semibold mb-1">Academic Year</label>
                <input
                  type="text"
                  value={promoteForm.academicYear}
                  onChange={(e) => setPromoteForm((f) => ({ ...f, academicYear: e.target.value }))}
                  placeholder="2026-2027"
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 p-2.5 text-slate-900 focus:outline-none"
                />
              </div>
              <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setShowPromoteModal(false)}
                  className="rounded-xl border border-slate-200 px-4 py-2 font-semibold text-slate-600 hover:bg-slate-50 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={bulkProcessing}
                  className="rounded-xl bg-forest px-5 py-2 font-bold text-cream hover:bg-forest/90 shadow-xs disabled:opacity-50 cursor-pointer"
                >
                  {bulkProcessing ? 'Updating...' : 'Apply Promotion'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* BULK CSV IMPORT MODAL */}
      {showImportModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4 animate-fade-overlay">
          <div className="w-full max-w-2xl max-h-[90vh] overflow-y-auto rounded-3xl border border-slate-200 bg-white p-6 shadow-2xl space-y-4 animate-modal-pop">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div className="flex items-center gap-2">
                <Upload className="h-5 w-5 text-emerald-700" />
                <h3 className="font-display text-lg font-bold text-slate-900">
                  Bulk Import Students (CSV)
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setShowImportModal(false)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700 cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="space-y-3 text-xs">
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200 bg-slate-50 p-3">
                <p className="text-slate-600">
                  Upload a CSV with active class/section names matching Academic Management.
                </p>
                <button
                  type="button"
                  onClick={downloadCsvTemplate}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-300 bg-white px-3 py-1.5 font-bold text-emerald-800 hover:bg-emerald-50 cursor-pointer"
                >
                  <Download className="h-3.5 w-3.5" />
                  Download Sample CSV
                </button>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-700 font-semibold mb-1">Target Campus *</label>
                  <select
                    value={importBranchId}
                    onChange={(e) => setImportBranchId(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 p-2.5 text-slate-900 focus:outline-none"
                  >
                    <option value="">Select branch</option>
                    {realBranches.map((b) => (
                      <option key={b.id} value={String(b.id)}>{b.name} ({b.code})</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-slate-700 font-semibold mb-1">CSV File *</label>
                  <input
                    type="file"
                    accept=".csv,text/csv"
                    onChange={handleCsvFileSelect}
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 p-2 text-slate-700"
                  />
                </div>
              </div>
              {importRows.length > 0 && (
                <div className="rounded-xl border border-slate-200 overflow-hidden">
                  <div className="bg-slate-50 px-3 py-2 font-bold text-slate-700 border-b border-slate-200">
                    Preview ({importRows.length} row(s) ready)
                  </div>
                  <div className="max-h-44 overflow-auto">
                    <table className="w-full text-left text-[11px]">
                      <thead className="bg-slate-50 text-slate-500 border-b border-slate-100">
                        <tr>
                          <th className="p-2">Adm No</th>
                          <th className="p-2">Name</th>
                          <th className="p-2">Class</th>
                          <th className="p-2">Section</th>
                          <th className="p-2">Phone</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {importRows.slice(0, 25).map((r, idx) => (
                          <tr key={idx}>
                            <td className="p-2 font-mono">{r.admissionNo}</td>
                            <td className="p-2 font-semibold">{r.name}</td>
                            <td className="p-2">{r.class}</td>
                            <td className="p-2">{r.section}</td>
                            <td className="p-2 font-mono">{r.contact}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}
              {importSummary && (
                <div className={`rounded-xl border p-3 space-y-1 ${importSummary.importedCount ? 'border-emerald-200 bg-emerald-50 text-emerald-900' : 'border-rose-200 bg-rose-50 text-rose-800'}`}>
                  <p className="font-bold">
                    {importSummary.importedCount
                      ? `Imported ${importSummary.importedCount} student(s) • Skipped ${importSummary.skippedCount || 0}`
                      : importSummary.message || 'Import could not complete'}
                  </p>
                  {Array.isArray(importSummary.errors) && importSummary.errors.length > 0 && (
                    <ul className="list-disc pl-4 text-[11px] space-y-0.5 max-h-24 overflow-y-auto">
                      {importSummary.errors.slice(0, 10).map((err, i) => (
                        <li key={i}>Row {err.rowNumber} ({err.admissionNo || 'no-id'}): {err.message}</li>
                      ))}
                    </ul>
                  )}
                </div>
              )}
              <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setShowImportModal(false)}
                  className="rounded-xl border border-slate-200 px-4 py-2 font-semibold text-slate-600 hover:bg-slate-50 cursor-pointer"
                >
                  Close
                </button>
                <button
                  type="button"
                  disabled={!importBranchId || !importRows.length || bulkProcessing}
                  onClick={handleBulkImportSubmit}
                  className="rounded-xl bg-forest px-5 py-2 font-bold text-cream hover:bg-forest/90 shadow-xs disabled:opacity-50 cursor-pointer"
                >
                  {bulkProcessing ? 'Importing...' : `Import ${importRows.length || ''} Students`}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* DELETE CONFIRMATION DIALOG BOX */}
      {deletingStudent && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4 animate-fade-overlay">
          <div className="w-full max-w-sm rounded-3xl border border-slate-200 bg-white p-6 shadow-2xl space-y-4 animate-modal-pop text-center">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-rose-50 text-rose-600">
              <Trash2 className="h-6 w-6" />
            </div>
            <div>
              <h3 className="font-display text-lg font-bold text-slate-900">
                Delete Student?
              </h3>
              <p className="text-xs text-slate-500 mt-1">
                Are you sure you want to delete <strong>{deletingStudent.name}</strong> ({deletingStudent.admissionNo || deletingStudent.id})? This action cannot be undone.
              </p>
            </div>

            <div className="flex items-center justify-center gap-2.5 pt-2">
              <button
                type="button"
                onClick={() => setDeletingStudent(null)}
                className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-50 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={confirmDelete}
                className="rounded-xl bg-rose-600 px-5 py-2 text-xs font-bold text-white shadow-xs hover:bg-rose-700 cursor-pointer"
              >
                Yes, Delete
              </button>
            </div>
          </div>
        </div>
      )}

      {/* VIEW FULL ROLE-SCOPED STUDENT DETAILS POPUP */}
      {activeModalStudent && (
        <StudentDetailsModal
          studentId={activeModalStudent.id || activeModalStudent.admissionNo}
          initialStudent={activeModalStudent}
          onClose={() => setActiveModalStudent(null)}
          renderFooterActions={(details, stu) => (
            <>
              {details?.visibility?.adminMeta && (
                <button
                  type="button"
                  onClick={() => handleToggleDeactivate(activeModalStudent)}
                  className={`inline-flex items-center gap-1.5 rounded-xl border px-4 py-2 text-xs font-bold cursor-pointer ${
                    activeModalStudent.status === 'Deactivated' || activeModalStudent.accountStatus === 'Deactivated'
                      ? 'border-emerald-300 bg-emerald-50 text-emerald-800 hover:bg-emerald-100'
                      : 'border-amber-300 bg-amber-50 text-amber-800 hover:bg-amber-100'
                  }`}
                >
                  <Power className="h-3.5 w-3.5" />
                  {activeModalStudent.status === 'Deactivated' || activeModalStudent.accountStatus === 'Deactivated'
                    ? 'Activate Student'
                    : 'Deactivate Student'}
                </button>
              )}
              {details?.visibility?.idCard && (
                <button
                  type="button"
                  onClick={() => openPrintableStudentIdCard({ ...activeModalStudent, ...stu }, stu?.branchName || activeModalStudent.branchCode)}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-300 bg-emerald-50 px-4 py-2 text-xs font-bold text-emerald-800 hover:bg-emerald-100 cursor-pointer"
                >
                  <Printer className="h-3.5 w-3.5" />
                  Print ID Card
                </button>
              )}
            </>
          )}
        />
      )}
    </div>
  )
}
