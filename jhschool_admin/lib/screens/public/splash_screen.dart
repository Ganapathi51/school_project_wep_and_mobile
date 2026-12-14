import 'dart:async';
import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:flutter_animate/flutter_animate.dart';
import 'package:flutter_screenutil/flutter_screenutil.dart';
import 'package:google_fonts/google_fonts.dart';
import '../../models/models.dart';
import '../../state/app_state.dart';

class SplashScreen extends StatefulWidget {
  final AppState state;
  final Duration duration;
  final VoidCallback? onComplete;

  const SplashScreen({
    super.key,
    required this.state,
    this.duration = const Duration(milliseconds: 2800),
    this.onComplete,
  });

  @override
  State<SplashScreen> createState() => _SplashScreenState();
}

class _SplashScreenState extends State<SplashScreen>
    with SingleTickerProviderStateMixin {
  late final AnimationController _progressController;
  Timer? _navigationTimer;
  Timer? _statusTimer;
  bool _hasNavigated = false;

  final List<String> _statusMessages = [
    'Initializing School Portal...',
    'Loading Academic System...',
    'Connecting to JH Database...',
    'Welcome to JH School! ✨',
  ];
  int _currentStatusIndex = 0;

  @override
  void initState() {
    super.initState();

    _progressController = AnimationController(
      vsync: this,
      duration: widget.duration,
    )..forward();

    // Cycle status messages smoothly
    _statusTimer = Timer.periodic(
      Duration(milliseconds: widget.duration.inMilliseconds ~/ 4),
      (timer) {
        if (mounted && _currentStatusIndex < _statusMessages.length - 1) {
          setState(() {
            _currentStatusIndex++;
          });
        }
      },
    );

    // Auto navigate after duration
    _navigationTimer = Timer(widget.duration + const Duration(milliseconds: 200), () {
      _proceed();
    });
  }

  void _proceed() {
    if (_hasNavigated || !mounted) return;
    _hasNavigated = true;
    _navigationTimer?.cancel();
    _statusTimer?.cancel();

    if (widget.onComplete != null) {
      widget.onComplete!();
    } else {
      if (widget.state.isAuthenticated) {
        // Automatically proceed directly into portal if already logged in
        final defaultScreen = widget.state.currentRole == UserRole.teacher ? 'overview' : 'dashboard';
        widget.state.navigate(defaultScreen);
      } else {
        // Start from Admin Login Screen (Mockup Screen 2)
        widget.state.navigate('login');
      }
    }
  }

  @override
  void dispose() {
    _navigationTimer?.cancel();
    _statusTimer?.cancel();
    _progressController.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    return AnnotatedRegion<SystemUiOverlayStyle>(
      value: const SystemUiOverlayStyle(
        statusBarColor: Colors.transparent,
        statusBarIconBrightness: Brightness.light,
        statusBarBrightness: Brightness.dark,
        systemNavigationBarColor: Color(0xFF020E28),
        systemNavigationBarDividerColor: Colors.transparent,
        systemNavigationBarIconBrightness: Brightness.light,
      ),
      child: Scaffold(
        backgroundColor: const Color(0xFF031438),
        body: GestureDetector(
          onTap: _proceed,
          behavior: HitTestBehavior.opaque,
          child: Stack(
            fit: StackFit.expand,
            children: [
              // 1. Deep Cosmic Radial & Linear Background
              _buildBackgroundGradient(),

              // 2. Ambient Light Flares & Glowing Orbs
              _buildAmbientGlows(),

              // 3. Floating 3D Educational Elements (Globe, Cap, Book, Pencil, Stars)
              _buildFloatingAssets(),

              // 4. Center Hero Section: School Seal, Name, Arabic Motto, Tagline
              Center(
                child: SingleChildScrollView(
                  physics: const NeverScrollableScrollPhysics(),
                  child: Padding(
                    padding: EdgeInsets.symmetric(horizontal: 24.w),
                    child: Column(
                      mainAxisAlignment: MainAxisAlignment.center,
                      mainAxisSize: MainAxisSize.min,
                      children: [
                        SizedBox(height: 20.h),
                        _buildSchoolSeal(),
                        SizedBox(height: 24.h),
                        _buildSchoolTitle(),
                        SizedBox(height: 12.h),
                        _buildArabicMottoPill(),
                        SizedBox(height: 14.h),
                        _buildSchoolTaglines(),
                      ],
                    ),
                  ),
                ),
              ),

              // 5. Bottom Loading Indicator, Status & Skip prompt
              Positioned(
                left: 24.w,
                right: 24.w,
                bottom: 36.h,
                child: _buildBottomProgressSection(),
              ),
            ],
          ),
        ),
      ),
    );
  }

  // --- Background Elements ---

  Widget _buildBackgroundGradient() {
    return Container(
      decoration: const BoxDecoration(
        gradient: LinearGradient(
          colors: [
            Color(0xFF020C24),
            Color(0xFF041A48),
            Color(0xFF092E74),
            Color(0xFF051D52),
            Color(0xFF020E28),
          ],
          stops: [0.0, 0.25, 0.55, 0.82, 1.0],
          begin: Alignment.topCenter,
          end: Alignment.bottomCenter,
        ),
      ),
    );
  }

  Widget _buildAmbientGlows() {
    return Stack(
      children: [
        // Center-top large soft golden-blue radial aura
        Positioned(
          top: 180.h,
          left: 45.w,
          right: 45.w,
          child: Container(
            height: 300.h,
            decoration: BoxDecoration(
              shape: BoxShape.circle,
              gradient: RadialGradient(
                colors: [
                  const Color(0xFF1E5BB5).withValues(alpha: 0.35),
                  const Color(0xFFF59E0B).withValues(alpha: 0.08),
                  Colors.transparent,
                ],
                stops: const [0.0, 0.45, 1.0],
              ),
            ),
          )
              .animate(onPlay: (c) => c.repeat(reverse: true))
              .scale(
                duration: 3000.ms,
                begin: const Offset(0.9, 0.9),
                end: const Offset(1.15, 1.15),
                curve: Curves.easeInOut,
              ),
        ),

        // Bottom right subtle cyan-blue glow
        Positioned(
          bottom: -50.h,
          right: -50.w,
          child: Container(
            width: 200.w,
            height: 200.w,
            decoration: BoxDecoration(
              shape: BoxShape.circle,
              gradient: RadialGradient(
                colors: [
                  const Color(0xFF0E7490).withValues(alpha: 0.25),
                  Colors.transparent,
                ],
              ),
            ),
          ),
        ),

        // Top left subtle navy-indigo glow
        Positioned(
          top: -40.h,
          left: -40.w,
          child: Container(
            width: 180.w,
            height: 180.w,
            decoration: BoxDecoration(
              shape: BoxShape.circle,
              gradient: RadialGradient(
                colors: [
                  const Color(0xFF3B82F6).withValues(alpha: 0.20),
                  Colors.transparent,
                ],
              ),
            ),
          ),
        ),
      ],
    );
  }

  Widget _buildFloatingAssets() {
    return Stack(
      children: [
        // 1. Floating 3D Globe - Top Left
        Positioned(
          top: 55.h,
          left: 18.w,
          child: Image.asset(
            'assets/images/earth.png',
            width: 68.w,
            height: 68.w,
            fit: BoxFit.contain,
          )
              .animate(onPlay: (c) => c.repeat(reverse: true))
              .moveY(
                duration: 3200.ms,
                begin: 0,
                end: -14.h,
                curve: Curves.easeInOut,
              )
              .rotate(
                duration: 5000.ms,
                begin: -0.05,
                end: 0.05,
                curve: Curves.easeInOut,
              ),
        ),

        // 2. Floating 3D Graduation Cap - Top Right
        Positioned(
          top: 52.h,
          right: 20.w,
          child: Image.asset(
            'assets/images/cap.png',
            width: 74.w,
            height: 74.w,
            fit: BoxFit.contain,
          )
              .animate(onPlay: (c) => c.repeat(reverse: true))
              .moveY(
                duration: 3600.ms,
                begin: 0,
                end: 12.h,
                curve: Curves.easeInOut,
              )
              .rotate(
                duration: 4500.ms,
                begin: 0.04,
                end: -0.04,
                curve: Curves.easeInOut,
              ),
        ),

        // 3. Floating 3D Open Book - Bottom Left
        Positioned(
          bottom: 110.h,
          left: 18.w,
          child: Image.asset(
            'assets/images/book.png',
            width: 70.w,
            height: 70.w,
            fit: BoxFit.contain,
          )
              .animate(onPlay: (c) => c.repeat(reverse: true))
              .moveY(
                duration: 3800.ms,
                begin: 0,
                end: -10.h,
                curve: Curves.easeInOut,
              )
              .scale(
                duration: 3800.ms,
                begin: const Offset(0.95, 0.95),
                end: const Offset(1.05, 1.05),
                curve: Curves.easeInOut,
              ),
        ),

        // 4. Floating 3D Pencil - Bottom Right
        Positioned(
          bottom: 112.h,
          right: 18.w,
          child: Image.asset(
            'assets/images/pencel.png',
            width: 66.w,
            height: 66.w,
            fit: BoxFit.contain,
          )
              .animate(onPlay: (c) => c.repeat(reverse: true))
              .moveY(
                duration: 3400.ms,
                begin: 0,
                end: 14.h,
                curve: Curves.easeInOut,
              )
              .rotate(
                duration: 4000.ms,
                begin: -0.06,
                end: 0.06,
                curve: Curves.easeInOut,
              ),
        ),

        // 5. Twinkling Golden Star 1 - Near Top Middle
        Positioned(
          top: 135.h,
          right: 100.w,
          child: Image.asset(
            'assets/images/star.png',
            width: 28.w,
            height: 28.w,
            fit: BoxFit.contain,
          )
              .animate(onPlay: (c) => c.repeat(reverse: true))
              .scale(
                duration: 2200.ms,
                begin: const Offset(0.7, 0.7),
                end: const Offset(1.2, 1.2),
                curve: Curves.easeInOut,
              ),
        ),

        // 6. Twinkling Golden Star 2 - Near Middle Left
        Positioned(
          top: 280.h,
          left: 30.w,
          child: Image.asset(
            'assets/images/star.png',
            width: 22.w,
            height: 22.w,
            fit: BoxFit.contain,
          )
              .animate(onPlay: (c) => c.repeat(reverse: true))
              .scale(
                duration: 1800.ms,
                begin: const Offset(1.1, 1.1),
                end: const Offset(0.6, 0.6),
                curve: Curves.easeInOut,
              ),
        ),

        // 7. Twinkling Golden Star 3 - Near Middle Right
        Positioned(
          top: 320.h,
          right: 32.w,
          child: Image.asset(
            'assets/images/star.png',
            width: 24.w,
            height: 24.w,
            fit: BoxFit.contain,
          )
              .animate(onPlay: (c) => c.repeat(reverse: true))
              .scale(
                duration: 2500.ms,
                begin: const Offset(0.75, 0.75),
                end: const Offset(1.25, 1.25),
                curve: Curves.easeInOut,
              ),
        ),
      ],
    );
  }

  // --- Center Hero Section ---

  Widget _buildSchoolSeal() {
    return Stack(
      alignment: Alignment.center,
      children: [
        // Multi-ring glowing background behind the logo
        Container(
          width: 170.w,
          height: 170.w,
          decoration: BoxDecoration(
            shape: BoxShape.circle,
            boxShadow: [
              BoxShadow(
                color: const Color(0xFFF59E0B).withValues(alpha: 0.25),
                blurRadius: 40,
                spreadRadius: 8,
              ),
              BoxShadow(
                color: const Color(0xFF2563EB).withValues(alpha: 0.40),
                blurRadius: 55,
                spreadRadius: 15,
              ),
            ],
          ),
        ),

        // Outer golden decorative dashed/spinning ring
        Container(
          width: 162.w,
          height: 162.w,
          decoration: BoxDecoration(
            shape: BoxShape.circle,
            border: Border.all(
              color: const Color(0xFFF59E0B).withValues(alpha: 0.35),
              width: 1.5,
            ),
          ),
        )
            .animate(onPlay: (c) => c.repeat())
            .rotate(duration: 12000.ms),

        // Inner glowing border
        Container(
          width: 150.w,
          height: 150.w,
          decoration: BoxDecoration(
            shape: BoxShape.circle,
            border: Border.all(
              color: Colors.white.withValues(alpha: 0.20),
              width: 1.2,
            ),
          ),
        ),

        // Authentic JH School Seal Image
        Hero(
          tag: 'jh_school_seal',
          child: Image.asset(
            'assets/images/logo.png',
            width: 142.w,
            height: 142.w,
            fit: BoxFit.contain,
          ),
        ),
      ],
    )
        .animate()
        .scale(
          duration: 900.ms,
          begin: const Offset(0.65, 0.65),
          end: const Offset(1.0, 1.0),
          curve: Curves.easeOutBack,
        )
        .fadeIn(duration: 800.ms)
        .shimmer(
          delay: 1000.ms,
          duration: 1600.ms,
          color: Colors.white.withValues(alpha: 0.25),
        );
  }

  Widget _buildSchoolTitle() {
    return Column(
      children: [
        // Shiny Gradient JH SCHOOL text
        ShaderMask(
          shaderCallback: (bounds) => const LinearGradient(
            colors: [
              Color(0xFFFFFFFF),
              Color(0xFFFEF3C7),
              Color(0xFFFCD34D),
              Color(0xFFF59E0B),
              Color(0xFFFFFFFF),
            ],
            stops: [0.0, 0.25, 0.5, 0.75, 1.0],
            begin: Alignment.topLeft,
            end: Alignment.bottomRight,
          ).createShader(bounds),
          child: Text(
            'JH SCHOOL',
            textAlign: TextAlign.center,
            style: GoogleFonts.outfit(
              fontSize: 34.sp,
              fontWeight: FontWeight.w900,
              letterSpacing: 4.5,
              color: Colors.white,
              height: 1.1,
            ),
          ),
        ),
      ],
    )
        .animate()
        .fadeIn(delay: 300.ms, duration: 600.ms)
        .moveY(begin: 18, end: 0, duration: 600.ms, curve: Curves.easeOutCubic);
  }

  Widget _buildArabicMottoPill() {
    return Container(
      padding: EdgeInsets.symmetric(horizontal: 16.w, vertical: 6.h),
      decoration: BoxDecoration(
        color: const Color(0xFF0F2B66).withValues(alpha: 0.60),
        borderRadius: BorderRadius.circular(24.r),
        border: Border.all(
          color: const Color(0xFFF59E0B).withValues(alpha: 0.50),
          width: 1.2,
        ),
        boxShadow: [
          BoxShadow(
            color: const Color(0xFFF59E0B).withValues(alpha: 0.15),
            blurRadius: 16,
            spreadRadius: 1,
          ),
        ],
      ),
      child: Row(
        mainAxisSize: MainAxisSize.min,
        children: [
          Text(
            '✨',
            style: TextStyle(fontSize: 12.sp),
          ),
          SizedBox(width: 8.w),
          Text(
            'رَّبِّ زِدْنِي عِلْمًا',
            textDirection: TextDirection.rtl,
            style: GoogleFonts.amiri(
              fontSize: 17.sp,
              fontWeight: FontWeight.w700,
              color: const Color(0xFFFDE68A),
              height: 1.2,
            ),
          ),
          SizedBox(width: 8.w),
          Text(
            '✨',
            style: TextStyle(fontSize: 12.sp),
          ),
        ],
      ),
    )
        .animate()
        .fadeIn(delay: 500.ms, duration: 600.ms)
        .scale(
          delay: 500.ms,
          duration: 600.ms,
          begin: const Offset(0.85, 0.85),
          curve: Curves.easeOutBack,
        );
  }

  Widget _buildSchoolTaglines() {
    return Column(
      children: [
        // Subtitle English
        Text(
          'J.H. NURSERY & PRIMARY SCHOOL',
          textAlign: TextAlign.center,
          style: GoogleFonts.outfit(
            fontSize: 12.5.sp,
            fontWeight: FontWeight.w700,
            letterSpacing: 2.2,
            color: Colors.white.withValues(alpha: 0.95),
          ),
        ),
        SizedBox(height: 4.h),

        // Location & Founded
        Text(
          'VILLUNGACORAI • EXCELLENCE IN EDUCATION',
          textAlign: TextAlign.center,
          style: GoogleFonts.outfit(
            fontSize: 10.5.sp,
            fontWeight: FontWeight.w500,
            letterSpacing: 1.8,
            color: const Color(0xFF93C5FD),
          ),
        ),
        SizedBox(height: 8.h),

        // Tamil School Motto Badge
        Container(
          padding: EdgeInsets.symmetric(horizontal: 12.w, vertical: 3.h),
          decoration: BoxDecoration(
            color: Colors.white.withValues(alpha: 0.08),
            borderRadius: BorderRadius.circular(12.r),
          ),
          child: Text(
            'அறிவும் ஒழுக்கமும் உயர்வு தரும்',
            textAlign: TextAlign.center,
            style: GoogleFonts.outfit(
              fontSize: 11.sp,
              fontWeight: FontWeight.w600,
              color: const Color(0xFFE2E8F0),
              letterSpacing: 0.5,
            ),
          ),
        ),
      ],
    )
        .animate()
        .fadeIn(delay: 700.ms, duration: 600.ms)
        .moveY(begin: 14, end: 0, duration: 600.ms, curve: Curves.easeOutCubic);
  }

  // --- Bottom Progress & Loader ---

  Widget _buildBottomProgressSection() {
    return Column(
      mainAxisSize: MainAxisSize.min,
      children: [
        // Cycling status message
        AnimatedSwitcher(
          duration: const Duration(milliseconds: 350),
          transitionBuilder: (child, animation) {
            return FadeTransition(
              opacity: animation,
              child: SlideTransition(
                position: Tween<Offset>(
                  begin: const Offset(0, 0.3),
                  end: Offset.zero,
                ).animate(animation),
                child: child,
              ),
            );
          },
          child: Text(
            _statusMessages[_currentStatusIndex],
            key: ValueKey<int>(_currentStatusIndex),
            textAlign: TextAlign.center,
            style: GoogleFonts.outfit(
              fontSize: 12.5.sp,
              fontWeight: FontWeight.w500,
              color: const Color(0xFFBAE6FD),
              letterSpacing: 0.4,
            ),
          ),
        ),
        SizedBox(height: 12.h),

        // Sleek Glowing Progress Bar
        ClipRRect(
          borderRadius: BorderRadius.circular(8.r),
          child: Container(
            height: 5.h,
            width: double.infinity,
            color: Colors.white.withValues(alpha: 0.12),
            child: AnimatedBuilder(
              animation: _progressController,
              builder: (context, child) {
                return FractionallySizedBox(
                  alignment: Alignment.centerLeft,
                  widthFactor: _progressController.value.clamp(0.0, 1.0),
                  child: Container(
                    decoration: BoxDecoration(
                      gradient: const LinearGradient(
                        colors: [
                          Color(0xFF38BDF8),
                          Color(0xFF3B82F6),
                          Color(0xFFF59E0B),
                        ],
                      ),
                      boxShadow: [
                        BoxShadow(
                          color: const Color(0xFF38BDF8).withValues(alpha: 0.6),
                          blurRadius: 8,
                          spreadRadius: 1,
                        ),
                      ],
                    ),
                  ),
                );
              },
            ),
          ),
        ),
        SizedBox(height: 16.h),

        // Skip prompt / Version label Row
        Row(
          mainAxisAlignment: MainAxisAlignment.spaceBetween,
          children: [
            Text(
              'v1.0.0 • JH Management',
              style: GoogleFonts.outfit(
                fontSize: 10.sp,
                fontWeight: FontWeight.w400,
                color: Colors.white.withValues(alpha: 0.45),
              ),
            ),
            Row(
              mainAxisSize: MainAxisSize.min,
              children: [
                Text(
                  'Tap to skip',
                  style: GoogleFonts.outfit(
                    fontSize: 10.5.sp,
                    fontWeight: FontWeight.w500,
                    color: const Color(0xFF93C5FD).withValues(alpha: 0.8),
                  ),
                ),
                SizedBox(width: 4.w),
                Icon(
                  Icons.arrow_forward_ios_rounded,
                  size: 9.sp,
                  color: const Color(0xFF93C5FD).withValues(alpha: 0.8),
                ),
              ],
            ),
          ],
        ),
      ],
    ).animate().fadeIn(delay: 900.ms, duration: 600.ms);
  }
}
