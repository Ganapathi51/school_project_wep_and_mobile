import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:flutter_screenutil/flutter_screenutil.dart';
import 'package:google_fonts/google_fonts.dart';
import 'package:jhschool/state/app_state.dart';

class AdminExamMasterScreen extends StatefulWidget {
  final AppState state;

  const AdminExamMasterScreen({super.key, required this.state});

  @override
  State<AdminExamMasterScreen> createState() => _AdminExamMasterScreenState();
}

class _AdminExamMasterScreenState extends State<AdminExamMasterScreen> {
  List<Map<String, dynamic>> _exams = [
    {
      'name': 'Mid-Term Examination 2026',
      'term': 'Term 1',
      'classes': 'Class 1 to 12',
      'startDate': '15 Jun 2026',
      'endDate': '25 Jun 2026',
      'status': 'Scheduled',
      'hallTickets': 'Published',
      'subjects': 8,
      'color': const Color(0xFF1D4ED8),
    },
    {
      'name': 'Unit Test 1 Assessment',
      'term': 'Monthly',
      'classes': 'Class 6 to 10',
      'startDate': '18 May 2026',
      'endDate': '22 May 2026',
      'status': 'Upcoming',
      'hallTickets': 'Ready',
      'subjects': 6,
      'color': const Color(0xFF059669),
    },
    {
      'name': 'Practical & Lab Evaluation',
      'term': 'Term 1',
      'classes': 'Class 9 to 12',
      'startDate': '01 Jun 2026',
      'endDate': '05 Jun 2026',
      'status': 'Upcoming',
      'hallTickets': 'Draft',
      'subjects': 4,
      'color': const Color(0xFF7C3AED),
    },
    {
      'name': 'Annual Examination 2025-26',
      'term': 'Final Term',
      'classes': 'All Classes',
      'startDate': '10 Mar 2026',
      'endDate': '28 Mar 2026',
      'status': 'Completed',
      'hallTickets': 'Archived',
      'subjects': 9,
      'color': const Color(0xFF64748B),
    },
  ];

  @override
  void initState() {
    super.initState();
    _loadLiveExams();
  }

  Future<void> _loadLiveExams() async {
    if (!widget.state.hasApiSession) return;
    try {
      final boot = await widget.state.adminService.fetchExamBootstrap();
      if (!mounted) return;
      final setups = ((boot['examSetups'] as List?) ?? const []).whereType<Map<String, dynamic>>().toList();
      final terms = ((boot['examTerms'] as List?) ?? const []).whereType<Map<String, dynamic>>().toList();
      final cfg = (boot['reportCardConfig'] as Map<String, dynamic>?) ?? const {};
      final bool globalEnabled = cfg['enabled'] == true || boot['reportCardPublished'] == true;
      final String mode = (cfg['mode'] ?? 'selected').toString();
      final pubIds = ((cfg['publishedExamIds'] as List?) ?? const []).map((e) => e.toString()).toSet();
      final source = setups.isNotEmpty ? setups : terms;
      if (source.isEmpty) return;

      final termNames = {for (final t in terms) (t['id'] ?? '').toString(): (t['name'] ?? 'Term').toString()};
      const palette = [Color(0xFF1D4ED8), Color(0xFF059669), Color(0xFF7C3AED), Color(0xFF64748B)];
      setState(() {
        _exams = source.asMap().entries.map((entry) {
          final ex = entry.value;
          final exId = (ex['id'] ?? '').toString();
          final subList = (ex['subjects'] as List?) ?? const [];
          final isReportPublished = globalEnabled &&
              (mode == 'all'
                  ? ex['reportCardPublished'] != false
                  : (ex['reportCardPublished'] == true || pubIds.contains(exId)));
          return <String, dynamic>{
            'id': exId,
            'isSetup': setups.isNotEmpty,
            'reportCardPublished': isReportPublished,
            'name': (ex['examName'] ?? ex['name'] ?? 'Examination').toString(),
            'term': termNames[(ex['examTermId'] ?? '').toString()] ?? (ex['academicYear'] ?? 'Term').toString(),
            'classes': (ex['className'] ?? 'All Classes').toString(),
            'startDate': (ex['startDate'] ?? '-').toString(),
            'endDate': (ex['endDate'] ?? '-').toString(),
            'status': (ex['status'] ?? 'Active').toString(),
            'hallTickets': isReportPublished ? 'Report Card Published' : 'Report Card Hidden',
            'subjects': subList.isNotEmpty ? subList.length : 5,
            'color': palette[entry.key % palette.length],
          };
        }).toList();
      });
    } catch (_) {}
  }

