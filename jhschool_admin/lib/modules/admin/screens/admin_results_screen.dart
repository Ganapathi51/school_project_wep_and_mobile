import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:flutter_screenutil/flutter_screenutil.dart';
import 'package:google_fonts/google_fonts.dart';
import 'package:jhschool_admin/state/app_state.dart';

class AdminResultsScreen extends StatefulWidget {
  final AppState state;

  const AdminResultsScreen({super.key, required this.state});

  @override
  State<AdminResultsScreen> createState() => _AdminResultsScreenState();
}

class _AdminResultsScreenState extends State<AdminResultsScreen> {
  int _selectedTerm = 0; // 0: Term 1, 1: Mid Term, 2: Unit Tests

  List<Map<String, dynamic>> _classResults = [
    {
      'class': 'Class 10 - A',
      'students': 38,
      'passRate': '98.5%',
      'topper': 'Aaliyah Mariyam (98%)',
      'grade': 'A+',
      'status': 'Published',
      'color': const Color(0xFF1D4ED8),
    },
    {
      'class': 'Class 10 - B',
      'students': 36,
      'passRate': '97.2%',
      'topper': 'Thalha (95%)',
      'grade': 'A+',
      'status': 'Published',
      'color': const Color(0xFF059669),
    },
    {
      'class': 'Class 9 - A',
      'students': 40,
      'passRate': '94.8%',
      'topper': 'Mohamed Bilal (93%)',
      'grade': 'A',
      'status': 'Published',
      'color': const Color(0xFF7C3AED),
    },
    {
      'class': 'Class 8 - A',
      'students': 35,
      'passRate': '96.0%',
      'topper': 'Fazullah (92%)',
      'grade': 'A',
      'status': 'Under Review',
      'color': const Color(0xFFD97706),
    },
  ];

  @override
  void initState() {
    super.initState();
    if (widget.state.hasApiSession) {
      _classResults = [];
    }
    _loadLiveResults();
  }

