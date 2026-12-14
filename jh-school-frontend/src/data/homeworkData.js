import { adminBranches } from './adminData.js'
import { initialEmployees } from './employeeData.js'
import { studentDirectory } from './studentDirectoryData.js'

export const homeworkBranches = adminBranches.map((b) => ({ id: b.id, name: b.name, code: b.code }))
export const homeworkAcademicYears = ['2026-2027', '2025-2026']
export const homeworkClasses = ['Pre-KG / Nursery', 'LKG', 'UKG', 'Standard I', 'Standard II', 'Standard III', 'Standard IV', 'Standard V']
export const homeworkSections = ['A', 'B']

const subjectByClass = {
  'Pre-KG / Nursery': ['Rhymes & Stories', 'Drawing & Craft', 'Play Activities'],
  LKG: ['English', 'Tamil', 'Mathematics', 'EVS', 'Dheeniyath & Quran'],
  UKG: ['English', 'Tamil', 'Mathematics', 'EVS', 'Dheeniyath & Quran'],
  'Standard I': ['English', 'Tamil', 'Mathematics', 'EVS / Science', 'Dheeniyath & Quran'],
  'Standard II': ['English', 'Tamil', 'Mathematics', 'EVS / Science', 'Dheeniyath & Quran'],
  'Standard III': ['English', 'Tamil', 'Mathematics', 'Science', 'Social Studies', 'Dheeniyath & Quran'],
  'Standard IV': ['English', 'Tamil', 'Mathematics', 'Science', 'Social Studies', 'Dheeniyath & Quran'],
  'Standard V': ['English', 'Tamil', 'Mathematics', 'Science', 'Social Studies', 'Dheeniyath & Quran'],
}
export const homeworkSubjectsByClass = subjectByClass
export const getSubjectsForClass = (cls) => subjectByClass[cls] || []

export const homeworkTeachers = initialEmployees
  .filter((e) => (e.department || '').includes('Teaching') || (e.designation || '').toLowerCase().includes('teacher') || (e.designation || '').toLowerCase().includes('hifz'))
  .map((e) => ({ id: e.id, name: e.name, role: e.designation }))

const studentsFor = (branchId, cls, sec) =>
  studentDirectory.filter((s) => s.branchId === branchId && s.class === cls && s.section === sec)

export const homeworkStudents = studentDirectory.map((s) => ({
  id: s.id,
  name: s.name,
  admissionNo: s.admissionNo || s.id,
  rollNo: s.rollNo,
  class: s.class,
  section: s.section,
  branchId: s.branchId,
}))

// Seed assignments
export const initialHomeworkAssignments = [
  {
    id: 'HW-001',
    title: 'Tamil Handwriting & Thirukkural',
    branchId: '1',
    academicYear: '2026-2027',
    className: 'Standard III',
    section: 'A',
    subject: 'Tamil',
    teacherId: 'EMP-2026-003',
    teacherName: 'Mrs. Rizwana Begum',
    homeworkDate: '2026-11-12',
    submissionDeadline: '2026-11-14',
    description: 'Practice writing Thirukkural couplets 1 to 5 with proper Tamil script formation. Prepare for recitation.',
    homeworkType: 'Written Work',
    attachment: { name: 'thirukkural-worksheet.pdf', size: '240 KB', type: 'application/pdf' },
    maxMarks: 20,
    allowFileSubmission: true,
    allowTextSubmission: false,
    status: 'Published', // Draft | Published
  },
  {
    id: 'HW-002',
    title: 'Maths: 2-Digit Multiplication Problems',
    branchId: '1',
    academicYear: '2026-2027',
    className: 'Standard IV',
    section: 'B',
    subject: 'Mathematics',
    teacherId: 'EMP-2026-006',
    teacherName: 'Mr. Abdul Hameed',
    homeworkDate: '2026-11-11',
    submissionDeadline: '2026-11-13',
    description: 'Complete Exercise 4.3 questions 1 to 10 in the class workbook. Show carry-over steps clearly.',
    homeworkType: 'Assignment',
    attachment: null,
    maxMarks: 25,
    allowFileSubmission: true,
    allowTextSubmission: true,
    status: 'Published',
  },
  {
    id: 'HW-003',
    title: 'Surah Al-Mulk: Verses 1-10 Tajweed',
    branchId: '2',
    academicYear: '2026-2027',
    className: 'Standard V',
    section: 'A',
    subject: 'Dheeniyath & Quran',
    teacherId: 'EMP-2026-009',
    teacherName: 'Moulavi Noorul Ameen',
    homeworkDate: '2026-11-13',
    submissionDeadline: '2026-11-16',
    description: 'Daily audio recitation practice with Makharij articulation rules. Parent countersignature required.',
    homeworkType: 'Practical Activity',
    attachment: null,
    maxMarks: 30,
    allowFileSubmission: true,
    allowTextSubmission: false,
    status: 'Published',
  },
  {
    id: 'HW-004',
    title: 'Science Chart: Parts of a Plant',
    branchId: '1',
    academicYear: '2026-2027',
    className: 'Standard II',
    section: 'A',
    subject: 'EVS / Science',
    teacherId: 'EMP-2026-001',
    teacherName: 'Mrs. Ayesha Fathima',
    homeworkDate: '2026-11-10',
    submissionDeadline: '2026-11-15',
    description: 'Paste dry leaves, label stem, roots, flower, and petal on A4 chart sheet.',
    homeworkType: 'Project',
    attachment: { name: 'plant-reference.jpg', size: '180 KB', type: 'image/jpeg' },
    maxMarks: 20,
    allowFileSubmission: true,
    allowTextSubmission: false,
    status: 'Published',
  },
  {
    id: 'HW-005',
    title: 'English Cursive Practice (Draft)',
    branchId: '1',
    academicYear: '2026-2027',
    className: 'UKG',
    section: 'B',
    subject: 'English',
    teacherId: 'EMP-2026-001',
    teacherName: 'Mrs. Ayesha Fathima',
    homeworkDate: '2026-11-16',
    submissionDeadline: '2026-11-18',
    description: 'Trace letters M to Z in 4-line notebook. Read aloud 5 three-letter phonics words.',
    homeworkType: 'Written Work',
    attachment: null,
    maxMarks: 10,
    allowFileSubmission: false,
    allowTextSubmission: false,
    status: 'Draft',
  },
]

