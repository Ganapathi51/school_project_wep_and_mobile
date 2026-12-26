import 'package:intl/intl.dart';
import 'package:jhschool/data/mock_data.dart';
import 'package:jhschool/services/api_client.dart';

String formatIndianNumber(num value) {
  return NumberFormat.decimalPattern('en_IN').format(value.round());
}

class AdminClassFeeRow {
  final String className;
  final int students;
  final double target;
  final double collected;
  final double due;
  final double rate;

  const AdminClassFeeRow({
    required this.className,
    required this.students,
    required this.target,
    required this.collected,
    required this.due,
    required this.rate,
  });

  factory AdminClassFeeRow.fromJson(Map<String, dynamic> json) {
    return AdminClassFeeRow(
      className: (json['className'] ?? 'Unassigned').toString(),
      students: (json['students'] as num?)?.toInt() ?? 0,
      target: (json['target'] as num?)?.toDouble() ?? 0,
      collected: (json['collected'] as num?)?.toDouble() ?? 0,
      due: (json['due'] as num?)?.toDouble() ?? 0,
      rate: (json['rate'] as num?)?.toDouble() ?? 0,
    );
  }
}

class AdminSummaryData {
  final String branch;
  final int totalStudents;
  final int maleStudents;
  final int femaleStudents;
  final int activeStudents;
  final int inactiveStudents;
  final int pendingAdmissions;
  final int totalEmployees;
  final int activeEmployees;
  final double feeTarget;
  final double feeCollected;
  final double feeDue;
  final double feeRate;
  final double todayCollected;
  final int todayCount;
  final double attendanceRate;
  final int attendancePresent;
  final int attendanceAbsent;
  final int attendanceTotalRecords;
  final List<AdminClassFeeRow> feeRows;
  final List<Map<String, dynamic>> attendanceRows;
  final int expiredDocuments;
  final int expiringSoonDocuments;
  final int documentAlertsTotal;
  final List<Map<String, dynamic>> expiringDocuments;

  const AdminSummaryData({
    required this.branch,
    required this.totalStudents,
    required this.maleStudents,
    required this.femaleStudents,
    required this.activeStudents,
    required this.inactiveStudents,
    required this.pendingAdmissions,
    required this.totalEmployees,
    required this.activeEmployees,
    required this.feeTarget,
    required this.feeCollected,
    required this.feeDue,
    required this.feeRate,
    this.todayCollected = 0,
    this.todayCount = 0,
    required this.attendanceRate,
    required this.attendancePresent,
    required this.attendanceAbsent,
    required this.attendanceTotalRecords,
    required this.feeRows,
    required this.attendanceRows,
    this.expiredDocuments = 0,
    this.expiringSoonDocuments = 0,
    this.documentAlertsTotal = 0,
    this.expiringDocuments = const [],
  });

  factory AdminSummaryData.fromJson(Map<String, dynamic> json) {
    final students = (json['students'] as Map<String, dynamic>?) ?? const {};
    final stuTotals = (students['totals'] as Map<String, dynamic>?) ?? const {};
    final fees = (json['fees'] as Map<String, dynamic>?) ?? const {};
    final feeTotals = (fees['totals'] as Map<String, dynamic>?) ?? const {};
    final attendance = (json['attendance'] as Map<String, dynamic>?) ?? const {};
    final attTotals = (attendance['totals'] as Map<String, dynamic>?) ?? const {};
    final docs = (json['documents'] as Map<String, dynamic>?) ?? const {};

    final rawFeeRows = (fees['rows'] as List?) ?? const [];
    final rawAttRows = (attendance['rows'] as List?) ?? const [];
    final rawDocItems = (docs['items'] as List?) ?? const [];

    return AdminSummaryData(
      branch: (json['branch'] ?? 'all').toString(),
      totalStudents: (stuTotals['total'] as num?)?.toInt() ?? 0,
      maleStudents: (stuTotals['male'] as num?)?.toInt() ?? 0,
      femaleStudents: (stuTotals['female'] as num?)?.toInt() ?? 0,
      activeStudents: (stuTotals['active'] as num?)?.toInt() ?? 0,
      inactiveStudents: (stuTotals['inactive'] as num?)?.toInt() ?? 0,
      pendingAdmissions: (stuTotals['pendingAdmissions'] as num?)?.toInt() ?? 0,
      totalEmployees: (attTotals['totalEmployees'] as num?)?.toInt() ?? 0,
      activeEmployees: (attTotals['activeEmployees'] as num?)?.toInt() ?? 0,
      feeTarget: (feeTotals['target'] as num?)?.toDouble() ?? 0,
      feeCollected: (feeTotals['collected'] as num?)?.toDouble() ?? 0,
      feeDue: (feeTotals['due'] as num?)?.toDouble() ?? 0,
      feeRate: (feeTotals['rate'] as num?)?.toDouble() ?? 0,
      todayCollected: (feeTotals['todayCollected'] as num?)?.toDouble() ?? 0,
      todayCount: (feeTotals['todayCount'] as num?)?.toInt() ?? 0,
      attendanceRate: (attTotals['averageRate'] as num?)?.toDouble() ?? 0,
      attendancePresent: (attTotals['present'] as num?)?.toInt() ?? 0,
      attendanceAbsent: (attTotals['absent'] as num?)?.toInt() ?? 0,
      attendanceTotalRecords: (attTotals['totalRecords'] as num?)?.toInt() ?? 0,
      feeRows: rawFeeRows
          .whereType<Map<String, dynamic>>()
          .map(AdminClassFeeRow.fromJson)
          .toList(),
      attendanceRows: rawAttRows.whereType<Map<String, dynamic>>().toList(),
      expiredDocuments: (docs['expired'] as num?)?.toInt() ?? 0,
      expiringSoonDocuments: (docs['dueSoon'] as num?)?.toInt() ?? 0,
      documentAlertsTotal: (docs['totalAlerts'] as num?)?.toInt() ?? 0,
      expiringDocuments: rawDocItems.whereType<Map<String, dynamic>>().toList(),
    );
  }
}

