export const academicYears = ['2026-2027', '2025-2026', '2024-2025']
export const defaultAcademicYear = '2026-2027'

export const weekDays = [
  'Monday',
  'Tuesday',
  'Wednesday',
  'Thursday',
  'Friday',
  'Saturday',
]

export const timePeriods = [
  { id: 'p1', label: 'Period 1', start: '09:00', end: '09:45', type: 'period' },
  { id: 'p2', label: 'Period 2', start: '09:45', end: '10:30', type: 'period' },
  { id: 'p3', label: 'Period 3', start: '10:30', end: '11:15', type: 'period' },
  { id: 'break1', label: 'Break', start: '11:15', end: '11:30', type: 'break' },
  { id: 'p4', label: 'Period 4', start: '11:30', end: '12:15', type: 'period' },
  { id: 'p5', label: 'Period 5', start: '12:15', end: '01:00', type: 'period' },
  { id: 'lunch', label: 'Lunch', start: '01:00', end: '01:45', type: 'break' },
  { id: 'p6', label: 'Period 6', start: '01:45', end: '02:30', type: 'period' },
  { id: 'p7', label: 'Period 7', start: '02:30', end: '03:15', type: 'period' },
  { id: 'p8', label: 'Period 8', start: '03:15', end: '04:00', type: 'period' },
]

export const teachingPeriods = timePeriods.filter((p) => p.type === 'period')

export const academicBranches = [
  { id: 'b1', name: 'JH SCHOOL (Main Campus)', shortName: 'JH Main', code: 'JH-MAIN' },
  { id: 'b2', name: 'IH MADARASA (Islamic Branch)', shortName: 'IH Madarasa', code: 'IH-MAD' },
  { id: 'b3', name: 'RAHA Higher Foundation', shortName: 'RAHA', code: 'RAHA' },
]

export const academicTeachers = [
  { id: 't1', name: 'Mrs. Shabana Begum', employeeId: 'EMP-1001', branchId: 'b1', role: 'Teacher', designation: 'Senior Teacher' },
  { id: 't2', name: 'Mr. Senthil Kumar', employeeId: 'EMP-1002', branchId: 'b1', role: 'Teacher', designation: 'Tamil Teacher' },
  { id: 't3', name: 'Mrs. Fathima Zohra', employeeId: 'EMP-1003', branchId: 'b1', role: 'Teacher', designation: 'Maths Teacher' },
  { id: 't4', name: 'Ms. Rizwana Parveen', employeeId: 'EMP-1004', branchId: 'b1', role: 'Teacher', designation: 'Science Teacher' },
  { id: 't5', name: 'Mr. Mohammed Aasif', employeeId: 'EMP-1005', branchId: 'b1', role: 'Teacher', designation: 'Computer Teacher' },
  { id: 't6', name: 'Mrs. Mumtaz Begum', employeeId: 'EMP-1006', branchId: 'b1', role: 'Teacher', designation: 'Primary Teacher' },
  { id: 't7', name: 'Ms. Nasreen Fathima', employeeId: 'EMP-1007', branchId: 'b1', role: 'Teacher', designation: 'English Teacher' },
  { id: 't8', name: 'Mr. Ramesh Babu', employeeId: 'EMP-1008', branchId: 'b1', role: 'Teacher', designation: 'Social Science Teacher' },
  { id: 't9', name: 'Mrs. Ayesha Siddiqua', employeeId: 'EMP-1009', branchId: 'b1', role: 'Teacher', designation: 'Primary Teacher' },
  { id: 't10', name: 'Ms. Divya Bharathi', employeeId: 'EMP-1010', branchId: 'b1', role: 'Teacher', designation: 'Activity Teacher' },
  { id: 't11', name: 'Moulavi Noorul Ameen', employeeId: 'EMP-2001', branchId: 'b2', role: 'Teacher', designation: 'Arabic Teacher' },
  { id: 't12', name: 'Hafiz Abdul Gaffar', employeeId: 'EMP-2002', branchId: 'b2', role: 'Teacher', designation: 'Quran Teacher' },
  { id: 't13', name: 'Moulavi K. Ismail', employeeId: 'EMP-2003', branchId: 'b2', role: 'Teacher', designation: 'Dheeniyath Teacher' },
  { id: 't14', name: 'Ms. Sahana Priya', employeeId: 'EMP-3001', branchId: 'b3', role: 'Teacher', designation: 'Montessori Teacher' },
  { id: 't15', name: 'Mr. Vinoth Kannan', employeeId: 'EMP-3002', branchId: 'b3', role: 'Teacher', designation: 'Primary Teacher' },
]

