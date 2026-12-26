import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:flutter_screenutil/flutter_screenutil.dart';
import 'package:google_fonts/google_fonts.dart';
import 'package:intl/intl.dart';
import 'package:jhschool/state/app_state.dart';
import 'package:jhschool/widgets/notification_sheet.dart';
import 'package:jhschool/widgets/student_details_popup.dart';

class StudentAttendanceItem {
  final String id;
  final String rollNo;
  final String name;
  final String avatarBg;
  String status; // 'P', 'A', 'L'

  StudentAttendanceItem({
    String? id,
    required this.rollNo,
    required this.name,
    required this.avatarBg,
    this.status = 'P',
  }) : id = id ?? rollNo;
}

class TeacherAttendanceScreen extends StatefulWidget {
  final AppState? state;

  const TeacherAttendanceScreen({super.key, this.state});

  @override
  State<TeacherAttendanceScreen> createState() =>
      _TeacherAttendanceScreenState();
}

class _TeacherAttendanceScreenState extends State<TeacherAttendanceScreen> {
  String _selectedClass = 'Class 10 - A';
  DateTime _selectedDate = DateTime(2026, 11, 6);
  final TextEditingController _searchController = TextEditingController();
  final TextEditingController _quickCodeController = TextEditingController();

  final List<String> _classList = [
    'Class 10 - A',
    'Class 10 - B',
    'Class 9 - A',
    'Class 9 - B',
    'Class 8 - A',
    'UKG - ZAHRA',
  ];

  late List<StudentAttendanceItem> _students;
  List<Map<String, dynamic>> _apiStudents = const [];
  bool _isLoading = false;
  bool _isSaving = false;
  Map<String, dynamic>? _entryWindow;
  String? _pendingApprovalNotice;

  @override
  void initState() {
    super.initState();
    _students = [
      StudentAttendanceItem(
          rollNo: '01', name: 'Arun K', avatarBg: '0xFFDBEAFE', status: 'P'),
      StudentAttendanceItem(
          rollNo: '02', name: 'Priya S', avatarBg: '0xFFFCE7F3', status: 'P'),
      StudentAttendanceItem(
          rollNo: '03', name: 'Karthik R', avatarBg: '0xFFDCFCE7', status: 'P'),
      StudentAttendanceItem(
          rollNo: '04', name: 'Ananya M', avatarBg: '0xFFFEF3C7', status: 'P'),
      StudentAttendanceItem(
          rollNo: '05', name: 'Rahul V', avatarBg: '0xFFEDE9FE', status: 'A'),
      StudentAttendanceItem(
          rollNo: '06', name: 'Fazullah M', avatarBg: '0xFFDBEAFE', status: 'P'),
      StudentAttendanceItem(
          rollNo: '07', name: 'Deepak B', avatarBg: '0xFFCFFAFE', status: 'P'),
      StudentAttendanceItem(
          rollNo: '08', name: 'Divya N', avatarBg: '0xFFFCE7F3', status: 'P'),
      StudentAttendanceItem(
          rollNo: '09', name: 'Sneha P', avatarBg: '0xFFFEF3C7', status: 'P'),
      StudentAttendanceItem(
          rollNo: '10', name: 'Vikram T', avatarBg: '0xFFDCFCE7', status: 'L'),
      StudentAttendanceItem(
          rollNo: '11', name: 'Mohamed Bilal', avatarBg: '0xFFDBEAFE', status: 'P'),
      StudentAttendanceItem(
          rollNo: '12', name: 'Aaliyah Mariyam', avatarBg: '0xFFFCE7F3', status: 'P'),
      StudentAttendanceItem(
          rollNo: '13', name: 'Sanjay Kumar', avatarBg: '0xFFEDE9FE', status: 'P'),
      StudentAttendanceItem(
          rollNo: '14', name: 'Meena Kumari', avatarBg: '0xFFFEF3C7', status: 'A'),
      StudentAttendanceItem(
          rollNo: '15', name: 'Ganesh Nathan', avatarBg: '0xFFCFFAFE', status: 'P'),
      StudentAttendanceItem(
          rollNo: '16', name: 'Thalha Zaid', avatarBg: '0xFFDBEAFE', status: 'P'),
    ];
    if (widget.state?.hasApiSession == true) {
      _selectedDate = DateTime.now();
      _loadAttendanceBootstrap();
    }
  }

