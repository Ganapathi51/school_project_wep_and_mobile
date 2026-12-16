import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:flutter_animate/flutter_animate.dart';
import 'package:flutter_screenutil/flutter_screenutil.dart';
import 'package:google_fonts/google_fonts.dart';
import 'package:intl/intl.dart';
import 'package:jhschool/state/app_state.dart';
import 'package:jhschool/widgets/notification_sheet.dart';

enum HomeworkTab { create, list }

class HomeworkItemData {
  String id;
  String title;
  String className;
  String subject;
  String dueDate;
  DateTime dueDateTime;
  String status; // 'Completed', 'Pending', 'Overdue'
  IconData icon;
  Color iconColor;
  Color iconBgColor;
  String description;
  String? attachmentName;

  HomeworkItemData({
    required this.id,
    required this.title,
    required this.className,
    required this.subject,
    required this.dueDate,
    required this.dueDateTime,
    required this.status,
    required this.icon,
    required this.iconColor,
    required this.iconBgColor,
    this.description = '',
    this.attachmentName,
  });
}

class HomeworkManagementScreen extends StatefulWidget {
  final AppState? state;

  const HomeworkManagementScreen({super.key, this.state});

  @override
  State<HomeworkManagementScreen> createState() =>
      _HomeworkManagementScreenState();
}

class _HomeworkManagementScreenState extends State<HomeworkManagementScreen> {
  HomeworkTab _activeTab = HomeworkTab.create;

  // Form State
  String? _selectedClass = 'Class 2';
  String? _selectedSubject = 'Maths';
  final TextEditingController _titleController = TextEditingController();
  final TextEditingController _descriptionController = TextEditingController();
  DateTime _dueDate = DateTime(2026, 10, 7);
  String? _attachedFile;
  bool _notifyOnAssign = true;

  // Search & Filter State
  final TextEditingController _searchController = TextEditingController();
  String _selectedFilter = 'All'; // 'All', 'Completed', 'Pending', 'Overdue'

  final List<String> _classList = [
    'Class 1',
    'Class 2',
    'Class 3',
    'Class 4',
    'Class 5',
    'UKG - ZAHRA',
    'LKG - AMINA',
  ];

  final List<String> _subjectList = [
    'Maths',
    'English',
    'Science',
    'Social',
    'Art',
    'Computer',
    'Tamil',
    'Hindi',
    'Physical Education',
  ];

  late List<HomeworkItemData> _homeworkList;
  bool _isLoading = false;
  bool _isSaving = false;

  @override
  void initState() {
    super.initState();
    _homeworkList = [
      HomeworkItemData(
        id: 'hw-1',
        title: 'Maths – Worksheet 3',
        className: 'Class 2',
        subject: 'Maths',
        dueDate: 'Due: Oct 07, 2026',
        dueDateTime: DateTime(2026, 10, 7),
        status: 'Pending',
        icon: Icons.calculate_rounded,
        iconColor: const Color(0xFF8B5CF6),
        iconBgColor: const Color(0xFFF3E8FF),
        description: 'Solve multiplication and division problems from page 42.',
      ),
      HomeworkItemData(
        id: 'hw-2',
        title: 'English – Essay Writing',
        className: 'Class 4',
        subject: 'English',
        dueDate: 'Due: Oct 05, 2026',
        dueDateTime: DateTime(2026, 10, 5),
        status: 'Completed',
        icon: Icons.menu_book_rounded,
        iconColor: const Color(0xFF10B981),
        iconBgColor: const Color(0xFFDCFCE7),
        description: 'Write a 250-word essay on My Favorite Festival.',
      ),
      HomeworkItemData(
        id: 'hw-3',
        title: 'Science – Project Work',
        className: 'Class 3',
        subject: 'Science',
        dueDate: 'Due: Oct 10, 2026',
        dueDateTime: DateTime(2026, 10, 10),
        status: 'Overdue',
        icon: Icons.science_rounded,
        iconColor: const Color(0xFFEF4444),
        iconBgColor: const Color(0xFFFEE2E2),
        description: 'Build a plant lifecycle chart using seeds and cardboard.',
      ),
      HomeworkItemData(
        id: 'hw-4',
        title: 'Social – Chapter Notes',
        className: 'Class 1',
        subject: 'Social',
        dueDate: 'Due: Oct 08, 2026',
        dueDateTime: DateTime(2026, 10, 8),
        status: 'Pending',
        icon: Icons.public_rounded,
        iconColor: const Color(0xFF3B82F6),
        iconBgColor: const Color(0xFFDBEAFE),
        description: 'Summarize Chapter 4: Our Community Helpers.',
      ),
      HomeworkItemData(
        id: 'hw-5',
        title: 'Art – Drawing Activity',
        className: 'Class 2',
        subject: 'Art',
        dueDate: 'Due: Oct 06, 2026',
        dueDateTime: DateTime(2026, 10, 6),
        status: 'Completed',
        icon: Icons.palette_rounded,
        iconColor: const Color(0xFF9333EA),
        iconBgColor: const Color(0xFFF3E8FF),
        description: 'Color the autumn tree scenery using watercolor.',
      ),
      HomeworkItemData(
        id: 'hw-6',
        title: 'Computer – Scratch Coding',
        className: 'Class 5',
        subject: 'Computer',
        dueDate: 'Due: Oct 04, 2026',
        dueDateTime: DateTime(2026, 10, 4),
        status: 'Completed',
        icon: Icons.laptop_chromebook_rounded,
        iconColor: const Color(0xFF06B6D4),
        iconBgColor: const Color(0xFFCFFAFE),
        description: 'Create an animated bouncing ball sprite in Scratch.',
      ),
      HomeworkItemData(
        id: 'hw-7',
        title: 'Tamil – Poetry Recitation',
        className: 'Class 2',
        subject: 'Tamil',
        dueDate: 'Due: Oct 03, 2026',
        dueDateTime: DateTime(2026, 10, 3),
        status: 'Completed',
        icon: Icons.record_voice_over_rounded,
        iconColor: const Color(0xFFF59E0B),
        iconBgColor: const Color(0xFFFEF3C7),
        description: 'Memorize Thirukkural couplets 1 to 5 with meaning.',
      ),
      HomeworkItemData(
        id: 'hw-8',
        title: 'Hindi – Grammar Exercises',
        className: 'Class 3',
        subject: 'Hindi',
        dueDate: 'Due: Oct 02, 2026',
        dueDateTime: DateTime(2026, 10, 2),
        status: 'Completed',
        icon: Icons.translate_rounded,
        iconColor: const Color(0xFFF97316),
        iconBgColor: const Color(0xFFFFEDD5),
        description: 'Fill in the blanks with correct Vachana and Linga.',
      ),
      HomeworkItemData(
        id: 'hw-9',
        title: 'Physical Ed – Yoga Positions',
        className: 'Class 4',
        subject: 'PE',
        dueDate: 'Due: Oct 01, 2026',
        dueDateTime: DateTime(2026, 10, 1),
        status: 'Completed',
        icon: Icons.fitness_center_rounded,
        iconColor: const Color(0xFF059669),
        iconBgColor: const Color(0xFFD1FAE5),
        description: 'Practice Surya Namaskar 5 rounds and log in diary.',
      ),
      HomeworkItemData(
        id: 'hw-10',
        title: 'Maths – Multiplication Tables',
        className: 'Class 1',
        subject: 'Maths',
        dueDate: 'Due: Oct 09, 2026',
        dueDateTime: DateTime(2026, 10, 9),
        status: 'Pending',
        icon: Icons.calculate_rounded,
        iconColor: const Color(0xFF6366F1),
        iconBgColor: const Color(0xFFE0E7FF),
        description: 'Write multiplication tables 6 to 9 in notebook.',
      ),
      HomeworkItemData(
        id: 'hw-11',
        title: 'Science – Solar System Model',
        className: 'Class 5',
        subject: 'Science',
        dueDate: 'Due: Sep 28, 2026',
        dueDateTime: DateTime(2026, 9, 28),
        status: 'Overdue',
        icon: Icons.rocket_launch_rounded,
        iconColor: const Color(0xFFF43F5E),
        iconBgColor: const Color(0xFFFFE4E6),
        description: 'Submit labeled chart of 8 planetary orbits.',
      ),
      HomeworkItemData(
        id: 'hw-12',
        title: 'English – Grammar Workbook',
        className: 'Class 3',
        subject: 'English',
        dueDate: 'Due: Oct 02, 2026',
        dueDateTime: DateTime(2026, 10, 2),
        status: 'Completed',
        icon: Icons.book_rounded,
        iconColor: const Color(0xFF14B8A6),
        iconBgColor: const Color(0xFFCCFBF1),
        description: 'Complete workbook unit 5 exercises A and B.',
      ),
    ];
    if (widget.state?.hasApiSession == true) {
      _loadHomework();
    }
  }

