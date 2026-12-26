import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:flutter_animate/flutter_animate.dart';
import 'package:flutter_screenutil/flutter_screenutil.dart';
import 'package:google_fonts/google_fonts.dart';
import 'package:jhschool/models/models.dart';
import 'package:jhschool/state/app_state.dart';
import 'package:jhschool/widgets/notification_sheet.dart';

enum ResultTab { annual, term }

class ExamResultsScreen extends StatefulWidget {
  final AppState? state;

  const ExamResultsScreen({super.key, this.state});

  @override
  State<ExamResultsScreen> createState() => _ExamResultsScreenState();
}

class _ExamResultsScreenState extends State<ExamResultsScreen> {
  ResultTab _activeTab = ResultTab.annual;
  String _selectedTerm = 'Term – II (2025 – 2026)';
  int _selectedStudentIndex = 0;
  bool _isLockedByAdmin = false;
  String _totalMarksText = '500';
  String _scoredMarksText = '461';
  String _percentageText = '92.2%';
  String _overallGrade = 'A+';
  String _prevExamName = 'Term – I (2025 – 2026)';
  String _prevPercentageText = '88.4%';
  double? _overallDelta = 3.8;
  List<Map<String, dynamic>> _liveExamBuckets = const [];

  List<String> _termOptions = [
    'Term – II (2025 – 2026)',
    'Term – I (2025 – 2026)',
    'Mid-Term (2025 – 2026)',
    'Annual Exam (2024 – 2025)',
  ];

  // Annual Examination Cards (Mockup 1)
  List<Map<String, dynamic>> _annualResults = [
    {
      'title': 'Annual Examination',
      'class': 'Class 10',
      'year': '2024 – 2025',
      'status': 'Pass',
      'grade': 'A+',
      'percentage': '96%',
      'prevPercentage': '91.5%',
      'prevExam': 'Half Yearly',
      'delta': 4.5,
      'name': 'Arun K',
      'roll': '014',
      'gradeColor': const Color(0xFF1D4ED8),
      'gradeBg': const Color(0xFFDBEAFE),
      'avatarBg': const Color(0xFFDBEAFE),
      'avatarIcon': Icons.face_rounded,
      'avatarColor': const Color(0xFF1D4ED8),
      'gender': 'boy',
    },
    {
      'title': 'Annual Examination',
      'class': 'Class 9',
      'year': '2024 – 2025',
      'status': 'Pass',
      'grade': 'A',
      'percentage': '92%',
      'prevPercentage': '89.0%',
      'prevExam': 'Half Yearly',
      'delta': 3.0,
      'name': 'Priya S',
      'roll': '022',
      'gradeColor': const Color(0xFFDC2626),
      'gradeBg': const Color(0xFFFEE2E2),
      'avatarBg': const Color(0xFFFCE7F3),
      'avatarIcon': Icons.face_3_rounded,
      'avatarColor': const Color(0xFFDB2777),
      'gender': 'girl',
    },
    {
      'title': 'Annual Examination',
      'class': 'Class 8',
      'year': '2024 – 2025',
      'status': 'Pass',
      'grade': 'A',
      'percentage': '90%',
      'prevPercentage': '91.5%',
      'prevExam': 'Half Yearly',
      'delta': -1.5,
      'name': 'Karthik R',
      'roll': '008',
      'gradeColor': const Color(0xFF16A34A),
      'gradeBg': const Color(0xFFDCFCE7),
      'avatarBg': const Color(0xFFDCFCE7),
      'avatarIcon': Icons.face_4_rounded,
      'avatarColor': const Color(0xFF16A34A),
      'gender': 'boy_glasses',
    },
    {
      'title': 'Annual Examination',
      'class': 'Class 7',
      'year': '2024 – 2025',
      'status': 'Pass',
      'grade': 'A',
      'percentage': '88.0%',
      'prevPercentage': '84.0%',
      'prevExam': 'Half Yearly',
      'delta': 4.0,
      'name': 'Ananya M',
      'roll': '019',
      'gradeColor': const Color(0xFFD97706),
      'gradeBg': const Color(0xFFFEF3C7),
      'avatarBg': const Color(0xFFFEF3C7),
      'avatarIcon': Icons.face_2_rounded,
      'avatarColor': const Color(0xFFD97706),
      'gender': 'girl_pigtails',
    },
    {
      'title': 'Annual Examination',
      'class': 'Class 6',
      'year': '2024 – 2025',
      'status': 'Pass',
      'grade': 'B+',
      'percentage': '85.0%',
      'prevPercentage': '82.0%',
      'prevExam': 'Half Yearly',
      'delta': 3.0,
      'name': 'Rahul V',
      'roll': '031',
      'gradeColor': const Color(0xFF7C3AED),
      'gradeBg': const Color(0xFFF3E8FF),
      'avatarBg': const Color(0xFFEDE9FE),
      'avatarIcon': Icons.face_6_rounded,
      'avatarColor': const Color(0xFF7C3AED),
      'gender': 'boy_tie',
    },
  ];

  // Subject Wise Marks for Term Result (Mockup 2)
  List<Map<String, dynamic>> _subjectMarks = [
    {
      'subject': 'English',
      'icon': Icons.menu_book_rounded,
      'iconColor': const Color(0xFF2563EB),
      'maxMarks': 100,
      'scored': 96,
      'pct': 96.0,
      'prevPct': 90.0,
      'prevExam': 'Term – I',
      'delta': 6.0,
      'grade': 'A+',
    },
    {
      'subject': 'Maths',
      'icon': Icons.calculate_rounded,
      'iconColor': const Color(0xFF2563EB),
      'maxMarks': 100,
      'scored': 92,
      'pct': 92.0,
      'prevPct': 86.0,
      'prevExam': 'Term – I',
      'delta': 6.0,
      'grade': 'A+',
    },
    {
      'subject': 'Science',
      'icon': Icons.science_rounded,
      'iconColor': const Color(0xFF2563EB),
      'maxMarks': 100,
      'scored': 90,
      'pct': 90.0,
      'prevPct': 92.0,
      'prevExam': 'Term – I',
      'delta': -2.0,
      'grade': 'A',
    },
    {
      'subject': 'Social Science',
      'icon': Icons.groups_rounded,
      'iconColor': const Color(0xFF2563EB),
      'maxMarks': 100,
      'scored': 88,
      'pct': 88.0,
      'prevPct': 84.0,
      'prevExam': 'Term – I',
      'delta': 4.0,
      'grade': 'A',
    },
    {
      'subject': 'Art & Craft',
      'icon': Icons.palette_rounded,
      'iconColor': const Color(0xFF2563EB),
      'maxMarks': 100,
      'scored': 95,
      'pct': 95.0,
      'prevPct': 90.0,
      'prevExam': 'Term – I',
      'delta': 5.0,
      'grade': 'A+',
    },
  ];

  @override
  void initState() {
    super.initState();
    _loadLiveResults();
  }

  String _gradeForPct(double pct, List<Map<String, dynamic>> ranges) {
    for (final r in ranges) {
      final min = (r['min'] as num?)?.toDouble() ?? 0;
      final max = (r['max'] as num?)?.toDouble() ?? 100;
      if (pct >= min && pct <= max) {
        return (r['gradeName'] ?? 'A').toString();
      }
    }
    if (pct >= 90) return 'A+';
    if (pct >= 80) return 'A';
    if (pct >= 70) return 'B+';
    return 'B';
  }

  IconData _subjectIcon(String subj) {
    final s = subj.toLowerCase();
    if (s.contains('math')) return Icons.calculate_rounded;
    if (s.contains('science') || s.contains('evs')) return Icons.science_rounded;
    if (s.contains('social')) return Icons.groups_rounded;
    if (s.contains('art')) return Icons.palette_rounded;
    return Icons.menu_book_rounded;
  }

  String _fmtCompactPct(double pct) {
    return (pct - pct.roundToDouble()).abs() < 0.05
        ? '${pct.round()}%'
        : '${pct.toStringAsFixed(1)}%';
  }

