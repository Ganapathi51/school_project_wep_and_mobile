import '../models/models.dart';
import '../state/app_state.dart';

/// Portal modules inside the combined JH Portal (Teacher & Student) app.
enum AppPortalModule { teacher, student }

extension AppPortalModuleMetadata on AppPortalModule {
  String get id => this == AppPortalModule.teacher ? 'teacher' : 'student';

  String get displayName =>
      this == AppPortalModule.teacher ? 'Teacher Portal' : 'Student Portal';

  String get homeScreen =>
      this == AppPortalModule.teacher ? 'overview' : 'dashboard';
}

/// Resolves whether the active session runs in Teacher or Student mode.
AppPortalModule resolvePortalModule(AppState state) {
  return state.currentRole == UserRole.teacher
      ? AppPortalModule.teacher
      : AppPortalModule.student;
}
