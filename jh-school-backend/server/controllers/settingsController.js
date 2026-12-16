import { db } from '../db.js'
import {
  admissionFieldSeed,
  customFieldSeed,
  defaultGlobalSettings,
  defaultRoles,
  defaultSchoolSettings,
  defaultSessions,
  moduleCatalog,
  systemFieldSeed,
} from '../../seed-data/settingsData.js'
import { parseAdmissionData } from '../utils/helpers.js'

const SETTINGS_DEFAULTS = {
  globalSettings: defaultGlobalSettings,
  schoolSettings: defaultSchoolSettings,
  roles: defaultRoles,
  sessions: defaultSessions,
  modules: moduleCatalog,
  systemFields: systemFieldSeed,
  admissionFields: admissionFieldSeed,
  customFields: customFieldSeed,
}

export async function bootstrap(_req, res) {
  const [rows] = await db.query('SELECT collection_key, record_data FROM system_settings_collections')
  const map = Object.fromEntries(rows.map((r) => [r.collection_key, parseAdmissionData(r.record_data)]))
  const collections = {}
  for (const [key, fallback] of Object.entries(SETTINGS_DEFAULTS)) {
    collections[key] = map[key] !== undefined ? map[key] : fallback
  }
  if (Array.isArray(collections.modules)) {
    const existingIds = new Set(collections.modules.map((m) => String(m?.id || '')))
    const missing = moduleCatalog.filter((m) => !existingIds.has(String(m.id)))
    if (missing.length > 0) {
      collections.modules = [...collections.modules, ...missing]
    }
  }
  return res.json({ collections })
}

export async function saveCollections(req, res) {
  const payload = req.body?.collections || req.body || {}
  const entries = Object.entries(SETTINGS_DEFAULTS).filter(([key]) => payload[key] !== undefined)
  if (entries.length === 0) {
    return res.status(400).json({ message: 'Valid Settings payload is required.' })
  }
  const connection = await db.getConnection()
  try {
    await connection.beginTransaction()
    for (const [key] of entries) {
      await connection.execute(
        'INSERT INTO system_settings_collections (collection_key, record_data) VALUES (?, ?) ON DUPLICATE KEY UPDATE record_data = VALUES(record_data)',
        [key, JSON.stringify(payload[key])],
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
