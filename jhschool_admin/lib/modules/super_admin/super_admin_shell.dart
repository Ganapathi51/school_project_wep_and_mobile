import 'package:flutter/material.dart';
import 'package:jhschool_admin/state/app_state.dart';
import 'package:jhschool_admin/widgets/portal_shell_scaffold.dart';
import 'super_admin_router.dart';
import 'widgets/super_admin_bottom_nav.dart';
import 'widgets/super_admin_drawer.dart';

/// Authenticated navigation shell for the School Owner (Super Admin) module.
class SuperAdminShell extends StatelessWidget {
  final AppState state;

  const SuperAdminShell({super.key, required this.state});

  @override
  Widget build(BuildContext context) {
    return PortalShellScaffold(
      state: state,
      moduleKey: 'super_admin',
      useCustomAppBar: SuperAdminRouter.isCustomScreen(state.currentScreen),
      drawer: SuperAdminDrawer(state: state),
      body: SuperAdminRouter.buildScreen(state, state.currentScreen),
      bottomNavigationBar: SuperAdminBottomNav(state: state),
    );
  }
}
