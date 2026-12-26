import { db } from '../db.js'
import { ROLES } from '../auth/roles.js'
import { defaultGradeRanges } from '../../seed-data/examData.js'
import { loadAcademicCatalog, parseAdmissionData } from '../utils/helpers.js'
import {
  isExamReportCardVisibleToParents,
  normalizeReportCardConfig,
} from '../utils/reportCardVisibility.js'

const DUPLICATE_MARKS_MESSAGE = 'Marks already entered for this student, exam and subject.'

function canAdminEditMarks(user) {
  return user?.role === ROLES.SUPER_ADMIN || user?.role === ROLES.ADMIN
}

const EXAM_DEFAULTS = {
  examTerms: [],
  examHalls: [],
  examSetups: [],
  distributions: [],
  schedules: [],
  gradeRanges: defaultGradeRanges,
}

const ONLINE_EXAM_DEFAULTS = {
  questionGroups: [],
  questions: [],
  onlineExams: [],
  results: [],
  positions: {},
}

function normalizeMarkRow(row) {
  return {
    id: String(row.id),
    examId: String(row.exam_id),
    examDate: String(row.exam_date || ''),
    subject: String(row.subject_name || ''),
    studentId: String(row.student_id),
    obtainedMarks: Number(row.obtained_marks),
    remarks: String(row.remarks || ''),
    branchId: String(row.branch_id || ''),
    className: String(row.class_name || ''),
    section: String(row.section || ''),
  }
}

export function enrichExamMarksWithComparison(markRows = [], examSetups = [], examTerms = []) {
  const setupById = new Map((Array.isArray(examSetups) ? examSetups : []).map((ex) => [String(ex?.id || ''), ex]))
  const termById = new Map((Array.isArray(examTerms) ? examTerms : []).map((t) => [String(t?.id || ''), t]))

  const base = markRows.map((raw, idx) => {
    const m = raw.examId !== undefined ? raw : normalizeMarkRow(raw)
    const setup = setupById.get(String(m.examId))
    const term = setup?.examTermId ? termById.get(String(setup.examTermId)) : null
    const cleanSubj = String(m.subject || m.subjectName || '').trim().toLowerCase()
    const subjCfg = Array.isArray(setup?.subjects)
      ? setup.subjects.find((s) => String(s?.subject || '').trim().toLowerCase() === cleanSubj)
      : null
    const rawMax = subjCfg?.maxMarks ?? setup?.maxMarks ?? setup?.totalMarks ?? 100
    const maxMarks = Number(rawMax) > 0 ? Number(rawMax) : 100
    const passMarks = subjCfg?.passMarks != null && subjCfg.passMarks !== '' ? Number(subjCfg.passMarks) : null
    const obtainedMarks = Number(m.obtainedMarks || 0)
    const percentage = Number(((obtainedMarks / maxMarks) * 100).toFixed(1))
    const effectiveDate = String(m.examDate || setup?.startDate || '').trim()

    return {
      ...m,
      examName: String(setup?.examName || setup?.name || m.examId),
      examTermId: String(setup?.examTermId || ''),
      examTermName: String(term?.name || ''),
      academicYear: String(setup?.academicYear || term?.academicYear || ''),
      maxMarks,
      passMarks,
      percentage,
      effectiveDate,
      _seq: idx,
    }
  })

  // Group by (studentId, subjectKey) chronologically to link each entry to its previous exam
  const byStuSubj = new Map()
  for (const item of base) {
    const key = `${item.studentId}|${String(item.subject || '').trim().toLowerCase()}`
    const list = byStuSubj.get(key) || []
    list.push(item)
    byStuSubj.set(key, list)
  }

  for (const list of byStuSubj.values()) {
    list.sort((a, b) => {
      const cmp = (a.effectiveDate || '0000-00-00').localeCompare(b.effectiveDate || '0000-00-00')
      return cmp !== 0 ? cmp : a._seq - b._seq
    })
    for (let i = 0; i < list.length; i++) {
      const curr = list[i]
      if (i > 0) {
        const prev = list[i - 1]
        curr.previousExamId = prev.examId
        curr.previousExamName = prev.examName
        curr.previousExamDate = prev.effectiveDate || prev.examDate || ''
        curr.previousObtainedMarks = prev.obtainedMarks
        curr.previousMaxMarks = prev.maxMarks
        curr.previousPercentage = prev.percentage
        curr.percentageDelta = Number((curr.percentage - prev.percentage).toFixed(1))
      } else {
        curr.previousExamId = null
        curr.previousExamName = ''
        curr.previousExamDate = ''
        curr.previousObtainedMarks = null
        curr.previousMaxMarks = null
        curr.previousPercentage = null
        curr.percentageDelta = null
      }
    }
  }

  // Build per-(studentId, examId) overall exam summary with previous-exam comparison
  const byStudentExam = new Map()
  for (const item of base) {
    const key = `${item.studentId}|${item.examId}`
    let g = byStudentExam.get(key)
    if (!g) {
      g = {
        studentId: item.studentId,
        examId: item.examId,
        examName: item.examName,
        examTermId: item.examTermId,
        examTermName: item.examTermName,
        academicYear: item.academicYear,
        examDate: item.effectiveDate || item.examDate || '',
        totalObtained: 0,
        totalMax: 0,
        subjectCount: 0,
        _seq: item._seq,
      }
      byStudentExam.set(key, g)
    }
    g.totalObtained += item.obtainedMarks
    g.totalMax += item.maxMarks
    g.subjectCount += 1
    if (item.effectiveDate && (!g.examDate || item.effectiveDate < g.examDate)) {
      g.examDate = item.effectiveDate
    }
  }

  const summariesByStudent = new Map()
  for (const g of byStudentExam.values()) {
    g.percentage = g.totalMax > 0 ? Number(((g.totalObtained / g.totalMax) * 100).toFixed(1)) : 0
    const list = summariesByStudent.get(g.studentId) || []
    list.push(g)
    summariesByStudent.set(g.studentId, list)
  }

  const examSummaries = []
  for (const list of summariesByStudent.values()) {
    list.sort((a, b) => {
      const cmp = (a.examDate || '0000-00-00').localeCompare(b.examDate || '0000-00-00')
      return cmp !== 0 ? cmp : a._seq - b._seq
    })
    for (let i = 0; i < list.length; i++) {
      const curr = list[i]
      if (i > 0) {
        const prev = list[i - 1]
        curr.previousExamId = prev.examId
        curr.previousExamName = prev.examName
        curr.previousPercentage = prev.percentage
        curr.percentageDelta = Number((curr.percentage - prev.percentage).toFixed(1))
      } else {
        curr.previousExamId = null
        curr.previousExamName = ''
        curr.previousPercentage = null
        curr.percentageDelta = null
      }
      delete curr._seq
      examSummaries.push(curr)
    }
  }

  const marks = base.map(({ _seq, ...rest }) => rest)
  return { marks, examSummaries }
}

