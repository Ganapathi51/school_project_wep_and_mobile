import 'dart:convert';
import 'package:flutter/material.dart';
import 'package:flutter_screenutil/flutter_screenutil.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:http/http.dart' as http;
import 'package:http/testing.dart';
import 'package:shared_preferences/shared_preferences.dart';
import 'package:jhschool/modules/admin/screens/admin_daily_activities_screen.dart';
import 'package:jhschool/modules/student/screens/daily_activity_screen.dart';
import 'package:jhschool/modules/teacher/screens/daily_activity_management_screen.dart';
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

  testWidgets('AdminDailyActivitiesScreen loads unified Daily & Monthly reports and supports Role/Source filters', (tester) async {
    tester.view.physicalSize = const Size(1080, 2400);
    tester.view.devicePixelRatio = 2.0;
    addTearDown(() {
      tester.view.resetPhysicalSize();
      tester.view.resetDevicePixelRatio();
    });

    final requestedPaths = <String>[];
    final mockHttp = MockClient((request) async {
      requestedPaths.add('${request.url.path}?${request.url.query}');
      if (request.url.path.endsWith('/auth/login')) {
        return http.Response(
          jsonEncode({
            'token': 'admin_tok',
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
      if (request.url.path.endsWith('/daily-activities/report')) {
        return http.Response(
          jsonEncode({
            'summary': {
              'total': 3,
              'completed': 2,
              'bySource': {'daily_activity': 1, 'attendance': 1, 'homework': 1, 'exam': 0},
              'byRole': {'student': 2, 'staff': 2},
            },
            'entries': [
              {
                'id': 'ACT-LIVE-1',
                'source': 'homework',
                'sourceLabel': 'Homework',
                'roleLabel': 'Students & Teachers',
                'className': 'Standard III',
                'section': 'A',
                'actorName': 'Teacher Rizwana',
                'category': 'Written Work',
                'date': '2026-12-15',
                'time': 'Due 2026-12-18',
                'title': 'Mathematics: Linear Equations',
                'subtitle': 'Assigned by Teacher Rizwana',
                'participantCount': 24,
                'status': 'Ongoing',
              },
            ],
          }),
          200,
          headers: {'content-type': 'application/json'},
        );
      }
      if (request.url.path.endsWith('/daily-activities/monthly-report')) {
        return http.Response(
          jsonEncode({
            'month': '2026-12',
            'summary': {
              'totalActivities': 12,
              'completedCount': 9,
              'totalParticipants': 180,
              'studentActivityCount': 10,
              'staffActivityCount': 8,
              'mostActiveCategory': 'Student Attendance',
            },
            'bySource': [
              {'source': 'attendance', 'label': 'Attendance', 'count': 6, 'completed': 6},
              {'source': 'homework', 'label': 'Homework', 'count': 4, 'completed': 2},
            ],
            'byCategory': [
              {'category': 'Student Attendance', 'sourceLabel': 'Attendance', 'count': 6, 'completed': 6},
            ],
          }),
          200,
          headers: {'content-type': 'application/json'},
        );
      }
      return http.Response('{}', 200, headers: {'content-type': 'application/json'});
    });

    final state = AppState(apiClient: ApiClient(httpClient: mockHttp));
    await state.loginWithCredentials(
      email: 'owner@jhschool.local',
      password: 'pass',
      rememberMe: false,
    );

    await tester.pumpWidget(wrapScreen(AdminDailyActivitiesScreen(state: state)));
    await tester.pumpAndSettle();

    expect(find.text('Daily Information'), findsOneWidget);
    expect(find.text('Monthly Report'), findsOneWidget);
    expect(find.text('Students'), findsOneWidget);
    expect(find.text('Teachers & Staff'), findsOneWidget);
    expect(find.text('Mathematics: Linear Equations'), findsOneWidget);

    await tester.tap(find.text('Monthly Report'));
    await tester.pumpAndSettle();

    expect(find.text('Student Attendance'), findsOneWidget);
    expect(requestedPaths.any((p) => p.contains('/daily-activities/report')), isTrue);
    expect(requestedPaths.any((p) => p.contains('/daily-activities/monthly-report')), isTrue);
    state.dispose();
  });

  testWidgets('Teacher DailyActivityManagementScreen and Student DailyActivityScreen render Monthly Report UI', (tester) async {
    tester.view.physicalSize = const Size(1080, 2400);
    tester.view.devicePixelRatio = 2.0;
    addTearDown(() {
      tester.view.resetPhysicalSize();
      tester.view.resetDevicePixelRatio();
    });

    await tester.pumpWidget(wrapScreen(const DailyActivityManagementScreen()));
    await tester.pumpAndSettle();

    expect(find.text('Daily Activities'), findsOneWidget);
    expect(find.text('Daily & Monthly Report'), findsOneWidget);

    await tester.tap(find.text('Daily & Monthly Report'));
    await tester.pumpAndSettle();
    expect(find.textContaining('Monthly Report ('), findsOneWidget);

    await tester.pumpWidget(wrapScreen(const DailyActivityScreen()));
    await tester.pump();
    await tester.pump(const Duration(milliseconds: 500));
    expect(find.text('Monthly Activity Report'), findsOneWidget);
  });
}
