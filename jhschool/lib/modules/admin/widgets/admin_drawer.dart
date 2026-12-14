import 'package:flutter/material.dart';
import 'package:jhschool/models/models.dart';
import 'package:jhschool/state/app_state.dart';
import 'package:jhschool/widgets/drawer_components.dart';
import 'admin_drawer_items.dart';

/// Navigation drawer dedicated to the Branch Principal (Admin) module.
class AdminDrawer extends StatelessWidget {
  final AppState state;

  const AdminDrawer({super.key, required this.state});

  @override
  Widget build(BuildContext context) {
    final admin = state.currentUser as AdminProfile;

    return PortalDrawerShell(
      state: state,
      userName: admin.name,
      roleTitle: admin.roleTitle,
      avatarUrl: admin.avatar,
      scopeBadge: state.hasApiSession
          ? 'Branch: ${state.selectedInstitution.name}'
          : null,
      menuItems: [
        if (!state.hasApiSession)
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
        if (!state.hasApiSession)
          PortalDrawerItem(
            state: state,
            icon: Icons.settings_outlined,
            title: 'Settings',
            screen: 'settings',
            matchScreens: const ['settings', 'support'],
          ),
        if (state.isBranchPrincipal)
          PortalDrawerItem(
            state: state,
            icon: Icons.support_agent_rounded,
            title: 'Help & Support',
            screen: 'support',
            matchScreens: const ['support'],
          ),
        if (!state.hasApiSession)
          PortalDrawerItem(
            state: state,
            icon: Icons.co_present_rounded,
            title: 'Teacher Portal View',
            screen: 'teacher-overview',
            onTap: () {
              Navigator.pop(context);
              state.changeRole(UserRole.teacher);
            },
          ),
      ],
    );
  }
}
