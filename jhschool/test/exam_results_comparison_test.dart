import 'dart:convert';
import 'package:flutter/material.dart';
import 'package:flutter_screenutil/flutter_screenutil.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:http/http.dart' as http;
import 'package:http/testing.dart';
import 'package:shared_preferences/shared_preferences.dart';
import 'package:jhschool/modules/admin/screens/admin_results_screen.dart';
import 'package:jhschool/modules/student/screens/exam_results_screen.dart';
import 'package:jhschool/modules/teacher/screens/results_list_screen.dart';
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

  testWidgets('Student ExamResultsScreen displays percentages and previous exam comparison', (tester) async {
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
            'token': 'stu-tok',
            'user': {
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
      if (path.endsWith('/exam/bootstrap')) {
        return http.Response(
          jsonEncode({
            'examTerms': [
              {'id': 'term-1', 'name': 'Unit Test 1', 'academicYear': '2026-2027'},
              {'id': 'term-2', 'name': 'Term 1', 'academicYear': '2026-2027'},
            ],
            'examSetups': [
              {'id': 'ex-1', 'examName': 'Unit Test 1', 'academicYear': '2026-2027'},
              {'id': 'ex-2', 'examName': 'Term 1', 'academicYear': '2026-2027'},
            ],
            'schedules': [],
            'gradeRanges': [],
            'marksEntries': [
              {
                'id': 'm-1',
                'examId': 'ex-1',
                'examName': 'Unit Test 1',
                'examDate': '2026-08-10',
                'academicYear': '2026-2027',
                'subject': 'Maths',
                'studentId': 'stu-1',
                'obtainedMarks': 80,
                'maxMarks': 100,
                'percentage': 80.0,
                'previousExamName': '',
                'previousPercentage': null,
                'percentageDelta': null,
              },
              {
                'id': 'm-2',
                'examId': 'ex-2',
                'examName': 'Term 1',
                'examDate': '2026-10-15',
                'academicYear': '2026-2027',
                'subject': 'Maths',
                'studentId': 'stu-1',
                'obtainedMarks': 45,
                'maxMarks': 50,
                'percentage': 90.0,
                'previousExamName': 'Unit Test 1',
                'previousPercentage': 80.0,
                'percentageDelta': 10.0,
              },
            ],
            'examSummaries': [
              {
                'studentId': 'stu-1',
                'examId': 'ex-1',
                'examName': 'Unit Test 1',
                'academicYear': '2026-2027',
                'totalObtained': 80,
                'totalMax': 100,
                'percentage': 80.0,
                'previousExamName': '',
                'previousPercentage': null,
                'percentageDelta': null,
              },
              {
                'studentId': 'stu-1',
                'examId': 'ex-2',
                'examName': 'Term 1',
                'academicYear': '2026-2027',
                'totalObtained': 45,
                'totalMax': 50,
                'percentage': 90.0,
                'previousExamName': 'Unit Test 1',
                'previousPercentage': 80.0,
                'percentageDelta': 10.0,
              },
            ],
          }),
          200,
          headers: {'content-type': 'application/json'},
        );
      }
      return http.Response(jsonEncode({}), 200, headers: {'content-type': 'application/json'});
    });

    final state = await createSessionState(mockHttp, 'student@jhschool.local');
    await tester.pumpWidget(wrapScreen(ExamResultsScreen(state: state)));
    await tester.pump();
    await tester.pump(const Duration(milliseconds: 500));

    expect(find.text('Term 1'), findsOneWidget);
    expect(find.text('90%'), findsOneWidget);
    expect(find.text('Prev 80% (+10.0%)'), findsOneWidget);

    await tester.tap(find.text('Term Result'));
    await tester.pump();
    await tester.pump(const Duration(milliseconds: 400));

    expect(find.text('Previous Exam Comparison'), findsOneWidget);
    expect(find.text('Prev (Unit Test 1): 80.0%'), findsOneWidget);
    expect(find.text('+10.0%'), findsWidgets);
    expect(find.text('Score / %'), findsOneWidget);
    expect(find.text('Prev Exam'), findsOneWidget);
    expect(find.text('45/50'), findsOneWidget);
  });

  testWidgets('Teacher ResultsListScreen and AdminResultsScreen show % and previous exam comparison', (tester) async {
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
            'token': 'adm-tok',
            'user': {
              'id': 1,
              'email': 'admin@jhschool.local',
              'role': 'admin',
              'displayName': 'Admin',
              'branchId': '1',
            },
          }),
          200,
          headers: {'content-type': 'application/json'},
        );
      }
      if (path.endsWith('/exam/bootstrap')) {
        return http.Response(
          jsonEncode({
            'students': [
              {'id': 'stu-1', 'name': 'Fazullah', 'rollNo': '12', 'admissionNo': '1001'},
            ],
            'examSetups': [
              {'id': 'ex-1', 'examName': 'Unit Test 1', 'className': 'Class 10', 'status': 'Published'},
              {'id': 'ex-2', 'examName': 'Term 1', 'className': 'Class 10', 'status': 'Published'},
            ],
            'marksEntries': [
              {
                'id': 'm-1',
                'examId': 'ex-1',
                'subject': 'Maths',
                'studentId': 'stu-1',
                'obtainedMarks': 78,
                'maxMarks': 100,
                'percentage': 78.0,
              },
              {
                'id': 'm-2',
                'examId': 'ex-2',
                'subject': 'Maths',
                'studentId': 'stu-1',
                'obtainedMarks': 45,
                'maxMarks': 50,
                'percentage': 90.0,
                'previousExamName': 'Unit Test 1',
                'previousPercentage': 78.0,
                'percentageDelta': 12.0,
              },
            ],
            'examSummaries': [
              {
                'studentId': 'stu-1',
                'examId': 'ex-2',
                'examName': 'Term 1',
                'percentage': 90.0,
                'previousExamName': 'Unit Test 1',
                'previousPercentage': 78.0,
                'percentageDelta': 12.0,
              },
            ],
          }),
          200,
          headers: {'content-type': 'application/json'},
        );
      }
      return http.Response(jsonEncode({}), 200, headers: {'content-type': 'application/json'});
    });

    final state = await createSessionState(mockHttp, 'admin@jhschool.local');
    await tester.pumpWidget(wrapScreen(Scaffold(body: ResultsListScreen(state: state))));
    await tester.pump();
    await tester.pump(const Duration(milliseconds: 400));

    expect(find.text('FAZULLAH'), findsOneWidget);
    expect(find.text('Score: 90.0%  •  Rank #1'), findsOneWidget);
    expect(find.text('Prev (Unit Test 1): 78.0% (+12.0%)'), findsOneWidget);

    await tester.pumpWidget(wrapScreen(AdminResultsScreen(state: state)));
    await tester.pump();
    await tester.pump(const Duration(milliseconds: 400));

    expect(find.text('Avg Score %'), findsOneWidget);
    expect(find.text('Vs Prev Exam'), findsOneWidget);
    expect(find.text('+12.0% vs Prev'), findsOneWidget);
    expect(find.text('Prev (Unit Test 1): 78.0%'), findsOneWidget);
  });
}
