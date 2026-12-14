import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:flutter_animate/flutter_animate.dart';
import 'package:flutter_screenutil/flutter_screenutil.dart';
import 'package:google_fonts/google_fonts.dart';
import '../../config/api_config.dart';
import '../../services/api_client.dart';
import '../../state/app_state.dart';

class LoginScreen extends StatefulWidget {
  final AppState state;

  const LoginScreen({super.key, required this.state});

  @override
  State<LoginScreen> createState() => _LoginScreenState();
}

class _LoginScreenState extends State<LoginScreen> with TickerProviderStateMixin {
  final TextEditingController _usernameController = TextEditingController();
  final TextEditingController _passwordController = TextEditingController();
  final FocusNode _userFocus = FocusNode();
  final FocusNode _passFocus = FocusNode();

  bool _obscurePassword = true;
  bool _rememberMe = true;
  bool _isLoading = false;
  String? _errorMessage;

  @override
  void initState() {
    super.initState();
    _userFocus.addListener(() => setState(() {}));
    _passFocus.addListener(() => setState(() {}));
  }

  @override
  void dispose() {
    _usernameController.dispose();
    _passwordController.dispose();
    _userFocus.dispose();
    _passFocus.dispose();
    super.dispose();
  }

  Future<void> _handleSignIn() async {
    FocusScope.of(context).unfocus();
    final email = _usernameController.text.trim();
    final password = _passwordController.text;

    if (email.isEmpty || password.isEmpty) {
      setState(() => _errorMessage = 'Please enter both email/username and password.');
      return;
    }

    setState(() {
      _isLoading = true;
      _errorMessage = null;
    });

    HapticFeedback.mediumImpact();

    try {
      await widget.state.loginWithCredentials(
        email: email,
        password: password,
        rememberMe: _rememberMe,
      );
      if (!mounted) return;
      setState(() => _isLoading = false);
    } on ApiException catch (e) {
      if (!mounted) return;
      setState(() {
        _isLoading = false;
        _errorMessage = e.message;
      });
    } catch (_) {
      if (!mounted) return;
      setState(() {
        _isLoading = false;
        _errorMessage = 'Unable to sign in right now. Please try again.';
      });
    }
  }

