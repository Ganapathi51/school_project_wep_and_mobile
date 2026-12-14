import 'package:flutter/material.dart';
import 'package:flutter_screenutil/flutter_screenutil.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:shared_preferences/shared_preferences.dart';
import 'package:jhschool_portal/core/portal_module.dart';
import 'package:jhschool_portal/models/models.dart';
import 'package:jhschool_portal/modules/student/student_module.dart';
import 'package:jhschool_portal/modules/teacher/teacher_module.dart';
import 'package:jhschool_portal/state/app_state.dart';

void main() {
  setUp(() {
    SharedPreferences.setMockInitialValues({});
  });

  testWidgets('TeacherShell and StudentShell render inside JH Portal app', (
    WidgetTester tester,
  ) async {
    tester.view.physicalSize = const Size(1080, 2400);
    tester.view.devicePixelRatio = 2.625;
    addTearDown(() => tester.view.resetPhysicalSize());

    // 1. Teacher shell
    final teacherState = AppState();
    await teacherState.login(UserRole.teacher, 'teacher');
    expect(teacherState.activeModule, AppPortalModule.teacher);

    await tester.pumpWidget(
      ScreenUtilInit(
        designSize: const Size(390, 844),
        builder: (context, child) => MaterialApp(
          home: TeacherShell(state: teacherState),
        ),
      ),
    );
    await tester.pump(const Duration(seconds: 2));
    expect(find.byType(TeacherBottomNav), findsOneWidget);
    expect(find.text('QR Scan'), findsWidgets);

    // 1b. Teacher profile renders TeacherProfileScreen instead of student profile
    teacherState.navigate('profile');
    await tester.pump(const Duration(seconds: 1));
    expect(find.byType(TeacherProfileScreen), findsOneWidget);
    expect(find.text('Teacher Profile'), findsOneWidget);

    // 2. Student shell
    final studentState = AppState();
    await studentState.login(UserRole.student, 'thalha');
    expect(studentState.activeModule, AppPortalModule.student);

    await tester.pumpWidget(
      ScreenUtilInit(
        designSize: const Size(390, 844),
        builder: (context, child) => MaterialApp(
          home: StudentShell(state: studentState),
        ),
      ),
    );
    await tester.pump(const Duration(seconds: 2));
    expect(find.byType(StudentBottomNav), findsOneWidget);
    expect(find.text('THALHA'), findsNWidgets(2));
  });
}