  Future<void> _toggleExamReportCardPublish(Map<String, dynamic> ex) async {
    final exId = (ex['id'] ?? '').toString();
    if (exId.isEmpty || ex['isSetup'] != true || !widget.state.hasApiSession) return;
    final nextPub = ex['reportCardPublished'] != true;
    try {
      final res = await widget.state.adminService.publishReportCards(
        examId: exId,
        examPublished: nextPub,
      );
      if (!mounted) return;
      await _loadLiveExams();
      if (!mounted) return;
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(
          content: Text((res['message'] ?? (nextPub ? 'Report card published!' : 'Report card hidden.')).toString()),
          behavior: SnackBarBehavior.floating,
        ),
      );
    } catch (e) {
      if (!mounted) return;
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(content: Text('Could not update report card visibility: $e'), behavior: SnackBarBehavior.floating),
      );
    }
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
                            'Institutional Examinations',
                            style: GoogleFonts.inter(fontSize: 15.sp, fontWeight: FontWeight.w800, color: const Color(0xFF0F172A)),
                          ),
                        ),
                        OutlinedButton.icon(
                          style: OutlinedButton.styleFrom(
                            padding: EdgeInsets.symmetric(horizontal: 10.w, vertical: 5.h),
                            side: const BorderSide(color: Color(0xFF1D4ED8)),
                            shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(10.r)),
                          ),
                          onPressed: () => _showGradingRulesModal(context),
                          icon: Icon(Icons.tune_rounded, size: 15.sp, color: const Color(0xFF1D4ED8)),
                          label: Text('Grading Rules', style: GoogleFonts.inter(fontSize: 11.sp, fontWeight: FontWeight.w700, color: const Color(0xFF1D4ED8))),
                        ),
                      ],
                    ),
                    SizedBox(height: 12.h),
                    ..._exams.map((ex) => _buildExamCard(ex)),
                    SizedBox(height: 24.h),
                  ],
                ),
              ),
            ),
          ],
        ),
      ),
      floatingActionButton: FloatingActionButton.extended(
        onPressed: () => _showCreateExamModal(context),
        backgroundColor: const Color(0xFF1D4ED8),
        foregroundColor: Colors.white,
        icon: const Icon(Icons.add_rounded),
        label: Text('Schedule Exam', style: GoogleFonts.inter(fontWeight: FontWeight.w800, fontSize: 13.sp)),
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
                  'Exam Master',
                  style: GoogleFonts.inter(fontSize: 18.sp, fontWeight: FontWeight.w800, color: Colors.white),
                ),
                Text(
                  'Schedules, Hall Tickets & Grading Rules',
                  style: GoogleFonts.inter(fontSize: 11.5.sp, color: Colors.white.withValues(alpha: 0.85)),
                ),
              ],
            ),
          ),
          IconButton(
            onPressed: () => _showCreateExamModal(context),
            icon: Container(
              padding: const EdgeInsets.all(7),
              decoration: BoxDecoration(color: Colors.white.withValues(alpha: 0.18), shape: BoxShape.circle),
              child: const Icon(Icons.add_rounded, color: Colors.white, size: 20),
            ),
          ),
        ],
      ),
    );
  }

  Widget _buildMetricsOverview() {
    return Row(
      children: [
        Expanded(child: _metricCard('Total Exams', '6', Icons.fact_check_rounded, const Color(0xFF1D4ED8))),
        SizedBox(width: 8.w),
        Expanded(child: _metricCard('Active Terms', '2', Icons.calendar_month_rounded, const Color(0xFF059669))),
        SizedBox(width: 8.w),
        Expanded(child: _metricCard('Grade Scales', '10 Pt', Icons.grade_rounded, const Color(0xFF7C3AED))),
        SizedBox(width: 8.w),
        Expanded(child: _metricCard('Hall Tickets', '1,248', Icons.confirmation_number_rounded, const Color(0xFFD97706))),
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
              style: GoogleFonts.inter(fontSize: 16.sp, fontWeight: FontWeight.w900, color: const Color(0xFF0F172A)),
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

  Widget _buildExamCard(Map<String, dynamic> ex) {
    final color = ex['color'] as Color;
    final isDone = ex['status'] == 'Completed';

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
              Container(
                padding: EdgeInsets.symmetric(horizontal: 8.w, vertical: 3.h),
                decoration: BoxDecoration(color: color.withValues(alpha: 0.12), borderRadius: BorderRadius.circular(8.r)),
                child: Text(ex['term'], style: GoogleFonts.inter(fontSize: 10.5.sp, fontWeight: FontWeight.w800, color: color)),
              ),
              Container(
                padding: EdgeInsets.symmetric(horizontal: 8.w, vertical: 3.h),
                decoration: BoxDecoration(
                  color: isDone ? const Color(0xFFF1F5F9) : const Color(0xFFEFF6FF),
                  borderRadius: BorderRadius.circular(8.r),
                ),
                child: Text(
                  ex['status'],
                  style: GoogleFonts.inter(
                    fontSize: 10.sp,
                    fontWeight: FontWeight.w800,
                    color: isDone ? const Color(0xFF64748B) : const Color(0xFF1D4ED8),
                  ),
                ),
              ),
            ],
          ),
          SizedBox(height: 8.h),
          Text(ex['name'], style: GoogleFonts.inter(fontSize: 15.sp, fontWeight: FontWeight.w800, color: const Color(0xFF0F172A))),
          SizedBox(height: 4.h),
          Text('${ex['classes']}  •  ${ex['subjects']} Subjects Examined', style: GoogleFonts.inter(fontSize: 11.5.sp, color: const Color(0xFF64748B))),
          SizedBox(height: 10.h),
          Container(
            padding: EdgeInsets.symmetric(horizontal: 10.w, vertical: 8.h),
            decoration: BoxDecoration(color: const Color(0xFFF8FAFC), borderRadius: BorderRadius.circular(10.r)),
            child: Row(
              mainAxisAlignment: MainAxisAlignment.spaceBetween,
              children: [
                Expanded(
                  child: Row(
                    children: [
                      Icon(Icons.calendar_today_rounded, size: 13.sp, color: const Color(0xFF64748B)),
                      SizedBox(width: 4.w),
                      Flexible(
                        child: Text(
                          '${ex['startDate']} to ${ex['endDate']}',
                          maxLines: 1,
                          overflow: TextOverflow.ellipsis,
                          style: GoogleFonts.inter(fontSize: 11.sp, fontWeight: FontWeight.w600, color: const Color(0xFF334155)),
                        ),
                      ),
                    ],
                  ),
                ),
                SizedBox(width: 8.w),
                Flexible(
                  child: Row(
                    mainAxisSize: MainAxisSize.min,
                    children: [
                      Icon(Icons.badge_rounded, size: 13.sp, color: const Color(0xFF059669)),
                      SizedBox(width: 4.w),
                      Flexible(
                        child: Text(
                          ex['hallTickets'],
                          maxLines: 1,
                          overflow: TextOverflow.ellipsis,
                          style: GoogleFonts.inter(fontSize: 11.sp, fontWeight: FontWeight.w700, color: const Color(0xFF059669)),
                        ),
                      ),
                    ],
                  ),
                ),
              ],
            ),
          ),
          SizedBox(height: 10.h),
          Wrap(
            alignment: WrapAlignment.end,
            spacing: 8.w,
            runSpacing: 6.h,
            children: [
              OutlinedButton.icon(
                style: OutlinedButton.styleFrom(
                  padding: EdgeInsets.symmetric(horizontal: 10.w, vertical: 5.h),
                  side: BorderSide(
                    color: ex['reportCardPublished'] == true ? const Color(0xFF059669) : const Color(0xFFD97706),
                  ),
                  shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(8.r)),
                ),
                onPressed: () => _toggleExamReportCardPublish(ex),
                icon: Icon(
                  ex['reportCardPublished'] == true ? Icons.lock_open_rounded : Icons.publish_rounded,
                  size: 14.sp,
                  color: ex['reportCardPublished'] == true ? const Color(0xFF059669) : const Color(0xFFD97706),
                ),
                label: Text(
                  ex['reportCardPublished'] == true ? 'Published' : 'Publish Report',
                  style: GoogleFonts.inter(
                    fontSize: 11.sp,
                    fontWeight: FontWeight.w700,
                    color: ex['reportCardPublished'] == true ? const Color(0xFF059669) : const Color(0xFFD97706),
                  ),
                ),
              ),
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
                    SnackBar(content: Text('Hall tickets exported for ${ex['name']}'), behavior: SnackBarBehavior.floating),
                  );
                },
                icon: Icon(Icons.print_outlined, size: 14.sp),
                label: Text('Hall Tickets', style: GoogleFonts.inter(fontSize: 11.sp, fontWeight: FontWeight.w800)),
              ),
            ],
          ),
        ],
      ),
    );
  }

  void _showGradingRulesModal(BuildContext context) {
    showModalBottomSheet(
      context: context,
      backgroundColor: Colors.transparent,
      builder: (ctx) => Container(
        padding: EdgeInsets.all(20.w),
        decoration: BoxDecoration(color: Colors.white, borderRadius: BorderRadius.vertical(top: Radius.circular(26.r))),
        child: Column(
          mainAxisSize: MainAxisSize.min,
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Text('CBSE 10-Point Grading Scale', style: GoogleFonts.inter(fontSize: 17.sp, fontWeight: FontWeight.w900, color: const Color(0xFF0F172A))),
            SizedBox(height: 12.h),
            _gradeRow('A1 (91% – 100%)', '10.0 Grade Point', const Color(0xFF15803D)),
            _gradeRow('A2 (81% – 90%)', '9.0 Grade Point', const Color(0xFF16A34A)),
            _gradeRow('B1 (71% – 80%)', '8.0 Grade Point', const Color(0xFF2563EB)),
            _gradeRow('B2 (61% – 70%)', '7.0 Grade Point', const Color(0xFF3B82F6)),
            _gradeRow('C1 (51% – 60%)', '6.0 Grade Point', const Color(0xFFD97706)),
            _gradeRow('D (33% – 40%)', 'Passing Benchmark', const Color(0xFFDC2626)),
          ],
        ),
      ),
    );
  }

  Widget _gradeRow(String title, String val, Color c) {
    return Padding(
      padding: EdgeInsets.symmetric(vertical: 6.h),
      child: Row(
        mainAxisAlignment: MainAxisAlignment.spaceBetween,
        children: [
          Text(title, style: GoogleFonts.inter(fontSize: 12.5.sp, fontWeight: FontWeight.w700, color: const Color(0xFF1E293B))),
          Container(
            padding: EdgeInsets.symmetric(horizontal: 8.w, vertical: 3.h),
            decoration: BoxDecoration(color: c.withValues(alpha: 0.12), borderRadius: BorderRadius.circular(6.r)),
            child: Text(val, style: GoogleFonts.inter(fontSize: 10.5.sp, fontWeight: FontWeight.w800, color: c)),
          ),
        ],
      ),
    );
  }

  void _showCreateExamModal(BuildContext context) {
    showModalBottomSheet(
      context: context,
      isScrollControlled: true,
      backgroundColor: Colors.transparent,
      builder: (ctx) => Container(
        padding: EdgeInsets.fromLTRB(20.w, 18.h, 20.w, 24.h + MediaQuery.of(ctx).viewInsets.bottom),
        decoration: BoxDecoration(color: Colors.white, borderRadius: BorderRadius.vertical(top: Radius.circular(26.r))),
        child: SingleChildScrollView(
          child: Column(
            mainAxisSize: MainAxisSize.min,
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Text('Schedule New Examination', style: GoogleFonts.inter(fontSize: 18.sp, fontWeight: FontWeight.w900, color: const Color(0xFF0F172A))),
              SizedBox(height: 16.h),
              _field('Exam Name', 'e.g. Unit Test 2 Assessment'),
              SizedBox(height: 10.h),
              _field('Target Classes', 'e.g. Class 1 to 10'),
              SizedBox(height: 10.h),
              _field('Exam Start Date', 'e.g. 10 Aug 2026'),
              SizedBox(height: 10.h),
              _field('Exam End Date', 'e.g. 18 Aug 2026'),
              SizedBox(height: 20.h),
              SizedBox(
                width: double.infinity,
                child: ElevatedButton(
                  style: ElevatedButton.styleFrom(
                    backgroundColor: const Color(0xFF1D4ED8),
                    foregroundColor: Colors.white,
                    padding: EdgeInsets.symmetric(vertical: 14.h),
                    shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(14.r)),
                  ),
                  onPressed: () {
                    Navigator.pop(ctx);
                    ScaffoldMessenger.of(context).showSnackBar(
                      const SnackBar(content: Text('Exam schedule published!'), behavior: SnackBarBehavior.floating),
                    );
                  },
                  child: Text('Save Exam Schedule', style: GoogleFonts.inter(fontSize: 14.sp, fontWeight: FontWeight.w800)),
                ),
              ),
            ],
          ),
        ),
      ),
    );
  }

  Widget _field(String label, String hint) {
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Text(label, style: GoogleFonts.inter(fontSize: 11.5.sp, fontWeight: FontWeight.w700, color: const Color(0xFF334155))),
        SizedBox(height: 5.h),
        TextField(
          decoration: InputDecoration(
            hintText: hint,
            hintStyle: GoogleFonts.inter(fontSize: 12.sp, color: const Color(0xFF94A3B8)),
            filled: true,
            fillColor: const Color(0xFFF8FAFC),
            contentPadding: EdgeInsets.symmetric(horizontal: 14.w, vertical: 11.h),
            border: OutlineInputBorder(borderRadius: BorderRadius.circular(12.r), borderSide: const BorderSide(color: Color(0xFFE2E8F0))),
          ),
        ),
      ],
    );
  }
}

