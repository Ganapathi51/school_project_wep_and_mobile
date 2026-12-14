import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:flutter_screenutil/flutter_screenutil.dart';
import 'package:google_fonts/google_fonts.dart';
import 'package:jhschool_admin/state/app_state.dart';

class AdminParentsScreen extends StatefulWidget {
  final AppState state;

  const AdminParentsScreen({super.key, required this.state});

  @override
  State<AdminParentsScreen> createState() => _AdminParentsScreenState();
}

class _AdminParentsScreenState extends State<AdminParentsScreen> {
  String _searchQuery = '';

  List<Map<String, dynamic>> _parents = [
    {
      'parentName': 'Mohamed Arshad',
      'relation': 'Father',
      'childName': 'Arshad Ali',
      'childClass': 'Class 6 - A',
      'phone': '+91 98421 11223',
      'email': 'arshad.mohamed@gmail.com',
      'occupation': 'Business Executive',
      'portalActive': true,
      'avatar': 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=150',
    },
    {
      'parentName': 'Zubaida Begum',
      'relation': 'Mother',
      'childName': 'Aisha Fathima',
      'childClass': 'Class 6 - A',
      'phone': '+91 98765 44332',
      'email': 'zubaida.b@gmail.com',
      'occupation': 'Teacher / Educator',
      'portalActive': true,
      'avatar': 'https://images.unsplash.com/photo-1544005313-94ddf0286df2?w=150',
    },
    {
      'parentName': 'Abdul Kareem',
      'relation': 'Father',
      'childName': 'Mohamed Riyan',
      'childClass': 'Class 7 - B',
      'phone': '+91 94432 77889',
      'email': 'kareem.textiles@yahoo.com',
      'occupation': 'Merchant',
      'portalActive': false,
      'avatar': 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=150',
    },
    {
      'parentName': 'Farida Banu',
      'relation': 'Mother',
      'childName': 'Zainab Maryam',
      'childClass': 'UKG - ZAHRA',
      'phone': '+91 99944 66112',
      'email': 'farida.banu@gmail.com',
      'occupation': 'Homemaker',
      'portalActive': true,
      'avatar': 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=150',
    },
    {
      'parentName': 'Rahman Sherif',
      'relation': 'Father',
      'childName': 'Hameed Sherif',
      'childClass': 'Class 10 - A',
      'phone': '+91 98400 99881',
      'email': 'sherif.civil@gmail.com',
      'occupation': 'Civil Engineer',
      'portalActive': true,
      'avatar': 'https://images.unsplash.com/photo-1522075469751-3a6694fb2f61?w=150',
    },
  ];

  @override
  void initState() {
    super.initState();
    if (widget.state.hasApiSession) {
      _parents = [];
    }
    _loadLiveParents();
  }

  Future<void> _loadLiveParents() async {
    if (!widget.state.hasApiSession) return;
    try {
      final rows = await widget.state.adminService.fetchParents(
        branchId: widget.state.activeBranchId,
      );
      if (!mounted) return;
      setState(() {
        _parents = rows.map((p) {
          final pName = (p['name'] ?? 'Parent').toString();
          return <String, dynamic>{
            'parentName': pName,
            'relation': (p['relation'] ?? 'Guardian').toString(),
            'childName': (p['studentName'] ?? 'Student').toString(),
            'childClass': (p['studentClass'] ?? 'Class').toString(),
            'phone': (p['phone'] ?? '-').toString(),
            'email': (p['email'] ?? '-').toString(),
            'occupation': (p['occupation'] ?? 'Parent').toString(),
            'portalActive': (p['status'] ?? 'Active').toString().toLowerCase() != 'inactive',
            'avatar': 'https://ui-avatars.com/api/?name=${Uri.encodeComponent(pName)}&background=1D4ED8&color=fff',
          };
        }).toList();
      });
    } catch (_) {}
  }

