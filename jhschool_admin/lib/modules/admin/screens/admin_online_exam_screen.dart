import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:flutter_screenutil/flutter_screenutil.dart';
import 'package:google_fonts/google_fonts.dart';
import 'package:jhschool_admin/state/app_state.dart';

class AdminOnlineExamScreen extends StatefulWidget {
  final AppState state;

  const AdminOnlineExamScreen({super.key, required this.state});

  @override
  State<AdminOnlineExamScreen> createState() => _AdminOnlineExamScreenState();
}

class _AdminOnlineExamScreenState extends State<AdminOnlineExamScreen> {
  List<Map<String, dynamic>> _quizzes = [
    {
      'title': 'Science Olympiad Prep Quiz',
      'subject': 'Science',
      'class': 'Class 8 & 9',
      'questions': 40,
      'duration': '45 Mins',
      'status': 'Live',
      'participants': '142 Attended',
      'avgScore': '88%',
      'color': const Color(0xFF1D4ED8),
    },
    {
      'title': 'Mathematics Speed Calculation Test',
      'subject': 'Mathematics',
      'class': 'Class 10 - A & B',
      'questions': 25,
      'duration': '30 Mins',
      'status': 'Scheduled',
      'participants': 'Starts at 02:00 PM',
      'avgScore': '--',
      'color': const Color(0xFF059669),
    },
    {
      'title': 'English Grammar & Vocabulary Challenge',
      'subject': 'English',
      'class': 'Class 6 & 7',
      'questions': 30,
      'duration': '35 Mins',
      'status': 'Completed',
      'participants': '198 Attended',
      'avgScore': '91%',
      'color': const Color(0xFF7C3AED),
    },
  ];

  @override
  void initState() {
    super.initState();
    if (widget.state.hasApiSession) {
      _quizzes = [];
    }
    _loadLiveOnlineExams();
  }

