import 'dart:async';
import 'dart:convert';
import 'package:flutter/material.dart';
import 'package:shared_preferences/shared_preferences.dart';
import '../core/portal_module.dart';
import '../models/models.dart';
import '../data/mock_data.dart';
import '../modules/admin/admin_router.dart';
import '../modules/admin/services/admin_service.dart';
import '../modules/student/services/student_service.dart';
import '../modules/super_admin/services/super_admin_service.dart';
import '../modules/teacher/services/teacher_service.dart';
import '../modules/teacher/teacher_router.dart';
import '../services/api_client.dart';
import '../services/auth_service.dart';
import '../services/notification_sound_service.dart';

class AppState extends ChangeNotifier {
  late final ApiClient _apiClient;
  late final AuthService _authService;
  late final SuperAdminService _superAdminService;
  late final AdminService _adminService;
  late final TeacherService _teacherService;
  late final StudentService _studentService;

  Institution _selectedInstitution = mockInstitutions[0];
  bool _isAuthenticated = false;
  UserRole _currentRole = UserRole.student;
  String _currentScreen = 'splash';
  String _savedUsername = '';
  AuthUser? _authUser;
  String? _authToken;
  final List<NotificationItem> _notifications = List.from(mockNotifications);
  NotificationSoundSettings _soundSettings = const NotificationSoundSettings();
  final Set<String> _seenNotificationIds = <String>{};
  bool _hasSyncedNotificationsOnce = false;
  Timer? _notificationPollTimer;

  AppState({
    ApiClient? apiClient,
    AuthService? authService,
    SuperAdminService? superAdminService,
    AdminService? adminService,
    TeacherService? teacherService,
    StudentService? studentService,
  }) {
    _apiClient = apiClient ?? ApiClient();
    _apiClient.onUnauthorized = () {
      logout(callApi: false);
    };
    _authService = authService ?? AuthService(_apiClient);
    _adminService = adminService ?? AdminService(_apiClient);
    _superAdminService =
        superAdminService ??
        SuperAdminService(_apiClient, adminService: _adminService);
    _teacherService = teacherService ?? TeacherService(_apiClient);
    _studentService = studentService ?? StudentService(_apiClient);
  }

  DailyInspiration _dailyInspiration = const DailyInspiration(
    arabic: 'طَلَبُ الْعِلْمِ فَرِيْضَةٌ عَلَى كُلِّ مُسْلِمٍ',
    english: 'Seeking knowledge is a mandatory obligation upon every Muslim.',
    tamil: 'கல்வியைத் தேடுவது ஒவ்வொரு முஸ்லிமின் மீதும் கடமையாகும்.',
    source: 'Sunan Ibn Majah (224)',
  );

  ApiClient get apiClient => _apiClient;
  AuthService get authService => _authService;
  SuperAdminService get superAdminService => _superAdminService;
  AdminService get adminService => _adminService;
  TeacherService get teacherService => _teacherService;
  StudentService get studentService => _studentService;
  AppPortalModule get activeModule => resolvePortalModule(this);
  bool get hasApiSession => _authToken != null && _authToken!.isNotEmpty;
  Institution get selectedInstitution => _selectedInstitution;
  bool get isAuthenticated => _isAuthenticated;
  UserRole get currentRole => _currentRole;
  String get currentScreen => _currentScreen;
  String get savedUsername => _savedUsername;
  AuthUser? get authUser => _authUser;
  String? get authToken => _authToken;
  bool get isSuperAdmin => _authUser?.isSuperAdmin ?? false;
  bool get isBranchPrincipal =>
      _authUser != null && _currentRole == UserRole.admin && !isSuperAdmin;
  String get activeBranchId {
    final user = _authUser;
    if (user != null && !user.isSuperAdmin && user.branchId != 'all') {
      return user.branchId;
    }
    return _selectedInstitution.branchId;
  }

  List<NotificationItem> get notifications => _notifications;
  NotificationSoundSettings get soundSettings => _soundSettings;
  DailyInspiration get dailyInspiration => _dailyInspiration;

  int get unreadNotificationsCount =>
      _notifications.where((n) => !n.isRead).length;

