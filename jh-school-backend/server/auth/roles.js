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

export const ALL_ASSIGNABLE_MODULES = [
  'student_accounting',
  'office_accounting',
  'reports',
  'documents',
  'admission',
  'students',
  'parents',
  'employee',
  'salary',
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
  'events',
  'inventory',
  'frontend',
]

const ASSIGNABLE_MODULE_SET = new Set(ALL_ASSIGNABLE_MODULES)

export function normalizeAllowedModules(raw, role = ROLES.ADMIN) {
  if (role === ROLES.SUPER_ADMIN) return null
  if (raw == null) return [...DEFAULT_BRANCH_ADMIN_MODULES]
  let parsed = raw
  if (typeof raw === 'string') {
    try {
      parsed = JSON.parse(raw)
    } catch {
      return [...DEFAULT_BRANCH_ADMIN_MODULES]
    }
  }
  if (!Array.isArray(parsed)) return [...DEFAULT_BRANCH_ADMIN_MODULES]
  return [...new Set(parsed.map((item) => String(item || '').trim()).filter((id) => ASSIGNABLE_MODULE_SET.has(id)))]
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

export function sanitizeAuthUser(row) {
  if (!row) return null
  const role = resolveEffectiveRole(row)
  const branchId = role === ROLES.SUPER_ADMIN
    ? 'all'
    : String(row.branch_id || '1')

  return {
    id: row.id,
    email: row.email,
    role,
    displayName: row.display_name || (role === ROLES.SUPER_ADMIN ? 'Super Admin' : row.email),
    branchId,
    employeeId: row.employee_id || null,
    studentId: row.student_id || null,
    allowedModules: role === ROLES.SUPER_ADMIN
      ? null
      : (role === ROLES.ADMIN
          ? normalizeAllowedModules(row.allowed_modules, role)
          : (role === ROLES.ARABIC_STAFF ? ['arabic'] : null)),
  }
}

export function isBranchScoped(user) {
  return Boolean(user && user.role !== ROLES.SUPER_ADMIN && user.branchId && user.branchId !== 'all')
}