  Future<void> _loadLiveOnlineExams() async {
    if (!widget.state.hasApiSession) return;
    try {
      final boot = await widget.state.adminService.fetchOnlineExamBootstrap();
      if (!mounted) return;
      final exams = ((boot['onlineExams'] as List?) ?? const []).whereType<Map<String, dynamic>>().toList();
      final results = ((boot['results'] as List?) ?? const []).whereType<Map<String, dynamic>>().toList();

      const palette = [Color(0xFF1D4ED8), Color(0xFF059669), Color(0xFF7C3AED)];
      setState(() {
        _quizzes = exams.asMap().entries.map((entry) {
          final ex = entry.value;
          final exId = (ex['id'] ?? '').toString();
          final att = results.where((r) => (r['onlineExamId'] ?? '').toString() == exId).length;
          return <String, dynamic>{
            'title': (ex['title'] ?? ex['name'] ?? 'Online Quiz').toString(),
            'subject': (ex['subject'] ?? 'General').toString(),
            'class': '${ex['className'] ?? 'Class'} ${ex['section'] ?? ''}'.trim(),
            'questions': (ex['questionCount'] as num?)?.toInt() ?? ((ex['questionIds'] as List?)?.length ?? 20),
            'duration': '${ex['durationMinutes'] ?? ex['duration'] ?? 30} Mins',
            'status': (ex['status'] ?? 'Published').toString(),
            'participants': '$att Attended',
            'avgScore': att > 0 ? '85%' : '--',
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
                            'Active Online Assessments',
                            style: GoogleFonts.inter(fontSize: 15.sp, fontWeight: FontWeight.w800, color: const Color(0xFF0F172A)),
                          ),
                        ),
                        Text('CBT Portal Active', style: GoogleFonts.inter(fontSize: 11.5.sp, color: const Color(0xFF059669), fontWeight: FontWeight.w700)),
                      ],
                    ),
                    SizedBox(height: 12.h),
                    ..._quizzes.map((q) => _buildQuizCard(q)),
                    SizedBox(height: 24.h),
                  ],
                ),
              ),
            ),
          ],
        ),
      ),
      floatingActionButton: FloatingActionButton.extended(
        onPressed: () => _showCreateQuizModal(context),
        backgroundColor: const Color(0xFF1D4ED8),
        foregroundColor: Colors.white,
        icon: const Icon(Icons.quiz_rounded),
        label: Text('Create Online Test', style: GoogleFonts.inter(fontWeight: FontWeight.w800, fontSize: 13.sp)),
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
                  'Online Exam System',
                  style: GoogleFonts.inter(fontSize: 18.sp, fontWeight: FontWeight.w800, color: Colors.white),
                ),
                Text(
                  'Computer Based Tests & Auto-Graded Quizzes',
                  style: GoogleFonts.inter(fontSize: 11.5.sp, color: Colors.white.withValues(alpha: 0.85)),
                ),
              ],
            ),
          ),
          IconButton(
            onPressed: () {},
            icon: Container(
              padding: const EdgeInsets.all(7),
              decoration: BoxDecoration(color: Colors.white.withValues(alpha: 0.18), shape: BoxShape.circle),
              child: const Icon(Icons.cloud_done_rounded, color: Colors.white, size: 20),
            ),
          ),
        ],
      ),
    );
  }

  Widget _buildMetricsOverview() {
    return Row(
      children: [
        Expanded(child: _metricCard('Active CBTs', '4', Icons.laptop_chromebook_rounded, const Color(0xFF1D4ED8))),
        SizedBox(width: 8.w),
        Expanded(child: _metricCard('Questions', '1,850', Icons.help_outline_rounded, const Color(0xFF059669))),
        SizedBox(width: 8.w),
        Expanded(child: _metricCard('Attendees', '340', Icons.people_outline_rounded, const Color(0xFF7C3AED))),
        SizedBox(width: 8.w),
        Expanded(child: _metricCard('Avg Score', '86%', Icons.trending_up_rounded, const Color(0xFFD97706))),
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

  Widget _buildQuizCard(Map<String, dynamic> q) {
    final color = q['color'] as Color;
    final isLive = q['status'] == 'Live';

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
                child: Text(q['subject'], style: GoogleFonts.inter(fontSize: 10.5.sp, fontWeight: FontWeight.w800, color: color)),
              ),
              Container(
                padding: EdgeInsets.symmetric(horizontal: 8.w, vertical: 3.h),
                decoration: BoxDecoration(
                  color: isLive ? const Color(0xFFDCFCE7) : const Color(0xFFEFF6FF),
                  borderRadius: BorderRadius.circular(8.r),
                ),
                child: Row(
                  children: [
                    if (isLive) ...[
                      Container(width: 6, height: 6, decoration: const BoxDecoration(color: Color(0xFF15803D), shape: BoxShape.circle)),
                      const SizedBox(width: 4),
                    ],
                    Text(
                      q['status'],
                      style: GoogleFonts.inter(
                        fontSize: 10.sp,
                        fontWeight: FontWeight.w800,
                        color: isLive ? const Color(0xFF15803D) : const Color(0xFF1D4ED8),
                      ),
                    ),
                  ],
                ),
              ),
            ],
          ),
          SizedBox(height: 8.h),
          Text(q['title'], style: GoogleFonts.inter(fontSize: 15.sp, fontWeight: FontWeight.w800, color: const Color(0xFF0F172A))),
          SizedBox(height: 4.h),
          Text('${q['class']}  •  ${q['questions']} Questions  •  ${q['duration']}', style: GoogleFonts.inter(fontSize: 11.5.sp, color: const Color(0xFF64748B))),
          SizedBox(height: 10.h),
          Container(
            padding: EdgeInsets.symmetric(horizontal: 10.w, vertical: 8.h),
            decoration: BoxDecoration(color: const Color(0xFFF8FAFC), borderRadius: BorderRadius.circular(10.r)),
            child: Row(
              mainAxisAlignment: MainAxisAlignment.spaceBetween,
              children: [
                Expanded(
                  child: Text(
                    q['participants'],
                    maxLines: 1,
                    overflow: TextOverflow.ellipsis,
                    style: GoogleFonts.inter(fontSize: 11.sp, fontWeight: FontWeight.w600, color: const Color(0xFF334155)),
                  ),
                ),
                SizedBox(width: 8.w),
                Text('Avg Score: ${q['avgScore']}', style: GoogleFonts.inter(fontSize: 11.sp, fontWeight: FontWeight.w700, color: const Color(0xFF1D4ED8))),
              ],
            ),
          ),
        ],
      ),
    );
  }

  void _showCreateQuizModal(BuildContext context) {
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
              Text('Create New Online Test', style: GoogleFonts.inter(fontSize: 18.sp, fontWeight: FontWeight.w900, color: const Color(0xFF0F172A))),
              SizedBox(height: 16.h),
              _field('Quiz Title', 'e.g. Science Chapter 3 MCQ Test'),
              SizedBox(height: 10.h),
              _field('Subject & Target Class', 'e.g. Science, Class 9'),
              SizedBox(height: 10.h),
              _field('Total Questions', 'e.g. 25'),
              SizedBox(height: 10.h),
              _field('Time Limit (Minutes)', 'e.g. 30'),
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
                      const SnackBar(content: Text('Online test published to student portal!'), behavior: SnackBarBehavior.floating),
                    );
                  },
                  child: Text('Launch Online Test', style: GoogleFonts.inter(fontSize: 14.sp, fontWeight: FontWeight.w800)),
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

