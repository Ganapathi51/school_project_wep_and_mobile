import 'package:flutter/material.dart';
import 'package:jhschool/modules/admin/screens/admin_admission_screen.dart';
import 'package:jhschool/modules/admin/screens/admin_events_screen.dart';
import 'package:jhschool/modules/admin/screens/admin_fees_finance_screen.dart';
import 'package:jhschool/modules/admin/screens/admin_incidents_screen.dart';
import 'package:jhschool/modules/admin/screens/admin_property_maintenance_screen.dart';
import 'package:jhschool/modules/shared/screens/leave_management_screen.dart';
import 'package:jhschool/modules/admin/screens/admin_staff_salary_screen.dart';
import 'package:jhschool/modules/admin/screens/admin_qr_attendance_screen.dart';
import 'package:jhschool/modules/admin/screens/admin_teachers_screen.dart';
import 'package:jhschool/modules/student/screens/exam_results_screen.dart';
import 'package:jhschool/modules/student/screens/student_gallery_screen.dart';
import 'package:jhschool/modules/student/screens/student_profile_screen.dart';
import 'package:jhschool/modules/super_admin/screens/admin_settings_screen.dart';
import 'package:jhschool/state/app_state.dart';
import 'screens/daily_activity_management_screen.dart';
import 'screens/homework_management_screen.dart';
import 'screens/teacher_attendance_screen.dart';
import 'screens/teacher_messages_screen.dart';
import 'screens/teacher_overview_screen.dart';
import 'screens/teacher_staff_duties_screen.dart';
import 'screens/teacher_timetable_screen.dart';
import 'screens/teacher_transport_screen.dart';

/// Route guard, custom-appbar matcher, and screen builder for the Teacher module.
class TeacherRouter {
  static const Set<String> blockedScreens = {
    'dashboard',
    'inventory',
    'branch',
    'frontend',
    'admin-students',
    'students',
    'admission',
    'parents',
    'employees',
    'card-management',
    'accounting',
    'reports',
    'settings',
  };

  static const Set<String> customAppBarScreens = {
    'overview',
    'teacher-overview',
    'dashboard',
    'attendance',
    'leave-requests',
    'leave',
    'homework',
    'homework-mgmt',
    'timetable',
    'results',
    'results-list',
    'exams',
    'daily-activities',
    'daily-activity',
    'activity',
    'daily-activity-mgmt',
    'incidents',
    'property-maintenance',
    'staff-salary',
    'messages',
    'chat',
    'transport',
    'staff-duties',
    'admission',
    'gallery',
    'teachers',
    'teacher',
    'profile',
    'admin-profile',
  };

  static String resolveTargetScreen(String screen) =>
      blockedScreens.contains(screen) ? 'overview' : screen;

  static bool isCustomScreen(String screen) =>
      customAppBarScreens.contains(screen);

  static Widget buildScreen(AppState state, String screen) {
    switch (screen) {
      case 'overview':
      case 'teacher-overview':
      case 'dashboard':
        return TeacherOverviewScreen(state: state);
      case 'qr-attendance':
        return AdminQrAttendanceScreen(state: state);
      case 'homework-mgmt':
      case 'homework':
        return HomeworkManagementScreen(state: state);
      case 'daily-activity-mgmt':
      case 'daily-activities':
      case 'activity':
      case 'daily-activity':
        return DailyActivityManagementScreen(state: state);
      case 'incidents':
        return AdminIncidentsScreen(state: state);
      case 'property-maintenance':
        return AdminPropertyMaintenanceScreen(state: state);
      case 'staff-salary':
        return AdminStaffSalaryScreen(state: state);
      case 'results-list':
      case 'results':
      case 'exams':
        return ExamResultsScreen(state: state);
      case 'attendance':
        return TeacherAttendanceScreen(state: state);
      case 'leave-requests':
      case 'leave':
        return LeaveManagementScreen(state: state);
      case 'timetable':
      case 'academic':
        return TeacherTimetableScreen(state: state);
      case 'messages':
      case 'chat':
        return TeacherMessagesScreen(state: state);
      case 'transport':
        return TeacherTransportScreen(state: state);
      case 'staff-duties':
        return TeacherStaffDutiesScreen(state: state);
      case 'teachers':
      case 'teacher':
        return AdminTeachersScreen(state: state);
      case 'events':
      case 'notice':
      case 'notices':
        return AdminEventsScreen(state: state);
      case 'accounting':
      case 'fees':
        return AdminFeesFinanceScreen(state: state);
      case 'admission':
        return AdminAdmissionScreen(state: state);
      case 'gallery':
        return StudentGalleryScreen(state: state);
      case 'contact':
      case 'support':
      case 'settings':
        return AdminSettingsScreen(state: state, isSupportView: true);
      case 'profile':
      case 'admin-profile':
        return StudentProfileScreen(state: state);
      default:
        return TeacherOverviewScreen(state: state);
    }
  }
}
