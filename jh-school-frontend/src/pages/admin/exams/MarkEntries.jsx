import { useEffect, useMemo, useRef, useState } from 'react'
import { useOutletContext } from 'react-router-dom'
import { ClipboardCheck, Download, Edit2, Lock, Printer, Save, Unlock, X } from 'lucide-react'
import { examAcademicYears, getGradeForPercentage } from '../../../data/examData'
import { getClassesForBranch, getSectionsForClass } from '../../../data/examCatalogUtils'
import {
  bulkCreateMarksEntryRecords,
  createMarksEntryRecord,
  publishReportCards,
  updateMarksEntryRecord,
  useExamStore,
} from '../../../data/examStore'
import { downloadTableCsv, openTablePrint } from '../../../lib/tableExport'
import {
  ConfirmDialog,
  EmptyState,
  Field,
  PageHeader,
  Panel,
  Paginator,
  SearchBox,
  SummaryCard,
  ToastHost,
  inputClass,
  selectClass,
  useToast,
  Pill,
} from '../academic/AcademicUI'

export function MarkEntries() {
  const outletCtx = useOutletContext() || {}
  const selectedBranch = outletCtx.selectedBranch || 'all'
  const currentUser = outletCtx.currentUser || null
  const canEditMarks = currentUser?.role === 'super_admin' || currentUser?.role === 'admin'
  const canCreateMarks = canEditMarks || currentUser?.role === 'teacher'
  const store = useExamStore(outletCtx.branchesList)
  const { toast, notify, clearToast } = useToast()

  const [sel, setSel] = useState({
    branchId: selectedBranch !== 'all' ? selectedBranch : '',
    academicYear: '2026-2027',
    examTermId: '',
    examId: '',
    examDate: '',
    className: '',
    section: '',
    subject: '',
  })
  const [rows, setRows] = useState({})
  const [search, setSearch] = useState('')
  const [resultFilter, setResultFilter] = useState('all')
  const [page, setPage] = useState(1)
  const [confirmBulk, setConfirmBulk] = useState(false)
  const [errors, setErrors] = useState({})
  const [savingIds, setSavingIds] = useState({})
  const [editingIds, setEditingIds] = useState({})
  const [bulkSaving, setBulkSaving] = useState(false)

  const savingRef = useRef(new Set())
  const bulkSavingRef = useRef(false)

  useEffect(() => {
    if (selectedBranch !== 'all') {
      setSel((p) =>
        p.branchId === selectedBranch
          ? p
          : {
              ...p,
              branchId: selectedBranch,
              examTermId: '',
              examId: '',
              examDate: '',
              className: '',
              section: '',
              subject: '',
            },
      )
    }
  }, [selectedBranch])

  const terms = store.examTerms.filter(
    (t) => t.branchId === sel.branchId && t.academicYear === sel.academicYear,
  )
  const exams = store.examSetups.filter(
    (e) =>
      e.branchId === sel.branchId &&
      e.academicYear === sel.academicYear &&
      e.examTermId === sel.examTermId &&
      (!sel.className || e.className === sel.className),
  )
  const selectedExam = store.examSetups.find((e) => e.id === sel.examId)
  const subjects = selectedExam?.subjects || []
  const subjectCfg = subjects.find((s) => s.subject === sel.subject)
  const maxMarks = subjectCfg?.maxMarks ?? ''
  const passMarks = subjectCfg?.passMarks ?? ''

  const resolveDefaultExamDate = (examObj, subjectName, className, section) => {
    const cleanSubj = String(subjectName || '').trim().toLowerCase()
    if (examObj && cleanSubj) {
      const sched = store.schedules.find(
        (sc) =>
          String(sc.examId) === String(examObj.id) &&
          String(sc.subject || '').trim().toLowerCase() === cleanSubj &&
          (!className || sc.className === className) &&
          (!section || sc.section === section),
      )
      if (sched?.examDate) return sched.examDate
    }
    if (examObj?.startDate) return examObj.startDate
    return new Date().toISOString().slice(0, 10)
  }

  const studentsSource = store.students || []
  const students = useMemo(
    () =>
      studentsSource.filter(
        (s) =>
          (!sel.branchId || s.branchId === sel.branchId) &&
          (!sel.className || s.className === sel.className) &&
          (!sel.section || s.section === sel.section) &&
          s.status !== 'Deactivated',
      ),
    [studentsSource, sel.branchId, sel.className, sel.section],
  )

  const savedMarkByStudent = useMemo(() => {
    const map = {}
    if (!sel.examId || !sel.subject) return map
    const cleanSubj = String(sel.subject).trim().toLowerCase()
    for (const m of store.marksEntries) {
      if (
        String(m.examId) === String(sel.examId) &&
        String(m.subject || '').trim().toLowerCase() === cleanSubj
      ) {
        map[String(m.studentId)] = m
      }
    }
    return map
  }, [store.marksEntries, sel.examId, sel.subject])

  const previousMarkByStudent = useMemo(() => {
    const map = {}
    if (!sel.examId || !sel.subject) return map
    const cleanSubj = String(sel.subject).trim().toLowerCase()
    const setupMap = new Map((store.examSetups || []).map((ex) => [String(ex.id), ex]))
    const currentDate = String(sel.examDate || selectedExam?.startDate || '9999-12-31')

    const candidatesByStu = new Map()
    for (const m of store.marksEntries) {
      if (String(m.examId) === String(sel.examId)) continue
      if (String(m.subject || '').trim().toLowerCase() !== cleanSubj) continue
      const setup = setupMap.get(String(m.examId))
      const mDate = String(m.examDate || setup?.startDate || '0000-00-00')
      if (currentDate !== '9999-12-31' && mDate > currentDate) continue

      const subjCfgPrev = Array.isArray(setup?.subjects)
        ? setup.subjects.find((sb) => String(sb?.subject || '').trim().toLowerCase() === cleanSubj)
        : null
      const prevMax = Number(subjCfgPrev?.maxMarks ?? m.maxMarks ?? setup?.maxMarks ?? 100) || 100
      const prevPct = m.percentage != null ? Number(m.percentage) : Number(((Number(m.obtainedMarks || 0) / prevMax) * 100).toFixed(1))

      const stuKey = String(m.studentId)
      const existing = candidatesByStu.get(stuKey)
      if (!existing || mDate >= existing.examDate) {
        candidatesByStu.set(stuKey, {
          examId: String(m.examId),
          examName: String(m.examName || setup?.examName || setup?.name || m.examId),
          examDate: mDate,
          obtainedMarks: Number(m.obtainedMarks || 0),
          maxMarks: prevMax,
          percentage: prevPct,
        })
      }
    }
    for (const [stuKey, val] of candidatesByStu.entries()) {
      map[stuKey] = val
    }
    return map
  }, [store.marksEntries, store.examSetups, sel.examId, sel.subject, sel.examDate, selectedExam])

  // Reset editing state when exam/subject/class/section selection changes
  useEffect(() => {
    setErrors({})
    setEditingIds({})
    setPage(1)
  }, [sel.examId, sel.subject, sel.className, sel.section, sel.branchId])

  // Sync saved marks into rows without clobbering rows currently open in Edit mode
  useEffect(() => {
    setRows((prev) => {
      const next = {}
      if (sel.examId && sel.subject) {
        students.forEach((st) => {
          const m = savedMarkByStudent[String(st.id)]
          if (m) {
            next[st.id] = editingIds[st.id] && prev[st.id]
              ? prev[st.id]
              : { obtainedMarks: String(m.obtainedMarks), remarks: m.remarks || '' }
          } else if (prev[st.id]) {
            next[st.id] = prev[st.id]
          }
        })
      }
      return next
    })
  }, [sel.examId, sel.subject, students, savedMarkByStudent, editingIds])

  useEffect(() => {
    setPage(1)
  }, [search, resultFilter])

  const compute = (studentId) => {
    const r = rows[studentId]
    if (!r || r.obtainedMarks === '' || r.obtainedMarks === null || r.obtainedMarks === undefined) {
      return { entered: false }
    }
    const obtained = Number(r.obtainedMarks)
    const pct = maxMarks ? (obtained / Number(maxMarks)) * 100 : 0
    const gradeObj = getGradeForPercentage(pct, store.gradeRanges, sel.branchId, sel.academicYear)
    const grade = gradeObj ? gradeObj.gradeName : 'Grade Not Configured'
    const pass = subjectCfg
      ? obtained >= Number(passMarks)
      : gradeObj
        ? gradeObj.resultStatus === 'Pass'
        : null
    return { entered: true, obtained, pct, grade, pass }
  }

  const enriched = students.map((s) => {
    const calc = compute(s.id)
    const savedMark = savedMarkByStudent[String(s.id)] || null
    const prevMark = previousMarkByStudent[String(s.id)] || (
      savedMark?.previousPercentage != null
        ? {
            examName: savedMark.previousExamName || 'Prev Exam',
            obtainedMarks: savedMark.previousObtainedMarks,
            maxMarks: savedMark.previousMaxMarks || 100,
            percentage: Number(savedMark.previousPercentage),
          }
        : null
    )
    const delta = calc.entered && prevMark
      ? Number((calc.pct - prevMark.percentage).toFixed(1))
      : null
    return {
      ...s,
      calc,
      row: rows[s.id] || { obtainedMarks: '', remarks: '' },
      savedMark,
      prevMark,
      delta,
    }
  })

  const filtered = enriched.filter((s) => {
    const q = search.trim().toLowerCase()
    if (
      q &&
      !s.name.toLowerCase().includes(q) &&
      !String(s.admissionNo).toLowerCase().includes(q)
    ) {
      return false
    }
    if (resultFilter === 'pass' && !(s.calc.entered && s.calc.pass === true)) return false
    if (resultFilter === 'fail' && !(s.calc.entered && s.calc.pass === false)) return false
    if (resultFilter === 'pending' && s.calc.entered) return false
    return true
  })

  const pageSize = 10
  const paged = filtered.slice((page - 1) * pageSize, page * pageSize)

  const marksEntered = enriched.filter((s) => s.calc.entered).length
  const pendingEntries = enriched.length - marksEntered
  const passCount = enriched.filter((s) => s.calc.entered && s.calc.pass === true).length
  const failCount = enriched.filter((s) => s.calc.entered && s.calc.pass === false).length
  const averagePct = marksEntered > 0
    ? Number((enriched.filter((s) => s.calc.entered).reduce((sum, s) => sum + s.calc.pct, 0) / marksEntered).toFixed(1))
    : 0

  const pendingUnsavedEntries = useMemo(
    () =>
      Object.entries(rows)
        .filter(
          ([studentId, r]) =>
            !savedMarkByStudent[String(studentId)] &&
            r &&
            r.obtainedMarks !== '' &&
            r.obtainedMarks !== null &&
            r.obtainedMarks !== undefined,
        )
        .map(([studentId, r]) => ({
          studentId,
          obtainedMarks: Number(r.obtainedMarks),
          remarks: r.remarks || '',
        })),
    [rows, savedMarkByStudent],
  )

  const setRow = (id, patch) =>
    setRows((p) => ({ ...p, [id]: { obtainedMarks: '', remarks: '', ...(p[id] || {}), ...patch } }))

  const validateStudent = (id) => {
    const r = rows[id]
    if (!r || r.obtainedMarks === '') return null
    const v = Number(r.obtainedMarks)
    if (Number.isNaN(v)) return 'Invalid marks'
    if (v < 0) return 'Obtained marks cannot be negative'
    if (maxMarks !== '' && v > Number(maxMarks)) return 'Obtained marks cannot exceed maximum marks'
    return null
  }

  const startEditRow = (id) => {
    if (!canEditMarks) {
      notify('Only Admin users can edit saved marks.', 'error')
      return
    }
    const saved = savedMarkByStudent[String(id)]
    if (saved) {
      setRows((p) => ({
        ...p,
        [id]: { obtainedMarks: String(saved.obtainedMarks), remarks: saved.remarks || '' },
      }))
    }
    setErrors((p) => {
      const n = { ...p }
      delete n[id]
      return n
    })
    setEditingIds((p) => ({ ...p, [id]: true }))
  }

  const cancelEditRow = (id) => {
    const saved = savedMarkByStudent[String(id)]
    if (saved) {
      setRows((p) => ({
        ...p,
        [id]: { obtainedMarks: String(saved.obtainedMarks), remarks: saved.remarks || '' },
      }))
    }
    setErrors((p) => {
      const n = { ...p }
      delete n[id]
      return n
    })
    setEditingIds((p) => {
      const n = { ...p }
      delete n[id]
      return n
    })
  }

  const saveOne = async (id) => {
    if (!canCreateMarks) {
      notify('You do not have permission to enter marks.', 'error')
      return
    }
    if (!sel.examId || !sel.subject) {
      notify('Select exam and subject first', 'error')
      return
    }
    if (savedMarkByStudent[String(id)]) {
      notify('Marks already entered for this student, exam and subject.', 'error')
      return
    }
    if (savingRef.current.has(id)) return

    const err = validateStudent(id)
    if (err) {
      setErrors((p) => ({ ...p, [id]: err }))
      notify(err, 'error')
      return
    }
    const r = rows[id]
    if (!r || r.obtainedMarks === '') {
      notify('Enter marks before saving', 'error')
      return
    }

    savingRef.current.add(id)
    setSavingIds((p) => ({ ...p, [id]: true }))
    try {
      await createMarksEntryRecord({
        examId: sel.examId,
        examDate: sel.examDate || resolveDefaultExamDate(selectedExam, sel.subject, sel.className, sel.section),
        subject: sel.subject,
        studentId: id,
        obtainedMarks: Number(r.obtainedMarks),
        remarks: r.remarks || '',
        branchId: sel.branchId,
        className: sel.className,
        section: sel.section,
      })
      setErrors((p) => {
        const n = { ...p }
        delete n[id]
        return n
      })
      notify('Marks saved successfully.')
    } catch (error) {
      notify(error?.message || 'Could not save marks.', 'error')
    } finally {
      savingRef.current.delete(id)
      setSavingIds((p) => {
        const n = { ...p }
        delete n[id]
        return n
      })
    }
  }

  const updateOne = async (id) => {
    if (!canEditMarks) {
      notify('Only Admin users can edit saved marks.', 'error')
      return
    }
    const saved = savedMarkByStudent[String(id)]
    if (!saved) return
    if (savingRef.current.has(id)) return

    const err = validateStudent(id)
    if (err) {
      setErrors((p) => ({ ...p, [id]: err }))
      notify(err, 'error')
      return
    }
    const r = rows[id]
    if (!r || r.obtainedMarks === '') {
      notify('Enter marks before saving', 'error')
      return
    }

    savingRef.current.add(id)
    setSavingIds((p) => ({ ...p, [id]: true }))
    try {
      await updateMarksEntryRecord(saved.id, {
        obtainedMarks: Number(r.obtainedMarks),
        remarks: r.remarks || '',
        examDate: sel.examDate || saved.examDate || '',
      })
      setErrors((p) => {
        const n = { ...p }
        delete n[id]
        return n
      })
      setEditingIds((p) => {
        const n = { ...p }
        delete n[id]
        return n
      })
      notify('Marks updated successfully.')
    } catch (error) {
      notify(error?.message || 'Could not update marks.', 'error')
    } finally {
      savingRef.current.delete(id)
      setSavingIds((p) => {
        const n = { ...p }
        delete n[id]
        return n
      })
    }
  }

  const openBulkConfirm = () => {
    if (!canCreateMarks) {
      notify('You do not have permission to enter marks.', 'error')
      return
    }
    if (!sel.examId || !sel.subject) {
      notify('Select exam and subject first', 'error')
      return
    }
    if (bulkSavingRef.current) return
    const newErrs = {}
    let has = false
    Object.keys(rows).forEach((id) => {
      const e = validateStudent(id)
      if (e) {
        newErrs[id] = e
        has = true
      }
    })
    if (has) {
      setErrors(newErrs)
      notify('Fix validation errors before saving', 'error')
      return
    }
    if (pendingUnsavedEntries.length === 0) {
      const hasAnySaved = enriched.some((s) => Boolean(s.savedMark))
      notify(
        hasAnySaved
          ? 'Marks already entered for these students, exam and subject. Admins can click Edit to update existing marks.'
          : 'No marks entered to save',
        'error',
      )
      return
    }
    setConfirmBulk(true)
  }

  const saveAll = async () => {
    if (bulkSavingRef.current) return
    if (!canCreateMarks) {
      notify('You do not have permission to enter marks.', 'error')
      setConfirmBulk(false)
      return
    }
    if (!sel.examId || !sel.subject) {
      notify('Select exam and subject first', 'error')
      setConfirmBulk(false)
      return
    }
    if (pendingUnsavedEntries.length === 0) {
      notify('No new marks entered to save', 'error')
      setConfirmBulk(false)
      return
    }

    bulkSavingRef.current = true
    setBulkSaving(true)
    setConfirmBulk(false)
    try {
      await bulkCreateMarksEntryRecords({
        examId: sel.examId,
        examDate: sel.examDate || resolveDefaultExamDate(selectedExam, sel.subject, sel.className, sel.section),
        subject: sel.subject,
        branchId: sel.branchId,
        className: sel.className,
        section: sel.section,
        entries: pendingUnsavedEntries,
      })
      notify(`Saved marks for ${pendingUnsavedEntries.length} student(s).`)
    } catch (error) {
      notify(error?.message || 'Could not save marks.', 'error')
    } finally {
      bulkSavingRef.current = false
      setBulkSaving(false)
    }
  }

  const ready = sel.branchId && sel.examId && sel.className && sel.section && sel.subject
  const branchOpts = store.branches || []
  const yearOpts = store.academicYears?.length ? store.academicYears : examAcademicYears
  const classOpts = getClassesForBranch(store, sel.branchId)
  const sectionOpts = getSectionsForClass(store, sel.branchId, sel.className)

  const marksRowsForExport = () => [
    ['Admission No', 'Student Name', 'Roll No', 'Max Marks', 'Obtained Marks', 'Percentage %', 'Previous Exam', 'Prev %', 'Change', 'Grade', 'Result', 'Remarks'],
    ...filtered.map((s) => [
      s.admissionNo,
      s.name,
      s.rollNo,
      maxMarks,
      s.calc.entered ? s.calc.obtained : '',
      s.calc.entered ? `${s.calc.pct.toFixed(1)}%` : '-',
      s.prevMark ? s.prevMark.examName : 'No prior exam',
      s.prevMark ? `${s.prevMark.percentage.toFixed(1)}%` : '-',
      s.delta != null ? `${s.delta > 0 ? '+' : ''}${s.delta}%` : '-',
      s.calc.entered ? s.calc.grade : '-',
      s.calc.entered ? (s.calc.pass === true ? 'Pass' : s.calc.pass === false ? 'Fail' : '-') : 'Pending',
      s.row.remarks || '',
    ]),
  ]

  const exportMarksCsv = () => {
    if (!filtered.length) {
      notify('No mark records to export', 'error')
      return
    }
    downloadTableCsv(`marks-${sel.className}-${sel.section}-${sel.subject}.csv`, marksRowsForExport())
    notify('Mark sheet exported to CSV')
  }

  const printMarksSheet = () => {
    if (!filtered.length) {
      notify('No mark records to print', 'error')
      return
    }
    openTablePrint(
      `${selectedExam?.examName || 'Exam'} - ${sel.subject} (${sel.className} ${sel.section} • ${sel.examDate})`,
      marksRowsForExport(),
    )
  }

  return (
    <div className="space-y-5">
      <PageHeader icon={ClipboardCheck} title="Mark Entries" subtitle="Enter and manage student examination marks">
        {canEditMarks && (
          <button
            type="button"
            onClick={async () => {
              const cfg = store.reportCardConfig || { enabled: false, mode: 'selected', publishedExamIds: [] }
              const hasExam = Boolean(sel.examId && selectedExam)
              const currentlyPublished = hasExam
                ? Boolean(cfg.enabled && (cfg.mode === 'all' ? selectedExam.reportCardPublished !== false : (selectedExam.reportCardPublished === true || cfg.publishedExamIds?.includes(selectedExam.id))))
                : Boolean(cfg.enabled)
              try {
                const res = await publishReportCards(
                  hasExam
                    ? { examId: sel.examId, examPublished: !currentlyPublished }
                    : { enabled: !cfg.enabled, mode: !cfg.enabled ? 'all' : cfg.mode },
                )
                notify(res.message || (!currentlyPublished ? 'Published to parents' : 'Hidden from parents'))
              } catch (err) {
                notify(err.message || 'Could not update publish setting', 'error')
              }
            }}
            className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-bold ${
              (sel.examId && selectedExam
                ? Boolean(store.reportCardConfig?.enabled && (store.reportCardConfig?.mode === 'all' ? selectedExam.reportCardPublished !== false : (selectedExam.reportCardPublished === true || store.reportCardConfig?.publishedExamIds?.includes(selectedExam.id))))
                : Boolean(store.reportCardConfig?.enabled))
                ? 'border-emerald-200 bg-emerald-50 text-emerald-800 hover:bg-emerald-100'
                : 'border-amber-200 bg-amber-50 text-amber-800 hover:bg-amber-100'
            }`}
          >
            {(sel.examId && selectedExam
              ? Boolean(store.reportCardConfig?.enabled && (store.reportCardConfig?.mode === 'all' ? selectedExam.reportCardPublished !== false : (selectedExam.reportCardPublished === true || store.reportCardConfig?.publishedExamIds?.includes(selectedExam.id))))
              : Boolean(store.reportCardConfig?.enabled)) ? (
              <>
                <Unlock className="h-3.5 w-3.5" />
                <span>{sel.examId ? 'Exam Published' : 'Parents Enabled'}</span>
              </>
            ) : (
              <>
                <Lock className="h-3.5 w-3.5" />
                <span>{sel.examId ? 'Publish Exam Report' : 'Enable Parent Reports'}</span>
              </>
            )}
          </button>
        )}
        {ready && (
          <>
            <button
              type="button"
              onClick={exportMarksCsv}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
            >
              <Download className="h-3.5 w-3.5" />
              CSV
            </button>
            <button
              type="button"
              onClick={printMarksSheet}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
            >
              <Printer className="h-3.5 w-3.5" />
              Print
            </button>
          </>
        )}
      </PageHeader>

      <Panel className="p-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
          <Field label="Branch" required>
            <select
              value={sel.branchId}
              onChange={(e) =>
                setSel((p) => ({
                  ...p,
                  branchId: e.target.value,
                  examTermId: '',
                  examId: '',
                  examDate: '',
                  className: '',
                  section: '',
                  subject: '',
                }))
              }
              className={selectClass}
            >
              <option value="">Select</option>
              {branchOpts.map((b) => (
                <option key={b.id} value={b.id}>{b.name}</option>
              ))}
            </select>
          </Field>
          <Field label="Academic Year" required>
            <select
              value={sel.academicYear}
              onChange={(e) =>
                setSel((p) => ({ ...p, academicYear: e.target.value, examTermId: '', examId: '', examDate: '', subject: '' }))
              }
              className={selectClass}
            >
              {yearOpts.map((y) => (
                <option key={y}>{y}</option>
              ))}
            </select>
          </Field>
          <Field label="Exam Term" required>
            <select
              value={sel.examTermId}
              onChange={(e) => setSel((p) => ({ ...p, examTermId: e.target.value, examId: '', examDate: '', subject: '' }))}
              className={selectClass}
            >
              <option value="">Select</option>
              {terms.map((t) => (
                <option key={t.id} value={t.id}>{t.name}</option>
              ))}
            </select>
          </Field>
          <Field label="Exam" required>
            <select
              value={sel.examId}
              onChange={(e) => {
                const ex = store.examSetups.find((x) => x.id === e.target.value)
                const nextClass = ex?.className || ''
                const nextSection = ex?.section || ''
                setSel((p) => ({
                  ...p,
                  examId: e.target.value,
                  className: nextClass,
                  section: nextSection,
                  subject: '',
                  examDate: ex ? resolveDefaultExamDate(ex, '', nextClass, nextSection) : '',
                }))
              }}
              className={selectClass}
            >
              <option value="">Select</option>
              {exams.map((ex) => (
                <option key={ex.id} value={ex.id}>{ex.examName}</option>
              ))}
            </select>
          </Field>
          <Field label="Class" required>
            <select
              value={sel.className}
              onChange={(e) =>
                setSel((p) => ({
                  ...p,
                  className: e.target.value,
                  section: '',
                  examId: selectedExam && selectedExam.className !== e.target.value ? '' : p.examId,
                  subject: '',
                }))
              }
              className={selectClass}
            >
              <option value="">Select</option>
              {classOpts.map((c) => (
                <option key={c}>{c}</option>
              ))}
            </select>
          </Field>
          <Field label="Section" required>
            <select
              value={sel.section}
              onChange={(e) => setSel((p) => ({ ...p, section: e.target.value }))}
              className={selectClass}
            >
              <option value="">Select</option>
              {sectionOpts.map((s) => (
                <option key={s}>{s}</option>
              ))}
            </select>
          </Field>
          <Field label="Subject" required>
            <select
              value={sel.subject}
              onChange={(e) => {
                const nextSubj = e.target.value
                setSel((p) => ({
                  ...p,
                  subject: nextSubj,
                  examDate: resolveDefaultExamDate(selectedExam, nextSubj, p.className, p.section),
                }))
              }}
              className={selectClass}
            >
              <option value="">Select</option>
              {subjects.map((s) => (
                <option key={s.subject} value={s.subject}>{s.subject}</option>
              ))}
            </select>
          </Field>
          <Field label="Exam Date" required>
            <input
              type="date"
              value={sel.examDate}
              onChange={(e) => setSel((p) => ({ ...p, examDate: e.target.value }))}
              className={inputClass}
            />
          </Field>
        </div>
        {subjectCfg && (
          <div className="mt-3 text-xs text-slate-700 bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 inline-flex items-center gap-4">
            <span><span className="font-semibold">Max Marks:</span> {maxMarks}</span>
            <span><span className="font-semibold">Pass Marks:</span> {passMarks}</span>
          </div>
        )}
      </Panel>

      {ready && (
        <>
          <div className="grid grid-cols-2 md:grid-cols-6 gap-3">
            <SummaryCard label="Total Students" value={enriched.length} tone="slate" />
            <SummaryCard label="Marks Entered" value={marksEntered} tone="emerald" />
            <SummaryCard label="Average Score" value={`${averagePct}%`} tone="blue" />
            <SummaryCard label="Pending Entries" value={pendingEntries} tone="rose" />
            <SummaryCard label="Pass Count" value={passCount} tone="blue" />
            <SummaryCard label="Fail Count" value={failCount} tone="rose" />
          </div>

          <Panel className="p-4">
            <div className="flex flex-col sm:flex-row gap-3 sm:items-center sm:justify-between mb-3">
              <div className="flex flex-col sm:flex-row gap-2 sm:items-center">
                <SearchBox
                  value={search}
                  onChange={setSearch}
                  placeholder="Search by name or admission number..."
                  className="sm:w-72"
                />
                <select
                  value={resultFilter}
                  onChange={(e) => setResultFilter(e.target.value)}
                  className={selectClass + ' sm:w-40'}
                >
                  <option value="all">All</option>
                  <option value="pass">Pass</option>
                  <option value="fail">Fail</option>
                  <option value="pending">Pending</option>
                </select>
              </div>
              {canCreateMarks && (
                <button
                  type="button"
                  disabled={bulkSaving}
                  onClick={openBulkConfirm}
                  className="inline-flex items-center gap-2 rounded-xl bg-emerald-800 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-900 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  <Save className="h-4 w-4" />
                  {bulkSaving ? 'Saving...' : 'Save All (Bulk)'}
                </button>
              )}
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs min-w-[1100px]">
                <thead className="bg-slate-50 text-slate-600 border-b border-slate-200">
                  <tr>
                    <th className="p-3">S.No</th>
                    <th className="p-3">Admission No</th>
                    <th className="p-3">Student Name</th>
                    <th className="p-3">Roll No</th>
                    <th className="p-3">Max Marks</th>
                    <th className="p-3">Obtained Marks</th>
                    <th className="p-3">Percentage</th>
                    <th className="p-3">Previous Exam</th>
                    <th className="p-3">Grade</th>
                    <th className="p-3">Result</th>
                    <th className="p-3">Remarks</th>
                    <th className="p-3 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {paged.length === 0 && (
                    <tr>
                      <td colSpan={12}>
                        <EmptyState title="No students found" message="Adjust filters or selection." />
                      </td>
                    </tr>
                  )}
                  {paged.map((s, i) => {
                    const c = s.calc
                    const err = errors[s.id]
                    const isSaved = Boolean(s.savedMark)
                    const isEditing = Boolean(editingIds[s.id])
                    const isSaving = Boolean(savingIds[s.id])
                    const inputsLocked = !canCreateMarks || (isSaved && !isEditing) || isSaving

                    return (
                      <tr key={s.id} className="hover:bg-slate-50/70">
                        <td className="p-3">{(page - 1) * pageSize + i + 1}</td>
                        <td className="p-3">{s.admissionNo}</td>
                        <td className="p-3 font-semibold text-slate-900">{s.name}</td>
                        <td className="p-3">{s.rollNo}</td>
                        <td className="p-3">{maxMarks}</td>
                        <td className="p-3">
                          <input
                            type="number"
                            disabled={inputsLocked}
                            value={s.row.obtainedMarks}
                            onChange={(e) => {
                              setRow(s.id, { obtainedMarks: e.target.value })
                              setErrors((p) => {
                                const n = { ...p }
                                delete n[s.id]
                                return n
                              })
                            }}
                            className={
                              (err ? 'border-rose-400 ' : 'border-slate-200 ') +
                              'w-24 rounded-lg border px-2 py-1.5 text-xs focus:outline-none focus:border-emerald-600 disabled:bg-slate-100 disabled:text-slate-600'
                            }
                            placeholder="-"
                          />
                          {err && <div className="text-[10px] text-rose-600 mt-0.5">{err}</div>}
                        </td>
                        <td className="p-3">
                          {c.entered ? (
                            <span className="inline-flex rounded-md bg-blue-50 px-2 py-0.5 font-mono text-[11px] font-bold text-blue-800">
                              {c.pct.toFixed(1)}%
                            </span>
                          ) : (
                            <span className="text-slate-400">-</span>
                          )}
                        </td>
                        <td className="p-3">
                          {s.prevMark ? (
                            <div className="space-y-0.5">
                              <div className="flex items-center gap-1.5">
                                <span className="font-mono font-bold text-slate-800">
                                  {s.prevMark.percentage.toFixed(1)}%
                                </span>
                                {s.delta != null && (
                                  <span
                                    className={
                                      'rounded px-1.5 py-0.5 text-[10px] font-bold ' +
                                      (s.delta > 0
                                        ? 'bg-emerald-50 text-emerald-700'
                                        : s.delta < 0
                                          ? 'bg-rose-50 text-rose-700'
                                          : 'bg-slate-100 text-slate-600')
                                    }
                                  >
                                    {s.delta > 0 ? `+${s.delta}%` : `${s.delta}%`}
                                  </span>
                                )}
                              </div>
                              <div className="text-[10px] text-slate-500 truncate max-w-[140px]">
                                {s.prevMark.examName} ({s.prevMark.obtainedMarks}/{s.prevMark.maxMarks})
                              </div>
                            </div>
                          ) : (
                            <span className="text-[11px] text-slate-400">First exam</span>
                          )}
                        </td>
                        <td className="p-3 font-semibold">
                          {c.entered ? c.grade : <span className="text-slate-400">-</span>}
                        </td>
                        <td className="p-3">
                          {c.entered ? (
                            <Pill tone={c.pass === true ? 'emerald' : c.pass === false ? 'rose' : 'slate'}>
                              {c.pass === true ? 'Pass' : c.pass === false ? 'Fail' : '-'}
                            </Pill>
                          ) : (
                            <Pill tone="slate">Pending</Pill>
                          )}
                        </td>
                        <td className="p-3">
                          <input
                            disabled={inputsLocked}
                            value={s.row.remarks}
                            onChange={(e) => setRow(s.id, { remarks: e.target.value })}
                            className="w-40 rounded-lg border border-slate-200 px-2 py-1.5 text-xs focus:outline-none focus:border-emerald-600 disabled:bg-slate-100 disabled:text-slate-600"
                            placeholder="Remarks"
                          />
                        </td>
                        <td className="p-3 text-right">
                          {!isSaved ? (
                            canCreateMarks ? (
                              <button
                                type="button"
                                disabled={isSaving}
                                onClick={() => saveOne(s.id)}
                                className="rounded-lg bg-slate-900 text-white px-3 py-1.5 text-[11px] font-semibold hover:bg-slate-800 disabled:opacity-50 disabled:cursor-not-allowed"
                              >
                                {isSaving ? 'Saving...' : 'Save'}
                              </button>
                            ) : (
                              <Pill tone="slate">Pending</Pill>
                            )
                          ) : isEditing && canEditMarks ? (
                            <div className="inline-flex items-center gap-1.5">
                              <button
                                type="button"
                                disabled={isSaving}
                                onClick={() => updateOne(s.id)}
                                className="rounded-lg bg-emerald-800 text-white px-2.5 py-1.5 text-[11px] font-semibold hover:bg-emerald-900 disabled:opacity-50 disabled:cursor-not-allowed"
                              >
                                {isSaving ? 'Saving...' : 'Save'}
                              </button>
                              <button
                                type="button"
                                disabled={isSaving}
                                onClick={() => cancelEditRow(s.id)}
                                className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2 py-1.5 text-[11px] font-semibold text-slate-600 hover:bg-slate-50"
                              >
                                <X className="h-3 w-3" />
                                Cancel
                              </button>
                            </div>
                          ) : (
                            <div className="inline-flex items-center gap-1.5">
                              <Pill tone="emerald">Saved</Pill>
                              {canEditMarks && (
                                <button
                                  type="button"
                                  onClick={() => startEditRow(s.id)}
                                  className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-[11px] font-semibold text-slate-700 hover:bg-slate-50"
                                >
                                  <Edit2 className="h-3 w-3" />
                                  Edit
                                </button>
                              )}
                            </div>
                          )}
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
            <Paginator page={page} setPage={setPage} total={filtered.length} pageSize={pageSize} label="students" />
          </Panel>
        </>
      )}

      {!ready && (
        <Panel>
          <EmptyState
            title="Select filters to enter marks"
            message="Choose Branch, Academic Year, Exam Term, Exam, Class, Section, Subject and Exam Date to load students and enter marks."
          />
        </Panel>
      )}

      <ConfirmDialog
        open={confirmBulk}
        onClose={() => setConfirmBulk(false)}
        onConfirm={saveAll}
        title="Save all new marks?"
        message={`This will insert new marks for ${pendingUnsavedEntries.length} pending student(s) on ${sel.examDate}. Already-saved students will not be overwritten. Continue?`}
        confirmLabel="Save All"
        tone="warning"
      />
      <ToastHost toast={toast} onClose={clearToast} />
    </div>
  )
}
