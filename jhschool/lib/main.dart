import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:flutter_screenutil/flutter_screenutil.dart';
import 'package:google_fonts/google_fonts.dart';
import 'config/tls_trust.dart';
import 'core/portal_module.dart';
import 'modules/admin/admin_shell.dart';
import 'modules/student/student_shell.dart';
import 'modules/super_admin/super_admin_shell.dart';
import 'modules/teacher/teacher_shell.dart';
import 'screens/public/institution_select_screen.dart';
import 'screens/public/login_screen.dart';
import 'screens/public/splash_screen.dart';
import 'state/app_state.dart';
import 'theme/app_theme.dart';

void main() async {
  WidgetsFlutterBinding.ensureInitialized();
  configureTrustedTlsRoots();
  SystemChrome.setSystemUIOverlayStyle(
    const SystemUiOverlayStyle(
      statusBarColor: Colors.transparent,
      statusBarIconBrightness: Brightness.light,
      statusBarBrightness: Brightness.dark,
      systemNavigationBarColor: Colors.transparent,
      systemNavigationBarDividerColor: Colors.transparent,
      systemNavigationBarIconBrightness: Brightness.light,
      systemStatusBarContrastEnforced: false,
      systemNavigationBarContrastEnforced: false,
    ),
  );
  SystemChrome.setEnabledSystemUIMode(SystemUiMode.edgeToEdge);

  final appState = AppState();
  await appState.loadSession();

  runApp(JHSchoolApp(appState: appState));
}

class JHSchoolApp extends StatefulWidget {
  final AppState? appState;

  const JHSchoolApp({super.key, this.appState});

  @override
  State<JHSchoolApp> createState() => _JHSchoolAppState();
}

class _JHSchoolAppState extends State<JHSchoolApp> with WidgetsBindingObserver {
  late final AppState _appState;
  final GlobalKey<NavigatorState> _navigatorKey = GlobalKey<NavigatorState>();
  bool _pollingActive = false;

  @override
  void initState() {
    super.initState();
    WidgetsBinding.instance.addObserver(this);
    _appState = widget.appState ?? AppState();
    _appState.addListener(_onStateChanged);
    if (widget.appState == null) {
      _appState.loadSession();
    }
    _syncPolling();
  }

  void _syncPolling() {
    final shouldPoll = _appState.isAuthenticated && _appState.hasApiSession;
    if (shouldPoll && !_pollingActive) {
      _pollingActive = true;
      _appState.startNotificationPolling();
    } else if (!shouldPoll && _pollingActive) {
      _pollingActive = false;
      _appState.stopNotificationPolling();
    }
  }

  void _onStateChanged() {
    _syncPolling();
    if (mounted) setState(() {});
  }

  @override
  void didChangeAppLifecycleState(AppLifecycleState state) {
    if (state == AppLifecycleState.resumed &&
        _appState.isAuthenticated &&
        _appState.hasApiSession) {
      _appState.refreshNotifications();
    }
  }

  @override
  void dispose() {
    WidgetsBinding.instance.removeObserver(this);
    _appState.stopNotificationPolling();
    _appState.removeListener(_onStateChanged);
    super.dispose();
  }

  void _handleSystemBack() {
    if (_navigatorKey.currentState?.canPop() ?? false) {
      _navigatorKey.currentState?.pop();
      return;
    }

    if (_appState.currentScreen == 'splash') {
      return;
    }

    if (!_appState.isAuthenticated) {
      if (_appState.currentScreen == 'login') {
        _appState.switchInstitution();
        return;
      }
      _showConfirmExitDialog();
      return;
    }

    final home = _appState.activeModule.homeScreen;
    if (_appState.currentScreen != home) {
      _appState.navigate(home);
      return;
    }

    _showConfirmExitDialog();
  }

