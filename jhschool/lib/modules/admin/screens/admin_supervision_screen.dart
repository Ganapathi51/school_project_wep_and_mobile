import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:flutter_screenutil/flutter_screenutil.dart';
import 'package:google_fonts/google_fonts.dart';
import 'package:jhschool/state/app_state.dart';

class AdminSupervisionScreen extends StatefulWidget {
  final AppState state;
  final int initialTab;

  const AdminSupervisionScreen({
    super.key,
    required this.state,
    this.initialTab = 0,
  });

  @override
  State<AdminSupervisionScreen> createState() => _AdminSupervisionScreenState();
}

class _AdminSupervisionScreenState extends State<AdminSupervisionScreen> {
  late int _activeTab;
  List<Map<String, dynamic>> _transportRoutes = [
    {'routeName': 'Route 1 – Lalpet & Main Town', 'vehicle': 'TN 31 AB 1001', 'driver': 'Mr. Murugan', 'stops': 8, 'students': 34, 'status': 'Active'},
    {'routeName': 'Route 2 – Kattumannarkoil', 'vehicle': 'TN 31 CD 2045', 'driver': 'Mr. Senthil', 'stops': 6, 'students': 28, 'status': 'Active'},
  ];
  List<Map<String, dynamic>> _transportStudents = [];
  List<Map<String, dynamic>> _fleetVehicles = [];
  String _transportControlFilter = 'All';
  String _busyStudentId = '';
  List<Map<String, dynamic>> _halls = [
    {
      'hall': 'Exam Hall 101',
      'block': 'Main Block • Ground Floor',
      'invigilator': 'Mohamed Rafiq',
      'role': 'Senior Invigilator',
      'subject': 'Mathematics (Class 10)',
      'timing': '09:30 AM – 12:30 PM',
      'students': 38,
      'status': 'On Duty',
      'avatar': 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=150',
    },
    {
      'hall': 'Exam Hall 102',
      'block': 'Main Block • Ground Floor',
      'invigilator': 'Aisha Parveen',
      'role': 'Invigilator',
      'subject': 'Science (Class 9)',
      'timing': '09:30 AM – 12:30 PM',
      'students': 36,
      'status': 'On Duty',
      'avatar': 'https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?w=150',
    },
    {
      'hall': 'Exam Hall 204',
      'block': 'Science Block • 1st Floor',
      'invigilator': 'Farhana Begum',
      'role': 'Invigilator',
      'subject': 'Social Science (Class 8)',
      'timing': '09:30 AM – 12:30 PM',
      'students': 35,
      'status': 'On Duty',
      'avatar': 'https://images.unsplash.com/photo-1580489944761-15a19d654956?w=150',
    },
    {
      'hall': 'Chief Superintendent Room',
      'block': 'Admin Block',
      'invigilator': 'Dr. Basheer Ahmed',
      'role': 'Chief Superintendent',
      'subject': 'Institutional Exam Control',
      'timing': 'Full Day Oversight',
      'students': 109,
      'status': 'Active',
      'avatar': 'https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?w=150',
    },
  ];

  @override
  void initState() {
    super.initState();
    _activeTab = widget.initialTab;
    _loadLiveHalls();
    _loadLiveTransport();
  }

  @override
  void didUpdateWidget(covariant AdminSupervisionScreen oldWidget) {
    super.didUpdateWidget(oldWidget);
    if (oldWidget.initialTab != widget.initialTab) {
      _activeTab = widget.initialTab;
    }
  }

