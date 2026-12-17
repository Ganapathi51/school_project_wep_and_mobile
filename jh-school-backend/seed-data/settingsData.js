import { images } from './school.js'

export const SETTINGS_TABS = [
  { label: 'Global Settings', to: '/admin/settings/global' },
  { label: 'School Settings', to: '/admin/settings/school' },
  { label: 'Role Permission', to: '/admin/settings/role-permission' },
  { label: 'Session Settings', to: '/admin/settings/session' },
  { label: 'Modules', to: '/admin/settings/modules' },
  { label: 'System Student Field', to: '/admin/settings/system-student-field' },
  { label: 'Online Admission Field', to: '/admin/settings/online-admission-field' },
  { label: 'Custom Field', to: '/admin/settings/custom-field' },
]

export const permissionActions = ['view', 'add', 'edit', 'delete', 'print', 'export']

export const permissionModules = [
  { id: 'dashboard', name: 'Dashboard' },
  { id: 'documents', name: 'Document Management' },
  { id: 'admission', name: 'Admissions' },
  { id: 'students', name: 'Student Details' },
  { id: 'parents', name: 'Parents' },
  { id: 'employee', name: 'Employee' },
  { id: 'salary', name: 'Staff Salary & Payroll' },
  { id: 'staff_duties', name: 'Staff Duties' },
  { id: 'cards', name: 'Card Management' },
  { id: 'academic', name: 'Academic' },
  { id: 'arabic', name: 'Arabic Studies' },
  { id: 'homework', name: 'Homework' },
  { id: 'exams', name: 'Exam Master' },
  { id: 'online_exam', name: 'Online Exam' },
  { id: 'supervision', name: 'Transport / Supervision' },
  { id: 'daily_activities', name: 'Daily Activities' },
  { id: 'incidents', name: 'Incident / Behaviour Management' },
  { id: 'property_maintenance', name: 'Property Maintenance' },
  { id: 'attendance', name: 'Attendance' },
  { id: 'qr_attendance', name: 'QR Code Attendance' },
  { id: 'events', name: 'Events' },
  { id: 'student_accounting', name: 'Student Accounting' },
  { id: 'office_accounting', name: 'Office Accounting' },
  { id: 'inventory', name: 'Inventory' },
  { id: 'reports', name: 'Reports' },
  { id: 'frontend', name: 'Public Website' },
  { id: 'settings', name: 'Settings' },
]

export const LEGACY_PERMISSION_KEY_MAP = {
  student: 'students',
  transport: 'supervision',
}

export function normalizeRolePermissionsMatrix(rawPermissions) {
  const normalized = emptyPermissions()
  if (!rawPermissions || typeof rawPermissions !== 'object') return normalized
  for (const [rawKey, actions] of Object.entries(rawPermissions)) {
    const key = LEGACY_PERMISSION_KEY_MAP[rawKey] || rawKey
    if (!normalized[key] || !actions || typeof actions !== 'object') continue
    for (const action of permissionActions) {
      normalized[key][action] = Boolean(actions[action])
    }
  }
  return normalized
}

export function permissionsFromAllowedModules(moduleIds = [], letters = 'vaedpx') {
  const perms = emptyPermissions()
  const flags = { v: 'view', a: 'add', e: 'edit', d: 'delete', p: 'print', x: 'export' }
  moduleIds.forEach((rawId) => {
    const id = LEGACY_PERMISSION_KEY_MAP[rawId] || rawId
    if (!perms[id]) return
    letters.split('').forEach((letter) => {
      if (flags[letter]) perms[id][flags[letter]] = true
    })
  })
  return perms
}

export function extractAllowedModulesFromMatrix(matrix) {
  if (!matrix || typeof matrix !== 'object') return []
  return permissionModules
    .filter((mod) => mod.id !== 'settings')
    .filter((mod) => {
      const cell = matrix[mod.id]
      return cell && permissionActions.some((action) => Boolean(cell[action]))
    })
    .map((mod) => mod.id)
}

export function emptyPermissions() {
  return permissionModules.reduce((acc, mod) => {
    acc[mod.id] = permissionActions.reduce((p, action) => {
      p[action] = false
      return p
    }, {})
    return acc
  }, {})
}

