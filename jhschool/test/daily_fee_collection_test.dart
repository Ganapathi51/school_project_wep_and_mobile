import 'dart:convert';
import 'package:flutter/material.dart';
import 'package:flutter_screenutil/flutter_screenutil.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:http/http.dart' as http;
import 'package:http/testing.dart';
import 'package:shared_preferences/shared_preferences.dart';
import 'package:jhschool/modules/admin/screens/admin_fees_finance_screen.dart';
import 'package:jhschool/modules/admin/screens/admin_reports_screen.dart';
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

  Future<AppState> createAdminState(MockClient mockHttp) async {
    final state = AppState(apiClient: ApiClient(httpClient: mockHttp));
    await state.loginWithCredentials(
      email: 'jhadmin@gmail.com',
      password: 'password123',
      rememberMe: false,
    );
    return state;
  }

  final sampleRecords = [
    {
      'id': 'op-1',
      'source': 'offline_payment',
      'receiptNo': 'OFF-9001',
      'studentId': 's-1',
      'studentName': 'Arshad Ali',
      'className': 'Class 6',
      'classSection': 'Class 6 - A',
      'paymentDate': '2026-12-26',
      'paymentMode': 'UPI',
      'feesGroupId': 'fg-1',
      'feesGroupName': 'Tuition Fee',
      'feesTypeId': 'ft-1',
      'feesTypeName': 'Term 1 Tuition',
      'amount': 12000,
      'status': 'Verified',
      'branchId': '1',
    },
    {
      'id': 'inv-2',
      'source': 'invoice',
      'receiptNo': 'INV-9002',
      'studentId': 's-2',
      'studentName': 'Sana Parveen',
      'className': 'Class 9',
      'classSection': 'Class 9 - A',
      'paymentDate': '2026-12-25',
      'paymentMode': 'Cash',
      'feesGroupId': 'fg-2',
      'feesGroupName': 'Transport Fee',
      'feesTypeId': 'ft-2',
      'feesTypeName': 'Bus Pass',
      'amount': 4500,
      'status': 'Paid',
      'branchId': '1',
    },
  ];

  MockClient buildFinanceMockClient(List<Map<String, String>> capturedQueries) {
    return MockClient((request) async {
      final path = request.url.path;
      if (path.endsWith('/auth/login')) {
        return http.Response(
          jsonEncode({
            'token': 'adm-tok',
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

      if (path.endsWith('/reports/summary')) {
        return http.Response(
          jsonEncode({
            'branch': 'all',
            'students': {'totals': {'total': 120, 'active': 118}},
            'fees': {
              'totals': {
                'target': 500000,
                'collected': 250000,
                'due': 250000,
                'rate': 50,
                'todayCollected': 12000,
                'todayCount': 1,
              },
              'rows': [
                {'class': 'Class 6', 'target': 250000, 'collected': 150000, 'due': 100000, 'rate': 60, 'pendingStudents': 2},
              ],
            },
            'attendance': {'totals': {'averageRate': 94.5, 'present': 110, 'absent': 6, 'totalRecords': 116}, 'rows': []},
          }),
          200,
          headers: {'content-type': 'application/json'},
        );
      }

      if (path.endsWith('/student-accounting/bootstrap')) {
        return http.Response(
          jsonEncode({
            'collections': {'offlinePayments': const [], 'invoices': const []},
          }),
          200,
          headers: {'content-type': 'application/json'},
        );
      }

      if (path.endsWith('/office-accounting/bootstrap')) {
        return http.Response(
          jsonEncode({'collections': {'transactions': const []}}),
          200,
          headers: {'content-type': 'application/json'},
        );
      }

      if (path.endsWith('/reports/daily-fee-collection')) {
        capturedQueries.add(Map<String, String>.from(request.url.queryParameters));
        final q = request.url.queryParameters;
        final filtered = sampleRecords.where((row) {
          if ((q['className'] ?? '').isNotEmpty && row['className'] != q['className']) {
            return false;
          }
          if ((q['paymentMode'] ?? '').isNotEmpty && row['paymentMode'] != q['paymentMode']) {
            return false;
          }
          if ((q['feesGroupId'] ?? '').isNotEmpty && row['feesGroupId'] != q['feesGroupId']) {
            return false;
          }
          if ((q['status'] ?? '').isNotEmpty && row['status'] != q['status']) {
            return false;
          }
          if ((q['from'] ?? '').isNotEmpty && (row['paymentDate'] as String).compareTo(q['from']!) < 0) {
            return false;
          }
          if ((q['to'] ?? '').isNotEmpty && (row['paymentDate'] as String).compareTo(q['to']!) > 0) {
            return false;
          }
          if ((q['search'] ?? '').isNotEmpty) {
            final hay = '${row['studentName']} ${row['receiptNo']}'.toLowerCase();
            if (!hay.contains(q['search']!.toLowerCase())) return false;
          }
          return true;
        }).toList();

        final totalFiltered = filtered.fold<num>(0, (acc, r) => acc + (r['amount'] as num));

        return http.Response(
          jsonEncode({
            'summary': {
              'todayDate': '2026-12-26',
              'todayCollected': 12000,
              'todayCount': 1,
              'totalCollected': totalFiltered,
              'totalCount': filtered.length,
              'byMode': {'UPI': 12000, 'Cash': 4500},
              'dailyBreakdown': [
                {'date': '2026-12-26', 'amount': 12000, 'count': 1},
                {'date': '2026-12-25', 'amount': 4500, 'count': 1},
              ],
            },
            'records': filtered,
            'filterOptions': {
              'classes': ['Class 6', 'Class 9'],
              'paymentModes': ['UPI', 'Cash'],
              'feesGroups': [
                {'id': 'fg-1', 'name': 'Tuition Fee'},
                {'id': 'fg-2', 'name': 'Transport Fee'},
              ],
              'feesTypes': [
                {'id': 'ft-1', 'name': 'Term 1 Tuition'},
                {'id': 'ft-2', 'name': 'Bus Pass'},
              ],
              'statuses': ['Verified', 'Paid'],
            },
          }),
          200,
          headers: {'content-type': 'application/json'},
        );
      }

      return http.Response('{}', 200, headers: {'content-type': 'application/json'});
    });
  }

  testWidgets('AdminFeesFinanceScreen displays Daily Fee Collection Summary and filters records', (tester) async {
    tester.view.physicalSize = const Size(1080, 2400);
    tester.view.devicePixelRatio = 2.0;
    addTearDown(() {
      tester.view.resetPhysicalSize();
      tester.view.resetDevicePixelRatio();
    });

    final capturedQueries = <Map<String, String>>[];
    final state = await createAdminState(buildFinanceMockClient(capturedQueries));

    await tester.pumpWidget(wrapScreen(AdminFeesFinanceScreen(state: state)));
    await tester.pumpAndSettle();

    expect(find.text('Daily Fee Collection Summary'), findsOneWidget);
    expect(find.text("Today's Collection"), findsOneWidget);
    expect(find.text('₹ 12,000'), findsOneWidget);
    expect(find.text('1 receipt'), findsOneWidget);
    expect(find.text('₹ 16,500'), findsOneWidget);
    expect(find.text('2 records'), findsOneWidget);

    // Switch to Recent Transactions via CTA and see both records
    await tester.tap(find.text('Filter Records'));
    await tester.pumpAndSettle();

    expect(find.text('Arshad Ali'), findsOneWidget);
    expect(find.text('Sana Parveen'), findsOneWidget);

    // Filter by clicking recent daily total pill (2026-12-25)
    await tester.tap(find.text('2026-12-25'));
    await tester.pumpAndSettle();

    expect(capturedQueries.last['from'], '2026-12-25');
    expect(capturedQueries.last['to'], '2026-12-25');
    expect(find.text('Sana Parveen'), findsOneWidget);
    expect(find.text('Arshad Ali'), findsNothing);

    // Reset filter and verify both appear again
    await tester.ensureVisible(find.text('Reset'));
    await tester.tap(find.text('Reset'));
    await tester.pumpAndSettle();

    expect(find.text('Arshad Ali'), findsOneWidget);
    expect(find.text('Sana Parveen'), findsOneWidget);
  });

  testWidgets('AdminReportsScreen displays Today Fee Collection summary badge', (tester) async {
    tester.view.physicalSize = const Size(1080, 2400);
    tester.view.devicePixelRatio = 2.0;
    addTearDown(() {
      tester.view.resetPhysicalSize();
      tester.view.resetDevicePixelRatio();
    });

    final state = await createAdminState(buildFinanceMockClient([]));

    await tester.pumpWidget(wrapScreen(AdminReportsScreen(state: state)));
    await tester.pumpAndSettle();

    expect(find.text("Today's Collection: ₹ 12,000 (1 receipts)"), findsOneWidget);
  });
}
