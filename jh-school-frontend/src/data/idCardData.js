import { adminBranches } from './adminData.js'
import { school } from './school.js'
import { studentDirectory, directorySections } from './studentDirectoryData.js'

export const idCardUsers = ['Student', 'Employee']

export const idCardBranches = adminBranches.filter((branch) => branch.id !== 'all')

export const cardPresets = [
  { label: 'Vertical CR80 (55 × 88 mm)', widthMm: 55, heightMm: 88 },
  { label: 'Horizontal CR80 (88 × 55 mm)', widthMm: 88, heightMm: 55 },
]

const textField = (id, key, label, x, y, w, h, options = {}) => ({
  id,
  key,
  label,
  type: 'text',
  x,
  y,
  w,
  h,
  fontSize: 2.6,
  color: '#0F3A78',
  bold: false,
  align: 'left',
  showLabel: false,
  hideIfEmpty: true,
  visible: true,
  ...options,
})

const visualField = (id, key, label, type, x, y, w, h, options = {}) => ({
  id,
  key,
  label,
  type,
  x,
  y,
  w,
  h,
  color: '#0F3A78',
  visible: true,
  ...options,
})

export const studentFieldCatalog = [
  { key: 'studentName', label: 'Student Name', fontSize: 3.2, bold: true, w: 40, h: 5 },
  { key: 'admissionNo', label: 'Admission / Register No', w: 40, h: 4 },
  { key: 'rollNo', label: 'Roll Number', w: 22, h: 4 },
  { key: 'studentClass', label: 'Class', w: 22, h: 4 },
  { key: 'section', label: 'Section', w: 22, h: 4 },
  { key: 'dob', label: 'Date of Birth', w: 30, h: 4 },
  { key: 'bloodGroup', label: 'Blood Group', w: 20, h: 4 },
  { key: 'parentName', label: 'Parent Name', w: 40, h: 4 },
  { key: 'mobile', label: 'Mobile Number', w: 36, h: 4 },
  { key: 'studentPhoto', label: 'Student Photo', type: 'photo', w: 17, h: 20 },
  { key: 'branch', label: 'Branch', w: 36, h: 4 },
]

export const employeeFieldCatalog = [
  { key: 'employeeName', label: 'Employee Name', fontSize: 3.2, bold: true, w: 40, h: 5 },
  { key: 'employeeId', label: 'Employee ID', w: 30, h: 4 },
  { key: 'designation', label: 'Designation', w: 36, h: 4 },
  { key: 'department', label: 'Department', w: 36, h: 4 },
  { key: 'role', label: 'Role', w: 24, h: 4 },
  { key: 'joiningDate', label: 'Joining Date', w: 30, h: 4 },
  { key: 'mobile', label: 'Mobile Number', w: 36, h: 4 },
  { key: 'bloodGroup', label: 'Blood Group', w: 20, h: 4 },
  { key: 'employeePhoto', label: 'Employee Photo', type: 'photo', w: 17, h: 20 },
  { key: 'branch', label: 'Branch', w: 36, h: 4 },
]

export const staticFieldCatalog = [
  { key: 'logo', label: 'School Logo', type: 'logo', w: 10, h: 10 },
  { key: 'qr', label: 'QR Code (Decorative)', type: 'qr', w: 8, h: 8 },
  { key: 'band', label: 'Decorative Band', type: 'band', w: 55, h: 10, color: '#0F3A78' },
  { key: 'line', label: 'Divider Line', type: 'line', w: 40, h: 0.5, color: '#C9A34A' },
  { key: 'schoolName', label: 'School Name', fontSize: 2.6, bold: true, w: 40, h: 5 },
  { key: 'schoolShort', label: 'School Short Name', fontSize: 2.2, bold: true, color: '#FFFFFF', w: 38, h: 5 },
  { key: 'tagline', label: 'School Tagline', fontSize: 1.5, w: 40, h: 3 },
  { key: 'cardTitle', label: 'Card Title', fontSize: 2.1, bold: true, align: 'center', w: 45, h: 4 },
  { key: 'address', label: 'School Address', fontSize: 1.5, w: 45, h: 10 },
  { key: 'phone', label: 'School Phone', fontSize: 2.2, w: 40, h: 4 },
  { key: 'email', label: 'School Email', fontSize: 2.2, w: 40, h: 4 },
  { key: 'terms', label: 'Terms & Conditions', fontSize: 1.5, w: 45, h: 16 },
  { key: 'signature', label: 'Authorised Signatory', fontSize: 2.2, w: 24, h: 4 },
]

