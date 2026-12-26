import 'package:flutter/material.dart';
import 'package:jhschool/modules/shared/screens/leave_management_screen.dart';
import 'package:jhschool/modules/teacher/screens/daily_activity_management_screen.dart';
import 'package:jhschool/state/app_state.dart';
import 'screens/attendance_screen.dart';
import 'screens/exam_results_screen.dart';
import 'screens/homework_screen.dart';
import 'screens/student_dashboard_screen.dart';
import 'screens/student_exams_screen.dart';
import 'screens/student_fees_screen.dart';
import 'screens/student_gallery_screen.dart';
import 'screens/student_notices_screen.dart';
import 'screens/student_profile_screen.dart';
import 'screens/student_subjects_screen.dart';
import 'screens/student_teachers_screen.dart';
import 'screens/timetable_screen.dart';

/// Route matcher and screen builder for the Student portal module.
class StudentRouter {
  static const Set<String> customAppBarScreens = {
    'dashboard',
    'profile',
    'daily-activities',
    'results',
    'homework',
    'timetable',
    'attendance',
    'exams',
    'fees',
    'accounting',
    'subject',
    'subjects',
    'notice',
    'notices',
    'events',
    'gallery',
    'teachers',
    'teacher',
    'leave-requests',
    'leave',
  };

  static bool isCustomScreen(String screen) =>
      customAppBarScreens.contains(screen);

  static Widget buildScreen(AppState state, String screen) {
    switch (screen) {
      case 'dashboard':
        return StudentDashboardScreen(state: state);
      case 'profile':
        return StudentProfileScreen(state: state);
      case 'attendance':
        return AttendanceScreen(state: state);
      case 'leave-requests':
      case 'leave':
        return LeaveManagementScreen(state: state);
      case 'homework':
        return HomeworkScreen(state: state);
      case 'timetable':
        return TimetableScreen(state: state);
      case 'results':
        return ExamResultsScreen(state: state);
      case 'exams':
        return StudentExamsScreen(state: state);
      case 'daily-activities':
      case 'daily-activity':
      case 'activity':
        return DailyActivityManagementScreen(state: state);
      case 'accounting':
      case 'fees':
        return StudentFeesScreen(state: state);
      case 'subject':
      case 'subjects':
        return StudentSubjectsScreen(state: state);
      case 'notice':
      case 'notices':
      case 'events':
        return StudentNoticesScreen(state: state);
      case 'gallery':
        return StudentGalleryScreen(state: state);
      case 'teachers':
      case 'teacher':
        return StudentTeachersScreen(state: state);
      default:
        return StudentDashboardScreen(state: state);
    }
  }
}
