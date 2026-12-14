import '../state/app_state.dart';

/// Portal modules inside the standalone JH Admin app (School Owner & Branch Principal).
enum AppPortalModule {
  superAdmin,
  admin,
}

extension AppPortalModuleMetadata on AppPortalModule {
  String get id => this == AppPortalModule.superAdmin ? 'super_admin' : 'admin';

  String get displayName => this == AppPortalModule.superAdmin
      ? 'Super Admin (School Owner)'
      : 'Admin (Branch Principal)';

  String get homeScreen => 'dashboard';
}

/// Resolves whether the active session runs in Super Admin or Branch Admin mode.
AppPortalModule resolvePortalModule(AppState state) {
  return state.isSuperAdmin
      ? AppPortalModule.superAdmin
      : AppPortalModule.admin;
}
