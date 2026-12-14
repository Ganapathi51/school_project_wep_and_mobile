import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:flutter_screenutil/flutter_screenutil.dart';
import 'package:google_fonts/google_fonts.dart';
import 'package:jhschool_portal/state/app_state.dart';

class AdminEventsScreen extends StatefulWidget {
  final AppState state;

  const AdminEventsScreen({super.key, required this.state});

  @override
  State<AdminEventsScreen> createState() => _AdminEventsScreenState();
}

class _AdminEventsScreenState extends State<AdminEventsScreen> {
  bool _apiLoaded = false;
  List<Map<String, dynamic>> _events = [
    {
      'title': 'Annual Sports Day & Athletic Meet 2026',
      'category': 'Sports',
      'date': '24 May 2026',
      'day': '24',
      'month': 'MAY',
      'venue': 'School Main Sports Ground',
      'time': '08:30 AM – 04:00 PM',
      'chiefGuest': 'District Sports Officer',
      'status': 'Confirmed',
      'color': const Color(0xFF1D4ED8),
    },
    {
      'title': 'Science & Innovation Exhibition 2026',
      'category': 'Academic',
      'date': '12 Jun 2026',
      'day': '12',
      'month': 'JUN',
      'venue': 'Campus Auditorium & Science Labs',
      'time': '09:30 AM – 03:30 PM',
      'chiefGuest': 'Prof. Dr. N. Sundararajan',
      'status': 'Upcoming',
      'color': const Color(0xFF059669),
    },
    {
      'title': 'Parent Teacher General Conference (PTA)',
      'category': 'Meeting',
      'date': '20 Jun 2026',
      'day': '20',
      'month': 'JUN',
      'venue': 'All Classrooms',
      'time': '09:00 AM – 01:00 PM',
      'chiefGuest': 'Management Committee',
      'status': 'Scheduled',
      'color': const Color(0xFF7C3AED),
    },
    {
      'title': 'Bakrid Celebration & Islamic Cultural Meet',
      'category': 'Cultural',
      'date': '28 Jun 2026',
      'day': '28',
      'month': 'JUN',
      'venue': 'School Assembly Hall',
      'time': '10:00 AM – 01:00 PM',
      'chiefGuest': 'Moulavi Hameedullah',
      'status': 'Upcoming',
      'color': const Color(0xFFD97706),
    },
  ];

  @override
  void initState() {
    super.initState();
    if (widget.state.hasApiSession) {
      _events = [];
    }
    _loadLiveEvents();
  }

