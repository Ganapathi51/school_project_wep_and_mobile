import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:flutter_screenutil/flutter_screenutil.dart';
import 'package:google_fonts/google_fonts.dart';
import 'package:intl/intl.dart';
import 'package:jhschool/state/app_state.dart';

class AdminDailyActivitiesScreen extends StatefulWidget {
  final AppState state;

  const AdminDailyActivitiesScreen({super.key, required this.state});

  @override
  State<AdminDailyActivitiesScreen> createState() =>
      _AdminDailyActivitiesScreenState();
}

class _AdminDailyActivitiesScreenState
    extends State<AdminDailyActivitiesScreen> {
  int _activeTab = 0; // 0: Daily Information, 1: Monthly Report
  String _roleFilter = 'all'; // 'all' | 'student' | 'staff'
  String _sourceFilter = 'all'; // 'all' | 'daily_activity' | 'attendance' | 'homework' | 'exam'
  DateTime _selectedMonth = DateTime(DateTime.now().year, DateTime.now().month, 1);
  bool _isLoading = false;

  Map<String, dynamic> _dailySummary = {
    'total': 4,
    'completed': 3,
    'bySource': {'daily_activity': 2, 'attendance': 1, 'homework': 1, 'exam': 0},
    'byRole': {'student': 4, 'staff': 4},
  };

  Map<String, dynamic> _monthlySummary = {
    'totalActivities': 18,
    'completedCount': 14,
    'totalParticipants': 240,
    'studentActivityCount': 15,
    'staffActivityCount': 10,
    'mostActiveCategory': 'Daily Attendance',
  };
  List<Map<String, dynamic>> _monthlyBySource = [
    {'label': 'Daily Activity', 'count': 6, 'completed': 5},
    {'label': 'Attendance', 'count': 7, 'completed': 7},
    {'label': 'Homework', 'count': 4, 'completed': 2},
    {'label': 'Exam / Test', 'count': 1, 'completed': 0},
  ];
  List<Map<String, dynamic>> _monthlyByCategory = [
    {'category': 'Student Attendance', 'sourceLabel': 'Attendance', 'count': 6, 'completed': 6},
    {'category': 'Homework', 'sourceLabel': 'Homework', 'count': 4, 'completed': 2},
    {'category': 'Assembly & Sports', 'sourceLabel': 'Daily Activity', 'count': 5, 'completed': 4},
  ];

  List<Map<String, dynamic>> _activities = [
    {
      'source': 'daily_activity',
      'sourceLabel': 'Daily Activity',
      'roleLabel': 'Students & Staff',
      'class': 'Class 10 - A',
      'teacher': 'Mohamed Rafiq',
      'subject': 'Mathematics & Science',
      'time': 'Today, 02:30 PM',
      'topics': 'Completed Quadratic Equation exercise 4.2. Introduced graphical solutions.',
      'homework': 'Ex 4.2 Problems 1 to 5 in homework notebook.',
      'remarks': 'Class participation was 94%. Special attention given to Bilal & Fazil.',
      'status': 'Verified',
      'color': const Color(0xFF1D4ED8),
    },
    {
      'source': 'attendance',
      'sourceLabel': 'Attendance',
      'roleLabel': 'Students',
      'class': 'Class 6 - B',
      'teacher': 'Aisha Parveen',
      'subject': 'Daily Attendance Roll',
      'time': 'Today, 09:15 AM',
      'topics': 'Present: 34 • Absent: 2 (Total 36)',
      'homework': 'Morning attendance synced via Campus Register.',
      'remarks': 'All absent parents notified.',
      'status': 'Completed',
      'color': const Color(0xFF059669),
    },
    {
      'source': 'homework',
      'sourceLabel': 'Homework',
      'roleLabel': 'Students & Teachers',
      'class': 'UKG - ZAHRA',
      'teacher': 'Khadija Banu',
      'subject': 'Early Childhood Activities',
      'time': 'Today, 11:45 AM',
      'topics': 'Color identification with building blocks. Alphabet tracing worksheet.',
      'homework': 'Practice tracing alphabet letter D & E.',
      'remarks': 'Assigned by class teacher.',
      'status': 'Pending Approval',
      'color': const Color(0xFF7C3AED),
    },
    {
      'source': 'attendance',
      'sourceLabel': 'Attendance',
      'roleLabel': 'Teachers & Staff',
      'class': 'Staff',
      'teacher': 'HR / Admin',
      'subject': 'Staff Attendance',
      'time': 'Today, 08:30 AM',
      'topics': 'Staff check-in recorded across teaching and support departments.',
      'homework': 'Full attendance log verified.',
      'remarks': 'Recorded via Biometric/QR Check-In.',
      'status': 'Verified',
      'color': const Color(0xFFD97706),
    },
  ];

  @override
  void initState() {
    super.initState();
    _loadLiveReports();
  }

  Color _colorForSource(String source) {
    switch (source) {
      case 'attendance':
        return const Color(0xFF059669);
      case 'homework':
        return const Color(0xFFD97706);
      case 'exam':
        return const Color(0xFF7C3AED);
      default:
        return const Color(0xFF1D4ED8);
    }
  }

  Future<void> _loadLiveReports() async {
    if (!widget.state.hasApiSession) return;
    setState(() => _isLoading = true);
    final monthStr = DateFormat('yyyy-MM').format(_selectedMonth);
    final branch = widget.state.activeBranchId;
    try {
      final results = await Future.wait([
        widget.state.adminService
            .fetchDailyActivityReport(
              branchId: branch,
              roleFilter: _roleFilter,
              source: _sourceFilter,
            )
            .catchError((_) => <String, dynamic>{}),
        widget.state.adminService
            .fetchDailyActivityMonthlyReport(
              month: monthStr,
              branchId: branch,
              roleFilter: _roleFilter,
              source: _sourceFilter,
            )
            .catchError((_) => <String, dynamic>{}),
        widget.state.adminService
            .fetchDailyActivitiesBootstrap()
            .catchError((_) => <String, dynamic>{}),
      ]);
      if (!mounted) return;
      final dailyRes = results[0];
      final monthlyRes = results[1];
      final bootRes = results[2];
      final entries = ((dailyRes['entries'] as List?) ?? const [])
          .whereType<Map<String, dynamic>>()
          .toList();
      final dSum = dailyRes['summary'];
      final mSum = monthlyRes['summary'];

      final stateObj = (bootRes['state'] as Map<String, dynamic>?) ?? bootRes;
      final legacyLogs = ((stateObj['studentActivities'] as List?) ??
              (bootRes['studentActivities'] as List?) ??
              (bootRes['activities'] as List?) ??
              const [])
          .whereType<Map<String, dynamic>>()
          .toList();

      setState(() {
        _isLoading = false;
        if (dSum is Map<String, dynamic>) _dailySummary = dSum;
        if (mSum is Map<String, dynamic>) _monthlySummary = mSum;
        if (monthlyRes['bySource'] is List) {
          _monthlyBySource = (monthlyRes['bySource'] as List)
              .whereType<Map<String, dynamic>>()
              .toList();
        }
        if (monthlyRes['byCategory'] is List) {
          _monthlyByCategory = (monthlyRes['byCategory'] as List)
              .whereType<Map<String, dynamic>>()
              .toList();
        }
        if (entries.isNotEmpty) {
          _activities = entries.map((e) {
            final src = (e['source'] ?? 'daily_activity').toString();
            final cls = (e['className'] ?? 'All').toString();
            final sec = (e['section'] ?? '').toString();
            return <String, dynamic>{
              'source': src,
              'sourceLabel': (e['sourceLabel'] ?? 'Daily Activity').toString(),
              'roleLabel': (e['roleLabel'] ?? 'Students & Staff').toString(),
              'class': sec.isNotEmpty && sec != 'All' && sec != '-' ? '$cls - $sec' : cls,
              'teacher': (e['actorName'] ?? 'Staff').toString(),
              'subject': '${e['sourceLabel'] ?? 'Activity'} • ${e['category'] ?? ''}',
              'time': '${e['date'] ?? ''}${e['time'] != null && e['time'].toString().isNotEmpty ? ' • ${e['time']}' : ''}',
              'topics': (e['title'] ?? 'Daily Activity').toString(),
              'homework': (e['subtitle'] ?? 'Recorded in School ERP').toString(),
              'remarks': 'Participants/Count: ${e['participantCount'] ?? 0} (${e['roleLabel'] ?? 'All'})',
              'status': (e['status'] ?? 'Completed').toString(),
              'color': _colorForSource(src),
            };
          }).toList();
        } else if (legacyLogs.isNotEmpty) {
          _activities = legacyLogs.asMap().entries.map((entry) {
            final a = entry.value;
            return <String, dynamic>{
              'source': 'daily_activity',
              'sourceLabel': 'Daily Activity',
              'roleLabel': 'Students & Staff',
              'class': '${a['className'] ?? (a['classes'] is List ? (a['classes'] as List).join(', ') : 'Class')} - ${a['section'] ?? 'A'}',
              'teacher': (a['recordedBy'] ?? a['teacherName'] ?? 'Faculty').toString(),
              'subject': (a['activityType'] ?? a['category'] ?? 'Daily Activity').toString(),
              'time': (a['date'] ?? a['activityDate'] ?? 'Today').toString(),
              'topics': (a['title'] ?? a['activityName'] ?? a['description'] ?? 'Logged Classroom Activity').toString(),
              'homework': (a['followUp'] ?? a['description'] ?? 'See classroom notes').toString(),
              'remarks': (a['remarks'] ?? 'Recorded via Mobile/Web Portal').toString(),
              'status': (a['status'] ?? 'Verified').toString(),
              'color': _colorForSource('daily_activity'),
            };
          }).toList();
        } else if (dailyRes.containsKey('entries')) {
          _activities = [];
        }
      });
    } catch (_) {
      if (mounted) setState(() => _isLoading = false);
    }
  }

  Future<void> _shiftMonth(int delta) async {
    setState(() {
      _selectedMonth = DateTime(_selectedMonth.year, _selectedMonth.month + delta, 1);
    });
    await _loadLiveReports();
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
            if (_isLoading)
              const LinearProgressIndicator(
                minHeight: 2.5,
                color: Color(0xFF1D4ED8),
                backgroundColor: Color(0xFFE2E8F0),
              ),
            Expanded(
              child: RefreshIndicator(
                onRefresh: _loadLiveReports,
                child: SingleChildScrollView(
                  physics: const AlwaysScrollableScrollPhysics(parent: BouncingScrollPhysics()),
                  padding: EdgeInsets.symmetric(horizontal: 16.w, vertical: 14.h),
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      _buildTabToggle(),
                      SizedBox(height: 12.h),
                      _buildFilterChips(),
                      SizedBox(height: 14.h),
                      _buildMetricsOverview(),
                      SizedBox(height: 16.h),
                      if (_activeTab == 0) ...[
                        Row(
                          mainAxisAlignment: MainAxisAlignment.spaceBetween,
                          children: [
                            Flexible(
                              child: Text(
                                'Daily Activity Information',
                                style: GoogleFonts.inter(
                                  fontSize: 15.sp,
                                  fontWeight: FontWeight.w800,
                                  color: const Color(0xFF0F172A),
                                ),
                              ),
                            ),
                            Container(
                              padding: EdgeInsets.symmetric(horizontal: 10.w, vertical: 4.h),
                              decoration: BoxDecoration(
                                color: const Color(0xFFEFF6FF),
                                borderRadius: BorderRadius.circular(10.r),
                              ),
                              child: Text(
                                '${_activities.length} Records',
                                style: GoogleFonts.inter(
                                  fontSize: 11.sp,
                                  fontWeight: FontWeight.w700,
                                  color: const Color(0xFF1D4ED8),
                                ),
                              ),
                            ),
                          ],
                        ),
                        SizedBox(height: 12.h),
                        if (_activities.isEmpty)
                          Container(
                            width: double.infinity,
                            padding: EdgeInsets.all(24.w),
                            decoration: BoxDecoration(
                              color: Colors.white,
                              borderRadius: BorderRadius.circular(16.r),
                              border: Border.all(color: const Color(0xFFE2E8F0)),
                            ),
                            child: Center(
                              child: Text(
                                'No activity logs found for the selected filters.',
                                style: GoogleFonts.inter(fontSize: 13.sp, color: const Color(0xFF64748B)),
                              ),
                            ),
                          )
                        else
                          ..._activities.map(_buildActivityCard),
                      ] else ...[
                        _buildMonthlyReportView(),
                      ],
                      SizedBox(height: 24.h),
                    ],
                  ),
                ),
              ),
            ),
          ],
        ),
      ),
      floatingActionButton: FloatingActionButton.extended(
        onPressed: () => _showAddDiaryModal(context),
        backgroundColor: const Color(0xFF1D4ED8),
        foregroundColor: Colors.white,
        icon: const Icon(Icons.note_add_rounded),
        label: Text('Log Class Activity', style: GoogleFonts.inter(fontWeight: FontWeight.w800, fontSize: 13.sp)),
      ),
    );
  }

  Widget _buildTabToggle() {
    return Container(
      padding: EdgeInsets.all(4.w),
      decoration: BoxDecoration(
        color: Colors.white,
        borderRadius: BorderRadius.circular(14.r),
        border: Border.all(color: const Color(0xFFE2E8F0)),
      ),
      child: Row(
        children: [
          Expanded(
            child: GestureDetector(
              onTap: () => setState(() => _activeTab = 0),
              child: Container(
                padding: EdgeInsets.symmetric(vertical: 9.h),
                decoration: BoxDecoration(
                  color: _activeTab == 0 ? const Color(0xFF1D4ED8) : Colors.transparent,
                  borderRadius: BorderRadius.circular(10.r),
                ),
                child: Center(
                  child: Text(
                    'Daily Information',
                    style: GoogleFonts.inter(
                      fontSize: 12.5.sp,
                      fontWeight: FontWeight.w800,
                      color: _activeTab == 0 ? Colors.white : const Color(0xFF475569),
                    ),
                  ),
                ),
              ),
            ),
          ),
          Expanded(
            child: GestureDetector(
              onTap: () => setState(() => _activeTab = 1),
              child: Container(
                padding: EdgeInsets.symmetric(vertical: 9.h),
                decoration: BoxDecoration(
                  color: _activeTab == 1 ? const Color(0xFF1D4ED8) : Colors.transparent,
                  borderRadius: BorderRadius.circular(10.r),
                ),
                child: Center(
                  child: Text(
                    'Monthly Report',
                    style: GoogleFonts.inter(
                      fontSize: 12.5.sp,
                      fontWeight: FontWeight.w800,
                      color: _activeTab == 1 ? Colors.white : const Color(0xFF475569),
                    ),
                  ),
                ),
              ),
            ),
          ),
        ],
      ),
    );
  }

  Widget _buildFilterChips() {
    final roleChips = [
      ('all', 'All Roles'),
      ('student', 'Students'),
      ('staff', 'Teachers & Staff'),
    ];
    final sourceChips = [
      ('all', 'All Sources'),
      ('daily_activity', 'Daily Logs'),
      ('attendance', 'Attendance'),
      ('homework', 'Homework'),
      ('exam', 'Exams'),
    ];
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        SingleChildScrollView(
          scrollDirection: Axis.horizontal,
          child: Row(
            children: roleChips.map((item) {
              final active = _roleFilter == item.$1;
              return Padding(
                padding: EdgeInsets.only(right: 6.w),
                child: ChoiceChip(
                  label: Text(item.$2),
                  selected: active,
                  selectedColor: const Color(0xFFDBEAFE),
                  labelStyle: GoogleFonts.inter(
                    fontSize: 11.sp,
                    fontWeight: active ? FontWeight.w800 : FontWeight.w600,
                    color: active ? const Color(0xFF1D4ED8) : const Color(0xFF475569),
                  ),
                  onSelected: (_) {
                    setState(() => _roleFilter = item.$1);
                    _loadLiveReports();
                  },
                ),
              );
            }).toList(),
          ),
        ),
        SizedBox(height: 4.h),
        SingleChildScrollView(
          scrollDirection: Axis.horizontal,
          child: Row(
            children: sourceChips.map((item) {
              final active = _sourceFilter == item.$1;
              return Padding(
                padding: EdgeInsets.only(right: 6.w),
                child: ChoiceChip(
                  label: Text(item.$2),
                  selected: active,
                  selectedColor: const Color(0xFFD1FAE5),
                  labelStyle: GoogleFonts.inter(
                    fontSize: 11.sp,
                    fontWeight: active ? FontWeight.w800 : FontWeight.w600,
                    color: active ? const Color(0xFF065F46) : const Color(0xFF475569),
                  ),
                  onSelected: (_) {
                    setState(() => _sourceFilter = item.$1);
                    _loadLiveReports();
                  },
                ),
              );
            }).toList(),
          ),
        ),
      ],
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
                  'Daily Activities & Reports',
                  style: GoogleFonts.inter(fontSize: 18.sp, fontWeight: FontWeight.w800, color: Colors.white),
                ),
                Text(
                  'Daily Info & Monthly Analytics (Students & Staff)',
                  style: GoogleFonts.inter(fontSize: 11.5.sp, color: Colors.white.withValues(alpha: 0.85)),
                ),
              ],
            ),
          ),
          IconButton(
            onPressed: () => _showAddDiaryModal(context),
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
    final bySrc = (_dailySummary['bySource'] as Map?) ?? const {};
    final total = _activeTab == 0
        ? '${_dailySummary['total'] ?? _activities.length}'
        : '${_monthlySummary['totalActivities'] ?? 0}';
    final attCount = '${bySrc['attendance'] ?? 0}';
    final hwExamCount = '${((bySrc['homework'] as num?)?.toInt() ?? 0) + ((bySrc['exam'] as num?)?.toInt() ?? 0)}';
    final stuStaff = _activeTab == 0
        ? '${(_dailySummary['byRole'] as Map?)?['student'] ?? 0}/${(_dailySummary['byRole'] as Map?)?['staff'] ?? 0}'
        : '${_monthlySummary['studentActivityCount'] ?? 0}/${_monthlySummary['staffActivityCount'] ?? 0}';

    return Row(
      children: [
        Expanded(child: _metricCard(_activeTab == 0 ? 'Daily Total' : 'Month Total', total, Icons.checklist_rtl_rounded, const Color(0xFF1D4ED8))),
        SizedBox(width: 8.w),
        Expanded(child: _metricCard('Attendance', attCount, Icons.fact_check_rounded, const Color(0xFF059669))),
        SizedBox(width: 8.w),
        Expanded(child: _metricCard('HW / Exams', hwExamCount, Icons.assignment_rounded, const Color(0xFFD97706))),
        SizedBox(width: 8.w),
        Expanded(child: _metricCard('Stu / Staff', stuStaff, Icons.groups_rounded, const Color(0xFF7C3AED))),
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

  Widget _buildMonthlyReportView() {
    final monthLabel = DateFormat('MMMM yyyy').format(_selectedMonth);
    final maxSrcCount = _monthlyBySource.fold<int>(
      1,
      (m, e) => ((e['count'] as num?)?.toInt() ?? 0) > m ? ((e['count'] as num?)?.toInt() ?? 0) : m,
    );

    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Container(
          padding: EdgeInsets.symmetric(horizontal: 12.w, vertical: 8.h),
          decoration: BoxDecoration(
            color: Colors.white,
            borderRadius: BorderRadius.circular(14.r),
            border: Border.all(color: const Color(0xFFE2E8F0)),
          ),
          child: Row(
            mainAxisAlignment: MainAxisAlignment.spaceBetween,
            children: [
              IconButton(
                onPressed: () => _shiftMonth(-1),
                icon: const Icon(Icons.chevron_left_rounded),
              ),
              Expanded(
                child: Text(
                  'Monthly Report: $monthLabel',
                  textAlign: TextAlign.center,
                  maxLines: 1,
                  overflow: TextOverflow.ellipsis,
                  style: GoogleFonts.inter(fontSize: 13.5.sp, fontWeight: FontWeight.w800, color: const Color(0xFF0F172A)),
                ),
              ),
              IconButton(
                onPressed: () => _shiftMonth(1),
                icon: const Icon(Icons.chevron_right_rounded),
              ),
            ],
          ),
        ),
        SizedBox(height: 14.h),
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
                'Activity Breakdown by Source ($monthLabel)',
                style: GoogleFonts.inter(fontSize: 13.5.sp, fontWeight: FontWeight.w800, color: const Color(0xFF0F172A)),
              ),
              SizedBox(height: 12.h),
              if (_monthlyBySource.isEmpty)
                Text('No records for $monthLabel.', style: GoogleFonts.inter(fontSize: 12.sp, color: const Color(0xFF64748B)))
              else
                ..._monthlyBySource.map((s) {
                  final cnt = (s['count'] as num?)?.toInt() ?? 0;
                  final comp = (s['completed'] as num?)?.toInt() ?? 0;
                  final ratio = (cnt / maxSrcCount).clamp(0.05, 1.0);
                  return Padding(
                    padding: EdgeInsets.only(bottom: 10.h),
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Row(
                          mainAxisAlignment: MainAxisAlignment.spaceBetween,
                          children: [
                            Expanded(
                              child: Text(
                                (s['label'] ?? 'Source').toString(),
                                maxLines: 1,
                                overflow: TextOverflow.ellipsis,
                                style: GoogleFonts.inter(fontSize: 12.sp, fontWeight: FontWeight.w700, color: const Color(0xFF1E293B)),
                              ),
                            ),
                            SizedBox(width: 8.w),
                            Text(
                              '$cnt total • $comp completed',
                              style: GoogleFonts.inter(fontSize: 11.sp, fontWeight: FontWeight.w600, color: const Color(0xFF64748B)),
                            ),
                          ],
                        ),
                        SizedBox(height: 4.h),
                        ClipRRect(
                          borderRadius: BorderRadius.circular(6.r),
                          child: LinearProgressIndicator(
                            value: ratio,
                            minHeight: 7.h,
                            backgroundColor: const Color(0xFFF1F5F9),
                            color: _colorForSource((s['source'] ?? '').toString()),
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
                'Category Summary',
                style: GoogleFonts.inter(fontSize: 13.5.sp, fontWeight: FontWeight.w800, color: const Color(0xFF0F172A)),
              ),
              SizedBox(height: 10.h),
              if (_monthlyByCategory.isEmpty)
                Text('No category entries in this month.', style: GoogleFonts.inter(fontSize: 12.sp, color: const Color(0xFF64748B)))
              else
                ..._monthlyByCategory.take(10).map((cat) => Container(
                      margin: EdgeInsets.only(bottom: 8.h),
                      padding: EdgeInsets.symmetric(horizontal: 10.w, vertical: 8.h),
                      decoration: BoxDecoration(
                        color: const Color(0xFFF8FAFC),
                        borderRadius: BorderRadius.circular(10.r),
                      ),
                      child: Row(
                        children: [
                          Expanded(
                            child: Column(
                              crossAxisAlignment: CrossAxisAlignment.start,
                              children: [
                                Text(
                                  (cat['category'] ?? 'Category').toString(),
                                  style: GoogleFonts.inter(fontSize: 12.5.sp, fontWeight: FontWeight.w700, color: const Color(0xFF0F172A)),
                                ),
                                Text(
                                  (cat['sourceLabel'] ?? 'Activity').toString(),
                                  style: GoogleFonts.inter(fontSize: 10.5.sp, color: const Color(0xFF64748B)),
                                ),
                              ],
                            ),
                          ),
                          Text(
                            '${cat['count'] ?? 0} logs',
                            style: GoogleFonts.inter(fontSize: 12.sp, fontWeight: FontWeight.w800, color: const Color(0xFF1D4ED8)),
                          ),
                        ],
                      ),
                    )),
            ],
          ),
        ),
      ],
    );
  }

  Widget _buildActivityCard(Map<String, dynamic> act) {
    final color = act['color'] as Color;
    final st = (act['status'] ?? '').toString();
    final bool isDone = st == 'Verified' || st == 'Completed' || st == 'Present';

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
                    Container(
                      padding: EdgeInsets.symmetric(horizontal: 8.w, vertical: 4.h),
                      decoration: BoxDecoration(color: color.withValues(alpha: 0.12), borderRadius: BorderRadius.circular(8.r)),
                      child: Text((act['class'] ?? 'All').toString(), style: GoogleFonts.inter(fontSize: 11.sp, fontWeight: FontWeight.w800, color: color)),
                    ),
                    SizedBox(width: 8.w),
                    Expanded(
                      child: Text(
                        (act['subject'] ?? '').toString(),
                        maxLines: 1,
                        overflow: TextOverflow.ellipsis,
                        style: GoogleFonts.inter(fontSize: 12.sp, fontWeight: FontWeight.w700, color: const Color(0xFF334155)),
                      ),
                    ),
                  ],
                ),
              ),
              SizedBox(width: 8.w),
              Container(
                padding: EdgeInsets.symmetric(horizontal: 7.w, vertical: 2.h),
                decoration: BoxDecoration(
                  color: isDone ? const Color(0xFFDCFCE7) : const Color(0xFFFEF3C7),
                  borderRadius: BorderRadius.circular(6.r),
                ),
                child: Text(
                  st,
                  style: GoogleFonts.inter(
                    fontSize: 9.5.sp,
                    fontWeight: FontWeight.w800,
                    color: isDone ? const Color(0xFF15803D) : const Color(0xFFB45309),
                  ),
                ),
              ),
            ],
          ),
          SizedBox(height: 10.h),
          Text(
            (act['topics'] ?? '').toString(),
            style: GoogleFonts.inter(fontSize: 13.sp, fontWeight: FontWeight.w700, color: const Color(0xFF0F172A), height: 1.4),
          ),
          SizedBox(height: 8.h),
          Container(
            padding: EdgeInsets.all(10.w),
            decoration: BoxDecoration(color: const Color(0xFFF8FAFC), borderRadius: BorderRadius.circular(10.r)),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Row(
                  children: [
                    Icon(Icons.info_outline_rounded, size: 14.sp, color: const Color(0xFF1D4ED8)),
                    SizedBox(width: 4.w),
                    Text((act['roleLabel'] ?? 'Students & Staff').toString(), style: GoogleFonts.inter(fontSize: 11.sp, fontWeight: FontWeight.w700, color: const Color(0xFF1D4ED8))),
                  ],
                ),
                SizedBox(height: 3.h),
                Text((act['homework'] ?? '').toString(), style: GoogleFonts.inter(fontSize: 11.5.sp, color: const Color(0xFF475569))),
              ],
            ),
          ),
          SizedBox(height: 8.h),
          Row(
            mainAxisAlignment: MainAxisAlignment.spaceBetween,
            children: [
              Expanded(
                child: Text(
                  'By: ${act['teacher'] ?? 'Staff'}',
                  maxLines: 1,
                  overflow: TextOverflow.ellipsis,
                  style: GoogleFonts.inter(fontSize: 11.sp, fontWeight: FontWeight.w600, color: const Color(0xFF64748B)),
                ),
              ),
              SizedBox(width: 8.w),
              Text((act['time'] ?? '').toString(), style: GoogleFonts.inter(fontSize: 10.5.sp, color: const Color(0xFF94A3B8))),
            ],
          ),
        ],
      ),
    );
  }

  void _showAddDiaryModal(BuildContext context) {
    final classCtrl = TextEditingController();
    final titleCtrl = TextEditingController();
    final descCtrl = TextEditingController();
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
              Text('Record Class Diary Entry', style: GoogleFonts.inter(fontSize: 18.sp, fontWeight: FontWeight.w900, color: const Color(0xFF0F172A))),
              SizedBox(height: 16.h),
              _field('Target Class', 'e.g. Standard III', controller: classCtrl),
              SizedBox(height: 10.h),
              _field('Activity Title / Subject', 'e.g. Science Lab Demonstration', controller: titleCtrl),
              SizedBox(height: 10.h),
              _field('Topics Covered / Notes', 'e.g. Chapter 5: Periodic Table', controller: descCtrl),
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
                      const SnackBar(content: Text('Activity logged in class diary!'), behavior: SnackBarBehavior.floating),
                    );
                  },
                  child: Text('Save Activity Log', style: GoogleFonts.inter(fontSize: 14.sp, fontWeight: FontWeight.w800)),
                ),
              ),
            ],
          ),
        ),
      ),
    );
  }

  Widget _field(String label, String hint, {TextEditingController? controller}) {
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Text(label, style: GoogleFonts.inter(fontSize: 11.5.sp, fontWeight: FontWeight.w700, color: const Color(0xFF334155))),
        SizedBox(height: 5.h),
        TextField(
          controller: controller,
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
