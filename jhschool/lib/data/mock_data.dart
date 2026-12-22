import 'package:flutter/material.dart';
import '../models/models.dart';

const List<Institution> mockInstitutions = [
  Institution(
    id: 'jh-school',
    branchId: '1',
    name: 'JH SCHOOL',
    subtitle: 'Excellence in Education',
    arabicMotto: 'رَبِّ زِدْنِي عِلْمًا',
    themeColor: 0xFF1765B5,
    iconType: 'school',
    badgeText: 'J.H. NURSERY & PRIMARY SCHOOL, V.KULAKKUDI',
    established: '2010',
    location: 'V.Kulakkudi, Tamil Nadu',
  ),
  Institution(
    id: 'ih-institution',
    branchId: '2',
    name: 'IH INSTITUTION',
    subtitle: 'Knowledge. Discipline. Success',
    arabicMotto: 'اطلبوا العلم من المهد إلى اللحد',
    themeColor: 0xFF0E8388,
    iconType: 'institution',
    badgeText: 'I.H. HIGHER SECONDARY ACADEMY',
    established: '2015',
    location: 'Kulakkudi Campus',
  ),
  Institution(
    id: 'raha-madarasa',
    branchId: '3',
    name: 'RAHA MADARASA',
    subtitle: 'Faith. Knowledge. Character',
    arabicMotto: 'خَيْرُكُمْ مَنْ تَعَلَّمَ الْقُرْآنَ وَعَلَّمَهُ',
    themeColor: 0xFFEA580C,
    iconType: 'madarasa',
    badgeText: 'RAHA ISLAMIC ARABIC COLLEGE & MADARASA',
    established: '2008',
    location: 'V.Kulakkudi',
  ),
];

const StudentProfile mockStudentThalha = StudentProfile(
  id: 'stu-001',
  name: 'THALHA',
  gender: 'Male',
  avatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=250&auto=format&fit=crop&q=80',
  attendanceRate: 97.0,
  attendanceStatus: 'Present',
  registerNo: '2024-UKG-024',
  admissionDate: '12 June 2023',
  branch: 'V.Kulakkudi Main Branch',
  className: 'UKG',
  section: 'ZAHRA',
  category: 'Regular Day Scholar',
  feesGroup: 'General Fees Group 2024-25',
  bloodGroup: 'O+',
  dateOfBirth: '14/05/2020',
  religionCaste: 'Muslim, BCM',
  mobileNo: '+91 9876543210',
  email: 'thalha.parent@gmail.com',
  permanentAddress: '12/4 East Street, V.Kulakkudi, Pudukkottai District, TN - 622501',
  parentName: 'Mohamed Rafiq',
  parentContact: '+91 9876543210',
  rollNo: 24,
);

const TeacherProfile mockTeacherFazullah = TeacherProfile(
  id: 'tch-123456',
  name: 'FAZULLAH',
  employeeId: 'ID:123456',
  designation: 'Class Teacher & Senior Academic In-charge',
  classAssigned: 'UKG',
  sectionAssigned: 'ZAHRA',
  mobileNo: '9876543210',
  email: 'fazullah.teacher@jhschool.edu',
  institution: 'JH School',
  avatar: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=250&auto=format&fit=crop&q=80',
  subjects: ['Mathematics', 'Arabic', 'Islamic Studies', 'Value Education'],
);

const AdminProfile mockAdminBasheer = AdminProfile(
  name: 'Basheer Ahmed',
  roleTitle: 'Super Admin',
  email: 'admin.basheer@jhschool.edu',
  phone: '+91 9443210987',
  avatar: 'https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?w=250&auto=format&fit=crop&q=80',
);

const StudentStrength mockStudentStrength = StudentStrength(
  male: 620,
  female: 628,
  total: 1248,
);

const FeeStats mockFeeStats = FeeStats(
  totalFees: '20,28,000',
  collectedFees: '10,14,000',
  pendingFees: '10,14,000',
  totalStudents: 1248,
);

class InstitutionAdminStats {
  final int students;
  final String studentsTrend;
  final int teachers;
  final String teachersTrend;
  final int parents;
  final String parentsTrend;
  final int staff;
  final String staffTrend;
  final String totalFees;
  final String collectedFees;
  final String pendingFees;
  final int feePercent;
  final int attendancePercent;
  final int presentCount;
  final int absentCount;
  final int totalCount;
  final List<AdminRecentActivity> activities;

