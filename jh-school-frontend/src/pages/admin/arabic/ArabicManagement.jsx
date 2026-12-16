import { useCallback, useEffect, useMemo, useState } from 'react'
import { useLocation, useNavigate, useOutletContext } from 'react-router-dom'
import {
  ArrowRightLeft,
  BookOpen,
  CheckCircle2,
  Eye,
  History,
  Layers,
  LayoutDashboard,
  Loader2,
  Pencil,
  Power,
  ShieldCheck,
  Trash2,
  UserCheck,
  UserPlus,
  Users,
} from 'lucide-react'
import { arabicApi, normalizeYearParam } from '../../../data/arabicStore'
import { StudentDetailsModal } from '../../../components/StudentDetailsModal'
import {
  ConfirmDialog,
  EmptyState,
  Field,
  Modal,
  PageHeader,
  Panel,
  Pill,
  SearchBox,
  StatusBadge,
  SummaryCard,
  Tabs,
  ToastHost,
  inputClass,
  selectClass,
  useToast,
} from '../academic/AcademicUI'

const TAB_ROUTES = {
  dashboard: '/admin/arabic',
  classes: '/admin/arabic/classes',
  sections: '/admin/arabic/sections',
  staff: '/admin/arabic/staff',
  allocate: '/admin/arabic/allocate',
  history: '/admin/arabic/history',
}

function resolveTabFromPath(pathname) {
  if (pathname.startsWith('/admin/arabic/classes')) return 'classes'
  if (pathname.startsWith('/admin/arabic/sections')) return 'sections'
  if (pathname.startsWith('/admin/arabic/staff')) return 'staff'
  if (pathname.startsWith('/admin/arabic/allocate')) return 'allocate'
  if (pathname.startsWith('/admin/arabic/history')) return 'history'
  return 'dashboard'
}

