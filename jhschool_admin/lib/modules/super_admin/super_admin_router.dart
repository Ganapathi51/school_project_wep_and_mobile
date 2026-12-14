import 'package:flutter/material.dart';
import 'package:jhschool_admin/modules/admin/admin_router.dart';
import 'package:jhschool_admin/state/app_state.dart';
import 'screens/admin_branch_screen.dart';
import 'screens/admin_frontend_screen.dart';
import 'screens/admin_settings_screen.dart';
import 'screens/super_admin_dashboard_screen.dart';

/// Route matcher and screen builder for the School Owner (Super Admin) module.
class SuperAdminRouter {
  static bool isCustomScreen(String screen) =>
      AdminRouter.isCustomScreen(screen);

  static Widget buildScreen(AppState state, String screen) {
    switch (screen) {
      case 'dashboard':
        return SuperAdminDashboardScreen(state: state);
      case 'branch':
        return AdminBranchScreen(state: state);
      case 'frontend':
        return AdminFrontendScreen(state: state);
      case 'settings':
        return AdminSettingsScreen(state: state);
      case 'support':
        return AdminSettingsScreen(state: state, isSupportView: true);
      default:
        return AdminRouter.buildScreen(state, screen);
    }
  }
}
