import 'package:flutter/material.dart';
import 'package:jhschool/core/portal_module.dart';
import 'package:jhschool/modules/admin/widgets/admin_drawer.dart';
import 'package:jhschool/modules/super_admin/widgets/super_admin_drawer.dart';
import 'package:jhschool/modules/teacher/widgets/teacher_drawer.dart';
import 'package:jhschool/state/app_state.dart';

export 'package:jhschool/modules/admin/widgets/admin_drawer.dart';
export 'package:jhschool/modules/super_admin/widgets/super_admin_drawer.dart';
export 'package:jhschool/modules/teacher/widgets/teacher_drawer.dart';

/// Role-dispatching drawer wrapper delegating to each module's own drawer.
class AppDrawer extends StatelessWidget {
  final AppState state;

  const AppDrawer({super.key, required this.state});

  @override
  Widget build(BuildContext context) {
    switch (resolvePortalModule(state)) {
      case AppPortalModule.superAdmin:
        return SuperAdminDrawer(state: state);
      case AppPortalModule.admin:
        return AdminDrawer(state: state);
      case AppPortalModule.teacher:
        return TeacherDrawer(state: state);
      case AppPortalModule.student:
        return const SizedBox.shrink();
    }
  }
}
