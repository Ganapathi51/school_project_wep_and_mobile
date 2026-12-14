import { adminBranches } from './adminData.js'
import { studentDirectory } from './studentDirectoryData.js'

export const examBranches = adminBranches.filter((b) => b.id !== 'all').map((b) => ({
  id: b.id, name: b.name, code: b.code,
}))
export const examAcademicYears = ['2026-2027', '2025-2026', '2024-2025']
export const examClasses = ['Pre-KG / Nursery', 'LKG', 'UKG', 'Standard I', 'Standard II', 'Standard III', 'Standard IV', 'Standard V']
export const examSections = ['A', 'B']

export const examSubjectsMaster = [
  'English', 'Tamil', 'Mathematics', 'EVS / Science', 'Science', 'Social Studies',
  'Dheeniyath & Quran', 'Arabic', 'Computer Science', 'Art & Craft',
]

export const examStudents = studentDirectory.map((s) => ({
  id: s.id,
  admissionNo: s.admissionNo || s.id,
  rollNo: s.rollNo || '',
  name: s.name,
  className: s.class,
  section: s.section,
  branchId: s.branchId,
  status: s.status || 'Active',
}))

export const defaultGradeRanges = [
  { id: 'GR-1', branchId: 'all', academicYear: '2026-2027', gradeName: 'A1', min: 91, max: 100, gradePoint: '10', description: 'Outstanding', resultStatus: 'Pass' },
  { id: 'GR-2', branchId: 'all', academicYear: '2026-2027', gradeName: 'A2', min: 81, max: 90, gradePoint: '9', description: 'Excellent', resultStatus: 'Pass' },
  { id: 'GR-3', branchId: 'all', academicYear: '2026-2027', gradeName: 'B1', min: 71, max: 80, gradePoint: '8', description: 'Very Good', resultStatus: 'Pass' },
  { id: 'GR-4', branchId: 'all', academicYear: '2026-2027', gradeName: 'B2', min: 61, max: 70, gradePoint: '7', description: 'Good', resultStatus: 'Pass' },
  { id: 'GR-5', branchId: 'all', academicYear: '2026-2027', gradeName: 'C1', min: 51, max: 60, gradePoint: '6', description: 'Above Average', resultStatus: 'Pass' },
  { id: 'GR-6', branchId: 'all', academicYear: '2026-2027', gradeName: 'C2', min: 41, max: 50, gradePoint: '5', description: 'Average', resultStatus: 'Pass' },
  { id: 'GR-7', branchId: 'all', academicYear: '2026-2027', gradeName: 'D', min: 35, max: 40, gradePoint: '4', description: 'Pass', resultStatus: 'Pass' },
  { id: 'GR-8', branchId: 'all', academicYear: '2026-2027', gradeName: 'E', min: 0, max: 34, gradePoint: '0', description: 'Needs Improvement', resultStatus: 'Fail' },
]

export const initialExamTerms = [
  { id: 'ET-001', branchId: '1', academicYear: '2026-2027', name: 'Quarterly Examination', startDate: '2026-09-10', endDate: '2026-09-18', description: 'First term quarterly assessment', status: 'Active' },
  { id: 'ET-002', branchId: '1', academicYear: '2026-2027', name: 'Half-Yearly Examination', startDate: '2026-12-08', endDate: '2026-12-20', description: 'Mid-year comprehensive exams', status: 'Active' },
  { id: 'ET-003', branchId: '1', academicYear: '2026-2027', name: 'Annual Examination', startDate: '2027-03-15', endDate: '2027-03-28', description: 'Final promotion examinations', status: 'Inactive' },
  { id: 'ET-004', branchId: '2', academicYear: '2026-2027', name: 'Monthly Test', startDate: '2026-11-05', endDate: '2026-11-07', description: 'Monthly progress test', status: 'Active' },
]

export const initialExamHalls = [
  { id: 'EH-001', branchId: '1', hallName: 'Main Hall A', hallNumber: 'H-101', building: 'Block A', floor: 'Ground', capacity: 40, description: 'Primary exam hall', status: 'Active' },
  { id: 'EH-002', branchId: '1', hallName: 'Main Hall B', hallNumber: 'H-102', building: 'Block A', floor: 'Ground', capacity: 35, description: 'Secondary exam hall', status: 'Active' },
  { id: 'EH-003', branchId: '1', hallName: 'Science Lab Hall', hallNumber: 'H-201', building: 'Block B', floor: 'First', capacity: 30, description: 'Practical and theory', status: 'Active' },
  { id: 'EH-004', branchId: '2', hallName: 'Madarasa Hall 1', hallNumber: 'M-101', building: 'Main', floor: 'Ground', capacity: 25, description: 'Islamic branch hall', status: 'Active' },
]

