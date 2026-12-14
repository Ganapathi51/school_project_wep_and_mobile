import 'package:flutter/material.dart';
import 'package:jhschool_portal/state/app_state.dart';
import 'package:jhschool_portal/widgets/bottom_nav_scaffold.dart';

/// Bottom navigation bar dedicated to the Student portal module.
class StudentBottomNav extends StatelessWidget {
  final AppState state;

  const StudentBottomNav({super.key, required this.state});

  @override
  Widget build(BuildContext context) {
    return PortalBottomNavBar(
      state: state,
      activeGradient: const [Color(0xFF2563EB), Color(0xFF1D4ED8)],
      activeColor: const Color(0xFF1D4ED8),
      inactiveColor: const Color(0xFF64748B),
      horizontalPadding: 10,
      verticalPadding: 6,
      selectedWidth: 52,
      items: const [
        PortalNavItemConfig(
          icon: Icons.home_rounded,
          label: 'Home',
          screen: 'dashboard',
          matchScreens: ['dashboard'],
        ),
        PortalNavItemConfig(
          icon: Icons.checklist_rtl_rounded,
          label: 'Activity',
          screen: 'daily-activities',
          matchScreens: [
            'daily-activities',
            'daily-activity',
            'activity',
            'daily-activity-mgmt',
          ],
        ),
        PortalNavItemConfig(
          icon: Icons.bar_chart_rounded,
          label: 'Results',
          screen: 'results',
          matchScreens: ['results', 'exams', 'exam-results'],
        ),
        PortalNavItemConfig(
          icon: Icons.menu_book_rounded,
          label: 'Homework',
          screen: 'homework',
          matchScreens: ['homework', 'homework-mgmt'],
        ),
        PortalNavItemConfig(
          icon: Icons.person_rounded,
          label: 'Profile',
          screen: 'profile',
          matchScreens: ['profile', 'student-profile'],
        ),
      ],
    );
  }
}