function isValidIsoDate(value) {
  return typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value.trim())
}

async function getExamSubjectBounds(executor, examId, subjectName) {
  const [rows] = await executor.execute(
    "SELECT record_data FROM exam_collections WHERE collection_key = 'examSetups' LIMIT 1",
  )
  const setups = rows[0] ? parseAdmissionData(rows[0].record_data) : []
  if (!Array.isArray(setups)) return { examSetup: null, maxMarks: null }
  const examSetup = setups.find((ex) => String(ex?.id || '') === String(examId)) || null
  if (!examSetup) return { examSetup: null, maxMarks: null }
  const cleanSubj = String(subjectName || '').trim().toLowerCase()
  const subjCfg = Array.isArray(examSetup.subjects)
    ? examSetup.subjects.find((s) => String(s?.subject || '').trim().toLowerCase() === cleanSubj)
    : null
  const maxMarks = subjCfg && subjCfg.maxMarks !== '' && subjCfg.maxMarks != null ? Number(subjCfg.maxMarks) : null
  return { examSetup, maxMarks }
}

export async function examBootstrap(req, res) {
  const [[rows], [markRows], catalog] = await Promise.all([
    db.query('SELECT collection_key, record_data FROM exam_collections'),
    db.query(
      'SELECT id, exam_id, exam_date, subject_name, student_id, obtained_marks, remarks, branch_id, class_name, section FROM exam_marks ORDER BY created_at ASC',
    ),
    loadAcademicCatalog(),
  ])
  const stored = Object.fromEntries(rows.map((row) => [row.collection_key, parseAdmissionData(row.record_data)]))

  const examTerms = Array.isArray(stored.examTerms) ? stored.examTerms : EXAM_DEFAULTS.examTerms
  const rawExamSetups = Array.isArray(stored.examSetups) ? stored.examSetups : EXAM_DEFAULTS.examSetups
  const reportCardConfig = normalizeReportCardConfig(stored.reportCardPublishConfig)

  const examSetups = rawExamSetups.map((ex) => {
    const id = String(ex?.id || '').trim()
    const examMarkedPublished =
      reportCardConfig.mode === 'all'
        ? ex?.reportCardPublished !== false
        : ex?.reportCardPublished === true || reportCardConfig.publishedExamIds.includes(id)
    return {
      ...ex,
      reportCardPublished: examMarkedPublished,
    }
  })

  const isStudentViewer = req.user?.role === ROLES.STUDENT
  const visibleMarkRows = isStudentViewer
    ? markRows.filter((row) => isExamReportCardVisibleToParents(row.exam_id, reportCardConfig, examSetups))
    : markRows

  const { marks: marksEntries, examSummaries } = enrichExamMarksWithComparison(
    visibleMarkRows.map(normalizeMarkRow),
    examSetups,
    examTerms,
  )

  const anyExamPublished =
    reportCardConfig.enabled &&
    (reportCardConfig.mode === 'all'
      ? examSetups.length === 0 || examSetups.some((ex) => ex.reportCardPublished !== false)
      : examSetups.some((ex) => ex.reportCardPublished === true) || reportCardConfig.publishedExamIds.length > 0)

  const reportCardPublished = isStudentViewer
    ? reportCardConfig.enabled && (markRows.length > 0 ? visibleMarkRows.length > 0 : anyExamPublished)
    : anyExamPublished

  return res.json({
    branches: catalog.branches,
    classes: catalog.classes,
    sections: catalog.sections,
    classesByBranch: catalog.classesByBranch,
    sectionsByBranch: catalog.sectionsByBranch,
    sectionsByBranchClass: catalog.sectionsByBranchClass,
    academicYears: catalog.academicYears,
    subjectsMaster: catalog.subjects,
    examTerms,
    examHalls: Array.isArray(stored.examHalls) ? stored.examHalls : EXAM_DEFAULTS.examHalls,
    examSetups,
    distributions: Array.isArray(stored.distributions) ? stored.distributions : EXAM_DEFAULTS.distributions,
    schedules: Array.isArray(stored.schedules) ? stored.schedules : EXAM_DEFAULTS.schedules,
    marksEntries,
    examSummaries,
    gradeRanges: Array.isArray(stored.gradeRanges) ? stored.gradeRanges : EXAM_DEFAULTS.gradeRanges,
    students: catalog.students,
    reportCardConfig,
    reportCardPublished,
    unpublishedExamCount: examSetups.filter((ex) => !isExamReportCardVisibleToParents(ex.id, reportCardConfig, examSetups)).length,
  })
}

