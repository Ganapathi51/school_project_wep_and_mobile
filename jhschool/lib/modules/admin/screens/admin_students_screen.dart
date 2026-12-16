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
  final Set<String> _selectedStudentIds = {'adm-002'}; // Aisha Fathima checked in mockup
  AdminStudentItem? _selectedStudent;
  bool _isLoading = false;
  String? _loadError;
  String? _loadedBranchId;

  String _activeTabFilter = 'All Students'; // 'All Students', 'Class Wise', 'Section Wise'
  String _selectedClassFilter = 'All';
  String _activeDetailTab = 'Profile'; // 'Profile', 'Academic', 'Attendance', 'Fees'

  @override
  void initState() {
    super.initState();
    _students = List.from(mockAdminStudentsList);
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
      final live = await widget.state.adminService.fetchStudents(
        branchId: branchId,
      );
      if (!mounted) return;
      setState(() {
        _isLoading = false;
        _students = live;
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

  List<AdminStudentItem> get _filteredStudents {
    return _students.where((s) {
      final query = _searchController.text.trim().toLowerCase();
      final matchesQuery = query.isEmpty ||
          s.name.toLowerCase().contains(query) ||
          s.admissionNo.toLowerCase().contains(query) ||
          s.className.toLowerCase().contains(query);

      if (!matchesQuery) return false;

      if (_activeTabFilter == 'Class Wise' && _selectedClassFilter != 'All') {
        return s.className.toLowerCase() == _selectedClassFilter.toLowerCase();
      }

      return true;
    }).toList();
  }

  void _showAddStudentModal() {
    final nameCtrl = TextEditingController();
    final admCtrl = TextEditingController(
      text: 'ADM00${1240 + _students.length}',
    );
    final classCtrl = TextEditingController(text: 'Class 6');
    final sectionCtrl = TextEditingController(text: 'A');
    final parentCtrl = TextEditingController();
    final phoneCtrl = TextEditingController();
    final addressCtrl = TextEditingController(text: 'Kulakkudi Campus Area');
    String selectedGender = 'Male';

    showModalBottomSheet(
      context: context,
      isScrollControlled: true,
      backgroundColor: Colors.transparent,
      builder: (ctx) {
        return StatefulBuilder(
          builder: (context, setModalState) {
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
                          child: const Icon(
                            Icons.person_add_alt_1_rounded,
                            color: Color(0xFF0284C7),
                            size: 22,
                          ),
                        ),
                        SizedBox(width: 10.w),
                        Column(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: [
                            Text(
                              'Add New Student',
                              style: GoogleFonts.inter(
                                fontSize: 17.sp,
                                fontWeight: FontWeight.w900,
                                color: const Color(0xFF0F172A),
                              ),
                            ),
                            Text(
                              'Create a new admission record for student',
                              style: GoogleFonts.inter(
                                fontSize: 11.5.sp,
                                color: const Color(0xFF64748B),
                              ),
                            ),
                          ],
                        ),
                      ],
                    ),
                    SizedBox(height: 16.h),

                    // Student Name
                    _modalTextField(
                      controller: nameCtrl,
                      label: 'Student Full Name',
                      hint: 'e.g. Arshad Ali',
                      icon: Icons.person_outline_rounded,
                    ),
                    SizedBox(height: 12.h),

                    // Admission No & Gender Row
                    Row(
                      children: [
                        Expanded(
                          child: _modalTextField(
                            controller: admCtrl,
                            label: 'Admission No.',
                            hint: 'ADM001234',
                            icon: Icons.badge_outlined,
                          ),
                        ),
                        SizedBox(width: 12.w),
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
                                    icon: const Icon(Icons.keyboard_arrow_down_rounded),
                                    items: ['Male', 'Female'].map((g) {
                                      return DropdownMenuItem(
                                        value: g,
                                        child: Text(
                                          g,
                                          style: GoogleFonts.inter(
                                            fontSize: 13.sp,
                                            fontWeight: FontWeight.w600,
                                          ),
                                        ),
                                      );
                                    }).toList(),
                                    onChanged: (val) {
                                      if (val != null) {
                                        setModalState(() => selectedGender = val);
                                      }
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

                    // Class & Section Row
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

                    // Parent Name & Phone
                    _modalTextField(
                      controller: parentCtrl,
                      label: 'Parent / Guardian Name',
                      hint: 'e.g. Mohamed Ali',
                      icon: Icons.family_restroom_outlined,
                    ),
                    SizedBox(height: 12.h),

                    _modalTextField(
                      controller: phoneCtrl,
                      label: 'Contact Phone Number',
                      hint: '+91 98765 43210',
                      icon: Icons.phone_outlined,
                      keyboardType: TextInputType.phone,
                    ),
                    SizedBox(height: 12.h),

                    _modalTextField(
                      controller: addressCtrl,
                      label: 'Residential Address',
                      hint: 'No. 12, Main Street, Karur',
                      icon: Icons.location_on_outlined,
                    ),
                    SizedBox(height: 20.h),

                    // Action Buttons
                    Row(
                      children: [
                        Expanded(
                          child: OutlinedButton(
                            onPressed: () => Navigator.pop(ctx),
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
                            onPressed: () async {
                              final name = nameCtrl.text.trim();
                              if (name.isEmpty) {
                                ScaffoldMessenger.of(context).showSnackBar(
                                  const SnackBar(
                                    content: Text('Please enter student name'),
                                    backgroundColor: Colors.red,
                                  ),
                                );
                                return;
                              }

                              final newStudent = AdminStudentItem(
                                id: 'adm-${DateTime.now().millisecondsSinceEpoch}',
                                name: name,
                                admissionNo: admCtrl.text.trim().isNotEmpty
                                    ? admCtrl.text.trim()
                                    : 'ADM00${1240 + _students.length}',
                                className: classCtrl.text.trim().isNotEmpty
                                    ? classCtrl.text.trim()
                                    : 'Class 6',
                                section: sectionCtrl.text.trim().isNotEmpty
                                    ? sectionCtrl.text.trim()
                                    : 'A',
                                gender: selectedGender,
                                dob: '10 Jan 2014',
                                age: 12,
                                parentName: parentCtrl.text.trim().isNotEmpty
                                    ? parentCtrl.text.trim()
                                    : 'Parent Guardian',
                                phone: phoneCtrl.text.trim().isNotEmpty
                                    ? phoneCtrl.text.trim()
                                    : '+91 98765 00000',
                                email: '${name.toLowerCase().replaceAll(' ', '')}@gmail.com',
                                address: addressCtrl.text.trim(),
                                status: 'Active',
                                avatar: selectedGender == 'Female'
                                    ? 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=250&auto=format&fit=crop&q=80'
                                    : 'https://images.unsplash.com/photo-1544717305-2782549b5136?w=250&auto=format&fit=crop&q=80',
                              );

                              AdminStudentItem saved = newStudent;
                              if (widget.state.hasApiSession) {
                                try {
                                  saved = await widget.state.adminService.createStudent(
                                    newStudent,
                                    branchId: widget.state.activeBranchId,
                                  );
                                } catch (e) {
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
                                _students.insert(0, saved);
                              });

                              if (ctx.mounted) Navigator.pop(ctx);
                              ScaffoldMessenger.of(this.context).showSnackBar(
                                SnackBar(
                                  content: Row(
                                    children: [
                                      const Icon(
                                        Icons.check_circle_rounded,
                                        color: Colors.white,
                                        size: 18,
                                      ),
                                      SizedBox(width: 8.w),
                                      Text(
                                        'Student $name added successfully!',
                                        style: GoogleFonts.inter(
                                          fontWeight: FontWeight.w700,
                                        ),
                                      ),
                                    ],
                                  ),
                                  backgroundColor: const Color(0xFF16A34A),
                                  behavior: SnackBarBehavior.floating,
                                  shape: RoundedRectangleBorder(
                                    borderRadius: BorderRadius.circular(12.r),
                                  ),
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
                                const Icon(
                                  Icons.add_circle_outline_rounded,
                                  color: Colors.white,
                                  size: 18,
                                ),
                                SizedBox(width: 6.w),
                                Text(
                                  'Save Student',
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
          Container(
            padding: EdgeInsets.all(7.w),
            decoration: BoxDecoration(
              color: const Color(0xFF0284C7),
              borderRadius: BorderRadius.circular(10.r),
            ),
            child: Icon(
              Icons.tune_rounded,
              color: Colors.white,
              size: 16.sp,
            ),
          ),
        ],
      ),
    );
  }

  /// 4 Metric Counter Cards (Total, Male, Female, Active)
  Widget _buildMetricCounterCards() {
    int total = _students.length;
    int male = _students.where((s) => s.gender.toLowerCase() == 'male').length;
    int female = _students.where((s) => s.gender.toLowerCase() == 'female').length;
    int active = _students.where((s) => s.status.toLowerCase() == 'active').length;

    return Row(
      children: [
        _metricCard(
          icon: Icons.groups_rounded,
          iconColor: const Color(0xFF0284C7),
          bgColor: const Color(0xFFE0F2FE),
          label: 'Total',
          count: total > 100 ? _formatNumber(1248) : '$total',
        ),
        SizedBox(width: 8.w),
        _metricCard(
          icon: Icons.male_rounded,
          iconColor: const Color(0xFF0284C7),
          bgColor: const Color(0xFFE0F2FE),
          label: 'Male',
          count: total > 100 ? '620' : '$male',
        ),
        SizedBox(width: 8.w),
        _metricCard(
          icon: Icons.female_rounded,
          iconColor: const Color(0xFFEC4899),
          bgColor: const Color(0xFFFCE7F3),
          label: 'Female',
          count: total > 100 ? '628' : '$female',
        ),
        SizedBox(width: 8.w),
        _metricCard(
          icon: Icons.verified_user_rounded,
          iconColor: const Color(0xFF16A34A),
          bgColor: const Color(0xFFDCFCE7),
          label: 'Active',
          count: total > 100 ? _formatNumber(1198) : '$active',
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
        : title;

    return BouncyTouchCard(
      onTap: () {
        HapticFeedback.lightImpact();
        if (title == 'Class Wise') {
          _showClassFilterPicker();
        } else {
          setState(() {
            _activeTabFilter = title;
            _selectedClassFilter = 'All';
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
        final classes = ['All', 'Class 6', 'Class 7', 'Class 8', 'UKG'];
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
                child: CircleAvatar(
                  radius: 20.r,
                  backgroundImage: NetworkImage(student.avatar),
                  onBackgroundImageError: (error, stackTrace) {},
                  child: const Icon(Icons.person, color: Colors.blue),
                ),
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

              // Status Pill + Chevron
              Row(
                mainAxisSize: MainAxisSize.min,
                children: [
                  Container(
                    padding: EdgeInsets.symmetric(
                      horizontal: 8.w,
                      vertical: 3.h,
                    ),
                    decoration: BoxDecoration(
                      color: const Color(0xFFDCFCE7),
                      borderRadius: BorderRadius.circular(12.r),
                    ),
                    child: Row(
                      mainAxisSize: MainAxisSize.min,
                      children: [
                        Container(
                          width: 5.w,
                          height: 5.w,
                          decoration: const BoxDecoration(
                            color: Color(0xFF16A34A),
                            shape: BoxShape.circle,
                          ),
                        ),
                        SizedBox(width: 4.w),
                        Text(
                          student.status,
                          style: GoogleFonts.inter(
                            fontSize: 10.5.sp,
                            fontWeight: FontWeight.w800,
                            color: const Color(0xFF16A34A),
                          ),
                        ),
                      ],
                    ),
                  ),
                  SizedBox(width: 4.w),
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
                  SizedBox(width: 4.w),
                  Icon(
                    Icons.arrow_forward_ios_rounded,
                    size: 13.sp,
                    color: const Color(0xFF94A3B8),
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
              count > 100 ? '1,248 Students' : '$count Students',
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
                ScaffoldMessenger.of(context).showSnackBar(
                  SnackBar(
                    content: Text('Edit profile for ${student.name}'),
                    behavior: SnackBarBehavior.floating,
                  ),
                );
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
          child: CircleAvatar(
            radius: 46.r,
            backgroundImage: NetworkImage(student.avatar),
            onBackgroundImageError: (error, stackTrace) {},
            child: const Icon(Icons.person, color: Colors.blue, size: 40),
          ),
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

  String _formatNumber(int number) {
    if (number >= 1000) {
      final str = number.toString();
      final lastThree = str.substring(str.length - 3);
      final remaining = str.substring(0, str.length - 3);
      return '$remaining,$lastThree';
    }
    return number.toString();
  }
}

