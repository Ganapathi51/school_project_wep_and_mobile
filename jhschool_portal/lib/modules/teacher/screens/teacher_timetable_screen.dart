import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:flutter_animate/flutter_animate.dart';
import 'package:flutter_screenutil/flutter_screenutil.dart';
import 'package:google_fonts/google_fonts.dart';
import 'package:jhschool_portal/state/app_state.dart';
import 'package:jhschool_portal/widgets/notification_sheet.dart';

class TimetableCell {
  String subject;
  IconData icon;
  Color iconColor;
  Color bgColor;

  TimetableCell({
    required this.subject,
    required this.icon,
    required this.iconColor,
    required this.bgColor,
  });
}

class TeacherTimetableScreen extends StatefulWidget {
  final AppState? state;

  const TeacherTimetableScreen({super.key, this.state});

  @override
  State<TeacherTimetableScreen> createState() => _TeacherTimetableScreenState();
}

class _TeacherTimetableScreenState extends State<TeacherTimetableScreen> {
  String _selectedClass = 'Class 10';
  String _selectedTerm = '2025 – 2026';

  final List<String> _classList = [
    'Class 10',
    'Class 9',
    'Class 8',
    'Class 7',
    'Class 6',
    'Class 5',
    'Class 4',
    'UKG - ZAHRA',
  ];

  final List<String> _termList = [
    '2025 – 2026',
    '2024 – 2025',
    '2023 – 2024',
  ];

  // Days header
  final List<String> _days = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

  // Matrix periods matching reference mockup:
  // Period 1: 08:30 - 09:15
  // Period 2: 09:15 - 10:00
  // Break: 10:00 - 10:15
  // Period 3: 10:15 - 11:00
  // Period 4: 11:00 - 11:45
  // Period 5: 11:45 - 12:30
  late List<Map<String, dynamic>> _scheduleData;

  @override
  void initState() {
    super.initState();
    _initScheduleData();
    if (widget.state?.hasApiSession == true) {
      _loadTimetable();
    }
  }

  Future<void> _loadTimetable() async {
    final state = widget.state;
    if (state == null) return;
    try {
      final acad = await state.teacherService.fetchAcademicBootstrap();
      final names = acad.classes
          .map((c) => (c['name'] ?? '').toString())
          .where((n) => n.isNotEmpty)
          .toList();
      if (names.isNotEmpty && mounted) {
        setState(() {
          _classList
            ..clear()
            ..addAll(names);
          if (!_classList.contains(_selectedClass)) {
            _selectedClass = _classList.first;
          }
        });
      }
    } catch (_) {}
  }

