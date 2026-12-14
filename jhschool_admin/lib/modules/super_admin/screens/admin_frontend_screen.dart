import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:flutter_screenutil/flutter_screenutil.dart';
import 'package:google_fonts/google_fonts.dart';
import 'package:jhschool_admin/state/app_state.dart';

class AdminFrontendScreen extends StatefulWidget {
  final AppState state;

  const AdminFrontendScreen({super.key, required this.state});

  @override
  State<AdminFrontendScreen> createState() => _AdminFrontendScreenState();
}

class _AdminFrontendScreenState extends State<AdminFrontendScreen> {
  int _activeTab = 0; // 0: Banners, 1: Notices & News, 2: About & Info

  final List<Map<String, dynamic>> _banners = [
    {
      'title': 'Admissions Open 2026-2027',
      'subtitle': 'LKG to Class 12 CBSE & State Board',
      'cta': 'Apply Online',
      'active': true,
      'clicks': '1,420',
      'gradient': [Color(0xFF1D4ED8), Color(0xFF3B82F6)],
    },
    {
      'title': 'Annual Sports Day 2026',
      'subtitle': 'Champions Trophy & Athletic Meet',
      'cta': 'View Gallery',
      'active': true,
      'clicks': '890',
      'gradient': [Color(0xFF059669), Color(0xFF10B981)],
    },
    {
      'title': '100% Board Exam Pass Results',
      'subtitle': 'Congratulations to Class 10 & 12 Toppers',
      'cta': 'Rankings',
      'active': false,
      'clicks': '2,310',
      'gradient': [Color(0xFF7C3AED), Color(0xFF8B5CF6)],
    },
  ];

  List<Map<String, dynamic>> _newsItems = [
    {
      'title': 'School Reopening & Book Distribution Schedule',
      'category': 'Notice',
      'date': '12 May 2026',
      'status': 'Published',
    },
    {
      'title': 'Annual Day Cultural Registrations Open',
      'category': 'Event',
      'date': '08 May 2026',
      'status': 'Published',
    },
    {
      'title': 'Summer Camp Robotics & Islamic Studies',
      'category': 'Announcement',
      'date': '02 May 2026',
      'status': 'Draft',
    },
  ];

  @override
  void initState() {
    super.initState();
    if (widget.state.hasApiSession) {
      _newsItems = [];
    }
    _loadLiveNews();
  }

