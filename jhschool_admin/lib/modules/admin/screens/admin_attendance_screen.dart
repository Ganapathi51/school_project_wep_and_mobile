import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:flutter_screenutil/flutter_screenutil.dart';
import 'package:google_fonts/google_fonts.dart';
import 'package:jhschool_admin/models/models.dart';
import 'package:jhschool_admin/state/app_state.dart';
import 'package:jhschool_admin/widgets/bouncy_touch_card.dart';
import 'package:jhschool_admin/widgets/notification_sheet.dart';
import 'admin_qr_attendance_screen.dart';

class AdminAttendanceScreen extends StatefulWidget {
  final AppState state;

  const AdminAttendanceScreen({super.key, required this.state});

  @override
  State<AdminAttendanceScreen> createState() => _AdminAttendanceScreenState();
}

class _AdminAttendanceScreenState extends State<AdminAttendanceScreen>
    with SingleTickerProviderStateMixin {
  late final AnimationController _animController;
  late final Animation<double> _fadeAnim;

  String _selectedFilter = 'All Classes';
  String _totalStudentsText = '1,248';
  String _presentStudentsText = '1,148';
  String _absentStudentsText = '100';
  String _presentLabel = 'Present (92%)';
  String _absentLabel = 'Absent (8%)';
  String _staffPresentText = '46/48';
  String _subtitleSummary = '1,148 of 1,248 students present today (92%)';

  List<Map<String, dynamic>> _classList = [
    {
      'class': 'Class 10 – A',
      'total': 44,
      'present': 42,
      'absent': 2,
      'teacher': 'Mr. Kumar',
      'status': 'Marked',
      'rate': 95,
      'absentees': ['Zaid Khan', 'Mohamed Bilal'],
    },
    {
      'class': 'Class 10 – B',
      'total': 44,
      'present': 40,
      'absent': 4,
      'teacher': 'Mrs. Priya',
      'status': 'Marked',
      'rate': 91,
      'absentees': ['Ayesha Banu', 'Farhan Ali', 'Salman S', 'Hafsa M'],
    },
    {
      'class': 'Class 9 – A',
      'total': 45,
      'present': 41,
      'absent': 4,
      'teacher': 'Mr. Ramesh',
      'status': 'Marked',
      'rate': 91,
      'absentees': ['Mohamed Riyan', 'Sana Parveen', 'Arif K', 'Danish M'],
    },
    {
      'class': 'Class 8 – A',
      'total': 45,
      'present': 43,
      'absent': 2,
      'teacher': 'Mrs. Lakshmi',
      'status': 'Marked',
      'rate': 96,
      'absentees': ['Hamza N', 'Faiza S'],
    },
    {
      'class': 'Class 7 – B',
      'total': 42,
      'present': 38,
      'absent': 4,
      'teacher': 'Abdul Kareem',
      'status': 'Marked',
      'rate': 90,
      'absentees': ['Tariq A', 'Rashid K', 'Yusuf M', 'Maryam Z'],
    },
    {
      'class': 'Class 6 – A',
      'total': 45,
      'present': 44,
      'absent': 1,
      'teacher': 'Aisha Parveen',
      'status': 'Marked',
      'rate': 98,
      'absentees': ['Arshad Ali'],
    },
  ];

  @override
  void initState() {
    super.initState();
    if (widget.state.hasApiSession) {
      _totalStudentsText = '0';
      _presentStudentsText = '0';
      _absentStudentsText = '0';
      _presentLabel = 'Present (0%)';
      _absentLabel = 'Absent (0%)';
      _staffPresentText = '0/0';
      _subtitleSummary = '0 of 0 students present today (0%)';
      _classList = [];
    }
    _animController = AnimationController(
      vsync: this,
      duration: const Duration(milliseconds: 380),
    );

    _fadeAnim = CurvedAnimation(
      parent: _animController,
      curve: Curves.easeOutCubic,
    );

    _animController.forward();
    _loadLiveAttendance();
  }

  Future<void> _loadLiveAttendance() async {
    if (!widget.state.hasApiSession) return;
    try {
      final summary = await widget.state.adminService.fetchReportSummary(
        branchId: widget.state.activeBranchId,
      );
      final boot = await widget.state.adminService.fetchAttendanceBootstrap();
      if (!mounted) return;
      final students = ((boot['students'] as List?) ?? const [])
          .whereType<Map<String, dynamic>>()
          .toList();
      final grouped = <String, List<Map<String, dynamic>>>{};
      for (final s in students) {
        final cls = (s['class'] ?? s['className'] ?? 'Class').toString();
        final sec = (s['section'] ?? 'A').toString();
        grouped.putIfAbsent('$cls – $sec', () => []).add(s);
      }

      setState(() {
        final total = summary.totalStudents > 0 ? summary.totalStudents : students.length;
        final hasLogs = summary.attendanceTotalRecords > 0;
        final rate = hasLogs ? summary.attendanceRate.round() : 0;
        final present = summary.attendancePresent;
        final absent = summary.attendanceAbsent;
        _totalStudentsText = '$total';
        _presentStudentsText = '$present';
        _absentStudentsText = '$absent';
        _presentLabel = 'Present ($rate%)';
        _absentLabel = 'Absent (${hasLogs ? 100 - rate : 0}%)';
        _staffPresentText = '${summary.activeEmployees}/${summary.totalEmployees}';
        _subtitleSummary = '$present of $total students present today ($rate%)';
        if (grouped.isNotEmpty) {
          _classList = grouped.entries.map((entry) {
            final cnt = entry.value.length;
            return <String, dynamic>{
              'class': entry.key,
              'total': cnt,
              'present': hasLogs ? cnt : 0,
              'absent': 0,
              'teacher': 'Assigned Faculty',
              'status': hasLogs ? 'Marked' : 'Pending',
              'rate': rate,
              'absentees': <String>[],
            };
          }).toList();
        } else {
          _classList = [];
        }
      });
    } catch (_) {
      // Keep mock fallback on error.
    }
  }

  @override
  void dispose() {
    _animController.dispose();
    super.dispose();
  }

  void _openQrScanner() {
    Navigator.of(context).push(
      MaterialPageRoute(
        builder: (_) => AdminQrAttendanceScreen(state: widget.state),
      ),
    );
  }

  void _showMarkAttendanceSheet(Map<String, dynamic> classData) {
    showModalBottomSheet(
      context: context,
      isScrollControlled: true,
      backgroundColor: Colors.transparent,
      builder: (ctx) {
        return Container(
          padding: EdgeInsets.fromLTRB(20.w, 16.h, 20.w, 24.h),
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
                  height: 5.h,
                  decoration: BoxDecoration(
                    color: const Color(0xFFCBD5E1),
                    borderRadius: BorderRadius.circular(10.r),
                  ),
                ),
              ),
              SizedBox(height: 16.h),
              Row(
                mainAxisAlignment: MainAxisAlignment.spaceBetween,
                children: [
                  Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Text(
                        classData['class'] as String,
                        style: GoogleFonts.inter(
                          fontSize: 18.sp,
                          fontWeight: FontWeight.w900,
                          color: const Color(0xFF0F172A),
                        ),
                      ),
                      Text(
                        'Class Teacher: ${classData['teacher']}',
                        style: GoogleFonts.inter(
                          fontSize: 12.sp,
                          color: const Color(0xFF64748B),
                          fontWeight: FontWeight.w500,
                        ),
                      ),
                    ],
                  ),
                  Container(
                    padding: EdgeInsets.symmetric(horizontal: 10.w, vertical: 4.h),
                    decoration: BoxDecoration(
                      color: const Color(0xFFECFDF5),
                      borderRadius: BorderRadius.circular(12.r),
                      border: Border.all(color: const Color(0xFFA7F3D0)),
                    ),
                    child: Text(
                      '${classData['rate']}% Present',
                      style: GoogleFonts.inter(
                        fontSize: 12.sp,
                        fontWeight: FontWeight.w800,
                        color: const Color(0xFF059669),
                      ),
                    ),
                  ),
                ],
              ),
              SizedBox(height: 18.h),
              Text(
                'Today\'s Absentees (${(classData['absentees'] as List).length})',
                style: GoogleFonts.inter(
                  fontSize: 14.sp,
                  fontWeight: FontWeight.w800,
                  color: const Color(0xFF0F172A),
                ),
              ),
              SizedBox(height: 8.h),
              ...(classData['absentees'] as List<String>).map((student) {
                return Container(
                  margin: EdgeInsets.only(bottom: 8.h),
                  padding: EdgeInsets.symmetric(horizontal: 12.w, vertical: 10.h),
                  decoration: BoxDecoration(
                    color: const Color(0xFFFEF2F2),
                    borderRadius: BorderRadius.circular(12.r),
                    border: Border.all(color: const Color(0xFFFECACA)),
                  ),
                  child: Row(
                    children: [
                      const Icon(Icons.person_off_rounded, color: Color(0xFFDC2626), size: 18),
                      SizedBox(width: 10.w),
                      Expanded(
                        child: Text(
                          student,
                          style: GoogleFonts.inter(
                            fontSize: 13.5.sp,
                            fontWeight: FontWeight.w700,
                            color: const Color(0xFF991B1B),
                          ),
                        ),
                      ),
                      TextButton.icon(
                        style: TextButton.styleFrom(
                          padding: EdgeInsets.symmetric(horizontal: 8.w, vertical: 4.h),
                          minimumSize: Size.zero,
                          tapTargetSize: MaterialTapTargetSize.shrinkWrap,
                        ),
                        onPressed: () {
                          Navigator.pop(ctx);
                          ScaffoldMessenger.of(context).showSnackBar(
                            SnackBar(
                              content: Text('Calling parent of $student...'),
                              backgroundColor: const Color(0xFF1D4ED8),
                              behavior: SnackBarBehavior.floating,
                            ),
                          );
                        },
                        icon: const Icon(Icons.call, size: 14, color: Color(0xFF1D4ED8)),
                        label: Text(
                          'Call Parent',
                          style: GoogleFonts.inter(
                            fontSize: 11.5.sp,
                            fontWeight: FontWeight.w700,
                            color: const Color(0xFF1D4ED8),
                          ),
                        ),
                      ),
                    ],
                  ),
                );
              }),
              SizedBox(height: 16.h),
              SizedBox(
                width: double.infinity,
                height: 48.h,
                child: ElevatedButton.icon(
                  style: ElevatedButton.styleFrom(
                    backgroundColor: const Color(0xFF1D4ED8),
                    foregroundColor: Colors.white,
                    shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(14.r)),
                  ),
                  onPressed: () {
                    Navigator.pop(ctx);
                    ScaffoldMessenger.of(context).showSnackBar(
                      SnackBar(
                        content: Text('Attendance for ${classData['class']} verified & submitted!'),
                        backgroundColor: const Color(0xFF16A34A),
                        behavior: SnackBarBehavior.floating,
                      ),
                    );
                  },
                  icon: const Icon(Icons.check_circle_outline_rounded, size: 18),
                  label: Text(
                    'Confirm & Submit Attendance',
                    style: GoogleFonts.inter(fontSize: 14.sp, fontWeight: FontWeight.w800),
                  ),
                ),
              ),
            ],
          ),
        );
      },
    );
  }

  @override
  Widget build(BuildContext context) {
    final inst = widget.state.selectedInstitution;

    return Scaffold(
      backgroundColor: const Color(0xFFF8FAFC),
      body: Column(
        children: [
          // 1. Royal Blue Header
          _buildTopAppBar(context, inst),

          // 2. Main Scrollable Content
          Expanded(
            child: FadeTransition(
              opacity: _fadeAnim,
              child: SingleChildScrollView(
                physics: const BouncingScrollPhysics(),
                padding: EdgeInsets.fromLTRB(16.w, 14.h, 16.w, 20.h),
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                  // Attendance Hero Banner
                  _buildAttendanceHeroBanner(context),
                  SizedBox(height: 14.h),

                  // 4 Stat Metric Cards
                  _buildStatCards(),
                  SizedBox(height: 16.h),

                  // Quick Action Buttons (Take Attendance & QR Scanner)
                  _buildActionButtons(),
                  SizedBox(height: 18.h),

                  // Filter Pills
                  _buildFilterPills(),
                  SizedBox(height: 16.h),

                  // Class Attendance List
                  Row(
                    mainAxisAlignment: MainAxisAlignment.spaceBetween,
                    children: [
                      Flexible(
                        child: Text(
                          'Class-Wise Attendance',
                          maxLines: 1,
                          overflow: TextOverflow.ellipsis,
                          style: GoogleFonts.inter(
                            fontSize: 16.sp,
                            fontWeight: FontWeight.w900,
                            color: const Color(0xFF0F172A),
                          ),
                        ),
                      ),
                      SizedBox(width: 8.w),
                      Text(
                        '${_classList.length} Classes Marked',
                        style: GoogleFonts.inter(
                          fontSize: 12.sp,
                          fontWeight: FontWeight.w600,
                          color: const Color(0xFF64748B),
                        ),
                      ),
                    ],
                  ),
                  SizedBox(height: 12.h),

                  ..._classList.map((c) => _buildClassCard(c)),
                ],
              ),
            ),
          ),
        ),
        ],
      ),
    );
  }

  /// Royal Blue Top Header matching Admin Theme
  Widget _buildTopAppBar(BuildContext context, Institution inst) {
    return Container(
      width: double.infinity,
      decoration: const BoxDecoration(
        gradient: LinearGradient(
          colors: [
            Color(0xFF0A4495),
            Color(0xFF0E5EBA),
            Color(0xFF1368CD),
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
        children: [
          // Hamburger Menu Button
          Material(
            color: Colors.transparent,
            child: InkWell(
              onTap: () {
                HapticFeedback.lightImpact();
                Scaffold.of(context).openDrawer();
              },
              borderRadius: BorderRadius.circular(10.r),
              child: Container(
                padding: EdgeInsets.all(7.w),
                decoration: BoxDecoration(
                  color: Colors.white.withValues(alpha: 0.15),
                  borderRadius: BorderRadius.circular(10.r),
                ),
                child: const Icon(Icons.menu_rounded, color: Colors.white, size: 22),
              ),
            ),
          ),
          SizedBox(width: 10.w),

          // School Logo + Title
          Container(
            width: 32.w,
            height: 32.w,
            decoration: const BoxDecoration(
              color: Colors.white,
              shape: BoxShape.circle,
            ),
            child: Center(
              child: Icon(Icons.school_rounded, color: const Color(0xFF1565C0), size: 18.sp),
            ),
          ),
          SizedBox(width: 8.w),

          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              mainAxisSize: MainAxisSize.min,
              children: [
                Text(
                  inst.name,
                  style: GoogleFonts.inter(
                    color: Colors.white,
                    fontSize: 14.5.sp,
                    fontWeight: FontWeight.w900,
                    letterSpacing: 0.3,
                  ),
                ),
                Text(
                  'Attendance Management',
                  style: GoogleFonts.inter(
                    color: const Color(0xFFBAE6FD),
                    fontSize: 10.5.sp,
                    fontWeight: FontWeight.w600,
                  ),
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
                showModalBottomSheet(
                  context: context,
                  isScrollControlled: true,
                  backgroundColor: Colors.transparent,
                  builder: (_) => NotificationSheet(state: widget.state),
                );
              },
              borderRadius: BorderRadius.circular(10.r),
              child: Container(
                padding: EdgeInsets.all(7.w),
                decoration: BoxDecoration(
                  color: Colors.white.withValues(alpha: 0.15),
                  borderRadius: BorderRadius.circular(10.r),
                ),
                child: Stack(
                  clipBehavior: Clip.none,
                  children: [
                    const Icon(Icons.notifications_none_rounded, color: Colors.white, size: 20),
                    Positioned(
                      top: -2,
                      right: -2,
                      child: Container(
                        width: 8.w,
                        height: 8.w,
                        decoration: const BoxDecoration(
                          color: Color(0xFFEF4444),
                          shape: BoxShape.circle,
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

  /// Hero Banner for Attendance
  Widget _buildAttendanceHeroBanner(BuildContext context) {
    return Container(
      width: double.infinity,
      padding: EdgeInsets.symmetric(horizontal: 18.w, vertical: 16.h),
      decoration: BoxDecoration(
        gradient: const LinearGradient(
          colors: [Color(0xFF1E58D8), Color(0xFF2563EB), Color(0xFF3B82F6)],
          begin: Alignment.topLeft,
          end: Alignment.bottomRight,
        ),
        borderRadius: BorderRadius.circular(22.r),
        boxShadow: [
          BoxShadow(
            color: const Color(0xFF1D4ED8).withValues(alpha: 0.28),
            blurRadius: 16,
            offset: const Offset(0, 6),
          ),
        ],
      ),
      child: Row(
        children: [
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Container(
                  padding: EdgeInsets.symmetric(horizontal: 8.w, vertical: 3.h),
                  decoration: BoxDecoration(
                    color: Colors.white.withValues(alpha: 0.2),
                    borderRadius: BorderRadius.circular(10.r),
                  ),
                  child: Row(
                    mainAxisSize: MainAxisSize.min,
                    children: [
                      const Icon(Icons.calendar_today_rounded, color: Colors.white, size: 12),
                      SizedBox(width: 4.w),
                      Text(
                        '04 Nov 2026',
                        style: GoogleFonts.inter(
                          color: Colors.white,
                          fontSize: 11.sp,
                          fontWeight: FontWeight.w700,
                        ),
                      ),
                    ],
                  ),
                ),
                SizedBox(height: 8.h),
                Text(
                  'Today\'s Attendance',
                  style: GoogleFonts.inter(
                    color: Colors.white,
                    fontSize: 20.sp,
                    fontWeight: FontWeight.w900,
                    letterSpacing: -0.2,
                  ),
                ),
                SizedBox(height: 2.h),
                Text(
                  _subtitleSummary,
                  style: GoogleFonts.inter(
                    color: const Color(0xFFDCEBFE),
                    fontSize: 11.5.sp,
                    fontWeight: FontWeight.w500,
                  ),
                ),
              ],
            ),
          ),
          Container(
            width: 54.w,
            height: 54.w,
            decoration: BoxDecoration(
              color: Colors.white.withValues(alpha: 0.22),
              shape: BoxShape.circle,
            ),
            child: const Center(
              child: Icon(Icons.fact_check_rounded, color: Colors.white, size: 28),
            ),
          ),
        ],
      ),
    );
  }

  /// 4 Metric Cards (Total, Present, Absent, Staff)
  Widget _buildStatCards() {
    return Row(
      children: [
        _statTile(_totalStudentsText, 'Total', const Color(0xFF1D4ED8), const Color(0xFFEFF6FF), Icons.people_alt_rounded),
        SizedBox(width: 8.w),
        _statTile(_presentStudentsText, _presentLabel, const Color(0xFF16A34A), const Color(0xFFECFDF5), Icons.check_circle_rounded),
        SizedBox(width: 8.w),
        _statTile(_absentStudentsText, _absentLabel, const Color(0xFFDC2626), const Color(0xFFFEF2F2), Icons.cancel_rounded),
        SizedBox(width: 8.w),
        _statTile(_staffPresentText, 'Staff Present', const Color(0xFFD97706), const Color(0xFFFFFBEB), Icons.badge_rounded),
      ],
    );
  }

  Widget _statTile(String value, String label, Color color, Color bg, IconData icon) {
    return Expanded(
      child: Container(
        padding: EdgeInsets.symmetric(vertical: 12.h, horizontal: 8.w),
        decoration: BoxDecoration(
          color: Colors.white,
          borderRadius: BorderRadius.circular(16.r),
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
          children: [
            Container(
              padding: EdgeInsets.all(6.w),
              decoration: BoxDecoration(color: bg, shape: BoxShape.circle),
              child: Icon(icon, color: color, size: 16),
            ),
            SizedBox(height: 6.h),
            FittedBox(
              fit: BoxFit.scaleDown,
              child: Text(
                value,
                style: GoogleFonts.inter(
                  fontSize: 15.sp,
                  fontWeight: FontWeight.w900,
                  color: color,
                ),
              ),
            ),
            SizedBox(height: 2.h),
            Text(
              label,
              maxLines: 1,
              overflow: TextOverflow.ellipsis,
              style: GoogleFonts.inter(
                fontSize: 10.sp,
                color: const Color(0xFF64748B),
                fontWeight: FontWeight.w600,
              ),
            ),
          ],
        ),
      ),
    );
  }

  /// Action Buttons (Take Attendance & QR Scanner)
  Widget _buildActionButtons() {
    return Row(
      children: [
        Expanded(
          child: BouncyTouchCard(
            onTap: () => _showMarkAttendanceSheet(_classList[0]),
            child: Container(
              height: 44.h,
              decoration: BoxDecoration(
                gradient: const LinearGradient(
                  colors: [Color(0xFF1D4ED8), Color(0xFF2563EB)],
                ),
                borderRadius: BorderRadius.circular(14.r),
                boxShadow: [
                  BoxShadow(
                    color: const Color(0xFF1D4ED8).withValues(alpha: 0.25),
                    blurRadius: 8,
                    offset: const Offset(0, 3),
                  ),
                ],
              ),
              child: FittedBox(
                fit: BoxFit.scaleDown,
                child: Row(
                  mainAxisAlignment: MainAxisAlignment.center,
                  children: [
                    const Icon(Icons.edit_calendar_rounded, color: Colors.white, size: 18),
                    SizedBox(width: 8.w),
                    Text(
                      'Mark Attendance',
                      style: GoogleFonts.inter(
                        color: Colors.white,
                        fontSize: 13.sp,
                        fontWeight: FontWeight.w800,
                      ),
                    ),
                  ],
                ),
              ),
            ),
          ),
        ),
        SizedBox(width: 10.w),
        Expanded(
          child: BouncyTouchCard(
            onTap: _openQrScanner,
            child: Container(
              height: 44.h,
              decoration: BoxDecoration(
                color: Colors.white,
                borderRadius: BorderRadius.circular(14.r),
                border: Border.all(color: const Color(0xFF1D4ED8), width: 1.5),
              ),
              child: FittedBox(
                fit: BoxFit.scaleDown,
                child: Row(
                  mainAxisAlignment: MainAxisAlignment.center,
                  children: [
                    const Icon(Icons.qr_code_scanner_rounded, color: Color(0xFF1D4ED8), size: 18),
                    SizedBox(width: 8.w),
                    Text(
                      'QR Attendance',
                      style: GoogleFonts.inter(
                        color: const Color(0xFF1D4ED8),
                        fontSize: 13.sp,
                        fontWeight: FontWeight.w800,
                      ),
                    ),
                  ],
                ),
              ),
            ),
          ),
        ),
      ],
    );
  }

  /// Filter Pills
  Widget _buildFilterPills() {
    final filters = ['All Classes', 'High School', 'Middle School', 'Primary'];

    return SingleChildScrollView(
      scrollDirection: Axis.horizontal,
      physics: const BouncingScrollPhysics(),
      child: Row(
        children: filters.map((f) {
          final isSelected = _selectedFilter == f;
          return Padding(
            padding: EdgeInsets.only(right: 8.w),
            child: Material(
              color: Colors.transparent,
              child: InkWell(
                borderRadius: BorderRadius.circular(20.r),
                onTap: () => setState(() => _selectedFilter = f),
                child: Container(
                  padding: EdgeInsets.symmetric(horizontal: 14.w, vertical: 7.h),
                  decoration: BoxDecoration(
                    color: isSelected ? const Color(0xFF1D4ED8) : Colors.white,
                    borderRadius: BorderRadius.circular(20.r),
                    border: Border.all(
                      color: isSelected ? const Color(0xFF1D4ED8) : const Color(0xFFE2E8F0),
                    ),
                  ),
                  child: Text(
                    f,
                    style: GoogleFonts.inter(
                      fontSize: 12.sp,
                      fontWeight: isSelected ? FontWeight.w800 : FontWeight.w600,
                      color: isSelected ? Colors.white : const Color(0xFF64748B),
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

  /// Class Attendance Tile
  Widget _buildClassCard(Map<String, dynamic> c) {
    final rate = c['rate'] as int;
    final color = rate >= 95 ? const Color(0xFF16A34A) : (rate >= 90 ? const Color(0xFF0284C7) : const Color(0xFFD97706));

    return Container(
      margin: EdgeInsets.only(bottom: 10.h),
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
        children: [
          Row(
            children: [
              Container(
                width: 42.w,
                height: 42.w,
                decoration: BoxDecoration(
                  color: color.withValues(alpha: 0.12),
                  borderRadius: BorderRadius.circular(12.r),
                ),
                child: Center(
                  child: Text(
                    '$rate%',
                    style: GoogleFonts.inter(
                      fontSize: 13.sp,
                      fontWeight: FontWeight.w900,
                      color: color,
                    ),
                  ),
                ),
              ),
              SizedBox(width: 12.w),
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(
                      c['class'] as String,
                      style: GoogleFonts.inter(
                        fontSize: 14.5.sp,
                        fontWeight: FontWeight.w800,
                        color: const Color(0xFF0F172A),
                      ),
                    ),
                    SizedBox(height: 2.h),
                    Text(
                      'Teacher: ${c['teacher']} • ${c['present']}/${c['total']} Present',
                      style: GoogleFonts.inter(
                        fontSize: 11.5.sp,
                        color: const Color(0xFF64748B),
                        fontWeight: FontWeight.w500,
                      ),
                    ),
                  ],
                ),
              ),
              TextButton(
                style: TextButton.styleFrom(
                  padding: EdgeInsets.symmetric(horizontal: 10.w, vertical: 6.h),
                  minimumSize: Size.zero,
                  backgroundColor: const Color(0xFFF1F5F9),
                  shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(10.r)),
                ),
                onPressed: () => _showMarkAttendanceSheet(c),
                child: Text(
                  'Details >',
                  style: GoogleFonts.inter(
                    fontSize: 11.5.sp,
                    fontWeight: FontWeight.w700,
                    color: const Color(0xFF1D4ED8),
                  ),
                ),
              ),
            ],
          ),
          SizedBox(height: 10.h),
          // Attendance Rate Linear Bar
          ClipRRect(
            borderRadius: BorderRadius.circular(4.r),
            child: LinearProgressIndicator(
              value: rate / 100.0,
              backgroundColor: const Color(0xFFF1F5F9),
              valueColor: AlwaysStoppedAnimation<Color>(color),
              minHeight: 6.h,
            ),
          ),
        ],
      ),
    );
  }
}