function grant(letters, modules = permissionModules.map((m) => m.id)) {
  const perms = emptyPermissions()
  const flags = { v: 'view', a: 'add', e: 'edit', d: 'delete', p: 'print', x: 'export' }
  modules.forEach((id) => {
    if (!perms[id]) return
    letters.split('').forEach((letter) => {
      if (flags[letter]) perms[id][flags[letter]] = true
    })
  })
  return perms
}

function mergePermissions(base, overrides) {
  const perms = { ...base }
  Object.entries(overrides).forEach(([moduleId, letters]) => {
    if (!perms[moduleId]) return
    perms[moduleId] = { ...perms[moduleId] }
    const flags = { v: 'view', a: 'add', e: 'edit', d: 'delete', p: 'print', x: 'export' }
    permissionActions.forEach((action) => {
      perms[moduleId][action] = false
    })
    letters.split('').forEach((letter) => {
      if (flags[letter]) perms[moduleId][flags[letter]] = true
    })
  })
  return perms
}

export const allPermissionIds = permissionModules.map((m) => m.id)

export const defaultRoles = [
  {
    id: 'role-super-admin',
    name: 'Super Admin',
    portalRole: 'super_admin',
    description: 'Full access to every module and configuration across the ERP.',
    users: 1,
    allowedModules: null,
    permissions: grant('vaedpx'),
  },
  {
    id: 'role-admin',
    name: 'Admin',
    portalRole: 'admin',
    description: 'Branch Admin access. Defaults to Student Accounting, Office Accounting, Reports, and Documents.',
    users: 0,
    allowedModules: ['student_accounting', 'office_accounting', 'reports', 'documents'],
    permissions: permissionsFromAllowedModules(['student_accounting', 'office_accounting', 'reports', 'documents'], 'vaedpx'),
  },
  {
    id: 'role-principal',
    name: 'Principal',
    description: 'Academic and administrative oversight with approval access.',
    users: 1,
    permissions: mergePermissions(grant('vae'), {
      dashboard: 'v',
      reports: 'vpx',
      settings: 'v',
      office_accounting: 'vpx',
      student_accounting: 'vp',
    }),
  },
  {
    id: 'role-teacher',
    name: 'Teacher',
    portalRole: 'teacher',
    description: 'Classroom, attendance, homework, exams and academic records.',
    users: 0,
    allowedModules: [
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
      'events',
      'staff_duties',
      'frontend',
    ],
    permissions: permissionsFromAllowedModules([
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
      'events',
      'staff_duties',
      'frontend',
    ], 'vae'),
  },
  {
    id: 'role-arabic-staff',
    name: 'Arabic Staff',
    portalRole: 'arabic_staff',
    description: 'Arabic Studies classes, student allocations and assigned section management.',
    users: 0,
    allowedModules: [
      'arabic',
      'incidents',
      'property_maintenance',
      'salary',
      'staff_duties',
      'frontend',
    ],
    permissions: permissionsFromAllowedModules([
      'arabic',
      'incidents',
      'property_maintenance',
      'salary',
      'staff_duties',
      'frontend',
    ], 'vae'),
  },
  {
    id: 'role-student',
    name: 'Student',
    portalRole: 'student',
    description: 'Student portal access to academics, homework, exams, activities and events.',
    users: 0,
    allowedModules: [
      'dashboard',
      'academic',
      'homework',
      'exams',
      'online_exam',
      'daily_activities',
      'events',
      'frontend',
    ],
    permissions: permissionsFromAllowedModules([
      'dashboard',
      'academic',
      'homework',
      'exams',
      'online_exam',
      'daily_activities',
      'events',
      'frontend',
    ], 'v'),
  },
  {
    id: 'role-accountant',
    name: 'Accountant',
    description: 'Fees, invoices, deposits and expense voucher management.',
    users: 4,
    permissions: mergePermissions(grant('v'), {
      dashboard: 'v',
      students: 'v',
      employee: 'v',
      student_accounting: 'vaedpx',
      office_accounting: 'vaedpx',
      reports: 'vpx',
      settings: '',
      supervision: '',
      attendance: '',
      qr_attendance: '',
      academic: '',
    }),
  },
  {
    id: 'role-receptionist',
    name: 'Receptionist',
    description: 'Front-desk enquiries, admissions and visitor coordination.',
    users: 3,
    permissions: mergePermissions(grant('v'), {
      dashboard: 'v',
      students: 'vae',
      attendance: 'v',
      events: 'v',
      reports: '',
      employee: '',
      academic: 'v',
      qr_attendance: '',
      student_accounting: 'v',
      office_accounting: '',
      supervision: 'v',
      settings: '',
    }),
  },
  {
    id: 'role-librarian',
    name: 'Librarian',
    description: 'Library catalogue and student reading records.',
    users: 2,
    permissions: mergePermissions(grant('v'), {
      dashboard: 'v',
      students: 'v',
      reports: 'v',
      employee: '',
      academic: '',
      attendance: '',
      qr_attendance: '',
      events: '',
      student_accounting: '',
      office_accounting: '',
      supervision: '',
      settings: '',
    }),
  },
  {
    id: 'role-transport-manager',
    name: 'Transport Manager',
    description: 'Routes, vehicles, stoppages and transport allocations.',
    users: 3,
    permissions: mergePermissions(grant('v'), {
      dashboard: 'v',
      supervision: 'vaedpx',
      students: 'v',
      attendance: 'v',
      qr_attendance: 'v',
      reports: 'vpx',
      employee: '',
      academic: '',
      events: '',
      student_accounting: '',
      office_accounting: '',
      settings: '',
    }),
  },
  {
    id: 'role-employee',
    name: 'Employee',
    description: 'Basic self-service access to dashboard and own attendance.',
    users: 18,
    permissions: mergePermissions(grant('v'), {
      attendance: 'v',
      students: '',
      employee: '',
      academic: '',
      qr_attendance: '',
      events: '',
      student_accounting: '',
      office_accounting: '',
      reports: '',
      supervision: '',
      settings: '',
    }),
  },
]