export function ArabicManagement() {
  const outletCtx = useOutletContext() || {}
  const { currentUser, selectedBranch = 'all', selectedSession = '2026-2027' } = outletCtx
  const location = useLocation()
  const navigate = useNavigate()
  const { toast, notify, clearToast } = useToast()

  const isStaffPortal = currentUser?.role === 'arabic_staff'
  const isAdmin = currentUser?.role === 'super_admin' || currentUser?.role === 'admin'
  const academicYear = useMemo(() => normalizeYearParam(selectedSession), [selectedSession])

  const activeTab = useMemo(() => {
    const t = resolveTabFromPath(location.pathname)
    if (isStaffPortal && t === 'staff') return 'dashboard'
    return t
  }, [location.pathname, isStaffPortal])

  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [dashboardData, setDashboardData] = useState(null)
  const [classes, setClasses] = useState([])
  const [sections, setSections] = useState([])
  const [staffDirectory, setStaffDirectory] = useState([])
  const [staffAssignments, setStaffAssignments] = useState([])
  const [allocations, setAllocations] = useState([])
  const [availableStudents, setAvailableStudents] = useState([])
  const [academicFilters, setAcademicFilters] = useState({ classes: [], sectionsByClass: {} })
  const [historyRows, setHistoryRows] = useState([])

  // Local filter states
  const [searchQuery, setSearchQuery] = useState('')
  const [sectionClassFilter, setSectionClassFilter] = useState('all')
  const [allocSubTab, setAllocSubTab] = useState('assign') // 'assign' | 'allocated'
  const [acadClassFilter, setAcadClassFilter] = useState('all')
  const [acadSectionFilter, setAcadSectionFilter] = useState('all')
  const [onlyUnallocated, setOnlyUnallocated] = useState(true)
  const [selectedStudentIds, setSelectedStudentIds] = useState([])
  const [targetAssignClassId, setTargetAssignClassId] = useState('')
  const [targetAssignSectionId, setTargetAssignSectionId] = useState('')
  const [assignRemarks, setAssignRemarks] = useState('')

  const [allocFilterClassId, setAllocFilterClassId] = useState('all')
  const [allocFilterSectionId, setAllocFilterSectionId] = useState('all')
  const [allocStatusFilter, setAllocStatusFilter] = useState('Active')

  // Modals
  const [classModal, setClassModal] = useState({ open: false, editing: null })
  const [classForm, setClassForm] = useState({ branchId: '', name: '', code: '', description: '', status: 'Active' })

  const [sectionModal, setSectionModal] = useState({ open: false, editing: null })
  const [sectionForm, setSectionForm] = useState({ arabicClassId: '', name: '', code: '', capacity: '30', status: 'Active' })

  const [staffModal, setStaffModal] = useState({ open: false, editing: null })
  const [staffForm, setStaffForm] = useState({ employeeId: '', arabicClassId: '', arabicSectionId: '', academicYear: '', status: 'Active' })

  const [reassignModal, setReassignModal] = useState({ open: false, allocation: null })
  const [reassignForm, setReassignForm] = useState({ targetArabicClassId: '', targetArabicSectionId: '', remarks: '' })

  const [rosterModal, setRosterModal] = useState({ open: false, loading: false, section: null, students: [] })
  const [studentHistoryModal, setStudentHistoryModal] = useState({ open: false, loading: false, studentName: '', rows: [] })
  const [viewingStudentId, setViewingStudentId] = useState(null)
  const [confirmState, setConfirmState] = useState({ open: false, title: '', message: '', onConfirm: null })

  const campusBranches = useMemo(() => {
    const raw = dashboardData?.branches || (outletCtx.branchesList || []).filter((b) => b && b.id !== 'all')
    if (currentUser?.branchId && currentUser.branchId !== 'all') {
      return raw.filter((b) => String(b.id) === String(currentUser.branchId))
    }
    return raw
  }, [dashboardData?.branches, outletCtx.branchesList, currentUser?.branchId])

  const effectiveCreateBranch = useMemo(() => {
    if (selectedBranch && selectedBranch !== 'all') return String(selectedBranch)
    return String(campusBranches[0]?.id || '')
  }, [selectedBranch, campusBranches])

  const loadAll = useCallback(async () => {
    setLoading(true)
    try {
      const [dash, clsRes, secRes, allocRes, availRes, histRes, assignRes, dirRes] = await Promise.all([
        arabicApi.getDashboard({ branch: selectedBranch, academicYear }),
        arabicApi.getClasses({ branch: selectedBranch, academicYear }),
        arabicApi.getSections({ branch: selectedBranch, academicYear }),
        arabicApi.getAllocations({ branch: selectedBranch, academicYear, status: 'All' }),
        arabicApi.getAvailableStudents({ branch: selectedBranch, academicYear, onlyUnallocated: false }),
        arabicApi.getHistory({ branch: selectedBranch, academicYear }),
        arabicApi.getStaffAssignments({ branch: selectedBranch, academicYear }),
        isAdmin ? arabicApi.getStaffDirectory(selectedBranch) : Promise.resolve({ staff: [] }),
      ])
      setDashboardData(dash)
      setClasses(clsRes?.classes || [])
      setSections(secRes?.sections || [])
      setAllocations(allocRes?.allocations || [])
      setAvailableStudents(availRes?.students || [])
      setAcademicFilters(availRes?.academicFilterOptions || { classes: [], sectionsByClass: {} })
      setHistoryRows(histRes?.history || [])
      setStaffAssignments(assignRes?.assignments || [])
      setStaffDirectory(dirRes?.staff || [])
    } catch (error) {
      notify(error.message || 'Unable to load Arabic module data.', 'error')
    } finally {
      setLoading(false)
    }
  }, [selectedBranch, academicYear, isAdmin, notify])

  useEffect(() => {
    loadAll()
  }, [loadAll])

  // Keep target class/section synchronized with branch & available active sections
  const activeArabicClasses = useMemo(() => classes.filter((c) => c.status === 'Active'), [classes])
  const activeArabicSections = useMemo(() => sections.filter((s) => s.status === 'Active' && s.classStatus === 'Active'), [sections])

  useEffect(() => {
    if (targetAssignClassId && !activeArabicClasses.some((c) => c.id === targetAssignClassId)) {
      setTargetAssignClassId('')
      setTargetAssignSectionId('')
    }
  }, [activeArabicClasses, targetAssignClassId])

  const targetClassSections = useMemo(
    () => activeArabicSections.filter((s) => !targetAssignClassId || s.arabicClassId === targetAssignClassId),
    [activeArabicSections, targetAssignClassId],
  )

  useEffect(() => {
    if (targetAssignSectionId && !targetClassSections.some((s) => s.id === targetAssignSectionId)) {
      setTargetAssignSectionId('')
    }
  }, [targetClassSections, targetAssignSectionId])

  const selectedTargetSectionObj = useMemo(
    () => sections.find((s) => s.id === targetAssignSectionId) || null,
    [sections, targetAssignSectionId],
  )

  const handleTabChange = (key) => {
    setSearchQuery('')
    navigate(TAB_ROUTES[key] || '/admin/arabic')
  }

  // Class modal handlers
  const openCreateClass = () => {
    setClassForm({ branchId: effectiveCreateBranch, name: '', code: '', description: '', status: 'Active' })
    setClassModal({ open: true, editing: null })
  }
  const openEditClass = (cls) => {
    setClassForm({ branchId: cls.branchId, name: cls.name, code: cls.code || '', description: cls.description || '', status: cls.status })
    setClassModal({ open: true, editing: cls })
  }
  const saveClass = async (e) => {
    e.preventDefault()
    if (!classForm.branchId) {
      notify('Select a branch before creating an Arabic class.', 'error')
      return
    }
    setSaving(true)
    try {
      if (classModal.editing) {
        await arabicApi.updateClass(classModal.editing.id, classForm)
        notify(`Arabic class "${classForm.name}" updated.`)
      } else {
        await arabicApi.createClass({ ...classForm, academicYear })
        notify(`Arabic class "${classForm.name}" created.`)
      }
      setClassModal({ open: false, editing: null })
      await loadAll()
    } catch (error) {
      notify(error.message, 'error')
    } finally {
      setSaving(false)
    }
  }
  const requestDeleteClass = (cls) => {
    setConfirmState({
      open: true,
      title: 'Delete Arabic Class',
      message: `Are you sure you want to delete "${cls.name}"? Classes with sections, staff assignments, or allocations cannot be deleted.`,
      onConfirm: async () => {
        try {
          await arabicApi.deleteClass(cls.id)
          setConfirmState({ open: false, title: '', message: '', onConfirm: null })
          notify(`Arabic class "${cls.name}" deleted.`)
          await loadAll()
        } catch (error) {
          setConfirmState({ open: false, title: '', message: '', onConfirm: null })
          notify(error.message, 'error')
        }
      },
    })
  }

  // Section modal handlers
  const openCreateSection = (presetClassId = '') => {
    setSectionForm({
      arabicClassId: presetClassId || (activeArabicClasses[0]?.id || classes[0]?.id || ''),
      name: '',
      code: '',
      capacity: '30',
      status: 'Active',
    })
    setSectionModal({ open: true, editing: null })
  }
  const openEditSection = (sec) => {
    setSectionForm({
      arabicClassId: sec.arabicClassId,
      name: sec.name,
      code: sec.code || '',
      capacity: sec.capacity == null ? '' : String(sec.capacity),
      status: sec.status,
    })
    setSectionModal({ open: true, editing: sec })
  }
  const saveSection = async (e) => {
    e.preventDefault()
    setSaving(true)
    try {
      const payload = {
        ...sectionForm,
        capacity: sectionForm.capacity.trim() === '' ? null : Number(sectionForm.capacity),
      }
      if (sectionModal.editing) {
        await arabicApi.updateSection(sectionModal.editing.id, payload)
        notify(`Arabic section "${sectionForm.name}" updated.`)
      } else {
        await arabicApi.createSection(payload)
        notify(`Arabic section "${sectionForm.name}" created.`)
      }
      setSectionModal({ open: false, editing: null })
      await loadAll()
    } catch (error) {
      notify(error.message, 'error')
    } finally {
      setSaving(false)
    }
  }
  const requestDeleteSection = (sec) => {
    setConfirmState({
      open: true,
      title: 'Delete Arabic Section',
      message: `Are you sure you want to delete "${sec.className} - ${sec.name}"?`,
      onConfirm: async () => {
        try {
          await arabicApi.deleteSection(sec.id)
          setConfirmState({ open: false, title: '', message: '', onConfirm: null })
          notify(`Arabic section "${sec.name}" deleted.`)
          await loadAll()
        } catch (error) {
          setConfirmState({ open: false, title: '', message: '', onConfirm: null })
          notify(error.message, 'error')
        }
      },
    })
  }

  const openSectionRoster = async (sec) => {
    setRosterModal({ open: true, loading: true, section: sec, students: [] })
    try {
      const res = await arabicApi.getSectionStudents(sec.id, academicYear)
      setRosterModal({ open: true, loading: false, section: res.section, students: res.students || [] })
    } catch (error) {
      setRosterModal({ open: false, loading: false, section: null, students: [] })
      notify(error.message, 'error')
    }
  }

  // Staff assignment handlers
  const openCreateStaffAssign = () => {
    const firstActiveEmp = staffDirectory.find((s) => s.isActive)
    setStaffForm({
      employeeId: firstActiveEmp?.id || '',
      arabicClassId: activeArabicClasses[0]?.id || '',
      arabicSectionId: '',
      academicYear: '',
      status: 'Active',
    })
    setStaffModal({ open: true, editing: null })
  }
  const openEditStaffAssign = (assign) => {
    setStaffForm({
      employeeId: assign.employeeId,
      arabicClassId: assign.arabicClassId,
      arabicSectionId: assign.arabicSectionId || '',
      academicYear: assign.academicYear || '',
      status: assign.status,
    })
    setStaffModal({ open: true, editing: assign })
  }
  const saveStaffAssignment = async (e) => {
    e.preventDefault()
    setSaving(true)
    try {
      if (staffModal.editing) {
        await arabicApi.updateStaffAssignment(staffModal.editing.id, {
          arabicClassId: staffForm.arabicClassId,
          arabicSectionId: staffForm.arabicSectionId || null,
          academicYear: staffForm.academicYear,
          status: staffForm.status,
        })
        notify('Arabic staff assignment updated.')
      } else {
        await arabicApi.createStaffAssignment({
          employeeId: staffForm.employeeId,
          arabicClassId: staffForm.arabicClassId,
          arabicSectionId: staffForm.arabicSectionId || null,
          academicYear: staffForm.academicYear,
        })
        notify('Arabic staff assigned successfully.')
      }
      setStaffModal({ open: false, editing: null })
      await loadAll()
    } catch (error) {
      notify(error.message, 'error')
    } finally {
      setSaving(false)
    }
  }
  const requestDeleteStaffAssign = (assign) => {
    setConfirmState({
      open: true,
      title: 'Remove Staff Assignment',
      message: `Remove ${assign.employeeName} from ${assign.className} (${assign.sectionName})?`,
      onConfirm: async () => {
        try {
          await arabicApi.deleteStaffAssignment(assign.id)
          setConfirmState({ open: false, title: '', message: '', onConfirm: null })
          notify('Staff assignment removed.')
          await loadAll()
        } catch (error) {
          setConfirmState({ open: false, title: '', message: '', onConfirm: null })
          notify(error.message, 'error')
        }
      },
    })
  }

  // Available student filters for Cross-Section Grouping
  const availableSectionOptions = useMemo(() => {
    if (acadClassFilter === 'all') return []
    return academicFilters.sectionsByClass?.[acadClassFilter] || []
  }, [acadClassFilter, academicFilters])

  const filteredAvailableStudents = useMemo(() => {
    const q = searchQuery.trim().toLowerCase()
    return availableStudents.filter((stu) => {
      if (onlyUnallocated && stu.arabicAllocation?.status === 'Active') return false
      if (acadClassFilter !== 'all' && stu.academicClass.toLowerCase() !== acadClassFilter.toLowerCase()) return false
      if (acadSectionFilter !== 'all' && stu.academicSection.toLowerCase() !== acadSectionFilter.toLowerCase()) return false
      if (q) {
        const hay = `${stu.name} ${stu.admissionNo} ${stu.academicClass} ${stu.academicSection}`.toLowerCase()
        if (!hay.includes(q)) return false
      }
      return true
    })
  }, [availableStudents, onlyUnallocated, acadClassFilter, acadSectionFilter, searchQuery])

  const selectableAvailable = useMemo(
    () =>
      filteredAvailableStudents.filter(
        (s) =>
          (!s.arabicAllocation || s.arabicAllocation.status !== 'Active') &&
          (!selectedTargetSectionObj || String(s.branchId) === String(selectedTargetSectionObj.branchId)),
      ),
    [filteredAvailableStudents, selectedTargetSectionObj],
  )

  const toggleStudentSelection = (id) => {
    setSelectedStudentIds((prev) => (prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]))
  }

  const toggleSelectAllAvailable = () => {
    const ids = selectableAvailable.map((s) => s.id)
    const allChecked = ids.length > 0 && ids.every((id) => selectedStudentIds.includes(id))
    if (allChecked) {
      setSelectedStudentIds((prev) => prev.filter((id) => !ids.includes(id)))
    } else {
      setSelectedStudentIds((prev) => [...new Set([...prev, ...ids])])
    }
  }

  const handleAllocateSelected = async (e) => {
    e.preventDefault()
    if (!targetAssignSectionId) {
      notify('Select a target Arabic section first.', 'error')
      return
    }
    if (!selectedStudentIds.length) {
      notify('Select at least one eligible student to allocate.', 'error')
      return
    }
    setSaving(true)
    try {
      const res = await arabicApi.allocateStudents({
        branchId: selectedTargetSectionObj?.branchId || selectedBranch,
        academicYear,
        arabicClassId: selectedTargetSectionObj?.arabicClassId || targetAssignClassId,
        arabicSectionId: targetAssignSectionId,
        studentIds: selectedStudentIds,
        remarks: assignRemarks,
      })
      notify(res?.message || 'Students allocated successfully.')
      setSelectedStudentIds([])
      setAssignRemarks('')
      await loadAll()
    } catch (error) {
      notify(error.message, 'error')
    } finally {
      setSaving(false)
    }
  }

  // Reassignment modal
  const openReassignModal = (alloc) => {
    const sameBranchClasses = activeArabicClasses.filter((c) => String(c.branchId) === String(alloc.branchId))
    const defaultClsId = sameBranchClasses[0]?.id || alloc.arabicClassId
    setReassignForm({
      targetArabicClassId: defaultClsId,
      targetArabicSectionId: '',
      remarks: '',
    })
    setReassignModal({ open: true, allocation: alloc })
  }

  const reassignTargetSections = useMemo(() => {
    if (!reassignModal.allocation) return []
    return activeArabicSections.filter(
      (s) =>
        String(s.branchId) === String(reassignModal.allocation.branchId) &&
        (!reassignForm.targetArabicClassId || s.arabicClassId === reassignForm.targetArabicClassId) &&
        !(reassignModal.allocation.status === 'Active' && s.id === reassignModal.allocation.arabicSectionId),
    )
  }, [activeArabicSections, reassignModal.allocation, reassignForm.targetArabicClassId])

  const submitReassign = async (e) => {
    e.preventDefault()
    if (!reassignModal.allocation || !reassignForm.targetArabicSectionId) {
      notify('Select a destination Arabic section.', 'error')
      return
    }
    setSaving(true)
    try {
      const res = await arabicApi.reassignAllocation(reassignModal.allocation.id, reassignForm)
      notify(res?.message || 'Student reassigned successfully.')
      setReassignModal({ open: false, allocation: null })
      await loadAll()
    } catch (error) {
      notify(error.message, 'error')
    } finally {
      setSaving(false)
    }
  }

  const requestDeactivateAllocation = (alloc) => {
    setConfirmState({
      open: true,
      title: 'Deactivate Arabic Allocation',
      message: `Remove ${alloc.studentName} from ${alloc.arabicClassName} - ${alloc.arabicSectionName}? Their Academic class (${alloc.academicClass} - ${alloc.academicSection}) will remain untouched and audit history will be preserved.`,
      onConfirm: async () => {
        try {
          const res = await arabicApi.deactivateAllocation(alloc.id, { remarks: 'Removed from Arabic section' })
          setConfirmState({ open: false, title: '', message: '', onConfirm: null })
          notify(res?.message || 'Allocation deactivated.')
          await loadAll()
        } catch (error) {
          setConfirmState({ open: false, title: '', message: '', onConfirm: null })
          notify(error.message, 'error')
        }
      },
    })
  }

  const openStudentHistory = async (studentId, studentName) => {
    setStudentHistoryModal({ open: true, loading: true, studentName, rows: [] })
    try {
      const res = await arabicApi.getHistory({ branch: selectedBranch, academicYear: 'all', studentId })
      setStudentHistoryModal({ open: true, loading: false, studentName, rows: res?.history || [] })
    } catch (error) {
      setStudentHistoryModal({ open: false, loading: false, studentName: '', rows: [] })
      notify(error.message, 'error')
    }
  }

  // Filtered lists
  const filteredClasses = useMemo(() => {
    const q = searchQuery.trim().toLowerCase()
    return classes.filter((c) => !q || `${c.name} ${c.code} ${c.branchName}`.toLowerCase().includes(q))
  }, [classes, searchQuery])

  const filteredSections = useMemo(() => {
    const q = searchQuery.trim().toLowerCase()
    return sections.filter((s) => {
      if (sectionClassFilter !== 'all' && s.arabicClassId !== sectionClassFilter) return false
      if (q && !`${s.name} ${s.code} ${s.className}`.toLowerCase().includes(q)) return false
      return true
    })
  }, [sections, sectionClassFilter, searchQuery])

  const filteredAllocations = useMemo(() => {
    const q = searchQuery.trim().toLowerCase()
    return allocations.filter((a) => {
      if (allocStatusFilter !== 'All' && a.status !== allocStatusFilter) return false
      if (allocFilterClassId !== 'all' && a.arabicClassId !== allocFilterClassId) return false
      if (allocFilterSectionId !== 'all' && a.arabicSectionId !== allocFilterSectionId) return false
      if (q) {
        const hay = `${a.studentName} ${a.admissionNo} ${a.academicClass} ${a.academicSection} ${a.arabicClassName} ${a.arabicSectionName}`.toLowerCase()
        if (!hay.includes(q)) return false
      }
      return true
    })
  }, [allocations, allocStatusFilter, allocFilterClassId, allocFilterSectionId, searchQuery])

  const filteredHistory = useMemo(() => {
    const q = searchQuery.trim().toLowerCase()
    if (!q) return historyRows
    return historyRows.filter((h) =>
      `${h.student_name_snapshot} ${h.student_admission_no_snapshot} ${h.previous_class_name_snapshot} ${h.previous_section_name_snapshot} ${h.new_class_name_snapshot} ${h.new_section_name_snapshot} ${h.staff_name_snapshot} ${h.remarks}`
        .toLowerCase()
        .includes(q),
    )
  }, [historyRows, searchQuery])

  const tabs = useMemo(() => {
    const list = [
      { key: 'dashboard', label: isStaffPortal ? 'My Arabic Dashboard' : 'Arabic Dashboard', icon: LayoutDashboard },
      { key: 'classes', label: isStaffPortal ? 'My Arabic Classes' : 'Arabic Classes', icon: BookOpen, count: classes.length },
      { key: 'sections', label: isStaffPortal ? 'My Arabic Sections' : 'Arabic Sections', icon: Layers, count: sections.length },
    ]
    if (isAdmin) {
      list.push({ key: 'staff', label: 'Staff Assignments', icon: UserCheck, count: staffAssignments.filter((a) => a.status === 'Active').length })
    }
    list.push({ key: 'allocate', label: isStaffPortal ? 'Allocate & Reassign' : 'Student Allocation', icon: UserPlus, count: allocations.filter((a) => a.status === 'Active').length })
    list.push({ key: 'history', label: 'Allocation History', icon: History, count: historyRows.length })
    return list
  }, [isStaffPortal, isAdmin, classes.length, sections.length, staffAssignments, allocations, historyRows.length])

  const summary = dashboardData?.summary || {}

  return (
    <div className="space-y-4">
      <ToastHost toast={toast} onClose={clearToast} />

      <PageHeader
        icon={BookOpen}
        title={isStaffPortal ? 'Arabic Studies Workspace' : 'Arabic Student & Class Management'}
        subtitle={`Independent Arabic grouping for ${academicYear} — Academic classes and sections remain unchanged`}
        onAdd={
          isAdmin && activeTab === 'classes'
            ? openCreateClass
            : isAdmin && activeTab === 'sections'
              ? () => openCreateSection('')
              : isAdmin && activeTab === 'staff'
                ? openCreateStaffAssign
                : undefined
        }
        addLabel={
          activeTab === 'classes'
            ? 'Add Arabic Class'
            : activeTab === 'sections'
              ? 'Add Arabic Section'
              : activeTab === 'staff'
                ? 'Assign Arabic Staff'
                : 'Add'
        }
      >
        <Pill tone="gold">Year: {academicYear}</Pill>
        {isStaffPortal && <Pill tone="blue">Scoped to Assigned Arabic Sections</Pill>}
      </PageHeader>

      <Tabs tabs={tabs} active={activeTab} onChange={handleTabChange} />

      {loading && !dashboardData ? (
        <Panel className="p-8 text-center">
          <Loader2 className="mx-auto h-6 w-6 animate-spin text-emerald-700" />
          <p className="mt-2 text-xs font-medium text-slate-500">Loading Arabic management workspace...</p>
        </Panel>
      ) : (
        <>
          {/* DASHBOARD */}
          {activeTab === 'dashboard' && (
            <div className="space-y-4">
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
                <SummaryCard label="Arabic Classes" value={summary.totalClasses ?? 0} hint={`${summary.activeClasses ?? 0} active`} icon={BookOpen} tone="emerald" />
                <SummaryCard label="Arabic Sections" value={summary.totalSections ?? 0} hint={`${summary.activeSections ?? 0} active`} icon={Layers} tone="blue" />
                <SummaryCard label="Active Arabic Students" value={summary.totalActiveArabicStudents ?? 0} hint={`Session ${academicYear}`} icon={Users} tone="gold" />
                <SummaryCard label="Assigned Arabic Staff" value={summary.totalArabicStaff ?? 0} hint="Active staff" icon={UserCheck} tone="success" />
                <SummaryCard label="Unassigned Academic Students" value={summary.unassignedEligibleStudents ?? 0} hint={`Of ${summary.activeAcademicStudents ?? 0} active students`} icon={UserPlus} tone="slate" />
              </div>

              {isStaffPortal && staffAssignments.length === 0 && (
                <Panel className="border-amber-200 bg-amber-50/70 p-4">
                  <p className="text-xs font-bold text-amber-900">No Active Arabic Sections Assigned</p>
                  <p className="mt-1 text-[11px] text-amber-800">
                    Ask your School Admin or Branch Admin to assign you to an Arabic class or section before allocating students.
                  </p>
                </Panel>
              )}

              <div className="grid gap-4 lg:grid-cols-2">
                <Panel
                  title="Arabic Section Student Counts"
                  action={
                    <button
                      type="button"
                      onClick={() => handleTabChange('allocate')}
                      className="text-[11px] font-bold text-emerald-800 hover:underline cursor-pointer"
                    >
                      Manage Allocations &rarr;
                    </button>
                  }
                >
                  {(dashboardData?.sectionCounts || []).length === 0 ? (
                    <EmptyState title="No Arabic sections yet" message="Create Arabic classes and sections to begin grouping students." />
                  ) : (
                    <div className="divide-y divide-slate-100">
                      {(dashboardData?.sectionCounts || []).map((sec) => {
                        const pct = sec.capacity ? Math.min(100, Math.round((sec.filled / sec.capacity) * 100)) : 0
                        return (
                          <div key={sec.id} className="flex items-center justify-between gap-3 px-4 py-2.5">
                            <div className="min-w-0">
                              <p className="truncate text-xs font-bold text-slate-900">
                                {sec.className} &rarr; {sec.name}
                              </p>
                              <p className="text-[10.5px] text-slate-400">{sec.branchName}</p>
                            </div>
                            <div className="flex items-center gap-3 shrink-0">
                              {sec.capacity != null && (
                                <div className="hidden sm:block w-24 h-1.5 rounded-full bg-slate-100 overflow-hidden">
                                  <div className="h-full bg-emerald-600 rounded-full" style={{ width: `${pct}%` }} />
                                </div>
                              )}
                              <Pill tone="emerald">
                                {sec.filled}{sec.capacity != null ? ` / ${sec.capacity}` : ' students'}
                              </Pill>
                              <button
                                type="button"
                                onClick={() => openSectionRoster(sec)}
                                className="rounded-lg border border-slate-200 px-2 py-1 text-[10.5px] font-semibold text-slate-600 hover:bg-slate-50 cursor-pointer"
                              >
                                View
                              </button>
                            </div>
                          </div>
                        )
                      })}
                    </div>
                  )}
                </Panel>

                <Panel
                  title="Recent Reassignments & Activity"
                  action={
                    <button
                      type="button"
                      onClick={() => handleTabChange('history')}
                      className="text-[11px] font-bold text-emerald-800 hover:underline cursor-pointer"
                    >
                      Full History &rarr;
                    </button>
                  }
                >
                  {(dashboardData?.recentHistory || []).length === 0 ? (
                    <EmptyState title="No allocation history yet" message="Assignments and section moves are recorded here automatically." />
                  ) : (
                    <div className="divide-y divide-slate-100">
                      {(dashboardData?.recentHistory || []).map((h) => (
                        <div key={h.id} className="px-4 py-2.5">
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-xs font-bold text-slate-900">
                              {h.student_name_snapshot}{' '}
                              <span className="font-mono text-[10.5px] font-normal text-slate-400">({h.student_admission_no_snapshot})</span>
                            </span>
                            <Pill tone={h.action_type === 'Reassigned' ? 'blue' : h.action_type === 'Deactivated' ? 'rose' : 'emerald'}>
                              {h.action_type}
                            </Pill>
                          </div>
                          <p className="mt-0.5 text-[11px] text-slate-600">
                            {h.previous_section_name_snapshot
                              ? `${h.previous_class_name_snapshot} - ${h.previous_section_name_snapshot} → `
                              : ''}
                            {h.new_section_name_snapshot
                              ? `${h.new_class_name_snapshot} - ${h.new_section_name_snapshot}`
                              : 'Deactivated'}
                          </p>
                          <p className="mt-0.5 text-[10px] text-slate-400">
                            Academic: {h.academic_class_snapshot || '—'} {h.academic_section_snapshot ? `- ${h.academic_section_snapshot}` : ''} • By {h.staff_name_snapshot || 'System'}
                          </p>
                        </div>
                      ))}
                    </div>
                  )}
                </Panel>
              </div>
            </div>
          )}

          {/* ARABIC CLASSES */}
          {activeTab === 'classes' && (
            <Panel>
              <div className="flex flex-col gap-2 border-b border-slate-100 p-3.5 sm:flex-row sm:items-center sm:justify-between">
                <SearchBox value={searchQuery} onChange={setSearchQuery} placeholder="Search Arabic class name, code, branch..." className="sm:max-w-xs" />
                {isAdmin && (
                  <button
                    type="button"
                    onClick={openCreateClass}
                    className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-emerald-800 px-3 text-[11px] font-bold text-white hover:bg-emerald-700 cursor-pointer"
                  >
                    + Create Arabic Class
                  </button>
                )}
              </div>

              {filteredClasses.length === 0 ? (
                <EmptyState title="No Arabic classes found" message="Create independent Arabic classes such as Arabic Class 1, Hifz Level 1, or Qaida Foundation." />
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-slate-50 text-[10px] font-bold uppercase tracking-wider text-slate-500 border-b border-slate-100">
                      <tr>
                        <th className="px-4 py-2.5">Arabic Class</th>
                        <th className="px-4 py-2.5">Code</th>
                        <th className="px-4 py-2.5">Branch</th>
                        <th className="px-4 py-2.5">Sections</th>
                        <th className="px-4 py-2.5">Students</th>
                        <th className="px-4 py-2.5">Staff</th>
                        <th className="px-4 py-2.5">Status</th>
                        {isAdmin && <th className="px-4 py-2.5 text-right">Actions</th>}
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {filteredClasses.map((cls) => (
                        <tr key={cls.id} className="hover:bg-slate-50/70">
                          <td className="px-4 py-2.5">
                            <p className="font-bold text-slate-900">{cls.name}</p>
                            {cls.description && <p className="text-[10.5px] text-slate-400">{cls.description}</p>}
                          </td>
                          <td className="px-4 py-2.5 font-mono text-[11px] text-slate-600">{cls.code}</td>
                          <td className="px-4 py-2.5 text-slate-600">{cls.branchName}</td>
                          <td className="px-4 py-2.5 font-semibold text-slate-800">{cls.sectionsCount}</td>
                          <td className="px-4 py-2.5 font-semibold text-emerald-700">{cls.activeStudentsCount}</td>
                          <td className="px-4 py-2.5 font-semibold text-slate-700">{cls.staffCount}</td>
                          <td className="px-4 py-2.5"><StatusBadge status={cls.status} /></td>
                          {isAdmin && (
                            <td className="px-4 py-2.5 text-right">
                              <div className="inline-flex items-center gap-1">
                                <button
                                  type="button"
                                  onClick={() => openEditClass(cls)}
                                  title="Edit class"
                                  className="rounded-lg border border-sky-200 bg-sky-50 p-1.5 text-sky-700 hover:bg-sky-100 cursor-pointer"
                                >
                                  <Pencil className="h-3.5 w-3.5" />
                                </button>
                                <button
                                  type="button"
                                  onClick={async () => {
                                    try {
                                      await arabicApi.updateClass(cls.id, {
                                        ...cls,
                                        status: cls.status === 'Active' ? 'Inactive' : 'Active',
                                      })
                                      notify(`Arabic class "${cls.name}" ${cls.status === 'Active' ? 'deactivated' : 'activated'}.`)
                                      await loadAll()
                                    } catch (error) {
                                      notify(error.message, 'error')
                                    }
                                  }}
                                  title="Toggle Active/Inactive"
                                  className="rounded-lg border border-amber-200 bg-amber-50 p-1.5 text-amber-700 hover:bg-amber-100 cursor-pointer"
                                >
                                  <Power className="h-3.5 w-3.5" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => requestDeleteClass(cls)}
                                  title="Delete class"
                                  className="rounded-lg border border-rose-200 bg-rose-50 p-1.5 text-rose-600 hover:bg-rose-100 cursor-pointer"
                                >
                                  <Trash2 className="h-3.5 w-3.5" />
                                </button>
                              </div>
                            </td>
                          )}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </Panel>
          )}

          {/* ARABIC SECTIONS */}
          {activeTab === 'sections' && (
            <Panel>
              <div className="flex flex-col gap-2 border-b border-slate-100 p-3.5 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex flex-wrap items-center gap-2 flex-1">
                  <SearchBox value={searchQuery} onChange={setSearchQuery} placeholder="Search Arabic section..." className="sm:max-w-xs" />
                  <select
                    value={sectionClassFilter}
                    onChange={(e) => setSectionClassFilter(e.target.value)}
                    className="h-9 rounded-lg border border-slate-200 bg-slate-50 px-3 text-xs text-slate-700 focus:border-emerald-600 focus:outline-none"
                  >
                    <option value="all">All Arabic Classes</option>
                    {classes.map((c) => (
                      <option key={c.id} value={c.id}>{c.name}</option>
                    ))}
                  </select>
                </div>
                {isAdmin && (
                  <button
                    type="button"
                    onClick={() => openCreateSection('')}
                    className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-emerald-800 px-3 text-[11px] font-bold text-white hover:bg-emerald-700 cursor-pointer"
                  >
                    + Create Arabic Section
                  </button>
                )}
              </div>

              {filteredSections.length === 0 ? (
                <EmptyState title="No Arabic sections found" message="Add sections under your Arabic classes to allocate students across academic sections." />
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-slate-50 text-[10px] font-bold uppercase tracking-wider text-slate-500 border-b border-slate-100">
                      <tr>
                        <th className="px-4 py-2.5">Arabic Class</th>
                        <th className="px-4 py-2.5">Arabic Section</th>
                        <th className="px-4 py-2.5">Branch</th>
                        <th className="px-4 py-2.5">Occupancy</th>
                        <th className="px-4 py-2.5">Assigned Staff</th>
                        <th className="px-4 py-2.5">Status</th>
                        <th className="px-4 py-2.5 text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {filteredSections.map((sec) => (
                        <tr key={sec.id} className="hover:bg-slate-50/70">
                          <td className="px-4 py-2.5 font-semibold text-slate-800">{sec.className}</td>
                          <td className="px-4 py-2.5">
                            <span className="font-bold text-slate-900">{sec.name}</span>
                            <span className="ml-2 font-mono text-[10px] text-slate-400">{sec.code}</span>
                          </td>
                          <td className="px-4 py-2.5 text-slate-600">{sec.branchName}</td>
                          <td className="px-4 py-2.5">
                            <Pill tone={sec.available === 0 ? 'rose' : 'emerald'}>
                              {sec.filled} filled{sec.capacity != null ? ` / ${sec.capacity} cap (${sec.available} left)` : ' (unlimited)'}
                            </Pill>
                          </td>
                          <td className="px-4 py-2.5 text-slate-600">
                            {sec.assignedStaffNames?.length ? sec.assignedStaffNames.join(', ') : <span className="text-slate-400">Unassigned</span>}
                          </td>
                          <td className="px-4 py-2.5"><StatusBadge status={sec.status} /></td>
                          <td className="px-4 py-2.5 text-right">
                            <div className="inline-flex items-center gap-1">
                              <button
                                type="button"
                                onClick={() => openSectionRoster(sec)}
                                title="View Students"
                                className="inline-flex items-center gap-1 rounded-lg border border-emerald-200 bg-emerald-50 px-2 py-1 text-[10.5px] font-bold text-emerald-800 hover:bg-emerald-100 cursor-pointer"
                              >
                                <Eye className="h-3 w-3" /> Students
                              </button>
                              {isAdmin && (
                                <>
                                  <button
                                    type="button"
                                    onClick={() => openEditSection(sec)}
                                    title="Edit section"
                                    className="rounded-lg border border-sky-200 bg-sky-50 p-1.5 text-sky-700 hover:bg-sky-100 cursor-pointer"
                                  >
                                    <Pencil className="h-3.5 w-3.5" />
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => requestDeleteSection(sec)}
                                    title="Delete section"
                                    className="rounded-lg border border-rose-200 bg-rose-50 p-1.5 text-rose-600 hover:bg-rose-100 cursor-pointer"
                                  >
                                    <Trash2 className="h-3.5 w-3.5" />
                                  </button>
                                </>
                              )}
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </Panel>
          )}

          {/* STAFF ASSIGNMENTS (ADMIN ONLY) */}
          {activeTab === 'staff' && isAdmin && (
            <div className="space-y-4">
              <Panel
                title="Eligible Arabic Staff Directory"
                action={
                  <button
                    type="button"
                    onClick={openCreateStaffAssign}
                    className="inline-flex h-8 items-center gap-1.5 rounded-lg bg-emerald-800 px-3 text-[11px] font-bold text-white hover:bg-emerald-700 cursor-pointer"
                  >
                    + Assign Staff to Class / Section
                  </button>
                }
              >
                {staffDirectory.length === 0 ? (
                  <EmptyState
                    title="No eligible Arabic Staff found"
                    message="Create employees with Role = 'Arabic Staff' (or Designation = 'Arabic Teacher') in Employee Management to assign them here."
                  />
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-xs">
                      <thead className="bg-slate-50 text-[10px] font-bold uppercase tracking-wider text-slate-500 border-b border-slate-100">
                        <tr>
                          <th className="px-4 py-2.5">Employee</th>
                          <th className="px-4 py-2.5">Role / Designation</th>
                          <th className="px-4 py-2.5">Branch</th>
                          <th className="px-4 py-2.5">Portal Access</th>
                          <th className="px-4 py-2.5">Active Assignments</th>
                          <th className="px-4 py-2.5">Employee Status</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {staffDirectory.map((emp) => (
                          <tr key={emp.id} className="hover:bg-slate-50/70">
                            <td className="px-4 py-2.5">
                              <p className="font-bold text-slate-900">{emp.name}</p>
                              <p className="font-mono text-[10.5px] text-slate-400">{emp.employeeCode} {emp.email ? `• ${emp.email}` : ''}</p>
                            </td>
                            <td className="px-4 py-2.5 text-slate-700">{emp.role} • {emp.designation}</td>
                            <td className="px-4 py-2.5 text-slate-600">{emp.branchName}</td>
                            <td className="px-4 py-2.5">
                              {emp.portalRole ? (
                                <Pill tone={emp.portalLoginActive ? 'blue' : 'rose'}>
                                  {emp.portalRole} {emp.portalLoginActive ? '(Active)' : '(Disabled)'}
                                </Pill>
                              ) : (
                                <Pill tone="slate">No Login</Pill>
                              )}
                            </td>
                            <td className="px-4 py-2.5 font-bold text-emerald-800">{emp.activeAssignmentsCount}</td>
                            <td className="px-4 py-2.5"><StatusBadge status={emp.isActive ? 'Active' : 'Inactive'} /></td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </Panel>

              <Panel title="Active & Historical Staff Assignments">
                {staffAssignments.length === 0 ? (
                  <EmptyState title="No Arabic staff assignments yet" message="Assign Arabic Staff to specific Arabic classes or individual sections." />
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-xs">
                      <thead className="bg-slate-50 text-[10px] font-bold uppercase tracking-wider text-slate-500 border-b border-slate-100">
                        <tr>
                          <th className="px-4 py-2.5">Staff Member</th>
                          <th className="px-4 py-2.5">Branch</th>
                          <th className="px-4 py-2.5">Arabic Class</th>
                          <th className="px-4 py-2.5">Section Scope</th>
                          <th className="px-4 py-2.5">Workload</th>
                          <th className="px-4 py-2.5">Status</th>
                          <th className="px-4 py-2.5 text-right">Actions</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {staffAssignments.map((assign) => (
                          <tr key={assign.id} className="hover:bg-slate-50/70">
                            <td className="px-4 py-2.5">
                              <p className="font-bold text-slate-900">{assign.employeeName}</p>
                              <p className="font-mono text-[10.5px] text-slate-400">{assign.employeeCode} • {assign.designation}</p>
                            </td>
                            <td className="px-4 py-2.5 text-slate-600">{assign.branchName}</td>
                            <td className="px-4 py-2.5 font-semibold text-slate-800">{assign.className}</td>
                            <td className="px-4 py-2.5">
                              <Pill tone={assign.arabicSectionId ? 'blue' : 'gold'}>{assign.sectionName}</Pill>
                            </td>
                            <td className="px-4 py-2.5 font-semibold text-emerald-700">{assign.managedStudentsCount} students</td>
                            <td className="px-4 py-2.5"><StatusBadge status={assign.status} /></td>
                            <td className="px-4 py-2.5 text-right">
                              <div className="inline-flex items-center gap-1">
                                <button
                                  type="button"
                                  onClick={() => openEditStaffAssign(assign)}
                                  title="Edit assignment"
                                  className="rounded-lg border border-sky-200 bg-sky-50 p-1.5 text-sky-700 hover:bg-sky-100 cursor-pointer"
                                >
                                  <Pencil className="h-3.5 w-3.5" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => requestDeleteStaffAssign(assign)}
                                  title="Remove assignment"
                                  className="rounded-lg border border-rose-200 bg-rose-50 p-1.5 text-rose-600 hover:bg-rose-100 cursor-pointer"
                                >
                                  <Trash2 className="h-3.5 w-3.5" />
                                </button>
                              </div>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </Panel>
            </div>
          )}

          {/* STUDENT ALLOCATION & REASSIGNMENT */}
          {activeTab === 'allocate' && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="inline-flex rounded-xl border border-slate-200 bg-white p-1 shadow-xs">
                  <button
                    type="button"
                    onClick={() => setAllocSubTab('assign')}
                    className={`rounded-lg px-3 py-1.5 text-xs font-bold cursor-pointer ${
                      allocSubTab === 'assign' ? 'bg-emerald-800 text-white' : 'text-slate-600 hover:bg-slate-50'
                    }`}
                  >
                    Assign New Students ({availableStudents.filter((s) => !s.arabicAllocation || s.arabicAllocation.status !== 'Active').length} eligible)
                  </button>
                  <button
                    type="button"
                    onClick={() => setAllocSubTab('allocated')}
                    className={`rounded-lg px-3 py-1.5 text-xs font-bold cursor-pointer ${
                      allocSubTab === 'allocated' ? 'bg-emerald-800 text-white' : 'text-slate-600 hover:bg-slate-50'
                    }`}
                  >
                    Allocated Students & Reassign ({allocations.filter((a) => a.status === 'Active').length})
                  </button>
                </div>
              </div>

              {allocSubTab === 'assign' ? (
                <div className="grid gap-4 lg:grid-cols-[1.6fr_1fr]">
                  <Panel title="1. Select Academic Students (Cross-Section Grouping Supported)">
                    <div className="flex flex-wrap items-center gap-2 border-b border-slate-100 p-3.5">
                      <SearchBox value={searchQuery} onChange={setSearchQuery} placeholder="Search student name or admission no..." className="sm:w-56" />
                      <select
                        value={acadClassFilter}
                        onChange={(e) => {
                          setAcadClassFilter(e.target.value)
                          setAcadSectionFilter('all')
                        }}
                        className="h-9 rounded-lg border border-slate-200 bg-slate-50 px-2.5 text-xs text-slate-700"
                      >
                        <option value="all">All Academic Classes</option>
                        {academicFilters.classes.map((cls) => (
                          <option key={cls} value={cls}>{cls}</option>
                        ))}
                      </select>
                      <select
                        value={acadSectionFilter}
                        onChange={(e) => setAcadSectionFilter(e.target.value)}
                        className="h-9 rounded-lg border border-slate-200 bg-slate-50 px-2.5 text-xs text-slate-700"
                      >
                        <option value="all">All Academic Sections</option>
                        {availableSectionOptions.map((sec) => (
                          <option key={sec} value={sec}>{sec}</option>
                        ))}
                      </select>
                      <label className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-slate-600 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={onlyUnallocated}
                          onChange={(e) => setOnlyUnallocated(e.target.checked)}
                          className="h-3.5 w-3.5 accent-emerald-700"
                        />
                        Unallocated Only
                      </label>
                    </div>

                    {filteredAvailableStudents.length === 0 ? (
                      <EmptyState title="No matching Academic students" message="Adjust Academic class/section filters or toggle 'Unallocated Only' to view all active students." />
                    ) : (
                      <div className="overflow-x-auto max-h-[32rem] overflow-y-auto">
                        <table className="w-full text-left text-xs">
                          <thead className="sticky top-0 bg-slate-50 text-[10px] font-bold uppercase tracking-wider text-slate-500 border-b border-slate-100">
                            <tr>
                              <th className="px-3 py-2.5 w-9">
                                <input
                                  type="checkbox"
                                  aria-label="Select all eligible students"
                                  checked={selectableAvailable.length > 0 && selectableAvailable.every((s) => selectedStudentIds.includes(s.id))}
                                  onChange={toggleSelectAllAvailable}
                                  className="h-3.5 w-3.5 accent-emerald-700"
                                />
                              </th>
                              <th className="px-3 py-2.5">Student</th>
                              <th className="px-3 py-2.5">Academic Placement</th>
                              <th className="px-3 py-2.5">Current Arabic Status</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-slate-100">
                            {filteredAvailableStudents.map((stu) => {
                              const alreadyAllocated = stu.arabicAllocation?.status === 'Active'
                              const branchMismatch = selectedTargetSectionObj && String(stu.branchId) !== String(selectedTargetSectionObj.branchId)
                              const disabled = alreadyAllocated || branchMismatch
                              const checked = selectedStudentIds.includes(stu.id)
                              return (
                                <tr
                                  key={stu.id}
                                  className={disabled ? 'bg-slate-50/50 opacity-70' : checked ? 'bg-emerald-50/50' : 'hover:bg-slate-50/70'}
                                >
                                  <td className="px-3 py-2.5">
                                    <input
                                      type="checkbox"
                                      disabled={disabled}
                                      checked={checked}
                                      onChange={() => toggleStudentSelection(stu.id)}
                                      className="h-3.5 w-3.5 accent-emerald-700"
                                    />
                                  </td>
                                  <td className="px-3 py-2.5">
                                    <p className="font-bold text-slate-900">{stu.name}</p>
                                    <p className="font-mono text-[10px] text-slate-400">{stu.admissionNo} • {stu.branchName}</p>
                                  </td>
                                  <td className="px-3 py-2.5">
                                    <Pill tone="slate">{stu.academicClass || '—'} {stu.academicSection ? `- ${stu.academicSection}` : ''}</Pill>
                                  </td>
                                  <td className="px-3 py-2.5">
                                    {alreadyAllocated ? (
                                      <Pill tone="blue">
                                        {stu.arabicAllocation.arabicClassName} - {stu.arabicAllocation.arabicSectionName}
                                      </Pill>
                                    ) : stu.arabicAllocation?.status === 'Inactive' ? (
                                      <Pill tone="gold">Previously Inactive</Pill>
                                    ) : (
                                      <Pill tone="emerald">Available</Pill>
                                    )}
                                  </td>
                                </tr>
                              )
                            })}
                          </tbody>
                        </table>
                      </div>
                    )}
                  </Panel>

                  <Panel title="2. Assign to Arabic Section">
                    <form onSubmit={handleAllocateSelected} className="space-y-3 p-4">
                      <div className="rounded-xl border border-emerald-200 bg-emerald-50/70 p-3 text-[11px] text-emerald-900">
                        <p className="font-bold flex items-center gap-1.5">
                          <ShieldCheck className="h-4 w-4 text-emerald-700" /> Academic Isolation Guaranteed
                        </p>
                        <p className="mt-1 text-emerald-800">
                          Assigning students from LKG-A, LKG-B, and LKG-C into one Arabic section never modifies their Academic Class or Section.
                        </p>
                      </div>

                      <Field label="Target Arabic Class" required>
                        <select
                          className={selectClass}
                          value={targetAssignClassId}
                          onChange={(e) => {
                            setTargetAssignClassId(e.target.value)
                            setTargetAssignSectionId('')
                          }}
                          required
                        >
                          <option value="">Select Arabic Class</option>
                          {activeArabicClasses.map((c) => (
                            <option key={c.id} value={c.id}>
                              {c.name} ({c.branchName})
                            </option>
                          ))}
                        </select>
                      </Field>

                      <Field label="Target Arabic Section" required>
                        <select
                          className={selectClass}
                          value={targetAssignSectionId}
                          onChange={(e) => setTargetAssignSectionId(e.target.value)}
                          required
                        >
                          <option value="">Select Arabic Section</option>
                          {targetClassSections.map((s) => (
                            <option key={s.id} value={s.id}>
                              {s.name} ({s.filled}{s.capacity != null ? `/${s.capacity}` : ''} students)
                            </option>
                          ))}
                        </select>
                      </Field>

                      {selectedTargetSectionObj && (
                        <div className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-[11px] text-slate-700">
                          Section Seats: <strong>{selectedTargetSectionObj.filled}</strong> filled
                          {selectedTargetSectionObj.capacity != null
                            ? ` / ${selectedTargetSectionObj.capacity} capacity (${selectedTargetSectionObj.available} available)`
                            : ' (Unlimited capacity)'}
                        </div>
                      )}

                      <Field label="Remarks (optional)">
                        <input
                          className={inputClass}
                          value={assignRemarks}
                          onChange={(e) => setAssignRemarks(e.target.value)}
                          placeholder="e.g. Morning Arabic batch placement"
                        />
                      </Field>

                      <div className="pt-1 flex items-center justify-between text-xs">
                        <span className="font-semibold text-slate-600">Selected Students: <strong>{selectedStudentIds.length}</strong></span>
                        {selectedStudentIds.length > 0 && (
                          <button type="button" onClick={() => setSelectedStudentIds([])} className="text-[11px] font-semibold text-rose-600 hover:underline cursor-pointer">
                            Clear Selection
                          </button>
                        )}
                      </div>

                      <button
                        type="submit"
                        disabled={saving || !targetAssignSectionId || selectedStudentIds.length === 0}
                        className="flex h-10 w-full items-center justify-center gap-2 rounded-xl bg-emerald-800 text-xs font-bold text-white shadow-sm hover:bg-emerald-700 disabled:opacity-50 cursor-pointer"
                      >
                        {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <CheckCircle2 className="h-4 w-4" />}
                        <span>{saving ? 'Allocating...' : `Allocate ${selectedStudentIds.length} Student(s)`}</span>
                      </button>
                    </form>
                  </Panel>
                </div>
              ) : (
                <Panel title="Allocated Arabic Students (Move / Reassign Between Arabic Sections)">
                  <div className="flex flex-wrap items-center gap-2 border-b border-slate-100 p-3.5">
                    <SearchBox value={searchQuery} onChange={setSearchQuery} placeholder="Search student, Academic or Arabic section..." className="sm:w-64" />
                    <select
                      value={allocFilterClassId}
                      onChange={(e) => {
                        setAllocFilterClassId(e.target.value)
                        setAllocFilterSectionId('all')
                      }}
                      className="h-9 rounded-lg border border-slate-200 bg-slate-50 px-2.5 text-xs text-slate-700"
                    >
                      <option value="all">All Arabic Classes</option>
                      {classes.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
                    </select>
                    <select
                      value={allocFilterSectionId}
                      onChange={(e) => setAllocFilterSectionId(e.target.value)}
                      className="h-9 rounded-lg border border-slate-200 bg-slate-50 px-2.5 text-xs text-slate-700"
                    >
                      <option value="all">All Arabic Sections</option>
                      {sections
                        .filter((s) => allocFilterClassId === 'all' || s.arabicClassId === allocFilterClassId)
                        .map((s) => <option key={s.id} value={s.id}>{s.className} - {s.name}</option>)}
                    </select>
                    <select
                      value={allocStatusFilter}
                      onChange={(e) => setAllocStatusFilter(e.target.value)}
                      className="h-9 rounded-lg border border-slate-200 bg-slate-50 px-2.5 text-xs text-slate-700"
                    >
                      <option value="Active">Active Allocations</option>
                      <option value="Inactive">Inactive</option>
                      <option value="All">All</option>
                    </select>
                  </div>

                  {filteredAllocations.length === 0 ? (
                    <EmptyState title="No student allocations match" message="Allocate eligible Academic students into Arabic sections using the Assign tab." />
                  ) : (
                    <div className="overflow-x-auto">
                      <table className="w-full text-left text-xs">
                        <thead className="bg-slate-50 text-[10px] font-bold uppercase tracking-wider text-slate-500 border-b border-slate-100">
                          <tr>
                            <th className="px-4 py-2.5">Student</th>
                            <th className="px-4 py-2.5">Academic Grouping (Unchanged)</th>
                            <th className="px-4 py-2.5">Arabic Grouping</th>
                            <th className="px-4 py-2.5">Branch</th>
                            <th className="px-4 py-2.5">Status</th>
                            <th className="px-4 py-2.5 text-right">Actions</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                          {filteredAllocations.map((alloc) => (
                            <tr key={alloc.id} className="hover:bg-slate-50/70">
                              <td className="px-4 py-2.5">
                                <button
                                  type="button"
                                  onClick={() => setViewingStudentId(alloc.studentId || alloc.admissionNo)}
                                  className="font-bold text-slate-900 hover:text-emerald-700 hover:underline text-left cursor-pointer"
                                >
                                  {alloc.studentName}
                                </button>
                                <p className="font-mono text-[10.5px] text-slate-400">{alloc.admissionNo}</p>
                              </td>
                              <td className="px-4 py-2.5">
                                <Pill tone="slate">{alloc.academicClass || '—'} {alloc.academicSection ? `- ${alloc.academicSection}` : ''}</Pill>
                              </td>
                              <td className="px-4 py-2.5">
                                <Pill tone="emerald">{alloc.arabicClassName} &rarr; {alloc.arabicSectionName}</Pill>
                              </td>
                              <td className="px-4 py-2.5 text-slate-600">{alloc.branchName}</td>
                              <td className="px-4 py-2.5"><StatusBadge status={alloc.status} /></td>
                              <td className="px-4 py-2.5 text-right">
                                <div className="inline-flex items-center gap-1">
                                  <button
                                    type="button"
                                    onClick={() => openReassignModal(alloc)}
                                    className="inline-flex items-center gap-1 rounded-lg border border-sky-200 bg-sky-50 px-2.5 py-1 text-[10.5px] font-bold text-sky-700 hover:bg-sky-100 cursor-pointer"
                                  >
                                    <ArrowRightLeft className="h-3 w-3" /> {alloc.status === 'Active' ? 'Reassign' : 'Reactivate'}
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => setViewingStudentId(alloc.studentId || alloc.admissionNo)}
                                    title="View Role-Scoped Student Details"
                                    className="rounded-lg border border-slate-200 bg-white p-1.5 text-slate-600 hover:text-emerald-700 hover:bg-slate-50 cursor-pointer"
                                  >
                                    <Eye className="h-3.5 w-3.5" />
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => openStudentHistory(alloc.studentId, alloc.studentName)}
                                    title="View Audit History"
                                    className="rounded-lg border border-slate-200 bg-white p-1.5 text-slate-600 hover:bg-slate-50 cursor-pointer"
                                  >
                                    <History className="h-3.5 w-3.5" />
                                  </button>
                                  {alloc.status === 'Active' && (
                                    <button
                                      type="button"
                                      onClick={() => requestDeactivateAllocation(alloc)}
                                      title="Deactivate allocation"
                                      className="rounded-lg border border-rose-200 bg-rose-50 p-1.5 text-rose-600 hover:bg-rose-100 cursor-pointer"
                                    >
                                      <Power className="h-3.5 w-3.5" />
                                    </button>
                                  )}
                                </div>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </Panel>
              )}
            </div>
          )}

          {/* ALLOCATION HISTORY */}
          {activeTab === 'history' && (
            <Panel title="Immutable Arabic Allocation & Reassignment Audit Log">
              <div className="border-b border-slate-100 p-3.5">
                <SearchBox value={searchQuery} onChange={setSearchQuery} placeholder="Search student name, admission no, Arabic class/section, staff..." className="sm:max-w-md" />
              </div>
              {filteredHistory.length === 0 ? (
                <EmptyState title="No history entries found" message="Every initial assignment, section reassignment, and deactivation is logged here permanently." />
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-slate-50 text-[10px] font-bold uppercase tracking-wider text-slate-500 border-b border-slate-100">
                      <tr>
                        <th className="px-4 py-2.5">Date & Time</th>
                        <th className="px-4 py-2.5">Student</th>
                        <th className="px-4 py-2.5">Academic Class / Sec</th>
                        <th className="px-4 py-2.5">Action</th>
                        <th className="px-4 py-2.5">Previous Arabic</th>
                        <th className="px-4 py-2.5">New Arabic</th>
                        <th className="px-4 py-2.5">Changed By</th>
                        <th className="px-4 py-2.5">Remarks</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {filteredHistory.map((h) => (
                        <tr key={h.id} className="hover:bg-slate-50/70">
                          <td className="px-4 py-2.5 whitespace-nowrap text-[11px] text-slate-500">
                            {new Date(h.changed_at).toLocaleString()}
                          </td>
                          <td className="px-4 py-2.5">
                            <p className="font-bold text-slate-900">{h.student_name_snapshot}</p>
                            <p className="font-mono text-[10px] text-slate-400">{h.student_admission_no_snapshot}</p>
                          </td>
                          <td className="px-4 py-2.5 text-slate-600">
                            {h.academic_class_snapshot || '—'} {h.academic_section_snapshot ? `- ${h.academic_section_snapshot}` : ''}
                          </td>
                          <td className="px-4 py-2.5">
                            <Pill tone={h.action_type === 'Reassigned' ? 'blue' : h.action_type === 'Deactivated' ? 'rose' : 'emerald'}>
                              {h.action_type}
                            </Pill>
                          </td>
                          <td className="px-4 py-2.5 text-slate-600">
                            {h.previous_section_name_snapshot
                              ? `${h.previous_class_name_snapshot} - ${h.previous_section_name_snapshot}`
                              : '—'}
                          </td>
                          <td className="px-4 py-2.5 font-semibold text-emerald-800">
                            {h.new_section_name_snapshot
                              ? `${h.new_class_name_snapshot} - ${h.new_section_name_snapshot}`
                              : '—'}
                          </td>
                          <td className="px-4 py-2.5 text-slate-700">{h.staff_name_snapshot || 'System'}</td>
                          <td className="px-4 py-2.5 text-[11px] text-slate-500 max-w-xs truncate">{h.remarks || '—'}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </Panel>
          )}
        </>
      )}

      {/* CREATE/EDIT CLASS MODAL */}
      <Modal
        open={classModal.open}
        onClose={() => setClassModal({ open: false, editing: null })}
        title={classModal.editing ? `Edit Arabic Class: ${classModal.editing.name}` : 'Create Arabic Class'}
        icon={BookOpen}
      >
        <form onSubmit={saveClass} className="space-y-3">
          <Field label="Branch" required>
            <select
              disabled={Boolean(classModal.editing)}
              className={selectClass}
              value={classForm.branchId}
              onChange={(e) => setClassForm({ ...classForm, branchId: e.target.value })}
              required
            >
              <option value="">Select Branch</option>
              {campusBranches.map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}
            </select>
          </Field>
          <Field label="Arabic Class Name" required>
            <input
              className={inputClass}
              value={classForm.name}
              onChange={(e) => setClassForm({ ...classForm, name: e.target.value })}
              placeholder="e.g. Arabic Class 1"
              required
            />
          </Field>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Code (optional)">
              <input
                className={inputClass}
                value={classForm.code}
                onChange={(e) => setClassForm({ ...classForm, code: e.target.value })}
                placeholder="e.g. ARB-1"
              />
            </Field>
            <Field label="Status">
              <select
                className={selectClass}
                value={classForm.status}
                onChange={(e) => setClassForm({ ...classForm, status: e.target.value })}
              >
                <option value="Active">Active</option>
                <option value="Inactive">Inactive</option>
              </select>
            </Field>
          </div>
          <Field label="Description">
            <input
              className={inputClass}
              value={classForm.description}
              onChange={(e) => setClassForm({ ...classForm, description: e.target.value })}
              placeholder="Optional Arabic curriculum notes"
            />
          </Field>
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setClassModal({ open: false, editing: null })} className="h-9 rounded-lg border border-slate-200 px-3 text-xs font-bold text-slate-600 cursor-pointer">Cancel</button>
            <button type="submit" disabled={saving} className="h-9 rounded-lg bg-emerald-800 px-4 text-xs font-bold text-white hover:bg-emerald-700 disabled:opacity-50 cursor-pointer">
              {saving ? 'Saving...' : 'Save Class'}
            </button>
          </div>
        </form>
      </Modal>

      {/* CREATE/EDIT SECTION MODAL */}
      <Modal
        open={sectionModal.open}
        onClose={() => setSectionModal({ open: false, editing: null })}
        title={sectionModal.editing ? `Edit Arabic Section: ${sectionModal.editing.name}` : 'Create Arabic Section'}
        icon={Layers}
      >
        <form onSubmit={saveSection} className="space-y-3">
          <Field label="Arabic Class" required>
            <select
              disabled={Boolean(sectionModal.editing)}
              className={selectClass}
              value={sectionForm.arabicClassId}
              onChange={(e) => setSectionForm({ ...sectionForm, arabicClassId: e.target.value })}
              required
            >
              <option value="">Select Arabic Class</option>
              {classes.map((c) => <option key={c.id} value={c.id}>{c.name} ({c.branchName})</option>)}
            </select>
          </Field>
          <Field label="Arabic Section Name" required>
            <input
              className={inputClass}
              value={sectionForm.name}
              onChange={(e) => setSectionForm({ ...sectionForm, name: e.target.value })}
              placeholder="e.g. Arabic Section 1"
              required
            />
          </Field>
          <div className="grid grid-cols-3 gap-2">
            <Field label="Code (optional)">
              <input className={inputClass} value={sectionForm.code} onChange={(e) => setSectionForm({ ...sectionForm, code: e.target.value })} placeholder="SEC-1" />
            </Field>
            <Field label="Capacity (blank = unlimited)">
              <input type="number" min="1" className={inputClass} value={sectionForm.capacity} onChange={(e) => setSectionForm({ ...sectionForm, capacity: e.target.value })} />
            </Field>
            <Field label="Status">
              <select className={selectClass} value={sectionForm.status} onChange={(e) => setSectionForm({ ...sectionForm, status: e.target.value })}>
                <option value="Active">Active</option>
                <option value="Inactive">Inactive</option>
              </select>
            </Field>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setSectionModal({ open: false, editing: null })} className="h-9 rounded-lg border border-slate-200 px-3 text-xs font-bold text-slate-600 cursor-pointer">Cancel</button>
            <button type="submit" disabled={saving} className="h-9 rounded-lg bg-emerald-800 px-4 text-xs font-bold text-white hover:bg-emerald-700 disabled:opacity-50 cursor-pointer">
              {saving ? 'Saving...' : 'Save Section'}
            </button>
          </div>
        </form>
      </Modal>

      {/* ASSIGN STAFF MODAL */}
      <Modal
        open={staffModal.open}
        onClose={() => setStaffModal({ open: false, editing: null })}
        title={staffModal.editing ? 'Edit Arabic Staff Assignment' : 'Assign Arabic Staff'}
        icon={UserCheck}
      >
        <form onSubmit={saveStaffAssignment} className="space-y-3">
          <Field label="Arabic Staff Member" required>
            <select
              disabled={Boolean(staffModal.editing)}
              className={selectClass}
              value={staffForm.employeeId}
              onChange={(e) => setStaffForm({ ...staffForm, employeeId: e.target.value })}
              required
            >
              <option value="">Select Employee</option>
              {staffDirectory.filter((s) => s.isActive).map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name} ({s.employeeCode} • {s.designation})
                </option>
              ))}
            </select>
          </Field>
          <Field label="Arabic Class" required>
            <select
              className={selectClass}
              value={staffForm.arabicClassId}
              onChange={(e) => setStaffForm({ ...staffForm, arabicClassId: e.target.value, arabicSectionId: '' })}
              required
            >
              <option value="">Select Arabic Class</option>
              {classes.filter((c) => c.status === 'Active').map((c) => (
                <option key={c.id} value={c.id}>{c.name} ({c.branchName})</option>
              ))}
            </select>
          </Field>
          <Field label="Arabic Section (Optional — leave blank for entire Arabic Class)">
            <select
              className={selectClass}
              value={staffForm.arabicSectionId}
              onChange={(e) => setStaffForm({ ...staffForm, arabicSectionId: e.target.value })}
            >
              <option value="">All Sections in this Class</option>
              {sections
                .filter((s) => s.arabicClassId === staffForm.arabicClassId && s.status === 'Active')
                .map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
            </select>
          </Field>
          {staffModal.editing && (
            <Field label="Assignment Status">
              <select className={selectClass} value={staffForm.status} onChange={(e) => setStaffForm({ ...staffForm, status: e.target.value })}>
                <option value="Active">Active</option>
                <option value="Inactive">Inactive</option>
              </select>
            </Field>
          )}
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setStaffModal({ open: false, editing: null })} className="h-9 rounded-lg border border-slate-200 px-3 text-xs font-bold text-slate-600 cursor-pointer">Cancel</button>
            <button type="submit" disabled={saving} className="h-9 rounded-lg bg-emerald-800 px-4 text-xs font-bold text-white hover:bg-emerald-700 disabled:opacity-50 cursor-pointer">
              {saving ? 'Saving...' : 'Save Assignment'}
            </button>
          </div>
        </form>
      </Modal>

      {/* REASSIGN STUDENT MODAL */}
      <Modal
        open={reassignModal.open}
        onClose={() => setReassignModal({ open: false, allocation: null })}
        title="Reassign Student Between Arabic Sections"
        subtitle={reassignModal.allocation ? `${reassignModal.allocation.studentName} (${reassignModal.allocation.admissionNo})` : ''}
        icon={ArrowRightLeft}
      >
        {reassignModal.allocation && (
          <form onSubmit={submitReassign} className="space-y-3">
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-3 space-y-1 text-xs">
              <p className="text-slate-600">
                Academic Grouping (Stays Fixed):{' '}
                <strong className="text-slate-900">
                  {reassignModal.allocation.academicClass} - {reassignModal.allocation.academicSection}
                </strong>
              </p>
              <p className="text-slate-600">
                Current Arabic Placement:{' '}
                <strong className="text-emerald-800">
                  {reassignModal.allocation.arabicClassName} - {reassignModal.allocation.arabicSectionName}
                </strong>{' '}
                ({reassignModal.allocation.status})
              </p>
            </div>
            <Field label="Destination Arabic Class" required>
              <select
                className={selectClass}
                value={reassignForm.targetArabicClassId}
                onChange={(e) => setReassignForm({ ...reassignForm, targetArabicClassId: e.target.value, targetArabicSectionId: '' })}
                required
              >
                <option value="">Select Arabic Class</option>
                {activeArabicClasses
                  .filter((c) => String(c.branchId) === String(reassignModal.allocation.branchId))
                  .map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
              </select>
            </Field>
            <Field label="Destination Arabic Section" required>
              <select
                className={selectClass}
                value={reassignForm.targetArabicSectionId}
                onChange={(e) => setReassignForm({ ...reassignForm, targetArabicSectionId: e.target.value })}
                required
              >
                <option value="">Select Arabic Section</option>
                {reassignTargetSections.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name} ({s.filled}{s.capacity != null ? `/${s.capacity}` : ''} seats)
                  </option>
                ))}
              </select>
            </Field>
            <Field label="Remarks">
              <input
                className={inputClass}
                value={reassignForm.remarks}
                onChange={(e) => setReassignForm({ ...reassignForm, remarks: e.target.value })}
                placeholder="Reason for moving Arabic section (logged in history)"
              />
            </Field>
            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={() => setReassignModal({ open: false, allocation: null })} className="h-9 rounded-lg border border-slate-200 px-3 text-xs font-bold text-slate-600 cursor-pointer">Cancel</button>
              <button type="submit" disabled={saving || !reassignForm.targetArabicSectionId} className="h-9 rounded-lg bg-emerald-800 px-4 text-xs font-bold text-white hover:bg-emerald-700 disabled:opacity-50 cursor-pointer">
                {saving ? 'Moving...' : 'Confirm Move'}
              </button>
            </div>
          </form>
        )}
      </Modal>

      {/* SECTION ROSTER MODAL */}
      <Modal
        open={rosterModal.open}
        onClose={() => setRosterModal({ open: false, loading: false, section: null, students: [] })}
        title={rosterModal.section ? `${rosterModal.section.className} — ${rosterModal.section.name}` : 'Arabic Section Roster'}
        subtitle={`Session ${academicYear} • Active Arabic Section Students`}
        icon={Users}
        size="lg"
      >
        {rosterModal.loading ? (
          <div className="py-8 text-center text-xs text-slate-500">Loading section roster...</div>
        ) : rosterModal.students.length === 0 ? (
          <EmptyState title="No students in this Arabic section" message="Use Student Allocation to add students from any Academic section." />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 text-[10px] font-bold uppercase text-slate-500 border-b border-slate-100">
                <tr>
                  <th className="px-3 py-2">Student Name</th>
                  <th className="px-3 py-2">Admission No</th>
                  <th className="px-3 py-2">Academic Class & Section</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {rosterModal.students.map((st) => (
                  <tr key={st.studentId}>
                    <td className="px-3 py-2 font-bold text-slate-900">{st.name}</td>
                    <td className="px-3 py-2 font-mono text-[11px] text-slate-500">{st.admissionNo}</td>
                    <td className="px-3 py-2"><Pill tone="slate">{st.academicClass} {st.academicSection ? `- ${st.academicSection}` : ''}</Pill></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Modal>

      {/* STUDENT AUDIT HISTORY MODAL */}
      <Modal
        open={studentHistoryModal.open}
        onClose={() => setStudentHistoryModal({ open: false, loading: false, studentName: '', rows: [] })}
        title={`Arabic Allocation History: ${studentHistoryModal.studentName}`}
        icon={History}
        size="lg"
      >
        {studentHistoryModal.loading ? (
          <div className="py-8 text-center text-xs text-slate-500">Loading history...</div>
        ) : studentHistoryModal.rows.length === 0 ? (
          <EmptyState title="No history entries" message="No changes recorded for this student." />
        ) : (
          <div className="divide-y divide-slate-100">
            {studentHistoryModal.rows.map((h) => (
              <div key={h.id} className="py-2.5 text-xs">
                <div className="flex items-center justify-between">
                  <Pill tone={h.action_type === 'Reassigned' ? 'blue' : h.action_type === 'Deactivated' ? 'rose' : 'emerald'}>
                    {h.action_type}
                  </Pill>
                  <span className="text-[10.5px] text-slate-400">{new Date(h.changed_at).toLocaleString()}</span>
                </div>
                <p className="mt-1 font-semibold text-slate-800">
                  {h.previous_section_name_snapshot ? `${h.previous_class_name_snapshot} - ${h.previous_section_name_snapshot} → ` : ''}
                  {h.new_section_name_snapshot ? `${h.new_class_name_snapshot} - ${h.new_section_name_snapshot}` : 'Deactivated'}
                </p>
                <p className="text-[11px] text-slate-500">
                  By {h.staff_name_snapshot || 'System'} • Year {h.academic_year}{h.remarks ? ` • ${h.remarks}` : ''}
                </p>
              </div>
            ))}
          </div>
        )}
      </Modal>

      <ConfirmDialog
        open={confirmState.open}
        onClose={() => setConfirmState({ open: false, title: '', message: '', onConfirm: null })}
        onConfirm={confirmState.onConfirm}
        title={confirmState.title}
        message={confirmState.message}
      />

      {viewingStudentId && (
        <StudentDetailsModal
          studentId={viewingStudentId}
          onClose={() => setViewingStudentId(null)}
        />
      )}
    </div>
  )
}
