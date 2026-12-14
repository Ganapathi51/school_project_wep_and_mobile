import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:flutter_screenutil/flutter_screenutil.dart';
import 'package:google_fonts/google_fonts.dart';
import 'package:jhschool_admin/state/app_state.dart';

class AdminDailyActivitiesScreen extends StatefulWidget {
  final AppState state;

  const AdminDailyActivitiesScreen({super.key, required this.state});

  @override
  State<AdminDailyActivitiesScreen> createState() => _AdminDailyActivitiesScreenState();
}

class _AdminDailyActivitiesScreenState extends State<AdminDailyActivitiesScreen> {
  List<Map<String, dynamic>> _activities = [
    {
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
      'class': 'Class 6 - B',
      'teacher': 'Aisha Parveen',
      'subject': 'English Language',
      'time': 'Today, 01:15 PM',
      'topics': 'Tense forms explanation (Past Continuous). Reading comprehension pages 44-46.',
      'homework': 'Write 5 sentences in past continuous tense.',
      'remarks': 'All students completed reading activity on time.',
      'status': 'Verified',
      'color': const Color(0xFF059669),
    },
    {
      'class': 'UKG - ZAHRA',
      'teacher': 'Khadija Banu',
      'subject': 'Early Childhood Activities',
      'time': 'Today, 11:45 AM',
      'topics': 'Color identification with building blocks. Islamic manners: saying Bismillah before food.',
      'homework': 'Practice tracing alphabet letter D & E.',
      'remarks': 'Healthy snack time enjoyed by all children.',
      'status': 'Pending Approval',
      'color': const Color(0xFF7C3AED),
    },
    {
      'class': 'Class 9 - A',
      'teacher': 'Abdul Kareem',
      'subject': 'Physics & Chemistry',
      'time': 'Today, 10:30 AM',
      'topics': 'Law of Conservation of Mass lab experiment demonstration.',
      'homework': 'Complete record notebook experiment #3.',
      'remarks': 'Lab safety protocols observed well.',
      'status': 'Verified',
      'color': const Color(0xFFD97706),
    },
  ];

  @override
  void initState() {
    super.initState();
    if (widget.state.hasApiSession) {
      _activities = [];
    }
    _loadLiveActivities();
  }