  void startNotificationPolling({Duration interval = const Duration(seconds: 20)}) {
    _notificationPollTimer?.cancel();
    _notificationPollTimer = Timer.periodic(interval, (_) {
      if (_isAuthenticated && hasApiSession) {
        refreshNotifications();
      }
    });
  }

  void stopNotificationPolling() {
    _notificationPollTimer?.cancel();
    _notificationPollTimer = null;
  }

  @override
  void dispose() {
    stopNotificationPolling();
    super.dispose();
  }

  Institution _institutionByIdOrBranch(String? idOrBranch) {
    if (idOrBranch == null || idOrBranch.isEmpty) return mockInstitutions[0];
    return mockInstitutions.firstWhere(
      (i) => i.id == idOrBranch || i.branchId == idOrBranch,
      orElse: () => mockInstitutions[0],
    );
  }

  /// Loads saved user session from local storage on app startup and validates token if present.
  Future<void> loadSession() async {
    _soundSettings = await NotificationSoundService.instance.loadLocal();
    try {
      final prefs = await SharedPreferences.getInstance();
      final savedToken = prefs.getString('auth_token');
      final savedUserJson = prefs.getString('auth_user');
      final instId = prefs.getString('institution_id') ?? 'jh-school';
      _selectedInstitution = _institutionByIdOrBranch(instId);

      if (savedToken != null && savedToken.isNotEmpty) {
        _authToken = savedToken;
        _apiClient.setToken(savedToken);

        if (savedUserJson != null && savedUserJson.isNotEmpty) {
          final decoded = jsonDecode(savedUserJson);
          if (decoded is Map<String, dynamic>) {
            final cachedUser = AuthUser.fromJson(decoded);
            _authUser = cachedUser;
            _currentRole = cachedUser.role;
            _savedUsername = cachedUser.displayName;
            if (!cachedUser.isSuperAdmin && cachedUser.branchId != 'all') {
              _selectedInstitution = _institutionByIdOrBranch(
                cachedUser.branchId,
              );
            }
          }
        } else {
          final roleStr = prefs.getString('user_role') ?? 'student';
          _currentRole = UserRole.values.firstWhere(
            (r) => r.name == roleStr,
            orElse: () => UserRole.student,
          );
          _savedUsername = prefs.getString('username') ?? '';
        }

        _isAuthenticated = true;
        notifyListeners();

        try {
          final freshUser = await _authService.me();
          _authUser = freshUser;
          _currentRole = freshUser.role;
          _savedUsername = freshUser.displayName;
          if (!freshUser.isSuperAdmin && freshUser.branchId != 'all') {
            _selectedInstitution = _institutionByIdOrBranch(freshUser.branchId);
            await prefs.setString('institution_id', _selectedInstitution.id);
          }
          await prefs.setString('auth_user', jsonEncode(freshUser.toJson()));
          await prefs.setString('user_role', freshUser.role.name);
          await prefs.setString('username', freshUser.displayName);
          notifyListeners();
          loadNotificationSoundSettings();
          refreshNotifications();
        } on ApiException catch (e) {
          if (e.statusCode == 401 || e.statusCode == 403) {
            await logout(callApi: false);
          }
        } catch (e) {
          debugPrint('Error validating saved token: $e');
        }
        return;
      }

      final isAuth = prefs.getBool('is_authenticated') ?? false;
      if (isAuth) {
        _isAuthenticated = true;
        _savedUsername = prefs.getString('username') ?? '';

        final roleStr = prefs.getString('user_role') ?? 'student';
        _currentRole = UserRole.values.firstWhere(
          (r) => r.name == roleStr,
          orElse: () => UserRole.student,
        );

        notifyListeners();
      }
    } catch (e) {
      debugPrint('Error loading saved session: $e');
    }
  }