export const initialExamSetups = [
  {
    id: 'EX-001', branchId: '1', academicYear: '2026-2027', examTermId: 'ET-001', examName: 'Quarterly Exam - Standard I',
    className: 'Standard I', section: '', startDate: '2026-09-10', endDate: '2026-09-16', description: 'Quarterly exam for Std I', status: 'Active',
    subjects: [
      { subject: 'English', maxMarks: 100, passMarks: 35, duration: '2 hrs', examType: 'Theory' },
      { subject: 'Tamil', maxMarks: 100, passMarks: 35, duration: '2 hrs', examType: 'Theory' },
      { subject: 'Mathematics', maxMarks: 100, passMarks: 35, duration: '2 hrs', examType: 'Theory' },
      { subject: 'EVS / Science', maxMarks: 100, passMarks: 35, duration: '2 hrs', examType: 'Theory' },
      { subject: 'Dheeniyath & Quran', maxMarks: 100, passMarks: 40, duration: '1.5 hrs', examType: 'Both' },
    ],
  },
  {
    id: 'EX-002', branchId: '1', academicYear: '2026-2027', examTermId: 'ET-002', examName: 'Half-Yearly - Standard II',
    className: 'Standard II', section: '', startDate: '2026-12-08', endDate: '2026-12-14', description: 'Half-yearly for Std II', status: 'Active',
    subjects: [
      { subject: 'English', maxMarks: 100, passMarks: 35, duration: '2 hrs', examType: 'Theory' },
      { subject: 'Mathematics', maxMarks: 100, passMarks: 35, duration: '2 hrs', examType: 'Theory' },
      { subject: 'EVS / Science', maxMarks: 100, passMarks: 35, duration: '2 hrs', examType: 'Theory' },
    ],
  },
]

export const initialDistributions = [
  { id: 'DIST-001', branchId: '1', academicYear: '2026-2027', examTermId: 'ET-001', examId: 'EX-001', className: 'Standard I', section: 'A', hallId: 'EH-001', examDate: '2026-09-10', studentIds: ['JH-2026-001'] },
]

export const initialSchedules = [
  { id: 'SCH-001', branchId: '1', academicYear: '2026-2027', examTermId: 'ET-001', examId: 'EX-001', className: 'Standard I', section: '', subject: 'English', examDate: '2026-09-10', startTime: '09:30', endTime: '11:30', duration: '2h 0m', hallId: 'EH-001', maxMarks: 100, instructions: 'Bring writing pad' },
  { id: 'SCH-002', branchId: '1', academicYear: '2026-2027', examTermId: 'ET-001', examId: 'EX-001', className: 'Standard I', section: '', subject: 'Mathematics', examDate: '2026-09-11', startTime: '09:30', endTime: '11:30', duration: '2h 0m', hallId: 'EH-001', maxMarks: 100, instructions: '' },
]

// key: `${examId}__${subject}__${studentId}`
export const initialMarksEntries = [
  { id: 'MK-001', examId: 'EX-001', subject: 'English', studentId: 'JH-2026-001', obtainedMarks: 88, remarks: 'Good' },
  { id: 'MK-002', examId: 'EX-001', subject: 'Tamil', studentId: 'JH-2026-001', obtainedMarks: 92, remarks: '' },
  { id: 'MK-003', examId: 'EX-001', subject: 'Mathematics', studentId: 'JH-2026-001', obtainedMarks: 95, remarks: 'Excellent' },
  { id: 'MK-004', examId: 'EX-001', subject: 'English', studentId: 'JH-2026-009', obtainedMarks: 72, remarks: '' },
]

export function calcDuration(startTime, endTime) {
  if (!startTime || !endTime) return ''
  const [sh, sm] = startTime.split(':').map(Number)
  const [eh, em] = endTime.split(':').map(Number)
  let mins = (eh * 60 + em) - (sh * 60 + sm)
  if (mins < 0) mins += 24 * 60
  const h = Math.floor(mins / 60); const m = mins % 60
  return m ? `${h}h ${m}m` : `${h}h 0m`
}

export function getGradeForPercentage(pct, ranges, branchId, academicYear) {
  const applicable = ranges.filter((r) => (r.branchId === 'all' || r.branchId === branchId) && r.academicYear === academicYear)
  const match = applicable.find((r) => pct >= r.min && pct <= r.max)
  return match || null
}

export function branchName(id) { const b = examBranches.find((x)=>x.id===id); return b ? b.name : id }
export function hallName(id, halls) { const h = halls.find((x)=>x.id===id); return h ? `${h.hallName} (${h.hallNumber})` : id }
export function termName(id, terms) { const t = terms.find((x)=>x.id===id); return t ? t.name : id }
export function examName(id, exams) { const e = exams.find((x)=>x.id===id); return e ? e.examName : id }