  void _showConfirmExitDialog() {
    final ctx = _navigatorKey.currentContext ?? context;
    showDialog(
      context: ctx,
      barrierDismissible: true,
      builder: (dialogCtx) => Dialog(
        backgroundColor: Colors.transparent,
        insetPadding: EdgeInsets.symmetric(horizontal: 24.w),
        child: Container(
          padding: EdgeInsets.fromLTRB(22.w, 24.h, 22.w, 20.h),
          decoration: BoxDecoration(
            color: Colors.white,
            borderRadius: BorderRadius.circular(24.r),
            boxShadow: [
              BoxShadow(
                color: const Color(0xFF0F172A).withValues(alpha: 0.15),
                blurRadius: 24,
                offset: const Offset(0, 8),
              ),
            ],
          ),
          child: Column(
            mainAxisSize: MainAxisSize.min,
            children: [
              Container(
                width: 60.w,
                height: 60.w,
                decoration: BoxDecoration(
                  color: const Color(0xFFFEE2E2),
                  shape: BoxShape.circle,
                  border: Border.all(
                    color: const Color(0xFFFECACA),
                    width: 1.5,
                  ),
                ),
                child: Center(
                  child: Icon(
                    Icons.exit_to_app_rounded,
                    color: const Color(0xFFDC2626),
                    size: 30.sp,
                  ),
                ),
              ),
              SizedBox(height: 16.h),
              Text(
                'Exit Application?',
                style: GoogleFonts.inter(
                  fontSize: 20.sp,
                  fontWeight: FontWeight.w900,
                  color: const Color(0xFF0F172A),
                ),
              ),
              SizedBox(height: 8.h),
              Text(
                'Are you sure you want to close the JH School app?',
                textAlign: TextAlign.center,
                style: GoogleFonts.inter(
                  color: const Color(0xFF64748B),
                  height: 1.4,
                ),
              ),
              SizedBox(height: 24.h),
              Row(
                children: [
                  Expanded(
                    child: OutlinedButton(
                      style: OutlinedButton.styleFrom(
                        padding: EdgeInsets.symmetric(vertical: 13.h),
                        side: const BorderSide(
                          color: Color(0xFFCBD5E1),
                          width: 1.2,
                        ),
                        shape: RoundedRectangleBorder(
                          borderRadius: BorderRadius.circular(14.r),
                        ),
                      ),
                      onPressed: () {
                        HapticFeedback.lightImpact();
                        Navigator.of(dialogCtx).pop();
                      },
                      child: Text(
                        'Cancel',
                        style: GoogleFonts.inter(
                          fontSize: 14.5.sp,
                          fontWeight: FontWeight.w700,
                          color: const Color(0xFF64748B),
                        ),
                      ),
                    ),
                  ),
                  SizedBox(width: 12.w),
                  Expanded(
                    child: ElevatedButton(
                      style: ElevatedButton.styleFrom(
                        backgroundColor: const Color(0xFFDC2626),
                        foregroundColor: Colors.white,
                        padding: EdgeInsets.symmetric(vertical: 13.h),
                        elevation: 0,
                        shape: RoundedRectangleBorder(
                          borderRadius: BorderRadius.circular(14.r),
                        ),
                      ),
                      onPressed: () {
                        HapticFeedback.mediumImpact();
                        Navigator.of(dialogCtx).pop();
                        SystemNavigator.pop();
                      },
                      child: Text(
                        'Exit',
                        style: GoogleFonts.inter(
                          fontSize: 14.5.sp,
                          fontWeight: FontWeight.w800,
                        ),
                      ),
                    ),
                  ),
                ],
              ),
            ],
          ),
        ),
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    return ScreenUtilInit(
      designSize: const Size(390, 844),
      minTextAdapt: true,
      splitScreenMode: true,
      builder: (context, child) {
        return MaterialApp(
          navigatorKey: _navigatorKey,
          title: 'JH School Management',
          debugShowCheckedModeBanner: false,
          theme: AppTheme.lightTheme,
          home: PopScope(
            canPop: false,
            onPopInvokedWithResult: (didPop, result) {
              if (didPop) return;
              _handleSystemBack();
            },
            child: _buildCurrentScreen(),
          ),
        );
      },
    );
  }

  Widget _buildCurrentScreen() {
    late final Widget activeWidget;

    if (_appState.currentScreen == 'splash') {
      activeWidget = SplashScreen(state: _appState);
    } else if (!_appState.isAuthenticated) {
      activeWidget = _appState.currentScreen == 'institution-select'
          ? InstitutionSelectScreen(state: _appState)
          : LoginScreen(state: _appState);
    } else if (_appState.currentScreen == 'institution-select') {
      activeWidget = InstitutionSelectScreen(state: _appState);
    } else if (_appState.currentScreen == 'login') {
      activeWidget = LoginScreen(state: _appState);
    } else {
      activeWidget = _buildModuleShell(_appState.activeModule);
    }

    return AnimatedSwitcher(
      duration: const Duration(milliseconds: 350),
      switchInCurve: Curves.easeOutCubic,
      switchOutCurve: Curves.easeInCubic,
      transitionBuilder: (child, animation) =>
          FadeTransition(opacity: animation, child: child),
      child: KeyedSubtree(
        key: ValueKey(
          '${_appState.isAuthenticated}_${_appState.activeModule.id}_${_appState.currentScreen == "splash" ? "splash" : (_appState.isAuthenticated ? "shell" : _appState.currentScreen)}',
        ),
        child: activeWidget,
      ),
    );
  }

  Widget _buildModuleShell(AppPortalModule module) {
    switch (module) {
      case AppPortalModule.superAdmin:
        return SuperAdminShell(state: _appState);
      case AppPortalModule.admin:
        return AdminShell(state: _appState);
      case AppPortalModule.teacher:
        return TeacherShell(state: _appState);
      case AppPortalModule.student:
        return StudentShell(state: _appState);
    }
  }
}
