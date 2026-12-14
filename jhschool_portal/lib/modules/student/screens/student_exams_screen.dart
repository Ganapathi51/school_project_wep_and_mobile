import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:flutter_animate/flutter_animate.dart';
import 'package:flutter_screenutil/flutter_screenutil.dart';
import 'package:google_fonts/google_fonts.dart';
import 'package:jhschool_portal/state/app_state.dart';
import 'package:jhschool_portal/widgets/notification_sheet.dart';

class StudentExamsScreen extends StatefulWidget {
  final AppState? state;

  const StudentExamsScreen({super.key, this.state});

  @override
  State<StudentExamsScreen> createState() => _StudentExamsScreenState();
}

class _StudentExamsScreenState extends State<StudentExamsScreen> {
  int _refreshKey = 0;

  // View state: 'list' (Screen 1: Exams list) or 'detail' (Screen 2: Exam schedule & subjects)
  String _currentView = 'list';
  String _activeFilter = 'Upcoming';
  bool _apiLoaded = false;
  List<Map<String, dynamic>> _apiSchedules = const [];

  // Active exam selected for detail view
  Map<String, dynamic> _selectedExam = {
    'title': 'Monthly Test - May 2025',
    'class': 'Class III - B',
    'startDate': '10 May 2025',
    'endDate': '15 May 2025',
    'subjectCount': 5,
    'badgeColor': Color(0xFFEF4444),
  };

  // Exam list data matching Screen 1
  List<Map<String, dynamic>> _examList = [
    {
      'title': 'Monthly Test - May 2025',
      'dates': '10 May 2025 - 15 May 2025',
      'startDate': '10 May 2025',
      'endDate': '15 May 2025',
      'scope': 'All Subjects',
      'status': 'Upcoming',
      'statusColor': Color(0xFFEF4444),
      'badgeColor': Color(0xFFEF4444),
      'subjectCount': 5,
    },
    {
      'title': 'Unit Test 1',
      'dates': '05 Jun 2025 - 10 Jun 2025',
      'startDate': '05 Jun 2025',
      'endDate': '10 Jun 2025',
      'scope': 'All Subjects',
      'status': 'Upcoming',
      'statusColor': Color(0xFF2563EB),
      'badgeColor': Color(0xFF2563EB),
      'subjectCount': 5,
    },
    {
      'title': 'Half Yearly Exam',
      'dates': '15 Jul 2025 - 25 Jul 2025',
      'startDate': '15 Jul 2025',
      'endDate': '25 Jul 2025',
      'scope': 'All Subjects',
      'status': 'Upcoming',
      'statusColor': Color(0xFF10B981),
      'badgeColor': Color(0xFF10B981),
      'subjectCount': 5,
    },
    {
      'title': 'Term 1 Exam',
      'dates': '10 Sep 2025 - 20 Sep 2025',
      'startDate': '10 Sep 2025',
      'endDate': '20 Sep 2025',
      'scope': 'All Subjects',
      'status': 'Upcoming',
      'statusColor': Color(0xFF8B5CF6),
      'badgeColor': Color(0xFF8B5CF6),
      'subjectCount': 5,
    },
    {
      'title': 'Annual Exam',
      'dates': '01 Mar 2026 - 15 Mar 2026',
      'startDate': '01 Mar 2026',
      'endDate': '15 Mar 2026',
      'scope': 'All Subjects',
      'status': 'Upcoming',
      'statusColor': Color(0xFFF59E0B),
      'badgeColor': Color(0xFFF59E0B),
      'subjectCount': 5,
    },
  ];

  // Subject schedule data matching Screen 2
  List<Map<String, dynamic>> _subjectSchedules = [
    {
      'subject': 'Maths',
      'date': '10 May 2025',
      'time': '10:00 AM - 11:00 AM',
      'iconType': 'maths',
      'color': Color(0xFFEF4444),
      'portion': 'Chapter 1 to 4: Numbers, Addition, Subtraction & Geometry Shapes',
      'hall': 'Hall 2A (Desk 14)',
    },
    {
      'subject': 'Science',
      'date': '11 May 2025',
      'time': '10:00 AM - 11:00 AM',
      'iconType': 'science',
      'color': Color(0xFF10B981),
      'portion': 'Chapter 1 to 3: Living & Non-living Things, Plants & Human Body',
      'hall': 'Hall 2A (Desk 14)',
    },
    {
      'subject': 'English',
      'date': '12 May 2025',
      'time': '10:00 AM - 11:00 AM',
      'iconType': 'english',
      'color': Color(0xFF8B5CF6),
      'portion': 'Prose Chapter 1 & 2, Poem Recitation, Grammar & Paragraph Writing',
      'hall': 'Hall 2A (Desk 14)',
    },
    {
      'subject': 'Social Science',
      'date': '14 May 2025',
      'time': '10:00 AM - 11:00 AM',
      'iconType': 'social',
      'color': Color(0xFFF97316),
      'portion': 'Our Earth & Continents, Maps & Directions, Family & Community',
      'hall': 'Hall 2A (Desk 14)',
    },
    {
      'subject': 'Hindi',
      'date': '15 May 2025',
      'time': '10:00 AM - 11:00 AM',
      'iconType': 'hindi',
      'color': Color(0xFFEC4899),
      'portion': 'Varnamala, Matras, Simple Words and Sentences (Page 1-28)',
      'hall': 'Hall 2A (Desk 14)',
    },
  ];

