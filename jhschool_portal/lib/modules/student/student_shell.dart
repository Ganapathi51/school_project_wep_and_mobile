import 'package:flutter/material.dart';
import 'package:jhschool_portal/state/app_state.dart';
import 'package:jhschool_portal/widgets/portal_shell_scaffold.dart';
import 'student_router.dart';
import 'widgets/student_bottom_nav.dart';

/// Authenticated navigation shell for the Student portal module.
class StudentShell extends StatelessWidget {
  final AppState state;

  const StudentShell({super.key, required this.state});

  @override
  Widget build(BuildContext context) {
    return ListenableBuilder(
      listenable: state,
      builder: (context, _) => PortalShellScaffold(
        state: state,
        moduleKey: 'student',
        useCustomAppBar: StudentRouter.isCustomScreen(state.currentScreen),
        body: StudentRouter.buildScreen(state, state.currentScreen),
        bottomNavigationBar: StudentBottomNav(state: state),
      ),
    );
  }
}