  void _initScheduleData() {
    _scheduleData = [
      {
        'time': '08:30 –\n09:15',
        'timeRaw': '08:30 – 09:15',
        'isBreak': false,
        'cells': [
          TimetableCell(
            subject: 'Maths',
            icon: Icons.calculate_rounded,
            iconColor: const Color(0xFF2563EB),
            bgColor: const Color(0xFFDBEAFE),
          ),
          TimetableCell(
            subject: 'Science',
            icon: Icons.science_rounded,
            iconColor: const Color(0xFF16A34A),
            bgColor: const Color(0xFFDCFCE7),
          ),
          TimetableCell(
            subject: 'English',
            icon: Icons.menu_book_rounded,
            iconColor: const Color(0xFFDB2777),
            bgColor: const Color(0xFFFCE7F3),
          ),
          TimetableCell(
            subject: 'Maths',
            icon: Icons.calculate_rounded,
            iconColor: const Color(0xFF2563EB),
            bgColor: const Color(0xFFDBEAFE),
          ),
          TimetableCell(
            subject: 'Social\nScience',
            icon: Icons.groups_rounded,
            iconColor: const Color(0xFFD97706),
            bgColor: const Color(0xFFFEF3C7),
          ),
          TimetableCell(
            subject: 'Hindi',
            icon: Icons.translate_rounded,
            iconColor: const Color(0xFF7C3AED),
            bgColor: const Color(0xFFF3E8FF),
          ),
        ],
      },
      {
        'time': '09:15 –\n10:00',
        'timeRaw': '09:15 – 10:00',
        'isBreak': false,
        'cells': [
          TimetableCell(
            subject: 'Science',
            icon: Icons.science_rounded,
            iconColor: const Color(0xFF16A34A),
            bgColor: const Color(0xFFDCFCE7),
          ),
          TimetableCell(
            subject: 'Maths',
            icon: Icons.calculate_rounded,
            iconColor: const Color(0xFF2563EB),
            bgColor: const Color(0xFFDBEAFE),
          ),
          TimetableCell(
            subject: 'Social\nScience',
            icon: Icons.groups_rounded,
            iconColor: const Color(0xFFD97706),
            bgColor: const Color(0xFFFEF3C7),
          ),
          TimetableCell(
            subject: 'English',
            icon: Icons.menu_book_rounded,
            iconColor: const Color(0xFFDB2777),
            bgColor: const Color(0xFFFCE7F3),
          ),
          TimetableCell(
            subject: 'Maths',
            icon: Icons.calculate_rounded,
            iconColor: const Color(0xFF2563EB),
            bgColor: const Color(0xFFDBEAFE),
          ),
          TimetableCell(
            subject: 'Science',
            icon: Icons.science_rounded,
            iconColor: const Color(0xFF16A34A),
            bgColor: const Color(0xFFDCFCE7),
          ),
        ],
      },
      {
        'time': '10:00 –\n10:15',
        'timeRaw': '10:00 – 10:15',
        'isBreak': true,
        'title': 'Break',
      },
      {
        'time': '10:15 –\n11:00',
        'timeRaw': '10:15 – 11:00',
        'isBreak': false,
        'cells': [
          TimetableCell(
            subject: 'English',
            icon: Icons.menu_book_rounded,
            iconColor: const Color(0xFFDB2777),
            bgColor: const Color(0xFFFCE7F3),
          ),
          TimetableCell(
            subject: 'Hindi',
            icon: Icons.translate_rounded,
            iconColor: const Color(0xFF7C3AED),
            bgColor: const Color(0xFFF3E8FF),
          ),
          TimetableCell(
            subject: 'Maths',
            icon: Icons.calculate_rounded,
            iconColor: const Color(0xFF2563EB),
            bgColor: const Color(0xFFDBEAFE),
          ),
          TimetableCell(
            subject: 'Science',
            icon: Icons.science_rounded,
            iconColor: const Color(0xFF16A34A),
            bgColor: const Color(0xFFDCFCE7),
          ),
          TimetableCell(
            subject: 'English',
            icon: Icons.menu_book_rounded,
            iconColor: const Color(0xFFDB2777),
            bgColor: const Color(0xFFFCE7F3),
          ),
          TimetableCell(
            subject: 'Maths',
            icon: Icons.calculate_rounded,
            iconColor: const Color(0xFF2563EB),
            bgColor: const Color(0xFFDBEAFE),
          ),
        ],
      },
      {
        'time': '11:00 –\n11:45',
        'timeRaw': '11:00 – 11:45',
        'isBreak': false,
        'cells': [
          TimetableCell(
            subject: 'Social\nScience',
            icon: Icons.groups_rounded,
            iconColor: const Color(0xFFD97706),
            bgColor: const Color(0xFFFEF3C7),
          ),
          TimetableCell(
            subject: 'English',
            icon: Icons.menu_book_rounded,
            iconColor: const Color(0xFFDB2777),
            bgColor: const Color(0xFFFCE7F3),
          ),
          TimetableCell(
            subject: 'Hindi',
            icon: Icons.translate_rounded,
            iconColor: const Color(0xFF7C3AED),
            bgColor: const Color(0xFFF3E8FF),
          ),
          TimetableCell(
            subject: 'Social\nScience',
            icon: Icons.groups_rounded,
            iconColor: const Color(0xFFD97706),
            bgColor: const Color(0xFFFEF3C7),
          ),
          TimetableCell(
            subject: 'Science',
            icon: Icons.science_rounded,
            iconColor: const Color(0xFF16A34A),
            bgColor: const Color(0xFFDCFCE7),
          ),
          TimetableCell(
            subject: 'English',
            icon: Icons.menu_book_rounded,
            iconColor: const Color(0xFFDB2777),
            bgColor: const Color(0xFFFCE7F3),
          ),
        ],
      },
      {
        'time': '11:45 –\n12:30',
        'timeRaw': '11:45 – 12:30',
        'isBreak': false,
        'cells': [
          TimetableCell(
            subject: 'Computer',
            icon: Icons.laptop_chromebook_rounded,
            iconColor: const Color(0xFF0284C7),
            bgColor: const Color(0xFFE0F2FE),
          ),
          TimetableCell(
            subject: 'Library',
            icon: Icons.menu_book_rounded,
            iconColor: const Color(0xFFEA580C),
            bgColor: const Color(0xFFFFEDD5),
          ),
          TimetableCell(
            subject: 'PT',
            icon: Icons.directions_run_rounded,
            iconColor: const Color(0xFF0891B2),
            bgColor: const Color(0xFFCFFAFE),
          ),
          TimetableCell(
            subject: 'Art',
            icon: Icons.palette_rounded,
            iconColor: const Color(0xFFEC4899),
            bgColor: const Color(0xFFFCE7F3),
          ),
          TimetableCell(
            subject: 'Value\nEdu.',
            icon: Icons.eco_rounded,
            iconColor: const Color(0xFF16A34A),
            bgColor: const Color(0xFFDCFCE7),
          ),
          TimetableCell(
            subject: 'Activity',
            icon: Icons.star_rounded,
            iconColor: const Color(0xFFEAB308),
            bgColor: const Color(0xFFFEF9C3),
          ),
        ],
      },
    ];
  }