  dynamic get currentUser {
    switch (_currentRole) {
      case UserRole.student:
        if (_authUser != null) {
          return StudentProfile(
            id: _authUser!.studentId ?? '${_authUser!.id}',
            name: _authUser!.displayName,
            gender: mockStudentThalha.gender,
            avatar: mockStudentThalha.avatar,
            attendanceRate: mockStudentThalha.attendanceRate,
            attendanceStatus: mockStudentThalha.attendanceStatus,
            registerNo: _authUser!.studentId ?? mockStudentThalha.registerNo,
            admissionDate: mockStudentThalha.admissionDate,
            branch: _selectedInstitution.name,
            className: mockStudentThalha.className,
            section: mockStudentThalha.section,
            category: mockStudentThalha.category,
            feesGroup: mockStudentThalha.feesGroup,
            bloodGroup: mockStudentThalha.bloodGroup,
            dateOfBirth: mockStudentThalha.dateOfBirth,
            religionCaste: mockStudentThalha.religionCaste,
            mobileNo: mockStudentThalha.mobileNo,
            email: _authUser!.email,
            permanentAddress: mockStudentThalha.permanentAddress,
            parentName: mockStudentThalha.parentName,
            parentContact: mockStudentThalha.parentContact,
            rollNo: mockStudentThalha.rollNo,
          );
        }
        return mockStudentThalha;
      case UserRole.teacher:
        if (_authUser != null) {
          return TeacherProfile(
            id: _authUser!.employeeId ?? '${_authUser!.id}',
            name: _authUser!.displayName,
            employeeId: _authUser!.employeeId ?? 'EMP',
            designation: 'Teacher',
            classAssigned: 'Assigned',
            sectionAssigned: 'A',
            mobileNo: mockTeacherFazullah.mobileNo,
            email: _authUser!.email,
            institution: _selectedInstitution.name,
            avatar: mockTeacherFazullah.avatar,
            subjects: mockTeacherFazullah.subjects,
          );
        }
        return mockTeacherFazullah;
      case UserRole.admin:
        if (_authUser != null) {
          return AdminProfile(
            name: _authUser!.displayName,
            roleTitle: _authUser!.isSuperAdmin
                ? 'School Owner (Super Admin)'
                : 'Branch Principal',
            email: _authUser!.email,
            phone: mockAdminBasheer.phone,
            avatar: mockAdminBasheer.avatar,
          );
        }
        return mockAdminBasheer;
    }
  }

  void updateDailyInspiration({
    required String arabic,
    required String english,
    String? tamil,
    required String source,
  }) {
    _dailyInspiration = DailyInspiration(
      arabic: arabic,
      english: english,
      tamil: tamil,
      source: source,
    );
    notifyListeners();
  }

  void selectInstitution(Institution institution) {
    _selectedInstitution = institution;
    _currentScreen = 'login';
    notifyListeners();
  }

  /// Sets the currently active institution without navigating away, persisting the choice.
  void setSelectedInstitution(Institution institution) {
    _selectedInstitution = institution;
    notifyListeners();

    try {
      SharedPreferences.getInstance()
          .then((prefs) {
            prefs.setString('institution_id', institution.id);
          })
          .catchError((_) {});
    } catch (_) {}
  }

  /// Authenticates against the backend API and stores the session token when [rememberMe] is true.
  Future<AuthUser> loginWithCredentials({
    required String email,
    required String password,
    bool rememberMe = true,
  }) async {
    final result = await _authService.login(email: email, password: password);
    final user = result.user;

    _authToken = result.token;
    _authUser = user;
    _currentRole = user.role;
    _isAuthenticated = true;
    _savedUsername = user.displayName;
    if (!user.isSuperAdmin && user.branchId != 'all') {
      _selectedInstitution = _institutionByIdOrBranch(user.branchId);
    }
    _currentScreen = _currentRole == UserRole.teacher
        ? 'overview'
        : 'dashboard';
    _hasSyncedNotificationsOnce = false;
    _seenNotificationIds.clear();
    notifyListeners();
    loadNotificationSoundSettings();
    refreshNotifications();

    try {
      final prefs = await SharedPreferences.getInstance();
      if (rememberMe) {
        await prefs.setBool('is_authenticated', true);
        await prefs.setString('auth_token', result.token);
        await prefs.setString('auth_user', jsonEncode(user.toJson()));
        await prefs.setString('user_role', user.role.name);
        await prefs.setString('institution_id', _selectedInstitution.id);
        await prefs.setString('username', user.displayName);
      } else {
        await prefs.remove('is_authenticated');
        await prefs.remove('auth_token');
        await prefs.remove('auth_user');
        await prefs.remove('user_role');
        await prefs.remove('username');
      }
    } catch (e) {
      debugPrint('Error saving API session: $e');
    }

    return user;
  }