export async function publishReportCards(req, res) {
  const body = req.body || {}
  const connection = await db.getConnection()
  try {
    await connection.beginTransaction()
    const [rows] = await connection.execute(
      "SELECT collection_key, record_data FROM exam_collections WHERE collection_key IN ('examSetups', 'reportCardPublishConfig')",
    )
    const stored = Object.fromEntries(rows.map((r) => [r.collection_key, parseAdmissionData(r.record_data)]))
    const currentSetups = Array.isArray(stored.examSetups) ? stored.examSetups : []
    const nextConfig = normalizeReportCardConfig(stored.reportCardPublishConfig)
    let nextSetups = currentSetups.map((ex) => ({ ...ex }))

    if (Array.isArray(body.publishedExamIds)) {
      const idSet = new Set(body.publishedExamIds.map((id) => String(id || '').trim()).filter(Boolean))
      nextConfig.publishedExamIds = [...idSet]
      nextConfig.mode = body.mode === 'all' ? 'all' : 'selected'
      nextSetups = nextSetups.map((ex) => ({
        ...ex,
        reportCardPublished: idSet.has(String(ex.id || '').trim()),
      }))
    }

    if (typeof body.examId === 'string' && body.examId.trim()) {
      const targetId = body.examId.trim()
      const shouldPublish = body.examPublished !== false
      const idSet = new Set(nextConfig.publishedExamIds)
      if (shouldPublish) {
        idSet.add(targetId)
        if (!nextConfig.enabled) {
          nextConfig.enabled = true
          nextConfig.mode = 'selected'
        }
      } else {
        idSet.delete(targetId)
      }
      nextConfig.publishedExamIds = [...idSet]
      nextSetups = nextSetups.map((ex) =>
        String(ex.id || '').trim() === targetId ? { ...ex, reportCardPublished: shouldPublish } : ex,
      )
    }

    if (typeof body.enabled === 'boolean') {
      nextConfig.enabled = body.enabled
      if (body.mode === 'all' || body.mode === 'selected') {
        nextConfig.mode = body.mode
      } else if (body.enabled && !body.examId && !Array.isArray(body.publishedExamIds)) {
        nextConfig.mode = 'all'
      }
      if (body.enabled && nextConfig.mode === 'all') {
        nextSetups = nextSetups.map((ex) => ({
          ...ex,
          reportCardPublished: ex.reportCardPublished === false ? false : true,
        }))
        nextConfig.publishedExamIds = nextSetups
          .filter((ex) => ex.reportCardPublished !== false)
          .map((ex) => String(ex.id || '').trim())
          .filter(Boolean)
      }
    }

    nextConfig.updatedAt = new Date().toISOString()
    nextConfig.updatedBy = String(req.user?.email || req.user?.displayName || 'Admin')

    await connection.execute(
      'INSERT INTO exam_collections (collection_key, record_data) VALUES (?, ?) ON DUPLICATE KEY UPDATE record_data = VALUES(record_data)',
      ['reportCardPublishConfig', JSON.stringify(nextConfig)],
    )
    await connection.execute(
      'INSERT INTO exam_collections (collection_key, record_data) VALUES (?, ?) ON DUPLICATE KEY UPDATE record_data = VALUES(record_data)',
      ['examSetups', JSON.stringify(nextSetups)],
    )
    await connection.commit()

    return res.json({
      reportCardConfig: nextConfig,
      reportCardPublished: nextConfig.enabled,
      examSetups: nextSetups,
      message: nextConfig.enabled
        ? 'Report cards are now published and visible to parents & students.'
        : 'Report cards are hidden from parents & students.',
    })
  } catch (error) {
    await connection.rollback()
    throw error
  } finally {
    connection.release()
  }
}

