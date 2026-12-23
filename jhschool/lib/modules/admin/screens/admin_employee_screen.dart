import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:flutter_screenutil/flutter_screenutil.dart';
import 'package:google_fonts/google_fonts.dart';
import 'package:jhschool/state/app_state.dart';

class AdminEmployeeScreen extends StatefulWidget {
  final AppState state;

  const AdminEmployeeScreen({super.key, required this.state});

  @override
  State<AdminEmployeeScreen> createState() => _AdminEmployeeScreenState();
}

class _AdminEmployeeScreenState extends State<AdminEmployeeScreen> {
  int _activeSection = 0; // 0: Staff Directory, 1: Staff Duties
  int _selectedDept = 0; // 0: All, 1: Teaching, 2: Admin, 3: Support, 4: Transport
  bool _apiLoaded = false;
  bool _dutiesEnabled = true;
  bool _canToggleDuties = false;
  int _dutySubTab = 0; // 0: Tasks, 1: Term Roster, 2: Daily Checklist, 3: Caretakers
  bool _workbookBusy = false;
  Map<String, dynamic> _workbook = const {};
  List<Map<String, dynamic>> _duties = [
    {
      'id': 'DUTY-SAMPLE-1',
      'employeeId': 'EMP-T01',
      'employeeName': 'Mohamed Rafiq',
      'title': 'Morning Assembly Supervision',
      'dutyType': 'Morning Assembly',
      'priority': 'High',
      'dueDate': 'Today',
      'timeSlot': '08:15 AM - 08:45 AM',
      'description': 'Coordinate student line-up and morning announcements.',
      'status': 'Pending',
      'assignedBy': 'Super Admin',
    },
  ];
  List<Map<String, dynamic>> _dutyEmployees = [];

  List<Map<String, dynamic>> _employees = [
    {
      'id': 'EMP-T01',
      'name': 'Mohamed Rafiq',
      'dept': 'Teaching',
      'role': 'Senior Math Faculty',
      'phone': '+91 98421 99881',
      'joinDate': '12 Jun 2018',
      'status': 'Active',
      'payroll': 'Paid',
      'avatar': 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=150',
    },
    {
      'id': 'EMP-A02',
      'name': 'Aisha Parveen',
      'dept': 'Teaching',
      'role': 'Head of English Dept',
      'phone': '+91 98765 22334',
      'joinDate': '15 Jul 2019',
      'status': 'Active',
      'payroll': 'Paid',
      'avatar': 'https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?w=150',
    },
    {
      'id': 'EMP-M03',
      'name': 'Dr. Basheer Ahmed',
      'dept': 'Admin',
      'role': 'Super Admin & Director',
      'phone': '+91 98400 12345',
      'joinDate': '01 Jan 2015',
      'status': 'Active',
      'payroll': 'Paid',
      'avatar': 'https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?w=150',
    },
    {
      'id': 'EMP-F04',
      'name': 'Farhana Begum',
      'dept': 'Admin',
      'role': 'Chief Accountant',
      'phone': '+91 94432 88771',
      'joinDate': '10 Mar 2020',
      'status': 'Active',
      'payroll': 'Paid',
      'avatar': 'https://images.unsplash.com/photo-1580489944761-15a19d654956?w=150',
    },
    {
      'id': 'EMP-S05',
      'name': 'Abdul Kareem',
      'dept': 'Teaching',
      'role': 'Science Faculty',
      'phone': '+91 99944 55443',
      'joinDate': '01 Aug 2021',
      'status': 'On Leave',
      'payroll': 'Processing',
      'avatar': 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=150',
    },
    {
      'id': 'EMP-TR06',
      'name': 'Murugan S',
      'dept': 'Transport',
      'role': 'Senior Bus Fleet Driver',
      'phone': '+91 98421 77665',
      'joinDate': '05 Nov 2017',
      'status': 'Active',
      'payroll': 'Paid',
      'avatar': 'https://images.unsplash.com/photo-1522075469751-3a6694fb2f61?w=150',
    },
  ];

  @override
  void initState() {
    super.initState();
    _loadLiveEmployees();
    _loadLiveDuties();
  }

  Future<void> _loadLiveDuties() async {
    if (!widget.state.hasApiSession) return;
    try {
      final data = await widget.state.adminService.fetchStaffDutiesBootstrap(
        branchId: widget.state.activeBranchId,
      );
      if (!mounted) return;
      setState(() {
        _dutiesEnabled = data['enabled'] != false;
        _canToggleDuties = data['canToggleFeature'] == true || widget.state.isSuperAdmin;
        _duties = ((data['duties'] as List?) ?? const [])
            .whereType<Map<String, dynamic>>()
            .toList();
        _dutyEmployees = ((data['employees'] as List?) ?? const [])
            .whereType<Map<String, dynamic>>()
            .toList();
        _workbook = (data['workbook'] as Map<String, dynamic>?) ?? const {};
      });
    } catch (_) {}
  }