  Future<void> _loadLiveResults() async {
    final state = widget.state;
    if (state == null || !state.hasApiSession) return;
    try {
      final boot = await state.studentService.fetchExamBootstrap();
      if (!mounted) return;
      if (!boot.reportCardPublished) {
        setState(() {
          _isLockedByAdmin = true;
          _liveExamBuckets = const [];
          _annualResults = const [];
          _subjectMarks = const [];
          _selectedStudentIndex = 0;
          _totalMarksText = '0';
          _scoredMarksText = '0';
          _percentageText = '0%';
          _overallGrade = '-';
          _prevExamName = '';
          _prevPercentageText = '';
          _overallDelta = null;
        });
        return;
      }
      final studentId = state.authUser?.studentId;
      var entries = studentId != null && studentId.isNotEmpty
          ? boot.marksEntries
              .where((m) => (m['studentId'] ?? '').toString() == studentId)
              .toList()
          : <Map<String, dynamic>>[];
      if (entries.isEmpty && boot.marksEntries.isNotEmpty) {
        final firstStu = (boot.marksEntries.first['studentId'] ?? '').toString();
        entries = boot.marksEntries
            .where((m) => (m['studentId'] ?? '').toString() == firstStu)
            .toList();
      }

      final activeStudentId = (entries.firstOrNull?['studentId'] ?? '').toString();
      final studentSummaries = boot.examSummaries
          .where((s) => (s['studentId'] ?? '').toString() == activeStudentId)
          .toList();

      final groupedByExam = <String, List<Map<String, dynamic>>>{};
      for (final m in entries) {
        final exId = (m['examId'] ?? '').toString();
        groupedByExam.putIfAbsent(exId, () => <Map<String, dynamic>>[]).add(m);
      }

      final builtBuckets = <Map<String, dynamic>>[];
      if (groupedByExam.isNotEmpty) {
        final orderedExamIds = studentSummaries.isNotEmpty
            ? studentSummaries.map((s) => (s['examId'] ?? '').toString()).toList()
            : groupedByExam.keys.toList();
        for (final exId in orderedExamIds) {
          final exEntries = groupedByExam[exId] ?? const [];
          if (exEntries.isEmpty) continue;
          final sum = studentSummaries.cast<Map<String, dynamic>?>().firstWhere(
                (s) => (s?['examId'] ?? '').toString() == exId,
                orElse: () => null,
              );
          final firstM = exEntries.first;
          final examName = (sum?['examName'] ?? firstM['examName'] ?? exId).toString();
          final academicYear = (sum?['academicYear'] ?? firstM['academicYear'] ?? '2026-2027').toString();
          final label = academicYear.isNotEmpty ? '$examName ($academicYear)' : examName;

          double totalMax = 0;
          double totalScored = 0;
          final subjectRows = exEntries.map((m) {
            final maxMarks = (m['maxMarks'] as num?)?.toDouble() ?? 100.0;
            final scored = (m['obtainedMarks'] as num?)?.toDouble() ?? 0.0;
            totalMax += maxMarks;
            totalScored += scored;
            final pct = (m['percentage'] as num?)?.toDouble() ??
                (maxMarks > 0 ? (scored / maxMarks) * 100 : 0.0);
            final prevPct = (m['previousPercentage'] as num?)?.toDouble();
            final delta = (m['percentageDelta'] as num?)?.toDouble();
            return {
              'subject': (m['subject'] ?? 'Subject').toString(),
              'icon': _subjectIcon((m['subject'] ?? '').toString()),
              'iconColor': const Color(0xFF2563EB),
              'maxMarks': maxMarks.round(),
              'scored': scored.round(),
              'pct': double.parse(pct.toStringAsFixed(1)),
              'prevPct': prevPct != null ? double.parse(prevPct.toStringAsFixed(1)) : null,
              'prevExam': (m['previousExamName'] ?? '').toString(),
              'delta': delta != null ? double.parse(delta.toStringAsFixed(1)) : null,
              'grade': _gradeForPct(pct, boot.gradeRanges),
            };
          }).toList();

          final pct = (sum?['percentage'] as num?)?.toDouble() ??
              (totalMax > 0 ? (totalScored / totalMax) * 100 : 0.0);
          final prevPct = (sum?['previousPercentage'] as num?)?.toDouble();
          final delta = (sum?['percentageDelta'] as num?)?.toDouble();

          builtBuckets.add({
            'examId': exId,
            'label': label,
            'title': examName,
            'year': academicYear.isNotEmpty ? academicYear : '2026-2027',
            'totalMax': totalMax.round(),
            'totalScored': totalScored.round(),
            'pct': double.parse(pct.toStringAsFixed(1)),
            'prevExam': (sum?['previousExamName'] ?? '').toString(),
            'prevPct': prevPct != null ? double.parse(prevPct.toStringAsFixed(1)) : null,
            'delta': delta != null ? double.parse(delta.toStringAsFixed(1)) : null,
            'grade': _gradeForPct(pct, boot.gradeRanges),
            'subjects': subjectRows,
          });
        }
      }

      setState(() {
        _isLockedByAdmin = false;
        _selectedStudentIndex = 0;
        if (builtBuckets.isNotEmpty) {
          final latestFirst = builtBuckets.reversed.toList();
          _liveExamBuckets = latestFirst;
          _termOptions = latestFirst.map((b) => b['label'].toString()).toList();
          _applyExamBucket(latestFirst.first, state);
          final tpl = _annualResults.isNotEmpty
              ? _annualResults.first
              : <String, dynamic>{
                  'status': 'Pass',
                  'class': 'Class',
                  'gradeColor': const Color(0xFF1D4ED8),
                  'gradeBg': const Color(0xFFDBEAFE),
                  'avatarBg': const Color(0xFFDBEAFE),
                  'avatarIcon': Icons.face_rounded,
                  'avatarColor': const Color(0xFF1D4ED8),
                  'gender': 'boy',
                };
          final curUser = state.currentUser;
          final resolvedClass = curUser is StudentProfile && curUser.className.isNotEmpty
              ? curUser.className
              : (curUser is TeacherProfile ? curUser.classAssigned : (tpl['class'] ?? 'Class').toString());
          final resolvedName = curUser is StudentProfile
              ? curUser.name
              : (state.authUser?.displayName ?? 'Student');
          final resolvedRoll = curUser is StudentProfile
              ? curUser.rollNo.toString().padLeft(3, '0')
              : '001';
          _annualResults = latestFirst.map((b) {
            return {
              ...tpl,
              'title': b['title'].toString(),
              'class': resolvedClass,
              'year': b['year'].toString(),
              'name': resolvedName,
              'roll': resolvedRoll,
              'grade': b['grade'].toString(),
              'percentage': _fmtCompactPct(b['pct'] as double),
              'prevPercentage': b['prevPct'] != null
                  ? _fmtCompactPct(b['prevPct'] as double)
                  : null,
              'prevExam': (b['prevExam'] ?? '').toString(),
              'delta': b['delta'],
            };
          }).toList();
        } else {
          _liveExamBuckets = const [];
          _annualResults = const [];
          _subjectMarks = const [];
          _termOptions = boot.examTerms.isNotEmpty
              ? boot.examTerms
                  .map((t) => '${t['name'] ?? 'Term'} (${t['academicYear'] ?? '2026-2027'})')
                  .toList()
              : const [];
          _selectedTerm = _termOptions.isNotEmpty ? _termOptions.first : 'No Exams';
        }
      });
    } catch (_) {
      // Keep mock fallback on error.
    }
  }