export const defaultSessions = [
  {
    id: 'ses-2025-2026',
    name: '2025–2026',
    code: '2025-26',
    startDate: '2025-06-01',
    endDate: '2026-04-30',
    description: 'Current running academic session for all classes.',
    status: 'Active',
    isCurrent: true,
  },
  {
    id: 'ses-2026-2027',
    name: '2026–2027',
    code: '2026-27',
    startDate: '2026-06-01',
    endDate: '2027-04-30',
    description: 'Upcoming session planned for the next admission cycle.',
    status: 'Inactive',
    isCurrent: false,
  },
  {
    id: 'ses-2027-2028',
    name: '2027–2028',
    code: '2027-28',
    startDate: '2027-06-01',
    endDate: '2028-04-30',
    description: 'Provisional long-term academic session.',
    status: 'Inactive',
    isCurrent: false,
  },
]

export const moduleCatalog = [
  { id: 'student', name: 'Student Management', icon: 'GraduationCap', category: 'Academic', description: 'Student directory, profiles, admissions and class allocation.', enabled: true },
  { id: 'employee', name: 'Employee Management', icon: 'Users', category: 'Administration', description: 'Staff records, departments, designations and ID cards.', enabled: true },
  { id: 'academic', name: 'Academic Management', icon: 'BookOpen', category: 'Academic', description: 'Classes, sections, subjects, schedules and class teachers.', enabled: true },
  { id: 'attendance', name: 'Attendance', icon: 'CalendarCheck', category: 'Academic', description: 'Student, employee, exam and van/bus attendance tracking.', enabled: true },
  { id: 'qr_attendance', name: 'QR Code Attendance', icon: 'QrCode', category: 'Academic', description: 'Scan-based attendance for school and transport routes.', enabled: true },
  { id: 'events', name: 'Events', icon: 'Calendar', category: 'Communication', description: 'Event types, calendars and school event publishing.', enabled: true },
  { id: 'student_accounting', name: 'Student Accounting', icon: 'Receipt', category: 'Finance', description: 'Fees types, groups, invoices, reminders and payments.', enabled: true },
  { id: 'office_accounting', name: 'Office Accounting', icon: 'BadgeDollarSign', category: 'Finance', description: 'Accounts, voucher heads, deposits and expense tracking.', enabled: true },
  { id: 'transport', name: 'Transport', icon: 'Bus', category: 'Operations', description: 'Routes, vehicles, stoppages and transport allocations.', enabled: true },
  { id: 'reports', name: 'Reports', icon: 'BarChart3', category: 'Analytics', description: 'Cross-module reports, exports and printable summaries.', enabled: true },
  { id: 'staff_duties', name: 'Staff Duties', icon: 'CheckSquare', category: 'Administration', description: 'Manual assignment and tracking of staff duties and campus tasks.', enabled: true },
  { id: 'library', name: 'Library', icon: 'Library', category: 'Academic', description: 'Book catalogue, issue/return logs and library membership.', enabled: false },
  { id: 'hostel', name: 'Hostel', icon: 'Home', category: 'Operations', description: 'Hostel blocks, room allocation and resident records.', enabled: false },
  { id: 'communication', name: 'Communication', icon: 'MessageSquare', category: 'Communication', description: 'SMS, email and notice board communication tools.', enabled: false },
  { id: 'online_admission', name: 'Online Admission', icon: 'FileEdit', category: 'Administration', description: 'Public admission form, enquiry capture and applications.', enabled: true },
]

