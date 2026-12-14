import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:flutter_screenutil/flutter_screenutil.dart';
import 'package:google_fonts/google_fonts.dart';
import 'package:jhschool_admin/data/mock_data.dart';
import 'package:jhschool_admin/state/app_state.dart';

class AdminBranchScreen extends StatefulWidget {
  final AppState state;

  const AdminBranchScreen({super.key, required this.state});

  @override
  State<AdminBranchScreen> createState() => _AdminBranchScreenState();
}

class _AdminBranchScreenState extends State<AdminBranchScreen> {
  bool _isLoading = false;
  final List<Map<String, dynamic>> _branches = [
    {
      'id': 'jh_school',
      'name': 'JH SCHOOL',
      'tagline': 'Main Campus (CBSE & State Board)',
      'location': 'V.Kulakkudi, Tamil Nadu',
      'students': 1248,
      'teachers': 48,
      'principal': 'Dr. Basheer Ahmed',
      'phone': '+91 98765 43210',
      'code': 'TN-CBSE-4021',
      'status': 'Active',
      'color': const Color(0xFF1D4ED8),
    },
    {
      'id': 'ih_institution',
      'name': 'IH INSTITUTION',
      'tagline': 'Karur Campus (Higher Secondary)',
      'location': 'Kovai Road, Karur, Tamil Nadu',
      'students': 890,
      'teachers': 36,
      'principal': 'Mrs. Fathima Zohra',
      'phone': '+91 98765 88990',
      'code': 'TN-HSC-1089',
      'status': 'Active',
      'color': const Color(0xFF059669),
    },
    {
      'id': 'raha_madarasa',
      'name': 'RAHA MADARASA',
      'tagline': 'City Campus (Islamic & Academic)',
      'location': 'Main Bazaar, Tiruchirappalli',
      'students': 650,
      'teachers': 28,
      'principal': 'Moulavi Abdul Rahman',
      'phone': '+91 98765 11223',
      'code': 'TN-ISL-5520',
      'status': 'Active',
      'color': const Color(0xFF7C3AED),
    },
    {
      'id': 'east_campus',
      'name': 'EAST CAMPUS',
      'tagline': 'Global Academy (Primary & Nursery)',
      'location': 'East Coast Road, Chennai',
      'students': 632,
      'teachers': 24,
      'principal': 'Mr. Imran K',
      'phone': '+91 98765 77665',
      'code': 'TN-PRI-8891',
      'status': 'Active',
      'color': const Color(0xFFD97706),
    },
  ];

  @override
  void initState() {
    super.initState();
    if (widget.state.hasApiSession) {
      _branches.clear();
      _loadBranches();
    }
  }

