import { db } from '../db.js'
import { DEFAULT_ROLE_MODULES, normalizeAllowedModules, ROLES } from '../auth/roles.js'
import {
  admissionFieldSeed,
  customFieldSeed,
  defaultGlobalSettings,
  defaultRoles,
  defaultSchoolSettings,
  defaultSessions,
  extractAllowedModulesFromMatrix,
  moduleCatalog,
  normalizeRolePermissionsMatrix,
  permissionsFromAllowedModules,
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

const PORTAL_ROLE_BY_ID = {
  'role-super-admin': ROLES.SUPER_ADMIN,
  'role-admin': ROLES.ADMIN,
  'role-teacher': ROLES.TEACHER,
  'role-arabic-staff': ROLES.ARABIC_STAFF,
  'role-student': ROLES.STUDENT,
}

function hydrateRolesCollection(rawRoles) {
  const baseList = Array.isArray(rawRoles) ? rawRoles : defaultRoles
  const existingIds = new Set(baseList.map((r) => String(r?.id || '')))
  const missingDefaults = defaultRoles.filter((d) => !existingIds.has(String(d.id)))
  const combined = [...baseList, ...missingDefaults]

  return combined.map((role) => {
    if (!role || typeof role !== 'object') return role
    const portalRole = role.portalRole || PORTAL_ROLE_BY_ID[role.id] || null
    if (portalRole === ROLES.SUPER_ADMIN) {
      const superSeed = defaultRoles.find((d) => d.id === 'role-super-admin')
      return {
        ...role,
        portalRole: ROLES.SUPER_ADMIN,
        allowedModules: null,
        permissions: superSeed?.permissions || normalizeRolePermissionsMatrix(role.permissions),
      }
    }
    if (portalRole && DEFAULT_ROLE_MODULES[portalRole]) {
      const hasExplicitModules = Array.isArray(role.allowedModules)
      const effectiveModules = hasExplicitModules
        ? normalizeAllowedModules(role.allowedModules, portalRole)
        : [...DEFAULT_ROLE_MODULES[portalRole]]
      const normalizedMatrix = normalizeRolePermissionsMatrix(role.permissions)
      return {
        ...role,
        portalRole,
        allowedModules: effectiveModules,
        permissions: hasExplicitModules
          ? normalizedMatrix
          : permissionsFromAllowedModules(effectiveModules, portalRole === ROLES.STUDENT ? 'v' : portalRole === ROLES.ADMIN ? 'vaedpx' : 'vae'),
      }
    }
    return {
      ...role,
      permissions: normalizeRolePermissionsMatrix(role.permissions),
    }
  })
}

function sanitizeRolesForSave(rawRoles) {
  if (!Array.isArray(rawRoles)) return defaultRoles
  return rawRoles.map((role) => {
    if (!role || typeof role !== 'object') return role
    const portalRole = role.portalRole || PORTAL_ROLE_BY_ID[role.id] || null
    if (portalRole === ROLES.SUPER_ADMIN) {
      const superSeed = defaultRoles.find((d) => d.id === 'role-super-admin')
      return {
        ...role,
        portalRole: ROLES.SUPER_ADMIN,
        allowedModules: null,
        permissions: superSeed?.permissions || normalizeRolePermissionsMatrix(role.permissions),
      }
    }
    const normalizedMatrix = normalizeRolePermissionsMatrix(role.permissions)
    if (portalRole) {
      const derivedModules = Array.isArray(role.allowedModules)
        ? normalizeAllowedModules(role.allowedModules, portalRole)
        : normalizeAllowedModules(extractAllowedModulesFromMatrix(normalizedMatrix), portalRole)
      return {
        ...role,
        portalRole,
        allowedModules: derivedModules,
        permissions: normalizedMatrix,
      }
    }
    return {
      ...role,
      permissions: normalizedMatrix,
    }
  })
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
  collections.roles = hydrateRolesCollection(collections.roles)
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
      const value = key === 'roles' ? sanitizeRolesForSave(payload[key]) : payload[key]
      await connection.execute(
        'INSERT INTO system_settings_collections (collection_key, record_data) VALUES (?, ?) ON DUPLICATE KEY UPDATE record_data = VALUES(record_data)',
        [key, JSON.stringify(value)],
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
