import { adminBranches, academicSessions } from './adminData.js'
import { directoryClasses, directorySections, studentDirectory } from './studentDirectoryData.js'
import { initialEmployees } from './employeeData.js'

export const daBranches = adminBranches.filter((b) => b.id !== 'all')
export const daAcademicYears = academicSessions.map((s) => s.replace(' (Active)', ''))
export const daClasses = directoryClasses
export const daSections = directorySections
export const daStudents = studentDirectory

export const daTeachers = initialEmployees.filter((e) =>
  ['Teacher', 'Principal', 'Director', 'Admin'].includes(e.role),
)
export const daStaff = initialEmployees.filter((e) =>
  !['Teacher', 'Principal', 'Director', 'Admin'].includes(e.role),
)
export const daEmployees = initialEmployees

export const defaultCategories = [
  { id: 'cat-sports', name: 'Sports', description: 'Outdoor and indoor sports activities', status: 'Active' },
  { id: 'cat-cultural', name: 'Cultural', description: 'Cultural programs and performances', status: 'Active' },
  { id: 'cat-academic', name: 'Academic', description: 'Academic enrichment and learning activities', status: 'Active' },
  { id: 'cat-arts', name: 'Arts & Crafts', description: 'Art, craft and creative activities', status: 'Active' },
  { id: 'cat-science', name: 'Science', description: 'Science experiments and exhibitions', status: 'Active' },
  { id: 'cat-competition', name: 'Competition', description: 'Inter/intra school competitions', status: 'Active' },
  { id: 'cat-celebration', name: 'Celebration', description: 'Festivals and special day celebrations', status: 'Active' },
  { id: 'cat-assembly', name: 'Assembly', description: 'Morning assembly and gatherings', status: 'Active' },
  { id: 'cat-club', name: 'Club Activities', description: 'Club-based student activities', status: 'Active' },
  { id: 'cat-other', name: 'Other', description: 'Miscellaneous activities', status: 'Active' },
]

export const defaultStatuses = [
  { id: 'st-planned', name: 'Planned', color: 'blue', active: true, system: true },
  { id: 'st-ongoing', name: 'Ongoing', color: 'amber', active: true, system: true },
  { id: 'st-completed', name: 'Completed', color: 'emerald', active: true, system: true },
  { id: 'st-cancelled', name: 'Cancelled', color: 'rose', active: true, system: true },
]

export const statusColorOptions = ['emerald', 'blue', 'amber', 'rose', 'slate', 'violet', 'gold']
export const participantTypes = ['All Students', 'Selected Classes', 'Selected Sections', 'Individual Students']
export const reminderOptions = ['15 minutes before', '30 minutes before', '1 hour before', '1 day before']

export const defaultSettings = {
  participant: {
    defaultParticipantType: 'All Students',
    allowIndividualStudentSelection: true,
    allowMultipleClassSelection: true,
    allowMultipleSectionSelection: true,
    allowTeacherAssignment: true,
    allowSupportingStaffAssignment: true,
  },
  config: {
    defaultActivityDurationMins: 60,
    allowImageAttachments: true,
    requireActivityDescription: false,
    requireVenue: false,
    requireAssignedTeacher: true,
    allowOverlappingActivities: true,
    defaultActivityStatus: 'Planned',
  },
  notifications: {
    onCreate: true,
    onUpdate: false,
    onCancel: true,
    onReminder: true,
    reminderTiming: '1 hour before',
  },
}

