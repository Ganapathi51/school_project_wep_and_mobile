import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:flutter_screenutil/flutter_screenutil.dart';
import 'package:google_fonts/google_fonts.dart';
import 'package:jhschool_admin/state/app_state.dart';

class AdminHomeworkScreen extends StatefulWidget {
  final AppState state;

  const AdminHomeworkScreen({super.key, required this.state});

  @override
  State<AdminHomeworkScreen> createState() => _AdminHomeworkScreenState();
}

class _AdminHomeworkScreenState extends State<AdminHomeworkScreen> {
  int _selectedFilter = 0; // 0: All, 1: Active / In Progress, 2: Evaluated
  bool _isLoading = false;

  List<Map<String, dynamic>> _homeworkList = [
    {
      'title': 'Quadratic Equations Exercise 4.2',
      'subject': 'Mathematics',
      'class': 'Class 10 - A',
      'teacher': 'Mohamed Rafiq',
      'assignedDate': '04 May',
      'dueDate': '06 May',
      'submitted': 34,
      'evaluated': 12,
      'total': 38,
      'status': 'Active',
      'description': 'Complete exercise 4.2 problems 1 to 10 in notebook.',
      'color': const Color(0xFF1D4ED8),
    },
    {
      'title': 'Light Reflection & Refraction Diagrams',
      'subject': 'Science',
      'class': 'Class 10 - B',
      'teacher': 'Abdul Kareem',
      'assignedDate': '03 May',
      'dueDate': '05 May',
      'submitted': 32,
      'evaluated': 20,
      'total': 36,
      'status': 'Active',
      'description': 'Draw ray diagrams for concave and convex mirrors.',
      'color': const Color(0xFF059669),
    },
    {
      'title': 'Essay: Technology in Modern Education',
      'subject': 'English',
      'class': 'Class 8 - A',
      'teacher': 'Aisha Parveen',
      'assignedDate': '02 May',
      'dueDate': '04 May',
      'submitted': 30,
      'evaluated': 30,
      'total': 30,
      'status': 'Evaluated',
      'description': 'Write a 250-word essay with clear introduction and conclusion.',
      'color': const Color(0xFF7C3AED),
    },
    {
      'title': 'Civics: Fundamental Rights Worksheet',
      'subject': 'Social Science',
      'class': 'Class 9 - A',
      'teacher': 'Farhana B',
      'assignedDate': '01 May',
      'dueDate': '03 May',
      'submitted': 35,
      'evaluated': 35,
      'total': 35,
      'status': 'Evaluated',
      'description': 'Answer worksheet questions on Articles 14 to 32.',
      'color': const Color(0xFFD97706),
    },
  ];

  @override
  void initState() {
    super.initState();
    if (widget.state.hasApiSession) {
      _homeworkList = [];
    }
    _loadLiveHomework();
  }