  Future<void> _loadLiveTransport() async {
    if (!widget.state.hasApiSession) return;
    try {
      final boot = await widget.state.adminService.fetchTransportBootstrap();
      if (!mounted) return;
      final routes = ((boot['routes'] as List?) ?? const []).whereType<Map<String, dynamic>>().toList();
      final vehicles = ((boot['vehicles'] as List?) ?? const []).whereType<Map<String, dynamic>>().toList();
      final drivers = ((boot['drivers'] as List?) ?? const []).whereType<Map<String, dynamic>>().toList();
      final stops = ((boot['stoppages'] as List?) ?? const []).whereType<Map<String, dynamic>>().toList();
      final allocs = ((boot['studentAllocations'] as List?) ?? const []).whereType<Map<String, dynamic>>().toList();
      final students = ((boot['students'] as List?) ?? const []).whereType<Map<String, dynamic>>().toList();

      final vehMap = {for (final v in vehicles) (v['id'] ?? '').toString(): (v['vehicleNumber'] ?? v['vehicleNo'] ?? v['number'] ?? 'Bus').toString()};
      final drvMap = {for (final d in drivers) (d['id'] ?? '').toString(): (d['name'] ?? 'Driver').toString()};
      final routeMap = {for (final r in routes) (r['id'] ?? '').toString(): (r['routeName'] ?? r['name'] ?? 'Bus Route').toString()};
      final allocByStudent = {
        for (final a in allocs)
          if ((a['status'] ?? '').toString() == 'Active') (a['studentId'] ?? '').toString(): a,
      };

      final controlList = <Map<String, dynamic>>[];
      for (final s in students) {
        if ((s['status'] ?? '').toString() == 'Deactivated') continue;
        final sid = (s['id'] ?? '').toString();
        final adm = (s['admissionNo'] ?? sid).toString();
        final alloc = allocByStudent[sid] ?? allocByStudent[adm];
        final access = (alloc?['transportAccess'] as Map<String, dynamic>?) ??
            (s['transportAccess'] as Map<String, dynamic>?);
        final pending = (access?['pendingAmount'] as num?)?.toDouble() ?? 0;
        final manual = (access?['manualOverride'] ?? 'auto').toString();
        if (alloc == null && pending <= 0 && manual == 'auto') continue;
        controlList.add(<String, dynamic>{
          'studentId': sid,
          'admissionNo': adm,
          'name': (s['name'] ?? 'Student').toString(),
          'className': (s['className'] ?? s['class'] ?? '').toString(),
          'section': (s['section'] ?? '').toString(),
          'routeName': alloc != null ? (routeMap[(alloc['routeId'] ?? '').toString()] ?? 'Assigned Route') : 'Not Allocated',
          'vehicle': alloc != null ? (vehMap[(alloc['vehicleId'] ?? '').toString()] ?? '-') : '-',
          'feeStatus': (access?['feeStatus'] ?? 'No Dues').toString(),
          'pendingAmount': pending,
          'manualOverride': manual,
          'canUseTransport': access?['canUseTransport'] != false,
          'accessStatus': (access?['accessStatus'] ?? 'Allowed').toString(),
        });
      }

      setState(() {
        _transportStudents = controlList;
        _fleetVehicles = vehicles.map((v) {
          final capPerTrip = (v['capacityPerTrip'] as num?)?.toInt() ?? 30;
          final trips = (v['tripsPerDay'] as num?)?.toInt() ?? 1;
          final totalCap = (v['totalCapacity'] as num?)?.toInt() ?? (capPerTrip * trips);
          final used = (v['allocatedCount'] as num?)?.toInt() ?? 0;
          final avail = (v['availableSeats'] as num?)?.toInt() ?? (totalCap - used).clamp(0, totalCap);
          return <String, dynamic>{
            'vehicleNumber': (v['vehicleNumber'] ?? v['vehicleNo'] ?? v['number'] ?? 'Vehicle').toString(),
            'vehicleName': (v['vehicleName'] ?? v['vehicleType'] ?? 'Bus').toString(),
            'vehicleType': (v['vehicleType'] ?? 'Bus').toString(),
            'capacityPerTrip': capPerTrip,
            'tripsPerDay': trips,
            'totalCapacity': totalCap,
            'allocatedCount': used,
            'availableSeats': avail,
            'status': (v['status'] ?? 'Active').toString(),
          };
        }).toList();
        if (routes.isNotEmpty) {
          _transportRoutes = routes.map((r) {
            final rid = (r['id'] ?? '').toString();
            return <String, dynamic>{
              'routeName': (r['routeName'] ?? r['name'] ?? 'Bus Route').toString(),
              'vehicle': vehMap[(r['vehicleId'] ?? '').toString()] ?? 'Assigned Vehicle',
              'driver': drvMap[(r['driverId'] ?? '').toString()] ?? 'Driver',
              'stops': stops.where((s) => (s['routeId'] ?? '').toString() == rid).length,
              'students': allocs.where((a) => (a['routeId'] ?? '').toString() == rid).length,
              'status': (r['status'] ?? 'Active').toString(),
            };
          }).toList();
        }
      });
    } catch (_) {}
  }

