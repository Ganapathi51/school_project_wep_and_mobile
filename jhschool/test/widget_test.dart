import 'package:flutter/material.dart';
import 'package:flutter_screenutil/flutter_screenutil.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:shared_preferences/shared_preferences.dart';
import 'package:jhschool/models/models.dart';
import 'package:jhschool/state/app_state.dart';
import 'package:jhschool/main.dart';
import 'package:jhschool/screens/public/institution_select_screen.dart';
import 'package:jhschool/screens/public/login_screen.dart';
import 'package:jhschool/modules/student/screens/student_dashboard_screen.dart';
import 'package:jhschool/modules/student/screens/student_profile_screen.dart';
import 'package:jhschool/modules/student/screens/daily_activity_screen.dart';
import 'package:jhschool/modules/student/screens/exam_results_screen.dart';
import 'package:jhschool/modules/student/screens/homework_screen.dart';
import 'package:jhschool/modules/student/screens/timetable_screen.dart';
import 'package:jhschool/modules/student/screens/attendance_screen.dart';
import 'package:jhschool/modules/student/screens/student_exams_screen.dart';
import 'package:jhschool/modules/student/screens/student_fees_screen.dart';
import 'package:jhschool/modules/student/screens/student_subjects_screen.dart';
import 'package:jhschool/modules/student/screens/student_notices_screen.dart';
import 'package:jhschool/modules/student/screens/student_gallery_screen.dart';
import 'package:jhschool/modules/student/screens/student_teachers_screen.dart';
import 'package:jhschool/modules/admin/screens/admin_dashboard_screen.dart';
import 'package:jhschool/modules/admin/screens/admin_students_screen.dart';
import 'package:jhschool/modules/admin/screens/admin_teachers_screen.dart';
import 'package:jhschool/modules/admin/screens/admin_academic_screen.dart';
import 'package:jhschool/modules/admin/screens/admin_reports_screen.dart';
import 'package:jhschool/modules/admin/screens/admin_attendance_screen.dart';
import 'package:jhschool/modules/admin/screens/admin_fees_finance_screen.dart';
import 'package:jhschool/modules/teacher/screens/teacher_overview_screen.dart';
import 'package:jhschool/modules/teacher/screens/daily_activity_management_screen.dart';
import 'package:jhschool/modules/teacher/screens/homework_management_screen.dart';
import 'package:jhschool/modules/teacher/screens/teacher_timetable_screen.dart';
import 'package:jhschool/modules/teacher/screens/teacher_attendance_screen.dart';
import 'package:jhschool/modules/teacher/screens/teacher_messages_screen.dart';
import 'package:jhschool/modules/teacher/screens/teacher_transport_screen.dart';
import 'package:jhschool/widgets/app_drawer.dart';
import 'package:jhschool/widgets/bottom_nav.dart';
import 'package:jhschool/data/mock_data.dart';

