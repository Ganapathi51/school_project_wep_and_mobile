import 'dart:convert';
import 'package:flutter/material.dart';
import 'package:flutter_screenutil/flutter_screenutil.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:http/http.dart' as http;
import 'package:http/testing.dart';
import 'package:shared_preferences/shared_preferences.dart';
import 'package:jhschool/modules/shared/screens/leave_management_screen.dart';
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

  testWidgets('Teacher/Student submits leave request and Principal approves it', (tester) async {
    tester.view.physicalSize = const Size(1080, 2400);
    tester.view.devicePixelRatio = 2.0;
    addTearDown(() {
      tester.view.resetPhysicalSize();
      tester.view.resetDevicePixelRatio();
    });

    final List<Map<String, dynamic>> storedLeaves = [];
    final List<Map<String, dynamic>> reviewCalls = [];

    final mockHttp = MockClient((request) async {
      final path = request.url.path;
      if (path.endsWith('/auth/login')) {
        final body = jsonDecode(request.body) as Map<String, dynamic>;
        final isAdmin = body['email'] == 'principal@jhschool.local';
        return http.Response(
          jsonEncode({
            'token': isAdmin ? 'pri-tok' : 'tch-tok',
            'user': isAdmin
                ? {
                    'id': 1,
                    'email': 'principal@jhschool.local',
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
                    'employeeId': 'emp-1',
                  },
          }),
          200,
          headers: {'content-type': 'application/json'},
        );
      }

      if (path.endsWith('/leave-requests/bootstrap')) {
        final isPrincipal = request.headers['authorization'] == 'Bearer pri-tok';
        return http.Response(
          jsonEncode({
            'requests': List<Map<String, dynamic>>.from(storedLeaves),
            'counts': {
              'total': storedLeaves.length,
              'pending': storedLeaves.where((r) => r['status'] == 'Pending').length,
              'approved': storedLeaves.where((r) => r['status'] == 'Approved').length,
              'rejected': storedLeaves.where((r) => r['status'] == 'Rejected').length,
            },
            'canApprove': isPrincipal,
            'leaveTypes': ['Casual Leave', 'Medical / Sick Leave'],
            'students': [],
            'employees': [],
          }),
          200,
          headers: {'content-type': 'application/json'},
        );
      }

      if (path.endsWith('/leave-requests') && request.method == 'POST') {
        final body = jsonDecode(request.body) as Map<String, dynamic>;
        final created = {
          'id': 'LV-1',
          'branchId': '1',
          'applicantRole': 'teacher',
          'applicantUserId': 2,
          'personId': 'emp-1',
          'personName': 'Fazullah Teacher',
          'leaveType': body['leaveType'] ?? 'Casual Leave',
          'fromDate': body['fromDate'] ?? '2026-12-27',
          'toDate': body['toDate'] ?? '2026-12-28',
          'daysCount': 2,
          'reason': body['reason'] ?? '',
          'status': 'Pending',
          'reviewedByName': '',
          'reviewRemarks': '',
        };
        storedLeaves.add(created);
        return http.Response(
          jsonEncode({
            'request': created,
            'message': 'Leave request submitted for Principal approval.',
          }),
          201,
          headers: {'content-type': 'application/json'},
        );
      }

      if (path.endsWith('/leave-requests/LV-1/review') && request.method == 'PUT') {
        final body = jsonDecode(request.body) as Map<String, dynamic>;
        reviewCalls.add(body);
        storedLeaves[0] = {
          ...storedLeaves[0],
          'status': body['action'] == 'approve' ? 'Approved' : 'Rejected',
          'reviewedByName': 'Principal Admin',
          'reviewRemarks': body['reviewRemarks'] ?? '',
          'syncedToAttendance': body['action'] == 'approve',
        };
        return http.Response(
          jsonEncode({
            'request': storedLeaves[0],
            'syncedDays': 2,
            'message': 'Leave approved by Principal (2 attendance day(s) marked Leave).',
          }),
          200,
          headers: {'content-type': 'application/json'},
        );
      }

      return http.Response(jsonEncode({}), 200, headers: {'content-type': 'application/json'});
    });

    // 1. Teacher submits leave request (and sees no Approve/Reject buttons)
    final teacherState = await createSessionState(mockHttp, 'teacher@jhschool.local');
    await tester.pumpWidget(wrapScreen(LeaveManagementScreen(state: teacherState)));
    await tester.pump();
    await tester.pump(const Duration(milliseconds: 500));

    await tester.tap(find.text('Apply Leave'));
    await tester.pumpAndSettle();

    await tester.enterText(find.widgetWithText(TextField, 'Reason'), 'Family wedding out of station');
    await tester.tap(find.text('Submit for Principal Approval'));
    await tester.pump();
    await tester.pump(const Duration(milliseconds: 500));

    expect(storedLeaves.length, 1);
    expect(find.text('Fazullah Teacher'), findsOneWidget);
    expect(find.text('Pending Approval'), findsOneWidget);
    expect(find.text('Approve'), findsNothing);

    // 2. Principal opens LeaveManagementScreen and approves the request
    final principalState = await createSessionState(mockHttp, 'principal@jhschool.local');
    await tester.pumpWidget(wrapScreen(LeaveManagementScreen(key: const ValueKey('principal'), state: principalState)));
    await tester.pump();
    await tester.pump(const Duration(milliseconds: 500));

    expect(find.text('Approve'), findsOneWidget);
    await tester.tap(find.text('Approve'));
    await tester.pumpAndSettle();

    await tester.enterText(find.widgetWithText(TextField, 'Principal Remarks (Optional)'), 'Approved with coverage arranged');
    await tester.tap(find.descendant(of: find.byType(AlertDialog), matching: find.text('Approve')));
    await tester.pump();
    await tester.pump(const Duration(milliseconds: 500));

    expect(reviewCalls.length, 1);
    expect(reviewCalls.first['action'], 'approve');
    expect(find.text('Approved'), findsWidgets);
    expect(find.textContaining('Principal Admin'), findsOneWidget);
  });
}
