import 'dart:convert';
import 'package:flutter/material.dart';
import 'package:flutter_screenutil/flutter_screenutil.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:http/http.dart' as http;
import 'package:http/testing.dart';
import 'package:shared_preferences/shared_preferences.dart';
import 'package:jhschool/modules/student/screens/attendance_screen.dart';
import 'package:jhschool/modules/student/screens/daily_activity_screen.dart';
import 'package:jhschool/modules/student/screens/exam_results_screen.dart';
import 'package:jhschool/modules/student/screens/homework_screen.dart';
import 'package:jhschool/modules/student/screens/student_dashboard_screen.dart';
import 'package:jhschool/modules/student/screens/student_exams_screen.dart';
import 'package:jhschool/modules/student/screens/student_fees_screen.dart';
import 'package:jhschool/modules/student/screens/student_notices_screen.dart';
import 'package:jhschool/modules/student/screens/student_profile_screen.dart';
import 'package:jhschool/modules/student/screens/student_subjects_screen.dart';
import 'package:jhschool/modules/student/screens/student_teachers_screen.dart';
import 'package:jhschool/modules/student/screens/timetable_screen.dart';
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

  testWidgets('Student portal screens load and submit via live StudentService APIs',
      (WidgetTester tester) async {
    tester.view.physicalSize = const Size(1080, 2400);
    tester.view.devicePixelRatio = 2.0;
    addTearDown(() {
      tester.view.resetPhysicalSize();
      tester.view.resetDevicePixelRatio();
    });

    Map<String, dynamic>? submittedHomeworkBody;
    String? submittedHomeworkId;

    final mockHttp = MockClient((request) async {
      final path = request.url.path;
      if (path.endsWith('/auth/login')) {
        return http.Response(
          jsonEncode({
            'token': 'student_tok',
            'user': {
              'id': 9,
              'email': 'student@jhschool.local',
              'role': 'student',
              'displayName': 'Ayaan Ahmed (Student)',
              'branchId': '1',
              'studentId': 'JH-2026-001',
            },
          }),
          200,
          headers: {'content-type': 'application/json'},
        );
      }
      if (path.endsWith('/students/JH-2026-001')) {
        return http.Response(
          jsonEncode({
            'student': {
              'id': 'JH-2026-001',
              'name': 'Ayaan Ahmed',
              'gender': 'Male',
              'class': 'Standard III',
              'section': 'A',
              'rollNo': '101',
              'admissionNo': 'JH-2026-001',
              'branchId': '1',
              'branchName': 'Main Campus',
              'fatherName': 'Imran Ahmed',
              'motherName': 'Sana Ahmed',
              'fatherMobile': '+91 98765 11111',
              'email': 'student@jhschool.local',
            },
          }),
          200,
          headers: {'content-type': 'application/json'},
        );
      }
      if (path.endsWith('/attendance/my-summary')) {
        return http.Response(
          jsonEncode({
            'totalWorkingDays': 20,
            'daysPresent': 18,
            'daysAbsent': 1,
            'leaveDays': 1,
            'percentage': 90.0,
            'records': [
              {
                'date': '2026-11-10',
                'status': 'Present',
              },
            ],
          }),
          200,
          headers: {'content-type': 'application/json'},
        );
      }
      if (path.endsWith('/student-accounting/my-fees')) {
        return http.Response(
          jsonEncode({
            'summary': {
              'totalFees': 30000,
              'paidAmount': 20000,
              'pendingAmount': 10000,
            },
            'allocations': [
              {
                'id': 'AL-1',
                'feesGroupId': 'FG-1',
                'totalAmount': 30000,
                'dueDate': '2026-12-15',
              },
            ],
            'offlinePayments': [
              {
                'id': 'PAY-1',
                'amount': 20000,
                'paidDate': '2026-07-10',
                'method': 'UPI',
              },
            ],
            'invoices': [
              {
                'id': 'INV-1',
                'invoiceNo': 'INV-2026-001',
                'totalAmount': 30000,
                'paidAmount': 20000,
                'status': 'Partial',
              },
            ],
            'feesGroups': [
              {'id': 'FG-1', 'name': 'Annual Tuition Fee'},
            ],
            'feesTypes': [],
          }),
          200,
          headers: {'content-type': 'application/json'},
        );
      }
      if (path.endsWith('/homework/bootstrap')) {
        return http.Response(
          jsonEncode({
            'assignments': [
              {
                'id': 'HW-LIVE-1',
                'title': 'Fractions Workbook Page 12',
                'subject': 'Mathematics',
                'className': 'Standard III',
                'section': 'A',
                'teacherName': 'Mr. Abdul Hameed',
                'submissionDeadline': '2026-11-20',
                'description': 'Solve questions 1 to 8 in workbook.',
                'status': 'Published',
              },
            ],
            'submissions': [],
          }),
          200,
          headers: {'content-type': 'application/json'},
        );
      }
      if (path.contains('/homework/') && path.endsWith('/submit')) {
        submittedHomeworkId = path.split('/')[path.split('/').length - 2];
        submittedHomeworkBody =
            jsonDecode(request.body) as Map<String, dynamic>;
        return http.Response(
          jsonEncode({
            'submission': {
              'id': 'SUB-99',
              'homeworkId': submittedHomeworkId,
              'studentId': 'JH-2026-001',
              'status': 'Submitted',
            },
          }),
          201,
          headers: {'content-type': 'application/json'},
        );
      }
      if (path.endsWith('/exam/bootstrap')) {
        return http.Response(
          jsonEncode({
            'examTerms': [
              {
                'id': 'ET-LIVE-1',
                'name': 'Live Mid-Term Exam',
                'academicYear': '2026-2027',
                'startDate': '2026-11-18',
                'endDate': '2026-11-25',
                'description': 'Core Subjects',
                'status': 'Active',
              },
            ],
            'schedules': [
              {
                'id': 'SCH-LIVE-1',
                'examTermId': 'ET-LIVE-1',
                'subject': 'Mathematics',
                'examDate': '2026-11-18',
                'startTime': '09:30',
                'endTime': '11:30',
                'hallId': 'Main Hall A',
                'instructions': 'Bring geometry box.',
                'maxMarks': 100,
              },
            ],
            'marksEntries': [
              {
                'id': 'MK-L1',
                'examId': 'EX-1',
                'subject': 'Mathematics',
                'studentId': 'JH-2026-001',
                'obtainedMarks': 94,
              },
              {
                'id': 'MK-L2',
                'examId': 'EX-1',
                'subject': 'English',
                'studentId': 'JH-2026-001',
                'obtainedMarks': 86,
              },
            ],
            'gradeRanges': [
              {'gradeName': 'A1', 'min': 90, 'max': 100},
              {'gradeName': 'A2', 'min': 80, 'max': 89},
            ],
          }),
          200,
          headers: {'content-type': 'application/json'},
        );
      }
      if (path.endsWith('/notifications')) {
        return http.Response(
          jsonEncode({
            'notifications': [
              {
                'id': 'NTF-LIVE-1',
                'title': 'Live Science Fair Notice',
                'message': 'Science models display at 10 AM.',
                'category': 'general',
                'isRead': false,
              },
            ],
          }),
          200,
          headers: {'content-type': 'application/json'},
        );
      }
      if (path.endsWith('/events/bootstrap')) {
        return http.Response(
          jsonEncode({
            'events': [
              {
                'id': 'EVT-LIVE-1',
                'name': 'Live Science Fair Notice',
                'eventType': 'Event',
                'description': 'Science models display at 10 AM.',
                'date': '2026-11-28',
                'branchName': 'Main Campus',
              },
            ],
          }),
          200,
          headers: {'content-type': 'application/json'},
        );
      }
      if (path.endsWith('/academic/bootstrap')) {
        return http.Response(
          jsonEncode({
            'classes': [
              {'id': 'cls-std3', 'name': 'Standard III'},
            ],
            'subjects': [
              {
                'id': 'sub-live-1',
                'name': 'Quantum Maths',
                'code': 'QM-101',
                'type': 'Theory',
                'description': 'Advanced arithmetic.',
              },
            ],
            'teachers': [
              {
                'id': 't-live-1',
                'name': 'Mrs. Live Teacher',
                'employeeId': 'EMP-901',
                'designation': 'Senior Maths Mentor',
              },
            ],
            'teacherAllocations': [
              {
                'id': 'alloc-ct',
                'classId': 'cls-std3',
                'teacherId': 't-live-1',
                'type': 'Class Teacher',
              },
              {
                'id': 'alloc-sub',
                'classId': 'cls-std3',
                'subjectId': 'sub-live-1',
                'teacherId': 't-live-1',
                'type': 'Subject Teacher',
              },
            ],
            'timetableEntries': [
              {
                'id': 'tt-live-1',
                'classId': 'cls-std3',
                'day': 'Monday',
                'startTime': '09:00',
                'endTime': '09:45',
                'subjectId': 'sub-live-1',
                'teacherId': 't-live-1',
              },
            ],
          }),
          200,
          headers: {'content-type': 'application/json'},
        );
      }
      return http.Response(jsonEncode({'ok': true}), 200);
    });

    final state = AppState(
      apiClient: ApiClient(baseUrl: 'http://test.local/api', httpClient: mockHttp),
    );
    await state.loginWithCredentials(
      email: 'student@jhschool.local',
      password: 'Password123!',
    );
    expect(state.hasApiSession, true);
    expect(state.authUser?.studentId, 'JH-2026-001');
    await state.refreshNotifications();
    expect(
      state.notifications.any((n) => n.title == 'Live Science Fair Notice'),
      isTrue,
    );

    // 1. Dashboard loads live student name & stats
    await tester.pumpWidget(wrapScreen(StudentDashboardScreen(state: state)));
    await tester.pump();
    await tester.pump(const Duration(milliseconds: 500));
    expect(find.text('AYAAN AHMED'), findsWidgets);

    // 2. Profile loads live details
    await tester.pumpWidget(wrapScreen(StudentProfileScreen(state: state)));
    await tester.pump();
    await tester.pump(const Duration(milliseconds: 500));
    expect(find.text('Ayaan Ahmed'), findsWidgets);
    expect(find.text('Standard III - A'), findsOneWidget);
    expect(find.text('ID : JH-2026-001'), findsOneWidget);

    // 3. Attendance loads live summary
    await tester.pumpWidget(wrapScreen(AttendanceScreen(state: state)));
    await tester.pump();
    await tester.pump(const Duration(milliseconds: 500));
    expect(find.textContaining('90%'), findsWidgets);

    // 4. Fees loads live fee amounts
    await tester.pumpWidget(wrapScreen(StudentFeesScreen(state: state)));
    await tester.pump();
    await tester.pump(const Duration(milliseconds: 500));
    expect(find.textContaining('20,000'), findsWidgets);

    // 5. Homework loads live subject, opens detail, and submits
    await tester.pumpWidget(wrapScreen(HomeworkScreen(state: state)));
    await tester.pump();
    await tester.pump(const Duration(milliseconds: 500));
    expect(find.text('Mathematics'), findsOneWidget);
    await tester.tap(find.text('Mathematics'));
    await tester.pump();
    await tester.pump(const Duration(milliseconds: 500));
    expect(find.text('Fractions Workbook Page 12'), findsOneWidget);
    await tester.tap(find.text('Submit Homework'));
    await tester.pump();
    await tester.pump(const Duration(milliseconds: 500));
    expect(submittedHomeworkId, 'HW-LIVE-1');
    expect(submittedHomeworkBody?['studentName'], 'Ayaan Ahmed (Student)');

    // 6. Exams loads live exam term and schedules
    await tester.pumpWidget(wrapScreen(StudentExamsScreen(state: state)));
    await tester.pump();
    await tester.pump(const Duration(milliseconds: 500));
    expect(find.text('Live Mid-Term Exam'), findsOneWidget);

    // 7. Notices loads live event notice
    await tester.pumpWidget(wrapScreen(StudentNoticesScreen(state: state)));
    await tester.pump();
    await tester.pump(const Duration(milliseconds: 500));
    expect(find.text('Live Science Fair Notice'), findsOneWidget);

    // 8. Exam results loads live marks
    await tester.pumpWidget(wrapScreen(ExamResultsScreen(state: state)));
    await tester.pump();
    await tester.pump(const Duration(milliseconds: 500));
    expect(find.textContaining('90%'), findsWidgets);

    // 9. Timetable loads live class timetable & class teacher
    await tester.pumpWidget(wrapScreen(TimetableScreen(state: state)));
    await tester.pump();
    await tester.pump(const Duration(milliseconds: 500));
    expect(find.text('Mrs. Live Teacher'), findsOneWidget);

    // 10. Subjects loads live subjects
    await tester.pumpWidget(wrapScreen(StudentSubjectsScreen(state: state)));
    await tester.pump();
    await tester.pump(const Duration(milliseconds: 500));
    expect(find.text('Quantum Maths'), findsOneWidget);

    // 11. Teachers directory loads live faculty
    await tester.pumpWidget(wrapScreen(StudentTeachersScreen(state: state)));
    await tester.pump();
    await tester.pump(const Duration(milliseconds: 500));
    expect(find.text('Mrs. Live Teacher'), findsOneWidget);

    // 12. Daily activity reflects live attendance & homework count
    await tester.pumpWidget(wrapScreen(DailyActivityScreen(state: state)));
    await tester.pump();
    await tester.pump(const Duration(milliseconds: 500));
    expect(find.text('Present (90%)'), findsOneWidget);
  });
}