  Future<void> _loadLiveHomework() async {
    if (!widget.state.hasApiSession) return;
    setState(() => _isLoading = true);
    try {
      final boot = await widget.state.adminService.fetchHomeworkBootstrap();
      if (!mounted) return;
      final assignments = ((boot['assignments'] as List?) ?? const [])
          .whereType<Map<String, dynamic>>()
          .toList();
      final submissions = ((boot['submissions'] as List?) ?? const [])
          .whereType<Map<String, dynamic>>()
          .toList();
      final students = ((boot['students'] as List?) ?? const [])
          .whereType<Map<String, dynamic>>()
          .toList();

      if (assignments.isEmpty) {
        setState(() {
          _isLoading = false;
          _homeworkList = [];
        });
        return;
      }

      const palette = [
        Color(0xFF1D4ED8),
        Color(0xFF059669),
        Color(0xFF7C3AED),
        Color(0xFFD97706),
      ];
      setState(() {
        _isLoading = false;
        _homeworkList = assignments.asMap().entries.map((entry) {
          final hw = entry.value;
          final id = (hw['id'] ?? '').toString();
          final hwSubs = submissions
              .where((s) => (s['homeworkId'] ?? '').toString() == id)
              .toList();
          final subCount = hwSubs.where((s) {
            final st = (s['status'] ?? '').toString().toLowerCase();
            return st != 'not submitted';
          }).length;
          final evalCount = hwSubs.where((s) {
            final ev = (s['evaluationStatus'] ?? '').toString().toLowerCase();
            final st = (s['status'] ?? '').toString().toLowerCase();
            return ev == 'evaluated' || st == 'evaluated';
          }).length;
          final hwClass = (hw['className'] ?? 'Class').toString();
          final classStudentsCount = students.where((st) {
            final c = (st['className'] ?? st['class'] ?? '').toString();
            return c == hwClass;
          }).length;
          final totalStudents = hwSubs.length > classStudentsCount
              ? hwSubs.length
              : (classStudentsCount > 0 ? classStudentsCount : subCount);
          final rawStatus = (hw['status'] ?? 'Published').toString();
          final isEvaluated =
              rawStatus.toLowerCase() == 'completed' ||
              rawStatus.toLowerCase() == 'evaluated' ||
              (totalStudents > 0 && evalCount >= totalStudents && hwSubs.isNotEmpty);

          return <String, dynamic>{
            'title': (hw['title'] ?? 'Assignment').toString(),
            'subject': (hw['subject'] ?? 'Subject').toString(),
            'class': '$hwClass - ${hw['section'] ?? 'A'}',
            'teacher': (hw['teacherName'] ?? 'Faculty').toString(),
            'assignedDate': (hw['homeworkDate'] ?? '-').toString(),
            'dueDate': (hw['submissionDeadline'] ?? '-').toString(),
            'submitted': subCount,
            'evaluated': evalCount,
            'total': totalStudents,
            'status': isEvaluated ? 'Evaluated' : 'Active',
            'description': (hw['description'] ?? '').toString(),
            'color': palette[entry.key % palette.length],
          };
        }).toList();
      });
    } catch (_) {
      if (mounted) setState(() => _isLoading = false);
    }
  }

  List<Map<String, dynamic>> get _filteredHomework {
    if (_selectedFilter == 1) {
      return _homeworkList.where((hw) => hw['status'] != 'Evaluated').toList();
    }
    if (_selectedFilter == 2) {
      return _homeworkList.where((hw) => hw['status'] == 'Evaluated').toList();
    }
    return _homeworkList;
  }