export async function saveExamState(req, res) {
  const body = req.body || {}
  const keys = Object.keys(EXAM_DEFAULTS).filter((key) => Array.isArray(body[key]))
  if (keys.length === 0) {
    return res.status(400).json({ message: 'At least one exam collection is required.' })
  }
  const connection = await db.getConnection()
  try {
    await connection.beginTransaction()
    for (const key of keys) {
      await connection.execute(
        'INSERT INTO exam_collections (collection_key, record_data) VALUES (?, ?) ON DUPLICATE KEY UPDATE record_data = VALUES(record_data)',
        [key, JSON.stringify(body[key])],
      )
    }
    if (Array.isArray(body.examSetups)) {
      const validExamIds = body.examSetups.map((ex) => String(ex?.id || '').trim()).filter(Boolean)
      if (validExamIds.length === 0) {
        await connection.execute('DELETE FROM exam_marks')
      } else {
        const placeholders = validExamIds.map(() => '?').join(', ')
        await connection.execute(`DELETE FROM exam_marks WHERE exam_id NOT IN (${placeholders})`, validExamIds)
      }
    }
    await connection.commit()
  } catch (error) {
    await connection.rollback()
    throw error
  } finally {
    connection.release()
  }
  return res.json({ ok: true })
}

export async function createMarkEntry(req, res) {
  const body = req.body || {}
  const examId = String(body.examId || '').trim()
  const examDate = String(body.examDate || '').trim()
  const subjectName = String(body.subject || '').trim()
  const subjectKey = subjectName.toLowerCase()
  const studentId = String(body.studentId || '').trim()
  const obtainedMarks = Number(body.obtainedMarks)
  const remarks = String(body.remarks || '').trim()

  if (!examId || !subjectName || !studentId) {
    return res.status(400).json({ message: 'Exam, subject and student are required.' })
  }
  if (examDate && !isValidIsoDate(examDate)) {
    return res.status(400).json({ message: 'Exam date must be in YYYY-MM-DD format.' })
  }
  if (!Number.isFinite(obtainedMarks) || obtainedMarks < 0) {
    return res.status(400).json({ message: 'Obtained marks must be zero or positive.' })
  }

  const markId =
    typeof body.id === 'string' && /^[a-zA-Z0-9_-]{3,64}$/.test(body.id)
      ? body.id
      : `MK-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`

  const connection = await db.getConnection()
  try {
    await connection.beginTransaction()

    const { examSetup, maxMarks } = await getExamSubjectBounds(connection, examId, subjectName)
    if (!examSetup) {
      await connection.rollback()
      return res.status(404).json({ message: 'Selected examination was not found.' })
    }
    if (maxMarks !== null && Number.isFinite(maxMarks) && obtainedMarks > maxMarks) {
      await connection.rollback()
      return res.status(400).json({ message: `Obtained marks cannot exceed maximum marks (${maxMarks}).` })
    }

    const [studentRows] = await connection.execute('SELECT id FROM students WHERE id = ? LIMIT 1', [studentId])
    if (!studentRows.length) {
      await connection.rollback()
      return res.status(404).json({ message: 'Selected student was not found.' })
    }

    const resolvedExamDate = examDate || String(examSetup.startDate || '').trim()

    const [existingRows] = await connection.execute(
      'SELECT id FROM exam_marks WHERE exam_id = ? AND subject_key = ? AND student_id = ? LIMIT 1 FOR UPDATE',
      [examId, subjectKey, studentId],
    )
    if (existingRows.length > 0) {
      await connection.rollback()
      return res.status(409).json({ duplicate: true, message: DUPLICATE_MARKS_MESSAGE })
    }

    const branchId = String(body.branchId || examSetup.branchId || '').trim()
    const className = String(body.className || examSetup.className || '').trim()
    const section = String(body.section || examSetup.section || '').trim()

    await connection.execute(
      'INSERT INTO exam_marks (id, exam_id, exam_date, subject_key, subject_name, student_id, obtained_marks, remarks, branch_id, class_name, section) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
      [markId, examId, resolvedExamDate, subjectKey, subjectName, studentId, obtainedMarks, remarks, branchId, className, section],
    )
    await connection.commit()

    return res.status(201).json({
      mark: {
        id: markId,
        examId,
        examDate: resolvedExamDate,
        subject: subjectName,
        studentId,
        obtainedMarks,
        remarks,
        branchId,
        className,
        section,
      },
    })
  } catch (error) {
    await connection.rollback()
    if (error.code === 'ER_DUP_ENTRY') {
      return res.status(409).json({ duplicate: true, message: DUPLICATE_MARKS_MESSAGE })
    }
    throw error
  } finally {
    connection.release()
  }
}

