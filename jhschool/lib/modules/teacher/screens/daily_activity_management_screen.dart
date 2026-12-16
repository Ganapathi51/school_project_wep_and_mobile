import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:flutter_animate/flutter_animate.dart';
import 'package:flutter_screenutil/flutter_screenutil.dart';
import 'package:google_fonts/google_fonts.dart';
import 'package:intl/intl.dart';
import 'package:jhschool/models/models.dart';
import 'package:jhschool/state/app_state.dart';
import 'package:jhschool/widgets/notification_sheet.dart';

class DailyActivityManagementScreen extends StatefulWidget {
  final AppState? state;

  const DailyActivityManagementScreen({super.key, this.state});

  @override
  State<DailyActivityManagementScreen> createState() =>
      _DailyActivityManagementScreenState();
}

class _DailyActivityManagementScreenState
    extends State<DailyActivityManagementScreen> {
  DateTime _selectedDate = DateTime(2026, 10, 6);

  late List<Map<String, dynamic>> _activities;
  List<Map<String, dynamic>> _rawApiActivities = const [];
  Map<String, dynamic> _reportSummary = const {};
  Map<String, dynamic> _monthlySummary = const {};
  List<Map<String, dynamic>> _reportEntries = const [];
  bool _showMonthlyReport = false;
  bool _isLoading = false;

  @override
  void initState() {
    super.initState();
    _activities = [
      {
        'title': 'Attendance',
        'subtitle': 'Mark your daily attendance',
        'icon': Icons.groups_rounded,
        'color': const Color(0xFF16A34A),
        'bgColor': const Color(0xFFDCFCE7),
        'progress': 1.0,
        'isCompleted': true,
        'percentage': '100%',
      },
      {
        'title': 'Class Work',
        'subtitle': "Update today's class work",
        'icon': Icons.menu_book_rounded,
        'color': const Color(0xFF2563EB),
        'bgColor': const Color(0xFFDBEAFE),
        'progress': 0.70,
        'isCompleted': false,
        'percentage': '70%',
      },
      {
        'title': 'Home Work',
        'subtitle': 'Submit your home work',
        'icon': Icons.home_rounded,
        'color': const Color(0xFFEA580C),
        'bgColor': const Color(0xFFFFEDD5),
        'progress': 0.50,
        'isCompleted': false,
        'percentage': '50%',
      },
      {
        'title': 'Assignments',
        'subtitle': 'Complete and submit assignments',
        'icon': Icons.assignment_rounded,
        'color': const Color(0xFF7C3AED),
        'bgColor': const Color(0xFFF3E8FF),
        'progress': 0.30,
        'isCompleted': false,
        'percentage': '30%',
      },
      {
        'title': 'Tests',
        'subtitle': 'View and take tests',
        'icon': Icons.description_rounded,
        'color': const Color(0xFFDB2777),
        'bgColor': const Color(0xFFFCE7F3),
        'progress': 0.0,
        'isCompleted': false,
        'percentage': '0%',
      },
      {
        'title': 'Projects',
        'subtitle': 'Work on your project tasks',
        'icon': Icons.layers_rounded,
        'color': const Color(0xFF0D9488),
        'bgColor': const Color(0xFFCCFBF1),
        'progress': 0.40,
        'isCompleted': false,
        'percentage': '40%',
      },
      {
        'title': 'Sports',
        'subtitle': 'Sports activities and updates',
        'icon': Icons.emoji_events_rounded,
        'color': const Color(0xFFD97706),
        'bgColor': const Color(0xFFFEF3C7),
        'progress': 0.60,
        'isCompleted': false,
        'percentage': '60%',
      },
    ];
    if (widget.state?.hasApiSession == true) {
      _loadActivities();
    }
  }

  Future<void> _loadActivities() async {
    final state = widget.state;
    if (state == null) return;
    setState(() => _isLoading = true);
    try {
      final monthStr = DateFormat('yyyy-MM').format(_selectedDate);
      final listFuture = state.teacherService.fetchDailyActivities();
      final reportFuture = state.teacherService
          .fetchDailyActivityReport(branchId: state.activeBranchId)
          .catchError((_) => <String, dynamic>{});
      final monthlyFuture = state.teacherService
          .fetchDailyActivityMonthlyReport(
            month: monthStr,
            branchId: state.activeBranchId,
          )
          .catchError((_) => <String, dynamic>{});

      final list = await listFuture;
      final reportRes = await reportFuture;
      final monthlyRes = await monthlyFuture;
      if (!mounted) return;
      _reportSummary = (reportRes['summary'] as Map<String, dynamic>?) ?? const {};
      _monthlySummary = (monthlyRes['summary'] as Map<String, dynamic>?) ?? const {};
      _reportEntries = ((reportRes['entries'] as List?) ?? const [])
          .whereType<Map<String, dynamic>>()
          .toList();
      if (list.isEmpty) {
        setState(() => _isLoading = false);
        return;
      }
      final palette = [
        [const Color(0xFF16A34A), const Color(0xFFDCFCE7), Icons.groups_rounded],
        [const Color(0xFF2563EB), const Color(0xFFDBEAFE), Icons.menu_book_rounded],
        [const Color(0xFFEA580C), const Color(0xFFFFEDD5), Icons.home_rounded],
        [const Color(0xFF7C3AED), const Color(0xFFF3E8FF), Icons.assignment_rounded],
        [const Color(0xFFDB2777), const Color(0xFFFCE7F3), Icons.description_rounded],
      ];
      setState(() {
        _isLoading = false;
        _rawApiActivities = list;
        _activities = list.asMap().entries.map((entry) {
          final idx = entry.key;
          final a = entry.value;
          final p = palette[idx % palette.length];
          final status = (a['status'] ?? 'Pending').toString();
          final done = status.toLowerCase() == 'completed' || status.toLowerCase() == 'approved';
          return {
            'id': (a['id'] ?? '').toString(),
            'title': (a['title'] ?? a['category'] ?? 'Activity').toString(),
            'subtitle': '${a['className'] ?? ''} ${a['section'] ?? ''} • ${a['remarks'] ?? a['description'] ?? status}'.trim(),
            'icon': p[2],
            'color': p[0],
            'bgColor': p[1],
            'progress': done ? 1.0 : 0.5,
            'isCompleted': done,
            'percentage': done ? '100%' : '50%',
          };
        }).toList();
      });
    } catch (_) {
      if (mounted) setState(() => _isLoading = false);
    }
  }

  Future<void> _pickDate() async {
    final picked = await showDatePicker(
      context: context,
      initialDate: _selectedDate,
      firstDate: DateTime(2025, 1, 1),
      lastDate: DateTime(2027, 12, 31),
      builder: (context, child) {
        return Theme(
          data: Theme.of(context).copyWith(
            colorScheme: const ColorScheme.light(
              primary: Color(0xFF1D4ED8),
              onPrimary: Colors.white,
              onSurface: Color(0xFF0F172A),
            ),
          ),
          child: child!,
        );
      },
    );
    if (picked != null && mounted) {
      setState(() => _selectedDate = picked);
    }
  }

  void _showActivityDetailModal(Map<String, dynamic> item, int index) {
    showModalBottomSheet(
      context: context,
      isScrollControlled: true,
      backgroundColor: Colors.transparent,
      builder: (ctx) => Container(
        padding: EdgeInsets.fromLTRB(
          20.w,
          16.h,
          20.w,
          24.h + MediaQuery.of(ctx).viewInsets.bottom,
        ),
        decoration: BoxDecoration(
          color: Colors.white,
          borderRadius: BorderRadius.vertical(top: Radius.circular(28.r)),
        ),
        child: Column(
          mainAxisSize: MainAxisSize.min,
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Center(
              child: Container(
                width: 44.w,
                height: 4.h,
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
                  padding: EdgeInsets.all(10.w),
                  decoration: BoxDecoration(
                    color: item['bgColor'] as Color,
                    borderRadius: BorderRadius.circular(14.r),
                  ),
                  child: Icon(
                    item['icon'] as IconData,
                    color: item['color'] as Color,
                    size: 24.sp,
                  ),
                ),
                SizedBox(width: 12.w),
                Expanded(
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Text(
                        item['title'] as String,
                        style: GoogleFonts.inter(
                          fontSize: 17.sp,
                          fontWeight: FontWeight.w800,
                          color: const Color(0xFF0F172A),
                        ),
                      ),
                      Text(
                        item['subtitle'] as String,
                        style: GoogleFonts.inter(
                          fontSize: 12.sp,
                          color: const Color(0xFF64748B),
                        ),
                      ),
                    ],
                  ),
                ),
              ],
            ),
            SizedBox(height: 20.h),
            Text(
              'Activity Status',
              style: GoogleFonts.inter(
                fontSize: 13.sp,
                fontWeight: FontWeight.w700,
                color: const Color(0xFF334155),
              ),
            ),
            SizedBox(height: 8.h),
            Row(
              children: [
                Expanded(
                  child: ElevatedButton.icon(
                    style: ElevatedButton.styleFrom(
                      backgroundColor: item['isCompleted'] == true
                          ? const Color(0xFF10B981)
                          : const Color(0xFF1D4ED8),
                      foregroundColor: Colors.white,
                      padding: EdgeInsets.symmetric(vertical: 12.h),
                      shape: RoundedRectangleBorder(
                        borderRadius: BorderRadius.circular(12.r),
                      ),
                    ),
                    onPressed: () async {
                      final current = item['isCompleted'] as bool;
                      final nextDone = !current;
                      if (widget.state?.hasApiSession == true &&
                          _rawApiActivities.isNotEmpty &&
                          index < _rawApiActivities.length) {
                        final updated = List<Map<String, dynamic>>.from(_rawApiActivities);
                        updated[index] = {
                          ...updated[index],
                          'status': nextDone ? 'Completed' : 'Pending',
                        };
                        try {
                          await widget.state!.teacherService.saveDailyActivities(updated);
                          _rawApiActivities = updated;
                        } catch (_) {}
                      }
                      if (!mounted) return;
                      setState(() {
                        item['isCompleted'] = nextDone;
                        item['progress'] = nextDone ? 1.0 : 0.5;
                        item['percentage'] = nextDone ? '100%' : '50%';
                      });
                      if (ctx.mounted) Navigator.pop(ctx);
                      ScaffoldMessenger.of(context).showSnackBar(
                        SnackBar(
                          content: Text(
                            '${item['title']} status updated!',
                          ),
                          behavior: SnackBarBehavior.floating,
                        ),
                      );
                    },
                    icon: Icon(
                      item['isCompleted'] == true
                          ? Icons.check_circle_rounded
                          : Icons.task_alt_rounded,
                      size: 18.sp,
                    ),
                    label: Text(
                      item['isCompleted'] == true
                          ? 'Mark as Pending'
                          : 'Mark as Completed',
                      style: GoogleFonts.inter(
                        fontSize: 13.sp,
                        fontWeight: FontWeight.w800,
                      ),
                    ),
                  ),
                ),
              ],
            ),
            SizedBox(height: 12.h),
          ],
        ),
      ),
    );
  }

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
              // 1. Top Wave Hero with "Daily Activity" & 3D Calendar illustration
              _buildTopHero(context),
              if (_isLoading)
                const LinearProgressIndicator(
                  minHeight: 2.5,
                  color: Color(0xFF1D4ED8),
                  backgroundColor: Color(0xFFE2E8F0),
                ),

              // 2. Floating Date Selector Pill + Report Toggle
              Transform.translate(
                offset: Offset(0, -22.h),
                child: _buildDateSelectorPill(context),
              ),

              Padding(
                padding: EdgeInsets.fromLTRB(14.w, 0, 14.w, 10.h),
                child: Row(
                  children: [
                    Expanded(
                      child: ChoiceChip(
                        label: const Text('Daily Activities'),
                        selected: !_showMonthlyReport,
                        onSelected: (_) => setState(() => _showMonthlyReport = false),
                      ),
                    ),
                    SizedBox(width: 8.w),
                    Expanded(
                      child: ChoiceChip(
                        label: const Text('Daily & Monthly Report'),
                        selected: _showMonthlyReport,
                        onSelected: (_) => setState(() => _showMonthlyReport = true),
                      ),
                    ),
                  ],
                ),
              ),

              // 3. Activity Cards List (7 Cards) OR Monthly Report Summary
              if (_showMonthlyReport)
                _buildTeacherMonthlyReportCard()
              else
                Padding(
                  padding: EdgeInsets.fromLTRB(14.w, 0, 14.w, 14.h),
                  child: Column(
                    children: List.generate(_activities.length, (idx) {
                      return _buildActivityCard(_activities[idx], idx);
                    }),
                  ),
                ),

              // 4. Bottom 3D School Building Graphic Illustration
              _buildSchoolIllustration(context),

              SizedBox(height: 24.h),
            ],
          ),
        ),
      ),
    );
  }

  /// 1. Top Wave Hero Header
  Widget _buildTopHero(BuildContext context) {
    final instName = widget.state?.selectedInstitution.name ?? 'JH SCHOOL';

    return Container(
      width: double.infinity,
      padding: EdgeInsets.fromLTRB(16.w, 42.h, 16.w, 36.h),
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
          bottomLeft: Radius.circular(28),
          bottomRight: Radius.circular(28),
        ),
      ),
      child: Column(
        children: [
          // Top Navigation Bar
          Row(
            mainAxisAlignment: MainAxisAlignment.spaceBetween,
            children: [
              // Hamburger Menu Button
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
                    child: Icon(
                      Icons.menu_rounded,
                      color: Colors.white,
                      size: 26.sp,
                    ),
                  ),
                ),
              ),

              // School Logo & Name + "Teacher Portal" / "Daily Activity"
              Expanded(
                child: Row(
                  mainAxisAlignment: MainAxisAlignment.center,
                  children: [
                    ClipOval(
                      child: Image.asset(
                        'assets/images/logo.png',
                        width: 22.sp,
                        height: 22.sp,
                        fit: BoxFit.contain,
                        errorBuilder: (_, _, _) => Icon(
                          Icons.account_balance_rounded,
                          color: Colors.white,
                          size: 22.sp,
                        ),
                      ),
                    ),
                    SizedBox(width: 8.w),
                    Column(
                      mainAxisSize: MainAxisSize.min,
                      children: [
                        Text(
                          instName,
                          style: GoogleFonts.inter(
                            color: Colors.white,
                            fontSize: 18.sp,
                            fontWeight: FontWeight.w900,
                            letterSpacing: 0.5,
                          ),
                        ),
                        Text(
                          widget.state?.currentRole == UserRole.student
                              ? 'Student Portal'
                              : 'Teacher Portal',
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

              // Notification Bell
              Material(
                color: Colors.transparent,
                child: InkWell(
                  onTap: () {
                    HapticFeedback.lightImpact();
                    if (widget.state != null) {
                      showModalBottomSheet(
                        context: context,
                        isScrollControlled: true,
                        backgroundColor: Colors.transparent,
                        builder: (ctx) =>
                            NotificationSheet(state: widget.state!),
                      );
                    }
                  },
                  borderRadius: BorderRadius.circular(12.r),
                  child: Stack(
                    clipBehavior: Clip.none,
                    children: [
                      Padding(
                        padding: EdgeInsets.all(4.w),
                        child: Icon(
                          Icons.notifications_rounded,
                          color: Colors.white,
                          size: 24.sp,
                        ),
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

          SizedBox(height: 18.h),

          // Daily Activity Title Row + 3D Calendar Graphic
          Row(
            crossAxisAlignment: CrossAxisAlignment.center,
            children: [
              // Left: Calendar checklist box + "Daily Activity"
              Container(
                padding: EdgeInsets.all(10.w),
                decoration: BoxDecoration(
                  color: Colors.white.withValues(alpha: 0.18),
                  borderRadius: BorderRadius.circular(16.r),
                  border: Border.all(
                    color: Colors.white.withValues(alpha: 0.28),
                    width: 1.2,
                  ),
                ),
                child: Icon(
                  Icons.event_available_rounded,
                  color: Colors.white,
                  size: 28.sp,
                ),
              ),

              SizedBox(width: 12.w),

              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(
                      'Daily Activity',
                      style: GoogleFonts.inter(
                        fontSize: 21.sp,
                        fontWeight: FontWeight.w900,
                        color: Colors.white,
                        letterSpacing: 0.3,
                      ),
                    ),
                    SizedBox(height: 2.h),
                    Text(
                      'Track your daily school activities',
                      style: GoogleFonts.inter(
                        fontSize: 12.sp,
                        color: Colors.white.withValues(alpha: 0.9),
                        fontWeight: FontWeight.w500,
                      ),
                    ),
                  ],
                ),
              ),

              // Right: 3D Calendar Illustration with checkmarks and pencil
              _build3DCalendarGraphic(),
            ],
          ),
        ],
      ),
    );
  }

  /// 3D Calendar Graphic with checkmark stickers & pencil matching the mockup
  Widget _build3DCalendarGraphic() {
    return Container(
      width: 68.w,
      height: 68.w,
      decoration: BoxDecoration(
        color: Colors.white,
        borderRadius: BorderRadius.circular(18.r),
        boxShadow: [
          BoxShadow(
            color: Colors.black.withValues(alpha: 0.18),
            blurRadius: 14,
            offset: const Offset(0, 6),
          ),
        ],
      ),
      child: Stack(
        clipBehavior: Clip.none,
        alignment: Alignment.center,
        children: [
          // Top colorful calendar spiral binders
          Positioned(
            top: -4.h,
            child: Row(
              mainAxisSize: MainAxisSize.min,
              children: List.generate(4, (i) {
                return Container(
                  margin: EdgeInsets.symmetric(horizontal: 3.w),
                  width: 5.w,
                  height: 9.h,
                  decoration: BoxDecoration(
                    color: const Color(0xFFF59E0B),
                    borderRadius: BorderRadius.circular(3.r),
                  ),
                );
              }),
            ),
          ),

          // Calendar Grid Icons
          Column(
            mainAxisAlignment: MainAxisAlignment.center,
            children: [
              SizedBox(height: 6.h),
              Row(
                mainAxisAlignment: MainAxisAlignment.center,
                children: [
                  Container(
                    padding: const EdgeInsets.all(2),
                    decoration: BoxDecoration(
                      color: const Color(0xFFFEE2E2),
                      borderRadius: BorderRadius.circular(4.r),
                    ),
                    child: const Icon(
                      Icons.check_rounded,
                      color: Color(0xFFEF4444),
                      size: 13,
                    ),
                  ),
                  SizedBox(width: 5.w),
                  Container(
                    padding: const EdgeInsets.all(2),
                    decoration: BoxDecoration(
                      color: const Color(0xFFDCFCE7),
                      borderRadius: BorderRadius.circular(4.r),
                    ),
                    child: const Icon(
                      Icons.check_rounded,
                      color: Color(0xFF16A34A),
                      size: 13,
                    ),
                  ),
                ],
              ),
              SizedBox(height: 4.h),
              Row(
                mainAxisAlignment: MainAxisAlignment.center,
                children: [
                  Container(
                    width: 14.w,
                    height: 10.h,
                    decoration: BoxDecoration(
                      color: const Color(0xFFF1F5F9),
                      borderRadius: BorderRadius.circular(3.r),
                    ),
                  ),
                  SizedBox(width: 5.w),
                  Container(
                    width: 14.w,
                    height: 10.h,
                    decoration: BoxDecoration(
                      color: const Color(0xFFEFF6FF),
                      borderRadius: BorderRadius.circular(3.r),
                    ),
                  ),
                ],
              ),
            ],
          ),

          // Angled Pencil illustration on right side
          Positioned(
            right: -6.w,
            bottom: -2.h,
            child: Transform.rotate(
              angle: -0.45,
              child: Container(
                width: 11.w,
                height: 38.h,
                decoration: BoxDecoration(
                  gradient: const LinearGradient(
                    colors: [Color(0xFFF59E0B), Color(0xFFD97706)],
                    begin: Alignment.topCenter,
                    end: Alignment.bottomCenter,
                  ),
                  borderRadius: BorderRadius.circular(4.r),
                  boxShadow: [
                    BoxShadow(
                      color: Colors.black.withValues(alpha: 0.15),
                      blurRadius: 4,
                      offset: const Offset(1, 2),
                    ),
                  ],
                ),
                child: Column(
                  mainAxisAlignment: MainAxisAlignment.spaceBetween,
                  children: [
                    Container(
                      width: double.infinity,
                      height: 6.h,
                      decoration: const BoxDecoration(
                        color: Color(0xFFFDA4AF),
                        borderRadius: BorderRadius.vertical(top: Radius.circular(3)),
                      ),
                    ),
                    Container(
                      width: double.infinity,
                      height: 5.h,
                      color: const Color(0xFF334155),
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

  /// 2. Floating Date Selector Pill
  Widget _buildDateSelectorPill(BuildContext context) {
    final dateStr = DateFormat('MMM dd, yyyy').format(_selectedDate);
    final isToday = DateTime.now().year == _selectedDate.year &&
        DateTime.now().month == _selectedDate.month &&
        DateTime.now().day == _selectedDate.day;

    return GestureDetector(
      onTap: () {
        HapticFeedback.lightImpact();
        _pickDate();
      },
      child: Container(
        margin: EdgeInsets.symmetric(horizontal: 16.w),
        padding: EdgeInsets.symmetric(horizontal: 14.w, vertical: 10.h),
        decoration: BoxDecoration(
          color: Colors.white,
          borderRadius: BorderRadius.circular(20.r),
          border: Border.all(color: const Color(0xFFCBD5E1), width: 1.0),
          boxShadow: [
            BoxShadow(
              color: const Color(0xFF0F172A).withValues(alpha: 0.08),
              blurRadius: 12,
              offset: const Offset(0, 4),
            ),
          ],
        ),
        child: Row(
          mainAxisSize: MainAxisSize.min,
          children: [
            const Icon(
              Icons.calendar_today_rounded,
              color: Color(0xFF1D4ED8),
              size: 17,
            ),
            SizedBox(width: 8.w),
            Text(
              isToday ? 'Today, $dateStr' : dateStr,
              style: GoogleFonts.inter(
                fontSize: 13.5.sp,
                fontWeight: FontWeight.w800,
                color: const Color(0xFF0F172A),
              ),
            ),
            SizedBox(width: 6.w),
            const Icon(
              Icons.keyboard_arrow_down_rounded,
              color: Color(0xFF64748B),
              size: 19,
            ),
          ],
        ),
      ),
    );
  }

  Widget _buildTeacherMonthlyReportCard() {
    final monthStr = DateFormat('MMMM yyyy').format(_selectedDate);
    final mTotal = _monthlySummary['totalActivities'] ?? _activities.length;
    final mComp = _monthlySummary['completedCount'] ?? _activities.where((a) => a['isCompleted'] == true).length;
    final dTotal = _reportSummary['total'] ?? _activities.length;

    return Padding(
      padding: EdgeInsets.fromLTRB(14.w, 0, 14.w, 14.h),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Container(
            padding: EdgeInsets.all(14.w),
            decoration: BoxDecoration(
              color: Colors.white,
              borderRadius: BorderRadius.circular(18.r),
              border: Border.all(color: const Color(0xFFE2E8F0)),
            ),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(
                  'Monthly Report ($monthStr)',
                  style: GoogleFonts.inter(fontSize: 14.sp, fontWeight: FontWeight.w800, color: const Color(0xFF0F172A)),
                ),
                SizedBox(height: 10.h),
                Row(
                  children: [
                    Expanded(child: _teacherStatBox('Daily Info', '$dTotal', const Color(0xFF1D4ED8))),
                    SizedBox(width: 8.w),
                    Expanded(child: _teacherStatBox('Month Total', '$mTotal', const Color(0xFF059669))),
                    SizedBox(width: 8.w),
                    Expanded(child: _teacherStatBox('Completed', '$mComp', const Color(0xFFD97706))),
                  ],
                ),
              ],
            ),
          ),
          if (_reportEntries.isNotEmpty) ...[
            SizedBox(height: 12.h),
            ..._reportEntries.take(8).map((entry) => Container(
                  margin: EdgeInsets.only(bottom: 8.h),
                  padding: EdgeInsets.all(12.w),
                  decoration: BoxDecoration(
                    color: Colors.white,
                    borderRadius: BorderRadius.circular(14.r),
                    border: Border.all(color: const Color(0xFFE2E8F0)),
                  ),
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Text(
                        '${entry['sourceLabel'] ?? 'Activity'} • ${entry['roleLabel'] ?? 'Students & Staff'}',
                        style: GoogleFonts.inter(fontSize: 10.5.sp, fontWeight: FontWeight.w800, color: const Color(0xFF1D4ED8)),
                      ),
                      SizedBox(height: 3.h),
                      Text(
                        (entry['title'] ?? 'Daily Activity').toString(),
                        style: GoogleFonts.inter(fontSize: 13.sp, fontWeight: FontWeight.w700, color: const Color(0xFF0F172A)),
                      ),
                      if ((entry['subtitle'] ?? '').toString().isNotEmpty)
                        Text(
                          entry['subtitle'].toString(),
                          style: GoogleFonts.inter(fontSize: 11.sp, color: const Color(0xFF64748B)),
                        ),
                    ],
                  ),
                )),
          ],
        ],
      ),
    );
  }

  Widget _teacherStatBox(String label, String val, Color color) {
    return Container(
      padding: EdgeInsets.all(10.w),
      decoration: BoxDecoration(
        color: color.withValues(alpha: 0.08),
        borderRadius: BorderRadius.circular(12.r),
      ),
      child: Column(
        children: [
          Text(val, style: GoogleFonts.inter(fontSize: 16.sp, fontWeight: FontWeight.w900, color: color)),
          Text(label, style: GoogleFonts.inter(fontSize: 10.sp, fontWeight: FontWeight.w600, color: const Color(0xFF475569))),
        ],
      ),
    );
  }

  /// 3. Individual Activity Item Card matching the mockup
  Widget _buildActivityCard(Map<String, dynamic> item, int index) {
    final color = item['color'] as Color;
    final bgColor = item['bgColor'] as Color;
    final progress = item['progress'] as double;
    final isCompleted = item['isCompleted'] as bool;
    final percentage = item['percentage'] as String;

    return Container(
      margin: EdgeInsets.only(bottom: 12.h),
      padding: EdgeInsets.fromLTRB(14.w, 14.h, 14.w, 12.h),
      decoration: BoxDecoration(
        color: Colors.white,
        borderRadius: BorderRadius.circular(20.r),
        border: Border.all(
          color: isCompleted
              ? const Color(0xFF10B981).withValues(alpha: 0.3)
              : const Color(0xFFE2E8F0),
          width: 1.2,
        ),
        boxShadow: [
          BoxShadow(
            color: const Color(0xFF0F172A).withValues(alpha: 0.03),
            blurRadius: 10,
            offset: const Offset(0, 3),
          ),
        ],
      ),
      child: InkWell(
        onTap: () {
          HapticFeedback.lightImpact();
          _showActivityDetailModal(item, index);
        },
        borderRadius: BorderRadius.circular(20.r),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Row(
              children: [
                // Module icon with colorful background
                Container(
                  width: 44.w,
                  height: 44.w,
                  decoration: BoxDecoration(
                    color: bgColor,
                    borderRadius: BorderRadius.circular(14.r),
                  ),
                  child: Center(
                    child: Icon(
                      item['icon'] as IconData,
                      color: color,
                      size: 24.sp,
                    ),
                  ),
                ),

                SizedBox(width: 12.w),

                // Title & Subtitle
                Expanded(
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Text(
                        item['title'] as String,
                        style: GoogleFonts.inter(
                          fontSize: 15.sp,
                          fontWeight: FontWeight.w800,
                          color: const Color(0xFF0F172A),
                        ),
                      ),
                      SizedBox(height: 2.h),
                      Text(
                        item['subtitle'] as String,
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

                SizedBox(width: 8.w),

                // Trailing Status Indicator (Completed Badge or Radio outline)
                if (isCompleted)
                  Container(
                    width: 24.w,
                    height: 24.w,
                    decoration: const BoxDecoration(
                      color: Color(0xFF16A34A),
                      shape: BoxShape.circle,
                    ),
                    child: const Center(
                      child: Icon(
                        Icons.check_rounded,
                        color: Colors.white,
                        size: 16,
                      ),
                    ),
                  )
                else
                  Container(
                    width: 24.w,
                    height: 24.w,
                    decoration: BoxDecoration(
                      shape: BoxShape.circle,
                      border: Border.all(
                        color: const Color(0xFFCBD5E1),
                        width: 2.0,
                      ),
                    ),
                  ),
              ],
            ),

            SizedBox(height: 10.h),

            // Progress Bar Row with Percentage / Completed text
            Row(
              children: [
                Expanded(
                  child: ClipRRect(
                    borderRadius: BorderRadius.circular(6.r),
                    child: LinearProgressIndicator(
                      value: progress,
                      backgroundColor: const Color(0xFFE2E8F0),
                      valueColor: AlwaysStoppedAnimation<Color>(color),
                      minHeight: 6.5.h,
                    ),
                  ),
                ),
                SizedBox(width: 10.w),
                Text(
                  isCompleted ? 'Completed' : percentage,
                  style: GoogleFonts.inter(
                    fontSize: 11.sp,
                    fontWeight: FontWeight.w800,
                    color: isCompleted
                        ? const Color(0xFF16A34A)
                        : (progress == 0.0
                            ? const Color(0xFFDC2626)
                            : color),
                  ),
                ),
              ],
            ),
          ],
        ),
      ),
    )
        .animate(delay: (index * 30).ms)
        .fadeIn(duration: 260.ms)
        .slideY(begin: 0.08, end: 0, curve: Curves.easeOutCubic);
  }

  /// 4. 3D JH School Building Graphic Illustration matching mockup
  Widget _buildSchoolIllustration(BuildContext context) {
    return Container(
      width: double.infinity,
      margin: EdgeInsets.symmetric(horizontal: 14.w),
      padding: EdgeInsets.symmetric(vertical: 14.h, horizontal: 16.w),
      decoration: BoxDecoration(
        color: Colors.white,
        borderRadius: BorderRadius.circular(22.r),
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
          // Illustration header with lawn and trees
          Row(
            mainAxisAlignment: MainAxisAlignment.spaceAround,
            children: [
              Icon(Icons.park_rounded, color: const Color(0xFF16A34A), size: 38.sp),
              Column(
                children: [
                  Container(
                    padding: const EdgeInsets.all(6),
                    decoration: const BoxDecoration(
                      color: Color(0xFFEF4444),
                      shape: BoxShape.circle,
                    ),
                    child: const Icon(Icons.flag_rounded, color: Colors.white, size: 14),
                  ),
                  SizedBox(height: 4.h),
                  Container(
                    padding: EdgeInsets.symmetric(horizontal: 10.w, vertical: 3.h),
                    decoration: BoxDecoration(
                      color: const Color(0xFFFEF3C7),
                      borderRadius: BorderRadius.circular(8.r),
                      border: Border.all(color: const Color(0xFFFDE68A)),
                    ),
                    child: Text(
                      'JH SCHOOL',
                      style: GoogleFonts.inter(
                        fontSize: 11.sp,
                        fontWeight: FontWeight.w900,
                        color: const Color(0xFF0F172A),
                        letterSpacing: 0.5,
                      ),
                    ),
                  ),
                ],
              ),
              Icon(Icons.park_rounded, color: const Color(0xFF15803D), size: 38.sp),
            ],
          ),
          SizedBox(height: 8.h),
          Text(
            'Keep up the great work today!',
            style: GoogleFonts.inter(
              fontSize: 12.sp,
              fontWeight: FontWeight.w600,
              color: const Color(0xFF64748B),
            ),
          ),
        ],
      ),
    );
  }
}
