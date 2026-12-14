import 'dart:convert';
import 'package:flutter/material.dart';
import 'package:flutter_screenutil/flutter_screenutil.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:http/http.dart' as http;
import 'package:http/testing.dart';
import 'package:shared_preferences/shared_preferences.dart';
import 'package:jhschool_admin/data/mock_data.dart';
import 'package:jhschool_admin/models/models.dart';
import 'package:jhschool_admin/modules/admin/screens/admin_academic_screen.dart';
import 'package:jhschool_admin/modules/admin/screens/admin_admission_screen.dart';
import 'package:jhschool_admin/modules/admin/screens/admin_attendance_screen.dart';
import 'package:jhschool_admin/modules/super_admin/screens/admin_branch_screen.dart';
import 'package:jhschool_admin/modules/admin/screens/admin_card_management_screen.dart';
import 'package:jhschool_admin/modules/admin/screens/admin_daily_activities_screen.dart';
import 'package:jhschool_admin/modules/admin/screens/admin_dashboard_screen.dart';
import 'package:jhschool_admin/modules/admin/screens/admin_employee_screen.dart';
import 'package:jhschool_admin/modules/admin/screens/admin_events_screen.dart';
import 'package:jhschool_admin/modules/admin/screens/admin_exam_master_screen.dart';
import 'package:jhschool_admin/modules/admin/screens/admin_fees_finance_screen.dart';
import 'package:jhschool_admin/modules/super_admin/screens/admin_frontend_screen.dart';
import 'package:jhschool_admin/modules/admin/screens/admin_homework_screen.dart';
import 'package:jhschool_admin/modules/admin/screens/admin_inventory_screen.dart';
import 'package:jhschool_admin/modules/admin/screens/admin_office_accounting_screen.dart';
import 'package:jhschool_admin/modules/admin/screens/admin_online_exam_screen.dart';
import 'package:jhschool_admin/modules/admin/screens/admin_parents_screen.dart';
import 'package:jhschool_admin/modules/admin/screens/admin_qr_attendance_screen.dart';
import 'package:jhschool_admin/modules/admin/screens/admin_results_screen.dart';
import 'package:jhschool_admin/modules/super_admin/screens/admin_settings_screen.dart';
import 'package:jhschool_admin/modules/admin/screens/admin_students_screen.dart';
import 'package:jhschool_admin/modules/admin/screens/admin_supervision_screen.dart';
import 'package:jhschool_admin/modules/admin/screens/admin_teachers_screen.dart';
import 'package:jhschool_admin/services/api_client.dart';
import 'package:jhschool_admin/state/app_state.dart';
import 'package:jhschool_admin/widgets/app_drawer.dart';

