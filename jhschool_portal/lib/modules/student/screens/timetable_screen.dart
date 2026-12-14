import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:flutter_animate/flutter_animate.dart';
import 'package:flutter_screenutil/flutter_screenutil.dart';
import 'package:google_fonts/google_fonts.dart';
import 'package:jhschool_portal/state/app_state.dart';
import 'package:jhschool_portal/widgets/notification_sheet.dart';

class TimetableScreen extends StatefulWidget {
  final AppState? state;

  const TimetableScreen({super.key, this.state});

  @override
  State<TimetableScreen> createState() => _TimetableScreenState();
}

class _TimetableScreenState extends State<TimetableScreen> {
  int _refreshKey = 0;
  int? _selectedRow;
  int? _selectedCol;
  String _classTeacherName = 'Fazullah';
  String _classTeacherClass = 'UKG, ZAHRA';
  String _classTeacherSchool = 'JH School';

  // Timetable column headers
  final List<String> _columns = const ['TIME', 'MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT'];

  // Timetable row data
  List<Map<String, dynamic>> _timetableData = List<Map<String, dynamic>>.from(_defaultTimetableData);

  static const List<Map<String, dynamic>> _defaultTimetableData = [
    {
      'time': '08:00\n-\n09:00',
      'timeRaw': '08:00 - 09:00',
      'days': ['Maths', 'Science', 'English', 'Maths', 'Social\nScience', 'Hindi'],
      'daysRaw': ['Maths', 'Science', 'English', 'Maths', 'Social Science', 'Hindi'],
    },
    {
      'time': '09:00\n-\n10:00',
      'timeRaw': '09:00 - 10:00',
      'days': ['Science', 'Maths', 'Social\nScience', 'English', 'Maths', 'Science'],
      'daysRaw': ['Science', 'Maths', 'Social Science', 'English', 'Maths', 'Science'],
    },
    {
      'time': '10:00\n-\n11:00',
      'timeRaw': '10:00 - 11:00',
      'days': ['English', 'Hindi', 'Maths', 'Science', 'English', 'Maths'],
      'daysRaw': ['English', 'Hindi', 'Maths', 'Science', 'English', 'Maths'],
    },
    {
      'time': '11:00\n-\n12:00',
      'timeRaw': '11:00 - 12:00',
      'days': ['Social\nScience', 'English', 'Hindi', 'Social\nScience', 'Science', 'English'],
      'daysRaw': ['Social Science', 'English', 'Hindi', 'Social Science', 'Science', 'English'],
    },
    {
      'time': '12:00\n-\n01:00',
      'timeRaw': '12:00 - 01:00',
      'days': ['Computer', 'Library', 'PT', 'Art', 'Value\nEdu.', 'Activity'],
      'daysRaw': ['Computer', 'Library', 'PT', 'Art', 'Value Edu.', 'Activity'],
    },
  ];

  @override
  void initState() {
    super.initState();
    if (widget.state?.hasApiSession == true) {
      _timetableData = [];
      _classTeacherName = '-';
      _classTeacherClass = widget.state!.currentUser.className;
      _classTeacherSchool = widget.state!.selectedInstitution.name;
    }
    _loadLiveTimetable();
  }

