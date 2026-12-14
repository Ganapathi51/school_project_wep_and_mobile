import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:flutter_screenutil/flutter_screenutil.dart';
import 'package:google_fonts/google_fonts.dart';
import 'package:jhschool_portal/state/app_state.dart';
import 'package:jhschool_portal/widgets/notification_sheet.dart';

class StudentNoticesScreen extends StatefulWidget {
  final AppState? state;

  const StudentNoticesScreen({super.key, this.state});

  @override
  State<StudentNoticesScreen> createState() => _StudentNoticesScreenState();
}

class _StudentNoticesScreenState extends State<StudentNoticesScreen> {
  int _refreshKey = 0;
  String _currentView = 'list'; // 'list' or 'detail'
  String _activeFilter = 'All';
  int _selectedNoticeIndex = 0;

  final List<String> _filters = const ['All', 'Academic', 'General', 'Holiday', 'Event'];

  List<Map<String, dynamic>> _notices = List<Map<String, dynamic>>.from(_defaultNotices);

  static const List<Map<String, dynamic>> _defaultNotices = [
    {
      'id': 'reopening',
      'title': 'School Reopening Notice',
      'category': 'Academic',
      'categoryColor': Color(0xFF1D61E7),
      'categoryBg': Color(0xFFEFF6FF),
      'icon': Icons.school_rounded,
      'iconColor': Color(0xFF1D61E7),
      'iconBg': Color(0xFFDBEAFE),
      'snippet': 'School will reopen on 1st June 2025 for all classes. Students are requested...',
      'date': '28 May 2025',
      'author': 'School Administration',
      'bannerTitle': 'Welcome Back\nto JH School!',
      'content': 'Dear Parents and Students,\n\nWe are happy to inform you that the school will reopen on 1st June 2025 for all classes.\n\nStudents are requested to come in proper uniform and bring their necessary books and stationery.\n\nKindly ensure your child\'s timely attendance and cooperation.\n\nFor any further queries, contact the school office.\n\nThank you,\nJH School Administration',
      'attachment': {
        'name': 'School_Reopening_Guidelines.pdf',
        'size': '2.4 MB',
      },
    },
    {
      'id': 'ptm',
      'title': 'PTM Schedule',
      'category': 'General',
      'categoryColor': Color(0xFF16A34A),
      'categoryBg': Color(0xFFDCFCE7),
      'icon': Icons.groups_rounded,
      'iconColor': Color(0xFF16A34A),
      'iconBg': Color(0xFFDCFCE7),
      'snippet': 'Parent-Teacher Meeting will be held on 10th June 2025. Kindly attend...',
      'date': '25 May 2025',
      'author': 'Principal Office',
      'bannerTitle': 'Parent-Teacher\nMeeting 2025',
      'content': 'Dear Parents,\n\nThe upcoming Parent-Teacher Meeting (PTM) for Term 1 progress discussion is scheduled for 10th June 2025.\n\nTiming: 09:30 AM to 01:00 PM.\n\nPlease carry your child\'s school diary and student ID card for entry.\n\nWarm regards,\nPrincipal',
      'attachment': {
        'name': 'PTM_Time_Slots.pdf',
        'size': '1.2 MB',
      },
    },
    {
      'id': 'summer_holidays',
      'title': 'Summer Holidays',
      'category': 'Holiday',
      'categoryColor': Color(0xFFD97706),
      'categoryBg': Color(0xFFFEF3C7),
      'icon': Icons.calendar_today_rounded,
      'iconColor': Color(0xFFD97706),
      'iconBg': Color(0xFFFEF3C7),
      'snippet': 'Summer holidays will be from 15th May 2025 to 31st May 2025. School will reopen...',
      'date': '20 May 2025',
      'author': 'Academic Coordinator',
      'bannerTitle': 'Enjoy Your\nSummer Break!',
      'content': 'Dear Students and Parents,\n\nThe school will remain closed for Summer Vacation from 15th May 2025 to 31st May 2025.\n\nHoliday homework worksheets have been distributed in the student portal. Have a safe, refreshing holiday!\n\nBest Wishes,\nJH School Management',
      'attachment': {
        'name': 'Summer_Holiday_Tasks.pdf',
        'size': '3.1 MB',
      },
    },
    {
      'id': 'annual_day',
      'title': 'Annual Day Celebration',
      'category': 'Event',
      'categoryColor': Color(0xFF8B5CF6),
      'categoryBg': Color(0xFFF3E8FF),
      'icon': Icons.campaign_rounded,
      'iconColor': Color(0xFF8B5CF6),
      'iconBg': Color(0xFFF3E8FF),
      'snippet': 'Annual Day celebration will be held on 25th April 2025 at the school auditorium...',
      'date': '15 Apr 2025',
      'author': 'Cultural Committee',
      'bannerTitle': 'Annual Day 2025\nCelebrations',
      'content': 'Dear All,\n\nWe are delighted to invite all students and parents to our Grand Annual Day Celebration on 25th April 2025 at the school main auditorium.\n\nCultural dance performances, skits, and prize distribution for academic excellence will take place.\n\nYours sincerely,\nCultural Committee',
      'attachment': {
        'name': 'Annual_Day_Program_Schedule.pdf',
        'size': '4.5 MB',
      },
    },
    {
      'id': 'uniform_guidelines',
      'title': 'New Uniform Guidelines',
      'category': 'General',
      'categoryColor': Color(0xFF16A34A),
      'categoryBg': Color(0xFFDCFCE7),
      'icon': Icons.description_rounded,
      'iconColor': Color(0xFFEF4444),
      'iconBg': Color(0xFFFEE2E2),
      'snippet': 'Students are instructed to follow the new uniform guidelines from the next academic year.',
      'date': '10 Apr 2025',
      'author': 'Discipline In-charge',
      'bannerTitle': 'School Uniform\nPolicy Update',
      'content': 'Dear Parents,\n\nPlease take note of the updated uniform guidelines starting from the upcoming academic term.\n\nRegular uniform on Monday to Thursday, and sports track suit on Fridays. All students must wear black formal shoes and neat socks.\n\nThank you for your cooperation.\nOffice of Student Affairs',
      'attachment': {
        'name': 'Uniform_Code_Catalog.pdf',
        'size': '1.8 MB',
      },
    },
  ];

