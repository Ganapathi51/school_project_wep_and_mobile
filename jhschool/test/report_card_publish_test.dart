import 'dart:convert';
import 'package:flutter/material.dart';
import 'package:flutter_screenutil/flutter_screenutil.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:http/http.dart' as http;
import 'package:http/testing.dart';
import 'package:shared_preferences/shared_preferences.dart';
import 'package:jhschool/modules/admin/screens/admin_results_screen.dart';
import 'package:jhschool/modules/student/screens/exam_results_screen.dart';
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

  Future<AppState> createSessionState(MockClient mockHttp, String email) async {
    final state = AppState(apiClient: ApiClient(httpClient: mockHttp));
    await state.loginWithCredentials(
      email: email,
      password: 'password123',
      rememberMe: false,
    );
    return state;
  }

  testWidgets('Student ExamResultsScreen hides report cards until Admin publishes them', (tester) async {
    tester.view.physicalSize = const Size(1080, 2400);
    tester.view.devicePixelRatio = 2.0;
    addTearDown(() {
      tester.view.resetPhysicalSize();
      tester.view.resetDevicePixelRatio();
    });

    bool published = false;
    final List<Map<String, dynamic>> publishCalls = [];

    final mockHttp = MockClient((request) async {
      final path = request.url.path;
      if (path.endsWith('/auth/login')) {
        final body = jsonDecode(request.body) as Map<String, dynamic>;
        final isAdmin = body['email'] == 'admin@jhschool.local';
        return http.Response(
          jsonEncode({
            'token': isAdmin ? 'adm-tok' : 'stu-tok',
            'user': isAdmin
                ? {
                    'id': 1,
                    'email': 'admin@jhschool.local',
                    'role': 'super_admin',
                    'displayName': 'Admin',
                    'branchId': 'all',
                  }
                : {
                    'id': 5,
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

      if (path.endsWith('/exam/report-cards/publish') && request.method == 'PUT') {
        final body = jsonDecode(request.body) as Map<String, dynamic>;
        publishCalls.add(body);
        if (body.containsKey('enabled')) {
          published = body['enabled'] == true;
        } else if (body.containsKey('examPublished')) {
          published = body['examPublished'] == true;
        }
        return http.Response(
          jsonEncode({
            'reportCardPublished': published,
            'reportCardConfig': {
              'enabled': published,
              'mode': 'all',
              'publishedExamIds': published ? ['ex-1'] : [],
            },
            'message': published ? 'Published to parents' : 'Hidden from parents',
          }),
          200,
          headers: {'content-type': 'application/json'},
        );
      }

      if (path.endsWith('/exam/bootstrap')) {
        final isStudent = request.headers['authorization'] == 'Bearer stu-tok';
        return http.Response(
          jsonEncode({
            'reportCardPublished': published,
            'reportCardConfig': {
              'enabled': published,
              'mode': 'all',
              'publishedExamIds': published ? ['ex-1'] : [],
            },
            'examTerms': [
              {'id': 'term-1', 'name': 'Term 1', 'academicYear': '2026-2027'},
            ],
            'examSetups': [
              {
                'id': 'ex-1',
                'examName': 'Term 1',
                'className': 'Class 10',
                'academicYear': '2026-2027',
                'reportCardPublished': published,
              },
            ],
            'students': [
              {'id': 'stu-1', 'name': 'Fazullah'},
            ],
            'schedules': [],
            'gradeRanges': [],
            'marksEntries': (isStudent && !published)
                ? []
                : [
                    {
                      'id': 'm-1',
                      'examId': 'ex-1',
                      'examName': 'Term 1',
                      'examDate': '2026-10-15',
                      'academicYear': '2026-2027',
                      'subject': 'Science',
                      'studentId': 'stu-1',
                      'obtainedMarks': 92,
                      'maxMarks': 100,
                      'percentage': 92.0,
                    },
                  ],
            'examSummaries': (isStudent && !published)
                ? []
                : [
                    {
                      'studentId': 'stu-1',
                      'examId': 'ex-1',
                      'examName': 'Term 1',
                      'academicYear': '2026-2027',
                      'totalObtained': 92,
                      'totalMax': 100,
                      'percentage': 92.0,
                    },
                  ],
          }),
          200,
          headers: {'content-type': 'application/json'},
        );
      }

      return http.Response(jsonEncode({}), 200, headers: {'content-type': 'application/json'});
    });

    // 1. Before Admin publishes, Student sees locked notice and NO mock/real marks
    final studentState = await createSessionState(mockHttp, 'student@jhschool.local');
    await tester.pumpWidget(wrapScreen(ExamResultsScreen(state: studentState)));
    await tester.pump();
    await tester.pump(const Duration(milliseconds: 500));

    expect(find.text('Report Cards Not Published Yet'), findsOneWidget);
    expect(find.text('Arun K'), findsNothing);

    // 2. Admin toggles Parent Report Card Switch ON via AdminResultsScreen
    final adminState = await createSessionState(mockHttp, 'admin@jhschool.local');
    await tester.pumpWidget(wrapScreen(AdminResultsScreen(state: adminState)));
    await tester.pump();
    await tester.pump(const Duration(milliseconds: 500));

    expect(find.text('Report Cards Hidden from Parents'), findsOneWidget);
    await tester.tap(find.byType(Switch));
    await tester.pump();
    await tester.pump(const Duration(milliseconds: 500));

    expect(publishCalls, isNotEmpty);
    expect(published, isTrue);
    expect(find.text('Parent Report Cards Enabled'), findsOneWidget);

    // 3. After Admin publishes, Student opens ExamResultsScreen and sees live percentage marks
    await tester.pumpWidget(wrapScreen(ExamResultsScreen(state: studentState)));
    await tester.pump();
    await tester.pump(const Duration(milliseconds: 500));

    expect(find.text('Report Cards Not Published Yet'), findsNothing);
    expect(find.text('Term 1'), findsOneWidget);
    expect(find.text('92%'), findsOneWidget);
  });
}
