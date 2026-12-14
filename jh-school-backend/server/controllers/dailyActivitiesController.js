import { db } from '../db.js'
import { initialEmployees } from '../../seed-data/employeeData.js'
import { studentDirectory } from '../../seed-data/studentDirectoryData.js'
import {
  defaultCategories,
  defaultSettings,
  defaultStatuses,
  initialActivities,
} from '../../seed-data/dailyActivitiesData.js'
import { loadAcademicCatalog, parseAdmissionData } from '../utils/helpers.js'

const DAILY_ACTIVITIES_DEFAULTS = {
  activities: [],
  categories: defaultCategories,
  statuses: defaultStatuses,
  settings: defaultSettings,
}

export async function bootstrap(_req, res) {
  const [rows] = await db.query('SELECT collection_key, record_data FROM daily_activities_collections')
  const stored = Object.fromEntries(
    rows.map((row) => [row.collection_key, parseAdmissionData(row.record_data)]),
  )

  const catalog = await loadAcademicCatalog()
  const [studentRows] = await db.query('SELECT record_data FROM students ORDER BY created_at DESC')
  const liveStudents = studentRows.map((row) => parseAdmissionData(row.record_data))

  const [empRows] = await db.query('SELECT record_data FROM employees')
  const liveEmployees = empRows.map((row) => parseAdmissionData(row.record_data))

  return res.json({
    activities: Array.isArray(stored.activities) ? stored.activities : DAILY_ACTIVITIES_DEFAULTS.activities,
    categories: Array.isArray(stored.categories) ? stored.categories : DAILY_ACTIVITIES_DEFAULTS.categories,
    statuses: Array.isArray(stored.statuses) ? stored.statuses : DAILY_ACTIVITIES_DEFAULTS.statuses,
    settings: stored.settings && typeof stored.settings === 'object' && !Array.isArray(stored.settings)
      ? stored.settings
      : DAILY_ACTIVITIES_DEFAULTS.settings,
    branches: catalog.branches,
    classes: catalog.classes,
    sections: catalog.sections,
    students: liveStudents,
    employees: liveEmployees,
  })
}

export async function saveState(req, res) {
  const body = req.body || {}
  const arrayKeys = ['activities', 'categories', 'statuses'].filter((key) => Array.isArray(body[key]))
  const hasSettings = body.settings && typeof body.settings === 'object' && !Array.isArray(body.settings)
  if (arrayKeys.length === 0 && !hasSettings) {
    return res.status(400).json({ message: 'At least one daily activities collection is required.' })
  }
  const connection = await db.getConnection()
  try {
    await connection.beginTransaction()
    for (const key of arrayKeys) {
      await connection.execute(
        'INSERT INTO daily_activities_collections (collection_key, record_data) VALUES (?, ?) ON DUPLICATE KEY UPDATE record_data = VALUES(record_data)',
        [key, JSON.stringify(body[key])],
      )
    }
    if (hasSettings) {
      await connection.execute(
        'INSERT INTO daily_activities_collections (collection_key, record_data) VALUES (?, ?) ON DUPLICATE KEY UPDATE record_data = VALUES(record_data)',
        ['settings', JSON.stringify(body.settings)],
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
