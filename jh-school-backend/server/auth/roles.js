export const ROLES = {
  SUPER_ADMIN: 'super_admin',
  ADMIN: 'admin',
  TEACHER: 'teacher',
  ARABIC_STAFF: 'arabic_staff',
  STUDENT: 'student',
}

export const ALLOWED_ROLES = new Set(Object.values(ROLES))

export const DEFAULT_BRANCH_ADMIN_MODULES = [
  'student_accounting',
  'office_accounting',
  'reports',
  'documents',
]

export const DEFAULT_TEACHER_MODULES = [
  'dashboard',
  'students',
  'academic',
  'homework',
  'exams',
  'online_exam',
  'daily_activities',
  'incidents',
  'property_maintenance',
  'salary',
  'attendance',
  'qr_attendance',
  'leave_requests',
  'events',
  'staff_duties',
  'frontend',
]

export const DEFAULT_ARABIC_STAFF_MODULES = [
  'arabic',
  'incidents',
  'property_maintenance',
  'salary',
  'staff_duties',
  'leave_requests',
  'frontend',
]

export const DEFAULT_STUDENT_MODULES = [
  'dashboard',
  'academic',
  'homework',
  'exams',
  'online_exam',
  'daily_activities',
  'leave_requests',
  'events',
  'frontend',
]

export const DEFAULT_ROLE_MODULES = {
  [ROLES.ADMIN]: DEFAULT_BRANCH_ADMIN_MODULES,
  [ROLES.TEACHER]: DEFAULT_TEACHER_MODULES,
  [ROLES.ARABIC_STAFF]: DEFAULT_ARABIC_STAFF_MODULES,
  [ROLES.STUDENT]: DEFAULT_STUDENT_MODULES,
}

export const ALL_ASSIGNABLE_MODULES = [
  'dashboard',
  'student_accounting',
  'office_accounting',
  'reports',
  'documents',
  'admission',
  'students',
  'parents',
  'employee',
  'salary',
  'staff_duties',
  'cards',
  'academic',
  'arabic',
  'homework',
  'exams',
  'online_exam',
  'supervision',
  'daily_activities',
  'incidents',
  'property_maintenance',
  'attendance',
  'qr_attendance',
  'leave_requests',
  'events',
  'inventory',
  'frontend',
]

const ASSIGNABLE_MODULE_SET = new Set(ALL_ASSIGNABLE_MODULES)

const LEGACY_MODULE_ALIASES = {
  student: 'students',
  transport: 'supervision',
}

export function normalizeModuleId(id) {
  const clean = String(id || '').trim()
  return LEGACY_MODULE_ALIASES[clean] || clean
}

export function normalizeAllowedModules(raw, role = ROLES.ADMIN) {
  if (role === ROLES.SUPER_ADMIN) return null
  const fallback = DEFAULT_ROLE_MODULES[role] || DEFAULT_BRANCH_ADMIN_MODULES
  if (raw == null) return [...fallback]
  let parsed = raw
  if (typeof raw === 'string') {
    try {
      parsed = JSON.parse(raw)
    } catch {
      return [...fallback]
    }
  }
  if (!Array.isArray(parsed)) return [...fallback]
  return [...new Set(parsed.map(normalizeModuleId).filter((id) => ASSIGNABLE_MODULE_SET.has(id)))]
}

const PORTAL_ROLE_TO_SETTING_ID = {
  [ROLES.SUPER_ADMIN]: 'role-super-admin',
  [ROLES.ADMIN]: 'role-admin',
  [ROLES.TEACHER]: 'role-teacher',
  [ROLES.ARABIC_STAFF]: 'role-arabic-staff',
  [ROLES.STUDENT]: 'role-student',
}

export function resolveRoleDefaultModules(role, rolesCollection = null) {
  if (role === ROLES.SUPER_ADMIN) return null
  const fallback = [...(DEFAULT_ROLE_MODULES[role] || DEFAULT_BRANCH_ADMIN_MODULES)]
  if (!Array.isArray(rolesCollection) || rolesCollection.length === 0) {
    return fallback
  }
  const settingId = PORTAL_ROLE_TO_SETTING_ID[role]
  const matched = rolesCollection.find(
    (item) => item && (item.portalRole === role || (settingId && item.id === settingId)),
  )
  if (!matched) return fallback
  if (Array.isArray(matched.allowedModules)) {
    return normalizeAllowedModules(matched.allowedModules, role)
  }
  return fallback
}

export function resolveEffectiveRole(user) {
  if (!user) return null
  const rawRole = String(user.role || '').trim().toLowerCase()
  const adminEmail = (process.env.ADMIN_EMAIL || '').trim().toLowerCase()
  const email = String(user.email || '').trim().toLowerCase()
  const branchId = String(user.branch_id ?? user.branchId ?? 'all')

  if (rawRole === ROLES.SUPER_ADMIN || rawRole === 'superadmin') {
    return ROLES.SUPER_ADMIN
  }
  // Preserve legacy jhadmin@gmail.com row (created with default role='admin') as Super Admin without mutating it.
  if (adminEmail && email === adminEmail && (!branchId || branchId === 'all')) {
    return ROLES.SUPER_ADMIN
  }
  if (ALLOWED_ROLES.has(rawRole)) {
    return rawRole
  }
  return ROLES.ADMIN
}

export function sanitizeAuthUser(row, rolesCollection = null) {
  if (!row) return null
  const role = resolveEffectiveRole(row)
  const branchId = role === ROLES.SUPER_ADMIN
    ? 'all'
    : String(row.branch_id || '1')

  if (role === ROLES.SUPER_ADMIN) {
    return {
      id: row.id,
      email: row.email,
      role,
      displayName: row.display_name || 'Super Admin',
      branchId,
      employeeId: row.employee_id || null,
      studentId: row.student_id || null,
      allowedModules: null,
      hasCustomPermissions: false,
      customModules: null,
      roleDefaultModules: null,
    }
  }

  const hasCustomPermissions = row.allowed_modules != null
  const customModules = hasCustomPermissions ? normalizeAllowedModules(row.allowed_modules, role) : null
  const roleDefaultModules = resolveRoleDefaultModules(role, rolesCollection)
  const allowedModules = hasCustomPermissions ? customModules : roleDefaultModules

  return {
    id: row.id,
    email: row.email,
    role,
    displayName: row.display_name || row.email,
    branchId,
    employeeId: row.employee_id || null,
    studentId: row.student_id || null,
    allowedModules,
    hasCustomPermissions,
    customModules,
    roleDefaultModules,
  }
}

export function isBranchScoped(user) {
  return Boolean(user && user.role !== ROLES.SUPER_ADMIN && user.branchId && user.branchId !== 'all')
}
