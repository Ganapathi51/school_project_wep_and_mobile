import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:flutter_screenutil/flutter_screenutil.dart';
import 'package:google_fonts/google_fonts.dart';
import 'package:jhschool_admin/state/app_state.dart';

class AdminEmployeeScreen extends StatefulWidget {
  final AppState state;

  const AdminEmployeeScreen({super.key, required this.state});

  @override
  State<AdminEmployeeScreen> createState() => _AdminEmployeeScreenState();
}

class _AdminEmployeeScreenState extends State<AdminEmployeeScreen> {
  int _selectedDept = 0; // 0: All, 1: Teaching, 2: Admin, 3: Support, 4: Transport
  bool _apiLoaded = false;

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
    if (widget.state.hasApiSession) {
      _employees = [];
    }
    _loadLiveEmployees();
  }

  Future<void> _loadLiveEmployees() async {
    if (!widget.state.hasApiSession) return;
    try {
      final boot = await widget.state.adminService.fetchEmployeesBootstrap(
        branchId: widget.state.activeBranchId,
      );
      if (!mounted) return;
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
                    SizedBox(height: 24.h),
                  ],
                ),
              ),
            ),
          ],
        ),
      ),
      floatingActionButton: FloatingActionButton.extended(
        onPressed: () => _showAddEmployeeModal(context),
        backgroundColor: const Color(0xFF1D4ED8),
        foregroundColor: Colors.white,
        icon: const Icon(Icons.person_add_alt_1_rounded),
        label: Text('Add Employee', style: GoogleFonts.inter(fontWeight: FontWeight.w800, fontSize: 13.sp)),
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
