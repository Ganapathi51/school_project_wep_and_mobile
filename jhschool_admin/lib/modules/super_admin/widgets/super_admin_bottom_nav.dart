import 'package:flutter/material.dart';
import 'package:jhschool_admin/state/app_state.dart';
import 'package:jhschool_admin/widgets/bottom_nav_scaffold.dart';

/// Bottom navigation bar dedicated to the School Owner (Super Admin) module.
class SuperAdminBottomNav extends StatelessWidget {
  final AppState state;

  const SuperAdminBottomNav({super.key, required this.state});

  @override
  Widget build(BuildContext context) {
    return PortalBottomNavBar(
      state: state,
      items: const [
        PortalNavItemConfig(
          icon: Icons.home_rounded,
          label: 'Home',
          screen: 'dashboard',
          matchScreens: ['dashboard'],
        ),
        PortalNavItemConfig(
          icon: Icons.account_balance_rounded,
          label: 'Branches',
          screen: 'branch',
          matchScreens: ['branch', 'institution-select'],
        ),
        PortalNavItemConfig(
          icon: Icons.checklist_rtl_rounded,
          label: 'Activity',
          screen: 'daily-activities',
          matchScreens: ['daily-activities', 'daily-activity', 'activity'],
        ),
        PortalNavItemConfig(
          icon: Icons.bar_chart_rounded,
          label: 'Reports',
          screen: 'reports',
          matchScreens: ['reports'],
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