  Future<void> _loadLiveTimetable() async {
    final state = widget.state;
    if (state == null || !state.hasApiSession) return;
    try {
      final acad = await state.studentService.fetchAcademicBootstrap();
      if (!mounted) return;
      final classes = ((acad['classes'] as List?) ?? const [])
          .whereType<Map<String, dynamic>>()
          .toList();
      final subjects = ((acad['subjects'] as List?) ?? const [])
          .whereType<Map<String, dynamic>>()
          .toList();
      final teachers = ((acad['teachers'] as List?) ?? const [])
          .whereType<Map<String, dynamic>>()
          .toList();
      final allocations = ((acad['teacherAllocations'] as List?) ?? const [])
          .whereType<Map<String, dynamic>>()
          .toList();
      final entries = ((acad['timetableEntries'] as List?) ?? const [])
          .whereType<Map<String, dynamic>>()
          .toList();

      final subjectNames = <String, String>{
        for (final s in subjects)
          (s['id'] ?? '').toString(): (s['name'] ?? '').toString(),
      };
      final teacherMap = <String, Map<String, dynamic>>{
        for (final t in teachers) (t['id'] ?? '').toString(): t,
      };

      final userClass = state.currentUser.className.toLowerCase();
      Map<String, dynamic>? matchedClass;
      if (userClass.isNotEmpty) {
        for (final c in classes) {
          final name = (c['name'] ?? '').toString().toLowerCase();
          if (name == userClass || userClass.contains(name)) {
            matchedClass = c;
            break;
          }
        }
      }
      matchedClass ??= classes.isNotEmpty ? classes.first : null;
      final classId = matchedClass?['id']?.toString();

      final classEntries = classId != null
          ? entries.where((e) => (e['classId'] ?? '').toString() == classId).toList()
          : entries;
      final effectiveEntries = classEntries.isNotEmpty ? classEntries : entries;

      if (effectiveEntries.isNotEmpty) {
        const dayOrder = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
        final slotMap = <String, Map<String, String>>{};
        final slotOrder = <String>[];
        for (final e in effectiveEntries) {
          final start = (e['startTime'] ?? '').toString();
          final end = (e['endTime'] ?? '').toString();
          final slotKey = '$start - $end';
          if (!slotMap.containsKey(slotKey)) {
            slotMap[slotKey] = {};
            slotOrder.add(slotKey);
          }
          final day = (e['day'] ?? '').toString();
          final subj = subjectNames[(e['subjectId'] ?? '').toString()] ??
              (e['subject'] ?? 'Free').toString();
          slotMap[slotKey]![day] = subj;
        }
        slotOrder.sort();
        final built = slotOrder.take(6).map((slotKey) {
          final parts = slotKey.split(' - ');
          final start = parts.first;
          final end = parts.length > 1 ? parts[1] : '';
          final daysRaw = dayOrder.map((d) => slotMap[slotKey]?[d] ?? 'Free').toList();
          final days = daysRaw.map((s) => s.replaceAll(' ', '\n')).toList();
          return <String, dynamic>{
            'time': '$start\n-\n$end',
            'timeRaw': slotKey,
            'days': days,
            'daysRaw': daysRaw,
          };
        }).toList();

        String ctName = _classTeacherName;
        final ctAlloc = allocations.firstWhere(
          (a) =>
              (a['type'] ?? '').toString() == 'Class Teacher' &&
              (classId == null || (a['classId'] ?? '').toString() == classId),
          orElse: () => const {},
        );
        if (ctAlloc.isNotEmpty) {
          final t = teacherMap[(ctAlloc['teacherId'] ?? '').toString()];
          if (t != null && (t['name'] ?? '').toString().isNotEmpty) {
            ctName = t['name'].toString();
          }
        }

        setState(() {
          _timetableData = built;
          _classTeacherName = ctName;
          _classTeacherClass = (matchedClass?['name'] ?? state.currentUser.className).toString();
          _classTeacherSchool = state.selectedInstitution.name;
        });
      } else {
        setState(() {
          _timetableData = [];
          _classTeacherName = '-';
          _classTeacherClass = (matchedClass?['name'] ?? state.currentUser.className).toString();
          _classTeacherSchool = state.selectedInstitution.name;
        });
      }
    } catch (_) {
      // Keep mock fallback on error.
    }
  }

  Future<void> _handleRefresh() async {
    if (widget.state?.hasApiSession == true) {
      await _loadLiveTimetable();
    } else {
      await Future.delayed(const Duration(milliseconds: 650));
    }
    if (mounted) {
      setState(() {
        _refreshKey++;
        _selectedRow = null;
        _selectedCol = null;
      });
    }
  }

