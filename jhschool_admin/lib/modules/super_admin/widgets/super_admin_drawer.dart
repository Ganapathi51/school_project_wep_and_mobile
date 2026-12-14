import 'package:flutter/material.dart';
import 'package:jhschool_admin/models/models.dart';
import 'package:jhschool_admin/modules/admin/widgets/admin_drawer_items.dart';
import 'package:jhschool_admin/state/app_state.dart';
import 'package:jhschool_admin/widgets/drawer_components.dart';

/// Navigation drawer dedicated to the School Owner (Super Admin) module.
class SuperAdminDrawer extends StatelessWidget {
  final AppState state;

  const SuperAdminDrawer({super.key, required this.state});

  @override
  Widget build(BuildContext context) {
    final owner = state.currentUser as AdminProfile;

    return PortalDrawerShell(
      state: state,
      userName: owner.name,
      roleTitle: owner.roleTitle,
      avatarUrl: owner.avatar,
      scopeBadge: state.hasApiSession ? 'All Branches • Full Access' : null,
      menuItems: [
        PortalDrawerItem(
          state: state,
          icon: Icons.account_balance_rounded,
          title: 'Branch',
          screen: 'branch',
          matchScreens: const ['branch', 'institution-select'],
        ),
        PortalDrawerItem(
          state: state,
          icon: Icons.language_rounded,
          title: 'Frontend',
          screen: 'frontend',
          matchScreens: const ['frontend'],
        ),
        ...buildCampusOperationsDrawerItems(state),
        PortalDrawerItem(
          state: state,
          icon: Icons.settings_outlined,
          title: 'Settings',
          screen: 'settings',
          matchScreens: const ['settings', 'support'],
        ),
      ],
    );
  }
}
