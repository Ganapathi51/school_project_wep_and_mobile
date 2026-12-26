import 'package:flutter/material.dart';
import 'package:flutter_animate/flutter_animate.dart';
import 'package:flutter_screenutil/flutter_screenutil.dart';
import 'package:google_fonts/google_fonts.dart';
import 'package:jhschool/data/mock_data.dart';
import 'package:jhschool/models/models.dart';
import 'package:jhschool/modules/student/services/student_service.dart';
import 'package:jhschool/state/app_state.dart';
import 'package:jhschool/widgets/notification_sheet.dart';

class StudentDashboardScreen extends StatefulWidget {
  final AppState state;

  const StudentDashboardScreen({super.key, required this.state});

  @override
  State<StudentDashboardScreen> createState() => _StudentDashboardScreenState();
}

class _StudentDashboardScreenState extends State<StudentDashboardScreen> {
  int _refreshKey = 0;
  StudentProfile? _liveProfile;
  StudentAttendanceSummary? _liveAttendance;

  @override
  void initState() {
    super.initState();
    if (widget.state.hasApiSession) {
      _loadDashboard();
    }
  }

  Future<void> _loadDashboard() async {
    try {
      final profile = await widget.state.studentService.fetchMyProfile(
        widget.state.authUser?.studentId,
      );
      StudentAttendanceSummary? att;
      try {
        att = await widget.state.studentService.fetchMyAttendanceSummary();
      } catch (_) {}
      if (!mounted) return;
      setState(() {
        if (profile != null) _liveProfile = profile;
        if (att != null) _liveAttendance = att;
      });
    } catch (_) {}
  }

  Future<void> _handleRefresh() async {
    if (widget.state.hasApiSession) {
      await _loadDashboard();
    } else {
      await Future.delayed(const Duration(milliseconds: 650));
    }
    if (mounted) {
      setState(() {
        _refreshKey++;
      });
    }
  }

  @override
  Widget build(BuildContext context) {
    final student = _liveProfile ??
        (widget.state.hasApiSession && widget.state.currentUser is StudentProfile
            ? widget.state.currentUser as StudentProfile
            : mockStudentThalha);

    final modules = [
      {'id': 'attendance', 'label': 'Attendance', 'arrow': 'blue', 'route': 'attendance'},
      {'id': 'homework', 'label': 'Homework', 'arrow': 'orange', 'route': 'homework'},
      {'id': 'timetable', 'label': 'Timetable', 'arrow': 'purple', 'route': 'timetable'},
      {'id': 'exams', 'label': 'Exams', 'arrow': 'pink', 'route': 'exams'},
      {'id': 'fees', 'label': 'Fees', 'arrow': 'blue', 'route': 'fees'},
      {'id': 'results', 'label': 'Results', 'arrow': 'pink', 'route': 'results'},
      {'id': 'notice', 'label': 'Notice', 'arrow': 'orange', 'route': 'events'},
      {'id': 'gallery', 'label': 'Gallery', 'arrow': 'purple', 'route': 'gallery'},
      {'id': 'subject', 'label': 'Subject', 'arrow': 'blue', 'route': 'subject'},
      {'id': 'messages', 'label': 'Messages', 'arrow': 'blue', 'route': 'messages'},
      {'id': 'teachers', 'label': 'Teachers', 'arrow': 'purple', 'route': 'teachers'},
      {'id': 'contact', 'label': 'Contact', 'arrow': 'blue', 'route': 'contact'},
    ];

    return Scaffold(
      backgroundColor: const Color(0xFFF8FAFC),
      body: RefreshIndicator(
        color: const Color(0xFF0A65D8),
        backgroundColor: Colors.white,
        onRefresh: _handleRefresh,
        child: SingleChildScrollView(
          physics: const AlwaysScrollableScrollPhysics(parent: BouncingScrollPhysics()),
          key: ValueKey(_refreshKey),
          child: Column(
            children: [
              // 1. Top Sky & School Building Hero Section with Animated Elements
              _buildTopHero(context),

              // Pull profile card slightly up over the curved hero section
              Transform.translate(
                offset: Offset(0, -28.h),
                child: Column(
                  children: [
                    // 2. Student Profile Card with Avatar & Trophy Animation
                    _buildProfileCard(context, student),

                    SizedBox(height: 12.h),

                    // 3. Today's Hadith Banner with Shimmer & Scale Animation
                    _buildHadithBanner(context),

                    SizedBox(height: 14.h),

                    // 4. Quick Action 4x3 Grid (12 Modules) with Staggered Entrance & Press Feedback
                    _buildModulesGrid(context, modules),

                    SizedBox(height: 14.h),

                    // 5. Bottom Two Info Cards (Upcoming Exam & Animated Attendance Gauge)
                    _buildBottomInfoCards(context),

                    SizedBox(height: 16.h),
                  ],
                ),
              ),
            ],
          ),
        ),
      ),
    );
  }

