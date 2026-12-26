import 'package:jhschool/data/mock_data.dart';
import 'package:jhschool/models/models.dart';
import 'package:jhschool/services/api_client.dart';

class TeacherAttendanceBootstrap {
  final List<String> classes;
  final List<String> sections;
  final List<Map<String, dynamic>> students;
  final Map<String, dynamic> entryWindows;

  const TeacherAttendanceBootstrap({
    required this.classes,
    required this.sections,
    required this.students,
    this.entryWindows = const {},
  });
}

class TeacherAcademicData {
  final List<Map<String, dynamic>> classes;
  final List<Map<String, dynamic>> sections;
  final List<Map<String, dynamic>> subjects;
  final List<Map<String, dynamic>> timetableEntries;

  const TeacherAcademicData({
    required this.classes,
    required this.sections,
    required this.subjects,
    required this.timetableEntries,
  });
}

class TeacherHomeworkBootstrap {
  final List<Map<String, dynamic>> assignments;
  final List<Map<String, dynamic>> submissions;
  final List<String> classes;
  final Map<String, List<String>> subjectsByClass;

  const TeacherHomeworkBootstrap({
    required this.assignments,
    required this.submissions,
    required this.classes,
    required this.subjectsByClass,
  });
}

class TeacherTransportData {
  final List<Map<String, dynamic>> routes;
  final List<Map<String, dynamic>> vehicles;
  final List<Map<String, dynamic>> stoppages;
  final List<Map<String, dynamic>> drivers;
  final List<Map<String, dynamic>> studentAllocations;

  const TeacherTransportData({
    required this.routes,
    required this.vehicles,
    required this.stoppages,
    required this.drivers,
    required this.studentAllocations,
  });
}

class TeacherService {
  final ApiClient _client;

  TeacherService(this._client);

  Future<TeacherProfile?> fetchMyProfile() async {
    final data = await _client.get('/employees/me');
    final emp = data['employee'];
    if (emp is! Map<String, dynamic>) return null;

    final departments = ((data['departments'] as List?) ?? const [])
        .whereType<Map<String, dynamic>>()
        .toList();
    final designations = ((data['designations'] as List?) ?? const [])
        .whereType<Map<String, dynamic>>()
        .toList();

    final deptName = departments
        .cast<Map<String, dynamic>?>()
        .firstWhere(
          (d) => d?['id']?.toString() == emp['departmentId']?.toString(),
          orElse: () => null,
        )?['name']
        ?.toString();
    final desigName = designations
        .cast<Map<String, dynamic>?>()
        .firstWhere(
          (d) => d?['id']?.toString() == emp['designationId']?.toString(),
          orElse: () => null,
        )?['name']
        ?.toString();

    final photo = (emp['profileImage'] ?? '').toString();
    final name = (emp['name'] ?? 'Teacher').toString();
    final avatar = photo.startsWith('http')
        ? photo
        : 'https://ui-avatars.com/api/?name=${Uri.encodeComponent(name)}&background=1D4ED8&color=fff';

    return TeacherProfile(
      id: (emp['id'] ?? '').toString(),
      name: name,
      employeeId: (emp['employeeId'] ?? emp['id'] ?? '').toString(),
      designation: desigName ?? (emp['qualification'] ?? 'Teacher').toString(),
      classAssigned: (emp['classAssigned'] ?? 'Assigned').toString(),
      sectionAssigned: (emp['sectionAssigned'] ?? 'A').toString(),
      mobileNo: (emp['mobile'] ?? '-').toString(),
      email: (emp['email'] ?? '-').toString(),
      institution: deptName ?? 'JH School',
      avatar: avatar,
      subjects: (emp['subjects'] is List)
          ? (emp['subjects'] as List).map((e) => e.toString()).toList()
          : mockTeacherFazullah.subjects,
    );
  }

  Future<List<Map<String, dynamic>>> fetchEvents() async {
    final data = await _client.get('/events/bootstrap');
    final raw = (data['events'] as List?) ?? const [];
    return raw.whereType<Map<String, dynamic>>().toList();
  }

