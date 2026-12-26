import 'dart:convert';
import 'package:flutter/material.dart';
import 'package:flutter_screenutil/flutter_screenutil.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:http/http.dart' as http;
import 'package:http/testing.dart';
import 'package:shared_preferences/shared_preferences.dart';
import 'package:jhschool/modules/student/screens/student_dashboard_screen.dart';
import 'package:jhschool/modules/teacher/screens/teacher_overview_screen.dart';
import 'package:jhschool/services/api_client.dart';
import 'package:jhschool/state/app_state.dart';

void main() {
  setUp(() {
    SharedPreferences.setMockInitialValues({});
  });

  Widget wrapScreen(Widget child) {
    return ScreenUtilInit(
      designSize: const Size(390, 844),
      minTextAdapt: true,
      builder: (_, _) => MaterialApp(home: child),
    );
  }

  testWidgets('StudentDashboardScreen displays absence percentage from live attendance summary', (tester) async {
    tester.view.physicalSize = const Size(1080, 2400);
    tester.view.devicePixelRatio = 2.0;
    addTearDown(() {
      tester.view.resetPhysicalSize();
      tester.view.resetDevicePixelRatio();
    });

    final mockHttp = MockClient((request) async {
      final path = request.url.path;
      if (path.endsWith('/auth/login')) {
        return http.Response(
          jsonEncode({
            'token': 'stu-tok',
            'user': {
              'id': 10,
              'email': 'student@jhschool.local',
              'role': 'student',
              'studentId': 'stu-1',
              'displayName': 'Fazullah',
              'branchId': '1',
            },
          }),
          200,
          headers: {'content-type': 'application/json'},
        );
      }
      if (path.endsWith('/students/stu-1')) {
        return http.Response(
          jsonEncode({
            'student': {
              'id': 'stu-1',
              'admissionNo': '1001',
              'name': 'Fazullah',
              'className': 'UKG',
              'section': 'Zahra',
            },
          }),
          200,
          headers: {'content-type': 'application/json'},
        );
      }
      if (path.endsWith('/attendance/my-summary')) {
        return http.Response(
          jsonEncode({
            'totalWorkingDays': 25,
            'daysPresent': 20,
            'daysAbsent': 5,
            'leaveDays': 0,
            'percentage': 80.0,
            'absencePercentage': 20.0,
            'records': [],
          }),
          200,
          headers: {'content-type': 'application/json'},
        );
      }
      return http.Response(jsonEncode({}), 200, headers: {'content-type': 'application/json'});
    });

    final state = AppState(apiClient: ApiClient(httpClient: mockHttp));
    await state.loginWithCredentials(
      email: 'student@jhschool.local',
      password: 'password123',
      rememberMe: false,
    );

    await tester.pumpWidget(wrapScreen(StudentDashboardScreen(state: state)));
    await tester.pump();
    await tester.pump(const Duration(milliseconds: 600));

    final listFinder = find.byType(Scrollable).first;
    await tester.scrollUntilVisible(
      find.text('Absence %'),
      300,
      scrollable: listFinder,
    );
    await tester.pump(const Duration(milliseconds: 300));

    expect(find.text('Absence %'), findsOneWidget);
    expect(find.text('20.0%'), findsOneWidget);
  });

  testWidgets('TeacherOverviewScreen displays teacher and class absence percentages', (tester) async {
    tester.view.physicalSize = const Size(1080, 2400);
    tester.view.devicePixelRatio = 2.0;
    addTearDown(() {
      tester.view.resetPhysicalSize();
      tester.view.resetDevicePixelRatio();
    });

    final mockHttp = MockClient((request) async {
      final path = request.url.path;
      if (path.endsWith('/auth/login')) {
        return http.Response(
          jsonEncode({
            'token': 'tr-tok',
            'user': {
              'id': 20,
              'email': 'teacher@jhschool.local',
              'role': 'teacher',
              'employeeId': 'emp-1',
              'displayName': 'Mrs. Rizwana',
              'branchId': '1',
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
              'id': 'emp-1',
              'employeeId': 'EMP-01',
              'name': 'Mrs. Rizwana',
              'role': 'Teacher',
            },
          }),
          200,
          headers: {'content-type': 'application/json'},
        );
      }
      if (path.endsWith('/events/bootstrap')) {
        return http.Response(jsonEncode({'events': []}), 200, headers: {'content-type': 'application/json'});
      }
      if (path.endsWith('/attendance/teacher-summary')) {
        return http.Response(
          jsonEncode({
            'employeeId': 'emp-1',
            'staffTotalDays': 24,
            'staffPresentDays': 22,
            'staffAbsentDays': 2,
            'staffLeaveDays': 0,
            'staffAttendancePercentage': 91.7,
            'staffAbsencePercentage': 8.3,
            'classTotalRecords': 40,
            'classPresentCount': 35,
            'classAbsentCount': 5,
            'classAttendancePercentage': 87.5,
            'classAbsencePercentage': 12.5,
          }),
          200,
          headers: {'content-type': 'application/json'},
        );
      }
      return http.Response(jsonEncode({}), 200, headers: {'content-type': 'application/json'});
    });

    final state = AppState(apiClient: ApiClient(httpClient: mockHttp));
    await state.loginWithCredentials(
      email: 'teacher@jhschool.local',
      password: 'password123',
      rememberMe: false,
    );

    await tester.pumpWidget(wrapScreen(TeacherOverviewScreen(state: state)));
    await tester.pump();
    await tester.pump(const Duration(milliseconds: 500));

    expect(find.text('My Absence %'), findsOneWidget);
    expect(find.text('8.3%'), findsOneWidget);
    expect(find.text('2 / 24 days absent'), findsOneWidget);
    expect(find.text('Class Absence %'), findsOneWidget);
    expect(find.text('12.5%'), findsOneWidget);
    expect(find.text('5 / 40 absent logs'), findsOneWidget);
  });
}