  // --- 1. Top Hero Section ---
  Widget _buildTopHero(BuildContext context) {
    return Container(
      width: double.infinity,
      decoration: const BoxDecoration(
        color: Color(0xFF0A65D8),
      ),
      child: Stack(
        children: [
          // Background Illustration (home_top.png)
          Positioned.fill(
            child: Image.asset(
              'assets/images/home_top.png',
              fit: BoxFit.cover,
              alignment: Alignment.topCenter,
            ),
          ),

          // Subtle protective gradient overlay for high contrast
          Positioned.fill(
            child: Container(
              decoration: BoxDecoration(
                gradient: LinearGradient(
                  colors: [
                    Colors.black.withValues(alpha: 0.18),
                    Colors.transparent,
                    const Color(0xFF0A65D8).withValues(alpha: 0.25),
                  ],
                  begin: Alignment.topCenter,
                  end: Alignment.bottomCenter,
                ),
              ),
            ),
          ),

          // Ambient Floating Stars in the Top Sky
          Positioned(
            top: 48.h,
            right: 28.w,
            child: Image.asset(
              'assets/images/star.png',
              width: 14.w,
              height: 14.w,
              errorBuilder: (_, _, _) => const SizedBox(),
            )
                .animate(onPlay: (c) => c.repeat(reverse: true))
                .moveY(begin: 0, end: -4.5, duration: 2000.ms, curve: Curves.easeInOut)
                .fade(begin: 0.45, end: 0.95, duration: 2000.ms),
          ),
          Positioned(
            top: 86.h,
            left: 20.w,
            child: Image.asset(
              'assets/images/star.png',
              width: 10.w,
              height: 10.w,
              errorBuilder: (_, _, _) => const SizedBox(),
            )
                .animate(onPlay: (c) => c.repeat(reverse: true))
                .moveY(begin: 0, end: -3.5, duration: 2400.ms, curve: Curves.easeInOut)
                .fade(begin: 0.35, end: 0.85, duration: 2400.ms),
          ),
          Positioned(
            top: 118.h,
            right: 76.w,
            child: Image.asset(
              'assets/images/star.png',
              width: 8.w,
              height: 8.w,
              errorBuilder: (_, _, _) => const SizedBox(),
            )
                .animate(onPlay: (c) => c.repeat(reverse: true))
                .moveY(begin: 0, end: -3, duration: 1700.ms, curve: Curves.easeInOut)
                .fade(begin: 0.25, end: 0.75, duration: 1700.ms),
          ),

          // Content
          SafeArea(
            bottom: false,
            child: Padding(
              padding: EdgeInsets.fromLTRB(16.w, 6.h, 16.w, 42.h),
              child: Column(
                mainAxisSize: MainAxisSize.min,
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  // Top Navigation Bar (School Crest on Left, Notification Bell on Right)
                  Row(
                    crossAxisAlignment: CrossAxisAlignment.center,
                    children: [
                      // School Crest & Title (Static Branding - does not navigate to login)
                      Expanded(
                        child: Row(
                          children: [
                            Container(
                              width: 34.w,
                              height: 34.w,
                              decoration: BoxDecoration(
                                shape: BoxShape.circle,
                                border: Border.all(color: Colors.white, width: 1.5),
                                color: Colors.white,
                                boxShadow: [
                                  BoxShadow(
                                    color: Colors.black.withValues(alpha: 0.15),
                                    blurRadius: 6,
                                  ),
                                ],
                              ),
                              child: ClipOval(
                                child: Image.asset(
                                  'assets/images/logo.png',
                                  fit: BoxFit.contain,
                                ),
                              ),
                            ),
                            SizedBox(width: 8.w),
                            Flexible(
                              child: Column(
                                crossAxisAlignment: CrossAxisAlignment.start,
                                mainAxisSize: MainAxisSize.min,
                                children: [
                                  Text(
                                    'JH NURSERY & PRIMARY SCHOOL',
                                    maxLines: 1,
                                    overflow: TextOverflow.ellipsis,
                                    style: GoogleFonts.outfit(
                                      color: Colors.white,
                                      fontSize: 10.5.sp,
                                      fontWeight: FontWeight.w900,
                                      letterSpacing: 0.4,
                                    ),
                                  ),
                                  Text(
                                    'V I L L U N G A C O R A I',
                                    maxLines: 1,
                                    overflow: TextOverflow.ellipsis,
                                    style: GoogleFonts.outfit(
                                      color: Colors.white.withValues(alpha: 0.85),
                                      fontSize: 7.5.sp,
                                      fontWeight: FontWeight.w700,
                                      letterSpacing: 1.6,
                                    ),
                                  ),
                                ],
                              ),
                            ),
                          ],
                        ),
                      )
                          .animate()
                          .fadeIn(duration: 450.ms, delay: 60.ms, curve: Curves.easeOut)
                          .scale(
                            begin: const Offset(0.92, 0.92),
                            end: const Offset(1, 1),
                            curve: Curves.easeOutBack,
                          ),

                      SizedBox(width: 10.w),

                      // Notification Bell with Badge (Normal Material Icon)
                      _InteractiveCard(
                        onTap: () {
                          showModalBottomSheet(
                            context: context,
                            isScrollControlled: true,
                            backgroundColor: Colors.transparent,
                            builder: (_) => NotificationSheet(state: widget.state),
                          );
                        },
                        child: Stack(
                          clipBehavior: Clip.none,
                          children: [
                            Container(
                              padding: EdgeInsets.all(7.w),
                              decoration: BoxDecoration(
                                color: Colors.white.withValues(alpha: 0.18),
                                borderRadius: BorderRadius.circular(12.r),
                                border: Border.all(
                                  color: Colors.white.withValues(alpha: 0.25),
                                  width: 1.0,
                                ),
                              ),
                              child: Icon(
                                Icons.notifications_rounded,
                                color: Colors.white,
                                size: 22.sp,
                              ),
                            ),
                            if (widget.state.unreadNotificationsCount > 0)
                              Positioned(
                                right: -1,
                                top: -1,
                                child: Container(
                                  width: 9.w,
                                  height: 9.w,
                                  decoration: BoxDecoration(
                                    color: const Color(0xFFEF4444),
                                    shape: BoxShape.circle,
                                    border: Border.all(color: Colors.white, width: 1.5),
                                    boxShadow: [
                                      BoxShadow(
                                        color: const Color(0xFFEF4444).withValues(alpha: 0.5),
                                        blurRadius: 4,
                                      ),
                                    ],
                                  ),
                                )
                                    .animate(onPlay: (c) => c.repeat(reverse: true))
                                    .scale(
                                      begin: const Offset(1, 1),
                                      end: const Offset(1.3, 1.3),
                                      duration: 1000.ms,
                                    ),
                              ),
                          ],
                        ),
                      )
                          .animate()
                          .fadeIn(duration: 400.ms, delay: 80.ms, curve: Curves.easeOut)
                          .slideX(begin: 0.2, end: 0, curve: Curves.easeOutBack),
                    ],
                  ),

                  SizedBox(height: 18.h),

                  // Welcome Greeting with Staggered Entrance
                  Text(
                    'Welcome Back,',
                    style: GoogleFonts.outfit(
                      color: Colors.white,
                      fontSize: 18.sp,
                      fontWeight: FontWeight.w700,
                    ),
                  )
                      .animate()
                      .fadeIn(duration: 450.ms, delay: 100.ms)
                      .slideY(begin: 0.2, end: 0, curve: Curves.easeOutCubic),
                  Text(
                    (_liveProfile?.name ??
                            (widget.state.hasApiSession
                                ? widget.state.authUser?.displayName
                                : null) ??
                            'THALHA')
                        .toUpperCase(),
                    style: GoogleFonts.outfit(
                      color: const Color(0xFFFFD54F),
                      fontSize: 26.sp,
                      fontWeight: FontWeight.w900,
                      letterSpacing: 0.6,
                    ),
                  )
                      .animate()
                      .fadeIn(duration: 500.ms, delay: 160.ms)
                      .slideX(begin: -0.15, end: 0, curve: Curves.easeOutBack)
                      .shimmer(delay: 1000.ms, duration: 1800.ms, color: Colors.white.withValues(alpha: 0.4)),
                  SizedBox(height: 2.h),

                  // Subtle golden curved accent bar
                  Container(
                    width: 38.w,
                    height: 3.h,
                    decoration: BoxDecoration(
                      color: const Color(0xFFFFD54F),
                      borderRadius: BorderRadius.circular(2.r),
                    ),
                  )
                      .animate()
                      .fadeIn(duration: 350.ms, delay: 220.ms)
                      .scaleX(
                        begin: 0,
                        end: 1,
                        alignment: Alignment.centerLeft,
                        curve: Curves.easeOutCubic,
                      ),

                  SizedBox(height: 5.h),
                  Text(
                    'Keep Learning, Keep Growing!',
                    style: GoogleFonts.outfit(
                      color: Colors.white.withValues(alpha: 0.95),
                      fontSize: 11.5.sp,
                      fontWeight: FontWeight.w500,
                    ),
                  )
                      .animate()
                      .fadeIn(duration: 450.ms, delay: 260.ms)
                      .slideY(begin: 0.15, end: 0, curve: Curves.easeOutCubic),
                ],
              ),
            ),
          ),
        ],
      ),
    );
  }

  // --- 2. Student Profile Hero Card ---
  Widget _buildProfileCard(BuildContext context, dynamic student) {
    return Container(
      margin: EdgeInsets.symmetric(horizontal: 14.w),
      padding: EdgeInsets.all(12.w),
      decoration: BoxDecoration(
        color: Colors.white,
        borderRadius: BorderRadius.circular(24.r),
        border: Border.all(color: const Color(0xFFE2E8F0)),
        boxShadow: [
          BoxShadow(
            color: const Color(0xFF0F172A).withValues(alpha: 0.07),
            blurRadius: 18,
            offset: const Offset(0, 6),
          ),
        ],
      ),
      child: Row(
        crossAxisAlignment: CrossAxisAlignment.center,
        children: [
          // Student Avatar with Camera Button
          _InteractiveCard(
            onTap: () => widget.state.navigate('profile'),
            child: Stack(
              clipBehavior: Clip.none,
              children: [
                Container(
                  width: 80.w,
                  height: 80.w,
                  decoration: BoxDecoration(
                    shape: BoxShape.circle,
                    border: Border.all(color: const Color(0xFF60A5FA), width: 3),
                  ),
                  child: ClipOval(
                    child: Image.asset(
                      'assets/images/icons/student_avatar.png',
                      fit: BoxFit.cover,
                      errorBuilder: (_, _, _) => Container(
                        color: const Color(0xFFDBEAFE),
                        child: Icon(Icons.person, size: 40.sp, color: const Color(0xFF2563EB)),
                      ),
                    ),
                  ),
                ).animate().scale(delay: 220.ms, duration: 420.ms, curve: Curves.easeOutBack),
                Positioned(
                  bottom: 0,
                  right: 0,
                  child: Image.asset(
                    'assets/images/icons/camera.png',
                    width: 22.w,
                    height: 22.w,
                    fit: BoxFit.contain,
                    errorBuilder: (_, _, _) => Container(
                      padding: EdgeInsets.all(4.w),
                      decoration: const BoxDecoration(
                        color: Color(0xFF0284C7),
                        shape: BoxShape.circle,
                      ),
                      child: Icon(Icons.camera_alt_rounded, color: Colors.white, size: 10.sp),
                    ),
                  ).animate().scale(delay: 360.ms, duration: 350.ms, curve: Curves.elasticOut),
                ),
              ],
            ),
          ),

          SizedBox(width: 10.w),

          // Student Details Column
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              mainAxisSize: MainAxisSize.min,
              children: [
                // Name & Class Badge Row
                Row(
                  children: [
                    Flexible(
                      child: Text(
                        student.name.toUpperCase(),
                        maxLines: 1,
                        overflow: TextOverflow.ellipsis,
                        style: GoogleFonts.outfit(
                          fontSize: 16.sp,
                          fontWeight: FontWeight.w900,
                          color: const Color(0xFF0F172A),
                        ),
                      ),
                    ),
                    SizedBox(width: 6.w),
                    Container(
                      padding: EdgeInsets.symmetric(horizontal: 7.w, vertical: 2.h),
                      decoration: BoxDecoration(
                        color: const Color(0xFFEDE9FE),
                        borderRadius: BorderRadius.circular(8.r),
                      ),
                      child: Text(
                        '${student.className} ${student.section}',
                        style: GoogleFonts.outfit(
                          fontSize: 8.5.sp,
                          fontWeight: FontWeight.w800,
                          color: const Color(0xFF4338CA),
                        ),
                      ),
                    ),
                  ],
                )
                    .animate()
                    .fadeIn(duration: 400.ms, delay: 260.ms)
                    .slideX(begin: -0.08, end: 0, curve: Curves.easeOutCubic),

                SizedBox(height: 6.h),

                // Roll No Row
                _detailRow(
                  iconAsset: 'assets/images/icons/roll_no.png',
                  label: 'Roll No',
                  value: Text(
                    '${student.rollNo}',
                    style: GoogleFonts.outfit(
                      fontSize: 11.sp,
                      fontWeight: FontWeight.w900,
                      color: const Color(0xFF0F172A),
                    ),
                  ),
                )
                    .animate()
                    .fadeIn(duration: 350.ms, delay: 300.ms)
                    .slideX(begin: -0.06, end: 0),

                SizedBox(height: 3.h),

                // Class Row
                _detailRow(
                  iconAsset: 'assets/images/icons/class.png',
                  label: 'Class',
                  value: Text(
                    '${student.className} ${student.section}',
                    maxLines: 1,
                    overflow: TextOverflow.ellipsis,
                    style: GoogleFonts.outfit(
                      fontSize: 11.sp,
                      fontWeight: FontWeight.w900,
                      color: const Color(0xFF0F172A),
                    ),
                  ),
                )
                    .animate()
                    .fadeIn(duration: 350.ms, delay: 340.ms)
                    .slideX(begin: -0.06, end: 0),

                SizedBox(height: 3.h),

                // Attendance Row
                _detailRow(
                  iconAsset: 'assets/images/icons/attendance_stat.png',
                  label: 'Attendance',
                  value: Container(
                    padding: EdgeInsets.symmetric(horizontal: 6.w, vertical: 1.5.h),
                    decoration: BoxDecoration(
                      color: const Color(0xFFD1FAE5),
                      borderRadius: BorderRadius.circular(8.r),
                    ),
                    child: Text(
                      '${(_liveAttendance != null && _liveAttendance!.totalWorkingDays > 0 ? _liveAttendance!.percentage : student.attendanceRate).round()}%',
                      style: GoogleFonts.outfit(
                        fontSize: 9.5.sp,
                        fontWeight: FontWeight.w900,
                        color: const Color(0xFF065F46),
                      ),
                    ),
                  )
                      .animate(onPlay: (c) => c.repeat(reverse: true))
                      .scale(
                        begin: const Offset(1, 1),
                        end: const Offset(1.06, 1.06),
                        duration: 1500.ms,
                        curve: Curves.easeInOut,
                      ),
                )
                    .animate()
                    .fadeIn(duration: 350.ms, delay: 380.ms)
                    .slideX(begin: -0.06, end: 0),
              ],
            ),
          ),

          SizedBox(width: 8.w),

          // "Good Progress!" Trophy Card with Floating Animation
          _InteractiveCard(
            onTap: () => widget.state.navigate('results'),
            child: Container(
              width: 82.w,
              padding: EdgeInsets.symmetric(vertical: 8.h, horizontal: 5.w),
              decoration: BoxDecoration(
                color: const Color(0xFFF0F9FF),
                borderRadius: BorderRadius.circular(16.r),
                border: Border.all(
                  color: const Color(0xFFBAE6FD).withValues(alpha: 0.6),
                ),
              ),
              child: Column(
                mainAxisSize: MainAxisSize.min,
                children: [
                  Image.asset(
                    'assets/images/icons/progress_trophy.png',
                    height: 30.h,
                    fit: BoxFit.contain,
                    errorBuilder: (_, _, _) => Icon(
                      Icons.emoji_events_rounded,
                      color: const Color(0xFFF59E0B),
                      size: 26.sp,
                    ),
                  )
                      .animate(onPlay: (c) => c.repeat(reverse: true))
                      .moveY(begin: 0, end: -3.5, duration: 1500.ms, curve: Curves.easeInOut),
                  SizedBox(height: 3.h),
                  Text(
                    'Good\nProgress!',
                    textAlign: TextAlign.center,
                    style: GoogleFonts.outfit(
                      fontSize: 10.sp,
                      fontWeight: FontWeight.w900,
                      color: const Color(0xFF0369A1),
                      height: 1.15,
                    ),
                  ),
                  SizedBox(height: 2.h),
                  Text(
                    'Keep it up',
                    style: GoogleFonts.outfit(
                      fontSize: 8.sp,
                      color: const Color(0xFF64748B),
                    ),
                  ),
                  SizedBox(height: 4.h),
                  Image.asset(
                    'assets/images/icons/arrow_blue.png',
                    width: 14.w,
                    height: 14.w,
                    fit: BoxFit.contain,
                  )
                      .animate(onPlay: (c) => c.repeat(reverse: true))
                      .moveX(begin: 0, end: 2.5, duration: 1000.ms, curve: Curves.easeInOut),
                ],
              ),
            ),
          )
              .animate()
              .fadeIn(duration: 450.ms, delay: 280.ms)
              .slideX(begin: 0.15, end: 0, curve: Curves.easeOutCubic),
        ],
      ),
    )
        .animate()
        .fadeIn(duration: 500.ms, delay: 160.ms)
        .slideY(begin: 0.12, end: 0, curve: Curves.easeOutCubic);
  }

  Widget _detailRow({
    required String iconAsset,
    required String label,
    required Widget value,
  }) {
    return FittedBox(
      fit: BoxFit.scaleDown,
      alignment: Alignment.centerLeft,
      child: Row(
        mainAxisSize: MainAxisSize.min,
        children: [
          Image.asset(
            iconAsset,
            width: 16.w,
            height: 16.w,
            fit: BoxFit.contain,
            errorBuilder: (_, _, _) => SizedBox(width: 16.w, height: 16.w),
          ),
          SizedBox(width: 4.w),
          Text(
            label,
            style: GoogleFonts.outfit(
              fontSize: 10.5.sp,
              color: const Color(0xFF64748B),
              fontWeight: FontWeight.w600,
            ),
          ),
          Text(
            ' : ',
            style: GoogleFonts.outfit(
              fontSize: 10.5.sp,
              color: const Color(0xFF64748B),
              fontWeight: FontWeight.w600,
            ),
          ),
          value,
        ],
      ),
    );
  }

  // --- 3. Today's Hadith Banner ---
  Widget _buildHadithBanner(BuildContext context) {
    return Container(
      margin: EdgeInsets.symmetric(horizontal: 14.w),
      constraints: BoxConstraints(minHeight: 120.h),
      decoration: BoxDecoration(
        borderRadius: BorderRadius.circular(20.r),
        boxShadow: [
          BoxShadow(
            color: const Color(0xFF0F172A).withValues(alpha: 0.12),
            blurRadius: 14,
            offset: const Offset(0, 4),
          ),
        ],
      ),
      child: ClipRRect(
        borderRadius: BorderRadius.circular(20.r),
        child: Stack(
          alignment: Alignment.center,
          children: [
            Positioned.fill(
              child: Image.asset(
                'assets/images/home_banner.png',
                fit: BoxFit.cover,
              ),
            ),
            Positioned.fill(
              child: Container(
                decoration: BoxDecoration(
                  gradient: LinearGradient(
                    colors: [
                      Colors.black.withValues(alpha: 0.2),
                      Colors.black.withValues(alpha: 0.45),
                    ],
                    begin: Alignment.topCenter,
                    end: Alignment.bottomCenter,
                  ),
                ),
              ),
            ),
            Padding(
              padding: EdgeInsets.symmetric(horizontal: 16.w, vertical: 10.h),
              child: Column(
                mainAxisSize: MainAxisSize.min,
                crossAxisAlignment: CrossAxisAlignment.center,
                children: [
                  Row(
                    mainAxisAlignment: MainAxisAlignment.start,
                    children: [
                      Icon(
                        Icons.menu_book_rounded,
                        color: const Color(0xFFFFD54F),
                        size: 16.sp,
                      )
                          .animate()
                          .fadeIn(delay: 280.ms)
                          .rotate(begin: -0.06, end: 0, curve: Curves.easeOutBack),
                      SizedBox(width: 6.w),
                      Text(
                        "Today's Hadith",
                        style: GoogleFonts.outfit(
                          color: Colors.white,
                          fontSize: 12.5.sp,
                          fontWeight: FontWeight.w800,
                        ),
                      )
                          .animate()
                          .fadeIn(delay: 300.ms)
                          .slideX(begin: -0.05, end: 0),
                    ],
                  ),
                  SizedBox(height: 6.h),
                  Text(
                    'إِنَّ اللَّهَ مَعَ الصَّابِرِينَ',
                    textAlign: TextAlign.center,
                    style: GoogleFonts.amiri(
                      color: Colors.white,
                      fontSize: 18.sp,
                      fontWeight: FontWeight.bold,
                      height: 1.2,
                    ),
                  )
                      .animate()
                      .fadeIn(duration: 600.ms, delay: 350.ms)
                      .scale(
                        begin: const Offset(0.95, 0.95),
                        end: const Offset(1, 1),
                        curve: Curves.easeOutBack,
                      ),
                  SizedBox(height: 3.h),
                  Text(
                    'Indeed, God is with those who are patient.',
                    textAlign: TextAlign.center,
                    style: GoogleFonts.outfit(
                      color: Colors.white.withValues(alpha: 0.95),
                      fontSize: 10.5.sp,
                      fontWeight: FontWeight.w500,
                    ),
                  )
                      .animate()
                      .fadeIn(duration: 500.ms, delay: 420.ms)
                      .slideY(begin: 0.08, end: 0),
                  SizedBox(height: 8.h),
                  Row(
                    mainAxisAlignment: MainAxisAlignment.center,
                    children: [
                      _carouselDot(isActive: false),
                      _carouselDot(isActive: false),
                      _carouselDot(isActive: true),
                      _carouselDot(isActive: false),
                      _carouselDot(isActive: false),
                    ],
                  ),
                ],
              ),
            ),
          ],
        ),
      ),
    )
        .animate()
        .fadeIn(duration: 500.ms, delay: 240.ms)
        .slideY(begin: 0.1, end: 0, curve: Curves.easeOutCubic)
        .shimmer(delay: 1500.ms, duration: 2200.ms, color: Colors.white.withValues(alpha: 0.14));
  }

  Widget _carouselDot({required bool isActive}) {
    final dot = Container(
      margin: EdgeInsets.symmetric(horizontal: 2.5.w),
      width: isActive ? 12.w : 4.5.w,
      height: 4.5.w,
      decoration: BoxDecoration(
        color: isActive ? Colors.white : Colors.white.withValues(alpha: 0.35),
        borderRadius: BorderRadius.circular(3.r),
      ),
    );

    if (isActive) {
      return dot
          .animate(onPlay: (c) => c.repeat(reverse: true))
          .scale(
            begin: const Offset(1, 1),
            end: const Offset(1.15, 1.15),
            duration: 1200.ms,
            curve: Curves.easeInOut,
          );
    }
    return dot;
  }

  // --- 4. Quick Action 4x3 Grid (12 Modules) ---
  Widget _buildModulesGrid(BuildContext context, List<Map<String, String>> modules) {
    return Padding(
      padding: EdgeInsets.symmetric(horizontal: 14.w),
      child: GridView.builder(
        shrinkWrap: true,
        physics: const NeverScrollableScrollPhysics(),
        itemCount: modules.length,
        gridDelegate: SliverGridDelegateWithFixedCrossAxisCount(
          crossAxisCount: 4,
          childAspectRatio: 0.88,
          crossAxisSpacing: 8.w,
          mainAxisSpacing: 8.h,
        ),
        itemBuilder: (context, index) {
          final mod = modules[index];
          final iconAsset = 'assets/images/icons/module_${mod['id']}.png';
          final arrowAsset = 'assets/images/icons/arrow_${mod['arrow']}.png';

          return _InteractiveCard(
            onTap: () => widget.state.navigate(mod['route']!),
            pressedScale: 0.93,
            child: Container(
              padding: EdgeInsets.symmetric(horizontal: 4.w, vertical: 6.h),
              decoration: BoxDecoration(
                color: Colors.white,
                borderRadius: BorderRadius.circular(16.r),
                border: Border.all(color: const Color(0xFFE2E8F0)),
                boxShadow: [
                  BoxShadow(
                    color: const Color(0xFF0F172A).withValues(alpha: 0.04),
                    blurRadius: 8,
                    offset: const Offset(0, 3),
                  ),
                ],
              ),
              child: Column(
                mainAxisAlignment: MainAxisAlignment.center,
                children: [
                  Expanded(
                    child: Center(
                      child: Image.asset(
                        iconAsset,
                        fit: BoxFit.contain,
                        errorBuilder: (_, _, _) => Icon(
                          mod['id'] == 'subject'
                              ? Icons.menu_book_rounded
                              : Icons.widgets_rounded,
                          size: 28.sp,
                          color: const Color(0xFF1D61E7),
                        ),
                      ),
                    ),
                  ),
                  SizedBox(height: 3.h),
                  Row(
                    mainAxisAlignment: MainAxisAlignment.center,
                    children: [
                      Flexible(
                        child: Text(
                          mod['label']!,
                          maxLines: 1,
                          overflow: TextOverflow.ellipsis,
                          style: GoogleFonts.outfit(
                            fontSize: 10.sp,
                            fontWeight: FontWeight.w800,
                            color: const Color(0xFF0F172A),
                          ),
                        ),
                      ),
                      SizedBox(width: 2.w),
                      Image.asset(
                        arrowAsset,
                        width: 14.w,
                        height: 14.w,
                        fit: BoxFit.contain,
                        errorBuilder: (_, _, _) => Icon(
                          Icons.arrow_forward_ios_rounded,
                          size: 8.sp,
                          color: const Color(0xFF64748B),
                        ),
                      ),
                    ],
                  ),
                ],
              ),
            ),
          )
              .animate(delay: (200 + index * 25).ms)
              .fadeIn(duration: 320.ms, curve: Curves.easeOutQuad)
              .slideY(begin: 0.16, end: 0, curve: Curves.easeOutCubic)
              .scale(
                begin: const Offset(0.9, 0.9),
                end: const Offset(1, 1),
                curve: Curves.easeOutBack,
              );
        },
      ),
    );
  }

  // --- 5. Bottom Two Info Cards ---
  Widget _buildBottomInfoCards(BuildContext context) {
    return Padding(
      padding: EdgeInsets.symmetric(horizontal: 14.w),
      child: Row(
        children: [
          // Left Card: Upcoming Exam
          Expanded(
            child: _InteractiveCard(
              onTap: () => widget.state.navigate('exams'),
              child: Container(
                padding: EdgeInsets.all(8.w),
                decoration: BoxDecoration(
                  color: Colors.white,
                  borderRadius: BorderRadius.circular(18.r),
                  border: Border.all(color: const Color(0xFFE2E8F0)),
                  boxShadow: [
                    BoxShadow(
                      color: const Color(0xFF0F172A).withValues(alpha: 0.04),
                      blurRadius: 10,
                      offset: const Offset(0, 4),
                    ),
                  ],
                ),
                child: Row(
                  children: [
                    Image.asset(
                      'assets/images/icons/upcoming_exam.png',
                      width: 34.w,
                      height: 34.w,
                      fit: BoxFit.contain,
                      errorBuilder: (_, _, _) => Container(
                        padding: EdgeInsets.all(6.w),
                        decoration: BoxDecoration(
                          color: const Color(0xFF007BFF),
                          borderRadius: BorderRadius.circular(10.r),
                        ),
                        child: Icon(Icons.assignment_rounded, color: Colors.white, size: 18.sp),
                      ),
                    )
                        .animate(delay: 560.ms)
                        .scale(duration: 350.ms, curve: Curves.easeOutBack),
                    SizedBox(width: 6.w),
                    Expanded(
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        mainAxisSize: MainAxisSize.min,
                        children: [
                          Text(
                            'Upcoming Exam',
                            style: GoogleFonts.outfit(
                              fontSize: 9.sp,
                              color: const Color(0xFF64748B),
                              fontWeight: FontWeight.w600,
                            ),
                          ),
                          Text(
                            'Monthly Test - Math',
                            maxLines: 1,
                            overflow: TextOverflow.ellipsis,
                            style: GoogleFonts.outfit(
                              fontSize: 10.sp,
                              color: const Color(0xFF0F172A),
                              fontWeight: FontWeight.w900,
                            ),
                          ),
                          SizedBox(height: 2.h),
                          FittedBox(
                            fit: BoxFit.scaleDown,
                            alignment: Alignment.centerLeft,
                            child: Row(
                              children: [
                                Icon(
                                  Icons.calendar_today_rounded,
                                  size: 9.sp,
                                  color: const Color(0xFF64748B),
                                ),
                                SizedBox(width: 3.w),
                                Text(
                                  '28 Oct 2026',
                                  style: GoogleFonts.outfit(
                                    fontSize: 9.sp,
                                    color: const Color(0xFF64748B),
                                    fontWeight: FontWeight.w600,
                                  ),
                                ),
                              ],
                            ),
                          ),
                        ],
                      ),
                    ),
                    SizedBox(width: 3.w),
                    Image.asset(
                      'assets/images/icons/arrow_blue.png',
                      width: 14.w,
                      height: 14.w,
                      fit: BoxFit.contain,
                    )
                        .animate(onPlay: (c) => c.repeat(reverse: true))
                        .moveX(begin: 0, end: 2.5, duration: 1000.ms, curve: Curves.easeInOut),
                  ],
                ),
              ),
            )
                .animate()
                .fadeIn(duration: 450.ms, delay: 500.ms)
                .slideY(begin: 0.12, end: 0, curve: Curves.easeOutCubic),
          ),

          SizedBox(width: 8.w),

          // Right Card: Attendance Summary Gauge
          Expanded(
            child: _InteractiveCard(
              onTap: () => widget.state.navigate('attendance'),
              child: Container(
                padding: EdgeInsets.all(8.w),
                decoration: BoxDecoration(
                  color: Colors.white,
                  borderRadius: BorderRadius.circular(18.r),
                  border: Border.all(color: const Color(0xFFE2E8F0)),
                  boxShadow: [
                    BoxShadow(
                      color: const Color(0xFF0F172A).withValues(alpha: 0.04),
                      blurRadius: 10,
                      offset: const Offset(0, 4),
                    ),
                  ],
                ),
                child: Row(
                  children: [
                    // Dynamic Animated Circular Gauge
                    _AnimatedAttendanceGauge(
                      percentage: ((_liveAttendance != null && _liveAttendance!.totalWorkingDays > 0
                                  ? _liveAttendance!.percentage
                                  : 97.0) /
                              100.0)
                          .clamp(0.0, 1.0),
                      label:
                          '${(_liveAttendance != null && _liveAttendance!.totalWorkingDays > 0 ? _liveAttendance!.percentage : 97.0).round()}%',
                    ),

                    SizedBox(width: 6.w),

                    // Details Column
                    Expanded(
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        mainAxisSize: MainAxisSize.min,
                        children: [
                          Text(
                            'Attendance',
                            style: GoogleFonts.outfit(
                              fontSize: 10.sp,
                              fontWeight: FontWeight.w900,
                              color: const Color(0xFF0F172A),
                            ),
                          ),
                          SizedBox(height: 2.h),
                          _statRow(
                            'Present',
                            '${_liveAttendance != null && _liveAttendance!.totalWorkingDays > 0 ? _liveAttendance!.daysPresent : 97}',
                          ),
                          _statRow(
                            'Absent',
                            '${_liveAttendance != null && _liveAttendance!.totalWorkingDays > 0 ? _liveAttendance!.daysAbsent : 3}',
                          ),
                          _statRow(
                            'Absence %',
                            '${(_liveAttendance != null && _liveAttendance!.totalWorkingDays > 0 ? _liveAttendance!.absencePercentage : 3.0).toStringAsFixed(1)}%',
                            valueColor: const Color(0xFFDC2626),
                            isBold: true,
                          ),
                          _statRow(
                            'Total',
                            '${_liveAttendance != null && _liveAttendance!.totalWorkingDays > 0 ? _liveAttendance!.totalWorkingDays : 100}',
                            isBold: true,
                          ),
                        ],
                      ),
                    ),

                    SizedBox(width: 3.w),

                    // Calendar box & arrow
                    Image.asset(
                      'assets/images/icons/event_calendar.png',
                      width: 24.w,
                      height: 24.w,
                      fit: BoxFit.contain,
                    )
                        .animate(onPlay: (c) => c.repeat(reverse: true))
                        .moveX(begin: 0, end: 2, duration: 1100.ms, curve: Curves.easeInOut),
                  ],
                ),
              ),
            )
                .animate()
                .fadeIn(duration: 450.ms, delay: 540.ms)
                .slideY(begin: 0.12, end: 0, curve: Curves.easeOutCubic),
          ),
        ],
      ),
    );
  }

  Widget _statRow(String label, String value, {bool isBold = false, Color? valueColor}) {
    return Padding(
      padding: EdgeInsets.only(bottom: 1.h),
      child: Row(
        mainAxisAlignment: MainAxisAlignment.spaceBetween,
        children: [
          Flexible(
            child: Text(
              label,
              maxLines: 1,
              overflow: TextOverflow.ellipsis,
              style: GoogleFonts.outfit(
                fontSize: 8.5.sp,
                color: isBold ? const Color(0xFF0F172A) : const Color(0xFF64748B),
                fontWeight: isBold ? FontWeight.w900 : FontWeight.w600,
              ),
            ),
          ),
          Text(
            value,
            style: GoogleFonts.outfit(
              fontSize: 8.5.sp,
              color: valueColor ?? (isBold ? const Color(0xFF0F172A) : const Color(0xFF64748B)),
              fontWeight: isBold ? FontWeight.w900 : FontWeight.w700,
            ),
          ),
        ],
      ),
    );
  }
}

