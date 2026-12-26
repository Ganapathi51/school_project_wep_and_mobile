import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:flutter_animate/flutter_animate.dart';
import 'package:flutter_screenutil/flutter_screenutil.dart';
import 'package:google_fonts/google_fonts.dart';
import 'package:jhschool/models/models.dart';
import 'package:jhschool/state/app_state.dart';
import 'package:jhschool/widgets/notification_sheet.dart';

class TeacherOverviewScreen extends StatefulWidget {
  final AppState state;

  const TeacherOverviewScreen({super.key, required this.state});

  @override
  State<TeacherOverviewScreen> createState() => _TeacherOverviewScreenState();
}

class _TeacherOverviewScreenState extends State<TeacherOverviewScreen> {
  final int _activeBannerIndex = 0;
  TeacherProfile? _liveProfile;
  Map<String, dynamic>? _latestEvent;
  Map<String, dynamic>? _teacherAttendanceSummary;

  @override
  void initState() {
    super.initState();
    if (widget.state.hasApiSession) {
      _loadOverview();
    }
  }

  Future<void> _loadOverview() async {
    try {
      final profile = await widget.state.teacherService.fetchMyProfile();
      List<Map<String, dynamic>> events = const [];
      try {
        events = await widget.state.teacherService.fetchEvents();
      } catch (_) {}
      Map<String, dynamic>? attSummary;
      try {
        attSummary = await widget.state.teacherService.fetchTeacherAttendanceSummary();
      } catch (_) {}
      if (!mounted) return;
      setState(() {
        _liveProfile = profile;
        if (events.isNotEmpty) {
          _latestEvent = events.first;
        }
        if (attSummary != null) {
          _teacherAttendanceSummary = attSummary;
        }
      });
    } catch (_) {}
  }

