import 'package:flutter/material.dart';
import 'package:jhschool_portal/state/app_state.dart';
import 'package:jhschool_portal/widgets/bottom_nav_scaffold.dart';

/// Bottom navigation bar dedicated to the Teacher portal module.
class TeacherBottomNav extends StatelessWidget {
  final AppState state;

  const TeacherBottomNav({super.key, required this.state});

  @override
  Widget build(BuildContext context) {
    return PortalBottomNavBar(
      state: state,
      items: const [
        PortalNavItemConfig(
          icon: Icons.home_rounded,
          label: 'Home',
          screen: 'teacher-overview',
          matchScreens: ['dashboard', 'overview', 'teacher-overview'],
        ),
        PortalNavItemConfig(
          icon: Icons.groups_rounded,
          label: 'Classes',
          screen: 'timetable',
          matchScreens: [
            'classes',
            'timetable',
            'academic',
            'daily-activities',
            'daily-activity',
            'activity',
          ],
        ),
        PortalNavItemConfig(
          icon: Icons.menu_book_rounded,
          label: 'Homework',
          screen: 'homework',
          matchScreens: ['homework', 'homework-mgmt'],
        ),
        PortalNavItemConfig(
          icon: Icons.bar_chart_rounded,
          label: 'Results',
          screen: 'results',
          matchScreens: ['results', 'exam-results', 'results-list'],
        ),
        PortalNavItemConfig(
          icon: Icons.person_rounded,
          label: 'Profile',
          screen: 'profile',
          matchScreens: ['profile', 'admin-profile'],
        ),
      ],
    );
  }
}
