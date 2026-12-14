import { db } from '../db.js'
import { ROLES } from '../auth/roles.js'
import { defaultGradeRanges } from '../../seed-data/examData.js'
import { loadAcademicCatalog, parseAdmissionData } from '../utils/helpers.js'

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

export async function examBootstrap(_req, res) {
  const [[rows], [markRows], catalog] = await Promise.all([
    db.query('SELECT collection_key, record_data FROM exam_collections'),
    db.query(
      'SELECT id, exam_id, exam_date, subject_name, student_id, obtained_marks, remarks, branch_id, class_name, section FROM exam_marks ORDER BY created_at ASC',
    ),
    loadAcademicCatalog(),
  ])
  const stored = Object.fromEntries(rows.map((row) => [row.collection_key, parseAdmissionData(row.record_data)]))

  return res.json({
    branches: catalog.branches,
    classes: catalog.classes,
    sections: catalog.sections,
    classesByBranch: catalog.classesByBranch,
    sectionsByBranch: catalog.sectionsByBranch,
    sectionsByBranchClass: catalog.sectionsByBranchClass,
    academicYears: catalog.academicYears,
    subjectsMaster: catalog.subjects,
    examTerms: Array.isArray(stored.examTerms) ? stored.examTerms : EXAM_DEFAULTS.examTerms,
    examHalls: Array.isArray(stored.examHalls) ? stored.examHalls : EXAM_DEFAULTS.examHalls,
    examSetups: Array.isArray(stored.examSetups) ? stored.examSetups : EXAM_DEFAULTS.examSetups,
    distributions: Array.isArray(stored.distributions) ? stored.distributions : EXAM_DEFAULTS.distributions,
    schedules: Array.isArray(stored.schedules) ? stored.schedules : EXAM_DEFAULTS.schedules,
    marksEntries: markRows.map(normalizeMarkRow),
    gradeRanges: Array.isArray(stored.gradeRanges) ? stored.gradeRanges : EXAM_DEFAULTS.gradeRanges,
    students: catalog.students,
  })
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