export async function bulkCreateMarkEntries(req, res) {
  const body = req.body || {}
  const examId = String(body.examId || '').trim()
  const examDate = String(body.examDate || '').trim()
  const subjectName = String(body.subject || '').trim()
  const subjectKey = subjectName.toLowerCase()
  const entries = Array.isArray(body.entries) ? body.entries : []

  if (!examId || !subjectName || entries.length === 0) {
    return res.status(400).json({ message: 'Exam, subject and mark entries are required.' })
  }
  if (examDate && !isValidIsoDate(examDate)) {
    return res.status(400).json({ message: 'Exam date must be in YYYY-MM-DD format.' })
  }

  const seenStudentIds = new Set()
  const normalizedEntries = []
  for (const item of entries) {
    const studentId = String(item?.studentId || '').trim()
    const obtainedMarks = Number(item?.obtainedMarks)
    const remarks = String(item?.remarks || '').trim()
    if (!studentId || !Number.isFinite(obtainedMarks) || obtainedMarks < 0) {
      return res.status(400).json({ message: 'Every entry must include a valid student and non-negative marks.' })
    }
    if (seenStudentIds.has(studentId)) {
      return res.status(400).json({ message: 'Duplicate student detected inside the batch submission.' })
    }
    seenStudentIds.add(studentId)
    const markId =
      typeof item?.id === 'string' && /^[a-zA-Z0-9_-]{3,64}$/.test(item.id)
        ? item.id
        : `MK-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}-${normalizedEntries.length + 1}`
    normalizedEntries.push({ id: markId, studentId, obtainedMarks, remarks })
  }

  const connection = await db.getConnection()
  try {
    await connection.beginTransaction()

    const { examSetup, maxMarks } = await getExamSubjectBounds(connection, examId, subjectName)
    if (!examSetup) {
      await connection.rollback()
      return res.status(404).json({ message: 'Selected examination was not found.' })
    }
    if (maxMarks !== null && Number.isFinite(maxMarks)) {
      const overMax = normalizedEntries.find((e) => e.obtainedMarks > maxMarks)
      if (overMax) {
        await connection.rollback()
        return res.status(400).json({ message: `Obtained marks cannot exceed maximum marks (${maxMarks}).` })
      }
    }

    const studentIds = normalizedEntries.map((e) => e.studentId)
    const placeholders = studentIds.map(() => '?').join(', ')
    const [existingRows] = await connection.execute(
      `SELECT student_id FROM exam_marks WHERE exam_id = ? AND subject_key = ? AND student_id IN (${placeholders}) FOR UPDATE`,
      [examId, subjectKey, ...studentIds],
    )
    if (existingRows.length > 0) {
      await connection.rollback()
      return res.status(409).json({
        duplicate: true,
        conflictStudentIds: existingRows.map((r) => String(r.student_id)),
        message: DUPLICATE_MARKS_MESSAGE,
      })
    }

    const resolvedExamDate = examDate || String(examSetup.startDate || '').trim()
    const branchId = String(body.branchId || examSetup.branchId || '').trim()
    const className = String(body.className || examSetup.className || '').trim()
    const section = String(body.section || examSetup.section || '').trim()
    const createdMarks = []

    for (const entry of normalizedEntries) {
      await connection.execute(
        'INSERT INTO exam_marks (id, exam_id, exam_date, subject_key, subject_name, student_id, obtained_marks, remarks, branch_id, class_name, section) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
        [
          entry.id,
          examId,
          resolvedExamDate,
          subjectKey,
          subjectName,
          entry.studentId,
          entry.obtainedMarks,
          entry.remarks,
          branchId,
          className,
          section,
        ],
      )
      createdMarks.push({
        id: entry.id,
        examId,
        examDate: resolvedExamDate,
        subject: subjectName,
        studentId: entry.studentId,
        obtainedMarks: entry.obtainedMarks,
        remarks: entry.remarks,
        branchId,
        className,
        section,
      })
    }

    await connection.commit()
    return res.status(201).json({ marks: createdMarks })
  } catch (error) {
    await connection.rollback()
    if (error.code === 'ER_DUP_ENTRY') {
      return res.status(409).json({ duplicate: true, message: DUPLICATE_MARKS_MESSAGE })
    }
    throw error
  } finally {
    connection.release()
  }
}