  Future<TeacherAttendanceBootstrap> fetchAttendanceBootstrap() async {
    final data = await _client.get('/attendance/bootstrap');
    final classes = ((data['classes'] as List?) ?? const [])
        .map((e) => e.toString())
        .toList();
    final sections = ((data['sections'] as List?) ?? const [])
        .map((e) => e.toString())
        .toList();
    final students = ((data['students'] as List?) ?? const [])
        .whereType<Map<String, dynamic>>()
        .toList();
    final entryWindows = (data['entryWindows'] as Map<String, dynamic>?) ?? const {};
    return TeacherAttendanceBootstrap(
      classes: classes,
      sections: sections,
      students: students,
      entryWindows: entryWindows,
    );
  }

  Future<List<Map<String, dynamic>>> fetchAttendanceRecords({
    required String date,
    String? contextKey,
  }) async {
    final data = await _client.get(
      '/attendance/records',
      query: {
        'type': 'student',
        'date': date,
        if (contextKey != null && contextKey.isNotEmpty) 'contextKey': contextKey,
      },
    );
    return ((data['records'] as List?) ?? const [])
        .whereType<Map<String, dynamic>>()
        .toList();
  }

  Future<int> saveAttendanceRecords({
    required String date,
    required String branchId,
    required String contextKey,
    required List<Map<String, dynamic>> rows,
  }) async {
    final data = await submitAttendanceRecords(
      date: date,
      branchId: branchId,
      contextKey: contextKey,
      rows: rows,
    );
    return (data['saved'] as num?)?.toInt() ?? rows.length;
  }

  Future<Map<String, dynamic>> submitAttendanceRecords({
    required String date,
    required String branchId,
    required String contextKey,
    required List<Map<String, dynamic>> rows,
    String type = 'student',
  }) async {
    final safeBranch = branchId == 'all' ? '1' : branchId;
    return _client.put(
      '/attendance/records',
      body: {
        'type': type,
        'date': date,
        'branchId': safeBranch,
        'contextKey': contextKey,
        'rows': rows,
      },
    );
  }

  Future<Map<String, dynamic>> fetchAttendanceWindowStatus({String? date}) async {
    return _client.get(
      '/attendance/window-status',
      query: {
        if (date != null && date.isNotEmpty) 'date': date,
      },
    );
  }

  Future<Map<String, dynamic>> markAttendanceByIdentifier({
    required String date,
    required String branchId,
    String? className,
    String? section,
    String? identifier,
    String? rollNo,
    String? qrCode,
    String status = 'Present',
    String? attendanceMode,
  }) async {
    final safeBranch = branchId == 'all' ? '1' : branchId;
    return _client.post(
      '/attendance/mark-by-identifier',
      body: {
        'date': date,
        'branchId': safeBranch,
        'className': ?className,
        'section': ?section,
        'identifier': ?identifier,
        'rollNo': ?rollNo,
        'qrCode': ?qrCode,
        'status': status,
        'attendanceMode': ?attendanceMode,
      },
    );
  }

  Future<Map<String, dynamic>> fetchQrBootstrap() async {
    return _client.get('/qr-attendance/bootstrap');
  }

  Future<List<Map<String, dynamic>>> fetchQrRecords({
    required String type,
    required String date,
  }) async {
    final data = await _client.get(
      '/qr-attendance/records',
      query: {'type': type, 'date': date},
    );
    return ((data['records'] as List?) ?? const [])
        .whereType<Map<String, dynamic>>()
        .toList();
  }

  Future<Map<String, dynamic>> fetchExamBootstrap() async {
    return _client.get('/exam/bootstrap');
  }

  Future<Map<String, dynamic>> fetchTeacherAttendanceSummary() async {
    return _client.get('/attendance/teacher-summary');
  }

