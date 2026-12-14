import crypto from 'node:crypto'
import { db } from '../db.js'
import { isBranchScoped } from '../auth/roles.js'
import { initialAcademicState } from '../../seed-data/academicData.js'
import { buildLiveTeachersFromEmployees } from '../utils/employeeSync.js'
import { parseAdmissionData } from '../utils/helpers.js'
import { enrichSectionsWithCapacity } from '../utils/academicCapacity.js'

const ACADEMIC_MUTABLE_KEYS = [
  'classes',
  'sections',
  'subjects',
  'subjectAssignments',
  'teacherAllocations',
  'timetableEntries',
  'syllabusItems',
  'syllabusIntegrations',
]

const DEFAULT_SYLLABUS_INTEGRATIONS = [
  {
    id: 'EXT-GSHEETS',
    name: 'Google Sheets Syllabus Tracker',
    provider: 'Google Sheets',
    url: 'https://sheets.new',
    branchId: 'all',
    description: 'Create or open a live Google Sheets syllabus & lesson plan workbook',
    isDefault: true,
  },
  {
    id: 'EXT-EXCEL',
    name: 'Microsoft Excel Online',
    provider: 'Excel Online',
    url: 'https://www.office.com/launch/excel',
    branchId: 'all',
    description: 'Launch Microsoft 365 Excel Online to edit or review exported syllabus workbooks',
    isDefault: true,
  },
]

function sanitizeExternalUrl(rawUrl) {
  const raw = String(rawUrl || '').trim()
  if (!raw) return ''
  let parsed
  try {
    parsed = new URL(raw)
  } catch {
    return null
  }
  if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
    return null
  }
  return parsed.toString()
}

function normalizeAcademicBranch(row) {
  const parsed = parseAdmissionData(row.branch_data) || {}
  const id = String(row.id || parsed.id || '')
  return {
    id,
    name: String(parsed.name || parsed.shortName || id),
    shortName: String(parsed.shortName || parsed.name || id),
    code: String(parsed.code || row.code || id),
  }
}

export async function bootstrap(req, res) {
  const [rows] = await db.query('SELECT collection_key, record_data FROM academic_collections')
  const stored = Object.fromEntries(rows.map((row) => [row.collection_key, parseAdmissionData(row.record_data)]))

  const [branchRows] = await db.query(
    "SELECT id, code, branch_data FROM admin_branches WHERE id <> 'all' ORDER BY id ASC",
  )
  let branches = branchRows
    .map(normalizeAcademicBranch)
    .filter((branch) => branch.id && branch.id !== 'all')
  if (isBranchScoped(req.user)) {
    branches = branches.filter((branch) => branch.id === String(req.user.branchId || ''))
  }

  const [settingsRows] = await db.query(
    "SELECT record_data FROM system_settings_collections WHERE collection_key = 'sessions' LIMIT 1",
  )
  const settingsSessions = settingsRows[0] ? parseAdmissionData(settingsRows[0].record_data) : []
  const settingsYears = Array.isArray(settingsSessions)
    ? settingsSessions.map((s) => String(s?.name || '').replace(/–/g, '-').trim()).filter(Boolean)
    : []
  const academicYears = [...new Set([...settingsYears, ...initialAcademicState.academicYears])]

  const [teachers, teacherDirectory] = await Promise.all([
    buildLiveTeachersFromEmployees(db, {
      branchId: req.user?.branchId,
      branchScoped: isBranchScoped(req.user),
      includeInactive: false,
    }),
    buildLiveTeachersFromEmployees(db, {
      branchId: req.user?.branchId,
      branchScoped: isBranchScoped(req.user),
      includeInactive: true,
    }),
  ])

  const [studentRows] = await db.query('SELECT id, branch_id, record_data FROM students')
  const rawClasses = Array.isArray(stored.classes) ? stored.classes : []
  const rawSections = Array.isArray(stored.sections) ? stored.sections : []
  const enrichedSections = enrichSectionsWithCapacity(rawSections, rawClasses, studentRows)

  return res.json({
    branches,
    academicYears,
    teachers,
    teacherDirectory,
    classes: rawClasses,
    sections: enrichedSections,
    subjects: Array.isArray(stored.subjects) ? stored.subjects : [],
    subjectAssignments: Array.isArray(stored.subjectAssignments)
      ? stored.subjectAssignments
      : [],
    teacherAllocations: Array.isArray(stored.teacherAllocations)
      ? stored.teacherAllocations
      : [],
    timetableEntries: Array.isArray(stored.timetableEntries)
      ? stored.timetableEntries
      : [],
    syllabusItems: Array.isArray(stored.syllabusItems)
      ? stored.syllabusItems
      : [],
    syllabusIntegrations: Array.isArray(stored.syllabusIntegrations) && stored.syllabusIntegrations.length > 0
      ? stored.syllabusIntegrations
      : DEFAULT_SYLLABUS_INTEGRATIONS,
  })
}