  @override
  void initState() {
    super.initState();
    if (widget.state?.hasApiSession == true) {
      _notices = [];
    }
    _loadLiveNotices();
  }

  Future<void> _loadLiveNotices() async {
    final state = widget.state;
    if (state == null || !state.hasApiSession) return;
    try {
      final events = await state.studentService.fetchNotices();
      if (!mounted) return;
      if (events.isEmpty) {
        setState(() => _notices = []);
        return;
      }
      const palette = [
        [Color(0xFF1D61E7), Color(0xFFEFF6FF), Color(0xFFDBEAFE)],
        [Color(0xFF10B981), Color(0xFFECFDF5), Color(0xFFD1FAE5)],
        [Color(0xFF8B5CF6), Color(0xFFF5F3FF), Color(0xFFEDE9FE)],
        [Color(0xFFF59E0B), Color(0xFFFFFBEB), Color(0xFFFEF3C7)],
      ];
      setState(() {
        _notices = events.asMap().entries.map((entry) {
          final ev = entry.value;
          final colors = palette[entry.key % palette.length];
          final title = (ev['name'] ?? ev['title'] ?? 'School Notice').toString();
          final type = (ev['eventType'] ?? ev['type'] ?? 'Event').toString();
          final category = _filters.contains(type) ? type : 'Event';
          final description = (ev['description'] ?? ev['venue'] ?? title).toString();
          final date = (ev['date'] ?? ev['startDate'] ?? ev['academicYear'] ?? 'Upcoming').toString();
          final branchName = (ev['branchName'] ?? 'School Administration').toString();
          return <String, dynamic>{
            'id': (ev['id'] ?? 'ev-${entry.key}').toString(),
            'title': title,
            'category': category,
            'categoryColor': colors[0],
            'categoryBg': colors[1],
            'icon': Icons.campaign_rounded,
            'iconColor': colors[0],
            'iconBg': colors[2],
            'snippet': description.length > 70 ? '${description.substring(0, 70)}...' : description,
            'date': date,
            'author': branchName,
            'bannerTitle': '$title\n@ JH School',
            'content': description,
            'attachment': null,
          };
        }).toList();
      });
    } catch (_) {
      // Keep mock notices fallback if backend fails.
    }
  }