void main() {
  setUp(() {
    SharedPreferences.setMockInitialValues({});
  });

  testWidgets('InstitutionSelectScreen displays institutions properly', (
    WidgetTester tester,
  ) async {
    final state = AppState();
    await tester.pumpWidget(
      ScreenUtilInit(
        designSize: const Size(390, 844),
        builder: (context, child) =>
            MaterialApp(home: InstitutionSelectScreen(state: state)),
      ),
    );
    await tester.pump(const Duration(seconds: 1));

    expect(find.text('Select Institution'), findsOneWidget);
    expect(find.text('JH SCHOOL'), findsOneWidget);
  });

  testWidgets('LoginScreen displays portal login form properly', (
    WidgetTester tester,
  ) async {
    final state = AppState();
    // Test on modern tall Android device (e.g., 412 x 915)
    tester.view.physicalSize = const Size(1080, 2400);
    tester.view.devicePixelRatio = 2.625;
    addTearDown(() => tester.view.resetPhysicalSize());

    await tester.pumpWidget(
      ScreenUtilInit(
        designSize: const Size(390, 844),
        builder: (context, child) =>
            MaterialApp(home: LoginScreen(state: state)),
      ),
    );
    await tester.pump(const Duration(seconds: 1));

    expect(find.text('Portal Login'), findsOneWidget);
    expect(find.text('Student • Teacher • Admin Login'), findsOneWidget);
    expect(find.text('Login'), findsOneWidget);
    expect(find.text('Username or Email'), findsWidgets);
    expect(find.text('Password'), findsWidgets);
  });

  testWidgets('StudentDashboardScreen displays student home properly', (
    WidgetTester tester,
  ) async {
    final state = AppState();
    state.navigate('dashboard');
    await tester.pumpWidget(
      ScreenUtilInit(
        designSize: const Size(390, 844),
        builder: (context, child) =>
            MaterialApp(home: StudentDashboardScreen(state: state)),
      ),
    );
    await tester.pump(const Duration(seconds: 1));

    expect(find.text('THALHA'), findsNWidgets(2)); // Greeting and profile card
    expect(find.text("Today's Hadith"), findsOneWidget);
    expect(find.text('Upcoming Exam'), findsOneWidget);

    // Verify tapping the school logo or title does NOT navigate away from dashboard
    await tester.tap(find.text('JH NURSERY & PRIMARY SCHOOL'));
    await tester.pump(const Duration(milliseconds: 300));
    expect(state.currentScreen, 'dashboard');
  });

  testWidgets('StudentProfileScreen displays profile UI properly', (
    WidgetTester tester,
  ) async {
    tester.view.physicalSize = const Size(1080, 2400);
    tester.view.devicePixelRatio = 2.0;
    addTearDown(() {
      tester.view.resetPhysicalSize();
      tester.view.resetDevicePixelRatio();
    });

    final state = AppState();
    await tester.pumpWidget(
      ScreenUtilInit(
        designSize: const Size(390, 844),
        builder: (context, child) =>
            MaterialApp(home: StudentProfileScreen(state: state)),
      ),
    );
    await tester.pump(const Duration(seconds: 1));

    expect(find.text('JH SCHOOL'), findsOneWidget);
    expect(find.text('JH School'), findsOneWidget);
    expect(find.text('Fazullah'), findsOneWidget);
    expect(find.text('UKG - ZAHRA'), findsOneWidget);
    expect(find.text('ID : 123456'), findsOneWidget);
    expect(find.text('Subjects'), findsOneWidget);
    expect(find.text('Overall Progress'), findsOneWidget);
    expect(find.text('78%'), findsOneWidget);
    expect(find.text('Average'), findsOneWidget);
    expect(find.text('Arabic'), findsOneWidget);
    expect(find.text('82%'), findsOneWidget);
    expect(find.text('Islamic Studies'), findsOneWidget);
    expect(find.text('90%'), findsOneWidget);
    expect(find.text('Mark Upload'), findsOneWidget);
    expect(find.text('Upload your academic documents'), findsOneWidget);
    expect(find.text('Upload Mark Sheet'), findsOneWidget);
    expect(find.text('Upload Certificate'), findsOneWidget);
    expect(find.text('Upload'), findsWidgets);

    // Tap Upload Mark Sheet
    await tester.tap(find.text('Upload').first);
    await tester.pumpAndSettle();
    expect(find.text('Upload Mark Sheet'), findsWidgets);
    expect(find.text('Choose PDF Document'), findsOneWidget);
  });

  testWidgets('DailyActivityScreen displays activity UI properly', (
    WidgetTester tester,
  ) async {
    final state = AppState();
    await tester.pumpWidget(
      ScreenUtilInit(
        designSize: const Size(390, 844),
        builder: (context, child) =>
            MaterialApp(home: DailyActivityScreen(state: state)),
      ),
    );
    await tester.pump(const Duration(seconds: 1));

    expect(find.text('JH SCHOOL'), findsOneWidget);
    expect(find.text('Daily Activity'), findsOneWidget);
    expect(find.text('Attendance'), findsAtLeastNWidgets(1));
    expect(find.text('Class Work'), findsOneWidget);
    expect(find.text('Assignments'), findsOneWidget);
    expect(find.text('Tests'), findsOneWidget);
    expect(find.text('Remarks'), findsOneWidget);
    expect(find.text('Reminder'), findsOneWidget);
    expect(find.text('Parents Meeting'), findsOneWidget);
    expect(find.text('Science Test'), findsOneWidget);
  });

  testWidgets('ExamResultsScreen displays exam results properly', (
    WidgetTester tester,
  ) async {
    tester.view.physicalSize = const Size(1080, 2400);
    tester.view.devicePixelRatio = 2.0;
    addTearDown(() {
      tester.view.resetPhysicalSize();
      tester.view.resetDevicePixelRatio();
    });

    final state = AppState();
    await tester.pumpWidget(
      ScreenUtilInit(
        designSize: const Size(390, 844),
        builder: (context, child) =>
            MaterialApp(home: ExamResultsScreen(state: state)),
      ),
    );
    await tester.pump(const Duration(seconds: 1));

    expect(find.text('JH SCHOOL'), findsOneWidget);
    expect(find.text('Results'), findsOneWidget);
    expect(find.text('Check your academic\nperformance'), findsOneWidget);
    expect(find.text('Annual Result'), findsOneWidget);
    expect(find.text('Term Result'), findsOneWidget);
    expect(find.text('Annual Examination'), findsWidgets);
    expect(find.text('Class 10  •  2024 – 2025'), findsOneWidget);
    expect(find.text('96%'), findsOneWidget);
    expect(find.text('92%'), findsOneWidget);
    expect(find.text('90%'), findsOneWidget);

    // Tap first exam card to navigate to Term Result view (Screen 2)
    await tester.tap(find.text('Annual Examination').first);
    await tester.pumpAndSettle();

    expect(find.text('Term Result'), findsWidgets);
    expect(find.text('Select Term'), findsOneWidget);
    expect(find.text('Term – II (2025 – 2026)'), findsOneWidget);
    expect(find.text('Arun K'), findsOneWidget);
    expect(find.text('Class 10   |   Roll No: 014'), findsOneWidget);
    expect(find.text('English'), findsOneWidget);
    expect(find.text('Maths'), findsOneWidget);
    expect(find.text('Science'), findsOneWidget);
    expect(find.text('Social Science'), findsOneWidget);
    expect(find.text('Art & Craft'), findsOneWidget);
    await tester.scrollUntilVisible(find.text('Total Marks'), 150, scrollable: find.byType(Scrollable).first);
    await tester.pumpAndSettle();
    expect(find.text('Total Marks'), findsOneWidget);
    expect(find.text('500'), findsOneWidget);
    expect(find.text('Marks Scored'), findsWidgets);
    expect(find.text('461'), findsOneWidget);
    expect(find.text('Percentage'), findsOneWidget);
    expect(find.text('92.2%'), findsOneWidget);
    expect(find.text('Grade  '), findsOneWidget);
    expect(find.text('Download Result'), findsOneWidget);
  });

  testWidgets(
    'HomeworkScreen displays subjects list first and navigates to subject detail',
    (WidgetTester tester) async {
      tester.view.physicalSize = const Size(1080, 2400);
      tester.view.devicePixelRatio = 2.0;
      addTearDown(() {
        tester.view.resetPhysicalSize();
        tester.view.resetDevicePixelRatio();
      });

      final state = AppState();
      await tester.pumpWidget(
        ScreenUtilInit(
          designSize: const Size(390, 844),
          builder: (context, child) =>
              MaterialApp(home: HomeworkScreen(state: state)),
        ),
      );
      await tester.pump(const Duration(seconds: 1));

      // Screen 1: Subject list overview is shown first (not directly inside Maths)
      expect(find.text('JH SCHOOL'), findsOneWidget);
      expect(find.text('HOMEWORK'), findsOneWidget);
      expect(find.text('Maths'), findsOneWidget);
      expect(find.text('Science'), findsOneWidget);
      expect(find.text('English'), findsOneWidget);
      expect(find.text('Social Science'), findsOneWidget);
      expect(find.text('Hindi'), findsOneWidget);

      // Tap on Maths to open detail view (Screen 2)
      await tester.tap(find.text('Maths'));
      await tester.pump();
      await tester.pump(const Duration(milliseconds: 400));

      expect(find.text('Class III - B'), findsOneWidget);
      expect(find.text('All'), findsOneWidget);
      expect(find.text('Pending'), findsWidgets);
      expect(find.text('Submitted'), findsWidgets);
      expect(find.text('Overdue'), findsOneWidget);
      expect(find.text('Exercise 4.1'), findsOneWidget);
      expect(find.text('Worksheet 2'), findsOneWidget);
      expect(find.text('worksheet.jpg'), findsOneWidget);
      expect(find.text('Submit Homework'), findsOneWidget);
      expect(find.text('View Submission'), findsOneWidget);

      // Tap back arrow to return to Screen 1 subject list
      await tester.tap(find.byIcon(Icons.arrow_back_rounded));
      await tester.pump();
      await tester.pump(const Duration(milliseconds: 400));

      expect(find.text('HOMEWORK'), findsOneWidget);
      expect(find.text('Science'), findsOneWidget);
    },
  );

  testWidgets(
    'TimetableScreen displays timetable grid and class teacher properly',
    (WidgetTester tester) async {
      final state = AppState();
      await tester.pumpWidget(
        ScreenUtilInit(
          designSize: const Size(390, 844),
          builder: (context, child) =>
              MaterialApp(home: TimetableScreen(state: state)),
        ),
      );
      await tester.pump(const Duration(seconds: 1));

      expect(find.text('JH SCHOOL'), findsOneWidget);
      expect(find.text('TIME TABLE'), findsOneWidget);
      expect(find.text('Class III - B'), findsOneWidget);
      expect(find.text('TIME'), findsOneWidget);
      expect(find.text('MON'), findsOneWidget);
      expect(find.text('TUE'), findsOneWidget);
      expect(find.text('WED'), findsOneWidget);
      expect(find.text('THU'), findsOneWidget);
      expect(find.text('FRI'), findsOneWidget);
      expect(find.text('SAT'), findsOneWidget);
      expect(find.text('CLASS TEACHER'), findsOneWidget);
      expect(find.text('Fazullah'), findsOneWidget);
      expect(find.text('UKG, ZAHRA'), findsOneWidget);
      expect(find.text('9876543210'), findsOneWidget);
      expect(find.text('mzaid@gmail.com'), findsOneWidget);
      expect(find.text('JH School'), findsOneWidget);
    },
  );

  testWidgets(
    'AttendanceScreen displays attendance calendar and subjects properly',
    (WidgetTester tester) async {
      tester.view.physicalSize = const Size(1080, 2400);
      tester.view.devicePixelRatio = 2.0;
      addTearDown(() {
        tester.view.resetPhysicalSize();
        tester.view.resetDevicePixelRatio();
      });

      final state = AppState();
      await tester.pumpWidget(
        ScreenUtilInit(
          designSize: const Size(390, 844),
          builder: (context, child) =>
              MaterialApp(home: AttendanceScreen(state: state)),
        ),
      );
      await tester.pump(const Duration(seconds: 1));

      expect(find.text('JH SCHOOL'), findsOneWidget);
      expect(find.text('ATTENDANCE'), findsOneWidget);
      expect(find.text('Student Attendance Record'), findsOneWidget);

      // 1. Current Date Attendance
      expect(find.text("Today's Attendance"), findsOneWidget);
      expect(find.text('Friday, 30 Oct 2026'), findsOneWidget);

      // 2. Semester-Wise Overall Attendance
      expect(find.text('Semester-Wise Overall Attendance'), findsOneWidget);
      expect(find.text('Overall Attendance Percentage'), findsOneWidget);
      expect(find.text('92.9%'), findsOneWidget);
      expect(find.text('112'), findsOneWidget); // Total Working Days
      expect(find.text('104'), findsOneWidget); // Days Present
      expect(find.text('3'), findsWidgets); // Days Absent
      expect(find.text('5'), findsWidgets); // Leave Days

      // 3. Calendar & Month Navigation
      expect(find.text('May 2026'), findsWidgets);
      expect(find.text('SUN'), findsOneWidget);
      expect(find.text('MON'), findsOneWidget);
      expect(find.text('Present'), findsWidgets);
      expect(find.text('Absent'), findsWidgets);
      expect(find.text('Leave'), findsWidgets);
      expect(find.text('Holiday'), findsWidgets);
      expect(find.text('Rain / Issue'), findsWidgets);

      // Scroll slightly so month navigation is centered in view
      await tester.drag(
        find.byType(SingleChildScrollView).first,
        const Offset(0, -300),
      );
      await tester.pumpAndSettle();

      // Test Previous Month Navigation (< button)
      await tester.ensureVisible(find.byTooltip('Previous Month'));
      await tester.pumpAndSettle();
      await tester.tap(find.byTooltip('Previous Month'));
      await tester.pumpAndSettle();
      expect(find.text('April 2026'), findsWidgets);

      // Test Next Month Navigation (> button)
      await tester.tap(find.byTooltip('Next Month'));
      await tester.pumpAndSettle();
      expect(find.text('May 2026'), findsWidgets);

      // Subject Wise Attendance Section
      expect(find.text('Subject Wise Attendance'), findsOneWidget);
      expect(find.text('Maths'), findsOneWidget);
      expect(find.text('Science'), findsOneWidget);
      expect(find.text('English'), findsOneWidget);
      expect(find.text('Social Science'), findsOneWidget);
      expect(find.text('Hindi'), findsOneWidget);
    },
  );

  test('AppState login persists session and loadSession restores it', () async {
    final state = AppState();
    await state.login(UserRole.student, 'thalha');

    expect(state.isAuthenticated, isTrue);
    expect(state.currentRole, UserRole.student);

    // Create a new instance and verify session restoration
    final newState = AppState();
    await newState.loadSession();

    expect(newState.isAuthenticated, isTrue);
    expect(newState.currentRole, UserRole.student);
    expect(newState.savedUsername, 'thalha');
  });

  test('AppState logout clears session and redirects to login', () async {
    final state = AppState();
    await state.login(UserRole.student, 'thalha');
    expect(state.isAuthenticated, isTrue);

    await state.logout();
    expect(state.isAuthenticated, isFalse);
    expect(state.currentScreen, 'login');

    // Verify persisted storage is also cleared
    final newState = AppState();
    await newState.loadSession();
    expect(newState.isAuthenticated, isFalse);
  });

  testWidgets(
    'JHSchoolApp back press on root dashboard opens Confirm Exit dialog',
    (WidgetTester tester) async {
      final state = AppState();
      await state.login(UserRole.student, 'thalha');

      await tester.pumpWidget(JHSchoolApp(appState: state));
      await tester.pump(const Duration(seconds: 1));

      // Simulate system back button via didPopRoute
      final dynamic widgetsAppState = tester.state(find.byType(WidgetsApp));
      await widgetsAppState.didPopRoute();
      await tester.pump();
      await tester.pump(const Duration(milliseconds: 300));

      expect(find.text('Exit Application?'), findsOneWidget);
      expect(
        find.text('Are you sure you want to close the JH School app?'),
        findsOneWidget,
      );
      expect(find.text('Cancel'), findsOneWidget);
      expect(find.text('Exit'), findsOneWidget);
    },
  );

  testWidgets('StudentExamsScreen renders exams list and detail schedule', (
    WidgetTester tester,
  ) async {
    final state = AppState();
    await tester.pumpWidget(
      ScreenUtilInit(
        designSize: const Size(390, 844),
        builder: (context, child) =>
            MaterialApp(home: StudentExamsScreen(state: state)),
      ),
    );
    await tester.pump(const Duration(seconds: 1));

    // Screen 1: Exams List Overview
    expect(find.text('JH SCHOOL'), findsOneWidget);
    expect(find.text('EXAMS'), findsOneWidget);
    expect(find.text('Class III - B'), findsWidgets);
    expect(find.text('Upcoming'), findsWidgets);
    expect(find.text('Ongoing'), findsOneWidget);
    expect(find.text('Completed'), findsOneWidget);
    expect(find.text('Monthly Test - May 2025'), findsOneWidget);
    expect(find.text('Unit Test 1'), findsOneWidget);
    expect(find.text('Half Yearly Exam'), findsOneWidget);
    expect(find.text('Term 1 Exam'), findsOneWidget);
    expect(find.text('Annual Exam'), findsOneWidget);

    // Tap on Monthly Test - May 2025 to open Screen 2 (Detail Schedule)
    await tester.tap(find.text('Monthly Test - May 2025'));
    await tester.pump();
    await tester.pump(const Duration(milliseconds: 300));

    // Screen 2 assertions
    expect(find.text('10 May 2025'), findsWidgets);
    expect(find.text('15 May 2025'), findsWidgets);
    expect(find.text('5'), findsOneWidget);
    expect(find.text('Subjects'), findsWidgets);
    expect(find.text('Maths'), findsOneWidget);
    expect(find.text('Science'), findsOneWidget);
    expect(find.text('English'), findsOneWidget);
    expect(find.text('Social Science'), findsOneWidget);
    expect(find.text('Hindi'), findsOneWidget);
    expect(find.text('Exam Instructions'), findsOneWidget);

    // Tap back button to return to Screen 1
    await tester.tap(find.byIcon(Icons.arrow_back_rounded));
    await tester.pump();
    await tester.pump(const Duration(milliseconds: 300));

    // Back on Screen 1
    expect(find.text('EXAMS'), findsOneWidget);
  });

  testWidgets(
    'StudentFeesScreen renders fees overview and fee detail breakdown',
    (WidgetTester tester) async {
      tester.view.physicalSize = const Size(1080, 2400);
      tester.view.devicePixelRatio = 2.0;
      addTearDown(() {
        tester.view.resetPhysicalSize();
        tester.view.resetDevicePixelRatio();
      });

      final state = AppState();
      await tester.pumpWidget(
        ScreenUtilInit(
          designSize: const Size(390, 844),
          builder: (context, child) =>
              MaterialApp(home: StudentFeesScreen(state: state)),
        ),
      );
      await tester.pump(const Duration(seconds: 1));

      // Screen 1: Fees List Overview
      expect(find.text('JH SCHOOL'), findsOneWidget);
      expect(find.text('FEES'), findsOneWidget);
      expect(find.text('Class III - B'), findsWidgets);
      expect(find.text('Total Fees'), findsOneWidget);
      expect(find.text('₹ 24,000'), findsOneWidget);
      expect(find.text('Paid'), findsWidgets);
      expect(find.text('₹ 16,000'), findsOneWidget);
      expect(find.text('Pending'), findsWidgets);
      expect(find.text('₹ 8,000'), findsWidgets);
      expect(find.text('All'), findsOneWidget);
      expect(find.text('Term 1 Fees'), findsOneWidget);
      expect(find.text('Term 2 Fees'), findsOneWidget);
      expect(find.text('Term 3 Fees'), findsOneWidget);
      expect(find.text('Annual Fees'), findsOneWidget);
      expect(find.text('Note'), findsOneWidget);

      // Scroll slightly so Term 2 Fees is clearly centered away from bottom nav
      await tester.drag(
        find.byType(SingleChildScrollView).first,
        const Offset(0, -250),
      );
      await tester.pumpAndSettle();

      // Tap on Term 2 Fees to open Screen 2 (Detail Breakdown)
      await tester.tap(find.text('Term 2 Fees'));
      await tester.pumpAndSettle();

      // Screen 2 assertions
      expect(find.text('Fee Period'), findsOneWidget);
      expect(find.text('Jul 2025 - Sep 2025'), findsWidgets);
      expect(find.text('Due Date'), findsOneWidget);
      expect(find.text('10 Jul 2025'), findsOneWidget);
      expect(find.text('Fee Breakdown'), findsOneWidget);
      expect(find.text('Tuition Fee'), findsOneWidget);
      expect(find.text('Exam Fee'), findsOneWidget);
      expect(find.text('Activity Fee'), findsOneWidget);
      expect(find.text('Library Fee'), findsOneWidget);
      expect(find.text('Transport Fee'), findsOneWidget);
      expect(find.text('Total Amount'), findsWidgets);
      expect(find.text('Payment Status'), findsOneWidget);
      expect(find.text('This fee is pending.'), findsOneWidget);
      expect(find.text('Please pay at the school office.'), findsOneWidget);
      expect(find.text('Payment History'), findsOneWidget);
      expect(find.text('No payment yet.'), findsOneWidget);

      // Tap back button to return to Screen 1
      await tester.tap(find.byIcon(Icons.arrow_back_rounded));
      await tester.pump();
      await tester.pump(const Duration(milliseconds: 300));

      // Back on Screen 1
      expect(find.text('FEES'), findsOneWidget);
    },
  );

  testWidgets(
    'Dashboard replaces Transport with Subject and navigates to StudentSubjectsScreen',
    (WidgetTester tester) async {
      tester.view.physicalSize = const Size(1080, 2400);
      tester.view.devicePixelRatio = 2.0;
      addTearDown(() {
        tester.view.resetPhysicalSize();
        tester.view.resetDevicePixelRatio();
      });

      final state = AppState();
      await state.login(UserRole.student, 'thalha');

      await tester.pumpWidget(
        ScreenUtilInit(
          designSize: const Size(390, 844),
          builder: (context, child) =>
              MaterialApp(home: StudentDashboardScreen(state: state)),
        ),
      );
      await tester.pump(const Duration(seconds: 1));

      // Subject is present, Transport is absent
      expect(find.text('Subject'), findsOneWidget);
      expect(find.text('Transport'), findsNothing);

      // Tap Subject and verify state navigation
      await tester.tap(find.text('Subject'));
      await tester.pump();

      expect(state.currentScreen, 'subject');
    },
  );

  testWidgets(
    'StudentSubjectsScreen renders subjects list and study materials view',
    (WidgetTester tester) async {
      tester.view.physicalSize = const Size(1080, 2400);
      tester.view.devicePixelRatio = 2.0;
      addTearDown(() {
        tester.view.resetPhysicalSize();
        tester.view.resetDevicePixelRatio();
      });

      final state = AppState();
      await tester.pumpWidget(
        ScreenUtilInit(
          designSize: const Size(390, 844),
          builder: (context, child) =>
              MaterialApp(home: StudentSubjectsScreen(state: state)),
        ),
      );
      await tester.pump(const Duration(seconds: 1));

      expect(find.text('JH SCHOOL'), findsOneWidget);
      expect(find.text('Subjects'), findsOneWidget);
      expect(find.text('Mathematics'), findsOneWidget);
      expect(find.text('Science'), findsOneWidget);
      expect(find.text('English'), findsOneWidget);
      expect(find.text('Social Science'), findsOneWidget);
      expect(find.text('Tamil'), findsOneWidget);
      expect(find.text('Hindi'), findsOneWidget);
      expect(find.text('Computer Science'), findsOneWidget);
      expect(find.text('Physical Education'), findsOneWidget);

      // Tap on Mathematics to open Screen 2 study materials view
      await tester.tap(find.text('Mathematics'));
      await tester.pumpAndSettle();

      expect(find.text('Teacher: Mrs. Lakshmi'), findsOneWidget);
      expect(find.text('Chapter 1 - Number System'), findsOneWidget);
      expect(find.text('Chapter 2 - Simple Equations'), findsOneWidget);

      // Tap on Chapter 1 to open PDF preview bottom sheet
      await tester.tap(find.text('Chapter 1 - Number System'));
      await tester.pumpAndSettle();

      expect(find.text('Chapter 1 - Number System.pdf'), findsOneWidget);
      expect(find.text('1 / 24'), findsOneWidget);
    },
  );

  testWidgets('StudentNoticesScreen renders notice list and detail view', (
    WidgetTester tester,
  ) async {
    tester.view.physicalSize = const Size(1080, 2400);
    tester.view.devicePixelRatio = 2.0;
    addTearDown(() {
      tester.view.resetPhysicalSize();
      tester.view.resetDevicePixelRatio();
    });

    final state = AppState();
    await tester.pumpWidget(
      ScreenUtilInit(
        designSize: const Size(390, 844),
        builder: (context, child) =>
            MaterialApp(home: StudentNoticesScreen(state: state)),
      ),
    );
    await tester.pump(const Duration(seconds: 1));

    expect(find.text('JH SCHOOL'), findsOneWidget);
    expect(find.text('Notices'), findsOneWidget);
    expect(find.text('School Reopening Notice'), findsOneWidget);
    expect(find.text('PTM Schedule'), findsOneWidget);

    // Tap School Reopening Notice to view details
    await tester.tap(find.text('School Reopening Notice'));
    await tester.pumpAndSettle();

    expect(find.text('Welcome Back\nto JH School!'), findsOneWidget);
    expect(find.text('School_Reopening_Guidelines.pdf'), findsOneWidget);
    expect(find.text('Back to Notices'), findsOneWidget);
  });

  testWidgets('StudentGalleryScreen renders album list and photo grid', (
    WidgetTester tester,
  ) async {
    tester.view.physicalSize = const Size(1080, 2400);
    tester.view.devicePixelRatio = 2.0;
    addTearDown(() {
      tester.view.resetPhysicalSize();
      tester.view.resetDevicePixelRatio();
    });

    final state = AppState();
    await tester.pumpWidget(
      ScreenUtilInit(
        designSize: const Size(390, 844),
        builder: (context, child) =>
            MaterialApp(home: StudentGalleryScreen(state: state)),
      ),
    );
    await tester.pump(const Duration(seconds: 1));

    expect(find.text('JH SCHOOL'), findsOneWidget);
    expect(find.text('Gallery'), findsOneWidget);
    expect(find.text('Annual Day 2025'), findsOneWidget);
    expect(find.text('Class Activities'), findsOneWidget);

    // Tap Annual Day 2025 to open album photo grid
    await tester.tap(find.text('Annual Day 2025'));
    await tester.pumpAndSettle();

    expect(find.text('Cultural programs and celebrations'), findsOneWidget);
    expect(find.text('56 Photos'), findsOneWidget);
    expect(find.text('Download All Photos'), findsOneWidget);
  });

  testWidgets(
    'Student screens have back arrow to dashboard and home page has no menu button',
    (WidgetTester tester) async {
      final state = AppState();
      await state.login(UserRole.student, 'thalha');

      // 1. Dashboard (Home page) has no menu button
      await tester.pumpWidget(
        ScreenUtilInit(
          designSize: const Size(390, 844),
          builder: (context, child) =>
              MaterialApp(home: StudentDashboardScreen(state: state)),
        ),
      );
      await tester.pump(const Duration(seconds: 1));
      expect(find.byIcon(Icons.menu_rounded), findsNothing);

      // 2. Attendance has back arrow and navigates back to dashboard
      await tester.pumpWidget(
        ScreenUtilInit(
          designSize: const Size(390, 844),
          builder: (context, child) =>
              MaterialApp(home: AttendanceScreen(state: state)),
        ),
      );
      await tester.pump(const Duration(seconds: 1));
      expect(find.byIcon(Icons.arrow_back_rounded), findsOneWidget);
      expect(find.byIcon(Icons.menu_rounded), findsNothing);
      await tester.tap(find.byIcon(Icons.arrow_back_rounded));
      expect(state.currentScreen, 'dashboard');
    },
  );

  testWidgets(
    'StudentTeachersScreen renders directory and teacher profile detail',
    (WidgetTester tester) async {
      tester.view.physicalSize = const Size(1080, 2400);
      tester.view.devicePixelRatio = 2.0;
      addTearDown(() {
        tester.view.resetPhysicalSize();
        tester.view.resetDevicePixelRatio();
      });

      final state = AppState();
      await tester.pumpWidget(
        ScreenUtilInit(
          designSize: const Size(390, 844),
          builder: (context, child) =>
              MaterialApp(home: StudentTeachersScreen(state: state)),
        ),
      );
      await tester.pump(const Duration(seconds: 1));

      // Screen 1: Teachers list
      expect(find.text('JH SCHOOL'), findsOneWidget);
      expect(find.text('Teachers'), findsOneWidget);
      expect(find.text('Mrs. Lakshmi'), findsOneWidget);
      expect(find.text('Mr. Kumar'), findsOneWidget);
      expect(find.text('Mrs. Priya'), findsOneWidget);
      expect(find.text('Mr. Ramesh'), findsOneWidget);

      // Tap on Mrs. Lakshmi to open detail
      await tester.tap(find.text('Mrs. Lakshmi'));
      await tester.pump();
      await tester.pump(const Duration(milliseconds: 400));

      // Screen 2: Details
      expect(find.text('Mathematics Teacher'), findsOneWidget);
      expect(find.text('M.Sc., B.Ed.'), findsOneWidget);
      expect(find.text('8+ Years Experience'), findsOneWidget);
      expect(find.text('Message'), findsOneWidget);
      expect(find.text('Call'), findsOneWidget);
      expect(find.text('Schedule'), findsOneWidget);
      expect(find.text('Class Materials'), findsOneWidget);
      expect(find.text('About Teacher'), findsOneWidget);
      expect(find.text('Subjects Handled'), findsOneWidget);

      // Tap back arrow to return to list
      await tester.tap(find.byIcon(Icons.arrow_back_rounded));
      await tester.pump();
      await tester.pump(const Duration(milliseconds: 400));

      expect(find.text('Teachers'), findsOneWidget);
      expect(find.text('Mr. Kumar'), findsOneWidget);
    },
  );

  testWidgets(
    'AdminDashboardScreen renders all sections from UI mockup properly',
    (WidgetTester tester) async {
      final state = AppState();
      tester.view.physicalSize = const Size(1080, 2400);
      tester.view.devicePixelRatio = 2.625;
      addTearDown(() => tester.view.resetPhysicalSize());

      state.login(UserRole.admin, 'admin');

      await tester.pumpWidget(
        ScreenUtilInit(
          designSize: const Size(390, 844),
          builder: (context, child) =>
              MaterialApp(home: AdminDashboardScreen(state: state)),
        ),
      );
      await tester.pump(const Duration(milliseconds: 500));

      // 1. Header & Profile
      expect(find.text('Admin Dashboard'), findsOneWidget);
      expect(find.text('Basheer Ahmed'), findsOneWidget);
      expect(find.text('Super Admin'), findsOneWidget);
      expect(find.text('Switch Institution'), findsOneWidget);

      // 2. Selected Institution displayed in Header / Banner
      expect(find.text('JH SCHOOL'), findsWidgets);

      // 3. Welcome Hero Banner
      expect(find.text('Welcome, Admin! 👋'), findsOneWidget);
      expect(
        find.text('Manage your institution efficiently in one place.'),
        findsOneWidget,
      );

      // 4. Quick Actions
      expect(find.text('Quick Actions'), findsOneWidget);
      expect(find.text('Attendance'), findsWidgets);
      expect(find.text('Academic'), findsOneWidget);
      expect(find.text('Homework'), findsNothing);
      expect(find.text('Exams'), findsOneWidget);
      expect(find.text('Fees'), findsOneWidget);
      expect(find.text('Reports'), findsOneWidget);

      // 5. Institution Overview
      expect(find.text('Institution Overview'), findsOneWidget);
      expect(find.text('Academic Year : 2026 – 2027'), findsOneWidget);
      expect(find.text('Students'), findsOneWidget);
      expect(find.text('1,248'), findsWidgets);

      // 6. Analytics Cards
      expect(find.text('Fees Collection'), findsOneWidget);
      expect(find.text("Today's Attendance"), findsOneWidget);
      expect(find.text('50%'), findsOneWidget);
      expect(find.text('92%'), findsOneWidget);

      // 7. Recent Activities
      expect(find.text('Recent Activities'), findsOneWidget);
      expect(
        find.text('New student admission – Arshad Ali (Class 6)'),
        findsOneWidget,
      );
    },
  );

  testWidgets(
    'Admin dashboard retains selected institution from login and allows switching institution directly',
    (WidgetTester tester) async {
      final state = AppState();
      tester.view.physicalSize = const Size(1080, 2400);
      tester.view.devicePixelRatio = 2.625;
      addTearDown(() => tester.view.resetPhysicalSize());

      // Simulate user selecting IH INSTITUTION before login
      state.selectInstitution(mockInstitutions[1]); // IH INSTITUTION
      state.login(UserRole.admin, 'admin');

      await tester.pumpWidget(
        ScreenUtilInit(
          designSize: const Size(390, 844),
          builder: (context, child) =>
              MaterialApp(home: AdminDashboardScreen(state: state)),
        ),
      );
      await tester.pump(const Duration(milliseconds: 500));

      // Verify IH INSTITUTION is selected from login
      expect(state.selectedInstitution.id, equals('ih-institution'));
      expect(find.text('IH INSTITUTION'), findsWidgets);
      expect(find.text('890'), findsWidgets); // IH Institution students count

      // Now switch institution to RAHA MADARASA
      state.setSelectedInstitution(mockInstitutions[2]);
      await tester.pump(const Duration(milliseconds: 500));

      expect(state.selectedInstitution.id, equals('raha-madarasa'));
      expect(find.text('RAHA MADARASA'), findsWidgets);
      expect(find.text('460'), findsWidgets); // Raha Madarasa students count
    },
  );

  testWidgets(
    'AdminStudentsScreen renders Students directory (Screen 5) properly',
    (WidgetTester tester) async {
      final state = AppState();
      tester.view.physicalSize = const Size(1080, 2400);
      tester.view.devicePixelRatio = 2.625;
      addTearDown(() => tester.view.resetPhysicalSize());

      state.login(UserRole.admin, 'admin');

      await tester.pumpWidget(
        ScreenUtilInit(
          designSize: const Size(390, 844),
          builder: (context, child) =>
              MaterialApp(home: AdminStudentsScreen(state: state)),
        ),
      );
      await tester.pump(const Duration(milliseconds: 500));

      // Header & Hero Banner
      expect(find.text('Admin Panel'), findsOneWidget);
      expect(find.text('Students'), findsOneWidget);
      expect(find.text('Manage all student records'), findsOneWidget);

      // Search bar
      expect(find.text('Search student by name or ID...'), findsOneWidget);

      // 4 Metric Counters
      expect(find.text('Total'), findsOneWidget);
      expect(find.text('Male'), findsOneWidget);
      expect(find.text('Female'), findsOneWidget);
      expect(find.text('Active'), findsWidgets);

      // Filter Pills
      expect(find.text('All Students'), findsOneWidget);
      expect(find.text('Class Wise'), findsOneWidget);
      expect(find.text('Section Wise'), findsOneWidget);

      // Student records in list
      expect(find.text('Arshad Ali'), findsOneWidget);
      expect(find.text('ADM001234'), findsOneWidget);
      expect(find.text('Aisha Fathima'), findsOneWidget);
      expect(find.text('ADM001235'), findsOneWidget);

      // Bottom Action Bar
      expect(find.text('Add Student'), findsOneWidget);
    },
  );

  testWidgets(
    'AdminStudentsScreen navigates to Student Details (Screen 9) on student tap and back',
    (WidgetTester tester) async {
      final state = AppState();
      tester.view.physicalSize = const Size(1080, 2400);
      tester.view.devicePixelRatio = 2.625;
      addTearDown(() => tester.view.resetPhysicalSize());

      state.login(UserRole.admin, 'admin');

      await tester.pumpWidget(
        ScreenUtilInit(
          designSize: const Size(390, 844),
          builder: (context, child) =>
              MaterialApp(home: AdminStudentsScreen(state: state)),
        ),
      );
      await tester.pump(const Duration(milliseconds: 500));

      // Tap on Arshad Ali to open Student Details
      await tester.tap(find.text('Arshad Ali'));
      await tester.pump();
      await tester.pump(const Duration(milliseconds: 500));

      // Screen 9: Student Details
      expect(find.text('Student Details'), findsOneWidget);
      expect(find.text('Arshad Ali'), findsOneWidget);
      expect(find.text('ADM001234'), findsNWidgets(2));
      expect(find.text('Call'), findsOneWidget);
      expect(find.text('Message'), findsOneWidget);
      expect(find.text('Email'), findsOneWidget);
      expect(find.text('Profile'), findsOneWidget);
      expect(find.text('Academic'), findsOneWidget);
      expect(find.text('Attendance'), findsOneWidget);
      expect(find.text('Fees'), findsOneWidget);
      expect(find.text('Class 6 – A'), findsOneWidget);
      expect(find.text('Mohamed Ali'), findsOneWidget);
      expect(find.text('+91 98765 43210'), findsOneWidget);

      // Tap Back Arrow to return to directory list
      await tester.tap(find.byIcon(Icons.arrow_back_rounded));
      await tester.pump();
      await tester.pump(const Duration(milliseconds: 500));

      expect(find.text('Students'), findsOneWidget);
      expect(find.text('Manage all student records'), findsOneWidget);
      expect(find.text('Aisha Fathima'), findsOneWidget);
    },
  );

  testWidgets(
    'InstitutionSelectScreen displays multi-campus selection and continue button',
    (WidgetTester tester) async {
      final state = AppState();
      tester.view.physicalSize = const Size(1080, 2400);
      tester.view.devicePixelRatio = 2.625;
      addTearDown(() => tester.view.resetPhysicalSize());

      await tester.pumpWidget(
        ScreenUtilInit(
          designSize: const Size(390, 844),
          builder: (context, child) =>
              MaterialApp(home: InstitutionSelectScreen(state: state)),
        ),
      );
      await tester.pump(const Duration(milliseconds: 500));

      expect(find.text('Select Institution'), findsOneWidget);
      expect(find.text('Choose an institution to manage'), findsOneWidget);
      expect(find.text('JH SCHOOL'), findsOneWidget);
      expect(find.text('IH INSTITUTION'), findsOneWidget);
      expect(find.text('RAHA MADARASA'), findsOneWidget);
      expect(find.text('Continue'), findsOneWidget);
    },
  );

  testWidgets(
    'AdminTeachersScreen renders statistics, search, and teacher list',
    (WidgetTester tester) async {
      final state = AppState();
      state.login(UserRole.admin, 'admin');

      await tester.pumpWidget(
        ScreenUtilInit(
          designSize: const Size(390, 844),
          builder: (context, child) =>
              MaterialApp(home: AdminTeachersScreen(state: state)),
        ),
      );
      await tester.pump(const Duration(milliseconds: 500));

      expect(find.text('Teachers'), findsOneWidget);
      expect(find.text('48'), findsOneWidget);
      expect(find.text('Mohamed Rafiq'), findsOneWidget);
      expect(find.text('Add Teacher'), findsOneWidget);
    },
  );

  testWidgets('AdminAcademicScreen renders 8 module tiles and timetable', (
    WidgetTester tester,
  ) async {
    final state = AppState();
    state.login(UserRole.admin, 'admin');

    await tester.pumpWidget(
      ScreenUtilInit(
        designSize: const Size(390, 844),
        builder: (context, child) =>
            MaterialApp(home: AdminAcademicScreen(state: state)),
      ),
    );
    await tester.pump(const Duration(milliseconds: 500));

    expect(find.text('Academic'), findsOneWidget);
    expect(find.text('Classes'), findsWidgets);
    expect(find.text('Sections'), findsWidgets);
    expect(find.text('Subjects'), findsWidgets);
    expect(find.text('Syllabus'), findsOneWidget);
    expect(find.text("Today's Timetable"), findsOneWidget);
  });

  testWidgets('AdminReportsScreen renders report categories and actions', (
    WidgetTester tester,
  ) async {
    final state = AppState();
    state.login(UserRole.admin, 'admin');

    await tester.pumpWidget(
      ScreenUtilInit(
        designSize: const Size(390, 844),
        builder: (context, child) =>
            MaterialApp(home: AdminReportsScreen(state: state)),
      ),
    );
    await tester.pump(const Duration(milliseconds: 500));

    expect(find.text('Reports'), findsOneWidget);
    expect(find.text('Class Report'), findsOneWidget);
    expect(find.text('Download Report'), findsOneWidget);
    expect(find.text('Custom Report'), findsOneWidget);
  });

  testWidgets('AppDrawer renders Basheer Ahmed header and all menu items', (
    WidgetTester tester,
  ) async {
    final state = AppState();
    state.changeRole(UserRole.admin);

    await tester.pumpWidget(
      ScreenUtilInit(
        designSize: const Size(390, 844),
        builder: (context, child) => MaterialApp(
          home: Scaffold(body: AppDrawer(state: state)),
        ),
      ),
    );
    await tester.pump(const Duration(milliseconds: 500));

    expect(find.text('Basheer Ahmed'), findsOneWidget);
    expect(find.text('Super Admin'), findsOneWidget);
    expect(find.text('Branch'), findsOneWidget);
    expect(find.text('Frontend'), findsOneWidget);
    expect(find.text('Admission'), findsOneWidget);
    expect(find.text('Student Details'), findsOneWidget);
    expect(find.text('Teachers'), findsOneWidget);
    expect(find.text('Parents'), findsOneWidget);
    expect(find.text('Employee'), findsOneWidget);
    expect(find.text('Academic'), findsOneWidget);
    expect(find.text('Logout'), findsOneWidget);
  });

  testWidgets(
    'AdminBottomNav renders exact 5 tabs: Home, Activity, Results, Reports, Profile',
    (WidgetTester tester) async {
      final state = AppState();
      state.changeRole(UserRole.admin);

      await tester.pumpWidget(
        ScreenUtilInit(
          designSize: const Size(390, 844),
          builder: (context, child) => MaterialApp(
            home: Scaffold(bottomNavigationBar: AdminBottomNav(state: state)),
          ),
        ),
      );
      await tester.pump(const Duration(milliseconds: 500));

      expect(find.text('Home'), findsOneWidget);
      expect(find.text('Activity'), findsOneWidget);
      expect(find.text('Results'), findsOneWidget);
      expect(find.text('Reports'), findsOneWidget);
      expect(find.text('Homework'), findsNothing);
      expect(find.text('Profile'), findsOneWidget);
    },
  );

  testWidgets(
    'AdminAttendanceScreen renders metrics, class cards, and action buttons',
    (WidgetTester tester) async {
      final state = AppState();
      state.changeRole(UserRole.admin);
      tester.view.physicalSize = const Size(1080, 2400);
      tester.view.devicePixelRatio = 2.625;
      addTearDown(() => tester.view.resetPhysicalSize());

      await tester.pumpWidget(
        ScreenUtilInit(
          designSize: const Size(390, 844),
          builder: (context, child) =>
              MaterialApp(home: AdminAttendanceScreen(state: state)),
        ),
      );
      await tester.pump(const Duration(milliseconds: 500));

      expect(find.text('Attendance Management'), findsOneWidget);
      expect(find.text("Today's Attendance"), findsOneWidget);
      expect(find.text('1,248'), findsOneWidget);
      expect(find.text('Mark Attendance'), findsOneWidget);
      expect(find.text('QR Attendance'), findsOneWidget);
      expect(find.text('Class 10 – A'), findsOneWidget);
    },
  );

  testWidgets(
    'AdminFeesFinanceScreen renders budget overview, tabs, and class dues',
    (WidgetTester tester) async {
      final state = AppState();
      state.changeRole(UserRole.admin);
      tester.view.physicalSize = const Size(1080, 2400);
      tester.view.devicePixelRatio = 2.625;
      addTearDown(() => tester.view.resetPhysicalSize());

      await tester.pumpWidget(
        ScreenUtilInit(
          designSize: const Size(390, 844),
          builder: (context, child) =>
              MaterialApp(home: AdminFeesFinanceScreen(state: state)),
        ),
      );
      await tester.pump(const Duration(milliseconds: 500));

      expect(find.text('Fees & Finance Management'), findsOneWidget);
      expect(find.text('₹ 20,28,000'), findsOneWidget);
      expect(find.text('Collect Fee'), findsOneWidget);
      expect(find.text('Dues Report'), findsOneWidget);
      expect(find.text('Class Dues'), findsOneWidget);
    },
  );

  testWidgets(
    'TeacherOverviewScreen renders Fazullah profile, modules, and admin portal pill',
    (WidgetTester tester) async {
      final state = AppState();
      state.changeRole(UserRole.teacher);

      await tester.pumpWidget(
        ScreenUtilInit(
          designSize: const Size(390, 844),
          builder: (context, child) =>
              MaterialApp(home: TeacherOverviewScreen(state: state)),
        ),
      );
      await tester.pump(const Duration(milliseconds: 500));

      expect(find.text('Teacher Portal'), findsOneWidget);
      expect(find.text('FAZULLAH'), findsOneWidget);
      expect(find.text('UKG, ZAHRA'), findsOneWidget);
      expect(find.text('Welcome Back!'), findsOneWidget);
      expect(find.text('Attendance'), findsOneWidget);
      expect(find.text('Homework'), findsOneWidget);
      expect(find.text('Admission'), findsOneWidget);
      expect(find.text('Time Table'), findsOneWidget);
      expect(find.text('Latest Notice'), findsOneWidget);
    },
  );

  testWidgets(
    'DailyActivityManagementScreen renders 7 activities, progress bars, and school building',
    (WidgetTester tester) async {
      tester.view.physicalSize = const Size(1080, 2400);
      tester.view.devicePixelRatio = 2.0;
      addTearDown(() {
        tester.view.resetPhysicalSize();
        tester.view.resetDevicePixelRatio();
      });

      final state = AppState();
      state.changeRole(UserRole.teacher);

      await tester.pumpWidget(
        ScreenUtilInit(
          designSize: const Size(390, 844),
          builder: (context, child) =>
              MaterialApp(home: DailyActivityManagementScreen(state: state)),
        ),
      );
      await tester.pump(const Duration(milliseconds: 500));

      expect(find.text('Daily Activity'), findsOneWidget);
      expect(find.text('Track your daily school activities'), findsOneWidget);
      expect(find.text('Attendance'), findsOneWidget);
      expect(find.text('Mark your daily attendance'), findsOneWidget);
      expect(find.text('Completed'), findsOneWidget);

      expect(find.text('Class Work'), findsOneWidget);
      expect(find.text("Update today's class work"), findsOneWidget);
      expect(find.text('70%'), findsOneWidget);

      expect(find.text('Home Work'), findsOneWidget);
      expect(find.text('Submit your home work'), findsOneWidget);
      expect(find.text('50%'), findsOneWidget);

      expect(find.text('Assignments'), findsOneWidget);
      expect(find.text('Complete and submit assignments'), findsOneWidget);
      expect(find.text('30%'), findsOneWidget);

      expect(find.text('Tests'), findsOneWidget);
      expect(find.text('View and take tests'), findsOneWidget);
      expect(find.text('0%'), findsOneWidget);

      expect(find.text('Projects'), findsOneWidget);
      expect(find.text('Work on your project tasks'), findsOneWidget);
      expect(find.text('40%'), findsOneWidget);

      expect(find.text('Sports'), findsOneWidget);
      expect(find.text('Sports activities and updates'), findsOneWidget);
      expect(find.text('60%'), findsOneWidget);

      // Verify tap opens modal
      await tester.tap(find.text('Class Work').first);
      await tester.pumpAndSettle();
      expect(find.text('Activity Status'), findsOneWidget);
      expect(find.text('Mark as Completed'), findsOneWidget);
    },
  );

  testWidgets(
    'HomeworkManagementScreen renders Assign Homework and switches to Homework List with filter chips',
    (WidgetTester tester) async {
      tester.view.physicalSize = const Size(1080, 2400);
      tester.view.devicePixelRatio = 2.0;
      addTearDown(() {
        tester.view.resetPhysicalSize();
        tester.view.resetDevicePixelRatio();
      });

      final state = AppState();
      state.changeRole(UserRole.teacher);

      await tester.pumpWidget(
        ScreenUtilInit(
          designSize: const Size(390, 844),
          builder: (context, child) =>
              MaterialApp(home: HomeworkManagementScreen(state: state)),
        ),
      );
      await tester.pump(const Duration(milliseconds: 500));

      // Verify Assign Homework (Screen 2 Mockup) elements
      expect(find.text('Assign Homework'), findsWidgets);
      expect(
        find.text('Create and give homework\nto your classes'),
        findsOneWidget,
      );
      expect(find.text('Create Homework'), findsWidgets);
      expect(find.text('Homework List'), findsOneWidget);
      expect(find.text('Select Class'), findsOneWidget);
      expect(find.text('Subject'), findsOneWidget);
      expect(find.text('Homework Title'), findsOneWidget);
      expect(find.text('Description'), findsOneWidget);
      expect(find.text('Due Date'), findsOneWidget);
      expect(find.text('Attachment (Optional)'), findsOneWidget);
      expect(find.text('Upload PDF / DOC'), findsOneWidget);
      expect(find.text('Upload Image'), findsOneWidget);
      expect(find.text('Take Photo'), findsOneWidget);

      // Switch to Homework List (Screen 1 Mockup)
      await tester.tap(find.text('Homework List'));
      await tester.pumpAndSettle();

      expect(find.text('Homework List'), findsWidgets);
      expect(
        find.text('Manage and track all\nassigned homework'),
        findsOneWidget,
      );
      expect(find.text('Search homework...'), findsOneWidget);
      expect(find.text('All (12)'), findsOneWidget);
      expect(find.text('Completed (7)'), findsOneWidget);
      expect(find.text('Pending (3)'), findsOneWidget);
      expect(find.text('Overdue (2)'), findsOneWidget);
      expect(find.text('Maths – Worksheet 3'), findsOneWidget);
      expect(find.text('English – Essay Writing'), findsOneWidget);
      expect(find.text('Science – Project Work'), findsOneWidget);
      expect(find.text('Social – Chapter Notes'), findsOneWidget);
      expect(find.text('Art – Drawing Activity'), findsOneWidget);

      // Filter by Pending
      await tester.ensureVisible(find.text('Pending (3)'));
      await tester.pumpAndSettle();
      await tester.tap(find.text('Pending (3)'));
      await tester.pumpAndSettle();
      expect(find.text('Maths – Worksheet 3'), findsOneWidget);
      expect(find.text('Social – Chapter Notes'), findsOneWidget);
      expect(find.text('English – Essay Writing'), findsNothing);

      // Filter by Completed
      await tester.ensureVisible(find.text('Completed (7)'));
      await tester.pumpAndSettle();
      await tester.tap(find.text('Completed (7)'));
      await tester.pumpAndSettle();
      expect(find.text('English – Essay Writing'), findsOneWidget);
      expect(find.text('Art – Drawing Activity'), findsOneWidget);
      expect(find.text('Maths – Worksheet 3'), findsNothing);

      // Tap circular back button to return to Assign Homework
      await tester.tap(find.byIcon(Icons.arrow_back_rounded));
      await tester.pumpAndSettle();
      expect(find.text('Create Homework'), findsWidgets);
    },
  );

  testWidgets(
    'TeacherBottomNav renders exact 5 tabs: Home, Classes, Homework, Results, Profile',
    (WidgetTester tester) async {
      final state = AppState();
      state.changeRole(UserRole.teacher);

      await tester.pumpWidget(
        ScreenUtilInit(
          designSize: const Size(390, 844),
          builder: (context, child) => MaterialApp(
            home: Scaffold(bottomNavigationBar: TeacherBottomNav(state: state)),
          ),
        ),
      );
      await tester.pump(const Duration(milliseconds: 500));

      expect(find.text('Home'), findsOneWidget);
      expect(find.text('Classes'), findsOneWidget);
      expect(find.text('Homework'), findsOneWidget);
      expect(find.text('Results'), findsOneWidget);
      expect(find.text('Profile'), findsOneWidget);
    },
  );

  testWidgets(
    'TeacherTimetableScreen renders class schedule matrix, note and edit button',
    (WidgetTester tester) async {
      tester.view.physicalSize = const Size(1080, 2400);
      tester.view.devicePixelRatio = 2.0;
      addTearDown(() {
        tester.view.resetPhysicalSize();
        tester.view.resetDevicePixelRatio();
      });

      final state = AppState();
      state.changeRole(UserRole.teacher);

      await tester.pumpWidget(
        ScreenUtilInit(
          designSize: const Size(390, 844),
          builder: (context, child) =>
              MaterialApp(home: TeacherTimetableScreen(state: state)),
        ),
      );
      await tester.pump(const Duration(milliseconds: 500));

      expect(find.text('JH SCHOOL'), findsOneWidget);
      expect(find.text('Time Table'), findsOneWidget);
      expect(find.text('Class-wise Schedule'), findsOneWidget);
      expect(find.text('Class'), findsOneWidget);
      expect(find.text('Class 10'), findsOneWidget);
      expect(find.text('Term'), findsOneWidget);
      expect(find.text('2025 – 2026'), findsOneWidget);

      expect(find.text('Time'), findsOneWidget);
      expect(find.text('Mon'), findsOneWidget);
      expect(find.text('Tue'), findsOneWidget);
      expect(find.text('Wed'), findsOneWidget);
      expect(find.text('Thu'), findsOneWidget);
      expect(find.text('Fri'), findsOneWidget);
      expect(find.text('Sat'), findsOneWidget);

      expect(find.text('Break'), findsOneWidget);
      expect(find.text('Note'), findsOneWidget);
      expect(
        find.text(
          'This timetable is subject to change. Please check regularly for updates.',
        ),
        findsOneWidget,
      );
      expect(find.text('Edit Time Table'), findsOneWidget);

      // Tap Edit Time Table button to verify bottom sheet
      await tester.tap(find.text('Edit Time Table'));
      await tester.pumpAndSettle();

      expect(find.text('Edit Time Table - Class 10'), findsOneWidget);
      expect(find.text('Swap Period 1 & Period 2'), findsOneWidget);
      expect(find.text('Save Changes'), findsOneWidget);

      // Save changes
      await tester.tap(find.text('Save Changes'));
      await tester.pumpAndSettle();
      expect(find.text('Edit Time Table - Class 10'), findsNothing);
    },
  );

  testWidgets(
    'TeacherAttendanceScreen renders roll call and status toggles properly',
    (WidgetTester tester) async {
      tester.view.physicalSize = const Size(1080, 2400);
      tester.view.devicePixelRatio = 2.0;
      addTearDown(() {
        tester.view.resetPhysicalSize();
        tester.view.resetDevicePixelRatio();
      });

      final state = AppState();
      state.changeRole(UserRole.teacher);

      await tester.pumpWidget(
        ScreenUtilInit(
          designSize: const Size(390, 844),
          builder: (context, child) =>
              MaterialApp(home: TeacherAttendanceScreen(state: state)),
        ),
      );
      await tester.pump(const Duration(milliseconds: 500));

      expect(find.text('Class Attendance'), findsOneWidget);
      expect(find.text('Class 10 - A'), findsOneWidget);
      expect(find.text('Total'), findsOneWidget);
      expect(find.text('Present'), findsOneWidget);
      expect(find.text('Absent'), findsOneWidget);
      expect(find.text('All Present'), findsOneWidget);
      expect(find.text('Arun K'), findsOneWidget);
      expect(find.text('Priya S'), findsOneWidget);

      // Filter student via search to test search filtering and verify Submit Attendance button
      await tester.enterText(find.widgetWithText(TextField, 'Search student...'), 'Arun');
      await tester.pumpAndSettle();
      expect(find.text('Arun K'), findsOneWidget);
      expect(find.text('Priya S'), findsNothing);
      expect(find.text('Submit Attendance'), findsOneWidget);

      // Tap Submit Attendance
      await tester.tap(find.text('Submit Attendance'));
      await tester.pumpAndSettle();
      expect(
        find.text('Attendance for Class 10 - A submitted successfully!'),
        findsOneWidget,
      );
    },
  );

  testWidgets(
    'TeacherMessagesScreen renders conversations, filter chips and chat view properly',
    (WidgetTester tester) async {
      tester.view.physicalSize = const Size(1080, 2400);
      tester.view.devicePixelRatio = 2.0;
      addTearDown(() {
        tester.view.resetPhysicalSize();
        tester.view.resetDevicePixelRatio();
      });

      final state = AppState();
      state.changeRole(UserRole.teacher);

      await tester.pumpWidget(
        ScreenUtilInit(
          designSize: const Size(390, 844),
          builder: (context, child) =>
              MaterialApp(home: TeacherMessagesScreen(state: state)),
        ),
      );
      await tester.pump(const Duration(milliseconds: 500));

      expect(find.text('Messages'), findsOneWidget);
      expect(find.text('All (8)'), findsOneWidget);
      expect(find.text('Parents (4)'), findsOneWidget);
      expect(find.text('Students (2)'), findsOneWidget);
      expect(find.text('Staff (2)'), findsOneWidget);
      expect(find.text('Mr. Kabilan'), findsOneWidget);

      // Tap a conversation to open chat view
      await tester.tap(find.text('Mr. Kabilan'));
      await tester.pumpAndSettle();

      expect(find.text('Parent of Arun K (Class 10-A)'), findsWidgets);
      expect(find.text('Type a message...'), findsOneWidget);

      // Close chat sheet
      await tester.tap(find.byIcon(Icons.close_rounded));
      await tester.pumpAndSettle();
    },
  );

  testWidgets(
    'TeacherTransportScreen renders bus routes, metrics and call action',
    (WidgetTester tester) async {
      tester.view.physicalSize = const Size(1080, 2400);
      tester.view.devicePixelRatio = 2.0;
      addTearDown(() {
        tester.view.resetPhysicalSize();
        tester.view.resetDevicePixelRatio();
      });

      final state = AppState();
      state.changeRole(UserRole.teacher);

      await tester.pumpWidget(
        ScreenUtilInit(
          designSize: const Size(390, 844),
          builder: (context, child) =>
              MaterialApp(home: TeacherTransportScreen(state: state)),
        ),
      );
      await tester.pump(const Duration(milliseconds: 500));

      expect(find.text('Transport & Bus Routes'), findsOneWidget);
      expect(find.text('Total Buses'), findsOneWidget);
      expect(find.text('Bus 01'), findsOneWidget);
      expect(find.text('Route A: North Campus & Main Town'), findsOneWidget);
      expect(find.text('Mr. Murugan'), findsOneWidget);
    },
  );

  testWidgets('Teacher navigation through Overview modules works seamlessly', (
    WidgetTester tester,
  ) async {
    tester.view.physicalSize = const Size(1080, 2400);
    tester.view.devicePixelRatio = 2.0;
    addTearDown(() {
      tester.view.resetPhysicalSize();
      tester.view.resetDevicePixelRatio();
    });

    final state = AppState();
    await state.login(UserRole.teacher, 'teacher');
    state.navigate('teacher-overview');

    await tester.pumpWidget(JHSchoolApp(appState: state));
    await tester.pump(const Duration(milliseconds: 500));

    // Verify Teacher Overview
    expect(find.text('Teacher Portal'), findsWidgets);
    expect(find.text('FAZULLAH'), findsOneWidget);

    // Navigate to Attendance
    state.navigate('attendance');
    await tester.pumpAndSettle();
    expect(find.text('Class Attendance'), findsOneWidget);

    // Navigate to Messages
    state.navigate('messages');
    await tester.pumpAndSettle();
    expect(
      find.text('Communications with parents, students and staff'),
      findsOneWidget,
    );

    // Navigate to Transport
    state.navigate('transport');
    await tester.pumpAndSettle();
    expect(find.text('Transport & Bus Routes'), findsOneWidget);

    // Navigate to Timetable
    state.navigate('timetable');
    await tester.pumpAndSettle();
    expect(find.text('Class-wise Schedule'), findsOneWidget);

    // Navigate to Homework
    state.navigate('homework-mgmt');
    await tester.pumpAndSettle();
    expect(find.text('Create Homework'), findsWidgets);
  });
}