  const InstitutionAdminStats({
    required this.students,
    required this.studentsTrend,
    required this.teachers,
    required this.teachersTrend,
    required this.parents,
    required this.parentsTrend,
    required this.staff,
    required this.staffTrend,
    required this.totalFees,
    required this.collectedFees,
    required this.pendingFees,
    required this.feePercent,
    required this.attendancePercent,
    required this.presentCount,
    required this.absentCount,
    required this.totalCount,
    required this.activities,
  });
}

class AdminRecentActivity {
  final String title;
  final String time;
  final String type; // 'admission', 'attendance', 'fees', 'event'

  const AdminRecentActivity({
    required this.title,
    required this.time,
    required this.type,
  });
}

class AdminStudentItem {
  final String id;
  final String name;
  final String admissionNo;
  final String rollNo;
  final String className;
  final String section;
  final String? classId;
  final String? sectionId;
  final String branchId;
  final String branchCode;
  final String academicYear;
  final String gender;
  final String dob;
  final int age;
  final String parentName;
  final String phone;
  final String email;
  final String address;
  final String status;
  final String accountStatus;
  final String avatar;
  final String rawPhoto;
  final double attendanceRate;
  final String feesStatus;

  const AdminStudentItem({
    required this.id,
    required this.name,
    required this.admissionNo,
    this.rollNo = '',
    required this.className,
    required this.section,
    this.classId,
    this.sectionId,
    this.branchId = '1',
    this.branchCode = '',
    this.academicYear = '2026-2027',
    required this.gender,
    required this.dob,
    required this.age,
    required this.parentName,
    required this.phone,
    required this.email,
    required this.address,
    this.status = 'Active',
    this.accountStatus = 'Active',
    required this.avatar,
    this.rawPhoto = '',
    this.attendanceRate = 96.5,
    this.feesStatus = 'Paid',
  });
}