export const academicClasses = [
  { id: 'cls-lkg', branchId: 'b1', name: 'LKG', code: 'LKG', description: 'Lower Kindergarten', status: 'Active' },
  { id: 'cls-ukg', branchId: 'b1', name: 'UKG', code: 'UKG', description: 'Upper Kindergarten', status: 'Active' },
  { id: 'cls-std1', branchId: 'b1', name: 'Standard I', code: 'STD-I', description: 'Primary Grade 1', status: 'Active' },
  { id: 'cls-std2', branchId: 'b1', name: 'Standard II', code: 'STD-II', description: 'Primary Grade 2', status: 'Active' },
  { id: 'cls-std3', branchId: 'b1', name: 'Standard III', code: 'STD-III', description: 'Primary Grade 3', status: 'Active' },
  { id: 'cls-hifz', branchId: 'b2', name: 'Hifz Quran', code: 'HIFZ', description: 'Quran memorisation programme', status: 'Active' },
  { id: 'cls-dheen', branchId: 'b2', name: 'Dheeniyath Foundation', code: 'DHF', description: 'Islamic foundation studies', status: 'Active' },
  { id: 'cls-prekg', branchId: 'b3', name: 'Nursery / Pre-KG', code: 'PRE-KG', description: 'Early years foundation', status: 'Active' },
  { id: 'cls-mont', branchId: 'b3', name: 'Montessori Foundation', code: 'MON', description: 'Montessori learning stage', status: 'Active' },
]

const sectionDefinitions = [
  ['sec-lkg-a', 'cls-lkg', 'A', 38, 40],
  ['sec-lkg-b', 'cls-lkg', 'B', 36, 40],
  ['sec-lkg-c', 'cls-lkg', 'C', 34, 40],
  ['sec-ukg-a', 'cls-ukg', 'A', 39, 40],
  ['sec-ukg-b', 'cls-ukg', 'B', 37, 40],
  ['sec-std1-a', 'cls-std1', 'A', 35, 40],
  ['sec-std1-b', 'cls-std1', 'B', 33, 40],
  ['sec-std2-a', 'cls-std2', 'A', 33, 40],
  ['sec-std3-a', 'cls-std3', 'A', 31, 40],
  ['sec-hifz-a', 'cls-hifz', 'A', 28, 35],
  ['sec-dheen-a', 'cls-dheen', 'A', 26, 35],
  ['sec-prekg-a', 'cls-prekg', 'A', 24, 30],
  ['sec-mont-a', 'cls-mont', 'A', 22, 30],
]

export const academicSections = sectionDefinitions.map(([id, classId, name, assignedStudents, capacity], index) => {
  const cls = academicClasses.find((c) => c.id === classId)
  return {
    id,
    branchId: cls.branchId,
    classId,
    name,
    code: `${cls.code}-${name}`,
    capacity,
    assignedStudents,
    classTeacherId: null,
    status: index === sectionDefinitions.length - 1 ? 'Active' : 'Active',
  }
})

export const academicSubjects = [
  { id: 'sub-eng', name: 'English', code: 'ENG-101', type: 'Theory', description: 'English language, grammar and composition', status: 'Active' },
  { id: 'sub-tam', name: 'Tamil', code: 'TAM-102', type: 'Language', description: 'Tamil language and literature', status: 'Active' },
  { id: 'sub-mat', name: 'Mathematics', code: 'MAT-103', type: 'Theory', description: 'Numbers, arithmetic and mental maths', status: 'Active' },
  { id: 'sub-sci', name: 'Science', code: 'SCI-104', type: 'Practical', description: 'Environmental studies and general science', status: 'Active' },
  { id: 'sub-dhn', name: 'Dheeniyath', code: 'DHN-105', type: 'Theory', description: 'Islamic studies and moral education', status: 'Active' },
  { id: 'sub-qrn', name: 'Quran Recitation', code: 'QRN-106', type: 'Practical', description: 'Quran recitation with Tajweed', status: 'Active' },
  { id: 'sub-ara', name: 'Arabic', code: 'ARB-107', type: 'Language', description: 'Arabic reading, writing and speaking', status: 'Active' },
  { id: 'sub-csc', name: 'Computer Science', code: 'CSC-108', type: 'Practical', description: 'Computer fundamentals and coding basics', status: 'Active' },
  { id: 'sub-soc', name: 'Social Science', code: 'SOC-109', type: 'Theory', description: 'History, civics and geography', status: 'Active' },
  { id: 'sub-art', name: 'Art & Craft', code: 'ART-110', type: 'Other', description: 'Drawing, craft and creative activities', status: 'Active' },
  { id: 'sub-pe', name: 'Physical Education', code: 'PED-111', type: 'Other', description: 'Games, drill and physical fitness', status: 'Active' },
  { id: 'sub-mor', name: 'Moral Science', code: 'MOR-112', type: 'Other', description: 'Value education and life skills', status: 'Inactive' },
]

const earlyYearsSubjects = ['sub-eng', 'sub-tam', 'sub-mat', 'sub-dhn', 'sub-qrn', 'sub-art', 'sub-pe']
const primarySubjects = ['sub-eng', 'sub-tam', 'sub-mat', 'sub-sci', 'sub-dhn', 'sub-qrn', 'sub-ara', 'sub-csc', 'sub-soc', 'sub-art', 'sub-pe']
const islamicSubjects = ['sub-tam', 'sub-ara', 'sub-dhn', 'sub-qrn', 'sub-eng']

