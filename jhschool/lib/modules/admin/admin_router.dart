import 'package:flutter/material.dart';
import 'package:jhschool/modules/super_admin/screens/admin_branch_screen.dart';
import 'package:jhschool/modules/super_admin/screens/admin_frontend_screen.dart';
import 'package:jhschool/modules/super_admin/screens/admin_settings_screen.dart';
import 'package:jhschool/state/app_state.dart';
import 'screens/admin_academic_screen.dart';
import 'screens/admin_admission_screen.dart';
import 'screens/admin_attendance_screen.dart';
import 'screens/admin_card_management_screen.dart';
import 'screens/admin_certificates_screen.dart';
import 'screens/admin_daily_activities_screen.dart';
import 'screens/admin_dashboard_screen.dart';
import 'screens/admin_documents_screen.dart';
import 'screens/admin_employee_screen.dart';
import 'screens/admin_events_screen.dart';
import 'screens/admin_exam_master_screen.dart';
import 'screens/admin_fees_finance_screen.dart';
import 'screens/admin_homework_screen.dart';
import 'screens/admin_incidents_screen.dart';
import 'screens/admin_property_maintenance_screen.dart';
import 'package:jhschool/modules/shared/screens/leave_management_screen.dart';
import 'screens/admin_staff_admission_screen.dart';
import 'screens/admin_staff_salary_screen.dart';
import 'screens/admin_inventory_screen.dart';
import 'screens/admin_office_accounting_screen.dart';
import 'screens/admin_online_exam_screen.dart';
import 'screens/admin_parents_screen.dart';
import 'screens/admin_profile_screen.dart';
import 'screens/admin_qr_attendance_screen.dart';
import 'screens/admin_reports_screen.dart';
import 'screens/admin_results_screen.dart';
import 'screens/admin_students_screen.dart';
import 'screens/admin_supervision_screen.dart';
import 'screens/admin_teachers_screen.dart';

/// Route guard, custom-appbar matcher, and screen builder for the Admin (Branch Principal) module.
class AdminRouter {
  static const Set<String> ownerOnlyScreens = {
    'branch',
    'settings',
    'institution-select',
  };

  static const Set<String> customAppBarScreens = {
    'dashboard',
    'branch',
    'frontend',
    'admission',
    'admin-students',
    'students',
    'parents',
    'employee',
    'teachers',
    'teacher',
    'card-management',
    'certificates',
    'academic',
    'subjects',
    'homework',
    'exam-master',
    'exams',
    'online-exam',
    'supervision',
    'transport',
    'daily-activities',
    'daily-activity',
    'activity',
    'incidents',
    'property-maintenance',
    'staff-admission',
    'staff-salary',
    'attendance',
    'qr-attendance',
    'leave-requests',
    'leave',
    'events',
    'student-accounting',
    'office-accounting',
    'inventory',
    'fees',
    'accounting',
    'finance',
    'reports',
    'documents',
    'settings',
    'support',
    'results',
    'profile',
  };

  static String resolveTargetScreen(AppState state, String screen) {
    if (state.hasApiSession && !state.isSuperAdmin && ownerOnlyScreens.contains(screen)) {
      return 'dashboard';
    }
    return screen;
  }

  static bool isCustomScreen(String screen) =>
      customAppBarScreens.contains(screen);

  static Widget buildScreen(AppState state, String screen) {
    switch (screen) {
      case 'dashboard':
        return AdminDashboardScreen(state: state);
      case 'branch':
        if (state.hasApiSession && !state.isSuperAdmin) {
          return AdminDashboardScreen(state: state);
        }
        return AdminBranchScreen(state: state);
      case 'frontend':
        return AdminFrontendScreen(state: state);
      case 'admission':
        return AdminAdmissionScreen(state: state);
      case 'admin-students':
      case 'students':
        return AdminStudentsScreen(state: state);
      case 'parents':
        return AdminParentsScreen(state: state);
      case 'employee':
        return AdminEmployeeScreen(state: state);
      case 'teachers':
      case 'teacher':
        return AdminTeachersScreen(state: state);
      case 'card-management':
        return AdminCardManagementScreen(state: state);
      case 'certificates':
        return AdminCertificatesScreen(state: state);
      case 'academic':
      case 'subjects':
        return AdminAcademicScreen(state: state);
      case 'homework':
      case 'homework-mgmt':
        return AdminHomeworkScreen(state: state);
      case 'exam-master':
      case 'exams':
        return AdminExamMasterScreen(state: state);
      case 'online-exam':
        return AdminOnlineExamScreen(state: state);
      case 'supervision':
        return AdminSupervisionScreen(state: state);
      case 'transport':
        return AdminSupervisionScreen(state: state, initialTab: 1);
      case 'daily-activities':
      case 'daily-activity':
      case 'activity':
        return AdminDailyActivitiesScreen(state: state);
      case 'incidents':
        return AdminIncidentsScreen(state: state);
      case 'property-maintenance':
        return AdminPropertyMaintenanceScreen(state: state);
      case 'staff-admission':
        return AdminStaffAdmissionScreen(state: state);
      case 'staff-salary':
        return AdminStaffSalaryScreen(state: state);
      case 'attendance':
        return AdminAttendanceScreen(state: state);
      case 'leave-requests':
      case 'leave':
        return LeaveManagementScreen(state: state);
      case 'qr-attendance':
        return AdminQrAttendanceScreen(state: state);
      case 'events':
        return AdminEventsScreen(state: state);
      case 'student-accounting':
      case 'fees':
      case 'finance':
        return AdminFeesFinanceScreen(state: state);
      case 'office-accounting':
      case 'accounting':
        return AdminOfficeAccountingScreen(state: state);
      case 'inventory':
        return AdminInventoryScreen(state: state);
      case 'reports':
        return AdminReportsScreen(state: state);
      case 'documents':
        return AdminDocumentsScreen(state: state);
      case 'settings':
        if (state.hasApiSession && !state.isSuperAdmin) {
          return AdminSettingsScreen(state: state, isSupportView: true);
        }
        return AdminSettingsScreen(state: state);
      case 'support':
        return AdminSettingsScreen(state: state, isSupportView: true);
      case 'results':
      case 'exam-results':
      case 'results-list':
        return AdminResultsScreen(state: state);
      case 'profile':
      case 'admin-profile':
        return AdminProfileScreen(state: state);
      default:
        return AdminDashboardScreen(state: state);
    }
  }
}