const List<AdminStudentItem> mockAdminStudentsList = [
  AdminStudentItem(
    id: 'adm-001',
    name: 'Arshad Ali',
    admissionNo: 'ADM001234',
    className: 'Class 6',
    section: 'A',
    gender: 'Male',
    dob: '12 Mar 2014',
    age: 12,
    parentName: 'Mohamed Ali',
    phone: '+91 98765 43210',
    email: 'arshad.parent@gmail.com',
    address: 'No. 12, Main Street, Karur',
    status: 'Active',
    avatar: 'https://images.unsplash.com/photo-1544717305-2782549b5136?w=250&auto=format&fit=crop&q=80',
    attendanceRate: 97.2,
    feesStatus: 'Paid',
  ),
  AdminStudentItem(
    id: 'adm-002',
    name: 'Aisha Fathima',
    admissionNo: 'ADM001235',
    className: 'Class 6',
    section: 'A',
    gender: 'Female',
    dob: '18 Jul 2014',
    age: 12,
    parentName: 'Farooq Ahmed',
    phone: '+91 98765 43211',
    email: 'aisha.parent@gmail.com',
    address: '45 Mosque Lane, Kulakkudi',
    status: 'Active',
    avatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=250&auto=format&fit=crop&q=80',
    attendanceRate: 98.5,
    feesStatus: 'Paid',
  ),
  AdminStudentItem(
    id: 'adm-003',
    name: 'Mohamed Riyan',
    admissionNo: 'ADM001236',
    className: 'Class 7',
    section: 'B',
    gender: 'Male',
    dob: '25 Jan 2013',
    age: 13,
    parentName: 'Abdul Riyan',
    phone: '+91 98765 43212',
    email: 'riyan.parent@gmail.com',
    address: '8 North Street, Karur',
    status: 'Active',
    avatar: 'https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?w=250&auto=format&fit=crop&q=80',
    attendanceRate: 95.0,
    feesStatus: 'Partial',
  ),
  AdminStudentItem(
    id: 'adm-004',
    name: 'Thalha',
    admissionNo: '2024-UKG-024',
    className: 'UKG',
    section: 'ZAHRA',
    gender: 'Male',
    dob: '14 May 2020',
    age: 5,
    parentName: 'Mohamed Rafiq',
    phone: '+91 98765 43210',
    email: 'thalha.parent@gmail.com',
    address: '12/4 East Street, V.Kulakkudi',
    status: 'Active',
    avatar: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=250&auto=format&fit=crop&q=80',
    attendanceRate: 97.0,
    feesStatus: 'Paid',
  ),
  AdminStudentItem(
    id: 'adm-005',
    name: 'Aaliyah Mariyam',
    admissionNo: '2024-UKG-018',
    className: 'UKG',
    section: 'ZAHRA',
    gender: 'Female',
    dob: '19 Sep 2020',
    age: 5,
    parentName: 'Syed Ibrahim',
    phone: '+91 98765 43215',
    email: 'aaliyah.parent@gmail.com',
    address: '7 Garden Road, Karur',
    status: 'Active',
    avatar: 'https://images.unsplash.com/photo-1517841905240-472988babdf9?w=250&auto=format&fit=crop&q=80',
    attendanceRate: 98.0,
    feesStatus: 'Paid',
  ),
  AdminStudentItem(
    id: 'adm-006',
    name: 'Fazullah',
    admissionNo: '2024-UKG-012',
    className: 'UKG',
    section: 'ZAHRA',
    gender: 'Male',
    dob: '02 Feb 2020',
    age: 5,
    parentName: 'Hameed Khan',
    phone: '+91 98765 43214',
    email: 'fazullah.parent@gmail.com',
    address: '14 West Street, Kulakkudi',
    status: 'Active',
    avatar: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=250&auto=format&fit=crop&q=80',
    attendanceRate: 92.5,
    feesStatus: 'Pending',
  ),
  AdminStudentItem(
    id: 'adm-007',
    name: 'Mohamed Bilal',
    admissionNo: '2024-UKG-031',
    className: 'UKG',
    section: 'MARYAM',
    gender: 'Male',
    dob: '10 Nov 2020',
    age: 5,
    parentName: 'Nazeer Ahmed',
    phone: '+91 98765 43216',
    email: 'bilal.parent@gmail.com',
    address: '21 Bazaar Street, V.Kulakkudi',
    status: 'Active',
    avatar: 'https://images.unsplash.com/photo-1539571696357-5a69c17a67c6?w=250&auto=format&fit=crop&q=80',
    attendanceRate: 95.8,
    feesStatus: 'Paid',
  ),
  AdminStudentItem(
    id: 'adm-008',
    name: 'Sara Banu',
    admissionNo: 'ADM001240',
    className: 'Class 8',
    section: 'A',
    gender: 'Female',
    dob: '05 Jun 2012',
    age: 14,
    parentName: 'Anwar Hussain',
    phone: '+91 98765 43217',
    email: 'sara.parent@gmail.com',
    address: '30 South Cross, Karur',
    status: 'Active',
    avatar: 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=250&auto=format&fit=crop&q=80',
    attendanceRate: 99.0,
    feesStatus: 'Paid',
  ),
];

class AdminTeacherItem {
  final String id;
  final String name;
  final String teacherId;
  final String subject;
  final String classes;
  final String status; // 'Active', 'On Leave', 'Inactive'
  final String avatar;
  final String phone;
  final String email;
  final String qualification;
  final String experience;

  const AdminTeacherItem({
    required this.id,
    required this.name,
    required this.teacherId,
    required this.subject,
    required this.classes,
    this.status = 'Active',
    required this.avatar,
    this.phone = '+91 98765 12345',
    this.email = 'teacher@jhschool.com',
    this.qualification = 'M.Sc., B.Ed.',
    this.experience = '8+ Years',
  });
}

