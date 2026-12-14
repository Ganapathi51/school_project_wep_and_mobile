import { examBranches, examClasses, examSections, examSubjectsMaster, examStudents } from './examData.js'

export const questionTypes = ['Multiple Choice', 'True / False', 'Short Answer']

export const initialQuestionGroups = [
  { id: 'QG-001', name: 'General Knowledge - Standard I', subject: 'EVS / Science', className: 'Standard I', description: 'Basic environment and general awareness questions', status: 'Active' },
  { id: 'QG-002', name: 'Mathematics - Standard I', subject: 'Mathematics', className: 'Standard I', description: 'Numbers, addition and subtraction', status: 'Active' },
  { id: 'QG-003', name: 'English Basics - Standard I', subject: 'English', className: 'Standard I', description: 'Alphabet, words and simple grammar', status: 'Active' },
  { id: 'QG-004', name: 'Tamil Reading - LKG', subject: 'Tamil', className: 'LKG', description: 'Letters and picture recognition', status: 'Active' },
  { id: 'QG-005', name: 'Quran & Dheeniyath - UKG', subject: 'Dheeniyath & Quran', className: 'UKG', description: 'Dua and basic Islamic knowledge', status: 'Inactive' },
]

export const initialQuestions = [
  { id: 'QB-001', groupId: 'QG-001', type: 'Multiple Choice', question: 'Which part of the plant absorbs water from the soil?', options: ['Leaf', 'Root', 'Flower', 'Stem'], answer: 'Root', marks: 2, className: 'Standard I', subject: 'EVS / Science', status: 'Active' },
  { id: 'QB-002', groupId: 'QG-001', type: 'Multiple Choice', question: 'How many days are there in a week?', options: ['Five', 'Six', 'Seven', 'Eight'], answer: 'Seven', marks: 2, className: 'Standard I', subject: 'EVS / Science', status: 'Active' },
  { id: 'QB-003', groupId: 'QG-001', type: 'True / False', question: 'The sun rises in the east.', options: ['True', 'False'], answer: 'True', marks: 1, className: 'Standard I', subject: 'EVS / Science', status: 'Active' },
  { id: 'QB-004', groupId: 'QG-001', type: 'Short Answer', question: 'Name any two domestic animals.', options: [], answer: 'Cow, goat', marks: 2, className: 'Standard I', subject: 'EVS / Science', status: 'Active' },
  { id: 'QB-005', groupId: 'QG-002', type: 'Multiple Choice', question: 'What is 7 + 5?', options: ['10', '11', '12', '13'], answer: '12', marks: 2, className: 'Standard I', subject: 'Mathematics', status: 'Active' },
  { id: 'QB-006', groupId: 'QG-002', type: 'Multiple Choice', question: 'Which number comes after 19?', options: ['18', '20', '21', '17'], answer: '20', marks: 2, className: 'Standard I', subject: 'Mathematics', status: 'Active' },
  { id: 'QB-007', groupId: 'QG-002', type: 'True / False', question: 'Subtraction means taking away.', options: ['True', 'False'], answer: 'True', marks: 1, className: 'Standard I', subject: 'Mathematics', status: 'Active' },
  { id: 'QB-008', groupId: 'QG-003', type: 'Multiple Choice', question: 'Which word is a naming word (noun)?', options: ['Run', 'Book', 'Quickly', 'Happy'], answer: 'Book', marks: 2, className: 'Standard I', subject: 'English', status: 'Active' },
  { id: 'QB-009', groupId: 'QG-003', type: 'Short Answer', question: 'Write the plural of "cat".', options: [], answer: 'cats', marks: 1, className: 'Standard I', subject: 'English', status: 'Active' },
  { id: 'QB-010', groupId: 'QG-004', type: 'Multiple Choice', question: 'Which picture starts with the Tamil letter "அ"?', options: ['அம்மா', 'பாம்பு', 'மலை', 'கடல்'], answer: 'அம்மா', marks: 2, className: 'LKG', subject: 'Tamil', status: 'Active' },
  { id: 'QB-011', groupId: 'QG-004', type: 'True / False', question: 'Tamil is written from left to right.', options: ['True', 'False'], answer: 'True', marks: 1, className: 'LKG', subject: 'Tamil', status: 'Active' },
  { id: 'QB-012', groupId: 'QG-005', type: 'Multiple Choice', question: 'How many times do we pray in a day?', options: ['Three', 'Four', 'Five', 'Six'], answer: 'Five', marks: 2, className: 'UKG', subject: 'Dheeniyath & Quran', status: 'Inactive' },
]