// Helper to build submissions for a homework for all matching students
export function buildSubmissionsForHomework(homework, existingMap = {}) {
  const students = studentsFor(homework.branchId, homework.className, homework.section)
  return students.map((s) => {
    const key = `${homework.id}__${s.id}`
    if (existingMap[key]) return existingMap[key]
    return {
      id: `SUB-${homework.id}-${s.id}`,
      homeworkId: homework.id,
      studentId: s.id,
      studentName: s.name,
      admissionNo: s.admissionNo || s.id,
      rollNo: s.rollNo,
      className: s.class,
      section: s.section,
      submissionDate: null,
      submissionType: null, // 'Text' | 'File' | 'Text & File'
      textResponse: '',
      attachment: null,
      status: 'Not Submitted', // Not Submitted | Submitted | Late Submission | Evaluated
      marksObtained: null,
      teacherRemarks: '',
      evaluationStatus: 'Pending', // Pending | Evaluated
    }
  })
}

function seedSubmissions(assignments) {
  const submissions = []
  const map = {}
  const today = '2026-11-13'
  assignments.forEach((hw) => {
    const subs = buildSubmissionsForHomework(hw)
    subs.forEach((sub, idx) => {
      // deterministic seed: some submitted, some evaluated, some late/not submitted
      if (hw.id === 'HW-001') {
        if (idx < 3) {
          sub.status = 'Evaluated'; sub.evaluationStatus = 'Evaluated'; sub.submissionDate = '2026-11-13'; sub.submissionType = 'File'
          sub.attachment = { name: `${sub.studentName.split(' ')[0].toLowerCase()}-hw1.pdf`, size: '120 KB' }
          sub.marksObtained = 18 - idx; sub.teacherRemarks = idx === 0 ? 'Excellent handwriting' : 'Good effort'
        } else if (idx < 5) {
          sub.status = 'Submitted'; sub.submissionDate = '2026-11-14'; sub.submissionType = 'File'
          sub.attachment = { name: `${sub.studentName.split(' ')[0].toLowerCase()}-hw1.pdf`, size: '110 KB' }
        } else {
          // not submitted
        }
      } else if (hw.id === 'HW-002') {
        if (idx < 4) {
          sub.status = 'Evaluated'; sub.evaluationStatus = 'Evaluated'; sub.submissionDate = '2026-11-12'; sub.submissionType = 'Text & File'
          sub.textResponse = 'Solved all 10 questions with steps.'; sub.attachment = { name: 'maths-work.jpg', size: '200 KB' }
          sub.marksObtained = 24 - idx; sub.teacherRemarks = 'Clear steps shown'
        } else if (idx === 4) {
          sub.status = 'Late Submission'; sub.submissionDate = '2026-11-14'; sub.submissionType = 'File'
          sub.attachment = { name: 'maths-late.pdf', size: '150 KB' }
        }
      } else if (hw.id === 'HW-003') {
        if (idx < 2) {
          sub.status = 'Submitted'; sub.submissionDate = '2026-11-14'; sub.submissionType = 'File'
          sub.attachment = { name: 'recitation-audio.mp3', size: '1.2 MB' }
        }
      } else if (hw.id === 'HW-004') {
        if (idx < 4) {
          sub.status = 'Evaluated'; sub.evaluationStatus = 'Evaluated'; sub.submissionDate = '2026-11-14'; sub.submissionType = 'File'
          sub.attachment = { name: 'plant-chart.jpg', size: '320 KB' }; sub.marksObtained = 19 - (idx % 3); sub.teacherRemarks = 'Neat labeling'
        } else if (idx < 6) {
          sub.status = 'Submitted'; sub.submissionDate = '2026-11-15'; sub.submissionType = 'File'
          sub.attachment = { name: 'plant-chart.jpg', size: '300 KB' }
        }
      }
      submissions.push(sub)
      map[`${sub.homeworkId}__${sub.studentId}`] = sub
    })
  })
  return submissions
}