  @override
  Widget build(BuildContext context) {
    final inst = widget.state.selectedInstitution;
    final size = MediaQuery.of(context).size;

    return AnnotatedRegion<SystemUiOverlayStyle>(
      value: const SystemUiOverlayStyle(
        statusBarColor: Colors.transparent,
        statusBarIconBrightness: Brightness.light,
        statusBarBrightness: Brightness.dark,
        systemNavigationBarColor: Colors.transparent,
        systemNavigationBarDividerColor: Colors.transparent,
        systemNavigationBarIconBrightness: Brightness.light,
        systemStatusBarContrastEnforced: false,
        systemNavigationBarContrastEnforced: false,
      ),
      child: Scaffold(
        backgroundColor: const Color(0xFF0B53A8),
        extendBody: true,
        extendBodyBehindAppBar: true,
        body: PopScope(
          canPop: false,
          onPopInvokedWithResult: (didPop, result) {
            if (!didPop) {
              widget.state.switchInstitution();
            }
          },
          child: Stack(
            children: [
              // 1. Vibrant Royal Navy Gradient Background
              Positioned.fill(
                child: Container(
                  decoration: const BoxDecoration(
                    gradient: LinearGradient(
                      colors: [
                        Color(0xFF0B53A8),
                        Color(0xFF0E5EBA),
                        Color(0xFF1368CD),
                        Color(0xFF1B75E5),
                        Color(0xFF1362C5),
                        Color(0xFF0A4495),
                        Color(0xFF072F6B),
                      ],
                      stops: [0.0, 0.18, 0.38, 0.62, 0.80, 0.92, 1.0],
                      begin: Alignment.topCenter,
                      end: Alignment.bottomCenter,
                    ),
                  ),
                ),
              ),

              // 2. Animated Floating 3D Glossy Bubbles in Background
              // Bubble 1: Giant 3D Royal Blue Sphere (Top Right)
              Positioned(
                top: -45,
                right: -35,
                child: _GlossyBubble(
                  size: 165,
                  colors: const [
                    Color(0xFF93C5FD),
                    Color(0xFF3B82F6),
                    Color(0xFF1D4ED8),
                    Color(0xFF0F2B66),
                  ],
                ).animate(onPlay: (c) => c.repeat(reverse: true)).moveY(
                      duration: 3800.ms,
                      begin: -12,
                      end: 14,
                      curve: Curves.easeInOut,
                    ).scale(
                      duration: 3800.ms,
                      begin: const Offset(0.96, 0.96),
                      end: const Offset(1.06, 1.06),
                    ),
              ),

              // Bubble 2: Medium 3D Blue Sphere (Top Right near Cap)
              Positioned(
                top: 75,
                right: 28,
                child: _GlossyBubble(
                  size: 72,
                  colors: const [
                    Color(0xFFBAE6FD),
                    Color(0xFF38BDF8),
                    Color(0xFF1D4ED8),
                  ],
                ).animate(onPlay: (c) => c.repeat(reverse: true)).moveY(
                      duration: 3000.ms,
                      begin: 8,
                      end: -10,
                      curve: Curves.easeInOut,
                    ).moveX(
                      duration: 3400.ms,
                      begin: -5,
                      end: 5,
                      curve: Curves.easeInOut,
                    ),
              ),

              // Bubble 3: Small Cyan-Blue Sphere (Mid-Right edge)
              Positioned(
                top: 210,
                right: -12,
                child: _GlossyBubble(
                  size: 52,
                  colors: const [
                    Color(0xFF67E8F9),
                    Color(0xFF0284C7),
                    Color(0xFF0C387E),
                  ],
                ).animate(onPlay: (c) => c.repeat(reverse: true)).moveY(
                      duration: 2400.ms,
                      begin: -8,
                      end: 8,
                      curve: Curves.easeInOut,
                    ),
              ),

              // Bubble 4: Giant Soft Blue Sphere (Top Left)
              Positioned(
                top: -35,
                left: -35,
                child: _GlossyBubble(
                  size: 135,
                  colors: const [
                    Color(0xFF60A5FA),
                    Color(0xFF2563EB),
                    Color(0xFF0E2F6C),
                  ],
                  opacity: 0.7,
                ).animate(onPlay: (c) => c.repeat(reverse: true)).moveY(
                      duration: 4400.ms,
                      begin: -14,
                      end: 12,
                      curve: Curves.easeInOut,
                    ).scale(
                      duration: 4400.ms,
                      begin: const Offset(0.95, 0.95),
                      end: const Offset(1.05, 1.05),
                    ),
              ),

              // Bubble 5: Soft Mid-Left Bubble (behind text)
              Positioned(
                top: 140,
                left: -28,
                child: _GlossyBubble(
                  size: 85,
                  colors: const [
                    Color(0xFF38BDF8),
                    Color(0xFF1D4ED8),
                    Color(0xFF0A2558),
                  ],
                  opacity: 0.55,
                ).animate(onPlay: (c) => c.repeat(reverse: true)).moveY(
                      duration: 3200.ms,
                      begin: 10,
                      end: -10,
                      curve: Curves.easeInOut,
                    ),
              ),

              // Bubble 6: Card Left Shoulder Bubble
              Positioned(
                top: 320,
                left: -30,
                child: _GlossyBubble(
                  size: 80,
                  colors: const [
                    Color(0xFF60A5FA),
                    Color(0xFF2563EB),
                    Color(0xFF1E3A8A),
                  ],
                ).animate(onPlay: (c) => c.repeat(reverse: true)).moveY(
                      duration: 3600.ms,
                      begin: -10,
                      end: 10,
                      curve: Curves.easeInOut,
                    ),
              ),

              // Bubble 7: Card Mid-Left Bubble
              Positioned(
                top: 490,
                left: -18,
                child: _GlossyBubble(
                  size: 58,
                  colors: const [
                    Color(0xFF93C5FD),
                    Color(0xFF3B82F6),
                    Color(0xFF1D4ED8),
                  ],
                ).animate(onPlay: (c) => c.repeat(reverse: true)).moveY(
                      duration: 2800.ms,
                      begin: 8,
                      end: -8,
                      curve: Curves.easeInOut,
                ),
              ),

              // Bubble 8: Bottom-Left Deep Sphere
              Positioned(
                bottom: -15,
                left: -25,
                child: _GlossyBubble(
                  size: 95,
                  colors: const [
                    Color(0xFF38BDF8),
                    Color(0xFF1D4ED8),
                    Color(0xFF0A2558),
                  ],
                ).animate(onPlay: (c) => c.repeat(reverse: true)).moveY(
                      duration: 4000.ms,
                      begin: -10,
                      end: 10,
                      curve: Curves.easeInOut,
                    ),
              ),

              // Bubble 9: Bottom-Left Metallic GOLDEN SPHERE!
              Positioned(
                bottom: 16,
                left: 10,
                child: const _GlossyBubble(
                  size: 38,
                  colors: [],
                  isGolden: true,
                ).animate(onPlay: (c) => c.repeat(reverse: true)).moveY(
                      duration: 2200.ms,
                      begin: -6,
                      end: 6,
                      curve: Curves.easeInOut,
                    ).scale(
                      duration: 2200.ms,
                      begin: const Offset(0.94, 0.94),
                      end: const Offset(1.08, 1.08),
                    ),
              ),

              // Bubble 10: Card Mid-Right Bubble
              Positioned(
                top: 420,
                right: -25,
                child: _GlossyBubble(
                  size: 76,
                  colors: const [
                    Color(0xFF60A5FA),
                    Color(0xFF2563EB),
                    Color(0xFF1E3A8A),
                  ],
                ).animate(onPlay: (c) => c.repeat(reverse: true)).moveY(
                      duration: 3300.ms,
                      begin: -10,
                      end: 10,
                      curve: Curves.easeInOut,
                    ),
              ),

              // Bubble 11: Bottom-Right Warm Golden Glow Bubble
              Positioned(
                bottom: -20,
                right: -25,
                child: _GlossyBubble(
                  size: 110,
                  colors: const [
                    Color(0xFFFEF08A),
                    Color(0xFFF59E0B),
                    Color(0xFFB45309),
                    Color(0xFF78350F),
                  ],
                  opacity: 0.85,
                ).animate(onPlay: (c) => c.repeat(reverse: true)).moveY(
                      duration: 3800.ms,
                      begin: 6,
                      end: -12,
                      curve: Curves.easeInOut,
                    ).scale(
                      duration: 3800.ms,
                      begin: const Offset(0.95, 0.95),
                      end: const Offset(1.06, 1.06),
                    ),
              ),

              // Floating Micro-Bubbles
              Positioned(
                top: 45,
                left: size.width * 0.32,
                child: _GlossyBubble(
                  size: 22,
                  colors: const [Color(0xFFBAE6FD), Color(0xFF60A5FA), Color(0xFF2563EB)],
                  hasSpecular: false,
                  opacity: 0.6,
                ).animate(onPlay: (c) => c.repeat(reverse: true)).moveY(
                      duration: 2000.ms,
                      begin: -5,
                      end: 5,
                      curve: Curves.easeInOut,
                    ),
              ),
              Positioned(
                top: 220,
                left: size.width * 0.42,
                child: const _GlossyBubble(
                  size: 16,
                  colors: [],
                  isGolden: true,
                  hasSpecular: false,
                  opacity: 0.7,
                ).animate(onPlay: (c) => c.repeat(reverse: true)).scale(
                      duration: 1600.ms,
                      begin: const Offset(0.8, 0.8),
                      end: const Offset(1.3, 1.3),
                    ),
              ),
              Positioned(
                top: 15,
                right: size.width * 0.36,
                child: _GlossyBubble(
                  size: 24,
                  colors: const [Color(0xFF67E8F9), Color(0xFF0284C7), Color(0xFF1E3A8A)],
                  hasSpecular: false,
                  opacity: 0.5,
                ).animate(onPlay: (c) => c.repeat(reverse: true)).moveY(
                      duration: 2600.ms,
                      begin: -6,
                      end: 6,
                      curve: Curves.easeInOut,
                    ),
              ),

              // Twinkling Star Sparkles
              Positioned(
                top: 85,
                right: 42,
                child: const Icon(Icons.auto_awesome, color: Color(0xFFFDE047), size: 16)
                    .animate(onPlay: (c) => c.repeat(reverse: true))
                    .scale(duration: 1200.ms, begin: const Offset(0.7, 0.7), end: const Offset(1.3, 1.3)),
              ),
              Positioned(
                top: 165,
                right: 125,
                child: const Icon(Icons.star_rounded, color: Color(0xFFFEF08A), size: 14)
                    .animate(onPlay: (c) => c.repeat(reverse: true))
                    .scale(duration: 1800.ms, begin: const Offset(0.8, 0.8), end: const Offset(1.25, 1.25)),
              ),
              Positioned(
                top: 30,
                right: size.width * 0.28,
                child: const Icon(Icons.auto_awesome, color: Color(0xFFBAE6FD), size: 12)
                    .animate(onPlay: (c) => c.repeat(reverse: true))
                    .scale(duration: 2200.ms, begin: const Offset(0.6, 0.6), end: const Offset(1.2, 1.2)),
              ),

              // 3. Main Scrollable Content
              SafeArea(
                bottom: true,
                child: SingleChildScrollView(
                  physics: const BouncingScrollPhysics(),
                  child: Column(
                    children: [
                      // Top Row: Change School Back Button
                      Padding(
                        padding: const EdgeInsets.fromLTRB(16, 8, 16, 2),
                        child: Row(
                          children: [
                            Material(
                              color: Colors.transparent,
                              child: InkWell(
                                onTap: () => widget.state.switchInstitution(),
                                borderRadius: BorderRadius.circular(20.r),
                                child: Container(
                                  padding: EdgeInsets.symmetric(horizontal: 12.w, vertical: 6.h),
                                  decoration: BoxDecoration(
                                    color: Colors.white.withValues(alpha: 0.18),
                                    borderRadius: BorderRadius.circular(20.r),
                                    border: Border.all(
                                      color: Colors.white.withValues(alpha: 0.35),
                                      width: 1,
                                    ),
                                  ),
                                  child: Row(
                                    mainAxisSize: MainAxisSize.min,
                                    children: [
                                      const Icon(Icons.arrow_back_ios_new_rounded, color: Colors.white, size: 13),
                                      SizedBox(width: 6.w),
                                      Text(
                                        'Change School',
                                        style: GoogleFonts.inter(
                                          color: Colors.white,
                                          fontSize: 12.sp,
                                          fontWeight: FontWeight.w700,
                                          letterSpacing: 0.3,
                                        ),
                                      ),
                                    ],
                                  ),
                                ),
                              ),
                            ),
                          ],
                        ),
                      ),

                      // Top Hero Section with Centered School Crest & Branding
                      Padding(
                        padding: EdgeInsets.symmetric(horizontal: 20.w, vertical: 12.h),
                        child: Column(
                          crossAxisAlignment: CrossAxisAlignment.center,
                          children: [
                            // 1. Centered School Logo Icon with Glowing Aura & Float Bob
                            Center(
                              child: Container(
                                width: 72.w,
                                height: 72.w,
                                decoration: BoxDecoration(
                                  color: Colors.white,
                                  shape: BoxShape.circle,
                                  border: Border.all(
                                    color: Colors.white.withValues(alpha: 0.7),
                                    width: 2.5,
                                  ),
                                  boxShadow: [
                                    BoxShadow(
                                      color: Colors.black.withValues(alpha: 0.25),
                                      blurRadius: 20,
                                      offset: const Offset(0, 6),
                                    ),
                                    BoxShadow(
                                      color: const Color(0xFFFDE047).withValues(alpha: 0.5),
                                      blurRadius: 18,
                                      spreadRadius: 3,
                                    ),
                                  ],
                                ),
                                child: Center(
                                  child: ClipOval(
                                    child: Padding(
                                      padding: EdgeInsets.all(6.r),
                                      child: Image.asset(
                                        'assets/images/logo.png',
                                        fit: BoxFit.contain,
                                        errorBuilder: (context, error, stackTrace) =>
                                            const Icon(Icons.school_rounded, color: Color(0xFF1D4ED8), size: 36),
                                      ),
                                    ),
                                  ),
                                ),
                              ).animate(onPlay: (c) => c.repeat(reverse: true)).moveY(
                                    duration: 2800.ms,
                                    begin: -5,
                                    end: 5,
                                    curve: Curves.easeInOut,
                                  ).scale(
                                    duration: 2800.ms,
                                    begin: const Offset(0.98, 0.98),
                                    end: const Offset(1.03, 1.03),
                                    curve: Curves.easeInOut,
                                  ),
                            ),

                            SizedBox(height: 12.h),

                            // 2. Centered School Title
                            Center(
                              child: Text(
                                inst.name,
                                textAlign: TextAlign.center,
                                style: GoogleFonts.inter(
                                  color: Colors.white,
                                  fontSize: 23.sp,
                                  fontWeight: FontWeight.w900,
                                  letterSpacing: 0.8,
                                ),
                              ),
                            ),

                            SizedBox(height: 6.h),

                            // 3. Centered Arabic Motto Pill with Golden Star ✨
                            Center(
                              child: Container(
                                padding: EdgeInsets.symmetric(horizontal: 12.w, vertical: 4.5.h),
                                decoration: BoxDecoration(
                                  color: const Color(0xFF0A1B36).withValues(alpha: 0.85),
                                  borderRadius: BorderRadius.circular(16.r),
                                  border: Border.all(color: const Color(0xFFFDE047).withValues(alpha: 0.45)),
                                  boxShadow: [
                                    BoxShadow(
                                      color: Colors.black.withValues(alpha: 0.15),
                                      blurRadius: 8,
                                      offset: const Offset(0, 2),
                                    ),
                                  ],
                                ),
                                child: Row(
                                  mainAxisSize: MainAxisSize.min,
                                  children: [
                                    const Icon(Icons.auto_awesome, color: Color(0xFFFDE047), size: 13),
                                    SizedBox(width: 6.w),
                                    Text(
                                      inst.arabicMotto,
                                      style: TextStyle(
                                        color: const Color(0xFFFEF08A),
                                        fontSize: 12.sp,
                                        fontWeight: FontWeight.bold,
                                        fontFamily: 'serif',
                                      ),
                                    ),
                                  ],
                                ),
                              ),
                            ),

                            SizedBox(height: 8.h),

                            // 4. Centered Subtitle
                            Center(
                              child: Text(
                                'Sign in to continue to your school portal',
                                textAlign: TextAlign.center,
                                style: GoogleFonts.inter(
                                  color: const Color(0xFFDCEBFE),
                                  fontSize: 12.5.sp,
                                  fontWeight: FontWeight.w500,
                                ),
                              ),
                            ),
                          ],
                        ),
                      ).animate().fadeIn(duration: 400.ms),

                      // Bottom White Floating Card
                      Container(
                        margin: EdgeInsets.fromLTRB(16.w, 0, 16.w, 24.h),
                        padding: EdgeInsets.symmetric(horizontal: 20.w, vertical: 24.h),
                        decoration: BoxDecoration(
                          color: Colors.white,
                          borderRadius: BorderRadius.circular(32.r),
                          boxShadow: [
                            BoxShadow(
                              color: Colors.black.withValues(alpha: 0.22),
                              blurRadius: 28,
                              offset: const Offset(0, 8),
                            ),
                            BoxShadow(
                              color: const Color(0xFF0F172A).withValues(alpha: 0.08),
                              blurRadius: 8,
                              offset: const Offset(0, 2),
                            ),
                          ],
                        ),
                        child: Column(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: [
                            // Welcome Back Header Row
                            // Institution & Campus Switcher Pill
                            GestureDetector(
                              onTap: () {
                                HapticFeedback.lightImpact();
                                widget.state.switchInstitution();
                              },
                              child: Container(
                                padding: EdgeInsets.symmetric(horizontal: 12.w, vertical: 7.h),
                                decoration: BoxDecoration(
                                  color: const Color(0xFFEFF6FF),
                                  borderRadius: BorderRadius.circular(12.r),
                                  border: Border.all(color: const Color(0xFFBFDBFE)),
                                ),
                                child: Row(
                                  children: [
                                    const Icon(Icons.school_rounded, color: Color(0xFF1D4ED8), size: 16),
                                    SizedBox(width: 8.w),
                                    Expanded(
                                      child: Text(
                                        inst.name,
                                        maxLines: 1,
                                        overflow: TextOverflow.ellipsis,
                                        style: GoogleFonts.inter(
                                          fontSize: 12.sp,
                                          fontWeight: FontWeight.w700,
                                          color: const Color(0xFF1D4ED8),
                                        ),
                                      ),
                                    ),
                                    Text(
                                      'Change >',
                                      style: GoogleFonts.inter(
                                        fontSize: 11.sp,
                                        fontWeight: FontWeight.w700,
                                        color: const Color(0xFF2563EB),
                                      ),
                                    ),
                                  ],
                                ),
                              ),
                            ),

                            SizedBox(height: 14.h),

                            // Card Title with Portal Login
                            Row(
                              children: [
                                Container(
                                  width: 44.w,
                                  height: 44.w,
                                  decoration: const BoxDecoration(
                                    color: Color(0xFFEFF6FF),
                                    shape: BoxShape.circle,
                                  ),
                                  child: const Center(
                                    child: Icon(Icons.lock_open_rounded, color: Color(0xFF1D4ED8), size: 22),
                                  ),
                                ),
                                SizedBox(width: 12.w),
                                Expanded(
                                  child: Column(
                                    crossAxisAlignment: CrossAxisAlignment.start,
                                    children: [
                                      Text(
                                        'Admin Portal Login',
                                        style: GoogleFonts.inter(
                                          fontSize: 20.sp,
                                          fontWeight: FontWeight.w900,
                                          color: const Color(0xFF0F172A),
                                        ),
                                      ),
                                      SizedBox(height: 2.h),
                                      Text(
                                        'School Owner • Branch Principal',
                                        style: GoogleFonts.inter(
                                          fontSize: 12.sp,
                                          fontWeight: FontWeight.w600,
                                          color: const Color(0xFF64748B),
                                        ),
                                      ),
                                    ],
                                  ),
                                ),
                              ],
                            ),

                            SizedBox(height: 20.h),

                            // Username Label
                            Text(
                              'Username or Email',
                              style: GoogleFonts.inter(
                                fontWeight: FontWeight.w800,
                                fontSize: 13.sp,
                                color: const Color(0xFF0F172A),
                              ),
                            ),
                            SizedBox(height: 8.h),

                            // Username Input Field
                            AnimatedContainer(
                              duration: const Duration(milliseconds: 180),
                              decoration: BoxDecoration(
                                color: const Color(0xFFF8FAFD),
                                borderRadius: BorderRadius.circular(16.r),
                                border: Border.all(
                                  color: _userFocus.hasFocus ? const Color(0xFF1D4ED8) : const Color(0xFFE2E8F0),
                                  width: _userFocus.hasFocus ? 1.8 : 1.2,
                                ),
                              ),
                              child: TextField(
                                controller: _usernameController,
                                focusNode: _userFocus,
                                style: GoogleFonts.inter(
                                  fontWeight: FontWeight.w700,
                                  fontSize: 14.sp,
                                  color: const Color(0xFF0F172A),
                                ),
                                decoration: InputDecoration(
                                  prefixIcon: const Icon(Icons.person_outline_rounded, color: Color(0xFF1D4ED8), size: 22),
                                  hintText: 'Username or Email',
                                  hintStyle: GoogleFonts.inter(
                                    color: const Color(0xFF94A3B8),
                                    fontSize: 13.sp,
                                    fontWeight: FontWeight.w500,
                                  ),
                                  border: InputBorder.none,
                                  contentPadding: EdgeInsets.symmetric(horizontal: 16.w, vertical: 14.h),
                                ),
                              ),
                            ),

                            SizedBox(height: 16.h),

                            // Password Label
                            Text(
                              'Password',
                              style: GoogleFonts.inter(
                                fontWeight: FontWeight.w800,
                                fontSize: 13.sp,
                                color: const Color(0xFF0F172A),
                              ),
                            ),
                            SizedBox(height: 8.h),

                            // Password Input Field
                            AnimatedContainer(
                              duration: const Duration(milliseconds: 180),
                              decoration: BoxDecoration(
                                color: const Color(0xFFF8FAFD),
                                borderRadius: BorderRadius.circular(16.r),
                                border: Border.all(
                                  color: _passFocus.hasFocus ? const Color(0xFF1D4ED8) : const Color(0xFFE2E8F0),
                                  width: _passFocus.hasFocus ? 1.8 : 1.2,
                                ),
                              ),
                              child: TextField(
                                controller: _passwordController,
                                focusNode: _passFocus,
                                obscureText: _obscurePassword,
                                style: GoogleFonts.inter(
                                  fontWeight: FontWeight.w700,
                                  fontSize: 14.sp,
                                  color: const Color(0xFF0F172A),
                                ),
                                decoration: InputDecoration(
                                  prefixIcon: const Icon(Icons.lock_outline_rounded, color: Color(0xFF1D4ED8), size: 22),
                                  hintText: 'Password',
                                  hintStyle: GoogleFonts.inter(
                                    color: const Color(0xFF94A3B8),
                                    fontSize: 13.sp,
                                    fontWeight: FontWeight.w500,
                                  ),
                                  suffixIcon: IconButton(
                                    icon: Icon(
                                      _obscurePassword ? Icons.visibility_off_outlined : Icons.visibility_outlined,
                                      color: const Color(0xFF94A3B8),
                                      size: 20,
                                    ),
                                    onPressed: () => setState(() => _obscurePassword = !_obscurePassword),
                                  ),
                                  border: InputBorder.none,
                                  contentPadding: EdgeInsets.symmetric(horizontal: 16.w, vertical: 14.h),
                                ),
                              ),
                            ),

                            SizedBox(height: 14.h),

                            // Centered Remember Me Checkbox (Forgot Password Removed)
                            Center(
                              child: GestureDetector(
                                onTap: () {
                                  HapticFeedback.selectionClick();
                                  setState(() => _rememberMe = !_rememberMe);
                                },
                                child: Container(
                                  padding: EdgeInsets.symmetric(horizontal: 14.w, vertical: 6.h),
                                  decoration: BoxDecoration(
                                    color: _rememberMe
                                        ? const Color(0xFF1D4ED8).withValues(alpha: 0.06)
                                        : Colors.transparent,
                                    borderRadius: BorderRadius.circular(10.r),
                                  ),
                                  child: Row(
                                    mainAxisSize: MainAxisSize.min,
                                    mainAxisAlignment: MainAxisAlignment.center,
                                    children: [
                                      AnimatedContainer(
                                        duration: const Duration(milliseconds: 180),
                                        width: 19.w,
                                        height: 19.w,
                                        decoration: BoxDecoration(
                                          color: _rememberMe ? const Color(0xFF1D4ED8) : Colors.white,
                                          borderRadius: BorderRadius.circular(6.r),
                                          border: Border.all(
                                            color: _rememberMe ? const Color(0xFF1D4ED8) : const Color(0xFFCBD5E1),
                                            width: 1.6,
                                          ),
                                          boxShadow: _rememberMe
                                              ? [
                                                  BoxShadow(
                                                    color: const Color(0xFF1D4ED8).withValues(alpha: 0.25),
                                                    blurRadius: 4,
                                                    offset: const Offset(0, 1),
                                                  ),
                                                ]
                                              : null,
                                        ),
                                        child: _rememberMe
                                            ? const Center(child: Icon(Icons.check, size: 13, color: Colors.white))
                                            : null,
                                      ),
                                      SizedBox(width: 8.w),
                                      Text(
                                        'Remember me',
                                        style: GoogleFonts.inter(
                                          color: const Color(0xFF475569),
                                          fontSize: 12.5.sp,
                                          fontWeight: FontWeight.w600,
                                        ),
                                      ),
                                    ],
                                  ),
                                ),
                              ),
                            ),

                            // Error Banner
                            if (_errorMessage != null) ...[
                              SizedBox(height: 12.h),
                              _buildErrorBanner(_errorMessage!),
                            ],

                            SizedBox(height: 22.h),

                            // Login Action Button with Ripple and Forward Arrow
                            Material(
                              color: Colors.transparent,
                              child: InkWell(
                                onTap: _isLoading ? null : _handleSignIn,
                                borderRadius: BorderRadius.circular(20.r),
                                child: Container(
                                  width: double.infinity,
                                  height: 52.h,
                                  padding: EdgeInsets.symmetric(horizontal: 18.w),
                                  decoration: BoxDecoration(
                                    gradient: const LinearGradient(
                                      colors: [
                                        Color(0xFF0D5BB5),
                                        Color(0xFF1D4ED8),
                                        Color(0xFF2563EB),
                                      ],
                                      begin: Alignment.centerLeft,
                                      end: Alignment.centerRight,
                                    ),
                                    borderRadius: BorderRadius.circular(20.r),
                                    boxShadow: [
                                      BoxShadow(
                                        color: const Color(0xFF1D4ED8).withValues(alpha: 0.38),
                                        blurRadius: 16,
                                        offset: const Offset(0, 6),
                                      ),
                                    ],
                                  ),
                                  child: Row(
                                    mainAxisAlignment: MainAxisAlignment.spaceBetween,
                                    children: [
                                      const SizedBox(width: 32),
                                      Expanded(
                                        child: Center(
                                          child: _isLoading
                                              ? const SizedBox(
                                                  width: 22,
                                                  height: 22,
                                                  child: CircularProgressIndicator(
                                                    color: Colors.white,
                                                    strokeWidth: 2.5,
                                                  ),
                                                )
                                              : Text(
                                                  'Login',
                                                  style: GoogleFonts.inter(
                                                    color: Colors.white,
                                                    fontSize: 16.sp,
                                                    fontWeight: FontWeight.w800,
                                                    letterSpacing: 0.4,
                                                  ),
                                                ),
                                        ),
                                      ),
                                      Container(
                                        width: 34.w,
                                        height: 34.w,
                                        decoration: BoxDecoration(
                                          color: Colors.white.withValues(alpha: 0.22),
                                          shape: BoxShape.circle,
                                        ),
                                        child: const Center(
                                          child: Icon(Icons.arrow_forward_rounded, color: Colors.white, size: 18),
                                        ),
                                      ),
                                    ],
                                  ),
                                ),
                              ),
                            ).animate().scale(duration: 150.ms),

                            if (ApiConfig.showDemoLogin) ...[
                              SizedBox(height: 20.h),

                              // Quick Demo Selector for Student, Teacher, Principal, Admin
                              Container(
                                padding: EdgeInsets.symmetric(horizontal: 10.w, vertical: 10.h),
                                decoration: BoxDecoration(
                                  color: const Color(0xFFF8FAFC),
                                  borderRadius: BorderRadius.circular(14.r),
                                  border: Border.all(color: const Color(0xFFE2E8F0)),
                                ),
                                child: Column(
                                  crossAxisAlignment: CrossAxisAlignment.start,
                                  children: [
                                    Row(
                                      children: [
                                        const Icon(Icons.touch_app_rounded, color: Color(0xFF64748B), size: 14),
                                        SizedBox(width: 5.w),
                                        Text(
                                          'Quick Demo Select:',
                                          style: GoogleFonts.inter(
                                            fontSize: 11.sp,
                                            fontWeight: FontWeight.w700,
                                            color: const Color(0xFF64748B),
                                          ),
                                        ),
                                      ],
                                    ),
                                    SizedBox(height: 8.h),
                                    Row(
                                      children: [
                                        Expanded(
                                          child: _buildDemoPill(
                                            label: 'Student',
                                            user: 'student@jhschool.local',
                                            color: const Color(0xFF059669),
                                            bgColor: const Color(0xFFDCFCE7),
                                            icon: Icons.school_rounded,
                                          ),
                                        ),
                                        SizedBox(width: 5.w),
                                        Expanded(
                                          child: _buildDemoPill(
                                            label: 'Teacher',
                                            user: 'teacher@jhschool.local',
                                            color: const Color(0xFF2563EB),
                                            bgColor: const Color(0xFFDBEAFE),
                                            icon: Icons.menu_book_rounded,
                                          ),
                                        ),
                                        SizedBox(width: 5.w),
                                        Expanded(
                                          child: _buildDemoPill(
                                            label: 'Principal',
                                            user: 'admin1@jhschool.local',
                                            color: const Color(0xFFD97706),
                                            bgColor: const Color(0xFFFEF3C7),
                                            icon: Icons.apartment_rounded,
                                          ),
                                        ),
                                        SizedBox(width: 5.w),
                                        Expanded(
                                          child: _buildDemoPill(
                                            label: 'Admin',
                                            user: 'superadmin',
                                            color: const Color(0xFF7C3AED),
                                            bgColor: const Color(0xFFF3E8FF),
                                            icon: Icons.admin_panel_settings_rounded,
                                          ),
                                        ),
                                      ],
                                    ),
                                  ],
                                ),
                              ),
                            ],
                          ],
                        ),
                      ).animate().fadeIn(duration: 450.ms).slideY(begin: 0.08, end: 0, curve: Curves.easeOutCubic),
                    ],
                  ),
                ),
              ),
            ],
          ),
        ),
      ),
    );
  }

