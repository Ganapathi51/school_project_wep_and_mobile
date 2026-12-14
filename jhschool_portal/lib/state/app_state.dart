import 'dart:convert';
import 'package:flutter/material.dart';
import 'package:shared_preferences/shared_preferences.dart';
import '../core/portal_module.dart';
import '../data/mock_data.dart';
import '../models/models.dart';
import '../modules/student/services/student_service.dart';
import '../modules/teacher/services/teacher_service.dart';
import '../modules/teacher/teacher_router.dart';
import '../services/admin_service.dart';
import '../services/api_client.dart';
import '../services/auth_service.dart';

class AppState extends ChangeNotifier {
  late final ApiClient _apiClient;
  late final AuthService _authService;
  late final TeacherService _teacherService;
  late final StudentService _studentService;
  late final AdminService _adminService;

  Institution _selectedInstitution = mockInstitutions[0];
  bool _isAuthenticated = false;
  UserRole _currentRole = UserRole.student;
  String _currentScreen = 'splash';
  String _savedUsername = '';
  AuthUser? _authUser;
  String? _authToken;
  final List<NotificationItem> _notifications = [];

  AppState({
    ApiClient? apiClient,
    AuthService? authService,
    TeacherService? teacherService,
    StudentService? studentService,
    AdminService? adminService,
  }) {
    _apiClient = apiClient ?? ApiClient();
    _apiClient.onUnauthorized = () {
      logout(callApi: false);
    };
    _authService = authService ?? AuthService(_apiClient);
    _teacherService = teacherService ?? TeacherService(_apiClient);
    _studentService = studentService ?? StudentService(_apiClient);
    _adminService = adminService ?? AdminService(_apiClient);
  }

  DailyInspiration _dailyInspiration = const DailyInspiration(
    arabic: 'طَلَبُ الْعِلْمِ فَرِيْضَةٌ عَلَى كُلِّ مُسْلِمٍ',
    english: 'Seeking knowledge is a mandatory obligation upon every Muslim.',
    tamil: 'கல்வியைத் தேடுவது ஒவ்வொரு முஸ்லிமின் மீதும் கடமையாகும்.',
    source: 'Sunan Ibn Majah (224)',
  );

  ApiClient get apiClient => _apiClient;
  AuthService get authService => _authService;
  TeacherService get teacherService => _teacherService;
  StudentService get studentService => _studentService;
  AdminService get adminService => _adminService;
  AppPortalModule get activeModule => resolvePortalModule(this);
  bool get hasApiSession => _authToken != null && _authToken!.isNotEmpty;
  Institution get selectedInstitution => _selectedInstitution;
  bool get isAuthenticated => _isAuthenticated;
  UserRole get currentRole => _currentRole;
  String get currentScreen => _currentScreen;
  String get savedUsername => _savedUsername;
  AuthUser? get authUser => _authUser;
  String? get authToken => _authToken;
  bool get isSuperAdmin => false;
  bool get isBranchPrincipal => false;

  String get activeBranchId {
    final user = _authUser;
    if (user != null && user.branchId != 'all') {
      return user.branchId;
    }
    return _selectedInstitution.branchId;
  }

  List<NotificationItem> get notifications => _notifications;
  DailyInspiration get dailyInspiration => _dailyInspiration;

  int get unreadNotificationsCount => _notifications.where((n) => !n.isRead).length;

  Institution _institutionByIdOrBranch(String? idOrBranch) {
    if (idOrBranch == null || idOrBranch.isEmpty) return mockInstitutions[0];
    return mockInstitutions.firstWhere(
      (i) => i.id == idOrBranch || i.branchId == idOrBranch,
      orElse: () => mockInstitutions[0],
    );
  }