class AdminBranchItem {
  final String id;
  final String code;
  final String name;
  final String shortName;
  final String location;
  final String principal;
  final String phone;
  final int totalStudents;
  final int teachersCount;
  final int staffCount;
  final List<String> classes;

  const AdminBranchItem({
    required this.id,
    required this.code,
    required this.name,
    required this.shortName,
    required this.location,
    required this.principal,
    required this.phone,
    required this.totalStudents,
    required this.teachersCount,
    required this.staffCount,
    required this.classes,
  });

  factory AdminBranchItem.fromJson(Map<String, dynamic> json) {
    final stats = (json['stats'] as Map<String, dynamic>?) ?? const {};
    final rawClasses = (json['classes'] as List?) ?? const [];
    return AdminBranchItem(
      id: (json['id'] ?? '').toString(),
      code: (json['code'] ?? '').toString(),
      name: (json['name'] ?? '').toString(),
      shortName: (json['shortName'] ?? json['name'] ?? '').toString(),
      location: (json['location'] ?? '').toString(),
      principal: (json['principal'] ?? '').toString(),
      phone: (json['phone'] ?? '').toString(),
      totalStudents: (stats['totalStudents'] as num?)?.toInt() ?? 0,
      teachersCount: (stats['teachersCount'] as num?)?.toInt() ?? 0,
      staffCount: (stats['staffCount'] as num?)?.toInt() ?? 0,
      classes: rawClasses.map((e) => e.toString()).toList(),
    );
  }
}

class EmployeesBootstrapData {
  final List<AdminTeacherItem> teachers;
  final List<AdminTeacherItem> allEmployees;
  final List<Map<String, dynamic>> departments;
  final List<Map<String, dynamic>> designations;

  const EmployeesBootstrapData({
    required this.teachers,
    required this.allEmployees,
    required this.departments,
    required this.designations,
  });
}

class AdminFinanceData {
  final AdminSummaryData summary;
  final List<Map<String, dynamic>> offlinePayments;
  final List<Map<String, dynamic>> invoices;
  final List<Map<String, dynamic>> officeTransactions;

  const AdminFinanceData({
    required this.summary,
    required this.offlinePayments,
    required this.invoices,
    required this.officeTransactions,
  });
}

class AdminService {
  final ApiClient _client;

  AdminService(this._client);

  Future<List<AdminBranchItem>> fetchBranches() async {
    final data = await _client.get('/branches');
    final raw = (data['branches'] as List?) ?? const [];
    return raw
        .whereType<Map<String, dynamic>>()
        .map(AdminBranchItem.fromJson)
        .toList();
  }

  Future<AdminSummaryData> fetchReportSummary({
    String branchId = 'all',
    String period = 'session',
  }) async {
    final data = await _client.get(
      '/reports/summary',
      query: {
        'branch': branchId,
        'period': period,
      },
    );
    return AdminSummaryData.fromJson(data);
  }

