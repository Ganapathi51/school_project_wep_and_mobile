import '../models/models.dart';
import '../state/app_state.dart';

/// Top-level portal modules splitting the JH School mobile app by role.
enum AppPortalModule {
  superAdmin,
  admin,
  teacher,
  student,
}

extension AppPortalModuleMetadata on AppPortalModule {
  String get id {
    switch (this) {
      case AppPortalModule.superAdmin:
        return 'super_admin';
      case AppPortalModule.admin:
        return 'admin';
      case AppPortalModule.teacher:
        return 'teacher';
      case AppPortalModule.student:
        return 'student';
    }
  }

  String get displayName {
    switch (this) {
      case AppPortalModule.superAdmin:
        return 'Super Admin (School Owner)';
      case AppPortalModule.admin:
        return 'Admin (Branch Principal)';
      case AppPortalModule.teacher:
        return 'Teacher Portal';
      case AppPortalModule.student:
        return 'Student Portal';
    }
  }

  String get homeScreen =>
      this == AppPortalModule.teacher ? 'overview' : 'dashboard';
}

/// Resolves the active [AppPortalModule] for the current [AppState].
AppPortalModule resolvePortalModule(AppState state) {
  switch (state.currentRole) {
    case UserRole.student:
      return AppPortalModule.student;
    case UserRole.teacher:
      return AppPortalModule.teacher;
    case UserRole.admin:
      return state.isSuperAdmin
          ? AppPortalModule.superAdmin
          : AppPortalModule.admin;
  }
}