void main() {
  setUp(() {
    SharedPreferences.setMockInitialValues({});
  });

  MockClient buildMockAdminClient({String role = 'super_admin', String branchId = 'all'}) {
    return MockClient((request) async {
      final path = request.url.path;
      if (path.endsWith('/auth/login')) {
        return http.Response(
          jsonEncode({
            'token': 'admin_tok',
            'user': {
              'id': 1,
              'email': role == 'super_admin' ? 'jhadmin@gmail.com' : 'admin1@jhschool.local',
              'role': role,
              'displayName': role == 'super_admin' ? 'JH Super Admin' : 'Admin 1 (JH School)',
              'branchId': branchId,
            },
          }),
          200,
          headers: {'content-type': 'application/json'},
        );
      }
      if (path.endsWith('/reports/summary')) {
        final b = request.url.queryParameters['branch'] ?? 'all';
        return http.Response(
          jsonEncode({
            'branch': b,
            'students': {
              'totals': {
                'total': b == '2' ? 148 : 480,
                'male': 228,
                'female': 252,
                'active': 470,
                'inactive': 10,
                'pendingAdmissions': 6,
              },
            },
            'fees': {
              'rows': [
                {
                  'className': 'Std I',
                  'students': 40,
                  'target': 400000,
                  'collected': 300000,
                  'due': 100000,
                  'rate': 75.0,
                },
              ],
              'totals': {
                'target': 2880000,
                'collected': 2160000,
                'due': 720000,
                'rate': 75.0,
              },
            },
            'attendance': {
              'rows': [
                {'date': '2026-12-02', 'module': 'Register: student', 'total': 480, 'present': 460, 'absent': 20},
              ],
              'totals': {
                'averageRate': 96.0,
                'present': 460,
                'absent': 20,
                'totalRecords': 480,
                'totalEmployees': 30,
                'activeEmployees': 28,
              },
            },
          }),
          200,
          headers: {'content-type': 'application/json'},
        );
      }
      if (path.endsWith('/branches')) {
        return http.Response(
          jsonEncode({
            'branches': [
              {
                'id': 'all',
                'code': 'ALL',
                'name': 'All Branches (Combined)',
                'shortName': 'All Campuses',
                'location': 'Lalpet',
                'principal': 'M.H. Ismail',
                'phone': '+91 94432 12345',
                'stats': {'totalStudents': 714, 'teachersCount': 29, 'staffCount': 19},
                'classes': ['LKG', 'UKG'],
              },
              {
                'id': '1',
                'code': 'JH-MAIN',
                'name': 'JH SCHOOL (Main Campus)',
                'shortName': 'JH School Main',
                'location': 'Main School Road, Lalpet',
                'principal': 'M.H. Ismail',
                'phone': '+91 94432 12345',
                'stats': {'totalStudents': 480, 'teachersCount': 18, 'staffCount': 12},
                'classes': ['LKG', 'UKG'],
              },
              {
                'id': '2',
                'code': 'IH-MAD',
                'name': 'IH MADARASA (Islamic Branch)',
                'shortName': 'IH Madarasa',
                'location': 'V. Kulakkudi Road',
                'principal': 'Moulavi Noorul Ameen',
                'phone': '+91 98421 98765',
                'stats': {'totalStudents': 148, 'teachersCount': 7, 'staffCount': 4},
                'classes': ['Hifz Quran'],
              },
            ],
          }),
          200,
          headers: {'content-type': 'application/json'},
        );
      }
      if (path.endsWith('/students') && request.method == 'GET') {
        return http.Response(
          jsonEncode({
            'students': [
              {
                'id': 'JH-2026-001',
                'admissionNo': 'JH-2026-001',
                'name': 'Live MySQL Student',
                'class': 'Std I',
                'section': 'A',
                'gender': 'Male',
                'parentName': 'Live Parent',
                'contact': '+91 90000 11111',
                'branchId': '1',
                'status': 'Active',
              },
            ],
          }),
          200,
          headers: {'content-type': 'application/json'},
        );
      }
      if (path.endsWith('/employees/bootstrap')) {
        return http.Response(
          jsonEncode({
            'departments': [
              {'id': 'dept-1', 'name': 'Mathematics'},
            ],
            'designations': [
              {'id': 'desig-1', 'name': 'Senior Teacher'},
            ],
            'employees': [
              {
                'id': 'emp-3',
                'employeeId': 'EMP-003',
                'name': 'Live Teacher User',
                'role': 'Teacher',
                'branchId': '1',
                'departmentId': 'dept-1',
                'designationId': 'desig-1',
                'mobile': '+91 98765 11111',
                'email': 'teacher@jhschool.local',
                'status': 'Active',
              },
            ],
          }),
          200,
          headers: {'content-type': 'application/json'},
        );
      }
      if (path.endsWith('/student-accounting/bootstrap')) {
        return http.Response(
          jsonEncode({
            'collections': {
              'offlinePayments': [
                {
                  'id': 'PAY-1',
                  'studentName': 'Live Payer',
                  'class': 'Std I',
                  'amount': 15000,
                  'paymentType': 'UPI',
                  'paymentDate': '2026-12-01',
                  'receiptNo': 'RCP-900',
                  'branchId': '1',
                  'status': 'Verified',
                },
              ],
              'invoices': [],
            },
          }),
          200,
          headers: {'content-type': 'application/json'},
        );
      }
      if (path.endsWith('/office-accounting/bootstrap')) {
        return http.Response(
          jsonEncode({
            'collections': {
              'transactions': [
                {
                  'id': 'TX-1',
                  'type': 'Expense',
                  'description': 'Live Lab Supplies',
                  'amount': 12500,
                  'date': '2026-12-01',
                  'voucherHead': 'Academic',
                  'branchId': '1',
                },
              ],
            },
          }),
          200,
          headers: {'content-type': 'application/json'},
        );
      }
      if (path.endsWith('/attendance/bootstrap')) {
        return http.Response(
          jsonEncode({
            'students': [
              {
                'id': 'JH-2026-001',
                'name': 'Live Attendance Student',
                'class': 'Standard III',
                'section': 'A',
              },
            ],
          }),
          200,
          headers: {'content-type': 'application/json'},
        );
      }
      if (path.endsWith('/qr-attendance/bootstrap')) {
        return http.Response(
          jsonEncode({
            'students': [
              {
                'id': 'JH-2026-001',
                'name': 'QR Verified Student',
                'class': 'Standard III',
                'section': 'A',
                'branchId': '1',
              },
            ],
          }),
          200,
          headers: {'content-type': 'application/json'},
        );
      }
      if (path.endsWith('/qr-attendance/records')) {
        return http.Response(
          jsonEncode({'records': []}),
          200,
          headers: {'content-type': 'application/json'},
        );
      }
      if (path.endsWith('/qr-attendance/scan') && request.method == 'POST') {
        return http.Response(
          jsonEncode({
            'record': {
              'personId': 'JH-2026-001',
              'name': 'QR Verified Student',
              'class': 'Standard III',
              'section': 'A',
              'scanTime': '08:05',
              'status': 'Present',
            },
          }),
          200,
          headers: {'content-type': 'application/json'},
        );
      }
      if (path.endsWith('/events/bootstrap')) {
        return http.Response(
          jsonEncode({
            'events': [
              {
                'id': 'EV-LIVE-1',
                'name': 'Live Convocation Ceremony',
                'eventType': 'Academic',
                'date': '2026-12-20',
                'venue': 'Main Auditorium',
                'status': 'Confirmed',
              },
            ],
          }),
          200,
          headers: {'content-type': 'application/json'},
        );
      }
      if (path.endsWith('/academic/bootstrap')) {
        return http.Response(
          jsonEncode({
            'classes': [{'id': 'c1', 'name': 'Std I'}, {'id': 'c2', 'name': 'Std II'}],
            'sections': [{'id': 's1', 'name': 'A'}],
            'subjects': [{'id': 'sub1', 'name': 'Live Physics'}],
            'teachers': [{'id': 't1', 'name': 'Prof. Live'}],
            'timetableEntries': [
              {'startTime': '09:00', 'endTime': '09:45', 'classId': 'c1', 'subjectId': 'sub1', 'teacherId': 't1'},
            ],
          }),
          200,
          headers: {'content-type': 'application/json'},
        );
      }
      if (path.endsWith('/admissions')) {
        return http.Response(
          jsonEncode({
            'admissions': [
              {'id': 'A1', 'registerNo': 'REG-99', 'name': 'Live Applicant', 'class': 'Std I', 'section': 'A', 'status': 'Pending', 'branchId': '1'},
            ],
          }),
          200,
          headers: {'content-type': 'application/json'},
        );
      }
      if (path.endsWith('/parents')) {
        return http.Response(
          jsonEncode({
            'parents': [
              {'id': 'P1', 'name': 'Live Guardian', 'studentName': 'Child One', 'studentClass': 'Std I-A', 'phone': '9000011111', 'branchId': '1'},
            ],
          }),
          200,
          headers: {'content-type': 'application/json'},
        );
      }
      if (path.endsWith('/homework/bootstrap')) {
        return http.Response(
          jsonEncode({
            'assignments': [
              {'id': 'HW1', 'title': 'Live Admin Homework', 'subject': 'Maths', 'className': 'Std I', 'section': 'A', 'teacherName': 'Mrs. X', 'status': 'Published'},
            ],
            'submissions': [],
          }),
          200,
          headers: {'content-type': 'application/json'},
        );
      }
      if (path.endsWith('/exam/bootstrap')) {
        return http.Response(
          jsonEncode({
            'examTerms': [{'id': 'ET1', 'name': 'Term 1'}],
            'examSetups': [{'id': 'EX1', 'examName': 'Live Quarterly Setup', 'examTermId': 'ET1', 'className': 'Std I', 'status': 'Published', 'subjects': ['Maths']}],
            'examHalls': [{'id': 'H1', 'hallName': 'Live Exam Hall 9', 'hallNumber': 'H9', 'building': 'Main', 'floor': 'Ground', 'capacity': 32, 'status': 'Active'}],
            'marksEntries': [{'examId': 'EX1', 'studentId': 'S1', 'obtainedMarks': 96}],
            'students': [{'id': 'S1', 'name': 'Topper Kid'}],
          }),
          200,
          headers: {'content-type': 'application/json'},
        );
      }
      if (path.endsWith('/online-exam/bootstrap')) {
        return http.Response(
          jsonEncode({
            'onlineExams': [{'id': 'OE1', 'title': 'Live Olympiad Quiz', 'subject': 'Science', 'className': 'Std II', 'questionCount': 15, 'durationMinutes': 20, 'status': 'Live'}],
            'results': [],
          }),
          200,
          headers: {'content-type': 'application/json'},
        );
      }
      if (path.endsWith('/daily-activities/bootstrap')) {
        return http.Response(
          jsonEncode({
            'studentActivities': [
              {'className': 'Std I', 'section': 'A', 'recordedBy': 'Prof. Live', 'activityType': 'Reading', 'title': 'Live Reading Session', 'date': 'Today', 'status': 'Verified'},
            ],
          }),
          200,
          headers: {'content-type': 'application/json'},
        );
      }
      if (path.endsWith('/issued-id-cards')) {
        return http.Response(
          jsonEncode({
            'cards': [
              {'id': 'CARD-1', 'holderName': 'Live Card Student', 'className': 'Std I - A', 'cardNumber': 'JH-CARD-01', 'status': 'Active'},
            ],
          }),
          200,
          headers: {'content-type': 'application/json'},
        );
      }
      if (path.endsWith('/settings/bootstrap')) {
        return http.Response(
          jsonEncode({
            'sessions': [{'name': '2027-2028'}],
            'globalSettings': {'workingHours': '08:00 AM – 03:00 PM'},
          }),
          200,
          headers: {'content-type': 'application/json'},
        );
      }
      if (path.endsWith('/transport/bootstrap')) {
        return http.Response(
          jsonEncode({
            'routes': [{'id': 'R1', 'routeName': 'Live Route Alpha', 'vehicleId': 'V1', 'driverId': 'D1', 'status': 'Active'}],
            'vehicles': [{'id': 'V1', 'vehicleNo': 'TN 31 LIVE 1'}],
            'drivers': [{'id': 'D1', 'name': 'Live Driver'}],
            'stoppages': [{'routeId': 'R1'}],
            'studentAllocations': [{'routeId': 'R1'}],
          }),
          200,
          headers: {'content-type': 'application/json'},
        );
      }
      return http.Response(jsonEncode({'message': 'Not found'}), 404);
    });
  }

  testWidgets('AdminDashboardScreen loads live summary for Super Admin and allows campus switch',
      (WidgetTester tester) async {
    tester.view.physicalSize = const Size(1080, 2400);
    tester.view.devicePixelRatio = 2.625;
    addTearDown(() => tester.view.resetPhysicalSize());

    final client = ApiClient(
      baseUrl: 'http://127.0.0.1:3001/api',
      httpClient: buildMockAdminClient(),
    );
    final state = AppState(apiClient: client);
    await state.loginWithCredentials(email: 'superadmin', password: 'password');

    await tester.pumpWidget(
      ScreenUtilInit(
        designSize: const Size(390, 844),
        builder: (context, child) => MaterialApp(home: AdminDashboardScreen(state: state)),
      ),
    );
    await tester.pump();
    await tester.pump(const Duration(milliseconds: 500));

    expect(find.text('JH Super Admin'), findsOneWidget);
    expect(find.text('480'), findsWidgets);
    expect(find.text('75%'), findsOneWidget);
    expect(find.text('96%'), findsOneWidget);

    // Switch to IH INSTITUTION (branch 2) and verify live summary updates to 148
    state.setSelectedInstitution(mockInstitutions[1]);
    await tester.pump();
    await tester.pump(const Duration(milliseconds: 500));
    expect(find.text('148'), findsWidgets);
  });

  testWidgets('AdminStudentsScreen, AdminTeachersScreen, AdminBranchScreen, AdminFeesFinanceScreen load live API data',
      (WidgetTester tester) async {
    tester.view.physicalSize = const Size(1080, 2400);
    tester.view.devicePixelRatio = 2.625;
    addTearDown(() => tester.view.resetPhysicalSize());

    final client = ApiClient(
      baseUrl: 'http://127.0.0.1:3001/api',
      httpClient: buildMockAdminClient(role: 'admin', branchId: '1'),
    );
    final state = AppState(apiClient: client);
    await state.loginWithCredentials(email: 'admin1@jhschool.local', password: 'password');

    expect(state.isSuperAdmin, isFalse);
    expect(state.currentRole, UserRole.admin);

    await tester.pumpWidget(
      ScreenUtilInit(
        designSize: const Size(390, 844),
        builder: (context, child) => MaterialApp(home: AdminStudentsScreen(state: state)),
      ),
    );
    await tester.pump();
    await tester.pump(const Duration(milliseconds: 500));
    expect(find.text('Live MySQL Student'), findsOneWidget);
    expect(find.text('JH-2026-001'), findsOneWidget);

    await tester.pumpWidget(
      ScreenUtilInit(
        designSize: const Size(390, 844),
        builder: (context, child) => MaterialApp(home: AdminTeachersScreen(state: state)),
      ),
    );
    await tester.pump();
    await tester.pump(const Duration(milliseconds: 500));
    expect(find.text('Live Teacher User'), findsOneWidget);
    expect(find.text('EMP-003'), findsOneWidget);

    await tester.pumpWidget(
      ScreenUtilInit(
        designSize: const Size(390, 844),
        builder: (context, child) => MaterialApp(home: AdminBranchScreen(state: state)),
      ),
    );
    await tester.pump();
    await tester.pump(const Duration(milliseconds: 500));
    expect(find.text('JH SCHOOL (Main Campus)'), findsOneWidget);
    expect(find.text('2 Active Branches'), findsOneWidget);

    await tester.pumpWidget(
      ScreenUtilInit(
        designSize: const Size(390, 844),
        builder: (context, child) => MaterialApp(home: AdminFeesFinanceScreen(state: state)),
      ),
    );
    await tester.pump();
    await tester.pump(const Duration(milliseconds: 500));
    expect(find.text('₹ 28,80,000'), findsOneWidget);
    expect(find.text('Collected (75%)'), findsOneWidget);

    await tester.pumpWidget(
      ScreenUtilInit(
        designSize: const Size(390, 844),
        builder: (context, child) => MaterialApp(home: AdminAttendanceScreen(state: state)),
      ),
    );
    await tester.pump();
    await tester.pump(const Duration(milliseconds: 500));
    expect(find.text('Standard III – A'), findsOneWidget);

    await tester.pumpWidget(
      ScreenUtilInit(
        designSize: const Size(390, 844),
        builder: (context, child) => MaterialApp(home: AdminEventsScreen(state: state)),
      ),
    );
    await tester.pump();
    await tester.pump(const Duration(milliseconds: 500));
    expect(find.text('Live Convocation Ceremony'), findsOneWidget);

    await tester.pumpWidget(
      ScreenUtilInit(
        designSize: const Size(390, 844),
        builder: (context, child) => MaterialApp(
          home: Scaffold(body: AdminQrAttendanceScreen(state: state)),
        ),
      ),
    );
    await tester.pump();
    await tester.pump(const Duration(milliseconds: 500));
    await tester.tap(find.text('SIMULATE QR SCAN'));
    await tester.pump();
    await tester.pump(const Duration(milliseconds: 500));
    expect(find.text('QR VERIFIED STUDENT'), findsOneWidget);

    // Phase 6 remaining Admin sub-screens
    for (final entry in <MapEntry<Widget, String>>[
      MapEntry(AdminAcademicScreen(state: state), 'Live Physics'),
      MapEntry(AdminAdmissionScreen(state: state), 'Live Applicant'),
      MapEntry(AdminParentsScreen(state: state), 'Live Guardian'),
      MapEntry(AdminEmployeeScreen(state: state), 'Live Teacher User'),
      MapEntry(AdminOfficeAccountingScreen(state: state), 'Live Lab Supplies'),
      MapEntry(AdminHomeworkScreen(state: state), 'Live Admin Homework'),
      MapEntry(AdminResultsScreen(state: state), 'Topper Kid (96%)'),
      MapEntry(AdminExamMasterScreen(state: state), 'Live Quarterly Setup'),
      MapEntry(AdminOnlineExamScreen(state: state), 'Live Olympiad Quiz'),
      MapEntry(AdminDailyActivitiesScreen(state: state), 'Live Reading Session'),
      MapEntry(AdminSupervisionScreen(state: state), 'Live Exam Hall 9 (H9)'),
      MapEntry(AdminSupervisionScreen(state: state, initialTab: 1), 'Live Route Alpha'),
      MapEntry(AdminInventoryScreen(state: state), 'School Uniform Set (Std I–V)'),
      MapEntry(AdminCardManagementScreen(state: state), 'Live Card Student'),
      MapEntry(AdminFrontendScreen(state: state), 'Admissions Open'),
      MapEntry(AdminSettingsScreen(state: state), 'Active Institution'),
    ]) {
      await tester.pumpWidget(
        ScreenUtilInit(
          designSize: const Size(390, 844),
          builder: (context, child) => MaterialApp(home: entry.key),
        ),
      );
      await tester.pump();
      await tester.pump(const Duration(milliseconds: 500));
      expect(find.textContaining(entry.value), findsWidgets);
    }
  });

  testWidgets('Role separation: School Owner vs Branch Principal and read-only Homework monitor',
      (WidgetTester tester) async {
    tester.view.physicalSize = const Size(1080, 2400);
    tester.view.devicePixelRatio = 2.625;
    addTearDown(() => tester.view.resetPhysicalSize());

    // 1. School Owner (super_admin)
    final ownerClient = ApiClient(
      baseUrl: 'http://127.0.0.1:3001/api',
      httpClient: buildMockAdminClient(role: 'super_admin', branchId: 'all'),
    );
    final ownerState = AppState(apiClient: ownerClient);
    await ownerState.loginWithCredentials(email: 'superadmin', password: 'password');

    await tester.pumpWidget(
      ScreenUtilInit(
        designSize: const Size(390, 844),
        builder: (context, child) => MaterialApp(
          home: Scaffold(
            drawer: AppDrawer(state: ownerState),
            body: AdminDashboardScreen(state: ownerState),
          ),
        ),
      ),
    );
    await tester.pump();
    await tester.pump(const Duration(milliseconds: 500));

    expect(find.text('School Owner • Super Admin'), findsOneWidget);
    expect(find.text('Welcome, School Owner! 👋'), findsOneWidget);
    expect(find.text('Switch Institution'), findsOneWidget);
    expect(find.text('School Owner Controls (All Branches)'), findsOneWidget);

    // 2. Branch Principal (admin scoped to branch 1)
    final principalClient = ApiClient(
      baseUrl: 'http://127.0.0.1:3001/api',
      httpClient: buildMockAdminClient(role: 'admin', branchId: '1'),
    );
    final principalState = AppState(apiClient: principalClient);
    await principalState.loginWithCredentials(
      email: 'admin1@jhschool.local',
      password: 'password',
    );

    expect(principalState.isBranchPrincipal, isTrue);
    expect(principalState.isSuperAdmin, isFalse);

    // Owner-only screens are guarded for Branch Principal
    principalState.navigate('branch');
    expect(principalState.currentScreen, 'dashboard');
    principalState.navigate('settings');
    expect(principalState.currentScreen, 'dashboard');
    principalState.switchInstitution();
    expect(principalState.currentScreen, 'dashboard');

    await tester.pumpWidget(
      ScreenUtilInit(
        designSize: const Size(390, 844),
        builder: (context, child) => MaterialApp(
          home: Scaffold(
            drawer: AppDrawer(state: principalState),
            body: AdminDashboardScreen(state: principalState),
          ),
        ),
      ),
    );
    await tester.pump();
    await tester.pump(const Duration(milliseconds: 500));

    expect(find.text('Principal Dashboard'), findsOneWidget);
    expect(find.text('Branch Principal'), findsOneWidget);
    expect(find.text('Welcome, Principal! 👋'), findsOneWidget);
    expect(find.text('Switch Institution'), findsNothing);
    expect(find.text('Homework'), findsNothing);
    expect(find.text('Branch Principal Desk (JH SCHOOL)'), findsOneWidget);

    // Verify Drawer hides Branch, Settings, and Teacher Portal View for Principal
    await tester.pumpWidget(
      ScreenUtilInit(
        designSize: const Size(390, 844),
        builder: (context, child) => MaterialApp(
          home: Scaffold(body: AppDrawer(state: principalState)),
        ),
      ),
    );
    await tester.pump();
    expect(find.text('Branch'), findsNothing);
    expect(find.text('Settings'), findsNothing);
    expect(find.text('Teacher Portal View'), findsNothing);
    await tester.drag(find.byType(ListView), const Offset(0, -600));
    await tester.pump();
    expect(find.text('Help & Support'), findsOneWidget);

    // 3. Homework Monitor is read-only for Owner and Principal (no Assign Homework button)
    await tester.pumpWidget(
      ScreenUtilInit(
        designSize: const Size(390, 844),
        builder: (context, child) => MaterialApp(home: AdminHomeworkScreen(state: principalState)),
      ),
    );
    await tester.pump();
    await tester.pump(const Duration(milliseconds: 500));

    expect(find.text('Homework Monitor'), findsOneWidget);
    expect(find.text('View Only'), findsOneWidget);
    expect(find.text('Assign Homework'), findsNothing);
    expect(find.text('Publish Homework'), findsNothing);
    expect(find.text('Live Admin Homework'), findsOneWidget);
  });
}