  final List<Map<String, dynamic>> _modules = [
    {
      'id': 'attendance',
      'label': 'Attendance',
      'icon': Icons.event_available_rounded,
      'color': const Color(0xFF10B981),
      'bgColor': const Color(0xFFE8F8F0),
      'route': 'attendance',
    },
    {
      'id': 'homework',
      'label': 'Homework',
      'icon': Icons.menu_book_rounded,
      'color': const Color(0xFFF59E0B),
      'bgColor': const Color(0xFFFEF7E6),
      'route': 'homework-mgmt',
    },
    {
      'id': 'timetable',
      'label': 'Timetable',
      'icon': Icons.calendar_month_rounded,
      'color': const Color(0xFF8B5CF6),
      'bgColor': const Color(0xFFF3EDFD),
      'route': 'timetable',
    },
    {
      'id': 'fees',
      'label': 'Fees',
      'icon': Icons.account_balance_wallet_rounded,
      'color': const Color(0xFF3B82F6),
      'bgColor': const Color(0xFFEBF3FE),
      'route': 'accounting',
    },
    {
      'id': 'results',
      'label': 'Results',
      'icon': Icons.bar_chart_rounded,
      'color': const Color(0xFF0EA5E9),
      'bgColor': const Color(0xFFE7F6FD),
      'route': 'results-list',
    },
    {
      'id': 'notice',
      'label': 'Notice',
      'icon': Icons.campaign_rounded,
      'color': const Color(0xFFF97316),
      'bgColor': const Color(0xFFFEF1E8),
      'route': 'events',
    },
    {
      'id': 'transport',
      'label': 'Transport',
      'icon': Icons.directions_bus_rounded,
      'color': const Color(0xFFFBBF24),
      'bgColor': const Color(0xFFFEF9E7),
      'route': 'transport',
    },
    {
      'id': 'messages',
      'label': 'Messages',
      'icon': Icons.chat_rounded,
      'color': const Color(0xFF2563EB),
      'bgColor': const Color(0xFFE9F0FD),
      'badge': '3',
      'route': 'messages',
    },
    {
      'id': 'teachers',
      'label': 'Teachers',
      'icon': Icons.groups_rounded,
      'color': const Color(0xFFA855F7),
      'bgColor': const Color(0xFFF6EEFE),
      'route': 'teachers',
    },
    {
      'id': 'exams',
      'label': 'Exams',
      'icon': Icons.assignment_turned_in_rounded,
      'color': const Color(0xFFEC4899),
      'bgColor': const Color(0xFFFCEEF5),
      'route': 'results-list',
    },
    {
      'id': 'gallery',
      'label': 'Gallery',
      'icon': Icons.photo_library_rounded,
      'color': const Color(0xFF8B5CF6),
      'bgColor': const Color(0xFFF3EDFD),
      'route': 'gallery',
    },
    {
      'id': 'contact',
      'label': 'Contact',
      'icon': Icons.phone_in_talk_rounded,
      'color': const Color(0xFF10B981),
      'bgColor': const Color(0xFFE8F8F0),
      'route': 'support',
    },
  ];

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      backgroundColor: const Color(0xFFF0F4FA),
      body: SafeArea(
        top: false,
        child: SingleChildScrollView(
          physics: const BouncingScrollPhysics(),
          child: Column(
            children: [
              // 1. Top Header with Wave & Hamburger Menu & Notification
              _buildTopHeader(context),

              Padding(
                padding: EdgeInsets.symmetric(horizontal: 14.w),
                child: Column(
                  children: [
                    SizedBox(height: 12.h),

                    // 2. Profile Card (Fazullah, UKG ZAHRA, ID: 123456, JH School)
                    _buildProfileCard(context),

                    SizedBox(height: 12.h),

                    // 3. "Welcome Back!" Banner with 3D Grad Cap & Books Graphic
                    _buildWelcomeBanner(context),

                    SizedBox(height: 12.h),

                    // 3B. Attendance & Absence Percentage Card
                    _buildTeacherAbsenceSummaryCard(context),

                    SizedBox(height: 14.h),

                    // 4. Quick Action 3x4 Grid (12 Modules)
                    _buildModulesGrid(context),

                    SizedBox(height: 14.h),

                    // 5. Two Action Pill Buttons: [Admission / Admin Portal >] & [Time Table >]
                    _buildActionPillsRow(context),

                    SizedBox(height: 14.h),

                    // 6. Latest Notice Card
                    _buildLatestNoticeCard(context),

                    SizedBox(height: 20.h),
                  ],
                ),
              ),
            ],
          ),
        ),
      ),
    );
  }

  /// 1. Top Header with deep blue wave gradient, Menu button, JH School logo, and notification bell
  Widget _buildTopHeader(BuildContext context) {
    return Container(
      width: double.infinity,
      padding: EdgeInsets.fromLTRB(16.w, 42.h, 16.w, 16.h),
      decoration: const BoxDecoration(
        gradient: LinearGradient(
          colors: [
            Color(0xFF0A4FB2),
            Color(0xFF1263CB),
            Color(0xFF1D4ED8),
            Color(0xFF2563EB),
          ],
          begin: Alignment.topLeft,
          end: Alignment.bottomRight,
        ),
        borderRadius: BorderRadius.only(
          bottomLeft: Radius.circular(26),
          bottomRight: Radius.circular(26),
        ),
      ),
      child: Row(
        mainAxisAlignment: MainAxisAlignment.spaceBetween,
        children: [
          // Left: Hamburger Menu Button
          Material(
            color: Colors.transparent,
            child: InkWell(
              onTap: () {
                HapticFeedback.lightImpact();
                Scaffold.of(context).openDrawer();
              },
              borderRadius: BorderRadius.circular(12.r),
              child: Padding(
                padding: EdgeInsets.all(4.w),
                child: Icon(Icons.menu_rounded, color: Colors.white, size: 26.sp),
              ),
            ),
          ),

          // Center: School Building Icon & Name + "Teacher Portal"
          Expanded(
            child: Row(
              mainAxisAlignment: MainAxisAlignment.center,
              children: [
                Icon(Icons.account_balance_rounded, color: Colors.white, size: 22.sp),
                SizedBox(width: 8.w),
                Column(
                  mainAxisSize: MainAxisSize.min,
                  children: [
                    Text(
                      widget.state.selectedInstitution.name,
                      style: GoogleFonts.inter(
                        color: Colors.white,
                        fontSize: 18.sp,
                        fontWeight: FontWeight.w900,
                        letterSpacing: 0.5,
                      ),
                    ),
                    Text(
                      'Teacher Portal',
                      style: GoogleFonts.inter(
                        color: Colors.white.withValues(alpha: 0.88),
                        fontSize: 11.5.sp,
                        fontWeight: FontWeight.w600,
                      ),
                    ),
                  ],
                ),
              ],
            ),
          ),

          // Right: Notification Bell with Red Badge
          Material(
            color: Colors.transparent,
            child: InkWell(
              onTap: () {
                HapticFeedback.lightImpact();
                showModalBottomSheet(
                  context: context,
                  isScrollControlled: true,
                  backgroundColor: Colors.transparent,
                  builder: (ctx) => NotificationSheet(state: widget.state),
                );
              },
              borderRadius: BorderRadius.circular(12.r),
              child: Stack(
                clipBehavior: Clip.none,
                children: [
                  Padding(
                    padding: EdgeInsets.all(4.w),
                    child: Icon(Icons.notifications_rounded, color: Colors.white, size: 24.sp),
                  ),
                  Positioned(
                    top: 2,
                    right: 2,
                    child: Container(
                      width: 9.w,
                      height: 9.w,
                      decoration: BoxDecoration(
                        color: const Color(0xFFEF4444),
                        shape: BoxShape.circle,
                        border: Border.all(color: Colors.white, width: 1.5),
                      ),
                    ),
                  ),
                ],
              ),
            ),
          ),
        ],
      ),
    );
  }

  /// 2. Profile Card matching uploaded image
  Widget _buildProfileCard(BuildContext context) {
    final fallbackUser = widget.state.currentUser is TeacherProfile
        ? widget.state.currentUser as TeacherProfile
        : null;
    final displayName = _liveProfile?.name ??
        (widget.state.hasApiSession ? fallbackUser?.name : null) ??
        'FAZULLAH';
    final classBadge = _liveProfile != null
        ? '${_liveProfile!.classAssigned}, ${_liveProfile!.sectionAssigned}'
        : 'UKG, ZAHRA';
    final empIdLabel = _liveProfile != null
        ? 'ID: ${_liveProfile!.employeeId}'
        : (widget.state.hasApiSession && fallbackUser != null
            ? 'ID: ${fallbackUser.employeeId}'
            : 'ID: 123456');
    final instLabel = _liveProfile?.institution ??
        (widget.state.hasApiSession
            ? widget.state.selectedInstitution.name
            : 'JH School');

    return Container(
      width: double.infinity,
      padding: EdgeInsets.all(14.w),
      decoration: BoxDecoration(
        color: Colors.white,
        borderRadius: BorderRadius.circular(22.r),
        border: Border.all(color: const Color(0xFFE2E8F0)),
        boxShadow: [
          BoxShadow(
            color: const Color(0xFF0F172A).withValues(alpha: 0.04),
            blurRadius: 12,
            offset: const Offset(0, 4),
          ),
        ],
      ),
      child: Row(
        children: [
          // 3D Avatar
          Container(
            padding: const EdgeInsets.all(2),
            decoration: BoxDecoration(
              shape: BoxShape.circle,
              border: Border.all(color: const Color(0xFF2563EB), width: 1.5),
            ),
            child: CircleAvatar(
              radius: 30.r,
              backgroundImage: const NetworkImage(
                'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=150',
              ),
              onBackgroundImageError: (exception, stackTrace) {},
              child: const Icon(Icons.person, color: Colors.blue),
            ),
          ),

          SizedBox(width: 12.w),

          // Teacher Name & Info
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(
                  displayName.toUpperCase(),
                  style: GoogleFonts.inter(
                    fontSize: 18.sp,
                    fontWeight: FontWeight.w900,
                    color: const Color(0xFF0F172A),
                    letterSpacing: 0.3,
                  ),
                ),
                SizedBox(height: 3.h),
                Container(
                  padding: EdgeInsets.symmetric(horizontal: 8.w, vertical: 2.h),
                  decoration: BoxDecoration(
                    color: const Color(0xFFEFF6FF),
                    borderRadius: BorderRadius.circular(8.r),
                  ),
                  child: Text(
                    classBadge,
                    style: GoogleFonts.inter(
                      fontSize: 11.sp,
                      fontWeight: FontWeight.w800,
                      color: const Color(0xFF1D4ED8),
                    ),
                  ),
                ),
                SizedBox(height: 5.h),
                FittedBox(
                  fit: BoxFit.scaleDown,
                  alignment: Alignment.centerLeft,
                  child: Row(
                    children: [
                      Icon(Icons.badge_outlined, size: 13.sp, color: const Color(0xFF64748B)),
                      SizedBox(width: 4.w),
                      Text(
                        empIdLabel,
                        style: GoogleFonts.inter(
                          fontSize: 11.sp,
                          fontWeight: FontWeight.w600,
                          color: const Color(0xFF475569),
                        ),
                      ),
                      SizedBox(width: 10.w),
                      Icon(Icons.school_outlined, size: 13.sp, color: const Color(0xFF64748B)),
                      SizedBox(width: 4.w),
                      Text(
                        instLabel,
                        style: GoogleFonts.inter(
                          fontSize: 11.sp,
                          fontWeight: FontWeight.w600,
                          color: const Color(0xFF475569),
                        ),
                      ),
                    ],
                  ),
                ),
              ],
            ),
          ),

          // 3D School Graphic
          Container(
            width: 58.w,
            height: 58.w,
            decoration: BoxDecoration(
              color: const Color(0xFFF1F5F9),
              borderRadius: BorderRadius.circular(16.r),
            ),
            child: Center(
              child: Icon(
                Icons.domain_rounded,
                color: const Color(0xFF1D4ED8),
                size: 34.sp,
              ),
            ),
          ),
        ],
      ),
    );
  }

  /// 3. "Welcome Back!" Banner with graduation cap & books 3D illustration
  Widget _buildWelcomeBanner(BuildContext context) {
    return Column(
      children: [
        Container(
          width: double.infinity,
          padding: EdgeInsets.symmetric(horizontal: 18.w, vertical: 16.h),
          decoration: BoxDecoration(
            gradient: const LinearGradient(
              colors: [
                Color(0xFF3B82F6),
                Color(0xFF2563EB),
                Color(0xFF7C3AED),
              ],
              begin: Alignment.topLeft,
              end: Alignment.bottomRight,
            ),
            borderRadius: BorderRadius.circular(22.r),
            boxShadow: [
              BoxShadow(
                color: const Color(0xFF2563EB).withValues(alpha: 0.3),
                blurRadius: 14,
                offset: const Offset(0, 5),
              ),
            ],
          ),
          child: Row(
            children: [
              Expanded(
                flex: 14,
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(
                      'Welcome Back!',
                      style: GoogleFonts.inter(
                        color: Colors.white,
                        fontSize: 18.sp,
                        fontWeight: FontWeight.w900,
                      ),
                    ),
                    SizedBox(height: 6.h),
                    Text(
                      'Stay on track with your classes, homework and more.',
                      style: GoogleFonts.inter(
                        color: Colors.white.withValues(alpha: 0.9),
                        fontSize: 12.sp,
                        fontWeight: FontWeight.w500,
                        height: 1.35,
                      ),
                    ),
                  ],
                ),
              ),
              Expanded(
                flex: 9,
                child: Center(
                  child: Container(
                    padding: EdgeInsets.all(12.w),
                    decoration: BoxDecoration(
                      color: Colors.white.withValues(alpha: 0.2),
                      shape: BoxShape.circle,
                    ),
                    child: Icon(
                      Icons.school_rounded,
                      color: Colors.white,
                      size: 36.sp,
                    ),
                  ),
                ),
              ),
            ],
          ),
        ),
        SizedBox(height: 8.h),
        // Dots indicator
        Row(
          mainAxisAlignment: MainAxisAlignment.center,
          children: List.generate(3, (idx) {
            final isActive = idx == _activeBannerIndex;
            return Container(
              margin: EdgeInsets.symmetric(horizontal: 2.5.w),
              width: isActive ? 16.w : 5.w,
              height: 5.w,
              decoration: BoxDecoration(
                color: isActive ? const Color(0xFF1D4ED8) : const Color(0xFFCBD5E1),
                borderRadius: BorderRadius.circular(3.r),
              ),
            );
          }),
        ),
      ],
    );
  }

  /// 4. 12 Quick Action Grid matching the 12 icons in the uploaded image
  Widget _buildModulesGrid(BuildContext context) {
    return GridView.builder(
      shrinkWrap: true,
      physics: const NeverScrollableScrollPhysics(),
      itemCount: _modules.length,
      gridDelegate: SliverGridDelegateWithFixedCrossAxisCount(
        crossAxisCount: 4,
        childAspectRatio: 0.88,
        crossAxisSpacing: 10.w,
        mainAxisSpacing: 10.h,
      ),
      itemBuilder: (context, index) {
        final mod = _modules[index];
        final color = mod['color'] as Color;
        final bgColor = mod['bgColor'] as Color;
        final hasBadge = mod.containsKey('badge');

        return GestureDetector(
          onTap: () {
            HapticFeedback.lightImpact();
            widget.state.navigate(mod['route'] as String);
          },
          child: Container(
            padding: EdgeInsets.symmetric(horizontal: 4.w, vertical: 8.h),
            decoration: BoxDecoration(
              color: Colors.white,
              borderRadius: BorderRadius.circular(18.r),
              border: Border.all(color: const Color(0xFFE2E8F0)),
              boxShadow: [
                BoxShadow(
                  color: const Color(0xFF0F172A).withValues(alpha: 0.03),
                  blurRadius: 8,
                  offset: const Offset(0, 3),
                ),
              ],
            ),
            child: Stack(
              clipBehavior: Clip.none,
              children: [
                Column(
                  mainAxisAlignment: MainAxisAlignment.center,
                  children: [
                    Expanded(
                      child: Center(
                        child: Container(
                          padding: EdgeInsets.all(8.w),
                          decoration: BoxDecoration(
                            color: bgColor,
                            borderRadius: BorderRadius.circular(14.r),
                          ),
                          child: Icon(mod['icon'] as IconData, color: color, size: 24.sp),
                        ),
                      ),
                    ),
                    SizedBox(height: 4.h),
                    FittedBox(
                      fit: BoxFit.scaleDown,
                      child: Text(
                        mod['label'] as String,
                        maxLines: 1,
                        style: GoogleFonts.inter(
                          fontSize: 10.5.sp,
                          fontWeight: FontWeight.w700,
                          color: const Color(0xFF1E293B),
                        ),
                      ),
                    ),
                  ],
                ),
                if (hasBadge)
                  Positioned(
                    top: -2,
                    right: 2,
                    child: Container(
                      padding: const EdgeInsets.all(4),
                      decoration: const BoxDecoration(
                        color: Color(0xFFEF4444),
                        shape: BoxShape.circle,
                      ),
                      child: Text(
                        mod['badge'] as String,
                        style: const TextStyle(color: Colors.white, fontSize: 8, fontWeight: FontWeight.w900),
                      ),
                    ),
                  ),
              ],
            ),
          ),
        ).animate(delay: (index * 25).ms).fadeIn(duration: 250.ms).scale(begin: const Offset(0.92, 0.92), end: const Offset(1, 1));
      },
    );
  }

  /// 5. Two Action Pill Buttons: [Admission >] & [Time Table >]
  Widget _buildActionPillsRow(BuildContext context) {
    return Row(
      children: [
        // Left Blue Pill: "Admission"
        Expanded(
          child: GestureDetector(
            onTap: () {
              HapticFeedback.lightImpact();
              widget.state.navigate('admission');
            },
            onLongPress: widget.state.hasApiSession
                ? null
                : () {
                    HapticFeedback.mediumImpact();
                    widget.state.changeRole(UserRole.admin);
                  },
            child: Container(
              padding: EdgeInsets.symmetric(horizontal: 14.w, vertical: 13.h),
              decoration: BoxDecoration(
                gradient: const LinearGradient(
                  colors: [Color(0xFF1D4ED8), Color(0xFF2563EB)],
                  begin: Alignment.topLeft,
                  end: Alignment.bottomRight,
                ),
                borderRadius: BorderRadius.circular(16.r),
                boxShadow: [
                  BoxShadow(
                    color: const Color(0xFF1D4ED8).withValues(alpha: 0.28),
                    blurRadius: 10,
                    offset: const Offset(0, 4),
                  ),
                ],
              ),
              child: Row(
                children: [
                  const Icon(Icons.assignment_ind_rounded, color: Colors.white, size: 20),
                  SizedBox(width: 8.w),
                  Expanded(
                    child: Text(
                      'Admission',
                      maxLines: 1,
                      overflow: TextOverflow.ellipsis,
                      style: GoogleFonts.inter(
                        color: Colors.white,
                        fontSize: 13.sp,
                        fontWeight: FontWeight.w800,
                      ),
                    ),
                  ),
                  const Icon(Icons.arrow_forward_ios_rounded, color: Colors.white70, size: 14),
                ],
              ),
            ),
          ),
        ),

        SizedBox(width: 10.w),

        // Right White Card: "Time Table >"
        Expanded(
          child: GestureDetector(
            onTap: () {
              HapticFeedback.lightImpact();
              widget.state.navigate('timetable');
            },
            child: Container(
              padding: EdgeInsets.symmetric(horizontal: 14.w, vertical: 13.h),
              decoration: BoxDecoration(
                color: Colors.white,
                borderRadius: BorderRadius.circular(16.r),
                border: Border.all(color: const Color(0xFFCBD5E1)),
                boxShadow: [
                  BoxShadow(
                    color: const Color(0xFF0F172A).withValues(alpha: 0.04),
                    blurRadius: 8,
                    offset: const Offset(0, 3),
                  ),
                ],
              ),
              child: Row(
                children: [
                  const Icon(Icons.calendar_month_rounded, color: Color(0xFF1D4ED8), size: 20),
                  SizedBox(width: 8.w),
                  Expanded(
                    child: Text(
                      'Time Table',
                      maxLines: 1,
                      overflow: TextOverflow.ellipsis,
                      style: GoogleFonts.inter(
                        color: const Color(0xFF0F172A),
                        fontSize: 13.sp,
                        fontWeight: FontWeight.w800,
                      ),
                    ),
                  ),
                  const Icon(Icons.arrow_forward_ios_rounded, color: Color(0xFF64748B), size: 14),
                ],
              ),
            ),
          ),
        ),
      ],
    );
  }

  Widget _buildTeacherAbsenceSummaryCard(BuildContext context) {
    final hasLive = _teacherAttendanceSummary != null;
    final staffTotal = (_teacherAttendanceSummary?['staffTotalDays'] as num?)?.toInt() ?? 0;
    final staffAbsent = (_teacherAttendanceSummary?['staffAbsentDays'] as num?)?.toInt() ?? 0;
    final staffAbsPct = ((_teacherAttendanceSummary?['staffAbsencePercentage'] as num?)?.toDouble() ??
            (hasLive ? 0.0 : 2.5))
        .toStringAsFixed(1);
    final classTotal = (_teacherAttendanceSummary?['classTotalRecords'] as num?)?.toInt() ?? 0;
    final classAbsent = (_teacherAttendanceSummary?['classAbsentCount'] as num?)?.toInt() ?? 0;
    final classAbsPct = ((_teacherAttendanceSummary?['classAbsencePercentage'] as num?)?.toDouble() ??
            (hasLive ? 0.0 : 4.0))
        .toStringAsFixed(1);

    return GestureDetector(
      onTap: () => widget.state.navigate('attendance'),
      child: Container(
        width: double.infinity,
        padding: EdgeInsets.all(12.w),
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
            Expanded(
              child: Container(
                padding: EdgeInsets.symmetric(horizontal: 10.w, vertical: 8.h),
                decoration: BoxDecoration(
                  color: const Color(0xFFFEF2F2),
                  borderRadius: BorderRadius.circular(12.r),
                ),
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(
                      'My Absence %',
                      maxLines: 1,
                      overflow: TextOverflow.ellipsis,
                      style: GoogleFonts.inter(
                        fontSize: 10.5.sp,
                        fontWeight: FontWeight.w700,
                        color: const Color(0xFF991B1B),
                      ),
                    ),
                    SizedBox(height: 2.h),
                    Text(
                      '$staffAbsPct%',
                      style: GoogleFonts.inter(
                        fontSize: 16.sp,
                        fontWeight: FontWeight.w900,
                        color: const Color(0xFFDC2626),
                      ),
                    ),
                    Text(
                      hasLive ? '$staffAbsent / $staffTotal days absent' : '3 / 120 days absent',
                      maxLines: 1,
                      overflow: TextOverflow.ellipsis,
                      style: GoogleFonts.inter(
                        fontSize: 9.5.sp,
                        color: const Color(0xFF7F1D1D),
                        fontWeight: FontWeight.w600,
                      ),
                    ),
                  ],
                ),
              ),
            ),
            SizedBox(width: 8.w),
            Expanded(
              child: Container(
                padding: EdgeInsets.symmetric(horizontal: 10.w, vertical: 8.h),
                decoration: BoxDecoration(
                  color: const Color(0xFFFFFBEB),
                  borderRadius: BorderRadius.circular(12.r),
                ),
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(
                      'Class Absence %',
                      maxLines: 1,
                      overflow: TextOverflow.ellipsis,
                      style: GoogleFonts.inter(
                        fontSize: 10.5.sp,
                        fontWeight: FontWeight.w700,
                        color: const Color(0xFF92400E),
                      ),
                    ),
                    SizedBox(height: 2.h),
                    Text(
                      '$classAbsPct%',
                      style: GoogleFonts.inter(
                        fontSize: 16.sp,
                        fontWeight: FontWeight.w900,
                        color: const Color(0xFFD97706),
                      ),
                    ),
                    Text(
                      hasLive ? '$classAbsent / $classTotal absent logs' : 'Class student absence',
                      maxLines: 1,
                      overflow: TextOverflow.ellipsis,
                      style: GoogleFonts.inter(
                        fontSize: 9.5.sp,
                        color: const Color(0xFF78350F),
                        fontWeight: FontWeight.w600,
                      ),
                    ),
                  ],
                ),
              ),
            ),
          ],
        ),
      ),
    );
  }

  /// 6. Latest Notice Card matching uploaded image
  Widget _buildLatestNoticeCard(BuildContext context) {
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Row(
          mainAxisAlignment: MainAxisAlignment.spaceBetween,
          children: [
            Row(
              children: [
                const Icon(Icons.campaign_rounded, color: Color(0xFFEA580C), size: 20),
                SizedBox(width: 6.w),
                Text(
                  'Latest Notice',
                  style: GoogleFonts.inter(
                    fontSize: 15.sp,
                    fontWeight: FontWeight.w800,
                    color: const Color(0xFF0F172A),
                  ),
                ),
              ],
            ),
            GestureDetector(
              onTap: () => widget.state.navigate('events'),
              child: Text(
                'View All >',
                style: GoogleFonts.inter(
                  fontSize: 12.sp,
                  fontWeight: FontWeight.w700,
                  color: const Color(0xFF1D4ED8),
                ),
              ),
            ),
          ],
        ),
        SizedBox(height: 10.h),
        GestureDetector(
          onTap: () => widget.state.navigate('events'),
          child: Container(
            width: double.infinity,
            padding: EdgeInsets.all(14.w),
            decoration: BoxDecoration(
              color: Colors.white,
              borderRadius: BorderRadius.circular(18.r),
              border: Border.all(color: const Color(0xFFE2E8F0)),
              boxShadow: [
                BoxShadow(
                  color: const Color(0xFF0F172A).withValues(alpha: 0.03),
                  blurRadius: 8,
                  offset: const Offset(0, 3),
                ),
              ],
            ),
            child: Row(
              children: [
                Container(
                  padding: EdgeInsets.symmetric(horizontal: 10.w, vertical: 8.h),
                  decoration: BoxDecoration(
                    color: const Color(0xFFEFF6FF),
                    borderRadius: BorderRadius.circular(12.r),
                  ),
                  child: Column(
                    children: [
                      Text(
                        'Oct',
                        style: GoogleFonts.inter(
                          fontSize: 10.sp,
                          fontWeight: FontWeight.w800,
                          color: const Color(0xFF1D4ED8),
                        ),
                      ),
                      Text(
                        '06',
                        style: GoogleFonts.inter(
                          fontSize: 16.sp,
                          fontWeight: FontWeight.w900,
                          color: const Color(0xFF1D4ED8),
                        ),
                      ),
                    ],
                  ),
                ),
                SizedBox(width: 12.w),
                Expanded(
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Text(
                        (_latestEvent?['name'] ?? 'Term Exam Schedule').toString(),
                        style: GoogleFonts.inter(
                          fontSize: 13.5.sp,
                          fontWeight: FontWeight.w800,
                          color: const Color(0xFF0F172A),
                        ),
                      ),
                      SizedBox(height: 2.h),
                      Text(
                        (_latestEvent?['description'] ?? 'The term exam will be from Oct 10 to Oct 18.').toString(),
                        maxLines: 1,
                        overflow: TextOverflow.ellipsis,
                        style: GoogleFonts.inter(
                          fontSize: 11.sp,
                          color: const Color(0xFF64748B),
                        ),
                      ),
                    ],
                  ),
                ),
                Icon(Icons.chevron_right_rounded, color: const Color(0xFF94A3B8), size: 22.sp),
              ],
            ),
          ),
        ),
      ],
    );
  }
}