  Future<void> _loadLiveEvents() async {
    if (!widget.state.hasApiSession) return;
    try {
      final raw = await widget.state.adminService.fetchEventsBootstrap();
      if (!mounted) return;
      if (raw.isEmpty) {
        setState(() {
          _apiLoaded = true;
          _events = [];
        });
        return;
      }
      const palette = [
        Color(0xFF1D4ED8),
        Color(0xFF059669),
        Color(0xFF7C3AED),
        Color(0xFFD97706),
      ];
      setState(() {
        _apiLoaded = true;
        _events = raw.asMap().entries.map((entry) {
          final ev = entry.value;
          final dateStr = (ev['date'] ?? ev['startDate'] ?? '2026-06-01').toString();
          final parts = dateStr.split('-');
          final day = parts.length == 3 ? parts[2] : '01';
          final monthNum = parts.length >= 2 ? int.tryParse(parts[1]) ?? 6 : 6;
          const months = ['JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN', 'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC'];
          final month = months[(monthNum - 1).clamp(0, 11)];
          return <String, dynamic>{
            'id': (ev['id'] ?? 'ev-${entry.key}').toString(),
            'title': (ev['name'] ?? ev['title'] ?? 'School Event').toString(),
            'category': (ev['eventType'] ?? ev['type'] ?? 'Event').toString(),
            'date': dateStr,
            'day': day,
            'month': month,
            'venue': (ev['venue'] ?? ev['branchName'] ?? 'Main Campus').toString(),
            'time': (ev['time'] ?? '09:00 AM').toString(),
            'chiefGuest': (ev['chiefGuest'] ?? 'School Management').toString(),
            'status': (ev['status'] ?? 'Upcoming').toString(),
            'color': palette[entry.key % palette.length],
          };
        }).toList();
      });
    } catch (_) {
      // Keep mock fallback on error.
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
                            'Institutional Events Calendar',
                            style: GoogleFonts.inter(fontSize: 15.sp, fontWeight: FontWeight.w800, color: const Color(0xFF0F172A)),
                          ),
                        ),
                        Text('Year 2026-27', style: GoogleFonts.inter(fontSize: 11.5.sp, fontWeight: FontWeight.w600, color: const Color(0xFF64748B))),
                      ],
                    ),
                    SizedBox(height: 12.h),
                    ..._events.map((e) => _buildEventCard(e)),
                    SizedBox(height: 24.h),
                  ],
                ),
              ),
            ),
          ],
        ),
      ),
      floatingActionButton: FloatingActionButton.extended(
        onPressed: () => _showAddEventModal(context),
        backgroundColor: const Color(0xFF1D4ED8),
        foregroundColor: Colors.white,
        icon: const Icon(Icons.calendar_today_rounded),
        label: Text('Schedule Event', style: GoogleFonts.inter(fontWeight: FontWeight.w800, fontSize: 13.sp)),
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
                  'Events & School Calendar',
                  style: GoogleFonts.inter(fontSize: 18.sp, fontWeight: FontWeight.w800, color: Colors.white),
                ),
                Text(
                  'Sports, Functions, PTA & Holiday Schedule',
                  style: GoogleFonts.inter(fontSize: 11.5.sp, color: Colors.white.withValues(alpha: 0.85)),
                ),
              ],
            ),
          ),
          IconButton(
            onPressed: () => _showAddEventModal(context),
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
    final total = _apiLoaded ? '${_events.length}' : '6';
    return Row(
      children: [
        Expanded(child: _metricCard('Upcoming', total, Icons.event_rounded, const Color(0xFF1D4ED8))),
        SizedBox(width: 8.w),
        Expanded(child: _metricCard('This Month', '2', Icons.today_rounded, const Color(0xFF059669))),
        SizedBox(width: 8.w),
        Expanded(child: _metricCard('Cultural', '4', Icons.celebration_rounded, const Color(0xFF7C3AED))),
        SizedBox(width: 8.w),
        Expanded(child: _metricCard('Holidays', '14 Days', Icons.beach_access_rounded, const Color(0xFFD97706))),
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
              style: GoogleFonts.inter(fontSize: 15.sp, fontWeight: FontWeight.w900, color: const Color(0xFF0F172A)),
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

  Widget _buildEventCard(Map<String, dynamic> ev) {
    final color = ev['color'] as Color;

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
      child: Row(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Container(
            width: 50.w,
            padding: EdgeInsets.symmetric(vertical: 8.h),
            decoration: BoxDecoration(
              color: color.withValues(alpha: 0.12),
              borderRadius: BorderRadius.circular(14.r),
            ),
            child: Column(
              children: [
                Text(
                  ev['month'],
                  style: GoogleFonts.inter(fontSize: 10.sp, fontWeight: FontWeight.w800, color: color),
                ),
                Text(
                  ev['day'],
                  style: GoogleFonts.inter(fontSize: 20.sp, fontWeight: FontWeight.w900, color: color),
                ),
              ],
            ),
          ),
          SizedBox(width: 12.w),
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Row(
                  mainAxisAlignment: MainAxisAlignment.spaceBetween,
                  children: [
                    Container(
                      padding: EdgeInsets.symmetric(horizontal: 7.w, vertical: 2.h),
                      decoration: BoxDecoration(color: color.withValues(alpha: 0.1), borderRadius: BorderRadius.circular(6.r)),
                      child: Text(ev['category'], style: GoogleFonts.inter(fontSize: 9.5.sp, fontWeight: FontWeight.w800, color: color)),
                    ),
                    Text(ev['status'], style: GoogleFonts.inter(fontSize: 10.sp, fontWeight: FontWeight.w700, color: const Color(0xFF059669))),
                  ],
                ),
                SizedBox(height: 4.h),
                Text(ev['title'], style: GoogleFonts.inter(fontSize: 14.sp, fontWeight: FontWeight.w800, color: const Color(0xFF0F172A))),
                SizedBox(height: 6.h),
                Row(
                  children: [
                    Icon(Icons.location_on_outlined, size: 13.sp, color: const Color(0xFF64748B)),
                    SizedBox(width: 3.w),
                    Expanded(
                      child: Text(
                        ev['venue'],
                        maxLines: 1,
                        overflow: TextOverflow.ellipsis,
                        style: GoogleFonts.inter(fontSize: 11.sp, color: const Color(0xFF64748B)),
                      ),
                    ),
                  ],
                ),
                SizedBox(height: 3.h),
                Row(
                  children: [
                    Icon(Icons.access_time_rounded, size: 13.sp, color: const Color(0xFF64748B)),
                    SizedBox(width: 3.w),
                    Text(ev['time'], style: GoogleFonts.inter(fontSize: 11.sp, color: const Color(0xFF64748B))),
                  ],
                ),
              ],
            ),
          ),
        ],
      ),
    );
  }

  void _showAddEventModal(BuildContext context) {
    final titleCtrl = TextEditingController();
    final catCtrl = TextEditingController(text: 'Cultural');
    final dateCtrl = TextEditingController(text: '2026-08-15');
    final venueCtrl = TextEditingController(text: 'School Open Ground');

    showModalBottomSheet(
      context: context,
      isScrollControlled: true,
      backgroundColor: Colors.transparent,
      builder: (ctx) => Container(
        padding: EdgeInsets.fromLTRB(20.w, 18.h, 20.w, 24.h + MediaQuery.of(ctx).viewInsets.bottom),
        decoration: BoxDecoration(color: Colors.white, borderRadius: BorderRadius.vertical(top: Radius.circular(26.r))),
        child: SingleChildScrollView(
          child: Column(
            mainAxisSize: MainAxisSize.min,
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Text('Schedule New School Event', style: GoogleFonts.inter(fontSize: 18.sp, fontWeight: FontWeight.w900, color: const Color(0xFF0F172A))),
              SizedBox(height: 16.h),
              _field('Event Title', 'e.g. Independence Day Parade 2026', controller: titleCtrl),
              SizedBox(height: 10.h),
              _field('Category (Sports / Cultural / Academic)', 'e.g. Cultural', controller: catCtrl),
              SizedBox(height: 10.h),
              _field('Date & Time', 'e.g. 2026-08-15', controller: dateCtrl),
              SizedBox(height: 10.h),
              _field('Venue', 'e.g. School Open Ground', controller: venueCtrl),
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
                  onPressed: () async {
                    final title = titleCtrl.text.trim();
                    final navigator = Navigator.of(ctx);
                    final messenger = ScaffoldMessenger.of(context);
                    if (widget.state.hasApiSession && title.isNotEmpty) {
                      try {
                        await widget.state.adminService.createEvent({
                          'id': 'ev-${DateTime.now().millisecondsSinceEpoch}',
                          'name': title,
                          'eventType': catCtrl.text.trim().isEmpty ? 'Event' : catCtrl.text.trim(),
                          'date': dateCtrl.text.trim(),
                          'venue': venueCtrl.text.trim(),
                          'branchId': widget.state.activeBranchId == 'all'
                              ? '1'
                              : widget.state.activeBranchId,
                        });
                        await _loadLiveEvents();
                      } catch (e) {
                        navigator.pop();
                        messenger.showSnackBar(SnackBar(content: Text('Failed to publish event: $e')));
                        return;
                      }
                    }
                    navigator.pop();
                    messenger.showSnackBar(
                      const SnackBar(content: Text('Event added to school calendar!'), behavior: SnackBarBehavior.floating),
                    );
                  },
                  child: Text('Publish Event', style: GoogleFonts.inter(fontSize: 14.sp, fontWeight: FontWeight.w800)),
                ),
              ),
            ],
          ),
        ),
      ),
    );
  }

  Widget _field(String label, String hint, {TextEditingController? controller}) {
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Text(label, style: GoogleFonts.inter(fontSize: 11.5.sp, fontWeight: FontWeight.w700, color: const Color(0xFF334155))),
        SizedBox(height: 5.h),
        TextField(
          controller: controller,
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