const List<AdminTeacherItem> mockAdminTeachersList = [
  AdminTeacherItem(
    id: 'tch-001',
    name: 'Mohamed Rafiq',
    teacherId: 'TCH001',
    subject: 'Mathematics',
    classes: 'Classes: 8, 9, 10',
    status: 'Active',
    avatar: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=250&auto=format&fit=crop&q=80',
    phone: '+91 98765 11001',
    email: 'rafiq.maths@jhschool.com',
    qualification: 'M.Sc. Mathematics, B.Ed.',
    experience: '10+ Years',
  ),
  AdminTeacherItem(
    id: 'tch-002',
    name: 'Aisha Parveen',
    teacherId: 'TCH002',
    subject: 'English',
    classes: 'Classes: 6, 7, 8',
    status: 'Active',
    avatar: 'https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?w=250&auto=format&fit=crop&q=80',
    phone: '+91 98765 11002',
    email: 'aisha.english@jhschool.com',
    qualification: 'M.A. English, B.Ed.',
    experience: '6+ Years',
  ),
  AdminTeacherItem(
    id: 'tch-003',
    name: 'Abdul Kareem',
    teacherId: 'TCH003',
    subject: 'Science',
    classes: 'Classes: 9, 10',
    status: 'On Leave',
    avatar: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=250&auto=format&fit=crop&q=80',
    phone: '+91 98765 11003',
    email: 'kareem.science@jhschool.com',
    qualification: 'M.Sc. Physics, M.Ed.',
    experience: '9+ Years',
  ),
  AdminTeacherItem(
    id: 'tch-004',
    name: 'Mrs. Lakshmi',
    teacherId: 'TCH004',
    subject: 'Mathematics',
    classes: 'Classes: 6, 7',
    status: 'Active',
    avatar: 'https://images.unsplash.com/photo-1544005313-94ddf0286df2?w=250&auto=format&fit=crop&q=80',
    phone: '+91 98765 11004',
    email: 'lakshmi.maths@jhschool.com',
    qualification: 'M.Sc., B.Ed.',
    experience: '8+ Years',
  ),
  AdminTeacherItem(
    id: 'tch-005',
    name: 'Mr. Kumar',
    teacherId: 'TCH005',
    subject: 'Science',
    classes: 'Classes: 6, 8',
    status: 'Active',
    avatar: 'https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?w=250&auto=format&fit=crop&q=80',
    phone: '+91 98765 11005',
    email: 'kumar.science@jhschool.com',
    qualification: 'M.Sc. Chemistry, B.Ed.',
    experience: '7+ Years',
  ),
  AdminTeacherItem(
    id: 'tch-006',
    name: 'Mrs. Priya',
    teacherId: 'TCH006',
    subject: 'English',
    classes: 'Classes: 1 - 5',
    status: 'Active',
    avatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=250&auto=format&fit=crop&q=80',
    phone: '+91 98765 11006',
    email: 'priya.english@jhschool.com',
    qualification: 'B.A. English, D.T.Ed.',
    experience: '5+ Years',
  ),
  AdminTeacherItem(
    id: 'tch-007',
    name: 'Mr. Ramesh',
    teacherId: 'TCH007',
    subject: 'Social Science',
    classes: 'Classes: 6 - 10',
    status: 'Active',
    avatar: 'https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?w=250&auto=format&fit=crop&q=80',
    phone: '+91 98765 11007',
    email: 'ramesh.social@jhschool.com',
    qualification: 'M.A. History, B.Ed.',
    experience: '12+ Years',
  ),
  AdminTeacherItem(
    id: 'tch-008',
    name: 'Mrs. Revathi',
    teacherId: 'TCH008',
    subject: 'Tamil',
    classes: 'Classes: 1 - 10',
    status: 'Active',
    avatar: 'https://images.unsplash.com/photo-1580489944761-15a19d654956?w=250&auto=format&fit=crop&q=80',
    phone: '+91 98765 11008',
    email: 'revathi.tamil@jhschool.com',
    qualification: 'M.A. Tamil, B.Ed.',
    experience: '11+ Years',
  ),
];

class AdminReportItem {
  final String id;
  final String title;
  final String description;
  final String category; // 'Academic', 'Students', 'Teachers', 'Finance'
  final IconData icon;
  final int iconColor;
  final int bgColor;

  const AdminReportItem({
    required this.id,
    required this.title,
    required this.description,
    required this.category,
    required this.icon,
    required this.iconColor,
    required this.bgColor,
  });
}