  /// Logs in the user locally (used for offline/widget tests) and permanently stores the session.
  Future<void> login(UserRole role, String username) async {
    _currentRole = role;
    _isAuthenticated = true;
    _savedUsername = username;
    _currentScreen = role == UserRole.teacher ? 'overview' : 'dashboard';
    notifyListeners();

    try {
      final prefs = await SharedPreferences.getInstance();
      await prefs.setBool('is_authenticated', true);
      await prefs.setString('user_role', role.name);
      await prefs.setString('institution_id', _selectedInstitution.id);
      await prefs.setString('username', username);
    } catch (e) {
      debugPrint('Error saving session: $e');
    }
  }

  /// Logs out the user, clears the session, and returns to the login screen.
  Future<void> logout({bool callApi = true}) async {
    if (callApi && _authToken != null) {
      try {
        await _authService.logout();
      } catch (e) {
        debugPrint('Error calling logout API: $e');
      }
    }

    stopNotificationPolling();
    _authToken = null;
    _authUser = null;
    _apiClient.setToken(null);
    _isAuthenticated = false;
    _savedUsername = '';
    _currentScreen = 'login';
    _hasSyncedNotificationsOnce = false;
    _seenNotificationIds.clear();
    notifyListeners();

    try {
      final prefs = await SharedPreferences.getInstance();
      await prefs.remove('is_authenticated');
      await prefs.remove('auth_token');
      await prefs.remove('auth_user');
      await prefs.remove('user_role');
      await prefs.remove('username');
    } catch (e) {
      debugPrint('Error clearing session: $e');
    }
  }

  void switchInstitution() {
    if (hasApiSession && !isSuperAdmin) return;
    _currentScreen = 'institution-select';
    notifyListeners();
  }

  void changeRole(UserRole role) {
    if (hasApiSession) return;
    _currentRole = role;
    _currentScreen = role == UserRole.teacher ? 'overview' : 'dashboard';
    notifyListeners();

    SharedPreferences.getInstance()
        .then((prefs) {
          prefs.setString('user_role', role.name);
        })
        .catchError((_) {});
  }

  void navigate(String screen) {
    // Module-level route guards
    switch (activeModule) {
      case AppPortalModule.admin:
        _currentScreen = AdminRouter.resolveTargetScreen(this, screen);
        break;
      case AppPortalModule.teacher:
        _currentScreen = TeacherRouter.resolveTargetScreen(screen);
        break;
      case AppPortalModule.superAdmin:
      case AppPortalModule.student:
        _currentScreen = screen;
        break;
    }
    notifyListeners();
  }

  Future<void> markNotificationRead(String id) async {
    final idx = _notifications.indexWhere((n) => n.id == id);
    if (idx != -1) {
      _notifications[idx].isRead = true;
      notifyListeners();
    }
    if (hasApiSession) {
      try {
        await _apiClient.post('/notifications/${Uri.encodeComponent(id)}/read');
      } catch (_) {}
    }
  }

  Future<void> clearAllNotifications() async {
    _notifications.clear();
    notifyListeners();
    if (hasApiSession) {
      try {
        await _apiClient.delete('/notifications');
      } catch (_) {}
    }
  }

  Future<void> loadNotificationSoundSettings() async {
    final local = await NotificationSoundService.instance.loadLocal();
    _soundSettings = local;
    if (!hasApiSession) {
      notifyListeners();
      return;
    }
    try {
      final data = await _apiClient.get('/notifications/sound-settings');
      final raw = data['settings'];
      if (raw is Map<String, dynamic>) {
        final serverCfg = NotificationSoundSettings.fromJson(raw);
        // Preserve native file path if user uploaded from this device when data URI was large.
        _soundSettings = serverCfg.customSoundPath.isEmpty &&
                local.customSoundPath.isNotEmpty &&
                serverCfg.customSoundName == local.customSoundName
            ? serverCfg.copyWith(customSoundPath: local.customSoundPath)
            : serverCfg;
        await NotificationSoundService.instance.saveLocal(_soundSettings);
        notifyListeners();
      }
    } catch (_) {}
  }

