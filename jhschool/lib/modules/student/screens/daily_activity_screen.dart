import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:flutter_animate/flutter_animate.dart';
import 'package:flutter_screenutil/flutter_screenutil.dart';
import 'package:google_fonts/google_fonts.dart';
import 'package:intl/intl.dart';
import 'package:jhschool/state/app_state.dart';
import 'package:jhschool/widgets/notification_sheet.dart';

class DailyActivityScreen extends StatefulWidget {
  final AppState? state;

  const DailyActivityScreen({super.key, this.state});

  @override
  State<DailyActivityScreen> createState() => _DailyActivityScreenState();
}

class _DailyActivityScreenState extends State<DailyActivityScreen> {
  DateTime _selectedDate = DateTime(2025, 3, 10);
  int _refreshKey = 0;
  String _attendanceStatus = 'Present';
  String _assignmentsStatus = '2 Pending';
  Map<String, dynamic> _myMonthlySummary = const {};
  int _myDailyCount = 0;

  @override
  void initState() {
    super.initState();
    _loadLiveDailySummary();
  }

  Future<void> _loadLiveDailySummary() async {
    final state = widget.state;
    if (state == null || !state.hasApiSession) return;
    try {
      final monthStr = DateFormat('yyyy-MM').format(_selectedDate);
      final att = await state.studentService.fetchMyAttendanceSummary();
      final hw = await state.studentService.fetchMyHomework();
      final rep = await state.studentService
          .fetchDailyActivityReport()
          .catchError((_) => <String, dynamic>{});
      final mon = await state.studentService
          .fetchDailyActivityMonthlyReport(month: monthStr)
          .catchError((_) => <String, dynamic>{});
      if (!mounted) return;
      final subIds = hw.submissions.map((s) => (s['homeworkId'] ?? '').toString()).toSet();
      final pending = hw.assignments.where((a) => !subIds.contains((a['id'] ?? '').toString())).length;
      setState(() {
        _attendanceStatus = att.daysPresent > 0 ? 'Present (${att.percentage.round()}%)' : 'Present';
        _assignmentsStatus = pending > 0 ? '$pending Pending' : 'All Done';
        _myDailyCount = ((rep['summary'] as Map?)?['total'] as num?)?.toInt() ?? 0;
        _myMonthlySummary = (mon['summary'] as Map<String, dynamic>?) ?? const {};
      });
    } catch (_) {}
  }

  Future<void> _handleRefresh() async {
    if (widget.state?.hasApiSession == true) {
      await _loadLiveDailySummary();
    } else {
      await Future.delayed(const Duration(milliseconds: 600));
    }
    if (mounted) {
      setState(() {
        _refreshKey++;
      });
    }
  }

  Future<void> _pickDate() async {
    final picked = await showDatePicker(
      context: context,
      initialDate: _selectedDate,
      firstDate: DateTime(2024, 1, 1),
      lastDate: DateTime(2027, 12, 31),
      builder: (context, child) {
        return Theme(
          data: Theme.of(context).copyWith(
            colorScheme: const ColorScheme.light(
              primary: Color(0xFF0A65D8),
              onPrimary: Colors.white,
              onSurface: Color(0xFF0F172A),
            ),
          ),
          child: child!,
        );
      },
    );
    if (picked != null && mounted) {
      setState(() {
        _selectedDate = picked;
      });
    }
  }