const classSubjectMap = {
  'cls-lkg': earlyYearsSubjects,
  'cls-ukg': earlyYearsSubjects,
  'cls-prekg': earlyYearsSubjects,
  'cls-mont': earlyYearsSubjects,
  'cls-std1': primarySubjects,
  'cls-std2': primarySubjects,
  'cls-std3': primarySubjects,
  'cls-hifz': islamicSubjects,
  'cls-dheen': islamicSubjects,
}

export const academicSubjectAssignments = academicSections.map((section) => ({
  id: `sa-${section.id}`,
  branchId: section.branchId,
  academicYear: defaultAcademicYear,
  classId: section.classId,
  sectionId: section.id,
  subjectIds: [...(classSubjectMap[section.classId] || [])],
}))

const subjectAssignmentLookup = new Map(
  academicSubjectAssignments.map((item) => [item.sectionId, item.subjectIds]),
)

export const academicTeacherAllocations = []

academicSections.forEach((section, sectionIndex) => {
  const branchTeachers = academicTeachers.filter((t) => t.branchId === section.branchId)
  const classTeacher = branchTeachers[sectionIndex % branchTeachers.length]
  academicTeacherAllocations.push({
    id: `alloc-ct-${section.id}`,
    branchId: section.branchId,
    classId: section.classId,
    sectionId: section.id,
    teacherId: classTeacher.id,
    type: 'Class Teacher',
    subjectId: null,
    academicYear: defaultAcademicYear,
    effectiveFrom: '2026-06-01',
    status: 'Active',
  })
  section.classTeacherId = classTeacher.id

  const subjectIds = subjectAssignmentLookup.get(section.id) || []
  subjectIds.forEach((subjectId, subjectIndex) => {
    const teacher = branchTeachers[(sectionIndex + subjectIndex * 3 + 1) % branchTeachers.length]
    academicTeacherAllocations.push({
      id: `alloc-${section.id}-${subjectId}`,
      branchId: section.branchId,
      classId: section.classId,
      sectionId: section.id,
      teacherId: teacher.id,
      type: 'Subject Teacher',
      subjectId,
      academicYear: defaultAcademicYear,
      effectiveFrom: '2026-06-01',
      status: 'Active',
    })
  })
})

export const academicTimetableEntries = []

let timetableSeedId = 1
const busySlots = new Set()

academicSections.forEach((section, sectionIndex) => {
  const subjectIds = subjectAssignmentLookup.get(section.id) || []
  if (!subjectIds.length) return

  weekDays.slice(0, 5).forEach((day, dayIndex) => {
    teachingPeriods.forEach((period, periodIndex) => {
      if ((sectionIndex + dayIndex * 2 + periodIndex) % 11 === 0) return

      const subjectId = subjectIds[(sectionIndex + dayIndex * 2 + periodIndex) % subjectIds.length]
      const allocatedTeachers = academicTeacherAllocations.filter(
        (a) =>
          a.sectionId === section.id &&
          a.type === 'Subject Teacher' &&
          a.subjectId === subjectId &&
          a.status === 'Active',
      )

      const freeTeacher = allocatedTeachers
        .map((a) => academicTeachers.find((t) => t.id === a.teacherId))
        .find((teacher) => teacher && !busySlots.has(`${day}-${period.id}-${teacher.id}`))

      if (!freeTeacher) return

      busySlots.add(`${day}-${period.id}-${freeTeacher.id}`)
      academicTimetableEntries.push({
        id: `tt-${timetableSeedId++}`,
        branchId: section.branchId,
        academicYear: defaultAcademicYear,
        classId: section.classId,
        sectionId: section.id,
        day,
        periodId: period.id,
        startTime: period.start,
        endTime: period.end,
        subjectId,
        teacherId: freeTeacher.id,
      })
    })
  })
})

export const initialAcademicState = {
  branches: academicBranches,
  academicYears,
  classes: academicClasses,
  sections: academicSections,
  teachers: academicTeachers,
  subjects: academicSubjects,
  subjectAssignments: academicSubjectAssignments,
  teacherAllocations: academicTeacherAllocations,
  timetableEntries: academicTimetableEntries,
}

export function formatTime(value) {
  if (!value) return ''
  const [hours, minutes] = value.split(':').map(Number)
  const suffix = hours >= 12 ? 'PM' : 'AM'
  const hour = hours % 12 || 12
  return `${String(hour).padStart(2, '0')}:${String(minutes).padStart(2, '0')} ${suffix}`
}

export function formatTimeRange(start, end) {
  return `${formatTime(start)} – ${formatTime(end)}`
}

export function toMinutes(value) {
  if (!value) return 0
  const [hours, minutes] = value.split(':').map(Number)
  return hours * 60 + minutes
}