  Future<void> updateNotificationSoundSettings(
    NotificationSoundSettings next, {
    bool applyAsDefault = false,
  }) async {
    _soundSettings = next;
    notifyListeners();
    await NotificationSoundService.instance.saveLocal(next);
    if (hasApiSession) {
      try {
        final body = next.toJson(applyAsDefault: applyAsDefault)
          ..remove('customSoundPath');
        final data = await _apiClient.put(
          '/notifications/sound-settings',
          body: body,
        );
        final raw = data['settings'];
        if (raw is Map<String, dynamic>) {
          final merged = NotificationSoundSettings.fromJson(raw).copyWith(
            customSoundPath: next.customSoundPath,
          );
          _soundSettings = merged;
          await NotificationSoundService.instance.saveLocal(merged);
          notifyListeners();
        }
      } catch (_) {}
    }
  }

  Future<NotificationSoundSettings?> pickCustomNotificationSound({
    bool applyAsDefault = false,
  }) async {
    final updated = await NotificationSoundService.instance.pickCustomAudioFile(
      _soundSettings,
    );
    if (updated == null) return null;
    await updateNotificationSoundSettings(updated, applyAsDefault: applyAsDefault);
    await testNotificationSound(updated);
    return updated;
  }

  Future<void> testNotificationSound([NotificationSoundSettings? preview]) async {
    final target = preview ?? _soundSettings;
    await NotificationSoundService.instance.playForNotification(
      target,
      overridePreset: target.soundPreset,
      forcePreview: true,
    );
  }

  Future<void> refreshNotifications() async {
    if (!hasApiSession) return;
    try {
      final data = await _apiClient.get('/notifications');
      final items = ((data['notifications'] as List?) ?? const [])
          .whereType<Map<String, dynamic>>()
          .toList();
      final mappedItems = items.map((item) {
        final rawType = (item['type'] ?? '').toString().toLowerCase();
        final mappedType = rawType == 'homework' ||
                rawType == 'exam' ||
                rawType == 'fee' ||
                rawType == 'meeting' ||
                rawType == 'notice'
            ? rawType
            : (rawType.contains('homework')
                ? 'homework'
                : rawType.contains('exam')
                    ? 'exam'
                    : rawType.contains('fee') || rawType.contains('pay')
                        ? 'fee'
                        : rawType.contains('meet') || rawType.contains('pta')
                            ? 'meeting'
                            : 'notice');
        return NotificationItem(
          id: (item['id'] ?? '').toString(),
          title: (item['title'] ?? 'School Notification').toString(),
          message: (item['message'] ?? '').toString(),
          time: (item['time'] ?? 'Just now').toString(),
          type: mappedType,
          category: (item['category'] ?? 'general').toString(),
          soundPreset: (item['soundPreset'] ?? '').toString(),
          customSoundName: (item['customSoundName'] ?? '').toString(),
          isRead: item['isRead'] == true || item['isRead'] == 1,
        );
      }).toList();

      if (_hasSyncedNotificationsOnce) {
        final newlyArrivedHomework = mappedItems.where(
          (n) =>
              n.type == 'homework' &&
              !n.isRead &&
              !_seenNotificationIds.contains(n.id),
        );
        if (newlyArrivedHomework.isNotEmpty) {
          unawaited(
            NotificationSoundService.instance.playForNotification(_soundSettings),
          );
        }
      }
      for (final n in mappedItems) {
        if (n.id.isNotEmpty) _seenNotificationIds.add(n.id);
      }
      _hasSyncedNotificationsOnce = true;

      _notifications
        ..clear()
        ..addAll(mappedItems);
      notifyListeners();
    } catch (_) {}
  }
}