  Future<void> _setStudentTransportOverride(Map<String, dynamic> row, String override) async {
    final sid = (row['studentId'] ?? '').toString();
    final adm = (row['admissionNo'] ?? sid).toString();
    setState(() => _busyStudentId = sid);
    try {
      await widget.state.adminService.updateStudentTransportControl(
        studentId: sid,
        admissionNo: adm,
        override: override,
      );
      await _loadLiveTransport();
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
          SnackBar(
            content: Text('${row['name']}: transport set to ${override.toUpperCase()}'),
            behavior: SnackBarBehavior.floating,
          ),
        );
      }
    } catch (e) {
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
          SnackBar(content: Text('Failed: $e'), behavior: SnackBarBehavior.floating),
        );
      }
    } finally {
      if (mounted) setState(() => _busyStudentId = '');
    }
  }

  Future<void> _loadLiveHalls() async {
    if (!widget.state.hasApiSession) return;
    try {
      final boot = await widget.state.adminService.fetchExamBootstrap();
      if (!mounted) return;
      final halls = ((boot['examHalls'] as List?) ?? const []).whereType<Map<String, dynamic>>().toList();
      if (halls.isEmpty) return;

      setState(() {
        _halls = halls.map((h) {
          final name = (h['hallName'] ?? 'Exam Hall').toString();
          return <String, dynamic>{
            'hall': '$name (${h['hallNumber'] ?? ''})',
            'block': '${h['building'] ?? 'Block'} • ${h['floor'] ?? 'Floor'}',
            'invigilator': (h['description'] ?? 'Assigned Supervisor').toString(),
            'role': 'Hall Capacity ${h['capacity'] ?? 30}',
            'subject': 'Examination Supervision',
            'timing': '09:30 AM – 12:30 PM',
            'students': (h['capacity'] as num?)?.toInt() ?? 30,
            'status': (h['status'] ?? 'Active').toString(),
            'avatar': 'https://ui-avatars.com/api/?name=${Uri.encodeComponent(name)}&background=1D4ED8&color=fff',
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
            Padding(
              padding: EdgeInsets.fromLTRB(16.w, 10.h, 16.w, 0),
              child: Container(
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
                        onTap: () => setState(() => _activeTab = 0),
                        child: Container(
                          padding: EdgeInsets.symmetric(vertical: 8.h),
                          decoration: BoxDecoration(
                            color: _activeTab == 0 ? const Color(0xFF1D4ED8) : Colors.transparent,
                            borderRadius: BorderRadius.circular(10.r),
                          ),
                          child: Text(
                            'Exam Halls',
                            textAlign: TextAlign.center,
                            style: GoogleFonts.inter(
                              fontSize: 12.sp,
                              fontWeight: FontWeight.w800,
                              color: _activeTab == 0 ? Colors.white : const Color(0xFF475569),
                            ),
                          ),
                        ),
                      ),
                    ),
                    Expanded(
                      child: GestureDetector(
                        onTap: () => setState(() => _activeTab = 1),
                        child: Container(
                          padding: EdgeInsets.symmetric(vertical: 8.h),
                          decoration: BoxDecoration(
                            color: _activeTab == 1 ? const Color(0xFF1D4ED8) : Colors.transparent,
                            borderRadius: BorderRadius.circular(10.r),
                          ),
                          child: Text(
                            'Transport & Routes',
                            textAlign: TextAlign.center,
                            style: GoogleFonts.inter(
                              fontSize: 12.sp,
                              fontWeight: FontWeight.w800,
                              color: _activeTab == 1 ? Colors.white : const Color(0xFF475569),
                            ),
                          ),
                        ),
                      ),
                    ),
                  ],
                ),
              ),
            ),
            Expanded(
              child: SingleChildScrollView(
                physics: const BouncingScrollPhysics(),
                padding: EdgeInsets.symmetric(horizontal: 16.w, vertical: 14.h),
                child: _activeTab == 1
                    ? Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Text(
                            'Student Transport Fee Control',
                            style: GoogleFonts.inter(fontSize: 15.sp, fontWeight: FontWeight.w800, color: const Color(0xFF0F172A)),
                          ),
                          SizedBox(height: 8.h),
                          Wrap(
                            spacing: 8.w,
                            children: ['All', 'Blocked', 'Allowed'].map((label) {
                              final selected = _transportControlFilter == label;
                              return ChoiceChip(
                                label: Text(label, style: GoogleFonts.inter(fontSize: 11.sp, fontWeight: FontWeight.w700)),
                                selected: selected,
                                onSelected: (_) => setState(() => _transportControlFilter = label),
                              );
                            }).toList(),
                          ),
                          SizedBox(height: 10.h),
                          ..._transportStudents.where((s) {
                            if (_transportControlFilter == 'Blocked') return s['canUseTransport'] == false;
                            if (_transportControlFilter == 'Allowed') return s['canUseTransport'] == true;
                            return true;
                          }).map((s) {
                            final canUse = s['canUseTransport'] == true;
                            final manual = (s['manualOverride'] ?? 'auto').toString();
                            final pending = (s['pendingAmount'] as num?)?.toDouble() ?? 0;
                            final isBusy = _busyStudentId == s['studentId'];
                            return Container(
                              margin: EdgeInsets.only(bottom: 10.h),
                              padding: EdgeInsets.all(12.w),
                              decoration: BoxDecoration(
                                color: Colors.white,
                                borderRadius: BorderRadius.circular(14.r),
                                border: Border.all(color: canUse ? const Color(0xFFDCFCE7) : const Color(0xFFFEE2E2)),
                              ),
                              child: Column(
                                crossAxisAlignment: CrossAxisAlignment.start,
                                children: [
                                  Row(
                                    children: [
                                      Expanded(
                                        child: Text(
                                          '${s['name']} (${s['admissionNo']})',
                                          style: GoogleFonts.inter(fontSize: 13.sp, fontWeight: FontWeight.w800, color: const Color(0xFF0F172A)),
                                        ),
                                      ),
                                      Container(
                                        padding: EdgeInsets.symmetric(horizontal: 8.w, vertical: 3.h),
                                        decoration: BoxDecoration(
                                          color: canUse ? const Color(0xFFDCFCE7) : const Color(0xFFFEE2E2),
                                          borderRadius: BorderRadius.circular(8.r),
                                        ),
                                        child: Text(
                                          (s['accessStatus'] ?? '').toString(),
                                          style: GoogleFonts.inter(
                                            fontSize: 10.sp,
                                            fontWeight: FontWeight.w800,
                                            color: canUse ? const Color(0xFF15803D) : const Color(0xFFB91C1C),
                                          ),
                                        ),
                                      ),
                                    ],
                                  ),
                                  SizedBox(height: 4.h),
                                  Text(
                                    '${s['className']} ${s['section']} • ${s['routeName']} • Pending: ₹${pending.toStringAsFixed(0)}',
                                    style: GoogleFonts.inter(fontSize: 11.sp, color: const Color(0xFF475569), fontWeight: FontWeight.w600),
                                  ),
                                  SizedBox(height: 8.h),
                                  Row(
                                    children: [
                                      if (!canUse || manual != 'enabled')
                                        Padding(
                                          padding: EdgeInsets.only(right: 8.w),
                                          child: ElevatedButton(
                                            onPressed: isBusy ? null : () => _setStudentTransportOverride(s, 'enabled'),
                                            style: ElevatedButton.styleFrom(
                                              backgroundColor: const Color(0xFF15803D),
                                              foregroundColor: Colors.white,
                                              padding: EdgeInsets.symmetric(horizontal: 10.w, vertical: 6.h),
                                              textStyle: GoogleFonts.inter(fontSize: 11.sp, fontWeight: FontWeight.w700),
                                            ),
                                            child: const Text('Enable'),
                                          ),
                                        ),
                                      if (canUse || manual != 'disabled')
                                        Padding(
                                          padding: EdgeInsets.only(right: 8.w),
                                          child: ElevatedButton(
                                            onPressed: isBusy ? null : () => _setStudentTransportOverride(s, 'disabled'),
                                            style: ElevatedButton.styleFrom(
                                              backgroundColor: const Color(0xFFDC2626),
                                              foregroundColor: Colors.white,
                                              padding: EdgeInsets.symmetric(horizontal: 10.w, vertical: 6.h),
                                              textStyle: GoogleFonts.inter(fontSize: 11.sp, fontWeight: FontWeight.w700),
                                            ),
                                            child: const Text('Disable'),
                                          ),
                                        ),
                                      if (manual != 'auto')
                                        OutlinedButton(
                                          onPressed: isBusy ? null : () => _setStudentTransportOverride(s, 'auto'),
                                          style: OutlinedButton.styleFrom(
                                            padding: EdgeInsets.symmetric(horizontal: 10.w, vertical: 6.h),
                                            textStyle: GoogleFonts.inter(fontSize: 11.sp, fontWeight: FontWeight.w700),
                                          ),
                                          child: const Text('Auto'),
                                        ),
                                    ],
                                  ),
                                ],
                              ),
                            );
                          }),
                          SizedBox(height: 16.h),
                          if (_fleetVehicles.isNotEmpty) ...[
                            Text(
                              'Van & Vehicle Trip Capacity',
                              style: GoogleFonts.inter(fontSize: 15.sp, fontWeight: FontWeight.w800, color: const Color(0xFF0F172A)),
                            ),
                            SizedBox(height: 10.h),
                            ..._fleetVehicles.map((v) => Container(
                                  margin: EdgeInsets.only(bottom: 10.h),
                                  padding: EdgeInsets.all(12.w),
                                  decoration: BoxDecoration(
                                    color: Colors.white,
                                    borderRadius: BorderRadius.circular(14.r),
                                    border: Border.all(color: const Color(0xFFE2E8F0)),
                                  ),
                                  child: Column(
                                    crossAxisAlignment: CrossAxisAlignment.start,
                                    children: [
                                      Row(
                                        mainAxisAlignment: MainAxisAlignment.spaceBetween,
                                        children: [
                                          Expanded(
                                            child: Text(
                                              '${v['vehicleNumber']} • ${v['vehicleType']}',
                                              style: GoogleFonts.inter(fontSize: 13.5.sp, fontWeight: FontWeight.w800, color: const Color(0xFF0F172A)),
                                            ),
                                          ),
                                          Text(
                                            '${v['allocatedCount']}/${v['totalCapacity']} Seats',
                                            style: GoogleFonts.inter(fontSize: 12.sp, fontWeight: FontWeight.w800, color: const Color(0xFF1D4ED8)),
                                          ),
                                        ],
                                      ),
                                      SizedBox(height: 4.h),
                                      Text(
                                        '${v['capacityPerTrip']} students/trip × ${v['tripsPerDay']} trip(s) = ${v['totalCapacity']} total  •  ${v['availableSeats']} available',
                                        style: GoogleFonts.inter(fontSize: 11.sp, color: const Color(0xFF475569), fontWeight: FontWeight.w600),
                                      ),
                                    ],
                                  ),
                                )),
                            SizedBox(height: 16.h),
                          ],
                          Text(
                            'Fleet Routes, Vehicles & Stoppages',
                            style: GoogleFonts.inter(fontSize: 15.sp, fontWeight: FontWeight.w800, color: const Color(0xFF0F172A)),
                          ),
                          SizedBox(height: 12.h),
                          ..._transportRoutes.map((r) => Container(
                                margin: EdgeInsets.only(bottom: 12.h),
                                padding: EdgeInsets.all(14.w),
                                decoration: BoxDecoration(
                                  color: Colors.white,
                                  borderRadius: BorderRadius.circular(16.r),
                                  border: Border.all(color: const Color(0xFFE2E8F0)),
                                ),
                                child: Column(
                                  crossAxisAlignment: CrossAxisAlignment.start,
                                  children: [
                                    Row(
                                      mainAxisAlignment: MainAxisAlignment.spaceBetween,
                                      children: [
                                        Expanded(
                                          child: Text(
                                            r['routeName'].toString(),
                                            style: GoogleFonts.inter(fontSize: 14.sp, fontWeight: FontWeight.w800, color: const Color(0xFF0F172A)),
                                          ),
                                        ),
                                        Container(
                                          padding: EdgeInsets.symmetric(horizontal: 8.w, vertical: 3.h),
                                          decoration: BoxDecoration(color: const Color(0xFFDCFCE7), borderRadius: BorderRadius.circular(8.r)),
                                          child: Text(
                                            r['status'].toString(),
                                            style: GoogleFonts.inter(fontSize: 10.sp, fontWeight: FontWeight.w800, color: const Color(0xFF15803D)),
                                          ),
                                        ),
                                      ],
                                    ),
                                    SizedBox(height: 6.h),
                                    Text(
                                      'Vehicle: ${r['vehicle']}  •  Driver: ${r['driver']}',
                                      style: GoogleFonts.inter(fontSize: 11.5.sp, color: const Color(0xFF475569), fontWeight: FontWeight.w600),
                                    ),
                                    SizedBox(height: 4.h),
                                    Text(
                                      '${r['stops']} Stoppages  •  ${r['students']} Students Allocated',
                                      style: GoogleFonts.inter(fontSize: 11.sp, color: const Color(0xFF1D4ED8), fontWeight: FontWeight.w700),
                                    ),
                                  ],
                                ),
                              )),
                          SizedBox(height: 24.h),
                        ],
                      )
                    : Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          _buildMetricsOverview(),
                          SizedBox(height: 16.h),
                          Row(
                            mainAxisAlignment: MainAxisAlignment.spaceBetween,
                            children: [
                              Flexible(
                                child: Text(
                                  'Exam Hall Roster Today',
                                  style: GoogleFonts.inter(fontSize: 15.sp, fontWeight: FontWeight.w800, color: const Color(0xFF0F172A)),
                                ),
                              ),
                              Container(
                                padding: EdgeInsets.symmetric(horizontal: 10.w, vertical: 4.h),
                                decoration: BoxDecoration(color: const Color(0xFFDCFCE7), borderRadius: BorderRadius.circular(10.r)),
                                child: Text(
                                  'Shift: Morning 09:30 AM',
                                  style: GoogleFonts.inter(fontSize: 10.5.sp, fontWeight: FontWeight.w800, color: const Color(0xFF15803D)),
                                ),
                              ),
                            ],
                          ),
                          SizedBox(height: 12.h),
                          ..._halls.map((h) => _buildHallCard(h)),
                          SizedBox(height: 24.h),
                        ],
                      ),
              ),
            ),
          ],
        ),
      ),
      floatingActionButton: FloatingActionButton.extended(
        onPressed: () => _showAssignSupervisionModal(context),
        backgroundColor: const Color(0xFF1D4ED8),
        foregroundColor: Colors.white,
        icon: const Icon(Icons.person_pin_rounded),
        label: Text('Assign Invigilator', style: GoogleFonts.inter(fontWeight: FontWeight.w800, fontSize: 13.sp)),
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
                  'Supervision & Invigilation',
                  style: GoogleFonts.inter(fontSize: 18.sp, fontWeight: FontWeight.w800, color: Colors.white),
                ),
                Text(
                  'Hall Duty Allocation & Inspection Roster',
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
              child: const Icon(Icons.security_rounded, color: Colors.white, size: 20),
            ),
          ),
        ],
      ),
    );
  }

  Widget _buildMetricsOverview() {
    return Row(
      children: [
        Expanded(child: _metricCard('Exam Halls', '14', Icons.meeting_room_rounded, const Color(0xFF1D4ED8))),
        SizedBox(width: 8.w),
        Expanded(child: _metricCard('Invigilators', '28', Icons.badge_rounded, const Color(0xFF059669))),
        SizedBox(width: 8.w),
        Expanded(child: _metricCard('Students', '480', Icons.people_outline_rounded, const Color(0xFF7C3AED))),
        SizedBox(width: 8.w),
        Expanded(child: _metricCard('Incidents', '0', Icons.check_circle_outline_rounded, const Color(0xFF10B981))),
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

  Widget _buildHallCard(Map<String, dynamic> h) {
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
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Row(
            mainAxisAlignment: MainAxisAlignment.spaceBetween,
            children: [
              Expanded(
                child: Row(
                  children: [
                    Container(
                      padding: const EdgeInsets.all(6),
                      decoration: BoxDecoration(color: const Color(0xFFEFF6FF), borderRadius: BorderRadius.circular(8.r)),
                      child: Icon(Icons.meeting_room_rounded, color: const Color(0xFF1D4ED8), size: 18.sp),
                    ),
                    SizedBox(width: 8.w),
                    Expanded(
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Text(
                            h['hall'],
                            maxLines: 1,
                            overflow: TextOverflow.ellipsis,
                            style: GoogleFonts.inter(fontSize: 14.5.sp, fontWeight: FontWeight.w800, color: const Color(0xFF0F172A)),
                          ),
                          Text(
                            h['block'],
                            maxLines: 1,
                            overflow: TextOverflow.ellipsis,
                            style: GoogleFonts.inter(fontSize: 10.5.sp, color: const Color(0xFF64748B)),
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
                decoration: BoxDecoration(color: const Color(0xFFDCFCE7), borderRadius: BorderRadius.circular(8.r)),
                child: Text(h['status'], style: GoogleFonts.inter(fontSize: 10.sp, fontWeight: FontWeight.w800, color: const Color(0xFF15803D))),
              ),
            ],
          ),
          SizedBox(height: 12.h),
          Container(
            padding: EdgeInsets.all(10.w),
            decoration: BoxDecoration(color: const Color(0xFFF8FAFC), borderRadius: BorderRadius.circular(12.r)),
            child: Row(
              children: [
                CircleAvatar(
                  radius: 18.r,
                  backgroundImage: NetworkImage(h['avatar']),
                  onBackgroundImageError: (exception, stackTrace) {},
                  child: const Icon(Icons.person, color: Colors.blue),
                ),
                SizedBox(width: 10.w),
                Expanded(
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Text(h['invigilator'], style: GoogleFonts.inter(fontSize: 13.sp, fontWeight: FontWeight.w800, color: const Color(0xFF1E293B))),
                      Text(h['role'], style: GoogleFonts.inter(fontSize: 10.5.sp, color: const Color(0xFF1D4ED8), fontWeight: FontWeight.w700)),
                    ],
                  ),
                ),
                Column(
                  crossAxisAlignment: CrossAxisAlignment.end,
                  children: [
                    Text('${h['students']} Candidates', style: GoogleFonts.inter(fontSize: 11.5.sp, fontWeight: FontWeight.w800, color: const Color(0xFF0F172A))),
                    Text(h['timing'], style: GoogleFonts.inter(fontSize: 10.sp, color: const Color(0xFF64748B))),
                  ],
                ),
              ],
            ),
          ),
        ],
      ),
    );
  }

  void _showAssignSupervisionModal(BuildContext context) {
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
              Text('Assign Invigilation Duty', style: GoogleFonts.inter(fontSize: 18.sp, fontWeight: FontWeight.w900, color: const Color(0xFF0F172A))),
              SizedBox(height: 16.h),
              _field('Exam Hall Number', 'e.g. Exam Hall 103'),
              SizedBox(height: 10.h),
              _field('Assigned Teacher Name', 'e.g. Abdul Kareem'),
              SizedBox(height: 10.h),
              _field('Subject & Class', 'e.g. Mathematics - Class 10'),
              SizedBox(height: 10.h),
              _field('Shift Timing', 'e.g. 09:30 AM – 12:30 PM'),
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
                      const SnackBar(content: Text('Invigilator duty allocated!'), behavior: SnackBarBehavior.floating),
                    );
                  },
                  child: Text('Confirm Roster Assignment', style: GoogleFonts.inter(fontSize: 14.sp, fontWeight: FontWeight.w800)),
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
