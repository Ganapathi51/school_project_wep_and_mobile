export const ROLE_LABELS = {
  super_admin: 'School Owner (Super Admin)',
  admin: 'Branch Admin',
  teacher: 'Teacher',
  arabic_staff: 'Arabic Staff',
  student: 'Student',
}

export const ROLE_SHORT_CODES = {
  super_admin: 'SA',
  admin: 'BA',
  teacher: 'TR',
  arabic_staff: 'AS',
  student: 'ST',
}

export const ACCOUNTS_ONLY_MODULES = [
  'student_accounting',
  'office_accounting',
  'reports',
]

export const ADMIN_MODULE_OPTIONS = [
  { id: 'student_accounting', label: 'Student Accounting & Fees', group: 'Accounts (Kanakku Valakku)', defaultRoute: '/admin/student-accounting/offline-payments' },
  { id: 'office_accounting', label: 'Office Accounting (Accounts / Deposit / Expense)', group: 'Accounts (Kanakku Valakku)', defaultRoute: '/admin/accounting' },
  { id: 'reports', label: 'Reports & Finance Analytics', group: 'Accounts (Kanakku Valakku)', defaultRoute: '/admin/reports' },
  { id: 'documents', label: 'Document Management (Admin & Branch Admin)', group: 'Administration', defaultRoute: '/admin/documents/school' },
  { id: 'dashboard', label: 'Dashboard Overview', group: 'Core & Operations', defaultRoute: '/admin/dashboard' },
  { id: 'admission', label: 'Admissions', group: 'Core & Operations', defaultRoute: '/admin/admissions' },
  { id: 'students', label: 'Student Details', group: 'Core & Operations', defaultRoute: '/admin/students' },
  { id: 'parents', label: 'Parents Directory', group: 'Core & Operations', defaultRoute: '/admin/parents' },
  { id: 'employee', label: 'Employees & Staff', group: 'Core & Operations', defaultRoute: '/admin/employee' },
  { id: 'salary', label: 'Staff Salary & Payroll', group: 'Accounts (Kanakku Valakku)', defaultRoute: '/admin/employee/salary' },
  { id: 'attendance', label: 'Attendance Registers', group: 'Core & Operations', defaultRoute: '/admin/attendance' },
  { id: 'qr_attendance', label: 'QR Code Attendance', group: 'Core & Operations', defaultRoute: '/admin/qr-attendance/school' },
  { id: 'leave_requests', label: 'Leave Requests & Principal Approval', group: 'Campus & Others', defaultRoute: '/admin/leave-requests' },
  { id: 'academic', label: 'Academic & Classes', group: 'Academics & Exams', defaultRoute: '/admin/academics/control-classes' },
  { id: 'arabic', label: 'Arabic Studies Management', group: 'Academics & Exams', defaultRoute: '/admin/arabic' },
  { id: 'homework', label: 'Homework', group: 'Academics & Exams', defaultRoute: '/admin/homework/daily-board' },
  { id: 'exams', label: 'Exam Master', group: 'Academics & Exams', defaultRoute: '/admin/exams/exam-term' },
  { id: 'online_exam', label: 'Online Exam', group: 'Academics & Exams', defaultRoute: '/admin/online-exam' },
  { id: 'supervision', label: 'Transport / Supervision', group: 'Campus & Others', defaultRoute: '/admin/transport/route-master' },
  { id: 'daily_activities', label: 'Daily Activities', group: 'Campus & Others', defaultRoute: '/admin/daily-activities/activities' },
  { id: 'incidents', label: 'Incident / Behaviour Management', group: 'Campus & Others', defaultRoute: '/admin/incidents' },
  { id: 'property_maintenance', label: 'School Property Maintenance', group: 'Campus & Others', defaultRoute: '/admin/property-maintenance' },
  { id: 'events', label: 'Events & Notices', group: 'Campus & Others', defaultRoute: '/admin/events/events' },
  { id: 'inventory', label: 'Inventory', group: 'Campus & Others', defaultRoute: '/admin/inventory' },
  { id: 'cards', label: 'Card Management & ID Cards', group: 'Campus & Others', defaultRoute: '/admin/cards' },
  { id: 'frontend', label: 'Public Website Links', group: 'Campus & Others', defaultRoute: '/' },
]

export const ALL_BRANCH_ADMIN_MODULES = ADMIN_MODULE_OPTIONS.filter((m) => m.id !== 'dashboard').map((m) => m.id)

const ROLE_MODULES = {
  super_admin: null, // all modules allowed
  admin: new Set(ACCOUNTS_ONLY_MODULES),
  teacher: new Set([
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
  ]),
  arabic_staff: new Set([
    'arabic',
    'incidents',
    'property_maintenance',
    'salary',
    'staff_duties',
    'leave_requests',
    'frontend',
  ]),
  student: new Set([
    'dashboard',
    'academic',
    'homework',
    'exams',
    'online_exam',
    'daily_activities',
    'leave_requests',
    'events',
    'frontend',
  ]),
}

