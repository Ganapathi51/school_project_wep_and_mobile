import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:flutter_screenutil/flutter_screenutil.dart';
import 'package:google_fonts/google_fonts.dart';
import 'package:jhschool/data/mock_data.dart';
import 'package:jhschool/models/models.dart';
import 'package:jhschool/modules/admin/services/admin_service.dart';
import 'package:jhschool/state/app_state.dart';
import 'package:jhschool/widgets/bouncy_touch_card.dart';
import 'package:jhschool/widgets/notification_sheet.dart';

class AdminReportsScreen extends StatefulWidget {
  final AppState state;

  const AdminReportsScreen({super.key, required this.state});

  @override
  State<AdminReportsScreen> createState() => _AdminReportsScreenState();
}

class _AdminReportsScreenState extends State<AdminReportsScreen>
    with SingleTickerProviderStateMixin {
  late final AnimationController _animController;
  late final Animation<double> _bannerAnim;
  late final Animation<double> _tabsAnim;
  late final Animation<double> _listAnim;

  String _activeCategory = 'Academic'; // 'Academic', 'Students', 'Teachers', 'Finance'
  late List<AdminReportItem> _reports;
  AdminSummaryData? _liveSummary;
  String? _loadedBranchId;

  @override
  void initState() {
    super.initState();
    _reports = List.from(mockAdminReportsList);
    widget.state.addListener(_onStateChange);
    if (widget.state.hasApiSession) {
      _loadReportsSummary();
    }

    _animController = AnimationController(
      vsync: this,
      duration: const Duration(milliseconds: 400),
    );

    _bannerAnim = CurvedAnimation(parent: _animController, curve: const Interval(0.0, 0.45, curve: Curves.easeOutCubic));
    _tabsAnim = CurvedAnimation(parent: _animController, curve: const Interval(0.12, 0.65, curve: Curves.easeOutCubic));
    _listAnim = CurvedAnimation(parent: _animController, curve: const Interval(0.28, 1.0, curve: Curves.easeOutCubic));

    _animController.forward();
  }

  @override
  void dispose() {
    widget.state.removeListener(_onStateChange);
    _animController.dispose();
    super.dispose();
  }

  void _onStateChange() {
    if (!mounted) return;
    if (widget.state.hasApiSession && _loadedBranchId != widget.state.activeBranchId) {
      _loadReportsSummary();
    }
  }

  Future<void> _loadReportsSummary() async {
    final branchId = widget.state.activeBranchId;
    _loadedBranchId = branchId;
    try {
      final sum = await widget.state.adminService.fetchReportSummary(
        branchId: branchId,
      );
      if (!mounted) return;
      setState(() {
        _liveSummary = sum;
      });
    } catch (_) {}
  }

  List<AdminReportItem> get _filteredReports {
    return _reports.where((r) => r.category == _activeCategory).toList();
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

  void _showReportPreview(AdminReportItem report) {
    HapticFeedback.lightImpact();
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
          padding: EdgeInsets.fromLTRB(20.w, 14.h, 20.w, 28.h),
          child: Column(
            mainAxisSize: MainAxisSize.min,
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Center(
                child: Container(width: 44.w, height: 4.5.h, decoration: BoxDecoration(color: const Color(0xFFCBD5E1), borderRadius: BorderRadius.circular(10.r))),
              ),
              SizedBox(height: 16.h),
              Row(
                children: [
                  Container(
                    padding: EdgeInsets.all(10.w),
                    decoration: BoxDecoration(
                      color: Color(report.bgColor),
                      borderRadius: BorderRadius.circular(14.r),
                    ),
                    child: Icon(report.icon, color: Color(report.iconColor), size: 24.sp),
                  ),
                  SizedBox(width: 12.w),
                  Expanded(
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Text(report.title, style: GoogleFonts.inter(fontSize: 18.sp, fontWeight: FontWeight.w900, color: const Color(0xFF0F172A))),
                        Text(report.description, style: GoogleFonts.inter(fontSize: 12.sp, color: const Color(0xFF64748B), fontWeight: FontWeight.w500)),
                      ],
                    ),
                  ),
                ],
              ),
              SizedBox(height: 18.h),
              _statRow('Generated For', widget.state.selectedInstitution.name),
              _statRow('Academic Year', '2026 – 2027'),
              _statRow('Report Format', 'Official PDF Document'),
              if (_liveSummary != null) ...[
                _statRow('Total Students', '${_liveSummary!.totalStudents} (${_liveSummary!.activeStudents} active)'),
                _statRow('Fee Collected', '₹ ${formatIndianNumber(_liveSummary!.feeCollected)} / ₹ ${formatIndianNumber(_liveSummary!.feeTarget)}'),
                _statRow("Today's Fee Collection", '₹ ${formatIndianNumber(_liveSummary!.todayCollected)} (${_liveSummary!.todayCount} receipts)'),
                _statRow('Attendance Rate', '${_liveSummary!.attendanceRate.toStringAsFixed(1)}%'),
              ] else ...[
                _statRow('Last Generated', 'Today, 11:30 AM'),
                _statRow('Verification Status', 'Verified by Super Admin'),
              ],
              SizedBox(height: 20.h),
              Row(
                children: [
                  Expanded(
                    child: OutlinedButton.icon(
                      onPressed: () {
                        Navigator.pop(ctx);
                        ScaffoldMessenger.of(context).showSnackBar(
                          SnackBar(content: Text('Sharing ${report.title}...'), behavior: SnackBarBehavior.floating),
                        );
                      },
                      icon: const Icon(Icons.share_rounded, size: 18),
                      label: Text('Share', style: GoogleFonts.inter(fontWeight: FontWeight.w700)),
                      style: OutlinedButton.styleFrom(
                        padding: EdgeInsets.symmetric(vertical: 12.h),
                        side: const BorderSide(color: Color(0xFFCBD5E1)),
                        shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(14.r)),
                      ),
                    ),
                  ),
                  SizedBox(width: 12.w),
                  Expanded(
                    child: ElevatedButton.icon(
                      onPressed: () {
                        Navigator.pop(ctx);
                        ScaffoldMessenger.of(context).showSnackBar(
                          SnackBar(
                            content: Text('${report.title} PDF downloaded successfully!'),
                            backgroundColor: const Color(0xFF16A34A),
                            behavior: SnackBarBehavior.floating,
                          ),
                        );
                      },
                      icon: const Icon(Icons.download_rounded, color: Colors.white, size: 18),
                      label: Text('Download PDF', style: GoogleFonts.inter(fontWeight: FontWeight.w800, color: Colors.white)),
                      style: ElevatedButton.styleFrom(
                        backgroundColor: const Color(0xFF1D4ED8),
                        padding: EdgeInsets.symmetric(vertical: 12.h),
                        shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(14.r)),
                      ),
                    ),
                  ),
                ],
              ),
            ],
          ),
        );
      },
    );
  }

  Widget _statRow(String label, String value) {
    return Padding(
      padding: EdgeInsets.symmetric(vertical: 5.h),
      child: Row(
        mainAxisAlignment: MainAxisAlignment.spaceBetween,
        children: [
          Text(label, style: GoogleFonts.inter(fontSize: 12.5.sp, color: const Color(0xFF64748B), fontWeight: FontWeight.w600)),
          Text(value, style: GoogleFonts.inter(fontSize: 13.sp, fontWeight: FontWeight.w800, color: const Color(0xFF0F172A))),
        ],
      ),
    );
  }

  void _showCustomReportDialog() {
    showDialog(
      context: context,
      builder: (ctx) => AlertDialog(
        shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(20.r)),
        title: Text('Generate Custom Report', style: GoogleFonts.inter(fontWeight: FontWeight.w900, fontSize: 18.sp)),
        content: Column(
          mainAxisSize: MainAxisSize.min,
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Text('Select Date Range and Module to export custom analytics.', style: GoogleFonts.inter(fontSize: 12.5.sp, color: const Color(0xFF64748B))),
            SizedBox(height: 14.h),
            Container(
              padding: EdgeInsets.all(12.w),
              decoration: BoxDecoration(color: const Color(0xFFF8FAFC), borderRadius: BorderRadius.circular(12.r), border: Border.all(color: const Color(0xFFE2E8F0))),
              child: Row(
                children: [
                  const Icon(Icons.calendar_today_rounded, size: 18, color: Color(0xFF1D4ED8)),
                  SizedBox(width: 8.w),
                  Text('Current Session (2026 - 2027)', style: GoogleFonts.inter(fontWeight: FontWeight.w700, fontSize: 12.5.sp)),
                ],
              ),
            ),
          ],
        ),
        actions: [
          TextButton(
            onPressed: () => Navigator.pop(ctx),
            child: Text('Cancel', style: GoogleFonts.inter(color: const Color(0xFF64748B), fontWeight: FontWeight.w700)),
          ),
          ElevatedButton(
            onPressed: () {
              Navigator.pop(ctx);
              ScaffoldMessenger.of(context).showSnackBar(
                const SnackBar(content: Text('Custom report generated and downloaded!'), backgroundColor: Color(0xFF16A34A), behavior: SnackBarBehavior.floating),
              );
            },
            style: ElevatedButton.styleFrom(backgroundColor: const Color(0xFF1D4ED8)),
            child: Text('Generate', style: GoogleFonts.inter(fontWeight: FontWeight.w800, color: Colors.white)),
          ),
        ],
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    final inst = widget.state.selectedInstitution;
    final filtered = _filteredReports;

    return Scaffold(
      backgroundColor: const Color(0xFFF4F7FD),
      body: Column(
        children: [
          // 1. Top Royal Navy App Bar matching Screen 8
          _animatedEntrance(
            animation: _bannerAnim,
            slideDistance: -10.0,
            child: _buildTopAppBar(context, inst),
          ),

          // 2. Scrollable Body
          Expanded(
            child: SingleChildScrollView(
              physics: const BouncingScrollPhysics(),
              padding: EdgeInsets.fromLTRB(16.w, 14.h, 16.w, 16.h),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  // Hero Banner
                  _animatedEntrance(
                    animation: _bannerAnim,
                    child: _buildReportsHeroBanner(context),
                  ),

                  SizedBox(height: 16.h),

                  // Filter Tabs
                  _animatedEntrance(
                    animation: _tabsAnim,
                    child: _buildReportsTabs(),
                  ),

                  SizedBox(height: 16.h),

                  // Reports List
                  _animatedEntrance(
                    animation: _listAnim,
                    child: ListView.separated(
                      shrinkWrap: true,
                      physics: const NeverScrollableScrollPhysics(),
                      itemCount: filtered.length,
                      separatorBuilder: (ctx, idx) => SizedBox(height: 10.h),
                      itemBuilder: (ctx, idx) {
                        final report = filtered[idx];
                        return _buildReportCard(report);
                      },
                    ),
                  ),

                  SizedBox(height: 16.h),
                ],
              ),
            ),
          ),

          // 3. Bottom Action Buttons: Download Report & Custom Report
          _buildBottomActionButtons(),
        ],
      ),
    );
  }

  Widget _buildTopAppBar(BuildContext context, Institution inst) {
    return Container(
      width: double.infinity,
      decoration: const BoxDecoration(
        gradient: LinearGradient(
          colors: [Color(0xFF0A4495), Color(0xFF0E5EBA), Color(0xFF1368CD), Color(0xFF1D4ED8)],
          begin: Alignment.topLeft,
          end: Alignment.bottomRight,
        ),
        boxShadow: [
          BoxShadow(color: Color(0x330B53A8), blurRadius: 14, offset: Offset(0, 4)),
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
          Material(
            color: Colors.transparent,
            child: InkWell(
              onTap: () {
                HapticFeedback.lightImpact();
                Scaffold.of(context).openDrawer();
              },
              borderRadius: BorderRadius.circular(12.r),
              child: Padding(
                padding: EdgeInsets.all(6.w),
                child: Icon(Icons.menu_rounded, color: Colors.white, size: 26.sp),
              ),
            ),
          ),
          Expanded(
            child: Row(
              mainAxisAlignment: MainAxisAlignment.center,
              children: [
                Icon(Icons.account_balance_rounded, color: Colors.white, size: 20.sp),
                SizedBox(width: 8.w),
                Flexible(
                  child: Column(
                    mainAxisSize: MainAxisSize.min,
                    children: [
                      Text(
                        inst.name,
                        maxLines: 1,
                        overflow: TextOverflow.ellipsis,
                        style: GoogleFonts.inter(color: Colors.white, fontSize: 17.5.sp, fontWeight: FontWeight.w900, letterSpacing: 0.6),
                      ),
                      Text(
                        'Admin Panel',
                        style: GoogleFonts.inter(color: Colors.white.withValues(alpha: 0.88), fontSize: 11.5.sp, fontWeight: FontWeight.w500),
                      ),
                    ],
                  ),
                ),
              ],
            ),
          ),
          Material(
            color: Colors.transparent,
            child: InkWell(
              onTap: () {
                HapticFeedback.lightImpact();
                showModalBottomSheet(context: context, isScrollControlled: true, backgroundColor: Colors.transparent, builder: (ctx) => NotificationSheet(state: widget.state));
              },
              borderRadius: BorderRadius.circular(12.r),
              child: Padding(
                padding: EdgeInsets.all(6.w),
                child: Stack(
                  clipBehavior: Clip.none,
                  children: [
                    Icon(Icons.notifications_none_rounded, color: Colors.white, size: 24.sp),
                    Positioned(
                      right: 1,
                      top: 1,
                      child: Container(
                        width: 8.w,
                        height: 8.w,
                        decoration: BoxDecoration(color: const Color(0xFFEF4444), shape: BoxShape.circle, border: Border.all(color: Colors.white, width: 1.5)),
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

  Widget _buildReportsHeroBanner(BuildContext context) {
    return Container(
      width: double.infinity,
      constraints: BoxConstraints(minHeight: 110.h),
      padding: EdgeInsets.fromLTRB(16.w, 14.h, 14.w, 14.h),
      decoration: BoxDecoration(
        gradient: const LinearGradient(
          colors: [Color(0xFF0C56B8), Color(0xFF1368CD), Color(0xFF1D4ED8)],
          begin: Alignment.topLeft,
          end: Alignment.bottomRight,
        ),
        borderRadius: BorderRadius.circular(22.r),
        boxShadow: [
          BoxShadow(color: const Color(0xFF1D4ED8).withValues(alpha: 0.28), blurRadius: 14, offset: const Offset(0, 6)),
        ],
      ),
      child: Row(
        children: [
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              mainAxisSize: MainAxisSize.min,
              children: [
                Text(
                  'Reports',
                  style: GoogleFonts.inter(color: Colors.white, fontSize: 22.sp, fontWeight: FontWeight.w900, letterSpacing: 0.3),
                ),
                SizedBox(height: 3.h),
                Text(
                  'View and download all institution reports',
                  style: GoogleFonts.inter(color: const Color(0xFFE0F2FE), fontSize: 12.sp, fontWeight: FontWeight.w500),
                ),
                if (_liveSummary != null) ...[
                  SizedBox(height: 8.h),
                  Container(
                    padding: EdgeInsets.symmetric(horizontal: 10.w, vertical: 5.h),
                    decoration: BoxDecoration(
                      color: Colors.white.withValues(alpha: 0.16),
                      borderRadius: BorderRadius.circular(10.r),
                    ),
                    child: Text(
                      "Today's Collection: ₹ ${formatIndianNumber(_liveSummary!.todayCollected)} (${_liveSummary!.todayCount} receipts)",
                      style: GoogleFonts.inter(
                        color: Colors.white,
                        fontSize: 11.sp,
                        fontWeight: FontWeight.w700,
                      ),
                    ),
                  ),
                ],
              ],
            ),
          ),
          SizedBox(width: 8.w),
          Container(
            padding: EdgeInsets.all(12.w),
            decoration: BoxDecoration(color: Colors.white.withValues(alpha: 0.15), shape: BoxShape.circle),
            child: Icon(Icons.assessment_rounded, color: Colors.white, size: 34.sp),
          ),
        ],
      ),
    );
  }

  Widget _buildReportsTabs() {
    final categories = ['Academic', 'Students', 'Teachers', 'Finance'];

    return Container(
      decoration: BoxDecoration(
        color: const Color(0xFFE2E8F0).withValues(alpha: 0.65),
        borderRadius: BorderRadius.circular(16.r),
      ),
      padding: EdgeInsets.all(4.w),
      child: Row(
        children: categories.map((cat) {
          final isSelected = _activeCategory == cat;
          return Expanded(
            child: BouncyTouchCard(
              onTap: () {
                HapticFeedback.lightImpact();
                setState(() => _activeCategory = cat);
              },
              child: AnimatedContainer(
                duration: const Duration(milliseconds: 200),
                padding: EdgeInsets.symmetric(vertical: 8.h),
                decoration: BoxDecoration(
                  color: isSelected ? const Color(0xFF1D4ED8) : Colors.transparent,
                  borderRadius: BorderRadius.circular(12.r),
                  boxShadow: isSelected
                      ? [BoxShadow(color: const Color(0xFF1D4ED8).withValues(alpha: 0.28), blurRadius: 6, offset: const Offset(0, 2))]
                      : null,
                ),
                child: Center(
                  child: Text(
                    cat,
                    style: GoogleFonts.inter(
                      fontSize: 12.sp,
                      fontWeight: isSelected ? FontWeight.w800 : FontWeight.w600,
                      color: isSelected ? Colors.white : const Color(0xFF475569),
                    ),
                  ),
                ),
              ),
            ),
          );
        }).toList(),
      ),
    );
  }

  Widget _buildReportCard(AdminReportItem report) {
    return BouncyTouchCard(
      onTap: () => _showReportPreview(report),
      child: Container(
        padding: EdgeInsets.symmetric(horizontal: 14.w, vertical: 12.h),
        decoration: BoxDecoration(
          color: Colors.white,
          borderRadius: BorderRadius.circular(18.r),
          border: Border.all(color: const Color(0xFFE2E8F0)),
          boxShadow: [
            BoxShadow(color: const Color(0xFF0F172A).withValues(alpha: 0.03), blurRadius: 8, offset: const Offset(0, 2)),
          ],
        ),
        child: Row(
          children: [
            Container(
              padding: EdgeInsets.all(10.w),
              decoration: BoxDecoration(
                color: Color(report.bgColor),
                borderRadius: BorderRadius.circular(14.r),
              ),
              child: Icon(report.icon, color: Color(report.iconColor), size: 22.sp),
            ),
            SizedBox(width: 12.w),
            Expanded(
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text(
                    report.title,
                    style: GoogleFonts.inter(fontSize: 14.sp, fontWeight: FontWeight.w800, color: const Color(0xFF0F172A)),
                  ),
                  SizedBox(height: 2.h),
                  Text(
                    report.description,
                    style: GoogleFonts.inter(fontSize: 11.5.sp, color: const Color(0xFF64748B), fontWeight: FontWeight.w500),
                  ),
                ],
              ),
            ),
            Icon(Icons.arrow_forward_ios_rounded, size: 14.sp, color: const Color(0xFF94A3B8)),
          ],
        ),
      ),
    );
  }

  Widget _buildBottomActionButtons() {
    return Container(
      width: double.infinity,
      decoration: BoxDecoration(
        color: Colors.white,
        border: const Border(top: BorderSide(color: Color(0xFFE2E8F0), width: 1)),
        boxShadow: [
          BoxShadow(color: const Color(0xFF0F172A).withValues(alpha: 0.05), blurRadius: 10, offset: const Offset(0, -3)),
        ],
      ),
      padding: EdgeInsets.symmetric(horizontal: 16.w, vertical: 10.h),
      child: SafeArea(
        top: false,
        child: Row(
          children: [
            Expanded(
              child: OutlinedButton.icon(
                onPressed: () {
                  ScaffoldMessenger.of(context).showSnackBar(
                    const SnackBar(content: Text('Downloading consolidated institution report...'), behavior: SnackBarBehavior.floating),
                  );
                },
                icon: const Icon(Icons.download_rounded, color: Color(0xFF1D4ED8), size: 18),
                label: Text('Download Report', style: GoogleFonts.inter(fontSize: 13.sp, fontWeight: FontWeight.w800, color: const Color(0xFF1D4ED8))),
                style: OutlinedButton.styleFrom(
                  padding: EdgeInsets.symmetric(vertical: 12.h),
                  side: const BorderSide(color: Color(0xFF1D4ED8), width: 1.5),
                  shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(16.r)),
                ),
              ),
            ),
            SizedBox(width: 12.w),
            Expanded(
              child: ElevatedButton.icon(
                onPressed: _showCustomReportDialog,
                icon: const Icon(Icons.tune_rounded, color: Colors.white, size: 18),
                label: Text('Custom Report', style: GoogleFonts.inter(fontSize: 13.sp, fontWeight: FontWeight.w800, color: Colors.white)),
                style: ElevatedButton.styleFrom(
                  backgroundColor: const Color(0xFF1D4ED8),
                  padding: EdgeInsets.symmetric(vertical: 12.h),
                  shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(16.r)),
                  elevation: 0,
                ),
              ),
            ),
          ],
        ),
      ),
    );
  }
}