export const getFieldCatalog = (applicableUser) =>
  applicableUser === 'Employee' ? employeeFieldCatalog : studentFieldCatalog

export const getStaticCardValue = (key, applicableUser) => {
  const values = {
    schoolName: school.fullName,
    schoolShort: 'JH SCHOOL • LALPET',
    tagline: school.identity,
    cardTitle: applicableUser === 'Employee' ? 'EMPLOYEE IDENTITY CARD' : 'STUDENT IDENTITY CARD',
    address: school.addressFooter,
    phone: school.phoneDisplay,
    email: school.contactEmail || school.email,
    terms:
      'This card is the property of J.H. Nursery & Primary School. It is non-transferable and must be carried inside the campus. If found, please return to the school office.',
    signature: 'Principal',
  }
  return values[key] || ''
}

export const resolveCardValue = (field, data, applicableUser) => {
  if (field.type !== 'text') return ''
  if (data && data[field.key] !== undefined && data[field.key] !== null) {
    return String(data[field.key])
  }
  return getStaticCardValue(field.key, applicableUser)
}

const BRANCH = (id) => adminBranches.find((branch) => branch.id === id)

const studentSeedFields = (width, height) => ({
  front: [
    textField('front-band', 'band', 'Band', 0, 0, width, 14, { type: 'band', color: '#0F3A78' }),
    visualField('front-logo', 'logo', 'Logo', 'logo', 3, 2, 10, 10),
    textField('front-school', 'schoolName', 'School Name', 14.5, 2.6, width - 18, 6, {
      fontSize: 2.7,
      bold: true,
      color: '#FFFFFF',
    }),
    textField('front-tagline', 'tagline', 'Tagline', 14.5, 8.8, width - 18, 3.4, {
      fontSize: 1.4,
      color: '#EBD9A4',
    }),
    visualField('front-rule', 'line', 'Divider', 'line', 0, 14, width, 0.7, { color: '#C9A34A' }),
    textField('front-title', 'cardTitle', 'Card Title', 0, 16.5, width, 4, {
      color: '#A9842F',
    }),
    visualField('front-photo', 'studentPhoto', 'Photo', 'photo', 19, 22.5, 17, 20),
    textField('front-name', 'studentName', 'Student Name', 2.5, 44.5, width - 5, 5, {
      align: 'center',
    }),
    visualField('front-name-line', 'line', 'Divider', 'line', 11, 50, width - 22, 0.4, {
      color: '#C9A34A',
    }),
    textField('front-adm', 'admissionNo', 'Admission No', 3, 51.5, width - 6, 4, {
      align: 'center',
      showLabel: true,
      fontSize: 2.1,
    }),
    textField('front-roll', 'rollNo', 'Roll', 3.5, 56.5, 22, 4, { showLabel: true }),
    textField('front-blood', 'bloodGroup', 'Blood', 29.5, 56.5, 22, 4, {
      showLabel: true,
      color: '#B91C1C',
    }),
    textField('front-class', 'studentClass', 'Class', 3.5, 61.5, 22, 4, { showLabel: true }),
    textField('front-section', 'section', 'Section', 29.5, 61.5, 22, 4, { showLabel: true }),
    textField('front-dob', 'dob', 'DOB', 3.5, 66.5, width - 7, 4, { showLabel: true }),
    textField('front-parent', 'parentName', 'Parent', 3.5, 71.5, width - 7, 4, {
      showLabel: true,
    }),
    textField('front-mobile', 'mobile', 'Mobile', 3.5, 76.5, width - 7, 4, { showLabel: true }),
    visualField('front-foot-band', 'band', 'Band', 'band', 0, height - 6, width, 6, {
      color: '#0F3A78',
    }),
    visualField('front-foot-qr', 'qr', 'QR', 'qr', width - 9, height - 8, 7, 7),
    textField('front-foot-name', 'schoolShort', 'School', 3, height - 5.4, width - 14, 4, {
      fontSize: 1.9,
    }),
  ],
  back: [
    textField('back-band', 'band', 'Band', 0, 0, width, 14, { type: 'band', color: '#0F3A78' }),
    visualField('back-logo', 'logo', 'Logo', 'logo', 3, 2, 10, 10),
    textField('back-school', 'schoolName', 'School Name', 14.5, 2.6, width - 18, 6, {
      fontSize: 2.7,
      bold: true,
      color: '#FFFFFF',
    }),
    textField('back-tagline', 'tagline', 'Tagline', 14.5, 8.8, width - 18, 3.4, {
      fontSize: 1.4,
      color: '#EBD9A4',
    }),
    visualField('back-rule', 'line', 'Divider', 'line', 0, 14, width, 0.7, { color: '#C9A34A' }),
    textField('back-title', 'cardTitle', 'Card Title', 0, 16.5, width, 4, { color: '#A9842F' }),
    textField('back-name', 'studentName', 'Name', 3.5, 22, width - 7, 5, { bold: true }),
    textField('back-adm', 'admissionNo', 'Admission No', 3.5, 28, width - 7, 4, {
      showLabel: true,
    }),
    textField('back-dob', 'dob', 'DOB', 3.5, 33, width - 7, 4, { showLabel: true }),
    textField('back-blood', 'bloodGroup', 'Blood', 3.5, 38, 22, 4, { showLabel: true }),
    textField('back-mobile', 'mobile', 'Mobile', 3.5, 43, width - 7, 4, { showLabel: true }),
    visualField('back-line1', 'line', 'Divider', 'line', 3.5, 48, width - 7, 0.4, {
      color: '#C9A34A',
    }),
    textField('back-address', 'address', 'Address', 3.5, 49.5, width - 7, 12, {
      hideIfEmpty: false,
    }),
    textField('back-phone', 'phone', 'Phone', 3.5, 62, width - 7, 4, { showLabel: true }),
    textField('back-email', 'email', 'Email', 3.5, 66.5, width - 7, 4, { showLabel: true }),
    textField('back-terms', 'terms', 'Terms', 3.5, 72, width - 7, 7, { fontSize: 1.4 }),
    textField('back-sign', 'signature', 'Signatory', 3.5, height - 7, 26, 4, {
      showLabel: true,
    }),
    visualField('back-qr', 'qr', 'QR', 'qr', width - 11, height - 12, 8, 8),
  ],
})

