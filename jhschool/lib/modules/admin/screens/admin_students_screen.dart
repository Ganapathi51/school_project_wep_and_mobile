import 'dart:convert';
import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:flutter_screenutil/flutter_screenutil.dart';
import 'package:google_fonts/google_fonts.dart';
import 'package:jhschool/data/mock_data.dart';
import 'package:jhschool/models/models.dart';
import 'package:jhschool/state/app_state.dart';
import 'package:jhschool/widgets/bouncy_touch_card.dart';
import 'package:jhschool/widgets/notification_sheet.dart';
import 'package:jhschool/widgets/student_details_popup.dart';

class AdminStudentsScreen extends StatefulWidget {
  final AppState state;

  const AdminStudentsScreen({super.key, required this.state});

  @override
  State<AdminStudentsScreen> createState() => _AdminStudentsScreenState();
}

class _AdminStudentsScreenState extends State<AdminStudentsScreen>
    with SingleTickerProviderStateMixin {
  late final AnimationController _animController;
  late final Animation<double> _bannerAnim;
  late final Animation<double> _searchAnim;
  late final Animation<double> _metricsAnim;
  late final Animation<double> _filterAnim;
  late final Animation<double> _listAnim;

  final TextEditingController _searchController = TextEditingController();
  late List<AdminStudentItem> _students;
  final Set<String> _selectedStudentIds = <String>{};
  AdminStudentItem? _selectedStudent;
  bool _isLoading = false;
  bool _bulkBusy = false;
  String? _loadError;
  String? _loadedBranchId;
  List<Map<String, dynamic>> _academicClasses = const [];
  List<Map<String, dynamic>> _academicSections = const [];
  List<Map<String, dynamic>> _branches = const [];

  String _activeTabFilter = 'All Students'; // 'All Students', 'Class Wise', 'Section Wise'
  String _selectedClassFilter = 'All';
  String _selectedSectionFilter = 'All';
  String _selectedStatusFilter = 'All'; // 'All', 'Active', 'Inactive', 'Deactivated'
  String _sortBy = 'newest'; // 'newest', 'name', 'admission'
  String _activeDetailTab = 'Profile'; // 'Profile', 'Academic', 'Attendance', 'Fees'

  @override
  void initState() {
    super.initState();
    _students = widget.state.hasApiSession ? <AdminStudentItem>[] : List.from(mockAdminStudentsList);
    widget.state.addListener(_onStateChange);
    if (widget.state.hasApiSession) {
      _loadStudents();
    }

    _animController = AnimationController(
      vsync: this,
      duration: const Duration(milliseconds: 400),
    );

    _bannerAnim = CurvedAnimation(
      parent: _animController,
      curve: const Interval(0.0, 0.45, curve: Curves.easeOutCubic),
    );
    _searchAnim = CurvedAnimation(
      parent: _animController,
      curve: const Interval(0.08, 0.55, curve: Curves.easeOutCubic),
    );
    _metricsAnim = CurvedAnimation(
      parent: _animController,
      curve: const Interval(0.16, 0.65, curve: Curves.easeOutCubic),
    );
    _filterAnim = CurvedAnimation(
      parent: _animController,
      curve: const Interval(0.24, 0.75, curve: Curves.easeOutCubic),
    );
    _listAnim = CurvedAnimation(
      parent: _animController,
      curve: const Interval(0.32, 1.0, curve: Curves.easeOutCubic),
    );

    _animController.forward();
  }

  @override
  void dispose() {
    widget.state.removeListener(_onStateChange);
    _animController.dispose();
    _searchController.dispose();
    super.dispose();
  }

  void _onStateChange() {
    if (!mounted) return;
    if (widget.state.hasApiSession &&
        _loadedBranchId != widget.state.activeBranchId &&
        !_isLoading) {
      _loadStudents();
    }
  }

  Future<void> _loadStudents() async {
    final branchId = widget.state.activeBranchId;
    setState(() {
      _isLoading = true;
      _loadError = null;
      _loadedBranchId = branchId;
    });
    try {
      final results = await Future.wait<dynamic>([
        widget.state.adminService.fetchStudents(branchId: branchId),
        widget.state.adminService
            .fetchStudentAcademicOptions(branchId: branchId)
            .catchError((_) => <String, dynamic>{}),
      ]);
      if (!mounted) return;
      final live = results[0] as List<AdminStudentItem>;
      final opts = results[1] as Map<String, dynamic>;
      final clsList = ((opts['classes'] as List?) ?? const [])
          .whereType<Map<String, dynamic>>()
          .toList();
      final secList = ((opts['sections'] as List?) ?? const [])
          .whereType<Map<String, dynamic>>()
          .toList();
      final brList = ((opts['branches'] as List?) ?? const [])
          .whereType<Map<String, dynamic>>()
          .toList();
      setState(() {
        _isLoading = false;
        _students = live;
        _academicClasses = clsList;
        _academicSections = secList;
        _branches = brList;
        _selectedStudentIds.removeWhere((id) => !live.any((s) => s.id == id));
      });
    } catch (e) {
      if (!mounted) return;
      setState(() {
        _isLoading = false;
        _loadError = e.toString().replaceFirst(RegExp(r'^ApiException\(\d+\):\s*'), '');
      });
    }
  }

  Widget _animatedEntrance({
    required Animation<double> animation,
    required Widget child,
    double slideDistance = 14.0,
  }) {
    return AnimatedBuilder(
      animation: animation,
      builder: (context, staticChild) {
        final progress = animation.value.clamp(0.0, 1.0);
        return Opacity(
          opacity: progress,
          child: Transform.translate(
            offset: Offset(0, slideDistance * (1.0 - progress)),
            child: staticChild,
          ),
        );
      },
      child: child,
    );
  }

  String get _defaultRealBranchId {
    final active = widget.state.activeBranchId;
    if (active.isNotEmpty && active != 'all') return active;
    if (_branches.isNotEmpty) {
      return (_branches.first['id'] ?? '1').toString();
    }
    return '1';
  }

  List<AdminStudentItem> get _filteredStudents {
    final filtered = _students.where((s) {
      final query = _searchController.text.trim().toLowerCase();
      final matchesQuery = query.isEmpty ||
          s.name.toLowerCase().contains(query) ||
          s.admissionNo.toLowerCase().contains(query) ||
          s.rollNo.toLowerCase().contains(query) ||
          s.parentName.toLowerCase().contains(query) ||
          s.phone.toLowerCase().contains(query) ||
          s.className.toLowerCase().contains(query);

      if (!matchesQuery) return false;

      if (_selectedClassFilter != 'All' &&
          s.className.toLowerCase() != _selectedClassFilter.toLowerCase()) {
        return false;
      }

      if (_selectedSectionFilter != 'All' &&
          s.section.toLowerCase() != _selectedSectionFilter.toLowerCase()) {
        return false;
      }

      if (_selectedStatusFilter != 'All' &&
          s.status.toLowerCase() != _selectedStatusFilter.toLowerCase()) {
        return false;
      }

      return true;
    }).toList();

    if (_sortBy == 'name') {
      filtered.sort((a, b) => a.name.toLowerCase().compareTo(b.name.toLowerCase()));
    } else if (_sortBy == 'admission') {
      filtered.sort((a, b) => a.admissionNo.toLowerCase().compareTo(b.admissionNo.toLowerCase()));
    }
    return filtered;
  }

  String _sanitizeMobile10Digits(String raw) {
    var digits = raw.replaceAll(RegExp(r'\D'), '');
    if (digits.length > 10 && digits.startsWith('91')) {
      digits = digits.substring(2);
    }
    if (digits.length > 10 && digits.startsWith('0')) {
      digits = digits.substring(1);
    }
    return digits.length > 10 ? digits.substring(0, 10) : digits;
  }

  void _showAddStudentModal({AdminStudentItem? editing}) {
    final isEdit = editing != null;
    final nameCtrl = TextEditingController(text: editing?.name ?? '');
    final admCtrl = TextEditingController(
      text: editing?.admissionNo ?? 'ADM-${DateTime.now().year}-${101 + _students.length}',
    );
    final rollCtrl = TextEditingController(
      text: (editing?.rollNo.isNotEmpty ?? false)
          ? editing!.rollNo
          : (editing?.admissionNo ?? '${101 + _students.length}'),
    );
    final classCtrl = TextEditingController(text: editing?.className ?? 'Class 6');
    final sectionCtrl = TextEditingController(text: editing?.section ?? 'A');
    final parentCtrl = TextEditingController(text: editing?.parentName ?? '');
    final phoneCtrl = TextEditingController(
      text: editing != null ? _sanitizeMobile10Digits(editing.phone) : '',
    );
    final emailCtrl = TextEditingController(text: editing?.email == '-' ? '' : (editing?.email ?? ''));
    final addressCtrl = TextEditingController(
      text: editing?.address == '-' ? '' : (editing?.address ?? 'Kulakkudi Campus Area'),
    );
    String selectedGender = (editing?.gender == 'Female') ? 'Female' : 'Male';
    String selectedStatus = editing?.status ?? 'Active';
    String selectedBranchId =
        (editing?.branchId.isNotEmpty ?? false) && editing!.branchId != 'all'
            ? editing.branchId
            : _defaultRealBranchId;

    String? selectedClassId = editing?.classId;
    String? selectedSectionId = editing?.sectionId;

    if (_academicClasses.isNotEmpty) {
      final branchClasses = _academicClasses
          .where((c) => (c['branchId'] ?? '').toString() == selectedBranchId)
          .toList();
      final matchedCls = branchClasses.cast<Map<String, dynamic>?>().firstWhere(
            (c) =>
                (selectedClassId != null && (c?['id'] ?? '').toString() == selectedClassId) ||
                (c?['name'] ?? '').toString().toLowerCase() ==
                    (editing?.className ?? '').toLowerCase(),
            orElse: () => branchClasses.isNotEmpty ? branchClasses.first : null,
          );
      if (matchedCls != null) {
        selectedClassId = (matchedCls['id'] ?? '').toString();
        classCtrl.text = (matchedCls['name'] ?? '').toString();
        final classSections = _academicSections
            .where(
              (s) =>
                  (s['branchId'] ?? '').toString() == selectedBranchId &&
                  (s['classId'] ?? '').toString() == selectedClassId,
            )
            .toList();
        final matchedSec = classSections.cast<Map<String, dynamic>?>().firstWhere(
              (s) =>
                  (selectedSectionId != null && (s?['id'] ?? '').toString() == selectedSectionId) ||
                  (s?['name'] ?? '').toString().toLowerCase() ==
                      (editing?.section ?? '').toLowerCase(),
              orElse: () => classSections.isNotEmpty ? classSections.first : null,
            );
        if (matchedSec != null) {
          selectedSectionId = (matchedSec['id'] ?? '').toString();
          sectionCtrl.text = (matchedSec['name'] ?? '').toString();
        }
      }
    }

    showModalBottomSheet(
      context: context,
      isScrollControlled: true,
      backgroundColor: Colors.transparent,
      builder: (ctx) {
        bool saving = false;
        return StatefulBuilder(
          builder: (context, setModalState) {
            final branchClasses = _academicClasses
                .where((c) => (c['branchId'] ?? '').toString() == selectedBranchId)
                .toList();
            final classSections = _academicSections
                .where(
                  (s) =>
                      (s['branchId'] ?? '').toString() == selectedBranchId &&
                      (selectedClassId == null ||
                          (s['classId'] ?? '').toString() == selectedClassId),
                )
                .toList();

            return Container(
              decoration: BoxDecoration(
                color: Colors.white,
                borderRadius: BorderRadius.vertical(top: Radius.circular(28.r)),
                boxShadow: [
                  BoxShadow(
                    color: Colors.black.withValues(alpha: 0.18),
                    blurRadius: 20,
                    offset: const Offset(0, -4),
                  ),
                ],
              ),
              padding: EdgeInsets.only(
                top: 18.h,
                left: 20.w,
                right: 20.w,
                bottom: MediaQuery.of(ctx).viewInsets.bottom + 24.h,
              ),
              child: SingleChildScrollView(
                child: Column(
                  mainAxisSize: MainAxisSize.min,
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Center(
                      child: Container(
                        width: 44.w,
                        height: 5.h,
                        decoration: BoxDecoration(
                          color: const Color(0xFFCBD5E1),
                          borderRadius: BorderRadius.circular(10.r),
                        ),
                      ),
                    ),
                    SizedBox(height: 16.h),
                    Row(
                      children: [
                        Container(
                          padding: EdgeInsets.all(8.w),
                          decoration: BoxDecoration(
                            color: const Color(0xFF0284C7).withValues(alpha: 0.12),
                            shape: BoxShape.circle,
                          ),
                          child: Icon(
                            isEdit ? Icons.edit_rounded : Icons.person_add_alt_1_rounded,
                            color: const Color(0xFF0284C7),
                            size: 22,
                          ),
                        ),
                        SizedBox(width: 10.w),
                        Expanded(
                          child: Column(
                            crossAxisAlignment: CrossAxisAlignment.start,
                            children: [
                              Text(
                                isEdit ? 'Edit Student Record' : 'Add New Student',
                                maxLines: 1,
                                overflow: TextOverflow.ellipsis,
                                style: GoogleFonts.inter(
                                  fontSize: 17.sp,
                                  fontWeight: FontWeight.w900,
                                  color: const Color(0xFF0F172A),
                                ),
                              ),
                              Text(
                                isEdit
                                    ? 'Update ${editing.name} (${editing.admissionNo})'
                                    : 'Create a new admission record for student',
                                maxLines: 2,
                                overflow: TextOverflow.ellipsis,
                                style: GoogleFonts.inter(
                                  fontSize: 11.5.sp,
                                  color: const Color(0xFF64748B),
                                ),
                              ),
                            ],
                          ),
                        ),
                      ],
                    ),
                    SizedBox(height: 16.h),

                    if (_branches.length > 1) ...[
                      Text(
                        'Campus / Branch',
                        style: GoogleFonts.inter(
                          fontSize: 12.sp,
                          fontWeight: FontWeight.w700,
                          color: const Color(0xFF334155),
                        ),
                      ),
                      SizedBox(height: 6.h),
                      Container(
                        padding: EdgeInsets.symmetric(horizontal: 12.w),
                        decoration: BoxDecoration(
                          color: const Color(0xFFF8FAFC),
                          borderRadius: BorderRadius.circular(14.r),
                          border: Border.all(color: const Color(0xFFE2E8F0)),
                        ),
                        child: DropdownButtonHideUnderline(
                          child: DropdownButton<String>(
                            value: _branches.any((b) => b['id'].toString() == selectedBranchId)
                                ? selectedBranchId
                                : null,
                            isExpanded: true,
                            items: _branches.map((b) {
                              return DropdownMenuItem(
                                value: b['id'].toString(),
                                child: Text('${b['name']} (${b['code']})'),
                              );
                            }).toList(),
                            onChanged: (val) {
                              if (val == null) return;
                              setModalState(() {
                                selectedBranchId = val;
                                selectedClassId = null;
                                selectedSectionId = null;
                              });
                            },
                          ),
                        ),
                      ),
                      SizedBox(height: 12.h),
                    ],

                    _modalTextField(
                      controller: nameCtrl,
                      label: 'Student Full Name *',
                      hint: 'e.g. Arshad Ali',
                      icon: Icons.person_outline_rounded,
                    ),
                    SizedBox(height: 12.h),

                    Row(
                      children: [
                        Expanded(
                          child: _modalTextField(
                            controller: admCtrl,
                            label: 'Admission No *',
                            hint: 'ADM001234',
                            icon: Icons.badge_outlined,
                          ),
                        ),
                        SizedBox(width: 10.w),
                        Expanded(
                          child: _modalTextField(
                            controller: rollCtrl,
                            label: 'Roll No',
                            hint: '101',
                            icon: Icons.numbers_rounded,
                          ),
                        ),
                      ],
                    ),
                    SizedBox(height: 12.h),

                    Row(
                      children: [
                        Expanded(
                          child: Column(
                            crossAxisAlignment: CrossAxisAlignment.start,
                            children: [
                              Text(
                                'Gender',
                                style: GoogleFonts.inter(
                                  fontSize: 12.sp,
                                  fontWeight: FontWeight.w700,
                                  color: const Color(0xFF334155),
                                ),
                              ),
                              SizedBox(height: 6.h),
                              Container(
                                padding: EdgeInsets.symmetric(horizontal: 10.w),
                                decoration: BoxDecoration(
                                  color: const Color(0xFFF8FAFC),
                                  borderRadius: BorderRadius.circular(14.r),
                                  border: Border.all(color: const Color(0xFFE2E8F0)),
                                ),
                                child: DropdownButtonHideUnderline(
                                  child: DropdownButton<String>(
                                    value: selectedGender,
                                    isExpanded: true,
                                    items: ['Male', 'Female'].map((g) {
                                      return DropdownMenuItem(value: g, child: Text(g));
                                    }).toList(),
                                    onChanged: (val) {
                                      if (val != null) setModalState(() => selectedGender = val);
                                    },
                                  ),
                                ),
                              ),
                            ],
                          ),
                        ),
                        SizedBox(width: 10.w),
                        Expanded(
                          child: Column(
                            crossAxisAlignment: CrossAxisAlignment.start,
                            children: [
                              Text(
                                'Status',
                                style: GoogleFonts.inter(
                                  fontSize: 12.sp,
                                  fontWeight: FontWeight.w700,
                                  color: const Color(0xFF334155),
                                ),
                              ),
                              SizedBox(height: 6.h),
                              Container(
                                padding: EdgeInsets.symmetric(horizontal: 10.w),
                                decoration: BoxDecoration(
                                  color: const Color(0xFFF8FAFC),
                                  borderRadius: BorderRadius.circular(14.r),
                                  border: Border.all(color: const Color(0xFFE2E8F0)),
                                ),
                                child: DropdownButtonHideUnderline(
                                  child: DropdownButton<String>(
                                    value: ['Active', 'Inactive', 'Deactivated'].contains(selectedStatus)
                                        ? selectedStatus
                                        : 'Active',
                                    isExpanded: true,
                                    items: ['Active', 'Inactive', 'Deactivated'].map((st) {
                                      return DropdownMenuItem(value: st, child: Text(st));
                                    }).toList(),
                                    onChanged: (val) {
                                      if (val != null) setModalState(() => selectedStatus = val);
                                    },
                                  ),
                                ),
                              ),
                            ],
                          ),
                        ),
                      ],
                    ),
                    SizedBox(height: 12.h),

                    if (branchClasses.isNotEmpty)
                      Row(
                        children: [
                          Expanded(
                            child: Column(
                              crossAxisAlignment: CrossAxisAlignment.start,
                              children: [
                                Text(
                                  'Class *',
                                  style: GoogleFonts.inter(
                                    fontSize: 12.sp,
                                    fontWeight: FontWeight.w700,
                                    color: const Color(0xFF334155),
                                  ),
                                ),
                                SizedBox(height: 6.h),
                                Container(
                                  padding: EdgeInsets.symmetric(horizontal: 10.w),
                                  decoration: BoxDecoration(
                                    color: const Color(0xFFF8FAFC),
                                    borderRadius: BorderRadius.circular(14.r),
                                    border: Border.all(color: const Color(0xFFE2E8F0)),
                                  ),
                                  child: DropdownButtonHideUnderline(
                                    child: DropdownButton<String>(
                                      value: branchClasses.any((c) => c['id'].toString() == selectedClassId)
                                          ? selectedClassId
                                          : null,
                                      hint: const Text('Select class'),
                                      isExpanded: true,
                                      items: branchClasses.map((c) {
                                        return DropdownMenuItem(
                                          value: c['id'].toString(),
                                          child: Text(c['name'].toString()),
                                        );
                                      }).toList(),
                                      onChanged: (val) {
                                        final chosen = branchClasses.firstWhere(
                                          (c) => c['id'].toString() == val,
                                          orElse: () => {},
                                        );
                                        setModalState(() {
                                          selectedClassId = val;
                                          classCtrl.text = (chosen['name'] ?? '').toString();
                                          selectedSectionId = null;
                                          sectionCtrl.text = '';
                                        });
                                      },
                                    ),
                                  ),
                                ),
                              ],
                            ),
                          ),
                          SizedBox(width: 10.w),
                          Expanded(
                            child: Column(
                              crossAxisAlignment: CrossAxisAlignment.start,
                              children: [
                                Text(
                                  'Section *',
                                  style: GoogleFonts.inter(
                                    fontSize: 12.sp,
                                    fontWeight: FontWeight.w700,
                                    color: const Color(0xFF334155),
                                  ),
                                ),
                                SizedBox(height: 6.h),
                                Container(
                                  padding: EdgeInsets.symmetric(horizontal: 10.w),
                                  decoration: BoxDecoration(
                                    color: const Color(0xFFF8FAFC),
                                    borderRadius: BorderRadius.circular(14.r),
                                    border: Border.all(color: const Color(0xFFE2E8F0)),
                                  ),
                                  child: DropdownButtonHideUnderline(
                                    child: DropdownButton<String>(
                                      value: classSections.any((s) => s['id'].toString() == selectedSectionId)
                                          ? selectedSectionId
                                          : null,
                                      hint: const Text('Select section'),
                                      isExpanded: true,
                                      items: classSections.map((s) {
                                        return DropdownMenuItem(
                                          value: s['id'].toString(),
                                          child: Text(
                                            '${s['name']} (${s['filled'] ?? 0}/${s['capacity'] ?? 0})',
                                            overflow: TextOverflow.ellipsis,
                                          ),
                                        );
                                      }).toList(),
                                      onChanged: (val) {
                                        final chosen = classSections.firstWhere(
                                          (s) => s['id'].toString() == val,
                                          orElse: () => {},
                                        );
                                        setModalState(() {
                                          selectedSectionId = val;
                                          sectionCtrl.text = (chosen['name'] ?? '').toString();
                                        });
                                      },
                                    ),
                                  ),
                                ),
                              ],
                            ),
                          ),
                        ],
                      )
                    else
                      Row(
                        children: [
                          Expanded(
                            child: _modalTextField(
                              controller: classCtrl,
                              label: 'Class',
                              hint: 'e.g. Class 6',
                              icon: Icons.school_outlined,
                            ),
                          ),
                          SizedBox(width: 12.w),
                          Expanded(
                            child: _modalTextField(
                              controller: sectionCtrl,
                              label: 'Section',
                              hint: 'e.g. A',
                              icon: Icons.meeting_room_outlined,
                            ),
                          ),
                        ],
                      ),
                    SizedBox(height: 12.h),

                    _modalTextField(
                      controller: parentCtrl,
                      label: 'Parent / Guardian Name',
                      hint: 'e.g. Mohamed Ali',
                      icon: Icons.family_restroom_outlined,
                    ),
                    SizedBox(height: 12.h),

                    _modalTextField(
                      controller: phoneCtrl,
                      label: 'Contact Phone * (10 digits)',
                      hint: '9876543210',
                      icon: Icons.phone_outlined,
                      keyboardType: TextInputType.phone,
                    ),
                    SizedBox(height: 12.h),

                    _modalTextField(
                      controller: emailCtrl,
                      label: 'Email (Optional)',
                      hint: 'student@example.com',
                      icon: Icons.email_outlined,
                      keyboardType: TextInputType.emailAddress,
                    ),
                    SizedBox(height: 12.h),

                    _modalTextField(
                      controller: addressCtrl,
                      label: 'Residential Address',
                      hint: 'No. 12, Main Street, Karur',
                      icon: Icons.location_on_outlined,
                    ),
                    SizedBox(height: 20.h),

                    Row(
                      children: [
                        Expanded(
                          child: OutlinedButton(
                            onPressed: saving ? null : () => Navigator.pop(ctx),
                            style: OutlinedButton.styleFrom(
                              padding: EdgeInsets.symmetric(vertical: 13.h),
                              shape: RoundedRectangleBorder(
                                borderRadius: BorderRadius.circular(14.r),
                              ),
                              side: const BorderSide(color: Color(0xFFCBD5E1)),
                            ),
                            child: Text(
                              'Cancel',
                              style: GoogleFonts.inter(
                                color: const Color(0xFF64748B),
                                fontWeight: FontWeight.w700,
                              ),
                            ),
                          ),
                        ),
                        SizedBox(width: 12.w),
                        Expanded(
                          flex: 2,
                          child: ElevatedButton(
                            onPressed: saving
                                ? null
                                : () async {
                                    final name = nameCtrl.text.trim();
                                    final admNo = admCtrl.text.trim();
                                    final cleanPhone = _sanitizeMobile10Digits(phoneCtrl.text);
                                    if (name.isEmpty || admNo.isEmpty) {
                                      ScaffoldMessenger.of(this.context).showSnackBar(
                                        const SnackBar(
                                          content: Text('Please enter student name and admission number'),
                                          backgroundColor: Colors.red,
                                        ),
                                      );
                                      return;
                                    }
                                    if (widget.state.hasApiSession &&
                                        cleanPhone.isNotEmpty &&
                                        !RegExp(r'^\d{10}$').hasMatch(cleanPhone)) {
                                      ScaffoldMessenger.of(this.context).showSnackBar(
                                        const SnackBar(
                                          content: Text('Contact Phone must be a valid 10-digit mobile number'),
                                          backgroundColor: Colors.red,
                                        ),
                                      );
                                      return;
                                    }

                                    setModalState(() => saving = true);
                                    final item = AdminStudentItem(
                                      id: isEdit ? editing.id : 'adm-${DateTime.now().millisecondsSinceEpoch}',
                                      name: name,
                                      admissionNo: admNo,
                                      rollNo: rollCtrl.text.trim().isNotEmpty ? rollCtrl.text.trim() : admNo,
                                      className: classCtrl.text.trim().isNotEmpty ? classCtrl.text.trim() : 'Class 6',
                                      section: sectionCtrl.text.trim().isNotEmpty ? sectionCtrl.text.trim() : 'A',
                                      classId: selectedClassId,
                                      sectionId: selectedSectionId,
                                      branchId: selectedBranchId,
                                      branchCode: editing?.branchCode ?? '',
                                      academicYear: editing?.academicYear ?? '2026-2027',
                                      gender: selectedGender,
                                      dob: editing?.dob ?? '10 Jan 2014',
                                      age: editing?.age ?? 12,
                                      parentName: parentCtrl.text.trim().isNotEmpty
                                          ? parentCtrl.text.trim()
                                          : 'Parent Guardian',
                                      phone: cleanPhone.isNotEmpty ? cleanPhone : '9876500000',
                                      email: emailCtrl.text.trim(),
                                      address: addressCtrl.text.trim(),
                                      status: selectedStatus,
                                      accountStatus: selectedStatus == 'Deactivated' ? 'Deactivated' : 'Active',
                                      avatar: editing?.avatar ?? '',
                                      rawPhoto: editing?.rawPhoto ?? '',
                                      attendanceRate: editing?.attendanceRate ?? 96.5,
                                      feesStatus: editing?.feesStatus ?? 'Paid',
                                    );

                                    AdminStudentItem saved = item;
                                    if (widget.state.hasApiSession) {
                                      try {
                                        saved = isEdit
                                            ? await widget.state.adminService.updateStudent(
                                                item,
                                                branchId: selectedBranchId,
                                              )
                                            : await widget.state.adminService.createStudent(
                                                item,
                                                branchId: selectedBranchId,
                                              );
                                      } catch (e) {
                                        setModalState(() => saving = false);
                                        if (!mounted) return;
                                        ScaffoldMessenger.of(this.context).showSnackBar(
                                          SnackBar(
                                            content: Text(
                                              e.toString().replaceFirst(RegExp(r'^ApiException\(\d+\):\s*'), ''),
                                            ),
                                            backgroundColor: Colors.red,
                                          ),
                                        );
                                        return;
                                      }
                                    }

                                    if (!mounted) return;
                                    setState(() {
                                      if (isEdit) {
                                        final idx = _students.indexWhere((s) => s.id == saved.id);
                                        if (idx >= 0) _students[idx] = saved;
                                        if (_selectedStudent?.id == saved.id) {
                                          _selectedStudent = saved;
                                        }
                                      } else {
                                        _students.insert(0, saved);
                                      }
                                    });

                                    if (ctx.mounted) Navigator.pop(ctx);
                                    if (widget.state.hasApiSession) {
                                      _loadStudents();
                                    }
                                    ScaffoldMessenger.of(this.context).showSnackBar(
                                      SnackBar(
                                        content: Text(
                                          isEdit
                                              ? 'Student $name updated successfully!'
                                              : 'Student $name added successfully!',
                                          style: GoogleFonts.inter(fontWeight: FontWeight.w700),
                                        ),
                                        backgroundColor: const Color(0xFF16A34A),
                                        behavior: SnackBarBehavior.floating,
                                      ),
                                    );
                                  },
                            style: ElevatedButton.styleFrom(
                              backgroundColor: const Color(0xFF1D4ED8),
                              padding: EdgeInsets.symmetric(vertical: 13.h),
                              shape: RoundedRectangleBorder(
                                borderRadius: BorderRadius.circular(14.r),
                              ),
                              elevation: 0,
                            ),
                            child: Row(
                              mainAxisAlignment: MainAxisAlignment.center,
                              children: [
                                Icon(
                                  isEdit ? Icons.save_rounded : Icons.add_circle_outline_rounded,
                                  color: Colors.white,
                                  size: 18,
                                ),
                                SizedBox(width: 6.w),
                                Text(
                                  saving ? 'Saving...' : (isEdit ? 'Update Student' : 'Save Student'),
                                  style: GoogleFonts.inter(
                                    color: Colors.white,
                                    fontWeight: FontWeight.w900,
                                  ),
                                ),
                              ],
                            ),
                          ),
                        ),
                      ],
                    ),
                  ],
                ),
              ),
            );
          },
        );
      },
    );
  }

  Widget _modalTextField({
    required TextEditingController controller,
    required String label,
    required String hint,
    required IconData icon,
    TextInputType keyboardType = TextInputType.text,
  }) {
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Text(
          label,
          style: GoogleFonts.inter(
            fontSize: 12.sp,
            fontWeight: FontWeight.w700,
            color: const Color(0xFF334155),
          ),
        ),
        SizedBox(height: 6.h),
        TextField(
          controller: controller,
          keyboardType: keyboardType,
          style: GoogleFonts.inter(
            fontSize: 13.5.sp,
            fontWeight: FontWeight.w600,
            color: const Color(0xFF0F172A),
          ),
          decoration: InputDecoration(
            hintText: hint,
            hintStyle: GoogleFonts.inter(
              fontSize: 13.sp,
              color: const Color(0xFF94A3B8),
            ),
            prefixIcon: Icon(icon, size: 18.sp, color: const Color(0xFF64748B)),
            filled: true,
            fillColor: const Color(0xFFF8FAFC),
            contentPadding: EdgeInsets.symmetric(horizontal: 14.w, vertical: 12.h),
            border: OutlineInputBorder(
              borderRadius: BorderRadius.circular(14.r),
              borderSide: const BorderSide(color: Color(0xFFE2E8F0)),
            ),
            enabledBorder: OutlineInputBorder(
              borderRadius: BorderRadius.circular(14.r),
              borderSide: const BorderSide(color: Color(0xFFE2E8F0)),
            ),
            focusedBorder: OutlineInputBorder(
              borderRadius: BorderRadius.circular(14.r),
              borderSide: const BorderSide(color: Color(0xFF1D4ED8), width: 1.5),
            ),
          ),
        ),
      ],
    );
  }

  @override
  Widget build(BuildContext context) {
    final inst = widget.state.selectedInstitution;
    final filtered = _filteredStudents;

    return AnimatedSwitcher(
      duration: const Duration(milliseconds: 300),
      switchInCurve: Curves.easeOutCubic,
      switchOutCurve: Curves.easeInCubic,
      transitionBuilder: (child, animation) {
        return FadeTransition(
          opacity: animation,
          child: SlideTransition(
            position: Tween<Offset>(
              begin: const Offset(0.04, 0),
              end: Offset.zero,
            ).animate(animation),
            child: child,
          ),
        );
      },
      child: _selectedStudent != null
          ? KeyedSubtree(
              key: ValueKey('detail_${_selectedStudent!.id}'),
              child: _buildStudentDetailScreen(_selectedStudent!),
            )
          : KeyedSubtree(
              key: const ValueKey('students_list'),
              child: _buildStudentsListScaffold(context, inst, filtered),
            ),
    );
  }

  Widget _buildStudentsListScaffold(
    BuildContext context,
    Institution inst,
    List<AdminStudentItem> filtered,
  ) {
    return Scaffold(
      backgroundColor: const Color(0xFFF4F7FD),
      body: Column(
        children: [
          // 1. Top Royal Navy App Bar matching Screen 5
          _animatedEntrance(
            animation: _bannerAnim,
            slideDistance: -10.0,
            child: _buildTopAppBar(context, inst),
          ),
          if (_isLoading)
            const LinearProgressIndicator(
              minHeight: 2.5,
              color: Color(0xFF1D4ED8),
              backgroundColor: Color(0xFFE2E8F0),
            ),
          if (_loadError != null)
            Container(
              width: double.infinity,
              color: const Color(0xFFFEF2F2),
              padding: EdgeInsets.symmetric(horizontal: 16.w, vertical: 6.h),
              child: Row(
                children: [
                  const Icon(Icons.cloud_off_rounded, color: Color(0xFFDC2626), size: 16),
                  SizedBox(width: 8.w),
                  Expanded(
                    child: Text(
                      _loadError!,
                      maxLines: 1,
                      overflow: TextOverflow.ellipsis,
                      style: GoogleFonts.inter(fontSize: 11.5.sp, color: const Color(0xFFB91C1C), fontWeight: FontWeight.w600),
                    ),
                  ),
                  TextButton(onPressed: _loadStudents, child: const Text('Retry')),
                ],
              ),
            ),

          // 2. Main Scrollable Content
          Expanded(
            child: RefreshIndicator(
              onRefresh: widget.state.hasApiSession ? _loadStudents : () async {},
              child: SingleChildScrollView(
                physics: const AlwaysScrollableScrollPhysics(parent: BouncingScrollPhysics()),
              padding: EdgeInsets.fromLTRB(16.w, 14.h, 16.w, 16.h),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  // Blue Students Hero Banner with 3D cartoon avatars
                  _animatedEntrance(
                    animation: _bannerAnim,
                    child: _buildStudentsHeroBanner(context),
                  ),

                  SizedBox(height: 14.h),

                  // Search Bar with Filter Icon
                  _animatedEntrance(
                    animation: _searchAnim,
                    child: _buildSearchBar(),
                  ),

                  SizedBox(height: 14.h),

                  // 4 Metric Counter Cards (Total, Male, Female, Active)
                  _animatedEntrance(
                    animation: _metricsAnim,
                    child: _buildMetricCounterCards(),
                  ),

                  SizedBox(height: 16.h),

                  // Filter Pills (All Students, Class Wise, Section Wise)
                  _animatedEntrance(
                    animation: _filterAnim,
                    child: _buildFilterPills(),
                  ),

                  if (_selectedStudentIds.isNotEmpty) ...[
                    SizedBox(height: 12.h),
                    _buildBulkSelectionBar(filtered),
                  ],

                  SizedBox(height: 14.h),

                  // Student Records List
                  _animatedEntrance(
                    animation: _listAnim,
                    child: filtered.isEmpty
                        ? Container(
                            padding: EdgeInsets.all(32.h),
                            width: double.infinity,
                            decoration: BoxDecoration(
                              color: Colors.white,
                              borderRadius: BorderRadius.circular(20.r),
                              border: Border.all(color: const Color(0xFFE2E8F0)),
                            ),
                            child: Column(
                              mainAxisAlignment: MainAxisAlignment.center,
                              children: [
                                Icon(
                                  Icons.person_search_rounded,
                                  size: 48.sp,
                                  color: const Color(0xFF94A3B8),
                                ),
                                SizedBox(height: 10.h),
                                Text(
                                  'No students found',
                                  style: GoogleFonts.inter(
                                    fontSize: 16.sp,
                                    fontWeight: FontWeight.w800,
                                    color: const Color(0xFF334155),
                                  ),
                                ),
                                SizedBox(height: 4.h),
                                Text(
                                  'Try adjusting your search query or filter',
                                  style: GoogleFonts.inter(
                                    fontSize: 12.sp,
                                    color: const Color(0xFF64748B),
                                  ),
                                ),
                              ],
                            ),
                          )
                        : ListView.separated(
                            shrinkWrap: true,
                            physics: const NeverScrollableScrollPhysics(),
                            itemCount: filtered.length,
                            separatorBuilder: (ctx, idx) => SizedBox(height: 10.h),
                            itemBuilder: (ctx, idx) {
                              final student = filtered[idx];
                              return _buildStudentCard(student);
                            },
                          ),
                  ),

                  SizedBox(height: 16.h),
                ],
              ),
            ),
            ),
          ),

          // 3. Bottom Action Footer Bar: "1,248 Students" + "+ Add Student"
          _buildBottomActionBar(filtered.length),
        ],
      ),
    );
  }

  /// Top App Bar matching Screen 5 with Hamburger Menu, JH SCHOOL Admin Panel, and Notification Bell
  Widget _buildTopAppBar(BuildContext context, Institution inst) {
    return Container(
      width: double.infinity,
      decoration: const BoxDecoration(
        gradient: LinearGradient(
          colors: [
            Color(0xFF0A4495),
            Color(0xFF0E5EBA),
            Color(0xFF1368CD),
            Color(0xFF1D4ED8),
          ],
          begin: Alignment.topLeft,
          end: Alignment.bottomRight,
        ),
        boxShadow: [
          BoxShadow(
            color: Color(0x330B53A8),
            blurRadius: 14,
            offset: Offset(0, 4),
          ),
        ],
      ),
      padding: EdgeInsets.only(
        top: MediaQuery.of(context).padding.top + 8.h,
        left: 14.w,
        right: 14.w,
        bottom: 12.h,
      ),
      child: Row(
        mainAxisAlignment: MainAxisAlignment.spaceBetween,
        children: [
          // Left: Hamburger Menu Icon
          Material(
            color: Colors.transparent,
            child: InkWell(
              onTap: () {
                HapticFeedback.lightImpact();
                Scaffold.of(context).openDrawer();
              },
              borderRadius: BorderRadius.circular(12.r),
              child: Padding(
                padding: EdgeInsets.all(6.w),
                child: Icon(
                  Icons.menu_rounded,
                  color: Colors.white,
                  size: 26.sp,
                ),
              ),
            ),
          ),

          // Center: School Crest + Name + Admin Panel
          Expanded(
            child: Row(
              mainAxisAlignment: MainAxisAlignment.center,
              children: [
                Icon(
                  Icons.account_balance_rounded,
                  color: Colors.white,
                  size: 20.sp,
                ),
                SizedBox(width: 8.w),
                Flexible(
                  child: Column(
                    mainAxisSize: MainAxisSize.min,
                    children: [
                      Text(
                        inst.name,
                        maxLines: 1,
                        overflow: TextOverflow.ellipsis,
                        style: GoogleFonts.inter(
                          color: Colors.white,
                          fontSize: 17.5.sp,
                          fontWeight: FontWeight.w900,
                          letterSpacing: 0.6,
                        ),
                      ),
                      Text(
                        'Admin Panel',
                        style: GoogleFonts.inter(
                          color: Colors.white.withValues(alpha: 0.88),
                          fontSize: 11.5.sp,
                          fontWeight: FontWeight.w500,
                        ),
                      ),
                    ],
                  ),
                ),
              ],
            ),
          ),

          // Right: Notification Bell with Red Badge
          Material(
            color: Colors.transparent,
            child: InkWell(
              onTap: () {
                HapticFeedback.lightImpact();
                showModalBottomSheet(
                  context: context,
                  isScrollControlled: true,
                  backgroundColor: Colors.transparent,
                  builder: (ctx) => NotificationSheet(state: widget.state),
                );
              },
              borderRadius: BorderRadius.circular(12.r),
              child: Padding(
                padding: EdgeInsets.all(6.w),
                child: Stack(
                  clipBehavior: Clip.none,
                  children: [
                    Icon(
                      Icons.notifications_rounded,
                      color: Colors.white,
                      size: 24.sp,
                    ),
                    Positioned(
                      top: 1,
                      right: 1,
                      child: Container(
                        width: 9.w,
                        height: 9.w,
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
            ),
          ),
        ],
      ),
    );
  }

  /// Blue Students Hero Banner with 3D Cartoon Characters
  Widget _buildStudentsHeroBanner(BuildContext context) {
    return Container(
      width: double.infinity,
      constraints: BoxConstraints(minHeight: 88.h),
      padding: EdgeInsets.fromLTRB(18.w, 14.h, 14.w, 14.h),
      decoration: BoxDecoration(
        gradient: const LinearGradient(
          colors: [
            Color(0xFF0C56B8),
            Color(0xFF1368CD),
            Color(0xFF1D4ED8),
          ],
          begin: Alignment.topLeft,
          end: Alignment.bottomRight,
        ),
        borderRadius: BorderRadius.circular(22.r),
        boxShadow: [
          BoxShadow(
            color: const Color(0xFF1D4ED8).withValues(alpha: 0.28),
            blurRadius: 14,
            offset: const Offset(0, 6),
          ),
        ],
      ),
      child: Row(
        children: [
          // Left Text Column
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              mainAxisSize: MainAxisSize.min,
              children: [
                Text(
                  'Students',
                  style: GoogleFonts.inter(
                    color: Colors.white,
                    fontSize: 22.sp,
                    fontWeight: FontWeight.w900,
                    letterSpacing: 0.3,
                  ),
                ),
                SizedBox(height: 3.h),
                Text(
                  'Manage all student records',
                  style: GoogleFonts.inter(
                    color: const Color(0xFFE0F2FE),
                    fontSize: 12.5.sp,
                    fontWeight: FontWeight.w500,
                  ),
                ),
              ],
            ),
          ),

          // Right: 3D Cute Student Avatars Group Graphic
          SizedBox(
            width: 82.w,
            height: 52.h,
            child: Stack(
              alignment: Alignment.centerRight,
              children: [
                // Girl Student Avatar Badge
                Positioned(
                  right: 0,
                  child: Container(
                    padding: EdgeInsets.all(2.w),
                    decoration: BoxDecoration(
                      shape: BoxShape.circle,
                      color: Colors.white,
                      border: Border.all(color: const Color(0xFF38BDF8), width: 1.5),
                    ),
                    child: CircleAvatar(
                      radius: 20.r,
                      backgroundImage: const NetworkImage(
                        'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=250&auto=format&fit=crop&q=80',
                      ),
                      onBackgroundImageError: (error, stackTrace) {},
                      child: const Icon(Icons.person, color: Colors.blue),
                    ),
                  ),
                ),

                // Boy Student Avatar Badge
                Positioned(
                  right: 28.w,
                  child: Container(
                    padding: EdgeInsets.all(2.w),
                    decoration: BoxDecoration(
                      shape: BoxShape.circle,
                      color: Colors.white,
                      border: Border.all(color: const Color(0xFFFDE047), width: 1.5),
                    ),
                    child: CircleAvatar(
                      radius: 22.r,
                      backgroundImage: const NetworkImage(
                        'https://images.unsplash.com/photo-1544717305-2782549b5136?w=250&auto=format&fit=crop&q=80',
                      ),
                      onBackgroundImageError: (error, stackTrace) {},
                      child: const Icon(Icons.person, color: Colors.blue),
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

  /// Search Bar with tune filter button
  Widget _buildSearchBar() {
    return Container(
      decoration: BoxDecoration(
        color: Colors.white,
        borderRadius: BorderRadius.circular(16.r),
        border: Border.all(color: const Color(0xFFE2E8F0), width: 1.2),
        boxShadow: [
          BoxShadow(
            color: const Color(0xFF0F172A).withValues(alpha: 0.04),
            blurRadius: 10,
            offset: const Offset(0, 3),
          ),
        ],
      ),
      padding: EdgeInsets.symmetric(horizontal: 14.w, vertical: 2.h),
      child: Row(
        children: [
          Icon(
            Icons.search_rounded,
            color: const Color(0xFF64748B),
            size: 22.sp,
          ),
          SizedBox(width: 10.w),
          Expanded(
            child: TextField(
              controller: _searchController,
              onChanged: (_) => setState(() {}),
              style: GoogleFonts.inter(
                fontSize: 13.5.sp,
                fontWeight: FontWeight.w600,
                color: const Color(0xFF0F172A),
              ),
              decoration: InputDecoration(
                hintText: 'Search student by name or ID...',
                hintStyle: GoogleFonts.inter(
                  fontSize: 13.sp,
                  color: const Color(0xFF94A3B8),
                  fontWeight: FontWeight.w500,
                ),
                border: InputBorder.none,
                isDense: true,
                contentPadding: EdgeInsets.symmetric(vertical: 11.h),
              ),
            ),
          ),
          if (_searchController.text.isNotEmpty)
            GestureDetector(
              onTap: () {
                _searchController.clear();
                setState(() {});
              },
              child: Padding(
                padding: EdgeInsets.only(right: 6.w),
                child: Icon(
                  Icons.cancel_rounded,
                  size: 18.sp,
                  color: const Color(0xFF94A3B8),
                ),
              ),
            ),
          GestureDetector(
            onTap: _showAdvancedFilterSheet,
            child: Container(
              padding: EdgeInsets.all(7.w),
              decoration: BoxDecoration(
                color: (_selectedStatusFilter != 'All' || _sortBy != 'newest')
                    ? const Color(0xFF1D4ED8)
                    : const Color(0xFF0284C7),
                borderRadius: BorderRadius.circular(10.r),
              ),
              child: Icon(
                Icons.tune_rounded,
                color: Colors.white,
                size: 16.sp,
              ),
            ),
          ),
        ],
      ),
    );
  }

  /// 4 Metric Counter Cards (Total, Male, Female, Active)
  Widget _buildMetricCounterCards() {
    final total = _students.length;
    final male = _students.where((s) => s.gender.toLowerCase() == 'male').length;
    final female = _students.where((s) => s.gender.toLowerCase() == 'female').length;
    final active = _students.where((s) => s.status.toLowerCase() == 'active').length;

    return Row(
      children: [
        _metricCard(
          icon: Icons.groups_rounded,
          iconColor: const Color(0xFF0284C7),
          bgColor: const Color(0xFFE0F2FE),
          label: 'Total',
          count: '$total',
        ),
        SizedBox(width: 8.w),
        _metricCard(
          icon: Icons.male_rounded,
          iconColor: const Color(0xFF0284C7),
          bgColor: const Color(0xFFE0F2FE),
          label: 'Male',
          count: '$male',
        ),
        SizedBox(width: 8.w),
        _metricCard(
          icon: Icons.female_rounded,
          iconColor: const Color(0xFFEC4899),
          bgColor: const Color(0xFFFCE7F3),
          label: 'Female',
          count: '$female',
        ),
        SizedBox(width: 8.w),
        _metricCard(
          icon: Icons.verified_user_rounded,
          iconColor: const Color(0xFF16A34A),
          bgColor: const Color(0xFFDCFCE7),
          label: 'Active',
          count: '$active',
        ),
      ],
    );
  }

  Widget _metricCard({
    required IconData icon,
    required Color iconColor,
    required Color bgColor,
    required String label,
    required String count,
  }) {
    return Expanded(
      child: Container(
        padding: EdgeInsets.symmetric(horizontal: 6.w, vertical: 8.h),
        decoration: BoxDecoration(
          color: Colors.white,
          borderRadius: BorderRadius.circular(16.r),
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
          children: [
            Container(
              padding: EdgeInsets.all(5.w),
              decoration: BoxDecoration(
                color: bgColor,
                shape: BoxShape.circle,
              ),
              child: Icon(icon, color: iconColor, size: 16.sp),
            ),
            SizedBox(height: 4.h),
            Text(
              label,
              style: GoogleFonts.inter(
                fontSize: 11.sp,
                color: const Color(0xFF64748B),
                fontWeight: FontWeight.w600,
              ),
            ),
            SizedBox(height: 1.h),
            Text(
              count,
              style: GoogleFonts.inter(
                fontSize: 14.sp,
                fontWeight: FontWeight.w900,
                color: const Color(0xFF0F172A),
              ),
            ),
          ],
        ),
      ),
    );
  }

  /// Filter Pills (All Students, Class Wise, Section Wise)
  Widget _buildFilterPills() {
    return SingleChildScrollView(
      scrollDirection: Axis.horizontal,
      physics: const BouncingScrollPhysics(),
      child: Row(
        children: [
          _filterPill('All Students'),
          SizedBox(width: 8.w),
          _filterPill('Class Wise'),
          SizedBox(width: 8.w),
          _filterPill('Section Wise'),
        ],
      ),
    );
  }

  Widget _filterPill(String title) {
    final isSelected = _activeTabFilter == title;
    final displayText = title == 'Class Wise' && _selectedClassFilter != 'All'
        ? 'Class: $_selectedClassFilter'
        : (title == 'Section Wise' && _selectedSectionFilter != 'All'
            ? 'Section: $_selectedSectionFilter'
            : title);

    return BouncyTouchCard(
      onTap: () {
        HapticFeedback.lightImpact();
        if (title == 'Class Wise') {
          _showClassFilterPicker();
        } else if (title == 'Section Wise') {
          _showSectionFilterPicker();
        } else {
          setState(() {
            _activeTabFilter = title;
            _selectedClassFilter = 'All';
            _selectedSectionFilter = 'All';
            _selectedStatusFilter = 'All';
          });
        }
      },
      child: AnimatedContainer(
        duration: const Duration(milliseconds: 200),
        padding: EdgeInsets.symmetric(horizontal: 16.w, vertical: 8.h),
        decoration: BoxDecoration(
          gradient: isSelected
              ? const LinearGradient(
                  colors: [Color(0xFF0C56B8), Color(0xFF1D4ED8)],
                  begin: Alignment.centerLeft,
                  end: Alignment.centerRight,
                )
              : null,
          color: isSelected ? null : Colors.white,
          borderRadius: BorderRadius.circular(20.r),
          border: Border.all(
            color: isSelected ? Colors.transparent : const Color(0xFFCBD5E1),
            width: 1.2,
          ),
          boxShadow: isSelected
              ? [
                  BoxShadow(
                    color: const Color(0xFF1D4ED8).withValues(alpha: 0.28),
                    blurRadius: 8,
                    offset: const Offset(0, 3),
                  ),
                ]
              : null,
        ),
        child: Text(
          displayText,
          style: GoogleFonts.inter(
            fontSize: 12.sp,
            fontWeight: isSelected ? FontWeight.w800 : FontWeight.w600,
            color: isSelected ? Colors.white : const Color(0xFF334155),
          ),
        ),
      ),
    );
  }

  void _showClassFilterPicker() {
    showModalBottomSheet(
      context: context,
      backgroundColor: Colors.transparent,
      builder: (ctx) {
        final dynamicClasses = <String>{
          ..._academicClasses.map((c) => (c['name'] ?? '').toString().trim()).where((e) => e.isNotEmpty),
          ..._students.map((s) => s.className.trim()).where((e) => e.isNotEmpty && e != 'Class'),
        }.toList()
          ..sort();
        final classes = ['All', ...dynamicClasses];
        return Container(
          decoration: BoxDecoration(
            color: Colors.white,
            borderRadius: BorderRadius.vertical(top: Radius.circular(24.r)),
          ),
          padding: EdgeInsets.fromLTRB(20.w, 16.h, 20.w, 24.h),
          child: Column(
            mainAxisSize: MainAxisSize.min,
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Text(
                'Filter by Class',
                style: GoogleFonts.inter(
                  fontSize: 16.sp,
                  fontWeight: FontWeight.w900,
                  color: const Color(0xFF0F172A),
                ),
              ),
              SizedBox(height: 12.h),
              Wrap(
                spacing: 10.w,
                runSpacing: 10.h,
                children: classes.map((c) {
                  final isC = _selectedClassFilter == c;
                  return ChoiceChip(
                    label: Text(c),
                    selected: isC,
                    onSelected: (val) {
                      setState(() {
                        _selectedClassFilter = c;
                        _activeTabFilter = 'Class Wise';
                      });
                      Navigator.pop(ctx);
                    },
                    selectedColor: const Color(0xFF1D4ED8),
                    labelStyle: GoogleFonts.inter(
                      color: isC ? Colors.white : const Color(0xFF334155),
                      fontWeight: FontWeight.w700,
                    ),
                  );
                }).toList(),
              ),
            ],
          ),
        );
      },
    );
  }

  void _showSectionFilterPicker() {
    showModalBottomSheet(
      context: context,
      backgroundColor: Colors.transparent,
      builder: (ctx) {
        final dynamicSections = <String>{
          ..._academicSections.map((s) => (s['name'] ?? '').toString().trim()).where((e) => e.isNotEmpty),
          ..._students.map((s) => s.section.trim()).where((e) => e.isNotEmpty),
        }.toList()
          ..sort();
        final sections = ['All', ...dynamicSections];
        return Container(
          decoration: BoxDecoration(
            color: Colors.white,
            borderRadius: BorderRadius.vertical(top: Radius.circular(24.r)),
          ),
          padding: EdgeInsets.fromLTRB(20.w, 16.h, 20.w, 24.h),
          child: Column(
            mainAxisSize: MainAxisSize.min,
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Text(
                'Filter by Section',
                style: GoogleFonts.inter(
                  fontSize: 16.sp,
                  fontWeight: FontWeight.w900,
                  color: const Color(0xFF0F172A),
                ),
              ),
              SizedBox(height: 12.h),
              Wrap(
                spacing: 10.w,
                runSpacing: 10.h,
                children: sections.map((sec) {
                  final isSec = _selectedSectionFilter == sec;
                  return ChoiceChip(
                    label: Text(sec == 'All' ? 'All Sections' : 'Section $sec'),
                    selected: isSec,
                    onSelected: (_) {
                      setState(() {
                        _selectedSectionFilter = sec;
                        _activeTabFilter = 'Section Wise';
                      });
                      Navigator.pop(ctx);
                    },
                    selectedColor: const Color(0xFF1D4ED8),
                    labelStyle: GoogleFonts.inter(
                      color: isSec ? Colors.white : const Color(0xFF334155),
                      fontWeight: FontWeight.w700,
                    ),
                  );
                }).toList(),
              ),
            ],
          ),
        );
      },
    );
  }

  void _showAdvancedFilterSheet() {
    showModalBottomSheet(
      context: context,
      backgroundColor: Colors.transparent,
      builder: (ctx) {
        return Container(
          decoration: BoxDecoration(
            color: Colors.white,
            borderRadius: BorderRadius.vertical(top: Radius.circular(24.r)),
          ),
          padding: EdgeInsets.fromLTRB(20.w, 16.h, 20.w, 24.h),
          child: Column(
            mainAxisSize: MainAxisSize.min,
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Text(
                'Filter & Sort Students',
                style: GoogleFonts.inter(
                  fontSize: 16.sp,
                  fontWeight: FontWeight.w900,
                  color: const Color(0xFF0F172A),
                ),
              ),
              SizedBox(height: 12.h),
              Text(
                'Account Status',
                style: GoogleFonts.inter(fontSize: 12.sp, fontWeight: FontWeight.w700, color: const Color(0xFF475569)),
              ),
              SizedBox(height: 8.h),
              Wrap(
                spacing: 8.w,
                children: ['All', 'Active', 'Inactive', 'Deactivated'].map((st) {
                  final sel = _selectedStatusFilter == st;
                  return ChoiceChip(
                    label: Text(st),
                    selected: sel,
                    selectedColor: const Color(0xFF1D4ED8),
                    labelStyle: GoogleFonts.inter(
                      color: sel ? Colors.white : const Color(0xFF334155),
                      fontWeight: FontWeight.w700,
                    ),
                    onSelected: (_) {
                      setState(() => _selectedStatusFilter = st);
                      Navigator.pop(ctx);
                    },
                  );
                }).toList(),
              ),
              SizedBox(height: 14.h),
              Text(
                'Sort Order',
                style: GoogleFonts.inter(fontSize: 12.sp, fontWeight: FontWeight.w700, color: const Color(0xFF475569)),
              ),
              SizedBox(height: 8.h),
              Wrap(
                spacing: 8.w,
                children: const [
                  MapEntry('newest', 'Newest'),
                  MapEntry('name', 'Name A–Z'),
                  MapEntry('admission', 'Admission No'),
                ].map((entry) {
                  final sel = _sortBy == entry.key;
                  return ChoiceChip(
                    label: Text(entry.value),
                    selected: sel,
                    selectedColor: const Color(0xFF0F172A),
                    labelStyle: GoogleFonts.inter(
                      color: sel ? Colors.white : const Color(0xFF334155),
                      fontWeight: FontWeight.w700,
                    ),
                    onSelected: (_) {
                      setState(() => _sortBy = entry.key);
                      Navigator.pop(ctx);
                    },
                  );
                }).toList(),
              ),
            ],
          ),
        );
      },
    );
  }

  Widget _buildBulkSelectionBar(List<AdminStudentItem> filtered) {
    final allSelected = filtered.isNotEmpty && filtered.every((s) => _selectedStudentIds.contains(s.id));
    return Container(
      padding: EdgeInsets.symmetric(horizontal: 12.w, vertical: 10.h),
      decoration: BoxDecoration(
        color: const Color(0xFFEFF6FF),
        borderRadius: BorderRadius.circular(16.r),
        border: Border.all(color: const Color(0xFF93C5FD)),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Row(
            mainAxisAlignment: MainAxisAlignment.spaceBetween,
            children: [
              Text(
                '${_selectedStudentIds.length} student(s) selected',
                style: GoogleFonts.inter(
                  fontSize: 12.5.sp,
                  fontWeight: FontWeight.w800,
                  color: const Color(0xFF1E3A8A),
                ),
              ),
              Row(
                children: [
                  TextButton(
                    onPressed: () {
                      setState(() {
                        if (allSelected) {
                          _selectedStudentIds.clear();
                        } else {
                          _selectedStudentIds.addAll(filtered.map((s) => s.id));
                        }
                      });
                    },
                    child: Text(allSelected ? 'Deselect All' : 'Select All'),
                  ),
                  TextButton(
                    onPressed: () => setState(() => _selectedStudentIds.clear()),
                    child: const Text('Clear'),
                  ),
                ],
              ),
            ],
          ),
          Wrap(
            spacing: 8.w,
            runSpacing: 6.h,
            children: [
              ElevatedButton.icon(
                onPressed: _bulkBusy ? null : _showBulkPromoteSheet,
                icon: const Icon(Icons.swap_horiz_rounded, size: 16),
                label: const Text('Promote / Transfer'),
                style: ElevatedButton.styleFrom(
                  backgroundColor: const Color(0xFF1D4ED8),
                  foregroundColor: Colors.white,
                  textStyle: GoogleFonts.inter(fontSize: 11.5.sp, fontWeight: FontWeight.w700),
                ),
              ),
              OutlinedButton.icon(
                onPressed: _bulkBusy ? null : () => _applyBulkStatus('Active'),
                icon: const Icon(Icons.check_circle_outline_rounded, size: 16, color: Color(0xFF15803D)),
                label: const Text('Activate'),
              ),
              OutlinedButton.icon(
                onPressed: _bulkBusy ? null : () => _applyBulkStatus('Deactivated'),
                icon: const Icon(Icons.power_settings_new_rounded, size: 16, color: Color(0xFFB45309)),
                label: const Text('Deactivate'),
              ),
            ],
          ),
        ],
      ),
    );
  }

  Future<void> _applyBulkStatus(String status) async {
    if (_selectedStudentIds.isEmpty) return;
    setState(() => _bulkBusy = true);
    try {
      if (widget.state.hasApiSession) {
        final updated = await widget.state.adminService.bulkUpdateStudentStatus(
          _selectedStudentIds.toList(),
          status: status,
        );
        if (!mounted) return;
        final map = {for (final s in updated) s.id: s};
        setState(() {
          _students = _students.map((s) => map[s.id] ?? s).toList();
          _selectedStudentIds.clear();
          _bulkBusy = false;
        });
      } else {
        setState(() {
          _students = _students.map((s) {
            if (!_selectedStudentIds.contains(s.id)) return s;
            return AdminStudentItem(
              id: s.id,
              name: s.name,
              admissionNo: s.admissionNo,
              rollNo: s.rollNo,
              className: s.className,
              section: s.section,
              classId: s.classId,
              sectionId: s.sectionId,
              branchId: s.branchId,
              branchCode: s.branchCode,
              academicYear: s.academicYear,
              gender: s.gender,
              dob: s.dob,
              age: s.age,
              parentName: s.parentName,
              phone: s.phone,
              email: s.email,
              address: s.address,
              status: status,
              accountStatus: status == 'Deactivated' ? 'Deactivated' : 'Active',
              avatar: s.avatar,
              rawPhoto: s.rawPhoto,
              attendanceRate: s.attendanceRate,
              feesStatus: s.feesStatus,
            );
          }).toList();
          _selectedStudentIds.clear();
          _bulkBusy = false;
        });
      }
      if (!mounted) return;
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(
          content: Text('Updated students to $status'),
          backgroundColor: const Color(0xFF16A34A),
        ),
      );
    } catch (e) {
      if (!mounted) return;
      setState(() => _bulkBusy = false);
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(
          content: Text(e.toString().replaceFirst(RegExp(r'^ApiException\(\d+\):\s*'), '')),
          backgroundColor: Colors.red,
        ),
      );
    }
  }

  void _showBulkPromoteSheet() {
    String targetBranchId = _defaultRealBranchId;
    String? targetClassId;
    String? targetSectionId;
    final yearCtrl = TextEditingController(text: '2026-2027');

    showModalBottomSheet(
      context: context,
      isScrollControlled: true,
      backgroundColor: Colors.transparent,
      builder: (ctx) {
        bool submitting = false;
        return StatefulBuilder(
          builder: (context, setModalState) {
            final branchClasses = _academicClasses
                .where((c) => (c['branchId'] ?? '').toString() == targetBranchId)
                .toList();
            final classSections = _academicSections
                .where(
                  (s) =>
                      (s['branchId'] ?? '').toString() == targetBranchId &&
                      (targetClassId == null || (s['classId'] ?? '').toString() == targetClassId),
                )
                .toList();

            return Container(
              decoration: BoxDecoration(
                color: Colors.white,
                borderRadius: BorderRadius.vertical(top: Radius.circular(24.r)),
              ),
              padding: EdgeInsets.only(
                top: 18.h,
                left: 20.w,
                right: 20.w,
                bottom: MediaQuery.of(ctx).viewInsets.bottom + 24.h,
              ),
              child: Column(
                mainAxisSize: MainAxisSize.min,
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text(
                    'Promote / Transfer (${_selectedStudentIds.length} students)',
                    style: GoogleFonts.inter(fontSize: 16.sp, fontWeight: FontWeight.w900),
                  ),
                  SizedBox(height: 12.h),
                  if (_branches.length > 1) ...[
                    DropdownButtonFormField<String>(
                      initialValue: _branches.any((b) => b['id'].toString() == targetBranchId) ? targetBranchId : null,
                      decoration: const InputDecoration(labelText: 'Target Campus', border: OutlineInputBorder()),
                      items: _branches
                          .map((b) => DropdownMenuItem(value: b['id'].toString(), child: Text('${b['name']} (${b['code']})')))
                          .toList(),
                      onChanged: (val) {
                        if (val == null) return;
                        setModalState(() {
                          targetBranchId = val;
                          targetClassId = null;
                          targetSectionId = null;
                        });
                      },
                    ),
                    SizedBox(height: 10.h),
                  ],
                  DropdownButtonFormField<String>(
                    initialValue: branchClasses.any((c) => c['id'].toString() == targetClassId) ? targetClassId : null,
                    decoration: const InputDecoration(labelText: 'Target Class', border: OutlineInputBorder()),
                    items: branchClasses
                        .map((c) => DropdownMenuItem(value: c['id'].toString(), child: Text(c['name'].toString())))
                        .toList(),
                    onChanged: (val) => setModalState(() {
                      targetClassId = val;
                      targetSectionId = null;
                    }),
                  ),
                  SizedBox(height: 10.h),
                  DropdownButtonFormField<String>(
                    initialValue: classSections.any((s) => s['id'].toString() == targetSectionId) ? targetSectionId : null,
                    decoration: const InputDecoration(labelText: 'Target Section', border: OutlineInputBorder()),
                    items: classSections
                        .map((s) => DropdownMenuItem(
                              value: s['id'].toString(),
                              child: Text('${s['name']} (${s['available'] ?? 0} seats left)'),
                            ))
                        .toList(),
                    onChanged: (val) => setModalState(() => targetSectionId = val),
                  ),
                  SizedBox(height: 10.h),
                  TextField(
                    controller: yearCtrl,
                    decoration: const InputDecoration(labelText: 'Academic Year', border: OutlineInputBorder()),
                  ),
                  SizedBox(height: 16.h),
                  SizedBox(
                    width: double.infinity,
                    child: ElevatedButton(
                      onPressed: submitting || targetClassId == null || targetSectionId == null
                          ? null
                          : () async {
                              setModalState(() => submitting = true);
                              try {
                                final updated = await widget.state.adminService.bulkPromoteStudents(
                                  studentIds: _selectedStudentIds.toList(),
                                  targetBranchId: targetBranchId,
                                  targetClassId: targetClassId,
                                  targetSectionId: targetSectionId,
                                  academicYear: yearCtrl.text.trim(),
                                );
                                if (!mounted) return;
                                final map = {for (final s in updated) s.id: s};
                                setState(() {
                                  _students = _students.map((s) => map[s.id] ?? s).toList();
                                  _selectedStudentIds.clear();
                                });
                                if (ctx.mounted) Navigator.pop(ctx);
                                _loadStudents();
                                ScaffoldMessenger.of(this.context).showSnackBar(
                                  SnackBar(
                                    content: Text('${updated.length} student(s) promoted/transferred!'),
                                    backgroundColor: const Color(0xFF16A34A),
                                  ),
                                );
                              } catch (e) {
                                setModalState(() => submitting = false);
                                if (!mounted) return;
                                ScaffoldMessenger.of(this.context).showSnackBar(
                                  SnackBar(
                                    content: Text(e.toString().replaceFirst(RegExp(r'^ApiException\(\d+\):\s*'), '')),
                                    backgroundColor: Colors.red,
                                  ),
                                );
                              }
                            },
                      style: ElevatedButton.styleFrom(
                        backgroundColor: const Color(0xFF1D4ED8),
                        foregroundColor: Colors.white,
                        padding: EdgeInsets.symmetric(vertical: 13.h),
                      ),
                      child: Text(submitting ? 'Applying...' : 'Apply Promotion'),
                    ),
                  ),
                ],
              ),
            );
          },
        );
      },
    );
  }

  Future<void> _confirmDeleteStudent(AdminStudentItem student) async {
    final confirmed = await showDialog<bool>(
      context: context,
      builder: (ctx) => AlertDialog(
        title: const Text('Delete Student?'),
        content: Text('Are you sure you want to remove ${student.name} (${student.admissionNo})? This cannot be undone.'),
        actions: [
          TextButton(onPressed: () => Navigator.pop(ctx, false), child: const Text('Cancel')),
          ElevatedButton(
            onPressed: () => Navigator.pop(ctx, true),
            style: ElevatedButton.styleFrom(backgroundColor: Colors.red, foregroundColor: Colors.white),
            child: const Text('Delete'),
          ),
        ],
      ),
    );
    if (confirmed != true) return;
    try {
      if (widget.state.hasApiSession) {
        await widget.state.adminService.deleteStudent(student.id);
      }
      if (!mounted) return;
      setState(() {
        _students.removeWhere((s) => s.id == student.id);
        _selectedStudentIds.remove(student.id);
        if (_selectedStudent?.id == student.id) _selectedStudent = null;
      });
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(content: Text('${student.name} removed.'), backgroundColor: const Color(0xFF16A34A)),
      );
    } catch (e) {
      if (!mounted) return;
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(
          content: Text(e.toString().replaceFirst(RegExp(r'^ApiException\(\d+\):\s*'), '')),
          backgroundColor: Colors.red,
        ),
      );
    }
  }

  Widget _buildSafeStudentAvatar(AdminStudentItem student, double radius) {
    final raw = student.rawPhoto.isNotEmpty ? student.rawPhoto : student.avatar;
    if (raw.startsWith('data:image/')) {
      final comma = raw.indexOf(',');
      if (comma > 0) {
        try {
          final bytes = base64Decode(raw.substring(comma + 1));
          return CircleAvatar(radius: radius, backgroundImage: MemoryImage(bytes));
        } catch (_) {}
      }
    }
    if (raw.startsWith('http')) {
      return CircleAvatar(
        radius: radius,
        backgroundImage: NetworkImage(raw),
        onBackgroundImageError: (e, s) {},
        child: Text(
          student.name.isNotEmpty ? student.name[0].toUpperCase() : 'S',
          style: GoogleFonts.inter(fontWeight: FontWeight.w800, color: const Color(0xFF1D4ED8)),
        ),
      );
    }
    return CircleAvatar(
      radius: radius,
      backgroundColor: const Color(0xFFE0F2FE),
      child: Text(
        student.name.isNotEmpty ? student.name[0].toUpperCase() : 'S',
        style: GoogleFonts.inter(fontWeight: FontWeight.w800, color: const Color(0xFF1D4ED8)),
      ),
    );
  }

  void _openStudentDetailsPopup(AdminStudentItem student) {
    final rawRole = widget.state.authUser?.rawRole ?? widget.state.currentRole.name;
    final isAdminRole = widget.state.currentRole == UserRole.admin;
    showStudentDetailsPopup(
      context,
      initialName: student.name,
      initialSubtitle: '${student.admissionNo} • ${student.className} - ${student.section}',
      loadDetails: () async {
        if (widget.state.hasApiSession) {
          return widget.state.adminService.fetchStudentFullDetails(student.id);
        }
        return {
          'viewerRole': rawRole,
          'visibility': {
            'profile': true,
            'guardians': true,
            'academics': true,
            'attendance': true,
            'fees': isAdminRole,
            'documents': isAdminRole,
            'idCard': true,
            'adminMeta': isAdminRole,
          },
          'student': {
            'id': student.id,
            'name': student.name,
            'admissionNo': student.admissionNo,
            'class': student.className,
            'section': student.section,
            'gender': student.gender,
            'dob': student.dob,
            'contact': student.phone,
            'email': student.email,
            'presentAddress': student.address,
            'status': student.status,
            'studentPhoto': student.avatar,
          },
          'sections': {
            'guardians': {
              'primaryGuardian': student.parentName,
              'emergencyPhone': student.phone,
              'guardianAddress': student.address,
            },
            'academics': {
              'academicYear': '2026-2027',
              'className': student.className,
              'section': student.section,
            },
            'attendance': {
              'percentage': student.attendanceRate,
              'totalWorkingDays': 100,
              'daysPresent': student.attendanceRate.round(),
              'daysAbsent': (100 - student.attendanceRate).round(),
              'leaveDays': 0,
            },
            if (isAdminRole)
              'fees': {
                'feeStatus': student.feesStatus,
                'totalFees': 0,
                'totalDiscount': 0,
                'paidAmount': 0,
                'pendingAmount': 0,
              },
          },
        };
      },
    );
  }

  /// Individual Student Card in the list with checkbox, avatar, ID pill, and active status
  Widget _buildStudentCard(AdminStudentItem student) {
    final isChecked = _selectedStudentIds.contains(student.id);

    return BouncyTouchCard(
      onTap: () {
        HapticFeedback.lightImpact();
        if (widget.state.hasApiSession) {
          _openStudentDetailsPopup(student);
        } else {
          setState(() {
            _selectedStudent = student;
            _activeDetailTab = 'Profile';
          });
        }
      },
      child: Container(
        padding: EdgeInsets.symmetric(horizontal: 12.w, vertical: 11.h),
        decoration: BoxDecoration(
          color: Colors.white,
          borderRadius: BorderRadius.circular(18.r),
          border: Border.all(
            color: isChecked
                ? const Color(0xFF1D4ED8).withValues(alpha: 0.45)
                : const Color(0xFFE2E8F0),
            width: isChecked ? 1.4 : 1.0,
          ),
          boxShadow: [
            BoxShadow(
              color: const Color(0xFF0F172A).withValues(alpha: 0.03),
              blurRadius: 8,
              offset: const Offset(0, 2),
            ),
          ],
        ),
        child: Row(
            children: [
              // Checkbox for bulk actions
              GestureDetector(
                onTap: () {
                  HapticFeedback.selectionClick();
                  setState(() {
                    if (isChecked) {
                      _selectedStudentIds.remove(student.id);
                    } else {
                      _selectedStudentIds.add(student.id);
                    }
                  });
                },
                behavior: HitTestBehavior.opaque,
                child: Padding(
                  padding: EdgeInsets.only(right: 10.w),
                  child: Container(
                    width: 20.w,
                    height: 20.w,
                    decoration: BoxDecoration(
                      color: isChecked ? const Color(0xFF1D4ED8) : Colors.white,
                      borderRadius: BorderRadius.circular(6.r),
                      border: Border.all(
                        color: isChecked
                            ? const Color(0xFF1D4ED8)
                            : const Color(0xFF94A3B8),
                        width: 1.5,
                      ),
                    ),
                    child: isChecked
                        ? const Center(
                            child: Icon(
                              Icons.check_rounded,
                              color: Colors.white,
                              size: 14,
                            ),
                          )
                        : null,
                  ),
                ),
              ),

              // Student Avatar
              Container(
                padding: EdgeInsets.all(1.5.w),
                decoration: BoxDecoration(
                  shape: BoxShape.circle,
                  border: Border.all(
                    color: const Color(0xFF38BDF8).withValues(alpha: 0.4),
                    width: 1.2,
                  ),
                ),
                child: _buildSafeStudentAvatar(student, 20.r),
              ),
              SizedBox(width: 10.w),

              // Student Info
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    FittedBox(
                      fit: BoxFit.scaleDown,
                      alignment: Alignment.centerLeft,
                      child: Row(
                        mainAxisSize: MainAxisSize.min,
                        children: [
                          Text(
                            student.name,
                            maxLines: 1,
                            overflow: TextOverflow.ellipsis,
                            style: GoogleFonts.inter(
                              fontSize: 14.5.sp,
                              fontWeight: FontWeight.w800,
                              color: const Color(0xFF0F172A),
                            ),
                          ),
                          SizedBox(width: 6.w),
                          Container(
                            padding: EdgeInsets.symmetric(
                              horizontal: 6.w,
                              vertical: 2.h,
                            ),
                            decoration: BoxDecoration(
                              color: const Color(0xFFEBF4FF),
                              borderRadius: BorderRadius.circular(6.r),
                            ),
                            child: Text(
                              student.admissionNo,
                              style: GoogleFonts.inter(
                                fontSize: 10.sp,
                                fontWeight: FontWeight.w700,
                                color: const Color(0xFF1D4ED8),
                              ),
                            ),
                          ),
                        ],
                      ),
                    ),
                    SizedBox(height: 3.h),
                    Text(
                      '${student.className} – ${student.section}',
                      style: GoogleFonts.inter(
                        fontSize: 12.sp,
                        color: const Color(0xFF64748B),
                        fontWeight: FontWeight.w500,
                      ),
                    ),
                  ],
                ),
              ),

              // Status Pill + Actions Menu
              Row(
                mainAxisSize: MainAxisSize.min,
                children: [
                  Container(
                    padding: EdgeInsets.symmetric(
                      horizontal: 8.w,
                      vertical: 3.h,
                    ),
                    decoration: BoxDecoration(
                      color: student.status == 'Active'
                          ? const Color(0xFFDCFCE7)
                          : const Color(0xFFFEE2E2),
                      borderRadius: BorderRadius.circular(12.r),
                    ),
                    child: Row(
                      mainAxisSize: MainAxisSize.min,
                      children: [
                        Container(
                          width: 5.w,
                          height: 5.w,
                          decoration: BoxDecoration(
                            color: student.status == 'Active'
                                ? const Color(0xFF16A34A)
                                : const Color(0xFFDC2626),
                            shape: BoxShape.circle,
                          ),
                        ),
                        SizedBox(width: 4.w),
                        Text(
                          student.status,
                          style: GoogleFonts.inter(
                            fontSize: 10.5.sp,
                            fontWeight: FontWeight.w800,
                            color: student.status == 'Active'
                                ? const Color(0xFF16A34A)
                                : const Color(0xFFDC2626),
                          ),
                        ),
                      ],
                    ),
                  ),
                  SizedBox(width: 2.w),
                  IconButton(
                    padding: EdgeInsets.zero,
                    constraints: const BoxConstraints(),
                    tooltip: 'Role-Scoped Details Popup',
                    onPressed: () {
                      HapticFeedback.lightImpact();
                      _openStudentDetailsPopup(student);
                    },
                    icon: Icon(
                      Icons.visibility_outlined,
                      size: 16.sp,
                      color: const Color(0xFF1D4ED8),
                    ),
                  ),
                  PopupMenuButton<String>(
                    padding: EdgeInsets.zero,
                    iconSize: 18.sp,
                    onSelected: (action) async {
                      if (action == 'edit') {
                        _showAddStudentModal(editing: student);
                      } else if (action == 'toggle_status') {
                        final nextStatus = student.status == 'Deactivated' ? 'Active' : 'Deactivated';
                        _selectedStudentIds
                          ..clear()
                          ..add(student.id);
                        await _applyBulkStatus(nextStatus);
                      } else if (action == 'delete') {
                        await _confirmDeleteStudent(student);
                      }
                    },
                    itemBuilder: (ctx) => [
                      const PopupMenuItem(value: 'edit', child: Text('Edit Student')),
                      PopupMenuItem(
                        value: 'toggle_status',
                        child: Text(student.status == 'Deactivated' ? 'Activate Login' : 'Deactivate Login'),
                      ),
                      const PopupMenuItem(
                        value: 'delete',
                        child: Text('Delete Student', style: TextStyle(color: Colors.red)),
                      ),
                    ],
                  ),
                ],
              ),
            ],
          ),
        ),
      );
    }

  /// Bottom Action Footer Bar: "1,248 Students" + "+ Add Student"
  Widget _buildBottomActionBar(int count) {
    return Container(
      width: double.infinity,
      decoration: BoxDecoration(
        color: Colors.white,
        border: const Border(
          top: BorderSide(color: Color(0xFFE2E8F0), width: 1),
        ),
        boxShadow: [
          BoxShadow(
            color: const Color(0xFF0F172A).withValues(alpha: 0.05),
            blurRadius: 10,
            offset: const Offset(0, -3),
          ),
        ],
      ),
      padding: EdgeInsets.symmetric(horizontal: 18.w, vertical: 10.h),
      child: SafeArea(
        top: false,
        child: Row(
          mainAxisAlignment: MainAxisAlignment.spaceBetween,
          children: [
            Text(
              '$count Students',
              style: GoogleFonts.inter(
                fontSize: 14.5.sp,
                fontWeight: FontWeight.w900,
                color: const Color(0xFF0F172A),
              ),
            ),
            ElevatedButton(
              onPressed: _showAddStudentModal,
              style: ElevatedButton.styleFrom(
                backgroundColor: const Color(0xFF1D4ED8),
                padding: EdgeInsets.symmetric(horizontal: 18.w, vertical: 10.h),
                shape: RoundedRectangleBorder(
                  borderRadius: BorderRadius.circular(20.r),
                ),
                elevation: 0,
              ),
              child: Row(
                mainAxisSize: MainAxisSize.min,
                children: [
                  const Icon(Icons.add_rounded, color: Colors.white, size: 18),
                  SizedBox(width: 4.w),
                  Text(
                    'Add Student',
                    style: GoogleFonts.inter(
                      fontSize: 13.sp,
                      fontWeight: FontWeight.w800,
                      color: Colors.white,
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

  // =========================================================================
  // SCREEN 9: STUDENT DETAIL UI
  // =========================================================================

  Widget _buildStudentDetailScreen(AdminStudentItem student) {
    return Scaffold(
      backgroundColor: const Color(0xFFF4F7FD),
      body: Column(
        children: [
          // 1. Detail App Bar with Back Button & Edit Icon
          _buildDetailTopAppBar(student),

          // 2. Detail Body
          Expanded(
            child: SingleChildScrollView(
              physics: const BouncingScrollPhysics(),
              padding: EdgeInsets.fromLTRB(18.w, 14.h, 18.w, 24.h),
              child: Column(
                children: [
                  // Profile Photo & Name Hero
                  _buildStudentDetailHero(student),

                  SizedBox(height: 18.h),

                  // Call / Message / Email Action Buttons Row
                  _buildContactActionButtons(student),

                  SizedBox(height: 20.h),

                  // Segmented Tabs: Profile / Academic / Attendance / Fees
                  _buildDetailTabsRow(),

                  SizedBox(height: 16.h),

                  // Dynamic Section Card based on active tab
                  _buildActiveTabContent(student),
                ],
              ),
            ),
          ),
        ],
      ),
    );
  }

  Widget _buildDetailTopAppBar(AdminStudentItem student) {
    return Container(
      width: double.infinity,
      decoration: const BoxDecoration(
        color: Colors.white,
        border: Border(bottom: BorderSide(color: Color(0xFFE2E8F0), width: 1)),
      ),
      padding: EdgeInsets.only(
        top: MediaQuery.of(context).padding.top + 8.h,
        left: 14.w,
        right: 14.w,
        bottom: 12.h,
      ),
      child: Row(
        mainAxisAlignment: MainAxisAlignment.spaceBetween,
        children: [
          Material(
            color: Colors.transparent,
            child: InkWell(
              onTap: () {
                HapticFeedback.lightImpact();
                setState(() => _selectedStudent = null);
              },
              borderRadius: BorderRadius.circular(12.r),
              child: Padding(
                padding: EdgeInsets.all(6.w),
                child: Icon(
                  Icons.arrow_back_rounded,
                  color: const Color(0xFF0F172A),
                  size: 24.sp,
                ),
              ),
            ),
          ),
          Text(
            'Student Details',
            style: GoogleFonts.inter(
              fontSize: 17.sp,
              fontWeight: FontWeight.w900,
              color: const Color(0xFF0F172A),
            ),
          ),
          Material(
            color: Colors.transparent,
            child: InkWell(
              onTap: () {
                HapticFeedback.lightImpact();
                _showAddStudentModal(editing: student);
              },
              borderRadius: BorderRadius.circular(12.r),
              child: Padding(
                padding: EdgeInsets.all(6.w),
                child: Icon(
                  Icons.edit_note_rounded,
                  color: const Color(0xFF1D4ED8),
                  size: 24.sp,
                ),
              ),
            ),
          ),
        ],
      ),
    );
  }

  Widget _buildStudentDetailHero(AdminStudentItem student) {
    return Column(
      children: [
        // Avatar with halo
        Container(
          padding: EdgeInsets.all(3.w),
          decoration: BoxDecoration(
            shape: BoxShape.circle,
            gradient: const LinearGradient(
              colors: [Color(0xFF38BDF8), Color(0xFF1D4ED8)],
              begin: Alignment.topLeft,
              end: Alignment.bottomRight,
            ),
            boxShadow: [
              BoxShadow(
                color: const Color(0xFF1D4ED8).withValues(alpha: 0.24),
                blurRadius: 16,
                offset: const Offset(0, 6),
              ),
            ],
          ),
          child: _buildSafeStudentAvatar(student, 46.r),
        ),
        SizedBox(height: 12.h),

        // Name
        Text(
          student.name,
          style: GoogleFonts.inter(
            fontSize: 20.sp,
            fontWeight: FontWeight.w900,
            color: const Color(0xFF0F172A),
          ),
        ),
        SizedBox(height: 2.h),

        // Admission Number
        Text(
          student.admissionNo,
          style: GoogleFonts.inter(
            fontSize: 13.sp,
            fontWeight: FontWeight.w600,
            color: const Color(0xFF64748B),
          ),
        ),
        SizedBox(height: 8.h),

        // Active Status Pill
        Container(
          padding: EdgeInsets.symmetric(horizontal: 10.w, vertical: 4.h),
          decoration: BoxDecoration(
            color: const Color(0xFFDCFCE7),
            borderRadius: BorderRadius.circular(14.r),
          ),
          child: Row(
            mainAxisSize: MainAxisSize.min,
            children: [
              Container(
                width: 6.w,
                height: 6.w,
                decoration: const BoxDecoration(
                  color: Color(0xFF16A34A),
                  shape: BoxShape.circle,
                ),
              ),
              SizedBox(width: 5.w),
              Text(
                student.status,
                style: GoogleFonts.inter(
                  fontSize: 11.5.sp,
                  fontWeight: FontWeight.w800,
                  color: const Color(0xFF16A34A),
                ),
              ),
            ],
          ),
        ),
      ],
    );
  }

  Widget _buildContactActionButtons(AdminStudentItem student) {
    return Row(
      mainAxisAlignment: MainAxisAlignment.center,
      children: [
        _contactCircleButton(
          icon: Icons.phone_rounded,
          label: 'Call',
          onTap: () {
            HapticFeedback.lightImpact();
            ScaffoldMessenger.of(context).showSnackBar(
              SnackBar(
                content: Text('Calling ${student.parentName} (${student.phone})...'),
                behavior: SnackBarBehavior.floating,
              ),
            );
          },
        ),
        SizedBox(width: 24.w),
        _contactCircleButton(
          icon: Icons.chat_bubble_outline_rounded,
          label: 'Message',
          onTap: () {
            HapticFeedback.lightImpact();
            ScaffoldMessenger.of(context).showSnackBar(
              SnackBar(
                content: Text('Messaging ${student.parentName}...'),
                behavior: SnackBarBehavior.floating,
              ),
            );
          },
        ),
        SizedBox(width: 24.w),
        _contactCircleButton(
          icon: Icons.mail_outline_rounded,
          label: 'Email',
          onTap: () {
            HapticFeedback.lightImpact();
            ScaffoldMessenger.of(context).showSnackBar(
              SnackBar(
                content: Text('Sending email to ${student.email}...'),
                behavior: SnackBarBehavior.floating,
              ),
            );
          },
        ),
      ],
    );
  }

  Widget _contactCircleButton({
    required IconData icon,
    required String label,
    required VoidCallback onTap,
  }) {
    return BouncyTouchCard(
      onTap: onTap,
      child: Column(
        children: [
          Container(
            width: 48.w,
            height: 48.w,
            decoration: BoxDecoration(
              color: const Color(0xFFEFF6FF),
              shape: BoxShape.circle,
              border: Border.all(color: const Color(0xFFBFDBFE)),
              boxShadow: [
                BoxShadow(
                  color: const Color(0xFF1D4ED8).withValues(alpha: 0.08),
                  blurRadius: 8,
                  offset: const Offset(0, 3),
                ),
              ],
            ),
            child: Center(
              child: Icon(icon, color: const Color(0xFF1D4ED8), size: 20.sp),
            ),
          ),
          SizedBox(height: 5.h),
          Text(
            label,
            style: GoogleFonts.inter(
              fontSize: 11.5.sp,
              fontWeight: FontWeight.w600,
              color: const Color(0xFF475569),
            ),
          ),
        ],
      ),
    );
  }

  Widget _buildDetailTabsRow() {
    final tabs = ['Profile', 'Academic', 'Attendance', 'Fees'];

    return Container(
      decoration: BoxDecoration(
        color: const Color(0xFFE2E8F0).withValues(alpha: 0.65),
        borderRadius: BorderRadius.circular(16.r),
      ),
      padding: EdgeInsets.all(4.w),
      child: Row(
        children: tabs.map((tab) {
          final isSelected = _activeDetailTab == tab;
          return Expanded(
            child: BouncyTouchCard(
              onTap: () {
                HapticFeedback.lightImpact();
                setState(() => _activeDetailTab = tab);
              },
              child: AnimatedContainer(
                duration: const Duration(milliseconds: 200),
                padding: EdgeInsets.symmetric(vertical: 8.h),
                decoration: BoxDecoration(
                  color: isSelected ? const Color(0xFF1D4ED8) : Colors.transparent,
                  borderRadius: BorderRadius.circular(12.r),
                  boxShadow: isSelected
                      ? [
                          BoxShadow(
                            color: const Color(0xFF1D4ED8).withValues(alpha: 0.28),
                            blurRadius: 6,
                            offset: const Offset(0, 2),
                          ),
                        ]
                      : null,
                ),
                child: Center(
                  child: Text(
                    tab,
                    style: GoogleFonts.inter(
                      fontSize: 12.sp,
                      fontWeight: isSelected ? FontWeight.w800 : FontWeight.w600,
                      color: isSelected ? Colors.white : const Color(0xFF475569),
                    ),
                  ),
                ),
              ),
            ),
          );
        }).toList(),
      ),
    );
  }

  Widget _buildActiveTabContent(AdminStudentItem student) {
    Widget content;
    switch (_activeDetailTab) {
      case 'Profile':
        content = _buildProfileInformationCard(student);
        break;
      case 'Academic':
        content = _buildAcademicInfoCard(student);
        break;
      case 'Attendance':
        content = _buildAttendanceInfoCard(student);
        break;
      case 'Fees':
        content = _buildFeesInfoCard(student);
        break;
      default:
        content = _buildProfileInformationCard(student);
    }

    return AnimatedSwitcher(
      duration: const Duration(milliseconds: 240),
      switchInCurve: Curves.easeOutCubic,
      switchOutCurve: Curves.easeInCubic,
      transitionBuilder: (child, animation) {
        return FadeTransition(
          opacity: animation,
          child: SlideTransition(
            position: Tween<Offset>(
              begin: const Offset(0, 0.03),
              end: Offset.zero,
            ).animate(animation),
            child: child,
          ),
        );
      },
      child: KeyedSubtree(
        key: ValueKey(_activeDetailTab),
        child: content,
      ),
    );
  }

  Widget _buildProfileInformationCard(AdminStudentItem student) {
    return Container(
      width: double.infinity,
      decoration: BoxDecoration(
        color: Colors.white,
        borderRadius: BorderRadius.circular(20.r),
        border: Border.all(color: const Color(0xFFE2E8F0)),
        boxShadow: [
          BoxShadow(
            color: const Color(0xFF0F172A).withValues(alpha: 0.04),
            blurRadius: 10,
            offset: const Offset(0, 3),
          ),
        ],
      ),
      padding: EdgeInsets.symmetric(horizontal: 16.w, vertical: 14.h),
      child: Column(
        children: [
          _detailInfoRow(
            icon: Icons.school_outlined,
            label: 'Class',
            value: '${student.className} – ${student.section}',
          ),
          _divider(),
          _detailInfoRow(
            icon: Icons.badge_outlined,
            label: 'Admission No.',
            value: student.admissionNo,
          ),
          _divider(),
          _detailInfoRow(
            icon: Icons.cake_outlined,
            label: 'Date of Birth',
            value: '${student.dob} (Age: ${student.age})',
          ),
          _divider(),
          _detailInfoRow(
            icon: Icons.person_outline_rounded,
            label: 'Gender',
            value: student.gender,
          ),
          _divider(),
          _detailInfoRow(
            icon: Icons.family_restroom_outlined,
            label: 'Parent Name',
            value: student.parentName,
          ),
          _divider(),
          _detailInfoRow(
            icon: Icons.phone_outlined,
            label: 'Phone',
            value: student.phone,
          ),
          _divider(),
          _detailInfoRow(
            icon: Icons.location_on_outlined,
            label: 'Address',
            value: student.address,
          ),
        ],
      ),
    );
  }

  Widget _detailInfoRow({
    required IconData icon,
    required String label,
    required String value,
  }) {
    return Padding(
      padding: EdgeInsets.symmetric(vertical: 6.h),
      child: Row(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Icon(icon, size: 18.sp, color: const Color(0xFF1D4ED8)),
          SizedBox(width: 10.w),
          Text(
            label,
            style: GoogleFonts.inter(
              fontSize: 12.sp,
              fontWeight: FontWeight.w600,
              color: const Color(0xFF64748B),
            ),
          ),
          SizedBox(width: 12.w),
          Expanded(
            child: Text(
              value,
              textAlign: TextAlign.end,
              style: GoogleFonts.inter(
                fontSize: 12.5.sp,
                fontWeight: FontWeight.w800,
                color: const Color(0xFF0F172A),
              ),
            ),
          ),
        ],
      ),
    );
  }

  Widget _divider() {
    return Divider(height: 12.h, thickness: 0.8, color: const Color(0xFFF1F5F9));
  }

  Widget _buildAcademicInfoCard(AdminStudentItem student) {
    return Container(
      width: double.infinity,
      padding: EdgeInsets.all(16.w),
      decoration: BoxDecoration(
        color: Colors.white,
        borderRadius: BorderRadius.circular(20.r),
        border: Border.all(color: const Color(0xFFE2E8F0)),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Text(
            'Academic Performance (2025 – 2026)',
            style: GoogleFonts.inter(
              fontSize: 14.sp,
              fontWeight: FontWeight.w900,
              color: const Color(0xFF0F172A),
            ),
          ),
          SizedBox(height: 12.h),
          _academicSubjectRow('Mathematics', '96 / 100', 'A+'),
          _divider(),
          _academicSubjectRow('Science', '94 / 100', 'A'),
          _divider(),
          _academicSubjectRow('English', '92 / 100', 'A'),
          _divider(),
          _academicSubjectRow('Social Science', '88 / 100', 'B+'),
          _divider(),
          _academicSubjectRow('Arabic / Language', '98 / 100', 'A+'),
        ],
      ),
    );
  }

  Widget _academicSubjectRow(String subject, String marks, String grade) {
    return Row(
      mainAxisAlignment: MainAxisAlignment.spaceBetween,
      children: [
        Text(
          subject,
          style: GoogleFonts.inter(
            fontSize: 12.5.sp,
            fontWeight: FontWeight.w700,
            color: const Color(0xFF334155),
          ),
        ),
        Row(
          children: [
            Text(
              marks,
              style: GoogleFonts.inter(
                fontSize: 12.5.sp,
                fontWeight: FontWeight.w800,
                color: const Color(0xFF0F172A),
              ),
            ),
            SizedBox(width: 8.w),
            Container(
              padding: EdgeInsets.symmetric(horizontal: 6.w, vertical: 2.h),
              decoration: BoxDecoration(
                color: const Color(0xFFDCFCE7),
                borderRadius: BorderRadius.circular(6.r),
              ),
              child: Text(
                grade,
                style: GoogleFonts.inter(
                  fontSize: 10.sp,
                  fontWeight: FontWeight.w900,
                  color: const Color(0xFF16A34A),
                ),
              ),
            ),
          ],
        ),
      ],
    );
  }

  Widget _buildAttendanceInfoCard(AdminStudentItem student) {
    return Container(
      width: double.infinity,
      padding: EdgeInsets.all(16.w),
      decoration: BoxDecoration(
        color: Colors.white,
        borderRadius: BorderRadius.circular(20.r),
        border: Border.all(color: const Color(0xFFE2E8F0)),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Row(
            mainAxisAlignment: MainAxisAlignment.spaceBetween,
            children: [
              Text(
                'Overall Attendance',
                style: GoogleFonts.inter(
                  fontSize: 14.sp,
                  fontWeight: FontWeight.w900,
                  color: const Color(0xFF0F172A),
                ),
              ),
              Text(
                '${student.attendanceRate}%',
                style: GoogleFonts.inter(
                  fontSize: 16.sp,
                  fontWeight: FontWeight.w900,
                  color: const Color(0xFF16A34A),
                ),
              ),
            ],
          ),
          SizedBox(height: 12.h),
          _detailInfoRow(
            icon: Icons.calendar_month_outlined,
            label: 'Total Working Days',
            value: '180 Days',
          ),
          _divider(),
          _detailInfoRow(
            icon: Icons.check_circle_outline_rounded,
            label: 'Present Days',
            value: '175 Days',
          ),
          _divider(),
          _detailInfoRow(
            icon: Icons.cancel_outlined,
            label: 'Absent Days',
            value: '5 Days',
          ),
        ],
      ),
    );
  }

  Widget _buildFeesInfoCard(AdminStudentItem student) {
    return Container(
      width: double.infinity,
      padding: EdgeInsets.all(16.w),
      decoration: BoxDecoration(
        color: Colors.white,
        borderRadius: BorderRadius.circular(20.r),
        border: Border.all(color: const Color(0xFFE2E8F0)),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Row(
            mainAxisAlignment: MainAxisAlignment.spaceBetween,
            children: [
              Text(
                'Fee Details (2025 – 26)',
                style: GoogleFonts.inter(
                  fontSize: 14.sp,
                  fontWeight: FontWeight.w900,
                  color: const Color(0xFF0F172A),
                ),
              ),
              Container(
                padding: EdgeInsets.symmetric(horizontal: 8.w, vertical: 3.h),
                decoration: BoxDecoration(
                  color: const Color(0xFFDCFCE7),
                  borderRadius: BorderRadius.circular(8.r),
                ),
                child: Text(
                  student.feesStatus,
                  style: GoogleFonts.inter(
                    fontSize: 11.sp,
                    fontWeight: FontWeight.w900,
                    color: const Color(0xFF16A34A),
                  ),
                ),
              ),
            ],
          ),
          SizedBox(height: 12.h),
          _detailInfoRow(
            icon: Icons.account_balance_wallet_outlined,
            label: 'Total Annual Fees',
            value: '₹ 24,000',
          ),
          _divider(),
          _detailInfoRow(
            icon: Icons.check_circle_outline_rounded,
            label: 'Amount Paid',
            value: '₹ 24,000',
          ),
          _divider(),
          _detailInfoRow(
            icon: Icons.pending_actions_rounded,
            label: 'Pending Balance',
            value: '₹ 0',
          ),
        ],
      ),
    );
  }
}

