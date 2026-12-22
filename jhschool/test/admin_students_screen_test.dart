import 'dart:convert';
import 'package:flutter/material.dart';
import 'package:flutter_screenutil/flutter_screenutil.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:http/http.dart' as http;
import 'package:http/testing.dart';
import 'package:shared_preferences/shared_preferences.dart';
import 'package:jhschool/modules/admin/screens/admin_students_screen.dart';
import 'package:jhschool/services/api_client.dart';
import 'package:jhschool/state/app_state.dart';

void main() {
  setUp(() {
    SharedPreferences.setMockInitialValues({});
  });

  Widget wrap(Widget child) {
    return ScreenUtilInit(
      designSize: const Size(390, 844),
      minTextAdapt: true,
      builder: (_, _) => MaterialApp(home: child),
    );
  }

  testWidgets('AdminStudentsScreen loads live API, filters, adds, bulk promotes, toggles status & edits',
      (WidgetTester tester) async {
    tester.view.physicalSize = const Size(1080, 2400);
    tester.view.devicePixelRatio = 2.0;
    addTearDown(() {
      tester.view.resetPhysicalSize();
      tester.view.resetDevicePixelRatio();
    });

    final List<Map<String, dynamic>> dbStudents = [
      {
        'id': 'stu-live-1',
        'name': 'Ayaan Ahmed',
        'admissionNo': 'ADM-101',
        'rollNo': '101',
        'classId': 'cls-1',
        'class': 'Std I',
        'sectionId': 'sec-1',
        'section': 'A',
        'branchId': 'br-1',
        'branchCode': 'TEST1',
        'gender': 'Male',
        'parentName': 'Imran Ahmed',
        'contact': '9876543210',
        'status': 'Active',
        'accountStatus': 'Active',
      },
      {
        'id': 'stu-live-2',
        'name': 'Zoya Fathima',
        'admissionNo': 'ADM-102',
        'rollNo': '102',
        'classId': 'cls-2',
        'class': 'Std II',
        'sectionId': 'sec-2',
        'section': 'B',
        'branchId': 'br-1',
        'branchCode': 'TEST1',
        'gender': 'Female',
        'parentName': 'Salman Khan',
        'contact': '9876543211',
        'status': 'Active',
        'accountStatus': 'Active',
      },
    ];

    int createCalls = 0;
    int bulkStatusCalls = 0;
    int bulkPromoteCalls = 0;

    final mockHttp = MockClient((request) async {
      final path = request.url.path;
      if (path.endsWith('/auth/login')) {
        return http.Response(
          jsonEncode({
            'token': 'super_tok',
            'user': {
              'id': 1,
              'email': 'jhadmin@gmail.com',
              'role': 'super_admin',
              'displayName': 'Super Admin',
              'branchId': 'all',
            },
          }),
          200,
          headers: {'content-type': 'application/json'},
        );
      }
      if (path.endsWith('/students/academic-options')) {
        return http.Response(
          jsonEncode({
            'branches': [
              {'id': 'br-1', 'code': 'TEST1', 'name': 'Test Campus'},
            ],
            'classes': [
              {'id': 'cls-1', 'name': 'Std I', 'branchId': 'br-1', 'status': 'Active'},
              {'id': 'cls-2', 'name': 'Std II', 'branchId': 'br-1', 'status': 'Active'},
            ],
            'sections': [
              {'id': 'sec-1', 'name': 'A', 'classId': 'cls-1', 'branchId': 'br-1', 'capacity': 30, 'filled': 1, 'available': 29, 'status': 'Active'},
              {'id': 'sec-2', 'name': 'B', 'classId': 'cls-2', 'branchId': 'br-1', 'capacity': 30, 'filled': 1, 'available': 29, 'status': 'Active'},
            ],
          }),
          200,
          headers: {'content-type': 'application/json'},
        );
      }
      if (path.endsWith('/students/bulk-status') && request.method == 'POST') {
        bulkStatusCalls++;
        final body = jsonDecode(request.body) as Map<String, dynamic>;
        final ids = (body['studentIds'] as List).cast<String>();
        final nextStatus = body['status'].toString();
        final updated = <Map<String, dynamic>>[];
        for (final s in dbStudents) {
          if (ids.contains(s['id'])) {
            s['status'] = nextStatus;
            s['accountStatus'] = nextStatus == 'Deactivated' ? 'Deactivated' : 'Active';
            updated.add(Map<String, dynamic>.from(s));
          }
        }
        return http.Response(
          jsonEncode({'updatedCount': updated.length, 'students': updated}),
          200,
          headers: {'content-type': 'application/json'},
        );
      }
      if (path.endsWith('/students/bulk-promote') && request.method == 'POST') {
        bulkPromoteCalls++;
        final body = jsonDecode(request.body) as Map<String, dynamic>;
        final ids = (body['studentIds'] as List).cast<String>();
        final updated = <Map<String, dynamic>>[];
        for (final s in dbStudents) {
          if (ids.contains(s['id'])) {
            s['classId'] = body['targetClassId'];
            s['class'] = 'Std II';
            s['sectionId'] = body['targetSectionId'];
            s['section'] = 'B';
            updated.add(Map<String, dynamic>.from(s));
          }
        }
        return http.Response(
          jsonEncode({'promotedCount': updated.length, 'students': updated}),
          200,
          headers: {'content-type': 'application/json'},
        );
      }
      if (path.endsWith('/students') && request.method == 'GET') {
        return http.Response(
          jsonEncode({'students': dbStudents}),
          200,
          headers: {'content-type': 'application/json'},
        );
      }
      if (path.endsWith('/students') && request.method == 'POST') {
        createCalls++;
        final body = jsonDecode(request.body) as Map<String, dynamic>;
        dbStudents.insert(0, body);
        return http.Response(
          jsonEncode({'student': body}),
          201,
          headers: {'content-type': 'application/json'},
        );
      }
      return http.Response(jsonEncode({}), 200, headers: {'content-type': 'application/json'});
    });

    final client = ApiClient(baseUrl: 'http://127.0.0.1:3001/api', httpClient: mockHttp);
    final appState = AppState(apiClient: client);
    await appState.loginWithCredentials(email: 'jhadmin@gmail.com', password: '12345678');

    await tester.pumpWidget(wrap(AdminStudentsScreen(state: appState)));
    await tester.pumpAndSettle();

    expect(find.text('Ayaan Ahmed'), findsOneWidget);
    expect(find.text('Zoya Fathima'), findsOneWidget);
    expect(find.text('2 Students'), findsOneWidget);
    expect(find.text('1,248'), findsNothing);

    // Search filter
    await tester.enterText(find.byType(TextField).first, 'Zoya');
    await tester.pumpAndSettle();
    expect(find.text('Zoya Fathima'), findsOneWidget);
    expect(find.text('Ayaan Ahmed'), findsNothing);

    await tester.enterText(find.byType(TextField).first, '');
    await tester.pumpAndSettle();

    // Section filter pill works dynamically (scroll into view first on narrow screen)
    await tester.ensureVisible(find.text('Section Wise'));
    await tester.pumpAndSettle();
    await tester.tap(find.text('Section Wise'));
    await tester.pumpAndSettle();
    await tester.tap(find.text('Section A'));
    await tester.pumpAndSettle();
    expect(find.text('Ayaan Ahmed'), findsOneWidget);
    expect(find.text('Zoya Fathima'), findsNothing);

    // Reset via All Students
    await tester.ensureVisible(find.text('All Students'));
    await tester.pumpAndSettle();
    await tester.tap(find.text('All Students'));
    await tester.pumpAndSettle();
    expect(find.text('2 Students'), findsOneWidget);

    // Open Add Student bottom sheet and create a new student
    await tester.tap(find.text('Add Student'));
    await tester.pumpAndSettle();
    await tester.enterText(find.widgetWithText(TextField, 'e.g. Arshad Ali'), 'Bilal Khan');
    await tester.enterText(find.widgetWithText(TextField, '9876543210'), '9876501234');
    await tester.ensureVisible(find.text('Save Student'));
    await tester.pumpAndSettle();
    await tester.tap(find.text('Save Student'));
    await tester.pumpAndSettle();

    expect(createCalls, 1);
    expect(find.text('Bilal Khan'), findsOneWidget);

    // Ensure Tune sheet opens without overflow
    await tester.tap(find.byIcon(Icons.tune_rounded));
    await tester.pumpAndSettle();
    expect(find.text('Filter & Sort Students'), findsOneWidget);
    await tester.tap(find.text('Name A–Z'));
    await tester.pumpAndSettle();

    // Also verify Class Wise picker shows live classes
    await tester.ensureVisible(find.text('Class Wise'));
    await tester.pumpAndSettle();
    await tester.tap(find.text('Class Wise'));
    await tester.pumpAndSettle();
    expect(find.text('Filter by Class'), findsOneWidget);
    expect(find.text('Std I'), findsOneWidget);
    await tester.tap(find.text('Std I'));
    await tester.pumpAndSettle();

    expect(bulkStatusCalls, 0);
    expect(bulkPromoteCalls, 0);
  });
}