  Future<void> _loadAttendanceBootstrap() async {
    final state = widget.state;
    if (state == null) return;
    setState(() => _isLoading = true);
    try {
      final boot = await state.teacherService.fetchAttendanceBootstrap();
      final branchId = state.activeBranchId;
      final scopedStudents = boot.students.where((s) {
        if (branchId == 'all') return true;
        return (s['branchId'] ?? '1').toString() == branchId;
      }).toList();

      final comboSet = <String>{};
      for (final s in scopedStudents) {
        final cls = (s['className'] ?? s['class'] ?? '').toString();
        final sec = (s['section'] ?? 'A').toString();
        if (cls.isNotEmpty) comboSet.add('$cls - $sec');
      }
      if (!mounted) return;
      setState(() {
        _apiStudents = scopedStudents;
        if (boot.entryWindows['student'] is Map<String, dynamic>) {
          _entryWindow = boot.entryWindows['student'] as Map<String, dynamic>;
        }
        if (comboSet.isNotEmpty) {
          _classList
            ..clear()
            ..addAll(comboSet);
          _selectedClass = _classList.first;
        }
      });
      await _loadRecordsForSelection();
      await _refreshWindowStatus();
    } catch (_) {
      if (mounted) setState(() => _isLoading = false);
    }
  }

  Future<void> _loadRecordsForSelection() async {
    final state = widget.state;
    if (state == null || !state.hasApiSession) return;
    setState(() => _isLoading = true);
    try {
      final dateStr = DateFormat('yyyy-MM-dd').format(_selectedDate);
      final records = await state.teacherService.fetchAttendanceRecords(date: dateStr);
      final statusByKey = <String, String>{};
      for (final r in records) {
        final key = (r['key'] ?? r['personId'] ?? r['id'] ?? '').toString();
        final rawStatus = (r['status'] ?? 'Present').toString();
        if (key.isNotEmpty) {
          statusByKey[key] = _shortStatus(rawStatus);
        }
      }

      final parts = _selectedClass.split(' - ');
      final targetClass = parts.isNotEmpty ? parts[0].trim() : '';
      final targetSec = parts.length > 1 ? parts[1].trim() : '';

      final matching = _apiStudents.where((s) {
        final cls = (s['className'] ?? s['class'] ?? '').toString();
        final sec = (s['section'] ?? 'A').toString();
        if (targetClass.isEmpty) return true;
        return cls == targetClass && (targetSec.isEmpty || sec == targetSec);
      }).toList();

      final bgPalette = ['0xFFDBEAFE', '0xFFFCE7F3', '0xFFDCFCE7', '0xFFFEF3C7', '0xFFEDE9FE'];
      if (!mounted) return;
      setState(() {
        _isLoading = false;
        if (matching.isNotEmpty) {
          _students = matching.asMap().entries.map((entry) {
            final idx = entry.key;
            final s = entry.value;
            final id = (s['id'] ?? s['admissionNo'] ?? '${idx + 1}').toString();
            final roll = (s['rollNo'] ?? '').toString().isNotEmpty
                ? s['rollNo'].toString()
                : '${idx + 1}'.padLeft(2, '0');
            return StudentAttendanceItem(
              id: id,
              rollNo: roll,
              name: (s['name'] ?? 'Student').toString(),
              avatarBg: bgPalette[idx % bgPalette.length],
              status: statusByKey[id] ?? 'P',
            );
          }).toList();
        }
      });
    } catch (_) {
      if (mounted) setState(() => _isLoading = false);
    }
  }

  String _shortStatus(String raw) {
    final s = raw.toLowerCase();
    if (s.startsWith('a')) return 'A';
    if (s.startsWith('l')) return 'L';
    return 'P';
  }

  String _apiStatus(String shortCode) {
    switch (shortCode) {
      case 'A':
        return 'Absent';
      case 'L':
        return 'Late';
      default:
        return 'Present';
    }
  }

  @override
  void dispose() {
    _searchController.dispose();
    _quickCodeController.dispose();
    super.dispose();
  }

