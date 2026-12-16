enum UserRole { student, teacher, admin }

UserRole userRoleFromApi(String? rawRole) {
  switch ((rawRole ?? '').trim().toLowerCase()) {
    case 'super_admin':
    case 'superadmin':
    case 'admin':
      return UserRole.admin;
    case 'teacher':
      return UserRole.teacher;
    case 'student':
    default:
      return UserRole.student;
  }
}

class AuthUser {
  final int id;
  final String email;
  final String rawRole;
  final UserRole role;
  final String displayName;
  final String branchId;
  final String? employeeId;
  final String? studentId;

  const AuthUser({
    required this.id,
    required this.email,
    required this.rawRole,
    required this.role,
    required this.displayName,
    required this.branchId,
    this.employeeId,
    this.studentId,
  });

  bool get isSuperAdmin =>
      rawRole.trim().toLowerCase() == 'super_admin' ||
      rawRole.trim().toLowerCase() == 'superadmin';

  factory AuthUser.fromJson(Map<String, dynamic> json) {
    final rawRole = (json['role'] ?? 'student').toString();
    return AuthUser(
      id: (json['id'] as num?)?.toInt() ?? 0,
      email: (json['email'] ?? '').toString(),
      rawRole: rawRole,
      role: userRoleFromApi(rawRole),
      displayName: (json['displayName'] ?? json['email'] ?? '').toString(),
      branchId: (json['branchId'] ?? '1').toString(),
      employeeId: json['employeeId']?.toString(),
      studentId: json['studentId']?.toString(),
    );
  }

  Map<String, dynamic> toJson() => {
        'id': id,
        'email': email,
        'role': rawRole,
        'displayName': displayName,
        'branchId': branchId,
        'employeeId': employeeId,
        'studentId': studentId,
      };
}

class Institution {
  final String id;
  final String branchId;
  final String name;
  final String subtitle;
  final String arabicMotto;
  final int themeColor;
  final String iconType;
  final String badgeText;
  final String established;
  final String location;

  const Institution({
    required this.id,
    this.branchId = '1',
    required this.name,
    required this.subtitle,
    required this.arabicMotto,
    required this.themeColor,
    required this.iconType,
    required this.badgeText,
    required this.established,
    required this.location,
  });
}

class StudentProfile {
  final String id;
  final String name;
  final String gender;
  final String avatar;
  final double attendanceRate;
  final String attendanceStatus;
  final String registerNo;
  final String admissionDate;
  final String branch;
  final String className;
  final String section;
  final String category;
  final String feesGroup;
  final String bloodGroup;
  final String dateOfBirth;
  final String religionCaste;
  final String mobileNo;
  final String email;
  final String permanentAddress;
  final String parentName;
  final String parentContact;
  final int rollNo;

  const StudentProfile({
    required this.id,
    required this.name,
    required this.gender,
    required this.avatar,
    required this.attendanceRate,
    required this.attendanceStatus,
    required this.registerNo,
    required this.admissionDate,
    required this.branch,
    required this.className,
    required this.section,
    required this.category,
    required this.feesGroup,
    required this.bloodGroup,
    required this.dateOfBirth,
    required this.religionCaste,
    required this.mobileNo,
    required this.email,
    required this.permanentAddress,
    required this.parentName,
    required this.parentContact,
    required this.rollNo,
  });
}

class TeacherProfile {
  final String id;
  final String name;
  final String employeeId;
  final String designation;
  final String classAssigned;
  final String sectionAssigned;
  final String mobileNo;
  final String email;
  final String institution;
  final String avatar;
  final List<String> subjects;

  const TeacherProfile({
    required this.id,
    required this.name,
    required this.employeeId,
    required this.designation,
    required this.classAssigned,
    required this.sectionAssigned,
    required this.mobileNo,
    required this.email,
    required this.institution,
    required this.avatar,
    required this.subjects,
  });
}

class AdminProfile {
  final String name;
  final String roleTitle;
  final String email;
  final String phone;
  final String avatar;

