import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:flutter_screenutil/flutter_screenutil.dart';
import 'package:google_fonts/google_fonts.dart';
import 'package:jhschool/models/models.dart';
import 'package:jhschool/state/app_state.dart';
import 'package:jhschool/widgets/bouncy_touch_card.dart';
import 'package:jhschool/widgets/notification_sheet.dart';

class AdminAcademicScreen extends StatefulWidget {
  final AppState state;
  const AdminAcademicScreen({super.key, required this.state});
  @override
  State<AdminAcademicScreen> createState() => _AdminAcademicScreenState();
}

class _AdminAcademicScreenState extends State<AdminAcademicScreen>
    with SingleTickerProviderStateMixin {
  late final AnimationController _animController;
  late final Animation<double> _bannerAnim;
  late final Animation<double> _gridAnim;
  late final Animation<double> _overviewAnim;
  late final Animation<double> _timetableAnim;

  String _classesCount = '12';
  String _sectionsCount = '24';
  String _subjectsCount = '58';
  String _teachersCount = '48';
  List<Map<String, dynamic>>? _livePeriods;
  List<Map<String, dynamic>> _syllabusItems = [];
  List<Map<String, dynamic>> _syllabusIntegrations = [
    {'name': 'Google Sheets Syllabus Tracker', 'provider': 'Google Sheets', 'url': 'https://sheets.new'},
    {'name': 'Microsoft Excel Online', 'provider': 'Excel Online', 'url': 'https://www.office.com/launch/excel'},
  ];

  @override
  void initState() {
    super.initState();
    _animController = AnimationController(
      vsync: this,
      duration: const Duration(milliseconds: 420),
    );

    _bannerAnim = CurvedAnimation(
      parent: _animController,
      curve: const Interval(0.0, 0.45, curve: Curves.easeOutCubic),
    );
    _gridAnim = CurvedAnimation(
      parent: _animController,
      curve: const Interval(0.12, 0.65, curve: Curves.easeOutCubic),
    );
    _overviewAnim = CurvedAnimation(
      parent: _animController,
      curve: const Interval(0.25, 0.82, curve: Curves.easeOutCubic),
    );
    _timetableAnim = CurvedAnimation(
      parent: _animController,
      curve: const Interval(0.38, 1.0, curve: Curves.easeOutCubic),
    );
    _animController.forward();
    _loadLiveAcademic();
  }

  Future<void> _loadLiveAcademic() async {
    if (!widget.state.hasApiSession) return;
    try {
      final acad = await widget.state.adminService.fetchAcademicBootstrap();
      if (!mounted) return;
      final classes = ((acad['classes'] as List?) ?? const [])
          .whereType<Map<String, dynamic>>()
          .toList();
      final sections = ((acad['sections'] as List?) ?? const [])
          .whereType<Map<String, dynamic>>()
          .toList();
      final subjects = ((acad['subjects'] as List?) ?? const [])
          .whereType<Map<String, dynamic>>()
          .toList();
      final teachers = ((acad['teachers'] as List?) ?? const [])
          .whereType<Map<String, dynamic>>()
          .toList();
      final entries = ((acad['timetableEntries'] as List?) ?? const [])
          .whereType<Map<String, dynamic>>()
          .toList();
      final syllabus = ((acad['syllabusItems'] as List?) ?? const [])
          .whereType<Map<String, dynamic>>()
          .toList();
      final integrations = ((acad['syllabusIntegrations'] as List?) ?? const [])
          .whereType<Map<String, dynamic>>()
          .toList();
      final classById = {
        for (final c in classes)
          (c['id'] ?? '').toString(): (c['name'] ?? '').toString(),
      };
      final subjById = {
        for (final s in subjects)
          (s['id'] ?? '').toString(): (s['name'] ?? '').toString(),
      };
      final teachById = {
        for (final t in teachers)
          (t['id'] ?? '').toString(): (t['name'] ?? '').toString(),
      };
      const palette = [
        Color(0xFF0284C7),
        Color(0xFF16A34A),
        Color(0xFF9333EA),
        Color(0xFFD97706),
      ];

      setState(() {
        _classesCount = '${classes.length}';
        _sectionsCount = '${sections.length}';
        _subjectsCount = '${subjects.length}';
        _teachersCount = '${teachers.length}';
        _syllabusItems = syllabus;
        if (integrations.isNotEmpty) {
          _syllabusIntegrations = integrations;
        }
        if (entries.isNotEmpty) {
          _livePeriods = entries.take(4).toList().asMap().entries.map((entry) {
            final e = entry.value;
            return <String, dynamic>{
              'time':
                  '${e['startTime'] ?? '09:00'} – ${e['endTime'] ?? '09:45'}',
              'class': classById[(e['classId'] ?? '').toString()] ?? 'Class',
              'subject':
                  subjById[(e['subjectId'] ?? '').toString()] ?? 'Subject',
              'color': palette[entry.key % palette.length],
              'teacher':
                  teachById[(e['teacherId'] ?? '').toString()] ?? 'Faculty',
            };
          }).toList();
        }
      });
    } catch (_) {}
  }

  @override
  void dispose() {
    _animController.dispose();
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

  void _showModuleSheet(String title, List<String> items) {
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
                mainAxisAlignment: MainAxisAlignment.spaceBetween,
                children: [
                  Text(
                    title,
                    style: GoogleFonts.inter(
                      fontSize: 18.sp,
                      fontWeight: FontWeight.w900,
                      color: const Color(0xFF0F172A),
                    ),
                  ),
                  IconButton(
                    icon: const Icon(Icons.close_rounded),
                    onPressed: () => Navigator.pop(ctx),
                  ),
                ],
              ),
              SizedBox(height: 12.h),
              ...items.map(
                (item) => Padding(
                  padding: EdgeInsets.symmetric(vertical: 6.h),
                  child: Container(
                    padding: EdgeInsets.symmetric(
                      horizontal: 14.w,
                      vertical: 12.h,
                    ),
                    decoration: BoxDecoration(
                      color: const Color(0xFFF8FAFC),
                      borderRadius: BorderRadius.circular(14.r),
                      border: Border.all(color: const Color(0xFFE2E8F0)),
                    ),
                    child: Row(
                      children: [
                        const Icon(
                          Icons.check_circle_outline_rounded,
                          color: Color(0xFF1D4ED8),
                          size: 18,
                        ),
                        SizedBox(width: 10.w),
                        Expanded(
                          child: Text(
                            item,
                            style: GoogleFonts.inter(
                              fontSize: 13.5.sp,
                              fontWeight: FontWeight.w700,
                              color: const Color(0xFF0F172A),
                            ),
                          ),
                        ),
                        const Icon(
                          Icons.chevron_right_rounded,
                          color: Color(0xFF94A3B8),
                          size: 20,
                        ),
                      ],
                    ),
                  ),
                ),
              ),
              SizedBox(height: 16.h),
              SizedBox(
                width: double.infinity,
                child: ElevatedButton(
                  onPressed: () => Navigator.pop(ctx),
                  style: ElevatedButton.styleFrom(
                    backgroundColor: const Color(0xFF1D4ED8),
                    shape: RoundedRectangleBorder(
                      borderRadius: BorderRadius.circular(16.r),
                    ),
                    padding: EdgeInsets.symmetric(vertical: 12.h),
                  ),
                  child: Text(
                    'Done',
                    style: GoogleFonts.inter(
                      fontSize: 14.sp,
                      fontWeight: FontWeight.w800,
                      color: Colors.white,
                    ),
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
      backgroundColor: const Color(0xFFF4F7FD),
      body: Column(
        children: [
          // 1. Top Royal Navy App Bar matching Screen 7
          _animatedEntrance(
            animation: _bannerAnim,
            slideDistance: -10.0,
            child: _buildTopAppBar(context, inst),
          ),

          // 2. Scrollable Body
          Expanded(
            child: SingleChildScrollView(
              physics: const BouncingScrollPhysics(),
              padding: EdgeInsets.fromLTRB(16.w, 14.h, 16.w, 24.h),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  // Hero Banner
                  _animatedEntrance(
                    animation: _bannerAnim,
                    child: _buildAcademicHeroBanner(context),
                  ),

                  SizedBox(height: 18.h),

                  // 8 Module Action Tiles (Grid)
                  _animatedEntrance(
                    animation: _gridAnim,
                    child: _buildAcademicModulesGrid(context),
                  ),

                  SizedBox(height: 20.h),

                  // Academic Overview
                  _animatedEntrance(
                    animation: _overviewAnim,
                    child: _buildAcademicOverview(context),
                  ),

                  SizedBox(height: 20.h),

                  // Today's Timetable Section
                  _animatedEntrance(
                    animation: _timetableAnim,
                    child: _buildTodaysTimetable(context),
                  ),
                ],
              ),
            ),
          ),
        ],
      ),
    );
  }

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
                child: Icon(
                  Icons.menu_rounded,
                  color: Colors.white,
                  size: 26.sp,
                ),
              ),
            ),
          ),
          Expanded(
            child: Row(
              mainAxisAlignment: MainAxisAlignment.center,
              children: [
                Icon(
                  Icons.account_balance_rounded,
                  color: Colors.white,
                  size: 20.sp,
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
                          fontSize: 17.5.sp,
                          fontWeight: FontWeight.w900,
                          letterSpacing: 0.6,
                        ),
                      ),
                      Text(
                        'Admin Panel',
                        style: GoogleFonts.inter(
                          color: Colors.white.withValues(alpha: 0.88),
                          fontSize: 11.5.sp,
                          fontWeight: FontWeight.w500,
                        ),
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
                showModalBottomSheet(
                  context: context,
                  isScrollControlled: true,
                  backgroundColor: Colors.transparent,
                  builder: (ctx) => NotificationSheet(state: widget.state),
                );
              },
              borderRadius: BorderRadius.circular(12.r),
              child: Padding(
                padding: EdgeInsets.all(6.w),
                child: Stack(
                  clipBehavior: Clip.none,
                  children: [
                    Icon(
                      Icons.notifications_none_rounded,
                      color: Colors.white,
                      size: 24.sp,
                    ),
                    Positioned(
                      right: 1,
                      top: 1,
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

  Widget _buildAcademicHeroBanner(BuildContext context) {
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
          BoxShadow(
            color: const Color(0xFF1D4ED8).withValues(alpha: 0.28),
            blurRadius: 14,
            offset: const Offset(0, 6),
          ),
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
                  'Academic',
                  style: GoogleFonts.inter(
                    color: Colors.white,
                    fontSize: 22.sp,
                    fontWeight: FontWeight.w900,
                    letterSpacing: 0.3,
                  ),
                ),
                SizedBox(height: 3.h),
                Text(
                  'Manage classes, sections, subjects, syllabus and timetable',
                  style: GoogleFonts.inter(
                    color: const Color(0xFFE0F2FE),
                    fontSize: 12.sp,
                    fontWeight: FontWeight.w500,
                  ),
                ),
              ],
            ),
          ),
          SizedBox(width: 8.w),
          Container(
            padding: EdgeInsets.all(12.w),
            decoration: BoxDecoration(
              color: Colors.white.withValues(alpha: 0.15),
              shape: BoxShape.circle,
            ),
            child: Icon(Icons.school_rounded, color: Colors.white, size: 34.sp),
          ),
        ],
      ),
    );
  }

  Widget _buildAcademicModulesGrid(BuildContext context) {
    final modules = [
      {
        'title': 'Classes',
        'icon': Icons.meeting_room_rounded,
        'color': const Color(0xFF0284C7),
        'items': [
          'Class 1 to 5 (Primary)',
          'Class 6 to 8 (Middle)',
          'Class 9 & 10 (Secondary)',
          'Class 11 & 12 (Higher)',
        ],
      },
      {
        'title': 'Sections',
        'icon': Icons.dashboard_customize_rounded,
        'color': const Color(0xFFEC4899),
        'items': [
          'Section A (Strength: 32)',
          'Section B (Strength: 30)',
          'Section C (Strength: 28)',
          'Section ZAHRA (UKG)',
        ],
      },
      {
        'title': 'Subjects',
        'icon': Icons.menu_book_rounded,
        'color': const Color(0xFF16A34A),
        'items': [
          'Mathematics (Code: MAT101)',
          'Science (Code: SCI102)',
          'English (Code: ENG103)',
          'Social Science (Code: SOC104)',
          'Tamil (Code: TAM105)',
        ],
      },
      {
        'title': 'Syllabus',
        'icon': Icons.auto_stories_rounded,
        'color': const Color(0xFFD97706),
        'items': [
          'Term 1 Completed (100%)',
          'Term 2 In Progress (65%)',
          'Practical Assessment Plan',
          'Annual Revision Guide',
        ],
      },
      {
        'title': 'Timetable',
        'icon': Icons.schedule_rounded,
        'color': const Color(0xFF2563EB),
        'items': [
          'Monday to Friday Schedule',
          'Exam Special Timetable',
          'Teacher Substitution Slots',
        ],
      },
      {
        'title': 'Lesson Plan',
        'icon': Icons.assignment_rounded,
        'color': const Color(0xFF0D9488),
        'items': [
          'Weekly Lesson Goals',
          'Lab Practical Exercises',
          'Teacher Activity Logs',
        ],
      },
      {
        'title': 'Academic Calendar',
        'icon': Icons.event_note_rounded,
        'color': const Color(0xFF9333EA),
        'items': [
          'Term 1 Exam: Oct 2025',
          'Winter Vacation: Dec 2025',
          'Annual Sports Meet: Jan 2026',
          'Final Exams: Mar 2026',
        ],
      },
      {
        'title': 'Promotion',
        'icon': Icons.trending_up_rounded,
        'color': const Color(0xFFE11D48),
        'items': [
          'Session 2026 – 2027 Promotion',
          'Pass Percentage Analysis',
          'Detention & Re-exam Rules',
        ],
      },
    ];

    return GridView.builder(
      shrinkWrap: true,
      physics: const NeverScrollableScrollPhysics(),
      itemCount: modules.length,
      gridDelegate: SliverGridDelegateWithFixedCrossAxisCount(
        crossAxisCount: 4,
        crossAxisSpacing: 10.w,
        mainAxisSpacing: 12.h,
        childAspectRatio: 0.85,
      ),
      itemBuilder: (context, index) {
        final mod = modules[index];
        final title = mod['title'] as String;
        final icon = mod['icon'] as IconData;
        final color = mod['color'] as Color;
        final items = mod['items'] as List<String>;

        return BouncyTouchCard(
          onTap: () {
            if (title == 'Syllabus') {
              _showSyllabusExcelSheet();
            } else {
              _showModuleSheet(title, items);
            }
          },
          child: Column(
            mainAxisSize: MainAxisSize.min,
            children: [
              Container(
                width: 52.w,
                height: 52.w,
                decoration: BoxDecoration(
                  color: color.withValues(alpha: 0.12),
                  borderRadius: BorderRadius.circular(16.r),
                  border: Border.all(color: color.withValues(alpha: 0.25)),
                ),
                child: Center(
                  child: Icon(icon, color: color, size: 24.sp),
                ),
              ),
              SizedBox(height: 6.h),
              FittedBox(
                fit: BoxFit.scaleDown,
                child: Text(
                  title,
                  maxLines: 1,
                  style: GoogleFonts.inter(
                    fontSize: 11.5.sp,
                    fontWeight: FontWeight.w700,
                    color: const Color(0xFF1E293B),
                  ),
                ),
              ),
            ],
          ),
        );
      },
    );
  }

  Widget _buildAcademicOverview(BuildContext context) {
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Text(
          'Academic Overview',
          style: GoogleFonts.inter(
            fontSize: 16.sp,
            fontWeight: FontWeight.w900,
            color: const Color(0xFF0F172A),
          ),
        ),
        SizedBox(height: 10.h),
        Row(
          children: [
            _overviewTile(
              _classesCount,
              'Classes',
              const Color(0xFF0284C7),
              const Color(0xFFE0F2FE),
            ),
            SizedBox(width: 8.w),
            _overviewTile(
              _sectionsCount,
              'Sections',
              const Color(0xFFEC4899),
              const Color(0xFFFCE7F3),
            ),
            SizedBox(width: 8.w),
            _overviewTile(
              _subjectsCount,
              'Subjects',
              const Color(0xFF16A34A),
              const Color(0xFFDCFCE7),
            ),
            SizedBox(width: 8.w),
            _overviewTile(
              _teachersCount,
              'Teachers',
              const Color(0xFFD97706),
              const Color(0xFFFEF3C7),
            ),
          ],
        ),
      ],
    );
  }

  Widget _overviewTile(String count, String label, Color color, Color bg) {
    return Expanded(
      child: Container(
        padding: EdgeInsets.symmetric(horizontal: 6.w, vertical: 10.h),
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
        child: FittedBox(
          fit: BoxFit.scaleDown,
          child: Column(
            children: [
              Text(
                count,
                style: GoogleFonts.inter(
                  fontSize: 18.sp,
                  fontWeight: FontWeight.w900,
                  color: color,
                ),
              ),
              SizedBox(height: 2.h),
              Text(
                label,
                style: GoogleFonts.inter(
                  fontSize: 11.sp,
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

  void _showSyllabusExcelSheet() {
    showModalBottomSheet<void>(
      context: context,
      isScrollControlled: true,
      backgroundColor: Colors.white,
      shape: RoundedRectangleBorder(
        borderRadius: BorderRadius.vertical(top: Radius.circular(24.r)),
      ),
      builder: (ctx) => Padding(
        padding: EdgeInsets.fromLTRB(20.w, 14.h, 20.w, 24.h),
        child: SingleChildScrollView(
          child: Column(
            mainAxisSize: MainAxisSize.min,
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Center(
                child: Container(
                  width: 44.w,
                  height: 4.h,
                  decoration: BoxDecoration(color: const Color(0xFFCBD5E1), borderRadius: BorderRadius.circular(10)),
                ),
              ),
              SizedBox(height: 14.h),
              Text(
                'Syllabus & Excel Third-Party Apps',
                style: GoogleFonts.inter(fontSize: 17.sp, fontWeight: FontWeight.w900, color: const Color(0xFF0F172A)),
              ),
              SizedBox(height: 4.h),
              Text(
                'Launch or copy configured Google Sheets, Excel Online, or custom Syllabus links.',
                style: GoogleFonts.inter(fontSize: 11.5.sp, color: const Color(0xFF64748B)),
              ),
              SizedBox(height: 14.h),
              ..._syllabusIntegrations.map((ext) {
                final url = (ext['url'] ?? '').toString();
                return Container(
                  margin: EdgeInsets.only(bottom: 10.h),
                  padding: EdgeInsets.all(12.w),
                  decoration: BoxDecoration(
                    color: const Color(0xFFF0FDF4),
                    borderRadius: BorderRadius.circular(14.r),
                    border: Border.all(color: const Color(0xFFBBF7D0)),
                  ),
                  child: Row(
                    children: [
                      const Icon(Icons.table_chart_rounded, color: Color(0xFF15803D)),
                      SizedBox(width: 10.w),
                      Expanded(
                        child: Column(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: [
                            Text((ext['name'] ?? 'External Sheet').toString(), style: GoogleFonts.inter(fontSize: 13.sp, fontWeight: FontWeight.w800)),
                            Text('${ext['provider'] ?? ''} • $url', style: GoogleFonts.inter(fontSize: 10.5.sp, color: const Color(0xFF475569)), maxLines: 1, overflow: TextOverflow.ellipsis),
                          ],
                        ),
                      ),
                      TextButton.icon(
                        onPressed: () {
                          Clipboard.setData(ClipboardData(text: url));
                          ScaffoldMessenger.of(context).showSnackBar(
                            SnackBar(content: Text('Copied ${ext['provider'] ?? 'External'} URL to clipboard.')),
                          );
                        },
                        icon: const Icon(Icons.open_in_new_rounded, size: 16),
                        label: const Text('Copy Link'),
                      ),
                    ],
                  ),
                );
              }),
              if (_syllabusItems.isNotEmpty) ...[
                SizedBox(height: 8.h),
                Text('Syllabus Units (${_syllabusItems.length})', style: GoogleFonts.inter(fontSize: 13.sp, fontWeight: FontWeight.w800)),
                SizedBox(height: 8.h),
                ..._syllabusItems.take(8).map((s) {
                  final extUrl = (s['externalUrl'] ?? '').toString();
                  return ListTile(
                    dense: true,
                    contentPadding: EdgeInsets.zero,
                    leading: const Icon(Icons.auto_stories_rounded, color: Color(0xFFD97706)),
                    title: Text('${s['className'] ?? ''} • ${s['subjectName'] ?? ''} (${s['completionPct'] ?? 0}%)', style: GoogleFonts.inter(fontSize: 12.5.sp, fontWeight: FontWeight.w700)),
                    subtitle: Text((s['unitTitle'] ?? '').toString(), style: GoogleFonts.inter(fontSize: 11.sp)),
                    trailing: extUrl.isNotEmpty
                        ? IconButton(
                            icon: const Icon(Icons.open_in_new_rounded, size: 18, color: Color(0xFF1D4ED8)),
                            onPressed: () {
                              Clipboard.setData(ClipboardData(text: extUrl));
                              ScaffoldMessenger.of(context).showSnackBar(const SnackBar(content: Text('Copied external syllabus URL.')));
                            },
                          )
                        : null,
                  );
                }),
              ],
            ],
          ),
        ),
      ),
    );
  }

  Widget _buildTodaysTimetable(BuildContext context) {
    final periods =
        _livePeriods ??
        [
          {
            'time': '09:00 AM – 10:00 AM',
            'class': 'Class 6 – A',
            'subject': 'Mathematics',
            'color': const Color(0xFF0284C7),
            'teacher': 'Mrs. Lakshmi',
          },
          {
            'time': '10:00 AM – 11:00 AM',
            'class': 'Class 7 – B',
            'subject': 'Science',
            'color': const Color(0xFF16A34A),
            'teacher': 'Mr. Kumar',
          },
          {
            'time': '11:15 AM – 12:15 PM',
            'class': 'Class 8 – A',
            'subject': 'English',
            'color': const Color(0xFF9333EA),
            'teacher': 'Mrs. Priya',
          },
          {
            'time': '01:00 PM – 02:00 PM',
            'class': 'Class 9 – A',
            'subject': 'Social Science',
            'color': const Color(0xFFD97706),
            'teacher': 'Mr. Ramesh',
          },
        ];

    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Row(
          mainAxisAlignment: MainAxisAlignment.spaceBetween,
          children: [
            Flexible(
              child: Text(
                "Today's Timetable",
                maxLines: 1,
                overflow: TextOverflow.ellipsis,
                style: GoogleFonts.inter(
                  fontSize: 16.sp,
                  fontWeight: FontWeight.w900,
                  color: const Color(0xFF0F172A),
                ),
              ),
            ),
            GestureDetector(
              onTap: () => _showModuleSheet('Full School Timetable', [
                'Monday 8 Periods',
                'Tuesday 8 Periods',
                'Wednesday 8 Periods',
                'Thursday 8 Periods',
                'Friday 7 Periods',
              ]),
              child: Text(
                'View Full >',
                style: GoogleFonts.inter(
                  fontSize: 12.5.sp,
                  fontWeight: FontWeight.w800,
                  color: const Color(0xFF1D4ED8),
                ),
              ),
            ),
          ],
        ),
        SizedBox(height: 12.h),
        ...periods.map((p) {
          final color = p['color'] as Color;
          return Padding(
            padding: EdgeInsets.only(bottom: 10.h),
            child: Container(
              padding: EdgeInsets.all(12.w),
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
              child: Row(
                children: [
                  Container(
                    width: 4.w,
                    height: 38.h,
                    decoration: BoxDecoration(
                      color: color,
                      borderRadius: BorderRadius.circular(4.r),
                    ),
                  ),
                  SizedBox(width: 10.w),
                  Expanded(
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Text(
                          p['time'] as String,
                          style: GoogleFonts.inter(
                            fontSize: 11.sp,
                            color: const Color(0xFF64748B),
                            fontWeight: FontWeight.w600,
                          ),
                        ),
                        SizedBox(height: 2.h),
                        FittedBox(
                          fit: BoxFit.scaleDown,
                          alignment: Alignment.centerLeft,
                          child: Row(
                            children: [
                              Text(
                                p['class'] as String,
                                style: GoogleFonts.inter(
                                  fontSize: 13.5.sp,
                                  fontWeight: FontWeight.w800,
                                  color: const Color(0xFF0F172A),
                                ),
                              ),
                              SizedBox(width: 8.w),
                              Container(
                                padding: EdgeInsets.symmetric(
                                  horizontal: 6.w,
                                  vertical: 1.5.h,
                                ),
                                decoration: BoxDecoration(
                                  color: color.withValues(alpha: 0.12),
                                  borderRadius: BorderRadius.circular(6.r),
                                ),
                                child: Text(
                                  p['subject'] as String,
                                  style: GoogleFonts.inter(
                                    fontSize: 10.5.sp,
                                    fontWeight: FontWeight.w700,
                                    color: color,
                                  ),
                                ),
                              ),
                            ],
                          ),
                        ),
                      ],
                    ),
                  ),
                  SizedBox(width: 6.w),
                  Flexible(
                    child: Text(
                      p['teacher'] as String,
                      maxLines: 1,
                      overflow: TextOverflow.ellipsis,
                      textAlign: TextAlign.end,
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
          );
        }),
      ],
    );
  }
}
