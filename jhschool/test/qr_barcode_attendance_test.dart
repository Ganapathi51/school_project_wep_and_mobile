import 'dart:convert';
import 'package:flutter/material.dart';
import 'package:flutter_screenutil/flutter_screenutil.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:http/http.dart' as http;
import 'package:http/testing.dart';
import 'package:shared_preferences/shared_preferences.dart';
import 'package:jhschool/modules/admin/screens/admin_qr_attendance_screen.dart';
import 'package:jhschool/modules/student/screens/attendance_screen.dart';
import 'package:jhschool/modules/teacher/screens/teacher_transport_screen.dart';
import 'package:jhschool/services/api_client.dart';
import 'package:jhschool/state/app_state.dart';
import 'package:jhschool/widgets/qr_barcode_widgets.dart';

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

  Future<AppState> createLoggedInState(
    MockClient mockHttp, {
    required String role,
    String? studentId,
  }) async {
    final client = ApiClient(httpClient: mockHttp);
    final state = AppState(apiClient: client);
    await state.loginWithCredentials(
      email: '$role@jhschool.local',
      password: 'password123',
      rememberMe: false,
    );
    if (studentId != null) {
      expect(state.authUser?.studentId, equals(studentId));
    }
    expect(state.hasApiSession, isTrue);
    return state;
  }

  testWidgets('SchoolQrPassWidget and VanBarcodeWidget render pass codes', (tester) async {
    await tester.pumpWidget(
      wrapScreen(
        const Scaffold(
          body: Column(
            children: [
              SchoolQrPassWidget(code: 'STU-JH-01', badgeLabel: 'SCHOOL QR'),
              VanBarcodeWidget(code: 'VAN-JH-01', badgeLabel: 'VAN BARCODE'),
            ],
          ),
        ),
      ),
    );
    await tester.pump();
    expect(find.text('SCHOOL QR'), findsOneWidget);
    expect(find.text('STU-JH-01'), findsOneWidget);
    expect(find.text('VAN BARCODE'), findsOneWidget);
    expect(find.text('VAN-JH-01'), findsOneWidget);
  });

  testWidgets('AdminQrAttendanceScreen switches to Van Barcode and submits vanbus scan', (tester) async {
    tester.view.physicalSize = const Size(1080, 2400);
    tester.view.devicePixelRatio = 2.0;
    addTearDown(() {
      tester.view.resetPhysicalSize();
      tester.view.resetDevicePixelRatio();
    });

    final postedBodies = <Map<String, dynamic>>[];
    final mockHttp = MockClient((request) async {
      final path = request.url.path;
      if (path.endsWith('/auth/login')) {
        return http.Response(
          jsonEncode({
            'token': 'admin-token',
            'user': {
              'id': 1,
              'email': 'admin@jhschool.local',
              'role': 'super_admin',
              'displayName': 'Super Admin',
              'branchId': 'all',
            },
          }),
          200,
          headers: {'content-type': 'application/json'},
        );
      }
      if (path.endsWith('/qr-attendance/bootstrap')) {
        return http.Response(
          jsonEncode({
            'students': [
              {
                'id': 'stu-1',
                'admissionNo': '1001',
                'name': 'Fazullah',
                'className': 'UKG',
                'section': 'Zahra',
                'qrCode': 'STU-1001',
                'vanBarcode': 'VAN-1001',
              },
            ],
            'studentAllocations': [
              {
                'studentId': 'stu-1',
                'studentName': 'Fazullah',
                'admissionNo': '1001',
                'routeId': 'r-1',
                'vanBarcode': 'VAN-1001',
              },
            ],
          }),
          200,
          headers: {'content-type': 'application/json'},
        );
      }
      if (path.endsWith('/qr-attendance/records')) {
        return http.Response(jsonEncode({'records': []}), 200, headers: {'content-type': 'application/json'});
      }
      if (path.endsWith('/qr-attendance/scan') && request.method == 'POST') {
        final body = jsonDecode(request.body) as Map<String, dynamic>;
        postedBodies.add(body);
        return http.Response(
          jsonEncode({
            'record': {
              'personId': 'stu-1',
              'name': 'Fazullah',
              'className': 'UKG',
              'section': 'Zahra',
              'status': body['status'] ?? 'Boarded',
              'attendanceType': body['attendanceType'] ?? 'Pickup',
              'attendanceMode': 'Barcode',
              'vanBarcode': 'VAN-1001',
              'scanTime': '07:55',
            },
          }),
          200,
          headers: {'content-type': 'application/json'},
        );
      }
      return http.Response(jsonEncode({}), 200, headers: {'content-type': 'application/json'});
    });

    final state = await createLoggedInState(
      mockHttp,
      role: 'super_admin',
    );

    await tester.pumpWidget(
      wrapScreen(
        Scaffold(body: AdminQrAttendanceScreen(state: state)),
      ),
    );
    await tester.pump();
    await tester.pump(const Duration(milliseconds: 500));

    expect(find.text('School QR'), findsOneWidget);
    expect(find.text('Van Barcode'), findsOneWidget);

    await tester.tap(find.text('Van Barcode'));
    await tester.pump();
    await tester.pump(const Duration(milliseconds: 400));

    expect(find.text('VAN PASS'), findsOneWidget);
    expect(find.text('Morning Pickup'), findsOneWidget);

    await tester.tap(find.text('SIMULATE VAN BARCODE SCAN (Pickup)'));
    await tester.pump();
    await tester.pump(const Duration(milliseconds: 500));

    expect(postedBodies, isNotEmpty);
    expect(postedBodies.last['type'], equals('vanbus'));
    expect(postedBodies.last['attendanceType'], equals('Pickup'));
    expect(postedBodies.last['attendanceMode'], equals('Barcode'));
    expect(postedBodies.last['barcode'], equals('VAN-1001'));
  });

  testWidgets('TeacherTransportScreen scans Van Barcode for Drop attendance', (tester) async {
    tester.view.physicalSize = const Size(1080, 2400);
    tester.view.devicePixelRatio = 2.0;
    addTearDown(() {
      tester.view.resetPhysicalSize();
      tester.view.resetDevicePixelRatio();
    });

    final scanCalls = <Map<String, dynamic>>[];
    final mockHttp = MockClient((request) async {
      final path = request.url.path;
      if (path.endsWith('/auth/login')) {
        return http.Response(
          jsonEncode({
            'token': 'teacher-token',
            'user': {
              'id': 2,
              'email': 'teacher@jhschool.local',
              'role': 'teacher',
              'displayName': 'Teacher',
              'branchId': '1',
            },
          }),
          200,
          headers: {'content-type': 'application/json'},
        );
      }
      if (path.endsWith('/qr-attendance/bootstrap')) {
        return http.Response(
          jsonEncode({
            'studentAllocations': [
              {
                'studentId': 'stu-1',
                'studentName': 'Fazullah',
                'admissionNo': '1001',
                'routeId': 'route-1',
                'vanBarcode': 'VAN-1001',
              },
            ],
          }),
          200,
          headers: {'content-type': 'application/json'},
        );
      }
      if (path.endsWith('/qr-attendance/records')) {
        return http.Response(jsonEncode({'records': []}), 200, headers: {'content-type': 'application/json'});
      }
      if (path.endsWith('/transport/bootstrap')) {
        return http.Response(
          jsonEncode({
            'routes': [
              {
                'id': 'route-1',
                'routeName': 'Route A: Main Town',
                'vehicleId': 'veh-1',
                'driverId': 'drv-1',
                'status': 'Active',
              },
            ],
            'vehicles': [
              {'id': 'veh-1', 'vehicleNo': 'TN 09 AB 1234', 'capacity': 40},
            ],
            'drivers': [
              {'id': 'drv-1', 'name': 'Mr. Murugan', 'mobile': '9876543210'},
            ],
            'stoppages': [
              {'id': 'st-1', 'routeId': 'route-1', 'stopName': 'Anna Nagar'},
            ],
            'studentAllocations': [
              {'studentId': 'stu-1', 'routeId': 'route-1'},
            ],
          }),
          200,
          headers: {'content-type': 'application/json'},
        );
      }
      if (path.endsWith('/qr-attendance/scan') && request.method == 'POST') {
        final body = jsonDecode(request.body) as Map<String, dynamic>;
        scanCalls.add(body);
        return http.Response(
          jsonEncode({
            'record': {
              'name': 'Fazullah',
              'vanBarcode': 'VAN-1001',
              'status': 'Dropped',
              'attendanceType': 'Drop',
              'scanTime': '16:15',
            },
          }),
          200,
          headers: {'content-type': 'application/json'},
        );
      }
      return http.Response(jsonEncode({}), 200, headers: {'content-type': 'application/json'});
    });

    final state = await createLoggedInState(
      mockHttp,
      role: 'teacher',
    );

    await tester.pumpWidget(wrapScreen(TeacherTransportScreen(state: state)));
    await tester.pump();
    await tester.pump(const Duration(milliseconds: 500));

    expect(find.text('Van Barcode Attendance'), findsOneWidget);

    await tester.tap(find.text('Drop'));
    await tester.pump();

    await tester.enterText(find.byType(TextField), 'VAN-1001');
    await tester.tap(find.text('Scan Drop'));
    await tester.pump();
    await tester.pump(const Duration(milliseconds: 400));

    expect(scanCalls, isNotEmpty);
    expect(scanCalls.last['type'], equals('vanbus'));
    expect(scanCalls.last['barcode'], equals('VAN-1001'));
    expect(scanCalls.last['attendanceType'], equals('Drop'));
    expect(scanCalls.last['status'], equals('Dropped'));
    expect(scanCalls.last['attendanceMode'], equals('Barcode'));
  });

  testWidgets('Student AttendanceScreen shows School QR and Van Barcode Pass card', (tester) async {
    tester.view.physicalSize = const Size(1080, 2400);
    tester.view.devicePixelRatio = 2.0;
    addTearDown(() {
      tester.view.resetPhysicalSize();
      tester.view.resetDevicePixelRatio();
    });

    final mockHttp = MockClient((request) async {
      final path = request.url.path;
      if (path.endsWith('/auth/login')) {
        return http.Response(
          jsonEncode({
            'token': 'student-token',
            'user': {
              'id': 3,
              'email': 'student@jhschool.local',
              'role': 'student',
              'studentId': 'stu-1',
              'displayName': 'Fazullah',
              'branchId': '1',
            },
          }),
          200,
          headers: {'content-type': 'application/json'},
        );
      }
      if (path.endsWith('/attendance/my-summary')) {
        return http.Response(
          jsonEncode({
            'totalWorkingDays': 100,
            'daysPresent': 96,
            'daysAbsent': 2,
            'leaveDays': 2,
            'percentage': 96.0,
            'records': [],
          }),
          200,
          headers: {'content-type': 'application/json'},
        );
      }
      if (path.endsWith('/transport/my-status')) {
        return http.Response(
          jsonEncode({
            'qrCode': 'STU-1001',
            'vanBarcode': 'VAN-1001',
            'access': {'canUseTransport': true, 'accessStatus': 'Allowed'},
            'allocation': {'routeId': 'r-1', 'stoppageName': 'Anna Nagar'},
          }),
          200,
          headers: {'content-type': 'application/json'},
        );
      }
      if (path.endsWith('/qr-attendance/bootstrap')) {
        return http.Response(
          jsonEncode({
            'students': [
              {'id': 'stu-1', 'qrCode': 'STU-1001', 'vanBarcode': 'VAN-1001'},
            ],
          }),
          200,
          headers: {'content-type': 'application/json'},
        );
      }
      if (path.endsWith('/qr-attendance/records')) {
        final type = request.url.queryParameters['type'];
        if (type == 'school') {
          return http.Response(
            jsonEncode({
              'records': [
                {'status': 'Present', 'scanTime': '08:05'},
              ],
            }),
            200,
            headers: {'content-type': 'application/json'},
          );
        }
        return http.Response(
          jsonEncode({
            'records': [
              {'status': 'Boarded', 'attendanceType': 'Pickup', 'scanTime': '07:40'},
            ],
          }),
          200,
          headers: {'content-type': 'application/json'},
        );
      }
      return http.Response(jsonEncode({}), 200, headers: {'content-type': 'application/json'});
    });

    final state = await createLoggedInState(
      mockHttp,
      role: 'student',
      studentId: 'stu-1',
    );

    await tester.pumpWidget(wrapScreen(AttendanceScreen(state: state)));
    await tester.pump();
    await tester.pump(const Duration(milliseconds: 500));

    expect(find.text('SCHOOL QR & VAN BARCODE PASS'), findsOneWidget);
    expect(find.text('STU-1001'), findsOneWidget);
    expect(find.text('VAN-1001'), findsOneWidget);
    expect(find.text('Present • 08:05'), findsOneWidget);
    expect(find.text('Boarded (Pickup)'), findsOneWidget);
  });
}