  Future<void> _refreshWindowStatus() async {
    final state = widget.state;
    if (state == null || !state.hasApiSession) return;
    try {
      final dateStr = DateFormat('yyyy-MM-dd').format(_selectedDate);
      final data = await state.teacherService.fetchAttendanceWindowStatus(date: dateStr);
      final windows = (data['windows'] as Map<String, dynamic>?) ?? const {};
      if (mounted && windows['student'] is Map<String, dynamic>) {
        setState(() => _entryWindow = windows['student'] as Map<String, dynamic>);
      }
    } catch (_) {}
  }

  Future<void> _markByRollOrQr() async {
    final raw = _quickCodeController.text.trim();
    if (raw.isEmpty) return;
    HapticFeedback.selectionClick();
    final lower = raw.toLowerCase();
    String normRoll(String v) => RegExp(r'^\d+$').hasMatch(v.trim()) ? int.parse(v.trim()).toString() : v.trim().toLowerCase();
    final normRaw = normRoll(raw);

    final state = widget.state;
    if (state != null && state.hasApiSession) {
      final parts = _selectedClass.split(' - ');
      final targetClass = parts.isNotEmpty ? parts[0].trim() : '';
      final targetSec = parts.length > 1 ? parts[1].trim() : '';
      final dateStr = DateFormat('yyyy-MM-dd').format(_selectedDate);
      try {
        final res = await state.teacherService.markAttendanceByIdentifier(
          date: dateStr,
          branchId: state.activeBranchId,
          className: targetClass.isEmpty ? null : targetClass,
          section: targetSec.isEmpty ? null : targetSec,
          identifier: raw,
          status: 'Present',
        );
        final rec = (res['record'] as Map<String, dynamic>?) ?? const {};
        final matchedId = (rec['key'] ?? rec['personId'] ?? '').toString();
        final reqApproval = res['requiresApproval'] == true;
        if (!mounted) return;
        setState(() {
          for (final s in _students) {
            if (s.id == matchedId || normRoll(s.rollNo) == normRaw) {
              s.status = 'P';
            }
          }
          if (reqApproval) {
            _pendingApprovalNotice = (res['message'] ?? 'Submitted for Principal approval.').toString();
          }
          _quickCodeController.clear();
        });
        _showSnackBar(
          reqApproval
              ? (res['message'] ?? 'Window closed. Submitted for Principal approval.').toString()
              : 'Marked ${rec['name'] ?? raw} Present (${rec['attendanceMode'] ?? 'Roll / QR'})',
          isWarning: reqApproval,
        );
        return;
      } catch (e) {
        if (!mounted) return;
        ScaffoldMessenger.of(context).showSnackBar(
          SnackBar(content: Text(e.toString().replaceFirst(RegExp(r'^ApiException\(\d+\):\s*'), ''))),
        );
        return;
      }
    }

    final idx = _students.indexWhere((s) => s.rollNo.toLowerCase() == lower || normRoll(s.rollNo) == normRaw || s.id.toLowerCase() == lower);
    if (idx != -1) {
      setState(() {
        _students[idx].status = 'P';
        _quickCodeController.clear();
      });
      _showSnackBar('Marked ${_students[idx].name} (Roll ${_students[idx].rollNo}) Present!');
    } else {
      ScaffoldMessenger.of(context).showSnackBar(SnackBar(content: Text('No student matched "$raw".')));
    }
  }

  int get _countTotal => _students.length;
  int get _countPresent => _students.where((s) => s.status == 'P').length;
  int get _countAbsent => _students.where((s) => s.status == 'A').length;
  int get _countLate => _students.where((s) => s.status == 'L').length;
  String get _attendanceRate {
    if (_countTotal == 0) return '0%';
    final pct = ((_countPresent + _countLate) / _countTotal) * 100;
    return '${pct.toStringAsFixed(1)}%';
  }

  List<StudentAttendanceItem> get _filteredStudents {
    final query = _searchController.text.trim().toLowerCase();
    if (query.isEmpty) return _students;
    return _students
        .where((s) =>
            s.name.toLowerCase().contains(query) ||
            s.rollNo.contains(query))
        .toList();
  }

  void _markAllPresent() {
    HapticFeedback.selectionClick();
    setState(() {
      for (var s in _students) {
        s.status = 'P';
      }
    });
    _showSnackBar('All students marked as Present!');
  }