  Future<void> _loadLiveNews() async {
    if (!widget.state.hasApiSession) return;
    try {
      final events = await widget.state.adminService.fetchEventsBootstrap();
      if (!mounted) return;
      setState(() {
        _newsItems = events.take(6).map((e) => <String, dynamic>{
              'title': (e['name'] ?? e['title'] ?? 'School Update').toString(),
              'category': (e['eventType'] ?? 'Event').toString(),
              'date': (e['date'] ?? e['startDate'] ?? 'Recent').toString(),
              'status': (e['status'] ?? 'Published').toString(),
            }).toList();
      });
    } catch (_) {}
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
            _buildTabSelector(),
            Expanded(
              child: SingleChildScrollView(
                physics: const BouncingScrollPhysics(),
                padding: EdgeInsets.symmetric(horizontal: 16.w, vertical: 14.h),
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    if (_activeTab == 0) _buildBannersView(),
                    if (_activeTab == 1) _buildNewsView(),
                    if (_activeTab == 2) _buildAboutSettingsView(),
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
                  'Frontend CMS & Portal',
                  style: GoogleFonts.inter(fontSize: 18.sp, fontWeight: FontWeight.w800, color: Colors.white),
                ),
                Text(
                  'Website Banners, News & Public Content',
                  style: GoogleFonts.inter(fontSize: 11.5.sp, color: Colors.white.withValues(alpha: 0.85)),
                ),
              ],
            ),
          ),
          IconButton(
            onPressed: () {
              ScaffoldMessenger.of(context).showSnackBar(
                const SnackBar(content: Text('Changes Published to Live Portal!'), behavior: SnackBarBehavior.floating),
              );
            },
            icon: Container(
              padding: const EdgeInsets.all(7),
              decoration: BoxDecoration(color: Colors.white.withValues(alpha: 0.18), shape: BoxShape.circle),
              child: const Icon(Icons.cloud_upload_outlined, color: Colors.white, size: 20),
            ),
          ),
        ],
      ),
    );
  }

  Widget _buildTabSelector() {
    final tabs = ['Hero Banners', 'Notices & News', 'School Info'];
    return Container(
      margin: EdgeInsets.symmetric(horizontal: 16.w, vertical: 12.h),
      padding: EdgeInsets.all(4.w),
      decoration: BoxDecoration(
        color: Colors.white,
        borderRadius: BorderRadius.circular(16.r),
        border: Border.all(color: const Color(0xFFE2E8F0)),
      ),
      child: Row(
        children: List.generate(tabs.length, (idx) {
          final isSelected = _activeTab == idx;
          return Expanded(
            child: GestureDetector(
              onTap: () {
                HapticFeedback.selectionClick();
                setState(() => _activeTab = idx);
              },
              child: AnimatedContainer(
                duration: const Duration(milliseconds: 200),
                padding: EdgeInsets.symmetric(vertical: 8.h),
                decoration: BoxDecoration(
                  color: isSelected ? const Color(0xFF1D4ED8) : Colors.transparent,
                  borderRadius: BorderRadius.circular(12.r),
                ),
                child: Center(
                  child: Text(
                    tabs[idx],
                    style: GoogleFonts.inter(
                      fontSize: 11.5.sp,
                      fontWeight: isSelected ? FontWeight.w800 : FontWeight.w600,
                      color: isSelected ? Colors.white : const Color(0xFF64748B),
                    ),
                  ),
                ),
              ),
            ),
          );
        }),
      ),
    );
  }

  Widget _buildBannersView() {
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Row(
          mainAxisAlignment: MainAxisAlignment.spaceBetween,
          children: [
            Flexible(
              child: Text(
                'Live Homepage Banners',
                style: GoogleFonts.inter(fontSize: 15.sp, fontWeight: FontWeight.w800, color: const Color(0xFF0F172A)),
              ),
            ),
            ElevatedButton.icon(
              style: ElevatedButton.styleFrom(
                backgroundColor: const Color(0xFF1D4ED8),
                foregroundColor: Colors.white,
                padding: EdgeInsets.symmetric(horizontal: 10.w, vertical: 6.h),
                shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(10.r)),
                elevation: 0,
              ),
              onPressed: () {
                ScaffoldMessenger.of(context).showSnackBar(
                  const SnackBar(content: Text('Banner upload dialog'), behavior: SnackBarBehavior.floating),
                );
              },
              icon: Icon(Icons.add_photo_alternate_rounded, size: 16.sp),
              label: Text('New Banner', style: GoogleFonts.inter(fontSize: 11.sp, fontWeight: FontWeight.w700)),
            ),
          ],
        ),
        SizedBox(height: 12.h),
        ..._banners.map((b) => _bannerCard(b)),
      ],
    );
  }

  Widget _bannerCard(Map<String, dynamic> b) {
    final colors = b['gradient'] as List<Color>;
    final bool isActive = b['active'] as bool;

    return Container(
      margin: EdgeInsets.only(bottom: 14.h),
      decoration: BoxDecoration(
        color: Colors.white,
        borderRadius: BorderRadius.circular(18.r),
        border: Border.all(color: const Color(0xFFE2E8F0)),
        boxShadow: [
          BoxShadow(
            color: const Color(0xFF0F172A).withValues(alpha: 0.04),
            blurRadius: 10,
            offset: const Offset(0, 3),
          ),
        ],
      ),
      child: Column(
        children: [
          Container(
            constraints: BoxConstraints(minHeight: 110.h),
            width: double.infinity,
            padding: EdgeInsets.all(14.w),
            decoration: BoxDecoration(
              gradient: LinearGradient(colors: colors, begin: Alignment.topLeft, end: Alignment.bottomRight),
              borderRadius: BorderRadius.vertical(top: Radius.circular(17.r)),
            ),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              mainAxisAlignment: MainAxisAlignment.spaceBetween,
              children: [
                Row(
                  mainAxisAlignment: MainAxisAlignment.spaceBetween,
                  children: [
                    Container(
                      padding: EdgeInsets.symmetric(horizontal: 8.w, vertical: 3.h),
                      decoration: BoxDecoration(
                        color: Colors.white.withValues(alpha: 0.25),
                        borderRadius: BorderRadius.circular(8.r),
                      ),
                      child: Text(
                        b['cta'],
                        style: GoogleFonts.inter(fontSize: 10.sp, fontWeight: FontWeight.w800, color: Colors.white),
                      ),
                    ),
                    Text(
                      '${b['clicks']} Views',
                      style: GoogleFonts.inter(fontSize: 11.sp, fontWeight: FontWeight.w600, color: Colors.white.withValues(alpha: 0.9)),
                    ),
                  ],
                ),
                Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(
                      b['title'],
                      style: GoogleFonts.inter(fontSize: 15.sp, fontWeight: FontWeight.w900, color: Colors.white),
                    ),
                    Text(
                      b['subtitle'],
                      style: GoogleFonts.inter(fontSize: 11.sp, color: Colors.white.withValues(alpha: 0.85)),
                    ),
                  ],
                ),
              ],
            ),
          ),
          Padding(
            padding: EdgeInsets.symmetric(horizontal: 14.w, vertical: 10.h),
            child: Row(
              mainAxisAlignment: MainAxisAlignment.spaceBetween,
              children: [
                Row(
                  children: [
                    Text(
                      'Status:',
                      style: GoogleFonts.inter(fontSize: 12.sp, color: const Color(0xFF64748B), fontWeight: FontWeight.w600),
                    ),
                    SizedBox(width: 6.w),
                    Container(
                      padding: EdgeInsets.symmetric(horizontal: 8.w, vertical: 2.h),
                      decoration: BoxDecoration(
                        color: isActive ? const Color(0xFFDCFCE7) : const Color(0xFFF1F5F9),
                        borderRadius: BorderRadius.circular(6.r),
                      ),
                      child: Text(
                        isActive ? 'Active on Web' : 'Hidden',
                        style: GoogleFonts.inter(
                          fontSize: 10.5.sp,
                          fontWeight: FontWeight.w800,
                          color: isActive ? const Color(0xFF15803D) : const Color(0xFF64748B),
                        ),
                      ),
                    ),
                  ],
                ),
                Switch(
                  value: isActive,
                  activeTrackColor: const Color(0xFF1D4ED8),
                  onChanged: (val) {
                    setState(() => b['active'] = val);
                  },
                ),
              ],
            ),
          ),
        ],
      ),
    );
  }

  Widget _buildNewsView() {
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Row(
          mainAxisAlignment: MainAxisAlignment.spaceBetween,
          children: [
            Text('Public Notices & Announcements', style: GoogleFonts.inter(fontSize: 14.5.sp, fontWeight: FontWeight.w800)),
            IconButton(
              icon: const Icon(Icons.add_circle_outline_rounded, color: Color(0xFF1D4ED8)),
              onPressed: () {},
            ),
          ],
        ),
        SizedBox(height: 8.h),
        ..._newsItems.map((n) {
          final isPublished = n['status'] == 'Published';
          return Container(
            margin: EdgeInsets.only(bottom: 10.h),
            padding: EdgeInsets.all(12.w),
            decoration: BoxDecoration(
              color: Colors.white,
              borderRadius: BorderRadius.circular(16.r),
              border: Border.all(color: const Color(0xFFE2E8F0)),
            ),
            child: Row(
              children: [
                Container(
                  width: 40.w,
                  height: 40.w,
                  decoration: BoxDecoration(
                    color: const Color(0xFFEFF6FF),
                    borderRadius: BorderRadius.circular(12.r),
                  ),
                  child: Center(
                    child: Icon(Icons.campaign_outlined, color: const Color(0xFF1D4ED8), size: 22.sp),
                  ),
                ),
                SizedBox(width: 12.w),
                Expanded(
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Text(
                        n['title'],
                        style: GoogleFonts.inter(fontSize: 13.sp, fontWeight: FontWeight.w700, color: const Color(0xFF0F172A)),
                      ),
                      SizedBox(height: 3.h),
                      Row(
                        children: [
                          Text(n['category'], style: GoogleFonts.inter(fontSize: 10.5.sp, color: const Color(0xFF1D4ED8), fontWeight: FontWeight.w700)),
                          Text('  •  ${n['date']}', style: GoogleFonts.inter(fontSize: 10.5.sp, color: const Color(0xFF64748B))),
                        ],
                      ),
                    ],
                  ),
                ),
                Container(
                  padding: EdgeInsets.symmetric(horizontal: 8.w, vertical: 3.h),
                  decoration: BoxDecoration(
                    color: isPublished ? const Color(0xFFDCFCE7) : const Color(0xFFFEF3C7),
                    borderRadius: BorderRadius.circular(8.r),
                  ),
                  child: Text(
                    n['status'],
                    style: GoogleFonts.inter(
                      fontSize: 10.sp,
                      fontWeight: FontWeight.w800,
                      color: isPublished ? const Color(0xFF15803D) : const Color(0xFFB45309),
                    ),
                  ),
                ),
              ],
            ),
          );
        }),
      ],
    );
  }

  Widget _buildAboutSettingsView() {
    return Container(
      padding: EdgeInsets.all(16.w),
      decoration: BoxDecoration(
        color: Colors.white,
        borderRadius: BorderRadius.circular(18.r),
        border: Border.all(color: const Color(0xFFE2E8F0)),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Text('Portal General Information', style: GoogleFonts.inter(fontSize: 15.sp, fontWeight: FontWeight.w800)),
          SizedBox(height: 12.h),
          _infoTile('School Motto', 'Knowledge, Character, Excellence'),
          _infoTile('Contact Email', 'admin@jhschool.edu.in'),
          _infoTile('Helpline Number', '+91 431 2987654'),
          _infoTile('Social Links', 'Facebook, Instagram, YouTube'),
          SizedBox(height: 12.h),
          SizedBox(
            width: double.infinity,
            child: OutlinedButton(
              onPressed: () {},
              style: OutlinedButton.styleFrom(
                side: const BorderSide(color: Color(0xFF1D4ED8)),
                shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(12.r)),
              ),
              child: Text('Edit Portal Metadata', style: GoogleFonts.inter(color: const Color(0xFF1D4ED8), fontWeight: FontWeight.w700)),
            ),
          ),
        ],
      ),
    );
  }

  Widget _infoTile(String label, String value) {
    return Padding(
      padding: EdgeInsets.only(bottom: 10.h),
      child: Row(
        mainAxisAlignment: MainAxisAlignment.spaceBetween,
        children: [
          Text(label, style: GoogleFonts.inter(fontSize: 12.sp, color: const Color(0xFF64748B), fontWeight: FontWeight.w600)),
          Text(value, style: GoogleFonts.inter(fontSize: 12.sp, color: const Color(0xFF0F172A), fontWeight: FontWeight.w800)),
        ],
      ),
    );
  }
}