  /// Loads saved session and enforces Teacher / Student roles only.
  Future<void> loadSession() async {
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
            if (cachedUser.role == UserRole.admin) {
              await logout(callApi: false);
              return;
            }
            _authUser = cachedUser;
            _currentRole = cachedUser.role;
            _savedUsername = cachedUser.displayName;
            if (cachedUser.branchId != 'all') {
              _selectedInstitution = _institutionByIdOrBranch(cachedUser.branchId);
            }
          }
        } else {
          final roleStr = prefs.getString('user_role') ?? 'student';
          _currentRole = roleStr == 'teacher' ? UserRole.teacher : UserRole.student;
          _savedUsername = prefs.getString('username') ?? '';
        }

        _isAuthenticated = true;
        _notifications.clear();
        notifyListeners();

        try {
          final freshUser = await _authService.me();
          if (freshUser.role == UserRole.admin) {
            await logout(callApi: false);
            return;
          }
          _authUser = freshUser;
          _currentRole = freshUser.role;
          _savedUsername = freshUser.displayName;
          if (freshUser.branchId != 'all') {
            _selectedInstitution = _institutionByIdOrBranch(freshUser.branchId);
            await prefs.setString('institution_id', _selectedInstitution.id);
          }
          await prefs.setString('auth_user', jsonEncode(freshUser.toJson()));
          await prefs.setString('user_role', freshUser.role.name);
          await prefs.setString('username', freshUser.displayName);
          notifyListeners();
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
        _currentRole = roleStr == 'teacher' ? UserRole.teacher : UserRole.student;
        notifyListeners();
      }
    } catch (e) {
      debugPrint('Error loading saved session: $e');
    }
  }

  dynamic get currentUser {
    if (_currentRole == UserRole.teacher) {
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
    }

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

  void setSelectedInstitution(Institution institution) {
    _selectedInstitution = institution;
    notifyListeners();

    try {
      SharedPreferences.getInstance().then((prefs) {
        prefs.setString('institution_id', institution.id);
      }).catchError((_) {});
    } catch (_) {}
  }

  /// Authenticates Teacher or Student; rejects Admin & Super Admin cleanly.
  Future<AuthUser> loginWithCredentials({
    required String email,
    required String password,
    bool rememberMe = true,
  }) async {
    final result = await _authService.login(email: email, password: password);
    final user = result.user;

    if (user.role == UserRole.admin) {
      _apiClient.setToken(null);
      throw ApiException(
        403,
        'Admin and Super Admin accounts must sign in using the JH Admin app.',
      );
    }

    _authToken = result.token;
    _authUser = user;
    _currentRole = user.role;
    _isAuthenticated = true;
    _savedUsername = user.displayName;
    if (user.branchId != 'all') {
      _selectedInstitution = _institutionByIdOrBranch(user.branchId);
    }
    _currentScreen = _currentRole == UserRole.teacher ? 'overview' : 'dashboard';
    _notifications.clear();
    notifyListeners();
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

  Future<void> login(UserRole role, String username) async {
    final safeRole = role == UserRole.teacher ? UserRole.teacher : UserRole.student;
    _currentRole = safeRole;
    _isAuthenticated = true;
    _savedUsername = username;
    _currentScreen = safeRole == UserRole.teacher ? 'overview' : 'dashboard';
    notifyListeners();

    try {
      final prefs = await SharedPreferences.getInstance();
      await prefs.setBool('is_authenticated', true);
      await prefs.setString('user_role', safeRole.name);
      await prefs.setString('institution_id', _selectedInstitution.id);
      await prefs.setString('username', username);
    } catch (e) {
      debugPrint('Error saving session: $e');
    }
  }

  Future<void> logout({bool callApi = true}) async {
    if (callApi && _authToken != null) {
      try {
        await _authService.logout();
      } catch (e) {
        debugPrint('Error calling logout API: $e');
      }
    }

    _authToken = null;
    _authUser = null;
    _apiClient.setToken(null);
    _isAuthenticated = false;
    _savedUsername = '';
    _currentScreen = 'login';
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
    if (hasApiSession) return;
    _currentScreen = 'institution-select';
    notifyListeners();
  }

  void changeRole(UserRole role) {
    if (hasApiSession || role == UserRole.admin) return;
    _currentRole = role;
    _currentScreen = role == UserRole.teacher ? 'overview' : 'dashboard';
    notifyListeners();

    SharedPreferences.getInstance().then((prefs) {
      prefs.setString('user_role', role.name);
    }).catchError((_) {});
  }

  void navigate(String screen) {
    if (activeModule == AppPortalModule.teacher) {
      _currentScreen = TeacherRouter.resolveTargetScreen(screen);
    } else {
      _currentScreen = screen;
    }
    notifyListeners();
  }

  void markNotificationRead(String id) {
    final idx = _notifications.indexWhere((n) => n.id == id);
    if (idx != -1) {
      _notifications[idx].isRead = true;
      notifyListeners();
    }
  }

  void clearAllNotifications() {
    _notifications.clear();
    notifyListeners();
  }

  Future<void> refreshNotifications() async {
    if (!hasApiSession) return;
    try {
      final data = await _apiClient.get('/events/bootstrap');
      final events = ((data['events'] as List?) ?? const [])
          .whereType<Map<String, dynamic>>()
          .toList();
      _notifications.clear();
      if (events.isEmpty) {
        notifyListeners();
        return;
      }
      _notifications.addAll(events.take(10).map((ev) {
          final type = (ev['eventType'] ?? ev['type'] ?? '').toString().toLowerCase();
          final mappedType = type.contains('exam')
              ? 'exam'
              : type.contains('fee')
                  ? 'fee'
                  : type.contains('meet') || type.contains('pta')
                      ? 'meeting'
                      : 'notice';
          return NotificationItem(
            id: (ev['id'] ?? '').toString(),
            title: (ev['name'] ?? ev['title'] ?? 'School Update').toString(),
            message: (ev['description'] ?? ev['venue'] ?? '').toString(),
            time: (ev['date'] ?? ev['startDate'] ?? 'Recent').toString(),
            type: mappedType,
            isRead: false,
          );
        }));
      notifyListeners();
    } catch (_) {}
  }
}