  Future<void> _loadTerm2Template() async {
    setState(() => _workbookBusy = true);
    try {
      final branchId = widget.state.activeBranchId == 'all'
          ? ((_workbook['branchId'] ?? '1').toString())
          : widget.state.activeBranchId;
      final res = await widget.state.adminService.loadStaffDutyTemplate(branchId: branchId);
      if (!mounted) return;
      setState(() {
        _workbook = (res['workbook'] as Map<String, dynamic>?) ?? _workbook;
        _workbookBusy = false;
      });
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(content: Text('Term 2 Staff Duty & Caretaker Template loaded!'), backgroundColor: Color(0xFF16A34A)),
      );
    } catch (e) {
      if (!mounted) return;
      setState(() => _workbookBusy = false);
      ScaffoldMessenger.of(context).showSnackBar(SnackBar(content: Text('Failed to load template: $e')));
    }
  }

  Future<void> _updateDailyChecklist({
    required String section,
    String itemKey = '',
    String status = 'Done',
    bool? signed,
  }) async {
    setState(() => _workbookBusy = true);
    try {
      final branchId = widget.state.activeBranchId == 'all'
          ? ((_workbook['branchId'] ?? '1').toString())
          : widget.state.activeBranchId;
      final payload = <String, dynamic>{
        'branchId': branchId,
        'section': section,
        'status': status,
      };
      if (itemKey.isNotEmpty) payload['itemKey'] = itemKey;
      if (signed != null) payload['signed'] = signed;
      final res = await widget.state.adminService.updateStaffDutyDailyLog(payload);
      if (!mounted) return;
      setState(() {
        _workbook = {
          ..._workbook,
          'dailyLog': res['dailyLog'],
        };
        _workbookBusy = false;
      });
    } catch (e) {
      if (!mounted) return;
      setState(() => _workbookBusy = false);
      ScaffoldMessenger.of(context).showSnackBar(SnackBar(content: Text('Checklist update failed: $e')));
    }
  }

  Future<void> _toggleDutiesFeature(bool next) async {
    if (!widget.state.isSuperAdmin) return;
    if (widget.state.hasApiSession) {
      try {
        await widget.state.adminService.setStaffDutiesEnabled(next);
        await _loadLiveDuties();
      } catch (e) {
        if (!mounted) return;
        ScaffoldMessenger.of(context).showSnackBar(
          SnackBar(content: Text('Failed to update Staff Duties: $e')),
        );
        return;
      }
    } else {
      setState(() => _dutiesEnabled = next);
    }
    if (!mounted) return;
    ScaffoldMessenger.of(context).showSnackBar(
      SnackBar(
        content: Text(next ? 'Staff Duties feature enabled by Super Admin' : 'Staff Duties feature disabled by Super Admin'),
        behavior: SnackBarBehavior.floating,
      ),
    );
  }

  Future<void> _cycleDutyStatus(Map<String, dynamic> duty) async {
    final cur = (duty['status'] ?? 'Pending').toString();
    final next = cur == 'Pending'
        ? 'In Progress'
        : (cur == 'In Progress' ? 'Completed' : 'Pending');
    if (widget.state.hasApiSession) {
      try {
        await widget.state.adminService.updateStaffDuty(
          (duty['id'] ?? '').toString(),
          {'status': next},
        );
      } catch (e) {
        if (!mounted) return;
        ScaffoldMessenger.of(context).showSnackBar(SnackBar(content: Text('Error: $e')));
        return;
      }
    }
    if (!mounted) return;
    setState(() => duty['status'] = next);
  }

  Future<void> _deleteDuty(Map<String, dynamic> duty) async {
    final id = (duty['id'] ?? '').toString();
    if (widget.state.hasApiSession) {
      try {
        await widget.state.adminService.deleteStaffDuty(id);
      } catch (e) {
        if (!mounted) return;
        ScaffoldMessenger.of(context).showSnackBar(SnackBar(content: Text('Error: $e')));
        return;
      }
    }
    if (!mounted) return;
    setState(() => _duties.removeWhere((d) => (d['id'] ?? '').toString() == id));
  }

  Future<void> _loadLiveEmployees() async {
    if (!widget.state.hasApiSession) return;
    try {
      final boot = await widget.state.adminService.fetchEmployeesBootstrap(
        branchId: widget.state.activeBranchId,
      );
      if (!mounted || boot.allEmployees.isEmpty) return;
      setState(() {
        _apiLoaded = true;
        _employees = boot.allEmployees.map((e) {
          final subj = e.subject.toLowerCase();
          final dept = subj.contains('admin')
              ? 'Admin'
              : subj.contains('transport') || subj.contains('driver')
                  ? 'Transport'
                  : subj.contains('support')
                      ? 'Support'
                      : 'Teaching';
          return <String, dynamic>{
            'id': e.teacherId.isNotEmpty ? e.teacherId : e.id,
            'name': e.name,
            'dept': dept,
            'role': e.subject,
            'phone': e.phone,
            'joinDate': e.experience,
            'status': e.status,
            'payroll': 'Paid',
            'avatar': e.avatar,
          };
        }).toList();
      });
    } catch (_) {}
  }

  @override
  Widget build(BuildContext context) {
    final totalCnt = _apiLoaded ? _employees.length : 78;
    final teachCnt = _apiLoaded ? _employees.where((e) => e['dept'] == 'Teaching').length : 48;
    final adminCnt = _apiLoaded ? _employees.where((e) => e['dept'] == 'Admin').length : 12;
    final supportCnt = _apiLoaded ? _employees.where((e) => e['dept'] == 'Support').length : 10;
    final transportCnt = _apiLoaded ? _employees.where((e) => e['dept'] == 'Transport').length : 8;
    final depts = [
      'All ($totalCnt)',
      'Teaching ($teachCnt)',
      'Admin ($adminCnt)',
      'Support ($supportCnt)',
      'Transport ($transportCnt)',
    ];
    final filtered = _employees.where((e) {
      if (_selectedDept == 1) return e['dept'] == 'Teaching';
      if (_selectedDept == 2) return e['dept'] == 'Admin';
      if (_selectedDept == 3) return e['dept'] == 'Support';
      if (_selectedDept == 4) return e['dept'] == 'Transport';
      return true;
    }).toList();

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
                    _buildSectionToggle(),
                    SizedBox(height: 14.h),
                    if (_activeSection == 0) ...[
                      _buildMetricsOverview(),
                      SizedBox(height: 14.h),
                      SingleChildScrollView(
                        scrollDirection: Axis.horizontal,
                        physics: const BouncingScrollPhysics(),
                        child: Row(
                          children: List.generate(depts.length, (idx) {
                            final isSelected = _selectedDept == idx;
                            return Padding(
                              padding: EdgeInsets.only(right: 8.w),
                              child: GestureDetector(
                                onTap: () {
                                  HapticFeedback.selectionClick();
                                  setState(() => _selectedDept = idx);
                                },
                                child: Container(
                                  padding: EdgeInsets.symmetric(horizontal: 12.w, vertical: 8.h),
                                  decoration: BoxDecoration(
                                    color: isSelected ? const Color(0xFF1D4ED8) : Colors.white,
                                    borderRadius: BorderRadius.circular(12.r),
                                    border: Border.all(color: isSelected ? const Color(0xFF1D4ED8) : const Color(0xFFCBD5E1)),
                                  ),
                                  child: Text(
                                    depts[idx],
                                    style: GoogleFonts.inter(
                                      fontSize: 11.5.sp,
                                      fontWeight: isSelected ? FontWeight.w800 : FontWeight.w600,
                                      color: isSelected ? Colors.white : const Color(0xFF475569),
                                    ),
                                  ),
                                ),
                              ),
                            );
                          }),
                        ),
                      ),
                      SizedBox(height: 14.h),
                      Row(
                        mainAxisAlignment: MainAxisAlignment.spaceBetween,
                        children: [
                          Flexible(
                            child: Text(
                              'Staff Members (${filtered.length})',
                              style: GoogleFonts.inter(fontSize: 15.sp, fontWeight: FontWeight.w800, color: const Color(0xFF0F172A)),
                            ),
                          ),
                          Text(
                            'Payroll May 2026',
                            style: GoogleFonts.inter(fontSize: 11.5.sp, fontWeight: FontWeight.w600, color: const Color(0xFF059669)),
                          ),
                        ],
                      ),
                      SizedBox(height: 10.h),
                      ...filtered.map((e) => _buildEmployeeCard(e)),
                    ] else ...[
                      _buildStaffDutiesSection(),
                    ],
                    SizedBox(height: 24.h),
                  ],
                ),
              ),
            ),
          ],
        ),
      ),
      floatingActionButton: FloatingActionButton.extended(
        onPressed: _activeSection == 1
            ? (_dutiesEnabled ? () => _showAssignDutyModal(context) : null)
            : () => _showAddEmployeeModal(context),
        backgroundColor: (_activeSection == 1 && !_dutiesEnabled)
            ? const Color(0xFF94A3B8)
            : const Color(0xFF1D4ED8),
        foregroundColor: Colors.white,
        icon: Icon(_activeSection == 1 ? Icons.assignment_add : Icons.person_add_alt_1_rounded),
        label: Text(
          _activeSection == 1 ? 'Assign Duty' : 'Add Employee',
          style: GoogleFonts.inter(fontWeight: FontWeight.w800, fontSize: 13.sp),
        ),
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
                  'Employee Management',
                  style: GoogleFonts.inter(fontSize: 18.sp, fontWeight: FontWeight.w800, color: Colors.white),
                ),
                Text(
                  'Teachers, Admin & Campus Support Staff',
                  style: GoogleFonts.inter(fontSize: 11.5.sp, color: Colors.white.withValues(alpha: 0.85)),
                ),
              ],
            ),
          ),
          IconButton(
            onPressed: () => _showAddEmployeeModal(context),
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
        Expanded(child: _metricCard('Total Staff', '78', Icons.badge_rounded, const Color(0xFF1D4ED8))),
        SizedBox(width: 8.w),
        Expanded(child: _metricCard('Teaching', '48', Icons.school_rounded, const Color(0xFF059669))),
        SizedBox(width: 8.w),
        Expanded(child: _metricCard('Admin', '12', Icons.admin_panel_settings_rounded, const Color(0xFF7C3AED))),
        SizedBox(width: 8.w),
        Expanded(child: _metricCard('Support', '18', Icons.engineering_rounded, const Color(0xFFD97706))),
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
              style: GoogleFonts.inter(fontSize: 16.sp, fontWeight: FontWeight.w900, color: const Color(0xFF0F172A)),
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

  Widget _buildEmployeeCard(Map<String, dynamic> e) {
    final bool isActive = e['status'] == 'Active';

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
        children: [
          Row(
            children: [
              CircleAvatar(
                radius: 22.r,
                backgroundImage: NetworkImage(e['avatar']),
                onBackgroundImageError: (exception, stackTrace) {},
                child: const Icon(Icons.person, color: Colors.blue),
              ),
              SizedBox(width: 12.w),
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Row(
                      mainAxisAlignment: MainAxisAlignment.spaceBetween,
                      children: [
                        Flexible(
                          child: Text(
                            e['name'],
                            style: GoogleFonts.inter(fontSize: 14.5.sp, fontWeight: FontWeight.w800, color: const Color(0xFF0F172A)),
                          ),
                        ),
                        Container(
                          padding: EdgeInsets.symmetric(horizontal: 7.w, vertical: 2.h),
                          decoration: BoxDecoration(
                            color: isActive ? const Color(0xFFDCFCE7) : const Color(0xFFFEF3C7),
                            borderRadius: BorderRadius.circular(6.r),
                          ),
                          child: Text(
                            e['status'],
                            style: GoogleFonts.inter(
                              fontSize: 9.5.sp,
                              fontWeight: FontWeight.w800,
                              color: isActive ? const Color(0xFF15803D) : const Color(0xFFB45309),
                            ),
                          ),
                        ),
                      ],
                    ),
                    SizedBox(height: 2.h),
                    Text(
                      '${e['role']}  •  ${e['id']}',
                      style: GoogleFonts.inter(fontSize: 11.5.sp, color: const Color(0xFF1D4ED8), fontWeight: FontWeight.w700),
                    ),
                  ],
                ),
              ),
            ],
          ),
          SizedBox(height: 10.h),
          Container(
            padding: EdgeInsets.symmetric(horizontal: 10.w, vertical: 8.h),
            decoration: BoxDecoration(color: const Color(0xFFF8FAFC), borderRadius: BorderRadius.circular(10.r)),
            child: Row(
              mainAxisAlignment: MainAxisAlignment.spaceBetween,
              children: [
                Expanded(
                  child: Row(
                    children: [
                      Icon(Icons.calendar_today_outlined, size: 13.sp, color: const Color(0xFF64748B)),
                      SizedBox(width: 4.w),
                      Flexible(
                        child: Text(
                          'Joined: ${e['joinDate']}',
                          maxLines: 1,
                          overflow: TextOverflow.ellipsis,
                          style: GoogleFonts.inter(fontSize: 11.sp, color: const Color(0xFF475569)),
                        ),
                      ),
                    ],
                  ),
                ),
                SizedBox(width: 8.w),
                Row(
                  children: [
                    Icon(Icons.payment_rounded, size: 13.sp, color: const Color(0xFF059669)),
                    SizedBox(width: 4.w),
                    Text('Payroll: ${e['payroll']}', style: GoogleFonts.inter(fontSize: 11.sp, fontWeight: FontWeight.w700, color: const Color(0xFF059669))),
                  ],
                ),
              ],
            ),
          ),
          SizedBox(height: 10.h),
          Row(
            mainAxisAlignment: MainAxisAlignment.spaceBetween,
            children: [
              Expanded(
                child: Text(
                  e['phone'],
                  maxLines: 1,
                  overflow: TextOverflow.ellipsis,
                  style: GoogleFonts.inter(fontSize: 11.5.sp, fontWeight: FontWeight.w700, color: const Color(0xFF475569)),
                ),
              ),
              SizedBox(width: 8.w),
              Row(
                children: [
                  OutlinedButton(
                    style: OutlinedButton.styleFrom(
                      padding: EdgeInsets.symmetric(horizontal: 10.w, vertical: 5.h),
                      shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(8.r)),
                      side: const BorderSide(color: Color(0xFFCBD5E1)),
                    ),
                    onPressed: () {},
                    child: Text('Profile', style: GoogleFonts.inter(fontSize: 11.sp, fontWeight: FontWeight.w700, color: const Color(0xFF334155))),
                  ),
                  SizedBox(width: 8.w),
                  ElevatedButton(
                    style: ElevatedButton.styleFrom(
                      backgroundColor: const Color(0xFF1D4ED8),
                      foregroundColor: Colors.white,
                      padding: EdgeInsets.symmetric(horizontal: 12.w, vertical: 5.h),
                      elevation: 0,
                      shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(8.r)),
                    ),
                    onPressed: () {
                      ScaffoldMessenger.of(context).showSnackBar(
                        SnackBar(content: Text('Payroll details for ${e['name']}'), behavior: SnackBarBehavior.floating),
                      );
                    },
                    child: Text('Salary Slip', style: GoogleFonts.inter(fontSize: 11.sp, fontWeight: FontWeight.w800)),
                  ),
                ],
              ),
            ],
          ),
        ],
      ),
    );
  }

  void _showAddEmployeeModal(BuildContext context) {
    showModalBottomSheet(
      context: context,
      isScrollControlled: true,
      backgroundColor: Colors.transparent,
      builder: (ctx) => Container(
        padding: EdgeInsets.fromLTRB(20.w, 18.h, 20.w, 24.h + MediaQuery.of(ctx).viewInsets.bottom),
        decoration: BoxDecoration(
          color: Colors.white,
          borderRadius: BorderRadius.vertical(top: Radius.circular(26.r)),
        ),
        child: SingleChildScrollView(
          child: Column(
            mainAxisSize: MainAxisSize.min,
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Center(
                child: Container(
                  width: 40.w,
                  height: 4.h,
                  decoration: BoxDecoration(color: const Color(0xFFCBD5E1), borderRadius: BorderRadius.circular(10.r)),
                ),
              ),
              SizedBox(height: 16.h),
              Text(
                'Register New Staff Member',
                style: GoogleFonts.inter(fontSize: 18.sp, fontWeight: FontWeight.w900, color: const Color(0xFF0F172A)),
              ),
              SizedBox(height: 16.h),
              _formField('Employee Full Name', 'e.g. Mrs. Khadija Begum'),
              SizedBox(height: 10.h),
              _formField('Department (Teaching / Admin / Support)', 'e.g. Teaching'),
              SizedBox(height: 10.h),
              _formField('Designation / Role', 'e.g. Mathematics Teacher'),
              SizedBox(height: 10.h),
              _formField('Contact Phone Number', 'e.g. +91 98765 00112'),
              SizedBox(height: 10.h),
              _formField('Monthly Basic Salary (₹)', 'e.g. 35,000'),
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
                      const SnackBar(content: Text('Employee registered successfully!'), behavior: SnackBarBehavior.floating),
                    );
                  },
                  child: Text('Save Employee Record', style: GoogleFonts.inter(fontSize: 14.sp, fontWeight: FontWeight.w800)),
                ),
              ),
            ],
          ),
        ),
      ),
    );
  }

  Widget _buildSectionToggle() {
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
              onTap: () => setState(() => _activeSection = 0),
              child: Container(
                padding: EdgeInsets.symmetric(vertical: 9.h),
                decoration: BoxDecoration(
                  color: _activeSection == 0 ? const Color(0xFF1D4ED8) : Colors.transparent,
                  borderRadius: BorderRadius.circular(10.r),
                ),
                child: Center(
                  child: Text(
                    'Staff Directory',
                    style: GoogleFonts.inter(
                      fontSize: 12.5.sp,
                      fontWeight: FontWeight.w800,
                      color: _activeSection == 0 ? Colors.white : const Color(0xFF475569),
                    ),
                  ),
                ),
              ),
            ),
          ),
          Expanded(
            child: GestureDetector(
              onTap: () {
                setState(() => _activeSection = 1);
                _loadLiveDuties();
              },
              child: Container(
                padding: EdgeInsets.symmetric(vertical: 9.h),
                decoration: BoxDecoration(
                  color: _activeSection == 1 ? const Color(0xFF1D4ED8) : Colors.transparent,
                  borderRadius: BorderRadius.circular(10.r),
                ),
                child: Center(
                  child: Text(
                    'Staff Duties',
                    style: GoogleFonts.inter(
                      fontSize: 12.5.sp,
                      fontWeight: FontWeight.w800,
                      color: _activeSection == 1 ? Colors.white : const Color(0xFF475569),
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

  Widget _buildStaffDutiesSection() {
    final isOwner = widget.state.isSuperAdmin || _canToggleDuties;
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Container(
          padding: EdgeInsets.all(14.w),
          decoration: BoxDecoration(
            color: _dutiesEnabled ? const Color(0xFFECFDF5) : const Color(0xFFFEF2F2),
            borderRadius: BorderRadius.circular(16.r),
            border: Border.all(
              color: _dutiesEnabled ? const Color(0xFFA7F3D0) : const Color(0xFFFECACA),
            ),
          ),
          child: Row(
            children: [
              Icon(
                _dutiesEnabled ? Icons.verified_user_rounded : Icons.lock_outline_rounded,
                color: _dutiesEnabled ? const Color(0xFF059669) : const Color(0xFFDC2626),
                size: 22.sp,
              ),
              SizedBox(width: 10.w),
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(
                      _dutiesEnabled ? 'Staff Duties Enabled' : 'Staff Duties Disabled',
                      style: GoogleFonts.inter(fontSize: 13.5.sp, fontWeight: FontWeight.w800, color: const Color(0xFF0F172A)),
                    ),
                    Text(
                      isOwner
                          ? 'Super Admin control: toggle manual duty assignment.'
                          : 'Controlled by Super Admin.',
                      style: GoogleFonts.inter(fontSize: 11.sp, color: const Color(0xFF475569)),
                    ),
                  ],
                ),
              ),
              if (isOwner)
                Switch.adaptive(
                  value: _dutiesEnabled,
                  activeTrackColor: const Color(0xFF059669),
                  onChanged: _toggleDutiesFeature,
                ),
            ],
          ),
        ),
        SizedBox(height: 14.h),
        if (!_dutiesEnabled)
          Container(
            width: double.infinity,
            padding: EdgeInsets.all(22.w),
            decoration: BoxDecoration(
              color: Colors.white,
              borderRadius: BorderRadius.circular(18.r),
              border: Border.all(color: const Color(0xFFE2E8F0)),
            ),
            child: Column(
              children: [
                Icon(Icons.lock_rounded, size: 32.sp, color: const Color(0xFF94A3B8)),
                SizedBox(height: 8.h),
                Text(
                  'Staff Duties is currently turned off by Super Admin.',
                  textAlign: TextAlign.center,
                  style: GoogleFonts.inter(fontSize: 13.sp, fontWeight: FontWeight.w600, color: const Color(0xFF475569)),
                ),
              ],
            ),
          )
        else ...[
          SingleChildScrollView(
            scrollDirection: Axis.horizontal,
            child: Row(
              children: [
                _dutySubTabChip(0, 'Tasks (${_duties.length})'),
                SizedBox(width: 8.w),
                _dutySubTabChip(1, 'Term Roster'),
                SizedBox(width: 8.w),
                _dutySubTabChip(2, 'Daily Checklist'),
                SizedBox(width: 8.w),
                _dutySubTabChip(3, 'Caretakers & Rules'),
              ],
            ),
          ),
          SizedBox(height: 12.h),
          if (_dutySubTab == 0)
            if (_duties.isEmpty)
              Container(
                width: double.infinity,
                padding: EdgeInsets.all(22.w),
                decoration: BoxDecoration(
                  color: Colors.white,
                  borderRadius: BorderRadius.circular(18.r),
                  border: Border.all(color: const Color(0xFFE2E8F0)),
                ),
                child: Center(
                  child: Text(
                    'No staff duties assigned yet. Tap "Assign Duty" below.',
                    style: GoogleFonts.inter(fontSize: 12.5.sp, color: const Color(0xFF64748B)),
                  ),
                ),
              )
            else
              ..._duties.map((duty) {
                final status = (duty['status'] ?? 'Pending').toString();
                final priority = (duty['priority'] ?? 'Medium').toString();
                final isDone = status == 'Completed';
                return Container(
                  margin: EdgeInsets.only(bottom: 12.h),
                  padding: EdgeInsets.all(14.w),
                  decoration: BoxDecoration(
                    color: Colors.white,
                    borderRadius: BorderRadius.circular(18.r),
                    border: Border.all(color: const Color(0xFFE2E8F0)),
                  ),
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Row(
                        children: [
                          Expanded(
                            child: Text(
                              (duty['title'] ?? 'Duty').toString(),
                              style: GoogleFonts.inter(fontSize: 14.sp, fontWeight: FontWeight.w800, color: const Color(0xFF0F172A)),
                            ),
                          ),
                          InkWell(
                            onTap: () => _cycleDutyStatus(duty),
                            borderRadius: BorderRadius.circular(8.r),
                            child: Container(
                              padding: EdgeInsets.symmetric(horizontal: 8.w, vertical: 3.h),
                              decoration: BoxDecoration(
                                color: isDone ? const Color(0xFFDCFCE7) : const Color(0xFFFEF3C7),
                                borderRadius: BorderRadius.circular(8.r),
                              ),
                              child: Text(
                                status,
                                style: GoogleFonts.inter(
                                  fontSize: 10.5.sp,
                                  fontWeight: FontWeight.w800,
                                  color: isDone ? const Color(0xFF15803D) : const Color(0xFFB45309),
                                ),
                              ),
                            ),
                          ),
                          IconButton(
                            icon: const Icon(Icons.delete_outline_rounded, size: 18, color: Color(0xFFDC2626)),
                            onPressed: () => _deleteDuty(duty),
                            padding: EdgeInsets.only(left: 4.w),
                            constraints: const BoxConstraints(),
                          ),
                        ],
                      ),
                      SizedBox(height: 4.h),
                      Text(
                        'Staff: ${duty['employeeName'] ?? '-'} • ${duty['dutyType'] ?? 'Duty'} • Priority: $priority',
                        style: GoogleFonts.inter(fontSize: 11.5.sp, fontWeight: FontWeight.w600, color: const Color(0xFF1D4ED8)),
                      ),
                      if ((duty['description'] ?? '').toString().isNotEmpty) ...[
                        SizedBox(height: 4.h),
                        Text(
                          duty['description'].toString(),
                          style: GoogleFonts.inter(fontSize: 11.5.sp, color: const Color(0xFF475569)),
                        ),
                      ],
                      SizedBox(height: 6.h),
                      Text(
                        'Due: ${duty['dueDate'] ?? '-'}${(duty['timeSlot'] ?? '').toString().isNotEmpty ? ' (${duty['timeSlot']})' : ''}',
                        style: GoogleFonts.inter(fontSize: 10.5.sp, color: const Color(0xFF64748B)),
                      ),
                    ],
                  ),
                );
              })
          else if (_dutySubTab == 1)
            _buildRosterWorkbookView()
          else if (_dutySubTab == 2)
            _buildChecklistWorkbookView()
          else
            _buildCaretakersWorkbookView(),
        ],
      ],
    );
  }

  Widget _dutySubTabChip(int index, String label) {
    final active = _dutySubTab == index;
    return GestureDetector(
      onTap: () => setState(() => _dutySubTab = index),
      child: Container(
        padding: EdgeInsets.symmetric(horizontal: 12.w, vertical: 7.h),
        decoration: BoxDecoration(
          color: active ? const Color(0xFF1D4ED8) : Colors.white,
          borderRadius: BorderRadius.circular(18.r),
          border: Border.all(color: active ? const Color(0xFF1D4ED8) : const Color(0xFFCBD5E1)),
        ),
        child: Text(
          label,
          style: GoogleFonts.inter(
            fontSize: 11.5.sp,
            fontWeight: FontWeight.w700,
            color: active ? Colors.white : const Color(0xFF334155),
          ),
        ),
      ),
    );
  }

  Widget _buildLoadTemplatePrompt() {
    return Container(
      width: double.infinity,
      padding: EdgeInsets.all(20.w),
      decoration: BoxDecoration(
        color: Colors.white,
        borderRadius: BorderRadius.circular(18.r),
        border: Border.all(color: const Color(0xFFE2E8F0)),
      ),
      child: Column(
        children: [
          Icon(Icons.auto_awesome_rounded, size: 32.sp, color: const Color(0xFF059669)),
          SizedBox(height: 8.h),
          Text(
            'Term 2 Duty Sheet Not Loaded Yet',
            style: GoogleFonts.inter(fontSize: 14.sp, fontWeight: FontWeight.w800),
          ),
          SizedBox(height: 4.h),
          Text(
            'Load Gate, Step, Van, Board, Remote, Kit, Checklist & Caretaker Duty template for this campus.',
            textAlign: TextAlign.center,
            style: GoogleFonts.inter(fontSize: 11.5.sp, color: const Color(0xFF64748B)),
          ),
          if (widget.state.hasApiSession) ...[
            SizedBox(height: 12.h),
            ElevatedButton.icon(
              onPressed: _workbookBusy ? null : _loadTerm2Template,
              icon: const Icon(Icons.download_done_rounded, size: 18),
              label: Text(_workbookBusy ? 'Loading...' : 'Load Term 2 Duty Template'),
              style: ElevatedButton.styleFrom(
                backgroundColor: const Color(0xFF059669),
                foregroundColor: Colors.white,
              ),
            ),
          ],
        ],
      ),
    );
  }

  Widget _buildRosterWorkbookView() {
    final slots = ((_workbook['rosterSlots'] as List?) ?? const []).whereType<Map<String, dynamic>>().toList();
    if (slots.isEmpty) return _buildLoadTemplatePrompt();
    return Column(
      children: [
        if (widget.state.hasApiSession)
          Align(
            alignment: Alignment.centerRight,
            child: TextButton.icon(
              onPressed: _workbookBusy ? null : _loadTerm2Template,
              icon: const Icon(Icons.refresh_rounded, size: 16),
              label: const Text('Reload Term 2 Template'),
            ),
          ),
        ...slots.map((slot) {
          final alt = (slot['alternateNames'] ?? '').toString();
          return Container(
            margin: EdgeInsets.only(bottom: 10.h),
            padding: EdgeInsets.all(13.w),
            decoration: BoxDecoration(
              color: Colors.white,
              borderRadius: BorderRadius.circular(16.r),
              border: Border.all(color: const Color(0xFFE2E8F0)),
            ),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Row(
                  children: [
                    Container(
                      padding: EdgeInsets.symmetric(horizontal: 8.w, vertical: 2.h),
                      decoration: BoxDecoration(color: const Color(0xFFECFDF5), borderRadius: BorderRadius.circular(8.r)),
                      child: Text(
                        (slot['category'] ?? 'Duty').toString(),
                        style: GoogleFonts.inter(fontSize: 10.sp, fontWeight: FontWeight.w800, color: const Color(0xFF065F46)),
                      ),
                    ),
                    const Spacer(),
                    Text(
                      (slot['days'] ?? 'Daily').toString(),
                      style: GoogleFonts.inter(fontSize: 10.5.sp, fontWeight: FontWeight.w700, color: const Color(0xFF1D4ED8)),
                    ),
                  ],
                ),
                SizedBox(height: 6.h),
                Text(
                  (slot['area'] ?? '').toString(),
                  style: GoogleFonts.inter(fontSize: 13.5.sp, fontWeight: FontWeight.w800, color: const Color(0xFF0F172A)),
                ),
                SizedBox(height: 3.h),
                Text(
                  'Incharge: ${slot['inchargeNames'] ?? '-'}${alt.isNotEmpty ? ' • Alt: $alt' : ''}',
                  style: GoogleFonts.inter(fontSize: 11.5.sp, fontWeight: FontWeight.w600, color: const Color(0xFF334155)),
                ),
                if ((slot['zone'] ?? '').toString().isNotEmpty || (slot['timeSlot'] ?? '').toString().isNotEmpty)
                  Text(
                    [slot['zone'], slot['side'], slot['timeSlot']].where((e) => (e ?? '').toString().isNotEmpty).join(' • '),
                    style: GoogleFonts.inter(fontSize: 10.5.sp, color: const Color(0xFF64748B)),
                  ),
              ],
            ),
          );
        }),
      ],
    );
  }

  Widget _buildChecklistWorkbookView() {
    final slots = ((_workbook['rosterSlots'] as List?) ?? const [])
        .whereType<Map<String, dynamic>>()
        .where((s) => s['includeInChecklist'] == true)
        .toList();
    if (slots.isEmpty) return _buildLoadTemplatePrompt();
    final dailyLog = (_workbook['dailyLog'] as Map<String, dynamic>?) ?? const {};
    final checks = (dailyLog['rosterChecks'] as Map<String, dynamic>?) ?? const {};
    final signOff = (dailyLog['principalSignOff'] as Map<String, dynamic>?) ?? const {};
    final isSigned = signOff['signed'] == true;

    return Column(
      children: [
        ...slots.map((slot) {
          final id = (slot['id'] ?? '').toString();
          final entry = (checks[id] as Map<String, dynamic>?) ?? const {};
          final status = (entry['status'] ?? 'Pending').toString();
          final signedBy = (entry['signedBy'] ?? '').toString();
          return Container(
            margin: EdgeInsets.only(bottom: 10.h),
            padding: EdgeInsets.all(13.w),
            decoration: BoxDecoration(
              color: Colors.white,
              borderRadius: BorderRadius.circular(16.r),
              border: Border.all(color: const Color(0xFFE2E8F0)),
            ),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(
                  (slot['checklistGroup'] ?? slot['category'] ?? '').toString(),
                  style: GoogleFonts.inter(fontSize: 10.sp, fontWeight: FontWeight.w800, color: const Color(0xFF059669)),
                ),
                SizedBox(height: 4.h),
                Text(
                  (slot['area'] ?? '').toString(),
                  style: GoogleFonts.inter(fontSize: 13.sp, fontWeight: FontWeight.w800),
                ),
                Text(
                  'Staff: ${slot['inchargeNames'] ?? '-'}',
                  style: GoogleFonts.inter(fontSize: 11.sp, color: const Color(0xFF475569)),
                ),
                if (signedBy.isNotEmpty)
                  Text(
                    'Signed: $signedBy (${entry['signedAt'] ?? ''})',
                    style: GoogleFonts.inter(fontSize: 10.5.sp, fontWeight: FontWeight.w600, color: const Color(0xFF15803D)),
                  ),
                SizedBox(height: 8.h),
                Wrap(
                  spacing: 6.w,
                  children: ['Done', 'Not Done', 'Pending'].map((opt) {
                    final sel = status == opt;
                    return ChoiceChip(
                      label: Text(opt),
                      selected: sel,
                      selectedColor: opt == 'Done'
                          ? const Color(0xFF15803D)
                          : (opt == 'Not Done' ? const Color(0xFFDC2626) : const Color(0xFF334155)),
                      labelStyle: GoogleFonts.inter(
                        fontSize: 11.sp,
                        fontWeight: FontWeight.w700,
                        color: sel ? Colors.white : const Color(0xFF334155),
                      ),
                      onSelected: _workbookBusy
                          ? null
                          : (_) => _updateDailyChecklist(section: 'roster', itemKey: id, status: opt),
                    );
                  }).toList(),
                ),
              ],
            ),
          );
        }),
        Container(
          width: double.infinity,
          padding: EdgeInsets.all(14.w),
          decoration: BoxDecoration(
            color: const Color(0xFFECFDF5),
            borderRadius: BorderRadius.circular(16.r),
            border: Border.all(color: const Color(0xFFA7F3D0)),
          ),
          child: Row(
            children: [
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text('Principal Daily Sign-Off', style: GoogleFonts.inter(fontSize: 13.sp, fontWeight: FontWeight.w800)),
                    Text(
                      isSigned ? 'Signed by ${signOff['signedBy']} (${signOff['signedAt']})' : 'Tap to verify and sign today\'s sheet',
                      style: GoogleFonts.inter(fontSize: 11.sp, color: const Color(0xFF065F46)),
                    ),
                  ],
                ),
              ),
              ElevatedButton(
                onPressed: _workbookBusy ? null : () => _updateDailyChecklist(section: 'principalSignOff', signed: !isSigned),
                style: ElevatedButton.styleFrom(
                  backgroundColor: isSigned ? const Color(0xFFB45309) : const Color(0xFF065F46),
                  foregroundColor: Colors.white,
                ),
                child: Text(isSigned ? 'Revoke' : 'Sign Off'),
              ),
            ],
          ),
        ),
      ],
    );
  }

  Widget _buildCaretakersWorkbookView() {
    final areas = ((_workbook['caretakerAreas'] as List?) ?? const []).whereType<Map<String, dynamic>>().toList();
    final rounds = ((_workbook['washroomRounds'] as List?) ?? const []).whereType<Map<String, dynamic>>().toList();
    final rules = ((_workbook['caretakerRules'] as List?) ?? const []).map((e) => e.toString()).toList();
    if (areas.isEmpty && rounds.isEmpty) return _buildLoadTemplatePrompt();
    final dailyLog = (_workbook['dailyLog'] as Map<String, dynamic>?) ?? const {};
    final areaChecks = (dailyLog['caretakerAreaChecks'] as Map<String, dynamic>?) ?? const {};

    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        ...areas.map((area) {
          final id = (area['id'] ?? '').toString();
          final st = ((areaChecks[id] as Map<String, dynamic>?)?['status'] ?? 'Pending').toString();
          return Container(
            margin: EdgeInsets.only(bottom: 8.h),
            padding: EdgeInsets.symmetric(horizontal: 12.w, vertical: 10.h),
            decoration: BoxDecoration(
              color: Colors.white,
              borderRadius: BorderRadius.circular(14.r),
              border: Border.all(color: const Color(0xFFE2E8F0)),
            ),
            child: Row(
              children: [
                Expanded(
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Text('${area['caretaker']} • ${area['taskLabel']}', style: GoogleFonts.inter(fontSize: 12.5.sp, fontWeight: FontWeight.w800)),
                      if ((area['floor'] ?? '').toString().isNotEmpty)
                        Text(area['floor'].toString(), style: GoogleFonts.inter(fontSize: 10.5.sp, color: const Color(0xFF64748B))),
                    ],
                  ),
                ),
                InkWell(
                  onTap: _workbookBusy
                      ? null
                      : () => _updateDailyChecklist(
                            section: 'caretakerArea',
                            itemKey: id,
                            status: st == 'Done' ? 'Not Done' : (st == 'Not Done' ? 'Pending' : 'Done'),
                          ),
                  child: Container(
                    padding: EdgeInsets.symmetric(horizontal: 9.w, vertical: 4.h),
                    decoration: BoxDecoration(
                      color: st == 'Done' ? const Color(0xFFDCFCE7) : (st == 'Not Done' ? const Color(0xFFFEE2E2) : const Color(0xFFF1F5F9)),
                      borderRadius: BorderRadius.circular(8.r),
                    ),
                    child: Text(
                      st,
                      style: GoogleFonts.inter(
                        fontSize: 11.sp,
                        fontWeight: FontWeight.w800,
                        color: st == 'Done' ? const Color(0xFF15803D) : (st == 'Not Done' ? const Color(0xFFDC2626) : const Color(0xFF475569)),
                      ),
                    ),
                  ),
                ),
              ],
            ),
          );
        }),
        if (rounds.isNotEmpty) ...[
          SizedBox(height: 8.h),
          Text('Timed Washroom Inspection Rounds', style: GoogleFonts.inter(fontSize: 13.sp, fontWeight: FontWeight.w800)),
          SizedBox(height: 6.h),
          ...rounds.map((r) {
            final wrChecks = (dailyLog['washroomRoundChecks'] as Map<String, dynamic>?) ?? const {};
            final rId = (r['id'] ?? '').toString();
            final gfKey = '${rId}_gf';
            final sfKey = '${rId}_sf';
            final gfSt = ((wrChecks[gfKey] as Map<String, dynamic>?)?['status'] ?? 'Pending').toString();
            final sfSt = ((wrChecks[sfKey] as Map<String, dynamic>?)?['status'] ?? 'Pending').toString();
            String nextCycle(String cur) => cur == 'Done' ? 'Not Done' : (cur == 'Not Done' ? 'Pending' : 'Done');
            return Container(
              margin: EdgeInsets.only(bottom: 8.h),
              padding: EdgeInsets.all(10.w),
              decoration: BoxDecoration(
                color: Colors.white,
                borderRadius: BorderRadius.circular(12.r),
                border: Border.all(color: const Color(0xFFE2E8F0)),
              ),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text(
                    '${r['timeSlot']}',
                    style: GoogleFonts.inter(fontSize: 11.5.sp, fontWeight: FontWeight.w800, color: const Color(0xFF1D4ED8)),
                  ),
                  SizedBox(height: 6.h),
                  Row(
                    children: [
                      Expanded(
                        child: Text('G.Floor: ${r['groundFloorStaff']}', style: GoogleFonts.inter(fontSize: 11.sp, fontWeight: FontWeight.w600)),
                      ),
                      InkWell(
                        onTap: _workbookBusy ? null : () => _updateDailyChecklist(section: 'washroomRound', itemKey: gfKey, status: nextCycle(gfSt)),
                        child: Container(
                          padding: EdgeInsets.symmetric(horizontal: 8.w, vertical: 3.h),
                          decoration: BoxDecoration(
                            color: gfSt == 'Done' ? const Color(0xFFDCFCE7) : (gfSt == 'Not Done' ? const Color(0xFFFEE2E2) : const Color(0xFFF1F5F9)),
                            borderRadius: BorderRadius.circular(8.r),
                          ),
                          child: Text(gfSt, style: GoogleFonts.inter(fontSize: 10.5.sp, fontWeight: FontWeight.w800)),
                        ),
                      ),
                    ],
                  ),
                  SizedBox(height: 4.h),
                  Row(
                    children: [
                      Expanded(
                        child: Text('S.Floor: ${r['secondFloorStaff']}', style: GoogleFonts.inter(fontSize: 11.sp, fontWeight: FontWeight.w600)),
                      ),
                      InkWell(
                        onTap: _workbookBusy ? null : () => _updateDailyChecklist(section: 'washroomRound', itemKey: sfKey, status: nextCycle(sfSt)),
                        child: Container(
                          padding: EdgeInsets.symmetric(horizontal: 8.w, vertical: 3.h),
                          decoration: BoxDecoration(
                            color: sfSt == 'Done' ? const Color(0xFFDCFCE7) : (sfSt == 'Not Done' ? const Color(0xFFFEE2E2) : const Color(0xFFF1F5F9)),
                            borderRadius: BorderRadius.circular(8.r),
                          ),
                          child: Text(sfSt, style: GoogleFonts.inter(fontSize: 10.5.sp, fontWeight: FontWeight.w800)),
                        ),
                      ),
                    ],
                  ),
                ],
              ),
            );
          }),
        ],
        if (rules.isNotEmpty) ...[
          SizedBox(height: 8.h),
          Text('Caretaker Conduct Rules', style: GoogleFonts.inter(fontSize: 13.sp, fontWeight: FontWeight.w800)),
          SizedBox(height: 6.h),
          Container(
            width: double.infinity,
            padding: EdgeInsets.all(12.w),
            decoration: BoxDecoration(
              color: Colors.white,
              borderRadius: BorderRadius.circular(14.r),
              border: Border.all(color: const Color(0xFFE2E8F0)),
            ),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                for (int i = 0; i < rules.length; i++)
                  Padding(
                    padding: EdgeInsets.only(bottom: 4.h),
                    child: Text('${i + 1}. ${rules[i]}', style: GoogleFonts.inter(fontSize: 11.sp, color: const Color(0xFF334155))),
                  ),
              ],
            ),
          ),
        ],
      ],
    );
  }

  void _showAssignDutyModal(BuildContext context) {
    final staffPool = _dutyEmployees.isNotEmpty
        ? _dutyEmployees
        : _employees
            .map((e) => {
                  'id': (e['id'] ?? '').toString(),
                  'name': (e['name'] ?? '').toString(),
                  'role': (e['role'] ?? 'Staff').toString(),
                })
            .toList();
    String selectedEmpId = staffPool.isNotEmpty ? (staffPool.first['id'] ?? 'ALL').toString() : 'ALL';
    String selectedType = 'General Duty';
    String selectedPriority = 'Medium';
    final titleCtrl = TextEditingController();
    final timeCtrl = TextEditingController();
    final descCtrl = TextEditingController();

    showModalBottomSheet(
      context: context,
      isScrollControlled: true,
      backgroundColor: Colors.transparent,
      builder: (ctx) => StatefulBuilder(
        builder: (ctx, setModalState) => Container(
          padding: EdgeInsets.fromLTRB(20.w, 18.h, 20.w, 24.h + MediaQuery.of(ctx).viewInsets.bottom),
          decoration: BoxDecoration(color: Colors.white, borderRadius: BorderRadius.vertical(top: Radius.circular(26.r))),
          child: SingleChildScrollView(
            child: Column(
              mainAxisSize: MainAxisSize.min,
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text('Assign Staff Duty', style: GoogleFonts.inter(fontSize: 18.sp, fontWeight: FontWeight.w900, color: const Color(0xFF0F172A))),
                SizedBox(height: 14.h),
                DropdownButtonFormField<String>(
                  initialValue: selectedEmpId,
                  isExpanded: true,
                  decoration: const InputDecoration(labelText: 'Staff Member', border: OutlineInputBorder()),
                  items: [
                    const DropdownMenuItem(value: 'ALL', child: Text('All Branch Staff', maxLines: 1, overflow: TextOverflow.ellipsis)),
                    ...staffPool.map((emp) => DropdownMenuItem(
                          value: (emp['id'] ?? '').toString(),
                          child: Text('${emp['name']} (${emp['role'] ?? 'Staff'})', maxLines: 1, overflow: TextOverflow.ellipsis),
                        )),
                  ],
                  onChanged: (v) => setModalState(() => selectedEmpId = v ?? 'ALL'),
                ),
                SizedBox(height: 10.h),
                TextField(
                  controller: titleCtrl,
                  decoration: const InputDecoration(labelText: 'Duty Title *', hintText: 'e.g. Gate Supervision', border: OutlineInputBorder()),
                ),
                SizedBox(height: 10.h),
                Row(
                  children: [
                    Expanded(
                      child: DropdownButtonFormField<String>(
                        initialValue: selectedType,
                        isExpanded: true,
                        decoration: const InputDecoration(labelText: 'Duty Type', border: OutlineInputBorder()),
                        items: const [
                          'General Duty',
                          'Morning Assembly',
                          'Gate Duty',
                          'Bus Escort Duty',
                          'Exam Invigilation',
                          'Administrative Task',
                        ].map((t) => DropdownMenuItem(value: t, child: Text(t, maxLines: 1, overflow: TextOverflow.ellipsis))).toList(),
                        onChanged: (v) => setModalState(() => selectedType = v ?? 'General Duty'),
                      ),
                    ),
                    SizedBox(width: 8.w),
                    Expanded(
                      child: DropdownButtonFormField<String>(
                        initialValue: selectedPriority,
                        isExpanded: true,
                        decoration: const InputDecoration(labelText: 'Priority', border: OutlineInputBorder()),
                        items: const ['Low', 'Medium', 'High', 'Urgent']
                            .map((p) => DropdownMenuItem(value: p, child: Text(p, maxLines: 1, overflow: TextOverflow.ellipsis)))
                            .toList(),
                        onChanged: (v) => setModalState(() => selectedPriority = v ?? 'Medium'),
                      ),
                    ),
                  ],
                ),
                SizedBox(height: 10.h),
                TextField(
                  controller: timeCtrl,
                  decoration: const InputDecoration(labelText: 'Time Slot (Optional)', hintText: 'e.g. 08:30 AM - 09:15 AM', border: OutlineInputBorder()),
                ),
                SizedBox(height: 10.h),
                TextField(
                  controller: descCtrl,
                  maxLines: 2,
                  decoration: const InputDecoration(labelText: 'Instructions', border: OutlineInputBorder()),
                ),
                SizedBox(height: 16.h),
                SizedBox(
                  width: double.infinity,
                  child: ElevatedButton(
                    style: ElevatedButton.styleFrom(
                      backgroundColor: const Color(0xFF1D4ED8),
                      foregroundColor: Colors.white,
                      padding: EdgeInsets.symmetric(vertical: 14.h),
                      shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(14.r)),
                    ),
                    onPressed: () async {
                      final title = titleCtrl.text.trim();
                      if (title.isEmpty) return;
                      if (widget.state.hasApiSession) {
                        try {
                          await widget.state.adminService.createStaffDuty({
                            'branchId': widget.state.activeBranchId == 'all' ? '1' : widget.state.activeBranchId,
                            'employeeId': selectedEmpId,
                            'title': title,
                            'dutyType': selectedType,
                            'priority': selectedPriority,
                            'timeSlot': timeCtrl.text.trim(),
                            'description': descCtrl.text.trim(),
                          });
                          if (!ctx.mounted) return;
                          Navigator.pop(ctx);
                          await _loadLiveDuties();
                        } catch (e) {
                          if (!ctx.mounted) return;
                          ScaffoldMessenger.of(ctx).showSnackBar(SnackBar(content: Text('Error: $e')));
                        }
                      } else {
                        setState(() {
                          _duties.insert(0, {
                            'id': 'DUTY-${DateTime.now().millisecondsSinceEpoch}',
                            'employeeId': selectedEmpId,
                            'employeeName': selectedEmpId == 'ALL'
                                ? 'All Branch Staff'
                                : (staffPool.firstWhere((e) => e['id'] == selectedEmpId, orElse: () => {'name': 'Staff'})['name']),
                            'title': title,
                            'dutyType': selectedType,
                            'priority': selectedPriority,
                            'dueDate': 'Today',
                            'timeSlot': timeCtrl.text.trim(),
                            'description': descCtrl.text.trim(),
                            'status': 'Pending',
                          });
                        });
                        Navigator.pop(ctx);
                      }
                    },
                    child: Text('Assign Duty', style: GoogleFonts.inter(fontSize: 14.sp, fontWeight: FontWeight.w800)),
                  ),
                ),
              ],
            ),
          ),
        ),
      ),
    );
  }

  Widget _formField(String label, String hint) {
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