  Future<List<AdminStudentItem>> fetchStudents({
    String branchId = 'all',
  }) async {
    final data = await _client.get(
      '/students',
      query: {'branch': branchId},
    );
    final raw = (data['students'] as List?) ?? const [];
    return raw.whereType<Map<String, dynamic>>().map(_studentFromJson).toList();
  }

  Future<Map<String, dynamic>> fetchStudentFullDetails(String studentId) async {
    return _client.get('/students/${Uri.encodeComponent(studentId)}/details');
  }

  Future<Map<String, dynamic>> fetchStudentAcademicOptions({
    String branchId = 'all',
  }) async {
    return _client.get(
      '/students/academic-options',
      query: {'branch': branchId},
    );
  }

  Future<AdminStudentItem> createStudent(
    AdminStudentItem student, {
    required String branchId,
  }) async {
    final safeBranch = branchId == 'all' ? (student.branchId.isNotEmpty && student.branchId != 'all' ? student.branchId : '1') : branchId;
    final payload = {
      'id': student.id,
      'name': student.name,
      'admissionNo': student.admissionNo,
      'rollNo': student.rollNo.isNotEmpty ? student.rollNo : student.admissionNo,
      'branchId': safeBranch,
      if (student.branchCode.isNotEmpty) 'branchCode': student.branchCode,
      if (student.classId != null && student.classId!.isNotEmpty) 'classId': student.classId,
      'class': student.className,
      'className': student.className,
      if (student.sectionId != null && student.sectionId!.isNotEmpty) 'sectionId': student.sectionId,
      'section': student.section,
      'gender': student.gender,
      'dob': student.dob,
      'academicYear': student.academicYear,
      'parentName': student.parentName,
      'contact': student.phone,
      'email': student.email,
      'address': student.address,
      'presentAddress': student.address,
      'feeStatus': student.feesStatus,
      'status': student.status,
      'accountStatus': student.accountStatus,
      if (student.rawPhoto.isNotEmpty) 'studentPhoto': student.rawPhoto,
    };
    final data = await _client.post('/students', body: payload);
    final created = data['student'];
    if (created is Map<String, dynamic>) {
      return _studentFromJson(created);
    }
    return student;
  }

  Future<AdminStudentItem> updateStudent(
    AdminStudentItem student, {
    String? branchId,
  }) async {
    final resolvedBranch = (branchId != null && branchId.isNotEmpty && branchId != 'all')
        ? branchId
        : (student.branchId.isNotEmpty && student.branchId != 'all' ? student.branchId : '1');
    final payload = {
      'id': student.id,
      'name': student.name,
      'admissionNo': student.admissionNo,
      'rollNo': student.rollNo.isNotEmpty ? student.rollNo : student.admissionNo,
      'branchId': resolvedBranch,
      if (student.branchCode.isNotEmpty) 'branchCode': student.branchCode,
      if (student.classId != null && student.classId!.isNotEmpty) 'classId': student.classId,
      'class': student.className,
      'className': student.className,
      if (student.sectionId != null && student.sectionId!.isNotEmpty) 'sectionId': student.sectionId,
      'section': student.section,
      'gender': student.gender,
      'dob': student.dob,
      'academicYear': student.academicYear,
      'parentName': student.parentName,
      'contact': student.phone,
      'email': student.email,
      'address': student.address,
      'presentAddress': student.address,
      'feeStatus': student.feesStatus,
      'status': student.status,
      'accountStatus': student.accountStatus,
      if (student.rawPhoto.isNotEmpty) 'studentPhoto': student.rawPhoto,
    };
    final data = await _client.put('/students/${Uri.encodeComponent(student.id)}', body: payload);
    final updated = data['student'];
    if (updated is Map<String, dynamic>) {
      return _studentFromJson(updated);
    }
    return student;
  }

  Future<List<AdminStudentItem>> bulkUpdateStudentStatus(
    List<String> studentIds, {
    required String status,
  }) async {
    final data = await _client.post(
      '/students/bulk-status',
      body: {
        'studentIds': studentIds,
        'status': status,
      },
    );
    final raw = (data['students'] as List?) ?? const [];
    return raw.whereType<Map<String, dynamic>>().map(_studentFromJson).toList();
  }

