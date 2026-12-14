import 'package:flutter/material.dart';
import 'package:jhschool_portal/state/app_state.dart';
import 'package:jhschool_portal/widgets/portal_shell_scaffold.dart';
import 'teacher_router.dart';
import 'widgets/teacher_bottom_nav.dart';
import 'widgets/teacher_drawer.dart';

/// Authenticated navigation shell for the Teacher portal module.
class TeacherShell extends StatelessWidget {
  final AppState state;

  const TeacherShell({super.key, required this.state});

  @override
  Widget build(BuildContext context) {
    return ListenableBuilder(
      listenable: state,
      builder: (context, _) => PortalShellScaffold(
        state: state,
        moduleKey: 'teacher',
        useCustomAppBar: TeacherRouter.isCustomScreen(state.currentScreen),
        drawer: TeacherDrawer(state: state),
        body: TeacherRouter.buildScreen(state, state.currentScreen),
        bottomNavigationBar: TeacherBottomNav(state: state),
      ),
    );
  }
}