  void _onCellTapped(int rowIdx, int colIdx, String subject, String time, String day) {
    HapticFeedback.lightImpact();
    setState(() {
      _selectedRow = rowIdx;
      _selectedCol = colIdx;
    });

    ScaffoldMessenger.of(context).hideCurrentSnackBar();
    ScaffoldMessenger.of(context).showSnackBar(
      SnackBar(
        content: Row(
          children: [
            Container(
              padding: EdgeInsets.all(6.w),
              decoration: BoxDecoration(
                color: const Color(0xFF1D61E7),
                borderRadius: BorderRadius.circular(8.r),
              ),
              child: Icon(Icons.school_rounded, color: Colors.white, size: 16.sp),
            ),
            SizedBox(width: 10.w),
            Expanded(
              child: Column(
                mainAxisSize: MainAxisSize.min,
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text(
                    '$day • $time',
                    style: GoogleFonts.outfit(
                      fontSize: 11.5.sp,
                      color: const Color(0xFF94A3B8),
                      fontWeight: FontWeight.w600,
                    ),
                  ),
                  Text(
                    subject,
                    style: GoogleFonts.outfit(
                      fontSize: 14.sp,
                      fontWeight: FontWeight.w800,
                      color: Colors.white,
                    ),
                  ),
                ],
              ),
            ),
          ],
        ),
        backgroundColor: const Color(0xFF0F172A),
        behavior: SnackBarBehavior.floating,
        shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(14.r)),
        margin: EdgeInsets.symmetric(horizontal: 16.w, vertical: 12.h),
        duration: const Duration(seconds: 2),
      ),
    );
  }

  void _copyToClipboard(String label, String value) {
    HapticFeedback.mediumImpact();
    Clipboard.setData(ClipboardData(text: value));
    ScaffoldMessenger.of(context).hideCurrentSnackBar();
    ScaffoldMessenger.of(context).showSnackBar(
      SnackBar(
        content: Row(
          children: [
            const Icon(Icons.check_circle_rounded, color: Color(0xFF22C55E)),
            SizedBox(width: 10.w),
            Expanded(
              child: Text(
                '$label copied: $value',
                style: GoogleFonts.outfit(fontWeight: FontWeight.w600),
              ),
            ),
          ],
        ),
        backgroundColor: const Color(0xFF0F172A),
        behavior: SnackBarBehavior.floating,
        shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(12.r)),
        duration: const Duration(seconds: 2),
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
                // 1. Top Sky Header with JH School Branding, Menu & Notification Bell
                _buildTopHeader(context),

                // 2. Main Content Body with padding
                Padding(
                  padding: EdgeInsets.fromLTRB(16.w, 16.h, 16.w, 32.h),
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      // Section 1: TIME TABLE Header
                      _buildTimetableHeader(),

                      SizedBox(height: 14.h),

                      // Time Table Grid Card
                      _buildTimetableCard(),

                      SizedBox(height: 22.h),

                      // Section 2: CLASS TEACHER Header
                      _buildClassTeacherHeader(),

                      SizedBox(height: 14.h),

                      // Class Teacher Profile Card
                      _buildClassTeacherCard(),
                    ],
                  ),
                ),
              ],
            ),
          ),
        ),
      ),
    );
  }

  // --- 1. Top Royal Blue Header with JH School Branding, Menu & Glass Bell ---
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
              // Back Button to Dashboard
              _InteractiveCard(
                onTap: () {
                  if (widget.state != null) {
                    widget.state!.navigate('dashboard');
                  } else {
                    Navigator.of(context).maybePop();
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

              // Centered "JH SCHOOL" Branding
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

  // --- 2. Section 1: TIME TABLE Header ---
  Widget _buildTimetableHeader() {
    return Row(
      children: [
        // Blue Circular Calendar Icon Badge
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
              Icons.calendar_month_rounded,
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
        Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Text(
              'TIME TABLE',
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
        )
            .animate()
            .fadeIn(duration: 450.ms, delay: 100.ms)
            .slideX(begin: -0.1, end: 0, curve: Curves.easeOutCubic),
      ],
    );
  }

  // --- 3. Weekly Time Table Grid Card ---
  Widget _buildTimetableCard() {
    const Color borderColor = Color(0xFFE2E8F0);
    const Color headerBg = Color(0xFFEEF4FF);

    return Container(
      width: double.infinity,
      decoration: BoxDecoration(
        color: Colors.white,
        borderRadius: BorderRadius.circular(18.r),
        border: Border.all(color: borderColor, width: 1.2),
        boxShadow: [
          BoxShadow(
            color: const Color(0xFF0F172A).withValues(alpha: 0.05),
            blurRadius: 18,
            offset: const Offset(0, 4),
          ),
        ],
      ),
      child: ClipRRect(
        borderRadius: BorderRadius.circular(17.r),
        child: SingleChildScrollView(
          scrollDirection: Axis.horizontal,
          physics: const BouncingScrollPhysics(),
          child: ConstrainedBox(
            constraints: BoxConstraints(
              minWidth: 358.w, // Ensures it fits screen width seamlessly
            ),
            child: Table(
              defaultVerticalAlignment: TableCellVerticalAlignment.middle,
              border: const TableBorder(
                horizontalInside: BorderSide(color: borderColor, width: 1.0),
                verticalInside: BorderSide(color: borderColor, width: 1.0),
              ),
              columnWidths: const {
                0: FixedColumnWidth(64), // TIME
                1: FixedColumnWidth(54), // MON
                2: FixedColumnWidth(54), // TUE
                3: FixedColumnWidth(54), // WED
                4: FixedColumnWidth(54), // THU
                5: FixedColumnWidth(58), // FRI (Social Science)
                6: FixedColumnWidth(54), // SAT
              },
              children: [
                // Header Row
                TableRow(
                  decoration: const BoxDecoration(color: headerBg),
                  children: _columns.map((col) {
                    return Container(
                      height: 44.h,
                      alignment: Alignment.center,
                      padding: EdgeInsets.symmetric(horizontal: 2.w),
                      child: Text(
                        col,
                        style: GoogleFonts.outfit(
                          fontSize: 12.sp,
                          fontWeight: FontWeight.w800,
                          color: const Color(0xFF1E3A8A),
                          letterSpacing: 0.3,
                        ),
                      ),
                    );
                  }).toList(),
                ),

                // Data Rows
                for (int r = 0; r < _timetableData.length; r++)
                  _buildTableRow(
                    rowIdx: r,
                    rowData: _timetableData[r],
                  ),
              ],
            ),
          ),
        ),
      ),
    )
        .animate()
        .fadeIn(duration: 500.ms, delay: 150.ms)
        .scale(begin: const Offset(0.97, 0.97), end: const Offset(1.0, 1.0), curve: Curves.easeOutCubic);
  }

  TableRow _buildTableRow({
    required int rowIdx,
    required Map<String, dynamic> rowData,
  }) {
    final String timeDisplay = rowData['time'] as String;
    final String timeRaw = rowData['timeRaw'] as String;
    final List<String> days = List<String>.from(rowData['days'] as List);
    final List<String> daysRaw = List<String>.from(rowData['daysRaw'] as List);

    return TableRow(
      children: [
        // Time Cell (Column 0)
        Container(
          height: 64.h,
          alignment: Alignment.center,
          padding: EdgeInsets.symmetric(horizontal: 4.w, vertical: 4.h),
          child: Text(
            timeDisplay,
            textAlign: TextAlign.center,
            style: GoogleFonts.outfit(
              fontSize: 10.5.sp,
              fontWeight: FontWeight.w700,
              color: const Color(0xFF0F172A),
              height: 1.25,
            ),
          ),
        ),

        // Day Cells (Columns 1 to 6)
        for (int c = 0; c < days.length; c++)
          _buildDayCell(
            rowIdx: rowIdx,
            colIdx: c,
            displaySubject: days[c],
            rawSubject: daysRaw[c],
            timeRaw: timeRaw,
            dayName: _columns[c + 1],
          ),
      ],
    );
  }

  Widget _buildDayCell({
    required int rowIdx,
    required int colIdx,
    required String displaySubject,
    required String rawSubject,
    required String timeRaw,
    required String dayName,
  }) {
    final bool isSelected = _selectedRow == rowIdx && _selectedCol == colIdx;

    return Material(
      color: isSelected ? const Color(0xFFEFF6FF) : Colors.transparent,
      child: InkWell(
        onTap: () => _onCellTapped(rowIdx, colIdx, rawSubject, timeRaw, dayName),
        splashColor: const Color(0xFFDBEAFE),
        highlightColor: const Color(0xFFEFF6FF),
        child: Container(
          height: 64.h,
          alignment: Alignment.center,
          padding: EdgeInsets.symmetric(horizontal: 3.w, vertical: 4.h),
          child: Text(
            displaySubject,
            textAlign: TextAlign.center,
            style: GoogleFonts.outfit(
              fontSize: 11.sp,
              fontWeight: isSelected ? FontWeight.w800 : FontWeight.w600,
              color: isSelected ? const Color(0xFF1D61E7) : const Color(0xFF1E293B),
              height: 1.2,
            ),
          ),
        ),
      ),
    );
  }

  // --- 4. Section 2: CLASS TEACHER Header ---
  Widget _buildClassTeacherHeader() {
    return Row(
      children: [
        // Blue Circular Person Icon Badge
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
              Icons.person_rounded,
              color: const Color(0xFF1D61E7),
              size: 24.sp,
            ),
          ),
        )
            .animate()
            .fadeIn(duration: 400.ms, delay: 200.ms)
            .scale(begin: const Offset(0.8, 0.8), end: const Offset(1.0, 1.0), curve: Curves.easeOutBack),

        SizedBox(width: 12.w),

        // Title
        Text(
          'CLASS TEACHER',
          style: GoogleFonts.outfit(
            fontSize: 20.sp,
            fontWeight: FontWeight.w900,
            color: const Color(0xFF0F172A),
            letterSpacing: 0.5,
          ),
        )
            .animate()
            .fadeIn(duration: 450.ms, delay: 250.ms)
            .slideX(begin: -0.1, end: 0, curve: Curves.easeOutCubic),
      ],
    );
  }

  // --- 5. Class Teacher Profile Card ---
  Widget _buildClassTeacherCard() {
    return Container(
      width: double.infinity,
      padding: EdgeInsets.all(16.w),
      decoration: BoxDecoration(
        color: Colors.white,
        borderRadius: BorderRadius.circular(20.r),
        border: Border.all(color: const Color(0xFFE2E8F0), width: 1.2),
        boxShadow: [
          BoxShadow(
            color: const Color(0xFF0F172A).withValues(alpha: 0.05),
            blurRadius: 18,
            offset: const Offset(0, 4),
          ),
        ],
      ),
      child: Row(
        crossAxisAlignment: CrossAxisAlignment.center,
        children: [
          // Left: Teacher Illustration Avatar
          _InteractiveCard(
            onTap: () {
              HapticFeedback.selectionClick();
            },
            child: Container(
              width: 104.w,
              height: 104.w,
              decoration: BoxDecoration(
                shape: BoxShape.circle,
                gradient: const LinearGradient(
                  colors: [
                    Color(0xFF93C5FD),
                    Color(0xFF60A5FA),
                    Color(0xFF3B82F6),
                  ],
                  begin: Alignment.topCenter,
                  end: Alignment.bottomCenter,
                ),
                boxShadow: [
                  BoxShadow(
                    color: const Color(0xFF3B82F6).withValues(alpha: 0.25),
                    blurRadius: 12,
                    offset: const Offset(0, 4),
                  ),
                ],
              ),
              child: ClipOval(
                child: CustomPaint(
                  size: Size(104.w, 104.w),
                  painter: _TeacherAvatarPainter(),
                ),
              ),
            ),
          )
              .animate()
              .fadeIn(duration: 500.ms, delay: 300.ms)
              .scale(begin: const Offset(0.9, 0.9), end: const Offset(1, 1), curve: Curves.easeOutBack),

          SizedBox(width: 14.w),

          // Vertical Thin Separator Divider
          Container(
            width: 1.2.w,
            height: 98.h,
            color: const Color(0xFFE2E8F0),
          ),

          SizedBox(width: 14.w),

          // Right: Teacher Info and Contacts
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              mainAxisSize: MainAxisSize.min,
              children: [
                // Teacher Name
                Text(
                  _classTeacherName,
                  style: GoogleFonts.outfit(
                    fontSize: 18.sp,
                    fontWeight: FontWeight.w900,
                    color: const Color(0xFF0F172A),
                  ),
                ),
                SizedBox(height: 2.h),

                // Assigned Class
                Text(
                  _classTeacherClass,
                  style: GoogleFonts.outfit(
                    fontSize: 12.5.sp,
                    fontWeight: FontWeight.w700,
                    color: const Color(0xFF64748B),
                  ),
                ),

                SizedBox(height: 12.h),

                // Phone Row
                _buildContactRow(
                  icon: Icons.phone_rounded,
                  label: 'Phone',
                  value: '9876543210',
                ),

                SizedBox(height: 8.h),

                // Email Row
                _buildContactRow(
                  icon: Icons.mail_rounded,
                  label: 'Email',
                  value: 'mzaid@gmail.com',
                ),

                SizedBox(height: 8.h),

                // Location / School Row
                _buildContactRow(
                  icon: Icons.location_on_rounded,
                  label: 'School',
                  value: _classTeacherSchool,
                ),
              ],
            ),
          )
              .animate()
              .fadeIn(duration: 500.ms, delay: 350.ms)
              .slideX(begin: 0.1, end: 0, curve: Curves.easeOutCubic),
        ],
      ),
    )
        .animate()
        .fadeIn(duration: 500.ms, delay: 300.ms)
        .slideY(begin: 0.1, end: 0, curve: Curves.easeOutCubic);
  }

  Widget _buildContactRow({
    required IconData icon,
    required String label,
    required String value,
  }) {
    return _InteractiveCard(
      onTap: () => _copyToClipboard(label, value),
      child: Row(
        mainAxisSize: MainAxisSize.min,
        children: [
          Container(
            width: 25.w,
            height: 25.w,
            decoration: const BoxDecoration(
              color: Color(0xFF1D61E7),
              shape: BoxShape.circle,
            ),
            child: Center(
              child: Icon(
                icon,
                color: Colors.white,
                size: 13.5.sp,
              ),
            ),
          ),
          SizedBox(width: 9.w),
          Flexible(
            child: Text(
              value,
              overflow: TextOverflow.ellipsis,
              style: GoogleFonts.outfit(
                fontSize: 13.sp,
                fontWeight: FontWeight.w600,
                color: const Color(0xFF1E293B),
              ),
            ),
          ),
        ],
      ),
    );
  }
}