  void _applyExamBucket(Map<String, dynamic> bucket, [AppState? state]) {
    _selectedTerm = bucket['label'].toString();
    _subjectMarks = List<Map<String, dynamic>>.from(bucket['subjects'] as List);
    _totalMarksText = '${bucket['totalMax']}';
    _scoredMarksText = '${bucket['totalScored']}';
    final pct = (bucket['pct'] as double);
    _percentageText = '${pct.toStringAsFixed(1)}%';
    _overallGrade = bucket['grade'].toString();
    _prevExamName = (bucket['prevExam'] ?? '').toString();
    final prevPct = bucket['prevPct'] as double?;
    _prevPercentageText = prevPct != null ? '${prevPct.toStringAsFixed(1)}%' : 'First Exam';
    _overallDelta = bucket['delta'] as double?;
  }

  void _showTermSelector() {
    showModalBottomSheet(
      context: context,
      backgroundColor: Colors.white,
      shape: RoundedRectangleBorder(
        borderRadius: BorderRadius.vertical(top: Radius.circular(24.r)),
      ),
      builder: (ctx) => SafeArea(
        child: Padding(
          padding: EdgeInsets.symmetric(vertical: 16.h, horizontal: 20.w),
          child: Column(
            mainAxisSize: MainAxisSize.min,
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Center(
                child: Container(
                  width: 40.w,
                  height: 4.h,
                  decoration: BoxDecoration(
                    color: const Color(0xFFCBD5E1),
                    borderRadius: BorderRadius.circular(10.r),
                  ),
                ),
              ),
              SizedBox(height: 16.h),
              Text(
                'Select Examination Term',
                style: GoogleFonts.inter(
                  fontSize: 17.sp,
                  fontWeight: FontWeight.w800,
                  color: const Color(0xFF0F172A),
                ),
              ),
              SizedBox(height: 12.h),
              ..._termOptions.map(
                (term) => ListTile(
                  contentPadding: EdgeInsets.zero,
                  leading: Container(
                    padding: EdgeInsets.all(8.w),
                    decoration: BoxDecoration(
                      color: const Color(0xFFDBEAFE),
                      borderRadius: BorderRadius.circular(10.r),
                    ),
                    child: Icon(Icons.calendar_month_rounded,
                        color: const Color(0xFF1D4ED8), size: 18.sp),
                  ),
                  title: Text(
                    term,
                    style: GoogleFonts.inter(
                      fontSize: 14.5.sp,
                      fontWeight: term == _selectedTerm
                          ? FontWeight.w800
                          : FontWeight.w500,
                      color: term == _selectedTerm
                          ? const Color(0xFF1D4ED8)
                          : const Color(0xFF1E293B),
                    ),
                  ),
                  trailing: term == _selectedTerm
                      ? const Icon(Icons.check_circle_rounded,
                          color: Color(0xFF1D4ED8))
                      : null,
                  onTap: () {
                    setState(() {
                      _selectedTerm = term;
                      final match = _liveExamBuckets
                          .cast<Map<String, dynamic>?>()
                          .firstWhere((b) => b?['label'] == term, orElse: () => null);
                      if (match != null) {
                        _applyExamBucket(match, widget.state);
                      }
                    });
                    Navigator.pop(ctx);
                  },
                ),
              ),
            ],
          ),
        ),
      ),
    );
  }

  void _downloadResult() {
    if (_annualResults.isEmpty) return;
    final idx = _selectedStudentIndex.clamp(0, _annualResults.length - 1);
    HapticFeedback.mediumImpact();
    ScaffoldMessenger.of(context).showSnackBar(
      SnackBar(
        content: Text(
          'Mark sheet for ${_annualResults[idx]['name']} downloaded successfully!',
        ),
        behavior: SnackBarBehavior.floating,
        backgroundColor: const Color(0xFF16A34A),
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    return PopScope(
      canPop: _activeTab == ResultTab.annual,
      onPopInvokedWithResult: (didPop, result) {
        if (didPop) return;
        if (_activeTab == ResultTab.term) {
          setState(() => _activeTab = ResultTab.annual);
        }
      },
      child: AnnotatedRegion<SystemUiOverlayStyle>(
        value: SystemUiOverlayStyle.light,
        child: Scaffold(
          backgroundColor: const Color(0xFFF1F5F9),
          body: Column(
            children: [
              // Top Royal Blue Wave Header
              _buildHeroHeader(),

              // Screen Body (Annual Result list OR Term Result detail)
              Expanded(
                child: AnimatedSwitcher(
                  duration: const Duration(milliseconds: 250),
                  switchInCurve: Curves.easeOutCubic,
                  switchOutCurve: Curves.easeInCubic,
                  child: _activeTab == ResultTab.annual
                      ? _buildAnnualResultView()
                      : _buildTermResultView(),
                ),
              ),
            ],
          ),
        ),
      ),
    );
  }

  // -------------------------------------------------------------
  // TOP ROYAL BLUE HERO HEADER
  // -------------------------------------------------------------
  Widget _buildHeroHeader() {
    return Container(
      decoration: const BoxDecoration(
        gradient: LinearGradient(
          colors: [
            Color(0xFF0D5BB5),
            Color(0xFF1D4ED8),
            Color(0xFF2563EB),
          ],
          begin: Alignment.topLeft,
          end: Alignment.bottomRight,
        ),
      ),
      child: SafeArea(
        bottom: false,
        child: Padding(
          padding: EdgeInsets.fromLTRB(16.w, 8.h, 16.w, 18.h),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              // Top Bar: Hamburger, Crest, Notification Bell
              Row(
                mainAxisAlignment: MainAxisAlignment.spaceBetween,
                children: [
                  Material(
                    color: Colors.transparent,
                    child: InkWell(
                      onTap: () {
                        HapticFeedback.lightImpact();
                        Scaffold.of(context).openDrawer();
                      },
                      borderRadius: BorderRadius.circular(10.r),
                      child: Padding(
                        padding: EdgeInsets.all(4.w),
                        child: Icon(Icons.menu_rounded,
                            color: Colors.white, size: 26.sp),
                      ),
                    ),
                  ),

                  // Center: School Crest & Portal Title
                  Row(
                    mainAxisSize: MainAxisSize.min,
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
                            size: 20.sp,
                          ),
                        ),
                      ),
                      SizedBox(width: 8.w),
                      Column(
                        mainAxisSize: MainAxisSize.min,
                        children: [
                          Text(
                            widget.state?.selectedInstitution.name ??
                                'JH SCHOOL',
                            style: GoogleFonts.inter(
                              color: Colors.white,
                              fontSize: 17.sp,
                              fontWeight: FontWeight.w900,
                              letterSpacing: 0.5,
                            ),
                          ),
                          Text(
                            'Student Portal',
                            style: GoogleFonts.inter(
                              color: Colors.white.withValues(alpha: 0.88),
                              fontSize: 11.sp,
                              fontWeight: FontWeight.w600,
                            ),
                          ),
                        ],
                      ),
                    ],
                  ),

                  // Right: Notification Bell with Red Badge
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
                      borderRadius: BorderRadius.circular(10.r),
                      child: Padding(
                        padding: EdgeInsets.all(4.w),
                        child: Stack(
                          clipBehavior: Clip.none,
                          children: [
                            Icon(Icons.notifications_rounded,
                                color: Colors.white, size: 26.sp),
                            Positioned(
                              top: 1,
                              right: 1,
                              child: Container(
                                width: 9.w,
                                height: 9.w,
                                decoration: BoxDecoration(
                                  color: const Color(0xFFEF4444),
                                  shape: BoxShape.circle,
                                  border: Border.all(
                                      color: Colors.white, width: 1.5),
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

              SizedBox(height: 14.h),

              // Hero Content Row: Icon + Title/Subtitle + 3D Illustration
              Row(
                crossAxisAlignment: CrossAxisAlignment.center,
                children: [
                  // Left White Icon Card
                  Container(
                    width: 48.w,
                    height: 48.w,
                    decoration: BoxDecoration(
                      color: Colors.white,
                      borderRadius: BorderRadius.circular(16.r),
                      boxShadow: const [
                        BoxShadow(
                          color: Colors.black26,
                          blurRadius: 8,
                          offset: Offset(0, 3),
                        ),
                      ],
                    ),
                    child: Center(
                      child: Icon(
                        _activeTab == ResultTab.annual
                            ? Icons.bar_chart_rounded
                            : Icons.emoji_events_rounded,
                        color: _activeTab == ResultTab.annual
                            ? const Color(0xFF1D4ED8)
                            : const Color(0xFFF59E0B),
                        size: 28.sp,
                      ),
                    ),
                  ),

                  SizedBox(width: 12.w),

                  Expanded(
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Text(
                          _activeTab == ResultTab.annual
                              ? 'Results'
                              : 'Term Result',
                          style: GoogleFonts.inter(
                            fontSize: 22.sp,
                            fontWeight: FontWeight.w900,
                            color: Colors.white,
                          ),
                        ),
                        SizedBox(height: 3.h),
                        Text(
                          _activeTab == ResultTab.annual
                              ? 'Check your academic\nperformance'
                              : 'View your term examination\nmarks and performance',
                          style: GoogleFonts.inter(
                            fontSize: 11.5.sp,
                            color: Colors.white.withValues(alpha: 0.88),
                            height: 1.3,
                            fontWeight: FontWeight.w500,
                          ),
                        ),
                      ],
                    ),
                  ),

                  // Right 3D Illustration Graphic
                  _activeTab == ResultTab.annual
                      ? _build3DTrophyWithBooks()
                      : _build3DTermResultSheet(),
                ],
              ),
            ],
          ),
        ),
      ),
    );
  }

  // -------------------------------------------------------------
  // 3D TROPHY ON BOOKS ILLUSTRATION (Screen 1 Mockup)
  // -------------------------------------------------------------
  Widget _build3DTrophyWithBooks() {
    return SizedBox(
      width: 120.w,
      height: 98.h,
      child: Stack(
        alignment: Alignment.center,
        clipBehavior: Clip.none,
        children: [
          // Laurel wreath branches on sides
          Positioned(
            left: 2.w,
            top: 14.h,
            child: Icon(Icons.eco_rounded,
                color: const Color(0xFFFDE047), size: 26.sp),
          ),
          Positioned(
            right: 2.w,
            top: 14.h,
            child: Transform.flip(
              flipX: true,
              child: Icon(Icons.eco_rounded,
                  color: const Color(0xFFFDE047), size: 26.sp),
            ),
          ),

          // Bottom Stack of 2 Books
          Positioned(
            bottom: 2.h,
            child: Container(
              width: 82.w,
              height: 12.h,
              decoration: BoxDecoration(
                color: const Color(0xFFDC2626), // Red book
                borderRadius: BorderRadius.circular(3.r),
                boxShadow: const [
                  BoxShadow(
                    color: Colors.black26,
                    blurRadius: 4,
                    offset: Offset(0, 2),
                  ),
                ],
              ),
              child: Row(
                children: [
                  Container(
                    width: 6.w,
                    height: 12.h,
                    color: const Color(0xFFB91C1C),
                  ),
                  const Spacer(),
                  Container(width: 4.w, color: Colors.white70),
                  SizedBox(width: 3.w),
                ],
              ),
            ),
          ),
          Positioned(
            bottom: 12.h,
            child: Container(
              width: 78.w,
              height: 12.h,
              decoration: BoxDecoration(
                color: const Color(0xFF2563EB), // Blue book
                borderRadius: BorderRadius.circular(3.r),
                boxShadow: const [
                  BoxShadow(
                    color: Colors.black26,
                    blurRadius: 4,
                    offset: Offset(0, 2),
                  ),
                ],
              ),
              child: Row(
                children: [
                  Container(
                    width: 6.w,
                    height: 12.h,
                    color: const Color(0xFF1D4ED8),
                  ),
                  const Spacer(),
                  Container(width: 4.w, color: Colors.white70),
                  SizedBox(width: 3.w),
                ],
              ),
            ),
          ),

          // Golden Trophy Cup
          Positioned(
            bottom: 20.h,
            child: Container(
              width: 58.w,
              height: 58.h,
              decoration: BoxDecoration(
                gradient: const RadialGradient(
                  colors: [
                    Color(0xFFFEF08A),
                    Color(0xFFFBBF24),
                    Color(0xFFD97706),
                  ],
                  center: Alignment(-0.2, -0.3),
                  radius: 0.85,
                ),
                shape: BoxShape.circle,
                boxShadow: const [
                  BoxShadow(
                    color: Colors.black26,
                    blurRadius: 8,
                    offset: Offset(0, 3),
                  ),
                ],
              ),
              child: Center(
                child: Icon(Icons.star_rounded,
                    color: Colors.white, size: 28.sp),
              ),
            ),
          ),

          // Trophy base stand
          Positioned(
            bottom: 20.h,
            child: Container(
              width: 24.w,
              height: 8.h,
              decoration: BoxDecoration(
                color: const Color(0xFFB45309),
                borderRadius: BorderRadius.circular(2.r),
              ),
            ),
          ),
        ],
      ),
    );
  }

  // -------------------------------------------------------------
  // 3D TERM RESULT SHEET ILLUSTRATION (Screen 2 Mockup)
  // -------------------------------------------------------------
  Widget _build3DTermResultSheet() {
    return SizedBox(
      width: 120.w,
      height: 98.h,
      child: Stack(
        alignment: Alignment.center,
        clipBehavior: Clip.none,
        children: [
          // Laurel wreath branch
          Positioned(
            right: 0,
            top: 8.h,
            child: Icon(Icons.eco_rounded,
                color: const Color(0xFFFDE047), size: 24.sp),
          ),
          Positioned(
            left: 2.w,
            top: 24.h,
            child: Icon(Icons.eco_rounded,
                color: const Color(0xFF84CC16), size: 22.sp),
          ),

          // Stack of 2 books at bottom
          Positioned(
            bottom: 2.h,
            child: Container(
              width: 76.w,
              height: 11.h,
              decoration: BoxDecoration(
                color: const Color(0xFFEC4899),
                borderRadius: BorderRadius.circular(3.r),
              ),
            ),
          ),
          Positioned(
            bottom: 11.h,
            child: Container(
              width: 72.w,
              height: 11.h,
              decoration: BoxDecoration(
                color: const Color(0xFF84CC16),
                borderRadius: BorderRadius.circular(3.r),
              ),
            ),
          ),

          // Main White Report Sheet Paper
          Positioned(
            bottom: 16.h,
            child: Container(
              width: 72.w,
              height: 72.h,
              padding: EdgeInsets.all(6.w),
              decoration: BoxDecoration(
                color: Colors.white,
                borderRadius: BorderRadius.circular(8.r),
                border: Border.all(color: const Color(0xFFE2E8F0)),
                boxShadow: const [
                  BoxShadow(
                    color: Colors.black26,
                    blurRadius: 8,
                    offset: Offset(0, 3),
                  ),
                ],
              ),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Center(
                    child: Text(
                      'TERM RESULT',
                      style: GoogleFonts.inter(
                        fontSize: 6.sp,
                        fontWeight: FontWeight.w900,
                        color: const Color(0xFF0F172A),
                      ),
                    ),
                  ),
                  SizedBox(height: 4.h),
                  Row(
                    mainAxisAlignment: MainAxisAlignment.spaceBetween,
                    children: [
                      Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Container(
                              width: 28.w,
                              height: 3.h,
                              color: const Color(0xFFCBD5E1)),
                          SizedBox(height: 2.h),
                          Container(
                              width: 24.w,
                              height: 3.h,
                              color: const Color(0xFFE2E8F0)),
                          SizedBox(height: 2.h),
                          Container(
                              width: 20.w,
                              height: 3.h,
                              color: const Color(0xFFE2E8F0)),
                        ],
                      ),
                      // Red circled stamp: (A+)
                      Container(
                        padding: EdgeInsets.all(4.w),
                        decoration: BoxDecoration(
                          shape: BoxShape.circle,
                          border: Border.all(
                              color: const Color(0xFFEF4444), width: 1.5),
                        ),
                        child: Text(
                          'A+',
                          style: GoogleFonts.inter(
                            fontSize: 8.sp,
                            fontWeight: FontWeight.w900,
                            color: const Color(0xFFEF4444),
                          ),
                        ),
                      ),
                    ],
                  ),
                  const Spacer(),
                  Container(
                      width: double.infinity,
                      height: 2.h,
                      color: const Color(0xFFCBD5E1)),
                ],
              ),
            ),
          ),
        ],
      ),
    );
  }

  // -------------------------------------------------------------
  // TAB SELECTOR PILL (Annual Result | Term Result)
  // -------------------------------------------------------------
  Widget _buildTabSelector() {
    return Container(
      padding: EdgeInsets.all(4.w),
      decoration: BoxDecoration(
        color: Colors.white,
        borderRadius: BorderRadius.circular(30.r),
        border: Border.all(color: const Color(0xFFE2E8F0)),
        boxShadow: const [
          BoxShadow(
            color: Colors.black12,
            blurRadius: 4,
            offset: Offset(0, 2),
          ),
        ],
      ),
      child: Row(
        children: [
          // Annual Result Tab
          Expanded(
            child: GestureDetector(
              onTap: () {
                HapticFeedback.lightImpact();
                setState(() => _activeTab = ResultTab.annual);
              },
              child: Container(
                padding: EdgeInsets.symmetric(vertical: 9.h),
                decoration: BoxDecoration(
                  gradient: _activeTab == ResultTab.annual
                      ? const LinearGradient(
                          colors: [Color(0xFF1D4ED8), Color(0xFF0A4F9E)],
                        )
                      : null,
                  borderRadius: BorderRadius.circular(26.r),
                  boxShadow: _activeTab == ResultTab.annual
                      ? [
                          BoxShadow(
                            color: const Color(0xFF1D4ED8)
                                .withValues(alpha: 0.35),
                            blurRadius: 8,
                            offset: const Offset(0, 3),
                          ),
                        ]
                      : null,
                ),
                child: FittedBox(
                  fit: BoxFit.scaleDown,
                  child: Row(
                    mainAxisAlignment: MainAxisAlignment.center,
                    children: [
                      Icon(
                        Icons.school_rounded,
                        color: _activeTab == ResultTab.annual
                            ? Colors.white
                            : const Color(0xFF1D4ED8),
                        size: 16.sp,
                      ),
                      SizedBox(width: 8.w),
                      Text(
                        'Annual Result',
                        style: GoogleFonts.inter(
                          fontSize: 13.5.sp,
                          fontWeight: FontWeight.w800,
                          color: _activeTab == ResultTab.annual
                              ? Colors.white
                              : const Color(0xFF334155),
                        ),
                      ),
                    ],
                  ),
                ),
              ),
            ),
          ),

          // Term Result Tab
          Expanded(
            child: GestureDetector(
              onTap: () {
                HapticFeedback.lightImpact();
                setState(() => _activeTab = ResultTab.term);
              },
              child: Container(
                padding: EdgeInsets.symmetric(vertical: 9.h),
                decoration: BoxDecoration(
                  gradient: _activeTab == ResultTab.term
                      ? const LinearGradient(
                          colors: [Color(0xFF1D4ED8), Color(0xFF0A4F9E)],
                        )
                      : null,
                  borderRadius: BorderRadius.circular(26.r),
                  boxShadow: _activeTab == ResultTab.term
                      ? [
                          BoxShadow(
                            color: const Color(0xFF1D4ED8)
                                .withValues(alpha: 0.35),
                            blurRadius: 8,
                            offset: const Offset(0, 3),
                          ),
                        ]
                      : null,
                ),
                child: FittedBox(
                  fit: BoxFit.scaleDown,
                  child: Row(
                    mainAxisAlignment: MainAxisAlignment.center,
                    children: [
                      Icon(
                        Icons.calendar_month_rounded,
                        color: _activeTab == ResultTab.term
                            ? Colors.white
                            : const Color(0xFF1D4ED8),
                        size: 16.sp,
                      ),
                      SizedBox(width: 8.w),
                      Text(
                        'Term Result',
                        style: GoogleFonts.inter(
                          fontSize: 13.5.sp,
                          fontWeight: FontWeight.w800,
                          color: _activeTab == ResultTab.term
                              ? Colors.white
                              : const Color(0xFF334155),
                        ),
                      ),
                    ],
                  ),
                ),
              ),
            ),
          ),
        ],
      ),
    );
  }

  Widget _buildLockedOrEmptyReportCard({required bool locked}) {
    return Container(
      padding: EdgeInsets.all(22.w),
      decoration: BoxDecoration(
        color: Colors.white,
        borderRadius: BorderRadius.circular(22.r),
        border: Border.all(
          color: locked ? const Color(0xFFFDE68A) : const Color(0xFFE2E8F0),
        ),
        boxShadow: const [
          BoxShadow(color: Colors.black12, blurRadius: 8, offset: Offset(0, 2)),
        ],
      ),
      child: Column(
        children: [
          Container(
            width: 58.w,
            height: 58.w,
            decoration: BoxDecoration(
              color: locked ? const Color(0xFFFEF3C7) : const Color(0xFFEFF6FF),
              shape: BoxShape.circle,
            ),
            child: Icon(
              locked ? Icons.lock_clock_rounded : Icons.assignment_outlined,
              color: locked ? const Color(0xFFD97706) : const Color(0xFF1D4ED8),
              size: 30.sp,
            ),
          ),
          SizedBox(height: 14.h),
          Text(
            locked ? 'Report Cards Not Published Yet' : 'No Report Cards Available Yet',
            textAlign: TextAlign.center,
            style: GoogleFonts.inter(
              fontSize: 16.sp,
              fontWeight: FontWeight.w800,
              color: const Color(0xFF0F172A),
            ),
          ),
          SizedBox(height: 6.h),
          Text(
            locked
                ? 'Report cards are currently hidden. Parents and students can view marks only after Admin enables and publishes them.'
                : 'Report cards are enabled, and evaluated exam marks will appear here once entered.',
            textAlign: TextAlign.center,
            style: GoogleFonts.inter(
              fontSize: 12.5.sp,
              color: const Color(0xFF64748B),
              height: 1.45,
            ),
          ),
          SizedBox(height: 16.h),
          OutlinedButton.icon(
            onPressed: _loadLiveResults,
            icon: Icon(Icons.refresh_rounded, size: 16.sp, color: const Color(0xFF1D4ED8)),
            label: Text(
              'Check Again',
              style: GoogleFonts.inter(
                fontSize: 12.5.sp,
                fontWeight: FontWeight.w700,
                color: const Color(0xFF1D4ED8),
              ),
            ),
          ),
        ],
      ),
    );
  }

  // -------------------------------------------------------------
  // SCREEN 1: ANNUAL RESULT VIEW (Mockup 1)
  // -------------------------------------------------------------
  Widget _buildAnnualResultView() {
    return ListView(
      padding: EdgeInsets.fromLTRB(16.w, 14.h, 16.w, 24.h),
      children: [
        // Tab Selector
        _buildTabSelector(),

        SizedBox(height: 16.h),

        if (_isLockedByAdmin)
          _buildLockedOrEmptyReportCard(locked: true)
        else if (_annualResults.isEmpty)
          _buildLockedOrEmptyReportCard(locked: false)
        else
          // List of Annual Examination Cards
          ..._annualResults.asMap().entries.map((entry) {
            final index = entry.key;
            final item = entry.value;
            return Padding(
              padding: EdgeInsets.only(bottom: 12.h),
              child: _buildAnnualExamCard(item, index),
            );
          }),
      ],
    );
  }

  Widget _buildAnnualExamCard(Map<String, dynamic> item, int index) {
    return InkWell(
      onTap: () {
        HapticFeedback.lightImpact();
        setState(() {
          _selectedStudentIndex = index;
          _activeTab = ResultTab.term;
        });
      },
      borderRadius: BorderRadius.circular(20.r),
      child: Container(
        padding: EdgeInsets.symmetric(horizontal: 14.w, vertical: 12.h),
        decoration: BoxDecoration(
          color: Colors.white,
          borderRadius: BorderRadius.circular(20.r),
          border: Border.all(color: const Color(0xFFE2E8F0)),
          boxShadow: const [
            BoxShadow(
              color: Colors.black12,
              blurRadius: 4,
              offset: Offset(0, 1.5),
            ),
          ],
        ),
        child: Row(
          children: [
            // Student Avatar
            Container(
              width: 44.w,
              height: 44.w,
              decoration: BoxDecoration(
                color: item['avatarBg'] as Color,
                shape: BoxShape.circle,
                border: Border.all(color: Colors.white, width: 2),
                boxShadow: const [
                  BoxShadow(
                    color: Colors.black12,
                    blurRadius: 4,
                    offset: Offset(0, 2),
                  ),
                ],
              ),
              child: Center(
                child: Icon(
                  item['avatarIcon'] as IconData,
                  color: item['avatarColor'] as Color,
                  size: 26.sp,
                ),
              ),
            ),

            SizedBox(width: 10.w),

            // Examination Info + Grade/Pass chips on second line if compact
            Expanded(
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text(
                    item['title'] as String,
                    maxLines: 1,
                    overflow: TextOverflow.ellipsis,
                    style: GoogleFonts.inter(
                      fontSize: 14.sp,
                      fontWeight: FontWeight.w800,
                      color: const Color(0xFF0F172A),
                    ),
                  ),
                  SizedBox(height: 3.h),
                  Text(
                    '${item['class']}  •  ${item['year']}',
                    maxLines: 1,
                    overflow: TextOverflow.ellipsis,
                    style: GoogleFonts.inter(
                      fontSize: 11.sp,
                      fontWeight: FontWeight.w500,
                      color: const Color(0xFF64748B),
                    ),
                  ),
                  SizedBox(height: 5.h),
                  Wrap(
                    spacing: 6.w,
                    runSpacing: 4.h,
                    crossAxisAlignment: WrapCrossAlignment.center,
                    children: [
                      Container(
                        padding: EdgeInsets.symmetric(horizontal: 7.w, vertical: 2.5.h),
                        decoration: BoxDecoration(
                          color: const Color(0xFFDCFCE7),
                          borderRadius: BorderRadius.circular(10.r),
                        ),
                        child: Row(
                          mainAxisSize: MainAxisSize.min,
                          children: [
                            Icon(Icons.emoji_events_rounded,
                                color: const Color(0xFF16A34A), size: 12.sp),
                            SizedBox(width: 3.w),
                            Text(
                              'Pass',
                              style: GoogleFonts.inter(
                                fontSize: 10.5.sp,
                                fontWeight: FontWeight.w800,
                                color: const Color(0xFF16A34A),
                              ),
                            ),
                          ],
                        ),
                      ),
                      Container(
                        padding: EdgeInsets.symmetric(horizontal: 7.w, vertical: 2.h),
                        decoration: BoxDecoration(
                          color: item['gradeBg'] as Color,
                          borderRadius: BorderRadius.circular(6.r),
                        ),
                        child: Text(
                          'Grade ${item['grade']}',
                          style: GoogleFonts.inter(
                            fontSize: 10.5.sp,
                            fontWeight: FontWeight.w800,
                            color: item['gradeColor'] as Color,
                          ),
                        ),
                      ),
                    ],
                  ),
                ],
              ),
            ),

            SizedBox(width: 8.w),

            // Percentage & Previous Exam Comparison
            Column(
              crossAxisAlignment: CrossAxisAlignment.end,
              children: [
                Text(
                  item['percentage'] as String,
                  style: GoogleFonts.inter(
                    fontSize: 15.sp,
                    fontWeight: FontWeight.w900,
                    color: const Color(0xFF0F172A),
                  ),
                ),
                if (item['prevPercentage'] != null) ...[
                  SizedBox(height: 2.h),
                  Builder(builder: (_) {
                    final d = item['delta'] as double?;
                    final color = d == null || d >= 0
                        ? const Color(0xFF15803D)
                        : const Color(0xFFB91C1C);
                    return Text(
                      'Prev ${item['prevPercentage']}${d != null ? ' (${d >= 0 ? '+' : ''}${d.toStringAsFixed(1)}%)' : ''}',
                      style: GoogleFonts.inter(
                        fontSize: 9.5.sp,
                        fontWeight: FontWeight.w700,
                        color: color,
                      ),
                    );
                  }),
                ],
              ],
            ),

            SizedBox(width: 4.w),

            Icon(Icons.chevron_right_rounded,
                color: const Color(0xFF94A3B8), size: 20.sp),
          ],
        ),
      ),
    ).animate().fadeIn(duration: 180.ms);
  }

  // -------------------------------------------------------------
  // SCREEN 2: TERM RESULT VIEW (Mockup 2)
  // -------------------------------------------------------------
  Widget _buildTermResultView() {
    if (_isLockedByAdmin || _annualResults.isEmpty) {
      return ListView(
        padding: EdgeInsets.fromLTRB(16.w, 14.h, 16.w, 24.h),
        children: [
          _buildTabSelector(),
          SizedBox(height: 16.h),
          _buildLockedOrEmptyReportCard(locked: _isLockedByAdmin),
        ],
      );
    }
    final safeIdx = _selectedStudentIndex.clamp(0, _annualResults.length - 1);
    final currentStudent = _annualResults[safeIdx];

    return ListView(
      padding: EdgeInsets.fromLTRB(16.w, 14.h, 16.w, 24.h),
      children: [
        // Tab Selector
        _buildTabSelector(),

        SizedBox(height: 14.h),

        // Select Term Dropdown Row
        Row(
          children: [
            Text(
              'Select Term',
              style: GoogleFonts.inter(
                fontSize: 13.sp,
                fontWeight: FontWeight.w700,
                color: const Color(0xFF0F172A),
              ),
            ),
            SizedBox(width: 10.w),
            Expanded(
              child: InkWell(
                onTap: _showTermSelector,
                borderRadius: BorderRadius.circular(14.r),
                child: Container(
                  padding:
                      EdgeInsets.symmetric(horizontal: 14.w, vertical: 10.h),
                  decoration: BoxDecoration(
                    color: Colors.white,
                    borderRadius: BorderRadius.circular(14.r),
                    border: Border.all(color: const Color(0xFFCBD5E1)),
                    boxShadow: const [
                      BoxShadow(
                        color: Colors.black12,
                        blurRadius: 4,
                        offset: Offset(0, 1),
                      ),
                    ],
                  ),
                  child: Row(
                    children: [
                      Expanded(
                        child: Text(
                          _selectedTerm,
                          maxLines: 1,
                          overflow: TextOverflow.ellipsis,
                          style: GoogleFonts.inter(
                            fontSize: 12.5.sp,
                            fontWeight: FontWeight.w600,
                            color: const Color(0xFF1E293B),
                          ),
                        ),
                      ),
                      Icon(Icons.keyboard_arrow_down_rounded,
                          color: const Color(0xFF0F172A), size: 20.sp),
                    ],
                  ),
                ),
              ),
            ),
          ],
        ),

        SizedBox(height: 14.h),

        // Student Profile Header Card
        Container(
          padding: EdgeInsets.all(14.w),
          decoration: BoxDecoration(
            color: Colors.white,
            borderRadius: BorderRadius.circular(18.r),
            border: Border.all(color: const Color(0xFFE2E8F0)),
            boxShadow: const [
              BoxShadow(
                color: Colors.black12,
                blurRadius: 4,
                offset: Offset(0, 1.5),
              ),
            ],
          ),
          child: Row(
            children: [
              // Avatar
              Container(
                width: 48.w,
                height: 48.w,
                decoration: BoxDecoration(
                  color: currentStudent['avatarBg'] as Color,
                  shape: BoxShape.circle,
                  border: Border.all(color: Colors.white, width: 2),
                ),
                child: Center(
                  child: Icon(
                    currentStudent['avatarIcon'] as IconData,
                    color: currentStudent['avatarColor'] as Color,
                    size: 28.sp,
                  ),
                ),
              ),

              SizedBox(width: 12.w),

              // Name & Roll
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(
                      currentStudent['name'] as String,
                      style: GoogleFonts.inter(
                        fontSize: 16.sp,
                        fontWeight: FontWeight.w800,
                        color: const Color(0xFF0F172A),
                      ),
                    ),
                    SizedBox(height: 3.h),
                    Text(
                      '${currentStudent['class']}   |   Roll No: ${currentStudent['roll']}',
                      style: GoogleFonts.inter(
                        fontSize: 12.sp,
                        fontWeight: FontWeight.w500,
                        color: const Color(0xFF64748B),
                      ),
                    ),
                  ],
                ),
              ),

              // Pass Badge
              Container(
                padding: EdgeInsets.symmetric(horizontal: 10.w, vertical: 6.h),
                decoration: BoxDecoration(
                  color: const Color(0xFFDCFCE7),
                  borderRadius: BorderRadius.circular(14.r),
                ),
                child: Row(
                  children: [
                    Icon(Icons.emoji_events_rounded,
                        color: const Color(0xFF16A34A), size: 15.sp),
                    SizedBox(width: 4.w),
                    Text(
                      'Pass',
                      style: GoogleFonts.inter(
                        fontSize: 12.5.sp,
                        fontWeight: FontWeight.w800,
                        color: const Color(0xFF16A34A),
                      ),
                    ),
                  ],
                ),
              ),
            ],
          ),
        ),

        SizedBox(height: 12.h),

        // Previous Exam Comparison Strip
        Container(
          padding: EdgeInsets.symmetric(horizontal: 14.w, vertical: 10.h),
          decoration: BoxDecoration(
            color: Colors.white,
            borderRadius: BorderRadius.circular(14.r),
            border: Border.all(color: const Color(0xFFE2E8F0)),
          ),
          child: Row(
            children: [
              Container(
                padding: EdgeInsets.all(6.w),
                decoration: BoxDecoration(
                  color: const Color(0xFFEFF6FF),
                  borderRadius: BorderRadius.circular(8.r),
                ),
                child: Icon(Icons.compare_arrows_rounded, color: const Color(0xFF1D4ED8), size: 17.sp),
              ),
              SizedBox(width: 10.w),
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(
                      'Previous Exam Comparison',
                      style: GoogleFonts.inter(
                        fontSize: 11.sp,
                        fontWeight: FontWeight.w800,
                        color: const Color(0xFF0F172A),
                      ),
                    ),
                    Text(
                      _prevExamName.isNotEmpty
                          ? 'Prev ($_prevExamName): $_prevPercentageText'
                          : 'Previous Exam: $_prevPercentageText',
                      maxLines: 1,
                      overflow: TextOverflow.ellipsis,
                      style: GoogleFonts.inter(
                        fontSize: 10.5.sp,
                        color: const Color(0xFF64748B),
                        fontWeight: FontWeight.w600,
                      ),
                    ),
                  ],
                ),
              ),
              if (_overallDelta != null)
                Container(
                  padding: EdgeInsets.symmetric(horizontal: 8.w, vertical: 4.h),
                  decoration: BoxDecoration(
                    color: _overallDelta! >= 0
                        ? const Color(0xFFDCFCE7)
                        : const Color(0xFFFEE2E2),
                    borderRadius: BorderRadius.circular(8.r),
                  ),
                  child: Text(
                    '${_overallDelta! >= 0 ? '+' : ''}${_overallDelta!.toStringAsFixed(1)}%',
                    style: GoogleFonts.inter(
                      fontSize: 11.5.sp,
                      fontWeight: FontWeight.w900,
                      color: _overallDelta! >= 0
                          ? const Color(0xFF15803D)
                          : const Color(0xFFB91C1C),
                    ),
                  ),
                ),
            ],
          ),
        ),

        SizedBox(height: 12.h),

        // Marks Breakdown Table Card
        Container(
          decoration: BoxDecoration(
            color: Colors.white,
            borderRadius: BorderRadius.circular(18.r),
            border: Border.all(color: const Color(0xFFBFDBFE), width: 1.2),
            boxShadow: const [
              BoxShadow(
                color: Colors.black12,
                blurRadius: 6,
                offset: Offset(0, 2),
              ),
            ],
          ),
          child: Column(
            children: [
              // Table Header Row
              Container(
                padding: EdgeInsets.symmetric(horizontal: 14.w, vertical: 10.h),
                decoration: BoxDecoration(
                  color: const Color(0xFFE0F2FE),
                  borderRadius:
                      BorderRadius.vertical(top: Radius.circular(16.r)),
                ),
                child: Row(
                  children: [
                    Expanded(
                      flex: 4,
                      child: Text(
                        'Subject',
                        style: GoogleFonts.inter(
                          fontSize: 12.sp,
                          fontWeight: FontWeight.w800,
                          color: const Color(0xFF0F172A),
                        ),
                      ),
                    ),
                    Expanded(
                      flex: 3,
                      child: Text(
                        'Score / %',
                        textAlign: TextAlign.center,
                        style: GoogleFonts.inter(
                          fontSize: 11.5.sp,
                          fontWeight: FontWeight.w800,
                          color: const Color(0xFF0F172A),
                        ),
                      ),
                    ),
                    Expanded(
                      flex: 3,
                      child: Text(
                        'Prev Exam',
                        textAlign: TextAlign.center,
                        style: GoogleFonts.inter(
                          fontSize: 11.5.sp,
                          fontWeight: FontWeight.w800,
                          color: const Color(0xFF0F172A),
                        ),
                      ),
                    ),
                    Expanded(
                      flex: 2,
                      child: Text(
                        'Grade',
                        textAlign: TextAlign.center,
                        style: GoogleFonts.inter(
                          fontSize: 12.sp,
                          fontWeight: FontWeight.w800,
                          color: const Color(0xFF0F172A),
                        ),
                      ),
                    ),
                  ],
                ),
              ),

              // Subject Rows
              ..._subjectMarks.asMap().entries.map((entry) {
                final idx = entry.key;
                final sub = entry.value;
                final bool isLast = idx == _subjectMarks.length - 1;
                final int maxM = (sub['maxMarks'] as num?)?.toInt() ?? 100;
                final int scored = (sub['scored'] as num?)?.toInt() ?? 0;
                final double pct = (sub['pct'] as num?)?.toDouble() ??
                    (maxM > 0 ? (scored * 100 / maxM) : 0.0);
                final double? prevPct = (sub['prevPct'] as num?)?.toDouble();
                final double? delta = (sub['delta'] as num?)?.toDouble();

                return Container(
                  padding:
                      EdgeInsets.symmetric(horizontal: 14.w, vertical: 10.h),
                  decoration: BoxDecoration(
                    border: isLast
                        ? null
                        : const Border(
                            bottom: BorderSide(
                                color: Color(0xFFF1F5F9), width: 1.2),
                          ),
                  ),
                  child: Row(
                    children: [
                      // Subject Icon & Name
                      Expanded(
                        flex: 4,
                        child: Row(
                          children: [
                            Icon(sub['icon'] as IconData,
                                color: sub['iconColor'] as Color, size: 16.sp),
                            SizedBox(width: 8.w),
                            Expanded(
                              child: Text(
                                sub['subject'] as String,
                                maxLines: 1,
                                overflow: TextOverflow.ellipsis,
                                style: GoogleFonts.inter(
                                  fontSize: 12.5.sp,
                                  fontWeight: FontWeight.w700,
                                  color: const Color(0xFF1E293B),
                                ),
                              ),
                            ),
                          ],
                        ),
                      ),

                      // Score & Percentage
                      Expanded(
                        flex: 3,
                        child: Column(
                          children: [
                            Text(
                              '${pct.toStringAsFixed(1)}%',
                              textAlign: TextAlign.center,
                              style: GoogleFonts.inter(
                                fontSize: 13.sp,
                                fontWeight: FontWeight.w900,
                                color: const Color(0xFF1D4ED8),
                              ),
                            ),
                            Text(
                              '$scored/$maxM',
                              textAlign: TextAlign.center,
                              style: GoogleFonts.inter(
                                fontSize: 10.sp,
                                fontWeight: FontWeight.w600,
                                color: const Color(0xFF64748B),
                              ),
                            ),
                          ],
                        ),
                      ),

                      // Previous Exam % + Delta
                      Expanded(
                        flex: 3,
                        child: prevPct != null
                            ? Column(
                                children: [
                                  Text(
                                    '${prevPct.toStringAsFixed(1)}%',
                                    textAlign: TextAlign.center,
                                    style: GoogleFonts.inter(
                                      fontSize: 11.5.sp,
                                      fontWeight: FontWeight.w700,
                                      color: const Color(0xFF334155),
                                    ),
                                  ),
                                  if (delta != null)
                                    Text(
                                      '${delta >= 0 ? '+' : ''}${delta.toStringAsFixed(1)}%',
                                      textAlign: TextAlign.center,
                                      style: GoogleFonts.inter(
                                        fontSize: 10.sp,
                                        fontWeight: FontWeight.w800,
                                        color: delta >= 0
                                            ? const Color(0xFF16A34A)
                                            : const Color(0xFFDC2626),
                                      ),
                                    ),
                                ],
                              )
                            : Text(
                                '-',
                                textAlign: TextAlign.center,
                                style: GoogleFonts.inter(
                                  fontSize: 11.sp,
                                  color: const Color(0xFF94A3B8),
                                ),
                              ),
                      ),

                      // Grade
                      Expanded(
                        flex: 2,
                        child: Center(
                          child: Container(
                            padding: EdgeInsets.symmetric(
                                horizontal: 6.w, vertical: 2.h),
                            decoration: BoxDecoration(
                              color: const Color(0xFFDCFCE7),
                              borderRadius: BorderRadius.circular(6.r),
                            ),
                            child: Text(
                              sub['grade'] as String,
                              style: GoogleFonts.inter(
                                fontSize: 12.sp,
                                fontWeight: FontWeight.w900,
                                color: const Color(0xFF16A34A),
                              ),
                            ),
                          ),
                        ),
                      ),
                    ],
                  ),
                );
              }),
            ],
          ),
        ),

        SizedBox(height: 14.h),

        // 3 Summary Metric Cards (Total Marks 500, Marks Scored 461, Percentage 92.20%)
        Row(
          children: [
            // Total Marks
            Expanded(
              child: _buildMetricTile(
                icon: Icons.military_tech_rounded,
                iconColor: const Color(0xFFF59E0B),
                bgColor: const Color(0xFFFEF3C7),
                label: 'Total Marks',
                value: _totalMarksText,
              ),
            ),
            SizedBox(width: 8.w),
            // Marks Scored
            Expanded(
              child: _buildMetricTile(
                icon: Icons.adjust_rounded,
                iconColor: const Color(0xFFEF4444),
                bgColor: const Color(0xFFFEE2E2),
                label: 'Marks Scored',
                value: _scoredMarksText,
              ),
            ),
            SizedBox(width: 8.w),
            // Percentage
            Expanded(
              child: _buildMetricTile(
                icon: Icons.bar_chart_rounded,
                iconColor: const Color(0xFF2563EB),
                bgColor: const Color(0xFFDBEAFE),
                label: 'Percentage',
                value: _percentageText,
              ),
            ),
          ],
        ),

        SizedBox(height: 14.h),

        // Bottom Actions: Grade A+ Laurel banner & Download Result button
        Row(
          children: [
            // Grade Laurel Banner
            Expanded(
              flex: 5,
              child: Container(
                padding:
                    EdgeInsets.symmetric(horizontal: 10.w, vertical: 10.h),
                decoration: BoxDecoration(
                  color: const Color(0xFFDCFCE7),
                  borderRadius: BorderRadius.circular(16.r),
                  border:
                      Border.all(color: const Color(0xFF86EFAC), width: 1.2),
                ),
                child: FittedBox(
                  fit: BoxFit.scaleDown,
                  child: Row(
                    mainAxisAlignment: MainAxisAlignment.center,
                    children: [
                      Icon(Icons.eco_rounded,
                          color: const Color(0xFF16A34A), size: 22.sp),
                      SizedBox(width: 6.w),
                      Text(
                        'Grade  ',
                        style: GoogleFonts.inter(
                          fontSize: 14.sp,
                          fontWeight: FontWeight.w800,
                          color: const Color(0xFF0F172A),
                        ),
                      ),
                      Text(
                        _overallGrade,
                        style: GoogleFonts.inter(
                          fontSize: 26.sp,
                          fontWeight: FontWeight.w900,
                          color: const Color(0xFF16A34A),
                        ),
                      ),
                      SizedBox(width: 6.w),
                      Transform.flip(
                        flipX: true,
                        child: Icon(Icons.eco_rounded,
                            color: const Color(0xFF16A34A), size: 22.sp),
                      ),
                    ],
                  ),
                ),
              ),
            ),

            SizedBox(width: 10.w),

            // Download Result Button
            Expanded(
              flex: 5,
              child: OutlinedButton.icon(
                style: OutlinedButton.styleFrom(
                  backgroundColor: Colors.white,
                  side: const BorderSide(color: Color(0xFF1D4ED8), width: 1.5),
                  padding: EdgeInsets.symmetric(vertical: 14.h),
                  shape: RoundedRectangleBorder(
                    borderRadius: BorderRadius.circular(16.r),
                  ),
                ),
                onPressed: _downloadResult,
                icon: Icon(Icons.download_rounded,
                    color: const Color(0xFF1D4ED8), size: 20.sp),
                label: FittedBox(
                  fit: BoxFit.scaleDown,
                  child: Text(
                    'Download Result',
                    style: GoogleFonts.inter(
                      fontSize: 13.sp,
                      fontWeight: FontWeight.w800,
                      color: const Color(0xFF1D4ED8),
                    ),
                  ),
                ),
              ),
            ),
          ],
        ),
      ],
    );
  }

  Widget _buildMetricTile({
    required IconData icon,
    required Color iconColor,
    required Color bgColor,
    required String label,
    required String value,
  }) {
    return Container(
      padding: EdgeInsets.symmetric(vertical: 10.h, horizontal: 6.w),
      decoration: BoxDecoration(
        color: Colors.white,
        borderRadius: BorderRadius.circular(14.r),
        border: Border.all(color: const Color(0xFFE2E8F0)),
        boxShadow: const [
          BoxShadow(
            color: Colors.black12,
            blurRadius: 4,
            offset: Offset(0, 1),
          ),
        ],
      ),
      child: Column(
        children: [
          Container(
            padding: EdgeInsets.all(6.w),
            decoration: BoxDecoration(
              color: bgColor,
              shape: BoxShape.circle,
            ),
            child: Icon(icon, color: iconColor, size: 18.sp),
          ),
          SizedBox(height: 6.h),
          FittedBox(
            fit: BoxFit.scaleDown,
            child: Text(
              label,
              style: GoogleFonts.inter(
                fontSize: 10.sp,
                fontWeight: FontWeight.w600,
                color: const Color(0xFF64748B),
              ),
            ),
          ),
          SizedBox(height: 2.h),
          FittedBox(
            fit: BoxFit.scaleDown,
            child: Text(
              value,
              style: GoogleFonts.inter(
                fontSize: 14.sp,
                fontWeight: FontWeight.w900,
                color: const Color(0xFF0F172A),
              ),
            ),
          ),
        ],
      ),
    );
  }
}