  Future<void> _loadHomework() async {
    final state = widget.state;
    if (state == null) return;
    setState(() => _isLoading = true);
    try {
      final boot = await state.teacherService.fetchHomeworkBootstrap();
      if (!mounted) return;
      final mapped = boot.assignments.map(_mapApiAssignment).toList();
      setState(() {
        _isLoading = false;
        if (boot.classes.isNotEmpty) {
          _classList
            ..clear()
            ..addAll(boot.classes);
          if (!_classList.contains(_selectedClass)) {
            _selectedClass = _classList.first;
          }
        }
        if (mapped.isNotEmpty) {
          _homeworkList = mapped;
        }
      });
    } catch (_) {
      if (mounted) setState(() => _isLoading = false);
    }
  }

  HomeworkItemData _mapApiAssignment(Map<String, dynamic> a) {
    final subject = (a['subject'] ?? 'General').toString();
    final deadlineStr = (a['submissionDeadline'] ?? a['homeworkDate'] ?? '').toString();
    final parsedDate = DateTime.tryParse(deadlineStr) ?? DateTime.now();
    final rawStatus = (a['status'] ?? 'Pending').toString();
    final uiStatus = rawStatus == 'Completed'
        ? 'Completed'
        : (rawStatus == 'Overdue' ? 'Overdue' : 'Pending');
    final attach = a['attachment'];
    final attachName = attach is Map ? attach['name']?.toString() : null;

    return HomeworkItemData(
      id: (a['id'] ?? '').toString(),
      title: (a['title'] ?? 'Homework').toString(),
      className: (a['className'] ?? 'Class').toString(),
      subject: subject,
      dueDate: 'Due: ${DateFormat('MMM dd, yyyy').format(parsedDate)}',
      dueDateTime: parsedDate,
      status: uiStatus,
      icon: _getIconForSubject(subject),
      iconColor: uiStatus == 'Completed'
          ? const Color(0xFF10B981)
          : (uiStatus == 'Overdue' ? const Color(0xFFEF4444) : const Color(0xFF2563EB)),
      iconBgColor: uiStatus == 'Completed'
          ? const Color(0xFFDCFCE7)
          : (uiStatus == 'Overdue' ? const Color(0xFFFEE2E2) : const Color(0xFFDBEAFE)),
      description: (a['description'] ?? '').toString(),
      attachmentName: attachName,
    );
  }

  @override
  void dispose() {
    _titleController.dispose();
    _descriptionController.dispose();
    _searchController.dispose();
    super.dispose();
  }

  // Filtered Items
  List<HomeworkItemData> get _filteredList {
    return _homeworkList.where((item) {
      final matchesFilter = _selectedFilter == 'All' ||
          item.status.toLowerCase() == _selectedFilter.toLowerCase();
      final query = _searchController.text.trim().toLowerCase();
      final matchesSearch = query.isEmpty ||
          item.title.toLowerCase().contains(query) ||
          item.subject.toLowerCase().contains(query) ||
          item.className.toLowerCase().contains(query);
      return matchesFilter && matchesSearch;
    }).toList();
  }

  int get _countAll => _homeworkList.length;
  int get _countCompleted =>
      _homeworkList.where((e) => e.status == 'Completed').length;
  int get _countPending =>
      _homeworkList.where((e) => e.status == 'Pending').length;
  int get _countOverdue =>
      _homeworkList.where((e) => e.status == 'Overdue').length;