  Future<Map<String, dynamic>> scanQrOrBarcode({
    required String type,
    required String date,
    String? personId,
    String? identifier,
    String? qrCode,
    String? barcode,
    String? attendanceType,
    String? status,
    String? attendanceMode,
    String? branchId,
    Map<String, dynamic>? payload,
  }) async {
    return _client.post(
      '/qr-attendance/scan',
      body: {
        'type': type,
        'date': date,
        'personId': ?personId,
        'identifier': ?identifier,
        'qrCode': ?qrCode,
        'barcode': ?barcode,
        'attendanceType': ?attendanceType,
        'status': ?status,
        'attendanceMode': ?attendanceMode,
        'branchId': ?branchId,
        'payload': ?payload,
      },
    );
  }

  Future<TeacherAcademicData> fetchAcademicBootstrap() async {
    final data = await _client.get('/academic/bootstrap');
    return TeacherAcademicData(
      classes: ((data['classes'] as List?) ?? const [])
          .whereType<Map<String, dynamic>>()
          .toList(),
      sections: ((data['sections'] as List?) ?? const [])
          .whereType<Map<String, dynamic>>()
          .toList(),
      subjects: ((data['subjects'] as List?) ?? const [])
          .whereType<Map<String, dynamic>>()
          .toList(),
      timetableEntries: ((data['timetableEntries'] as List?) ?? const [])
          .whereType<Map<String, dynamic>>()
          .toList(),
    );
  }

  Future<List<Map<String, dynamic>>> fetchDailyActivities() async {
    final data = await _client.get('/daily-activities/bootstrap');
    return ((data['activities'] as List?) ?? const [])
        .whereType<Map<String, dynamic>>()
        .toList();
  }

  Future<void> saveDailyActivities(List<Map<String, dynamic>> activities) async {
    await _client.put(
      '/daily-activities/state',
      body: {'activities': activities},
    );
  }

  Future<Map<String, dynamic>> fetchDailyActivityReport({
    String? date,
    String? branchId,
    String? roleFilter,
    String? source,
  }) async {
    return _client.get(
      '/daily-activities/report',
      query: {
        if (date != null && date.isNotEmpty) 'date': date,
        if (branchId != null && branchId.isNotEmpty) 'branchId': branchId,
        if (roleFilter != null && roleFilter.isNotEmpty) 'roleFilter': roleFilter,
        if (source != null && source.isNotEmpty) 'source': source,
      },
    );
  }

  Future<Map<String, dynamic>> fetchDailyActivityMonthlyReport({
    String? month,
    String? branchId,
    String? roleFilter,
    String? source,
  }) async {
    return _client.get(
      '/daily-activities/monthly-report',
      query: {
        if (month != null && month.isNotEmpty) 'month': month,
        if (branchId != null && branchId.isNotEmpty) 'branchId': branchId,
        if (roleFilter != null && roleFilter.isNotEmpty) 'roleFilter': roleFilter,
        if (source != null && source.isNotEmpty) 'source': source,
      },
    );
  }

  Future<TeacherHomeworkBootstrap> fetchHomeworkBootstrap() async {
    final data = await _client.get('/homework/bootstrap');
    final rawSubjects = (data['subjectsByClass'] as Map<String, dynamic>?) ?? const {};
    final subjectsByClass = <String, List<String>>{};
    rawSubjects.forEach((key, value) {
      if (value is List) {
        subjectsByClass[key] = value.map((e) => e.toString()).toList();
      }
    });
    return TeacherHomeworkBootstrap(
      assignments: ((data['assignments'] as List?) ?? const [])
          .whereType<Map<String, dynamic>>()
          .toList(),
      submissions: ((data['submissions'] as List?) ?? const [])
          .whereType<Map<String, dynamic>>()
          .toList(),
      classes: ((data['classes'] as List?) ?? const [])
          .map((e) => e.toString())
          .toList(),
      subjectsByClass: subjectsByClass,
    );
  }