const List<AdminReportItem> mockAdminReportsList = [
  AdminReportItem(
    id: 'rep-001',
    title: 'Class Report',
    description: 'Class-wise performance and summary',
    category: 'Academic',
    icon: Icons.bar_chart_rounded,
    iconColor: 0xFF0284C7,
    bgColor: 0xFFE0F2FE,
  ),
  AdminReportItem(
    id: 'rep-002',
    title: 'Result Report',
    description: 'Term-wise exam and mark details',
    category: 'Academic',
    icon: Icons.stars_rounded,
    iconColor: 0xFF16A34A,
    bgColor: 0xFFDCFCE7,
  ),
  AdminReportItem(
    id: 'rep-003',
    title: 'Subject Report',
    description: 'Subject-wise analysis and performance',
    category: 'Academic',
    icon: Icons.pie_chart_rounded,
    iconColor: 0xFF9333EA,
    bgColor: 0xFFF3E8FF,
  ),
  AdminReportItem(
    id: 'rep-004',
    title: 'Attendance Report',
    description: 'Student and class attendance summary',
    category: 'Students',
    icon: Icons.calendar_month_rounded,
    iconColor: 0xFF0D9488,
    bgColor: 0xFFCCFBF1,
  ),
  AdminReportItem(
    id: 'rep-005',
    title: 'Student Report',
    description: 'Admission, strength and status details',
    category: 'Students',
    icon: Icons.groups_rounded,
    iconColor: 0xFF2563EB,
    bgColor: 0xFFDBEAFE,
  ),
  AdminReportItem(
    id: 'rep-006',
    title: 'Teacher Report',
    description: 'Teacher details, workload and attendance',
    category: 'Teachers',
    icon: Icons.school_rounded,
    iconColor: 0xFFD97706,
    bgColor: 0xFFFEF3C7,
  ),
  AdminReportItem(
    id: 'rep-007',
    title: 'Academic Summary',
    description: 'Overall academic performance and insights',
    category: 'Academic',
    icon: Icons.assessment_rounded,
    iconColor: 0xFFE11D48,
    bgColor: 0xFFFFE4E6,
  ),
  AdminReportItem(
    id: 'rep-008',
    title: 'Fee Collection Report',
    description: 'Term-wise fee collection and pending dues',
    category: 'Finance',
    icon: Icons.account_balance_wallet_rounded,
    iconColor: 0xFF059669,
    bgColor: 0xFFD1FAE5,
  ),
];

const Map<String, InstitutionAdminStats> mockInstitutionAdminStats = {
  'jh-school': InstitutionAdminStats(
    students: 1248,
    studentsTrend: '↑ +2.8%',
    teachers: 48,
    teachersTrend: '↑ +4.3%',
    parents: 1102,
    parentsTrend: '↑ +1.9%',
    staff: 22,
    staffTrend: '↑ +0.0%',
    totalFees: '20,28,000',
    collectedFees: '10,14,000',
    pendingFees: '10,14,000',
    feePercent: 50,
    attendancePercent: 92,
    presentCount: 1148,
    absentCount: 100,
    totalCount: 1248,
    activities: [
      AdminRecentActivity(
        title: 'New student admission – Arshad Ali (Class 6)',
        time: 'Today, 10:24 AM',
        type: 'admission',
      ),
      AdminRecentActivity(
        title: 'Attendance updated for Class 10',
        time: 'Today, 09:45 AM',
        type: 'attendance',
      ),
      AdminRecentActivity(
        title: 'Fee payment received – ₹ 12,000',
        time: 'Today, 08:32 AM',
        type: 'fees',
      ),
    ],
  ),
  'ih-institution': InstitutionAdminStats(
    students: 890,
    studentsTrend: '↑ +3.5%',
    teachers: 36,
    teachersTrend: '↑ +2.1%',
    parents: 840,
    parentsTrend: '↑ +2.4%',
    staff: 18,
    staffTrend: '↑ +0.0%',
    totalFees: '16,50,000',
    collectedFees: '11,55,000',
    pendingFees: '4,95,000',
    feePercent: 70,
    attendancePercent: 95,
    presentCount: 845,
    absentCount: 45,
    totalCount: 890,
    activities: [
      AdminRecentActivity(
        title: 'New student admission – Farhan Akhtar (Class 8)',
        time: 'Today, 11:15 AM',
        type: 'admission',
      ),
      AdminRecentActivity(
        title: 'Science laboratory inspection completed',
        time: 'Today, 10:00 AM',
        type: 'event',
      ),
      AdminRecentActivity(
        title: 'Fee payment received – ₹ 18,500',
        time: 'Today, 09:10 AM',
        type: 'fees',
      ),
    ],
  ),
  'raha-madarasa': InstitutionAdminStats(
    students: 460,
    studentsTrend: '↑ +4.1%',
    teachers: 24,
    teachersTrend: '↑ +5.0%',
    parents: 430,
    parentsTrend: '↑ +3.2%',
    staff: 12,
    staffTrend: '↑ +0.0%',
    totalFees: '8,20,000',
    collectedFees: '6,97,000',
    pendingFees: '1,23,000',
    feePercent: 85,
    attendancePercent: 96,
    presentCount: 442,
    absentCount: 18,
    totalCount: 460,
    activities: [
      AdminRecentActivity(
        title: 'Hifz completion ceremony scheduled for Sunday',
        time: 'Today, 10:30 AM',
        type: 'event',
      ),
      AdminRecentActivity(
        title: 'Quran recitation assessment Class 4 completed',
        time: 'Today, 09:15 AM',
        type: 'attendance',
      ),
      AdminRecentActivity(
        title: 'Donation & Fee collection – ₹ 25,000',
        time: 'Today, 08:45 AM',
        type: 'fees',
      ),
    ],
  ),
};

