import 'dart:convert';

import 'package:flutter/material.dart';
import 'package:flutter_screenutil/flutter_screenutil.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:http/http.dart' as http;
import 'package:http/testing.dart';
import 'package:shared_preferences/shared_preferences.dart';
import 'package:jhschool_admin/core/portal_module.dart';
import 'package:jhschool_admin/models/models.dart';
import 'package:jhschool_admin/modules/admin/admin_module.dart';
import 'package:jhschool_admin/screens/public/institution_select_screen.dart';
import 'package:jhschool_admin/screens/public/login_screen.dart';
import 'package:jhschool_admin/services/api_client.dart';
import 'package:jhschool_admin/state/app_state.dart';
import 'package:jhschool_admin/widgets/app_drawer.dart';
import 'package:jhschool_admin/widgets/bottom_nav.dart';

void main() {
  setUp(() {
    SharedPreferences.setMockInitialValues({});
  });

  testWidgets('InstitutionSelectScreen displays institutions properly', (
    WidgetTester tester,
  ) async {
    final state = AppState();
    await tester.pumpWidget(
      ScreenUtilInit(
        designSize: const Size(390, 844),
        builder: (context, child) =>
            MaterialApp(home: InstitutionSelectScreen(state: state)),
      ),
    );
    await tester.pump(const Duration(seconds: 1));

    expect(find.text('Select Institution'), findsOneWidget);
    expect(find.text('JH SCHOOL'), findsOneWidget);
  });

  testWidgets('LoginScreen displays Admin Portal Login properly', (
    WidgetTester tester,
  ) async {
    final state = AppState();
    tester.view.physicalSize = const Size(1080, 2400);
    tester.view.devicePixelRatio = 2.625;
    addTearDown(() => tester.view.resetPhysicalSize());

    await tester.pumpWidget(
      ScreenUtilInit(
        designSize: const Size(390, 844),
        builder: (context, child) =>
            MaterialApp(home: LoginScreen(state: state)),
      ),
    );
    await tester.pump(const Duration(seconds: 1));

    expect(find.text('Admin Portal Login'), findsOneWidget);
    expect(find.text('School Owner • Branch Principal'), findsOneWidget);
    expect(find.text('Login'), findsOneWidget);
  });

  test('JH Admin rejects Teacher and Student credentials with 403', () async {
    final client = ApiClient(
      baseUrl: 'http://127.0.0.1:3001/api',
      httpClient: MockClient((request) async {
        final body = jsonDecode(request.body) as Map<String, dynamic>;
        final role = body['email'].toString().contains('teacher')
            ? 'teacher'
            : 'student';
        return http.Response(
          jsonEncode({
            'token': 'tok_blocked',
            'user': {
              'id': 5,
              'email': body['email'],
              'role': role,
              'displayName': 'Blocked User',
              'branchId': '1',
            },
          }),
          200,
          headers: {'content-type': 'application/json'},
        );
      }),
    );

    final state = AppState(apiClient: client);

    await expectLater(
      () => state.loginWithCredentials(
        email: 'teacher@jhschool.local',
        password: 'pw',
      ),
      throwsA(
        isA<ApiException>().having((e) => e.statusCode, 'statusCode', 403),
      ),
    );
    expect(state.isAuthenticated, isFalse);

    await expectLater(
      () => state.loginWithCredentials(
        email: 'student@jhschool.local',
        password: 'pw',
      ),
      throwsA(
        isA<ApiException>().having((e) => e.statusCode, 'statusCode', 403),
      ),
    );
    expect(state.isAuthenticated, isFalse);
  });

  testWidgets('AdminDashboardScreen renders metrics and institution switcher', (
    WidgetTester tester,
  ) async {
    tester.view.physicalSize = const Size(1080, 2400);
    tester.view.devicePixelRatio = 2.625;
    addTearDown(() => tester.view.resetPhysicalSize());

    final state = AppState();
    await state.login(UserRole.admin, 'admin');
    expect(state.activeModule, AppPortalModule.admin);

    await tester.pumpWidget(
      ScreenUtilInit(
        designSize: const Size(390, 844),
        builder: (context, child) => MaterialApp(
          home: Scaffold(body: AdminDashboardScreen(state: state)),
        ),
      ),
    );
    await tester.pump(const Duration(seconds: 2));

    expect(find.text('Admin Dashboard'), findsOneWidget);
    expect(find.text('Institution Overview'), findsOneWidget);
    expect(find.text('Fees Collection'), findsOneWidget);
  });

  testWidgets('AdminStudentsScreen and AdminTeachersScreen render properly', (
    WidgetTester tester,
  ) async {
    tester.view.physicalSize = const Size(1080, 2400);
    tester.view.devicePixelRatio = 2.625;
    addTearDown(() => tester.view.resetPhysicalSize());

    final state = AppState();
    await state.login(UserRole.admin, 'admin');

    await tester.pumpWidget(
      ScreenUtilInit(
        designSize: const Size(390, 844),
        builder: (context, child) => MaterialApp(
          home: Scaffold(body: AdminStudentsScreen(state: state)),
        ),
      ),
    );
    await tester.pump(const Duration(seconds: 2));
    expect(find.text('Students'), findsWidgets);

    await tester.pumpWidget(
      ScreenUtilInit(
        designSize: const Size(390, 844),
        builder: (context, child) => MaterialApp(
          home: Scaffold(body: AdminTeachersScreen(state: state)),
        ),
      ),
    );
    await tester.pump(const Duration(seconds: 2));
    expect(find.text('Teachers'), findsOneWidget);
  });

  testWidgets('AppDrawer and AdminBottomNav render Admin and Super Admin navigation', (
    WidgetTester tester,
  ) async {
    final state = AppState();
    await state.login(UserRole.admin, 'admin');

    await tester.pumpWidget(
      ScreenUtilInit(
        designSize: const Size(390, 844),
        builder: (context, child) => MaterialApp(
          home: Scaffold(
            drawer: AppDrawer(state: state),
            bottomNavigationBar: AdminBottomNav(state: state),
            body: const SizedBox(),
          ),
        ),
      ),
    );
    await tester.pump(const Duration(seconds: 1));
    expect(find.byType(AdminBottomNav), findsOneWidget);
    expect(find.text('Reports'), findsOneWidget);

    await tester.pumpWidget(
      ScreenUtilInit(
        designSize: const Size(390, 844),
        builder: (context, child) => MaterialApp(
          home: Scaffold(
            bottomNavigationBar: SuperAdminBottomNav(state: state),
            body: const SizedBox(),
          ),
        ),
      ),
    );
    await tester.pump(const Duration(seconds: 1));
    expect(find.byType(SuperAdminBottomNav), findsOneWidget);
    expect(find.text('Branches'), findsOneWidget);
  });
}