  Future<void> _loadLiveActivities() async {
    if (!widget.state.hasApiSession) return;
    try {
      final boot = await widget.state.adminService.fetchDailyActivitiesBootstrap();
      if (!mounted) return;
      final stateObj = (boot['state'] as Map<String, dynamic>?) ?? boot;
      final logs = ((stateObj['studentActivities'] as List?) ??
              (boot['studentActivities'] as List?) ??
              const [])
          .whereType<Map<String, dynamic>>()
          .toList();

      const palette = [Color(0xFF1D4ED8), Color(0xFF059669), Color(0xFF7C3AED), Color(0xFFD97706)];
      setState(() {
        _activities = logs.asMap().entries.map((entry) {
          final a = entry.value;
          return <String, dynamic>{
            'class': '${a['className'] ?? 'Class'} - ${a['section'] ?? 'A'}',
            'teacher': (a['recordedBy'] ?? a['teacherName'] ?? 'Faculty').toString(),
            'subject': (a['activityType'] ?? a['category'] ?? 'Daily Activity').toString(),
            'time': (a['date'] ?? 'Today').toString(),
            'topics': (a['title'] ?? a['description'] ?? 'Logged Classroom Activity').toString(),
            'homework': (a['followUp'] ?? 'See classroom notes').toString(),
            'remarks': (a['remarks'] ?? 'Recorded via Mobile/Web Portal').toString(),
            'status': (a['status'] ?? 'Verified').toString(),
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
                            'Class Learning Diaries Today',
                            style: GoogleFonts.inter(fontSize: 15.sp, fontWeight: FontWeight.w800, color: const Color(0xFF0F172A)),
                          ),
                        ),
                        Container(
                          padding: EdgeInsets.symmetric(horizontal: 10.w, vertical: 4.h),
                          decoration: BoxDecoration(color: const Color(0xFFEFF6FF), borderRadius: BorderRadius.circular(10.r)),
                          child: Text(
                            '04 May 2026',
                            style: GoogleFonts.inter(fontSize: 11.sp, fontWeight: FontWeight.w700, color: const Color(0xFF1D4ED8)),
                          ),
                        ),
                      ],
                    ),
                    SizedBox(height: 12.h),
                    ..._activities.map((act) => _buildActivityCard(act)),
                    SizedBox(height: 24.h),
                  ],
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
                  'Daily Activities & Diary',
                  style: GoogleFonts.inter(fontSize: 18.sp, fontWeight: FontWeight.w800, color: Colors.white),
                ),
                Text(
                  'Class-wise Teaching Logs & Student Remarks',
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
    return Row(
      children: [
        Expanded(child: _metricCard('Logs Today', '42 Classes', Icons.checklist_rtl_rounded, const Color(0xFF1D4ED8))),
        SizedBox(width: 8.w),
        Expanded(child: _metricCard('Submitted', '100%', Icons.check_circle_outline_rounded, const Color(0xFF059669))),
        SizedBox(width: 8.w),
        Expanded(child: _metricCard('Remarks', '128', Icons.chat_bubble_outline_rounded, const Color(0xFF7C3AED))),
        SizedBox(width: 8.w),
        Expanded(child: _metricCard('Parent Views', '85%', Icons.visibility_outlined, const Color(0xFFD97706))),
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

  Widget _buildActivityCard(Map<String, dynamic> act) {
    final color = act['color'] as Color;
    final bool isVerified = act['status'] == 'Verified';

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
                      child: Text(act['class'], style: GoogleFonts.inter(fontSize: 11.sp, fontWeight: FontWeight.w800, color: color)),
                    ),
                    SizedBox(width: 8.w),
                    Expanded(
                      child: Text(
                        act['subject'],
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
                  color: isVerified ? const Color(0xFFDCFCE7) : const Color(0xFFFEF3C7),
                  borderRadius: BorderRadius.circular(6.r),
                ),
                child: Text(
                  act['status'],
                  style: GoogleFonts.inter(
                    fontSize: 9.5.sp,
                    fontWeight: FontWeight.w800,
                    color: isVerified ? const Color(0xFF15803D) : const Color(0xFFB45309),
                  ),
                ),
              ),
            ],
          ),
          SizedBox(height: 10.h),
          Text(
            act['topics'],
            style: GoogleFonts.inter(fontSize: 13.sp, fontWeight: FontWeight.w600, color: const Color(0xFF0F172A), height: 1.4),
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
                    Icon(Icons.assignment_outlined, size: 14.sp, color: const Color(0xFF1D4ED8)),
                    SizedBox(width: 4.w),
                    Text('Homework Assigned:', style: GoogleFonts.inter(fontSize: 11.sp, fontWeight: FontWeight.w700, color: const Color(0xFF1D4ED8))),
                  ],
                ),
                SizedBox(height: 3.h),
                Text(act['homework'], style: GoogleFonts.inter(fontSize: 11.5.sp, color: const Color(0xFF475569))),
              ],
            ),
          ),
          SizedBox(height: 8.h),
          Row(
            mainAxisAlignment: MainAxisAlignment.spaceBetween,
            children: [
              Expanded(
                child: Text(
                  'Teacher: ${act['teacher']}',
                  maxLines: 1,
                  overflow: TextOverflow.ellipsis,
                  style: GoogleFonts.inter(fontSize: 11.sp, fontWeight: FontWeight.w600, color: const Color(0xFF64748B)),
                ),
              ),
              SizedBox(width: 8.w),
              Text(act['time'], style: GoogleFonts.inter(fontSize: 10.5.sp, color: const Color(0xFF94A3B8))),
            ],
          ),
        ],
      ),
    );
  }

  void _showAddDiaryModal(BuildContext context) {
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
              _field('Target Class', 'e.g. Class 10 - A'),
              SizedBox(height: 10.h),
              _field('Subject & Periods', 'e.g. Science - Period 3 & 4'),
              SizedBox(height: 10.h),
              _field('Topics Covered Today', 'e.g. Chapter 5: Periodic Table'),
              SizedBox(height: 10.h),
              _field('Homework Given', 'e.g. Memorize first 20 elements'),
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