export const initialOnlineExams = [
  { id: 'OE-001', title: 'General Knowledge Quiz - Standard I', groupId: 'QG-001', branchId: '1', className: 'Standard I', section: 'A', subject: 'EVS / Science', startDate: '2026-11-20', startTime: '09:30', duration: 30, totalMarks: 20, passMarks: 8, status: 'Active', instructions: 'Read every question carefully. Each question carries the marks shown.' },
  { id: 'OE-002', title: 'Tamil Reading Test - LKG', groupId: 'QG-004', branchId: '1', className: 'LKG', section: 'A', subject: 'Tamil', startDate: '2026-11-22', startTime: '10:00', duration: 25, totalMarks: 15, passMarks: 6, status: 'Active', instructions: 'Choose the correct picture for each letter.' },
  { id: 'OE-003', title: 'Mathematics Practice Test - Standard I', groupId: 'QG-002', branchId: '1', className: 'Standard I', section: 'B', subject: 'Mathematics', startDate: '2026-11-25', startTime: '11:00', duration: 40, totalMarks: 25, passMarks: 10, status: 'Scheduled', instructions: 'Calculators are not allowed.' },
  { id: 'OE-004', title: 'English Basics Assessment - Standard I', groupId: 'QG-003', branchId: '2', className: 'Standard I', section: 'A', subject: 'English', startDate: '2026-10-15', startTime: '09:00', duration: 30, totalMarks: 20, passMarks: 8, status: 'Completed', instructions: 'Attempt all questions.' },
  { id: 'OE-005', title: 'Quran & Dheeniyath Quiz - UKG', groupId: 'QG-005', branchId: '1', className: 'UKG', section: 'A', subject: 'Dheeniyath & Quran', startDate: '2026-12-02', startTime: '09:15', duration: 20, totalMarks: 20, passMarks: 8, status: 'Scheduled', instructions: 'Listen to the teacher before starting.' },
]

export const examStatuses = ['Active', 'Scheduled', 'Completed', 'Inactive']

function gradeFor(percentage) {
  if (percentage >= 91) return 'A1'
  if (percentage >= 81) return 'A2'
  if (percentage >= 71) return 'B1'
  if (percentage >= 61) return 'B2'
  if (percentage >= 51) return 'C1'
  if (percentage >= 41) return 'C2'
  if (percentage >= 35) return 'D'
  return 'E'
}

const quizStudents = examStudents.filter((s) => s.className === 'Standard I' && s.section === 'A').slice(0, 8)
const lkgStudents = examStudents.filter((s) => s.className === 'LKG' && s.section === 'A').slice(0, 6)

const quizScores = [19, 17, 15, 13, 9, 18, 12, 16]
const lkgScores = [13, 11, 9, 7, 5, 12]

function buildResults(examId, students, scores, totalMarks) {
  return students.map((student, index) => {
    const obtainedMarks = Math.min(scores[index] ?? 0, totalMarks)
    const percentage = Math.round((obtainedMarks / totalMarks) * 1000) / 10
    return {
      id: `RES-${examId}-${index + 1}`,
      examId,
      studentId: student.id,
      admissionNo: student.admissionNo,
      studentName: student.name,
      className: student.className,
      section: student.section,
      branchId: student.branchId,
      obtainedMarks,
      totalMarks,
      percentage,
      grade: gradeFor(percentage),
      status: obtainedMarks >= 8 ? 'Pass' : 'Fail',
      submittedAt: `2026-11-20 ${String(9 + (index % 2)).padStart(2, '0')}:${String(35 + index * 3).padStart(2, '0')}`,
    }
  })
}

export const initialResults = [
  ...buildResults('OE-001', quizStudents, quizScores, 20),
  ...buildResults('OE-002', lkgStudents, lkgScores, 15),
]

export const onlineExamBranches = examBranches
export const onlineExamClasses = examClasses
export const onlineExamSections = examSections
export const onlineExamSubjects = examSubjectsMaster
