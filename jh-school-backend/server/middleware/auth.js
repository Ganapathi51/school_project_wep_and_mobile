import crypto from 'node:crypto'
import { get } from '../db.js'
import { isBranchScoped, sanitizeAuthUser } from '../auth/roles.js'

export async function loadRolesConfig() {
  try {
    const row = await get("SELECT record_data FROM system_settings_collections WHERE collection_key = 'roles' LIMIT 1")
    if (!row || row.record_data == null) return null
    const parsed = typeof row.record_data === 'string' ? JSON.parse(row.record_data) : row.record_data
    return Array.isArray(parsed) ? parsed : null
  } catch {
    return null
  }
}

export const SESSION_HOURS = 8
export const COOKIE_NAME = 'jh_session'

export function readCookie(req, name) {
  const prefix = `${name}=`
  const item = (req.headers.cookie || '')
    .split(';')
    .map((part) => part.trim())
    .find((part) => part.startsWith(prefix))
  return item ? decodeURIComponent(item.slice(prefix.length)) : null
}

export function readBearerToken(req) {
  const auth = req.headers.authorization || req.headers.Authorization
  if (typeof auth !== 'string') return null
  const match = auth.match(/^Bearer\s+(.+)$/i)
  return match ? match[1].trim() || null : null
}

export function extractSessionToken(req) {
  return readBearerToken(req) || readCookie(req, COOKIE_NAME)
}

export function tokenHash(token) {
  return crypto.createHash('sha256').update(token).digest('hex')
}

function isHttpsRequest(req) {
  if (!req) return false
  const forwarded = String(req.headers?.['x-forwarded-proto'] || '').split(',')[0].trim().toLowerCase()
  return Boolean(req.secure || forwarded === 'https')
}

function cookieFlags(req) {
  const secure = isHttpsRequest(req)
  const origin = String(req?.headers?.origin || '')
  const host = String(req?.headers?.host || '')
  const isCrossOrigin = Boolean(origin && host && !origin.includes(host))
  if (secure && isCrossOrigin) {
    return '; SameSite=None; Secure'
  }
  return `; SameSite=Lax${secure ? '; Secure' : ''}`
}

export function setSessionCookie(res, token, req) {
  res.setHeader(
    'Set-Cookie',
    `${COOKIE_NAME}=${encodeURIComponent(token)}; HttpOnly; Path=/; Max-Age=${SESSION_HOURS * 60 * 60}${cookieFlags(req)}`,
  )
}

export function clearSessionCookie(res, req) {
  res.setHeader('Set-Cookie', `${COOKIE_NAME}=; HttpOnly; Path=/; Max-Age=0${cookieFlags(req)}`)
}

export async function getSessionUser(req) {
  if (req && Object.prototype.hasOwnProperty.call(req, '_cachedSessionUser')) {
    return req._cachedSessionUser
  }
  const token = extractSessionToken(req)
  if (!token) {
    if (req) req._cachedSessionUser = null
    return null
  }
  const row = await get(
    `
      SELECT users.id, users.email, users.role, users.display_name, users.branch_id, users.employee_id, users.student_id, users.is_active, users.allowed_modules
      FROM sessions JOIN users ON users.id = sessions.user_id
      WHERE sessions.token_hash = ? AND sessions.expires_at > ? AND users.is_active = 1
    `,
    [tokenHash(token), Date.now()],
  )
  if (!row) {
    if (req) req._cachedSessionUser = null
    return null
  }
  const rolesConfig = await loadRolesConfig()
  const sanitized = sanitizeAuthUser(row, rolesConfig)
  if (!sanitized) {
    if (req) req._cachedSessionUser = null
    return null
  }
  if (sanitized.employeeId && (sanitized.role === 'arabic_staff' || sanitized.role === 'teacher')) {
    const empRow = await get('SELECT record_data FROM employees WHERE id = ? LIMIT 1', [sanitized.employeeId])
    if (empRow) {
      let emp = null
      try {
        emp = typeof empRow.record_data === 'string' ? JSON.parse(empRow.record_data) : empRow.record_data
      } catch {
        emp = null
      }
      if (!emp || emp.trashed || emp.status === 'Inactive' || emp.accountStatus === 'Deactivated') {
        if (req) req._cachedSessionUser = null
        return null
      }
    } else if (sanitized.role === 'arabic_staff') {
      if (req) req._cachedSessionUser = null
      return null
    }
  }
  if (req) req._cachedSessionUser = sanitized
  return sanitized
}

export const asyncRoute = (handler) => (req, res, next) =>
  Promise.resolve(handler(req, res, next)).catch(next)

export const requireAuth = asyncRoute(async (req, res, next) => {
  const user = await getSessionUser(req)
  if (!user) return res.status(401).json({ message: 'Please sign in.' })
  req.user = user
  return next()
})

export function requireRole(...allowedRoles) {
  const allowed = new Set(allowedRoles)
  return (req, res, next) => {
    if (!req.user) return res.status(401).json({ message: 'Please sign in.' })
    if (!allowed.has(req.user.role)) {
      return res.status(403).json({ message: 'You do not have permission to access this resource.' })
    }
    return next()
  }
}

export function requireWriteRole(...allowedRoles) {
  const allowed = new Set(allowedRoles)
  return (req, res, next) => {
    if (!req.user) return res.status(401).json({ message: 'Please sign in.' })
    if (req.method === 'GET' || req.method === 'HEAD' || req.method === 'OPTIONS') {
      return next()
    }
    if (!allowed.has(req.user.role)) {
      return res.status(403).json({ message: 'You do not have permission to modify this resource.' })
    }
    return next()
  }
}

