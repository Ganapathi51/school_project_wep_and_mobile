import { useEffect, useMemo, useRef, useState } from 'react'
import { useOutletContext } from 'react-router-dom'
import {
  AlertCircle,
  Calendar,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  CreditCard,
  Filter,
  Search,
  Sparkles,
  Users,
  X,
} from 'lucide-react'
import { adminBranches } from '../../data/adminData'
import {
  buildStudentCardData,
  formatCardDate,
  idCardStudents as fallbackStudents,
} from '../../data/idCardData'
import { issuedIdCardApi, loadIdCardStore, useIdCardStore } from '../../data/idCardStore'
import { IdCardPreviewPanel } from '../../components/admin/IdCardPreviewPanel'
import { IssuedIdCardsTable } from '../../components/admin/IssuedIdCardsTable'
import { getInitials } from '../../lib/employeeUtils'
import { parseJsonResponse } from '../../lib/utils'

const PAGE_SIZE = 8

const toIsoDate = (date) => date.toISOString().slice(0, 10)
const today = toIsoDate(new Date())
const nextYear = (() => {
  const date = new Date()
  date.setFullYear(date.getFullYear() + 1)
  return toIsoDate(date)
})()

const unique = (values) => [...new Set(values)]

export function AdminStudentIdCards() {
  const outletCtx = useOutletContext() || {}
  const selectedBranch = outletCtx.selectedBranch || 'all'
  const branchesList = Array.isArray(outletCtx.branchesList) && outletCtx.branchesList.length
    ? outletCtx.branchesList
    : adminBranches
  const realBranches = useMemo(
    () => branchesList.filter((branch) => branch.id !== 'all'),
    [branchesList],
  )
  const { templates } = useIdCardStore()
  const studentTemplates = useMemo(
    () => templates.filter((template) => template.applicableUser === 'Student'),
    [templates],
  )

  const [viewTab, setViewTab] = useState('generate')
  const [liveStudents, setLiveStudents] = useState(fallbackStudents)
  const [issuedCards, setIssuedCards] = useState([])
  const [loadingIssued, setLoadingIssued] = useState(true)
  const [form, setForm] = useState({
    branchId: selectedBranch !== 'all' ? selectedBranch : String(realBranches[0]?.id || ''),
    class: '',
    section: '',
    templateId: '',
  })

  useEffect(() => {
    const validIds = new Set(realBranches.map((b) => String(b.id)))
    const fallback = selectedBranch !== 'all' && validIds.has(String(selectedBranch))
      ? String(selectedBranch)
      : String(realBranches[0]?.id || '')
    if (!fallback) return
    setForm((prev) => (validIds.has(String(prev.branchId)) ? prev : { ...prev, branchId: fallback, class: '', section: '' }))
  }, [realBranches, selectedBranch])
  const [applied, setApplied] = useState(null)
  const [searchTerm, setSearchTerm] = useState('')
  const [page, setPage] = useState(1)
  const [selectedIds, setSelectedIds] = useState([])
  const [printDate, setPrintDate] = useState(today)
  const [expiryDate, setExpiryDate] = useState(nextYear)
  const [mode, setMode] = useState('select')
  const [feedback, setFeedback] = useState(null)
  const selectAllRef = useRef(null)

  useEffect(() => {
    loadIdCardStore().catch(() => {})
    fetch('/api/students', { credentials: 'include' })
      .then(async (response) => {
        const data = await parseJsonResponse(response, 'Could not load students.')
        if (response.ok && Array.isArray(data.students) && data.students.length > 0) {
          setLiveStudents(
            data.students.map((student) => ({
              ...student,
              registerNo: student.admissionNo || student.registerNo || '',
              mobile: student.contact || student.mobile || '',
              photo: student.studentPhoto || student.photo || '',
              category: student.category || 'Regular',
              bloodGroup: student.bloodGroup || 'O+',
              dob: student.dob || '',
              avatarColor: student.avatarColor || 'bg-emerald-100 text-emerald-800',
            })),
          )
        }
      })
      .catch(() => {})
    issuedIdCardApi
      .list('Student')
      .then((cards) => setIssuedCards(cards))
      .catch(() => {})
      .finally(() => setLoadingIssued(false))
  }, [])

  useEffect(() => {
    if (!studentTemplates.some((template) => template.id === form.templateId)) {
      setForm((previous) => ({
        ...previous,
        templateId: studentTemplates[0]?.id || '',
      }))
    }
  }, [studentTemplates, form.templateId])

  useEffect(() => {
    if (!feedback) return
    const timer = setTimeout(() => setFeedback(null), 4500)
    return () => clearTimeout(timer)
  }, [feedback])

  useEffect(() => {
    setPage(1)
  }, [searchTerm, applied])

  const branchStudents = useMemo(
    () => liveStudents.filter((student) => student.branchId === form.branchId),
    [liveStudents, form.branchId],
  )

  const availableClasses = useMemo(
    () => unique(branchStudents.map((student) => student.class)),
    [branchStudents],
  )

  const availableSections = useMemo(() => {
    if (!form.class) return []
    return unique(
      branchStudents
        .filter((student) => student.class === form.class)
        .map((student) => student.section),
    )
  }, [branchStudents, form.class])

  const appliedBranch = branchesList.find((branch) => branch.id === applied?.branchId)
  const appliedTemplate = studentTemplates.find((template) => template.id === applied?.templateId)

  const filteredStudents = useMemo(() => {
    if (!applied) return []
    const query = searchTerm.trim().toLowerCase()
    return liveStudents.filter((student) => {
      const matchesGround =
        student.branchId === applied.branchId &&
        student.class === applied.class &&
        student.section === applied.section
      const matchesSearch =
        !query ||
        student.name.toLowerCase().includes(query) ||
        String(student.registerNo || '').toLowerCase().includes(query) ||
        String(student.rollNo || '').toLowerCase().includes(query) ||
        String(student.mobile || '').toLowerCase().includes(query)
      return matchesGround && matchesSearch
    })
  }, [liveStudents, applied, searchTerm])

  const totalPages = Math.max(1, Math.ceil(filteredStudents.length / PAGE_SIZE))
  const currentPage = Math.min(page, totalPages)
  const pageStudents = filteredStudents.slice(
    (currentPage - 1) * PAGE_SIZE,
    currentPage * PAGE_SIZE,
  )

  const selectableIds = filteredStudents.map((student) => student.id)
  const selectedOnFilter = selectableIds.filter((id) => selectedIds.includes(id))
  const allSelected =
    selectableIds.length > 0 && selectableIds.every((id) => selectedIds.includes(id))
  const someSelected = selectedOnFilter.length > 0

  useEffect(() => {
    if (selectAllRef.current) {
      selectAllRef.current.indeterminate = someSelected && !allSelected
    }
  }, [someSelected, allSelected])

  const selectedStudents = useMemo(
    () =>
      liveStudents.filter(
        (student) => selectedIds.includes(student.id) && filteredStudents.includes(student),
      ),
    [liveStudents, selectedIds, filteredStudents],
  )

  const toggleOne = (id) => {
    setSelectedIds((previous) =>
      previous.includes(id) ? previous.filter((value) => value !== id) : [...previous, id],
    )
  }

  const toggleAll = () => {
    if (allSelected) {
      setSelectedIds((previous) => previous.filter((id) => !selectableIds.includes(id)))
    } else {
      setSelectedIds((previous) => [...new Set([...previous, ...selectableIds])])
    }
  }

  const handleFilter = () => {
    if (!form.branchId || !form.class || !form.section || !form.templateId) {
      setFeedback({
        type: 'error',
        message: 'Select branch, class, section and a student template before filtering.',
      })
      return
    }
    setApplied({ ...form })
    setSelectedIds([])
    setPage(1)
    setFeedback(null)
  }

  const handleGenerate = async () => {
    if (!applied) {
      setFeedback({ type: 'error', message: 'Apply the ground filters first.' })
      return
    }
    if (selectedStudents.length === 0) {
      setFeedback({ type: 'error', message: 'Select at least one student to generate ID cards.' })
      return
    }
    if (!appliedTemplate) {
      setFeedback({ type: 'error', message: 'The selected template is no longer available.' })
      return
    }
    try {
      const recorded = await issuedIdCardApi.issueBatch({
        userType: 'Student',
        branchId: applied.branchId,
        templateId: appliedTemplate.id,
        templateName: appliedTemplate.name,
        printDate,
        expiryDate,
        holders: selectedStudents.map((student) => ({
          id: student.id,
          name: student.name,
          code: student.registerNo,
          meta: `${student.class} · Section ${student.section}`,
        })),
      })
      setIssuedCards((previous) => [...recorded, ...previous])
    } catch {
      // Allow preview even if logging fails transiently
    }
    setMode('preview')
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  const toggleIssuedStatus = async (card) => {
    const nextStatus = card.status === 'Issued' ? 'Revoked' : 'Issued'
    try {
      await issuedIdCardApi.setStatus(card.id, nextStatus)
      setIssuedCards((previous) =>
        previous.map((item) => (item.id === card.id ? { ...item, status: nextStatus } : item)),
      )
      setFeedback({ type: 'success', message: `Card ${card.cardNo} marked as ${nextStatus}.` })
    } catch (error) {
      setFeedback({ type: 'error', message: error.message || 'Could not update card status.' })
    }
  }

  const deleteIssuedCard = async (card) => {
    try {
      await issuedIdCardApi.remove(card.id)
      setIssuedCards((previous) => previous.filter((item) => item.id !== card.id))
      setFeedback({ type: 'success', message: `Card log ${card.cardNo} deleted.` })
    } catch (error) {
      setFeedback({ type: 'error', message: error.message || 'Could not delete card log.' })
    }
  }

  if (mode === 'preview' && applied && appliedTemplate) {
    const records = selectedStudents.map((student) => ({
      id: student.id,
      name: student.name,
      meta: `${student.class} · Section ${student.section} · Register ${student.registerNo}`,
      data: buildStudentCardData(student),
    }))

    return (
      <IdCardPreviewPanel
        title="Student ID Card Preview"
        subtitle={`${appliedTemplate.name} · ${appliedBranch?.name || 'Branch'} · ${applied.class} - Section ${applied.section}`}
        template={appliedTemplate}
        records={records}
        recordNoun="Student"
        backLabel="Back to Student List"
        printDate={formatCardDate(printDate)}
        expiryDate={formatCardDate(expiryDate)}
        onBack={() => setMode('select')}
      />
    )
  }

  return (
    <div className="space-y-6 max-w-7xl mx-auto">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="font-display text-2xl font-bold text-slate-900 sm:text-3xl">
            Student ID Card Generate
          </h1>
          <p className="mt-1 text-xs text-slate-500">
            Select ground → select students → apply template → preview → generate PDF.
          </p>
        </div>
        <div className="inline-flex rounded-xl border border-slate-200 bg-white p-1 self-start shadow-2xs">
          <button
            type="button"
            onClick={() => setViewTab('generate')}
            className={`rounded-lg px-3 py-1.5 text-xs font-bold transition-colors ${
              viewTab === 'generate' ? 'bg-forest text-cream' : 'text-slate-600 hover:bg-slate-50'
            }`}
          >
            Generate Cards
          </button>
          <button
            type="button"
            onClick={() => setViewTab('issued')}
            className={`rounded-lg px-3 py-1.5 text-xs font-bold transition-colors ${
              viewTab === 'issued' ? 'bg-forest text-cream' : 'text-slate-600 hover:bg-slate-50'
            }`}
          >
            Issued History ({issuedCards.length})
          </button>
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

      {viewTab === 'issued' ? (
        <IssuedIdCardsTable
          cards={issuedCards}
          loading={loadingIssued}
          userNoun="Student"
          onToggleStatus={toggleIssuedStatus}
          onDelete={deleteIssuedCard}
        />
      ) : (
        <>
          {/* Select Ground */}
          <div className="rounded-2xl border border-slate-200/90 bg-white p-5 shadow-xs">
        <div className="flex items-center gap-2 border-b border-slate-100 pb-3">
          <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700">
            <Filter className="h-4 w-4" />
          </span>
          <div>
            <h2 className="text-sm font-bold text-slate-900">Select Ground</h2>
            <p className="text-[11px] text-slate-500">
              Branch drives classes, class drives sections, and only student templates are listed.
            </p>
          </div>
        </div>

        <div className="mt-4 grid gap-3 md:grid-cols-2 xl:grid-cols-5">
          <div>
            <label className="text-[11px] font-bold text-slate-700">Branch *</label>
            <select
              value={form.branchId}
              onChange={(event) =>
                setForm((previous) => ({
                  ...previous,
                  branchId: event.target.value,
                  class: '',
                  section: '',
                }))
              }
              className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50/70 px-3 py-2 text-xs font-medium text-slate-800 focus:border-emerald-600 focus:bg-white focus:outline-none"
            >
              <option value="">Select branch</option>
              {realBranches
                .map((branch) => (
                  <option key={branch.id} value={branch.id}>
                    {branch.name}
                  </option>
                ))}
            </select>
          </div>

          <div>
            <label className="text-[11px] font-bold text-slate-700">Class *</label>
            <select
              value={form.class}
              onChange={(event) =>
                setForm((previous) => ({
                  ...previous,
                  class: event.target.value,
                  section: '',
                }))
              }
              disabled={!form.branchId}
              className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50/70 px-3 py-2 text-xs font-medium text-slate-800 focus:border-emerald-600 focus:bg-white focus:outline-none disabled:opacity-50"
            >
              <option value="">Select class</option>
              {availableClasses.map((value) => (
                <option key={value} value={value}>
                  {value}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="text-[11px] font-bold text-slate-700">Section *</label>
            <select
              value={form.section}
              onChange={(event) =>
                setForm((previous) => ({ ...previous, section: event.target.value }))
              }
              disabled={!form.class}
              className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50/70 px-3 py-2 text-xs font-medium text-slate-800 focus:border-emerald-600 focus:bg-white focus:outline-none disabled:opacity-50"
            >
              <option value="">Select section</option>
              {availableSections.map((value) => (
                <option key={value} value={value}>
                  Section {value}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="text-[11px] font-bold text-slate-700">Template *</label>
            <select
              value={form.templateId}
              onChange={(event) =>
                setForm((previous) => ({ ...previous, templateId: event.target.value }))
              }
              className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50/70 px-3 py-2 text-xs font-medium text-slate-800 focus:border-emerald-600 focus:bg-white focus:outline-none"
            >
              {studentTemplates.length === 0 && <option value="">No student templates</option>}
              {studentTemplates.map((template) => (
                <option key={template.id} value={template.id}>
                  {template.name}
                </option>
              ))}
            </select>
          </div>

          <div className="flex items-end">
            <button
              type="button"
              onClick={handleFilter}
              className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-forest px-4 py-2 text-xs font-bold text-cream shadow-xs transition-colors hover:bg-forest/90"
            >
              <Filter className="h-4 w-4 text-gold" /> Filter
            </button>
          </div>
        </div>

        {applied && (
          <div className="mt-3 flex flex-wrap items-center gap-2 rounded-xl border border-emerald-100 bg-emerald-50/60 px-3 py-2">
            <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-700">
              Applied
            </span>
            {[
              appliedBranch?.shortName || applied.branchId,
              applied.class,
              `Section ${applied.section}`,
              appliedTemplate?.name || applied.templateId,
            ].map((chip) => (
              <span
                key={chip}
                className="rounded-full border border-emerald-200 bg-white px-2 py-0.5 text-[10px] font-semibold text-emerald-800"
              >
                {chip}
              </span>
            ))}
          </div>
        )}
      </div>

      {/* Student List */}
      {!applied ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white/70 p-10 text-center">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-slate-50 text-slate-400">
            <Users className="h-6 w-6" />
          </div>
          <p className="mt-3 text-sm font-semibold text-slate-700">Select a ground to begin</p>
          <p className="mt-1 text-xs text-slate-400">
            Choose branch, class, section and a student template, then press Filter to load the
            student list.
          </p>
        </div>
      ) : (
        <div className="overflow-hidden rounded-2xl border border-slate-200/90 bg-white shadow-xs">
          <div className="flex flex-col gap-3 border-b border-slate-100 p-4 lg:flex-row lg:items-end lg:justify-between">
            <div>
              <h2 className="flex items-center gap-2 text-sm font-bold text-slate-900">
                Student List
                <span className="rounded-full border border-emerald-200 bg-emerald-50 px-2 py-0.5 text-[10px] font-bold text-emerald-800">
                  {filteredStudents.length}
                </span>
                <span className="rounded-full border border-slate-200 bg-slate-50 px-2 py-0.5 text-[10px] font-bold text-slate-600">
                  {selectedOnFilter.length} selected
                </span>
              </h2>
              <p className="mt-0.5 text-[11px] text-slate-500">
                {appliedBranch?.name} · {applied.class} · Section {applied.section}
              </p>
            </div>

            <div className="flex flex-wrap items-end gap-2">
              <div>
                <label className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
                  Print Date
                </label>
                <div className="relative mt-1">
                  <Calendar className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
                  <input
                    type="date"
                    value={printDate}
                    onChange={(event) => setPrintDate(event.target.value)}
                    className="rounded-xl border border-slate-200 bg-slate-50/70 py-1.5 pl-8 pr-2 text-[11px] font-semibold text-slate-700 focus:border-emerald-600 focus:bg-white focus:outline-none"
                  />
                </div>
              </div>
              <div>
                <label className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
                  Expiry Date
                </label>
                <div className="relative mt-1">
                  <Calendar className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
                  <input
                    type="date"
                    value={expiryDate}
                    onChange={(event) => setExpiryDate(event.target.value)}
                    className="rounded-xl border border-slate-200 bg-slate-50/70 py-1.5 pl-8 pr-2 text-[11px] font-semibold text-slate-700 focus:border-emerald-600 focus:bg-white focus:outline-none"
                  />
                </div>
              </div>
              <button
                type="button"
                onClick={handleGenerate}
                disabled={selectedStudents.length === 0}
                className="inline-flex items-center gap-2 rounded-xl bg-forest px-4 py-2 text-xs font-bold text-cream shadow-xs transition-colors hover:bg-forest/90 disabled:cursor-not-allowed disabled:opacity-40"
              >
                <Sparkles className="h-4 w-4 text-gold" /> Generate
                {selectedStudents.length > 0 && (
                  <span className="rounded-full bg-gold px-1.5 text-[9.5px] font-black text-emerald-950">
                    {selectedStudents.length}
                  </span>
                )}
              </button>
            </div>
          </div>

          <div className="border-b border-slate-100 p-3">
            <div className="relative max-w-sm">
              <Search className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={searchTerm}
                onChange={(event) => setSearchTerm(event.target.value)}
                placeholder="Search by name, register no, roll no or mobile..."
                className="w-full rounded-xl border border-slate-200 bg-slate-50/70 py-2 pl-10 pr-4 text-xs text-slate-900 placeholder:text-slate-400 focus:border-emerald-600 focus:bg-white focus:outline-none"
              />
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full min-w-[820px] text-left text-xs">
              <thead className="border-b border-slate-200 bg-slate-50 text-[10px] font-bold uppercase tracking-wider text-slate-500">
                <tr>
                  <th className="w-10 py-3 pl-4 pr-2">
                    <input
                      ref={selectAllRef}
                      type="checkbox"
                      checked={allSelected}
                      onChange={toggleAll}
                      disabled={filteredStudents.length === 0}
                      aria-label="Select all students"
                      className="h-4 w-4 cursor-pointer rounded border-slate-300 accent-emerald-700 disabled:opacity-40"
                    />
                  </th>
                  <th className="py-3 px-3">SL</th>
                  <th className="py-3 px-3">Student Name</th>
                  <th className="py-3 px-3">Category</th>
                  <th className="py-3 px-3">Register No</th>
                  <th className="py-3 px-3">Roll</th>
                  <th className="py-3 px-3">Mobile No</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-slate-700">
                {filteredStudents.length === 0 ? (
                  <tr>
                    <td colSpan="7" className="py-14 text-center">
                      <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl border border-slate-200 bg-slate-50 text-slate-400">
                        <Users className="h-6 w-6" />
                      </div>
                      <p className="mt-3 text-sm font-semibold text-slate-700">
                        No students match this ground
                      </p>
                      <p className="mt-1 text-xs text-slate-400">
                        Try another class or section, or clear the search.
                      </p>
                    </td>
                  </tr>
                ) : (
                  pageStudents.map((student, index) => {
                    const isSelected = selectedIds.includes(student.id)
                    return (
                      <tr
                        key={student.id}
                        onClick={() => toggleOne(student.id)}
                        className={`cursor-pointer transition-colors ${
                          isSelected ? 'bg-emerald-50/60' : 'hover:bg-slate-50/70'
                        }`}
                      >
                        <td className="py-3 pl-4 pr-2">
                          <input
                            type="checkbox"
                            checked={isSelected}
                            onChange={() => toggleOne(student.id)}
                            onClick={(event) => event.stopPropagation()}
                            aria-label={`Select ${student.name}`}
                            className="h-4 w-4 cursor-pointer rounded border-slate-300 accent-emerald-700"
                          />
                        </td>
                        <td className="py-3 px-3 font-semibold text-slate-500">
                          {(currentPage - 1) * PAGE_SIZE + index + 1}
                        </td>
                        <td className="py-3 px-3">
                          <div className="flex items-center gap-2.5">
                            {student.photo ? (
                              <img
                                src={student.photo}
                                alt={student.name}
                                className="h-8 w-8 shrink-0 rounded-full object-cover border border-slate-200"
                              />
                            ) : (
                              <div
                                className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-[10px] font-bold ${student.avatarColor}`}
                              >
                                {getInitials(student.name)}
                              </div>
                            )}
                            <div>
                              <p className="font-semibold text-slate-900">{student.name}</p>
                              <p className="text-[10px] text-slate-400">
                                {student.gender} · {student.branchCode}
                              </p>
                            </div>
                          </div>
                        </td>
                        <td className="py-3 px-3">
                          <span className="rounded-full border border-slate-200 bg-slate-50 px-2 py-0.5 text-[10px] font-semibold text-slate-600">
                            {student.category}
                          </span>
                        </td>
                        <td className="py-3 px-3 font-mono text-[11px] font-bold text-emerald-800">
                          {student.registerNo}
                        </td>
                        <td className="py-3 px-3 font-semibold text-slate-700">{student.rollNo}</td>
                        <td className="py-3 px-3 text-slate-600">{student.mobile}</td>
                      </tr>
                    )
                  })
                )}
              </tbody>
            </table>
          </div>

          <div className="flex flex-col gap-3 border-t border-slate-100 bg-slate-50/60 px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-[11px] font-medium text-slate-500">
              Showing{' '}
              <span className="font-bold text-slate-700">
                {filteredStudents.length === 0 ? 0 : (currentPage - 1) * PAGE_SIZE + 1}–
                {Math.min(currentPage * PAGE_SIZE, filteredStudents.length)}
              </span>{' '}
              of <span className="font-bold text-slate-700">{filteredStudents.length}</span>{' '}
              students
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
      )}

      <div className="flex items-start gap-2.5 rounded-2xl border border-slate-200 bg-white p-4">
        <CreditCard className="mt-0.5 h-4 w-4 shrink-0 text-emerald-700" />
        <p className="text-[11px] leading-relaxed text-slate-500">
          Cards use live MySQL student records and photos with the selected template. Front and back
          sides are exported as A4 PDF sheets,{' '}
          {Math.floor(210 / ((appliedTemplate?.widthMm || 55) + 4))} columns per page, and logged
          under Issued History.
        </p>
      </div>
        </>
      )}
    </div>
  )
}
