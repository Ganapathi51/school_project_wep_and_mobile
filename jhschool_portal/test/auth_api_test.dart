import 'dart:convert';

import 'package:flutter/material.dart';
import 'package:flutter_screenutil/flutter_screenutil.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:http/http.dart' as http;
import 'package:http/testing.dart';
import 'package:shared_preferences/shared_preferences.dart';
import 'package:jhschool_portal/core/portal_module.dart';
import 'package:jhschool_portal/screens/public/login_screen.dart';
import 'package:jhschool_portal/services/api_client.dart';
import 'package:jhschool_portal/state/app_state.dart';

void main() {
  setUp(() {
    SharedPreferences.setMockInitialValues({});
  });

  test('JH Portal authenticates Teacher and Student and persists session', () async {
    final mockHttp = MockClient((request) async {
      if (request.url.path.endsWith('/auth/login') && request.method == 'POST') {
        final body = jsonDecode(request.body) as Map<String, dynamic>;
        final isTeacher = body['email'].toString().contains('teacher');
        return http.Response(
          jsonEncode({
            'token': isTeacher ? 'tok_t' : 'tok_s',
            'user': {
              'id': isTeacher ? 3 : 4,
              'email': body['email'],
              'role': isTeacher ? 'teacher' : 'student',
              'displayName': isTeacher ? 'Teacher User' : 'Student User',
              'branchId': '1',
            },
          }),
          200,
          headers: {'content-type': 'application/json'},
        );
      }
      if (request.url.path.endsWith('/auth/me')) {
        return http.Response(
          jsonEncode({
            'user': {
              'id': 3,
              'email': 'teacher@jhschool.local',
              'role': 'teacher',
              'displayName': 'Teacher User',
              'branchId': '1',
            },
          }),
          200,
          headers: {'content-type': 'application/json'},
        );
      }
      return http.Response(jsonEncode({'events': []}), 200,
          headers: {'content-type': 'application/json'});
    });

    final teacherState = AppState(
      apiClient: ApiClient(baseUrl: 'http://127.0.0.1:3001/api', httpClient: mockHttp),
    );
    await teacherState.loginWithCredentials(
      email: 'teacher@jhschool.local',
      password: 'pw',
    );
    expect(teacherState.activeModule, AppPortalModule.teacher);
    expect(teacherState.currentScreen, 'overview');

    final studentState = AppState(
      apiClient: ApiClient(baseUrl: 'http://127.0.0.1:3001/api', httpClient: mockHttp),
    );
    await studentState.loginWithCredentials(
      email: 'student@jhschool.local',
      password: 'pw',
    );
    expect(studentState.activeModule, AppPortalModule.student);
    expect(studentState.currentScreen, 'dashboard');
  });

  test('JH Portal rejects Admin and Super Admin credentials with 403', () async {
    final mockHttp = MockClient((request) async {
      final body = jsonDecode(request.body) as Map<String, dynamic>;
      final role = body['email'].toString().contains('super') ? 'super_admin' : 'admin';
      return http.Response(
        jsonEncode({
          'token': 'tok_admin_blocked',
          'user': {
            'id': 1,
            'email': body['email'],
            'role': role,
            'displayName': 'Admin User',
            'branchId': '1',
          },
        }),
        200,
        headers: {'content-type': 'application/json'},
      );
    });

    final state = AppState(
      apiClient: ApiClient(baseUrl: 'http://127.0.0.1:3001/api', httpClient: mockHttp),
    );

    await expectLater(
      () => state.loginWithCredentials(email: 'superadmin@jhschool.local', password: 'pw'),
      throwsA(isA<ApiException>().having((e) => e.statusCode, 'statusCode', 403)),
    );
    expect(state.isAuthenticated, isFalse);

    await expectLater(
      () => state.loginWithCredentials(email: 'admin1@jhschool.local', password: 'pw'),
      throwsA(isA<ApiException>().having((e) => e.statusCode, 'statusCode', 403)),
    );
    expect(state.isAuthenticated, isFalse);
  });

  testWidgets('LoginScreen shows Student • Teacher Login and 401 banner', (
    WidgetTester tester,
  ) async {
    tester.view.physicalSize = const Size(1080, 2400);
    tester.view.devicePixelRatio = 2.625;
    addTearDown(() => tester.view.resetPhysicalSize());

    final mockHttp = MockClient((request) async {
      return http.Response(
        jsonEncode({'message': 'Invalid email or password.'}),
        401,
        headers: {'content-type': 'application/json'},
      );
    });

    final state = AppState(
      apiClient: ApiClient(baseUrl: 'http://127.0.0.1:3001/api', httpClient: mockHttp),
    );

    await tester.pumpWidget(
      ScreenUtilInit(
        designSize: const Size(390, 844),
        builder: (context, child) => MaterialApp(home: LoginScreen(state: state)),
      ),
    );
    await tester.pump(const Duration(seconds: 1));

    expect(find.text('Portal Login'), findsOneWidget);
    expect(find.text('Student • Teacher Login'), findsOneWidget);

    await tester.enterText(find.byType(TextField).at(0), 'wrong@jhschool.local');
    await tester.enterText(find.byType(TextField).at(1), 'badpass');
    await tester.tap(find.text('Login'));
    await tester.pump();
    await tester.pump(const Duration(milliseconds: 500));

    expect(find.text('Invalid email or password.'), findsOneWidget);
  });
}