  const AdminProfile({
    required this.name,
    required this.roleTitle,
    required this.email,
    required this.phone,
    required this.avatar,
  });
}

class DailyActivityItem {
  final String id;
  final String date;
  final String activity;
  final String status;
  final String remarks;
  final String? score;

  const DailyActivityItem({
    required this.id,
    required this.date,
    required this.activity,
    required this.status,
    required this.remarks,
    this.score,
  });
}

class HomeworkItem {
  final String id;
  final int subjectNumber;
  final String subject;
  final String title;
  final String description;
  final String assignedClass;
  final String section;
  final String dueDate;
  final String assignedDate;
  final String status;
  final String iconType;

  const HomeworkItem({
    required this.id,
    required this.subjectNumber,
    required this.subject,
    required this.title,
    required this.description,
    required this.assignedClass,
    required this.section,
    required this.dueDate,
    required this.assignedDate,
    required this.status,
    required this.iconType,
  });
}

class SubjectMark {
  final String subject;
  final String code;
  final int mark;
  final int maxMark;
  final int colorHex;

  const SubjectMark({
    required this.subject,
    required this.code,
    required this.mark,
    required this.maxMark,
    required this.colorHex,
  });

  double get percentage => (mark / maxMark) * 100;
}

class ExamResult {
  final String id;
  final String studentId;
  final String studentName;
  final String examName;
  final String academicYear;
  final String dateOfResults;
  final String overallGrade;
  final int percentage;
  final String rank;
  final int totalStudents;
  final List<SubjectMark> subjectMarks;

  const ExamResult({
    required this.id,
    required this.studentId,
    required this.studentName,
    required this.examName,
    required this.academicYear,
    required this.dateOfResults,
    required this.overallGrade,
    required this.percentage,
    required this.rank,
    required this.totalStudents,
    required this.subjectMarks,
  });
}

class TimetablePeriod {
  final String time;
  final String mon;
  final String tue;
  final String wed;
  final String thu;
  final String fri;
  final String sat;

  const TimetablePeriod({
    required this.time,
    required this.mon,
    required this.tue,
    required this.wed,
    required this.thu,
    required this.fri,
    required this.sat,
  });
}

class DayAttendance {
  final String day;
  final int percentage;
  final bool isPresent;

  const DayAttendance({
    required this.day,
    required this.percentage,
    required this.isPresent,
  });
}

class Reminder {
  final String id;
  final String title;
  final String date;
  final String time;
  final String subtitle;
  final String iconType;

  const Reminder({
    required this.id,
    required this.title,
    required this.date,
    required this.time,
    required this.subtitle,
    required this.iconType,
  });
}

class NotificationItem {
  final String id;
  final String title;
  final String message;
  final String time;
  final String type;
  final String category;
  final String soundPreset;
  final String customSoundName;
  bool isRead;

  NotificationItem({
    required this.id,
    required this.title,
    required this.message,
    required this.time,
    required this.type,
    this.category = 'general',
    this.soundPreset = '',
    this.customSoundName = '',
    this.isRead = false,
  });
}

class FeeStats {
  final String totalFees;
  final String collectedFees;
  final String pendingFees;
  final int totalStudents;

  const FeeStats({
    required this.totalFees,
    required this.collectedFees,
    required this.pendingFees,
    required this.totalStudents,
  });
}

class StudentStrength {
  final int male;
  final int female;
  final int total;

  const StudentStrength({
    required this.male,
    required this.female,
    required this.total,
  });
}

class DailyInspiration {
  final String arabic;
  final String english;
  final String? tamil;
  final String source;

  const DailyInspiration({
    required this.arabic,
    required this.english,
    this.tamil,
    required this.source,
  });

  DailyInspiration copyWith({
    String? arabic,
    String? english,
    String? tamil,
    String? source,
  }) {
    return DailyInspiration(
      arabic: arabic ?? this.arabic,
      english: english ?? this.english,
      tamil: tamil ?? this.tamil,
      source: source ?? this.source,
    );
  }
}