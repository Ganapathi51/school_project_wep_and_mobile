import 'package:jhschool/models/models.dart';
import 'package:jhschool/services/api_client.dart';

class StudentAttendanceSummary {
  final int totalWorkingDays;
  final int daysPresent;
  final int daysAbsent;
  final int leaveDays;
  final double percentage;
  final double absencePercentage;
  final List<Map<String, dynamic>> records;

  const StudentAttendanceSummary({
    required this.totalWorkingDays,
    required this.daysPresent,
    required this.daysAbsent,
    required this.leaveDays,
    required this.percentage,
    this.absencePercentage = 0,
    required this.records,
  });

  factory StudentAttendanceSummary.fromJson(Map<String, dynamic> json) {
    final total = (json['totalWorkingDays'] as num?)?.toInt() ?? 0;
    final absent = (json['daysAbsent'] as num?)?.toInt() ?? 0;
    final absPct = (json['absencePercentage'] as num?)?.toDouble() ??
        (total > 0 ? double.parse(((absent / total) * 100).toStringAsFixed(1)) : 0.0);
    return StudentAttendanceSummary(
      totalWorkingDays: total,
      daysPresent: (json['daysPresent'] as num?)?.toInt() ?? 0,
      daysAbsent: absent,
      leaveDays: (json['leaveDays'] as num?)?.toInt() ?? 0,
      percentage: (json['percentage'] as num?)?.toDouble() ?? 0,
      absencePercentage: absPct,
      records: ((json['records'] as List?) ?? const [])
          .whereType<Map<String, dynamic>>()
          .toList(),
    );
  }
}

class StudentFeesData {
  final double totalFees;
  final double paidAmount;
  final double pendingAmount;
  final List<Map<String, dynamic>> allocations;
  final List<Map<String, dynamic>> offlinePayments;
  final List<Map<String, dynamic>> invoices;
  final List<Map<String, dynamic>> feesGroups;
  final List<Map<String, dynamic>> feesTypes;

  const StudentFeesData({
    required this.totalFees,
    required this.paidAmount,
    required this.pendingAmount,
    required this.allocations,
    required this.offlinePayments,
    required this.invoices,
    required this.feesGroups,
    required this.feesTypes,
  });

  factory StudentFeesData.fromJson(Map<String, dynamic> json) {
    final sum = (json['summary'] as Map<String, dynamic>?) ?? const {};
    return StudentFeesData(
      totalFees: (sum['totalFees'] as num?)?.toDouble() ?? 0,
      paidAmount: (sum['paidAmount'] as num?)?.toDouble() ?? 0,
      pendingAmount: (sum['pendingAmount'] as num?)?.toDouble() ?? 0,
      allocations: ((json['allocations'] as List?) ?? const [])
          .whereType<Map<String, dynamic>>()
          .toList(),
      offlinePayments: ((json['offlinePayments'] as List?) ?? const [])
          .whereType<Map<String, dynamic>>()
          .toList(),
      invoices: ((json['invoices'] as List?) ?? const [])
          .whereType<Map<String, dynamic>>()
          .toList(),
      feesGroups: ((json['feesGroups'] as List?) ?? const [])
          .whereType<Map<String, dynamic>>()
          .toList(),
      feesTypes: ((json['feesTypes'] as List?) ?? const [])
          .whereType<Map<String, dynamic>>()
          .toList(),
    );
  }
}

class StudentHomeworkData {
  final List<Map<String, dynamic>> assignments;
  final List<Map<String, dynamic>> submissions;

  const StudentHomeworkData({
    required this.assignments,
    required this.submissions,
  });
}

class StudentExamBootstrap {
  final List<Map<String, dynamic>> examTerms;
  final List<Map<String, dynamic>> examSetups;
  final List<Map<String, dynamic>> schedules;
  final List<Map<String, dynamic>> marksEntries;
  final List<Map<String, dynamic>> examSummaries;
  final List<Map<String, dynamic>> gradeRanges;
  final bool reportCardPublished;
  final Map<String, dynamic> reportCardConfig;

  const StudentExamBootstrap({
    required this.examTerms,
    this.examSetups = const [],
    required this.schedules,
    required this.marksEntries,
    this.examSummaries = const [],
    required this.gradeRanges,
    this.reportCardPublished = true,
    this.reportCardConfig = const {},
  });
}