  Future<void> _loadBranches() async {
    setState(() => _isLoading = true);
    try {
      final apiBranches = await widget.state.adminService.fetchBranches();
      final scoped = apiBranches.where((b) => b.id != 'all').toList();
      if (!mounted) return;
      if (scoped.isEmpty) {
        setState(() {
          _isLoading = false;
          _branches.clear();
        });
        return;
      }
      final colors = [
        const Color(0xFF1D4ED8),
        const Color(0xFF059669),
        const Color(0xFF7C3AED),
        const Color(0xFFD97706),
      ];
      setState(() {
        _isLoading = false;
        _branches
          ..clear()
          ..addAll(scoped.asMap().entries.map((entry) {
            final idx = entry.key;
            final b = entry.value;
            return {
              'id': b.id,
              'name': b.name,
              'tagline': b.shortName,
              'location': b.location,
              'students': b.totalStudents,
              'teachers': b.teachersCount + b.staffCount,
              'principal': b.principal,
              'phone': b.phone,
              'code': b.code,
              'status': 'Active',
              'color': colors[idx % colors.length],
            };
          }));
      });
    } catch (_) {
      if (mounted) setState(() => _isLoading = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      backgroundColor: const Color(0xFFF8FAFC),
      body: SafeArea(
        top: false,
        child: Column(
          children: [
            _buildHeader(context),
            if (_isLoading)
              const LinearProgressIndicator(
                minHeight: 2.5,
                color: Color(0xFF1D4ED8),
                backgroundColor: Color(0xFFE2E8F0),
              ),
            Expanded(
              child: SingleChildScrollView(
                physics: const BouncingScrollPhysics(),
                padding: EdgeInsets.symmetric(horizontal: 16.w, vertical: 14.h),
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    _buildMetricsOverview(),
                    SizedBox(height: 16.h),
                    Row(
                      mainAxisAlignment: MainAxisAlignment.spaceBetween,
                      children: [
                        Flexible(
                          child: Text(
                            'All Institution Branches',
                            style: GoogleFonts.inter(
                              fontSize: 16.sp,
                              fontWeight: FontWeight.w800,
                              color: const Color(0xFF0F172A),
                            ),
                          ),
                        ),
                        Container(
                          padding: EdgeInsets.symmetric(horizontal: 10.w, vertical: 4.h),
                          decoration: BoxDecoration(
                            color: const Color(0xFFEFF6FF),
                            borderRadius: BorderRadius.circular(12.r),
                            border: Border.all(color: const Color(0xFFBFDBFE)),
                          ),
                          child: Text(
                            '${_branches.length} Active Branches',
                            style: GoogleFonts.inter(
                              fontSize: 11.sp,
                              fontWeight: FontWeight.w700,
                              color: const Color(0xFF1D4ED8),
                            ),
                          ),
                        ),
                      ],
                    ),
                    SizedBox(height: 12.h),
                    ..._branches.map((b) => _buildBranchCard(b)),
                    SizedBox(height: 24.h),
                  ],
                ),
              ),
            ),
          ],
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
                  'Branch Management',
                  style: GoogleFonts.inter(
                    fontSize: 18.sp,
                    fontWeight: FontWeight.w800,
                    color: Colors.white,
                  ),
                ),
                Text(
                  'Multi-Campus Configuration & Status',
                  style: GoogleFonts.inter(
                    fontSize: 11.5.sp,
                    color: Colors.white.withValues(alpha: 0.85),
                  ),
                ),
              ],
            ),
          ),
          IconButton(
            onPressed: () => _showAddBranchModal(context),
            icon: Container(
              padding: const EdgeInsets.all(7),
              decoration: BoxDecoration(
                color: Colors.white.withValues(alpha: 0.18),
                shape: BoxShape.circle,
              ),
              child: const Icon(Icons.add_rounded, color: Colors.white, size: 20),
            ),
          ),
        ],
      ),
    );
  }

  Widget _buildMetricsOverview() {
    final totalStudents = _branches.fold<int>(
      0,
      (sum, b) => sum + ((b['students'] as num?)?.toInt() ?? 0),
    );
    final totalStaff = _branches.fold<int>(
      0,
      (sum, b) => sum + ((b['teachers'] as num?)?.toInt() ?? 0),
    );
    return Row(
      children: [
        Expanded(
          child: _metricCard('Total Students', '$totalStudents', Icons.people_alt_rounded, const Color(0xFF1D4ED8)),
        ),
        SizedBox(width: 10.w),
        Expanded(
          child: _metricCard('Total Staff', '$totalStaff', Icons.school_rounded, const Color(0xFF059669)),
        ),
        SizedBox(width: 10.w),
        Expanded(
          child: _metricCard('Campuses', '${_branches.length}', Icons.apartment_rounded, const Color(0xFF7C3AED)),
        ),
      ],
    );
  }

  Widget _metricCard(String title, String value, IconData icon, Color color) {
    return Container(
      padding: EdgeInsets.symmetric(horizontal: 12.w, vertical: 12.h),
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
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Icon(icon, color: color, size: 20.sp),
          SizedBox(height: 8.h),
          FittedBox(
            fit: BoxFit.scaleDown,
            child: Text(
              value,
              style: GoogleFonts.inter(
                fontSize: 18.sp,
                fontWeight: FontWeight.w900,
                color: const Color(0xFF0F172A),
              ),
            ),
          ),
          Text(
            title,
            maxLines: 1,
            overflow: TextOverflow.ellipsis,
            style: GoogleFonts.inter(
              fontSize: 10.5.sp,
              color: const Color(0xFF64748B),
              fontWeight: FontWeight.w600,
            ),
          ),
        ],
      ),
    );
  }

  Widget _buildBranchCard(Map<String, dynamic> b) {
    final branchId = b['id'].toString();
    final isCurrent = widget.state.selectedInstitution.branchId == branchId ||
        widget.state.selectedInstitution.name == b['name'];
    final color = b['color'] as Color;

    return Container(
      margin: EdgeInsets.only(bottom: 12.h),
      padding: EdgeInsets.all(14.w),
      decoration: BoxDecoration(
        color: Colors.white,
        borderRadius: BorderRadius.circular(20.r),
        border: Border.all(
          color: isCurrent ? const Color(0xFF1D4ED8) : const Color(0xFFE2E8F0),
          width: isCurrent ? 1.8 : 1.0,
        ),
        boxShadow: [
          BoxShadow(
            color: const Color(0xFF0F172A).withValues(alpha: 0.04),
            blurRadius: 10,
            offset: const Offset(0, 3),
          ),
        ],
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Row(
            children: [
              Container(
                width: 44.w,
                height: 44.w,
                decoration: BoxDecoration(
                  color: color.withValues(alpha: 0.12),
                  borderRadius: BorderRadius.circular(14.r),
                ),
                child: Center(
                  child: Icon(Icons.account_balance_rounded, color: color, size: 24.sp),
                ),
              ),
              SizedBox(width: 12.w),
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Row(
                      children: [
                        Flexible(
                          child: Text(
                            b['name'],
                            style: GoogleFonts.inter(
                              fontSize: 15.sp,
                              fontWeight: FontWeight.w800,
                              color: const Color(0xFF0F172A),
                            ),
                          ),
                        ),
                        if (isCurrent) ...[
                          SizedBox(width: 6.w),
                          Container(
                            padding: EdgeInsets.symmetric(horizontal: 7.w, vertical: 2.h),
                            decoration: BoxDecoration(
                              color: const Color(0xFF1D4ED8),
                              borderRadius: BorderRadius.circular(8.r),
                            ),
                            child: Text(
                              'CURRENT',
                              style: GoogleFonts.inter(
                                fontSize: 9.sp,
                                fontWeight: FontWeight.w900,
                                color: Colors.white,
                              ),
                            ),
                          ),
                        ],
                      ],
                    ),
                    Text(
                      b['tagline'],
                      style: GoogleFonts.inter(
                        fontSize: 11.sp,
                        color: const Color(0xFF64748B),
                        fontWeight: FontWeight.w500,
                      ),
                    ),
                  ],
                ),
              ),
            ],
          ),
          SizedBox(height: 12.h),
          Container(
            padding: EdgeInsets.all(10.w),
            decoration: BoxDecoration(
              color: const Color(0xFFF8FAFC),
              borderRadius: BorderRadius.circular(12.r),
            ),
            child: Row(
              children: [
                Expanded(
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Text(
                        'Location',
                        style: GoogleFonts.inter(fontSize: 10.sp, color: const Color(0xFF64748B)),
                      ),
                      Text(
                        b['location'],
                        maxLines: 1,
                        overflow: TextOverflow.ellipsis,
                        style: GoogleFonts.inter(fontSize: 11.5.sp, fontWeight: FontWeight.w700, color: const Color(0xFF1E293B)),
                      ),
                    ],
                  ),
                ),
                SizedBox(width: 8.w),
                Column(
                  crossAxisAlignment: CrossAxisAlignment.end,
                  children: [
                    Text(
                      'Principal',
                      style: GoogleFonts.inter(fontSize: 10.sp, color: const Color(0xFF64748B)),
                    ),
                    Text(
                      b['principal'],
                      style: GoogleFonts.inter(fontSize: 11.5.sp, fontWeight: FontWeight.w700, color: const Color(0xFF1E293B)),
                    ),
                  ],
                ),
              ],
            ),
          ),
          SizedBox(height: 12.h),
          Row(
            mainAxisAlignment: MainAxisAlignment.spaceBetween,
            children: [
              Expanded(
                child: FittedBox(
                  fit: BoxFit.scaleDown,
                  alignment: Alignment.centerLeft,
                  child: Row(
                    mainAxisSize: MainAxisSize.min,
                    children: [
                      Icon(Icons.people_outline_rounded, size: 16.sp, color: const Color(0xFF64748B)),
                      SizedBox(width: 4.w),
                      Text('${b['students']} Students', style: GoogleFonts.inter(fontSize: 11.5.sp, fontWeight: FontWeight.w700, color: const Color(0xFF475569))),
                      SizedBox(width: 12.w),
                      Icon(Icons.badge_outlined, size: 16.sp, color: const Color(0xFF64748B)),
                      SizedBox(width: 4.w),
                      Text('${b['teachers']} Staff', style: GoogleFonts.inter(fontSize: 11.5.sp, fontWeight: FontWeight.w700, color: const Color(0xFF475569))),
                    ],
                  ),
                ),
              ),
              SizedBox(width: 8.w),
              ElevatedButton(
                style: ElevatedButton.styleFrom(
                  backgroundColor: isCurrent ? const Color(0xFF10B981) : const Color(0xFF1D4ED8),
                  foregroundColor: Colors.white,
                  padding: EdgeInsets.symmetric(horizontal: 14.w, vertical: 7.h),
                  elevation: 0,
                  shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(10.r)),
                ),
                onPressed: () {
                  HapticFeedback.lightImpact();
                  final branchId = b['id'].toString();
                  final matchName = b['name'].toString().toLowerCase().split(' ')[0];
                  final inst = mockInstitutions.firstWhere(
                    (i) => i.branchId == branchId || i.name.toLowerCase().contains(matchName),
                    orElse: () => mockInstitutions[0],
                  );
                  widget.state.setSelectedInstitution(inst);
                  ScaffoldMessenger.of(context).showSnackBar(
                    SnackBar(
                      content: Text('Switched to ${b['name']}'),
                      duration: const Duration(seconds: 2),
                      behavior: SnackBarBehavior.floating,
                    ),
                  );
                  setState(() {});
                },
                child: Text(
                  isCurrent ? 'Active' : 'Select',
                  style: GoogleFonts.inter(fontSize: 11.5.sp, fontWeight: FontWeight.w800),
                ),
              ),
            ],
          ),
        ],
      ),
    );
  }

  void _showAddBranchModal(BuildContext context) {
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
                  decoration: BoxDecoration(
                    color: const Color(0xFFCBD5E1),
                    borderRadius: BorderRadius.circular(10.r),
                  ),
                ),
              ),
              SizedBox(height: 16.h),
              Text(
                'Add New Institution Branch',
                style: GoogleFonts.inter(fontSize: 18.sp, fontWeight: FontWeight.w900, color: const Color(0xFF0F172A)),
              ),
              SizedBox(height: 6.h),
              Text(
                'Register a new campus under JH Educational Trust',
                style: GoogleFonts.inter(fontSize: 12.sp, color: const Color(0xFF64748B)),
              ),
              SizedBox(height: 18.h),
              _field('Branch Name', 'e.g. West Campus Academy'),
              SizedBox(height: 12.h),
              _field('Campus Location & Address', 'e.g. Dindigul Highway, Trichy'),
              SizedBox(height: 12.h),
              _field('Principal / Head Name', 'e.g. Dr. K. Farooq'),
              SizedBox(height: 12.h),
              _field('Contact Phone', 'e.g. +91 94444 12345'),
              SizedBox(height: 20.h),
              SizedBox(
                width: double.infinity,
                child: ElevatedButton(
                  style: ElevatedButton.styleFrom(
                    backgroundColor: const Color(0xFF1D4ED8),
                    foregroundColor: Colors.white,
                    padding: EdgeInsets.symmetric(vertical: 14.h),
                    elevation: 0,
                    shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(14.r)),
                  ),
                  onPressed: () {
                    Navigator.pop(ctx);
                    ScaffoldMessenger.of(context).showSnackBar(
                      const SnackBar(
                        content: Text('New Branch Created Successfully!'),
                        behavior: SnackBarBehavior.floating,
                      ),
                    );
                  },
                  child: Text('Save & Register Branch', style: GoogleFonts.inter(fontSize: 14.sp, fontWeight: FontWeight.w800)),
                ),
              ),
            ],
          ),
        ),
      ),
    );
  }

  Widget _field(String label, String hint) {
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Text(label, style: GoogleFonts.inter(fontSize: 12.sp, fontWeight: FontWeight.w700, color: const Color(0xFF334155))),
        SizedBox(height: 6.h),
        TextField(
          decoration: InputDecoration(
            hintText: hint,
            hintStyle: GoogleFonts.inter(fontSize: 12.5.sp, color: const Color(0xFF94A3B8)),
            filled: true,
            fillColor: const Color(0xFFF8FAFC),
            contentPadding: EdgeInsets.symmetric(horizontal: 14.w, vertical: 12.h),
            border: OutlineInputBorder(borderRadius: BorderRadius.circular(12.r), borderSide: const BorderSide(color: Color(0xFFCBD5E1))),
            enabledBorder: OutlineInputBorder(borderRadius: BorderRadius.circular(12.r), borderSide: const BorderSide(color: Color(0xFFE2E8F0))),
          ),
        ),
      ],
    );
  }
}