const field = (id, name, type, required, visible, editable, order) => ({
  id,
  name,
  type,
  required,
  visible,
  editable,
  order,
})

export const systemFieldSeed = [
  field('sf-admission-no', 'Admission Number', 'Text', true, true, false, 1),
  field('sf-student-name', 'Student Name', 'Text', true, true, true, 2),
  field('sf-gender', 'Gender', 'Dropdown', true, true, true, 3),
  field('sf-dob', 'Date of Birth', 'Date', true, true, true, 4),
  field('sf-blood-group', 'Blood Group', 'Dropdown', false, true, true, 5),
  field('sf-religion', 'Religion', 'Dropdown', false, true, true, 6),
  field('sf-caste', 'Caste', 'Text', false, true, true, 7),
  field('sf-nationality', 'Nationality', 'Text', false, true, true, 8),
  field('sf-mother-tongue', 'Mother Tongue', 'Text', false, true, true, 9),
  field('sf-photo', 'Student Photo', 'File Upload', false, true, true, 10),
  field('sf-father-name', 'Father Name', 'Text', true, true, true, 11),
  field('sf-mother-name', 'Mother Name', 'Text', true, true, true, 12),
  field('sf-parent-mobile', 'Parent Mobile Number', 'Phone', true, true, true, 13),
  field('sf-email', 'Email', 'Email', false, true, true, 14),
  field('sf-address', 'Address', 'Textarea', false, true, true, 15),
  field('sf-previous-school', 'Previous School', 'Text', false, true, true, 16),
  field('sf-admission-date', 'Admission Date', 'Date', true, true, false, 17),
]

const afield = (id, category, name, type, required, visible, order) => ({
  id,
  category,
  name,
  type,
  required,
  visible,
  order,
  label: name,
})