  Future<List<AdminStudentItem>> bulkPromoteStudents({
    required List<String> studentIds,
    required String targetBranchId,
    String? targetClassId,
    String? targetClass,
    String? targetSectionId,
    String? targetSection,
    String academicYear = '2026-2027',
  }) async {
    final data = await _client.post(
      '/students/bulk-promote',
      body: {
        'studentIds': studentIds,
        'targetBranchId': targetBranchId,
        if (targetClassId != null && targetClassId.isNotEmpty) 'targetClassId': targetClassId,
        if (targetClass != null && targetClass.isNotEmpty) 'targetClass': targetClass,
        if (targetSectionId != null && targetSectionId.isNotEmpty) 'targetSectionId': targetSectionId,
        if (targetSection != null && targetSection.isNotEmpty) 'targetSection': targetSection,
        'academicYear': academicYear,
      },
    );
    final raw = (data['students'] as List?) ?? const [];
    return raw.whereType<Map<String, dynamic>>().map(_studentFromJson).toList();
  }

  Future<void> deleteStudent(String id) async {
    await _client.delete('/students/$id');
  }

  Future<EmployeesBootstrapData> fetchEmployeesBootstrap({
    String? branchId,
  }) async {
    final data = await _client.get('/employees/bootstrap');
    final departments = ((data['departments'] as List?) ?? const [])
        .whereType<Map<String, dynamic>>()
        .toList();
    final designations = ((data['designations'] as List?) ?? const [])
        .whereType<Map<String, dynamic>>()
        .toList();
    final rawEmployees = ((data['employees'] as List?) ?? const [])
        .whereType<Map<String, dynamic>>()
        .toList();

    final deptById = {
      for (final d in departments) (d['id'] ?? '').toString(): (d['name'] ?? '').toString(),
    };
    final desigById = {
      for (final d in designations) (d['id'] ?? '').toString(): (d['name'] ?? '').toString(),
    };

    final filtered = rawEmployees.where((e) {
      if (branchId == null || branchId == 'all') return true;
      return (e['branchId'] ?? '1').toString() == branchId;
    }).toList();

    final allMapped = filtered
        .map((e) => _teacherFromJson(e, deptById, desigById))
        .toList();
    final teachersOnly = filtered
        .where((e) => (e['role'] ?? '').toString().toLowerCase() == 'teacher')
        .map((e) => _teacherFromJson(e, deptById, desigById))
        .toList();

    return EmployeesBootstrapData(
      teachers: teachersOnly.isNotEmpty ? teachersOnly : allMapped,
      allEmployees: allMapped,
      departments: departments,
      designations: designations,
    );
  }

  Future<AdminTeacherItem> createTeacher({
    required String id,
    required String name,
    required String branchId,
    required String departmentId,
    required String designationId,
    required String mobile,
    String email = '',
    String qualification = '',
    String subject = '',
    String classes = '',
  }) async {
    final safeBranch = branchId == 'all' ? '1' : branchId;
    final data = await _client.post(
      '/employees',
      body: {
        'id': id,
        'name': name,
        'branchId': safeBranch,
        'departmentId': departmentId,
        'designationId': designationId,
        'role': 'Teacher',
        'mobile': mobile,
        'email': email,
        'qualification': qualification.isNotEmpty ? qualification : subject,
        'subject': subject,
        'classes': classes,
        'status': 'Active',
      },
    );
    final created = data['employee'];
    if (created is Map<String, dynamic>) {
      return _teacherFromJson(created, const {}, const {});
    }
    return AdminTeacherItem(
      id: id,
      name: name,
      teacherId: id,
      subject: subject,
      classes: classes,
      avatar: '',
      phone: mobile,
      email: email,
      qualification: qualification,
    );
  }

  Future<AdminFinanceData> fetchFinanceData({
    String branchId = 'all',
  }) async {
    final results = await Future.wait([
      fetchReportSummary(branchId: branchId),
      _client.get('/student-accounting/bootstrap'),
      _client.get('/office-accounting/bootstrap'),
    ]);
    final summary = results[0] as AdminSummaryData;
    final sa = results[1] as Map<String, dynamic>;
    final oa = results[2] as Map<String, dynamic>;

    final saCol = (sa['collections'] as Map<String, dynamic>?) ?? const {};
    final oaCol = (oa['collections'] as Map<String, dynamic>?) ?? const {};

    bool matchesBranch(Map<String, dynamic> row) {
      if (branchId == 'all') return true;
      return (row['branchId'] ?? '1').toString() == branchId;
    }

    final payments = ((saCol['offlinePayments'] as List?) ?? const [])
        .whereType<Map<String, dynamic>>()
        .where(matchesBranch)
        .toList();
    final invoices = ((saCol['invoices'] as List?) ?? const [])
        .whereType<Map<String, dynamic>>()
        .where(matchesBranch)
        .toList();
    final transactions = ((oaCol['transactions'] as List?) ?? const [])
        .whereType<Map<String, dynamic>>()
        .where(matchesBranch)
        .toList();

    return AdminFinanceData(
      summary: summary,
      offlinePayments: payments,
      invoices: invoices,
      officeTransactions: transactions,
    );
  }

