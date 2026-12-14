import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:flutter_screenutil/flutter_screenutil.dart';
import 'package:google_fonts/google_fonts.dart';
import 'package:jhschool_admin/state/app_state.dart';

class AdminCardManagementScreen extends StatefulWidget {
  final AppState state;

  const AdminCardManagementScreen({super.key, required this.state});

  @override
  State<AdminCardManagementScreen> createState() => _AdminCardManagementScreenState();
}

class _AdminCardManagementScreenState extends State<AdminCardManagementScreen> {
  int _activeTab = 0; // 0: Student ID, 1: Staff RFID, 2: Bus Passes
  String _generatedCount = '1,248';
  String _pendingCount = '42';
  String _reissueCount = '14';
  String _activeCount = '1,190';
  List<Map<String, dynamic>> _queueItems = [
    {'name': 'Arshad Ali', 'class': 'Class 6 - A', 'id': 'ADM001234', 'status': 'Ready to Print', 'color': const Color(0xFF10B981)},
    {'name': 'Aisha Fathima', 'class': 'Class 6 - A', 'id': 'ADM001235', 'status': 'Ready to Print', 'color': const Color(0xFF10B981)},
    {'name': 'Mohamed Riyan', 'class': 'Class 7 - B', 'id': 'ADM001236', 'status': 'Photo Missing', 'color': const Color(0xFFEF4444)},
    {'name': 'Zainab Maryam', 'class': 'UKG - ZAHRA', 'id': 'ADM001240', 'status': 'Re-issue Request', 'color': const Color(0xFFD97706)},
  ];

  @override
  void initState() {
    super.initState();
    if (widget.state.hasApiSession) {
      _generatedCount = '0';
      _pendingCount = '0';
      _reissueCount = '0';
      _activeCount = '0';
      _queueItems = [];
    }
    _loadLiveCards();
  }