export const admissionFieldSeed = [
  afield('af-student-name', 'Student Information', 'Student Name', 'Text', true, true, 1),
  afield('af-dob', 'Student Information', 'Date of Birth', 'Date', true, true, 2),
  afield('af-gender', 'Student Information', 'Gender', 'Dropdown', true, true, 3),
  afield('af-blood-group', 'Student Information', 'Blood Group', 'Dropdown', false, true, 4),
  afield('af-religion', 'Student Information', 'Religion', 'Dropdown', false, true, 5),
  afield('af-nationality', 'Student Information', 'Nationality', 'Text', false, true, 6),
  afield('af-photo', 'Student Information', 'Student Photo', 'File Upload', false, true, 7),
  afield('af-applying-class', 'Academic Information', 'Applying Class', 'Dropdown', true, true, 1),
  afield('af-academic-year', 'Academic Information', 'Academic Year', 'Dropdown', true, true, 2),
  afield('af-previous-school', 'Academic Information', 'Previous School', 'Text', false, true, 3),
  afield('af-previous-class', 'Academic Information', 'Previous Class', 'Text', false, true, 4),
  afield('af-tc', 'Academic Information', 'Previous School Transfer Certificate', 'File Upload', false, true, 5),
  afield('af-father-name', 'Parent Information', 'Father Name', 'Text', true, true, 1),
  afield('af-mother-name', 'Parent Information', 'Mother Name', 'Text', true, true, 2),
  afield('af-guardian-name', 'Parent Information', 'Guardian Name', 'Text', false, true, 3),
  afield('af-parent-mobile', 'Parent Information', 'Parent Mobile Number', 'Phone', true, true, 4),
  afield('af-alt-mobile', 'Parent Information', 'Alternate Mobile Number', 'Phone', false, true, 5),
  afield('af-parent-email', 'Parent Information', 'Parent Email', 'Email', false, true, 6),
  afield('af-current-address', 'Address Information', 'Current Address', 'Textarea', true, true, 1),
  afield('af-permanent-address', 'Address Information', 'Permanent Address', 'Textarea', false, true, 2),
  afield('af-city', 'Address Information', 'City', 'Text', true, true, 3),
  afield('af-state', 'Address Information', 'State', 'Text', true, true, 4),
  afield('af-pin', 'Address Information', 'PIN Code', 'Text', true, true, 5),
]

export const admissionCategories = [
  'Student Information',
  'Academic Information',
  'Parent Information',
  'Address Information',
]

export const customFieldTypes = [
  'Text',
  'Textarea',
  'Number',
  'Date',
  'Dropdown',
  'Checkbox',
  'Radio Button',
  'File Upload',
]

export const customFieldCategories = ['Student', 'Parent / Guardian', 'Academic', 'Other']

export const customFieldSeed = [
  {
    id: 'cf-7001',
    fieldName: 'aadhaar_number',
    fieldLabel: 'Aadhaar Number',
    fieldType: 'Number',
    category: 'Student',
    placeholder: '12-digit Aadhaar number',
    helpText: 'Government issued unique identity number.',
    defaultValue: '',
    options: [],
    required: true,
    visible: true,
    order: 1,
    status: 'Active',
    description: 'Used for government scholarship and record verification.',
  },
  {
    id: 'cf-7002',
    fieldName: 'annual_family_income',
    fieldLabel: 'Annual Family Income',
    fieldType: 'Number',
    category: 'Parent / Guardian',
    placeholder: 'e.g. 250000',
    helpText: 'Annual household income in INR.',
    defaultValue: '',
    options: [],
    required: false,
    visible: true,
    order: 2,
    status: 'Active',
    description: 'Supports concession and scholarship eligibility checks.',
  },
  {
    id: 'cf-7003',
    fieldName: 'transport_route',
    fieldLabel: 'Preferred Transport Route',
    fieldType: 'Dropdown',
    category: 'Other',
    placeholder: 'Select a route',
    helpText: 'Choose the nearest available transport route.',
    defaultValue: 'Route 1 - Lalpet Town Loop',
    options: ['Route 1 - Lalpet Town Loop', 'Route 2 - Kattumannarkoil Main', 'Route 3 - V. Kulakkudi Local'],
    required: false,
    visible: true,
    order: 3,
    status: 'Active',
    description: 'Helps allocate transport during admission.',
  },
  {
    id: 'cf-7004',
    fieldName: 'hostel_required',
    fieldLabel: 'Hostel Facility Required',
    fieldType: 'Checkbox',
    category: 'Other',
    placeholder: '',
    helpText: 'Tick if the student needs hostel accommodation.',
    defaultValue: 'No',
    options: [],
    required: false,
    visible: false,
    order: 4,
    status: 'Inactive',
    description: 'Hostel module is currently disabled.',
  },
]