export const initialSubmissions = seedSubmissions(initialHomeworkAssignments)

export function getAssignmentStats(homeworkId, submissions, homework) {
  const subs = submissions.filter((s) => s.homeworkId === homeworkId)
  const total = subs.length
  const submitted = subs.filter((s) => s.status === 'Submitted' || s.status === 'Late Submission' || s.status === 'Evaluated').length
  const pending = subs.filter((s) => s.status === 'Not Submitted').length
  const evaluated = subs.filter((s) => s.evaluationStatus === 'Evaluated').length
  const late = subs.filter((s) => s.status === 'Late Submission').length
  return { total, submitted, pending, evaluated, late }
}

export function getDerivedAssignmentStatus(hw, stats) {
  if (hw.status === 'Draft') return 'Draft'
  const today = new Date('2026-11-13')
  const deadline = new Date(hw.submissionDeadline)
  if (stats.submitted === stats.total && stats.total > 0 && stats.evaluated === stats.total) return 'Completed'
  if (today > deadline && stats.pending > 0) return 'Overdue'
  if (stats.submitted > 0) return 'In Progress'
  return 'Assigned'
}

export function computeReportStats(assignments, submissions) {
  const published = assignments.filter((a) => a.status === 'Published')
  const relevantSubs = submissions.filter((s) => published.some((a) => a.id === s.homeworkId))
  const totalHomeworkAssigned = published.length
  const uniqueStudents = new Set(relevantSubs.map((s) => s.studentId)).size
  const totalSubmissions = relevantSubs.filter((s) => s.status !== 'Not Submitted').length
  const pendingSubmissions = relevantSubs.filter((s) => s.status === 'Not Submitted').length
  const evaluatedSubmissions = relevantSubs.filter((s) => s.evaluationStatus === 'Evaluated').length
  const evaluated = relevantSubs.filter((s) => s.evaluationStatus === 'Evaluated' && s.marksObtained != null)
  const avgMarks = evaluated.length ? (evaluated.reduce((sum, s) => {
    const hw = published.find((a) => a.id === s.homeworkId)
    const pct = hw && hw.maxMarks ? (s.marksObtained / hw.maxMarks) * 100 : 0
    return sum + pct
  }, 0) / evaluated.length) : 0
  return { totalHomeworkAssigned, totalStudents: uniqueStudents, totalSubmissions, pendingSubmissions, evaluatedSubmissions, averageMarks: avgMarks }
}

export function computePerformance(assignments, submissions) {
  const published = assignments.filter((a) => a.status === 'Published')
  const relevant = submissions.filter((s) => published.some((a) => a.id === s.homeworkId))
  const evaluated = relevant.filter((s) => s.evaluationStatus === 'Evaluated' && s.marksObtained != null).map((s) => {
    const hw = published.find((a) => a.id === s.homeworkId)
    const pct = hw && hw.maxMarks ? (s.marksObtained / hw.maxMarks) * 100 : 0
    return { ...s, pct, subject: hw?.subject, className: hw?.className }
  })
  const pcts = evaluated.map((e) => e.pct)
  const avg = pcts.length ? pcts.reduce((a, b) => a + b, 0) / pcts.length : 0
  const highest = pcts.length ? Math.max(...pcts) : 0
  const lowest = pcts.length ? Math.min(...pcts) : 0
  // subject-wise
  const bySubject = {}
  evaluated.forEach((e) => {
    if (!bySubject[e.subject]) bySubject[e.subject] = { total: 0, count: 0 }
    bySubject[e.subject].total += e.pct; bySubject[e.subject].count += 1
  })
  const subjectPerf = Object.entries(bySubject).map(([subject, v]) => ({ subject, avg: v.total / v.count }))
  // class-wise
  const byClass = {}
  relevant.forEach((s) => {
    if (!byClass[s.className]) byClass[s.className] = { submitted: 0, total: 0, evalTotal: 0, evalCount: 0 }
    byClass[s.className].total += 1
    if (s.status !== 'Not Submitted') byClass[s.className].submitted += 1
  })
  evaluated.forEach((e) => {
    if (!byClass[e.className]) byClass[e.className] = { submitted: 0, total: 0, evalTotal: 0, evalCount: 0 }
    byClass[e.className].evalTotal += e.pct; byClass[e.className].evalCount += 1
  })
  const classPerf = Object.entries(byClass).map(([className, v]) => ({
    className,
    completion: v.total ? (v.submitted / v.total) * 100 : 0,
    avgMarks: v.evalCount ? v.evalTotal / v.evalCount : 0,
  }))
  return { average: avg, highest, lowest, evaluatedCount: evaluated.length, subjectPerf, classPerf }
}

export function getBranchName(id) {
  const b = homeworkBranches.find((x) => x.id === id)
  return b ? b.name : id
}

export function todayISO() { return '2026-11-13' }
