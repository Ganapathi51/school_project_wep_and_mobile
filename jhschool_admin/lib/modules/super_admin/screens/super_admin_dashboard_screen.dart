import 'package:flutter/material.dart';
import 'package:jhschool_admin/modules/admin/screens/admin_dashboard_screen.dart';
import 'package:jhschool_admin/state/app_state.dart';

/// Entry dashboard screen for the School Owner (Super Admin) portal module.
class SuperAdminDashboardScreen extends StatelessWidget {
  final AppState state;

  const SuperAdminDashboardScreen({super.key, required this.state});

  @override
  Widget build(BuildContext context) {
    return AdminDashboardScreen(state: state);
  }
}