  Future<void> _pickDueDate() async {
    final picked = await showDatePicker(
      context: context,
      initialDate: _dueDate,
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
      setState(() => _dueDate = picked);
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
                  fontSize: 18.sp,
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
                      fontSize: 15.sp,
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

  void _showSubjectPicker() {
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
                'Select Subject',
                style: GoogleFonts.inter(
                  fontSize: 18.sp,
                  fontWeight: FontWeight.w800,
                  color: const Color(0xFF0F172A),
                ),
              ),
              SizedBox(height: 12.h),
              ..._subjectList.map(
                (s) => ListTile(
                  contentPadding: EdgeInsets.zero,
                  leading: Container(
                    padding: EdgeInsets.all(8.w),
                    decoration: BoxDecoration(
                      color: const Color(0xFFFEF3C7),
                      borderRadius: BorderRadius.circular(10.r),
                    ),
                    child: Icon(Icons.menu_book_rounded,
                        color: const Color(0xFFD97706), size: 18.sp),
                  ),
                  title: Text(
                    s,
                    style: GoogleFonts.inter(
                      fontSize: 15.sp,
                      fontWeight: s == _selectedSubject
                          ? FontWeight.w800
                          : FontWeight.w500,
                      color: s == _selectedSubject
                          ? const Color(0xFF1D4ED8)
                          : const Color(0xFF1E293B),
                    ),
                  ),
                  trailing: s == _selectedSubject
                      ? const Icon(Icons.check_circle_rounded,
                          color: Color(0xFF1D4ED8))
                      : null,
                  onTap: () {
                    setState(() => _selectedSubject = s);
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

  Future<void> _assignHomework() async {
    if (_isSaving) return;
    final title = _titleController.text.trim();
    if (title.isEmpty) {
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(
          content: Text('Please enter a homework title!'),
          behavior: SnackBarBehavior.floating,
          backgroundColor: Color(0xFFDC2626),
        ),
      );
      return;
    }

    final className = _selectedClass ?? 'Class 2';
    final subject = _selectedSubject ?? 'Maths';
    final desc = _descriptionController.text.trim().isEmpty
        ? 'Complete assigned instructions.'
        : _descriptionController.text.trim();

    HomeworkItemData newHw = HomeworkItemData(
      id: 'hw-${DateTime.now().millisecondsSinceEpoch}',
      title: title,
      className: className,
      subject: subject,
      dueDate: 'Due: ${DateFormat('MMM dd, yyyy').format(_dueDate)}',
      dueDateTime: _dueDate,
      status: 'Pending',
      icon: _getIconForSubject(subject),
      iconColor: const Color(0xFF2563EB),
      iconBgColor: const Color(0xFFDBEAFE),
      description: desc,
      attachmentName: _attachedFile,
    );

    final state = widget.state;
    int notifiedStudents = 0;
    if (state != null && state.hasApiSession) {
      setState(() => _isSaving = true);
      try {
        final created = await state.teacherService.createHomework(
          title: title,
          className: className,
          subject: subject,
          dueDate: DateFormat('yyyy-MM-dd').format(_dueDate),
          description: desc,
          branchId: state.activeBranchId,
          attachmentName: _attachedFile,
          notifyStudents: _notifyOnAssign,
          notificationSound: state.soundSettings.soundPreset,
          customSoundName: state.soundSettings.customSoundName,
        );
        notifiedStudents = (created['_studentNotificationsSent'] as num?)?.toInt() ?? 0;
        if (created.isNotEmpty) {
          newHw = _mapApiAssignment(created);
        }
        state.refreshNotifications();
      } catch (e) {
        if (!mounted) return;
        setState(() => _isSaving = false);
        ScaffoldMessenger.of(context).showSnackBar(
          SnackBar(
            content: Text(e.toString().replaceFirst(RegExp(r'^ApiException\(\d+\):\s*'), '')),
            behavior: SnackBarBehavior.floating,
            backgroundColor: const Color(0xFFDC2626),
          ),
        );
        return;
      }
    }

    if (!mounted) return;
    setState(() {
      _isSaving = false;
      _homeworkList.insert(0, newHw);
      _titleController.clear();
      _descriptionController.clear();
      _attachedFile = null;
      _activeTab = HomeworkTab.list;
    });

    if (_notifyOnAssign && state != null) {
      state.testNotificationSound();
    }
    HapticFeedback.mediumImpact();
    ScaffoldMessenger.of(context).showSnackBar(
      SnackBar(
        content: Text(
          _notifyOnAssign
              ? (notifiedStudents > 0
                  ? 'Homework assigned to ${newHw.className}! Notification sent to $notifiedStudents student(s).'
                  : 'Homework assigned to ${newHw.className} with notification!')
              : 'Homework assigned to ${newHw.className} successfully!',
        ),
        behavior: SnackBarBehavior.floating,
        backgroundColor: const Color(0xFF16A34A),
      ),
    );
  }

  IconData _getIconForSubject(String subject) {
    switch (subject.toLowerCase()) {
      case 'maths':
      case 'mathematics':
        return Icons.calculate_rounded;
      case 'english':
        return Icons.menu_book_rounded;
      case 'science':
        return Icons.science_rounded;
      case 'social':
        return Icons.public_rounded;
      case 'art':
        return Icons.palette_rounded;
      case 'computer':
        return Icons.laptop_chromebook_rounded;
      case 'tamil':
      case 'hindi':
        return Icons.record_voice_over_rounded;
      default:
        return Icons.assignment_rounded;
    }
  }

  Future<void> _toggleHomeworkStatus(HomeworkItemData item) async {
    final nextStatus = item.status == 'Completed' ? 'Pending' : 'Completed';
    if (widget.state?.hasApiSession == true) {
      try {
        await widget.state!.teacherService.updateHomework(
          item.id,
          {'status': nextStatus == 'Completed' ? 'Completed' : 'Published'},
        );
      } catch (_) {}
    }
    if (!mounted) return;
    setState(() {
      item.status = nextStatus;
    });
    HapticFeedback.selectionClick();
    ScaffoldMessenger.of(context).showSnackBar(
      SnackBar(
        content: Text('${item.title} marked as ${item.status}!'),
        behavior: SnackBarBehavior.floating,
        backgroundColor: item.status == 'Completed'
            ? const Color(0xFF16A34A)
            : const Color(0xFFD97706),
      ),
    );
  }

  void _showItemOptions(HomeworkItemData item) {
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
                item.title,
                style: GoogleFonts.inter(
                  fontSize: 16.sp,
                  fontWeight: FontWeight.w800,
                  color: const Color(0xFF0F172A),
                ),
              ),
              SizedBox(height: 4.h),
              Text(
                '${item.className} • ${item.subject} • ${item.dueDate}',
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
                    color: item.status == 'Completed'
                        ? const Color(0xFFFEF3C7)
                        : const Color(0xFFDCFCE7),
                    borderRadius: BorderRadius.circular(10.r),
                  ),
                  child: Icon(
                    item.status == 'Completed'
                        ? Icons.schedule_rounded
                        : Icons.check_circle_rounded,
                    color: item.status == 'Completed'
                        ? const Color(0xFFD97706)
                        : const Color(0xFF16A34A),
                    size: 20.sp,
                  ),
                ),
                title: Text(
                  item.status == 'Completed'
                      ? 'Mark as Pending'
                      : 'Mark as Completed',
                  style: GoogleFonts.inter(
                    fontSize: 14.sp,
                    fontWeight: FontWeight.w700,
                  ),
                ),
                onTap: () {
                  Navigator.pop(ctx);
                  _toggleHomeworkStatus(item);
                },
              ),
              ListTile(
                contentPadding: EdgeInsets.zero,
                leading: Container(
                  padding: EdgeInsets.all(8.w),
                  decoration: BoxDecoration(
                    color: const Color(0xFFDBEAFE),
                    borderRadius: BorderRadius.circular(10.r),
                  ),
                  child: Icon(Icons.people_outline_rounded,
                      color: const Color(0xFF1D4ED8), size: 20.sp),
                ),
                title: Text(
                  'View Submissions (24/28 Submitted)',
                  style: GoogleFonts.inter(
                    fontSize: 14.sp,
                    fontWeight: FontWeight.w700,
                  ),
                ),
                onTap: () {
                  Navigator.pop(ctx);
                  ScaffoldMessenger.of(context).showSnackBar(
                    SnackBar(
                      content: Text('Viewing 24 submissions for ${item.title}'),
                      behavior: SnackBarBehavior.floating,
                    ),
                  );
                },
              ),
              ListTile(
                contentPadding: EdgeInsets.zero,
                leading: Container(
                  padding: EdgeInsets.all(8.w),
                  decoration: BoxDecoration(
                    color: const Color(0xFFFEE2E2),
                    borderRadius: BorderRadius.circular(10.r),
                  ),
                  child: Icon(Icons.delete_outline_rounded,
                      color: const Color(0xFFDC2626), size: 20.sp),
                ),
                title: Text(
                  'Delete Homework',
                  style: GoogleFonts.inter(
                    fontSize: 14.sp,
                    fontWeight: FontWeight.w700,
                    color: const Color(0xFFDC2626),
                  ),
                ),
                onTap: () async {
                  Navigator.pop(ctx);
                  if (widget.state?.hasApiSession == true) {
                    try {
                      await widget.state!.teacherService.deleteHomework(item.id);
                    } catch (_) {}
                  }
                  if (!mounted) return;
                  setState(() {
                    _homeworkList.removeWhere((e) => e.id == item.id);
                  });
                  ScaffoldMessenger.of(context).showSnackBar(
                    SnackBar(
                      content: Text('Deleted ${item.title}'),
                      behavior: SnackBarBehavior.floating,
                    ),
                  );
                },
              ),
            ],
          ),
        ),
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    return AnnotatedRegion<SystemUiOverlayStyle>(
      value: SystemUiOverlayStyle.light,
      child: Scaffold(
        backgroundColor: const Color(0xFFF1F5F9),
        floatingActionButton: _activeTab == HomeworkTab.list
            ? FloatingActionButton(
                onPressed: () {
                  HapticFeedback.lightImpact();
                  setState(() => _activeTab = HomeworkTab.create);
                },
                backgroundColor: const Color(0xFF1D4ED8),
                elevation: 6,
                child: const Icon(Icons.add_rounded,
                    color: Colors.white, size: 28),
              )
            : null,
        body: Column(
          children: [
            // Top Royal Blue Wave Hero Header
            _buildHeroHeader(),
            if (_isLoading || _isSaving)
              const LinearProgressIndicator(
                minHeight: 2.5,
                color: Color(0xFF1D4ED8),
                backgroundColor: Color(0xFFE2E8F0),
              ),

            // Screen Body (Create Homework form OR Homework List)
            Expanded(
              child: AnimatedSwitcher(
                duration: const Duration(milliseconds: 260),
                switchInCurve: Curves.easeOutCubic,
                switchOutCurve: Curves.easeInCubic,
                child: _activeTab == HomeworkTab.create
                    ? _buildAssignHomeworkView()
                    : _buildHomeworkListView(),
              ),
            ),
          ],
        ),
      ),
    );
  }

  // -------------------------------------------------------------
  // TOP HERO WAVE HEADER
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
              // Top Bar: Hamburger Menu, Crest + Title, Notification Bell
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
                            size: 20.sp,
                          ),
                        ),
                      ),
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

                  // Right: Notification Bell with Red Dot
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
                                  border: Border.all(
                                      color: Colors.white, width: 1.5),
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

              // Hero Banner Row: Title + 3D Homework Illustration
              Row(
                crossAxisAlignment: CrossAxisAlignment.center,
                children: [
                  Expanded(
                    child: _activeTab == HomeworkTab.create
                        ? Column(
                            crossAxisAlignment: CrossAxisAlignment.start,
                            children: [
                              Text(
                                'Assign Homework',
                                style: GoogleFonts.inter(
                                  fontSize: 22.sp,
                                  fontWeight: FontWeight.w900,
                                  color: Colors.white,
                                ),
                              ),
                              SizedBox(height: 4.h),
                              Text(
                                'Create and give homework\nto your classes',
                                style: GoogleFonts.inter(
                                  fontSize: 12.sp,
                                  color: Colors.white.withValues(alpha: 0.88),
                                  height: 1.35,
                                  fontWeight: FontWeight.w500,
                                ),
                              ),
                            ],
                          )
                        : Row(
                            children: [
                              // Circular White Back Button
                              GestureDetector(
                                onTap: () {
                                  HapticFeedback.lightImpact();
                                  setState(
                                      () => _activeTab = HomeworkTab.create);
                                },
                                child: Container(
                                  width: 36.w,
                                  height: 36.w,
                                  decoration: const BoxDecoration(
                                    color: Colors.white,
                                    shape: BoxShape.circle,
                                    boxShadow: [
                                      BoxShadow(
                                        color: Colors.black12,
                                        blurRadius: 6,
                                        offset: Offset(0, 2),
                                      ),
                                    ],
                                  ),
                                  child: Icon(
                                    Icons.arrow_back_rounded,
                                    color: const Color(0xFF1D4ED8),
                                    size: 20.sp,
                                  ),
                                ),
                              ),
                              SizedBox(width: 12.w),
                              Expanded(
                                child: Column(
                                  crossAxisAlignment: CrossAxisAlignment.start,
                                  children: [
                                    Text(
                                      'Homework List',
                                      style: GoogleFonts.inter(
                                        fontSize: 22.sp,
                                        fontWeight: FontWeight.w900,
                                        color: Colors.white,
                                      ),
                                    ),
                                    SizedBox(height: 2.h),
                                    Text(
                                      'Manage and track all\nassigned homework',
                                      style: GoogleFonts.inter(
                                        fontSize: 11.5.sp,
                                        color: Colors.white
                                            .withValues(alpha: 0.88),
                                        height: 1.3,
                                        fontWeight: FontWeight.w500,
                                      ),
                                    ),
                                  ],
                                ),
                              ),
                            ],
                          ),
                  ),

                  // Right side: 3D Homework Illustration
                  _build3DHomeworkIllustration(),
                ],
              ),
            ],
          ),
        ),
      ),
    );
  }

  // -------------------------------------------------------------
  // 3D HOMEWORK ILLUSTRATION (Clipboard, Pencil, Stacked Books)
  // -------------------------------------------------------------
  Widget _build3DHomeworkIllustration() {
    return SizedBox(
      width: 120.w,
      height: 95.h,
      child: Stack(
        alignment: Alignment.center,
        clipBehavior: Clip.none,
        children: [
          // Stacked colorful books underneath
          Positioned(
            bottom: 2.h,
            right: 0,
            child: Container(
              width: 82.w,
              height: 14.h,
              decoration: BoxDecoration(
                color: const Color(0xFF84CC16),
                borderRadius: BorderRadius.circular(4.r),
                boxShadow: const [
                  BoxShadow(
                    color: Colors.black26,
                    blurRadius: 6,
                    offset: Offset(0, 3),
                  ),
                ],
              ),
              child: Row(
                children: [
                  Container(
                    width: 7.w,
                    height: 14.h,
                    decoration: BoxDecoration(
                      color: const Color(0xFF65A30D),
                      borderRadius: BorderRadius.horizontal(
                          left: Radius.circular(4.r)),
                    ),
                  ),
                  const Spacer(),
                  Container(
                    width: 4.w,
                    color: Colors.white70,
                  ),
                  SizedBox(width: 4.w),
                ],
              ),
            ),
          ),
          Positioned(
            bottom: 11.h,
            right: 4.w,
            child: Container(
              width: 80.w,
              height: 14.h,
              decoration: BoxDecoration(
                color: const Color(0xFFEC4899),
                borderRadius: BorderRadius.circular(4.r),
                boxShadow: const [
                  BoxShadow(
                    color: Colors.black26,
                    blurRadius: 4,
                    offset: Offset(0, 2),
                  ),
                ],
              ),
              child: Row(
                children: [
                  Container(
                    width: 7.w,
                    height: 14.h,
                    decoration: BoxDecoration(
                      color: const Color(0xFFDB2777),
                      borderRadius: BorderRadius.horizontal(
                          left: Radius.circular(4.r)),
                    ),
                  ),
                  const Spacer(),
                  Container(
                    width: 4.w,
                    color: Colors.white70,
                  ),
                  SizedBox(width: 4.w),
                ],
              ),
            ),
          ),

          // Main Clipboard with Homework Checklist
          Positioned(
            bottom: 16.h,
            right: 12.w,
            child: Container(
              width: 74.w,
              height: 72.h,
              padding: EdgeInsets.fromLTRB(6.w, 14.h, 6.w, 4.h),
              decoration: BoxDecoration(
                gradient: const LinearGradient(
                  colors: [Color(0xFFFFFFFF), Color(0xFFEFF6FF)],
                  begin: Alignment.topCenter,
                  end: Alignment.bottomCenter,
                ),
                borderRadius: BorderRadius.circular(10.r),
                border: Border.all(color: const Color(0xFFBFDBFE), width: 1.5),
                boxShadow: const [
                  BoxShadow(
                    color: Colors.black26,
                    blurRadius: 8,
                    offset: Offset(0, 4),
                  ),
                ],
              ),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Center(
                    child: Text(
                      'HOMEWORK',
                      style: GoogleFonts.inter(
                        fontSize: 6.5.sp,
                        fontWeight: FontWeight.w900,
                        color: const Color(0xFF1E293B),
                        letterSpacing: 0.3,
                      ),
                    ),
                  ),
                  SizedBox(height: 4.h),
                  // Checkmark row 1
                  _buildMiniCheckRow(checked: true),
                  SizedBox(height: 3.h),
                  // Checkmark row 2
                  _buildMiniCheckRow(checked: true),
                  SizedBox(height: 3.h),
                  // Checkmark row 3
                  _buildMiniCheckRow(checked: true),
                ],
              ),
            ),
          ),

          // Golden Clip on top of clipboard
          Positioned(
            bottom: 78.h,
            right: 36.w,
            child: Container(
              width: 26.w,
              height: 12.h,
              decoration: BoxDecoration(
                gradient: const LinearGradient(
                  colors: [Color(0xFFFBBF24), Color(0xFFD97706)],
                  begin: Alignment.topCenter,
                  end: Alignment.bottomCenter,
                ),
                borderRadius: BorderRadius.circular(3.r),
                boxShadow: const [
                  BoxShadow(
                    color: Colors.black26,
                    blurRadius: 3,
                    offset: Offset(0, 1),
                  ),
                ],
              ),
              child: Center(
                child: Container(
                  width: 8.w,
                  height: 4.h,
                  decoration: BoxDecoration(
                    color: const Color(0xFFB45309),
                    borderRadius: BorderRadius.circular(2.r),
                  ),
                ),
              ),
            ),
          ),

          // Angled 3D Pencil leaning against clipboard
          Positioned(
            bottom: 22.h,
            right: 0,
            child: Transform.rotate(
              angle: -0.55,
              child: Container(
                width: 10.w,
                height: 52.h,
                decoration: BoxDecoration(
                  gradient: const LinearGradient(
                    colors: [Color(0xFFFDE047), Color(0xFFF59E0B)],
                  ),
                  borderRadius: BorderRadius.circular(2.r),
                  boxShadow: const [
                    BoxShadow(
                      color: Colors.black38,
                      blurRadius: 4,
                      offset: Offset(2, 2),
                    ),
                  ],
                ),
                child: Column(
                  children: [
                    // Pink eraser top
                    Container(
                      height: 8.h,
                      decoration: BoxDecoration(
                        color: const Color(0xFFF472B6),
                        borderRadius: BorderRadius.vertical(
                            top: Radius.circular(2.r)),
                      ),
                    ),
                    // Silver ferrule band
                    Container(
                      height: 3.h,
                      color: const Color(0xFF94A3B8),
                    ),
                    const Spacer(),
                    // Sharpened wood cone
                    Container(
                      height: 8.h,
                      color: const Color(0xFFFED7AA),
                    ),
                    // Dark graphite tip
                    Container(
                      height: 4.h,
                      decoration: BoxDecoration(
                        color: const Color(0xFF0F172A),
                        borderRadius: BorderRadius.vertical(
                            bottom: Radius.circular(2.r)),
                      ),
                    ),
                  ],
                ),
              ),
            ),
          ),

          // Light sparkle accent
          Positioned(
            top: 6.h,
            left: 10.w,
            child: Icon(
              Icons.auto_awesome,
              color: const Color(0xFFFEF08A),
              size: 14.sp,
            ),
          ),
        ],
      ),
    );
  }

  Widget _buildMiniCheckRow({required bool checked}) {
    return Row(
      children: [
        Container(
          width: 8.w,
          height: 8.w,
          decoration: BoxDecoration(
            color: const Color(0xFF22C55E),
            borderRadius: BorderRadius.circular(2.r),
          ),
          child: Icon(Icons.check, color: Colors.white, size: 6.sp),
        ),
        SizedBox(width: 4.w),
        Expanded(
          child: Container(
            height: 2.5.h,
            decoration: BoxDecoration(
              color: const Color(0xFFCBD5E1),
              borderRadius: BorderRadius.circular(1.r),
            ),
          ),
        ),
      ],
    );
  }

  // -------------------------------------------------------------
  // ASSIGN HOMEWORK / CREATE HOMEWORK VIEW (Screen 2 Mockup)
  // -------------------------------------------------------------
  Widget _buildAssignHomeworkView() {
    return SingleChildScrollView(
      padding: EdgeInsets.fromLTRB(16.w, 14.h, 16.w, 24.h),
      child: Column(
        children: [
          // Navigation Pill Tabs (+ Create Homework | Homework List)
          Row(
            children: [
              Expanded(
                child: Container(
                  padding: EdgeInsets.symmetric(vertical: 10.h),
                  decoration: BoxDecoration(
                    gradient: const LinearGradient(
                      colors: [Color(0xFF1D4ED8), Color(0xFF0A4F9E)],
                    ),
                    borderRadius: BorderRadius.circular(30.r),
                    boxShadow: [
                      BoxShadow(
                        color: const Color(0xFF1D4ED8).withValues(alpha: 0.35),
                        blurRadius: 8,
                        offset: const Offset(0, 3),
                      ),
                    ],
                  ),
                  child: FittedBox(
                    fit: BoxFit.scaleDown,
                    child: Row(
                      mainAxisAlignment: MainAxisAlignment.center,
                      children: [
                        Container(
                          padding: EdgeInsets.all(2.w),
                          decoration: const BoxDecoration(
                            color: Colors.white,
                            shape: BoxShape.circle,
                          ),
                          child: Icon(Icons.add,
                              color: const Color(0xFF1D4ED8), size: 14.sp),
                        ),
                        SizedBox(width: 8.w),
                        Text(
                          'Create Homework',
                          style: GoogleFonts.inter(
                            fontSize: 13.5.sp,
                            fontWeight: FontWeight.w800,
                            color: Colors.white,
                          ),
                        ),
                      ],
                    ),
                  ),
                ),
              ),
              SizedBox(width: 12.w),
              Expanded(
                child: Material(
                  color: Colors.transparent,
                  child: InkWell(
                    onTap: () {
                      HapticFeedback.lightImpact();
                      setState(() => _activeTab = HomeworkTab.list);
                    },
                    borderRadius: BorderRadius.circular(30.r),
                    child: Container(
                      padding: EdgeInsets.symmetric(vertical: 10.h),
                      decoration: BoxDecoration(
                        color: Colors.white,
                        borderRadius: BorderRadius.circular(30.r),
                        border: Border.all(
                            color: const Color(0xFFCBD5E1), width: 1.2),
                        boxShadow: const [
                          BoxShadow(
                            color: Colors.black12,
                            blurRadius: 4,
                            offset: Offset(0, 2),
                          ),
                        ],
                      ),
                      child: FittedBox(
                        fit: BoxFit.scaleDown,
                        child: Row(
                          mainAxisAlignment: MainAxisAlignment.center,
                          children: [
                            Icon(Icons.description_outlined,
                                color: const Color(0xFF1D4ED8), size: 16.sp),
                            SizedBox(width: 6.w),
                            Text(
                              'Homework List',
                              style: GoogleFonts.inter(
                                fontSize: 13.5.sp,
                                fontWeight: FontWeight.w700,
                                color: const Color(0xFF1D4ED8),
                              ),
                            ),
                          ],
                        ),
                      ),
                    ),
                  ),
                ),
              ),
            ],
          ),

          SizedBox(height: 16.h),

          // Form Container Card
          Container(
            padding: EdgeInsets.all(18.w),
            decoration: BoxDecoration(
              color: Colors.white,
              borderRadius: BorderRadius.circular(24.r),
              border: Border.all(color: const Color(0xFFE2E8F0)),
              boxShadow: [
                BoxShadow(
                  color: const Color(0xFF0F172A).withValues(alpha: 0.05),
                  blurRadius: 16,
                  offset: const Offset(0, 4),
                ),
              ],
            ),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                // Form Header: Document Icon + "Create Homework"
                Row(
                  children: [
                    Container(
                      padding: EdgeInsets.all(6.w),
                      decoration: BoxDecoration(
                        color: const Color(0xFFDBEAFE),
                        borderRadius: BorderRadius.circular(8.r),
                      ),
                      child: Icon(Icons.note_add_rounded,
                          color: const Color(0xFF1D4ED8), size: 20.sp),
                    ),
                    SizedBox(width: 10.w),
                    Text(
                      'Create Homework',
                      style: GoogleFonts.inter(
                        fontSize: 16.sp,
                        fontWeight: FontWeight.w800,
                        color: const Color(0xFF0F172A),
                      ),
                    ),
                  ],
                ),

                SizedBox(height: 18.h),

                // Field 1: Select Class *
                _buildFieldLabel(label: 'Select Class', isRequired: true),
                SizedBox(height: 6.h),
                InkWell(
                  onTap: _showClassPicker,
                  borderRadius: BorderRadius.circular(12.r),
                  child: Container(
                    padding:
                        EdgeInsets.symmetric(horizontal: 14.w, vertical: 12.h),
                    decoration: BoxDecoration(
                      color: const Color(0xFFF8FAFC),
                      borderRadius: BorderRadius.circular(12.r),
                      border: Border.all(color: const Color(0xFFCBD5E1)),
                    ),
                    child: Row(
                      children: [
                        Icon(Icons.school_rounded,
                            color: const Color(0xFF64748B), size: 20.sp),
                        SizedBox(width: 10.w),
                        Expanded(
                          child: Text(
                            _selectedClass ?? 'Select Class',
                            style: GoogleFonts.inter(
                              fontSize: 14.sp,
                              fontWeight: FontWeight.w600,
                              color: _selectedClass != null
                                  ? const Color(0xFF0F172A)
                                  : const Color(0xFF94A3B8),
                            ),
                          ),
                        ),
                        Icon(Icons.keyboard_arrow_down_rounded,
                            color: const Color(0xFF64748B), size: 22.sp),
                      ],
                    ),
                  ),
                ),

                SizedBox(height: 14.h),

                // Field 2: Subject *
                _buildFieldLabel(label: 'Subject', isRequired: true),
                SizedBox(height: 6.h),
                InkWell(
                  onTap: _showSubjectPicker,
                  borderRadius: BorderRadius.circular(12.r),
                  child: Container(
                    padding:
                        EdgeInsets.symmetric(horizontal: 14.w, vertical: 12.h),
                    decoration: BoxDecoration(
                      color: const Color(0xFFF8FAFC),
                      borderRadius: BorderRadius.circular(12.r),
                      border: Border.all(color: const Color(0xFFCBD5E1)),
                    ),
                    child: Row(
                      children: [
                        Icon(Icons.menu_book_rounded,
                            color: const Color(0xFF64748B), size: 20.sp),
                        SizedBox(width: 10.w),
                        Expanded(
                          child: Text(
                            _selectedSubject ?? 'Select Subject',
                            style: GoogleFonts.inter(
                              fontSize: 14.sp,
                              fontWeight: FontWeight.w600,
                              color: _selectedSubject != null
                                  ? const Color(0xFF0F172A)
                                  : const Color(0xFF94A3B8),
                            ),
                          ),
                        ),
                        Icon(Icons.keyboard_arrow_down_rounded,
                            color: const Color(0xFF64748B), size: 22.sp),
                      ],
                    ),
                  ),
                ),

                SizedBox(height: 14.h),

                // Field 3: Homework Title *
                _buildFieldLabel(label: 'Homework Title', isRequired: true),
                SizedBox(height: 6.h),
                Container(
                  padding: EdgeInsets.symmetric(horizontal: 14.w),
                  decoration: BoxDecoration(
                    color: const Color(0xFFF8FAFC),
                    borderRadius: BorderRadius.circular(12.r),
                    border: Border.all(color: const Color(0xFFCBD5E1)),
                  ),
                  child: Row(
                    children: [
                      Icon(Icons.title_rounded,
                          color: const Color(0xFF64748B), size: 20.sp),
                      SizedBox(width: 10.w),
                      Expanded(
                        child: TextField(
                          controller: _titleController,
                          style: GoogleFonts.inter(
                            fontSize: 14.sp,
                            fontWeight: FontWeight.w600,
                            color: const Color(0xFF0F172A),
                          ),
                          decoration: InputDecoration(
                            border: InputBorder.none,
                            hintText: 'Enter homework title',
                            hintStyle: GoogleFonts.inter(
                              fontSize: 13.5.sp,
                              color: const Color(0xFF94A3B8),
                            ),
                          ),
                        ),
                      ),
                    ],
                  ),
                ),

                SizedBox(height: 14.h),

                // Field 4: Description
                _buildFieldLabel(label: 'Description', isRequired: false),
                SizedBox(height: 6.h),
                Container(
                  padding:
                      EdgeInsets.symmetric(horizontal: 14.w, vertical: 10.h),
                  decoration: BoxDecoration(
                    color: const Color(0xFFF8FAFC),
                    borderRadius: BorderRadius.circular(12.r),
                    border: Border.all(color: const Color(0xFFCBD5E1)),
                  ),
                  child: Row(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Padding(
                        padding: EdgeInsets.only(top: 2.h),
                        child: Icon(Icons.notes_rounded,
                            color: const Color(0xFF64748B), size: 20.sp),
                      ),
                      SizedBox(width: 10.w),
                      Expanded(
                        child: TextField(
                          controller: _descriptionController,
                          maxLines: 3,
                          style: GoogleFonts.inter(
                            fontSize: 13.5.sp,
                            color: const Color(0xFF0F172A),
                          ),
                          decoration: InputDecoration(
                            border: InputBorder.none,
                            isDense: true,
                            hintText: 'Enter homework details / instructions',
                            hintStyle: GoogleFonts.inter(
                              fontSize: 13.sp,
                              color: const Color(0xFF94A3B8),
                            ),
                          ),
                        ),
                      ),
                    ],
                  ),
                ),

                SizedBox(height: 14.h),

                // Field 5: Due Date *
                _buildFieldLabel(label: 'Due Date', isRequired: true),
                SizedBox(height: 6.h),
                InkWell(
                  onTap: _pickDueDate,
                  borderRadius: BorderRadius.circular(12.r),
                  child: Container(
                    padding:
                        EdgeInsets.symmetric(horizontal: 14.w, vertical: 12.h),
                    decoration: BoxDecoration(
                      color: const Color(0xFFF8FAFC),
                      borderRadius: BorderRadius.circular(12.r),
                      border: Border.all(color: const Color(0xFFCBD5E1)),
                    ),
                    child: Row(
                      children: [
                        Icon(Icons.calendar_month_rounded,
                            color: const Color(0xFF64748B), size: 20.sp),
                        SizedBox(width: 10.w),
                        Expanded(
                          child: Text(
                            DateFormat('MMM dd, yyyy').format(_dueDate),
                            style: GoogleFonts.inter(
                              fontSize: 14.sp,
                              fontWeight: FontWeight.w600,
                              color: const Color(0xFF0F172A),
                            ),
                          ),
                        ),
                        Icon(Icons.calendar_today_rounded,
                            color: const Color(0xFF64748B), size: 18.sp),
                      ],
                    ),
                  ),
                ),

                SizedBox(height: 16.h),

                // Field 6: Attachment (Optional)
                Row(
                  children: [
                    Icon(Icons.attach_file_rounded,
                        color: const Color(0xFF0F172A), size: 18.sp),
                    SizedBox(width: 6.w),
                    Text(
                      'Attachment (Optional)',
                      style: GoogleFonts.inter(
                        fontSize: 13.sp,
                        fontWeight: FontWeight.w700,
                        color: const Color(0xFF1E293B),
                      ),
                    ),
                  ],
                ),
                SizedBox(height: 8.h),
                Row(
                  children: [
                    // Upload PDF / DOC
                    Expanded(
                      child: _buildUploadOption(
                        icon: Icons.description_rounded,
                        iconColor: const Color(0xFFEF4444),
                        bgColor: const Color(0xFFFEE2E2),
                        label: 'Upload PDF / DOC',
                        onTap: () {
                          setState(() => _attachedFile = 'worksheet_oct.pdf');
                          ScaffoldMessenger.of(context).showSnackBar(
                            const SnackBar(
                              content: Text('Attached worksheet_oct.pdf'),
                              behavior: SnackBarBehavior.floating,
                            ),
                          );
                        },
                      ),
                    ),
                    SizedBox(width: 8.w),
                    // Upload Image
                    Expanded(
                      child: _buildUploadOption(
                        icon: Icons.image_rounded,
                        iconColor: const Color(0xFF8B5CF6),
                        bgColor: const Color(0xFFF3E8FF),
                        label: 'Upload Image',
                        onTap: () {
                          setState(() => _attachedFile = 'diagram_page.jpg');
                          ScaffoldMessenger.of(context).showSnackBar(
                            const SnackBar(
                              content: Text('Attached diagram_page.jpg'),
                              behavior: SnackBarBehavior.floating,
                            ),
                          );
                        },
                      ),
                    ),
                    SizedBox(width: 8.w),
                    // Take Photo
                    Expanded(
                      child: _buildUploadOption(
                        icon: Icons.camera_alt_rounded,
                        iconColor: const Color(0xFF10B981),
                        bgColor: const Color(0xFFDCFCE7),
                        label: 'Take Photo',
                        onTap: () {
                          setState(() => _attachedFile = 'captured_photo.jpg');
                          ScaffoldMessenger.of(context).showSnackBar(
                            const SnackBar(
                              content: Text('Photo captured and attached!'),
                              behavior: SnackBarBehavior.floating,
                            ),
                          );
                        },
                      ),
                    ),
                  ],
                ),

                if (_attachedFile != null) ...[
                  SizedBox(height: 8.h),
                  Container(
                    padding:
                        EdgeInsets.symmetric(horizontal: 10.w, vertical: 6.h),
                    decoration: BoxDecoration(
                      color: const Color(0xFFEFF6FF),
                      borderRadius: BorderRadius.circular(8.r),
                      border: Border.all(color: const Color(0xFFBFDBFE)),
                    ),
                    child: Row(
                      children: [
                        Icon(Icons.attachment_rounded,
                            color: const Color(0xFF1D4ED8), size: 16.sp),
                        SizedBox(width: 6.w),
                        Expanded(
                          child: Text(
                            _attachedFile!,
                            style: GoogleFonts.inter(
                              fontSize: 12.sp,
                              fontWeight: FontWeight.w600,
                              color: const Color(0xFF1D4ED8),
                            ),
                          ),
                        ),
                        GestureDetector(
                          onTap: () => setState(() => _attachedFile = null),
                          child: Icon(Icons.close_rounded,
                              color: const Color(0xFFDC2626), size: 16.sp),
                        ),
                      ],
                    ),
                  ),
                ],

                SizedBox(height: 8.h),
                Row(
                  children: [
                    Icon(Icons.info_outline_rounded,
                        color: const Color(0xFF3B82F6), size: 14.sp),
                    SizedBox(width: 6.w),
                    Expanded(
                      child: Text(
                        'Supported: PDF, DOC, Image (Max 25 MB)',
                        style: GoogleFonts.inter(
                          fontSize: 11.sp,
                          color: const Color(0xFF64748B),
                          fontWeight: FontWeight.w500,
                        ),
                      ),
                    ),
                  ],
                ),

                SizedBox(height: 16.h),

                // Notification & Custom Sound Controls
                Container(
                  padding: EdgeInsets.symmetric(horizontal: 12.w, vertical: 10.h),
                  decoration: BoxDecoration(
                    color: const Color(0xFFF0F9FF),
                    borderRadius: BorderRadius.circular(14.r),
                    border: Border.all(color: const Color(0xFFBAE6FD)),
                  ),
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Row(
                        children: [
                          Icon(
                            Icons.notifications_active_rounded,
                            color: const Color(0xFF0369A1),
                            size: 18.sp,
                          ),
                          SizedBox(width: 8.w),
                          Expanded(
                            child: Text(
                              'Send Notification on Assign',
                              style: GoogleFonts.inter(
                                fontSize: 13.sp,
                                fontWeight: FontWeight.w700,
                                color: const Color(0xFF0F172A),
                              ),
                            ),
                          ),
                          Switch.adaptive(
                            value: _notifyOnAssign,
                            activeTrackColor: const Color(0xFF1D4ED8),
                            onChanged: (val) => setState(() => _notifyOnAssign = val),
                          ),
                        ],
                      ),
                      if (_notifyOnAssign && widget.state != null) ...[
                        SizedBox(height: 6.h),
                        Row(
                          children: [
                            Icon(
                              Icons.music_note_rounded,
                              color: const Color(0xFF1D4ED8),
                              size: 16.sp,
                            ),
                            SizedBox(width: 6.w),
                            Expanded(
                              child: ListenableBuilder(
                                listenable: widget.state!,
                                builder: (_, _) => Text(
                                  'Alert Sound: ${widget.state!.soundSettings.displayLabel}',
                                  maxLines: 1,
                                  overflow: TextOverflow.ellipsis,
                                  style: GoogleFonts.inter(
                                    fontSize: 11.5.sp,
                                    fontWeight: FontWeight.w600,
                                    color: const Color(0xFF334155),
                                  ),
                                ),
                              ),
                            ),
                            TextButton(
                              onPressed: () => widget.state!.testNotificationSound(),
                              style: TextButton.styleFrom(
                                padding: EdgeInsets.symmetric(horizontal: 8.w, vertical: 2.h),
                                minimumSize: Size.zero,
                                tapTargetSize: MaterialTapTargetSize.shrinkWrap,
                              ),
                              child: Text('Test', style: GoogleFonts.inter(fontSize: 11.5.sp, fontWeight: FontWeight.w700)),
                            ),
                            TextButton(
                              onPressed: () => showNotificationSoundPickerSheet(
                                context,
                                widget.state!,
                                allowGlobalDefaultOption: true,
                              ),
                              style: TextButton.styleFrom(
                                padding: EdgeInsets.symmetric(horizontal: 8.w, vertical: 2.h),
                                minimumSize: Size.zero,
                                tapTargetSize: MaterialTapTargetSize.shrinkWrap,
                              ),
                              child: Text('Customize', style: GoogleFonts.inter(fontSize: 11.5.sp, fontWeight: FontWeight.w700)),
                            ),
                          ],
                        ),
                      ],
                    ],
                  ),
                ),

                SizedBox(height: 16.h),

                // Big Royal Blue Action Button: Assign Homework
                Container(
                  width: double.infinity,
                  decoration: BoxDecoration(
                    gradient: const LinearGradient(
                      colors: [Color(0xFF1D4ED8), Color(0xFF0B53A8)],
                    ),
                    borderRadius: BorderRadius.circular(16.r),
                    boxShadow: [
                      BoxShadow(
                        color: const Color(0xFF1D4ED8).withValues(alpha: 0.35),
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
                    onPressed: _assignHomework,
                    icon: Transform.rotate(
                      angle: -0.3,
                      child: Icon(Icons.send_rounded,
                          color: Colors.white, size: 18.sp),
                    ),
                    label: Text(
                      'Assign Homework',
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
    );
  }

  Widget _buildFieldLabel({required String label, required bool isRequired}) {
    return Row(
      children: [
        Text(
          label,
          style: GoogleFonts.inter(
            fontSize: 13.sp,
            fontWeight: FontWeight.w700,
            color: const Color(0xFF1E293B),
          ),
        ),
        if (isRequired) ...[
          SizedBox(width: 2.w),
          Text(
            '*',
            style: GoogleFonts.inter(
              fontSize: 14.sp,
              fontWeight: FontWeight.w900,
              color: const Color(0xFFEF4444),
            ),
          ),
        ],
      ],
    );
  }

  Widget _buildUploadOption({
    required IconData icon,
    required Color iconColor,
    required Color bgColor,
    required String label,
    required VoidCallback onTap,
  }) {
    return InkWell(
      onTap: onTap,
      borderRadius: BorderRadius.circular(12.r),
      child: Container(
        padding: EdgeInsets.symmetric(vertical: 10.h, horizontal: 4.w),
        decoration: BoxDecoration(
          color: Colors.white,
          borderRadius: BorderRadius.circular(12.r),
          border: Border.all(color: const Color(0xFFE2E8F0)),
        ),
        child: Column(
          children: [
            Container(
              padding: EdgeInsets.all(7.w),
              decoration: BoxDecoration(
                color: bgColor,
                borderRadius: BorderRadius.circular(8.r),
              ),
              child: Icon(icon, color: iconColor, size: 20.sp),
            ),
            SizedBox(height: 6.h),
            FittedBox(
              fit: BoxFit.scaleDown,
              child: Text(
                label,
                style: GoogleFonts.inter(
                  fontSize: 11.sp,
                  fontWeight: FontWeight.w700,
                  color: const Color(0xFF334155),
                ),
              ),
            ),
          ],
        ),
      ),
    );
  }

  // -------------------------------------------------------------
  // HOMEWORK LIST VIEW (Screen 1 Mockup)
  // -------------------------------------------------------------
  Widget _buildHomeworkListView() {
    final filtered = _filteredList;

    return Column(
      children: [
        // Search bar + Filter button row
        Padding(
          padding: EdgeInsets.fromLTRB(16.w, 14.h, 16.w, 8.h),
          child: Row(
            children: [
              Expanded(
                child: Container(
                  padding: EdgeInsets.symmetric(horizontal: 14.w),
                  decoration: BoxDecoration(
                    color: Colors.white,
                    borderRadius: BorderRadius.circular(14.r),
                    border: Border.all(color: const Color(0xFFE2E8F0)),
                    boxShadow: const [
                      BoxShadow(
                        color: Colors.black12,
                        blurRadius: 4,
                        offset: Offset(0, 1),
                      ),
                    ],
                  ),
                  child: Row(
                    children: [
                      Icon(Icons.search_rounded,
                          color: const Color(0xFF64748B), size: 20.sp),
                      SizedBox(width: 8.w),
                      Expanded(
                        child: TextField(
                          controller: _searchController,
                          onChanged: (val) => setState(() {}),
                          style: GoogleFonts.inter(
                            fontSize: 13.5.sp,
                            fontWeight: FontWeight.w500,
                            color: const Color(0xFF0F172A),
                          ),
                          decoration: InputDecoration(
                            border: InputBorder.none,
                            hintText: 'Search homework...',
                            hintStyle: GoogleFonts.inter(
                              fontSize: 13.sp,
                              color: const Color(0xFF94A3B8),
                            ),
                          ),
                        ),
                      ),
                      if (_searchController.text.isNotEmpty)
                        GestureDetector(
                          onTap: () {
                            _searchController.clear();
                            setState(() {});
                          },
                          child: Icon(Icons.close_rounded,
                              color: const Color(0xFF64748B), size: 18.sp),
                        ),
                    ],
                  ),
                ),
              ),
              SizedBox(width: 10.w),
              // Filter Action Button
              Container(
                decoration: BoxDecoration(
                  color: Colors.white,
                  borderRadius: BorderRadius.circular(14.r),
                  border: Border.all(
                      color: const Color(0xFF1D4ED8).withValues(alpha: 0.4),
                      width: 1.2),
                  boxShadow: const [
                    BoxShadow(
                      color: Colors.black12,
                      blurRadius: 4,
                      offset: Offset(0, 1),
                    ),
                  ],
                ),
                child: IconButton(
                  onPressed: () {
                    HapticFeedback.lightImpact();
                    _showSortFilterDialog();
                  },
                  icon: Icon(Icons.tune_rounded,
                      color: const Color(0xFF1D4ED8), size: 20.sp),
                ),
              ),
            ],
          ),
        ),

        // Filter status pill tabs row
        SingleChildScrollView(
          scrollDirection: Axis.horizontal,
          padding: EdgeInsets.symmetric(horizontal: 16.w, vertical: 6.h),
          child: Row(
            children: [
              _buildFilterPill(
                label: 'All ($_countAll)',
                category: 'All',
                icon: null,
              ),
              SizedBox(width: 8.w),
              _buildFilterPill(
                label: 'Completed ($_countCompleted)',
                category: 'Completed',
                icon: Icons.check_circle_rounded,
                iconColor: const Color(0xFF16A34A),
              ),
              SizedBox(width: 8.w),
              _buildFilterPill(
                label: 'Pending ($_countPending)',
                category: 'Pending',
                icon: Icons.schedule_rounded,
                iconColor: const Color(0xFFD97706),
              ),
              SizedBox(width: 8.w),
              _buildFilterPill(
                label: 'Overdue ($_countOverdue)',
                category: 'Overdue',
                icon: Icons.calendar_month_rounded,
                iconColor: const Color(0xFFDC2626),
              ),
            ],
          ),
        ),

        SizedBox(height: 6.h),

        // List of Homework Cards
        Expanded(
          child: filtered.isEmpty
              ? Center(
                  child: Column(
                    mainAxisSize: MainAxisSize.min,
                    children: [
                      Icon(Icons.inbox_rounded,
                          size: 48.sp, color: const Color(0xFF94A3B8)),
                      SizedBox(height: 8.h),
                      Text(
                        'No homework found',
                        style: GoogleFonts.inter(
                          fontSize: 15.sp,
                          fontWeight: FontWeight.w600,
                          color: const Color(0xFF64748B),
                        ),
                      ),
                    ],
                  ),
                )
              : ListView.separated(
                  padding: EdgeInsets.fromLTRB(16.w, 6.h, 16.w, 80.h),
                  itemCount: filtered.length,
                  separatorBuilder: (ctx, idx) => SizedBox(height: 10.h),
                  itemBuilder: (context, index) {
                    final item = filtered[index];
                    return _buildHomeworkCard(item);
                  },
                ),
        ),
      ],
    );
  }

  Widget _buildFilterPill({
    required String label,
    required String category,
    IconData? icon,
    Color? iconColor,
  }) {
    final bool isSelected = _selectedFilter == category;

    return GestureDetector(
      onTap: () {
        HapticFeedback.selectionClick();
        setState(() => _selectedFilter = category);
      },
      child: AnimatedContainer(
        duration: const Duration(milliseconds: 200),
        padding: EdgeInsets.symmetric(horizontal: 14.w, vertical: 8.h),
        decoration: BoxDecoration(
          color: isSelected ? const Color(0xFF1D4ED8) : Colors.white,
          borderRadius: BorderRadius.circular(20.r),
          border: Border.all(
            color: isSelected
                ? const Color(0xFF1D4ED8)
                : const Color(0xFFE2E8F0),
            width: 1.2,
          ),
          boxShadow: isSelected
              ? [
                  BoxShadow(
                    color: const Color(0xFF1D4ED8).withValues(alpha: 0.3),
                    blurRadius: 6,
                    offset: const Offset(0, 2),
                  ),
                ]
              : null,
        ),
        child: Row(
          mainAxisSize: MainAxisSize.min,
          children: [
            if (icon != null) ...[
              Icon(
                icon,
                size: 14.sp,
                color: isSelected ? Colors.white : iconColor,
              ),
              SizedBox(width: 5.w),
            ],
            Text(
              label,
              style: GoogleFonts.inter(
                fontSize: 12.sp,
                fontWeight: isSelected ? FontWeight.w800 : FontWeight.w600,
                color: isSelected ? Colors.white : const Color(0xFF334155),
              ),
            ),
          ],
        ),
      ),
    );
  }

  Widget _buildHomeworkCard(HomeworkItemData item) {
    return Container(
      padding: EdgeInsets.all(12.w),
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
        crossAxisAlignment: CrossAxisAlignment.center,
        children: [
          // Left: Rounded square container with pastel background & icon
          Container(
            width: 44.w,
            height: 44.w,
            decoration: BoxDecoration(
              color: item.iconBgColor,
              borderRadius: BorderRadius.circular(14.r),
            ),
            child: Icon(item.icon, color: item.iconColor, size: 22.sp),
          ),

          SizedBox(width: 12.w),

          // Center: Title, Class/Subject, Due Date
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(
                  item.title,
                  maxLines: 1,
                  overflow: TextOverflow.ellipsis,
                  style: GoogleFonts.inter(
                    fontSize: 14.5.sp,
                    fontWeight: FontWeight.w800,
                    color: const Color(0xFF0F172A),
                  ),
                ),
                SizedBox(height: 3.h),
                FittedBox(
                  fit: BoxFit.scaleDown,
                  alignment: Alignment.centerLeft,
                  child: Row(
                    children: [
                      Icon(Icons.school_rounded,
                          size: 13.sp, color: const Color(0xFF64748B)),
                      SizedBox(width: 4.w),
                      Text(
                        item.className,
                        style: GoogleFonts.inter(
                          fontSize: 11.5.sp,
                          fontWeight: FontWeight.w600,
                          color: const Color(0xFF475569),
                        ),
                      ),
                      SizedBox(width: 8.w),
                      Icon(Icons.menu_book_rounded,
                          size: 13.sp, color: const Color(0xFF64748B)),
                      SizedBox(width: 4.w),
                      Text(
                        item.subject,
                        style: GoogleFonts.inter(
                          fontSize: 11.5.sp,
                          fontWeight: FontWeight.w600,
                          color: const Color(0xFF475569),
                        ),
                      ),
                    ],
                  ),
                ),
                SizedBox(height: 3.h),
                FittedBox(
                  fit: BoxFit.scaleDown,
                  alignment: Alignment.centerLeft,
                  child: Row(
                    children: [
                      Icon(Icons.calendar_month_rounded,
                          size: 13.sp, color: const Color(0xFF94A3B8)),
                      SizedBox(width: 4.w),
                      Text(
                        item.dueDate,
                        style: GoogleFonts.inter(
                          fontSize: 11.sp,
                          fontWeight: FontWeight.w500,
                          color: const Color(0xFF64748B),
                        ),
                      ),
                    ],
                  ),
                ),
              ],
            ),
          ),

          SizedBox(width: 8.w),

          // Right: Status badge pill + More Options (3 vertical dots)
          Column(
            crossAxisAlignment: CrossAxisAlignment.end,
            children: [
              _buildStatusBadge(item.status),
              SizedBox(height: 4.h),
              GestureDetector(
                onTap: () => _showItemOptions(item),
                child: Padding(
                  padding: EdgeInsets.all(4.w),
                  child: Icon(
                    Icons.more_vert_rounded,
                    color: const Color(0xFF64748B),
                    size: 18.sp,
                  ),
                ),
              ),
            ],
          ),
        ],
      ),
    ).animate().fadeIn(duration: 200.ms);
  }

  Widget _buildStatusBadge(String status) {
    Color bg;
    Color fg;
    IconData icon;

    switch (status.toLowerCase()) {
      case 'completed':
        bg = const Color(0xFFDCFCE7);
        fg = const Color(0xFF16A34A);
        icon = Icons.check_circle_rounded;
        break;
      case 'pending':
        bg = const Color(0xFFFFEDD5);
        fg = const Color(0xFFEA580C);
        icon = Icons.schedule_rounded;
        break;
      case 'overdue':
        bg = const Color(0xFFFEE2E2);
        fg = const Color(0xFFDC2626);
        icon = Icons.calendar_month_rounded;
        break;
      default:
        bg = const Color(0xFFF1F5F9);
        fg = const Color(0xFF64748B);
        icon = Icons.info_outline_rounded;
    }

    return Container(
      padding: EdgeInsets.symmetric(horizontal: 8.w, vertical: 4.h),
      decoration: BoxDecoration(
        color: bg,
        borderRadius: BorderRadius.circular(12.r),
      ),
      child: Row(
        mainAxisSize: MainAxisSize.min,
        children: [
          Icon(icon, size: 12.sp, color: fg),
          SizedBox(width: 4.w),
          Text(
            status,
            style: GoogleFonts.inter(
              fontSize: 11.sp,
              fontWeight: FontWeight.w800,
              color: fg,
            ),
          ),
        ],
      ),
    );
  }

  void _showSortFilterDialog() {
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
                'Sort Homework',
                style: GoogleFonts.inter(
                  fontSize: 17.sp,
                  fontWeight: FontWeight.w800,
                  color: const Color(0xFF0F172A),
                ),
              ),
              SizedBox(height: 12.h),
              ListTile(
                title: const Text('Newest First'),
                leading: const Icon(Icons.arrow_downward_rounded),
                onTap: () {
                  setState(() {
                    _homeworkList.sort((a, b) => b.id.compareTo(a.id));
                  });
                  Navigator.pop(ctx);
                },
              ),
              ListTile(
                title: const Text('Due Date (Earliest First)'),
                leading: const Icon(Icons.event_rounded),
                onTap: () {
                  setState(() {
                    _homeworkList
                        .sort((a, b) => a.dueDateTime.compareTo(b.dueDateTime));
                  });
                  Navigator.pop(ctx);
                },
              ),
              ListTile(
                title: const Text('By Subject (A - Z)'),
                leading: const Icon(Icons.sort_by_alpha_rounded),
                onTap: () {
                  setState(() {
                    _homeworkList
                        .sort((a, b) => a.subject.compareTo(b.subject));
                  });
                  Navigator.pop(ctx);
                },
              ),
            ],
          ),
        ),
      ),
    );
  }
}