  @override
  void initState() {
    super.initState();
    if (widget.state?.hasApiSession == true) {
      _examList = [];
      _subjectSchedules = [];
      _selectedExam = {};
    }
    _loadLiveExams();
  }

  Future<void> _loadLiveExams() async {
    final state = widget.state;
    if (state == null || !state.hasApiSession) return;
    try {
      final boot = await state.studentService.fetchExamBootstrap();
      if (!mounted) return;
      const palette = [
        Color(0xFFEF4444),
        Color(0xFF2563EB),
        Color(0xFF10B981),
        Color(0xFF8B5CF6),
        Color(0xFFF59E0B),
      ];
      setState(() {
        _apiLoaded = true;
        _apiSchedules = boot.schedules;
        if (boot.examTerms.isNotEmpty) {
          _examList = boot.examTerms.asMap().entries.map((entry) {
            final idx = entry.key;
            final t = entry.value;
            final color = palette[idx % palette.length];
            final start = (t['startDate'] ?? '').toString();
            final end = (t['endDate'] ?? start).toString();
            final status = (t['status'] ?? 'Active').toString().toLowerCase() == 'inactive'
                ? 'Completed'
                : 'Upcoming';
            final termId = (t['id'] ?? '').toString();
            final count = boot.schedules
                .where((s) => (s['examTermId'] ?? '').toString() == termId)
                .length;
            return {
              'id': termId,
              'title': (t['name'] ?? 'Examination').toString(),
              'dates': start.isNotEmpty ? '$start - $end' : 'TBA',
              'startDate': start.isNotEmpty ? start : 'TBA',
              'endDate': end.isNotEmpty ? end : 'TBA',
              'scope': (t['description'] ?? 'All Subjects').toString(),
              'status': status,
              'statusColor': color,
              'badgeColor': color,
              'subjectCount': count > 0 ? count : boot.schedules.length,
            };
          }).toList();
          if (_examList.isNotEmpty) {
            _selectedExam = _examList.first;
            _applySchedulesForExam(_selectedExam);
          }
        } else {
          _examList = [];
          _selectedExam = {};
          _subjectSchedules = [];
        }
      });
    } catch (_) {
      // Keep mock fallback if backend fails.
    }
  }

  void _applySchedulesForExam(Map<String, dynamic> exam) {
    if (_apiSchedules.isEmpty) {
      if (widget.state?.hasApiSession == true) {
        _subjectSchedules = [];
      }
      return;
    }
    final termId = (exam['id'] ?? '').toString();
    final matched = termId.isEmpty
        ? _apiSchedules
        : _apiSchedules.where((s) => (s['examTermId'] ?? '').toString() == termId).toList();
    final source = matched.isNotEmpty ? matched : _apiSchedules;
    const palette = [
      Color(0xFFEF4444),
      Color(0xFF10B981),
      Color(0xFF8B5CF6),
      Color(0xFFF97316),
      Color(0xFFEC4899),
    ];
    _subjectSchedules = source.asMap().entries.map((entry) {
      final s = entry.value;
      final subj = (s['subject'] ?? 'Subject').toString();
      final lower = subj.toLowerCase();
      final iconType = lower.contains('science') || lower.contains('evs')
          ? 'science'
          : lower.contains('english')
              ? 'english'
              : lower.contains('social')
                  ? 'social'
                  : lower.contains('hindi') || lower.contains('tamil')
                      ? 'hindi'
                      : 'maths';
      final startTime = (s['startTime'] ?? '').toString();
      final endTime = (s['endTime'] ?? '').toString();
      return {
        'subject': subj,
        'date': (s['examDate'] ?? 'TBA').toString(),
        'time': startTime.isNotEmpty ? '$startTime - $endTime' : '10:00 AM',
        'iconType': iconType,
        'color': palette[entry.key % palette.length],
        'portion': (s['instructions'] ?? 'Full Syllabus').toString().isNotEmpty
            ? (s['instructions'] ?? 'Full Syllabus').toString()
            : 'Max Marks: ${s['maxMarks'] ?? 100}',
        'hall': (s['hallId'] ?? 'Main Hall').toString(),
      };
    }).toList();
  }

  Future<void> _handleRefresh() async {
    if (widget.state?.hasApiSession == true) {
      await _loadLiveExams();
    } else {
      await Future.delayed(const Duration(milliseconds: 600));
    }
    if (mounted) {
      setState(() {
        _refreshKey++;
      });
    }
  }