const employeeSeedFields = (width, height) => ({
  front: [
    textField('front-band', 'band', 'Band', 0, 0, width, 15, { type: 'band', color: '#0F3A78' }),
    visualField('front-logo', 'logo', 'Logo', 'logo', 3, 2.5, 10, 10),
    textField('front-school', 'schoolName', 'School Name', 14.5, 3, width - 18, 6, {
      fontSize: 2.7,
      bold: true,
      color: '#FFFFFF',
    }),
    textField('front-tagline', 'tagline', 'Tagline', 14.5, 9, width - 18, 3.4, {
      fontSize: 1.4,
      color: '#EBD9A4',
    }),
    visualField('front-rule', 'line', 'Divider', 'line', 0, 15, width, 0.7, { color: '#C9A34A' }),
    textField('front-title', 'cardTitle', 'Card Title', 0, 17.5, width, 4, { color: '#A9842F' }),
    visualField('front-photo', 'employeePhoto', 'Photo', 'photo', 18, 23.5, 19, 22),
    textField('front-name', 'employeeName', 'Employee Name', 2.5, 47, width - 5, 5, {
      align: 'center',
    }),
    textField('front-designation', 'designation', 'Designation', 2.5, 52.5, width - 5, 4, {
      align: 'center',
      showLabel: true,
      color: '#A9842F',
    }),
    visualField('front-line', 'line', 'Divider', 'line', 11, 57.5, width - 22, 0.4, {
      color: '#C9A34A',
    }),
    textField('front-id', 'employeeId', 'Employee ID', 3.5, 59, 23, 4, { showLabel: true }),
    textField('front-role', 'role', 'Role', 29.5, 59, 22, 4, { showLabel: true }),
    textField('front-dept', 'department', 'Department', 3.5, 64, width - 7, 4, {
      showLabel: true,
    }),
    textField('front-dojoin', 'joiningDate', 'Joining', 3.5, 69, width - 7, 4, {
      showLabel: true,
    }),
    textField('front-blood', 'bloodGroup', 'Blood', 3.5, 74, 22, 4, {
      showLabel: true,
      color: '#B91C1C',
    }),
    textField('front-mobile', 'mobile', 'Mobile', 3.5, 79, width - 7, 4, { showLabel: true }),
    visualField('front-foot-band', 'band', 'Band', 'band', 0, height - 4, width, 4, {
      color: '#C9A34A',
    }),
  ],
  back: [
    textField('back-band', 'band', 'Band', 0, 0, width, 14, { type: 'band', color: '#0F3A78' }),
    visualField('back-logo', 'logo', 'Logo', 'logo', 3, 2, 10, 10),
    textField('back-school', 'schoolName', 'School Name', 14.5, 2.6, width - 18, 6, {
      fontSize: 2.7,
      bold: true,
      color: '#FFFFFF',
    }),
    textField('back-tagline', 'tagline', 'Tagline', 14.5, 8.8, width - 18, 3.4, {
      fontSize: 1.4,
      color: '#EBD9A4',
    }),
    visualField('back-rule', 'line', 'Divider', 'line', 0, 14, width, 0.7, { color: '#C9A34A' }),
    textField('back-title', 'cardTitle', 'Card Title', 0, 16.5, width, 4, { color: '#A9842F' }),
    textField('back-name', 'employeeName', 'Name', 3.5, 22, width - 7, 5, { bold: true }),
    textField('back-id', 'employeeId', 'Employee ID', 3.5, 28, width - 7, 4, { showLabel: true }),
    textField('back-designation', 'designation', 'Designation', 3.5, 33, width - 7, 4, {
      showLabel: true,
    }),
    textField('back-dept', 'department', 'Department', 3.5, 38, width - 7, 4, { showLabel: true }),
    textField('back-branch', 'branch', 'Branch', 3.5, 43, width - 7, 4, { showLabel: true }),
    visualField('back-line1', 'line', 'Divider', 'line', 3.5, 48, width - 7, 0.4, {
      color: '#C9A34A',
    }),
    textField('back-address', 'address', 'Address', 3.5, 49.5, width - 7, 12, {
      hideIfEmpty: false,
    }),
    textField('back-phone', 'phone', 'Phone', 3.5, 62, width - 7, 4, { showLabel: true }),
    textField('back-email', 'email', 'Email', 3.5, 66.5, width - 7, 4, { showLabel: true }),
    textField('back-terms', 'terms', 'Terms', 3.5, 72, width - 7, 7, { fontSize: 1.4 }),
    textField('back-sign', 'signature', 'Signatory', 3.5, height - 7, 26, 4, {
      showLabel: true,
    }),
    visualField('back-qr', 'qr', 'QR', 'qr', width - 11, height - 12, 8, 8),
  ],
})