export const defaultGlobalSettings = {
  applicationName: 'JH School Management ERP',
  applicationTitle: 'JH School – School Management ERP',
  logo: images.logo,
  favicon: images.favicon,
  applicationUrl: 'https://erp.thejhschool.com',
  defaultLanguage: 'English',
  defaultTimeZone: 'Asia/Kolkata (GMT +05:30)',
  dateFormat: 'DD-MM-YYYY',
  timeFormat: '12 Hour (hh:mm A)',
  theme: 'Light',
  primaryColor: '#1765B5',
  secondaryColor: '#C9A227',
  sidebarTheme: 'JH Blue',
  dashboardLayout: 'Boxed',
  darkMode: false,
  currencyType: 'INR – Indian Rupee',
  currencySymbol: '₹',
  currencyPosition: 'Before',
  numberFormat: '1,234.56 (Standard)',
  language: 'English',
  defaultHomeworkSoundPreset: 'warm_chime',
  customNotificationSoundName: '',
  customNotificationSoundData: '',
  notifications: true,
  maintenanceMode: false,
  applicationLogs: true,
  paginationLimit: '10',
  supportEmail: 'support@thejhschool.com',
  supportPhone: '+91 87602 30336',
  website: 'https://www.thejhschool.com',
}

export const defaultSchoolSettings = {
  schoolName: 'J.H. Nursery & Primary School',
  schoolCode: 'JHS-001',
  schoolEmail: 'jhnpschool@gmail.com',
  schoolPhone: '+91 87602 30336',
  alternatePhone: '+91 44 2345 6789',
  website: 'https://www.thejhschool.com',
  address: '1/887, Jakkir Hussain Nagar, V. Kulakkudi, Kattumannarkoil Tk.',
  city: 'Lalpet',
  state: 'Tamil Nadu',
  country: 'India',
  pinCode: '608303',
  schoolType: 'Co-Educational',
  board: 'State Board (Govt. of Tamil Nadu)',
  medium: 'English',
  establishedYear: '2005',
  currentSession: 'ses-2025-2026',
  workingDays: 'Monday – Saturday',
  logo: images.logo,
  headerLogo: images.loginLogo,
  principalSignature: '',
  schoolStamp: '',
  schoolBanner: images.hero,
  principalName: 'Dr. S. Mohamed Riyaz',
  contactPerson: 'A. Shahul Hameed',
  contactEmail: 'principal@thejhschool.com',
  contactNumber: '+91 94441 01001',
  description:
    'J.H. Nursery & Primary School is a co-educational institution dedicated to nurturing young minds with strong academics, values and extracurricular opportunities.',
  motto: 'Knowledge, Character, Service',
  registrationNumber: 'Reg. 15/2005 (Govt. of Tamil Nadu)',
}

export const languageOptions = ['English', 'Tamil', 'Hindi', 'Urdu', 'Arabic']
export const timeZoneOptions = [
  'Asia/Kolkata (GMT +05:30)',
  'Asia/Dubai (GMT +04:00)',
  'Asia/Singapore (GMT +08:00)',
  'UTC (GMT +00:00)',
]
export const dateFormatOptions = ['DD-MM-YYYY', 'MM-DD-YYYY', 'YYYY-MM-DD', 'DD MMM YYYY']
export const timeFormatOptions = ['12 Hour (hh:mm A)', '24 Hour (HH:mm)']
export const themeOptions = ['Light', 'Dark', 'System Default']
export const sidebarThemeOptions = ['JH Blue', 'Midnight Blue', 'Slate Graphite', 'Classic Light']
export const dashboardLayoutOptions = ['Boxed', 'Full Width', 'Compact']
export const currencyOptions = ['INR – Indian Rupee', 'USD – US Dollar', 'AED – UAE Dirham', 'GBP – Pound Sterling']
export const numberFormatOptions = ['1,234.56 (Standard)', '1.234,56 (European)', '1 234.56 (Space)']
export const schoolTypeOptions = ['Co-Educational', 'Boys Only', 'Girls Only']
export const boardOptions = ['State Board (Govt. of Tamil Nadu)', 'CBSE', 'ICSE', 'Matriculation', 'Other']
export const mediumOptions = ['English', 'Tamil', 'Hindi', 'Urdu', 'Arabic']
export const workingDaysOptions = ['Monday – Friday', 'Monday – Saturday', 'Monday – Sunday']
