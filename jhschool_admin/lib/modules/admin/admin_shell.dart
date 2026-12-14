import 'package:flutter/material.dart';
import 'package:jhschool_admin/state/app_state.dart';
import 'package:jhschool_admin/widgets/portal_shell_scaffold.dart';
import 'admin_router.dart';
import 'widgets/admin_bottom_nav.dart';
import 'widgets/admin_drawer.dart';

/// Authenticated navigation shell for the Admin (Branch Principal) portal module.
class AdminShell extends StatelessWidget {
  final AppState state;

  const AdminShell({super.key, required this.state});

  @override
  Widget build(BuildContext context) {
    return PortalShellScaffold(
      state: state,
      moduleKey: 'admin',
      useCustomAppBar: AdminRouter.isCustomScreen(state.currentScreen),
      drawer: AdminDrawer(state: state),
      body: AdminRouter.buildScreen(state, state.currentScreen),
      bottomNavigationBar: AdminBottomNav(state: state),
    );
  }
}
