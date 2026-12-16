import { useEffect, useMemo, useState, useSyncExternalStore } from 'react'
import { useNavigate, useOutletContext } from 'react-router-dom'
import {
  Calendar, CheckCircle2, ChevronLeft, ChevronRight, ClipboardList, Download, Edit, Eye,
  FileText, Filter, Plus, Search, Trash2, Upload, Users, X, Save, Send, BellRing, Volume2,
} from 'lucide-react'
import { cn } from '../../../lib/utils'
import {
  NOTIFICATION_SOUND_PRESETS,
  getCachedSoundSettings,
  playNotificationSound,
} from '../../../lib/notificationSound'
import {
  homeworkBranches, homeworkAcademicYears, homeworkClasses, homeworkSections,
  homeworkSubjectsByClass, getSubjectsForClass, getBranchName,
  getAssignmentStats, getDerivedAssignmentStatus, todayISO,
} from '../../../data/homeworkData'
import {
  subscribe, getAssignments, getSubmissions, getHomeworkTeachers, getHomeworkTeacherDirectory,
  loadHomeworkStore, addAssignment, updateAssignment,
  deleteAssignment, updateSubmission, nextHomeworkId,
} from '../../../data/homeworkStore'

const statusBadge = {
  Draft: 'bg-slate-100 text-slate-700 border-slate-200',
  Assigned: 'bg-blue-50 text-blue-700 border-blue-200',
  'In Progress': 'bg-warning-bg text-warning-dark border-warning/30',
  Completed: 'bg-success-bg text-success-dark border-success/30',
  Overdue: 'bg-error-bg text-error border-error/30',
}
const subStatusBadge = {
  'Not Submitted': 'bg-slate-100 text-slate-400 border-slate-200',
  Submitted: 'bg-blue-50 text-blue-700 border-blue-200',
  'Late Submission': 'bg-warning-bg text-warning-dark border-warning/30',
  Evaluated: 'bg-success-bg text-success-dark border-success/30',
}

const emptyForm = () => ({
  branchId: '1', academicYear: '2026-2027', className: 'LKG', section: 'A', subject: 'English',
  teacherId: '', teacherName: '', title: '', homeworkDate: todayISO(), submissionDeadline: '',
  description: '', homeworkType: 'Written Work', attachment: null, maxMarks: '',
  allowFileSubmission: false, allowTextSubmission: false, status: 'Draft',
  notifyStudents: true, notificationSound: getCachedSoundSettings().soundPreset || 'warm_chime',
})