const List<DayAttendance> mockWeeklyAttendance = [
  DayAttendance(day: 'Monday', percentage: 95, isPresent: true),
  DayAttendance(day: 'Tuesday', percentage: 98, isPresent: true),
  DayAttendance(day: 'Wednesday', percentage: 92, isPresent: true),
  DayAttendance(day: 'Thursday', percentage: 97, isPresent: true),
  DayAttendance(day: 'Friday', percentage: 99, isPresent: true),
  DayAttendance(day: 'Saturday', percentage: 89, isPresent: false),
];

const List<HomeworkItem> mockHomeworkList = [
  HomeworkItem(
    id: 'hw-1',
    subjectNumber: 1,
    subject: 'Maths',
    title: 'Addition & Number Bonds',
    description: 'Complete workbook practice problems on page 24-26. Count and color matching blocks.',
    assignedClass: 'UKG - ZAHRA',
    section: 'ZAHRA',
    dueDate: 'Tomorrow, 09:00 AM',
    assignedDate: '24 May 2025',
    status: 'Pending',
    iconType: 'maths',
  ),
  HomeworkItem(
    id: 'hw-2',
    subjectNumber: 2,
    subject: 'Arabic',
    title: 'Huroof Calligraphy Letters',
    description: 'Practice writing Arabic alphabets from Alif to Yaa with proper Tashkeel symbols.',
    assignedClass: 'UKG - ZAHRA',
    section: 'ZAHRA',
    dueDate: '28 May 2025',
    assignedDate: '24 May 2025',
    status: 'Submitted',
    iconType: 'arabic',
  ),
  HomeworkItem(
    id: 'hw-3',
    subjectNumber: 3,
    subject: 'Science',
    title: 'Plant Parts & Leaves Coloring',
    description: 'Identify root, stem, leaf and flower in the activity sheet and write 3 plant names.',
    assignedClass: 'UKG - ZAHRA',
    section: 'ZAHRA',
    dueDate: '29 May 2025',
    assignedDate: '25 May 2025',
    status: 'Pending',
    iconType: 'science',
  ),
  HomeworkItem(
    id: 'hw-4',
    subjectNumber: 4,
    subject: 'English',
    title: 'Rhyming Words & Phonics',
    description: 'Read the poem aloud 3 times and write 5 pairs of rhyming words in 4-line notebook.',
    assignedClass: 'UKG - ZAHRA',
    section: 'ZAHRA',
    dueDate: '30 May 2025',
    assignedDate: '25 May 2025',
    status: 'Submitted',
    iconType: 'english',
  ),
];

const ExamResult mockExamResult = ExamResult(
  id: 'ex-001',
  studentId: 'stu-001',
  studentName: 'THALHA',
  examName: 'Annual Examination 2024-25',
  academicYear: '2024 - 2025',
  dateOfResults: '15 May 2025',
  overallGrade: 'A+',
  percentage: 95,
  rank: '2nd Rank',
  totalStudents: 42,
  subjectMarks: [
    SubjectMark(subject: 'Arabic & Quran', code: 'ARB101', mark: 98, maxMark: 100, colorHex: 0xFF10B981),
    SubjectMark(subject: 'Mathematics', code: 'MAT102', mark: 96, maxMark: 100, colorHex: 0xFF3B82F6),
    SubjectMark(subject: 'English & Rhymes', code: 'ENG103', mark: 92, maxMark: 100, colorHex: 0xFFF59E0B),
    SubjectMark(subject: 'General Science', code: 'SCI104', mark: 94, maxMark: 100, colorHex: 0xFF8B5CF6),
    SubjectMark(subject: 'Islamic Moral Values', code: 'ISL105', mark: 97, maxMark: 100, colorHex: 0xFFEC4899),
  ],
);