// Interactive tactile spring bouncing card widget
class _InteractiveCard extends StatefulWidget {
  final Widget child;
  final VoidCallback? onTap;
  final double pressedScale;

  const _InteractiveCard({
    required this.child,
    this.onTap,
    this.pressedScale = 0.94,
  });

  @override
  State<_InteractiveCard> createState() => _InteractiveCardState();
}

class _InteractiveCardState extends State<_InteractiveCard> {
  bool _isPressed = false;

  @override
  Widget build(BuildContext context) {
    return GestureDetector(
      onTapDown: widget.onTap != null ? (_) => setState(() => _isPressed = true) : null,
      onTapUp: widget.onTap != null
          ? (_) {
              setState(() => _isPressed = false);
              widget.onTap!();
            }
          : null,
      onTapCancel: widget.onTap != null ? () => setState(() => _isPressed = false) : null,
      behavior: HitTestBehavior.opaque,
      child: AnimatedScale(
        scale: _isPressed ? widget.pressedScale : 1.0,
        duration: const Duration(milliseconds: 120),
        curve: Curves.easeOutCubic,
        child: widget.child,
      ),
    );
  }
}

// Smooth animated circular attendance gauge counting up from 0 to 97%
class _AnimatedAttendanceGauge extends StatelessWidget {
  final double percentage;
  final String label;

  const _AnimatedAttendanceGauge({
    this.percentage = 0.97,
    this.label = '97%',
  });

  @override
  Widget build(BuildContext context) {
    return TweenAnimationBuilder<double>(
      tween: Tween<double>(begin: 0.0, end: percentage),
      duration: const Duration(milliseconds: 1300),
      curve: Curves.easeOutCubic,
      builder: (context, value, child) {
        return SizedBox(
          width: 42.w,
          height: 42.w,
          child: Stack(
            alignment: Alignment.center,
            children: [
              SizedBox(
                width: 42.w,
                height: 42.w,
                child: CircularProgressIndicator(
                  value: value,
                  strokeWidth: 4.w,
                  strokeCap: StrokeCap.round,
                  backgroundColor: const Color(0xFFCCFBF1),
                  valueColor: const AlwaysStoppedAnimation<Color>(Color(0xFF0D9488)),
                ),
              ),
              Text(
                '${(value * 100).toInt()}%',
                style: GoogleFonts.outfit(
                  fontSize: 9.5.sp,
                  fontWeight: FontWeight.w900,
                  color: const Color(0xFF0F172A),
                ),
              ),
            ],
          ),
        );
      },
    );
  }
}