  @override
  Widget build(BuildContext context) {
    final filtered = _filteredHomework;
    final activeCount = _homeworkList.where((hw) => hw['status'] != 'Evaluated').length;
    final evaluatedCount = _homeworkList.where((hw) => hw['status'] == 'Evaluated').length;
    final totalSubmitted = _homeworkList.fold<int>(
      0,
      (sum, hw) => sum + ((hw['submitted'] as num?)?.toInt() ?? 0),
    );
    final totalStudentsSum = _homeworkList.fold<int>(
      0,
      (sum, hw) => sum + ((hw['total'] as num?)?.toInt() ?? 0),
    );
    final totalPending = (totalStudentsSum - totalSubmitted).clamp(0, 999999);

    return Scaffold(
      backgroundColor: const Color(0xFFF8FAFC),
      body: SafeArea(
        top: false,
        child: Column(
          children: [
            _buildHeader(context),
            if (_isLoading)
              const LinearProgressIndicator(
                minHeight: 2.5,
                color: Color(0xFF1D4ED8),
                backgroundColor: Color(0xFFE2E8F0),
              ),
            Expanded(
              child: RefreshIndicator(
                onRefresh: widget.state.hasApiSession ? _loadLiveHomework : () async {},
                child: SingleChildScrollView(
                  physics: const AlwaysScrollableScrollPhysics(
                    parent: BouncingScrollPhysics(),
                  ),
                  padding: EdgeInsets.symmetric(horizontal: 16.w, vertical: 14.h),
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      _buildReadOnlyNotice(),
                      SizedBox(height: 12.h),
                      _buildMetricsOverview(
                        activeTasks: _homeworkList.length,
                        submitted: totalSubmitted,
                        evaluated: evaluatedCount,
                        pending: totalPending,
                      ),
                      SizedBox(height: 16.h),
                      _buildFilterRow(
                        total: _homeworkList.length,
                        inProgress: activeCount,
                        evaluated: evaluatedCount,
                      ),
                      SizedBox(height: 14.h),
                      Row(
                        mainAxisAlignment: MainAxisAlignment.spaceBetween,
                        children: [
                          Flexible(
                            child: Text(
                              'Teacher-Assigned Homework',
                              style: GoogleFonts.inter(
                                fontSize: 15.sp,
                                fontWeight: FontWeight.w800,
                                color: const Color(0xFF0F172A),
                              ),
                            ),
                          ),
                          Text(
                            widget.state.isBranchPrincipal
                                ? widget.state.selectedInstitution.name
                                : 'All Classes • 2026',
                            style: GoogleFonts.inter(
                              fontSize: 11.5.sp,
                              color: const Color(0xFF64748B),
                              fontWeight: FontWeight.w600,
                            ),
                          ),
                        ],
                      ),
                      SizedBox(height: 10.h),
                      if (filtered.isEmpty)
                        Container(
                          width: double.infinity,
                          padding: EdgeInsets.all(24.w),
                          decoration: BoxDecoration(
                            color: Colors.white,
                            borderRadius: BorderRadius.circular(18.r),
                            border: Border.all(color: const Color(0xFFE2E8F0)),
                          ),
                          child: Center(
                            child: Text(
                              'No homework records in this filter.',
                              style: GoogleFonts.inter(
                                fontSize: 13.sp,
                                fontWeight: FontWeight.w600,
                                color: const Color(0xFF64748B),
                              ),
                            ),
                          ),
                        )
                      else
                        ...filtered.map((hw) => _buildHomeworkCard(context, hw)),
                      SizedBox(height: 24.h),
                    ],
                  ),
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
                  'Homework Monitor',
                  style: GoogleFonts.inter(fontSize: 18.sp, fontWeight: FontWeight.w800, color: Colors.white),
                ),
                Text(
                  'View Teacher Tasks & Submission Progress',
                  style: GoogleFonts.inter(fontSize: 11.5.sp, color: Colors.white.withValues(alpha: 0.85)),
                ),
              ],
            ),
          ),
          Container(
            padding: EdgeInsets.symmetric(horizontal: 10.w, vertical: 5.h),
            decoration: BoxDecoration(
              color: Colors.white.withValues(alpha: 0.16),
              borderRadius: BorderRadius.circular(12.r),
            ),
            child: Row(
              mainAxisSize: MainAxisSize.min,
              children: [
                const Icon(Icons.visibility_rounded, color: Colors.white, size: 14),
                SizedBox(width: 4.w),
                Text(
                  'View Only',
                  style: GoogleFonts.inter(
                    fontSize: 10.5.sp,
                    fontWeight: FontWeight.w700,
                    color: Colors.white,
                  ),
                ),
              ],
            ),
          ),
        ],
      ),
    );
  }

  Widget _buildReadOnlyNotice() {
    return Container(
      padding: EdgeInsets.symmetric(horizontal: 12.w, vertical: 10.h),
      decoration: BoxDecoration(
        color: const Color(0xFFEFF6FF),
        borderRadius: BorderRadius.circular(14.r),
        border: Border.all(color: const Color(0xFFBFDBFE)),
      ),
      child: Row(
        children: [
          const Icon(Icons.info_outline_rounded, color: Color(0xFF1D4ED8), size: 18),
          SizedBox(width: 10.w),
          Expanded(
            child: Text(
              'Only Teachers assign homework to students. ${widget.state.isBranchPrincipal ? "Branch Principal" : "School Owner"} can monitor tasks and submissions here.',
              style: GoogleFonts.inter(
                fontSize: 11.sp,
                fontWeight: FontWeight.w600,
                color: const Color(0xFF1E3A8A),
                height: 1.35,
              ),
            ),
          ),
        ],
      ),
    );
  }

  Widget _buildMetricsOverview({
    required int activeTasks,
    required int submitted,
    required int evaluated,
    required int pending,
  }) {
    return Row(
      children: [
        Expanded(child: _metricCard('Total Tasks', '$activeTasks', Icons.assignment_rounded, const Color(0xFF1D4ED8))),
        SizedBox(width: 8.w),
        Expanded(child: _metricCard('Submitted', '$submitted', Icons.task_alt_rounded, const Color(0xFF059669))),
        SizedBox(width: 8.w),
        Expanded(child: _metricCard('Evaluated', '$evaluated', Icons.done_all_rounded, const Color(0xFF7C3AED))),
        SizedBox(width: 8.w),
        Expanded(child: _metricCard('Pending', '$pending', Icons.pending_actions_rounded, const Color(0xFFD97706))),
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

  Widget _buildFilterRow({
    required int total,
    required int inProgress,
    required int evaluated,
  }) {
    final filters = [
      'All Tasks ($total)',
      'In Progress ($inProgress)',
      'Evaluated ($evaluated)',
    ];
    return SingleChildScrollView(
      scrollDirection: Axis.horizontal,
      child: Row(
        children: List.generate(filters.length, (idx) {
          final isSelected = _selectedFilter == idx;
          return Padding(
            padding: EdgeInsets.only(right: 8.w),
            child: GestureDetector(
              onTap: () => setState(() => _selectedFilter = idx),
              child: Container(
                padding: EdgeInsets.symmetric(horizontal: 12.w, vertical: 7.h),
                decoration: BoxDecoration(
                  color: isSelected ? const Color(0xFF1D4ED8) : Colors.white,
                  borderRadius: BorderRadius.circular(10.r),
                  border: Border.all(color: isSelected ? const Color(0xFF1D4ED8) : const Color(0xFFCBD5E1)),
                ),
                child: Text(
                  filters[idx],
                  style: GoogleFonts.inter(
                    fontSize: 11.sp,
                    fontWeight: isSelected ? FontWeight.w800 : FontWeight.w600,
                    color: isSelected ? Colors.white : const Color(0xFF475569),
                  ),
                ),
              ),
            ),
          );
        }),
      ),
    );
  }

  Widget _buildHomeworkCard(BuildContext context, Map<String, dynamic> hw) {
    final color = hw['color'] as Color;
    final int submitted = (hw['submitted'] as num?)?.toInt() ?? 0;
    final int total = ((hw['total'] as num?)?.toInt() ?? 1).clamp(1, 999999);
    final double progress = (submitted / total).clamp(0.0, 1.0);
    final isDone = hw['status'] == 'Evaluated';

    return GestureDetector(
      onTap: () => _showHomeworkDetailSheet(context, hw),
      child: Container(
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
                  child: Text(
                    hw['subject'].toString(),
                    style: GoogleFonts.inter(fontSize: 10.5.sp, fontWeight: FontWeight.w800, color: color),
                  ),
                ),
                Container(
                  padding: EdgeInsets.symmetric(horizontal: 8.w, vertical: 3.h),
                  decoration: BoxDecoration(
                    color: isDone ? const Color(0xFFDCFCE7) : const Color(0xFFEFF6FF),
                    borderRadius: BorderRadius.circular(8.r),
                  ),
                  child: Text(
                    hw['status'].toString(),
                    style: GoogleFonts.inter(
                      fontSize: 10.sp,
                      fontWeight: FontWeight.w800,
                      color: isDone ? const Color(0xFF15803D) : const Color(0xFF1D4ED8),
                    ),
                  ),
                ),
              ],
            ),
            SizedBox(height: 8.h),
            Text(
              hw['title'].toString(),
              style: GoogleFonts.inter(fontSize: 14.5.sp, fontWeight: FontWeight.w800, color: const Color(0xFF0F172A)),
            ),
            SizedBox(height: 4.h),
            Text(
              '${hw['class']}  •  Assigned by Teacher: ${hw['teacher']}',
              style: GoogleFonts.inter(fontSize: 11.5.sp, color: const Color(0xFF64748B), fontWeight: FontWeight.w600),
            ),
            SizedBox(height: 12.h),
            Row(
              mainAxisAlignment: MainAxisAlignment.spaceBetween,
              children: [
                Expanded(
                  child: Text(
                    'Submissions: $submitted / $total',
                    maxLines: 1,
                    overflow: TextOverflow.ellipsis,
                    style: GoogleFonts.inter(fontSize: 11.sp, fontWeight: FontWeight.w700, color: const Color(0xFF334155)),
                  ),
                ),
                SizedBox(width: 8.w),
                Text('Due: ${hw['dueDate']}', style: GoogleFonts.inter(fontSize: 11.sp, fontWeight: FontWeight.w700, color: const Color(0xFFDC2626))),
              ],
            ),
            SizedBox(height: 6.h),
            ClipRRect(
              borderRadius: BorderRadius.circular(4.r),
              child: LinearProgressIndicator(
                value: progress,
                backgroundColor: const Color(0xFFE2E8F0),
                valueColor: AlwaysStoppedAnimation<Color>(color),
                minHeight: 6.h,
              ),
            ),
          ],
        ),
      ),
    );
  }

  void _showHomeworkDetailSheet(BuildContext context, Map<String, dynamic> hw) {
    final description = (hw['description'] ?? '').toString().trim();
    showModalBottomSheet(
      context: context,
      isScrollControlled: true,
      backgroundColor: Colors.transparent,
      builder: (ctx) => Container(
        padding: EdgeInsets.fromLTRB(20.w, 16.h, 20.w, 28.h),
        decoration: BoxDecoration(
          color: Colors.white,
          borderRadius: BorderRadius.vertical(top: Radius.circular(26.r)),
        ),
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
            SizedBox(height: 14.h),
            Text(
              hw['title'].toString(),
              style: GoogleFonts.inter(
                fontSize: 17.sp,
                fontWeight: FontWeight.w900,
                color: const Color(0xFF0F172A),
              ),
            ),
            SizedBox(height: 6.h),
            Text(
              '${hw['subject']} • ${hw['class']}',
              style: GoogleFonts.inter(
                fontSize: 12.5.sp,
                fontWeight: FontWeight.w700,
                color: const Color(0xFF1D4ED8),
              ),
            ),
            SizedBox(height: 14.h),
            _detailRow('Assigned By (Teacher)', hw['teacher'].toString()),
            _detailRow('Assigned Date', hw['assignedDate'].toString()),
            _detailRow('Submission Deadline', hw['dueDate'].toString()),
            _detailRow('Submissions', '${hw['submitted']} / ${hw['total']}'),
            _detailRow('Status', hw['status'].toString()),
            if (description.isNotEmpty) ...[
              SizedBox(height: 10.h),
              Text(
                'Instructions',
                style: GoogleFonts.inter(
                  fontSize: 11.5.sp,
                  fontWeight: FontWeight.w700,
                  color: const Color(0xFF475569),
                ),
              ),
              SizedBox(height: 4.h),
              Container(
                width: double.infinity,
                padding: EdgeInsets.all(12.w),
                decoration: BoxDecoration(
                  color: const Color(0xFFF8FAFC),
                  borderRadius: BorderRadius.circular(12.r),
                  border: Border.all(color: const Color(0xFFE2E8F0)),
                ),
                child: Text(
                  description,
                  style: GoogleFonts.inter(
                    fontSize: 12.sp,
                    color: const Color(0xFF1E293B),
                    height: 1.4,
                  ),
                ),
              ),
            ],
            SizedBox(height: 16.h),
            SizedBox(
              width: double.infinity,
              child: OutlinedButton(
                onPressed: () => Navigator.pop(ctx),
                style: OutlinedButton.styleFrom(
                  padding: EdgeInsets.symmetric(vertical: 12.h),
                  shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(12.r)),
                ),
                child: Text(
                  'Close',
                  style: GoogleFonts.inter(fontWeight: FontWeight.w700),
                ),
              ),
            ),
          ],
        ),
      ),
    );
  }

  Widget _detailRow(String label, String value) {
    return Padding(
      padding: EdgeInsets.only(bottom: 8.h),
      child: Row(
        mainAxisAlignment: MainAxisAlignment.spaceBetween,
        children: [
          Text(
            label,
            style: GoogleFonts.inter(fontSize: 12.sp, color: const Color(0xFF64748B), fontWeight: FontWeight.w600),
          ),
          Flexible(
            child: Text(
              value,
              textAlign: TextAlign.end,
              style: GoogleFonts.inter(fontSize: 12.sp, color: const Color(0xFF0F172A), fontWeight: FontWeight.w700),
            ),
          ),
        ],
      ),
    );
  }
}