  Future<Map<String, dynamic>> fetchDailyFeeCollection({
    String branchId = 'all',
    String? date,
    String? from,
    String? to,
    String? className,
    String? paymentMode,
    String? feesGroupId,
    String? feesTypeId,
    String? status,
    String? search,
  }) async {
    return _client.get(
      '/reports/daily-fee-collection',
      query: {
        'branch': branchId,
        if (date != null && date.isNotEmpty) 'date': date,
        if (from != null && from.isNotEmpty) 'from': from,
        if (to != null && to.isNotEmpty) 'to': to,
        if (className != null && className != 'all') 'className': className,
        if (paymentMode != null && paymentMode != 'all') 'paymentMode': paymentMode,
        if (feesGroupId != null && feesGroupId != 'all') 'feesGroupId': feesGroupId,
        if (feesTypeId != null && feesTypeId != 'all') 'feesTypeId': feesTypeId,
        if (status != null && status != 'all') 'status': status,
        if (search != null && search.isNotEmpty) 'search': search,
      },
    );
  }

  AdminStudentItem _studentFromJson(Map<String, dynamic> json) {
    final photo = (json['studentPhoto'] ?? json['photo'] ?? '').toString();
    final avatar = photo.startsWith('http')
        ? photo
        : 'https://ui-avatars.com/api/?name=${Uri.encodeComponent((json['name'] ?? 'S').toString())}&background=1D4ED8&color=fff';
    final status = (json['status'] ?? 'Active').toString();
    return AdminStudentItem(
      id: (json['id'] ?? '').toString(),
      name: (json['name'] ?? 'Student').toString(),
      admissionNo: (json['admissionNo'] ?? json['id'] ?? '').toString(),
      rollNo: (json['rollNo'] ?? json['roll'] ?? '').toString(),
      className: (json['class'] ?? json['className'] ?? 'Class').toString(),
      section: (json['section'] ?? 'A').toString(),
      classId: json['classId']?.toString(),
      sectionId: json['sectionId']?.toString(),
      branchId: (json['branchId'] ?? '1').toString(),
      branchCode: (json['branchCode'] ?? json['branchName'] ?? '').toString(),
      academicYear: (json['academicYear'] ?? '2026-2027').toString(),
      gender: (json['gender'] ?? 'Male').toString(),
      dob: (json['dob'] ?? json['dateOfBirth'] ?? '-').toString(),
      age: (json['age'] as num?)?.toInt() ?? 10,
      parentName: (json['parentName'] ?? json['fatherName'] ?? 'Parent / Guardian').toString(),
      phone: (json['contact'] ?? json['mobile'] ?? json['phone'] ?? '-').toString(),
      email: (json['email'] ?? '-').toString(),
      address: (json['address'] ?? json['presentAddress'] ?? json['permanentAddress'] ?? '-').toString(),
      status: status,
      accountStatus: (json['accountStatus'] ?? (status == 'Deactivated' ? 'Deactivated' : 'Active')).toString(),
      avatar: avatar,
      rawPhoto: photo,
      attendanceRate: (json['attendanceRate'] as num?)?.toDouble() ?? 95.0,
      feesStatus: (json['feeStatus'] ?? json['feesStatus'] ?? 'Paid').toString(),
    );
  }