  void _showSubjectDetailModal(Map<String, dynamic> item) {
    HapticFeedback.lightImpact();
    showModalBottomSheet(
      context: context,
      isScrollControlled: true,
      backgroundColor: Colors.transparent,
      builder: (ctx) => Container(
        padding: EdgeInsets.fromLTRB(20.w, 16.h, 20.w, 32.h),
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
                  borderRadius: BorderRadius.circular(2.r),
                ),
              ),
            ),
            SizedBox(height: 18.h),

            // Subject Header
            Row(
              children: [
                _buildSubjectIconBadge(
                  iconType: item['iconType'] as String,
                  color: item['color'] as Color,
                  size: 40.w,
                ),
                SizedBox(width: 12.w),
                Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(
                      item['subject'] as String,
                      style: GoogleFonts.outfit(
                        fontSize: 19.sp,
                        fontWeight: FontWeight.w900,
                        color: const Color(0xFF0F172A),
                      ),
                    ),
                    Text(
                      'Exam Date: ${item['date']}',
                      style: GoogleFonts.outfit(
                        fontSize: 12.sp,
                        color: const Color(0xFF64748B),
                        fontWeight: FontWeight.w600,
                      ),
                    ),
                  ],
                ),
                const Spacer(),
                Container(
                  padding: EdgeInsets.symmetric(horizontal: 10.w, vertical: 4.h),
                  decoration: BoxDecoration(
                    color: const Color(0xFFEFF6FF),
                    borderRadius: BorderRadius.circular(10.r),
                  ),
                  child: Text(
                    '100 Marks',
                    style: GoogleFonts.outfit(
                      fontSize: 11.5.sp,
                      fontWeight: FontWeight.w800,
                      color: const Color(0xFF1D61E7),
                    ),
                  ),
                ),
              ],
            ),

            SizedBox(height: 18.h),

            // Timings & Hall Box
            Container(
              padding: EdgeInsets.all(12.w),
              decoration: BoxDecoration(
                color: const Color(0xFFF8FAFC),
                borderRadius: BorderRadius.circular(14.r),
                border: Border.all(color: const Color(0xFFE2E8F0)),
              ),
              child: Column(
                children: [
                  Row(
                    children: [
                      Icon(Icons.schedule_rounded, size: 16.sp, color: const Color(0xFF1D61E7)),
                      SizedBox(width: 8.w),
                      Text(
                        'Time: ${item['time']}',
                        style: GoogleFonts.outfit(
                          fontSize: 13.sp,
                          fontWeight: FontWeight.w700,
                          color: const Color(0xFF1E293B),
                        ),
                      ),
                    ],
                  ),
                  SizedBox(height: 8.h),
                  Row(
                    children: [
                      Icon(Icons.room_rounded, size: 16.sp, color: const Color(0xFF1D61E7)),
                      SizedBox(width: 8.w),
                      Text(
                        'Seating: ${item['hall']}',
                        style: GoogleFonts.outfit(
                          fontSize: 13.sp,
                          fontWeight: FontWeight.w700,
                          color: const Color(0xFF1E293B),
                        ),
                      ),
                    ],
                  ),
                ],
              ),
            ),

            SizedBox(height: 16.h),

            // Exam Syllabus / Portion
            Text(
              'Exam Portion / Syllabus',
              style: GoogleFonts.outfit(
                fontSize: 14.sp,
                fontWeight: FontWeight.w800,
                color: const Color(0xFF0F172A),
              ),
            ),
            SizedBox(height: 6.h),
            Container(
              width: double.infinity,
              padding: EdgeInsets.all(12.w),
              decoration: BoxDecoration(
                color: Colors.white,
                borderRadius: BorderRadius.circular(12.r),
                border: Border.all(color: const Color(0xFFE2E8F0)),
              ),
              child: Text(
                item['portion'] as String,
                style: GoogleFonts.outfit(
                  fontSize: 13.sp,
                  color: const Color(0xFF334155),
                  height: 1.45,
                ),
              ),
            ),

            SizedBox(height: 20.h),

            // Action Button
            SizedBox(
              width: double.infinity,
              height: 48.h,
              child: ElevatedButton(
                style: ElevatedButton.styleFrom(
                  backgroundColor: const Color(0xFF1D61E7),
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
          color: const Color(0xFF1D61E7),
          backgroundColor: Colors.white,
          onRefresh: _handleRefresh,
          child: SingleChildScrollView(
            physics: const AlwaysScrollableScrollPhysics(parent: BouncingScrollPhysics()),
            key: ValueKey(_refreshKey),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                // 1. Top Header with Back / Menu & JH SCHOOL Branding
                _buildTopHeader(context),

                // 2. Main Content Body (Screen 1 List OR Screen 2 Detail)
                Padding(
                  padding: EdgeInsets.fromLTRB(16.w, 16.h, 16.w, 32.h),
                  child: _currentView == 'detail'
                      ? _buildScreen2ExamDetail()
                      : _buildScreen1ExamsList(),
                ),
              ],
            ),
          ),
        ),
      ),
    );
  }

  // --- 1. Top Royal Blue Header with JH School Branding ---
  Widget _buildTopHeader(BuildContext context) {
    return Container(
      width: double.infinity,
      decoration: const BoxDecoration(
        color: Color(0xFF1D61E7),
        gradient: LinearGradient(
          colors: [
            Color(0xFF135ECC),
            Color(0xFF1D61E7),
            Color(0xFF2563EB),
          ],
          begin: Alignment.topCenter,
          end: Alignment.bottomCenter,
        ),
      ),
      child: SafeArea(
        bottom: false,
        child: Padding(
          padding: EdgeInsets.symmetric(horizontal: 16.w, vertical: 12.h),
          child: Row(
            mainAxisAlignment: MainAxisAlignment.spaceBetween,
            crossAxisAlignment: CrossAxisAlignment.center,
            children: [
              // Left Icon: Back Arrow to Previous Screen or Dashboard
              _InteractiveCard(
                onTap: () {
                  if (_currentView == 'detail') {
                    setState(() => _currentView = 'list');
                  } else {
                    if (widget.state != null) {
                      widget.state!.navigate('dashboard');
                    } else {
                      Navigator.of(context).maybePop();
                    }
                  }
                },
                child: Padding(
                  padding: EdgeInsets.all(4.w),
                  child: Icon(
                    Icons.arrow_back_rounded,
                    color: Colors.white,
                    size: 26.sp,
                  ),
                ),
              )
                  .animate()
                  .fadeIn(duration: 400.ms, curve: Curves.easeOut)
                  .slideX(begin: -0.2, end: 0, curve: Curves.easeOutBack),

              // Centered "JH SCHOOL" Title
              Text(
                'JH SCHOOL',
                style: GoogleFonts.outfit(
                  fontSize: 22.sp,
                  fontWeight: FontWeight.w900,
                  color: Colors.white,
                  letterSpacing: 0.8,
                ),
              )
                  .animate()
                  .fadeIn(duration: 450.ms, delay: 60.ms)
                  .scale(begin: const Offset(0.95, 0.95), end: const Offset(1, 1), curve: Curves.easeOutBack),

              // Notification Bell with Red Badge Dot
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
                child: Padding(
                  padding: EdgeInsets.all(4.w),
                  child: Stack(
                    clipBehavior: Clip.none,
                    children: [
                      Icon(
                        Icons.notifications_rounded,
                        color: Colors.white,
                        size: 27.sp,
                      ),
                      Positioned(
                        top: 1.h,
                        right: 2.w,
                        child: Container(
                          width: 9.5.w,
                          height: 9.5.w,
                          decoration: BoxDecoration(
                            color: const Color(0xFFEF4444),
                            shape: BoxShape.circle,
                            border: Border.all(color: const Color(0xFF1D61E7), width: 1.5),
                          ),
                        )
                            .animate(onPlay: (c) => c.repeat(reverse: true))
                            .scale(begin: const Offset(0.9, 0.9), end: const Offset(1.15, 1.15), duration: 1200.ms),
                      ),
                    ],
                  ),
                ),
              )
                  .animate()
                  .fadeIn(duration: 400.ms, curve: Curves.easeOut)
                  .slideX(begin: 0.2, end: 0, curve: Curves.easeOutBack),
            ],
          ),
        ),
      ),
    );
  }

  // ============================================================================
  // --- SCREEN 1: EXAMS LIST UI ---
  // ============================================================================
  Widget _buildScreen1ExamsList() {
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        // Section Header: EXAMS
        Row(
          children: [
            // Blue Circular Exam Document Badge
            Container(
              width: 44.w,
              height: 44.w,
              decoration: BoxDecoration(
                color: const Color(0xFFDBEAFE),
                shape: BoxShape.circle,
                border: Border.all(color: const Color(0xFFBFDBFE), width: 1.2),
              ),
              child: Center(
                child: Icon(
                  Icons.description_rounded,
                  color: const Color(0xFF1D61E7),
                  size: 24.sp,
                ),
              ),
            )
                .animate()
                .fadeIn(duration: 400.ms)
                .scale(begin: const Offset(0.8, 0.8), end: const Offset(1.0, 1.0), curve: Curves.easeOutBack),

            SizedBox(width: 12.w),

            // Title & Subtitle
            Expanded(
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text(
                    'EXAMS',
                    style: GoogleFonts.outfit(
                      fontSize: 20.sp,
                      fontWeight: FontWeight.w900,
                      color: const Color(0xFF0F172A),
                      letterSpacing: 0.5,
                    ),
                  ),
                  SizedBox(height: 2.h),
                  Text(
                    'Class III - B',
                    style: GoogleFonts.outfit(
                      fontSize: 13.5.sp,
                      fontWeight: FontWeight.w600,
                      color: const Color(0xFF64748B),
                    ),
                  ),
                ],
              ),
            ),
          ],
        ),

        SizedBox(height: 16.h),

        // Filter Pills: Upcoming | Ongoing | Completed
        _buildExamFilterPills(),

        SizedBox(height: 16.h),

        // List of Exam Cards
        for (final exam in (_apiLoaded
            ? _examList.where((e) => e['status'] == _activeFilter).toList()
            : _examList)) ...[
          _buildExamCard(exam),
          SizedBox(height: 12.h),
        ],
      ],
    );
  }

  Widget _buildExamFilterPills() {
    const filters = ['Upcoming', 'Ongoing', 'Completed'];

    return Row(
      children: filters.map((f) {
        final isSelected = _activeFilter == f;

        return Expanded(
          child: Padding(
            padding: EdgeInsets.symmetric(horizontal: 4.w),
            child: GestureDetector(
              onTap: () {
                setState(() => _activeFilter = f);
                HapticFeedback.selectionClick();
              },
              behavior: HitTestBehavior.opaque,
              child: AnimatedContainer(
                duration: const Duration(milliseconds: 220),
                padding: EdgeInsets.symmetric(vertical: 8.h),
                alignment: Alignment.center,
                decoration: BoxDecoration(
                  color: isSelected ? const Color(0xFF1D61E7) : const Color(0xFFEFF6FF),
                  borderRadius: BorderRadius.circular(12.r),
                  border: Border.all(
                    color: isSelected ? const Color(0xFF1D61E7) : const Color(0xFFDBEAFE),
                    width: 1.0,
                  ),
                  boxShadow: isSelected
                      ? [
                          BoxShadow(
                            color: const Color(0xFF1D61E7).withValues(alpha: 0.3),
                            blurRadius: 8,
                            offset: const Offset(0, 2),
                          ),
                        ]
                      : null,
                ),
                child: Text(
                  f,
                  style: GoogleFonts.outfit(
                    fontSize: 13.sp,
                    fontWeight: isSelected ? FontWeight.w800 : FontWeight.w700,
                    color: isSelected ? Colors.white : const Color(0xFF1E293B),
                  ),
                ),
              ),
            ),
          ),
        );
      }).toList(),
    );
  }

  Widget _buildExamCard(Map<String, dynamic> exam) {
    final title = exam['title'] as String;
    final dates = exam['dates'] as String;
    final scope = exam['scope'] as String;
    final status = exam['status'] as String;
    final badgeColor = exam['badgeColor'] as Color;

    return _InteractiveCard(
      onTap: () {
        setState(() {
          _selectedExam = exam;
          _applySchedulesForExam(exam);
          _currentView = 'detail';
        });
      },
      child: Container(
        padding: EdgeInsets.all(14.w),
        decoration: BoxDecoration(
          color: Colors.white,
          borderRadius: BorderRadius.circular(18.r),
          border: Border.all(color: const Color(0xFFE2E8F0), width: 1.2),
          boxShadow: [
            BoxShadow(
              color: const Color(0xFF0F172A).withValues(alpha: 0.04),
              blurRadius: 12,
              offset: const Offset(0, 3),
            ),
          ],
        ),
        child: Row(
          children: [
            // Colored Squircle Document Badge
            Container(
              width: 44.w,
              height: 44.w,
              decoration: BoxDecoration(
                color: badgeColor,
                borderRadius: BorderRadius.circular(14.r),
              ),
              child: Center(
                child: Icon(
                  Icons.description_rounded,
                  color: Colors.white,
                  size: 24.sp,
                ),
              ),
            ),

            SizedBox(width: 12.w),

            // Exam Info
            Expanded(
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text(
                    title,
                    style: GoogleFonts.outfit(
                      fontSize: 16.sp,
                      fontWeight: FontWeight.w800,
                      color: const Color(0xFF0F172A),
                    ),
                  ),
                  SizedBox(height: 3.h),
                  Row(
                    children: [
                      Icon(Icons.calendar_month_rounded, size: 14.sp, color: const Color(0xFF64748B)),
                      SizedBox(width: 4.w),
                      Flexible(
                        child: Text(
                          dates,
                          overflow: TextOverflow.ellipsis,
                          style: GoogleFonts.outfit(
                            fontSize: 12.sp,
                            fontWeight: FontWeight.w600,
                            color: const Color(0xFF64748B),
                          ),
                        ),
                      ),
                    ],
                  ),
                  SizedBox(height: 2.h),
                  Text(
                    scope,
                    style: GoogleFonts.outfit(
                      fontSize: 12.sp,
                      fontWeight: FontWeight.w600,
                      color: const Color(0xFF64748B),
                    ),
                  ),
                ],
              ),
            ),

            SizedBox(width: 8.w),

            // Status Badge (Upcoming)
            Container(
              padding: EdgeInsets.symmetric(horizontal: 10.w, vertical: 4.h),
              decoration: BoxDecoration(
                color: const Color(0xFFFFE4E6),
                borderRadius: BorderRadius.circular(12.r),
              ),
              child: Text(
                status,
                style: GoogleFonts.outfit(
                  fontSize: 11.5.sp,
                  fontWeight: FontWeight.w800,
                  color: const Color(0xFFE11D48),
                ),
              ),
            ),

            SizedBox(width: 6.w),

            // Chevron Right
            Icon(
              Icons.chevron_right_rounded,
              color: const Color(0xFF94A3B8),
              size: 22.sp,
            ),
          ],
        ),
      ),
    )
        .animate()
        .fadeIn(duration: 450.ms)
        .slideY(begin: 0.05, end: 0, curve: Curves.easeOutCubic);
  }

  // ============================================================================
  // --- SCREEN 2: EXAM DETAIL & SUBJECT SCHEDULE UI ---
  // ============================================================================
  Widget _buildScreen2ExamDetail() {
    final title = _selectedExam['title'] as String;
    final startDate = _selectedExam['startDate'] as String;
    final endDate = _selectedExam['endDate'] as String;
    final subjectCount = _selectedExam['subjectCount'] as int;
    final badgeColor = (_selectedExam['badgeColor'] as Color?) ?? const Color(0xFFEF4444);

    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        // 1. Exam Title Header
        Row(
          children: [
            Container(
              width: 44.w,
              height: 44.w,
              decoration: BoxDecoration(
                color: badgeColor,
                borderRadius: BorderRadius.circular(14.r),
              ),
              child: Center(
                child: Icon(
                  Icons.description_rounded,
                  color: Colors.white,
                  size: 24.sp,
                ),
              ),
            ),
            SizedBox(width: 12.w),
            Expanded(
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text(
                    title,
                    style: GoogleFonts.outfit(
                      fontSize: 20.sp,
                      fontWeight: FontWeight.w900,
                      color: const Color(0xFF0F172A),
                    ),
                  ),
                  SizedBox(height: 2.h),
                  Text(
                    'Class III - B',
                    style: GoogleFonts.outfit(
                      fontSize: 13.5.sp,
                      fontWeight: FontWeight.w600,
                      color: const Color(0xFF64748B),
                    ),
                  ),
                ],
              ),
            ),
          ],
        ),

        SizedBox(height: 16.h),

        // 2. 3 Metrics Card (Start Date | End Date | 5 Subjects)
        _buildExamMetricsCard(startDate: startDate, endDate: endDate, subjectsCount: subjectCount),

        SizedBox(height: 20.h),

        // 3. Subjects Header
        Text(
          'Subjects',
          style: GoogleFonts.outfit(
            fontSize: 18.sp,
            fontWeight: FontWeight.w900,
            color: const Color(0xFF0F172A),
          ),
        ),

        SizedBox(height: 12.h),

        // 4. List of 5 Subject Schedule Cards
        for (final item in _subjectSchedules) ...[
          _buildSubjectScheduleCard(item),
          SizedBox(height: 12.h),
        ],

        SizedBox(height: 12.h),

        // 5. Exam Instructions Card
        _buildExamInstructionsCard(),
      ],
    );
  }

  // --- 3 Summary Metrics Card (Start Date, End Date, 5 Subjects) ---
  Widget _buildExamMetricsCard({
    required String startDate,
    required String endDate,
    required int subjectsCount,
  }) {
    return Container(
      width: double.infinity,
      padding: EdgeInsets.symmetric(vertical: 14.h, horizontal: 8.w),
      decoration: BoxDecoration(
        color: Colors.white,
        borderRadius: BorderRadius.circular(18.r),
        border: Border.all(color: const Color(0xFFE2E8F0), width: 1.2),
        boxShadow: [
          BoxShadow(
            color: const Color(0xFF0F172A).withValues(alpha: 0.04),
            blurRadius: 12,
            offset: const Offset(0, 3),
          ),
        ],
      ),
      child: Row(
        children: [
          // Start Date
          Expanded(
            child: Column(
              children: [
                Icon(Icons.calendar_month_rounded, color: const Color(0xFF1D61E7), size: 20.sp),
                SizedBox(height: 4.h),
                Text(
                  startDate,
                  style: GoogleFonts.outfit(
                    fontSize: 13.5.sp,
                    fontWeight: FontWeight.w800,
                    color: const Color(0xFF0F172A),
                  ),
                ),
                SizedBox(height: 2.h),
                Text(
                  'Start Date',
                  style: GoogleFonts.outfit(
                    fontSize: 11.5.sp,
                    fontWeight: FontWeight.w600,
                    color: const Color(0xFF64748B),
                  ),
                ),
              ],
            ),
          ),

          // Divider 1
          Container(
            width: 1.0,
            height: 38.h,
            color: const Color(0xFFE2E8F0),
          ),

          // End Date
          Expanded(
            child: Column(
              children: [
                Icon(Icons.calendar_month_rounded, color: const Color(0xFF1D61E7), size: 20.sp),
                SizedBox(height: 4.h),
                Text(
                  endDate,
                  style: GoogleFonts.outfit(
                    fontSize: 13.5.sp,
                    fontWeight: FontWeight.w800,
                    color: const Color(0xFF0F172A),
                  ),
                ),
                SizedBox(height: 2.h),
                Text(
                  'End Date',
                  style: GoogleFonts.outfit(
                    fontSize: 11.5.sp,
                    fontWeight: FontWeight.w600,
                    color: const Color(0xFF64748B),
                  ),
                ),
              ],
            ),
          ),

          // Divider 2
          Container(
            width: 1.0,
            height: 38.h,
            color: const Color(0xFFE2E8F0),
          ),

          // Subjects Count
          Expanded(
            child: Column(
              children: [
                Icon(Icons.assignment_rounded, color: const Color(0xFF1D61E7), size: 20.sp),
                SizedBox(height: 4.h),
                Text(
                  '$subjectsCount',
                  style: GoogleFonts.outfit(
                    fontSize: 15.sp,
                    fontWeight: FontWeight.w900,
                    color: const Color(0xFF0F172A),
                  ),
                ),
                SizedBox(height: 2.h),
                Text(
                  'Subjects',
                  style: GoogleFonts.outfit(
                    fontSize: 11.5.sp,
                    fontWeight: FontWeight.w600,
                    color: const Color(0xFF64748B),
                  ),
                ),
              ],
            ),
          ),
        ],
      ),
    )
        .animate()
        .fadeIn(duration: 450.ms, delay: 100.ms)
        .scale(begin: const Offset(0.97, 0.97), end: const Offset(1, 1), curve: Curves.easeOutCubic);
  }

  // --- Subject Schedule Card ---
  Widget _buildSubjectScheduleCard(Map<String, dynamic> item) {
    final subject = item['subject'] as String;
    final date = item['date'] as String;
    final time = item['time'] as String;
    final iconType = item['iconType'] as String;
    final color = item['color'] as Color;

    return _InteractiveCard(
      onTap: () => _showSubjectDetailModal(item),
      child: Container(
        padding: EdgeInsets.symmetric(horizontal: 14.w, vertical: 12.h),
        decoration: BoxDecoration(
          color: Colors.white,
          borderRadius: BorderRadius.circular(18.r),
          border: Border.all(color: const Color(0xFFE2E8F0), width: 1.2),
          boxShadow: [
            BoxShadow(
              color: const Color(0xFF0F172A).withValues(alpha: 0.04),
              blurRadius: 10,
              offset: const Offset(0, 3),
            ),
          ],
        ),
        child: Row(
          children: [
            // Subject Squircle Icon Badge
            _buildSubjectIconBadge(iconType: iconType, color: color, size: 44.w),

            SizedBox(width: 14.w),

            // Subject Info
            Expanded(
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text(
                    subject,
                    style: GoogleFonts.outfit(
                      fontSize: 16.sp,
                      fontWeight: FontWeight.w800,
                      color: const Color(0xFF0F172A),
                    ),
                  ),
                  SizedBox(height: 4.h),
                  Row(
                    children: [
                      Icon(Icons.calendar_month_rounded, size: 14.sp, color: const Color(0xFF64748B)),
                      SizedBox(width: 4.w),
                      Text(
                        date,
                        style: GoogleFonts.outfit(
                          fontSize: 12.sp,
                          fontWeight: FontWeight.w600,
                          color: const Color(0xFF64748B),
                        ),
                      ),
                      SizedBox(width: 10.w),
                      Icon(Icons.schedule_rounded, size: 14.sp, color: const Color(0xFF64748B)),
                      SizedBox(width: 4.w),
                      Flexible(
                        child: Text(
                          time,
                          overflow: TextOverflow.ellipsis,
                          style: GoogleFonts.outfit(
                            fontSize: 12.sp,
                            fontWeight: FontWeight.w600,
                            color: const Color(0xFF64748B),
                          ),
                        ),
                      ),
                    ],
                  ),
                ],
              ),
            ),

            SizedBox(width: 6.w),

            // Chevron Right
            Icon(
              Icons.chevron_right_rounded,
              color: const Color(0xFF94A3B8),
              size: 22.sp,
            ),
          ],
        ),
      ),
    )
        .animate()
        .fadeIn(duration: 450.ms)
        .slideY(begin: 0.05, end: 0, curve: Curves.easeOutCubic);
  }

  // --- Exam Instructions Card ---
  Widget _buildExamInstructionsCard() {
    return Container(
      width: double.infinity,
      padding: EdgeInsets.all(14.w),
      decoration: BoxDecoration(
        color: const Color(0xFFEFF6FF),
        borderRadius: BorderRadius.circular(18.r),
        border: Border.all(color: const Color(0xFFDBEAFE), width: 1.2),
      ),
      child: Row(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          // Blue Circular Info Icon Badge
          Container(
            width: 34.w,
            height: 34.w,
            decoration: const BoxDecoration(
              color: Color(0xFF1D61E7),
              shape: BoxShape.circle,
            ),
            child: Center(
              child: Icon(
                Icons.info_rounded,
                color: Colors.white,
                size: 20.sp,
              ),
            ),
          ),
          SizedBox(width: 12.w),

          // Instructions List
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(
                  'Exam Instructions',
                  style: GoogleFonts.outfit(
                    fontSize: 14.5.sp,
                    fontWeight: FontWeight.w800,
                    color: const Color(0xFF1D61E7),
                  ),
                ),
                SizedBox(height: 6.h),
                _instructionBullet('Come to school on time.'),
                _instructionBullet('Bring your stationery.'),
                _instructionBullet('Follow the teacher\'s instructions.'),
                _instructionBullet('Maintain discipline during the exam.'),
              ],
            ),
          ),
        ],
      ),
    )
        .animate()
        .fadeIn(duration: 500.ms, delay: 200.ms)
        .slideY(begin: 0.08, end: 0, curve: Curves.easeOutCubic);
  }

  Widget _instructionBullet(String text) {
    return Padding(
      padding: EdgeInsets.only(bottom: 3.h),
      child: Row(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Text(
            '•  ',
            style: GoogleFonts.outfit(
              fontSize: 13.sp,
              fontWeight: FontWeight.w900,
              color: const Color(0xFF1D61E7),
            ),
          ),
          Expanded(
            child: Text(
              text,
              style: GoogleFonts.outfit(
                fontSize: 12.sp,
                color: const Color(0xFF475569),
                height: 1.35,
                fontWeight: FontWeight.w500,
              ),
            ),
          ),
        ],
      ),
    );
  }

  // --- Specialized Subject Icon Badge Helper ---
  Widget _buildSubjectIconBadge({
    required String iconType,
    required Color color,
    required double size,
  }) {
    if (iconType == 'maths') {
      return Container(
        width: size,
        height: size,
        decoration: BoxDecoration(
          gradient: const LinearGradient(
            colors: [Color(0xFFF87171), Color(0xFFEF4444)],
            begin: Alignment.topLeft,
            end: Alignment.bottomRight,
          ),
          borderRadius: BorderRadius.circular(14.r),
        ),
        child: Center(
          child: Column(
            mainAxisSize: MainAxisSize.min,
            children: [
              Row(
                mainAxisSize: MainAxisSize.min,
                children: [
                  Text('+', style: GoogleFonts.outfit(fontSize: (size * 0.32).sp, fontWeight: FontWeight.w900, color: Colors.white, height: 1.0)),
                  SizedBox(width: 3.w),
                  Text('−', style: GoogleFonts.outfit(fontSize: (size * 0.32).sp, fontWeight: FontWeight.w900, color: Colors.white, height: 1.0)),
                ],
              ),
              Row(
                mainAxisSize: MainAxisSize.min,
                children: [
                  Text('×', style: GoogleFonts.outfit(fontSize: (size * 0.30).sp, fontWeight: FontWeight.w900, color: Colors.white, height: 1.0)),
                  SizedBox(width: 3.w),
                  Text('=', style: GoogleFonts.outfit(fontSize: (size * 0.30).sp, fontWeight: FontWeight.w900, color: Colors.white, height: 1.0)),
                ],
              ),
            ],
          ),
        ),
      );
    }

    if (iconType == 'hindi') {
      return Container(
        width: size,
        height: size,
        decoration: BoxDecoration(
          color: color,
          borderRadius: BorderRadius.circular(14.r),
        ),
        child: Center(
          child: Text(
            'अ',
            style: TextStyle(
              fontSize: (size * 0.52).sp,
              fontWeight: FontWeight.w900,
              color: Colors.white,
              height: 1.1,
            ),
          ),
        ),
      );
    }

    IconData icon;
    switch (iconType) {
      case 'science':
        icon = Icons.science_rounded;
        break;
      case 'english':
        icon = Icons.menu_book_rounded;
        break;
      case 'social':
        icon = Icons.public_rounded;
        break;
      default:
        icon = Icons.assignment_rounded;
    }

    return Container(
      width: size,
      height: size,
      decoration: BoxDecoration(
        color: color,
        borderRadius: BorderRadius.circular(14.r),
      ),
      child: Center(
        child: Icon(icon, color: Colors.white, size: (size * 0.52).sp),
      ),
    );
  }
}

// ============================================================================
// --- TACTILE INTERACTIVE CARD HELPER ---
// ============================================================================
class _InteractiveCard extends StatefulWidget {
  final Widget child;
  final VoidCallback onTap;

  const _InteractiveCard({
    required this.child,
    required this.onTap,
  });

  @override
  State<_InteractiveCard> createState() => _InteractiveCardState();
}

class _InteractiveCardState extends State<_InteractiveCard> {
  bool _isPressed = false;

  @override
  Widget build(BuildContext context) {
    return GestureDetector(
      onTapDown: (_) {
        setState(() => _isPressed = true);
        HapticFeedback.lightImpact();
      },
      onTapUp: (_) {
        setState(() => _isPressed = false);
        widget.onTap();
      },
      onTapCancel: () => setState(() => _isPressed = false),
      behavior: HitTestBehavior.opaque,
      child: AnimatedScale(
        scale: _isPressed ? 0.96 : 1.0,
        duration: const Duration(milliseconds: 140),
        curve: Curves.easeOutCubic,
        child: widget.child,
      ),
    );
  }
}