export function DailyHomeworkBoard() {
  const navigate = useNavigate()
  const { currentUser } = useOutletContext() || {}
  const canManageHomework = currentUser?.role === 'teacher'
  const assignments = useSyncExternalStore(subscribe, getAssignments, getAssignments)
  const submissions = useSyncExternalStore(subscribe, getSubmissions, getSubmissions)
  const liveTeachers = useSyncExternalStore(subscribe, getHomeworkTeachers, getHomeworkTeachers)
  const liveTeacherDirectory = useSyncExternalStore(
    subscribe,
    getHomeworkTeacherDirectory,
    getHomeworkTeacherDirectory,
  )

  useEffect(() => {
    loadHomeworkStore().catch(() => {})
  }, [])

  // filters
  const [f, setF] = useState({ branchId: '', academicYear: '', className: '', section: '', subject: '', teacherId: '', homeworkDate: '', submissionDeadline: '', status: '' })
  const [applied, setApplied] = useState({ ...f })
  const [search, setSearch] = useState('')
  const [page, setPage] = useState(1)
  const pageSize = 8

  // modals/views
  const [showForm, setShowForm] = useState(false)
  const [editing, setEditing] = useState(null)
  const [viewHw, setViewHw] = useState(null)
  const [deleteHw, setDeleteHw] = useState(null)
  const [subsHw, setSubsHw] = useState(null)
  const [form, setForm] = useState(emptyForm())
  const [errors, setErrors] = useState({})
  const [savingForm, setSavingForm] = useState(false)

  const teachersForBranch = useMemo(() => {
    if (!form.branchId || form.branchId === 'all') return liveTeachers
    return liveTeachers.filter(
      (t) => String(t.branchId) === String(form.branchId) || t.branchId === 'all',
    )
  }, [liveTeachers, form.branchId])
  const teacherLookup = useMemo(() => {
    const map = new Map()
    for (const t of liveTeacherDirectory) {
      map.set(String(t.id), t)
      if (t.employeeId) map.set(String(t.employeeId), t)
    }
    return map
  }, [liveTeacherDirectory])
  const subjectsForForm = getSubjectsForClass(form.className)
  const sectionsForForm = homeworkSections

  const enriched = useMemo(() => assignments.map((hw) => {
    const stats = getAssignmentStats(hw.id, submissions, hw)
    const derivedStatus = getDerivedAssignmentStatus(hw, stats)
    const matchedTeacher = hw.teacherId ? teacherLookup.get(String(hw.teacherId)) : null
    return {
      ...hw,
      teacherName: matchedTeacher ? matchedTeacher.name : hw.teacherName,
      stats,
      derivedStatus,
    }
  }), [assignments, submissions, teacherLookup])

  const filtered = useMemo(() => {
    return enriched.filter((hw) => {
      if (applied.branchId && hw.branchId !== applied.branchId) return false
      if (applied.academicYear && hw.academicYear !== applied.academicYear) return false
      if (applied.className && hw.className !== applied.className) return false
      if (applied.section && hw.section !== applied.section) return false
      if (applied.subject && hw.subject !== applied.subject) return false
      if (applied.teacherId && hw.teacherId !== applied.teacherId) return false
      if (applied.homeworkDate && hw.homeworkDate !== applied.homeworkDate) return false
      if (applied.submissionDeadline && hw.submissionDeadline !== applied.submissionDeadline) return false
      if (applied.status) {
        const st = hw.status === 'Draft' ? 'Draft' : hw.derivedStatus
        if (st !== applied.status) return false
      }
      if (search) {
        const q = search.toLowerCase()
        if (!hw.title.toLowerCase().includes(q) && !hw.subject.toLowerCase().includes(q)) return false
      }
      return true
    })
  }, [enriched, applied, search])

  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize))
  const pageItems = filtered.slice((page - 1) * pageSize, page * pageSize)

  const openAdd = () => { setEditing(null); setForm(emptyForm()); setErrors({}); setShowForm(true) }
  const openEdit = (hw) => {
    setEditing(hw)
    setForm({
      branchId: hw.branchId, academicYear: hw.academicYear, className: hw.className, section: hw.section,
      subject: hw.subject, teacherId: hw.teacherId, teacherName: hw.teacherName, title: hw.title,
      homeworkDate: hw.homeworkDate, submissionDeadline: hw.submissionDeadline, description: hw.description,
      homeworkType: hw.homeworkType, attachment: hw.attachment, maxMarks: hw.maxMarks ?? '',
      allowFileSubmission: !!hw.allowFileSubmission, allowTextSubmission: !!hw.allowTextSubmission, status: hw.status,
      notifyStudents: hw.notifyStudents !== false,
      notificationSound: hw.notificationSound || getCachedSoundSettings().soundPreset || 'warm_chime',
    })
    setErrors({}); setShowForm(true)
  }

  const validate = () => {
    const e = {}
    if (!form.branchId) e.branchId = 'Required'
    if (!form.academicYear) e.academicYear = 'Required'
    if (!form.className) e.className = 'Required'
    if (!form.section) e.section = 'Required'
    if (!form.subject) e.subject = 'Required'
    if (!form.teacherId) e.teacherId = 'Required'
    if (!form.title.trim()) e.title = 'Required'
    if (!form.homeworkDate) e.homeworkDate = 'Required'
    if (!form.submissionDeadline) e.submissionDeadline = 'Required'
    if (!form.description.trim()) e.description = 'Required'
    setErrors(e); return Object.keys(e).length === 0
  }

  const saveForm = async (publishState) => {
    if (!validate() || savingForm) return
    const teacher = liveTeachers.find((t) => String(t.id) === String(form.teacherId))
    const soundCfg = getCachedSoundSettings()
    const payload = {
      ...form,
      teacherName: teacher ? teacher.name : form.teacherName,
      maxMarks: form.maxMarks === '' ? null : Number(form.maxMarks),
      status: publishState,
      notifyStudents: publishState !== 'Draft' && form.notifyStudents !== false,
      notificationSound: form.notificationSound || soundCfg.soundPreset || 'warm_chime',
      customSoundName: (form.notificationSound || soundCfg.soundPreset) === 'custom' ? (soundCfg.customSoundName || '') : '',
    }
    setSavingForm(true)
    try {
      const result = editing
        ? await updateAssignment(editing.id, payload)
        : await addAssignment({ id: nextHomeworkId(), ...payload })
      setShowForm(false)
      if (publishState === 'Draft') {
        showToast('Homework saved as draft')
      } else if (payload.notifyStudents) {
        const studentCount = Number(result?.studentNotificationsSent || 0)
        showToast(
          studentCount > 0
            ? `Homework published & ${studentCount} student notification(s) sent`
            : 'Homework published & notification dispatched',
        )
      } else {
        showToast('Homework published successfully')
      }
    } catch (err) {
      showToast(err?.message || 'Unable to save homework')
    } finally {
      setSavingForm(false)
    }
  }

  const onTeacherChange = (id) => {
    const t = liveTeachers.find((x) => String(x.id) === String(id))
    setForm((p) => ({ ...p, teacherId: id, teacherName: t ? t.name : '' }))
  }
  const onClassChange = (cls) => {
    const subs = getSubjectsForClass(cls)
    setForm((p) => ({ ...p, className: cls, subject: subs.includes(p.subject) ? p.subject : (subs[0] || '') }))
  }
  const onFile = (e) => {
    const file = e.target.files?.[0]
    if (!file) return
    setForm((p) => ({ ...p, attachment: { name: file.name, size: `${Math.max(1, Math.round(file.size / 1024))} KB`, type: file.type } }))
    e.target.value = ''
  }

  const handleDelete = async () => {
    if (!deleteHw) return
    const deletingId = deleteHw.id
    try {
      await deleteAssignment(deletingId)
      setDeleteHw(null)
      if (viewHw?.id === deletingId) setViewHw(null)
      if (subsHw?.id === deletingId) setSubsHw(null)
      showToast('Homework deleted')
    } catch (err) {
      showToast(err?.message || 'Unable to delete homework')
    }
  }

  const applyFilters = () => { setApplied({ ...f }); setPage(1) }
  const resetFilters = () => { const r = { branchId: '', academicYear: '', className: '', section: '', subject: '', teacherId: '', homeworkDate: '', submissionDeadline: '', status: '' }; setF(r); setApplied(r); setSearch(''); setPage(1) }

  // Submissions view state
  const [subDetail, setSubDetail] = useState(null)
  const [evalSub, setEvalSub] = useState(null)
  const [evalForm, setEvalForm] = useState({ marksObtained: '', teacherRemarks: '' })
  const [evalError, setEvalError] = useState('')
  const [toast, setToast] = useState('')

  const showToast = (msg) => { setToast(msg); setTimeout(() => setToast(''), 2500) }
  const hwSubmissions = subsHw ? submissions.filter((s) => s.homeworkId === subsHw.id) : []

  const openEvaluate = (sub) => {
    setEvalSub(sub)
    setEvalForm({ marksObtained: sub.marksObtained ?? '', teacherRemarks: sub.teacherRemarks || '' })
    setEvalError('')
  }
  const saveEvaluation = (andNext = false) => {
    if (!evalSub || !subsHw) return
    const max = subsHw.maxMarks ?? 0
    const marks = Number(evalForm.marksObtained)
    if (evalForm.marksObtained === '' || isNaN(marks)) { setEvalError('Marks are required'); return }
    if (marks < 0) { setEvalError('Marks cannot be negative'); return }
    if (max != null && marks > max) { setEvalError(`Marks cannot exceed maximum (${max})`); return }
    updateSubmission(evalSub.id, {
      marksObtained: marks,
      teacherRemarks: evalForm.teacherRemarks,
      evaluationStatus: 'Evaluated',
      status: evalSub.status === 'Late Submission' ? 'Late Submission' : 'Evaluated',
      submissionDate: evalSub.submissionDate || todayISO(),
    })
    showToast('Evaluation saved')
    if (andNext) {
      const currentList = submissions.filter((s) => s.homeworkId === subsHw.id)
      const idx = currentList.findIndex((s) => s.id === evalSub.id)
      const next = currentList[idx + 1]
      if (next) openEvaluate({ ...next, marksObtained: next.id === evalSub.id ? marks : next.marksObtained, teacherRemarks: next.id === evalSub.id ? evalForm.teacherRemarks : next.teacherRemarks, evaluationStatus: next.id === evalSub.id ? 'Evaluated' : next.evaluationStatus })
      else setEvalSub(null)
    } else setEvalSub(null)
  }

  const currentViewHw = viewHw ? enriched.find((h) => h.id === viewHw.id) || viewHw : null
  const currentSubsHw = subsHw ? enriched.find((h) => h.id === subsHw.id) || subsHw : null

  return (
    <div className="space-y-5">
      {toast && <div className="fixed top-4 right-4 z-[60] rounded-xl bg-emerald-800 text-white px-4 py-2 text-xs font-semibold shadow-lg">{toast}</div>}

      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 rounded-2xl bg-white p-5 shadow-xs border border-slate-200">
        <div>
          <div className="flex items-center gap-2 text-[11px] text-slate-500 mb-1"><span>Homework</span><ChevronRight className="h-3 w-3" /><span className="text-slate-700 font-medium">Daily Homework Board</span></div>
          <h1 className="text-xl font-bold text-slate-900 tracking-tight flex items-center gap-2"><span className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-50 text-emerald-800"><FileText className="h-5 w-5" /></span>Daily Homework Board</h1>
          <p className="text-xs text-slate-500 mt-1">View, create, manage and monitor daily homework assignments</p>
        </div>
        <div className="flex items-center gap-2">
          <input type="date" value={f.homeworkDate} onChange={(e) => setF((p) => ({ ...p, homeworkDate: e.target.value }))} className="rounded-xl border border-slate-200 px-3 py-2 text-xs" />
          {canManageHomework ? (
            <button onClick={openAdd} className="flex items-center gap-2 rounded-xl bg-emerald-800 px-4 py-2.5 text-xs font-semibold text-white hover:bg-emerald-900"><Plus className="h-4 w-4" />Add Homework</button>
          ) : (
            <span className="rounded-xl border border-blue-200 bg-blue-50 px-3 py-2 text-[11px] font-semibold text-blue-800">View Only • Teachers assign homework</span>
          )}
        </div>
      </div>

      {/* Filters */}
      <div className="rounded-2xl bg-white p-4 shadow-xs border border-slate-200 space-y-3">
        <div className="flex items-center gap-2 text-sm font-semibold text-slate-800"><Filter className="h-4 w-4 text-emerald-700" />Filters</div>
        <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-5 gap-3 text-xs">
          <div><label className="text-[10px] font-semibold text-slate-600">Branch *</label>
            <select value={f.branchId} onChange={(e)=>setF(p=>({...p,branchId:e.target.value}))} className="mt-1 w-full rounded-lg border border-slate-200 px-2.5 py-2"><option value="">All</option>{homeworkBranches.filter(b=>b.id!=='all').map(b=><option key={b.id} value={b.id}>{b.name}</option>)}</select></div>
          <div><label className="text-[10px] font-semibold text-slate-600">Academic Year *</label>
            <select value={f.academicYear} onChange={(e)=>setF(p=>({...p,academicYear:e.target.value}))} className="mt-1 w-full rounded-lg border border-slate-200 px-2.5 py-2"><option value="">All</option>{homeworkAcademicYears.map(y=><option key={y}>{y}</option>)}</select></div>
          <div><label className="text-[10px] font-semibold text-slate-600">Class *</label>
            <select value={f.className} onChange={(e)=>setF(p=>({...p,className:e.target.value,section:'',subject:''}))} className="mt-1 w-full rounded-lg border border-slate-200 px-2.5 py-2"><option value="">All</option>{homeworkClasses.map(c=><option key={c}>{c}</option>)}</select></div>
          <div><label className="text-[10px] font-semibold text-slate-600">Section *</label>
            <select value={f.section} onChange={(e)=>setF(p=>({...p,section:e.target.value}))} className="mt-1 w-full rounded-lg border border-slate-200 px-2.5 py-2"><option value="">All</option>{homeworkSections.map(s=><option key={s}>{s}</option>)}</select></div>
          <div><label className="text-[10px] font-semibold text-slate-600">Subject</label>
            <select value={f.subject} onChange={(e)=>setF(p=>({...p,subject:e.target.value}))} className="mt-1 w-full rounded-lg border border-slate-200 px-2.5 py-2"><option value="">All</option>{(f.className?getSubjectsForClass(f.className):Object.values(homeworkSubjectsByClass).flat().filter((v,i,a)=>a.indexOf(v)===i)).map(s=><option key={s}>{s}</option>)}</select></div>
          <div><label className="text-[10px] font-semibold text-slate-600">Teacher</label>
            <select value={f.teacherId} onChange={(e)=>setF(p=>({...p,teacherId:e.target.value}))} className="mt-1 w-full rounded-lg border border-slate-200 px-2.5 py-2"><option value="">All</option>{liveTeachers.map(t=><option key={t.id} value={t.id}>{t.name}</option>)}</select></div>
          <div><label className="text-[10px] font-semibold text-slate-600">Submission Deadline</label>
            <input type="date" value={f.submissionDeadline} onChange={(e)=>setF(p=>({...p,submissionDeadline:e.target.value}))} className="mt-1 w-full rounded-lg border border-slate-200 px-2.5 py-2" /></div>
          <div><label className="text-[10px] font-semibold text-slate-600">Status</label>
            <select value={f.status} onChange={(e)=>setF(p=>({...p,status:e.target.value}))} className="mt-1 w-full rounded-lg border border-slate-200 px-2.5 py-2"><option value="">All</option><option>Draft</option><option>Assigned</option><option>In Progress</option><option>Completed</option><option>Overdue</option></select></div>
        </div>
        <div className="flex items-center gap-2 pt-1">
          <button onClick={applyFilters} className="rounded-xl bg-emerald-800 text-white px-4 py-2 text-xs font-semibold hover:bg-emerald-900">Filter</button>
          <button onClick={resetFilters} className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50">Reset</button>
        </div>
      </div>

      {/* List */}
      <div className="rounded-2xl bg-white shadow-xs border border-slate-200 overflow-hidden">
        <div className="p-4 border-b border-slate-100 flex flex-col sm:flex-row gap-3 sm:items-center sm:justify-between">
          <div className="relative w-full sm:w-80"><Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" /><input value={search} onChange={(e)=>{setSearch(e.target.value);setPage(1)}} placeholder="Search by title or subject..." className="w-full rounded-xl border border-slate-200 bg-slate-50 pl-9 pr-3 py-2 text-xs focus:border-emerald-600 focus:bg-white focus:outline-none" /></div>
          <div className="text-xs text-slate-500">{filtered.length} homework(s)</div>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs min-w-[1100px]">
            <thead className="bg-slate-50 text-slate-600 border-b border-slate-200"><tr>
              <th className="p-3">SL No</th><th className="p-3">Homework Title</th><th className="p-3">Branch</th><th className="p-3">Class</th><th className="p-3">Section</th><th className="p-3">Subject</th><th className="p-3">Assigned Teacher</th><th className="p-3">Homework Date</th><th className="p-3">Submission Date</th><th className="p-3">Total Students</th><th className="p-3">Submitted</th><th className="p-3">Pending</th><th className="p-3">Status</th><th className="p-3 text-right">Actions</th>
            </tr></thead>
            <tbody className="divide-y divide-slate-100">
              {pageItems.length === 0 && <tr><td colSpan={14} className="p-8 text-center text-slate-500">No homework assignments found. Try adjusting filters or add a new homework.</td></tr>}
              {pageItems.map((hw, idx) => {
                const status = hw.status === 'Draft' ? 'Draft' : hw.derivedStatus
                return (
                  <tr key={hw.id} className="hover:bg-slate-50/70">
                    <td className="p-3 font-medium text-slate-700">{(page - 1) * pageSize + idx + 1}</td>
                    <td className="p-3 font-semibold text-slate-900 max-w-[220px]"><div className="truncate" title={hw.title}>{hw.title}</div></td>
                    <td className="p-3 text-slate-600 max-w-[160px] truncate">{getBranchName(hw.branchId)}</td>
                    <td className="p-3">{hw.className}</td><td className="p-3">{hw.section}</td><td className="p-3">{hw.subject}</td>
                    <td className="p-3 text-slate-700">{hw.teacherName}</td>
                    <td className="p-3">{hw.homeworkDate}</td><td className="p-3">{hw.submissionDeadline}</td>
                    <td className="p-3 font-semibold">{hw.stats.total}</td><td className="p-3 text-emerald-700 font-semibold">{hw.stats.submitted}</td><td className="p-3 text-rose-600 font-semibold">{hw.stats.pending}</td>
                    <td className="p-3"><span className={cn('px-2 py-0.5 rounded-full border text-[10px] font-bold', statusBadge[status] || statusBadge.Assigned)}>{status}</span></td>
                    <td className="p-3">
                      <div className="flex items-center justify-end gap-1">
                        <button title="View Homework" onClick={()=>setViewHw(hw)} className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 hover:text-emerald-800"><Eye className="h-4 w-4"/></button>
                        {canManageHomework && (
                          <button title="Edit Homework" onClick={()=>openEdit(hw)} className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 hover:text-blue-700"><Edit className="h-4 w-4"/></button>
                        )}
                        <button title="View Submissions" onClick={()=>setSubsHw(hw)} className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 hover:text-indigo-700"><ClipboardList className="h-4 w-4"/></button>
                        {canManageHomework && (
                          <button title="Delete Homework" onClick={()=>setDeleteHw(hw)} className="p-1.5 rounded-lg text-slate-500 hover:bg-rose-50 hover:text-rose-600"><Trash2 className="h-4 w-4"/></button>
                        )}
                      </div>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
        <div className="flex items-center justify-between p-3 border-t border-slate-100 text-xs text-slate-600">
          <span>Page {page} of {totalPages}</span>
          <div className="flex items-center gap-1">
            <button disabled={page<=1} onClick={()=>setPage(p=>p-1)} className="p-1.5 rounded-lg border border-slate-200 disabled:opacity-40"><ChevronLeft className="h-4 w-4"/></button>
            <button disabled={page>=totalPages} onClick={()=>setPage(p=>p+1)} className="p-1.5 rounded-lg border border-slate-200 disabled:opacity-40"><ChevronRight className="h-4 w-4"/></button>
          </div>
        </div>
      </div>

      {/* ADD/EDIT MODAL */}
      {showForm && (
        <Modal title={editing ? 'Edit Homework' : 'Add Homework'} onClose={()=>setShowForm(false)} wide>
          <div className="space-y-5 text-xs max-h-[70vh] overflow-y-auto pr-1">
            <Section title="1. Basic Details">
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                <Field label="Branch *" error={errors.branchId}><select value={form.branchId} onChange={(e)=>setForm(p=>({...p,branchId:e.target.value}))} className={inp(errors.branchId)}><option value="">Select</option>{homeworkBranches.filter(b=>b.id!=='all').map(b=><option key={b.id} value={b.id}>{b.name}</option>)}</select></Field>
                <Field label="Academic Year *" error={errors.academicYear}><select value={form.academicYear} onChange={(e)=>setForm(p=>({...p,academicYear:e.target.value}))} className={inp(errors.academicYear)}>{homeworkAcademicYears.map(y=><option key={y}>{y}</option>)}</select></Field>
                <Field label="Class *" error={errors.className}><select value={form.className} onChange={(e)=>onClassChange(e.target.value)} className={inp(errors.className)}>{homeworkClasses.map(c=><option key={c}>{c}</option>)}</select></Field>
                <Field label="Section *" error={errors.section}><select value={form.section} onChange={(e)=>setForm(p=>({...p,section:e.target.value}))} className={inp(errors.section)}>{homeworkSections.map(s=><option key={s}>{s}</option>)}</select></Field>
                <Field label="Subject *" error={errors.subject}><select value={form.subject} onChange={(e)=>setForm(p=>({...p,subject:e.target.value}))} className={inp(errors.subject)}>{subjectsForForm.map(s=><option key={s}>{s}</option>)}</select></Field>
                <Field label="Teacher *" error={errors.teacherId}><select value={form.teacherId} onChange={(e)=>onTeacherChange(e.target.value)} className={inp(errors.teacherId)}><option value="">Select Teacher</option>{teachersForBranch.map(t=><option key={t.id} value={t.id}>{t.name}</option>)}</select></Field>
                <Field label="Homework Title *" error={errors.title}><input value={form.title} onChange={(e)=>setForm(p=>({...p,title:e.target.value}))} className={inp(errors.title)} placeholder="Enter title" /></Field>
                <Field label="Homework Date *" error={errors.homeworkDate}><input type="date" value={form.homeworkDate} onChange={(e)=>setForm(p=>({...p,homeworkDate:e.target.value}))} className={inp(errors.homeworkDate)} /></Field>
                <Field label="Submission Deadline *" error={errors.submissionDeadline}><input type="date" value={form.submissionDeadline} onChange={(e)=>setForm(p=>({...p,submissionDeadline:e.target.value}))} className={inp(errors.submissionDeadline)} /></Field>
              </div>
            </Section>
            <Section title="2. Homework Description">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="sm:col-span-2"><Field label="Description / Instructions *" error={errors.description}><textarea rows={4} value={form.description} onChange={(e)=>setForm(p=>({...p,description:e.target.value}))} className={inp(errors.description)} placeholder="Detailed instructions..." /></Field></div>
                <Field label="Homework Type"><select value={form.homeworkType} onChange={(e)=>setForm(p=>({...p,homeworkType:e.target.value}))} className={inp(false)}>{['Written Work','Reading','Assignment','Project','Worksheet','Practical Activity','Other'].map(t=><option key={t}>{t}</option>)}</select></Field>
              </div>
            </Section>
            <Section title="3. Attachment">
              <div className="flex flex-col gap-2">
                <label className="inline-flex items-center gap-2 rounded-xl border border-dashed border-slate-300 px-4 py-3 cursor-pointer hover:bg-slate-50 w-fit"><Upload className="h-4 w-4 text-slate-500"/><span className="text-slate-600">Upload PDF, DOC/DOCX, JPG/PNG</span><input type="file" className="hidden" accept=".pdf,.doc,.docx,.jpg,.jpeg,.png" onChange={onFile} /></label>
                {form.attachment && <div className="flex items-center justify-between rounded-lg border border-slate-200 bg-slate-50 px-3 py-2"><div><span className="font-medium text-slate-800">{form.attachment.name}</span> <span className="text-slate-500">({form.attachment.size})</span></div><button onClick={()=>setForm(p=>({...p,attachment:null}))} className="text-rose-600 font-semibold">Remove</button></div>}
              </div>
            </Section>
            <Section title="4. Additional Options">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 items-end">
                <Field label="Maximum Marks (optional)"><input type="number" min="0" value={form.maxMarks} onChange={(e)=>setForm(p=>({...p,maxMarks:e.target.value}))} className={inp(false)} placeholder="e.g. 20" /></Field>
                <label className="flex items-center gap-2 pb-2"><input type="checkbox" checked={form.allowFileSubmission} onChange={(e)=>setForm(p=>({...p,allowFileSubmission:e.target.checked}))} /><span>Allow File Submission</span></label>
                <label className="flex items-center gap-2 pb-2"><input type="checkbox" checked={form.allowTextSubmission} onChange={(e)=>setForm(p=>({...p,allowTextSubmission:e.target.checked}))} /><span>Allow Text Submission</span></label>
                <Field label="Homework Status"><select value={form.status} onChange={(e)=>setForm(p=>({...p,status:e.target.value}))} className={inp(false)}><option value="Draft">Draft</option><option value="Published">Publish</option></select></Field>
              </div>
              <div className="mt-3 grid grid-cols-1 sm:grid-cols-2 gap-3 rounded-xl border border-emerald-200 bg-emerald-50/50 p-3 items-center">
                <label className="flex items-center gap-2 font-semibold text-emerald-950 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={form.notifyStudents !== false}
                    onChange={(e) => setForm((p) => ({ ...p, notifyStudents: e.target.checked }))}
                  />
                  <BellRing className="h-3.5 w-3.5 text-emerald-700 shrink-0" />
                  <span>Send notification when homework is assigned</span>
                </label>
                <div className="flex items-center gap-2">
                  <select
                    value={form.notificationSound || 'warm_chime'}
                    onChange={(e) => setForm((p) => ({ ...p, notificationSound: e.target.value }))}
                    className={inp(false)}
                    disabled={form.notifyStudents === false}
                  >
                    {NOTIFICATION_SOUND_PRESETS.map((preset) => (
                      <option key={preset.id} value={preset.id}>{preset.label}</option>
                    ))}
                  </select>
                  <button
                    type="button"
                    onClick={() => playNotificationSound(getCachedSoundSettings(), form.notificationSound || 'warm_chime')}
                    className="inline-flex shrink-0 items-center gap-1 rounded-lg border border-emerald-700 bg-white px-2.5 py-2 text-[11px] font-semibold text-emerald-800 hover:bg-emerald-50"
                    title="Preview notification sound"
                  >
                    <Volume2 className="h-3.5 w-3.5" />
                    Test
                  </button>
                </div>
              </div>
            </Section>
          </div>
          <div className="flex flex-wrap items-center justify-end gap-2 pt-4 border-t border-slate-100 mt-4">
            <button onClick={()=>setShowForm(false)} className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50">Cancel</button>
            <button disabled={savingForm} onClick={()=>saveForm('Draft')} className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-700 text-emerald-800 px-4 py-2 text-xs font-semibold hover:bg-emerald-50 disabled:opacity-60"><Save className="h-3.5 w-3.5"/>Save as Draft</button>
            <button disabled={savingForm} onClick={()=>saveForm('Published')} className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-800 text-white px-4 py-2 text-xs font-semibold hover:bg-emerald-900 disabled:opacity-60"><Send className="h-3.5 w-3.5"/>{savingForm ? 'Publishing...' : 'Publish Homework'}</button>
          </div>
        </Modal>
      )}

      {/* VIEW DETAILS */}
      {currentViewHw && (
        <Modal title="Homework Details" onClose={()=>setViewHw(null)} wide>
          <div className="space-y-4 text-xs">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div><h3 className="text-base font-bold text-slate-900">{currentViewHw.title}</h3><p className="text-slate-500 mt-0.5">{getBranchName(currentViewHw.branchId)} • {currentViewHw.className} {currentViewHw.section} • {currentViewHw.subject}</p></div>
              <span className={cn('px-2.5 py-1 rounded-full border text-[10px] font-bold', statusBadge[currentViewHw.status==='Draft'?'Draft':currentViewHw.derivedStatus])}>{currentViewHw.status==='Draft'?'Draft':currentViewHw.derivedStatus}</span>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <Info label="Assigned Teacher" value={currentViewHw.teacherName} />
              <Info label="Homework Date" value={currentViewHw.homeworkDate} />
              <Info label="Submission Deadline" value={currentViewHw.submissionDeadline} />
              <Info label="Maximum Marks" value={currentViewHw.maxMarks ?? 'N/A'} />
            </div>
            <div className="rounded-xl border border-slate-200 p-3 bg-slate-50"><div className="text-[10px] font-bold text-slate-500 uppercase mb-1">Description</div><p className="text-slate-700 whitespace-pre-wrap">{currentViewHw.description}</p></div>
            <div><div className="text-[10px] font-bold text-slate-500 uppercase mb-1">Attachment</div>{currentViewHw.attachment ? <div className="flex items-center gap-2 text-slate-700"><FileText className="h-4 w-4"/>{currentViewHw.attachment.name} <span className="text-slate-400">({currentViewHw.attachment.size})</span></div> : <span className="text-slate-400">No attachment</span>}</div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <SummaryCard label="Total Students" value={currentViewHw.stats.total} color="slate" />
              <SummaryCard label="Submitted" value={currentViewHw.stats.submitted} color="emerald" />
              <SummaryCard label="Pending" value={currentViewHw.stats.pending} color="rose" />
              <SummaryCard label="Evaluated" value={currentViewHw.stats.evaluated} color="blue" />
            </div>
          </div>
          <div className="flex items-center justify-end gap-2 pt-4 border-t border-slate-100 mt-4">
            {canManageHomework && (
              <button onClick={()=>{setViewHw(null); openEdit(currentViewHw)}} className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50">Edit Homework</button>
            )}
            <button onClick={()=>{setViewHw(null); setSubsHw(currentViewHw)}} className="rounded-xl bg-emerald-800 text-white px-4 py-2 text-xs font-semibold hover:bg-emerald-900">View Submissions</button>
          </div>
        </Modal>
      )}

      {/* SUBMISSIONS MANAGEMENT */}
      {currentSubsHw && (
        <Modal title={`Submissions: ${currentSubsHw.title}`} onClose={()=>{setSubsHw(null); setSubDetail(null); setEvalSub(null)}} wide>
          <div className="text-xs space-y-3">
            <div className="flex flex-wrap items-center gap-3 text-slate-600"><span className="font-semibold text-slate-900">{currentSubsHw.className} - {currentSubsHw.section}</span><span>{currentSubsHw.subject}</span><span>Deadline: {currentSubsHw.submissionDeadline}</span></div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              <SummaryCard label="Total" value={currentSubsHw.stats.total} color="slate" />
              <SummaryCard label="Submitted" value={currentSubsHw.stats.submitted} color="emerald" />
              <SummaryCard label="Pending" value={currentSubsHw.stats.pending} color="rose" />
              <SummaryCard label="Evaluated" value={currentSubsHw.stats.evaluated} color="blue" />
            </div>
            <div className="overflow-x-auto border border-slate-200 rounded-xl">
              <table className="w-full text-left min-w-[900px]">
                <thead className="bg-slate-50 text-slate-600 border-b border-slate-200"><tr>
                  <th className="p-2.5">SL</th><th className="p-2.5">Student Name</th><th className="p-2.5">Admission No</th><th className="p-2.5">Roll No</th><th className="p-2.5">Class</th><th className="p-2.5">Section</th><th className="p-2.5">Submission Date</th><th className="p-2.5">Type</th><th className="p-2.5">Attachment</th><th className="p-2.5">Status</th><th className="p-2.5">Marks</th><th className="p-2.5 text-right">Actions</th>
                </tr></thead>
                <tbody className="divide-y divide-slate-100">
                  {hwSubmissions.map((s, i) => (
                    <tr key={s.id} className="hover:bg-slate-50">
                      <td className="p-2.5">{i+1}</td>
                      <td className="p-2.5 font-semibold text-slate-800">{s.studentName}</td>
                      <td className="p-2.5">{s.admissionNo}</td><td className="p-2.5">{s.rollNo}</td>
                      <td className="p-2.5">{s.className}</td><td className="p-2.5">{s.section}</td>
                      <td className="p-2.5">{s.submissionDate || '-'}</td><td className="p-2.5">{s.submissionType || '-'}</td>
                      <td className="p-2.5">{s.attachment ? s.attachment.name : '-'}</td>
                      <td className="p-2.5"><span className={cn('px-2 py-0.5 rounded-full border text-[10px] font-bold', subStatusBadge[s.status] || subStatusBadge['Not Submitted'])}>{s.evaluationStatus==='Evaluated' && s.status!=='Late Submission' ? 'Evaluated' : s.status}</span></td>
                      <td className="p-2.5 font-semibold">{s.marksObtained != null ? `${s.marksObtained}/${currentSubsHw.maxMarks ?? '-'}` : '-'}</td>
                      <td className="p-2.5"><div className="flex items-center justify-end gap-1">
                        <button onClick={()=>setSubDetail(s)} className="px-2 py-1 rounded-lg border border-slate-200 hover:bg-slate-100 font-semibold">View</button>
                        {canManageHomework && (
                          <button onClick={()=>openEvaluate(s)} className="px-2 py-1 rounded-lg bg-success-bg text-success-dark border border-success/30 hover:bg-emerald-100 font-semibold">Evaluate</button>
                        )}
                      </div></td>
                    </tr>
                  ))}
                  {hwSubmissions.length===0 && <tr><td colSpan={12} className="p-6 text-center text-slate-500">No students found for this class/section.</td></tr>}
                </tbody>
              </table>
            </div>
          </div>
        </Modal>
      )}

      {/* SUBMISSION DETAIL */}
      {subDetail && currentSubsHw && (
        <Modal title="Submission Details" onClose={()=>setSubDetail(null)}>
          <div className="text-xs space-y-3">
            <div className="grid grid-cols-2 gap-3">
              <Info label="Student" value={`${subDetail.studentName} (${subDetail.admissionNo})`} />
              <Info label="Roll No" value={subDetail.rollNo} />
              <Info label="Class / Section" value={`${subDetail.className} - ${subDetail.section}`} />
              <Info label="Homework" value={currentSubsHw.title} />
              <Info label="Submission Date" value={subDetail.submissionDate || 'Not submitted'} />
              <Info label="Status" value={subDetail.evaluationStatus==='Evaluated' && subDetail.status!=='Late Submission' ? 'Evaluated' : subDetail.status} />
            </div>
            <div className="rounded-xl border border-slate-200 p-3"><div className="text-[10px] font-bold text-slate-500 uppercase mb-1">Student Answer / Text Response</div><p className="text-slate-700 whitespace-pre-wrap">{subDetail.textResponse || 'No text response provided.'}</p></div>
            <div className="flex items-center justify-between rounded-xl border border-slate-200 p-3"><div><div className="text-[10px] font-bold text-slate-500 uppercase mb-1">Uploaded Attachment</div><div className="text-slate-700">{subDetail.attachment ? `${subDetail.attachment.name} (${subDetail.attachment.size})` : 'No attachment'}</div></div>
              {subDetail.attachment && <button onClick={()=>showToast('Download started (mock): '+subDetail.attachment.name)} className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-1.5 font-semibold hover:bg-slate-50"><Download className="h-3.5 w-3.5"/>Download</button>}
            </div>
          </div>
        </Modal>
      )}

      {/* EVALUATION */}
      {evalSub && currentSubsHw && (
        <Modal title="Evaluate Submission" onClose={()=>setEvalSub(null)}>
          <div className="text-xs space-y-3">
            <div className="grid grid-cols-2 gap-3">
              <Info label="Student Name" value={evalSub.studentName} />
              <Info label="Homework Title" value={currentSubsHw.title} />
              <Info label="Maximum Marks" value={currentSubsHw.maxMarks ?? 'N/A'} />
              <Info label="Current Status" value={evalSub.evaluationStatus} />
            </div>
            <Field label="Marks Obtained *" error={evalError}><input type="number" min="0" value={evalForm.marksObtained} onChange={(e)=>{setEvalForm(p=>({...p,marksObtained:e.target.value})); setEvalError('')}} className={inp(evalError)} /></Field>
            <Field label="Teacher Remarks"><textarea rows={3} value={evalForm.teacherRemarks} onChange={(e)=>setEvalForm(p=>({...p,teacherRemarks:e.target.value}))} className={inp(false)} placeholder="Feedback for student..." /></Field>
          </div>
          <div className="flex items-center justify-end gap-2 pt-4 border-t border-slate-100 mt-4">
            <button onClick={()=>setEvalSub(null)} className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-700">Cancel</button>
            <button onClick={()=>saveEvaluation(false)} className="rounded-xl border border-emerald-700 text-emerald-800 px-4 py-2 text-xs font-semibold hover:bg-emerald-50">Save Evaluation</button>
            <button onClick={()=>saveEvaluation(true)} className="rounded-xl bg-emerald-800 text-white px-4 py-2 text-xs font-semibold hover:bg-emerald-900">Save &amp; Next Student</button>
          </div>
        </Modal>
      )}

      {/* DELETE CONFIRM */}
      {deleteHw && (
        <Modal title="Delete Homework" onClose={()=>setDeleteHw(null)}>
          <div className="text-xs space-y-3">
            <p className="text-slate-700">Are you sure you want to delete <span className="font-bold">{deleteHw.title}</span>? This will remove the homework and all related student submission records.</p>
            <div className="flex items-center justify-end gap-2 pt-2">
              <button onClick={()=>setDeleteHw(null)} className="rounded-xl border border-slate-200 px-4 py-2 font-semibold text-slate-700">Cancel</button>
              <button onClick={handleDelete} className="rounded-xl bg-rose-600 text-white px-4 py-2 font-semibold hover:bg-rose-700">Delete</button>
            </div>
          </div>
        </Modal>
      )}
    </div>
  )
}

function Modal({ title, onClose, children, wide }) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
      <div className={cn('w-full rounded-2xl bg-white p-5 shadow-2xl border border-slate-200 max-h-[90vh] flex flex-col', wide ? 'max-w-5xl' : 'max-w-xl')}>
        <div className="flex items-center justify-between pb-3 border-b border-slate-100 mb-2">
          <h3 className="text-sm font-bold text-slate-900">{title}</h3>
          <button onClick={onClose} className="rounded-lg p-1 text-slate-400 hover:bg-slate-100"><X className="h-4 w-4" /></button>
        </div>
        <div className="overflow-y-auto">{children}</div>
      </div>
    </div>
  )
}
function Section({ title, children }) { return <div className="space-y-2"><h4 className="text-[11px] font-extrabold uppercase tracking-wide text-emerald-800">{title}</h4>{children}</div> }
function Field({ label, error, children }) { return <div><label className="text-[11px] font-semibold text-slate-700">{label}</label><div className="mt-1">{children}</div>{error && <p className="text-[10px] text-rose-600 mt-0.5">{error}</p>}</div> }
function Info({ label, value }) { return <div><div className="text-[10px] text-slate-500 font-semibold uppercase">{label}</div><div className="text-slate-800 font-medium mt-0.5">{value}</div></div> }
function SummaryCard({ label, value, color }) { const c={slate:'bg-slate-50 border-slate-200 text-slate-900',emerald:'bg-emerald-50 border-emerald-200 text-emerald-900',rose:'bg-rose-50 border-rose-200 text-rose-900',blue:'bg-blue-50 border-blue-200 text-blue-900'}[color]||'bg-slate-50 border-slate-200'; return <div className={cn('rounded-xl border p-3', c)}><div className="text-[10px] font-semibold opacity-80">{label}</div><div className="text-lg font-extrabold mt-0.5">{value}</div></div> }
const inp = (err) => cn('w-full rounded-lg border px-2.5 py-2 text-xs focus:outline-none focus:ring-1', err ? 'border-rose-400 focus:ring-rose-300' : 'border-slate-200 focus:border-emerald-600 focus:ring-emerald-200')