  AdminTeacherItem _teacherFromJson(
    Map<String, dynamic> json,
    Map<String, String> deptById,
    Map<String, String> desigById,
  ) {
    final photo = (json['profileImage'] ?? json['photo'] ?? '').toString();
    final name = (json['name'] ?? 'Staff').toString();
    final avatar = photo.startsWith('http')
        ? photo
        : 'https://ui-avatars.com/api/?name=${Uri.encodeComponent(name)}&background=0F172A&color=fff';
    final deptName = deptById[(json['departmentId'] ?? '').toString()] ?? '';
    final desigName = desigById[(json['designationId'] ?? '').toString()] ?? '';
    final subject = (json['subject'] ?? (deptName.isNotEmpty ? deptName : desigName)).toString();

    return AdminTeacherItem(
      id: (json['id'] ?? '').toString(),
      name: name,
      teacherId: (json['employeeId'] ?? json['id'] ?? '').toString(),
      subject: subject.isNotEmpty ? subject : 'General',
      classes: (json['classes'] ?? (desigName.isNotEmpty ? desigName : 'Assigned')).toString(),
      status: (json['status'] ?? 'Active').toString(),
      avatar: avatar,
      phone: (json['mobile'] ?? json['phone'] ?? '-').toString(),
      email: (json['email'] ?? '-').toString(),
      qualification: (json['qualification'] ?? '-').toString(),
      experience: (json['experience'] ?? 'Active Staff').toString(),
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

  Future<Map<String, dynamic>> scanQr({
    required String type,
    required String date,
    String? personId,
    String? identifier,
    String? rollNo,
    String? qrCode,
    String? barcode,
    String? attendanceType,
    String? status,
    String? className,
    String? section,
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
        'rollNo': ?rollNo,
        'qrCode': ?qrCode,
        'barcode': ?barcode,
        'attendanceType': ?attendanceType,
        'status': ?status,
        'className': ?className,
        'section': ?section,
        'attendanceMode': ?attendanceMode,
        'branchId': ?branchId,
        'payload': ?payload,
      },
    );
  }

  Future<Map<String, dynamic>> fetchAttendanceBootstrap() async {
    return _client.get('/attendance/bootstrap');
  }

  Future<Map<String, dynamic>> fetchAttendanceWindowStatus({String? date}) async {
    return _client.get(
      '/attendance/window-status',
      query: {
        if (date != null && date.isNotEmpty) 'date': date,
      },
    );
  }

  Future<Map<String, dynamic>> saveAttendanceWindowSettings(
    Map<String, dynamic> settings,
  ) async {
    return _client.put(
      '/qr-attendance/settings',
      body: {'settings': settings},
    );
  }

  Future<Map<String, dynamic>> fetchAttendanceApprovals({
    String status = 'all',
    String branchId = 'all',
  }) async {
    return _client.get(
      '/attendance/approvals',
      query: {
        'status': status,
        'branchId': branchId,
      },
    );
  }

  Future<Map<String, dynamic>> reviewAttendanceApproval({
    required String id,
    required String action,
    String reviewNotes = '',
  }) async {
    return _client.put(
      '/attendance/approvals/${Uri.encodeComponent(id)}/review',
      body: {
        'action': action,
        if (reviewNotes.isNotEmpty) 'reviewNotes': reviewNotes,
      },
    );
  }

  Future<List<Map<String, dynamic>>> fetchEventsBootstrap() async {
    final data = await _client.get('/events/bootstrap');
    return ((data['events'] as List?) ?? const [])
        .whereType<Map<String, dynamic>>()
        .toList();
  }

  Future<Map<String, dynamic>> createEvent(Map<String, dynamic> body) async {
    return _client.post('/events', body: body);
  }

  Future<Map<String, dynamic>> fetchAcademicBootstrap() async {
    return _client.get('/academic/bootstrap');
  }

  Future<List<Map<String, dynamic>>> fetchAdmissions({
    String branchId = 'all',
  }) async {
    final data = await _client.get('/admissions', query: {'branch': branchId});
    return ((data['admissions'] as List?) ?? const [])
        .whereType<Map<String, dynamic>>()
        .toList();
  }

  Future<List<Map<String, dynamic>>> fetchParents({
    String branchId = 'all',
  }) async {
    final data = await _client.get('/parents', query: {'branch': branchId});
    return ((data['parents'] as List?) ?? const [])
        .whereType<Map<String, dynamic>>()
        .toList();
  }

  Future<Map<String, dynamic>> fetchHomeworkBootstrap() async {
    return _client.get('/homework/bootstrap');
  }

  Future<Map<String, dynamic>> fetchExamBootstrap() async {
    return _client.get('/exam/bootstrap');
  }

  Future<Map<String, dynamic>> publishReportCards({
    bool? enabled,
    String? mode,
    String? examId,
    bool? examPublished,
  }) async {
    return _client.put(
      '/exam/report-cards/publish',
      body: {
        'enabled': ?enabled,
        'mode': ?mode,
        if (examId != null && examId.isNotEmpty) 'examId': examId,
        'examPublished': ?examPublished,
      },
    );
  }

  Future<Map<String, dynamic>> fetchDailyActivitiesBootstrap() async {
    return _client.get('/daily-activities/bootstrap');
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

  Future<Map<String, dynamic>> fetchTransportBootstrap() async {
    return _client.get('/transport/bootstrap');
  }

  Future<Map<String, dynamic>> updateStudentTransportControl({
    required String studentId,
    String? admissionNo,
    required String override,
    String reason = '',
  }) async {
    return _client.put(
      '/transport/student-control',
      body: {
        'studentId': studentId,
        'admissionNo': admissionNo ?? studentId,
        'override': override,
        'reason': reason,
      },
    );
  }

  Future<Map<String, dynamic>> fetchOnlineExamBootstrap() async {
    return _client.get('/online-exam/bootstrap');
  }

  Future<Map<String, dynamic>> fetchDocumentsBootstrap({String branchId = 'all'}) async {
    return _client.get('/documents/bootstrap', query: {'branch': branchId});
  }

  Future<Map<String, dynamic>> createDocument(Map<String, dynamic> payload) async {
    return _client.post('/documents', body: payload);
  }

  Future<Map<String, dynamic>> renewDocument(String id, Map<String, dynamic> payload) async {
    return _client.post('/documents/${Uri.encodeComponent(id)}/renew', body: payload);
  }

  Future<Map<String, dynamic>> sendDocumentReminder(String id, {String milestone = '30d', String message = ''}) async {
    return _client.post(
      '/documents/${Uri.encodeComponent(id)}/remind',
      body: {'milestone': milestone, 'message': message},
    );
  }

  Future<Map<String, dynamic>> runDocumentReminders({String branchId = 'all'}) async {
    return _client.post('/documents/run-reminders', body: {'branchId': branchId});
  }

  Future<Map<String, dynamic>> deleteDocument(String id) async {
    return _client.delete('/documents/${Uri.encodeComponent(id)}');
  }

  Future<List<Map<String, dynamic>>> fetchIdCardTemplates() async {
    final data = await _client.get('/id-card-templates');
    return ((data['templates'] as List?) ?? const [])
        .whereType<Map<String, dynamic>>()
        .toList();
  }

  Future<Map<String, dynamic>> fetchCertificateBootstrap({
    String branchId = 'all',
  }) async {
    return _client.get(
      '/certificate-templates/bootstrap',
      query: {'branch': branchId},
    );
  }

  Future<Map<String, dynamic>> createCertificateTemplate(
    Map<String, dynamic> payload,
  ) async {
    return _client.post('/certificate-templates', body: payload);
  }

  Future<Map<String, dynamic>> updateCertificateTemplate(
    String id,
    Map<String, dynamic> payload,
  ) async {
    return _client.put(
      '/certificate-templates/${Uri.encodeComponent(id)}',
      body: payload,
    );
  }

  Future<void> deleteCertificateTemplate(String id) async {
    await _client.delete('/certificate-templates/${Uri.encodeComponent(id)}');
  }

  Future<Map<String, dynamic>> issueCertificates(
    Map<String, dynamic> payload,
  ) async {
    return _client.post('/issued-certificates/batch', body: payload);
  }

  Future<Map<String, dynamic>> updateIssuedCertificateStatus(
    String id,
    String status,
  ) async {
    return _client.put(
      '/issued-certificates/${Uri.encodeComponent(id)}/status',
      body: {'status': status},
    );
  }

  Future<List<Map<String, dynamic>>> fetchIssuedIdCards({
    String branchId = 'all',
  }) async {
    final data = await _client.get('/issued-id-cards', query: {'branch': branchId});
    return ((data['cards'] as List?) ?? (data['issuedCards'] as List?) ?? const [])
        .whereType<Map<String, dynamic>>()
        .toList();
  }

  Future<Map<String, dynamic>> fetchSettingsBootstrap() async {
    return _client.get('/settings/bootstrap');
  }

  Future<Map<String, dynamic>> fetchStaffDutiesBootstrap({
    String branchId = 'all',
    String? date,
  }) async {
    return _client.get('/staff-duties/bootstrap', query: {
      'branchId': branchId,
      if (date != null && date.isNotEmpty) 'date': date,
    });
  }

  Future<Map<String, dynamic>> loadStaffDutyTemplate({
    required String branchId,
    String? date,
  }) async {
    return _client.post('/staff-duties/workbook/load-template', body: {
      'branchId': branchId,
      if (date != null && date.isNotEmpty) 'date': date,
    });
  }

  Future<Map<String, dynamic>> saveStaffDutyWorkbookRoster(
    Map<String, dynamic> payload,
  ) async {
    return _client.put('/staff-duties/workbook/roster', body: payload);
  }

  Future<Map<String, dynamic>> updateStaffDutyDailyLog(
    Map<String, dynamic> payload,
  ) async {
    return _client.put('/staff-duties/workbook/daily-log', body: payload);
  }

  Future<Map<String, dynamic>> setStaffDutiesEnabled(bool enabled) async {
    return _client.put('/staff-duties/feature', body: {'enabled': enabled});
  }

  Future<Map<String, dynamic>> createStaffDuty(Map<String, dynamic> payload) async {
    return _client.post('/staff-duties', body: payload);
  }

  Future<Map<String, dynamic>> updateStaffDuty(String id, Map<String, dynamic> payload) async {
    return _client.put('/staff-duties/${Uri.encodeComponent(id)}', body: payload);
  }

  Future<void> deleteStaffDuty(String id) async {
    await _client.delete('/staff-duties/${Uri.encodeComponent(id)}');
  }

  Future<Map<String, dynamic>> fetchIncidentsBootstrap({String branchId = 'all'}) async {
    return _client.get('/incidents/bootstrap', query: {'branch': branchId});
  }

  Future<Map<String, dynamic>> createIncident(Map<String, dynamic> payload) async {
    return _client.post('/incidents', body: payload);
  }

  Future<Map<String, dynamic>> reviewIncident(String id, Map<String, dynamic> payload) async {
    return _client.post('/incidents/${Uri.encodeComponent(id)}/review', body: payload);
  }

  Future<void> deleteIncident(String id) async {
    await _client.delete('/incidents/${Uri.encodeComponent(id)}');
  }

  Future<Map<String, dynamic>> fetchPropertyMaintenanceBootstrap({String branchId = 'all'}) async {
    return _client.get('/property-maintenance/bootstrap', query: {'branch': branchId});
  }

  Future<Map<String, dynamic>> createPropertyMaintenance(Map<String, dynamic> payload) async {
    return _client.post('/property-maintenance', body: payload);
  }

  Future<Map<String, dynamic>> updatePropertyMaintenance(String id, Map<String, dynamic> payload) async {
    return _client.put('/property-maintenance/${Uri.encodeComponent(id)}', body: payload);
  }

  Future<void> deletePropertyMaintenance(String id) async {
    await _client.delete('/property-maintenance/${Uri.encodeComponent(id)}');
  }

  Future<Map<String, dynamic>> fetchStaffAdmissionsBootstrap({String branchId = 'all'}) async {
    return _client.get('/staff-admissions/bootstrap', query: {'branch': branchId});
  }

  Future<Map<String, dynamic>> createStaffAdmission(Map<String, dynamic> payload) async {
    return _client.post('/staff-admissions', body: payload);
  }

  Future<Map<String, dynamic>> updateStaffAdmission(String id, Map<String, dynamic> payload) async {
    return _client.put('/staff-admissions/${Uri.encodeComponent(id)}', body: payload);
  }

  Future<Map<String, dynamic>> reviewStaffAdmission(String id, Map<String, dynamic> payload) async {
    return _client.post('/staff-admissions/${Uri.encodeComponent(id)}/review', body: payload);
  }

  Future<void> deleteStaffAdmission(String id) async {
    await _client.delete('/staff-admissions/${Uri.encodeComponent(id)}');
  }

  Future<Map<String, dynamic>> fetchSalaryBootstrap({String branchId = 'all', String? month}) async {
    return _client.get('/salary/bootstrap', query: {
      'branch': branchId,
      if (month != null && month.isNotEmpty) 'month': month,
    });
  }

  Future<Map<String, dynamic>> upsertSalaryStructure(String employeeId, Map<String, dynamic> payload) async {
    return _client.put('/salary/structures/${Uri.encodeComponent(employeeId)}', body: payload);
  }

  Future<Map<String, dynamic>> generateMonthlyPayroll(Map<String, dynamic> payload) async {
    return _client.post('/salary/generate', body: payload);
  }

  Future<Map<String, dynamic>> updatePayslip(String id, Map<String, dynamic> payload) async {
    return _client.put('/salary/payslips/${Uri.encodeComponent(id)}', body: payload);
  }

  Future<void> deletePayslip(String id) async {
    await _client.delete('/salary/payslips/${Uri.encodeComponent(id)}');
  }
}
