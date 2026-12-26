import 'package:flutter/material.dart';
import 'package:jhschool/models/models.dart';
import 'package:jhschool/state/app_state.dart';
import 'package:jhschool/widgets/drawer_components.dart';

/// Navigation drawer dedicated to the Teacher portal module.
class TeacherDrawer extends StatelessWidget {
  final AppState state;

  const TeacherDrawer({super.key, required this.state});

  @override
  Widget build(BuildContext context) {
    final teacher = state.currentUser as TeacherProfile;

    return PortalDrawerShell(
      state: state,
      userName: teacher.name,
      roleTitle: teacher.designation,
      avatarUrl: teacher.avatar,
      scopeBadge: state.hasApiSession
          ? 'Campus: ${state.selectedInstitution.name}'
          : null,
      menuItems: [
        PortalDrawerItem(
          state: state,
          icon: Icons.dashboard_rounded,
          title: 'Dashboard',
          screen: 'teacher-overview',
          matchScreens: const ['overview', 'teacher-overview', 'dashboard'],
        ),
        PortalDrawerItem(
          state: state,
          icon: Icons.qr_code_scanner_rounded,
          title: 'QR Attendance',
          screen: 'qr-attendance',
        ),
        PortalDrawerItem(
          state: state,
          icon: Icons.event_available_rounded,
          title: 'Attendance',
          screen: 'attendance',
        ),
        PortalDrawerItem(
          state: state,
          icon: Icons.event_note_rounded,
          title: 'Leave Requests',
          screen: 'leave-requests',
          matchScreens: const ['leave-requests', 'leave'],
        ),
        PortalDrawerItem(
          state: state,
          icon: Icons.book_outlined,
          title: 'Homework',
          screen: 'homework-mgmt',
          matchScreens: const ['homework', 'homework-mgmt'],
        ),
        PortalDrawerItem(
          state: state,
          icon: Icons.calendar_month_rounded,
          title: 'Timetable',
          screen: 'timetable',
          matchScreens: const ['timetable', 'academic'],
        ),
        PortalDrawerItem(
          state: state,
          icon: Icons.workspace_premium_outlined,
          title: 'Exam Results',
          screen: 'results-list',
          matchScreens: const ['results', 'results-list', 'exams'],
        ),
        PortalDrawerItem(
          state: state,
          icon: Icons.checklist_rtl_rounded,
          title: 'Daily Activities',
          screen: 'daily-activities',
          matchScreens: const [
            'daily-activities',
            'daily-activity',
            'activity',
            'daily-activity-mgmt',
          ],
        ),
        PortalDrawerItem(
          state: state,
          icon: Icons.chat_rounded,
          title: 'Messages',
          screen: 'messages',
          matchScreens: const ['messages', 'chat'],
        ),
        PortalDrawerItem(
          state: state,
          icon: Icons.directions_bus_rounded,
          title: 'Transport',
          screen: 'transport',
        ),
        PortalDrawerItem(
          state: state,
          icon: Icons.task_alt_rounded,
          title: 'Staff Duties',
          screen: 'staff-duties',
        ),
        PortalDrawerItem(
          state: state,
          icon: Icons.warning_amber_rounded,
          title: 'Incident / Behaviour',
          screen: 'incidents',
        ),
        PortalDrawerItem(
          state: state,
          icon: Icons.build_rounded,
          title: 'Property Maintenance',
          screen: 'property-maintenance',
        ),
        PortalDrawerItem(
          state: state,
          icon: Icons.payments_rounded,
          title: 'My Salary / Payslips',
          screen: 'staff-salary',
        ),
        PortalDrawerItem(
          state: state,
          icon: Icons.event_note_rounded,
          title: 'Events & Notice',
          screen: 'events',
          matchScreens: const ['events', 'notice', 'notices'],
        ),
        if (!state.hasApiSession)
          PortalDrawerItem(
            state: state,
            icon: Icons.admin_panel_settings_rounded,
            title: 'Admin Portal',
            screen: 'dashboard',
            onTap: () {
              Navigator.pop(context);
              state.changeRole(UserRole.admin);
            },
          ),
      ],
    );
  }
}
