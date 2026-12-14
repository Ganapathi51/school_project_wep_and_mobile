import { adminBranches, academicSessions } from './adminData.js'

export const eventBranches = adminBranches.filter((b) => b.id !== 'all')
export const eventAcademicYears = academicSessions.map((s) => s.replace(' (Active)', ''))
export const eventStatuses = ['Upcoming', 'Ongoing', 'Completed', 'Cancelled']

export const initialEventTypes = [
  { id: 'et-1', name: 'Cultural Events', description: 'Cultural programs, performances and celebrations.', status: 'Active', createdAt: '2026-06-10' },
  { id: 'et-2', name: 'Sports Events', description: 'Indoor and outdoor sports meets and competitions.', status: 'Active', createdAt: '2026-06-12' },
  { id: 'et-3', name: 'Academic Events', description: 'Seminars, exhibitions and academic activities.', status: 'Active', createdAt: '2026-06-15' },
  { id: 'et-4', name: 'Annual Day', description: 'Annual day functions and celebrations.', status: 'Active', createdAt: '2026-06-18' },
  { id: 'et-5', name: 'Competitions', description: 'Inter/intra school competitions and contests.', status: 'Active', createdAt: '2026-06-20' },
  { id: 'et-6', name: 'Celebrations', description: 'Festival and special day celebrations.', status: 'Active', createdAt: '2026-06-22' },
  { id: 'et-7', name: 'Workshops', description: 'Skill development and training workshops.', status: 'Active', createdAt: '2026-06-25' },
  { id: 'et-8', name: 'Other Events', description: 'Miscellaneous school events.', status: 'Inactive', createdAt: '2026-06-28' },
]

export const initialEvents = [
  {
    id: 'EVT-001', name: 'Annual Cultural Fest', eventTypeId: 'et-1', branchId: '1', academicYear: '2026-2027',
    description: 'A vibrant showcase of student talents including dance, music and drama.', eventDate: '2026-12-10',
    startTime: '09:00', endTime: '16:00', regStart: '2026-11-15', regEnd: '2026-12-05',
    venue: 'Main Auditorium', address: 'JH School Campus, Lalpet', image: '', organizer: 'Mrs. Laila Fathima',
    contact: '+91 98765 43212', status: 'Upcoming',
  },
  {
    id: 'EVT-002', name: 'Inter-School Sports Meet', eventTypeId: 'et-2', branchId: '1', academicYear: '2026-2027',
    description: 'Athletic competitions with neighboring schools across track and field events.', eventDate: '2026-11-20',
    startTime: '08:00', endTime: '17:00', regStart: '2026-10-20', regEnd: '2026-11-10',
    venue: 'School Playground', address: 'JH School Ground, Lalpet', image: '', organizer: 'Mr. Hamza Farooq',
    contact: '+91 98765 43214', status: 'Upcoming',
  },
  {
    id: 'EVT-003', name: 'Science Exhibition', eventTypeId: 'et-3', branchId: '1', academicYear: '2026-2027',
    description: 'Students present innovative science projects and experiments.', eventDate: '2026-11-16',
    startTime: '10:00', endTime: '14:00', regStart: '', regEnd: '',
    venue: 'Science Lab Block', address: 'Block B, JH School Campus', image: '', organizer: 'Mrs. Ayesha Begum',
    contact: '+91 98765 43211', status: 'Ongoing',
  },
  {
    id: 'EVT-004', name: 'Annual Day Celebration', eventTypeId: 'et-4', branchId: '1', academicYear: '2026-2027',
    description: 'Grand annual day with awards, performances and chief guest address.', eventDate: '2027-02-15',
    startTime: '17:00', endTime: '20:30', regStart: '2027-01-15', regEnd: '2027-02-10',
    venue: 'Main Auditorium', address: 'JH School Campus, Lalpet', image: '', organizer: 'Mr. Mohammed Ashraf',
    contact: '+91 98765 43210', status: 'Upcoming',
  },
  {
    id: 'EVT-005', name: 'Quran Recitation Competition', eventTypeId: 'et-5', branchId: '2', academicYear: '2026-2027',
    description: 'Inter-class Quran recitation and memorization competition.', eventDate: '2026-10-25',
    startTime: '09:30', endTime: '12:30', regStart: '2026-10-01', regEnd: '2026-10-20',
    venue: 'IH Madarasa Prayer Hall', address: 'IH Madarasa Campus, V. Kulakkudi', image: '', organizer: 'Mr. Ibrahim Khalil',
    contact: '+91 98765 43215', status: 'Completed',
  },
  {
    id: 'EVT-006', name: 'Children\'s Day Celebration', eventTypeId: 'et-6', branchId: '1', academicYear: '2026-2027',
    description: 'Fun activities, games and gifts for all students.', eventDate: '2026-11-14',
    startTime: '09:00', endTime: '13:00', regStart: '', regEnd: '',
    venue: 'School Campus', address: 'JH School Campus, Lalpet', image: '', organizer: 'Mrs. Sara Banu',
    contact: '+91 98765 43216', status: 'Completed',
  },
  {
    id: 'EVT-007', name: 'Teacher Training Workshop', eventTypeId: 'et-7', branchId: '1', academicYear: '2026-2027',
    description: 'Professional development workshop on modern teaching methodologies.', eventDate: '2026-09-05',
    startTime: '09:00', endTime: '15:00', regStart: '2026-08-20', regEnd: '2026-09-01',
    venue: 'Conference Room', address: 'Admin Block, JH School', image: '', organizer: 'Admin Office',
    contact: '+91 98765 43200', status: 'Completed',
  },
  {
    id: 'EVT-008', name: 'Independence Day Program', eventTypeId: 'et-6', branchId: '3', academicYear: '2026-2027',
    description: 'Flag hoisting and patriotic cultural program.', eventDate: '2026-08-15',
    startTime: '08:00', endTime: '10:30', regStart: '', regEnd: '',
    venue: 'RAHA Foundation Ground', address: 'RAHA Foundation Campus', image: '', organizer: 'Campus Coordinator',
    contact: '+91 98765 43220', status: 'Cancelled',
  },
]
