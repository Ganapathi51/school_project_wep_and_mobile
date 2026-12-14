import 'dart:convert';

import 'package:flutter/material.dart';
import 'package:flutter_screenutil/flutter_screenutil.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:http/http.dart' as http;
import 'package:http/testing.dart';
import 'package:shared_preferences/shared_preferences.dart';
import 'package:jhschool/core/portal_module.dart';
import 'package:jhschool/modules/admin/admin_module.dart';
import 'package:jhschool/modules/student/student_module.dart';
import 'package:jhschool/modules/super_admin/super_admin_module.dart';
import 'package:jhschool/modules/teacher/teacher_module.dart';
import 'package:jhschool/services/api_client.dart';
import 'package:jhschool/state/app_state.dart';

MockClient _buildRoleMockClient({
  required String role,
  required String branchId,
}) {
  return MockClient((request) async {
    if (request.url.path.endsWith('/auth/login') && request.method == 'POST') {
      return http.Response(
        jsonEncode({
          'token': 'tok_$role',
          'user': {
            'id': 1,
            'email': '$role@jhschool.local',
            'role': role,
            'displayName': 'Test $role',
            'branchId': branchId,
          },
        }),
        200,
        headers: {'content-type': 'application/json'},
      );
    }
    return http.Response(
      jsonEncode({
        'branches': [],
        'events': [],
        'students': {'totals': {}, 'rows': []},
        'fees': {'totals': {}, 'rows': []},
        'attendance': {'totals': {}, 'rows': []},
      }),
      200,
      headers: {'content-type': 'application/json'},
    );
  });
}

void main() {
  setUp(() {
    SharedPreferences.setMockInitialValues({});
  });

  test('resolvePortalModule splits Super Admin, Admin, Teacher, and Student cleanly', () async {
    // 1. Super Admin
    final ownerState = AppState(
      apiClient: ApiClient(
        baseUrl: 'http://127.0.0.1:3001/api',
        httpClient: _buildRoleMockClient(role: 'super_admin', branchId: 'all'),
      ),
    );
    await ownerState.loginWithCredentials(email: 'owner', password: 'pw');
    expect(ownerState.activeModule, AppPortalModule.superAdmin);
    expect(ownerState.activeModule.id, 'super_admin');
    expect(ownerState.activeModule.homeScreen, 'dashboard');

    // 2. Branch Admin
    final adminState = AppState(
      apiClient: ApiClient(
        baseUrl: 'http://127.0.0.1:3001/api',
        httpClient: _buildRoleMockClient(role: 'admin', branchId: '1'),
      ),
    );
    await adminState.loginWithCredentials(email: 'admin', password: 'pw');
    expect(adminState.activeModule, AppPortalModule.admin);
    expect(adminState.activeModule.id, 'admin');
    expect(adminState.activeModule.homeScreen, 'dashboard');

    // 3. Teacher
    final teacherState = AppState(
      apiClient: ApiClient(
        baseUrl: 'http://127.0.0.1:3001/api',
        httpClient: _buildRoleMockClient(role: 'teacher', branchId: '1'),
      ),
    );
    await teacherState.loginWithCredentials(email: 'teacher', password: 'pw');
    expect(teacherState.activeModule, AppPortalModule.teacher);
    expect(teacherState.activeModule.id, 'teacher');
    expect(teacherState.activeModule.homeScreen, 'overview');

    // 4. Student
    final studentState = AppState(
      apiClient: ApiClient(
        baseUrl: 'http://127.0.0.1:3001/api',
        httpClient: _buildRoleMockClient(role: 'student', branchId: '1'),
      ),
    );
    await studentState.loginWithCredentials(email: 'student', password: 'pw');
    expect(studentState.activeModule, AppPortalModule.student);
    expect(studentState.activeModule.id, 'student');
    expect(studentState.activeModule.homeScreen, 'dashboard');
  });

  testWidgets('Each of the four module shells renders its dedicated shell & navigation', (
    WidgetTester tester,
  ) async {
    tester.view.physicalSize = const Size(1080, 2400);
    tester.view.devicePixelRatio = 2.625;
    addTearDown(() => tester.view.resetPhysicalSize());

    // Super Admin shell includes Branches tab
    final ownerState = AppState(
      apiClient: ApiClient(
        baseUrl: 'http://127.0.0.1:3001/api',
        httpClient: _buildRoleMockClient(role: 'super_admin', branchId: 'all'),
      ),
    );
    await ownerState.loginWithCredentials(email: 'owner', password: 'pw');

    await tester.pumpWidget(
      ScreenUtilInit(
        designSize: const Size(390, 844),
        builder: (context, child) => MaterialApp(
          home: SuperAdminShell(state: ownerState),
        ),
      ),
    );
    await tester.pump(const Duration(seconds: 2));
    expect(find.byType(SuperAdminBottomNav), findsOneWidget);
    expect(
      find.descendant(
        of: find.byType(SuperAdminBottomNav),
        matching: find.text('Branches'),
      ),
      findsOneWidget,
    );

    // Branch Admin shell includes AdminBottomNav (without Branches tab)
    final adminState = AppState(
      apiClient: ApiClient(
        baseUrl: 'http://127.0.0.1:3001/api',
        httpClient: _buildRoleMockClient(role: 'admin', branchId: '1'),
      ),
    );
    await adminState.loginWithCredentials(email: 'admin', password: 'pw');

    await tester.pumpWidget(
      ScreenUtilInit(
        designSize: const Size(390, 844),
        builder: (context, child) => MaterialApp(
          home: AdminShell(state: adminState),
        ),
      ),
    );
    await tester.pump(const Duration(seconds: 2));
    expect(find.byType(AdminBottomNav), findsOneWidget);

    // Teacher shell includes TeacherBottomNav
    final teacherState = AppState(
      apiClient: ApiClient(
        baseUrl: 'http://127.0.0.1:3001/api',
        httpClient: _buildRoleMockClient(role: 'teacher', branchId: '1'),
      ),
    );
    await teacherState.loginWithCredentials(email: 'teacher', password: 'pw');

    await tester.pumpWidget(
      ScreenUtilInit(
        designSize: const Size(390, 844),
        builder: (context, child) => MaterialApp(
          home: TeacherShell(state: teacherState),
        ),
      ),
    );
    await tester.pump(const Duration(seconds: 2));
    expect(find.byType(TeacherBottomNav), findsOneWidget);

    // Student shell includes StudentBottomNav
    final studentState = AppState(
      apiClient: ApiClient(
        baseUrl: 'http://127.0.0.1:3001/api',
        httpClient: _buildRoleMockClient(role: 'student', branchId: '1'),
      ),
    );
    await studentState.loginWithCredentials(email: 'student', password: 'pw');

    await tester.pumpWidget(
      ScreenUtilInit(
        designSize: const Size(390, 844),
        builder: (context, child) => MaterialApp(
          home: StudentShell(state: studentState),
        ),
      ),
    );
    await tester.pump(const Duration(seconds: 2));
    expect(find.byType(StudentBottomNav), findsOneWidget);
  });
}