  @override
  Widget build(BuildContext context) {
    final filtered = _parents.where((p) {
      final q = _searchQuery.toLowerCase();
      return p['parentName'].toString().toLowerCase().contains(q) ||
          p['childName'].toString().toLowerCase().contains(q) ||
          p['childClass'].toString().toLowerCase().contains(q);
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
                    _buildSearchBar(),
                    SizedBox(height: 14.h),
                    Row(
                      mainAxisAlignment: MainAxisAlignment.spaceBetween,
                      children: [
                        Flexible(
                          child: Text(
                            'Parents Directory (${filtered.length})',
                            style: GoogleFonts.inter(fontSize: 15.sp, fontWeight: FontWeight.w800, color: const Color(0xFF0F172A)),
                          ),
                        ),
                        Container(
                          padding: EdgeInsets.symmetric(horizontal: 10.w, vertical: 4.h),
                          decoration: BoxDecoration(color: const Color(0xFFEFF6FF), borderRadius: BorderRadius.circular(10.r)),
                          child: Text(
                            '1,102 Total',
                            style: GoogleFonts.inter(fontSize: 11.sp, fontWeight: FontWeight.w700, color: const Color(0xFF1D4ED8)),
                          ),
                        ),
                      ],
                    ),
                    SizedBox(height: 10.h),
                    ...filtered.map((p) => _buildParentCard(p)),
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
                  'Parents Directory',
                  style: GoogleFonts.inter(fontSize: 18.sp, fontWeight: FontWeight.w800, color: Colors.white),
                ),
                Text(
                  'Parent Contact, PTA & Guardian Management',
                  style: GoogleFonts.inter(fontSize: 11.5.sp, color: Colors.white.withValues(alpha: 0.85)),
                ),
              ],
            ),
          ),
          IconButton(
            onPressed: () {
              ScaffoldMessenger.of(context).showSnackBar(
                const SnackBar(content: Text('Broadcast SMS sent to Parents!'), behavior: SnackBarBehavior.floating),
              );
            },
            icon: Container(
              padding: const EdgeInsets.all(7),
              decoration: BoxDecoration(color: Colors.white.withValues(alpha: 0.18), shape: BoxShape.circle),
              child: const Icon(Icons.mark_email_read_outlined, color: Colors.white, size: 20),
            ),
          ),
        ],
      ),
    );
  }

  Widget _buildMetricsOverview() {
    return Row(
      children: [
        Expanded(child: _metricCard('Total Parents', '1,102', Icons.family_restroom_rounded, const Color(0xFF1D4ED8))),
        SizedBox(width: 8.w),
        Expanded(child: _metricCard('Portal Active', '986', Icons.phonelink_setup_rounded, const Color(0xFF059669))),
        SizedBox(width: 8.w),
        Expanded(child: _metricCard('PTA Members', '42', Icons.star_rounded, const Color(0xFFD97706))),
        SizedBox(width: 8.w),
        Expanded(child: _metricCard('Meetings', '18', Icons.event_available_rounded, const Color(0xFF7C3AED))),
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

  Widget _buildSearchBar() {
    return Container(
      padding: EdgeInsets.symmetric(horizontal: 14.w),
      decoration: BoxDecoration(
        color: Colors.white,
        borderRadius: BorderRadius.circular(14.r),
        border: Border.all(color: const Color(0xFFE2E8F0)),
      ),
      child: TextField(
        onChanged: (val) => setState(() => _searchQuery = val),
        decoration: InputDecoration(
          icon: const Icon(Icons.search_rounded, color: Color(0xFF64748B), size: 20),
          hintText: 'Search by Parent or Student Name, Class...',
          hintStyle: GoogleFonts.inter(fontSize: 12.sp, color: const Color(0xFF94A3B8)),
          border: InputBorder.none,
          contentPadding: EdgeInsets.symmetric(vertical: 12.h),
        ),
      ),
    );
  }

  Widget _buildParentCard(Map<String, dynamic> p) {
    final isPortalActive = p['portalActive'] as bool;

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
                backgroundImage: NetworkImage(p['avatar']),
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
                            p['parentName'],
                            style: GoogleFonts.inter(fontSize: 14.5.sp, fontWeight: FontWeight.w800, color: const Color(0xFF0F172A)),
                          ),
                        ),
                        Container(
                          padding: EdgeInsets.symmetric(horizontal: 7.w, vertical: 2.h),
                          decoration: BoxDecoration(
                            color: isPortalActive ? const Color(0xFFDCFCE7) : const Color(0xFFF1F5F9),
                            borderRadius: BorderRadius.circular(6.r),
                          ),
                          child: Text(
                            isPortalActive ? 'App User' : 'Offline',
                            style: GoogleFonts.inter(
                              fontSize: 9.5.sp,
                              fontWeight: FontWeight.w800,
                              color: isPortalActive ? const Color(0xFF15803D) : const Color(0xFF64748B),
                            ),
                          ),
                        ),
                      ],
                    ),
                    SizedBox(height: 2.h),
                    Text(
                      '${p['relation']} of ${p['childName']}  (${p['childClass']})',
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
            decoration: BoxDecoration(
              color: const Color(0xFFF8FAFC),
              borderRadius: BorderRadius.circular(10.r),
            ),
            child: Row(
              mainAxisAlignment: MainAxisAlignment.spaceBetween,
              children: [
                Expanded(
                  child: Row(
                    children: [
                      Icon(Icons.work_outline_rounded, size: 14.sp, color: const Color(0xFF64748B)),
                      SizedBox(width: 4.w),
                      Flexible(
                        child: Text(
                          p['occupation'],
                          maxLines: 1,
                          overflow: TextOverflow.ellipsis,
                          style: GoogleFonts.inter(fontSize: 11.sp, color: const Color(0xFF475569), fontWeight: FontWeight.w600),
                        ),
                      ),
                    ],
                  ),
                ),
                SizedBox(width: 8.w),
                Text(p['phone'], style: GoogleFonts.inter(fontSize: 11.sp, fontWeight: FontWeight.w700, color: const Color(0xFF1E293B))),
              ],
            ),
          ),
          SizedBox(height: 10.h),
          Row(
            mainAxisAlignment: MainAxisAlignment.end,
            children: [
              OutlinedButton.icon(
                style: OutlinedButton.styleFrom(
                  padding: EdgeInsets.symmetric(horizontal: 10.w, vertical: 6.h),
                  side: const BorderSide(color: Color(0xFFCBD5E1)),
                  shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(8.r)),
                ),
                onPressed: () {
                  ScaffoldMessenger.of(context).showSnackBar(
                    SnackBar(content: Text('Calling ${p['parentName']} at ${p['phone']}...'), behavior: SnackBarBehavior.floating),
                  );
                },
                icon: Icon(Icons.call_outlined, size: 14.sp, color: const Color(0xFF059669)),
                label: Text('Call', style: GoogleFonts.inter(fontSize: 11.sp, fontWeight: FontWeight.w700, color: const Color(0xFF059669))),
              ),
              SizedBox(width: 8.w),
              ElevatedButton.icon(
                style: ElevatedButton.styleFrom(
                  backgroundColor: const Color(0xFF1D4ED8),
                  foregroundColor: Colors.white,
                  padding: EdgeInsets.symmetric(horizontal: 12.w, vertical: 6.h),
                  elevation: 0,
                  shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(8.r)),
                ),
                onPressed: () {
                  ScaffoldMessenger.of(context).showSnackBar(
                    SnackBar(content: Text('Chat opened with ${p['parentName']}'), behavior: SnackBarBehavior.floating),
                  );
                },
                icon: Icon(Icons.chat_bubble_outline_rounded, size: 14.sp),
                label: Text('Message', style: GoogleFonts.inter(fontSize: 11.sp, fontWeight: FontWeight.w800)),
              ),
            ],
          ),
        ],
      ),
    );
  }
}