const studentHorizontalFields = (width, height) => ({
  front: [
    textField('front-band', 'band', 'Band', 0, 0, width, 14, { type: 'band', color: '#0F3A78' }),
    visualField('front-logo', 'logo', 'Logo', 'logo', 3, 2, 10, 10),
    textField('front-school', 'schoolName', 'School Name', 14.5, 2.8, 50, 6, {
      fontSize: 2.7,
      bold: true,
      color: '#FFFFFF',
    }),
    textField('front-tagline', 'tagline', 'Tagline', 14.5, 8.8, 50, 3.4, {
      fontSize: 1.4,
      color: '#EBD9A4',
    }),
    textField('front-title', 'cardTitle', 'Card Title', width - 30, 3, 27, 4, {
      align: 'right',
      color: '#EBD9A4',
      fontSize: 2,
    }),
    visualField('front-rule', 'line', 'Divider', 'line', 0, 14, width, 0.7, { color: '#C9A34A' }),
    visualField('front-photo', 'studentPhoto', 'Photo', 'photo', 4, 17.5, 20, 24),
    textField('front-name', 'studentName', 'Student Name', 27, 17, width - 31, 5),
    textField('front-adm', 'admissionNo', 'Admission No', 27, 23, width - 31, 4, {
      showLabel: true,
      fontSize: 2.3,
    }),
    textField('front-roll', 'rollNo', 'Roll', 27, 28.5, 26, 4, { showLabel: true }),
    textField('front-class', 'studentClass', 'Class', 55, 28.5, 29, 4, { showLabel: true }),
    textField('front-section', 'section', 'Section', 27, 34, 26, 4, { showLabel: true }),
    textField('front-blood', 'bloodGroup', 'Blood', 55, 34, 29, 4, {
      showLabel: true,
      color: '#B91C1C',
    }),
    textField('front-dob', 'dob', 'DOB', 27, 39.5, 26, 4, { showLabel: true }),
    textField('front-parent', 'parentName', 'Parent', 55, 39.5, 29, 4, { showLabel: true }),
    textField('front-mobile', 'mobile', 'Mobile', 27, 45, width - 31, 4, { showLabel: true }),
    visualField('front-band-bottom', 'band', 'Band', 'band', 0, height - 5, width, 5, {
      color: '#0F3A78',
    }),
    textField('front-foot-name', 'schoolShort', 'School', 3, height - 4.4, 50, 4, {
      fontSize: 1.9,
    }),
    visualField('front-qr', 'qr', 'QR', 'qr', width - 10, height - 7.5, 7, 7),
  ],
  back: [
    textField('back-band', 'band', 'Band', 0, 0, width, 14, { type: 'band', color: '#0F3A78' }),
    visualField('back-logo', 'logo', 'Logo', 'logo', 3, 2, 10, 10),
    textField('back-school', 'schoolName', 'School Name', 14.5, 2.8, 50, 6, {
      fontSize: 2.7,
      bold: true,
      color: '#FFFFFF',
    }),
    textField('back-tagline', 'tagline', 'Tagline', 14.5, 8.8, 50, 3.4, {
      fontSize: 1.4,
      color: '#EBD9A4',
    }),
    visualField('back-rule', 'line', 'Divider', 'line', 0, 14, width, 0.7, { color: '#C9A34A' }),
    textField('back-name', 'studentName', 'Name', 4, 17, 34, 5, { bold: true }),
    textField('back-adm', 'admissionNo', 'Admission No', 4, 23, 34, 4, { showLabel: true }),
    textField('back-class', 'studentClass', 'Class', 4, 28.5, 18, 4, { showLabel: true }),
    textField('back-blood', 'bloodGroup', 'Blood', 24, 28.5, 15, 4, {
      showLabel: true,
      color: '#B91C1C',
    }),
    textField('back-mobile', 'mobile', 'Mobile', 4, 34, 34, 4, { showLabel: true }),
    textField('back-address', 'address', 'Address', 42, 17, 42, 12, { fontSize: 1.5 }),
    textField('back-phone', 'phone', 'Phone', 42, 30, 42, 4, { showLabel: true, fontSize: 2 }),
    textField('back-email', 'email', 'Email', 42, 35, 42, 4, { showLabel: true, fontSize: 2 }),
    textField('back-terms', 'terms', 'Terms', 4, 40, 80, 8, { fontSize: 1.4 }),
    textField('back-sign', 'signature', 'Signatory', 4, height - 7, 26, 4, {
      showLabel: true,
    }),
    visualField('back-qr', 'qr', 'QR', 'qr', width - 12, height - 11, 8, 8),
  ],
})

