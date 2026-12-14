import 'package:flutter/material.dart';
import 'package:jhschool_admin/core/portal_module.dart';
import 'package:jhschool_admin/modules/admin/widgets/admin_drawer.dart';
import 'package:jhschool_admin/modules/super_admin/widgets/super_admin_drawer.dart';
import 'package:jhschool_admin/state/app_state.dart';

export 'package:jhschool_admin/modules/admin/widgets/admin_drawer.dart';
export 'package:jhschool_admin/modules/super_admin/widgets/super_admin_drawer.dart';

/// Role-dispatching drawer wrapper for Super Admin and Branch Admin.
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
    }
  }
}