const API_PREFIX_TO_MODULES = [
  ['/student-accounting', ['student_accounting']],
  ['/office-accounting', ['office_accounting']],
  ['/reports', ['reports', 'dashboard', 'student_accounting', 'office_accounting']],
  ['/admissions', ['admission']],
  ['/admission-categories', ['admission']],
  ['/students', ['students']],
  ['/parents', ['parents']],
  ['/employees', ['employee']],
  ['/employee-departments', ['employee']],
  ['/employee-designations', ['employee']],
  ['/staff-duties', ['employee']],
  ['/staff-admissions', ['employee', 'documents', 'staff_duties']],
  ['/salary', ['salary', 'employee', 'office_accounting', 'staff_duties']],
  ['/id-card-templates', ['cards']],
  ['/issued-id-cards', ['cards']],
  ['/certificate-templates', ['cards', 'documents']],
  ['/issued-certificates', ['cards', 'documents']],
  ['/academic', ['academic']],
  ['/arabic', ['arabic']],
  ['/homework', ['homework']],
  ['/exam', ['exams']],
  ['/online-exam', ['online_exam']],
  ['/transport/student-control', ['supervision', 'student_accounting']],
  ['/transport', ['supervision']],
  ['/daily-activities', ['daily_activities']],
  ['/incidents', ['incidents', 'students', 'academic', 'supervision']],
  ['/property-maintenance', ['property_maintenance', 'inventory', 'supervision']],
  ['/attendance', ['attendance']],
  ['/qr-attendance', ['qr_attendance']],
  ['/leave-requests', ['leave_requests', 'attendance', 'documents', 'employee', 'students', 'dashboard']],
  ['/events', ['events']],
  ['/event-types', ['events']],
  ['/inventory', ['inventory']],
  ['/notifications/fee-reminders', ['student_accounting']],
]

const MODULE_EXEMPT_PATHS = [
  '/employees/me',
  '/admissions/public-options',
  '/admissions/online',
  '/student-accounting/my-fees',
  '/attendance/my-summary',
  '/transport/my-status',
]

export function enforceAdminModuleAccess(req, res, next) {
  const user = req.user
  if (!user || user.role === 'super_admin' || !Array.isArray(user.allowedModules)) {
    return next()
  }
  const path = String(req.path || '')
  if (
    MODULE_EXEMPT_PATHS.some((exempt) => path === exempt || path.startsWith(`${exempt}/`)) ||
    /^\/students\/[^/]+\/details$/.test(path)
  ) {
    return next()
  }
  const match = API_PREFIX_TO_MODULES.find(([prefix]) => path === prefix || path.startsWith(`${prefix}/`))
  if (!match) return next()
  const allowedSet = new Set(user.allowedModules)
  if (match[1].some((mod) => allowedSet.has(mod))) {
    return next()
  }
  return res.status(403).json({
    message: 'Access denied for this module. Ask the Super Admin to enable permission.',
  })
}

export function requireAccess(moduleIds, ...fallbackRoles) {
  const modules = Array.isArray(moduleIds) ? moduleIds : [moduleIds]
  const roles = new Set(fallbackRoles)
  return (req, res, next) => {
    const user = req.user
    if (!user) return res.status(401).json({ message: 'Please sign in.' })
    if (user.role === 'super_admin') return next()
    if (user.role === 'student') {
      if (!roles.has('student')) {
        return res.status(403).json({ message: 'You do not have permission to access this resource.' })
      }
      if (Array.isArray(user.allowedModules) && !modules.some((m) => user.allowedModules.includes(m))) {
        return res.status(403).json({ message: 'Access denied for this module. Ask the Super Admin to enable permission.' })
      }
      return next()
    }
    if (Array.isArray(user.allowedModules)) {
      if (modules.some((m) => user.allowedModules.includes(m))) {
        return next()
      }
      return res.status(403).json({ message: 'Access denied for this module. Ask the Super Admin to enable permission.' })
    }
    if (!roles.has(user.role)) {
      return res.status(403).json({ message: 'You do not have permission to access this resource.' })
    }
    return next()
  }
}

export function requireWriteAccess(moduleIds, ...writeRoles) {
  const modules = Array.isArray(moduleIds) ? moduleIds : [moduleIds]
  const allowed = new Set(writeRoles)
  return (req, res, next) => {
    if (!req.user) return res.status(401).json({ message: 'Please sign in.' })
    if (req.method === 'GET' || req.method === 'HEAD' || req.method === 'OPTIONS') {
      return next()
    }
    if (req.user.role === 'super_admin') return next()
    if (req.user.role === 'student') {
      if (!allowed.has('student')) {
        return res.status(403).json({ message: 'You do not have permission to modify this resource.' })
      }
      if (Array.isArray(req.user.allowedModules) && !modules.some((m) => req.user.allowedModules.includes(m))) {
        return res.status(403).json({ message: 'Access denied for this module. Ask the Super Admin to enable permission.' })
      }
      return next()
    }
    const staffCanWrite = allowed.has(req.user.role) || (allowed.has('teacher') && (req.user.role === 'teacher' || req.user.role === 'arabic_staff'))
    if (!staffCanWrite) {
      return res.status(403).json({ message: 'You do not have permission to modify this resource.' })
    }
    if (Array.isArray(req.user.allowedModules) && !modules.some((m) => req.user.allowedModules.includes(m))) {
      return res.status(403).json({ message: 'Access denied for this module. Ask the Super Admin to enable permission.' })
    }
    return next()
  }
}

export function checkBranchAccess(user, requestedBranch) {
  if (!isBranchScoped(user)) {
    return { allowed: true, branchId: requestedBranch || 'all' }
  }
  const reqBranch = requestedBranch ? String(requestedBranch) : user.branchId
  if (reqBranch !== user.branchId) {
    return { allowed: false, branchId: user.branchId }
  }
  return { allowed: true, branchId: user.branchId }
}