const List<TimetablePeriod> mockTimetable = [
  TimetablePeriod(time: '09:00 - 09:45 AM', mon: 'Arabic', tue: 'Maths', wed: 'English', thu: 'Arabic', fri: 'Quran', sat: 'Drawing'),
  TimetablePeriod(time: '09:45 - 10:30 AM', mon: 'Maths', tue: 'English', wed: 'Arabic', thu: 'Maths', fri: 'Islamic Moral', sat: 'Games'),
  TimetablePeriod(time: '10:45 - 11:30 AM', mon: 'Rhymes', tue: 'General Sci', wed: 'Story', thu: 'Rhymes', fri: 'Arabic', sat: 'Activity'),
  TimetablePeriod(time: '11:30 - 12:15 PM', mon: 'Drawing', tue: 'Quran', wed: 'Maths', thu: 'Science', fri: 'Maths', sat: 'Crafts'),
  TimetablePeriod(time: '01:00 - 01:45 PM', mon: 'Story Time', tue: 'Rhymes', wed: 'Writing', thu: 'Islamic Moral', fri: 'General Sci', sat: 'Library'),
  TimetablePeriod(time: '01:45 - 02:30 PM', mon: 'Physical Ed', tue: 'Drawing', wed: 'Activity', thu: 'English', fri: 'Rhymes', sat: 'Review'),
];

const List<DailyActivityItem> mockDailyActivities = [
  DailyActivityItem(
    id: 'act-1',
    date: 'Today, 26 May',
    activity: 'Morning Assembly & Dua',
    status: 'Participated',
    remarks: 'Recited Surah Fatiha with clear pronunciation during assembly.',
    score: 'Excellent',
  ),
  DailyActivityItem(
    id: 'act-2',
    date: 'Today, 26 May',
    activity: 'Arabic Huroof Practice',
    status: 'Completed',
    remarks: 'Practiced alphabet stroke writing from Alif to Jeem.',
    score: '9/10',
  ),
  DailyActivityItem(
    id: 'act-3',
    date: 'Yesterday, 25 May',
    activity: 'Maths Number Blocks Game',
    status: 'Participated',
    remarks: 'Active participation in group blocks addition activity.',
    score: 'Very Good',
  ),
  DailyActivityItem(
    id: 'act-4',
    date: '24 May 2025',
    activity: 'English Phonics Rhyme',
    status: 'Completed',
    remarks: 'Memorized Baa Baa Black Sheep phonics verse.',
    score: '10/10',
  ),
];

const List<Reminder> mockReminders = [
  Reminder(
    id: 'rem-1',
    title: 'Parents Teachers Meeting',
    date: '28 May 2025',
    time: '10:00 AM',
    subtitle: 'Annual General Assembly in the Main Auditorium',
    iconType: 'calendar',
  ),
  Reminder(
    id: 'rem-2',
    title: 'Science Fair Project Display',
    date: '02 June 2025',
    time: '11:30 AM',
    subtitle: 'Submission of plant lifecycle charts',
    iconType: 'book',
  ),
];

final List<NotificationItem> mockNotifications = [
  NotificationItem(
    id: 'notif-1',
    title: 'New Homework Assigned',
    message: 'Teacher Fazullah assigned Maths & Arabic worksheets.',
    time: '10 mins ago',
    type: 'homework',
    isRead: false,
  ),
  NotificationItem(
    id: 'notif-2',
    title: 'Annual Exam Marksheet Published',
    message: 'Final term results have been announced. Thalha secured A+ grade!',
    time: '2 hours ago',
    type: 'exam',
    isRead: false,
  ),
  NotificationItem(
    id: 'notif-3',
    title: 'Fee Receipt Confirmation',
    message: 'Term 1 tuition fee ₹18,000 received with thanks.',
    time: '1 day ago',
    type: 'fee',
    isRead: true,
  ),
  NotificationItem(
    id: 'notif-4',
    title: 'Parents Meeting Reminder',
    message: 'Upcoming assembly scheduled for 28 May 10:00 AM.',
    time: '2 days ago',
    type: 'meeting',
    isRead: true,
  ),
];