  List<Map<String, dynamic>> get _filteredNotices {
    if (_activeFilter == 'All') return _notices;
    return _notices.where((n) => n['category'] == _activeFilter).toList();
  }

  Future<void> _handleRefresh() async {
    if (widget.state?.hasApiSession == true) {
      await _loadLiveNotices();
    } else {
      await Future.delayed(const Duration(milliseconds: 600));
    }
    if (mounted) {
      setState(() {
        _refreshKey++;
      });
    }
  }

  void _openDetail(int index) {
    HapticFeedback.lightImpact();
    setState(() {
      _selectedNoticeIndex = index;
      _currentView = 'detail';
    });
  }

  void _returnToList() {
    HapticFeedback.lightImpact();
    setState(() {
      _currentView = 'list';
    });
  }

  @override
  Widget build(BuildContext context) {
    return PopScope(
      canPop: _currentView == 'list',
      onPopInvokedWithResult: (didPop, result) {
        if (didPop) return;
        if (_currentView == 'detail') {
          _returnToList();
        }
      },
      child: AnnotatedRegion<SystemUiOverlayStyle>(
        value: const SystemUiOverlayStyle(
          statusBarColor: Colors.transparent,
          statusBarIconBrightness: Brightness.light,
          statusBarBrightness: Brightness.dark,
        ),
        child: Scaffold(
          backgroundColor: const Color(0xFFF8FAFC),
          body: RefreshIndicator(
            color: const Color(0xFF1D61E7),
            backgroundColor: Colors.white,
            onRefresh: _handleRefresh,
            child: SingleChildScrollView(
              physics: const AlwaysScrollableScrollPhysics(parent: BouncingScrollPhysics()),
              key: ValueKey('notices_${_currentView}_$_refreshKey'),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  // Top Royal Blue Header (JH SCHOOL with Back/Action & Bell)
                  _buildTopHeader(context),

                  // Main Content (Screen 1: List OR Screen 2: Detail)
                  Padding(
                    padding: EdgeInsets.fromLTRB(16.w, 14.h, 16.w, 32.h),
                    child: AnimatedSwitcher(
                      duration: const Duration(milliseconds: 280),
                      switchInCurve: Curves.easeOutCubic,
                      switchOutCurve: Curves.easeInCubic,
                      child: _currentView == 'list'
                          ? _buildScreen1NoticesList()
                          : _buildScreen2NoticeDetail(),
                    ),
                  ),
                ],
              ),
            ),
          ),
        ),
      ),
    );
  }

  // --- 1. Top Royal Blue Header ---
  Widget _buildTopHeader(BuildContext context) {
    final bool isDetail = _currentView == 'detail';

    return Container(
      width: double.infinity,
      color: const Color(0xFF0A65D8),
      child: SafeArea(
        bottom: false,
        child: Padding(
          padding: EdgeInsets.symmetric(horizontal: 14.w, vertical: 10.h),
          child: Row(
            children: [
              // Back Button
              _InteractiveCard(
                onTap: () {
                  HapticFeedback.lightImpact();
                  if (isDetail) {
                    _returnToList();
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
              ),

              SizedBox(width: 14.w),

              // Title "JH SCHOOL"
              Text(
                'JH SCHOOL',
                style: GoogleFonts.outfit(
                  fontSize: 20.sp,
                  fontWeight: FontWeight.w900,
                  color: Colors.white,
                  letterSpacing: 0.8,
                ),
              ),

              const Spacer(),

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
                child: Stack(
                  clipBehavior: Clip.none,
                  children: [
                    Padding(
                      padding: EdgeInsets.all(4.w),
                      child: Icon(
                        Icons.notifications_rounded,
                        color: Colors.white,
                        size: 26.sp,
                      ),
                    ),
                    Positioned(
                      top: 4.h,
                      right: 4.w,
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
            ],
          ),
        ),
      ),
    );
  }

  // ============================================================================
  // --- SCREEN 1: NOTICES LIST ---
  // ============================================================================
  Widget _buildScreen1NoticesList() {
    final list = _filteredNotices;

    return Column(
      key: const ValueKey('notices_list_view'),
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        // Section Header: Megaphone Icon, Notices, Subtitle
        Row(
          children: [
            Container(
              width: 52.w,
              height: 52.w,
              decoration: const BoxDecoration(
                color: Color(0xFFEFF6FF),
                shape: BoxShape.circle,
              ),
              child: Center(
                child: Container(
                  width: 38.w,
                  height: 38.w,
                  decoration: BoxDecoration(
                    color: const Color(0xFF1D61E7),
                    borderRadius: BorderRadius.circular(10.r),
                  ),
                  child: Center(
                    child: Icon(
                      Icons.campaign_rounded,
                      color: Colors.white,
                      size: 22.sp,
                    ),
                  ),
                ),
              ),
            ),
            SizedBox(width: 14.w),
            Expanded(
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text(
                    'Notices',
                    style: GoogleFonts.outfit(
                      fontSize: 22.sp,
                      fontWeight: FontWeight.w900,
                      color: const Color(0xFF0F172A),
                      letterSpacing: 0.3,
                    ),
                  ),
                  SizedBox(height: 2.h),
                  Text(
                    'Stay updated with the latest news and announcements.',
                    style: GoogleFonts.outfit(
                      fontSize: 12.5.sp,
                      fontWeight: FontWeight.w500,
                      color: const Color(0xFF64748B),
                    ),
                  ),
                ],
              ),
            ),
          ],
        ),

        SizedBox(height: 16.h),

        // Filter Pills Row (All, Academic, General, Holiday, Event)
        SingleChildScrollView(
          scrollDirection: Axis.horizontal,
          physics: const BouncingScrollPhysics(),
          child: Row(
            children: _filters.map((filter) {
              final isSelected = _activeFilter == filter;
              return Padding(
                padding: EdgeInsets.only(right: 8.w),
                child: _InteractiveCard(
                  onTap: () {
                    HapticFeedback.selectionClick();
                    setState(() => _activeFilter = filter);
                  },
                  child: AnimatedContainer(
                    duration: const Duration(milliseconds: 200),
                    padding: EdgeInsets.symmetric(horizontal: 16.w, vertical: 8.h),
                    decoration: BoxDecoration(
                      color: isSelected ? const Color(0xFF1D61E7) : Colors.white,
                      borderRadius: BorderRadius.circular(20.r),
                      border: Border.all(
                        color: isSelected ? const Color(0xFF1D61E7) : const Color(0xFFE2E8F0),
                        width: 1.2,
                      ),
                      boxShadow: isSelected
                          ? [
                              BoxShadow(
                                color: const Color(0xFF1D61E7).withValues(alpha: 0.25),
                                blurRadius: 8,
                                offset: const Offset(0, 3),
                              ),
                            ]
                          : null,
                    ),
                    child: Text(
                      filter,
                      style: GoogleFonts.outfit(
                        fontSize: 13.sp,
                        fontWeight: FontWeight.w700,
                        color: isSelected ? Colors.white : const Color(0xFF475569),
                      ),
                    ),
                  ),
                ),
              );
            }).toList(),
          ),
        ),

        SizedBox(height: 16.h),

        // Notice Cards
        for (int i = 0; i < list.length; i++) ...[
          _buildNoticeCard(list[i], i),
          SizedBox(height: 12.h),
        ],
      ],
    );
  }

  Widget _buildNoticeCard(Map<String, dynamic> item, int index) {
    final Color iconColor = item['iconColor'] as Color;
    final Color iconBg = item['iconBg'] as Color;
    final String category = item['category'] as String;
    final Color catColor = item['categoryColor'] as Color;
    final Color catBg = item['categoryBg'] as Color;

    return _InteractiveCard(
      onTap: () => _openDetail(index),
      child: Container(
        width: double.infinity,
        padding: EdgeInsets.all(14.w),
        decoration: BoxDecoration(
          color: Colors.white,
          borderRadius: BorderRadius.circular(18.r),
          border: Border.all(color: const Color(0xFFE2E8F0), width: 1.2),
          boxShadow: [
            BoxShadow(
              color: const Color(0xFF0F172A).withValues(alpha: 0.04),
              blurRadius: 12,
              offset: const Offset(0, 4),
            ),
          ],
        ),
        child: Row(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            // Left Squircle Icon
            Container(
              width: 48.w,
              height: 48.w,
              decoration: BoxDecoration(
                color: iconBg,
                borderRadius: BorderRadius.circular(14.r),
              ),
              child: Center(
                child: Icon(
                  item['icon'] as IconData,
                  color: iconColor,
                  size: 24.sp,
                ),
              ),
            ),

            SizedBox(width: 12.w),

            // Middle Content
            Expanded(
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Row(
                    mainAxisAlignment: MainAxisAlignment.spaceBetween,
                    children: [
                      Expanded(
                        child: Text(
                          item['title'] as String,
                          maxLines: 1,
                          overflow: TextOverflow.ellipsis,
                          style: GoogleFonts.outfit(
                            fontSize: 15.sp,
                            fontWeight: FontWeight.w800,
                            color: const Color(0xFF0F172A),
                          ),
                        ),
                      ),
                      SizedBox(width: 8.w),
                      Container(
                        padding: EdgeInsets.symmetric(horizontal: 8.w, vertical: 3.h),
                        decoration: BoxDecoration(
                          color: catBg,
                          borderRadius: BorderRadius.circular(8.r),
                        ),
                        child: Text(
                          category,
                          style: GoogleFonts.outfit(
                            fontSize: 11.sp,
                            fontWeight: FontWeight.w700,
                            color: catColor,
                          ),
                        ),
                      ),
                    ],
                  ),
                  SizedBox(height: 4.h),
                  Text(
                    item['snippet'] as String,
                    maxLines: 2,
                    overflow: TextOverflow.ellipsis,
                    style: GoogleFonts.outfit(
                      fontSize: 12.sp,
                      color: const Color(0xFF64748B),
                      height: 1.35,
                    ),
                  ),
                  SizedBox(height: 8.h),
                  Row(
                    children: [
                      Icon(Icons.calendar_today_rounded, size: 12.sp, color: const Color(0xFF94A3B8)),
                      SizedBox(width: 5.w),
                      Text(
                        item['date'] as String,
                        style: GoogleFonts.outfit(
                          fontSize: 11.5.sp,
                          fontWeight: FontWeight.w600,
                          color: const Color(0xFF94A3B8),
                        ),
                      ),
                    ],
                  ),
                ],
              ),
            ),

            SizedBox(width: 6.w),

            // Chevron
            Icon(
              Icons.chevron_right_rounded,
              color: const Color(0xFF94A3B8),
              size: 22.sp,
            ),
          ],
        ),
      ),
    );
  }

  // ============================================================================
  // --- SCREEN 2: NOTICE DETAIL ---
  // ============================================================================
  Widget _buildScreen2NoticeDetail() {
    final notice = _filteredNotices.isNotEmpty && _selectedNoticeIndex < _filteredNotices.length
        ? _filteredNotices[_selectedNoticeIndex]
        : _notices[0];

    final Color iconColor = notice['iconColor'] as Color;
    final Color iconBg = notice['iconBg'] as Color;
    final String category = notice['category'] as String;
    final Color catColor = notice['categoryColor'] as Color;
    final Color catBg = notice['categoryBg'] as Color;
    final Map<String, dynamic> attachment = notice['attachment'] as Map<String, dynamic>? ?? {};

    return Column(
      key: const ValueKey('notices_detail_view'),
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        // Notice Header
        Row(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Container(
              width: 50.w,
              height: 50.w,
              decoration: BoxDecoration(
                color: iconBg,
                borderRadius: BorderRadius.circular(16.r),
              ),
              child: Center(
                child: Icon(
                  notice['icon'] as IconData,
                  color: iconColor,
                  size: 26.sp,
                ),
              ),
            ),
            SizedBox(width: 14.w),
            Expanded(
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Container(
                    padding: EdgeInsets.symmetric(horizontal: 10.w, vertical: 3.h),
                    decoration: BoxDecoration(
                      color: catBg,
                      borderRadius: BorderRadius.circular(8.r),
                    ),
                    child: Text(
                      category,
                      style: GoogleFonts.outfit(
                        fontSize: 11.5.sp,
                        fontWeight: FontWeight.w700,
                        color: catColor,
                      ),
                    ),
                  ),
                  SizedBox(height: 6.h),
                  Text(
                    notice['title'] as String,
                    style: GoogleFonts.outfit(
                      fontSize: 18.sp,
                      fontWeight: FontWeight.w900,
                      color: const Color(0xFF0F172A),
                    ),
                  ),
                  SizedBox(height: 4.h),
                  Row(
                    children: [
                      Icon(Icons.calendar_today_rounded, size: 12.sp, color: const Color(0xFF64748B)),
                      SizedBox(width: 4.w),
                      Expanded(
                        child: Text(
                          '${notice['date']}  |  By: ${notice['author']}',
                          maxLines: 1,
                          overflow: TextOverflow.ellipsis,
                          style: GoogleFonts.outfit(
                            fontSize: 11.5.sp,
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
          ],
        ),

        SizedBox(height: 18.h),

        // Graphic Illustration Card ("Welcome Back to JH School!")
        Container(
          width: double.infinity,
          padding: EdgeInsets.all(16.w),
          decoration: BoxDecoration(
            gradient: const LinearGradient(
              colors: [Color(0xFFEFF6FF), Color(0xFFDBEAFE)],
              begin: Alignment.topLeft,
              end: Alignment.bottomRight,
            ),
            borderRadius: BorderRadius.circular(20.r),
            border: Border.all(color: const Color(0xFFBFDBFE), width: 1.2),
          ),
          child: Row(
            children: [
              // School Building Mini Art
              Container(
                width: 72.w,
                height: 60.w,
                decoration: BoxDecoration(
                  color: Colors.white,
                  borderRadius: BorderRadius.circular(14.r),
                  boxShadow: [
                    BoxShadow(
                      color: const Color(0xFF1D61E7).withValues(alpha: 0.12),
                      blurRadius: 8,
                      offset: const Offset(0, 2),
                    ),
                  ],
                ),
                child: Center(
                  child: Icon(
                    Icons.school_rounded,
                    color: const Color(0xFF1D61E7),
                    size: 34.sp,
                  ),
                ),
              ),
              SizedBox(width: 14.w),
              Expanded(
                child: Text(
                  notice['bannerTitle'] as String? ?? 'Welcome Back\nto JH School!',
                  style: GoogleFonts.outfit(
                    fontSize: 18.sp,
                    fontWeight: FontWeight.w900,
                    color: const Color(0xFF1D61E7),
                    height: 1.25,
                  ),
                ),
              ),
            ],
          ),
        ),

        SizedBox(height: 16.h),

        // Letter Body Container
        Container(
          width: double.infinity,
          padding: EdgeInsets.all(16.w),
          decoration: BoxDecoration(
            color: Colors.white,
            borderRadius: BorderRadius.circular(20.r),
            border: Border.all(color: const Color(0xFFE2E8F0), width: 1.2),
            boxShadow: [
              BoxShadow(
                color: const Color(0xFF0F172A).withValues(alpha: 0.04),
                blurRadius: 10,
                offset: const Offset(0, 3),
              ),
            ],
          ),
          child: Text(
            notice['content'] as String,
            style: GoogleFonts.outfit(
              fontSize: 13.5.sp,
              color: const Color(0xFF334155),
              height: 1.55,
              fontWeight: FontWeight.w500,
            ),
          ),
        ),

        SizedBox(height: 16.h),

        // Attachments Section
        Container(
          width: double.infinity,
          padding: EdgeInsets.all(14.w),
          decoration: BoxDecoration(
            color: const Color(0xFFF8FAFC),
            borderRadius: BorderRadius.circular(18.r),
            border: Border.all(color: const Color(0xFFE2E8F0), width: 1.2),
          ),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Row(
                children: [
                  Icon(Icons.attach_file_rounded, size: 18.sp, color: const Color(0xFF1D61E7)),
                  SizedBox(width: 6.w),
                  Text(
                    'Attachments',
                    style: GoogleFonts.outfit(
                      fontSize: 14.sp,
                      fontWeight: FontWeight.w800,
                      color: const Color(0xFF0F172A),
                    ),
                  ),
                ],
              ),
              SizedBox(height: 10.h),
              Container(
                padding: EdgeInsets.symmetric(horizontal: 12.w, vertical: 10.h),
                decoration: BoxDecoration(
                  color: Colors.white,
                  borderRadius: BorderRadius.circular(14.r),
                  border: Border.all(color: const Color(0xFFE2E8F0)),
                ),
                child: Row(
                  children: [
                    Container(
                      width: 36.w,
                      height: 36.w,
                      decoration: BoxDecoration(
                        color: const Color(0xFFFEE2E2),
                        borderRadius: BorderRadius.circular(8.r),
                      ),
                      child: Center(
                        child: Text(
                          'PDF',
                          style: GoogleFonts.outfit(
                            fontSize: 11.sp,
                            fontWeight: FontWeight.w900,
                            color: const Color(0xFFEF4444),
                          ),
                        ),
                      ),
                    ),
                    SizedBox(width: 10.w),
                    Expanded(
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Text(
                            attachment['name'] as String? ?? 'Guidelines.pdf',
                            maxLines: 1,
                            overflow: TextOverflow.ellipsis,
                            style: GoogleFonts.outfit(
                              fontSize: 13.sp,
                              fontWeight: FontWeight.w700,
                              color: const Color(0xFF0F172A),
                            ),
                          ),
                          Text(
                            attachment['size'] as String? ?? '2.4 MB',
                            style: GoogleFonts.outfit(
                              fontSize: 11.5.sp,
                              color: const Color(0xFF64748B),
                            ),
                          ),
                        ],
                      ),
                    ),
                    IconButton(
                      icon: const Icon(Icons.file_download_outlined, color: Color(0xFF1D61E7)),
                      onPressed: () {
                        HapticFeedback.lightImpact();
                        ScaffoldMessenger.of(context).hideCurrentSnackBar();
                        ScaffoldMessenger.of(context).showSnackBar(
                          SnackBar(
                            content: Text(
                              'Downloading ${attachment['name']}...',
                              style: GoogleFonts.outfit(),
                            ),
                            backgroundColor: const Color(0xFF0F172A),
                            behavior: SnackBarBehavior.floating,
                            shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(10.r)),
                          ),
                        );
                      },
                    ),
                  ],
                ),
              ),
            ],
          ),
        ),

        SizedBox(height: 22.h),

        // Full-Width Back to Notices Button
        SizedBox(
          width: double.infinity,
          height: 50.h,
          child: ElevatedButton.icon(
            style: ElevatedButton.styleFrom(
              backgroundColor: const Color(0xFF1D61E7),
              foregroundColor: Colors.white,
              elevation: 0,
              shape: RoundedRectangleBorder(
                borderRadius: BorderRadius.circular(14.r),
              ),
            ),
            onPressed: _returnToList,
            icon: Icon(Icons.arrow_back_rounded, size: 20.sp),
            label: Text(
              'Back to Notices',
              style: GoogleFonts.outfit(
                fontSize: 15.sp,
                fontWeight: FontWeight.w800,
                letterSpacing: 0.3,
              ),
            ),
          ),
        ),
      ],
    );
  }
}

// --- Tactile Interactive Card Helper ---
class _InteractiveCard extends StatefulWidget {
  final Widget child;
  final VoidCallback onTap;

  const _InteractiveCard({required this.child, required this.onTap});

  @override
  State<_InteractiveCard> createState() => _InteractiveCardState();
}

class _InteractiveCardState extends State<_InteractiveCard> {
  bool _isPressed = false;

  @override
  Widget build(BuildContext context) {
    return GestureDetector(
      onTapDown: (_) => setState(() => _isPressed = true),
      onTapUp: (_) => setState(() => _isPressed = false),
      onTapCancel: () => setState(() => _isPressed = false),
      onTap: widget.onTap,
      behavior: HitTestBehavior.opaque,
      child: AnimatedScale(
        scale: _isPressed ? 0.96 : 1.0,
        duration: const Duration(milliseconds: 120),
        curve: Curves.easeOutCubic,
        child: widget.child,
      ),
    );
  }
}