export async function saveState(req, res) {
  const body = req.body || {}
  const updates = ACADEMIC_MUTABLE_KEYS.filter((key) => Array.isArray(body[key]))
  if (updates.length === 0) {
    return res.status(400).json({ message: 'At least one academic collection is required.' })
  }
  if (Array.isArray(body.syllabusIntegrations)) {
    for (const item of body.syllabusIntegrations) {
      if (item?.url && sanitizeExternalUrl(item.url) === null) {
        return res.status(400).json({ message: `Invalid external URL for "${item.name || 'integration'}". Use http:// or https://.` })
      }
    }
  }
  if (Array.isArray(body.syllabusItems)) {
    for (const item of body.syllabusItems) {
      if (item?.externalUrl && sanitizeExternalUrl(item.externalUrl) === null) {
        return res.status(400).json({ message: `Invalid external link URL on syllabus "${item.unitTitle || item.subjectName || ''}". Use http:// or https://.` })
      }
    }
  }
  const connection = await db.getConnection()
  try {
    await connection.beginTransaction()
    for (const key of updates) {
      await connection.execute(
        'INSERT INTO academic_collections (collection_key, record_data) VALUES (?, ?) ON DUPLICATE KEY UPDATE record_data = VALUES(record_data)',
        [key, JSON.stringify(body[key])],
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

export async function importSyllabusRows(req, res) {
  const rawRows = Array.isArray(req.body?.rows) ? req.body.rows : []
  if (rawRows.length === 0) {
    return res.status(400).json({ message: 'At least one syllabus row is required for import.' })
  }

  const defaultBranch = isBranchScoped(req.user) ? String(req.user.branchId || '1') : '1'
  const actor = String(req.user?.displayName || req.user?.email || 'Admin')
  const nowIso = new Date().toISOString()

  const normalizedIncoming = []
  for (const row of rawRows) {
    const className = String(row?.className || row?.class || '').trim()
    const subjectName = String(row?.subjectName || row?.subject || '').trim()
    const unitTitle = String(row?.unitTitle || row?.title || row?.unit || '').trim()
    if (!className && !subjectName && !unitTitle) continue

    const safeUrl = sanitizeExternalUrl(row?.externalUrl || row?.url || '')
    if ((row?.externalUrl || row?.url) && safeUrl === null) {
      return res.status(400).json({ message: `Invalid external URL in imported row for "${unitTitle || subjectName}".` })
    }
    const rowBranch = isBranchScoped(req.user)
      ? defaultBranch
      : String(row?.branchId || defaultBranch)
    const pct = Math.max(0, Math.min(100, Math.round(Number(row?.completionPct ?? row?.progress ?? 0) || 0)))
    const status = String(row?.status || (pct >= 100 ? 'Completed' : pct > 0 ? 'In Progress' : 'Not Started')).trim()

    normalizedIncoming.push({
      id: String(row?.id || `SYL-${Date.now().toString(36).toUpperCase()}-${crypto.randomBytes(2).toString('hex').toUpperCase()}`),
      branchId: rowBranch,
      academicYear: String(row?.academicYear || '2026-2027').trim(),
      className: className || 'General',
      subjectName: subjectName || 'General',
      subjectCode: String(row?.subjectCode || row?.code || '').trim(),
      term: String(row?.term || 'Term 1').trim(),
      unitTitle: unitTitle || subjectName || 'Syllabus Unit',
      chapters: String(row?.chapters || row?.topics || '').trim(),
      completionPct: pct,
      targetDate: String(row?.targetDate || '').trim(),
      status,
      provider: String(row?.provider || 'Excel / CSV').trim(),
      externalUrl: safeUrl || '',
      updatedBy: actor,
      updatedAt: nowIso,
    })
  }

  if (normalizedIncoming.length === 0) {
    return res.status(400).json({ message: 'No valid syllabus rows found in payload.' })
  }

  const [[existingRow]] = await db.query(
    "SELECT record_data FROM academic_collections WHERE collection_key = 'syllabusItems' LIMIT 1",
  )
  const existing = existingRow ? parseAdmissionData(existingRow.record_data) : []
  const currentList = Array.isArray(existing) ? existing : []
  const merged = [...normalizedIncoming, ...currentList]

  await db.execute(
    'INSERT INTO academic_collections (collection_key, record_data) VALUES (?, ?) ON DUPLICATE KEY UPDATE record_data = VALUES(record_data)',
    ['syllabusItems', JSON.stringify(merged)],
  )

  return res.status(201).json({
    ok: true,
    importedCount: normalizedIncoming.length,
    syllabusItems: merged,
  })
}

export async function saveSyllabusIntegrations(req, res) {
  const list = Array.isArray(req.body?.integrations) ? req.body.integrations : null
  if (!list) {
    return res.status(400).json({ message: 'Integrations array is required.' })
  }
  const actor = String(req.user?.displayName || req.user?.email || 'Admin')
  const cleaned = []
  for (const item of list) {
    const safeUrl = sanitizeExternalUrl(item?.url || '')
    if (!item?.url || safeUrl === null) {
      return res.status(400).json({ message: `Valid http:// or https:// URL is required for "${item?.name || 'integration'}".` })
    }
    cleaned.push({
      id: String(item?.id || `EXT-${Date.now().toString(36).toUpperCase()}-${crypto.randomBytes(2).toString('hex').toUpperCase()}`),
      name: String(item?.name || 'External Spreadsheet').trim(),
      provider: String(item?.provider || 'Custom App').trim(),
      url: safeUrl,
      branchId: isBranchScoped(req.user) ? String(req.user.branchId || '1') : String(item?.branchId || 'all'),
      description: String(item?.description || '').trim(),
      updatedBy: actor,
      updatedAt: new Date().toISOString(),
    })
  }

  await db.execute(
    'INSERT INTO academic_collections (collection_key, record_data) VALUES (?, ?) ON DUPLICATE KEY UPDATE record_data = VALUES(record_data)',
    ['syllabusIntegrations', JSON.stringify(cleaned)],
  )

  return res.json({ ok: true, syllabusIntegrations: cleaned })
}
