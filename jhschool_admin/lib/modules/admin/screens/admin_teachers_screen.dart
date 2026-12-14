import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:flutter_screenutil/flutter_screenutil.dart';
import 'package:google_fonts/google_fonts.dart';
import 'package:jhschool_admin/data/mock_data.dart';
import 'package:jhschool_admin/models/models.dart';
import 'package:jhschool_admin/state/app_state.dart';
import 'package:jhschool_admin/widgets/bouncy_touch_card.dart';
import 'package:jhschool_admin/widgets/notification_sheet.dart';

class AdminTeachersScreen extends StatefulWidget {
  final AppState state;

  const AdminTeachersScreen({super.key, required this.state});

  @override
  State<AdminTeachersScreen> createState() => _AdminTeachersScreenState();
}

class _AdminTeachersScreenState extends State<AdminTeachersScreen>
    with SingleTickerProviderStateMixin {
  late final AnimationController _animController;
  late final Animation<double> _bannerAnim;
  late final Animation<double> _searchAnim;
  late final Animation<double> _metricsAnim;
  late final Animation<double> _filterAnim;
  late final Animation<double> _listAnim;

  final TextEditingController _searchController = TextEditingController();
  late List<AdminTeacherItem> _teachers;
  final Set<String> _selectedTeacherIds = {};
  String _activeTabFilter = 'All Teachers'; // 'All Teachers', 'Subject Wise', 'Class Wise'
  final String _selectedSubjectFilter = 'All';
  bool _isLoading = false;
  bool _isLiveLoaded = false;
  String? _loadError;
  String? _loadedBranchId;
  List<Map<String, dynamic>> _departments = const [];
  List<Map<String, dynamic>> _designations = const [];

  @override
  void initState() {
    super.initState();
    _teachers = widget.state.hasApiSession
        ? []
        : List.from(mockAdminTeachersList);
    widget.state.addListener(_onStateChange);
    if (widget.state.hasApiSession) {
      _loadTeachers();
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
      _loadTeachers();
    }
  }

  Future<void> _loadTeachers() async {
    final branchId = widget.state.activeBranchId;
    setState(() {
      _isLoading = true;
      _loadError = null;
      _loadedBranchId = branchId;
    });
    try {
      final res = await widget.state.adminService.fetchEmployeesBootstrap(
        branchId: widget.state.isSuperAdmin ? branchId : null,
      );
      if (!mounted) return;
      setState(() {
        _isLoading = false;
        _isLiveLoaded = true;
        _teachers = res.teachers;
        _departments = res.departments;
        _designations = res.designations;
      });
    } catch (e) {
      if (!mounted) return;
      setState(() {
        _isLoading = false;
        _loadError = e.toString().replaceFirst(RegExp(r'^ApiException\(\d+\):\s*'), '');
      });
    }
  }

  List<AdminTeacherItem> get _filteredTeachers {
    return _teachers.where((t) {
      final query = _searchController.text.trim().toLowerCase();
      final matchesQuery = query.isEmpty ||
          t.name.toLowerCase().contains(query) ||
          t.teacherId.toLowerCase().contains(query) ||
          t.subject.toLowerCase().contains(query);

      if (!matchesQuery) return false;

      if (_activeTabFilter == 'Subject Wise' && _selectedSubjectFilter != 'All') {
        return t.subject.toLowerCase() == _selectedSubjectFilter.toLowerCase();
      }

      return true;
    }).toList();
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

  void _showAddTeacherModal() {
    final nameCtrl = TextEditingController();
    final idCtrl = TextEditingController(text: 'TCH00${_teachers.length + 1}');
    final subjectCtrl = TextEditingController(text: 'Mathematics');
    final classesCtrl = TextEditingController(text: 'Classes: 8, 9, 10');
    final phoneCtrl = TextEditingController();
    final emailCtrl = TextEditingController();

    showModalBottomSheet(
      context: context,
      isScrollControlled: true,
      backgroundColor: Colors.transparent,
      builder: (ctx) {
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
                  mainAxisAlignment: MainAxisAlignment.spaceBetween,
                  children: [
                    Text(
                      'Add New Teacher',
                      style: GoogleFonts.inter(
                        fontSize: 18.sp,
                        fontWeight: FontWeight.w900,
                        color: const Color(0xFF0F172A),
                      ),
                    ),
                    IconButton(
                      icon: const Icon(Icons.close_rounded),
                      onPressed: () => Navigator.pop(ctx),
                    ),
                  ],
                ),
                SizedBox(height: 14.h),
                _inputField(label: 'Full Name', controller: nameCtrl, hint: 'e.g. Mr. Salman Khan'),
                SizedBox(height: 10.h),
                _inputField(label: 'Teacher ID', controller: idCtrl, hint: 'e.g. TCH009'),
                SizedBox(height: 10.h),
                _inputField(label: 'Specialized Subject', controller: subjectCtrl, hint: 'e.g. Science'),
                SizedBox(height: 10.h),
                _inputField(label: 'Assigned Classes', controller: classesCtrl, hint: 'e.g. Classes: 6, 7, 8'),
                SizedBox(height: 10.h),
                _inputField(label: 'Phone Number', controller: phoneCtrl, hint: '+91 98765 00000', keyboardType: TextInputType.phone),
                SizedBox(height: 10.h),
                _inputField(label: 'Email Address', controller: emailCtrl, hint: 'teacher@jhschool.com', keyboardType: TextInputType.emailAddress),
                SizedBox(height: 18.h),
                SizedBox(
                  width: double.infinity,
                  height: 48.h,
                  child: ElevatedButton(
                    onPressed: () async {
                      if (nameCtrl.text.trim().isEmpty) return;
                      final name = nameCtrl.text.trim();
                      final phone = phoneCtrl.text.trim().isEmpty
                          ? '+91 98765 00000'
                          : phoneCtrl.text.trim();
                      final email = emailCtrl.text.trim().isEmpty
                          ? 'teacher@jhschool.com'
                          : emailCtrl.text.trim();

                      AdminTeacherItem createdItem = AdminTeacherItem(
                        id: 'tch-${DateTime.now().millisecondsSinceEpoch}',
                        name: name,
                        teacherId: idCtrl.text.trim(),
                        subject: subjectCtrl.text.trim(),
                        classes: classesCtrl.text.trim(),
                        phone: phone,
                        email: email,
                        avatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=250&auto=format&fit=crop&q=80',
                      );

                      if (widget.state.hasApiSession) {
                        final deptId = _departments.isNotEmpty
                            ? (_departments.first['id'] ?? 'dept-1').toString()
                            : 'dept-1';
                        final desigId = _designations.isNotEmpty
                            ? (_designations.first['id'] ?? 'desig-1').toString()
                            : 'desig-1';
                        try {
                          createdItem = await widget.state.adminService.createTeacher(
                            id: createdItem.id,
                            name: name,
                            branchId: widget.state.activeBranchId,
                            departmentId: deptId,
                            designationId: desigId,
                            mobile: phone,
                            email: email,
                            subject: subjectCtrl.text.trim(),
                            classes: classesCtrl.text.trim(),
                          );
                        } catch (e) {
                          if (!mounted) return;
                          ScaffoldMessenger.of(context).showSnackBar(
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
                        _teachers.insert(0, createdItem);
                      });
                      if (ctx.mounted) Navigator.pop(ctx);
                      ScaffoldMessenger.of(context).showSnackBar(
                        SnackBar(
                          content: Text('Teacher $name added successfully!'),
                          backgroundColor: const Color(0xFF16A34A),
                          behavior: SnackBarBehavior.floating,
                        ),
                      );
                    },
                    style: ElevatedButton.styleFrom(
                      backgroundColor: const Color(0xFF1D4ED8),
                      shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(16.r)),
                      elevation: 0,
                    ),
                    child: Text(
                      'Save Teacher Record',
                      style: GoogleFonts.inter(fontSize: 15.sp, fontWeight: FontWeight.w800, color: Colors.white),
                    ),
                  ),
                ),
              ],
            ),
          ),
        );
      },
    );
  }

  Widget _inputField({
    required String label,
    required TextEditingController controller,
    required String hint,
    TextInputType keyboardType = TextInputType.text,
  }) {
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Text(
          label,
          style: GoogleFonts.inter(fontSize: 12.sp, fontWeight: FontWeight.w700, color: const Color(0xFF334155)),
        ),
        SizedBox(height: 4.h),
        TextField(
          controller: controller,
          keyboardType: keyboardType,
          style: GoogleFonts.inter(fontSize: 13.sp, fontWeight: FontWeight.w600, color: const Color(0xFF0F172A)),
          decoration: InputDecoration(
            hintText: hint,
            hintStyle: GoogleFonts.inter(fontSize: 12.sp, color: const Color(0xFF94A3B8)),
            filled: true,
            fillColor: const Color(0xFFF8FAFC),
            contentPadding: EdgeInsets.symmetric(horizontal: 12.w, vertical: 10.h),
            border: OutlineInputBorder(borderRadius: BorderRadius.circular(12.r), borderSide: const BorderSide(color: Color(0xFFE2E8F0))),
            enabledBorder: OutlineInputBorder(borderRadius: BorderRadius.circular(12.r), borderSide: const BorderSide(color: Color(0xFFE2E8F0))),
            focusedBorder: OutlineInputBorder(borderRadius: BorderRadius.circular(12.r), borderSide: const BorderSide(color: Color(0xFF1D4ED8), width: 1.5)),
          ),
        ),
      ],
    );
  }

  void _showTeacherDetail(AdminTeacherItem teacher) {
    showModalBottomSheet(
      context: context,
      isScrollControlled: true,
      backgroundColor: Colors.transparent,
      builder: (ctx) {
        return Container(
          decoration: BoxDecoration(
            color: Colors.white,
            borderRadius: BorderRadius.vertical(top: Radius.circular(28.r)),
          ),
          padding: EdgeInsets.fromLTRB(20.w, 14.h, 20.w, 28.h),
          child: Column(
            mainAxisSize: MainAxisSize.min,
            children: [
              Container(width: 44.w, height: 4.5.h, decoration: BoxDecoration(color: const Color(0xFFCBD5E1), borderRadius: BorderRadius.circular(10.r))),
              SizedBox(height: 16.h),
              CircleAvatar(
                radius: 36.r,
                backgroundImage: NetworkImage(teacher.avatar),
                onBackgroundImageError: (error, stackTrace) {},
                child: const Icon(Icons.person, color: Colors.blue),
              ),
              SizedBox(height: 10.h),
              Text(teacher.name, style: GoogleFonts.inter(fontSize: 18.sp, fontWeight: FontWeight.w900, color: const Color(0xFF0F172A))),
              Text('${teacher.teacherId} • ${teacher.subject}', style: GoogleFonts.inter(fontSize: 13.sp, color: const Color(0xFF64748B), fontWeight: FontWeight.w600)),
              SizedBox(height: 16.h),
              _detailRow(Icons.school_rounded, 'Qualification', teacher.qualification),
              _detailRow(Icons.history_rounded, 'Experience', teacher.experience),
              _detailRow(Icons.menu_book_rounded, 'Assigned Classes', teacher.classes),
              _detailRow(Icons.phone_rounded, 'Phone', teacher.phone),
              _detailRow(Icons.email_rounded, 'Email', teacher.email),
              SizedBox(height: 20.h),
              SizedBox(
                width: double.infinity,
                child: ElevatedButton.icon(
                  onPressed: () => Navigator.pop(ctx),
                  icon: const Icon(Icons.check_rounded, color: Colors.white),
                  label: Text('Close Profile', style: GoogleFonts.inter(fontWeight: FontWeight.w800, color: Colors.white)),
                  style: ElevatedButton.styleFrom(backgroundColor: const Color(0xFF1D4ED8), shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(14.r))),
                ),
              ),
            ],
          ),
        );
      },
    );
  }

  Widget _detailRow(IconData icon, String label, String value) {
    return Padding(
      padding: EdgeInsets.symmetric(vertical: 5.h),
      child: Row(
        children: [
          Icon(icon, size: 16.sp, color: const Color(0xFF1D4ED8)),
          SizedBox(width: 10.w),
          Text(label, style: GoogleFonts.inter(fontSize: 12.sp, color: const Color(0xFF64748B), fontWeight: FontWeight.w600)),
          const Spacer(),
          Text(value, style: GoogleFonts.inter(fontSize: 12.5.sp, fontWeight: FontWeight.w800, color: const Color(0xFF0F172A))),
        ],
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    final inst = widget.state.selectedInstitution;
    final filtered = _filteredTeachers;

    return Scaffold(
      backgroundColor: const Color(0xFFF4F7FD),
      body: Column(
        children: [
          // 1. Top Royal Navy App Bar matching Screen 6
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
                  TextButton(onPressed: _loadTeachers, child: const Text('Retry')),
                ],
              ),
            ),

          // 2. Main Scrollable Content
          Expanded(
            child: RefreshIndicator(
              onRefresh: widget.state.hasApiSession ? _loadTeachers : () async {},
              child: SingleChildScrollView(
                physics: const AlwaysScrollableScrollPhysics(parent: BouncingScrollPhysics()),
              padding: EdgeInsets.fromLTRB(16.w, 14.h, 16.w, 16.h),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  // Blue Teachers Hero Banner with 3D illustration
                  _animatedEntrance(
                    animation: _bannerAnim,
                    child: _buildTeachersHeroBanner(context),
                  ),

                  SizedBox(height: 14.h),

                  // 4 Metric Counter Cards (Total, Active, On Leave, Inactive)
                  _animatedEntrance(
                    animation: _metricsAnim,
                    child: _buildMetricCounterCards(),
                  ),

                  SizedBox(height: 14.h),

                  // Search Bar with Filter Icon
                  _animatedEntrance(
                    animation: _searchAnim,
                    child: _buildSearchBar(),
                  ),

                  SizedBox(height: 14.h),

                  // Filter Pills (All Teachers, Subject Wise, Class Wise)
                  _animatedEntrance(
                    animation: _filterAnim,
                    child: _buildFilterPills(),
                  ),

                  SizedBox(height: 14.h),

                  // Teachers Records List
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
                                Icon(Icons.person_search_rounded, size: 48.sp, color: const Color(0xFF94A3B8)),
                                SizedBox(height: 10.h),
                                Text(
                                  'No teachers found',
                                  style: GoogleFonts.inter(fontSize: 16.sp, fontWeight: FontWeight.w800, color: const Color(0xFF334155)),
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
                              final teacher = filtered[idx];
                              return _buildTeacherCard(teacher);
                            },
                          ),
                  ),

                  SizedBox(height: 16.h),
                ],
              ),
            ),
            ),
          ),

          // 3. Bottom Action Footer Bar: "48 Teachers" + "+ Add Teacher"
          _buildBottomActionBar(filtered.length),
        ],
      ),
    );
  }

  Widget _buildTopAppBar(BuildContext context, Institution inst) {
    return Container(
      width: double.infinity,
      decoration: const BoxDecoration(
        gradient: LinearGradient(
          colors: [Color(0xFF0A4495), Color(0xFF0E5EBA), Color(0xFF1368CD), Color(0xFF1D4ED8)],
          begin: Alignment.topLeft,
          end: Alignment.bottomRight,
        ),
        boxShadow: [
          BoxShadow(color: Color(0x330B53A8), blurRadius: 14, offset: Offset(0, 4)),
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
                child: Icon(Icons.menu_rounded, color: Colors.white, size: 26.sp),
              ),
            ),
          ),
          Expanded(
            child: Row(
              mainAxisAlignment: MainAxisAlignment.center,
              children: [
                Icon(Icons.account_balance_rounded, color: Colors.white, size: 20.sp),
                SizedBox(width: 8.w),
                Flexible(
                  child: Column(
                    mainAxisSize: MainAxisSize.min,
                    children: [
                      Text(
                        inst.name,
                        maxLines: 1,
                        overflow: TextOverflow.ellipsis,
                        style: GoogleFonts.inter(color: Colors.white, fontSize: 17.5.sp, fontWeight: FontWeight.w900, letterSpacing: 0.6),
                      ),
                      Text(
                        'Admin Panel',
                        style: GoogleFonts.inter(color: Colors.white.withValues(alpha: 0.88), fontSize: 11.5.sp, fontWeight: FontWeight.w500),
                      ),
                    ],
                  ),
                ),
              ],
            ),
          ),
          Material(
            color: Colors.transparent,
            child: InkWell(
              onTap: () {
                HapticFeedback.lightImpact();
                showModalBottomSheet(context: context, isScrollControlled: true, backgroundColor: Colors.transparent, builder: (ctx) => NotificationSheet(state: widget.state));
              },
              borderRadius: BorderRadius.circular(12.r),
              child: Padding(
                padding: EdgeInsets.all(6.w),
                child: Stack(
                  clipBehavior: Clip.none,
                  children: [
                    Icon(Icons.notifications_none_rounded, color: Colors.white, size: 24.sp),
                    Positioned(
                      right: 1,
                      top: 1,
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
            ),
          ),
        ],
      ),
    );
  }

  Widget _buildTeachersHeroBanner(BuildContext context) {
    return Container(
      width: double.infinity,
      constraints: BoxConstraints(minHeight: 110.h),
      padding: EdgeInsets.fromLTRB(16.w, 14.h, 14.w, 14.h),
      decoration: BoxDecoration(
        gradient: const LinearGradient(
          colors: [Color(0xFF0C56B8), Color(0xFF1368CD), Color(0xFF1D4ED8)],
          begin: Alignment.topLeft,
          end: Alignment.bottomRight,
        ),
        borderRadius: BorderRadius.circular(22.r),
        boxShadow: [
          BoxShadow(color: const Color(0xFF1D4ED8).withValues(alpha: 0.28), blurRadius: 14, offset: const Offset(0, 6)),
        ],
      ),
      child: Row(
        children: [
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              mainAxisSize: MainAxisSize.min,
              children: [
                Text(
                  'Teachers',
                  style: GoogleFonts.inter(color: Colors.white, fontSize: 22.sp, fontWeight: FontWeight.w900, letterSpacing: 0.3),
                ),
                SizedBox(height: 3.h),
                Text(
                  'Manage teacher details, subjects and assignments',
                  style: GoogleFonts.inter(color: const Color(0xFFE0F2FE), fontSize: 12.sp, fontWeight: FontWeight.w500),
                ),
              ],
            ),
          ),
          SizedBox(
            width: 80.w,
            height: 60.h,
            child: Stack(
              alignment: Alignment.centerRight,
              children: [
                Positioned(
                  right: 20.w,
                  child: CircleAvatar(
                    radius: 20.r,
                    backgroundImage: const NetworkImage('https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?w=250&auto=format&fit=crop&q=80'),
                    onBackgroundImageError: (error, stackTrace) {},
                  ),
                ),
                Positioned(
                  right: 0,
                  child: CircleAvatar(
                    radius: 22.r,
                    backgroundImage: const NetworkImage('https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=250&auto=format&fit=crop&q=80'),
                    onBackgroundImageError: (error, stackTrace) {},
                  ),
                ),
              ],
            ),
          ),
        ],
      ),
    );
  }

  Widget _buildMetricCounterCards() {
    final total = _isLiveLoaded ? _teachers.length : 48;
    final active = _isLiveLoaded
        ? _teachers.where((t) => t.status.toLowerCase() == 'active').length
        : 46;
    final onLeave = _isLiveLoaded
        ? _teachers.where((t) => t.status.toLowerCase().contains('leave')).length
        : 2;
    final inactive = _isLiveLoaded
        ? _teachers.where((t) => t.status.toLowerCase() == 'inactive').length
        : 0;
    return Row(
      children: [
        _metricCard(label: 'Total', count: '$total', color: const Color(0xFF0284C7), bgColor: const Color(0xFFE0F2FE)),
        SizedBox(width: 8.w),
        _metricCard(label: 'Active', count: '$active', color: const Color(0xFF16A34A), bgColor: const Color(0xFFDCFCE7)),
        SizedBox(width: 8.w),
        _metricCard(label: 'On Leave', count: '$onLeave', color: const Color(0xFFD97706), bgColor: const Color(0xFFFEF3C7)),
        SizedBox(width: 8.w),
        _metricCard(label: 'Inactive', count: '$inactive', color: const Color(0xFF64748B), bgColor: const Color(0xFFF1F5F9)),
      ],
    );
  }

  Widget _metricCard({required String label, required String count, required Color color, required Color bgColor}) {
    return Expanded(
      child: Container(
        padding: EdgeInsets.symmetric(horizontal: 6.w, vertical: 8.h),
        decoration: BoxDecoration(
          color: Colors.white,
          borderRadius: BorderRadius.circular(16.r),
          border: Border.all(color: const Color(0xFFE2E8F0)),
          boxShadow: [
            BoxShadow(color: const Color(0xFF0F172A).withValues(alpha: 0.03), blurRadius: 8, offset: const Offset(0, 2)),
          ],
        ),
        child: FittedBox(
          fit: BoxFit.scaleDown,
          child: Column(
            children: [
              Text(label, style: GoogleFonts.inter(fontSize: 11.sp, color: const Color(0xFF64748B), fontWeight: FontWeight.w600)),
              SizedBox(height: 2.h),
              Text(count, style: GoogleFonts.inter(fontSize: 16.sp, fontWeight: FontWeight.w900, color: color)),
            ],
          ),
        ),
      ),
    );
  }

  Widget _buildSearchBar() {
    return Container(
      decoration: BoxDecoration(
        color: Colors.white,
        borderRadius: BorderRadius.circular(16.r),
        border: Border.all(color: const Color(0xFFE2E8F0), width: 1.2),
        boxShadow: [
          BoxShadow(color: const Color(0xFF0F172A).withValues(alpha: 0.04), blurRadius: 10, offset: const Offset(0, 3)),
        ],
      ),
      padding: EdgeInsets.symmetric(horizontal: 14.w, vertical: 2.h),
      child: Row(
        children: [
          Icon(Icons.search_rounded, color: const Color(0xFF64748B), size: 22.sp),
          SizedBox(width: 10.w),
          Expanded(
            child: TextField(
              controller: _searchController,
              onChanged: (_) => setState(() {}),
              style: GoogleFonts.inter(fontSize: 13.5.sp, fontWeight: FontWeight.w600, color: const Color(0xFF0F172A)),
              decoration: InputDecoration(
                hintText: 'Search teacher by name or ID...',
                hintStyle: GoogleFonts.inter(fontSize: 13.sp, color: const Color(0xFF94A3B8), fontWeight: FontWeight.w500),
                border: InputBorder.none,
                isDense: true,
                contentPadding: EdgeInsets.symmetric(vertical: 10.h),
              ),
            ),
          ),
          if (_searchController.text.isNotEmpty)
            GestureDetector(
              onTap: () {
                _searchController.clear();
                setState(() {});
              },
              child: Icon(Icons.clear_rounded, color: const Color(0xFF94A3B8), size: 20.sp),
            ),
        ],
      ),
    );
  }

  Widget _buildFilterPills() {
    return SingleChildScrollView(
      scrollDirection: Axis.horizontal,
      physics: const BouncingScrollPhysics(),
      child: Row(
        children: [
          _filterPill('All Teachers'),
          SizedBox(width: 8.w),
          _filterPill('Subject Wise'),
          SizedBox(width: 8.w),
          _filterPill('Class Wise'),
        ],
      ),
    );
  }

  Widget _filterPill(String title) {
    final isSelected = _activeTabFilter == title;
    return BouncyTouchCard(
      onTap: () {
        HapticFeedback.lightImpact();
        setState(() => _activeTabFilter = title);
      },
      child: AnimatedContainer(
        duration: const Duration(milliseconds: 200),
        padding: EdgeInsets.symmetric(horizontal: 16.w, vertical: 8.h),
        decoration: BoxDecoration(
          gradient: isSelected
              ? const LinearGradient(colors: [Color(0xFF0C56B8), Color(0xFF1D4ED8)], begin: Alignment.centerLeft, end: Alignment.centerRight)
              : null,
          color: isSelected ? null : Colors.white,
          borderRadius: BorderRadius.circular(20.r),
          border: Border.all(color: isSelected ? Colors.transparent : const Color(0xFFCBD5E1), width: 1.2),
          boxShadow: isSelected
              ? [BoxShadow(color: const Color(0xFF1D4ED8).withValues(alpha: 0.28), blurRadius: 8, offset: const Offset(0, 3))]
              : null,
        ),
        child: Text(
          title,
          style: GoogleFonts.inter(fontSize: 12.sp, fontWeight: isSelected ? FontWeight.w800 : FontWeight.w600, color: isSelected ? Colors.white : const Color(0xFF475569)),
        ),
      ),
    );
  }

  Widget _buildTeacherCard(AdminTeacherItem teacher) {
    final isChecked = _selectedTeacherIds.contains(teacher.id);

    return BouncyTouchCard(
      onTap: () {
        HapticFeedback.lightImpact();
        _showTeacherDetail(teacher);
      },
      child: Container(
        padding: EdgeInsets.symmetric(horizontal: 12.w, vertical: 11.h),
        decoration: BoxDecoration(
          color: Colors.white,
          borderRadius: BorderRadius.circular(18.r),
          border: Border.all(
            color: isChecked ? const Color(0xFF1D4ED8).withValues(alpha: 0.45) : const Color(0xFFE2E8F0),
            width: isChecked ? 1.4 : 1.0,
          ),
          boxShadow: [
            BoxShadow(color: const Color(0xFF0F172A).withValues(alpha: 0.03), blurRadius: 8, offset: const Offset(0, 2)),
          ],
        ),
        child: Row(
          children: [
            // Checkbox
            GestureDetector(
              onTap: () {
                HapticFeedback.selectionClick();
                setState(() {
                  if (isChecked) {
                    _selectedTeacherIds.remove(teacher.id);
                  } else {
                    _selectedTeacherIds.add(teacher.id);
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
                    border: Border.all(color: isChecked ? const Color(0xFF1D4ED8) : const Color(0xFF94A3B8), width: 1.5),
                  ),
                  child: isChecked ? const Center(child: Icon(Icons.check_rounded, color: Colors.white, size: 14)) : null,
                ),
              ),
            ),

            // Teacher Avatar
            CircleAvatar(
              radius: 20.r,
              backgroundImage: NetworkImage(teacher.avatar),
              onBackgroundImageError: (error, stackTrace) {},
              child: const Icon(Icons.person, color: Colors.blue),
            ),
            SizedBox(width: 10.w),

            // Teacher Details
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
                          teacher.name,
                          style: GoogleFonts.inter(fontSize: 14.5.sp, fontWeight: FontWeight.w800, color: const Color(0xFF0F172A)),
                        ),
                        SizedBox(width: 6.w),
                        Container(
                          padding: EdgeInsets.symmetric(horizontal: 6.w, vertical: 2.h),
                          decoration: BoxDecoration(color: const Color(0xFFEBF4FF), borderRadius: BorderRadius.circular(6.r)),
                          child: Text(
                            teacher.teacherId,
                            style: GoogleFonts.inter(fontSize: 10.sp, fontWeight: FontWeight.w700, color: const Color(0xFF1D4ED8)),
                          ),
                        ),
                      ],
                    ),
                  ),
                  SizedBox(height: 3.h),
                  Row(
                    children: [
                      Flexible(
                        child: Container(
                          padding: EdgeInsets.symmetric(horizontal: 6.w, vertical: 1.5.h),
                          decoration: BoxDecoration(color: const Color(0xFFF1F5F9), borderRadius: BorderRadius.circular(4.r)),
                          child: Text(
                            teacher.subject,
                            maxLines: 1,
                            overflow: TextOverflow.ellipsis,
                            style: GoogleFonts.inter(fontSize: 10.5.sp, color: const Color(0xFF2563EB), fontWeight: FontWeight.w700),
                          ),
                        ),
                      ),
                      SizedBox(width: 6.w),
                      Expanded(
                        child: Text(
                          teacher.classes,
                          maxLines: 1,
                          overflow: TextOverflow.ellipsis,
                          style: GoogleFonts.inter(fontSize: 11.sp, color: const Color(0xFF64748B), fontWeight: FontWeight.w500),
                        ),
                      ),
                    ],
                  ),
                ],
              ),
            ),

            // Status Pill + Arrow
            Row(
              mainAxisSize: MainAxisSize.min,
              children: [
                Container(
                  padding: EdgeInsets.symmetric(horizontal: 8.w, vertical: 3.h),
                  decoration: BoxDecoration(
                    color: teacher.status == 'Active' ? const Color(0xFFDCFCE7) : const Color(0xFFFEF3C7),
                    borderRadius: BorderRadius.circular(12.r),
                  ),
                  child: Row(
                    mainAxisSize: MainAxisSize.min,
                    children: [
                      Container(
                        width: 5.w,
                        height: 5.w,
                        decoration: BoxDecoration(
                          color: teacher.status == 'Active' ? const Color(0xFF16A34A) : const Color(0xFFD97706),
                          shape: BoxShape.circle,
                        ),
                      ),
                      SizedBox(width: 4.w),
                      Text(
                        teacher.status,
                        style: GoogleFonts.inter(
                          fontSize: 10.sp,
                          fontWeight: FontWeight.w800,
                          color: teacher.status == 'Active' ? const Color(0xFF16A34A) : const Color(0xFFD97706),
                        ),
                      ),
                    ],
                  ),
                ),
                SizedBox(width: 6.w),
                Icon(Icons.arrow_forward_ios_rounded, size: 12.sp, color: const Color(0xFF94A3B8)),
              ],
            ),
          ],
        ),
      ),
    );
  }

  Widget _buildBottomActionBar(int count) {
    return Container(
      width: double.infinity,
      decoration: BoxDecoration(
        color: Colors.white,
        border: const Border(top: BorderSide(color: Color(0xFFE2E8F0), width: 1)),
        boxShadow: [
          BoxShadow(color: const Color(0xFF0F172A).withValues(alpha: 0.05), blurRadius: 10, offset: const Offset(0, -3)),
        ],
      ),
      padding: EdgeInsets.symmetric(horizontal: 18.w, vertical: 10.h),
      child: SafeArea(
        top: false,
        child: Row(
          mainAxisAlignment: MainAxisAlignment.spaceBetween,
          children: [
            Flexible(
              child: Text(
                '$count Teachers',
                style: GoogleFonts.inter(fontSize: 14.5.sp, fontWeight: FontWeight.w900, color: const Color(0xFF0F172A)),
              ),
            ),
            ElevatedButton.icon(
              onPressed: _showAddTeacherModal,
              icon: const Icon(Icons.add_rounded, color: Colors.white, size: 18),
              label: Text(
                'Add Teacher',
                style: GoogleFonts.inter(fontSize: 13.sp, fontWeight: FontWeight.w800, color: Colors.white),
              ),
              style: ElevatedButton.styleFrom(
                backgroundColor: const Color(0xFF1D4ED8),
                padding: EdgeInsets.symmetric(horizontal: 18.w, vertical: 10.h),
                shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(20.r)),
                elevation: 0,
              ),
            ),
          ],
        ),
      ),
    );
  }
}

