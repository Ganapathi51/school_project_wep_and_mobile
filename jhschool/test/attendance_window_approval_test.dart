import 'dart:convert';
import 'package:flutter/material.dart';
import 'package:flutter_screenutil/flutter_screenutil.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:http/http.dart' as http;
import 'package:http/testing.dart';
import 'package:shared_preferences/shared_preferences.dart';
import 'package:jhschool/modules/admin/screens/admin_attendance_screen.dart';
import 'package:jhschool/modules/teacher/screens/teacher_attendance_screen.dart';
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

  Future<AppState> createSessionState(MockClient mockHttp, String email) async {
    final state = AppState(apiClient: ApiClient(httpClient: mockHttp));
    await state.loginWithCredentials(
      email: email,
      password: 'password123',
      rememberMe: false,
    );
    return state;
  }

  testWidgets('Late Teacher attendance queues for Principal approval and Principal can approve it', (tester) async {
    tester.view.physicalSize = const Size(1080, 2400);
    tester.view.devicePixelRatio = 2.0;
    addTearDown(() {
      tester.view.resetPhysicalSize();
      tester.view.resetDevicePixelRatio();
    });

    final List<Map<String, dynamic>> pendingRequests = [];
    final List<String> reviewedActions = [];

    final mockHttp = MockClient((request) async {
      final path = request.url.path;
      if (path.endsWith('/auth/login')) {
        final body = jsonDecode(request.body) as Map<String, dynamic>;
        final isAdmin = body['email'] == 'admin@jhschool.local';
        return http.Response(
          jsonEncode({
            'token': isAdmin ? 'adm-tok' : 'tch-tok',
            'user': isAdmin
                ? {
                    'id': 1,
                    'email': 'admin@jhschool.local',
                    'role': 'super_admin',
                    'displayName': 'Principal Admin',
                    'branchId': 'all',
                  }
                : {
                    'id': 2,
                    'email': 'teacher@jhschool.local',
                    'role': 'teacher',
                    'displayName': 'Fazullah Teacher',
                    'branchId': '1',
                  },
          }),
          200,
          headers: {'content-type': 'application/json'},
        );
      }

      if (path.endsWith('/attendance/bootstrap')) {
        return http.Response(
          jsonEncode({
            'classes': ['Class 10'],
            'sections': ['A'],
            'students': [
              {
                'id': 'stu-1',
                'name': 'Arun K',
                'rollNo': '01',
                'className': 'Class 10',
                'section': 'A',
                'branchId': '1',
              },
            ],
            'entryWindows': {
              'student': {
                'enabled': true,
                'withinWindow': false,
                'requiresApproval': true,
                'windowMinutes': 10,
                'startTime': '07:30',
                'cutoffTime': '07:40',
                'reason': 'Entry window closed at 07:40 (10 min after 07:30).',
              },
            },
          }),
          200,
          headers: {'content-type': 'application/json'},
        );
      }

      if (path.endsWith('/attendance/window-status')) {
        return http.Response(
          jsonEncode({
            'settings': {
              'attendance': {
                'entryWindowEnabled': true,
                'entryWindowMinutes': 10,
                'startTime': '07:30',
              },
            },
            'windows': {
              'student': {
                'enabled': true,
                'withinWindow': false,
                'requiresApproval': true,
                'windowMinutes': 10,
                'startTime': '07:30',
                'cutoffTime': '07:40',
                'reason': 'Entry window closed at 07:40 (10 min after 07:30).',
              },
            },
            'pendingCount': pendingRequests.length,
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
        pendingRequests.add({
          'id': 'APR-1',
          'attType': 'student',
          'attDate': '2026-12-26',
          'rowCount': 1,
          'status': 'Pending',
          'requestedBy': 'Fazullah Teacher',
          'requestReason': 'Attendance entry window closed at 07:40 (10 min after 07:30).',
        });
        return http.Response(
          jsonEncode({
            'requiresApproval': true,
            'pendingApproval': true,
            'requestId': 'APR-1',
            'saved': 0,
            'message': 'Entry window closed at 07:40 (10 min after 07:30). Queued for Principal approval.',
          }),
          202,
          headers: {'content-type': 'application/json'},
        );
      }

      if (path.endsWith('/attendance/approvals')) {
        return http.Response(
          jsonEncode({'requests': List<Map<String, dynamic>>.from(pendingRequests)}),
          200,
          headers: {'content-type': 'application/json'},
        );
      }

      if (path.endsWith('/attendance/approvals/APR-1/review') && request.method == 'PUT') {
        final body = jsonDecode(request.body) as Map<String, dynamic>;
        reviewedActions.add((body['action'] ?? '').toString());
        pendingRequests.clear();
        return http.Response(
          jsonEncode({
            'id': 'APR-1',
            'status': 'Approved',
            'message': 'Approved by Principal and applied 1 attendance record(s).',
          }),
          200,
          headers: {'content-type': 'application/json'},
        );
      }

      if (path.endsWith('/reports/summary')) {
        return http.Response(
          jsonEncode({
            'students': {'totals': {'total': 10, 'active': 10}},
            'attendance': {'totals': {'averageRate': 95, 'activeEmployees': 5, 'totalEmployees': 5}},
          }),
          200,
          headers: {'content-type': 'application/json'},
        );
      }

      return http.Response(jsonEncode({}), 200, headers: {'content-type': 'application/json'});
    });

    // 1. Teacher submits attendance after the 10-minute window -> queued for Principal approval
    final teacherState = await createSessionState(mockHttp, 'teacher@jhschool.local');
    await tester.pumpWidget(wrapScreen(TeacherAttendanceScreen(state: teacherState)));
    await tester.pump();
    await tester.pump(const Duration(milliseconds: 500));

    expect(find.textContaining('Entry Window Closed (After 07:40)'), findsOneWidget);
    await tester.ensureVisible(find.text('Submit Attendance'));
    await tester.tap(find.text('Submit Attendance'));
    await tester.pump();
    await tester.pump(const Duration(milliseconds: 500));

    expect(pendingRequests.length, 1);
    expect(find.text('Pending Principal Approval'), findsOneWidget);

    // 2. Principal opens AdminAttendanceScreen and approves the request
    final adminState = await createSessionState(mockHttp, 'admin@jhschool.local');
    await tester.pumpWidget(wrapScreen(AdminAttendanceScreen(state: adminState)));
    await tester.pump();
    await tester.pump(const Duration(milliseconds: 500));

    expect(find.textContaining('Principal Approval Queue (1)'), findsOneWidget);
    await tester.ensureVisible(find.text('Approve'));
    await tester.tap(find.text('Approve'));
    await tester.pump();
    await tester.pump(const Duration(milliseconds: 500));

    expect(reviewedActions, ['approve']);
    expect(pendingRequests, isEmpty);
  });
}