const toEmployeeFields = (fields) =>
  fields.map((field) => {
    if (field.key === 'studentPhoto') return { ...field, key: 'employeePhoto', label: 'Photo' }
    if (field.key === 'studentName') return { ...field, key: 'employeeName', label: 'Name' }
    if (field.key === 'studentClass') {
      return { ...field, key: 'designation', label: 'Designation' }
    }
    if (field.key === 'section') return { ...field, key: 'department', label: 'Department' }
    if (field.key === 'parentName') return { ...field, key: 'role', label: 'Role' }
    if (field.key === 'dob') return { ...field, key: 'joiningDate', label: 'Joining' }
    if (field.key === 'rollNo') return { ...field, key: 'employeeId', label: 'Employee ID' }
    if (field.key === 'admissionNo') return { ...field, key: 'employeeId', label: 'Employee ID' }
    return { ...field }
  })

const employeeHorizontalFields = (width, height) => {
  const base = studentHorizontalFields(width, height)
  return {
    front: toEmployeeFields(base.front),
    back: toEmployeeFields(base.back),
  }
}

export const createDefaultTemplateFields = (applicableUser, widthMm, heightMm) => {
  const horizontal = Number(widthMm) >= Number(heightMm)
  if (applicableUser === 'Employee') {
    return horizontal
      ? employeeHorizontalFields(Number(widthMm), Number(heightMm))
      : employeeSeedFields(Number(widthMm), Number(heightMm))
  }
  return horizontal
    ? studentHorizontalFields(Number(widthMm), Number(heightMm))
    : studentSeedFields(Number(widthMm), Number(heightMm))
}

