import 'dart:math' as math;
import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:flutter_screenutil/flutter_screenutil.dart';
import 'package:google_fonts/google_fonts.dart';
import 'package:jhschool/data/mock_data.dart';
import 'package:jhschool/models/models.dart';
import 'package:jhschool/modules/admin/services/admin_service.dart';
import 'package:jhschool/state/app_state.dart';
import 'package:jhschool/widgets/bouncy_touch_card.dart';
import 'package:jhschool/widgets/hadith_card.dart';
import 'package:jhschool/widgets/notification_sheet.dart';

class AdminDashboardScreen extends StatefulWidget {
  final AppState state;

  const AdminDashboardScreen({super.key, required this.state});

  @override
  State<AdminDashboardScreen> createState() => _AdminDashboardScreenState();
}

class _AdminDashboardScreenState extends State<AdminDashboardScreen>
    with SingleTickerProviderStateMixin {
  late final AnimationController _animController;
  late final Animation<double> _topBarAnim;
  late final Animation<double> _profileAnim;
  late final Animation<double> _bannerAnim;
  late final Animation<double> _actionsAnim;
  late final Animation<double> _overviewAnim;
  late final Animation<double> _chartsAnim;
  late final Animation<double> _recentAnim;

  final int _activeBannerIndex = 0;
  InstitutionAdminStats? _liveStats;
  String? _loadedBranchId;
  bool _isLoadingSummary = false;
  String? _summaryError;
  int _expiredDocumentsCount = 0;
  int _expiringSoonDocumentsCount = 0;
  List<Map<String, dynamic>> _expiringDocuments = const [];
  String? _remindingDocId;

  @override
  void initState() {
    super.initState();
    widget.state.addListener(_onStateChange);
    if (widget.state.hasApiSession) {
      _loadLiveSummary();
    }

    _animController = AnimationController(
      vsync: this,
      duration: const Duration(milliseconds: 420),
    );

    _topBarAnim = CurvedAnimation(
      parent: _animController,
      curve: const Interval(0.0, 0.45, curve: Curves.easeOutCubic),
    );
    _profileAnim = CurvedAnimation(
      parent: _animController,
      curve: const Interval(0.05, 0.55, curve: Curves.easeOutCubic),
    );
    _bannerAnim = CurvedAnimation(
      parent: _animController,
      curve: const Interval(0.2, 0.75, curve: Curves.easeOutCubic),
    );
    _actionsAnim = CurvedAnimation(
      parent: _animController,
      curve: const Interval(0.28, 0.85, curve: Curves.easeOutCubic),
    );
    _overviewAnim = CurvedAnimation(
      parent: _animController,
      curve: const Interval(0.35, 0.92, curve: Curves.easeOutCubic),
    );
    _chartsAnim = CurvedAnimation(
      parent: _animController,
      curve: const Interval(0.42, 1.0, curve: Curves.easeOutCubic),
    );
    _recentAnim = CurvedAnimation(
      parent: _animController,
      curve: const Interval(0.48, 1.0, curve: Curves.easeOutCubic),
    );

    _animController.forward();
  }

  void _onStateChange() {
    if (!mounted) return;
    if (widget.state.hasApiSession &&
        _loadedBranchId != widget.state.activeBranchId &&
        !_isLoadingSummary) {
      _loadLiveSummary();
    }
    setState(() {});
  }

  Future<void> _loadLiveSummary() async {
    final branchId = widget.state.activeBranchId;
    setState(() {
      _isLoadingSummary = true;
      _summaryError = null;
      _loadedBranchId = branchId;
    });

    try {
      final summary = await widget.state.adminService.fetchReportSummary(
        branchId: branchId,
      );
      List<AdminBranchItem> branches = const [];
      try {
        branches = await widget.state.adminService.fetchBranches();
      } catch (_) {}

      final matchingBranch = branches.cast<AdminBranchItem?>().firstWhere(
            (b) => b?.id == branchId,
            orElse: () => null,
          );
      final teacherCount = matchingBranch != null && matchingBranch.teachersCount > 0
          ? matchingBranch.teachersCount
          : summary.totalEmployees;
      final staffCount = matchingBranch != null && matchingBranch.staffCount > 0
          ? matchingBranch.staffCount
          : summary.activeEmployees;

      final activities = <AdminRecentActivity>[];
      if (summary.pendingAdmissions > 0) {
        activities.add(
          AdminRecentActivity(
            title: '${summary.pendingAdmissions} pending admission applications',
            time: 'Live Sync',
            type: 'admission',
          ),
        );
      }
      for (final row in summary.attendanceRows.take(2)) {
        activities.add(
          AdminRecentActivity(
            title:
                '${row['module'] ?? 'Attendance'} (${row['present'] ?? 0}/${row['total'] ?? 0} present)',
            time: (row['date'] ?? 'Today').toString(),
            type: 'attendance',
          ),
        );
      }
      if (summary.feeCollected > 0) {
        activities.add(
          AdminRecentActivity(
            title:
                'Total fee collected – ₹ ${formatIndianNumber(summary.feeCollected)}',
            time: 'Current Session',
            type: 'fees',
          ),
        );
      }

      if (!mounted) return;
      setState(() {
        _isLoadingSummary = false;
        _expiredDocumentsCount = summary.expiredDocuments;
        _expiringSoonDocumentsCount = summary.expiringSoonDocuments;
        _expiringDocuments = summary.expiringDocuments;
        _liveStats = InstitutionAdminStats(
          students: summary.totalStudents,
          studentsTrend: '${summary.activeStudents} active',
          teachers: teacherCount,
          teachersTrend: '${summary.activeEmployees} active',
          parents: summary.totalStudents,
          parentsTrend: 'Linked',
          staff: staffCount,
          staffTrend: 'On Duty',
          totalFees: formatIndianNumber(summary.feeTarget),
          collectedFees: formatIndianNumber(summary.feeCollected),
          pendingFees: formatIndianNumber(summary.feeDue),
          feePercent: summary.feeRate.round().clamp(0, 100),
          attendancePercent: summary.attendanceRate.round().clamp(0, 100),
          presentCount: summary.attendancePresent,
          absentCount: summary.attendanceAbsent,
          totalCount: summary.attendanceTotalRecords > 0
              ? summary.attendanceTotalRecords
              : summary.totalStudents,
          activities: activities.isNotEmpty
              ? activities
              : [
                  const AdminRecentActivity(
                    title: 'Connected to JH School MySQL database',
                    time: 'Just now',
                    type: 'event',
                  ),
                ],
        );
      });
    } catch (e) {
      if (!mounted) return;
      setState(() {
        _isLoadingSummary = false;
        _summaryError = e.toString().replaceFirst('ApiException(', '').replaceAll(RegExp(r'^\d+\):\s*'), '');
      });
    }
  }

  @override
  void dispose() {
    _animController.dispose();
    widget.state.removeListener(_onStateChange);
    super.dispose();
  }

  Widget _animatedEntrance({
    required Animation<double> animation,
    required Widget child,
    double slideDistance = 14.0,
  }) {
    return AnimatedBuilder(
      animation: animation,
      builder: (context, staticChild) {
        final progress = animation.value.clamp(0.0, 1.0);
        return Opacity(
          opacity: progress,
          child: Transform.translate(
            offset: Offset(0, slideDistance * (1.0 - progress)),
            child: staticChild,
          ),
        );
      },
      child: child,
    );
  }

  InstitutionAdminStats _getStats() {
    if (_liveStats != null && widget.state.hasApiSession) {
      return _liveStats!;
    }
    final instId = widget.state.selectedInstitution.id;
    return mockInstitutionAdminStats[instId] ??
        mockInstitutionAdminStats['jh-school']!;
  }

  void _showInstitutionPicker(BuildContext context) {
    if (widget.state.hasApiSession && !widget.state.isSuperAdmin) {
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(
          content: Text(
            'Your account is scoped to ${widget.state.selectedInstitution.name}.',
            style: GoogleFonts.inter(fontWeight: FontWeight.w600),
          ),
          behavior: SnackBarBehavior.floating,
        ),
      );
      return;
    }
    HapticFeedback.lightImpact();
    showModalBottomSheet(
      context: context,
      backgroundColor: Colors.transparent,
      isScrollControlled: true,
      builder: (ctx) {
        return Container(
          decoration: BoxDecoration(
            color: Colors.white,
            borderRadius: BorderRadius.vertical(top: Radius.circular(28.r)),
            boxShadow: [
              BoxShadow(
                color: Colors.black.withValues(alpha: 0.15),
                blurRadius: 20,
                offset: const Offset(0, -4),
              ),
            ],
          ),
          padding: EdgeInsets.fromLTRB(20.w, 14.h, 20.w, 28.h),
          child: Column(
            mainAxisSize: MainAxisSize.min,
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Center(
                child: Container(
                  width: 44.w,
                  height: 4.5.h,
                  decoration: BoxDecoration(
                    color: const Color(0xFFCBD5E1),
                    borderRadius: BorderRadius.circular(10.r),
                  ),
                ),
              ),
              SizedBox(height: 16.h),
              Row(
                children: [
                  Container(
                    padding: EdgeInsets.all(8.w),
                    decoration: BoxDecoration(
                      color: const Color(0xFF1D4ED8).withValues(alpha: 0.1),
                      shape: BoxShape.circle,
                    ),
                    child: const Icon(
                      Icons.swap_horiz_rounded,
                      color: Color(0xFF1D4ED8),
                      size: 20,
                    ),
                  ),
                  SizedBox(width: 10.w),
                  Expanded(
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Text(
                          'Switch Active Institution',
                          style: GoogleFonts.inter(
                            fontSize: 16.sp,
                            fontWeight: FontWeight.w800,
                            color: const Color(0xFF0F172A),
                          ),
                        ),
                        Text(
                          'Select an academy to manage dashboard & records',
                          style: GoogleFonts.inter(
                            fontSize: 11.5.sp,
                            color: const Color(0xFF64748B),
                          ),
                        ),
                      ],
                    ),
                  ),
                ],
              ),
              SizedBox(height: 18.h),
              ...mockInstitutions.map((inst) {
                final isSelected =
                    inst.id == widget.state.selectedInstitution.id;
                return Container(
                  margin: EdgeInsets.only(bottom: 10.h),
                  child: Material(
                    color: Colors.transparent,
                    child: InkWell(
                      borderRadius: BorderRadius.circular(18.r),
                      onTap: () {
                        HapticFeedback.mediumImpact();
                        widget.state.setSelectedInstitution(inst);
                        Navigator.pop(ctx);
                        ScaffoldMessenger.of(context).showSnackBar(
                          SnackBar(
                            content: Row(
                              children: [
                                const Icon(
                                  Icons.check_circle_rounded,
                                  color: Colors.white,
                                  size: 18,
                                ),
                                SizedBox(width: 8.w),
                                Text(
                                  'Switched to ${inst.name}',
                                  style: GoogleFonts.inter(
                                    fontWeight: FontWeight.w700,
                                  ),
                                ),
                              ],
                            ),
                            backgroundColor: const Color(0xFF1D4ED8),
                            behavior: SnackBarBehavior.floating,
                            duration: const Duration(milliseconds: 1400),
                            shape: RoundedRectangleBorder(
                              borderRadius: BorderRadius.circular(12.r),
                            ),
                          ),
                        );
                      },
                      child: Container(
                        padding: EdgeInsets.symmetric(
                          horizontal: 14.w,
                          vertical: 12.h,
                        ),
                        decoration: BoxDecoration(
                          color: isSelected
                              ? const Color(0xFFEBF4FF)
                              : const Color(0xFFF8FAFC),
                          borderRadius: BorderRadius.circular(18.r),
                          border: Border.all(
                            color: isSelected
                                ? const Color(0xFF2563EB)
                                : const Color(0xFFE2E8F0),
                            width: isSelected ? 1.8 : 1.0,
                          ),
                        ),
                        child: Row(
                          children: [
                            Container(
                              width: 42.w,
                              height: 42.w,
                              decoration: BoxDecoration(
                                color: Color(inst.themeColor)
                                    .withValues(alpha: 0.12),
                                borderRadius: BorderRadius.circular(12.r),
                              ),
                              child: Center(
                                child: Icon(
                                  _getInstitutionIcon(inst.iconType),
                                  color: Color(inst.themeColor),
                                  size: 22.sp,
                                ),
                              ),
                            ),
                            SizedBox(width: 12.w),
                            Expanded(
                              child: Column(
                                crossAxisAlignment: CrossAxisAlignment.start,
                                children: [
                                  Text(
                                    inst.name,
                                    style: GoogleFonts.inter(
                                      fontSize: 14.sp,
                                      fontWeight: FontWeight.w800,
                                      color: isSelected
                                          ? const Color(0xFF1D4ED8)
                                          : const Color(0xFF0F172A),
                                    ),
                                  ),
                                  SizedBox(height: 2.h),
                                  Text(
                                    inst.subtitle,
                                    style: GoogleFonts.inter(
                                      fontSize: 11.sp,
                                      color: const Color(0xFF64748B),
                                    ),
                                  ),
                                ],
                              ),
                            ),
                            if (isSelected)
                              Container(
                                width: 22.w,
                                height: 22.w,
                                decoration: const BoxDecoration(
                                  color: Color(0xFF1D4ED8),
                                  shape: BoxShape.circle,
                                ),
                                child: const Center(
                                  child: Icon(
                                    Icons.check_rounded,
                                    color: Colors.white,
                                    size: 14,
                                  ),
                                ),
                              ),
                          ],
                        ),
                      ),
                    ),
                  ),
                );
              }),
            ],
          ),
        );
      },
    );
  }

  IconData _getInstitutionIcon(String iconType) {
    switch (iconType) {
      case 'school':
        return Icons.account_balance_rounded;
      case 'institution':
        return Icons.business_rounded;
      case 'madarasa':
        return Icons.mosque_rounded;
      default:
        return Icons.school_rounded;
    }
  }

  @override
  Widget build(BuildContext context) {
    final inst = widget.state.selectedInstitution;
    final stats = _getStats();
    final admin = widget.state.currentUser is AdminProfile
        ? widget.state.currentUser as AdminProfile
        : mockAdminBasheer;

    return Scaffold(
      backgroundColor: const Color(0xFFF6F8FC),
      body: Column(
        children: [
          // 1. Top App Bar (Executive Midnight Navy & Sapphire waves)
          _animatedEntrance(
            animation: _topBarAnim,
            slideDistance: -10.0,
            child: _buildTopAppBar(context, inst),
          ),

          if (_isLoadingSummary)
            const LinearProgressIndicator(
              minHeight: 2.5,
              color: Color(0xFF1D4ED8),
              backgroundColor: Color(0xFFE2E8F0),
            ),
          if (_summaryError != null)
            Container(
              width: double.infinity,
              color: const Color(0xFFFEF2F2),
              padding: EdgeInsets.symmetric(horizontal: 16.w, vertical: 8.h),
              child: Row(
                children: [
                  const Icon(Icons.cloud_off_rounded, color: Color(0xFFDC2626), size: 16),
                  SizedBox(width: 8.w),
                  Expanded(
                    child: Text(
                      _summaryError!,
                      maxLines: 1,
                      overflow: TextOverflow.ellipsis,
                      style: GoogleFonts.inter(
                        fontSize: 11.5.sp,
                        fontWeight: FontWeight.w600,
                        color: const Color(0xFFB91C1C),
                      ),
                    ),
                  ),
                  TextButton(
                    onPressed: _loadLiveSummary,
                    child: const Text('Retry'),
                  ),
                ],
              ),
            ),

          // 2. Main Scrollable Dashboard Content
          Expanded(
            child: RefreshIndicator(
              onRefresh: widget.state.hasApiSession
                  ? _loadLiveSummary
                  : () async {},
              child: SingleChildScrollView(
                physics: const AlwaysScrollableScrollPhysics(
                  parent: BouncingScrollPhysics(),
                ),
                padding: EdgeInsets.fromLTRB(16.w, 14.h, 16.w, 24.h),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  // Admin Profile & Switch Institution Row
                  _animatedEntrance(
                    animation: _profileAnim,
                    child: _buildAdminProfileRow(context, admin),
                  ),

                  SizedBox(height: 16.h),

                  // Executive Institutional Command Hero Banner
                  _animatedEntrance(
                    animation: _bannerAnim,
                    child: _buildWelcomeHeroBanner(context, inst),
                  ),

                  SizedBox(height: 20.h),

                  // Operations Hub / Quick Actions Grid
                  _animatedEntrance(
                    animation: _actionsAnim,
                    child: _buildQuickActions(context),
                  ),

                  SizedBox(height: 22.h),

                  // Institution Overview Section (4 Executive KPI Cards)
                  _animatedEntrance(
                    animation: _overviewAnim,
                    child: _buildInstitutionOverview(context, stats),
                  ),

                  SizedBox(height: 20.h),

                  // Two Donut Analytics Cards (Fees Collection & Today's Attendance)
                  _animatedEntrance(
                    animation: _chartsAnim,
                    child: _buildDonutAnalyticsRow(context, stats),
                  ),

                  SizedBox(height: 22.h),

                  // Document Expiry & Follow-Up Section
                  _animatedEntrance(
                    animation: _recentAnim,
                    child: _buildDocumentExpiryFollowUp(context),
                  ),

                  SizedBox(height: 22.h),

                  // Recent Activities & Audit Trail
                  _animatedEntrance(
                    animation: _recentAnim,
                    child: _buildRecentActivities(context, stats),
                  ),

                  SizedBox(height: 20.h),

                  // Daily Inspiration / Hadith Card for Admin
                  _animatedEntrance(
                    animation: _recentAnim,
                    child: HadithCard(
                      arabic: widget.state.dailyInspiration.arabic,
                      english: widget.state.dailyInspiration.english,
                      tamil: widget.state.dailyInspiration.tamil,
                      source: widget.state.dailyInspiration.source,
                      canEdit: true,
                      onEdit: () => _showEditHadithSheet(context, widget.state),
                    ),
                  ),

                  SizedBox(height: 12.h),
                ],
              ),
            ),
            ),
          ),
        ],
      ),
    );
  }

  /// Top App Bar with executive styling, institutional crest & notification bell
  Widget _buildTopAppBar(BuildContext context, Institution inst) {
    return Container(
      width: double.infinity,
      decoration: const BoxDecoration(
        gradient: LinearGradient(
          colors: [
            Color(0xFF0F172A),
            Color(0xFF1E3A8A),
            Color(0xFF1D4ED8),
          ],
          begin: Alignment.topLeft,
          end: Alignment.bottomRight,
        ),
        boxShadow: [
          BoxShadow(
            color: Color(0x330B53A8),
            blurRadius: 14,
            offset: Offset(0, 4),
          ),
        ],
      ),
      padding: EdgeInsets.only(
        top: MediaQuery.of(context).padding.top + 8.h,
        left: 14.w,
        right: 14.w,
        bottom: 12.h,
      ),
      child: Row(
        mainAxisAlignment: MainAxisAlignment.spaceBetween,
        children: [
          // Left: Hamburger Menu Button (opens drawer)
          Material(
            color: Colors.transparent,
            child: InkWell(
              onTap: () {
                HapticFeedback.lightImpact();
                Scaffold.of(context).openDrawer();
              },
              borderRadius: BorderRadius.circular(12.r),
              child: Container(
                padding: EdgeInsets.all(7.w),
                decoration: BoxDecoration(
                  color: Colors.white.withValues(alpha: 0.12),
                  borderRadius: BorderRadius.circular(10.r),
                ),
                child: Icon(
                  Icons.menu_rounded,
                  color: Colors.white,
                  size: 22.sp,
                ),
              ),
            ),
          ),

          // Center: School Emblem & Name + "Admin Dashboard"
          Expanded(
            child: Row(
              mainAxisAlignment: MainAxisAlignment.center,
              children: [
                Container(
                  padding: EdgeInsets.all(5.w),
                  decoration: BoxDecoration(
                    color: Colors.white.withValues(alpha: 0.15),
                    shape: BoxShape.circle,
                  ),
                  child: Icon(
                    Icons.account_balance_rounded,
                    color: Colors.white,
                    size: 18.sp,
                  ),
                ),
                SizedBox(width: 8.w),
                Flexible(
                  child: Column(
                    mainAxisSize: MainAxisSize.min,
                    children: [
                      Text(
                        inst.name,
                        maxLines: 1,
                        overflow: TextOverflow.ellipsis,
                        style: GoogleFonts.inter(
                          color: Colors.white,
                          fontSize: 16.5.sp,
                          fontWeight: FontWeight.w900,
                          letterSpacing: 0.5,
                        ),
                      ),
                      Text(
                        widget.state.isBranchPrincipal
                            ? 'Principal Dashboard'
                            : 'Admin Dashboard',
                        style: GoogleFonts.inter(
                          color: const Color(0xFFBAE6FD),
                          fontSize: 11.sp,
                          fontWeight: FontWeight.w600,
                        ),
                      ),
                    ],
                  ),
                ),
              ],
            ),
          ),

          // Right: Notification Bell with Badge Dot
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
              child: Container(
                padding: EdgeInsets.all(7.w),
                decoration: BoxDecoration(
                  color: Colors.white.withValues(alpha: 0.12),
                  borderRadius: BorderRadius.circular(10.r),
                ),
                child: Stack(
                  clipBehavior: Clip.none,
                  children: [
                    Icon(
                      Icons.notifications_none_rounded,
                      color: Colors.white,
                      size: 22.sp,
                    ),
                    Positioned(
                      top: 0,
                      right: 0,
                      child: Container(
                        width: 8.w,
                        height: 8.w,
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
          ),
        ],
      ),
    );
  }

  /// Admin Profile Header with Switch Institution button
  Widget _buildAdminProfileRow(BuildContext context, AdminProfile admin) {
    return Row(
      children: [
        // Avatar with subtle blue ring
        Container(
          padding: EdgeInsets.all(2.w),
          decoration: BoxDecoration(
            shape: BoxShape.circle,
            border: Border.all(
              color: const Color(0xFF2563EB).withValues(alpha: 0.4),
              width: 1.5,
            ),
          ),
          child: CircleAvatar(
            radius: 20.r,
            backgroundImage: NetworkImage(admin.avatar),
            onBackgroundImageError: (error, stackTrace) {},
            child: const Icon(Icons.person, color: Colors.white),
          ),
        ),
        SizedBox(width: 10.w),
        // Name & Role
        Expanded(
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Text(
                widget.state.authUser?.displayName ?? 'Basheer Ahmed',
                maxLines: 1,
                overflow: TextOverflow.ellipsis,
                style: GoogleFonts.inter(
                  fontSize: 15.sp,
                  fontWeight: FontWeight.w800,
                  color: const Color(0xFF0F172A),
                ),
              ),
              Text(
                widget.state.authUser != null
                    ? (widget.state.isSuperAdmin
                        ? 'School Owner • Super Admin'
                        : 'Branch Principal')
                    : 'Super Admin',
                maxLines: 1,
                overflow: TextOverflow.ellipsis,
                style: GoogleFonts.inter(
                  fontSize: 11.5.sp,
                  color: const Color(0xFF64748B),
                  fontWeight: FontWeight.w500,
                ),
              ),
            ],
          ),
        ),

        // Switch Institution (School Owner / Offline) OR Scoped Branch Badge (Principal)
        if (!widget.state.hasApiSession || widget.state.isSuperAdmin)
          Material(
            color: Colors.transparent,
            child: InkWell(
              onTap: () => _showInstitutionPicker(context),
              borderRadius: BorderRadius.circular(20.r),
              child: Container(
                padding: EdgeInsets.symmetric(horizontal: 11.w, vertical: 6.h),
                decoration: BoxDecoration(
                  color: Colors.white,
                  borderRadius: BorderRadius.circular(20.r),
                  border: Border.all(
                    color: const Color(0xFF2563EB).withValues(alpha: 0.35),
                    width: 1.2,
                  ),
                  boxShadow: [
                    BoxShadow(
                      color: const Color(0xFF2563EB).withValues(alpha: 0.08),
                      blurRadius: 8,
                      offset: const Offset(0, 2),
                    ),
                  ],
                ),
                child: Row(
                  mainAxisSize: MainAxisSize.min,
                  children: [
                    const Icon(
                      Icons.swap_horiz_rounded,
                      color: Color(0xFF1D4ED8),
                      size: 16,
                    ),
                    SizedBox(width: 5.w),
                    Text(
                      'Switch Institution',
                      style: GoogleFonts.inter(
                        color: const Color(0xFF1D4ED8),
                        fontSize: 11.5.sp,
                        fontWeight: FontWeight.w700,
                      ),
                    ),
                    SizedBox(width: 2.w),
                    const Icon(
                      Icons.keyboard_arrow_down_rounded,
                      color: Color(0xFF1D4ED8),
                      size: 16,
                    ),
                  ],
                ),
              ),
            ),
          )
        else
          Container(
            padding: EdgeInsets.symmetric(horizontal: 10.w, vertical: 6.h),
            decoration: BoxDecoration(
              color: const Color(0xFFEFF6FF),
              borderRadius: BorderRadius.circular(20.r),
              border: Border.all(
                color: const Color(0xFF2563EB).withValues(alpha: 0.25),
              ),
            ),
            child: Row(
              mainAxisSize: MainAxisSize.min,
              children: [
                const Icon(
                  Icons.verified_user_rounded,
                  color: Color(0xFF1D4ED8),
                  size: 14,
                ),
                SizedBox(width: 5.w),
                ConstrainedBox(
                  constraints: BoxConstraints(maxWidth: 120.w),
                  child: Text(
                    widget.state.selectedInstitution.name,
                    maxLines: 1,
                    overflow: TextOverflow.ellipsis,
                    style: GoogleFonts.inter(
                      color: const Color(0xFF1D4ED8),
                      fontSize: 11.sp,
                      fontWeight: FontWeight.w700,
                    ),
                  ),
                ),
              ],
            ),
          ),
      ],
    );
  }

  /// Executive Institutional Command Hero Banner
  Widget _buildWelcomeHeroBanner(BuildContext context, Institution inst) {
    return Column(
      children: [
        Container(
          width: double.infinity,
          constraints: BoxConstraints(minHeight: 128.h),
          clipBehavior: Clip.antiAlias,
          decoration: BoxDecoration(
            gradient: const LinearGradient(
              colors: [
                Color(0xFF0F172A),
                Color(0xFF1E3A8A),
                Color(0xFF1D4ED8),
              ],
              begin: Alignment.topLeft,
              end: Alignment.bottomRight,
            ),
            borderRadius: BorderRadius.circular(22.r),
            boxShadow: [
              BoxShadow(
                color: const Color(0xFF1D4ED8).withValues(alpha: 0.28),
                blurRadius: 18,
                offset: const Offset(0, 8),
              ),
            ],
          ),
          child: Stack(
            children: [
              // Ambient circular glow accents
              Positioned(
                top: -40,
                right: -20,
                child: Container(
                  width: 150.w,
                  height: 150.w,
                  decoration: BoxDecoration(
                    shape: BoxShape.circle,
                    gradient: RadialGradient(
                      colors: [
                        const Color(0xFF38BDF8).withValues(alpha: 0.2),
                        Colors.transparent,
                      ],
                    ),
                  ),
                ),
              ),

              // Banner Content Row
              Padding(
                padding: EdgeInsets.fromLTRB(16.w, 14.h, 14.w, 14.h),
                child: Row(
                  children: [
                    // Left Text Column
                    Expanded(
                      flex: 12,
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        mainAxisSize: MainAxisSize.min,
                        children: [
                          Text(
                            widget.state.authUser == null
                                ? 'Welcome, Admin! 👋'
                                : (widget.state.isSuperAdmin
                                    ? 'Welcome, School Owner! 👋'
                                    : 'Welcome, Principal! 👋'),
                            style: GoogleFonts.inter(
                              color: Colors.white,
                              fontSize: 18.sp,
                              fontWeight: FontWeight.w900,
                              letterSpacing: 0.2,
                            ),
                          ),
                          SizedBox(height: 5.h),
                          Text(
                            widget.state.authUser == null
                                ? 'Manage your institution efficiently in one place.'
                                : (widget.state.isSuperAdmin
                                    ? 'Oversee all branches, finances & operations in one place.'
                                    : 'Manage ${inst.name} academics, staff & daily operations.'),
                            style: GoogleFonts.inter(
                              color: const Color(0xFFE0F2FE),
                              fontSize: 11.5.sp,
                              fontWeight: FontWeight.w500,
                              height: 1.35,
                            ),
                          ),
                          SizedBox(height: 8.h),
                          Row(
                            children: [
                              Container(
                                width: 6.w,
                                height: 6.w,
                                decoration: const BoxDecoration(
                                  color: Color(0xFF4ADE80),
                                  shape: BoxShape.circle,
                                ),
                              ),
                              SizedBox(width: 5.w),
                              Expanded(
                                child: Text(
                                  'Campus: ${inst.name}',
                                  maxLines: 1,
                                  overflow: TextOverflow.ellipsis,
                                  style: GoogleFonts.inter(
                                    color: const Color(0xFFBAE6FD),
                                    fontSize: 9.5.sp,
                                    fontWeight: FontWeight.w700,
                                  ),
                                ),
                              ),
                            ],
                          ),
                        ],
                      ),
                    ),

                    SizedBox(width: 10.w),

                    // Right: Executive Institutional Command Seal & Metric Hub
                    Expanded(
                      flex: 10,
                      child: Center(
                        child: _ExecutiveInstitutionalBadge(
                          institution: inst,
                        ),
                      ),
                    ),
                  ],
                ),
              ),
            ],
          ),
        ),

        SizedBox(height: 8.h),

        // Carousel indicator dots
        Row(
          mainAxisAlignment: MainAxisAlignment.center,
          children: List.generate(3, (index) {
            final isActive = index == _activeBannerIndex;
            return AnimatedContainer(
              duration: const Duration(milliseconds: 200),
              margin: EdgeInsets.symmetric(horizontal: 2.5.w),
              width: isActive ? 16.w : 5.w,
              height: 5.w,
              decoration: BoxDecoration(
                color: isActive
                    ? const Color(0xFF1D4ED8)
                    : const Color(0xFFCBD5E1),
                borderRadius: BorderRadius.circular(3.r),
              ),
            );
          }),
        ),
      ],
    );
  }

  /// ⚡ Quick Actions / Operations Hub (Clean enterprise cards with rich icon squircles)
  Widget _buildQuickActions(BuildContext context) {
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Row(
          children: [
            Expanded(
              child: Row(
                children: [
                  Container(
                    padding: EdgeInsets.all(5.w),
                    decoration: BoxDecoration(
                      color: const Color(0xFFF59E0B).withValues(alpha: 0.12),
                      borderRadius: BorderRadius.circular(8.r),
                    ),
                    child: const Icon(
                      Icons.bolt_rounded,
                      color: Color(0xFFF59E0B),
                      size: 17,
                    ),
                  ),
                  SizedBox(width: 8.w),
                  Flexible(
                    child: Text(
                      'Quick Actions',
                      maxLines: 1,
                      overflow: TextOverflow.ellipsis,
                      style: GoogleFonts.inter(
                        fontSize: 15.5.sp,
                        fontWeight: FontWeight.w900,
                        color: const Color(0xFF0F172A),
                      ),
                    ),
                  ),
                ],
              ),
            ),
            GestureDetector(
              onTap: () {
                HapticFeedback.lightImpact();
                _showAllModulesSheet(context);
              },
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
        SizedBox(height: 12.h),

        // 2 Rows of 3 Cards
        Row(
          children: [
            _quickActionCard(
              title: 'Admissions',
              subtitle: 'Enrollment',
              icon: Icons.person_add_alt_1_rounded,
              accentColor: const Color(0xFF0284C7),
              onTap: () => widget.state.navigate('admission'),
            ),
            SizedBox(width: 10.w),
            _quickActionCard(
              title: 'Attendance',
              subtitle: 'Roll Call',
              icon: Icons.calendar_month_rounded,
              accentColor: const Color(0xFFEA580C),
              onTap: () => widget.state.navigate('attendance'),
            ),
            SizedBox(width: 10.w),
            _quickActionCard(
              title: 'Academic',
              subtitle: 'Classes & Subjects',
              icon: Icons.school_rounded,
              accentColor: const Color(0xFF7C3AED),
              onTap: () => widget.state.navigate('academic'),
            ),
          ],
        ),
        SizedBox(height: 10.h),
        Row(
          children: [
            _quickActionCard(
              title: 'Exams',
              subtitle: 'Assessments',
              icon: Icons.assignment_turned_in_rounded,
              accentColor: const Color(0xFF16A34A),
              onTap: () => widget.state.navigate('exam-master'),
            ),
            SizedBox(width: 10.w),
            _quickActionCard(
              title: 'Fees',
              subtitle: 'Collections',
              icon: Icons.credit_card_rounded,
              accentColor: const Color(0xFFE11D48),
              onTap: () => widget.state.navigate('fees'),
            ),
            SizedBox(width: 10.w),
            _quickActionCard(
              title: 'Reports',
              subtitle: 'Analytics',
              icon: Icons.bar_chart_rounded,
              accentColor: const Color(0xFF0284C7),
              onTap: () => widget.state.navigate('reports'),
            ),
          ],
        ),
        if (widget.state.hasApiSession) ...[
          SizedBox(height: 14.h),
          _buildRoleScopedStrip(context),
        ],
      ],
    );
  }

  Widget _buildRoleScopedStrip(BuildContext context) {
    final bool isOwner = widget.state.isSuperAdmin;
    final List<Map<String, dynamic>> actions = isOwner
        ? [
            {'title': 'Branches', 'screen': 'branch', 'icon': Icons.account_balance_rounded, 'color': const Color(0xFF1D4ED8)},
            {'title': 'Accounts', 'screen': 'office-accounting', 'icon': Icons.receipt_long_rounded, 'color': const Color(0xFF059669)},
            {'title': 'Inventory', 'screen': 'inventory', 'icon': Icons.inventory_2_rounded, 'color': const Color(0xFFD97706)},
            {'title': 'Settings', 'screen': 'settings', 'icon': Icons.settings_rounded, 'color': const Color(0xFF7C3AED)},
          ]
        : [
            {'title': 'Teachers', 'screen': 'teachers', 'icon': Icons.school_rounded, 'color': const Color(0xFF1D4ED8)},
            {'title': 'Students', 'screen': 'admin-students', 'icon': Icons.people_alt_rounded, 'color': const Color(0xFF059669)},
            {'title': 'Academic', 'screen': 'academic', 'icon': Icons.menu_book_rounded, 'color': const Color(0xFF7C3AED)},
            {'title': 'Transport', 'screen': 'transport', 'icon': Icons.directions_bus_rounded, 'color': const Color(0xFFD97706)},
          ];

    return Container(
      padding: EdgeInsets.all(12.w),
      decoration: BoxDecoration(
        color: Colors.white,
        borderRadius: BorderRadius.circular(18.r),
        border: Border.all(color: const Color(0xFFE2E8F0)),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Row(
            children: [
              Icon(
                isOwner ? Icons.admin_panel_settings_rounded : Icons.apartment_rounded,
                size: 16,
                color: const Color(0xFF1D4ED8),
              ),
              SizedBox(width: 6.w),
              Expanded(
                child: Text(
                  isOwner
                      ? 'School Owner Controls (All Branches)'
                      : 'Branch Principal Desk (${widget.state.selectedInstitution.name})',
                  maxLines: 1,
                  overflow: TextOverflow.ellipsis,
                  style: GoogleFonts.inter(
                    fontSize: 12.sp,
                    fontWeight: FontWeight.w800,
                    color: const Color(0xFF0F172A),
                  ),
                ),
              ),
            ],
          ),
          SizedBox(height: 10.h),
          Row(
            children: actions.asMap().entries.map((entry) {
              final item = entry.value;
              final Color color = item['color'] as Color;
              return Expanded(
                child: Padding(
                  padding: EdgeInsets.only(right: entry.key < actions.length - 1 ? 8.w : 0),
                  child: InkWell(
                    borderRadius: BorderRadius.circular(12.r),
                    onTap: () {
                      HapticFeedback.lightImpact();
                      widget.state.navigate(item['screen'].toString());
                    },
                    child: Container(
                      padding: EdgeInsets.symmetric(vertical: 9.h, horizontal: 4.w),
                      decoration: BoxDecoration(
                        color: color.withValues(alpha: 0.08),
                        borderRadius: BorderRadius.circular(12.r),
                        border: Border.all(color: color.withValues(alpha: 0.2)),
                      ),
                      child: Column(
                        children: [
                          Icon(item['icon'] as IconData, color: color, size: 18),
                          SizedBox(height: 4.h),
                          Text(
                            item['title'].toString(),
                            maxLines: 1,
                            overflow: TextOverflow.ellipsis,
                            style: GoogleFonts.inter(
                              fontSize: 10.5.sp,
                              fontWeight: FontWeight.w700,
                              color: const Color(0xFF0F172A),
                            ),
                          ),
                        ],
                      ),
                    ),
                  ),
                ),
              );
            }).toList(),
          ),
        ],
      ),
    );
  }

  void _showAllModulesSheet(BuildContext context) {
    final bool allowSuperOnly = !widget.state.hasApiSession || widget.state.isSuperAdmin;
    final groups = <Map<String, dynamic>>[
      {
        'group': 'Students & Academics',
        'items': [
          {'title': 'Admission', 'screen': 'admission', 'icon': Icons.person_add_alt_1_rounded},
          {'title': 'Students', 'screen': 'admin-students', 'icon': Icons.people_alt_rounded},
          {'title': 'Parents', 'screen': 'parents', 'icon': Icons.family_restroom_rounded},
          {'title': 'Academic', 'screen': 'academic', 'icon': Icons.menu_book_rounded},
          {'title': 'Exam Master', 'screen': 'exam-master', 'icon': Icons.fact_check_rounded},
          {'title': 'Online Exam', 'screen': 'online-exam', 'icon': Icons.laptop_chromebook_rounded},
        ],
      },
      {
        'group': 'Attendance & Campus',
        'items': [
          {'title': 'Attendance', 'screen': 'attendance', 'icon': Icons.event_available_rounded},
          {'title': 'QR Attendance', 'screen': 'qr-attendance', 'icon': Icons.qr_code_scanner_rounded},
          {'title': 'Daily Activities', 'screen': 'daily-activities', 'icon': Icons.checklist_rtl_rounded},
          {'title': 'Events', 'screen': 'events', 'icon': Icons.event_rounded},
          {'title': 'Transport', 'screen': 'transport', 'icon': Icons.directions_bus_rounded},
          {'title': 'Supervision', 'screen': 'supervision', 'icon': Icons.security_rounded},
        ],
      },
      {
        'group': 'Finance & Assets',
        'items': [
          {'title': 'Student Accounting', 'screen': 'student-accounting', 'icon': Icons.account_balance_wallet_rounded},
          {'title': 'Office Accounting', 'screen': 'office-accounting', 'icon': Icons.receipt_long_rounded},
          {'title': 'Inventory', 'screen': 'inventory', 'icon': Icons.inventory_2_rounded},
          {'title': 'Card Management', 'screen': 'card-management', 'icon': Icons.credit_card_rounded},
          {'title': 'Certificates', 'screen': 'certificates', 'icon': Icons.workspace_premium_rounded},
        ],
      },
      {
        'group': 'Administration',
        'items': [
          {'title': 'Employee', 'screen': 'employee', 'icon': Icons.badge_rounded},
          {'title': 'Teachers', 'screen': 'teachers', 'icon': Icons.school_rounded},
          {'title': 'Reports', 'screen': 'reports', 'icon': Icons.bar_chart_rounded},
          {'title': 'Frontend', 'screen': 'frontend', 'icon': Icons.language_rounded},
          if (allowSuperOnly) {'title': 'Branch', 'screen': 'branch', 'icon': Icons.account_balance_rounded},
          if (allowSuperOnly) {'title': 'Settings', 'screen': 'settings', 'icon': Icons.settings_outlined},
          if (!allowSuperOnly) {'title': 'Help & Support', 'screen': 'support', 'icon': Icons.support_agent_rounded},
        ],
      },
    ];

    showModalBottomSheet(
      context: context,
      isScrollControlled: true,
      backgroundColor: Colors.transparent,
      builder: (ctx) => Container(
        height: MediaQuery.of(ctx).size.height * 0.78,
        decoration: BoxDecoration(
          color: Colors.white,
          borderRadius: BorderRadius.vertical(top: Radius.circular(24.r)),
        ),
        child: Column(
          children: [
            Container(
              margin: EdgeInsets.only(top: 10.h),
              width: 40.w,
              height: 4.h,
              decoration: BoxDecoration(
                color: const Color(0xFFCBD5E1),
                borderRadius: BorderRadius.circular(4.r),
              ),
            ),
            Padding(
              padding: EdgeInsets.fromLTRB(18.w, 14.h, 18.w, 10.h),
              child: Row(
                mainAxisAlignment: MainAxisAlignment.spaceBetween,
                children: [
                  Expanded(
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Text(
                          widget.state.isBranchPrincipal
                              ? 'Branch Principal Modules'
                              : (widget.state.isSuperAdmin ? 'School Owner Modules' : 'All Admin Modules'),
                          style: GoogleFonts.inter(fontSize: 17.sp, fontWeight: FontWeight.w900, color: const Color(0xFF0F172A)),
                        ),
                        if (widget.state.hasApiSession)
                          Text(
                            widget.state.isSuperAdmin
                                ? 'Full access across all campuses & settings'
                                : 'Scoped to ${widget.state.selectedInstitution.name}',
                            style: GoogleFonts.inter(fontSize: 11.sp, fontWeight: FontWeight.w600, color: const Color(0xFF64748B)),
                          ),
                      ],
                    ),
                  ),
                  IconButton(
                    icon: const Icon(Icons.close_rounded),
                    onPressed: () => Navigator.pop(ctx),
                  ),
                ],
              ),
            ),
            const Divider(height: 1),
            Expanded(
              child: ListView(
                padding: EdgeInsets.all(16.w),
                children: groups.map((g) {
                  final items = (g['items'] as List).cast<Map<String, dynamic>>();
                  return Padding(
                    padding: EdgeInsets.only(bottom: 16.h),
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Text(
                          g['group'].toString().toUpperCase(),
                          style: GoogleFonts.inter(
                            fontSize: 11.sp,
                            fontWeight: FontWeight.w800,
                            color: const Color(0xFF64748B),
                            letterSpacing: 0.8,
                          ),
                        ),
                        SizedBox(height: 8.h),
                        Wrap(
                          spacing: 8.w,
                          runSpacing: 8.h,
                          children: items.map((m) {
                            return ActionChip(
                              avatar: Icon(m['icon'] as IconData, size: 16, color: const Color(0xFF1D4ED8)),
                              label: Text(
                                m['title'].toString(),
                                style: GoogleFonts.inter(fontSize: 12.sp, fontWeight: FontWeight.w700),
                              ),
                              backgroundColor: const Color(0xFFF8FAFC),
                              side: const BorderSide(color: Color(0xFFE2E8F0)),
                              onPressed: () {
                                Navigator.pop(ctx);
                                widget.state.navigate(m['screen'].toString());
                              },
                            );
                          }).toList(),
                        ),
                      ],
                    ),
                  );
                }).toList(),
              ),
            ),
          ],
        ),
      ),
    );
  }

  Widget _quickActionCard({
    required String title,
    required String subtitle,
    required IconData icon,
    required Color accentColor,
    required VoidCallback onTap,
  }) {
    return Expanded(
      child: BouncyTouchCard(
        onTap: () {
          HapticFeedback.lightImpact();
          onTap();
        },
        child: Container(
          constraints: BoxConstraints(minHeight: 88.h),
          padding: EdgeInsets.symmetric(horizontal: 6.w, vertical: 10.h),
          decoration: BoxDecoration(
            color: Colors.white,
            borderRadius: BorderRadius.circular(16.r),
            border: Border.all(
              color: const Color(0xFFE2E8F0),
              width: 1.1,
            ),
            boxShadow: [
              BoxShadow(
                color: const Color(0xFF0F172A).withValues(alpha: 0.04),
                blurRadius: 10,
                offset: const Offset(0, 3),
              ),
            ],
          ),
          child: Column(
            mainAxisSize: MainAxisSize.min,
            mainAxisAlignment: MainAxisAlignment.center,
            children: [
              Container(
                width: 36.w,
                height: 36.w,
                decoration: BoxDecoration(
                  color: accentColor.withValues(alpha: 0.1),
                  borderRadius: BorderRadius.circular(10.r),
                  border: Border.all(
                    color: accentColor.withValues(alpha: 0.2),
                    width: 1,
                  ),
                ),
                child: Center(
                  child: Icon(icon, color: accentColor, size: 20.sp),
                ),
              ),
              SizedBox(height: 7.h),
              Text(
                title,
                textAlign: TextAlign.center,
                maxLines: 1,
                overflow: TextOverflow.ellipsis,
                style: GoogleFonts.inter(
                  fontSize: 12.sp,
                  fontWeight: FontWeight.w800,
                  color: const Color(0xFF0F172A),
                ),
              ),
              SizedBox(height: 1.5.h),
              Text(
                subtitle,
                textAlign: TextAlign.center,
                maxLines: 1,
                overflow: TextOverflow.ellipsis,
                style: GoogleFonts.inter(
                  fontSize: 9.5.sp,
                  fontWeight: FontWeight.w600,
                  color: const Color(0xFF64748B),
                ),
              ),
            ],
          ),
        ),
      ),
    );
  }

  /// Institution Overview Section with 4 professional Executive Stat Cards
  Widget _buildInstitutionOverview(
    BuildContext context,
    InstitutionAdminStats stats,
  ) {
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Row(
          children: [
            Expanded(
              child: Row(
                children: [
                  Container(
                    padding: EdgeInsets.all(5.w),
                    decoration: BoxDecoration(
                      color: const Color(0xFF1D4ED8).withValues(alpha: 0.1),
                      borderRadius: BorderRadius.circular(8.r),
                    ),
                    child: const Icon(
                      Icons.layers_rounded,
                      color: Color(0xFF1D4ED8),
                      size: 17,
                    ),
                  ),
                  SizedBox(width: 8.w),
                  Flexible(
                    child: Text(
                      'Institution Overview',
                      maxLines: 1,
                      overflow: TextOverflow.ellipsis,
                      style: GoogleFonts.inter(
                        fontSize: 15.sp,
                        fontWeight: FontWeight.w900,
                        color: const Color(0xFF0F172A),
                      ),
                    ),
                  ),
                ],
              ),
            ),
            SizedBox(width: 6.w),
            // Academic Year Pill
            Container(
              padding: EdgeInsets.symmetric(horizontal: 9.w, vertical: 5.h),
              decoration: BoxDecoration(
                color: Colors.white,
                borderRadius: BorderRadius.circular(14.r),
                border: Border.all(color: const Color(0xFFCBD5E1), width: 1),
                boxShadow: [
                  BoxShadow(
                    color: Colors.black.withValues(alpha: 0.03),
                    blurRadius: 4,
                  ),
                ],
              ),
              child: Row(
                mainAxisSize: MainAxisSize.min,
                children: [
                  Text(
                    'Academic Year : 2026 – 2027',
                    style: GoogleFonts.inter(
                      fontSize: 10.sp,
                      fontWeight: FontWeight.w700,
                      color: const Color(0xFF334155),
                    ),
                  ),
                  SizedBox(width: 3.w),
                  const Icon(
                    Icons.keyboard_arrow_down_rounded,
                    size: 14,
                    color: Color(0xFF475569),
                  ),
                ],
              ),
            ),
          ],
        ),
        SizedBox(height: 12.h),

        // 4 Stat Cards Row (Clean Executive KPI Cards with FittedBox zero-overflow protection)
        Row(
          children: [
            _overviewStatCard(
              label: 'Students',
              count: _formatNumber(stats.students),
              trend: stats.studentsTrend,
              icon: Icons.groups_rounded,
              color: const Color(0xFF0284C7),
              onTap: () => widget.state.navigate('admin-students'),
            ),
            SizedBox(width: 8.w),
            _overviewStatCard(
              label: 'Teachers',
              count: '${stats.teachers}',
              trend: stats.teachersTrend,
              icon: Icons.school_rounded,
              color: const Color(0xFF9333EA),
              onTap: () => widget.state.navigate('teachers'),
            ),
            SizedBox(width: 8.w),
            _overviewStatCard(
              label: 'Parents',
              count: _formatNumber(stats.parents),
              trend: stats.parentsTrend,
              icon: Icons.family_restroom_rounded,
              color: const Color(0xFF16A34A),
              onTap: () => widget.state.navigate('parents'),
            ),
            SizedBox(width: 8.w),
            _overviewStatCard(
              label: 'Staff',
              count: '${stats.staff}',
              trend: stats.staffTrend,
              icon: Icons.badge_rounded,
              color: const Color(0xFFD97706),
              onTap: () => widget.state.navigate('employee'),
            ),
          ],
        ),
      ],
    );
  }

  Widget _overviewStatCard({
    required String label,
    required String count,
    required String trend,
    required IconData icon,
    required Color color,
    VoidCallback? onTap,
  }) {
    return Expanded(
      child: BouncyTouchCard(
        onTap: () {
          HapticFeedback.lightImpact();
          if (onTap != null) onTap();
        },
        child: Container(
          constraints: BoxConstraints(minHeight: 96.h),
          decoration: BoxDecoration(
            color: Colors.white,
            borderRadius: BorderRadius.circular(16.r),
            border: Border.all(
              color: const Color(0xFFE2E8F0),
              width: 1.1,
            ),
            boxShadow: [
              BoxShadow(
                color: const Color(0xFF0F172A).withValues(alpha: 0.04),
                blurRadius: 8,
                offset: const Offset(0, 3),
              ),
            ],
          ),
          child: Padding(
            padding: EdgeInsets.fromLTRB(7.w, 8.h, 7.w, 6.h),
            child: FittedBox(
              fit: BoxFit.scaleDown,
              alignment: Alignment.topLeft,
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                mainAxisSize: MainAxisSize.min,
                children: [
                  Row(
                    mainAxisSize: MainAxisSize.min,
                    children: [
                      Container(
                        padding: EdgeInsets.all(4.w),
                        decoration: BoxDecoration(
                          color: color.withValues(alpha: 0.12),
                          borderRadius: BorderRadius.circular(7.r),
                        ),
                        child: Icon(icon, color: color, size: 14.sp),
                      ),
                      SizedBox(width: 5.w),
                      Text(
                        label,
                        style: GoogleFonts.inter(
                          fontSize: 10.5.sp,
                          fontWeight: FontWeight.w700,
                          color: const Color(0xFF64748B),
                        ),
                      ),
                    ],
                  ),
                  SizedBox(height: 5.h),
                  Text(
                    count,
                    style: GoogleFonts.inter(
                      fontSize: 16.5.sp,
                      fontWeight: FontWeight.w900,
                      color: const Color(0xFF0F172A),
                    ),
                  ),
                  SizedBox(height: 2.h),
                  Container(
                    padding:
                        EdgeInsets.symmetric(horizontal: 4.w, vertical: 1.h),
                    decoration: BoxDecoration(
                      color: const Color(0xFFDCFCE7),
                      borderRadius: BorderRadius.circular(4.r),
                    ),
                    child: Text(
                      trend,
                      style: GoogleFonts.inter(
                        fontSize: 9.sp,
                        fontWeight: FontWeight.w800,
                        color: const Color(0xFF15803D),
                      ),
                    ),
                  ),
                ],
              ),
            ),
          ),
        ),
      ),
    );
  }

  /// Two Donut Analytics Cards (Fees Collection & Today's Attendance)
  Widget _buildDonutAnalyticsRow(
    BuildContext context,
    InstitutionAdminStats stats,
  ) {
    return Row(
      children: [
        // Left Card: Fees Collection
        Expanded(
          child: Container(
            padding: EdgeInsets.all(12.w),
            decoration: BoxDecoration(
              color: Colors.white,
              borderRadius: BorderRadius.circular(20.r),
              border: Border.all(color: const Color(0xFFE2E8F0)),
              boxShadow: [
                BoxShadow(
                  color: const Color(0xFF0F172A).withValues(alpha: 0.04),
                  blurRadius: 10,
                  offset: const Offset(0, 3),
                ),
              ],
            ),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Row(
                  children: [
                    Container(
                      padding: EdgeInsets.all(4.w),
                      decoration: BoxDecoration(
                        color: const Color(0xFF0284C7).withValues(alpha: 0.1),
                        borderRadius: BorderRadius.circular(6.r),
                      ),
                      child: const Icon(
                        Icons.account_balance_wallet_rounded,
                        color: Color(0xFF0284C7),
                        size: 15,
                      ),
                    ),
                    SizedBox(width: 6.w),
                    Expanded(
                      child: Text(
                        'Fees Collection',
                        maxLines: 1,
                        overflow: TextOverflow.ellipsis,
                        style: GoogleFonts.inter(
                          fontSize: 12.5.sp,
                          fontWeight: FontWeight.w800,
                          color: const Color(0xFF0F172A),
                        ),
                      ),
                    ),
                  ],
                ),
                SizedBox(height: 12.h),

                // Donut & Legend
                Row(
                  children: [
                    // Donut Ring
                    SizedBox(
                      width: 68.w,
                      height: 68.w,
                      child: AnimatedBuilder(
                        animation: _chartsAnim,
                        builder: (context, _) {
                          return CustomPaint(
                            painter: _DonutChartPainter(
                              percent: (stats.feePercent / 100.0) *
                                  _chartsAnim.value,
                              primaryColor: const Color(0xFF0284C7),
                              backgroundColor: const Color(0xFFE2E8F0),
                            ),
                            child: Center(
                              child: Column(
                                mainAxisSize: MainAxisSize.min,
                                children: [
                                  Text(
                                    '${stats.feePercent}%',
                                    style: GoogleFonts.inter(
                                      fontSize: 12.5.sp,
                                      fontWeight: FontWeight.w900,
                                      color: const Color(0xFF0F172A),
                                    ),
                                  ),
                                  Text(
                                    'Collected',
                                    style: GoogleFonts.inter(
                                      fontSize: 7.5.sp,
                                      color: const Color(0xFF64748B),
                                      fontWeight: FontWeight.w600,
                                    ),
                                  ),
                                ],
                              ),
                            ),
                          );
                        },
                      ),
                    ),
                    SizedBox(width: 10.w),

                    // Legend
                    Expanded(
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          _feeLegendItem(
                            'Total',
                            '₹ ${stats.totalFees}',
                            const Color(0xFF0284C7),
                          ),
                          SizedBox(height: 5.h),
                          _feeLegendItem(
                            'Collected',
                            '₹ ${stats.collectedFees}',
                            const Color(0xFF16A34A),
                          ),
                          SizedBox(height: 5.h),
                          _feeLegendItem(
                            'Pending',
                            '₹ ${stats.pendingFees}',
                            const Color(0xFF94A3B8),
                          ),
                        ],
                      ),
                    ),
                  ],
                ),
              ],
            ),
          ),
        ),

        SizedBox(width: 12.w),

        // Right Card: Today's Attendance
        Expanded(
          child: Container(
            padding: EdgeInsets.all(12.w),
            decoration: BoxDecoration(
              color: Colors.white,
              borderRadius: BorderRadius.circular(20.r),
              border: Border.all(color: const Color(0xFFE2E8F0)),
              boxShadow: [
                BoxShadow(
                  color: const Color(0xFF0F172A).withValues(alpha: 0.04),
                  blurRadius: 10,
                  offset: const Offset(0, 3),
                ),
              ],
            ),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Row(
                  children: [
                    Container(
                      padding: EdgeInsets.all(4.w),
                      decoration: BoxDecoration(
                        color: const Color(0xFF1D4ED8).withValues(alpha: 0.1),
                        borderRadius: BorderRadius.circular(6.r),
                      ),
                      child: const Icon(
                        Icons.calendar_today_rounded,
                        color: Color(0xFF1D4ED8),
                        size: 14,
                      ),
                    ),
                    SizedBox(width: 6.w),
                    Expanded(
                      child: Text(
                        "Today's Attendance",
                        maxLines: 1,
                        overflow: TextOverflow.ellipsis,
                        style: GoogleFonts.inter(
                          fontSize: 12.5.sp,
                          fontWeight: FontWeight.w800,
                          color: const Color(0xFF0F172A),
                        ),
                      ),
                    ),
                  ],
                ),
                SizedBox(height: 12.h),

                // Donut & Legend
                Row(
                  children: [
                    // Donut Ring (Present Green, Absent Red)
                    SizedBox(
                      width: 68.w,
                      height: 68.w,
                      child: AnimatedBuilder(
                        animation: _chartsAnim,
                        builder: (context, _) {
                          return CustomPaint(
                            painter: _AttendanceDonutPainter(
                              percent: (stats.attendancePercent / 100.0) *
                                  _chartsAnim.value,
                              presentColor: const Color(0xFF16A34A),
                              absentColor: const Color(0xFFEF4444),
                            ),
                            child: Center(
                              child: Column(
                                mainAxisSize: MainAxisSize.min,
                                children: [
                                  Text(
                                    '${stats.attendancePercent}%',
                                    style: GoogleFonts.inter(
                                      fontSize: 12.5.sp,
                                      fontWeight: FontWeight.w900,
                                      color: const Color(0xFF0F172A),
                                    ),
                                  ),
                                  Text(
                                    'Present',
                                    style: GoogleFonts.inter(
                                      fontSize: 7.5.sp,
                                      color: const Color(0xFF64748B),
                                      fontWeight: FontWeight.w600,
                                    ),
                                  ),
                                ],
                              ),
                            ),
                          );
                        },
                      ),
                    ),
                    SizedBox(width: 10.w),

                    // Legend
                    Expanded(
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          _attendanceLegendItem(
                            'Present',
                            _formatNumber(stats.presentCount),
                            const Color(0xFF16A34A),
                          ),
                          SizedBox(height: 5.h),
                          _attendanceLegendItem(
                            'Absent',
                            '${stats.absentCount}',
                            const Color(0xFFEF4444),
                          ),
                          SizedBox(height: 5.h),
                          _attendanceLegendItem(
                            'Total',
                            _formatNumber(stats.totalCount),
                            const Color(0xFF94A3B8),
                          ),
                        ],
                      ),
                    ),
                  ],
                ),
              ],
            ),
          ),
        ),
      ],
    );
  }

  Widget _feeLegendItem(String label, String amount, Color dotColor) {
    return FittedBox(
      fit: BoxFit.scaleDown,
      alignment: Alignment.centerLeft,
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        mainAxisSize: MainAxisSize.min,
        children: [
          Row(
            mainAxisSize: MainAxisSize.min,
            children: [
              Container(
                width: 6.w,
                height: 6.w,
                decoration:
                    BoxDecoration(color: dotColor, shape: BoxShape.circle),
              ),
              SizedBox(width: 4.w),
              Text(
                label,
                style: GoogleFonts.inter(
                  fontSize: 9.5.sp,
                  color: const Color(0xFF64748B),
                  fontWeight: FontWeight.w600,
                ),
              ),
            ],
          ),
          Padding(
            padding: EdgeInsets.only(left: 10.w),
            child: Text(
              amount,
              style: GoogleFonts.inter(
                fontSize: 10.5.sp,
                fontWeight: FontWeight.w900,
                color: const Color(0xFF0F172A),
              ),
            ),
          ),
        ],
      ),
    );
  }

  Widget _attendanceLegendItem(String label, String count, Color dotColor) {
    return FittedBox(
      fit: BoxFit.scaleDown,
      alignment: Alignment.centerLeft,
      child: Row(
        mainAxisSize: MainAxisSize.min,
        children: [
          Container(
            width: 6.w,
            height: 6.w,
            decoration: BoxDecoration(color: dotColor, shape: BoxShape.circle),
          ),
          SizedBox(width: 4.w),
          Text(
            label,
            style: GoogleFonts.inter(
              fontSize: 10.sp,
              color: const Color(0xFF64748B),
              fontWeight: FontWeight.w600,
            ),
          ),
          SizedBox(width: 8.w),
          Text(
            count,
            style: GoogleFonts.inter(
              fontSize: 10.5.sp,
              fontWeight: FontWeight.w900,
              color: const Color(0xFF0F172A),
            ),
          ),
        ],
      ),
    );
  }

  Future<void> _sendDashboardDocReminder(Map<String, dynamic> doc) async {
    final docId = (doc['id'] ?? '').toString();
    if (docId.isEmpty || _remindingDocId != null) return;
    setState(() => _remindingDocId = docId);
    final messenger = ScaffoldMessenger.of(context);
    try {
      await widget.state.adminService.sendDocumentReminder(
        docId,
        milestone: (doc['dueMilestone'] ?? '30d').toString(),
      );
      if (!mounted) return;
      messenger.showSnackBar(
        SnackBar(
          backgroundColor: const Color(0xFF0F3A78),
          content: Text('Renewal reminder sent for "${doc['title'] ?? 'Document'}".'),
        ),
      );
    } catch (e) {
      if (!mounted) return;
      messenger.showSnackBar(
        SnackBar(
          backgroundColor: const Color(0xFFB91C1C),
          content: Text(e.toString().replaceFirst(RegExp(r'^ApiException\(\d+\):\s*'), '')),
        ),
      );
    } finally {
      if (mounted) {
        setState(() => _remindingDocId = null);
      }
    }
  }

  String _formatDocDaysLabel(Map<String, dynamic> doc) {
    final expiryDate = (doc['expiryDate'] ?? '').toString();
    if (expiryDate.isEmpty) return 'No expiry';
    final days = (doc['daysRemaining'] as num?)?.toInt();
    if (days == null) return expiryDate;
    if (days < 0) return 'Expired ${days.abs()}d ago';
    if (days == 0) return 'Expires today';
    if (days == 1) return 'Expires tomorrow';
    return '$days days left';
  }

  Widget _buildDocumentExpiryFollowUp(BuildContext context) {
    final totalAlerts = _expiredDocumentsCount + _expiringSoonDocumentsCount;
    final hasExpired = _expiredDocumentsCount > 0;
    final badgeBg = hasExpired
        ? const Color(0xFFFEE2E2)
        : (_expiringSoonDocumentsCount > 0
            ? const Color(0xFFFEF3C7)
            : const Color(0xFFDCFCE7));
    final badgeFg = hasExpired
        ? const Color(0xFFB91C1C)
        : (_expiringSoonDocumentsCount > 0
            ? const Color(0xFFB45309)
            : const Color(0xFF15803D));

    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Row(
          children: [
            Expanded(
              child: Row(
                children: [
                  Container(
                    padding: EdgeInsets.all(5.w),
                    decoration: BoxDecoration(
                      color: badgeBg,
                      borderRadius: BorderRadius.circular(8.r),
                    ),
                    child: Icon(
                      Icons.assignment_late_rounded,
                      color: badgeFg,
                      size: 17,
                    ),
                  ),
                  SizedBox(width: 8.w),
                  Flexible(
                    child: Text(
                      'Document Expiry Follow-Up',
                      maxLines: 1,
                      overflow: TextOverflow.ellipsis,
                      style: GoogleFonts.inter(
                        fontSize: 15.5.sp,
                        fontWeight: FontWeight.w900,
                        color: const Color(0xFF0F172A),
                      ),
                    ),
                  ),
                  SizedBox(width: 8.w),
                  Container(
                    padding: EdgeInsets.symmetric(horizontal: 8.w, vertical: 2.h),
                    decoration: BoxDecoration(
                      color: badgeBg,
                      borderRadius: BorderRadius.circular(999),
                    ),
                    child: Text(
                      totalAlerts > 0 ? '$totalAlerts Alerts' : 'All Valid',
                      style: GoogleFonts.inter(
                        fontSize: 10.sp,
                        fontWeight: FontWeight.w800,
                        color: badgeFg,
                      ),
                    ),
                  ),
                ],
              ),
            ),
            GestureDetector(
              onTap: () {
                HapticFeedback.lightImpact();
                widget.state.navigate('documents');
              },
              child: Text(
                'Manage >',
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
        Container(
          padding: EdgeInsets.all(14.w),
          decoration: BoxDecoration(
            color: Colors.white,
            borderRadius: BorderRadius.circular(20.r),
            border: Border.all(color: const Color(0xFFE2E8F0)),
            boxShadow: [
              BoxShadow(
                color: const Color(0xFF0F172A).withValues(alpha: 0.04),
                blurRadius: 10,
                offset: const Offset(0, 3),
              ),
            ],
          ),
          child: Column(
            children: [
              Row(
                children: [
                  Expanded(
                    child: Container(
                      padding: EdgeInsets.symmetric(horizontal: 10.w, vertical: 8.h),
                      decoration: BoxDecoration(
                        color: const Color(0xFFFEF2F2),
                        borderRadius: BorderRadius.circular(12.r),
                      ),
                      child: Row(
                        children: [
                          const Icon(Icons.error_outline_rounded, size: 16, color: Color(0xFFDC2626)),
                          SizedBox(width: 6.w),
                          Expanded(
                            child: Text(
                              '$_expiredDocumentsCount Expired',
                              maxLines: 1,
                              overflow: TextOverflow.ellipsis,
                              style: GoogleFonts.inter(
                                fontSize: 11.5.sp,
                                fontWeight: FontWeight.w800,
                                color: const Color(0xFFB91C1C),
                              ),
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
                      child: Row(
                        children: [
                          const Icon(Icons.schedule_rounded, size: 16, color: Color(0xFFD97706)),
                          SizedBox(width: 6.w),
                          Expanded(
                            child: Text(
                              '$_expiringSoonDocumentsCount Due <=30d',
                              maxLines: 1,
                              overflow: TextOverflow.ellipsis,
                              style: GoogleFonts.inter(
                                fontSize: 11.5.sp,
                                fontWeight: FontWeight.w800,
                                color: const Color(0xFFB45309),
                              ),
                            ),
                          ),
                        ],
                      ),
                    ),
                  ),
                ],
              ),
              SizedBox(height: 12.h),
              if (_expiringDocuments.isEmpty)
                InkWell(
                  onTap: () => widget.state.navigate('documents'),
                  borderRadius: BorderRadius.circular(12.r),
                  child: Container(
                    width: double.infinity,
                    padding: EdgeInsets.symmetric(horizontal: 12.w, vertical: 12.h),
                    decoration: BoxDecoration(
                      color: const Color(0xFFF8FAFC),
                      borderRadius: BorderRadius.circular(12.r),
                    ),
                    child: Row(
                      children: [
                        const Icon(Icons.verified_rounded, color: Color(0xFF16A34A), size: 20),
                        SizedBox(width: 10.w),
                        Expanded(
                          child: Text(
                            'No expired or soon-to-expire documents found. Tap to manage certificates.',
                            style: GoogleFonts.inter(
                              fontSize: 11.5.sp,
                              fontWeight: FontWeight.w600,
                              color: const Color(0xFF475569),
                            ),
                          ),
                        ),
                      ],
                    ),
                  ),
                )
              else
                Column(
                  children: List.generate(math.min(5, _expiringDocuments.length), (idx) {
                    final doc = _expiringDocuments[idx];
                    final isLast = idx == math.min(5, _expiringDocuments.length) - 1;
                    final expStatus = (doc['expiryStatus'] ?? '').toString();
                    final isExpired = expStatus == 'Expired';
                    final is1Day = expStatus == 'Expiring in 1 Day';
                    final pillBg = isExpired || is1Day
                        ? const Color(0xFFFEE2E2)
                        : (expStatus == 'Expiring in 1 Week'
                            ? const Color(0xFFFEF3C7)
                            : const Color(0xFFDBEAFE));
                    final pillFg = isExpired || is1Day
                        ? const Color(0xFFB91C1C)
                        : (expStatus == 'Expiring in 1 Week'
                            ? const Color(0xFFB45309)
                            : const Color(0xFF1D4ED8));
                    final isDocSource = (doc['source'] ?? 'documents') == 'documents';
                    final docId = (doc['id'] ?? '').toString();

                    return Column(
                      children: [
                        Row(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: [
                            Container(
                              padding: EdgeInsets.all(7.w),
                              decoration: BoxDecoration(
                                color: pillBg,
                                borderRadius: BorderRadius.circular(10.r),
                              ),
                              child: Icon(
                                isExpired ? Icons.warning_amber_rounded : Icons.description_rounded,
                                color: pillFg,
                                size: 17.sp,
                              ),
                            ),
                            SizedBox(width: 10.w),
                            Expanded(
                              child: Column(
                                crossAxisAlignment: CrossAxisAlignment.start,
                                children: [
                                  Text(
                                    (doc['title'] ?? doc['docType'] ?? 'Document').toString(),
                                    maxLines: 1,
                                    overflow: TextOverflow.ellipsis,
                                    style: GoogleFonts.inter(
                                      fontSize: 12.5.sp,
                                      fontWeight: FontWeight.w800,
                                      color: const Color(0xFF0F172A),
                                    ),
                                  ),
                                  SizedBox(height: 2.h),
                                  Text(
                                    '${(doc['category'] ?? 'school').toString().toUpperCase()} • ${doc['ownerName'] ?? ''} • Exp ${doc['expiryDate'] ?? ''}',
                                    maxLines: 1,
                                    overflow: TextOverflow.ellipsis,
                                    style: GoogleFonts.inter(
                                      fontSize: 10.5.sp,
                                      color: const Color(0xFF64748B),
                                    ),
                                  ),
                                  SizedBox(height: 4.h),
                                  Container(
                                    padding: EdgeInsets.symmetric(horizontal: 7.w, vertical: 2.h),
                                    decoration: BoxDecoration(
                                      color: pillBg,
                                      borderRadius: BorderRadius.circular(6.r),
                                    ),
                                    child: Text(
                                      _formatDocDaysLabel(doc),
                                      style: GoogleFonts.inter(
                                        fontSize: 10.sp,
                                        fontWeight: FontWeight.w800,
                                        color: pillFg,
                                      ),
                                    ),
                                  ),
                                ],
                              ),
                            ),
                            SizedBox(width: 8.w),
                            if (isDocSource)
                              TextButton(
                                onPressed: _remindingDocId == docId
                                    ? null
                                    : () => _sendDashboardDocReminder(doc),
                                style: TextButton.styleFrom(
                                  backgroundColor: const Color(0xFFFFFBEB),
                                  foregroundColor: const Color(0xFFB45309),
                                  padding: EdgeInsets.symmetric(horizontal: 10.w, vertical: 6.h),
                                  minimumSize: Size.zero,
                                  tapTargetSize: MaterialTapTargetSize.shrinkWrap,
                                  shape: RoundedRectangleBorder(
                                    borderRadius: BorderRadius.circular(8.r),
                                  ),
                                ),
                                child: Text(
                                  _remindingDocId == docId ? '...' : 'Remind',
                                  style: GoogleFonts.inter(fontSize: 11.sp, fontWeight: FontWeight.w700),
                                ),
                              )
                            else
                              TextButton(
                                onPressed: () => widget.state.navigate('transport'),
                                style: TextButton.styleFrom(
                                  backgroundColor: const Color(0xFFEFF6FF),
                                  foregroundColor: const Color(0xFF1D4ED8),
                                  padding: EdgeInsets.symmetric(horizontal: 10.w, vertical: 6.h),
                                  minimumSize: Size.zero,
                                  tapTargetSize: MaterialTapTargetSize.shrinkWrap,
                                  shape: RoundedRectangleBorder(
                                    borderRadius: BorderRadius.circular(8.r),
                                  ),
                                ),
                                child: Text(
                                  'Inspect',
                                  style: GoogleFonts.inter(fontSize: 11.sp, fontWeight: FontWeight.w700),
                                ),
                              ),
                          ],
                        ),
                        if (!isLast) const Divider(height: 16, color: Color(0xFFF1F5F9)),
                      ],
                    );
                  }),
                ),
            ],
          ),
        ),
      ],
    );
  }

  /// Recent Activities Section & Audit Trail
  Widget _buildRecentActivities(
    BuildContext context,
    InstitutionAdminStats stats,
  ) {
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Row(
          children: [
            Expanded(
              child: Row(
                children: [
                  Container(
                    padding: EdgeInsets.all(5.w),
                    decoration: BoxDecoration(
                      color: const Color(0xFF1D4ED8).withValues(alpha: 0.1),
                      borderRadius: BorderRadius.circular(8.r),
                    ),
                    child: const Icon(
                      Icons.notifications_active_rounded,
                      color: Color(0xFF1D4ED8),
                      size: 17,
                    ),
                  ),
                  SizedBox(width: 8.w),
                  Flexible(
                    child: Text(
                      'Recent Activities',
                      maxLines: 1,
                      overflow: TextOverflow.ellipsis,
                      style: GoogleFonts.inter(
                        fontSize: 15.5.sp,
                        fontWeight: FontWeight.w900,
                        color: const Color(0xFF0F172A),
                      ),
                    ),
                  ),
                ],
              ),
            ),
            GestureDetector(
              onTap: () {
                HapticFeedback.lightImpact();
                widget.state.navigate('reports');
              },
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
        SizedBox(height: 12.h),

        Container(
          padding: EdgeInsets.symmetric(horizontal: 14.w, vertical: 12.h),
          decoration: BoxDecoration(
            color: Colors.white,
            borderRadius: BorderRadius.circular(20.r),
            border: Border.all(color: const Color(0xFFE2E8F0)),
            boxShadow: [
              BoxShadow(
                color: const Color(0xFF0F172A).withValues(alpha: 0.04),
                blurRadius: 10,
                offset: const Offset(0, 3),
              ),
            ],
          ),
          child: Column(
            children: List.generate(stats.activities.length, (index) {
              final act = stats.activities[index];
              final isLast = index == stats.activities.length - 1;

              IconData icon;
              Color iconColor;
              Color iconBg;

              switch (act.type) {
                case 'admission':
                  icon = Icons.person_add_alt_1_rounded;
                  iconColor = const Color(0xFF16A34A);
                  iconBg = const Color(0xFFDCFCE7);
                  break;
                case 'attendance':
                  icon = Icons.event_available_rounded;
                  iconColor = const Color(0xFF0284C7);
                  iconBg = const Color(0xFFE0F2FE);
                  break;
                case 'fees':
                  icon = Icons.currency_rupee_rounded;
                  iconColor = const Color(0xFFD97706);
                  iconBg = const Color(0xFFFEF3C7);
                  break;
                default:
                  icon = Icons.school_rounded;
                  iconColor = const Color(0xFF9333EA);
                  iconBg = const Color(0xFFF3E8FF);
              }

              return IntrinsicHeight(
                child: Row(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    // Timeline icon and connecting line
                    Column(
                      children: [
                        Container(
                          width: 32.w,
                          height: 32.w,
                          decoration: BoxDecoration(
                            color: iconBg,
                            shape: BoxShape.circle,
                          ),
                          child: Center(
                            child: Icon(icon, color: iconColor, size: 16.sp),
                          ),
                        ),
                        if (!isLast)
                          Expanded(
                            child: Container(
                              width: 2.w,
                              margin: EdgeInsets.symmetric(vertical: 4.h),
                              color: const Color(0xFFE2E8F0),
                            ),
                          ),
                      ],
                    ),
                    SizedBox(width: 12.w),

                    // Text & chevron
                    Expanded(
                      child: Padding(
                        padding: EdgeInsets.only(bottom: isLast ? 4.h : 18.h),
                        child: Row(
                          children: [
                            Expanded(
                              child: Column(
                                crossAxisAlignment: CrossAxisAlignment.start,
                                children: [
                                  Text(
                                    act.title,
                                    style: GoogleFonts.inter(
                                      fontSize: 12.5.sp,
                                      fontWeight: FontWeight.w700,
                                      color: const Color(0xFF0F172A),
                                    ),
                                  ),
                                  SizedBox(height: 2.h),
                                  Text(
                                    act.time,
                                    style: GoogleFonts.inter(
                                      fontSize: 11.sp,
                                      color: const Color(0xFF64748B),
                                    ),
                                  ),
                                ],
                              ),
                            ),
                            Icon(
                              Icons.arrow_forward_ios_rounded,
                              size: 13.sp,
                              color: const Color(0xFF94A3B8),
                            ),
                          ],
                        ),
                      ),
                    ),
                  ],
                ),
              );
            }),
          ),
        ),
      ],
    );
  }

  String _formatNumber(int number) {
    if (number >= 1000) {
      final str = number.toString();
      final lastThree = str.substring(str.length - 3);
      final remaining = str.substring(0, str.length - 3);
      return '$remaining,$lastThree';
    }
    return number.toString();
  }

  void _showEditHadithSheet(BuildContext context, AppState state) {
    final arabicCtrl =
        TextEditingController(text: state.dailyInspiration.arabic);
    final englishCtrl =
        TextEditingController(text: state.dailyInspiration.english);
    final tamilCtrl =
        TextEditingController(text: state.dailyInspiration.tamil ?? '');
    final sourceCtrl =
        TextEditingController(text: state.dailyInspiration.source);

    showModalBottomSheet(
      context: context,
      isScrollControlled: true,
      backgroundColor: Colors.transparent,
      builder: (ctx) {
        return Container(
          decoration: BoxDecoration(
            color: Colors.white,
            borderRadius: BorderRadius.vertical(top: Radius.circular(28.r)),
          ),
          padding: EdgeInsets.only(
            top: 20.h,
            left: 20.w,
            right: 20.w,
            bottom: MediaQuery.of(ctx).viewInsets.bottom + 24.h,
          ),
          child: SingleChildScrollView(
            child: Column(
              mainAxisSize: MainAxisSize.min,
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Center(
                  child: Container(
                    width: 44.w,
                    height: 5.h,
                    decoration: BoxDecoration(
                      color: const Color(0xFFCBD5E1),
                      borderRadius: BorderRadius.circular(10.r),
                    ),
                  ),
                ),
                SizedBox(height: 18.h),
                Row(
                  children: [
                    Container(
                      padding: EdgeInsets.all(8.w),
                      decoration: BoxDecoration(
                        color: const Color(0xFF1565C0).withValues(alpha: 0.1),
                        shape: BoxShape.circle,
                      ),
                      child: const Icon(
                        Icons.edit_note_rounded,
                        color: Color(0xFF1565C0),
                        size: 22,
                      ),
                    ),
                    SizedBox(width: 10.w),
                    Expanded(
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Text(
                            'Edit Arabic Verse & Inspiration',
                            style: GoogleFonts.inter(
                              fontSize: 16.sp,
                              fontWeight: FontWeight.w900,
                              color: const Color(0xFF0F172A),
                            ),
                          ),
                          Text(
                            'Only Admin can modify this daily inspiration text',
                            style: GoogleFonts.inter(
                              fontSize: 11.sp,
                              color: const Color(0xFF64748B),
                            ),
                          ),
                        ],
                      ),
                    ),
                  ],
                ),
                SizedBox(height: 18.h),
                Text(
                  'Arabic Text (آية / حديث)',
                  style: GoogleFonts.inter(
                    fontSize: 12.sp,
                    fontWeight: FontWeight.w700,
                    color: const Color(0xFF334155),
                  ),
                ),
                SizedBox(height: 6.h),
                TextField(
                  controller: arabicCtrl,
                  textDirection: TextDirection.rtl,
                  maxLines: 3,
                  style: TextStyle(
                    fontSize: 16.sp,
                    fontWeight: FontWeight.bold,
                    height: 1.6,
                  ),
                  decoration: InputDecoration(
                    hintText: 'Enter Arabic verse or hadith...',
                    hintTextDirection: TextDirection.rtl,
                    filled: true,
                    fillColor: const Color(0xFFF8FAFC),
                    border: OutlineInputBorder(
                      borderRadius: BorderRadius.circular(14.r),
                      borderSide: const BorderSide(color: Color(0xFFE2E8F0)),
                    ),
                  ),
                ),
                SizedBox(height: 14.h),
                Text(
                  'English Translation',
                  style: GoogleFonts.inter(
                    fontSize: 12.sp,
                    fontWeight: FontWeight.w700,
                    color: const Color(0xFF334155),
                  ),
                ),
                SizedBox(height: 6.h),
                TextField(
                  controller: englishCtrl,
                  maxLines: 2,
                  style: TextStyle(
                    fontSize: 13.sp,
                    fontWeight: FontWeight.w500,
                  ),
                  decoration: InputDecoration(
                    hintText: 'Enter English translation...',
                    filled: true,
                    fillColor: const Color(0xFFF8FAFC),
                    border: OutlineInputBorder(
                      borderRadius: BorderRadius.circular(14.r),
                      borderSide: const BorderSide(color: Color(0xFFE2E8F0)),
                    ),
                  ),
                ),
                SizedBox(height: 14.h),
                Text(
                  'Tamil Translation (Optional)',
                  style: GoogleFonts.inter(
                    fontSize: 12.sp,
                    fontWeight: FontWeight.w700,
                    color: const Color(0xFF334155),
                  ),
                ),
                SizedBox(height: 6.h),
                TextField(
                  controller: tamilCtrl,
                  maxLines: 2,
                  style: TextStyle(
                    fontSize: 13.sp,
                    fontWeight: FontWeight.w500,
                  ),
                  decoration: InputDecoration(
                    hintText: 'Enter Tamil translation...',
                    filled: true,
                    fillColor: const Color(0xFFF8FAFC),
                    border: OutlineInputBorder(
                      borderRadius: BorderRadius.circular(14.r),
                    ),
                  ),
                ),
                SizedBox(height: 14.h),
                Text(
                  'Reference / Source',
                  style: GoogleFonts.inter(
                    fontSize: 12.sp,
                    fontWeight: FontWeight.w700,
                    color: const Color(0xFF334155),
                  ),
                ),
                SizedBox(height: 6.h),
                TextField(
                  controller: sourceCtrl,
                  style: TextStyle(
                    fontSize: 13.sp,
                    fontWeight: FontWeight.w600,
                  ),
                  decoration: InputDecoration(
                    hintText: 'e.g. Sahih al-Bukhari (67) or Sunan Ibn Majah',
                    filled: true,
                    fillColor: const Color(0xFFF8FAFC),
                    border: OutlineInputBorder(
                      borderRadius: BorderRadius.circular(14.r),
                      borderSide: const BorderSide(color: Color(0xFFE2E8F0)),
                    ),
                  ),
                ),
                SizedBox(height: 20.h),
                Row(
                  children: [
                    Expanded(
                      child: OutlinedButton(
                        onPressed: () => Navigator.pop(ctx),
                        style: OutlinedButton.styleFrom(
                          padding: EdgeInsets.symmetric(vertical: 13.h),
                          shape: RoundedRectangleBorder(
                            borderRadius: BorderRadius.circular(14.r),
                          ),
                          side: const BorderSide(color: Color(0xFFCBD5E1)),
                        ),
                        child: Text(
                          'Cancel',
                          style: GoogleFonts.inter(
                            color: const Color(0xFF64748B),
                            fontWeight: FontWeight.w700,
                          ),
                        ),
                      ),
                    ),
                    SizedBox(width: 12.w),
                    Expanded(
                      flex: 2,
                      child: ElevatedButton(
                        onPressed: () {
                          final newArabic = arabicCtrl.text.trim();
                          final newEnglish = englishCtrl.text.trim();
                          final newTamil = tamilCtrl.text.trim();
                          final newSource = sourceCtrl.text.trim();

                          if (newArabic.isEmpty || newEnglish.isEmpty) {
                            ScaffoldMessenger.of(context).showSnackBar(
                              const SnackBar(
                                content: Text(
                                  'Please fill in Arabic text and English translation.',
                                ),
                                backgroundColor: Colors.red,
                              ),
                            );
                            return;
                          }

                          state.updateDailyInspiration(
                            arabic: newArabic,
                            english: newEnglish,
                            tamil: newTamil.isNotEmpty ? newTamil : null,
                            source: newSource.isNotEmpty
                                ? newSource
                                : 'Verified Source',
                          );

                          Navigator.pop(ctx);
                          ScaffoldMessenger.of(context).showSnackBar(
                            const SnackBar(
                              content: Text(
                                'Daily Arabic inspiration updated successfully!',
                              ),
                              backgroundColor: Color(0xFF10B981),
                            ),
                          );
                        },
                        style: ElevatedButton.styleFrom(
                          backgroundColor: const Color(0xFF1565C0),
                          padding: EdgeInsets.symmetric(vertical: 13.h),
                          shape: RoundedRectangleBorder(
                            borderRadius: BorderRadius.circular(14.r),
                          ),
                          elevation: 0,
                        ),
                        child: Row(
                          mainAxisAlignment: MainAxisAlignment.center,
                          children: [
                            const Icon(
                              Icons.check_circle_rounded,
                              color: Colors.white,
                              size: 18,
                            ),
                            SizedBox(width: 6.w),
                            Text(
                              'Save & Publish',
                              style: GoogleFonts.inter(
                                color: Colors.white,
                                fontWeight: FontWeight.w900,
                              ),
                            ),
                          ],
                        ),
                      ),
                    ),
                  ],
                ),
              ],
            ),
          ),
        );
      },
    );
  }
}

/// Executive Institutional Command Badge (Replaces cartoon building with high-end glassmorphic institutional seal)
class _ExecutiveInstitutionalBadge extends StatelessWidget {
  final Institution institution;

  const _ExecutiveInstitutionalBadge({required this.institution});

  @override
  Widget build(BuildContext context) {
    return Container(
      padding: EdgeInsets.symmetric(horizontal: 8.w, vertical: 8.h),
      decoration: BoxDecoration(
        color: Colors.white.withValues(alpha: 0.14),
        borderRadius: BorderRadius.circular(16.r),
        border: Border.all(
          color: Colors.white.withValues(alpha: 0.25),
          width: 1.2,
        ),
        boxShadow: [
          BoxShadow(
            color: Colors.black.withValues(alpha: 0.12),
            blurRadius: 8,
            offset: const Offset(0, 3),
          ),
        ],
      ),
      child: FittedBox(
        fit: BoxFit.scaleDown,
        child: Column(
          mainAxisSize: MainAxisSize.min,
          crossAxisAlignment: CrossAxisAlignment.center,
          children: [
            // Seal / Shield Icon in concentric gold/ice-blue halo
            Container(
              width: 38.w,
              height: 38.w,
              decoration: BoxDecoration(
                shape: BoxShape.circle,
                color: Colors.white.withValues(alpha: 0.18),
                border: Border.all(
                  color: Colors.white.withValues(alpha: 0.35),
                  width: 1.5,
                ),
              ),
              child: Center(
                child: Icon(
                  Icons.admin_panel_settings_rounded,
                  color: Colors.white,
                  size: 22.sp,
                ),
              ),
            ),
            SizedBox(height: 5.h),
            // Campus Live Status Tag
            Container(
              padding: EdgeInsets.symmetric(horizontal: 6.w, vertical: 2.h),
              decoration: BoxDecoration(
                color: const Color(0xFF10B981).withValues(alpha: 0.28),
                borderRadius: BorderRadius.circular(6.r),
                border: Border.all(
                  color: const Color(0xFF34D399).withValues(alpha: 0.6),
                  width: 0.8,
                ),
              ),
              child: Row(
                mainAxisSize: MainAxisSize.min,
                children: [
                  Container(
                    width: 5.w,
                    height: 5.w,
                    decoration: const BoxDecoration(
                      color: Color(0xFF34D399),
                      shape: BoxShape.circle,
                    ),
                  ),
                  SizedBox(width: 4.w),
                  Text(
                    'Active',
                    style: GoogleFonts.inter(
                      color: Colors.white,
                      fontSize: 8.5.sp,
                      fontWeight: FontWeight.w700,
                    ),
                  ),
                ],
              ),
            ),
            SizedBox(height: 4.h),
            Text(
              institution.name,
              maxLines: 1,
              overflow: TextOverflow.ellipsis,
              textAlign: TextAlign.center,
              style: GoogleFonts.inter(
                color: Colors.white.withValues(alpha: 0.95),
                fontSize: 10.5.sp,
                fontWeight: FontWeight.w900,
                letterSpacing: 0.3,
              ),
            ),
          ],
        ),
      ),
    );
  }
}

/// Donut Chart Painter for Fees Collection
class _DonutChartPainter extends CustomPainter {
  final double percent;
  final Color primaryColor;
  final Color backgroundColor;

  const _DonutChartPainter({
    required this.percent,
    required this.primaryColor,
    required this.backgroundColor,
  });

  @override
  void paint(Canvas canvas, Size size) {
    final center = Offset(size.width / 2, size.height / 2);
    final radius = (size.width - 12) / 2;
    const strokeWidth = 7.0;

    // Background Circle
    final bgPaint = Paint()
      ..color = backgroundColor
      ..style = PaintingStyle.stroke
      ..strokeWidth = strokeWidth;
    canvas.drawCircle(center, radius, bgPaint);

    // Active Arc
    final activePaint = Paint()
      ..shader = const LinearGradient(
        colors: [Color(0xFF38BDF8), Color(0xFF0284C7)],
      ).createShader(Rect.fromLTWH(0, 0, size.width, size.height))
      ..style = PaintingStyle.stroke
      ..strokeWidth = strokeWidth
      ..strokeCap = StrokeCap.round;

    final sweepAngle = 2 * math.pi * percent;
    canvas.drawArc(
      Rect.fromCircle(center: center, radius: radius),
      -math.pi / 2,
      sweepAngle,
      false,
      activePaint,
    );
  }

  @override
  bool shouldRepaint(covariant _DonutChartPainter oldDelegate) =>
      oldDelegate.percent != percent ||
      oldDelegate.primaryColor != primaryColor;
}

/// Attendance Donut Chart Painter (Green Present Arc & Red Absent Segment)
class _AttendanceDonutPainter extends CustomPainter {
  final double percent;
  final Color presentColor;
  final Color absentColor;

  const _AttendanceDonutPainter({
    required this.percent,
    required this.presentColor,
    required this.absentColor,
  });

  @override
  void paint(Canvas canvas, Size size) {
    final center = Offset(size.width / 2, size.height / 2);
    final radius = (size.width - 12) / 2;
    const strokeWidth = 7.0;

    // Absent Background Ring (Red)
    final absentPaint = Paint()
      ..color = absentColor
      ..style = PaintingStyle.stroke
      ..strokeWidth = strokeWidth;
    canvas.drawCircle(center, radius, absentPaint);

    // Present Arc (Green)
    final presentPaint = Paint()
      ..color = presentColor
      ..style = PaintingStyle.stroke
      ..strokeWidth = strokeWidth
      ..strokeCap = StrokeCap.round;

    final sweepAngle = 2 * math.pi * percent;
    canvas.drawArc(
      Rect.fromCircle(center: center, radius: radius),
      -math.pi / 2,
      sweepAngle,
      false,
      presentPaint,
    );
  }

  @override
  bool shouldRepaint(covariant _AttendanceDonutPainter oldDelegate) =>
      oldDelegate.percent != percent;
}