  Future<void> _loadLiveResults() async {
    if (!widget.state.hasApiSession) return;
    try {
      final boot = await widget.state.adminService.fetchExamBootstrap();
      if (!mounted) return;
      final setups = ((boot['examSetups'] as List?) ?? const []).whereType<Map<String, dynamic>>().toList();
      final marks = ((boot['marksEntries'] as List?) ?? const []).whereType<Map<String, dynamic>>().toList();
      final students = ((boot['students'] as List?) ?? const []).whereType<Map<String, dynamic>>().toList();

      final studentNames = {for (final s in students) (s['id'] ?? '').toString(): (s['name'] ?? 'Student').toString()};
      const palette = [Color(0xFF1D4ED8), Color(0xFF059669), Color(0xFF7C3AED), Color(0xFFD97706)];
      setState(() {
        _classResults = setups.asMap().entries.map((entry) {
          final ex = entry.value;
          final exId = (ex['id'] ?? '').toString();
          final exMarks = marks.where((m) => (m['examId'] ?? '').toString() == exId).toList();
          int topScore = 0;
          String topStudent = 'Top Scorer';
          int passCount = 0;
          for (final m in exMarks) {
            final sc = (m['obtainedMarks'] as num?)?.toInt() ?? 0;
            if (sc >= 35) passCount++;
            if (sc > topScore) {
              topScore = sc;
              topStudent = '${studentNames[(m['studentId'] ?? '').toString()] ?? m['studentId']} ($sc%)';
            }
          }
          final passPct = exMarks.isNotEmpty ? '${(passCount * 100 / exMarks.length).toStringAsFixed(1)}%' : '0.0%';
          return <String, dynamic>{
            'class': '${ex['className'] ?? 'Class'} (${ex['examName'] ?? 'Exam'})',
            'students': exMarks.length,
            'passRate': passPct,
            'topper': topScore > 0 ? topStudent : 'Pending Marks',
            'grade': topScore >= 90 ? 'A+' : 'A',
            'status': (ex['status'] ?? 'Published').toString(),
            'color': palette[entry.key % palette.length],
          };
        }).toList();
      });
    } catch (_) {}
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      backgroundColor: const Color(0xFFF8FAFC),
      body: SafeArea(
        top: false,
        child: Column(
          children: [
            _buildHeader(context),
            _buildTermSelector(),
            Expanded(
              child: SingleChildScrollView(
                physics: const BouncingScrollPhysics(),
                padding: EdgeInsets.symmetric(horizontal: 16.w, vertical: 14.h),
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    _buildMetricsOverview(),
                    SizedBox(height: 16.h),
                    Row(
                      mainAxisAlignment: MainAxisAlignment.spaceBetween,
                      children: [
                        Flexible(
                          child: Text(
                            'Class-Wise Performance',
                            style: GoogleFonts.inter(fontSize: 15.sp, fontWeight: FontWeight.w800, color: const Color(0xFF0F172A)),
                          ),
                        ),
                        ElevatedButton.icon(
                          style: ElevatedButton.styleFrom(
                            backgroundColor: const Color(0xFF1D4ED8),
                            foregroundColor: Colors.white,
                            padding: EdgeInsets.symmetric(horizontal: 10.w, vertical: 5.h),
                            elevation: 0,
                            shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(10.r)),
                          ),
                          onPressed: () {
                            ScaffoldMessenger.of(context).showSnackBar(
                              const SnackBar(content: Text('Cumulative Rank Lists Exported!'), behavior: SnackBarBehavior.floating),
                            );
                          },
                          icon: Icon(Icons.download_rounded, size: 15.sp),
                          label: Text('Export Ranks', style: GoogleFonts.inter(fontSize: 11.sp, fontWeight: FontWeight.w700)),
                        ),
                      ],
                    ),
                    SizedBox(height: 12.h),
                    ..._classResults.map((cr) => _buildResultCard(cr)),
                    SizedBox(height: 24.h),
                  ],
                ),
              ),
            ),
          ],
        ),
      ),
    );
  }

  Widget _buildHeader(BuildContext context) {
    return Container(
      width: double.infinity,
      padding: EdgeInsets.fromLTRB(16.w, 42.h, 16.w, 18.h),
      decoration: const BoxDecoration(
        gradient: LinearGradient(
          colors: [Color(0xFF0B53A8), Color(0xFF1D4ED8), Color(0xFF2563EB)],
          begin: Alignment.topLeft,
          end: Alignment.bottomRight,
        ),
        borderRadius: BorderRadius.only(
          bottomLeft: Radius.circular(26),
          bottomRight: Radius.circular(26),
        ),
      ),
      child: Row(
        children: [
          IconButton(
            onPressed: () {
              HapticFeedback.lightImpact();
              if (Navigator.canPop(context)) {
                Navigator.pop(context);
              } else {
                widget.state.navigate('dashboard');
              }
            },
            icon: const Icon(Icons.arrow_back_ios_new_rounded, color: Colors.white, size: 20),
          ),
          SizedBox(width: 4.w),
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(
                  'Results & Evaluation',
                  style: GoogleFonts.inter(fontSize: 18.sp, fontWeight: FontWeight.w800, color: Colors.white),
                ),
                Text(
                  'Academic Assessment, Ranks & Marksheets',
                  style: GoogleFonts.inter(fontSize: 11.5.sp, color: Colors.white.withValues(alpha: 0.85)),
                ),
              ],
            ),
          ),
          IconButton(
            onPressed: () {
              ScaffoldMessenger.of(context).showSnackBar(
                const SnackBar(content: Text('Results published to student & parent apps!'), behavior: SnackBarBehavior.floating),
              );
            },
            icon: Container(
              padding: const EdgeInsets.all(7),
              decoration: BoxDecoration(color: Colors.white.withValues(alpha: 0.18), shape: BoxShape.circle),
              child: const Icon(Icons.publish_rounded, color: Colors.white, size: 20),
            ),
          ),
        ],
      ),
    );
  }

  Widget _buildTermSelector() {
    final terms = ['Term 1 (2026)', 'Mid-Term', 'Unit Tests'];
    return Container(
      margin: EdgeInsets.symmetric(horizontal: 16.w, vertical: 12.h),
      padding: EdgeInsets.all(4.w),
      decoration: BoxDecoration(
        color: Colors.white,
        borderRadius: BorderRadius.circular(16.r),
        border: Border.all(color: const Color(0xFFE2E8F0)),
      ),
      child: Row(
        children: List.generate(terms.length, (idx) {
          final isSelected = _selectedTerm == idx;
          return Expanded(
            child: GestureDetector(
              onTap: () {
                HapticFeedback.selectionClick();
                setState(() => _selectedTerm = idx);
              },
              child: AnimatedContainer(
                duration: const Duration(milliseconds: 200),
                padding: EdgeInsets.symmetric(vertical: 8.h),
                decoration: BoxDecoration(
                  color: isSelected ? const Color(0xFF1D4ED8) : Colors.transparent,
                  borderRadius: BorderRadius.circular(12.r),
                ),
                child: Center(
                  child: Text(
                    terms[idx],
                    style: GoogleFonts.inter(
                      fontSize: 11.5.sp,
                      fontWeight: isSelected ? FontWeight.w800 : FontWeight.w600,
                      color: isSelected ? Colors.white : const Color(0xFF64748B),
                    ),
                  ),
                ),
              ),
            ),
          );
        }),
      ),
    );
  }

  Widget _buildMetricsOverview() {
    return Row(
      children: [
        Expanded(child: _metricCard('School Pass', '98.4%', Icons.verified_rounded, const Color(0xFF059669))),
        SizedBox(width: 8.w),
        Expanded(child: _metricCard('Avg Marks', '84.6%', Icons.trending_up_rounded, const Color(0xFF1D4ED8))),
        SizedBox(width: 8.w),
        Expanded(child: _metricCard('Candidates', '1,248', Icons.people_outline_rounded, const Color(0xFF7C3AED))),
        SizedBox(width: 8.w),
        Expanded(child: _metricCard('Top 90%+', '312', Icons.workspace_premium_rounded, const Color(0xFFD97706))),
      ],
    );
  }

  Widget _metricCard(String title, String value, IconData icon, Color color) {
    return Container(
      padding: EdgeInsets.symmetric(horizontal: 8.w, vertical: 10.h),
      decoration: BoxDecoration(
        color: Colors.white,
        borderRadius: BorderRadius.circular(14.r),
        border: Border.all(color: const Color(0xFFE2E8F0)),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Icon(icon, color: color, size: 18.sp),
          SizedBox(height: 6.h),
          FittedBox(
            fit: BoxFit.scaleDown,
            child: Text(
              value,
              style: GoogleFonts.inter(fontSize: 15.sp, fontWeight: FontWeight.w900, color: const Color(0xFF0F172A)),
            ),
          ),
          Text(
            title,
            maxLines: 1,
            overflow: TextOverflow.ellipsis,
            style: GoogleFonts.inter(fontSize: 9.5.sp, color: const Color(0xFF64748B), fontWeight: FontWeight.w600),
          ),
        ],
      ),
    );
  }

  Widget _buildResultCard(Map<String, dynamic> cr) {
    final color = cr['color'] as Color;
    final isPublished = cr['status'] == 'Published';

    return Container(
      margin: EdgeInsets.only(bottom: 12.h),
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
                child: Row(
                  children: [
                    Flexible(
                      child: Container(
                        padding: EdgeInsets.symmetric(horizontal: 8.w, vertical: 3.h),
                        decoration: BoxDecoration(color: color.withValues(alpha: 0.12), borderRadius: BorderRadius.circular(8.r)),
                        child: Text(
                          cr['class'],
                          maxLines: 1,
                          overflow: TextOverflow.ellipsis,
                          style: GoogleFonts.inter(fontSize: 12.sp, fontWeight: FontWeight.w800, color: color),
                        ),
                      ),
                    ),
                    SizedBox(width: 8.w),
                    Text('${cr['students']} Students', style: GoogleFonts.inter(fontSize: 11.5.sp, color: const Color(0xFF64748B))),
                  ],
                ),
              ),
              SizedBox(width: 8.w),
              Container(
                padding: EdgeInsets.symmetric(horizontal: 8.w, vertical: 3.h),
                decoration: BoxDecoration(
                  color: isPublished ? const Color(0xFFDCFCE7) : const Color(0xFFFEF3C7),
                  borderRadius: BorderRadius.circular(8.r),
                ),
                child: Text(
                  cr['status'],
                  style: GoogleFonts.inter(
                    fontSize: 10.sp,
                    fontWeight: FontWeight.w800,
                    color: isPublished ? const Color(0xFF15803D) : const Color(0xFFB45309),
                  ),
                ),
              ),
            ],
          ),
          SizedBox(height: 10.h),
          Container(
            padding: EdgeInsets.all(10.w),
            decoration: BoxDecoration(color: const Color(0xFFF8FAFC), borderRadius: BorderRadius.circular(10.r)),
            child: Row(
              mainAxisAlignment: MainAxisAlignment.spaceBetween,
              children: [
                Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text('Class Pass Rate', style: GoogleFonts.inter(fontSize: 10.sp, color: const Color(0xFF64748B))),
                    Text(cr['passRate'], style: GoogleFonts.inter(fontSize: 15.sp, fontWeight: FontWeight.w900, color: const Color(0xFF059669))),
                  ],
                ),
                SizedBox(width: 8.w),
                Expanded(
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.end,
                    children: [
                      Text('Class Topper', style: GoogleFonts.inter(fontSize: 10.sp, color: const Color(0xFF64748B))),
                      Text(
                        cr['topper'],
                        maxLines: 1,
                        overflow: TextOverflow.ellipsis,
                        style: GoogleFonts.inter(fontSize: 12.sp, fontWeight: FontWeight.w800, color: const Color(0xFF1D4ED8)),
                      ),
                    ],
                  ),
                ),
              ],
            ),
          ),
          SizedBox(height: 10.h),
          Row(
            mainAxisAlignment: MainAxisAlignment.end,
            children: [
              OutlinedButton(
                style: OutlinedButton.styleFrom(
                  padding: EdgeInsets.symmetric(horizontal: 10.w, vertical: 5.h),
                  shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(8.r)),
                  side: const BorderSide(color: Color(0xFFCBD5E1)),
                ),
                onPressed: () {},
                child: Text('Class Ledger', style: GoogleFonts.inter(fontSize: 11.sp, fontWeight: FontWeight.w700, color: const Color(0xFF475569))),
              ),
              SizedBox(width: 8.w),
              ElevatedButton.icon(
                style: ElevatedButton.styleFrom(
                  backgroundColor: const Color(0xFF1D4ED8),
                  foregroundColor: Colors.white,
                  padding: EdgeInsets.symmetric(horizontal: 12.w, vertical: 5.h),
                  elevation: 0,
                  shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(8.r)),
                ),
                onPressed: () {
                  ScaffoldMessenger.of(context).showSnackBar(
                    SnackBar(content: Text('Marksheet batch generated for ${cr['class']}'), behavior: SnackBarBehavior.floating),
                  );
                },
                icon: Icon(Icons.receipt_outlined, size: 14.sp),
                label: Text('Marksheets', style: GoogleFonts.inter(fontSize: 11.sp, fontWeight: FontWeight.w800)),
              ),
            ],
          ),
        ],
      ),
    );
  }
}