  Future<void> _loadLiveCards() async {
    if (!widget.state.hasApiSession) return;
    try {
      final cards = await widget.state.adminService.fetchIssuedIdCards(
        branchId: widget.state.activeBranchId,
      );
      if (!mounted) return;
      if (cards.isEmpty) {
        setState(() {
          _generatedCount = '0';
          _pendingCount = '0';
          _reissueCount = '0';
          _activeCount = '0';
          _queueItems = [];
        });
        return;
      }
      final active = cards.where((c) => (c['status'] ?? '').toString().toLowerCase() == 'active').length;
      final reissues = cards.where((c) => (c['status'] ?? '').toString().toLowerCase().contains('re')).length;
      setState(() {
        _generatedCount = '${cards.length}';
        _pendingCount = '${(cards.length - active).clamp(0, cards.length)}';
        _reissueCount = '$reissues';
        _activeCount = '$active';
        _queueItems = cards.take(8).map((c) {
          final st = (c['status'] ?? 'Active').toString();
          final col = st.toLowerCase() == 'active'
              ? const Color(0xFF10B981)
              : st.toLowerCase().contains('missing')
                  ? const Color(0xFFEF4444)
                  : const Color(0xFFD97706);
          return <String, dynamic>{
            'name': (c['holderName'] ?? c['studentName'] ?? c['name'] ?? 'Card Holder').toString(),
            'class': (c['classSection'] ?? c['className'] ?? c['cardType'] ?? 'Student').toString(),
            'id': (c['cardNumber'] ?? c['admissionNo'] ?? c['id'] ?? '').toString(),
            'status': st,
            'color': col,
          };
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
                    _buildMetricsOverview(),
                    SizedBox(height: 16.h),
                    Text(
                      'Live ID Card Preview',
                      style: GoogleFonts.inter(fontSize: 15.sp, fontWeight: FontWeight.w800, color: const Color(0xFF0F172A)),
                    ),
                    SizedBox(height: 10.h),
                    _buildIdCardPreview(),
                    SizedBox(height: 18.h),
                    Row(
                      mainAxisAlignment: MainAxisAlignment.spaceBetween,
                      children: [
                        Flexible(
                          child: Text(
                            'Card Generation Queue',
                            style: GoogleFonts.inter(fontSize: 15.sp, fontWeight: FontWeight.w800, color: const Color(0xFF0F172A)),
                          ),
                        ),
                        ElevatedButton.icon(
                          style: ElevatedButton.styleFrom(
                            backgroundColor: const Color(0xFF1D4ED8),
                            foregroundColor: Colors.white,
                            padding: EdgeInsets.symmetric(horizontal: 10.w, vertical: 6.h),
                            elevation: 0,
                            shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(10.r)),
                          ),
                          onPressed: () {
                            ScaffoldMessenger.of(context).showSnackBar(
                              const SnackBar(content: Text('Bulk PDF Print generated for Class 6!'), behavior: SnackBarBehavior.floating),
                            );
                          },
                          icon: Icon(Icons.print_rounded, size: 16.sp),
                          label: Text('Batch Print', style: GoogleFonts.inter(fontSize: 11.sp, fontWeight: FontWeight.w700)),
                        ),
                      ],
                    ),
                    SizedBox(height: 10.h),
                    ..._queueItems.map((q) => _queueItem(
                          q['name'] as String,
                          q['class'] as String,
                          q['id'] as String,
                          q['status'] as String,
                          q['color'] as Color,
                        )),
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
                  'Card Management',
                  style: GoogleFonts.inter(fontSize: 18.sp, fontWeight: FontWeight.w800, color: Colors.white),
                ),
                Text(
                  'Student ID, Staff Badges & RFID Access',
                  style: GoogleFonts.inter(fontSize: 11.5.sp, color: Colors.white.withValues(alpha: 0.85)),
                ),
              ],
            ),
          ),
          IconButton(
            onPressed: () {},
            icon: Container(
              padding: const EdgeInsets.all(7),
              decoration: BoxDecoration(color: Colors.white.withValues(alpha: 0.18), shape: BoxShape.circle),
              child: const Icon(Icons.qr_code_rounded, color: Colors.white, size: 20),
            ),
          ),
        ],
      ),
    );
  }

  Widget _buildTabSelector() {
    final tabs = ['Student ID', 'Staff RFID', 'Bus Passes'];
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

  Widget _buildMetricsOverview() {
    return Row(
      children: [
        Expanded(child: _metricCard('Generated', _generatedCount, Icons.credit_card_rounded, const Color(0xFF1D4ED8))),
        SizedBox(width: 8.w),
        Expanded(child: _metricCard('Pending Print', _pendingCount, Icons.print_outlined, const Color(0xFFD97706))),
        SizedBox(width: 8.w),
        Expanded(child: _metricCard('Re-issues', _reissueCount, Icons.refresh_rounded, const Color(0xFFDC2626))),
        SizedBox(width: 8.w),
        Expanded(child: _metricCard('RFID Active', _activeCount, Icons.nfc_rounded, const Color(0xFF059669))),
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

  Widget _buildIdCardPreview() {
    return Container(
      width: double.infinity,
      padding: EdgeInsets.all(16.w),
      decoration: BoxDecoration(
        gradient: const LinearGradient(
          colors: [Color(0xFF0F172A), Color(0xFF1E293B), Color(0xFF0B53A8)],
          begin: Alignment.topLeft,
          end: Alignment.bottomRight,
        ),
        borderRadius: BorderRadius.circular(22.r),
        boxShadow: [
          BoxShadow(
            color: const Color(0xFF0B53A8).withValues(alpha: 0.35),
            blurRadius: 16,
            offset: const Offset(0, 8),
          ),
        ],
      ),
      child: Column(
        children: [
          Row(
            mainAxisAlignment: MainAxisAlignment.spaceBetween,
            children: [
              Expanded(
                child: Row(
                  children: [
                    Container(
                      padding: const EdgeInsets.all(6),
                      decoration: BoxDecoration(color: Colors.white, borderRadius: BorderRadius.circular(8.r)),
                      child: const Icon(Icons.school_rounded, color: Color(0xFF1D4ED8), size: 18),
                    ),
                    SizedBox(width: 8.w),
                    Expanded(
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Text(
                            'JH SCHOOL',
                            maxLines: 1,
                            overflow: TextOverflow.ellipsis,
                            style: GoogleFonts.inter(color: Colors.white, fontWeight: FontWeight.w900, fontSize: 13.sp),
                          ),
                          Text(
                            'Official Identity Card',
                            maxLines: 1,
                            overflow: TextOverflow.ellipsis,
                            style: GoogleFonts.inter(color: Colors.white70, fontSize: 9.5.sp),
                          ),
                        ],
                      ),
                    ),
                  ],
                ),
              ),
              SizedBox(width: 8.w),
              Container(
                padding: EdgeInsets.symmetric(horizontal: 8.w, vertical: 3.h),
                decoration: BoxDecoration(
                  color: Colors.white.withValues(alpha: 0.15),
                  borderRadius: BorderRadius.circular(6.r),
                ),
                child: Text('2026-2027', style: GoogleFonts.inter(color: Colors.white, fontSize: 10.sp, fontWeight: FontWeight.w700)),
              ),
            ],
          ),
          SizedBox(height: 14.h),
          Row(
            children: [
              Container(
                width: 72.w,
                height: 84.h,
                decoration: BoxDecoration(
                  color: Colors.white,
                  borderRadius: BorderRadius.circular(12.r),
                  border: Border.all(color: Colors.white, width: 2),
                ),
                child: ClipRRect(
                  borderRadius: BorderRadius.circular(10.r),
                  child: Image.network(
                    'https://images.unsplash.com/photo-1544717305-2782549b5136?w=200',
                    fit: BoxFit.cover,
                    errorBuilder: (_, _, _) => Container(
                      color: const Color(0xFFDBEAFE),
                      child: const Icon(Icons.person_rounded, color: Color(0xFF1D4ED8), size: 36),
                    ),
                  ),
                ),
              ),
              SizedBox(width: 14.w),
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text('Arshad Ali', style: GoogleFonts.inter(color: Colors.white, fontSize: 16.sp, fontWeight: FontWeight.w900)),
                    Text('Class 6 - A  •  Roll #24', style: GoogleFonts.inter(color: const Color(0xFF93C5FD), fontSize: 12.sp, fontWeight: FontWeight.w700)),
                    SizedBox(height: 6.h),
                    Text('Adm No: ADM001234', style: GoogleFonts.inter(color: Colors.white70, fontSize: 11.sp)),
                    Text('Blood: O+  •  Emergency: 9842111223', style: GoogleFonts.inter(color: Colors.white70, fontSize: 10.5.sp)),
                  ],
                ),
              ),
            ],
          ),
          SizedBox(height: 14.h),
          Container(
            padding: EdgeInsets.symmetric(horizontal: 12.w, vertical: 6.h),
            decoration: BoxDecoration(color: Colors.white.withValues(alpha: 0.12), borderRadius: BorderRadius.circular(8.r)),
            child: Row(
              mainAxisAlignment: MainAxisAlignment.spaceBetween,
              children: [
                Expanded(
                  child: Text(
                    '||||||||||||||||||||||||||||||||||||||||||||||',
                    maxLines: 1,
                    overflow: TextOverflow.clip,
                    style: GoogleFonts.inter(color: Colors.white70, letterSpacing: 2, fontSize: 10.sp),
                  ),
                ),
                SizedBox(width: 8.w),
                Row(
                  children: [
                    Icon(Icons.nfc_rounded, color: Colors.white, size: 14.sp),
                    SizedBox(width: 4.w),
                    Text('RFID ENABLED', style: GoogleFonts.inter(color: Colors.white, fontSize: 9.sp, fontWeight: FontWeight.w900)),
                  ],
                ),
              ],
            ),
          ),
        ],
      ),
    );
  }

  Widget _queueItem(String name, String grade, String adm, String status, Color color) {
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
            width: 36.w,
            height: 36.w,
            decoration: BoxDecoration(
              color: color.withValues(alpha: 0.12),
              borderRadius: BorderRadius.circular(10.r),
            ),
            child: Center(
              child: Icon(Icons.badge_outlined, color: color, size: 20.sp),
            ),
          ),
          SizedBox(width: 10.w),
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(name, style: GoogleFonts.inter(fontSize: 13.5.sp, fontWeight: FontWeight.w800, color: const Color(0xFF0F172A))),
                Text('$grade  •  $adm', style: GoogleFonts.inter(fontSize: 11.sp, color: const Color(0xFF64748B))),
              ],
            ),
          ),
          Container(
            padding: EdgeInsets.symmetric(horizontal: 8.w, vertical: 3.h),
            decoration: BoxDecoration(color: color.withValues(alpha: 0.1), borderRadius: BorderRadius.circular(8.r)),
            child: Text(status, style: GoogleFonts.inter(fontSize: 10.sp, fontWeight: FontWeight.w800, color: color)),
          ),
        ],
      ),
    );
  }
}

