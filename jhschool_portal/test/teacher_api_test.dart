import 'dart:convert';
import 'package:flutter/material.dart';
import 'package:flutter_screenutil/flutter_screenutil.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:http/http.dart' as http;
import 'package:http/testing.dart';
import 'package:shared_preferences/shared_preferences.dart';
import 'package:jhschool_portal/models/models.dart';
import 'package:jhschool_portal/modules/teacher/screens/daily_activity_management_screen.dart';
import 'package:jhschool_portal/modules/teacher/screens/homework_management_screen.dart';
import 'package:jhschool_portal/modules/teacher/screens/teacher_attendance_screen.dart';
import 'package:jhschool_portal/modules/teacher/screens/teacher_overview_screen.dart';
import 'package:jhschool_portal/modules/teacher/screens/teacher_transport_screen.dart';
import 'package:jhschool_portal/services/api_client.dart';
import 'package:jhschool_portal/state/app_state.dart';

void main() {
  setUp(() {
    SharedPreferences.setMockInitialValues({});
  });

  testWidgets('Teacher portal screens load and write via live TeacherService APIs',
      (WidgetTester tester) async {
    tester.view.physicalSize = const Size(1080, 2400);
    tester.view.devicePixelRatio = 2.0;
    addTearDown(() {
      tester.view.resetPhysicalSize();
      tester.view.resetDevicePixelRatio();
    });

    Map<String, dynamic>? savedAttendanceBody;
    Map<String, dynamic>? createdHomeworkBody;
    Map<String, dynamic>? savedActivityBody;

    final mockHttp = MockClient((request) async {
      final path = request.url.path;
      if (path.endsWith('/auth/login')) {
        return http.Response(
          jsonEncode({
            'token': 'teacher_tok',
            'user': {
              'id': 4,
              'email': 'teacher@jhschool.local',
              'role': 'teacher',
              'displayName': 'Rizwana Begum (Teacher)',
              'branchId': '1',
              'employeeId': 'emp-3',
            },
          }),
          200,
          headers: {'content-type': 'application/json'},
        );
      }
      if (path.endsWith('/employees/me')) {
        return http.Response(
          jsonEncode({
            'employee': {
              'id': 'emp-3',
              'employeeId': 'EMP-2026-003',
              'name': 'Mrs. Rizwana Begum',
              'departmentId': 'dept-1',
              'designationId': 'desig-1',
              'mobile': '+91 98765 00003',
              'email': 'teacher@jhschool.local',
              'classAssigned': 'Standard III',
              'sectionAssigned': 'A',
            },
            'departments': [
              {'id': 'dept-1', 'name': 'Teaching Staff'},
            ],
            'designations': [
              {'id': 'desig-1', 'name': 'Senior Teacher'},
            ],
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
                'id': 'evt-1',
                'name': 'Annual Sports Meet',
                'description': 'Scheduled for Friday morning at Main Ground.',
              },
            ],
          }),
          200,
          headers: {'content-type': 'application/json'},
        );
      }
      if (path.endsWith('/attendance/bootstrap')) {
        return http.Response(
          jsonEncode({
            'classes': ['Standard III'],
            'sections': ['A'],
            'students': [
              {
                'id': 'JH-2026-001',
                'admissionNo': 'JH-2026-001',
                'rollNo': '01',
                'name': 'Live Attendance Student',
                'className': 'Standard III',
                'section': 'A',
                'branchId': '1',
              },
            ],
          }),
          200,
          headers: {'content-type': 'application/json'},
        );
      }
      if (path.endsWith('/attendance/records') && request.method == 'GET') {
        return http.Response(
          jsonEncode({'records': []}),
          200,
          headers: {'content-type': 'application/json'},
        );
      }
      if (path.endsWith('/attendance/records') && request.method == 'PUT') {
        savedAttendanceBody = jsonDecode(request.body) as Map<String, dynamic>;
        return http.Response(
          jsonEncode({'saved': 1}),
          200,
          headers: {'content-type': 'application/json'},
        );
      }
      if (path.endsWith('/homework/bootstrap')) {
        return http.Response(
          jsonEncode({
            'classes': ['Standard III', 'Standard IV'],
            'assignments': [
              {
                'id': 'HW-901',
                'title': 'Live DB Homework',
                'className': 'Standard III',
                'subject': 'Mathematics',
                'submissionDeadline': '2026-12-10',
                'status': 'Published',
                'description': 'Solve chapter 3.',
              },
            ],
            'submissions': [],
            'subjectsByClass': {},
          }),
          200,
          headers: {'content-type': 'application/json'},
        );
      }
      if (path.endsWith('/homework') && request.method == 'POST') {
        createdHomeworkBody = jsonDecode(request.body) as Map<String, dynamic>;
        return http.Response(
          jsonEncode({
            'assignment': {
              'id': 'HW-902',
              'title': createdHomeworkBody!['title'],
              'className': createdHomeworkBody!['className'],
              'subject': createdHomeworkBody!['subject'],
              'submissionDeadline': createdHomeworkBody!['submissionDeadline'],
              'status': 'Published',
              'description': createdHomeworkBody!['description'],
            },
          }),
          201,
          headers: {'content-type': 'application/json'},
        );
      }
      if (path.endsWith('/daily-activities/bootstrap')) {
        return http.Response(
          jsonEncode({
            'activities': [
              {
                'id': 'ACT-1',
                'title': 'Quran Recitation Drill',
                'className': 'Standard III',
                'section': 'A',
                'status': 'Pending',
                'remarks': 'Morning session',
              },
            ],
          }),
          200,
          headers: {'content-type': 'application/json'},
        );
      }
      if (path.endsWith('/daily-activities/state') && request.method == 'PUT') {
        savedActivityBody = jsonDecode(request.body) as Map<String, dynamic>;
        return http.Response(
          jsonEncode({'ok': true}),
          200,
          headers: {'content-type': 'application/json'},
        );
      }
      if (path.endsWith('/transport/bootstrap')) {
        return http.Response(
          jsonEncode({
            'routes': [
              {
                'id': 'RT-1',
                'routeName': 'Live Lalpet Route',
                'branchId': '1',
                'vehicleId': 'VEH-1',
                'driverId': 'DRV-1',
                'status': 'Active',
              },
            ],
            'vehicles': [
              {'id': 'VEH-1', 'vehicleNo': 'TN 31 AB 9999', 'capacity': 40},
            ],
            'drivers': [
              {'id': 'DRV-1', 'name': 'Mr. Live Driver', 'mobile': '+91 90000 22222'},
            ],
            'stoppages': [
              {'routeId': 'RT-1', 'stopName': 'Main Gate'},
            ],
            'studentAllocations': [
              {'routeId': 'RT-1', 'studentId': 'JH-2026-001'},
            ],
          }),
          200,
          headers: {'content-type': 'application/json'},
        );
      }
      return http.Response(jsonEncode({'message': 'Not found'}), 404);
    });

    final client = ApiClient(baseUrl: 'http://127.0.0.1:3001/api', httpClient: mockHttp);
    final state = AppState(apiClient: client);
    await state.loginWithCredentials(email: 'teacher@jhschool.local', password: 'password');
    expect(state.currentRole, UserRole.teacher);

    // 1. TeacherOverviewScreen
    await tester.pumpWidget(
      ScreenUtilInit(
        designSize: const Size(390, 844),
        builder: (context, child) => MaterialApp(home: TeacherOverviewScreen(state: state)),
      ),
    );
    await tester.pump();
    await tester.pump(const Duration(milliseconds: 500));
    expect(find.text('MRS. RIZWANA BEGUM'), findsOneWidget);
    expect(find.text('Annual Sports Meet'), findsOneWidget);

    // 2. TeacherAttendanceScreen -> load & submit
    await tester.pumpWidget(
      ScreenUtilInit(
        designSize: const Size(390, 844),
        builder: (context, child) => MaterialApp(home: TeacherAttendanceScreen(state: state)),
      ),
    );
    await tester.pump();
    await tester.pump(const Duration(milliseconds: 500));
    expect(find.text('Live Attendance Student'), findsOneWidget);
    await tester.tap(find.text('Submit Attendance'));
    await tester.pump();
    await tester.pump(const Duration(milliseconds: 300));
    expect(savedAttendanceBody, isNotNull);
    expect(savedAttendanceBody!['contextKey'], 'Standard III - A');

    // 3. HomeworkManagementScreen -> load & create
    await tester.pumpWidget(
      ScreenUtilInit(
        designSize: const Size(390, 844),
        builder: (context, child) => MaterialApp(home: HomeworkManagementScreen(state: state)),
      ),
    );
    await tester.pump();
    await tester.pump(const Duration(milliseconds: 500));
    await tester.enterText(find.byType(TextField).first, 'Algebra Practice');
    await tester.ensureVisible(find.text('Assign Homework').last);
    await tester.tap(find.text('Assign Homework').last);
    await tester.pump();
    await tester.pump(const Duration(milliseconds: 400));
    expect(createdHomeworkBody, isNotNull);
    expect(createdHomeworkBody!['title'], 'Algebra Practice');
    expect(find.text('Live DB Homework'), findsOneWidget);

    // 4. DailyActivityManagementScreen -> load & toggle save
    await tester.pumpWidget(
      ScreenUtilInit(
        designSize: const Size(390, 844),
        builder: (context, child) => MaterialApp(home: DailyActivityManagementScreen(state: state)),
      ),
    );
    await tester.pump();
    await tester.pump(const Duration(milliseconds: 500));
    expect(find.text('Quran Recitation Drill'), findsOneWidget);
    await tester.tap(find.text('Quran Recitation Drill'));
    await tester.pumpAndSettle();
    await tester.tap(find.text('Mark as Completed'));
    await tester.pumpAndSettle();
    expect(savedActivityBody, isNotNull);

    // 5. TeacherTransportScreen
    await tester.pumpWidget(
      ScreenUtilInit(
        designSize: const Size(390, 844),
        builder: (context, child) => MaterialApp(home: TeacherTransportScreen(state: state)),
      ),
    );
    await tester.pump();
    await tester.pump(const Duration(milliseconds: 500));
    expect(find.text('Live Lalpet Route'), findsOneWidget);
    expect(find.text('Mr. Live Driver'), findsOneWidget);
  });
}