const ROUTE_PREFIX_TO_MODULE = [
  ['/admin/dashboard', 'dashboard'],
  ['/admin/admissions', 'admission'],
  ['/admin/students/deactivate', 'students'],
  ['/admin/students', 'students'],
  ['/admin/parents', 'parents'],
  ['/admin/employee/duties', 'staff_duties'],
  ['/admin/employee/salary', 'salary'],
  ['/admin/employee', 'employee'],
  ['/admin/cards', 'cards'],
  ['/admin/certificates', 'cards'],
  ['/admin/academics', 'academic'],
  ['/admin/arabic', 'arabic'],
  ['/admin/subjects', 'academic'],
  ['/admin/homework', 'homework'],
  ['/admin/exams', 'exams'],
  ['/admin/online-exam', 'online_exam'],
  ['/admin/transport', 'supervision'],
  ['/admin/daily-activities', 'daily_activities'],
  ['/admin/incidents', 'incidents'],
  ['/admin/property-maintenance', 'property_maintenance'],
  ['/admin/attendance/employee', 'attendance'],
  ['/admin/attendance', 'attendance'],
  ['/admin/leave-requests', 'leave_requests'],
  ['/admin/qr-attendance/settings', 'qr_attendance'],
  ['/admin/qr-attendance/reports/employee', 'qr_attendance'],
  ['/admin/qr-attendance', 'qr_attendance'],
  ['/admin/events', 'events'],
  ['/admin/student-accounting', 'student_accounting'],
  ['/admin/fees', 'student_accounting'],
  ['/admin/office-accounting', 'office_accounting'],
  ['/admin/accounting', 'office_accounting'],
  ['/admin/inventory', 'inventory'],
  ['/admin/reports', 'reports'],
  ['/admin/documents', 'documents'],
  ['/admin/branches', 'branches'],
  ['/admin/settings', 'settings'],
]

function extractRoleAndModules(userOrRole) {
  if (!userOrRole) return { role: null, allowedSet: null }
  if (typeof userOrRole === 'string') {
    return { role: userOrRole, allowedSet: null }
  }
  const role = userOrRole.role || null
  const list = Array.isArray(userOrRole.allowedModules) ? userOrRole.allowedModules : null
  return { role, allowedSet: list ? new Set(list) : null }
}

export function canAccessModule(userOrRole, moduleId) {
  const { role, allowedSet } = extractRoleAndModules(userOrRole)
  if (!role) return false
  if (role === 'super_admin') return true
  if (moduleId === 'branches' || moduleId === 'settings') return false
  if (allowedSet) {
    if (moduleId === 'documents') {
      return role === 'admin' && allowedSet.has('documents')
    }
    if (moduleId === 'staff_duties') {
      return allowedSet.has('staff_duties') || (role === 'admin' && allowedSet.has('employee'))
    }
    if (moduleId === 'leave_requests') {
      return allowedSet.has('leave_requests') || (role === 'admin' && (allowedSet.has('attendance') || allowedSet.has('documents') || allowedSet.has('employee')))
    }
    if (moduleId === 'salary') {
      return allowedSet.has('salary') || (role === 'admin' && (allowedSet.has('employee') || allowedSet.has('office_accounting')))
    }
    if (moduleId === 'incidents') {
      return allowedSet.has('incidents') || (role === 'admin' && (allowedSet.has('students') || allowedSet.has('academic')))
    }
    if (moduleId === 'property_maintenance') {
      return allowedSet.has('property_maintenance') || (role === 'admin' && (allowedSet.has('inventory') || allowedSet.has('supervision')))
    }
    return allowedSet.has(moduleId)
  }
  if (moduleId === 'documents') {
    return role === 'admin'
  }
  if (role === 'admin' && moduleId === 'dashboard') return false
  const allowed = ROLE_MODULES[role]
  if (!allowed) return false
  return allowed.has(moduleId)
}

export function canAccessRoute(userOrRole, pathname) {
  const { role } = extractRoleAndModules(userOrRole)
  if (!role) return false
  if (role === 'super_admin') return true
  const path = String(pathname || '').split('?')[0]
  if (path === '/admin' || path === '/admin/') return true

  const match = ROUTE_PREFIX_TO_MODULE.find(
    ([prefix]) => path === prefix || path.startsWith(`${prefix}/`),
  )
  if (!match) return false

  return canAccessModule(userOrRole, match[1])
}

export function getDefaultAdminRoute(userOrRole) {
  const { role } = extractRoleAndModules(userOrRole)
  if (!role || role === 'super_admin') return '/admin/dashboard'
  if (role === 'arabic_staff' && canAccessModule(userOrRole, 'arabic')) return '/admin/arabic'
  if (canAccessModule(userOrRole, 'dashboard')) return '/admin/dashboard'
  if (canAccessModule(userOrRole, 'office_accounting')) return '/admin/accounting'
  if (canAccessModule(userOrRole, 'student_accounting')) return '/admin/student-accounting/offline-payments'
  const firstMod = ADMIN_MODULE_OPTIONS.find((m) => m.id !== 'frontend' && canAccessModule(userOrRole, m.id))
  return firstMod?.defaultRoute || '/admin/arabic'
}
