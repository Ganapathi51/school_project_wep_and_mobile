import 'package:flutter/material.dart';
import 'package:jhschool_portal/core/portal_module.dart';
import 'package:jhschool_portal/modules/teacher/widgets/teacher_drawer.dart';
import 'package:jhschool_portal/state/app_state.dart';

export 'package:jhschool_portal/modules/teacher/widgets/teacher_drawer.dart';

/// Drawer wrapper delegating to TeacherDrawer when signed in as Teacher.
class AppDrawer extends StatelessWidget {
  final AppState state;

  const AppDrawer({super.key, required this.state});

  @override
  Widget build(BuildContext context) {
    return resolvePortalModule(state) == AppPortalModule.teacher
        ? TeacherDrawer(state: state)
        : const SizedBox.shrink();
  }
}