export const demoCardData = {
  Student: {
    studentName: 'Saved Ibrahim',
    admissionNo: '143826',
    rollNo: '266001',
    studentClass: 'LKG',
    section: 'A',
    dob: '12 Apr 2021',
    bloodGroup: 'O+',
    parentName: 'Ibrahim Ali',
    mobile: '+91 93618 43682',
    studentPhoto: '',
    branch: 'JH School Main (JH-MAIN)',
    category: 'General',
  },
  Employee: {
    employeeName: 'Nithya S.',
    employeeId: 'EMP-002',
    designation: 'Principal',
    department: 'Administration',
    role: 'Principal',
    joiningDate: '01 Jun 2016',
    mobile: '+91 90000 11223',
    bloodGroup: 'A+',
    employeePhoto: '',
    branch: 'JH School Main (JH-MAIN)',
  },
}

const now = '2026-06-12T09:30:00.000Z'

const studentVertical = studentSeedFields(55, 88)
const employeeVertical = employeeSeedFields(55, 88)
const studentHorizontal = studentHorizontalFields(88, 55)
const employeeHorizontal = employeeHorizontalFields(88, 55)

export const initialIdCardTemplates = [
  {
    id: 'tpl-student-classic',
    branchId: '1',
    name: 'Student Classic Blue (Vertical)',
    applicableUser: 'Student',
    widthMm: 55,
    heightMm: 88,
    backgroundImage: '',
    logo: '',
    createdAt: '2026-05-18T06:20:00.000Z',
    front: studentVertical.front,
    back: studentVertical.back,
  },
  {
    id: 'tpl-student-horizontal',
    branchId: '2',
    name: 'Student Horizon Gold (Horizontal)',
    applicableUser: 'Student',
    widthMm: 88,
    heightMm: 55,
    backgroundImage: '',
    logo: '',
    createdAt: '2026-06-02T10:05:00.000Z',
    front: studentHorizontal.front,
    back: studentHorizontal.back,
  },
  {
    id: 'tpl-employee-corporate',
    branchId: '1',
    name: 'Employee Corporate Blue (Vertical)',
    applicableUser: 'Employee',
    widthMm: 55,
    heightMm: 88,
    backgroundImage: '',
    logo: '',
    createdAt: '2026-05-26T08:45:00.000Z',
    front: employeeVertical.front,
    back: employeeVertical.back,
  },
  {
    id: 'tpl-employee-horizon',
    branchId: '3',
    name: 'Employee Horizon (Horizontal)',
    applicableUser: 'Employee',
    widthMm: 88,
    heightMm: 55,
    backgroundImage: '',
    logo: '',
    createdAt: now,
    front: employeeHorizontal.front,
    back: employeeHorizontal.back,
  },
]

