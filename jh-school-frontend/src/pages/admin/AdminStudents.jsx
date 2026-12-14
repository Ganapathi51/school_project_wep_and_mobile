import { useEffect, useMemo, useState } from 'react'
import { useOutletContext, useSearchParams } from 'react-router-dom'
import {
  ChevronLeft,
  ChevronRight,
  Edit2,
  Eye,
  GraduationCap,
  Plus,
  Power,
  RotateCcw,
  Search,
  Trash2,
  X,
} from 'lucide-react'
import { adminBranches } from '../../data/adminData'
import { directoryStatuses } from '../../data/studentDirectoryData'
import { invalidateAcademicStore } from './academic/academicStore'
import { isValidMobile10Digits, parseJsonResponse, sanitizeMobile10Digits } from '../../lib/utils'

const PAGE_SIZE = 8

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
        <p className="text-[11px] font-medium text-amber-700 bg-amber-50 border border-amber-200 rounded-lg px-2.5 py-1.5">
          No active classes have been created for this branch in Academic Management yet.
        </p>
      )}
      {formData.classId && !isLegacyClass && !academicLoading && availableSections.length === 0 && (
        <p className="text-[11px] font-medium text-amber-700 bg-amber-50 border border-amber-200 rounded-lg px-2.5 py-1.5">
          No sections exist for the selected class. Add sections in Academic Management.
        </p>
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

  // Directory filters
  const [searchTerm, setSearchTerm] = useState('')
  const [branchFilter, setBranchFilter] = useState(selectedBranch)
  const [classFilter, setClassFilter] = useState('All')
  const [sectionFilter, setSectionFilter] = useState('All')
  const [statusFilter, setStatusFilter] = useState('All')
  const [page, setPage] = useState(1)

  // Modals state
  const [showAddModal, setShowAddModal] = useState(false)
  const [editingStudent, setEditingStudent] = useState(null)
  const [deletingStudent, setDeletingStudent] = useState(null)
  const [activeModalStudent, setActiveModalStudent] = useState(null)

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
  }, [searchTerm, branchFilter, classFilter, sectionFilter, statusFilter])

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
    rollNo: '',
    name: '',
    gender: 'Male',
    classId: '',
    class: '',
    sectionId: '',
    section: '',
    parentName: '',
    contact: '',
    feeStatus: 'Pending',
    attendance: '100%',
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
    setFormData({
      id: '',
      branchId: '',
      rollNo: '',
      name: '',
      gender: 'Male',
      classId: '',
      class: '',
      sectionId: '',
      section: '',
      parentName: '',
      contact: '',
      feeStatus: 'Pending',
      attendance: '100%',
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
    const cleanAdm = formData.rollNo.trim().toLowerCase()
    const cleanContact = String(formData.contact || '').trim()
    const duplicate = students.find((s) => {
      if (String(s.branchId || '') !== branchId) return false
      if (String(s.admissionNo || '').trim().toLowerCase() === cleanAdm) return true
      const sameName = String(s.name || '').trim().toLowerCase() === cleanName
      const sameContact = cleanContact && String(s.contact || '').trim() === cleanContact
      const sameClassRoll =
        String(s.class || '').trim().toLowerCase() === String(formData.class || '').trim().toLowerCase() &&
        String(s.section || '').trim().toLowerCase() === String(formData.section || '').trim().toLowerCase() &&
        String(s.rollNo || '').trim().toLowerCase() === cleanAdm
      return sameName && (sameContact || sameClassRoll)
    })
    if (duplicate) {
      setStudentsLoadError(`Student "${duplicate.name}" (${duplicate.admissionNo}) already exists in ${branch.name}.`)
      return
    }
    const newStudent = {
      ...formData,
      id: newId,
      admissionNo: formData.rollNo.trim(),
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
    const updatedRecord = {
      ...editingStudent,
      ...formData,
      classId: editingLegacyUnchanged ? '' : formData.classId,
      sectionId: editingLegacyUnchanged ? '' : formData.sectionId,
      class: editingLegacyUnchanged ? editingStudent.class : formData.class,
      section: editingLegacyUnchanged ? editingStudent.section : formData.section,
      admissionNo: (formData.admissionNo || editingStudent.admissionNo || formData.rollNo || editingStudent.id).trim(),
      branchId: formData.branchId || editingStudent.branchId || '1',
      branchCode: formData.branchCode || editingStudent.branchCode || 'JH-MAIN',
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
      setEditingStudent(null)
    } catch (error) {
      setStudentsLoadError(error.message)
      refreshAcademicOptions(selectedBranch)
    }
  }

  const startEdit = (student) => {
    setStudentsLoadError('')
    refreshAcademicOptions(selectedBranch)
    setEditingStudent(student)
    const branchId = String(student.branchId || '')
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
      rollNo: student.rollNo,
      name: student.name,
      gender: student.gender,
      classId: matchedClass ? String(matchedClass.id) : (isLegacyUnmapped ? '__legacy__' : ''),
      class: matchedClass ? matchedClass.name : (student.class || ''),
      sectionId: matchedSection ? String(matchedSection.id) : (isLegacyUnmapped ? '__legacy__' : ''),
      section: matchedSection ? matchedSection.name : (isLegacyUnmapped ? student.section : ''),
      parentName: student.parentName,
      contact: sanitizeMobile10Digits(student.contact),
      feeStatus: student.feeStatus,
      attendance: student.attendance,
      status: student.status === 'Approved' ? 'Active' : (student.status || 'Active'),
      accountStatus: student.accountStatus || 'Active',
      academicYear: student.academicYear || '2026-2027',
      branchId: student.branchId || '1',
      branchCode: student.branchCode || 'JH-MAIN',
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
    return students.filter((student) => {
      const matchesSearch =
        !query ||
        student.name.toLowerCase().includes(query) ||
        student.admissionNo.toLowerCase().includes(query) ||
        student.id.toLowerCase().includes(query)
      const matchesBranch = branchFilter === 'all' || String(student.branchId) === String(branchFilter)
      const matchesClass = classFilter === 'All' || student.class === classFilter
      const matchesSection = sectionFilter === 'All' || student.section === sectionFilter
      const matchesStatus = statusFilter === 'All' || student.status === statusFilter
      return matchesSearch && matchesBranch && matchesClass && matchesSection && matchesStatus
    })
  }, [students, searchTerm, branchFilter, classFilter, sectionFilter, statusFilter])

  const totalPages = Math.max(1, Math.ceil(filteredStudents.length / PAGE_SIZE))
  const currentPage = Math.min(page, totalPages)
  const startIndex = (currentPage - 1) * PAGE_SIZE
  const pageStudents = filteredStudents.slice(startIndex, startIndex + PAGE_SIZE)
  const visibleFrom = filteredStudents.length === 0 ? 0 : startIndex + 1
  const visibleTo = Math.min(startIndex + PAGE_SIZE, filteredStudents.length)

  const hasActiveFilters =
    searchTerm !== '' ||
    branchFilter !== selectedBranch ||
    classFilter !== 'All' ||
    sectionFilter !== 'All' ||
    statusFilter !== 'All' ||
    page !== 1

  const resetFilters = () => {
    setSearchTerm('')
    setBranchFilter(selectedBranch)
    setClassFilter('All')
    setSectionFilter('All')
    setStatusFilter('All')
    setPage(1)
  }

  const stats = {
    total: students.length,
    active: students.filter((s) => s.status === 'Active').length,
    inactive: students.filter((s) => s.status === 'Inactive').length,
    deactivated: students.filter((s) => s.accountStatus === 'Deactivated').length,
  }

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
              setStudentsLoadError('')
              refreshAcademicOptions(selectedBranch)
              setFormData({
                id: '',
                branchId: selectedBranch === 'all' ? '' : String(selectedBranch),
                rollNo: `${students.length + 101}`,
                name: '',
                gender: 'Male',
                classId: '',
                class: '',
                sectionId: '',
                section: '',
                parentName: '',
                contact: '',
                feeStatus: 'Paid',
                attendance: '100%',
                status: 'Active',
                accountStatus: 'Active',
                studentPhoto: '',
              })
              setShowAddModal(true)
            }}
            className="inline-flex items-center gap-2 rounded-xl bg-forest px-4 py-2 text-xs font-bold text-cream shadow-xs hover:bg-forest/90 transition-colors"
          >
            <Plus className="h-4 w-4 text-gold" />
            <span>Add Student</span>
          </button>
        </div>
      </div>

      {/* Summary Strip */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            <div className="rounded-2xl border border-slate-200/90 bg-white p-3.5 shadow-xs">
              <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Total Students</p>
              <p className="mt-1 text-xl font-bold text-slate-900">{stats.total}</p>
            </div>
            <div className="rounded-2xl border border-slate-200/90 bg-white p-3.5 shadow-xs">
              <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Active</p>
              <p className="mt-1 text-xl font-bold text-emerald-700">{stats.active}</p>
            </div>
            <div className="rounded-2xl border border-slate-200/90 bg-white p-3.5 shadow-xs">
              <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Inactive</p>
              <p className="mt-1 text-xl font-bold text-slate-700">{stats.inactive}</p>
            </div>
            <div className="rounded-2xl border border-slate-200/90 bg-white p-3.5 shadow-xs">
              <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Login Deactivated</p>
              <p className="mt-1 text-xl font-bold text-rose-600">{stats.deactivated}</p>
            </div>
          </div>

          {/* Search & Filters */}
          <div className="rounded-2xl border border-slate-200/90 bg-white p-4 shadow-xs space-y-3">
            <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
              <div className="relative flex-1 lg:max-w-md">
                <Search className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  type="text"
                  placeholder="Search by student name or admission number..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 bg-slate-50/70 py-2 pl-10 pr-4 text-xs text-slate-900 placeholder:text-slate-400 focus:border-emerald-600 focus:bg-white focus:outline-none"
                />
              </div>

              <button
                type="button"
                onClick={resetFilters}
                disabled={!hasActiveFilters}
                className="inline-flex items-center justify-center gap-1.5 self-start rounded-xl border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-600 transition-colors hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40 lg:self-auto"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                Reset
              </button>
            </div>

            <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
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
            </div>
          </div>

          {/* Directory Table */}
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

            <div className="overflow-x-auto">
              <table className="w-full min-w-[1000px] text-left text-xs">
                <thead className="border-b border-slate-200 bg-slate-50 text-[10px] font-bold uppercase tracking-wider text-slate-500">
                  <tr>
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
                      <td colSpan="9" className="py-14 text-center">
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
                      <tr key={s.id} className="hover:bg-slate-50/80 transition-colors">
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
                          <p className="font-semibold text-slate-900">{s.name}</p>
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
              <div className="grid grid-cols-2 gap-3">
                <div>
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
                <div>
                  <label className="block text-slate-700 font-semibold mb-1">Roll Number *</label>
                  <input
                    type="text"
                    required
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
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-700 font-semibold mb-1">Student Full Name</label>
                  <input
                    type="text"
                    required
                    value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 p-2.5 text-slate-900 focus:border-emerald-600 focus:bg-white focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-slate-700 font-semibold mb-1">Roll Number</label>
                  <input
                    type="text"
                    required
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

      {/* VIEW DETAILS & ID CARD PREVIEW MODAL */}
      {activeModalStudent && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4 animate-fade-overlay">
          <div className="w-full max-w-lg rounded-3xl border border-slate-200 bg-white p-6 shadow-2xl space-y-5 animate-modal-pop">
            <div className="flex items-center justify-between border-b border-slate-100 pb-4">
              <div className="flex items-center gap-3">
                {activeModalStudent.studentPhoto ? (
                  <img src={activeModalStudent.studentPhoto} alt={`${activeModalStudent.name} student`} className="h-12 w-12 rounded-2xl object-cover" />
                ) : (
                  <div className={`flex h-12 w-12 items-center justify-center rounded-2xl font-bold text-base ${activeModalStudent.avatarColor}`}>
                    {activeModalStudent.name.charAt(0)}
                  </div>
                )}
                <div>
                  <h3 className="font-display text-xl font-bold text-slate-900">
                    {activeModalStudent.name}
                  </h3>
                  <p className="text-xs text-emerald-800 font-mono font-semibold">
                    {activeModalStudent.admissionNo} &bull; Roll: {activeModalStudent.rollNo}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setActiveModalStudent(null)}
                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="grid grid-cols-2 gap-3 text-xs">
              <div className="rounded-xl border border-slate-100 bg-slate-50 p-3 space-y-1">
                <p className="text-[10px] text-slate-400 uppercase font-bold">Class &amp; Section</p>
                <p className="font-semibold text-slate-900">{activeModalStudent.class} - {activeModalStudent.section}</p>
              </div>
              <div className="rounded-xl border border-slate-100 bg-slate-50 p-3 space-y-1">
                <p className="text-[10px] text-slate-400 uppercase font-bold">Gender</p>
                <p className="font-semibold text-slate-900">{activeModalStudent.gender}</p>
              </div>
              <div className="rounded-xl border border-slate-100 bg-slate-50 p-3 space-y-1">
                <p className="text-[10px] text-slate-400 uppercase font-bold">Guardian / Father</p>
                <p className="font-semibold text-slate-900">{activeModalStudent.parentName}</p>
              </div>
              <div className="rounded-xl border border-slate-100 bg-slate-50 p-3 space-y-1">
                <p className="text-[10px] text-slate-400 uppercase font-bold">Contact Number</p>
                <p className="font-semibold text-slate-900">{activeModalStudent.contact}</p>
              </div>
              <div className="rounded-xl border border-slate-100 bg-slate-50 p-3 space-y-1">
                <p className="text-[10px] text-slate-400 uppercase font-bold">Fee Account</p>
                <p className="font-bold text-emerald-800">{activeModalStudent.feeStatus}</p>
              </div>
              <div className="rounded-xl border border-slate-100 bg-slate-50 p-3 space-y-1">
                <p className="text-[10px] text-slate-400 uppercase font-bold">Attendance Record</p>
                <p className="font-bold text-emerald-700">{activeModalStudent.attendance} Present</p>
              </div>
              <div className="rounded-xl border border-slate-100 bg-slate-50 p-3 space-y-1">
                <p className="text-[10px] text-slate-400 uppercase font-bold">Branch</p>
                <p className="font-semibold text-slate-900">{activeModalStudent.branchCode}</p>
              </div>
              <div className="rounded-xl border border-slate-100 bg-slate-50 p-3 space-y-1">
                <p className="text-[10px] text-slate-400 uppercase font-bold">Status</p>
                <p className={`font-bold ${activeModalStudent.status === 'Active' ? 'text-emerald-700' : 'text-slate-600'}`}>
                  {activeModalStudent.status} &bull; Login {activeModalStudent.accountStatus}
                </p>
              </div>
            </div>

            <div className="rounded-2xl border-2 border-dashed border-emerald-300 bg-emerald-50/50 p-4">
              <div className="flex items-center justify-between border-b border-emerald-200 pb-2">
                <span className="text-[10px] font-bold text-emerald-800 uppercase">JH SCHOOL OFFICIAL ID CARD</span>
                <span className="text-[10px] font-mono text-emerald-700">2026–2027</span>
              </div>
              <div className="mt-3 flex items-center gap-3">
                <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-xl bg-forest text-gold font-bold text-lg">
                  {activeModalStudent.name.charAt(0)}
                </div>
                <div className="text-xs space-y-0.5">
                  <p className="font-bold text-slate-900">{activeModalStudent.name}</p>
                  <p className="text-slate-600">Class: {activeModalStudent.class} ({activeModalStudent.section})</p>
                  <p className="text-slate-600">ID: {activeModalStudent.admissionNo}</p>
                </div>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-end gap-2.5 pt-2 border-t border-slate-100">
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
              <button
                type="button"
                onClick={() => alert(`Printing official laminated ID Card for ${activeModalStudent.name}...`)}
                className="rounded-xl border border-emerald-300 bg-emerald-50 px-4 py-2 text-xs font-bold text-emerald-800 hover:bg-emerald-100"
              >
                Print ID Card
              </button>
              <button
                type="button"
                onClick={() => setActiveModalStudent(null)}
                className="rounded-xl bg-forest px-4 py-2 text-xs font-semibold text-cream hover:bg-forest/90"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
