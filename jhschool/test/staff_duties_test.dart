import 'dart:convert';
import 'package:flutter/material.dart';
import 'package:flutter_screenutil/flutter_screenutil.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:http/http.dart' as http;
import 'package:http/testing.dart';
import 'package:shared_preferences/shared_preferences.dart';
import 'package:jhschool/modules/admin/screens/admin_employee_screen.dart';
import 'package:jhschool/modules/teacher/screens/teacher_staff_duties_screen.dart';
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

  testWidgets('AdminEmployeeScreen Staff Duties tab allows Super Admin toggle and manual duty assignment', (tester) async {
    tester.view.physicalSize = const Size(1080, 2400);
    tester.view.devicePixelRatio = 2.0;
    addTearDown(() {
      tester.view.resetPhysicalSize();
      tester.view.resetDevicePixelRatio();
    });

    bool dutiesEnabled = true;
    final dutiesList = <Map<String, dynamic>>[
      {
        'id': 'DUTY-1',
        'employeeId': 'emp-3',
        'employeeName': 'Mrs. Rizwana Begum',
        'title': 'Gate Supervision',
        'dutyType': 'Gate Duty',
        'priority': 'High',
        'dueDate': '2026-12-16',
        'timeSlot': '08:00 AM - 08:45 AM',
        'description': 'Morning arrival supervision',
        'status': 'Pending',
      },
    ];
    Map<String, dynamic>? createdBody;

    final mockHttp = MockClient((request) async {
      final path = request.url.path;
      if (path.endsWith('/auth/login')) {
        return http.Response(
          jsonEncode({
            'token': 'owner_tok',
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
      if (path.endsWith('/staff-duties/bootstrap')) {
        return http.Response(
          jsonEncode({
            'enabled': dutiesEnabled,
            'canManage': true,
            'canToggleFeature': true,
            'duties': dutiesEnabled ? dutiesList : const [],
            'employees': [
              {'id': 'emp-3', 'name': 'Mrs. Rizwana Begum', 'role': 'Teacher', 'branchId': '1'},
            ],
            'branches': [
              {'id': '1', 'name': 'JH School Main'},
            ],
          }),
          200,
          headers: {'content-type': 'application/json'},
        );
      }
      if (path.endsWith('/staff-duties/feature') && request.method == 'PUT') {
        final decoded = jsonDecode(request.body) as Map<String, dynamic>;
        dutiesEnabled = decoded['enabled'] == true;
        return http.Response(
          jsonEncode({'ok': true, 'enabled': dutiesEnabled}),
          200,
          headers: {'content-type': 'application/json'},
        );
      }
      if (path.endsWith('/staff-duties') && request.method == 'POST') {
        createdBody = jsonDecode(request.body) as Map<String, dynamic>;
        final newDuty = {
          'id': 'DUTY-2',
          'employeeId': createdBody!['employeeId'],
          'employeeName': 'Mrs. Rizwana Begum',
          'title': createdBody!['title'],
          'dutyType': createdBody!['dutyType'] ?? 'General Duty',
          'priority': createdBody!['priority'] ?? 'Medium',
          'dueDate': '2026-12-16',
          'timeSlot': createdBody!['timeSlot'] ?? '',
          'description': createdBody!['description'] ?? '',
          'status': 'Pending',
        };
        dutiesList.insert(0, newDuty);
        return http.Response(
          jsonEncode({'duty': newDuty}),
          201,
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

    await tester.pumpWidget(wrapScreen(AdminEmployeeScreen(state: state)));
    await tester.pumpAndSettle();

    await tester.tap(find.text('Staff Duties'));
    await tester.pumpAndSettle();

    expect(find.text('Staff Duties Enabled'), findsOneWidget);
    expect(find.text('Gate Supervision'), findsOneWidget);

    await tester.tap(find.text('Assign Duty'));
    await tester.pumpAndSettle();

    await tester.enterText(
      find.widgetWithText(TextField, 'Duty Title *'),
      'Afternoon Dispersal Duty',
    );
    await tester.tap(find.widgetWithText(ElevatedButton, 'Assign Duty'));
    await tester.pumpAndSettle();

    expect(createdBody, isNotNull);
    expect(createdBody!['title'], 'Afternoon Dispersal Duty');
    expect(find.text('Afternoon Dispersal Duty'), findsOneWidget);

    // Super Admin disables feature
    await tester.tap(find.byType(Switch));
    await tester.pumpAndSettle();
    expect(dutiesEnabled, isFalse);
    expect(find.text('Staff Duties Disabled'), findsOneWidget);

    state.dispose();
  });

  testWidgets('TeacherStaffDutiesScreen shows disabled lock state and updates assigned duty status', (tester) async {
    tester.view.physicalSize = const Size(1080, 2400);
    tester.view.devicePixelRatio = 2.0;
    addTearDown(() {
      tester.view.resetPhysicalSize();
      tester.view.resetDevicePixelRatio();
    });

    bool dutiesEnabled = false;
    String? updatedStatus;

    final mockHttp = MockClient((request) async {
      final path = request.url.path;
      if (path.endsWith('/auth/login')) {
        return http.Response(
          jsonEncode({
            'token': 'teacher_tok',
            'user': {
              'id': 5,
              'email': 'teacher@jhschool.local',
              'role': 'teacher',
              'displayName': 'Teacher Rizwana',
              'branchId': '1',
              'employeeId': 'emp-3',
            },
          }),
          200,
          headers: {'content-type': 'application/json'},
        );
      }
      if (path.endsWith('/staff-duties/bootstrap')) {
        return http.Response(
          jsonEncode({
            'enabled': dutiesEnabled,
            'canManage': false,
            'canToggleFeature': false,
            'duties': dutiesEnabled
                ? [
                    {
                      'id': 'DUTY-9',
                      'title': 'Exam Hall Duty',
                      'dutyType': 'Exam Invigilation',
                      'priority': 'Urgent',
                      'dueDate': '2026-12-16',
                      'timeSlot': '09:30 AM',
                      'description': 'Invigilate Hall A',
                      'status': 'Pending',
                      'assignedBy': 'Super Admin',
                    },
                  ]
                : const [],
          }),
          200,
          headers: {'content-type': 'application/json'},
        );
      }
      if (path.endsWith('/staff-duties/DUTY-9') && request.method == 'PUT') {
        final decoded = jsonDecode(request.body) as Map<String, dynamic>;
        updatedStatus = decoded['status']?.toString();
        return http.Response(
          jsonEncode({'duty': {'id': 'DUTY-9', 'status': updatedStatus}}),
          200,
          headers: {'content-type': 'application/json'},
        );
      }
      return http.Response('{}', 200, headers: {'content-type': 'application/json'});
    });

    final state = AppState(apiClient: ApiClient(httpClient: mockHttp));
    await state.loginWithCredentials(
      email: 'teacher@jhschool.local',
      password: 'pass',
      rememberMe: false,
    );

    // 1. Disabled state
    await tester.pumpWidget(wrapScreen(TeacherStaffDutiesScreen(state: state)));
    await tester.pumpAndSettle();
    expect(find.text('Staff Duties Feature Disabled'), findsOneWidget);

    // 2. Enabled state -> tap Pending badge cycles to In Progress
    dutiesEnabled = true;
    await tester.pumpWidget(wrapScreen(TeacherStaffDutiesScreen(state: state)));
    await tester.pumpWidget(const SizedBox.shrink());
    await tester.pumpWidget(wrapScreen(TeacherStaffDutiesScreen(state: state)));
    await tester.pumpAndSettle();

    expect(find.text('Exam Hall Duty'), findsOneWidget);
    await tester.tap(find.text('Pending'));
    await tester.pumpAndSettle();
    expect(updatedStatus, 'In Progress');
    expect(find.text('In Progress'), findsOneWidget);

    state.dispose();
  });

  testWidgets('AdminEmployeeScreen renders Term Roster, Daily Checklist & Caretaker Rules from workbook API', (tester) async {
    tester.view.physicalSize = const Size(1080, 2400);
    tester.view.devicePixelRatio = 2.0;
    addTearDown(() {
      tester.view.resetPhysicalSize();
      tester.view.resetDevicePixelRatio();
    });

    bool templateLoaded = false;
    final checks = <String, dynamic>{};
    bool principalSigned = false;

    Map<String, dynamic> buildWorkbook() => {
          'branchId': '1',
          'term': 'TERM 2',
          'isTemplateLoaded': templateLoaded,
          'rosterSlots': templateLoaded
              ? [
                  {
                    'id': 'rst-gate-1',
                    'category': 'Gate Duty',
                    'checklistGroup': 'I. Gate & Arrival',
                    'area': 'Morning Gate Duty',
                    'zone': 'Main Gate',
                    'side': 'Arrival',
                    'days': 'Mon - Wed',
                    'inchargeNames': 'Rathi Baby, Jothi Lakshmi',
                    'alternateNames': '',
                    'timeSlot': '08:00 AM - 08:45 AM',
                    'includeInChecklist': true,
                  },
                ]
              : [],
          'caretakerAreas': templateLoaded
              ? [
                  {'id': 'ct-v1', 'caretaker': 'Vasu', 'taskLabel': 'HIFZ Room', 'floor': 'Ground Floor'},
                ]
              : [],
          'washroomRounds': templateLoaded
              ? [
                  {'id': 'wr-1', 'timeSlot': '10:30 AM', 'groundFloorStaff': 'Saba', 'secondFloorStaff': 'Kalai'},
                ]
              : [],
          'caretakerRules': templateLoaded ? ['All 4 Aayas should reach by 7:45 AM.'] : [],
          'dailyLog': {
            'date': '2026-12-23',
            'rosterChecks': checks,
            'caretakerAreaChecks': {},
            'washroomRoundChecks': {},
            'principalSignOff': {
              'signed': principalSigned,
              'signedBy': principalSigned ? 'Super Admin' : '',
              'signedAt': principalSigned ? '2026-12-23 09:00 AM' : '',
            },
          },
        };

    final mockHttp = MockClient((request) async {
      final path = request.url.path;
      if (path.endsWith('/auth/login')) {
        return http.Response(
          jsonEncode({
            'token': 'owner_tok',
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
      if (path.endsWith('/staff-duties/bootstrap')) {
        return http.Response(
          jsonEncode({
            'enabled': true,
            'canManage': true,
            'canToggleFeature': true,
            'duties': const [],
            'employees': const [],
            'branches': const [
              {'id': '1', 'name': 'JH School Main'},
            ],
            'workbook': buildWorkbook(),
          }),
          200,
          headers: {'content-type': 'application/json'},
        );
      }
      if (path.endsWith('/staff-duties/workbook/load-template') && request.method == 'POST') {
        templateLoaded = true;
        return http.Response(
          jsonEncode({'workbook': buildWorkbook()}),
          201,
          headers: {'content-type': 'application/json'},
        );
      }
      if (path.endsWith('/staff-duties/workbook/daily-log') && request.method == 'PUT') {
        final decoded = jsonDecode(request.body) as Map<String, dynamic>;
        if (decoded['section'] == 'roster') {
          checks[decoded['itemKey'].toString()] = {
            'status': decoded['status'],
            'signedBy': 'Super Admin',
            'signedAt': '09:00 AM',
          };
        } else if (decoded['section'] == 'principalSignOff') {
          principalSigned = decoded['signed'] == true;
        }
        return http.Response(
          jsonEncode({'dailyLog': buildWorkbook()['dailyLog']}),
          200,
          headers: {'content-type': 'application/json'},
        );
      }
      return http.Response('{}', 200, headers: {'content-type': 'application/json'});
    });

    final state = AppState(apiClient: ApiClient(httpClient: mockHttp));
    await state.loginWithCredentials(email: 'owner@jhschool.local', password: 'pass', rememberMe: false);

    await tester.pumpWidget(wrapScreen(AdminEmployeeScreen(state: state)));
    await tester.pumpAndSettle();

    await tester.tap(find.text('Staff Duties'));
    await tester.pumpAndSettle();

    await tester.tap(find.text('Term Roster'));
    await tester.pumpAndSettle();
    expect(find.text('Load Term 2 Duty Template'), findsOneWidget);

    await tester.tap(find.text('Load Term 2 Duty Template'));
    await tester.pumpAndSettle();
    expect(find.text('Morning Gate Duty'), findsOneWidget);

    await tester.ensureVisible(find.text('Daily Checklist'));
    await tester.pumpAndSettle();
    await tester.tap(find.text('Daily Checklist'));
    await tester.pumpAndSettle();
    await tester.tap(find.text('Done'));
    await tester.pumpAndSettle();
    expect(checks['rst-gate-1']?['status'], 'Done');

    await tester.ensureVisible(find.text('Sign Off'));
    await tester.pumpAndSettle();
    await tester.tap(find.text('Sign Off'));
    await tester.pumpAndSettle();
    expect(principalSigned, isTrue);

    await tester.ensureVisible(find.text('Caretakers & Rules'));
    await tester.pumpAndSettle();
    await tester.tap(find.text('Caretakers & Rules'));
    await tester.pumpAndSettle();
    expect(find.text('Vasu • HIFZ Room'), findsOneWidget);
    expect(find.text('1. All 4 Aayas should reach by 7:45 AM.'), findsOneWidget);

    state.dispose();
  });
}