class StudentService {
  final ApiClient _client;

  StudentService(this._client);

  Future<StudentProfile?> fetchMyProfile(String? studentId) async {
    if (studentId != null && studentId.isNotEmpty) {
      final data = await _client.get('/students/$studentId');
      final raw = data['student'];
      if (raw is Map<String, dynamic>) {
        return _profileFromJson(raw);
      }
    }
    final listData = await _client.get('/students');
    final students = ((listData['students'] as List?) ?? const [])
        .whereType<Map<String, dynamic>>()
        .toList();
    if (students.isEmpty) return null;
    return _profileFromJson(students.first);
  }

  Future<Map<String, dynamic>> fetchStudentFullDetails(String studentId) async {
    return _client.get('/students/${Uri.encodeComponent(studentId)}/details');
  }

  Future<StudentAttendanceSummary> fetchMyAttendanceSummary() async {
    final data = await _client.get('/attendance/my-summary');
    return StudentAttendanceSummary.fromJson(data);
  }

  Future<StudentFeesData> fetchMyFees() async {
    final data = await _client.get('/student-accounting/my-fees');
    return StudentFeesData.fromJson(data);
  }

  Future<StudentHomeworkData> fetchMyHomework() async {
    final data = await _client.get('/homework/bootstrap');
    return StudentHomeworkData(
      assignments: ((data['assignments'] as List?) ?? const [])
          .whereType<Map<String, dynamic>>()
          .toList(),
      submissions: ((data['submissions'] as List?) ?? const [])
          .whereType<Map<String, dynamic>>()
          .toList(),
    );
  }

  Future<Map<String, dynamic>> submitHomework({
    required String homeworkId,
    String? fileName,
    String? remarks,
    String? studentName,
  }) async {
    final data = await _client.post(
      '/homework/$homeworkId/submit',
      body: {
        'fileName': ?fileName,
        'remarks': ?remarks,
        'studentName': ?studentName,
      },
    );
    return (data['submission'] as Map<String, dynamic>?) ?? const {};
  }

  Future<List<Map<String, dynamic>>> fetchNotices() async {
    final data = await _client.get('/events/bootstrap');
    return ((data['events'] as List?) ?? const [])
        .whereType<Map<String, dynamic>>()
        .toList();
  }

  Future<Map<String, dynamic>> fetchDailyActivityReport({
    String? date,
    String? source,
  }) async {
    return _client.get(
      '/daily-activities/report',
      query: {
        if (date != null && date.isNotEmpty) 'date': date,
        if (source != null && source.isNotEmpty) 'source': source,
      },
    );
  }

  Future<Map<String, dynamic>> fetchDailyActivityMonthlyReport({
    String? month,
    String? source,
  }) async {
    return _client.get(
      '/daily-activities/monthly-report',
      query: {
        if (month != null && month.isNotEmpty) 'month': month,
        if (source != null && source.isNotEmpty) 'source': source,
      },
    );
  }

  Future<Map<String, dynamic>> fetchAcademicBootstrap() async {
    return _client.get('/academic/bootstrap');
  }

  Future<Map<String, dynamic>> fetchMyTransportStatus() async {
    return _client.get('/transport/my-status');
  }

  Future<Map<String, dynamic>> fetchMyQrAndBarcodePass({String? date}) async {
    final targetDate = (date != null && date.trim().isNotEmpty)
        ? date.trim()
        : DateTime.now().toIso8601String().substring(0, 10);
    Map<String, dynamic> transportData = {};
    Map<String, dynamic> qrBoot = {};
    List<Map<String, dynamic>> schoolRecords = const [];
    List<Map<String, dynamic>> vanRecords = const [];
    try {
      transportData = await _client.get('/transport/my-status');
    } catch (_) {}
    try {
      qrBoot = await _client.get('/qr-attendance/bootstrap');
    } catch (_) {}
    try {
      final sr = await _client.get(
        '/qr-attendance/records',
        query: {'type': 'school', 'date': targetDate},
      );
      schoolRecords = ((sr['records'] as List?) ?? const [])
          .whereType<Map<String, dynamic>>()
          .toList();
    } catch (_) {}
    try {
      final vr = await _client.get(
        '/qr-attendance/records',
        query: {'type': 'vanbus', 'date': targetDate},
      );
      vanRecords = ((vr['records'] as List?) ?? const [])
          .whereType<Map<String, dynamic>>()
          .toList();
    } catch (_) {}
    final students = ((qrBoot['students'] as List?) ?? const [])
        .whereType<Map<String, dynamic>>()
        .toList();
    final firstStudent =
        students.isNotEmpty ? students.first : <String, dynamic>{};
    final qrCode =
        (transportData['qrCode'] ?? firstStudent['qrCode'] ?? '').toString();
    final vanBarcode =
        (transportData['vanBarcode'] ?? firstStudent['vanBarcode'] ?? '')
            .toString();
    return {
      'date': targetDate,
      'qrCode': qrCode,
      'vanBarcode': vanBarcode,
      'student': firstStudent,
      'transportAccess': transportData['access'],
      'transportAllocation': transportData['allocation'],
      'schoolRecord': schoolRecords.isNotEmpty ? schoolRecords.first : null,
      'vanRecords': vanRecords,
    };
  }