export async function updateMarkEntry(req, res) {
  if (!canAdminEditMarks(req.user)) {
    return res.status(403).json({ message: 'Only Admin users can edit saved marks.' })
  }
  const id = String(req.params.id || '').trim()
  const body = req.body || {}
  const obtainedMarks = Number(body.obtainedMarks)
  const remarks = String(body.remarks ?? '').trim()
  const hasExamDate = typeof body.examDate === 'string' && body.examDate.trim() !== ''
  const nextExamDate = hasExamDate ? body.examDate.trim() : null

  if (!id) return res.status(400).json({ message: 'Mark record ID is required.' })
  if (!Number.isFinite(obtainedMarks) || obtainedMarks < 0) {
    return res.status(400).json({ message: 'Obtained marks must be zero or positive.' })
  }
  if (nextExamDate !== null && !isValidIsoDate(nextExamDate)) {
    return res.status(400).json({ message: 'Exam date must be in YYYY-MM-DD format.' })
  }

  const connection = await db.getConnection()
  try {
    await connection.beginTransaction()
    const [existingRows] = await connection.execute(
      'SELECT * FROM exam_marks WHERE id = ? LIMIT 1 FOR UPDATE',
      [id],
    )
    if (!existingRows.length) {
      await connection.rollback()
      return res.status(404).json({ message: 'Marks record not found.' })
    }
    const existing = existingRows[0]
    const { maxMarks } = await getExamSubjectBounds(connection, existing.exam_id, existing.subject_name)
    if (maxMarks !== null && Number.isFinite(maxMarks) && obtainedMarks > maxMarks) {
      await connection.rollback()
      return res.status(400).json({ message: `Obtained marks cannot exceed maximum marks (${maxMarks}).` })
    }

    const updatedExamDate = nextExamDate !== null ? nextExamDate : existing.exam_date
    await connection.execute(
      'UPDATE exam_marks SET obtained_marks = ?, remarks = ?, exam_date = ? WHERE id = ?',
      [obtainedMarks, remarks, updatedExamDate, id],
    )
    await connection.commit()

    return res.json({
      mark: normalizeMarkRow({
        ...existing,
        obtained_marks: obtainedMarks,
        remarks,
        exam_date: updatedExamDate,
      }),
    })
  } catch (error) {
    await connection.rollback()
    if (error.code === 'ER_DUP_ENTRY') {
      return res.status(409).json({ duplicate: true, message: DUPLICATE_MARKS_MESSAGE })
    }
    throw error
  } finally {
    connection.release()
  }
}