  void _showClassPicker() {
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
                'Select Class',
                style: GoogleFonts.inter(
                  fontSize: 17.sp,
                  fontWeight: FontWeight.w800,
                  color: const Color(0xFF0F172A),
                ),
              ),
              SizedBox(height: 12.h),
              ..._classList.map(
                (c) => ListTile(
                  contentPadding: EdgeInsets.zero,
                  leading: Container(
                    padding: EdgeInsets.all(8.w),
                    decoration: BoxDecoration(
                      color: const Color(0xFFDBEAFE),
                      borderRadius: BorderRadius.circular(10.r),
                    ),
                    child: Icon(Icons.school_rounded,
                        color: const Color(0xFF1D4ED8), size: 18.sp),
                  ),
                  title: Text(
                    c,
                    style: GoogleFonts.inter(
                      fontSize: 14.5.sp,
                      fontWeight: c == _selectedClass
                          ? FontWeight.w800
                          : FontWeight.w500,
                      color: c == _selectedClass
                          ? const Color(0xFF1D4ED8)
                          : const Color(0xFF1E293B),
                    ),
                  ),
                  trailing: c == _selectedClass
                      ? const Icon(Icons.check_circle_rounded,
                          color: Color(0xFF1D4ED8))
                      : null,
                  onTap: () {
                    setState(() => _selectedClass = c);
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

  void _showTermPicker() {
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
                'Select Academic Term',
                style: GoogleFonts.inter(
                  fontSize: 17.sp,
                  fontWeight: FontWeight.w800,
                  color: const Color(0xFF0F172A),
                ),
              ),
              SizedBox(height: 12.h),
              ..._termList.map(
                (t) => ListTile(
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
                    t,
                    style: GoogleFonts.inter(
                      fontSize: 14.5.sp,
                      fontWeight: t == _selectedTerm
                          ? FontWeight.w800
                          : FontWeight.w500,
                      color: t == _selectedTerm
                          ? const Color(0xFF1D4ED8)
                          : const Color(0xFF1E293B),
                    ),
                  ),
                  trailing: t == _selectedTerm
                      ? const Icon(Icons.check_circle_rounded,
                          color: Color(0xFF1D4ED8))
                      : null,
                  onTap: () {
                    setState(() => _selectedTerm = t);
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

  void _showEditTimetableDialog() {
    HapticFeedback.lightImpact();
    showModalBottomSheet(
      context: context,
      isScrollControlled: true,
      backgroundColor: Colors.white,
      shape: RoundedRectangleBorder(
        borderRadius: BorderRadius.vertical(top: Radius.circular(24.r)),
      ),
      builder: (ctx) => SafeArea(
        child: Padding(
          padding: EdgeInsets.fromLTRB(20.w, 16.h, 20.w, 20.h),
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
              Row(
                children: [
                  Icon(Icons.edit_calendar_rounded,
                      color: const Color(0xFF1D4ED8), size: 22.sp),
                  SizedBox(width: 8.w),
                  Expanded(
                    child: Text(
                      'Edit Time Table - $_selectedClass',
                      style: GoogleFonts.inter(
                        fontSize: 17.sp,
                        fontWeight: FontWeight.w800,
                        color: const Color(0xFF0F172A),
                      ),
                    ),
                  ),
                ],
              ),
              SizedBox(height: 4.h),
              Text(
                'Modify class periods, subjects and assigned teachers',
                style: GoogleFonts.inter(
                  fontSize: 12.sp,
                  color: const Color(0xFF64748B),
                ),
              ),
              SizedBox(height: 16.h),
              ListTile(
                contentPadding: EdgeInsets.zero,
                leading: Container(
                  padding: EdgeInsets.all(8.w),
                  decoration: BoxDecoration(
                    color: const Color(0xFFDBEAFE),
                    borderRadius: BorderRadius.circular(10.r),
                  ),
                  child: Icon(Icons.swap_horiz_rounded,
                      color: const Color(0xFF1D4ED8), size: 20.sp),
                ),
                title: const Text('Swap Period 1 & Period 2'),
                subtitle: const Text('Maths ⇄ Science exchange'),
                onTap: () {
                  setState(() {
                    final temp = _scheduleData[0]['cells'][0];
                    _scheduleData[0]['cells'][0] =
                        _scheduleData[1]['cells'][0];
                    _scheduleData[1]['cells'][0] = temp;
                  });
                  Navigator.pop(ctx);
                  _showSuccessSnackBar(
                      'Period swapped successfully for Monday!');
                },
              ),
              ListTile(
                contentPadding: EdgeInsets.zero,
                leading: Container(
                  padding: EdgeInsets.all(8.w),
                  decoration: BoxDecoration(
                    color: const Color(0xFFDCFCE7),
                    borderRadius: BorderRadius.circular(10.r),
                  ),
                  child: Icon(Icons.add_task_rounded,
                      color: const Color(0xFF16A34A), size: 20.sp),
                ),
                title: const Text('Assign Substitute Teacher'),
                subtitle: const Text('Select substitute for absent staff'),
                onTap: () {
                  Navigator.pop(ctx);
                  _showSuccessSnackBar(
                      'Substitute teacher assigned to Class 10!');
                },
              ),
              ListTile(
                contentPadding: EdgeInsets.zero,
                leading: Container(
                  padding: EdgeInsets.all(8.w),
                  decoration: BoxDecoration(
                    color: const Color(0xFFFEF3C7),
                    borderRadius: BorderRadius.circular(10.r),
                  ),
                  child: Icon(Icons.restore_rounded,
                      color: const Color(0xFFD97706), size: 20.sp),
                ),
                title: const Text('Reset to Default Schedule'),
                subtitle: const Text('Restore regular weekly timetable'),
                onTap: () {
                  setState(() => _initScheduleData());
                  Navigator.pop(ctx);
                  _showSuccessSnackBar(
                      'Timetable restored to default schedule!');
                },
              ),
              SizedBox(height: 12.h),
              SizedBox(
                width: double.infinity,
                child: ElevatedButton(
                  style: ElevatedButton.styleFrom(
                    backgroundColor: const Color(0xFF1D4ED8),
                    padding: EdgeInsets.symmetric(vertical: 13.h),
                    shape: RoundedRectangleBorder(
                      borderRadius: BorderRadius.circular(14.r),
                    ),
                  ),
                  onPressed: () {
                    Navigator.pop(ctx);
                    _showSuccessSnackBar(
                        'Time Table changes saved successfully!');
                  },
                  child: Text(
                    'Save Changes',
                    style: GoogleFonts.inter(
                      fontSize: 14.5.sp,
                      fontWeight: FontWeight.w800,
                      color: Colors.white,
                    ),
                  ),
                ),
              ),
            ],
          ),
        ),
      ),
    );
  }

  void _showSuccessSnackBar(String msg) {
    HapticFeedback.mediumImpact();
    ScaffoldMessenger.of(context).showSnackBar(
      SnackBar(
        content: Text(msg),
        behavior: SnackBarBehavior.floating,
        backgroundColor: const Color(0xFF16A34A),
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    return AnnotatedRegion<SystemUiOverlayStyle>(
      value: SystemUiOverlayStyle.light,
      child: Scaffold(
        backgroundColor: const Color(0xFFF1F5F9),
        body: Column(
          children: [
            // Top Royal Blue Wave Header
            _buildHeroHeader(),

            // Screen Content
            Expanded(
              child: ListView(
                padding: EdgeInsets.fromLTRB(16.w, 14.h, 16.w, 24.h),
                children: [
                  // Selectors Row (Class & Term)
                  _buildSelectorsRow(),

                  SizedBox(height: 16.h),

                  // Weekly Timetable Matrix Card
                  _buildTimetableMatrixCard(),

                  SizedBox(height: 16.h),

                  // Note Card
                  _buildNoteCard(),

                  SizedBox(height: 18.h),

                  // Edit Time Table Action Button
                  _buildEditButton(),
                ],
              ),
            ),
          ],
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

                  // Center: School Crest & Name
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
                            size: 22.sp,
                          ),
                        ),
                      ),
                      SizedBox(width: 8.w),
                      Text(
                        widget.state?.selectedInstitution.name ?? 'JH SCHOOL',
                        style: GoogleFonts.inter(
                          color: Colors.white,
                          fontSize: 18.sp,
                          fontWeight: FontWeight.w900,
                          letterSpacing: 0.5,
                        ),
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
                                  border:
                                      Border.all(color: Colors.white, width: 1.5),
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

              // Hero Content Row: Icon Card + Title/Subtitle + 3D Illustration
              Row(
                crossAxisAlignment: CrossAxisAlignment.center,
                children: [
                  // White Icon Card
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
                        Icons.calendar_month_rounded,
                        color: const Color(0xFF1D4ED8),
                        size: 26.sp,
                      ),
                    ),
                  ),

                  SizedBox(width: 12.w),

                  Expanded(
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Text(
                          'Time Table',
                          style: GoogleFonts.inter(
                            fontSize: 22.sp,
                            fontWeight: FontWeight.w900,
                            color: Colors.white,
                          ),
                        ),
                        SizedBox(height: 3.h),
                        Text(
                          'Class-wise Schedule',
                          style: GoogleFonts.inter(
                            fontSize: 12.5.sp,
                            color: Colors.white.withValues(alpha: 0.88),
                            fontWeight: FontWeight.w500,
                          ),
                        ),
                      ],
                    ),
                  ),

                  // 3D Calendar & Analog Clock Illustration
                  _build3DCalendarWithClock(),
                ],
              ),
            ],
          ),
        ),
      ),
    );
  }

  // -------------------------------------------------------------
  // 3D CALENDAR PAD WITH ANALOG CLOCK ILLUSTRATION
  // -------------------------------------------------------------
  Widget _build3DCalendarWithClock() {
    return SizedBox(
      width: 118.w,
      height: 94.h,
      child: Stack(
        alignment: Alignment.center,
        clipBehavior: Clip.none,
        children: [
          // Background Calendar Pad
          Positioned(
            top: 4.h,
            left: 10.w,
            child: Container(
              width: 78.w,
              height: 78.h,
              padding: EdgeInsets.fromLTRB(6.w, 14.h, 6.w, 6.h),
              decoration: BoxDecoration(
                color: Colors.white,
                borderRadius: BorderRadius.circular(12.r),
                border: Border.all(color: const Color(0xFFDBEAFE), width: 1.5),
                boxShadow: const [
                  BoxShadow(
                    color: Colors.black26,
                    blurRadius: 8,
                    offset: Offset(0, 4),
                  ),
                ],
              ),
              child: Column(
                children: [
                  // Mini grid of dates
                  Row(
                    mainAxisAlignment: MainAxisAlignment.spaceAround,
                    children: [
                      _buildDateSquare(const Color(0xFFFCE7F3)),
                      _buildDateSquare(const Color(0xFFDBEAFE)),
                      _buildDateSquare(const Color(0xFFFEF3C7)),
                      _buildDateSquare(const Color(0xFFDCFCE7)),
                    ],
                  ),
                  SizedBox(height: 4.h),
                  Row(
                    mainAxisAlignment: MainAxisAlignment.spaceAround,
                    children: [
                      _buildDateSquare(const Color(0xFFF3E8FF)),
                      _buildDateSquare(const Color(0xFFFCE7F3)),
                      _buildDateSquare(const Color(0xFFDBEAFE)),
                      _buildDateSquare(const Color(0xFFFEF3C7)),
                    ],
                  ),
                  SizedBox(height: 4.h),
                  Row(
                    mainAxisAlignment: MainAxisAlignment.spaceAround,
                    children: [
                      _buildDateSquare(const Color(0xFFDCFCE7)),
                      _buildDateSquare(const Color(0xFFF3E8FF)),
                      _buildDateSquare(const Color(0xFFFCE7F3)),
                      _buildDateSquare(const Color(0xFFDBEAFE)),
                    ],
                  ),
                ],
              ),
            ),
          ),

          // Golden top spiral pins
          Positioned(
            top: 2.h,
            left: 20.w,
            child: Container(
              width: 58.w,
              height: 8.h,
              decoration: BoxDecoration(
                gradient: const LinearGradient(
                  colors: [Color(0xFFFBBF24), Color(0xFFD97706)],
                ),
                borderRadius: BorderRadius.circular(3.r),
              ),
            ),
          ),

          // Blue Circular Analog Clock (10:10)
          Positioned(
            bottom: 4.h,
            right: 0,
            child: Container(
              width: 44.w,
              height: 44.w,
              decoration: BoxDecoration(
                shape: BoxShape.circle,
                color: const Color(0xFF1D4ED8),
                boxShadow: const [
                  BoxShadow(
                    color: Colors.black38,
                    blurRadius: 8,
                    offset: Offset(0, 3),
                  ),
                ],
              ),
              padding: EdgeInsets.all(4.w),
              child: Container(
                decoration: const BoxDecoration(
                  shape: BoxShape.circle,
                  color: Colors.white,
                ),
                child: Stack(
                  alignment: Alignment.center,
                  children: [
                    // Hour Hand pointing ~10
                    Transform.rotate(
                      angle: -0.6,
                      child: Container(
                        width: 2.5.w,
                        height: 14.h,
                        alignment: Alignment.topCenter,
                        child: Container(
                          width: 2.5.w,
                          height: 8.h,
                          color: const Color(0xFF0F172A),
                        ),
                      ),
                    ),
                    // Minute Hand pointing ~2 (10 mins)
                    Transform.rotate(
                      angle: 0.6,
                      child: Container(
                        width: 2.w,
                        height: 18.h,
                        alignment: Alignment.topCenter,
                        child: Container(
                          width: 2.w,
                          height: 10.h,
                          color: const Color(0xFF0F172A),
                        ),
                      ),
                    ),
                    // Center pivot dot
                    Container(
                      width: 5.w,
                      height: 5.w,
                      decoration: const BoxDecoration(
                        color: Color(0xFF1D4ED8),
                        shape: BoxShape.circle,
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

  Widget _buildDateSquare(Color color) {
    return Container(
      width: 12.w,
      height: 12.w,
      decoration: BoxDecoration(
        color: color,
        borderRadius: BorderRadius.circular(3.r),
      ),
    );
  }

  // -------------------------------------------------------------
  // SELECTORS ROW (Class & Term)
  // -------------------------------------------------------------
  Widget _buildSelectorsRow() {
    return Row(
      children: [
        // Class Selector
        Expanded(
          child: InkWell(
            onTap: _showClassPicker,
            borderRadius: BorderRadius.circular(18.r),
            child: Container(
              padding: EdgeInsets.symmetric(horizontal: 14.w, vertical: 10.h),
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
                  Container(
                    padding: EdgeInsets.all(7.w),
                    decoration: const BoxDecoration(
                      color: Color(0xFFDBEAFE),
                      shape: BoxShape.circle,
                    ),
                    child: Icon(Icons.school_rounded,
                        color: const Color(0xFF1D4ED8), size: 18.sp),
                  ),
                  SizedBox(width: 10.w),
                  Expanded(
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Text(
                          'Class',
                          style: GoogleFonts.inter(
                            fontSize: 10.5.sp,
                            fontWeight: FontWeight.w500,
                            color: const Color(0xFF64748B),
                          ),
                        ),
                        Text(
                          _selectedClass,
                          maxLines: 1,
                          overflow: TextOverflow.ellipsis,
                          style: GoogleFonts.inter(
                            fontSize: 13.5.sp,
                            fontWeight: FontWeight.w900,
                            color: const Color(0xFF0F172A),
                          ),
                        ),
                      ],
                    ),
                  ),
                  Icon(Icons.keyboard_arrow_down_rounded,
                      color: const Color(0xFF1D4ED8), size: 22.sp),
                ],
              ),
            ),
          ),
        ),

        SizedBox(width: 12.w),

        // Term Selector
        Expanded(
          child: InkWell(
            onTap: _showTermPicker,
            borderRadius: BorderRadius.circular(18.r),
            child: Container(
              padding: EdgeInsets.symmetric(horizontal: 14.w, vertical: 10.h),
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
                  Container(
                    padding: EdgeInsets.all(7.w),
                    decoration: const BoxDecoration(
                      color: Color(0xFFDBEAFE),
                      shape: BoxShape.circle,
                    ),
                    child: Icon(Icons.calendar_month_rounded,
                        color: const Color(0xFF1D4ED8), size: 18.sp),
                  ),
                  SizedBox(width: 10.w),
                  Expanded(
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Text(
                          'Term',
                          style: GoogleFonts.inter(
                            fontSize: 10.5.sp,
                            fontWeight: FontWeight.w500,
                            color: const Color(0xFF64748B),
                          ),
                        ),
                        Text(
                          _selectedTerm,
                          maxLines: 1,
                          overflow: TextOverflow.ellipsis,
                          style: GoogleFonts.inter(
                            fontSize: 13.5.sp,
                            fontWeight: FontWeight.w900,
                            color: const Color(0xFF0F172A),
                          ),
                        ),
                      ],
                    ),
                  ),
                  Icon(Icons.keyboard_arrow_down_rounded,
                      color: const Color(0xFF1D4ED8), size: 22.sp),
                ],
              ),
            ),
          ),
        ),
      ],
    );
  }

  // -------------------------------------------------------------
  // WEEKLY TIMETABLE MATRIX CARD
  // -------------------------------------------------------------
  Widget _buildTimetableMatrixCard() {
    return Container(
      decoration: BoxDecoration(
        color: Colors.white,
        borderRadius: BorderRadius.circular(20.r),
        border: Border.all(color: const Color(0xFFDBEAFE), width: 1.2),
        boxShadow: const [
          BoxShadow(
            color: Colors.black12,
            blurRadius: 6,
            offset: Offset(0, 2),
          ),
        ],
      ),
      clipBehavior: Clip.antiAlias,
      child: SingleChildScrollView(
        scrollDirection: Axis.horizontal,
        physics: const BouncingScrollPhysics(),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            // Header Row (Time, Mon, Tue, Wed, Thu, Fri, Sat)
            Container(
              decoration: const BoxDecoration(
                gradient: LinearGradient(
                  colors: [
                    Color(0xFF5B61F4),
                    Color(0xFF4338CA),
                    Color(0xFF2563EB),
                  ],
                  begin: Alignment.centerLeft,
                  end: Alignment.centerRight,
                ),
              ),
              child: Row(
                children: [
                  _buildHeaderCell(
                    width: 72.w,
                    child: Row(
                      mainAxisAlignment: MainAxisAlignment.center,
                      children: [
                        Icon(Icons.schedule_rounded,
                            color: Colors.white, size: 14.sp),
                        SizedBox(width: 4.w),
                        Text(
                          'Time',
                          style: GoogleFonts.inter(
                            fontSize: 12.sp,
                            fontWeight: FontWeight.w800,
                            color: Colors.white,
                          ),
                        ),
                      ],
                    ),
                  ),
                  ..._days.map(
                    (d) => _buildHeaderCell(
                      width: 58.w,
                      child: Text(
                        d,
                        style: GoogleFonts.inter(
                          fontSize: 12.sp,
                          fontWeight: FontWeight.w800,
                          color: Colors.white,
                        ),
                      ),
                    ),
                  ),
                ],
              ),
            ),

            // Rows
            ..._scheduleData.map((row) {
              final bool isBreak = row['isBreak'] == true;

              if (isBreak) {
                // Merged Break Row
                return Container(
                  height: 48.h,
                  decoration: const BoxDecoration(
                    color: Color(0xFFFEF9C3),
                    border: Border(
                      bottom:
                          BorderSide(color: Color(0xFFE2E8F0), width: 1.0),
                    ),
                  ),
                  child: Row(
                    children: [
                      // Time box
                      Container(
                        width: 72.w,
                        alignment: Alignment.center,
                        decoration: const BoxDecoration(
                          color: Color(0xFFEDE9FE),
                          border: Border(
                            right: BorderSide(
                                color: Color(0xFFE2E8F0), width: 1.0),
                          ),
                        ),
                        child: Text(
                          row['time'] as String,
                          textAlign: TextAlign.center,
                          style: GoogleFonts.inter(
                            fontSize: 10.5.sp,
                            fontWeight: FontWeight.w800,
                            color: const Color(0xFF0F172A),
                            height: 1.25,
                          ),
                        ),
                      ),

                      // Merged Break banner across all days
                      SizedBox(
                        width: 58.w * 6,
                        child: Row(
                          mainAxisAlignment: MainAxisAlignment.center,
                          children: [
                            Icon(Icons.local_cafe_rounded,
                                color: const Color(0xFFD97706), size: 18.sp),
                            SizedBox(width: 6.w),
                            Text(
                              'Break',
                              style: GoogleFonts.inter(
                                fontSize: 13.5.sp,
                                fontWeight: FontWeight.w900,
                                color: const Color(0xFF0F172A),
                              ),
                            ),
                          ],
                        ),
                      ),
                    ],
                  ),
                );
              }

              // Normal Period Row
              final cells = row['cells'] as List<TimetableCell>;

              return Container(
                height: 56.h,
                decoration: const BoxDecoration(
                  border: Border(
                    bottom:
                        BorderSide(color: Color(0xFFE2E8F0), width: 1.0),
                  ),
                ),
                child: Row(
                  children: [
                    // Time cell
                    Container(
                      width: 72.w,
                      height: double.infinity,
                      alignment: Alignment.center,
                      decoration: const BoxDecoration(
                        color: Color(0xFFEDE9FE),
                        border: Border(
                          right: BorderSide(
                              color: Color(0xFFE2E8F0), width: 1.0),
                        ),
                      ),
                      child: Text(
                        row['time'] as String,
                        textAlign: TextAlign.center,
                        style: GoogleFonts.inter(
                          fontSize: 10.5.sp,
                          fontWeight: FontWeight.w800,
                          color: const Color(0xFF0F172A),
                          height: 1.2,
                        ),
                      ),
                    ),

                    // Day Period Cells
                    ...cells.map(
                      (c) => Container(
                        width: 58.w,
                        height: double.infinity,
                        alignment: Alignment.center,
                        decoration: BoxDecoration(
                          color: c.bgColor,
                          border: const Border(
                            right: BorderSide(
                                color: Color(0xFFE2E8F0), width: 1.0),
                          ),
                        ),
                        child: Column(
                          mainAxisAlignment: MainAxisAlignment.center,
                          children: [
                            Icon(c.icon, color: c.iconColor, size: 17.sp),
                            SizedBox(height: 2.h),
                            FittedBox(
                              fit: BoxFit.scaleDown,
                              child: Text(
                                c.subject,
                                textAlign: TextAlign.center,
                                style: GoogleFonts.inter(
                                  fontSize: 10.sp,
                                  fontWeight: FontWeight.w800,
                                  color: const Color(0xFF0F172A),
                                  height: 1.1,
                                ),
                              ),
                            ),
                          ],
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
    );
  }

  Widget _buildHeaderCell({required double width, required Widget child}) {
    return Container(
      width: width,
      height: 38.h,
      alignment: Alignment.center,
      decoration: const BoxDecoration(
        border: Border(
          right: BorderSide(color: Colors.white24, width: 1.0),
        ),
      ),
      child: child,
    );
  }

  // -------------------------------------------------------------
  // NOTE CARD
  // -------------------------------------------------------------
  Widget _buildNoteCard() {
    return Container(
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
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          // Purple note icon box
          Container(
            padding: EdgeInsets.all(8.w),
            decoration: BoxDecoration(
              color: const Color(0xFF8B5CF6),
              borderRadius: BorderRadius.circular(12.r),
              boxShadow: [
                BoxShadow(
                  color: const Color(0xFF8B5CF6).withValues(alpha: 0.35),
                  blurRadius: 6,
                  offset: const Offset(0, 2),
                ),
              ],
            ),
            child: Icon(Icons.sticky_note_2_rounded,
                color: Colors.white, size: 20.sp),
          ),

          SizedBox(width: 12.w),

          // Note text
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(
                  'Note',
                  style: GoogleFonts.inter(
                    fontSize: 14.5.sp,
                    fontWeight: FontWeight.w800,
                    color: const Color(0xFF0F172A),
                  ),
                ),
                SizedBox(height: 3.h),
                Text(
                  'This timetable is subject to change. Please check regularly for updates.',
                  style: GoogleFonts.inter(
                    fontSize: 12.sp,
                    fontWeight: FontWeight.w500,
                    color: const Color(0xFF64748B),
                    height: 1.35,
                  ),
                ),
              ],
            ),
          ),
        ],
      ),
    ).animate().fadeIn(duration: 200.ms);
  }

  // -------------------------------------------------------------
  // EDIT TIME TABLE ACTION BUTTON
  // -------------------------------------------------------------
  Widget _buildEditButton() {
    return SizedBox(
      width: double.infinity,
      child: OutlinedButton.icon(
        style: OutlinedButton.styleFrom(
          backgroundColor: Colors.white,
          side: const BorderSide(color: Color(0xFF1D4ED8), width: 1.5),
          padding: EdgeInsets.symmetric(vertical: 14.h),
          shape: RoundedRectangleBorder(
            borderRadius: BorderRadius.circular(22.r),
          ),
          elevation: 1,
        ),
        onPressed: _showEditTimetableDialog,
        icon: Icon(Icons.edit_rounded,
            color: const Color(0xFF1D4ED8), size: 18.sp),
        label: Text(
          'Edit Time Table',
          style: GoogleFonts.inter(
            fontSize: 15.sp,
            fontWeight: FontWeight.w800,
            color: const Color(0xFF1D4ED8),
          ),
        ),
      ),
    );
  }
}
