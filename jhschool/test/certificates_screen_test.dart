import 'dart:convert';
import 'package:flutter/material.dart';
import 'package:flutter_screenutil/flutter_screenutil.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:http/http.dart' as http;
import 'package:http/testing.dart';
import 'package:shared_preferences/shared_preferences.dart';
import 'package:jhschool/modules/admin/screens/admin_certificates_screen.dart';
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

  testWidgets('AdminCertificatesScreen loads templates, creates template, and issues certificate', (tester) async {
    tester.view.physicalSize = const Size(1080, 2400);
    tester.view.devicePixelRatio = 2.0;
    addTearDown(() {
      tester.view.resetPhysicalSize();
      tester.view.resetDevicePixelRatio();
    });

    final templates = <Map<String, dynamic>>[
      {
        'id': 'CERT-TPL-BONAFIDE',
        'name': 'Classic Bonafide Certificate',
        'certificateType': 'Bonafide Certificate',
        'applicableUser': 'Student',
        'branchId': '1',
        'orientation': 'Portrait',
        'primaryColor': '#0F3A78',
        'accentColor': '#B45309',
        'headerTitle': 'JH SCHOOL',
        'certificateHeading': 'BONAFIDE CERTIFICATE',
        'bodyTemplate': 'Certifies {{name}} ({{admissionNo}}) in {{class}}.',
        'showQrVerification': true,
        'showSchoolSeal': true,
      },
    ];
    final issued = <Map<String, dynamic>>[];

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
      if (path.endsWith('/certificate-templates/bootstrap')) {
        return http.Response(
          jsonEncode({
            'templates': templates,
            'issuedCertificates': issued,
            'certificateTypes': [
              'Bonafide Certificate',
              'Transfer Certificate (TC)',
              'Character & Conduct Certificate',
              'Merit / Achievement Certificate',
              'Experience Certificate',
            ],
            'students': [
              {
                'id': 'stu-1',
                'admissionNo': '1001',
                'name': 'Fazullah',
                'className': 'UKG',
                'section': 'Zahra',
                'branchId': '1',
              },
            ],
            'employees': [],
          }),
          200,
          headers: {'content-type': 'application/json'},
        );
      }
      if (path.endsWith('/certificate-templates') && request.method == 'POST') {
        final body = jsonDecode(request.body) as Map<String, dynamic>;
        templates.insert(0, {
          ...body,
          'id': 'CERT-TPL-NEW',
        });
        return http.Response(
          jsonEncode({'template': templates.first}),
          201,
          headers: {'content-type': 'application/json'},
        );
      }
      if (path.endsWith('/issued-certificates/batch') && request.method == 'POST') {
        final cert = {
          'id': 'ICERT-1',
          'certificateNo': 'JH-CERT-1001',
          'templateId': 'CERT-TPL-BONAFIDE',
          'certificateType': 'Bonafide Certificate',
          'holderName': 'Fazullah',
          'admissionNo': '1001',
          'issueDate': '2026-12-26',
          'status': 'Issued',
          'renderedBody': 'Certifies Fazullah (1001) in UKG.',
        };
        issued.insert(0, cert);
        return http.Response(
          jsonEncode({'issuedCertificates': [cert], 'count': 1}),
          201,
          headers: {'content-type': 'application/json'},
        );
      }
      return http.Response(jsonEncode({}), 200, headers: {'content-type': 'application/json'});
    });

    final state = AppState(apiClient: ApiClient(httpClient: mockHttp));
    await state.loginWithCredentials(
      email: 'owner@jhschool.local',
      password: 'password123',
      rememberMe: false,
    );

    await tester.pumpWidget(wrapScreen(AdminCertificatesScreen(state: state)));
    await tester.pump();
    await tester.pump(const Duration(milliseconds: 500));

    expect(find.text('Certificate Templates'), findsOneWidget);
    expect(find.text('Classic Bonafide Certificate'), findsOneWidget);

    await tester.tap(find.text('New Template'));
    await tester.pump();
    await tester.pump(const Duration(milliseconds: 300));

    await tester.enterText(
      find.widgetWithText(TextField, 'Template Name *'),
      'Sports Merit Certificate',
    );
    await tester.tap(find.text('Create'));
    await tester.pump();
    await tester.pump(const Duration(milliseconds: 500));

    expect(find.text('Sports Merit Certificate'), findsOneWidget);

    await tester.tap(find.text('Issue').first);
    await tester.pump();
    await tester.pump(const Duration(milliseconds: 300));

    await tester.tap(find.text('Fazullah'));
    await tester.pump();

    await tester.tap(find.text('Issue Selected Certificates (1)'));
    await tester.pump();
    await tester.pump(const Duration(milliseconds: 500));

    expect(find.text('JH-CERT-1001 • Bonafide Certificate'), findsOneWidget);
    expect(find.text('Fazullah (1001)'), findsOneWidget);
  });
}