  Future<StudentExamBootstrap> fetchExamBootstrap() async {
    final data = await _client.get('/exam/bootstrap');
    final cfg = (data['reportCardConfig'] as Map<String, dynamic>?) ?? const {};
    final bool isPublished = data.containsKey('reportCardPublished')
        ? data['reportCardPublished'] == true
        : (data['reportCardConfig'] is Map ? cfg['enabled'] == true : true);
    return StudentExamBootstrap(
      examTerms: ((data['examTerms'] as List?) ?? const [])
          .whereType<Map<String, dynamic>>()
          .toList(),
      examSetups: ((data['examSetups'] as List?) ?? const [])
          .whereType<Map<String, dynamic>>()
          .toList(),
      schedules: ((data['schedules'] as List?) ?? const [])
          .whereType<Map<String, dynamic>>()
          .toList(),
      marksEntries: ((data['marksEntries'] as List?) ?? const [])
          .whereType<Map<String, dynamic>>()
          .toList(),
      examSummaries: ((data['examSummaries'] as List?) ?? const [])
          .whereType<Map<String, dynamic>>()
          .toList(),
      gradeRanges: ((data['gradeRanges'] as List?) ?? const [])
          .whereType<Map<String, dynamic>>()
          .toList(),
      reportCardPublished: isPublished,
      reportCardConfig: cfg,
    );
  }

  StudentProfile _profileFromJson(Map<String, dynamic> json) {
    final name = (json['name'] ?? 'Student').toString();
    final photo = (json['studentPhoto'] ?? json['photo'] ?? '').toString();
    final avatar = photo.startsWith('http')
        ? photo
        : 'https://ui-avatars.com/api/?name=${Uri.encodeComponent(name)}&background=2563EB&color=fff';
    return StudentProfile(
      id: (json['id'] ?? '').toString(),
      name: name,
      gender: (json['gender'] ?? 'Male').toString(),
      avatar: avatar,
      attendanceRate: (json['attendanceRate'] as num?)?.toDouble() ?? 95.0,
      attendanceStatus: (json['status'] ?? 'Active').toString(),
      registerNo: (json['admissionNo'] ?? json['id'] ?? '').toString(),
      admissionDate: (json['admissionDate'] ?? '-').toString(),
      branch: (json['branchName'] ?? json['branchCode'] ?? 'JH School').toString(),
      className: (json['class'] ?? json['className'] ?? '-').toString(),
      section: (json['section'] ?? 'A').toString(),
      category: (json['category'] ?? 'Regular').toString(),
      feesGroup: (json['feesGroup'] ?? 'Standard').toString(),
      bloodGroup: (json['bloodGroup'] ?? '-').toString(),
      dateOfBirth: (json['dob'] ?? json['dateOfBirth'] ?? '-').toString(),
      religionCaste: (json['religion'] ?? '-').toString(),
      mobileNo: (json['contact'] ?? json['mobile'] ?? '-').toString(),
      email: (json['email'] ?? '-').toString(),
      permanentAddress: (json['address'] ?? '-').toString(),
      parentName: (json['parentName'] ?? json['fatherName'] ?? 'Parent').toString(),
      parentContact: (json['contact'] ?? json['mobile'] ?? '-').toString(),
      rollNo: int.tryParse((json['rollNo'] ?? '1').toString()) ?? 1,
    );
  }
}