export async function deleteMarkEntry(req, res) {
  if (!canAdminEditMarks(req.user)) {
    return res.status(403).json({ message: 'Only Admin users can delete saved marks.' })
  }
  const id = String(req.params.id || '').trim()
  const [result] = await db.execute('DELETE FROM exam_marks WHERE id = ?', [id])
  if (!result.affectedRows) {
    return res.status(404).json({ message: 'Marks record not found.' })
  }
  return res.status(204).end()
}

export async function onlineExamBootstrap(_req, res) {
  const [rows] = await db.query('SELECT collection_key, record_data FROM online_exam_collections')
  const stored = Object.fromEntries(rows.map((row) => [row.collection_key, parseAdmissionData(row.record_data)]))
  const catalog = await loadAcademicCatalog()

  return res.json({
    ...catalog,
    questionGroups: Array.isArray(stored.questionGroups) ? stored.questionGroups : ONLINE_EXAM_DEFAULTS.questionGroups,
    questions: Array.isArray(stored.questions) ? stored.questions : ONLINE_EXAM_DEFAULTS.questions,
    onlineExams: Array.isArray(stored.onlineExams) ? stored.onlineExams : ONLINE_EXAM_DEFAULTS.onlineExams,
    results: Array.isArray(stored.results) ? stored.results : ONLINE_EXAM_DEFAULTS.results,
    positions:
      stored.positions && typeof stored.positions === 'object' && !Array.isArray(stored.positions)
        ? stored.positions
        : ONLINE_EXAM_DEFAULTS.positions,
  })
}

export async function saveOnlineExamState(req, res) {
  const body = req.body || {}
  const arrayKeys = ['questionGroups', 'questions', 'onlineExams', 'results'].filter((key) => Array.isArray(body[key]))
  const hasPositions = body.positions && typeof body.positions === 'object' && !Array.isArray(body.positions)
  if (arrayKeys.length === 0 && !hasPositions) {
    return res.status(400).json({ message: 'At least one online exam collection is required.' })
  }
  const connection = await db.getConnection()
  try {
    await connection.beginTransaction()
    for (const key of arrayKeys) {
      await connection.execute(
        'INSERT INTO online_exam_collections (collection_key, record_data) VALUES (?, ?) ON DUPLICATE KEY UPDATE record_data = VALUES(record_data)',
        [key, JSON.stringify(body[key])],
      )
    }
    if (hasPositions) {
      await connection.execute(
        'INSERT INTO online_exam_collections (collection_key, record_data) VALUES (?, ?) ON DUPLICATE KEY UPDATE record_data = VALUES(record_data)',
        ['positions', JSON.stringify(body.positions)],
      )
    }
    await connection.commit()
  } catch (error) {
    await connection.rollback()
    throw error
  } finally {
    connection.release()
  }
  return res.json({ ok: true })
}