// ============================================================================
// --- CUSTOM TEACHER AVATAR PAINTER ---
// Accurately renders the smiling young male teacher in dark suit, white collar,
// and bright red tie from the uploaded reference image.
// ============================================================================
class _TeacherAvatarPainter extends CustomPainter {
  @override
  void paint(Canvas canvas, Size size) {
    final double w = size.width;
    final double h = size.height;

    // 1. Dark Suit Jacket / Shoulders
    final Paint suitPaint = Paint()
      ..color = const Color(0xFF1E293B)
      ..style = PaintingStyle.fill;

    final Path suitPath = Path();
    suitPath.moveTo(w * 0.05, h);
    suitPath.quadraticBezierTo(w * 0.12, h * 0.72, w * 0.32, h * 0.76);
    suitPath.lineTo(w * 0.5, h * 0.88);
    suitPath.lineTo(w * 0.68, h * 0.76);
    suitPath.quadraticBezierTo(w * 0.88, h * 0.72, w * 0.95, h);
    suitPath.close();
    canvas.drawPath(suitPath, suitPaint);

    // 2. White Shirt Collar & Chest
    final Paint whiteShirtPaint = Paint()
      ..color = Colors.white
      ..style = PaintingStyle.fill;

    final Path shirtPath = Path();
    shirtPath.moveTo(w * 0.35, h * 0.74);
    shirtPath.lineTo(w * 0.5, h * 0.92);
    shirtPath.lineTo(w * 0.65, h * 0.74);
    shirtPath.close();
    canvas.drawPath(shirtPath, whiteShirtPaint);

    // Collar wings
    final Path collarWings = Path();
    collarWings.moveTo(w * 0.36, h * 0.68);
    collarWings.lineTo(w * 0.43, h * 0.76);
    collarWings.lineTo(w * 0.47, h * 0.70);
    collarWings.close();
    canvas.drawPath(collarWings, whiteShirtPaint);

    final Path collarWingsR = Path();
    collarWingsR.moveTo(w * 0.64, h * 0.68);
    collarWingsR.lineTo(w * 0.57, h * 0.76);
    collarWingsR.lineTo(w * 0.53, h * 0.70);
    collarWingsR.close();
    canvas.drawPath(collarWingsR, whiteShirtPaint);

    // 3. Bright Red Necktie
    final Paint tiePaint = Paint()
      ..color = const Color(0xFFEF4444)
      ..style = PaintingStyle.fill;

    // Tie Knot
    final Path knotPath = Path();
    knotPath.moveTo(w * 0.46, h * 0.70);
    knotPath.lineTo(w * 0.54, h * 0.70);
    knotPath.lineTo(w * 0.53, h * 0.76);
    knotPath.lineTo(w * 0.47, h * 0.76);
    knotPath.close();
    canvas.drawPath(knotPath, tiePaint);

    // Tie Body
    final Path tieBody = Path();
    tieBody.moveTo(w * 0.47, h * 0.76);
    tieBody.lineTo(w * 0.53, h * 0.76);
    tieBody.lineTo(w * 0.55, h * 0.94);
    tieBody.lineTo(w * 0.50, h * 0.99);
    tieBody.lineTo(w * 0.45, h * 0.94);
    tieBody.close();
    canvas.drawPath(tieBody, tiePaint);

    // 4. Neck
    final Paint neckPaint = Paint()
      ..color = const Color(0xFFFFD1B3)
      ..style = PaintingStyle.fill;

    canvas.drawRRect(
      RRect.fromRectAndRadius(
        Rect.fromCenter(center: Offset(w * 0.5, h * 0.66), width: w * 0.22, height: h * 0.18),
        Radius.circular(6.r),
      ),
      neckPaint,
    );

    // Neck shadow
    final Paint neckShadowPaint = Paint()
      ..color = const Color(0xFFF3B495)
      ..style = PaintingStyle.fill;
    canvas.drawArc(
      Rect.fromCenter(center: Offset(w * 0.5, h * 0.60), width: w * 0.22, height: h * 0.08),
      0,
      3.14159,
      false,
      neckShadowPaint,
    );

    // 5. Ears
    final Paint earPaint = Paint()
      ..color = const Color(0xFFFFD1B3)
      ..style = PaintingStyle.fill;
    canvas.drawOval(Rect.fromCenter(center: Offset(w * 0.26, h * 0.48), width: w * 0.09, height: h * 0.14), earPaint);
    canvas.drawOval(Rect.fromCenter(center: Offset(w * 0.74, h * 0.48), width: w * 0.09, height: h * 0.14), earPaint);

    // 6. Face Base
    final Paint facePaint = Paint()
      ..color = const Color(0xFFFFE0CA)
      ..style = PaintingStyle.fill;

    final Path facePath = Path();
    facePath.moveTo(w * 0.28, h * 0.38);
    facePath.quadraticBezierTo(w * 0.28, h * 0.64, w * 0.5, h * 0.65);
    facePath.quadraticBezierTo(w * 0.72, h * 0.64, w * 0.72, h * 0.38);
    facePath.quadraticBezierTo(w * 0.5, h * 0.32, w * 0.28, h * 0.38);
    canvas.drawPath(facePath, facePaint);

    // 7. Cheeks (Soft Rosy Blush)
    final Paint blushPaint = Paint()
      ..color = const Color(0xFFFF8A80).withValues(alpha: 0.35)
      ..style = PaintingStyle.fill;
    canvas.drawCircle(Offset(w * 0.35, h * 0.51), w * 0.045, blushPaint);
    canvas.drawCircle(Offset(w * 0.65, h * 0.51), w * 0.045, blushPaint);

    // 8. Eyes
    final Paint eyePaint = Paint()
      ..color = const Color(0xFF1E293B)
      ..style = PaintingStyle.fill;
    canvas.drawOval(Rect.fromCenter(center: Offset(w * 0.39, h * 0.46), width: w * 0.065, height: h * 0.08), eyePaint);
    canvas.drawOval(Rect.fromCenter(center: Offset(w * 0.61, h * 0.46), width: w * 0.065, height: h * 0.08), eyePaint);

    // Eye highlights (glint)
    final Paint glintPaint = Paint()
      ..color = Colors.white
      ..style = PaintingStyle.fill;
    canvas.drawCircle(Offset(w * 0.40, h * 0.445), w * 0.02, glintPaint);
    canvas.drawCircle(Offset(w * 0.62, h * 0.445), w * 0.02, glintPaint);

    // 9. Eyebrows
    final Paint browPaint = Paint()
      ..color = const Color(0xFF1E293B)
      ..style = PaintingStyle.stroke
      ..strokeWidth = w * 0.025
      ..strokeCap = StrokeCap.round;

    final Path leftBrow = Path();
    leftBrow.moveTo(w * 0.33, h * 0.40);
    leftBrow.quadraticBezierTo(w * 0.39, h * 0.38, w * 0.43, h * 0.41);
    canvas.drawPath(leftBrow, browPaint);

    final Path rightBrow = Path();
    rightBrow.moveTo(w * 0.57, h * 0.41);
    rightBrow.quadraticBezierTo(w * 0.61, h * 0.38, w * 0.67, h * 0.40);
    canvas.drawPath(rightBrow, browPaint);

    // 10. Warm Smiling Mouth
    final Paint mouthPaint = Paint()
      ..color = const Color(0xFFC53030)
      ..style = PaintingStyle.stroke
      ..strokeWidth = w * 0.024
      ..strokeCap = StrokeCap.round;

    final Path mouthPath = Path();
    mouthPath.moveTo(w * 0.43, h * 0.55);
    mouthPath.quadraticBezierTo(w * 0.50, h * 0.60, w * 0.57, h * 0.55);
    canvas.drawPath(mouthPath, mouthPaint);

    // 11. Modern Styled Hair (Dark Brown / Black)
    final Paint hairPaint = Paint()
      ..color = const Color(0xFF1E293B)
      ..style = PaintingStyle.fill;

    final Path hairPath = Path();
    // Top of hair
    hairPath.moveTo(w * 0.24, h * 0.40);
    hairPath.quadraticBezierTo(w * 0.20, h * 0.22, w * 0.35, h * 0.16);
    hairPath.quadraticBezierTo(w * 0.52, h * 0.12, w * 0.68, h * 0.17);
    hairPath.quadraticBezierTo(w * 0.80, h * 0.23, w * 0.76, h * 0.40);

    // Hair fringes / bangs on forehead
    hairPath.quadraticBezierTo(w * 0.72, h * 0.34, w * 0.64, h * 0.35);
    hairPath.quadraticBezierTo(w * 0.55, h * 0.28, w * 0.46, h * 0.36);
    hairPath.quadraticBezierTo(w * 0.38, h * 0.32, w * 0.28, h * 0.37);
    hairPath.quadraticBezierTo(w * 0.25, h * 0.38, w * 0.24, h * 0.40);
    hairPath.close();

    canvas.drawPath(hairPath, hairPaint);
  }

  @override
  bool shouldRepaint(covariant CustomPainter oldDelegate) => false;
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
        scale: _isPressed ? 0.95 : 1.0,
        duration: const Duration(milliseconds: 140),
        curve: Curves.easeOutCubic,
        child: widget.child,
      ),
    );
  }
}