  Widget _buildErrorBanner(String message) {
    return Container(
      padding: EdgeInsets.symmetric(horizontal: 14.w, vertical: 10.h),
      decoration: BoxDecoration(
        color: const Color(0xFFFEE2E2),
        borderRadius: BorderRadius.circular(12.r),
        border: Border.all(color: const Color(0xFFFCA5A5)),
      ),
      child: Row(
        children: [
          const Icon(Icons.error_outline_rounded, color: Color(0xFFDC2626), size: 18),
          SizedBox(width: 8.w),
          Expanded(
            child: Text(
              message,
              style: GoogleFonts.inter(
                color: const Color(0xFFB91C1C),
                fontSize: 12.sp,
                fontWeight: FontWeight.w600,
              ),
            ),
          ),
        ],
      ),
    ).animate().shake(duration: 350.ms);
  }

  Widget _buildDemoPill({
    required String label,
    required String user,
    required Color color,
    required Color bgColor,
    required IconData icon,
  }) {
    return GestureDetector(
      onTap: () {
        HapticFeedback.lightImpact();
        setState(() {
          _usernameController.text = user;
          _errorMessage = null;
        });
        if (_passwordController.text.isEmpty) {
          _passFocus.requestFocus();
        }
      },
      child: Container(
        padding: EdgeInsets.symmetric(vertical: 6.h, horizontal: 4.w),
        decoration: BoxDecoration(
          color: bgColor,
          borderRadius: BorderRadius.circular(10.r),
          border: Border.all(color: color.withValues(alpha: 0.3)),
        ),
        child: Row(
          mainAxisAlignment: MainAxisAlignment.center,
          children: [
            Icon(icon, color: color, size: 14.sp),
            SizedBox(width: 4.w),
            Flexible(
              child: Text(
                label,
                maxLines: 1,
                overflow: TextOverflow.ellipsis,
                style: GoogleFonts.inter(
                  color: color,
                  fontSize: 11.5.sp,
                  fontWeight: FontWeight.w800,
                ),
              ),
            ),
          ],
        ),
      ),
    );
  }
}