  Future<Map<String, dynamic>> createHomework({
    required String title,
    required String className,
    required String subject,
    required String dueDate,
    String section = 'A',
    String description = '',
    String branchId = '1',
    String? attachmentName,
    bool notifyStudents = true,
    String? notificationSound,
    String? customSoundName,
  }) async {
    final data = await _client.post(
      '/homework',
      body: {
        'title': title,
        'className': className,
        'section': section,
        'subject': subject,
        'submissionDeadline': dueDate,
        'description': description,
        'branchId': branchId == 'all' ? '1' : branchId,
        if (attachmentName != null)
          'attachment': {'name': attachmentName},
        'notifyStudents': notifyStudents,
        if (notificationSound != null && notificationSound.isNotEmpty)
          'notificationSound': notificationSound,
        if (customSoundName != null && customSoundName.isNotEmpty)
          'customSoundName': customSoundName,
        'status': 'Published',
      },
    );
    final assignment = (data['assignment'] as Map<String, dynamic>?) ?? const {};
    return {
      ...assignment,
      '_notificationsSent': data['notificationsSent'] ?? 0,
      '_studentNotificationsSent': data['studentNotificationsSent'] ?? 0,
    };
  }

  Future<void> updateHomework(String id, Map<String, dynamic> patch) async {
    await _client.put('/homework/$id', body: patch);
  }

  Future<void> deleteHomework(String id) async {
    await _client.delete('/homework/$id');
  }

  Future<TeacherTransportData> fetchTransportBootstrap() async {
    final data = await _client.get('/transport/bootstrap');
    return TeacherTransportData(
      routes: ((data['routes'] as List?) ?? const [])
          .whereType<Map<String, dynamic>>()
          .toList(),
      vehicles: ((data['vehicles'] as List?) ?? const [])
          .whereType<Map<String, dynamic>>()
          .toList(),
      stoppages: ((data['stoppages'] as List?) ?? const [])
          .whereType<Map<String, dynamic>>()
          .toList(),
      drivers: ((data['drivers'] as List?) ?? const [])
          .whereType<Map<String, dynamic>>()
          .toList(),
      studentAllocations: ((data['studentAllocations'] as List?) ?? const [])
          .whereType<Map<String, dynamic>>()
          .toList(),
    );
  }

  Future<Map<String, dynamic>> fetchStaffDutiesBootstrap({String? date}) async {
    return _client.get('/staff-duties/bootstrap', query: {
      if (date != null && date.isNotEmpty) 'date': date,
    });
  }

  Future<Map<String, dynamic>> updateWorkbookDailyCheck(
    Map<String, dynamic> payload,
  ) async {
    return _client.put('/staff-duties/workbook/daily-log', body: payload);
  }

  Future<Map<String, dynamic>> updateMyDutyStatus({
    required String id,
    required String status,
    String remarks = '',
  }) async {
    return _client.put(
      '/staff-duties/${Uri.encodeComponent(id)}',
      body: {'status': status, 'remarks': remarks},
    );
  }

  Future<Map<String, dynamic>> fetchStudentFullDetails(String studentId) async {
    return _client.get('/students/${Uri.encodeComponent(studentId)}/details');
  }

  Future<Map<String, dynamic>> fetchIncidentsBootstrap() async {
    return _client.get('/incidents/bootstrap');
  }

  Future<Map<String, dynamic>> createIncident(Map<String, dynamic> payload) async {
    return _client.post('/incidents', body: payload);
  }

  Future<void> deleteIncident(String id) async {
    await _client.delete('/incidents/${Uri.encodeComponent(id)}');
  }

  Future<Map<String, dynamic>> fetchPropertyMaintenanceBootstrap() async {
    return _client.get('/property-maintenance/bootstrap');
  }

  Future<Map<String, dynamic>> createPropertyMaintenance(Map<String, dynamic> payload) async {
    return _client.post('/property-maintenance', body: payload);
  }

  Future<Map<String, dynamic>> fetchMySalaryBootstrap({String? month}) async {
    return _client.get('/salary/bootstrap', query: {
      if (month != null && month.isNotEmpty) 'month': month,
    });
  }
}
