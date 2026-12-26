import 'dart:convert';
import 'package:flutter/material.dart';
import 'package:flutter_screenutil/flutter_screenutil.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:http/http.dart' as http;
import 'package:http/testing.dart';
import 'package:shared_preferences/shared_preferences.dart';
import 'package:jhschool/modules/admin/screens/admin_dashboard_screen.dart';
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

  testWidgets('AdminDashboardScreen displays expired and soon-to-expire documents and sends reminder', (tester) async {
    tester.view.physicalSize = const Size(1080, 2400);
    tester.view.devicePixelRatio = 2.0;
    addTearDown(() {
      tester.view.resetPhysicalSize();
      tester.view.resetDevicePixelRatio();
    });

    bool reminderSent = false;
    final mockHttp = MockClient((request) async {
      final path = request.url.path;
      if (path.endsWith('/auth/login')) {
        return http.Response(
          jsonEncode({
            'token': 'admin-token',
            'user': {
              'id': 1,
              'email': 'owner@jhschool.local',
              'role': 'super_admin',
              'displayName': 'Super Admin',
              'branchId': 'all',
            },
          }),
          200,
          headers: {'content-type': 'application/json'},
        );
      }
      if (path.endsWith('/reports/summary')) {
        return http.Response(
          jsonEncode({
            'branch': 'all',
            'students': {
              'totals': {'total': 120, 'active': 115, 'male': 65, 'female': 55, 'pendingAdmissions': 3},
            },
            'fees': {
              'rows': [],
              'totals': {'target': 500000, 'collected': 350000, 'due': 150000, 'rate': 70.0},
            },
            'attendance': {
              'rows': [],
              'totals': {'totalRecords': 120, 'present': 110, 'absent': 10, 'averageRate': 91.7, 'totalEmployees': 20, 'activeEmployees': 19},
            },
            'documents': {
              'expired': 1,
              'expiring1Day': 0,
              'expiring1Week': 1,
              'expiring1Month': 0,
              'dueSoon': 1,
              'totalAlerts': 2,
              'items': [
                {
                  'id': 'DOC-EXP-1',
                  'source': 'documents',
                  'category': 'school',
                  'branchId': '1',
                  'branchName': 'JH Main',
                  'ownerName': 'School Administration',
                  'docType': 'Fire Safety NOC',
                  'title': 'Fire Safety NOC 2025',
                  'expiryDate': '2026-12-20',
                  'daysRemaining': -6,
                  'expiryStatus': 'Expired',
                  'dueMilestone': 'expired',
                },
                {
                  'id': 'DOC-DUE-2',
                  'source': 'documents',
                  'category': 'employee',
                  'branchId': '1',
                  'branchName': 'JH Main',
                  'ownerName': 'Mr. Murugan',
                  'docType': 'Driving Licence',
                  'title': 'Bus Driver Licence',
                  'expiryDate': '2026-12-30',
                  'daysRemaining': 4,
                  'expiryStatus': 'Expiring in 1 Week',
                  'dueMilestone': '7d',
                },
              ],
            },
          }),
          200,
          headers: {'content-type': 'application/json'},
        );
      }
      if (path.endsWith('/branches')) {
        return http.Response(jsonEncode({'branches': []}), 200, headers: {'content-type': 'application/json'});
      }
      if (path.endsWith('/documents/DOC-EXP-1/remind') && request.method == 'POST') {
        reminderSent = true;
        return http.Response(jsonEncode({'ok': true}), 201, headers: {'content-type': 'application/json'});
      }
      return http.Response(jsonEncode({}), 200, headers: {'content-type': 'application/json'});
    });

    final state = AppState(apiClient: ApiClient(httpClient: mockHttp));
    await state.loginWithCredentials(
      email: 'owner@jhschool.local',
      password: 'password123',
      rememberMe: false,
    );

    await tester.pumpWidget(wrapScreen(AdminDashboardScreen(state: state)));
    await tester.pump();
    await tester.pump(const Duration(milliseconds: 500));

    final listFinder = find.byType(Scrollable).first;
    await tester.scrollUntilVisible(
      find.text('Document Expiry Follow-Up'),
      300,
      scrollable: listFinder,
    );
    await tester.pump(const Duration(milliseconds: 400));

    expect(find.text('Document Expiry Follow-Up'), findsOneWidget);
    expect(find.text('2 Alerts'), findsOneWidget);
    expect(find.text('1 Expired'), findsOneWidget);
    expect(find.text('1 Due <=30d'), findsOneWidget);
    expect(find.text('Fire Safety NOC 2025'), findsOneWidget);
    expect(find.text('Expired 6d ago'), findsOneWidget);
    expect(find.text('Bus Driver Licence'), findsOneWidget);
    expect(find.text('4 days left'), findsOneWidget);

    await tester.scrollUntilVisible(
      find.text('Remind').first,
      200,
      scrollable: listFinder,
    );
    await tester.pump(const Duration(milliseconds: 200));
    await tester.tap(find.text('Remind').first);
    await tester.pump(const Duration(milliseconds: 400));

    expect(reminderSent, isTrue);
  });
}