export const initialActivities = [
  {
    id: 'ACT-001', branchId: '1', academicYear: '2026-2027', activityName: 'Morning Yoga Session', categoryId: 'cat-sports',
    description: 'Daily yoga and stretching for physical fitness.', activityDate: '2026-11-10', startTime: '07:30', endTime: '08:15',
    venue: 'School Ground', classes: ['Standard I', 'Standard II'], sections: ['A', 'B'], participantType: 'Selected Classes',
    participantIds: ['JH-2026-001', 'JH-2026-006', 'JH-2026-009'], assignedTeacherId: 'emp-6', supportingStaffIds: [],
    imageData: '', instructions: 'Wear comfortable sports attire.', requiredMaterials: 'Yoga mats', remarks: '', status: 'Completed',
  },
  {
    id: 'ACT-002', branchId: '1', academicYear: '2026-2027', activityName: 'Science Experiment Day', categoryId: 'cat-science',
    description: 'Hands-on experiments demonstrating basic science concepts.', activityDate: '2026-11-12', startTime: '10:00', endTime: '11:30',
    venue: 'Science Lab', classes: ['Standard III', 'Standard IV'], sections: ['A'], participantType: 'Selected Sections',
    participantIds: ['JH-2026-003', 'JH-2026-005'], assignedTeacherId: 'emp-4', supportingStaffIds: ['emp-14'],
    imageData: '', instructions: 'Follow lab safety rules.', requiredMaterials: 'Lab kits, notebooks', remarks: 'Great participation.', status: 'Completed',
  },
  {
    id: 'ACT-003', branchId: '1', academicYear: '2026-2027', activityName: 'Children’s Day Celebration', categoryId: 'cat-celebration',
    description: 'Special programs and games for Children’s Day.', activityDate: '2026-11-14', startTime: '09:00', endTime: '12:30',
    venue: 'Main Auditorium', classes: ['LKG', 'UKG', 'Standard I', 'Standard II'], sections: ['A', 'B'], participantType: 'Selected Classes',
    participantIds: ['JH-2026-001', 'JH-2026-002', 'JH-2026-004', 'JH-2026-006', 'JH-2026-008'], assignedTeacherId: 'emp-5', supportingStaffIds: ['emp-15'],
    imageData: '', instructions: 'Students to wear colorful dress.', requiredMaterials: 'Decorations, gifts', remarks: '', status: 'Completed',
  },
  {
    id: 'ACT-004', branchId: '2', academicYear: '2026-2027', activityName: 'Quran Recitation Assembly', categoryId: 'cat-assembly',
    description: 'Weekly assembly with Quran recitation and moral talk.', activityDate: '2026-11-16', startTime: '08:00', endTime: '08:45',
    venue: 'IH Madarasa Prayer Hall', classes: ['Standard I', 'Standard II', 'Standard III'], sections: ['B'], participantType: 'All Students',
    participantIds: ['JH-2026-009', 'JH-2026-010', 'JH-2026-011'], assignedTeacherId: 'emp-7', supportingStaffIds: [],
    imageData: '', instructions: 'Maintain silence and discipline.', requiredMaterials: '', remarks: '', status: 'Ongoing',
  },
  {
    id: 'ACT-005', branchId: '1', academicYear: '2026-2027', activityName: 'Art & Craft Workshop', categoryId: 'cat-arts',
    description: 'Creative craft making using recycled materials.', activityDate: '2026-11-18', startTime: '11:00', endTime: '12:30',
    venue: 'Activity Room', classes: ['LKG', 'UKG'], sections: ['A'], participantType: 'Selected Sections',
    participantIds: ['JH-2026-004', 'JH-2026-008'], assignedTeacherId: 'emp-8', supportingStaffIds: [],
    imageData: '', instructions: 'Bring old newspapers and glue.', requiredMaterials: 'Paper, colors, glue, scissors', remarks: '', status: 'Planned',
  },
  {
    id: 'ACT-006', branchId: '1', academicYear: '2026-2027', activityName: 'Inter-Class Quiz Competition', categoryId: 'cat-competition',
    description: 'General knowledge quiz for upper primary classes.', activityDate: '2026-11-20', startTime: '13:30', endTime: '15:00',
    venue: 'Classroom Block A', classes: ['Standard IV', 'Standard V'], sections: ['A', 'B'], participantType: 'Individual Students',
    participantIds: ['JH-2026-005', 'JH-2026-007', 'JH-2026-012'], assignedTeacherId: 'emp-4', supportingStaffIds: ['emp-3'],
    imageData: '', instructions: 'Teams of two students.', requiredMaterials: 'Buzzers, question sheets', remarks: '', status: 'Planned',
  },
  {
    id: 'ACT-007', branchId: '3', academicYear: '2026-2027', activityName: 'Story Telling Hour', categoryId: 'cat-academic',
    description: 'Interactive storytelling to build language skills.', activityDate: '2026-11-08', startTime: '10:30', endTime: '11:15',
    venue: 'Library Corner', classes: ['LKG', 'UKG'], sections: ['B'], participantType: 'Selected Classes',
    participantIds: ['JH-2026-016', 'JH-2026-017'], assignedTeacherId: 'emp-8', supportingStaffIds: [],
    imageData: '', instructions: '', requiredMaterials: 'Story books', remarks: '', status: 'Completed',
  },
  {
    id: 'ACT-008', branchId: '1', academicYear: '2026-2027', activityName: 'Annual Sports Meet Prep', categoryId: 'cat-sports',
    description: 'Practice sessions and selection trials.', activityDate: '2026-11-22', startTime: '15:30', endTime: '17:00',
    venue: 'Playground', classes: ['Standard III', 'Standard IV', 'Standard V'], sections: ['A', 'B'], participantType: 'Selected Classes',
    participantIds: ['JH-2026-003', 'JH-2026-005', 'JH-2026-007'], assignedTeacherId: 'emp-6', supportingStaffIds: [],
    imageData: '', instructions: 'Bring water bottles.', requiredMaterials: 'Sports equipment', remarks: 'Weather permitting', status: 'Cancelled',
  },
  {
    id: 'ACT-009', branchId: '2', academicYear: '2026-2027', activityName: 'Cultural Dance Practice', categoryId: 'cat-cultural',
    description: 'Practice for upcoming annual day cultural program.', activityDate: '2026-11-25', startTime: '14:00', endTime: '15:30',
    venue: 'Assembly Hall', classes: ['Standard II', 'Standard III'], sections: ['B'], participantType: 'Individual Students',
    participantIds: ['JH-2026-010', 'JH-2026-011'], assignedTeacherId: 'emp-5', supportingStaffIds: [],
    imageData: '', instructions: '', requiredMaterials: 'Music system', remarks: '', status: 'Planned',
  },
  {
    id: 'ACT-010', branchId: '1', academicYear: '2026-2027', activityName: 'Club Activities - Eco Club', categoryId: 'cat-club',
    description: 'Planting saplings and campus cleanliness drive.', activityDate: '2026-11-05', startTime: '09:30', endTime: '11:00',
    venue: 'School Garden', classes: ['Standard I', 'Standard II', 'Standard III'], sections: ['A'], participantType: 'Selected Sections',
    participantIds: ['JH-2026-001', 'JH-2026-003', 'JH-2026-006'], assignedTeacherId: 'emp-4', supportingStaffIds: ['emp-16'],
    imageData: '', instructions: 'Bring gardening gloves if available.', requiredMaterials: 'Saplings, watering cans', remarks: '', status: 'Completed',
  },
]