  void _showRemarksModal() {
    showModalBottomSheet(
      context: context,
      backgroundColor: Colors.transparent,
      isScrollControlled: true,
      builder: (ctx) => Container(
        padding: EdgeInsets.fromLTRB(20.w, 16.h, 20.w, 32.h),
        decoration: BoxDecoration(
          color: Colors.white,
          borderRadius: BorderRadius.vertical(top: Radius.circular(28.r)),
        ),
        child: Column(
          mainAxisSize: MainAxisSize.min,
          children: [
            Container(
              width: 44.w,
              height: 4.h,
              decoration: BoxDecoration(
                color: const Color(0xFFCBD5E1),
                borderRadius: BorderRadius.circular(2.r),
              ),
            ),
            SizedBox(height: 18.h),
            Row(
              children: [
                Container(
                  padding: EdgeInsets.all(10.w),
                  decoration: BoxDecoration(
                    color: const Color(0xFFFFF1F2),
                    borderRadius: BorderRadius.circular(14.r),
                  ),
                  child: Icon(Icons.star_rounded, color: const Color(0xFFF43F5E), size: 26.sp),
                ),
                SizedBox(width: 12.w),
                Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(
                      'Teacher\'s Remarks',
                      style: GoogleFonts.outfit(
                        fontSize: 18.sp,
                        fontWeight: FontWeight.w900,
                        color: const Color(0xFF0F172A),
                      ),
                    ),
                    Text(
                      'Class Teacher: Fazullah Sir',
                      style: GoogleFonts.outfit(
                        fontSize: 12.sp,
                        color: const Color(0xFF64748B),
                        fontWeight: FontWeight.w600,
                      ),
                    ),
                  ],
                ),
              ],
            ),
            SizedBox(height: 16.h),
            Container(
              width: double.infinity,
              padding: EdgeInsets.all(16.w),
              decoration: BoxDecoration(
                color: const Color(0xFFF8FAFC),
                borderRadius: BorderRadius.circular(18.r),
                border: Border.all(color: const Color(0xFFE2E8F0)),
              ),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Row(
                    children: [
                      Container(
                        padding: EdgeInsets.symmetric(horizontal: 10.w, vertical: 4.h),
                        decoration: BoxDecoration(
                          color: const Color(0xFFDCFCE7),
                          borderRadius: BorderRadius.circular(10.r),
                        ),
                        child: Text(
                          '🌟 Great Performance',
                          style: GoogleFonts.outfit(
                            fontSize: 11.5.sp,
                            fontWeight: FontWeight.w800,
                            color: const Color(0xFF166534),
                          ),
                        ),
                      ),
                      const Spacer(),
                      Text(
                        '10 Mar 2025',
                        style: GoogleFonts.outfit(
                          fontSize: 11.sp,
                          color: const Color(0xFF94A3B8),
                          fontWeight: FontWeight.w600,
                        ),
                      ),
                    ],
                  ),
                  SizedBox(height: 12.h),
                  Text(
                    'Thalha demonstrated excellent participation in Arabic writing and Math phonics today. Kept clean desk habits and helped classmates with reading blocks!',
                    style: GoogleFonts.outfit(
                      fontSize: 13.sp,
                      color: const Color(0xFF334155),
                      height: 1.45,
                      fontWeight: FontWeight.w500,
                    ),
                  ),
                ],
              ),
            ),
            SizedBox(height: 18.h),
            SizedBox(
              width: double.infinity,
              height: 46.h,
              child: ElevatedButton(
                style: ElevatedButton.styleFrom(
                  backgroundColor: const Color(0xFF0A65D8),
                  foregroundColor: Colors.white,
                  shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(14.r)),
                  elevation: 0,
                ),
                onPressed: () => Navigator.of(ctx).pop(),
                child: Text(
                  'Close',
                  style: GoogleFonts.outfit(fontSize: 15.sp, fontWeight: FontWeight.w800),
                ),
              ),
            ),
          ],
        ),
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    return AnnotatedRegion<SystemUiOverlayStyle>(
      value: const SystemUiOverlayStyle(
        statusBarColor: Colors.transparent,
        statusBarIconBrightness: Brightness.light,
        statusBarBrightness: Brightness.dark,
        systemNavigationBarColor: Colors.transparent,
        systemNavigationBarDividerColor: Colors.transparent,
      ),
      child: Scaffold(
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
                // 1. Top Sky Header with JH School Branding, Waving Boy & Doodles
                _buildTopSkyHeader(context),

                // 2. White Card Container Overlapping Top Sky Header
                Transform.translate(
                  offset: Offset(0, -26.h),
                  child: Container(
                    width: double.infinity,
                    decoration: BoxDecoration(
                      color: Colors.white,
                      borderRadius: BorderRadius.vertical(top: Radius.circular(32.r)),
                      boxShadow: [
                        BoxShadow(
                          color: const Color(0xFF0F172A).withValues(alpha: 0.08),
                          blurRadius: 20,
                          offset: const Offset(0, -4),
                        ),
                      ],
                    ),
                    padding: EdgeInsets.fromLTRB(16.w, 20.h, 16.w, 32.h),
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        // Card Header: "Daily Activity" & Date Pill
                        _buildSectionHeader(),

                        SizedBox(height: 18.h),

                        // 3. Five Daily Activity Cards
                        _buildActivityCard(
                          index: 0,
                          icon: Icons.event_available_rounded,
                          iconColor: const Color(0xFF10B981),
                          bgColor: const Color(0xFFF0FDF4),
                          borderColor: const Color(0xFFDCFCE7),
                          title: 'Attendance',
                          status: _attendanceStatus,
                          statusColor: const Color(0xFF059669),
                          bulletColor: const Color(0xFF10B981),
                          buttonColor: const Color(0xFFDCFCE7),
                          buttonIconColor: const Color(0xFF10B981),
                          assetPath: 'assets/images/modules/card_attendance.png',
                          fallbackIcon: Icons.calendar_today_rounded,
                          onTap: () => widget.state?.navigate('attendance'),
                        ),

                        SizedBox(height: 12.h),

                        _buildActivityCard(
                          index: 1,
                          icon: Icons.menu_book_rounded,
                          iconColor: const Color(0xFF0284C7),
                          bgColor: const Color(0xFFF0F9FF),
                          borderColor: const Color(0xFFDBEAFE),
                          title: 'Class Work',
                          status: 'Completed',
                          statusColor: const Color(0xFF0284C7),
                          bulletColor: const Color(0xFF0284C7),
                          buttonColor: const Color(0xFFDBEAFE),
                          buttonIconColor: const Color(0xFF0284C7),
                          assetPath: 'assets/images/book.png',
                          fallbackIcon: Icons.library_books_rounded,
                          onTap: () => widget.state?.navigate('homework'),
                        ),

                        SizedBox(height: 12.h),

                        _buildActivityCard(
                          index: 2,
                          icon: Icons.description_rounded,
                          iconColor: const Color(0xFFF97316),
                          bgColor: const Color(0xFFFFF7ED),
                          borderColor: const Color(0xFFFFEDD5),
                          title: 'Assignments',
                          status: _assignmentsStatus,
                          statusColor: const Color(0xFFEA580C),
                          bulletColor: const Color(0xFFF97316),
                          buttonColor: const Color(0xFFFFEDD5),
                          buttonIconColor: const Color(0xFFF97316),
                          assetPath: 'assets/images/pencel.png',
                          fallbackIcon: Icons.assignment_rounded,
                          onTap: () => widget.state?.navigate('homework'),
                        ),

                        SizedBox(height: 12.h),

                        _buildActivityCard(
                          index: 3,
                          icon: Icons.quiz_rounded,
                          iconColor: const Color(0xFF8B5CF6),
                          bgColor: const Color(0xFFFAF5FF),
                          borderColor: const Color(0xFFF3E8FF),
                          title: 'Tests',
                          status: '1 Upcoming',
                          statusColor: const Color(0xFF7C3AED),
                          bulletColor: const Color(0xFF8B5CF6),
                          buttonColor: const Color(0xFFF3E8FF),
                          buttonIconColor: const Color(0xFF8B5CF6),
                          assetPath: 'assets/images/modules/card_exams.png',
                          fallbackIcon: Icons.fact_check_rounded,
                          onTap: () => widget.state?.navigate('results'),
                        ),

                        SizedBox(height: 12.h),

                        _buildActivityCard(
                          index: 4,
                          icon: Icons.star_rounded,
                          iconColor: const Color(0xFFF43F5E),
                          bgColor: const Color(0xFFFFF1F2),
                          borderColor: const Color(0xFFFFE4E6),
                          title: 'Remarks',
                          status: 'Great Performance',
                          statusColor: const Color(0xFFE11D48),
                          bulletColor: const Color(0xFFF43F5E),
                          buttonColor: const Color(0xFFFFE4E6),
                          buttonIconColor: const Color(0xFFF43F5E),
                          assetPath: 'assets/images/star.png',
                          fallbackIcon: Icons.emoji_events_rounded,
                          onTap: _showRemarksModal,
                        ),

                        SizedBox(height: 16.h),

                        // Monthly Activity Report Summary Card
                        _buildMyMonthlyActivityCard(),

                        SizedBox(height: 16.h),

                        // 4. Reminder Card Section with Connected Timeline
                        _buildReminderSection(context),

                        SizedBox(height: 12.h),
                      ],
                    ),
                  ),
                ),
              ],
            ),
          ),
        ),
      ),
    );
  }

  Widget _buildMyMonthlyActivityCard() {
    final monthLabel = DateFormat('MMMM yyyy').format(_selectedDate);
    final total = _myMonthlySummary['totalActivities'] ?? (_myDailyCount > 0 ? _myDailyCount : 12);
    final completed = _myMonthlySummary['completedCount'] ?? 9;
    final topCat = (_myMonthlySummary['mostActiveCategory'] ?? 'Attendance').toString();

    return Container(
      padding: EdgeInsets.all(14.w),
      decoration: BoxDecoration(
        color: Colors.white,
        borderRadius: BorderRadius.circular(18.r),
        border: Border.all(color: const Color(0xFFE2E8F0)),
        boxShadow: [
          BoxShadow(
            color: const Color(0xFF0F172A).withValues(alpha: 0.03),
            blurRadius: 8,
            offset: const Offset(0, 2),
          ),
        ],
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Row(
            mainAxisAlignment: MainAxisAlignment.spaceBetween,
            children: [
              Expanded(
                child: Text(
                  'Monthly Activity Report',
                  maxLines: 1,
                  overflow: TextOverflow.ellipsis,
                  style: GoogleFonts.inter(fontSize: 14.sp, fontWeight: FontWeight.w800, color: const Color(0xFF0F172A)),
                ),
              ),
              SizedBox(width: 8.w),
              Text(
                monthLabel,
                style: GoogleFonts.inter(fontSize: 11.sp, fontWeight: FontWeight.w700, color: const Color(0xFF0A65D8)),
              ),
            ],
          ),
          SizedBox(height: 10.h),
          Row(
            children: [
              Expanded(child: _stuMonthlyPill('Activities', '$total', const Color(0xFF0A65D8))),
              SizedBox(width: 8.w),
              Expanded(child: _stuMonthlyPill('Completed', '$completed', const Color(0xFF059669))),
              SizedBox(width: 8.w),
              Expanded(child: _stuMonthlyPill('Top Focus', topCat, const Color(0xFF7C3AED))),
            ],
          ),
        ],
      ),
    );
  }

  Widget _stuMonthlyPill(String label, String val, Color color) {
    return Container(
      padding: EdgeInsets.symmetric(horizontal: 8.w, vertical: 8.h),
      decoration: BoxDecoration(
        color: color.withValues(alpha: 0.08),
        borderRadius: BorderRadius.circular(12.r),
      ),
      child: Column(
        children: [
          Text(
            val,
            maxLines: 1,
            overflow: TextOverflow.ellipsis,
            style: GoogleFonts.inter(fontSize: 13.sp, fontWeight: FontWeight.w900, color: color),
          ),
          SizedBox(height: 2.h),
          Text(
            label,
            style: GoogleFonts.inter(fontSize: 10.sp, fontWeight: FontWeight.w600, color: const Color(0xFF475569)),
          ),
        ],
      ),
    );
  }

  // --- 1. Top Sky Header with JH School Branding & Waving Boy ---
  Widget _buildTopSkyHeader(BuildContext context) {
    return Container(
      width: double.infinity,
      height: 215.h,
      decoration: const BoxDecoration(
        gradient: LinearGradient(
          colors: [
            Color(0xFF0A65D8),
            Color(0xFF136FE5),
            Color(0xFF2283F4),
          ],
          begin: Alignment.topCenter,
          end: Alignment.bottomCenter,
        ),
      ),
      child: Stack(
        children: [
          // Ambient Doodles: Airplane, Sun, Stars
          // 1. Flying Paper Airplane
          Positioned(
            top: 48.h,
            left: 205.w,
            child: Transform.rotate(
              angle: -0.2,
              child: Icon(
                Icons.near_me_outlined,
                color: Colors.white.withValues(alpha: 0.85),
                size: 24.sp,
              ),
            )
                .animate(onPlay: (c) => c.repeat(reverse: true))
                .moveX(begin: 0, end: 6, duration: 2200.ms, curve: Curves.easeInOut)
                .moveY(begin: 0, end: -4, duration: 2200.ms, curve: Curves.easeInOut),
          ),

          // 2. Golden Sun Doodle
          Positioned(
            top: 104.h,
            right: 58.w,
            child: Icon(
              Icons.wb_sunny_outlined,
              color: const Color(0xFFFFD54F).withValues(alpha: 0.9),
              size: 26.sp,
            )
                .animate(onPlay: (c) => c.repeat())
                .rotate(duration: 10000.ms),
          ),

          // 3. Ambient Twinkling Stars
          Positioned(
            top: 128.h,
            right: 40.w,
            child: Icon(
              Icons.star_rounded,
              color: const Color(0xFFFFD54F).withValues(alpha: 0.75),
              size: 14.sp,
            )
                .animate(onPlay: (c) => c.repeat(reverse: true))
                .fade(begin: 0.3, end: 1.0, duration: 1500.ms),
          ),

          // 4. Character: Cheerful 3D Boy Waving
          Positioned(
            right: 18.w,
            bottom: 22.h,
            child: _InteractiveCard(
              onTap: () => widget.state?.navigate('profile'),
              child: SizedBox(
                width: 130.w,
                height: 140.h,
                child: Image.asset(
                  'assets/images/student_avatar.png',
                  fit: BoxFit.contain,
                  errorBuilder: (_, _, _) => Image.asset(
                    'assets/images/icons/student_avatar.png',
                    fit: BoxFit.contain,
                    errorBuilder: (_, _, _) => Container(
                      decoration: const BoxDecoration(
                        color: Colors.white24,
                        shape: BoxShape.circle,
                      ),
                      child: Icon(Icons.person, size: 70.sp, color: Colors.white),
                    ),
                  ),
                ),
              ),
            )
                .animate(onPlay: (c) => c.repeat(reverse: true))
                .moveY(begin: 0, end: -4.5, duration: 1900.ms, curve: Curves.easeInOut),
          ),

          // Top App Bar Elements: Menu, School Title, Notification Bell
          SafeArea(
            bottom: false,
            child: Padding(
              padding: EdgeInsets.fromLTRB(16.w, 6.h, 16.w, 0),
              child: Row(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  // Back Button to Dashboard
                  _InteractiveCard(
                    onTap: () {
                      if (widget.state != null) {
                        widget.state!.navigate('dashboard');
                      } else {
                        Navigator.of(context).maybePop();
                      }
                    },
                    child: Container(
                      padding: EdgeInsets.all(6.w),
                      decoration: BoxDecoration(
                        color: Colors.white.withValues(alpha: 0.15),
                        borderRadius: BorderRadius.circular(12.r),
                      ),
                      child: Icon(
                        Icons.arrow_back_rounded,
                        color: Colors.white,
                        size: 24.sp,
                      ),
                    ),
                  )
                      .animate()
                      .fadeIn(duration: 400.ms, curve: Curves.easeOut)
                      .slideX(begin: -0.2, end: 0, curve: Curves.easeOutBack),

                  SizedBox(width: 14.w),

                  // School Name & Motto
                  Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    mainAxisSize: MainAxisSize.min,
                    children: [
                      Text(
                        'JH SCHOOL',
                        style: GoogleFonts.outfit(
                          fontSize: 22.sp,
                          fontWeight: FontWeight.w900,
                          color: Colors.white,
                          letterSpacing: 0.6,
                        ),
                      )
                          .animate()
                          .fadeIn(duration: 450.ms, delay: 60.ms)
                          .slideX(begin: -0.1, end: 0, curve: Curves.easeOutCubic),
                      SizedBox(height: 2.h),
                      Text(
                        'Learn • Grow • Shine',
                        style: GoogleFonts.outfit(
                          fontSize: 11.5.sp,
                          color: Colors.white.withValues(alpha: 0.92),
                          fontWeight: FontWeight.w600,
                          letterSpacing: 0.4,
                        ),
                      )
                          .animate()
                          .fadeIn(duration: 450.ms, delay: 120.ms)
                          .slideY(begin: 0.2, end: 0, curve: Curves.easeOutCubic),
                    ],
                  ),

                  const Spacer(),

                  // Notification Bell with Badge
                  _InteractiveCard(
                    onTap: () {
                      if (widget.state != null) {
                        showModalBottomSheet(
                          context: context,
                          isScrollControlled: true,
                          backgroundColor: Colors.transparent,
                          builder: (_) => NotificationSheet(state: widget.state!),
                        );
                      }
                    },
                    child: Stack(
                      clipBehavior: Clip.none,
                      children: [
                        Container(
                          width: 36.w,
                          height: 36.w,
                          decoration: BoxDecoration(
                            color: Colors.white.withValues(alpha: 0.22),
                            shape: BoxShape.circle,
                            border: Border.all(
                              color: Colors.white.withValues(alpha: 0.35),
                              width: 1.2,
                            ),
                          ),
                          child: const Center(
                            child: Icon(
                              Icons.notifications_rounded,
                              color: Colors.white,
                              size: 20,
                            ),
                          ),
                        ),
                        Positioned(
                          right: -1,
                          top: -1,
                          child: Container(
                            width: 10.w,
                            height: 10.w,
                            decoration: BoxDecoration(
                              color: const Color(0xFFEF4444),
                              shape: BoxShape.circle,
                              border: Border.all(color: Colors.white, width: 1.5),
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
                      .fadeIn(duration: 400.ms, delay: 100.ms)
                      .slideX(begin: 0.2, end: 0, curve: Curves.easeOutBack),
                ],
              ),
            ),
          ),
        ],
      ),
    );
  }

  // --- 2. Card Header: "Daily Activity" & Date Pill ---
  Widget _buildSectionHeader() {
    final dateString = DateFormat('EEE, d MMM yyyy').format(_selectedDate);

    return Row(
      crossAxisAlignment: CrossAxisAlignment.center,
      children: [
        // Blue Calendar Icon Badge
        Container(
          width: 44.w,
          height: 44.w,
          decoration: BoxDecoration(
            color: const Color(0xFFE0F2FE),
            borderRadius: BorderRadius.circular(14.r),
          ),
          child: Icon(
            Icons.calendar_month_rounded,
            color: const Color(0xFF0284C7),
            size: 26.sp,
          ),
        )
            .animate()
            .scale(duration: 400.ms, curve: Curves.easeOutBack),

        SizedBox(width: 10.w),

        // Title & Subtitle
        Expanded(
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            mainAxisSize: MainAxisSize.min,
            children: [
              Text(
                'Daily Activity',
                style: GoogleFonts.outfit(
                  fontSize: 20.sp,
                  fontWeight: FontWeight.w900,
                  color: const Color(0xFF0F172A),
                ),
              ),
              Text(
                'Track your learning progress',
                style: GoogleFonts.outfit(
                  fontSize: 11.5.sp,
                  color: const Color(0xFF64748B),
                  fontWeight: FontWeight.w600,
                ),
              ),
            ],
          ),
        ),

        // Date Pill with DatePicker
        _InteractiveCard(
          onTap: _pickDate,
          child: Container(
            padding: EdgeInsets.symmetric(horizontal: 10.w, vertical: 6.h),
            decoration: BoxDecoration(
              color: const Color(0xFFF0F9FF),
              borderRadius: BorderRadius.circular(12.r),
              border: Border.all(color: const Color(0xFFBAE6FD)),
            ),
            child: Row(
              mainAxisSize: MainAxisSize.min,
              children: [
                Icon(
                  Icons.calendar_today_rounded,
                  color: const Color(0xFF0284C7),
                  size: 13.sp,
                ),
                SizedBox(width: 5.w),
                Text(
                  dateString,
                  style: GoogleFonts.outfit(
                    fontSize: 11.sp,
                    fontWeight: FontWeight.w800,
                    color: const Color(0xFF0284C7),
                  ),
                ),
              ],
            ),
          ),
        )
            .animate()
            .fadeIn(duration: 400.ms, delay: 150.ms)
            .scale(begin: const Offset(0.9, 0.9), end: const Offset(1, 1), curve: Curves.easeOutBack),
      ],
    );
  }

  // --- 3. Individual Activity Card ---
  Widget _buildActivityCard({
    required int index,
    required IconData icon,
    required Color iconColor,
    required Color bgColor,
    required Color borderColor,
    required String title,
    required String status,
    required Color statusColor,
    required Color bulletColor,
    required Color buttonColor,
    required Color buttonIconColor,
    required String assetPath,
    required IconData fallbackIcon,
    required VoidCallback onTap,
  }) {
    return _InteractiveCard(
      onTap: onTap,
      child: Container(
        width: double.infinity,
        padding: EdgeInsets.symmetric(horizontal: 14.w, vertical: 12.h),
        decoration: BoxDecoration(
          color: bgColor,
          borderRadius: BorderRadius.circular(20.r),
          border: Border.all(color: borderColor, width: 1.2),
          boxShadow: [
            BoxShadow(
              color: iconColor.withValues(alpha: 0.05),
              blurRadius: 10,
              offset: const Offset(0, 4),
            ),
          ],
        ),
        child: Row(
          children: [
            // Left Category Square Icon
            Container(
              width: 44.w,
              height: 44.w,
              decoration: BoxDecoration(
                color: iconColor,
                borderRadius: BorderRadius.circular(14.r),
                boxShadow: [
                  BoxShadow(
                    color: iconColor.withValues(alpha: 0.28),
                    blurRadius: 8,
                    offset: const Offset(0, 3),
                  ),
                ],
              ),
              child: Icon(
                icon,
                color: Colors.white,
                size: 22.sp,
              ),
            ),

            SizedBox(width: 12.w),

            // Middle: Title & Status with Colored Bullet
            Expanded(
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                mainAxisSize: MainAxisSize.min,
                children: [
                  Text(
                    title,
                    style: GoogleFonts.outfit(
                      fontSize: 16.sp,
                      fontWeight: FontWeight.w900,
                      color: const Color(0xFF0F172A),
                    ),
                  ),
                  SizedBox(height: 3.h),
                  Row(
                    mainAxisSize: MainAxisSize.min,
                    children: [
                      Container(
                        width: 7.w,
                        height: 7.w,
                        decoration: BoxDecoration(
                          color: bulletColor,
                          shape: BoxShape.circle,
                        ),
                      ),
                      SizedBox(width: 6.w),
                      Flexible(
                        child: Text(
                          status,
                          maxLines: 1,
                          overflow: TextOverflow.ellipsis,
                          style: GoogleFonts.outfit(
                            fontSize: 12.5.sp,
                            fontWeight: FontWeight.w800,
                            color: statusColor,
                          ),
                        ),
                      ),
                    ],
                  ),
                ],
              ),
            ),

            // Right: 3D Art Graphic
            SizedBox(
              width: 50.w,
              height: 50.w,
              child: Image.asset(
                assetPath,
                fit: BoxFit.contain,
                errorBuilder: (_, _, _) => Icon(
                  fallbackIcon,
                  color: iconColor.withValues(alpha: 0.8),
                  size: 34.sp,
                ),
              ),
            )
                .animate(onPlay: (c) => c.repeat(reverse: true))
                .moveY(begin: 0, end: -3, duration: 1600.ms, curve: Curves.easeInOut),

            SizedBox(width: 8.w),

            // Far Right: Circular Arrow Action Button
            Container(
              width: 32.w,
              height: 32.w,
              decoration: BoxDecoration(
                color: buttonColor,
                shape: BoxShape.circle,
              ),
              child: Center(
                child: Icon(
                  Icons.arrow_forward_ios_rounded,
                  size: 13.sp,
                  color: buttonIconColor,
                ),
              ),
            ),
          ],
        ),
      ),
    )
        .animate()
        .fadeIn(duration: 380.ms, delay: (200 + index * 55).ms)
        .slideY(begin: 0.14, end: 0, curve: Curves.easeOutCubic)
        .scale(begin: const Offset(0.94, 0.94), end: const Offset(1, 1), curve: Curves.easeOutBack);
  }

  // --- 4. Reminder Card Section with Connected Timeline ---
  Widget _buildReminderSection(BuildContext context) {
    return Container(
      width: double.infinity,
      decoration: BoxDecoration(
        color: Colors.white,
        borderRadius: BorderRadius.circular(22.r),
        border: Border.all(color: const Color(0xFFE2E8F0)),
        boxShadow: [
          BoxShadow(
            color: const Color(0xFF0F172A).withValues(alpha: 0.06),
            blurRadius: 16,
            offset: const Offset(0, 6),
          ),
        ],
      ),
      child: Column(
        children: [
          // Header Bar (Deep Blue with Bell & "View All >")
          Container(
            padding: EdgeInsets.symmetric(horizontal: 16.w, vertical: 12.h),
            decoration: BoxDecoration(
              gradient: const LinearGradient(
                colors: [Color(0xFF0A65D8), Color(0xFF1E60EC)],
                begin: Alignment.topLeft,
                end: Alignment.bottomRight,
              ),
              borderRadius: BorderRadius.vertical(top: Radius.circular(21.r)),
            ),
            child: Row(
              children: [
                Icon(
                  Icons.notifications_active_rounded,
                  color: Colors.white,
                  size: 20.sp,
                ),
                SizedBox(width: 8.w),
                Text(
                  'Reminder',
                  style: GoogleFonts.outfit(
                    fontSize: 16.sp,
                    fontWeight: FontWeight.w900,
                    color: Colors.white,
                  ),
                ),
                const Spacer(),
                _InteractiveCard(
                  onTap: () {
                    if (widget.state != null) {
                      showModalBottomSheet(
                        context: context,
                        isScrollControlled: true,
                        backgroundColor: Colors.transparent,
                        builder: (_) => NotificationSheet(state: widget.state!),
                      );
                    }
                  },
                  child: Row(
                    mainAxisSize: MainAxisSize.min,
                    children: [
                      Text(
                        'View All',
                        style: GoogleFonts.outfit(
                          fontSize: 12.5.sp,
                          fontWeight: FontWeight.w800,
                          color: Colors.white,
                        ),
                      ),
                      SizedBox(width: 3.w),
                      Icon(
                        Icons.arrow_forward_ios_rounded,
                        color: Colors.white,
                        size: 11.sp,
                      ),
                    ],
                  ),
                ),
              ],
            ),
          ),

          // Body: Connected Timeline of 2 Reminders
          Padding(
            padding: EdgeInsets.symmetric(horizontal: 14.w, vertical: 14.h),
            child: Column(
              children: [
                // Item 1: Parents Meeting
                _buildReminderItem(
                  dotColor: const Color(0xFFF43F5E),
                  icon: Icons.groups_rounded,
                  iconBgColor: const Color(0xFFFFE4E6),
                  iconColor: const Color(0xFFF43F5E),
                  title: 'Parents Meeting',
                  date: '24 September 2026',
                  extraLabel: '10:00 AM',
                  extraIcon: Icons.schedule_rounded,
                  buttonBg: const Color(0xFFFFE4E6),
                  buttonIconColor: const Color(0xFFF43F5E),
                  hasLineBelow: true,
                  onTap: () {
                    ScaffoldMessenger.of(context).showSnackBar(
                      SnackBar(
                        content: Text(
                          'Parents Meeting: 24 Sep 2026 at 10:00 AM in School Auditorium',
                          style: GoogleFonts.outfit(),
                        ),
                        backgroundColor: const Color(0xFF0F172A),
                        behavior: SnackBarBehavior.floating,
                        shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(12.r)),
                      ),
                    );
                  },
                ),

                SizedBox(height: 12.h),

                // Item 2: Science Test
                _buildReminderItem(
                  dotColor: const Color(0xFF8B5CF6),
                  icon: Icons.menu_book_rounded,
                  iconBgColor: const Color(0xFFF3E8FF),
                  iconColor: const Color(0xFF8B5CF6),
                  title: 'Science Test',
                  date: '28 May 2026',
                  extraLabel: 'Chapter 1',
                  extraIcon: Icons.auto_stories_rounded,
                  buttonBg: const Color(0xFFF3E8FF),
                  buttonIconColor: const Color(0xFF8B5CF6),
                  hasLineBelow: false,
                  onTap: () => widget.state?.navigate('results'),
                ),
              ],
            ),
          ),
        ],
      ),
    )
        .animate()
        .fadeIn(duration: 450.ms, delay: 520.ms)
        .slideY(begin: 0.12, end: 0, curve: Curves.easeOutCubic);
  }

  Widget _buildReminderItem({
    required Color dotColor,
    required IconData icon,
    required Color iconBgColor,
    required Color iconColor,
    required String title,
    required String date,
    required String extraLabel,
    required IconData extraIcon,
    required Color buttonBg,
    required Color buttonIconColor,
    required bool hasLineBelow,
    required VoidCallback onTap,
  }) {
    return _InteractiveCard(
      onTap: onTap,
      child: Row(
        crossAxisAlignment: CrossAxisAlignment.center,
        children: [
          // Timeline Indicator with Vertical Connector Line
          SizedBox(
            width: 18.w,
            child: Column(
              mainAxisSize: MainAxisSize.min,
              children: [
                Container(
                  width: 9.w,
                  height: 9.w,
                  decoration: BoxDecoration(
                    color: dotColor,
                    shape: BoxShape.circle,
                  ),
                ),
                if (hasLineBelow)
                  Container(
                    width: 2,
                    height: 38.h,
                    color: const Color(0xFFE2E8F0),
                  ),
              ],
            ),
          ),

          SizedBox(width: 4.w),

          // Circle Icon
          Container(
            width: 38.w,
            height: 38.w,
            decoration: BoxDecoration(
              color: iconBgColor,
              shape: BoxShape.circle,
            ),
            child: Icon(icon, color: iconColor, size: 20.sp),
          ),

          SizedBox(width: 10.w),

          // Details Column
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              mainAxisSize: MainAxisSize.min,
              children: [
                Text(
                  title,
                  style: GoogleFonts.outfit(
                    fontSize: 14.5.sp,
                    fontWeight: FontWeight.w800,
                    color: const Color(0xFF0F172A),
                  ),
                ),
                SizedBox(height: 3.h),
                FittedBox(
                  fit: BoxFit.scaleDown,
                  alignment: Alignment.centerLeft,
                  child: Row(
                    children: [
                      Icon(
                        Icons.calendar_month_rounded,
                        size: 11.5.sp,
                        color: const Color(0xFF64748B),
                      ),
                      SizedBox(width: 3.w),
                      Text(
                        date,
                        style: GoogleFonts.outfit(
                          fontSize: 11.sp,
                          color: const Color(0xFF64748B),
                          fontWeight: FontWeight.w600,
                        ),
                      ),
                      Padding(
                        padding: EdgeInsets.symmetric(horizontal: 5.w),
                        child: Text(
                          '|',
                          style: TextStyle(
                            color: const Color(0xFFCBD5E1),
                            fontSize: 12.sp,
                          ),
                        ),
                      ),
                      Icon(
                        extraIcon,
                        size: 11.5.sp,
                        color: const Color(0xFF64748B),
                      ),
                      SizedBox(width: 3.w),
                      Text(
                        extraLabel,
                        style: GoogleFonts.outfit(
                          fontSize: 11.sp,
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

          SizedBox(width: 6.w),

          // Right Circle Arrow Button
          Container(
            width: 30.w,
            height: 30.w,
            decoration: BoxDecoration(
              color: buttonBg,
              shape: BoxShape.circle,
            ),
            child: Center(
              child: Icon(
                Icons.arrow_forward_ios_rounded,
                size: 12.sp,
                color: buttonIconColor,
              ),
            ),
          ),
        ],
      ),
    );
  }
}

// Reusable tactile spring bouncing widget
class _InteractiveCard extends StatefulWidget {
  final Widget child;
  final VoidCallback? onTap;

  const _InteractiveCard({
    required this.child,
    this.onTap,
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
        scale: _isPressed ? 0.94 : 1.0,
        duration: const Duration(milliseconds: 120),
        curve: Curves.easeOutCubic,
        child: widget.child,
      ),
    );
  }
}