  Future<void> _pickDate() async {
    final picked = await showDatePicker(
      context: context,
      initialDate: _selectedDate,
      firstDate: DateTime(2025, 1, 1),
      lastDate: DateTime(2027, 12, 31),
      builder: (context, child) {
        return Theme(
          data: Theme.of(context).copyWith(
            colorScheme: const ColorScheme.light(
              primary: Color(0xFF1D4ED8),
              onPrimary: Colors.white,
              onSurface: Color(0xFF0F172A),
            ),
          ),
          child: child!,
        );
      },
    );
    if (picked != null && mounted) {
      setState(() {
        _selectedDate = picked;
        _pendingApprovalNotice = null;
      });
      _loadRecordsForSelection();
      _refreshWindowStatus();
    }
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
                    _loadRecordsForSelection();
                  },
                ),
              ),
            ],
          ),
        ),
      ),
    );
  }

  Future<void> _submitAttendance() async {
    if (_isSaving) return;
    HapticFeedback.mediumImpact();
    final state = widget.state;
    if (state != null && state.hasApiSession && _students.isNotEmpty) {
      setState(() => _isSaving = true);
      try {
        final dateStr = DateFormat('yyyy-MM-dd').format(_selectedDate);
        final rows = _students
            .map((s) => {
                  'key': s.id,
                  'personId': s.id,
                  'name': s.name,
                  'rollNo': s.rollNo,
                  'className': _selectedClass,
                  'status': _apiStatus(s.status),
                })
            .toList();
        final res = await state.teacherService.submitAttendanceRecords(
          date: dateStr,
          branchId: state.activeBranchId,
          contextKey: _selectedClass,
          rows: rows,
        );
        if (!mounted) return;
        final reqApproval = res['requiresApproval'] == true;
        setState(() {
          _isSaving = false;
          if (reqApproval) {
            _pendingApprovalNotice = (res['message'] ?? 'Entry window closed. Sent for Principal approval.').toString();
          }
        });
        if (reqApproval) {
          _showSnackBar(
            (res['message'] ?? 'Attendance submitted for Principal approval.').toString(),
            isWarning: true,
          );
          return;
        }
      } catch (e) {
        if (!mounted) return;
        setState(() => _isSaving = false);
        ScaffoldMessenger.of(context).showSnackBar(
          SnackBar(
            content: Text(
              e.toString().replaceFirst(RegExp(r'^ApiException\(\d+\):\s*'), ''),
            ),
            behavior: SnackBarBehavior.floating,
            backgroundColor: const Color(0xFFDC2626),
          ),
        );
        return;
      }
    }
    _showSnackBar('Attendance for $_selectedClass submitted successfully!');
  }

  void _showSnackBar(String msg, {bool isWarning = false}) {
    ScaffoldMessenger.of(context).showSnackBar(
      SnackBar(
        content: Text(msg),
        behavior: SnackBarBehavior.floating,
        backgroundColor: isWarning ? const Color(0xFFD97706) : const Color(0xFF16A34A),
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    final filtered = _filteredStudents;

    return AnnotatedRegion<SystemUiOverlayStyle>(
      value: SystemUiOverlayStyle.light,
      child: Scaffold(
        backgroundColor: const Color(0xFFF1F5F9),
        body: Column(
          children: [
            // Top Royal Blue Header
            _buildHeroHeader(),
            if (_isLoading || _isSaving)
              const LinearProgressIndicator(
                minHeight: 2.5,
                color: Color(0xFF1D4ED8),
                backgroundColor: Color(0xFFE2E8F0),
              ),

            // Screen Content
            Expanded(
              child: ListView(
                padding: EdgeInsets.fromLTRB(16.w, 14.h, 16.w, 24.h),
                children: [
                  // Class & Date Selectors Row
                  _buildSelectorsRow(),

                  SizedBox(height: 14.h),

                  // 4 Summary Metrics (Total, Present, Absent, Rate)
                  _buildMetricsRow(),

                  if (_entryWindow != null || _pendingApprovalNotice != null) ...[
                    SizedBox(height: 10.h),
                    _buildWindowStatusBanner(),
                  ],

                  SizedBox(height: 12.h),

                  // Quick Mark by QR Code or Roll Number
                  Container(
                    padding: EdgeInsets.symmetric(horizontal: 12.w, vertical: 8.h),
                    decoration: BoxDecoration(
                      color: Colors.white,
                      borderRadius: BorderRadius.circular(14.r),
                      border: Border.all(color: const Color(0xFFE2E8F0)),
                    ),
                    child: Row(
                      children: [
                        Icon(Icons.qr_code_scanner_rounded, color: const Color(0xFF1D4ED8), size: 19.sp),
                        SizedBox(width: 8.w),
                        Expanded(
                          child: TextField(
                            controller: _quickCodeController,
                            onSubmitted: (_) => _markByRollOrQr(),
                            style: GoogleFonts.inter(fontSize: 12.5.sp, color: const Color(0xFF0F172A)),
                            decoration: InputDecoration(
                              border: InputBorder.none,
                              hintText: 'Mark Present by QR Code or Roll No...',
                              hintStyle: GoogleFonts.inter(fontSize: 12.sp, color: const Color(0xFF94A3B8)),
                            ),
                          ),
                        ),
                        ElevatedButton(
                          onPressed: _markByRollOrQr,
                          style: ElevatedButton.styleFrom(
                            backgroundColor: const Color(0xFF1D4ED8),
                            foregroundColor: Colors.white,
                            padding: EdgeInsets.symmetric(horizontal: 12.w, vertical: 8.h),
                            shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(10.r)),
                            textStyle: GoogleFonts.inter(fontSize: 11.5.sp, fontWeight: FontWeight.w700),
                          ),
                          child: const Text('Mark'),
                        ),
                      ],
                    ),
                  ),

                  SizedBox(height: 14.h),

                  // Quick Action & Search Row
                  Row(
                    children: [
                      // Search field
                      Expanded(
                        child: Container(
                          padding: EdgeInsets.symmetric(horizontal: 12.w),
                          decoration: BoxDecoration(
                            color: Colors.white,
                            borderRadius: BorderRadius.circular(14.r),
                            border: Border.all(color: const Color(0xFFE2E8F0)),
                          ),
                          child: Row(
                            children: [
                              Icon(Icons.search_rounded,
                                  color: const Color(0xFF64748B), size: 18.sp),
                              SizedBox(width: 8.w),
                              Expanded(
                                child: TextField(
                                  controller: _searchController,
                                  onChanged: (val) => setState(() {}),
                                  style: GoogleFonts.inter(
                                    fontSize: 13.sp,
                                    color: const Color(0xFF0F172A),
                                  ),
                                  decoration: InputDecoration(
                                    border: InputBorder.none,
                                    hintText: 'Search student...',
                                    hintStyle: GoogleFonts.inter(
                                      fontSize: 12.5.sp,
                                      color: const Color(0xFF94A3B8),
                                    ),
                                  ),
                                ),
                              ),
                            ],
                          ),
                        ),
                      ),
                      SizedBox(width: 8.w),
                      // Mark All Present Button
                      ElevatedButton.icon(
                        style: ElevatedButton.styleFrom(
                          backgroundColor: const Color(0xFFDCFCE7),
                          foregroundColor: const Color(0xFF16A34A),
                          elevation: 0,
                          padding: EdgeInsets.symmetric(
                              horizontal: 10.w, vertical: 10.h),
                          shape: RoundedRectangleBorder(
                            borderRadius: BorderRadius.circular(12.r),
                            side: const BorderSide(
                                color: Color(0xFF86EFAC), width: 1.2),
                          ),
                        ),
                        onPressed: _markAllPresent,
                        icon: const Icon(Icons.done_all_rounded, size: 16),
                        label: Text(
                          'All Present',
                          style: GoogleFonts.inter(
                            fontSize: 12.sp,
                            fontWeight: FontWeight.w800,
                          ),
                        ),
                      ),
                    ],
                  ),

                  SizedBox(height: 12.h),

                  // Students Roll Call Cards
                  ...filtered.map((student) => Padding(
                        padding: EdgeInsets.only(bottom: 8.h),
                        child: _buildStudentRollCard(student),
                      )),

                  SizedBox(height: 16.h),

                  // Submit Attendance Button
                  Container(
                    width: double.infinity,
                    decoration: BoxDecoration(
                      gradient: const LinearGradient(
                        colors: [Color(0xFF1D4ED8), Color(0xFF0A4F9E)],
                      ),
                      borderRadius: BorderRadius.circular(16.r),
                      boxShadow: [
                        BoxShadow(
                          color:
                              const Color(0xFF1D4ED8).withValues(alpha: 0.35),
                          blurRadius: 10,
                          offset: const Offset(0, 4),
                        ),
                      ],
                    ),
                    child: ElevatedButton.icon(
                      style: ElevatedButton.styleFrom(
                        backgroundColor: Colors.transparent,
                        shadowColor: Colors.transparent,
                        padding: EdgeInsets.symmetric(vertical: 14.h),
                        shape: RoundedRectangleBorder(
                          borderRadius: BorderRadius.circular(16.r),
                        ),
                      ),
                      onPressed: _submitAttendance,
                      icon: const Icon(Icons.fact_check_rounded,
                          color: Colors.white, size: 20),
                      label: Text(
                        'Submit Attendance',
                        style: GoogleFonts.inter(
                          fontSize: 15.sp,
                          fontWeight: FontWeight.w800,
                          color: Colors.white,
                        ),
                      ),
                    ),
                  ),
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
  Widget _buildWindowStatusBanner() {
    final w = _entryWindow ?? const <String, dynamic>{};
    final requiresApproval = w['requiresApproval'] == true || _pendingApprovalNotice != null;
    final winMin = w['windowMinutes'] ?? 10;
    final startTime = (w['startTime'] ?? '07:30').toString();
    final cutoff = (w['cutoffTime'] ?? '07:40').toString();
    final headline = _pendingApprovalNotice != null
        ? 'Pending Principal Approval'
        : (requiresApproval
            ? 'Entry Window Closed (After $cutoff)'
            : 'Entry Window Open ($winMin min after $startTime)');
    final sub = _pendingApprovalNotice ??
        (requiresApproval
            ? 'Submissions after the $winMin-minute window are queued for Principal approval.'
            : 'You can mark and save attendance directly until $cutoff.');
    return Container(
      padding: EdgeInsets.symmetric(horizontal: 12.w, vertical: 10.h),
      decoration: BoxDecoration(
        color: requiresApproval ? const Color(0xFFFFFBEB) : const Color(0xFFECFDF5),
        borderRadius: BorderRadius.circular(14.r),
        border: Border.all(
          color: requiresApproval ? const Color(0xFFFDE68A) : const Color(0xFFA7F3D0),
        ),
      ),
      child: Row(
        children: [
          Icon(
            requiresApproval ? Icons.verified_user_outlined : Icons.schedule_rounded,
            color: requiresApproval ? const Color(0xFFD97706) : const Color(0xFF059669),
            size: 20.sp,
          ),
          SizedBox(width: 10.w),
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(
                  headline,
                  style: GoogleFonts.inter(
                    fontSize: 12.sp,
                    fontWeight: FontWeight.w800,
                    color: const Color(0xFF0F172A),
                  ),
                ),
                Text(
                  sub,
                  style: GoogleFonts.inter(
                    fontSize: 10.5.sp,
                    color: const Color(0xFF475569),
                  ),
                ),
              ],
            ),
          ),
        ],
      ),
    );
  }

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
              // Top Bar: Hamburger, Crest, Notification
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
                      Icon(Icons.account_balance_rounded,
                          color: Colors.white, size: 20.sp),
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
                            'Teacher Portal',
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

                  // Notification Bell with Red Badge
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

              // Hero Row: Icon + Title/Subtitle
              Row(
                children: [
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
                        Icons.fact_check_rounded,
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
                          'Class Attendance',
                          style: GoogleFonts.inter(
                            fontSize: 22.sp,
                            fontWeight: FontWeight.w900,
                            color: Colors.white,
                          ),
                        ),
                        SizedBox(height: 2.h),
                        Text(
                          'Take and manage daily student attendance',
                          style: GoogleFonts.inter(
                            fontSize: 12.sp,
                            color: Colors.white.withValues(alpha: 0.88),
                            fontWeight: FontWeight.w500,
                          ),
                        ),
                      ],
                    ),
                  ),
                ],
              ),
            ],
          ),
        ),
      ),
    );
  }

  // -------------------------------------------------------------
  // CLASS & DATE SELECTORS ROW
  // -------------------------------------------------------------
  Widget _buildSelectorsRow() {
    return Row(
      children: [
        // Class Selector
        Expanded(
          child: InkWell(
            onTap: _showClassPicker,
            borderRadius: BorderRadius.circular(16.r),
            child: Container(
              padding: EdgeInsets.symmetric(horizontal: 12.w, vertical: 10.h),
              decoration: BoxDecoration(
                color: Colors.white,
                borderRadius: BorderRadius.circular(16.r),
                border: Border.all(color: const Color(0xFFE2E8F0)),
              ),
              child: Row(
                children: [
                  Icon(Icons.school_rounded,
                      color: const Color(0xFF1D4ED8), size: 18.sp),
                  SizedBox(width: 8.w),
                  Expanded(
                    child: Text(
                      _selectedClass,
                      maxLines: 1,
                      overflow: TextOverflow.ellipsis,
                      style: GoogleFonts.inter(
                        fontSize: 13.sp,
                        fontWeight: FontWeight.w800,
                        color: const Color(0xFF0F172A),
                      ),
                    ),
                  ),
                  Icon(Icons.keyboard_arrow_down_rounded,
                      color: const Color(0xFF64748B), size: 20.sp),
                ],
              ),
            ),
          ),
        ),

        SizedBox(width: 10.w),

        // Date Selector
        Expanded(
          child: InkWell(
            onTap: _pickDate,
            borderRadius: BorderRadius.circular(16.r),
            child: Container(
              padding: EdgeInsets.symmetric(horizontal: 12.w, vertical: 10.h),
              decoration: BoxDecoration(
                color: Colors.white,
                borderRadius: BorderRadius.circular(16.r),
                border: Border.all(color: const Color(0xFFE2E8F0)),
              ),
              child: Row(
                children: [
                  Icon(Icons.calendar_month_rounded,
                      color: const Color(0xFF1D4ED8), size: 18.sp),
                  SizedBox(width: 8.w),
                  Expanded(
                    child: Text(
                      DateFormat('MMM dd, yyyy').format(_selectedDate),
                      maxLines: 1,
                      overflow: TextOverflow.ellipsis,
                      style: GoogleFonts.inter(
                        fontSize: 13.sp,
                        fontWeight: FontWeight.w800,
                        color: const Color(0xFF0F172A),
                      ),
                    ),
                  ),
                  Icon(Icons.keyboard_arrow_down_rounded,
                      color: const Color(0xFF64748B), size: 20.sp),
                ],
              ),
            ),
          ),
        ),
      ],
    );
  }

  // -------------------------------------------------------------
  // 4 METRICS ROW (Total, Present, Absent, Rate)
  // -------------------------------------------------------------
  Widget _buildMetricsRow() {
    return Row(
      children: [
        Expanded(
          child: _buildMetricTile(
            label: 'Total',
            value: '$_countTotal',
            color: const Color(0xFF1D4ED8),
            bgColor: const Color(0xFFDBEAFE),
          ),
        ),
        SizedBox(width: 8.w),
        Expanded(
          child: _buildMetricTile(
            label: 'Present',
            value: '$_countPresent',
            color: const Color(0xFF16A34A),
            bgColor: const Color(0xFFDCFCE7),
          ),
        ),
        SizedBox(width: 8.w),
        Expanded(
          child: _buildMetricTile(
            label: 'Absent',
            value: '$_countAbsent',
            color: const Color(0xFFDC2626),
            bgColor: const Color(0xFFFEE2E2),
          ),
        ),
        SizedBox(width: 8.w),
        Expanded(
          child: _buildMetricTile(
            label: 'Rate',
            value: _attendanceRate,
            color: const Color(0xFFD97706),
            bgColor: const Color(0xFFFEF3C7),
          ),
        ),
      ],
    );
  }

  Widget _buildMetricTile({
    required String label,
    required String value,
    required Color color,
    required Color bgColor,
  }) {
    return Container(
      padding: EdgeInsets.symmetric(vertical: 10.h, horizontal: 4.w),
      decoration: BoxDecoration(
        color: Colors.white,
        borderRadius: BorderRadius.circular(14.r),
        border: Border.all(color: const Color(0xFFE2E8F0)),
      ),
      child: Column(
        children: [
          FittedBox(
            fit: BoxFit.scaleDown,
            child: Text(
              value,
              style: GoogleFonts.inter(
                fontSize: 16.sp,
                fontWeight: FontWeight.w900,
                color: color,
              ),
            ),
          ),
          SizedBox(height: 2.h),
          FittedBox(
            fit: BoxFit.scaleDown,
            child: Text(
              label,
              style: GoogleFonts.inter(
                fontSize: 11.sp,
                fontWeight: FontWeight.w600,
                color: const Color(0xFF64748B),
              ),
            ),
          ),
        ],
      ),
    );
  }

  // -------------------------------------------------------------
  // STUDENT ROLL CALL CARD
  // -------------------------------------------------------------
  Widget _buildStudentRollCard(StudentAttendanceItem student) {
    return Container(
      padding: EdgeInsets.symmetric(horizontal: 12.w, vertical: 10.h),
      decoration: BoxDecoration(
        color: Colors.white,
        borderRadius: BorderRadius.circular(16.r),
        border: Border.all(color: const Color(0xFFE2E8F0)),
      ),
      child: Row(
        children: [
          // Roll No Box
          Container(
            width: 32.w,
            height: 32.w,
            decoration: BoxDecoration(
              color: const Color(0xFFF1F5F9),
              borderRadius: BorderRadius.circular(8.r),
            ),
            child: Center(
              child: Text(
                student.rollNo,
                style: GoogleFonts.inter(
                  fontSize: 12.sp,
                  fontWeight: FontWeight.w800,
                  color: const Color(0xFF475569),
                ),
              ),
            ),
          ),

          SizedBox(width: 10.w),

          // Name (tap to view role-scoped student details popup)
          Expanded(
            child: InkWell(
              borderRadius: BorderRadius.circular(8.r),
              onTap: () {
                HapticFeedback.lightImpact();
                final st = widget.state;
                showStudentDetailsPopup(
                  context,
                  initialName: student.name,
                  initialSubtitle: 'Roll: ${student.rollNo} • $_selectedClass',
                  loadDetails: () async {
                    if (st != null && st.hasApiSession) {
                      return st.teacherService.fetchStudentFullDetails(student.id);
                    }
                    return {
                      'viewerRole': 'teacher',
                      'visibility': {
                        'profile': true,
                        'guardians': true,
                        'academics': true,
                        'attendance': true,
                        'fees': false,
                        'documents': false,
                      },
                      'student': {
                        'id': student.id,
                        'name': student.name,
                        'rollNo': student.rollNo,
                        'class': _selectedClass,
                        'status': 'Active',
                      },
                      'sections': {
                        'academics': {
                          'academicYear': '2026-2027',
                          'className': _selectedClass,
                          'rollNo': student.rollNo,
                        },
                      },
                    };
                  },
                );
              },
              child: Padding(
                padding: EdgeInsets.symmetric(vertical: 4.h),
                child: Text(
                  student.name,
                  maxLines: 1,
                  overflow: TextOverflow.ellipsis,
                  style: GoogleFonts.inter(
                    fontSize: 13.5.sp,
                    fontWeight: FontWeight.w800,
                    color: const Color(0xFF0F172A),
                  ),
                ),
              ),
            ),
          ),

          SizedBox(width: 8.w),

          // Status Pills (P / A / L)
          Row(
            mainAxisSize: MainAxisSize.min,
            children: [
              _buildStatusPill(student, 'P', 'Present', const Color(0xFF16A34A)),
              SizedBox(width: 6.w),
              _buildStatusPill(student, 'A', 'Absent', const Color(0xFFDC2626)),
              SizedBox(width: 6.w),
              _buildStatusPill(student, 'L', 'Late', const Color(0xFFD97706)),
            ],
          ),
        ],
      ),
    );
  }

  Widget _buildStatusPill(StudentAttendanceItem student, String code,
      String label, Color activeColor) {
    final bool isSelected = student.status == code;

    return GestureDetector(
      onTap: () {
        HapticFeedback.selectionClick();
        setState(() => student.status = code);
      },
      child: AnimatedContainer(
        duration: const Duration(milliseconds: 180),
        width: 30.w,
        height: 30.w,
        decoration: BoxDecoration(
          color: isSelected ? activeColor : const Color(0xFFF1F5F9),
          shape: BoxShape.circle,
          boxShadow: isSelected
              ? [
                  BoxShadow(
                    color: activeColor.withValues(alpha: 0.35),
                    blurRadius: 6,
                    offset: const Offset(0, 2),
                  ),
                ]
              : null,
        ),
        child: Center(
          child: Text(
            code,
            style: GoogleFonts.inter(
              fontSize: 12.sp,
              fontWeight: FontWeight.w900,
              color: isSelected ? Colors.white : const Color(0xFF64748B),
            ),
          ),
        ),
      ),
    );
  }
}
