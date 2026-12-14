import 'dart:convert';
import 'package:flutter/material.dart';
import 'package:flutter_screenutil/flutter_screenutil.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:http/http.dart' as http;
import 'package:http/testing.dart';
import 'package:shared_preferences/shared_preferences.dart';
import 'package:jhschool_admin/models/models.dart';
import 'package:jhschool_admin/screens/public/login_screen.dart';
import 'package:jhschool_admin/services/api_client.dart';
import 'package:jhschool_admin/state/app_state.dart';

void main() {
  setUp(() {
    SharedPreferences.setMockInitialValues({});
  });

  test('AppState.loginWithCredentials authenticates, persists, and restores via /auth/me', () async {
    String? seenAuthHeader;
    final mockHttp = MockClient((request) async {
      if (request.url.path.endsWith('/auth/login') && request.method == 'POST') {
        final body = jsonDecode(request.body) as Map<String, dynamic>;
        expect(body['email'], 'admin2@jhschool.local');
        expect(body['password'], 'secret123');
        return http.Response(
          jsonEncode({
            'token': 'tok_test_123',
            'expiresAt': 9999999999999,
            'user': {
              'id': 2,
              'email': 'admin2@jhschool.local',
              'role': 'admin',
              'displayName': 'Admin 2 (IH Madarasa)',
              'branchId': '2',
              'employeeId': null,
              'studentId': null,
            },
          }),
          200,
          headers: {'content-type': 'application/json'},
        );
      }
      if (request.url.path.endsWith('/auth/me') && request.method == 'GET') {
        seenAuthHeader = request.headers['Authorization'];
        return http.Response(
          jsonEncode({
            'user': {
              'id': 2,
              'email': 'admin2@jhschool.local',
              'role': 'admin',
              'displayName': 'Admin 2 (IH Madarasa)',
              'branchId': '2',
            },
          }),
          200,
          headers: {'content-type': 'application/json'},
        );
      }
      if (request.url.path.endsWith('/auth/logout') && request.method == 'POST') {
        return http.Response('', 204);
      }
      return http.Response(jsonEncode({'message': 'Not found'}), 404);
    });

    final client = ApiClient(baseUrl: 'http://127.0.0.1:3001/api', httpClient: mockHttp);
    final state = AppState(apiClient: client);

    final user = await state.loginWithCredentials(
      email: 'admin2@jhschool.local',
      password: 'secret123',
    );

    expect(user.role, UserRole.admin);
    expect(user.branchId, '2');
    expect(state.isAuthenticated, isTrue);
    expect(state.selectedInstitution.id, 'ih-institution');
    expect(state.selectedInstitution.branchId, '2');
    expect(state.authToken, 'tok_test_123');
    expect(state.currentScreen, 'dashboard');

    // Restore in a fresh AppState using same mock client
    final restoredClient = ApiClient(baseUrl: 'http://127.0.0.1:3001/api', httpClient: mockHttp);
    final restored = AppState(apiClient: restoredClient);
    await restored.loadSession();

    expect(seenAuthHeader, 'Bearer tok_test_123');
    expect(restored.isAuthenticated, isTrue);
    expect(restored.authUser?.email, 'admin2@jhschool.local');
    expect(restored.selectedInstitution.id, 'ih-institution');

    await restored.logout();
    expect(restored.isAuthenticated, isFalse);
    expect(restored.authToken, isNull);
    expect(restored.currentScreen, 'login');
  });

  test('AppState.loadSession clears expired token when /auth/me returns 401', () async {
    SharedPreferences.setMockInitialValues({
      'auth_token': 'expired_tok',
      'is_authenticated': true,
      'user_role': 'student',
      'institution_id': 'jh-school',
      'username': 'Student',
    });

    final mockHttp = MockClient((request) async {
      if (request.url.path.endsWith('/auth/me')) {
        return http.Response(jsonEncode({'message': 'Please sign in.'}), 401);
      }
      return http.Response('', 404);
    });

    final client = ApiClient(baseUrl: 'http://127.0.0.1:3001/api', httpClient: mockHttp);
    final state = AppState(apiClient: client);
    await state.loadSession();

    expect(state.isAuthenticated, isFalse);
    expect(state.authToken, isNull);
    expect(state.currentScreen, 'login');
  });

  testWidgets('LoginScreen displays server error banner on 401', (WidgetTester tester) async {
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

    final client = ApiClient(baseUrl: 'http://127.0.0.1:3001/api', httpClient: mockHttp);
    final state = AppState(apiClient: client);

    await tester.pumpWidget(
      ScreenUtilInit(
        designSize: const Size(390, 844),
        builder: (context, child) => MaterialApp(home: LoginScreen(state: state)),
      ),
    );
    await tester.pump(const Duration(seconds: 1));

    await tester.enterText(find.byType(TextField).at(0), 'wrong@jhschool.local');
    await tester.enterText(find.byType(TextField).at(1), 'badpass');
    await tester.tap(find.text('Login'));
    await tester.pump();
    await tester.pump(const Duration(milliseconds: 500));

    expect(find.text('Invalid email or password.'), findsOneWidget);
    expect(state.isAuthenticated, isFalse);
  });
}