const CATEGORY_POOL = ['General', 'OBC', 'BC', 'SC', 'Minority']
const BLOOD_POOL = ['A+', 'B+', 'O+', 'AB+', 'A-', 'O-', 'B-']

export const idCardStudents = studentDirectory.map((student, index) => {
  const birthYear = 2014 + (index % 9)
  const birthMonth = String((index % 12) + 1).padStart(2, '0')
  const birthDay = String(((index * 3) % 27) + 1).padStart(2, '0')
  const branch = BRANCH(student.branchId)
  return {
    ...student,
    id: `idc-${student.id}`,
    studentId: student.id,
    registerNo: String(143820 + index + 1),
    category: CATEGORY_POOL[index % CATEGORY_POOL.length],
    bloodGroup: BLOOD_POOL[index % BLOOD_POOL.length],
    dob: `${birthYear}-${birthMonth}-${birthDay}`,
    mobile: student.contact,
    photo: '',
    branchName: branch?.shortName || student.branchCode,
  }
})

export const idCardClasses = [...new Set(idCardStudents.map((student) => student.class))]
export const idCardSections = directorySections

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']

export const formatCardDate = (value) => {
  if (!value) return ''
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return value
  return `${String(date.getDate()).padStart(2, '0')} ${MONTHS[date.getMonth()]} ${date.getFullYear()}`
}

export const buildStudentCardData = (student) => {
  const branch = BRANCH(student.branchId)
  return {
    studentName: student.name,
    admissionNo: student.registerNo || student.admissionNo || '',
    rollNo: student.rollNo || '',
    studentClass: student.class || '',
    section: student.section || '',
    dob: formatCardDate(student.dob),
    bloodGroup: student.bloodGroup || '',
    parentName: student.parentName || '',
    mobile: student.mobile || student.contact || '',
    studentPhoto: student.photo || student.studentPhoto || '',
    branch: branch ? `${branch.shortName} (${branch.code})` : student.branchCode || '',
    category: student.category || '',
  }
}

export const buildEmployeeCardData = (employee, departments, designations, branchesList = adminBranches) => {
  const sourceBranches = Array.isArray(branchesList) && branchesList.length ? branchesList : adminBranches
  const branch =
    sourceBranches.find((item) => String(item.id) === String(employee.branchId)) ||
    BRANCH(employee.branchId) ||
    sourceBranches.find((item) => item.id !== 'all') ||
    BRANCH('1')
  const department = departments.find((item) => item.id === employee.departmentId)
  const designation = designations.find((item) => item.id === employee.designationId)
  return {
    employeeName: employee.name,
    employeeId: employee.employeeId,
    designation: designation?.name || '—',
    department: department?.name || '—',
    role: employee.role,
    joiningDate: formatCardDate(employee.joiningDate),
    mobile: employee.mobile,
    bloodGroup: employee.bloodGroup || '—',
    employeePhoto: employee.profileImage || employee.photo || '',
    branch: branch ? `${branch.shortName || branch.name} (${branch.code})` : '',
  }
}