/// Realistic 3D Glossy Bubble Widget with Spherical Light, Specular Shine, and Golden Bead support
class _GlossyBubble extends StatelessWidget {
  final double size;
  final List<Color> colors;
  final double opacity;
  final bool hasSpecular;
  final bool isGolden;

  const _GlossyBubble({
    required this.size,
    required this.colors,
    this.opacity = 0.88,
    this.hasSpecular = true,
    this.isGolden = false,
  });

  @override
  Widget build(BuildContext context) {
    return Container(
      width: size,
      height: size,
      decoration: BoxDecoration(
        shape: BoxShape.circle,
        gradient: RadialGradient(
          center: const Alignment(-0.35, -0.38),
          radius: 0.88,
          colors: isGolden
              ? [
                  const Color(0xFFFFFBEB).withValues(alpha: opacity),
                  const Color(0xFFFDE047).withValues(alpha: opacity),
                  const Color(0xFFF59E0B).withValues(alpha: opacity),
                  const Color(0xFFB45309).withValues(alpha: opacity),
                  const Color(0xFF78350F).withValues(alpha: opacity),
                ]
              : colors.map((c) => c.withValues(alpha: opacity)).toList(),
          stops: isGolden
              ? const [0.0, 0.25, 0.55, 0.85, 1.0]
              : (colors.length == 4
                  ? const [0.0, 0.35, 0.7, 1.0]
                  : (colors.length == 3 ? const [0.0, 0.45, 1.0] : null)),
        ),
        boxShadow: [
          BoxShadow(
            color: (isGolden ? const Color(0xFFF59E0B) : (colors.isNotEmpty ? colors.last : Colors.blue))
                .withValues(alpha: 0.32),
            blurRadius: size * 0.28,
            spreadRadius: size * 0.02,
            offset: Offset(0, size * 0.09),
          ),
          if (!isGolden && colors.isNotEmpty)
            BoxShadow(
              color: colors.first.withValues(alpha: 0.18),
              blurRadius: size * 0.18,
              offset: Offset(-size * 0.04, -size * 0.04),
            ),
        ],
      ),
      child: hasSpecular
          ? Stack(
              children: [
                // Primary curved specular reflection
                Positioned(
                  top: size * 0.13,
                  left: size * 0.15,
                  child: Transform.rotate(
                    angle: -0.55,
                    child: Container(
                      width: size * 0.32,
                      height: size * 0.17,
                      decoration: BoxDecoration(
                        gradient: RadialGradient(
                          colors: [
                            Colors.white.withValues(alpha: isGolden ? 0.95 : 0.7),
                            Colors.white.withValues(alpha: 0.0),
                          ],
                        ),
                        borderRadius: BorderRadius.all(Radius.elliptical(size * 0.32, size * 0.17)),
                      ),
                    ),
                  ),
                ),
                // Secondary subtle rim reflection
                Positioned(
                  bottom: size * 0.14,
                  right: size * 0.16,
                  child: Container(
                    width: size * 0.14,
                    height: size * 0.09,
                    decoration: BoxDecoration(
                      color: Colors.white.withValues(alpha: 0.22),
                      borderRadius: BorderRadius.all(Radius.elliptical(size * 0.14, size * 0.09)),
                    ),
                  ),
                ),
              ],
            )
          : null,
    );
  }
}
