import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:flutter_animate/flutter_animate.dart';
import 'package:flutter_screenutil/flutter_screenutil.dart';
import 'package:google_fonts/google_fonts.dart';
import 'package:jhschool/state/app_state.dart';
import 'package:jhschool/widgets/notification_sheet.dart';
import 'package:jhschool/widgets/qr_barcode_widgets.dart';

class BusRouteInfo {
  final String? routeId;
  final String busNo;
  final String routeName;
  final String vehicleNo;
  final String driverName;
  final String phone;
  final String timing;
  final int studentCount;
  final int capacity;
  final String status;
  final Color statusColor;
  final List<String> stops;

  BusRouteInfo({
    this.routeId,
    required this.busNo,
    required this.routeName,
    required this.vehicleNo,
    required this.driverName,
    required this.phone,
    required this.timing,
    required this.studentCount,
    required this.capacity,
    required this.status,
    required this.statusColor,
    required this.stops,
  });
}

class TeacherTransportScreen extends StatefulWidget {
  final AppState? state;

  const TeacherTransportScreen({super.key, this.state});

  @override
  State<TeacherTransportScreen> createState() => _TeacherTransportScreenState();
}

class _TeacherTransportScreenState extends State<TeacherTransportScreen> {
  bool _isLiveLoaded = false;
  String _vanScanType = 'Pickup';
  bool _isScanningBarcode = false;
  final TextEditingController _barcodeCtrl = TextEditingController();
  List<Map<String, dynamic>> _qrAllocations = const [];
  final List<Map<String, String>> _recentBarcodeLogs = [];
  final List<BusRouteInfo> _routes = [
    BusRouteInfo(
      busNo: 'Bus 01',
      routeName: 'Route A: North Campus & Main Town',
      vehicleNo: 'TN 09 AB 1234',
      driverName: 'Mr. Murugan',
      phone: '+91 98765 43210',
      timing: '07:30 AM – 04:30 PM',
      studentCount: 38,
      capacity: 40,
      status: 'On Route • Near Anna Nagar',
      statusColor: const Color(0xFF16A34A),
      stops: ['Collectorate', 'Central Bus Stand', 'Anna Nagar', 'Church Corner', 'JH School Campus'],
    ),
    BusRouteInfo(
      busNo: 'Bus 02',
      routeName: 'Route B: East Zone & South Bypass',
      vehicleNo: 'TN 09 CD 5678',
      driverName: 'Mr. Selvam',
      phone: '+91 98765 43211',
      timing: '07:45 AM – 04:45 PM',
      studentCount: 35,
      capacity: 40,
      status: 'Arrived at School Campus',
      statusColor: const Color(0xFF2563EB),
      stops: ['South Bypass', 'Kamaraj Nagar', 'Hospital Circle', 'JH School Campus'],
    ),
    BusRouteInfo(
      busNo: 'Bus 03',
      routeName: 'Route C: West Gate & Railway Colony',
      vehicleNo: 'TN 09 EF 9012',
      driverName: 'Mr. Antony',
      phone: '+91 98765 43212',
      timing: '07:30 AM – 04:30 PM',
      studentCount: 39,
      capacity: 40,
      status: 'On Route • Near Station',
      statusColor: const Color(0xFF16A34A),
      stops: ['Railway Station', 'Market Road', 'Police Colony', 'JH School Campus'],
    ),
    BusRouteInfo(
      busNo: 'Bus 04',
      routeName: 'Route D: Lake Area & Hill View',
      vehicleNo: 'TN 09 GH 3456',
      driverName: 'Mr. Prakash',
      phone: '+91 98765 43213',
      timing: '08:00 AM – 05:00 PM',
      studentCount: 30,
      capacity: 40,
      status: 'Scheduled for 04:30 PM',
      statusColor: const Color(0xFFD97706),
      stops: ['Hill View', 'Lake Road', 'Gandhi Statue', 'JH School Campus'],
    ),
  ];

  @override
  void initState() {
    super.initState();
    if (widget.state?.hasApiSession == true) {
      _loadTransport();
    }
  }

  @override
  void dispose() {
    _barcodeCtrl.dispose();
    super.dispose();
  }

  String get _todayIso {
    final now = DateTime.now();
    return '${now.year}-${now.month.toString().padLeft(2, '0')}-${now.day.toString().padLeft(2, '0')}';
  }

  Future<void> _loadTransport() async {
    final state = widget.state;
    if (state == null) return;
    try {
      final qrBoot = await state.teacherService.fetchQrBootstrap();
      final qrRecs = await state.teacherService.fetchQrRecords(
        type: 'vanbus',
        date: _todayIso,
      );
      if (mounted) {
        setState(() {
          _qrAllocations = ((qrBoot['studentAllocations'] as List?) ?? const [])
              .whereType<Map<String, dynamic>>()
              .toList();
          if (qrRecs.isNotEmpty) {
            _recentBarcodeLogs
              ..clear()
              ..addAll(qrRecs.take(5).map((r) => {
                    'name': (r['name'] ?? r['studentName'] ?? 'Student').toString(),
                    'code': (r['vanBarcode'] ?? 'VAN-${r['admissionNo'] ?? r['personId'] ?? ''}').toString(),
                    'status': '${r['status'] ?? 'Boarded'} (${r['attendanceType'] ?? 'Pickup'})',
                    'time': (r['scanTime'] ?? '').toString(),
                  }));
          }
        });
      }
    } catch (_) {}
    try {
      final data = await state.teacherService.fetchTransportBootstrap();
      final branchId = state.activeBranchId;
      final routes = data.routes.where((r) {
        if (branchId == 'all') return true;
        return (r['branchId'] ?? '1').toString() == branchId;
      }).toList();
      if (routes.isEmpty || !mounted) return;

      final vehicleById = {
        for (final v in data.vehicles) (v['id'] ?? '').toString(): v,
      };
      final driverById = {
        for (final d in data.drivers) (d['id'] ?? '').toString(): d,
      };

      setState(() {
        _isLiveLoaded = true;
        _routes
          ..clear()
          ..addAll(routes.asMap().entries.map((entry) {
            final idx = entry.key;
            final r = entry.value;
            final rId = (r['id'] ?? '').toString();
            final veh = vehicleById[(r['vehicleId'] ?? '').toString()];
            final drv = driverById[(r['driverId'] ?? veh?['driverId'] ?? '').toString()];
            final routeStops = data.stoppages
                .where((s) => (s['routeId'] ?? '').toString() == rId)
                .map((s) => (s['stopName'] ?? s['name'] ?? '').toString())
                .where((s) => s.isNotEmpty)
                .toList();
            final allocated = data.studentAllocations
                .where((a) => (a['routeId'] ?? '').toString() == rId)
                .length;
            final capacity = (veh?['capacity'] as num?)?.toInt() ?? 40;
            final status = (r['status'] ?? 'Active').toString();

            return BusRouteInfo(
              routeId: rId,
              busNo: 'Bus ${(idx + 1).toString().padLeft(2, '0')}',
              routeName: (r['routeName'] ?? r['name'] ?? 'Route ${idx + 1}').toString(),
              vehicleNo: (veh?['vehicleNo'] ?? veh?['registrationNo'] ?? 'Assigned').toString(),
              driverName: (drv?['name'] ?? 'Driver').toString(),
              phone: (drv?['mobile'] ?? '+91 98765 00000').toString(),
              timing: (r['timing'] ?? '07:30 AM – 04:30 PM').toString(),
              studentCount: allocated,
              capacity: capacity,
              status: status,
              statusColor: status.toLowerCase().contains('active')
                  ? const Color(0xFF16A34A)
                  : const Color(0xFF2563EB),
              stops: routeStops.isNotEmpty ? routeStops : ['Main Campus'],
            );
          }));
      });
    } catch (_) {}
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      backgroundColor: const Color(0xFFF0F4FA),
      body: SafeArea(
        top: false,
        child: Column(
          children: [
            // 1. Top Header with Deep Blue Wave
            _buildTopHeader(context),

            // 2. Body
            Expanded(
              child: SingleChildScrollView(
                physics: const BouncingScrollPhysics(),
                child: Padding(
                  padding: EdgeInsets.symmetric(horizontal: 14.w),
                  child: Column(
                    children: [
                      SizedBox(height: 12.h),

                      // Hero Banner
                      _buildHeroBanner(),

                      SizedBox(height: 14.h),

                      // 4 Summary Metrics Cards
                      _buildMetricsRow(),

                      SizedBox(height: 14.h),

                      // Van Barcode Attendance Scanner Card
                      _buildVanBarcodeScannerCard(),

                      SizedBox(height: 14.h),

                      // Bus Route Cards List
                      ListView.separated(
                        shrinkWrap: true,
                        physics: const NeverScrollableScrollPhysics(),
                        itemCount: _routes.length,
                        separatorBuilder: (context, index) => SizedBox(height: 12.h),
                        itemBuilder: (context, index) {
                          return _buildRouteCard(_routes[index], index);
                        },
                      ),

                      SizedBox(height: 24.h),
                    ],
                  ),
                ),
              ),
            ),
          ],
        ),
      ),
    );
  }

  /// 1. Top Header
  Widget _buildTopHeader(BuildContext context) {
    return Container(
      width: double.infinity,
      padding: EdgeInsets.fromLTRB(16.w, 42.h, 16.w, 16.h),
      decoration: const BoxDecoration(
        gradient: LinearGradient(
          colors: [
            Color(0xFF0A4FB2),
            Color(0xFF1263CB),
            Color(0xFF1D4ED8),
            Color(0xFF2563EB),
          ],
          begin: Alignment.topLeft,
          end: Alignment.bottomRight,
        ),
        borderRadius: BorderRadius.only(
          bottomLeft: Radius.circular(26),
          bottomRight: Radius.circular(26),
        ),
      ),
      child: Row(
        mainAxisAlignment: MainAxisAlignment.spaceBetween,
        children: [
          Material(
            color: Colors.transparent,
            child: InkWell(
              onTap: () {
                HapticFeedback.lightImpact();
                if (widget.state != null) {
                  widget.state!.navigate('teacher-overview');
                } else {
                  Navigator.of(context).maybePop();
                }
              },
              borderRadius: BorderRadius.circular(12.r),
              child: Container(
                padding: EdgeInsets.all(6.w),
                decoration: BoxDecoration(
                  color: Colors.white.withValues(alpha: 0.15),
                  shape: BoxShape.circle,
                ),
                child: Icon(Icons.arrow_back_rounded, color: Colors.white, size: 22.sp),
              ),
            ),
          ),
          Expanded(
            child: Row(
              mainAxisAlignment: MainAxisAlignment.center,
              children: [
                Icon(Icons.account_balance_rounded, color: Colors.white, size: 22.sp),
                SizedBox(width: 8.w),
                Column(
                  mainAxisSize: MainAxisSize.min,
                  children: [
                    Text(
                      widget.state?.selectedInstitution.name ?? 'JH SCHOOL',
                      style: GoogleFonts.inter(
                        color: Colors.white,
                        fontSize: 18.sp,
                        fontWeight: FontWeight.w900,
                        letterSpacing: 0.5,
                      ),
                    ),
                    Text(
                      'Teacher Portal',
                      style: GoogleFonts.inter(
                        color: Colors.white.withValues(alpha: 0.88),
                        fontSize: 11.5.sp,
                        fontWeight: FontWeight.w600,
                      ),
                    ),
                  ],
                ),
              ],
            ),
          ),
          Material(
            color: Colors.transparent,
            child: InkWell(
              onTap: () {
                HapticFeedback.lightImpact();
                if (widget.state != null) {
                  showModalBottomSheet(
                    context: context,
                    isScrollControlled: true,
                    backgroundColor: Colors.transparent,
                    builder: (ctx) => NotificationSheet(state: widget.state!),
                  );
                }
              },
              borderRadius: BorderRadius.circular(12.r),
              child: Padding(
                padding: EdgeInsets.all(4.w),
                child: Icon(Icons.notifications_rounded, color: Colors.white, size: 24.sp),
              ),
            ),
          ),
        ],
      ),
    );
  }

  /// 2. Hero Banner
  Widget _buildHeroBanner() {
    return Container(
      width: double.infinity,
      padding: EdgeInsets.symmetric(horizontal: 16.w, vertical: 14.h),
      decoration: BoxDecoration(
        color: Colors.white,
        borderRadius: BorderRadius.circular(22.r),
        border: Border.all(color: const Color(0xFFE2E8F0)),
        boxShadow: [
          BoxShadow(
            color: const Color(0xFF0F172A).withValues(alpha: 0.04),
            blurRadius: 12,
            offset: const Offset(0, 4),
          ),
        ],
      ),
      child: Row(
        children: [
          Container(
            width: 52.w,
            height: 52.w,
            decoration: BoxDecoration(
              gradient: const LinearGradient(
                colors: [Color(0xFFFBBF24), Color(0xFFD97706)],
                begin: Alignment.topLeft,
                end: Alignment.bottomRight,
              ),
              borderRadius: BorderRadius.circular(16.r),
              boxShadow: [
                BoxShadow(
                  color: const Color(0xFFD97706).withValues(alpha: 0.28),
                  blurRadius: 10,
                  offset: const Offset(0, 4),
                ),
              ],
            ),
            child: Center(
              child: Icon(Icons.directions_bus_rounded, color: Colors.white, size: 28.sp),
            ),
          ),
          SizedBox(width: 14.w),
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(
                  'Transport & Bus Routes',
                  style: GoogleFonts.inter(
                    fontSize: 18.sp,
                    fontWeight: FontWeight.w900,
                    color: const Color(0xFF0F172A),
                  ),
                ),
                SizedBox(height: 3.h),
                Text(
                  'Track school buses, routes and assigned student lists',
                  style: GoogleFonts.inter(
                    fontSize: 12.sp,
                    fontWeight: FontWeight.w500,
                    color: const Color(0xFF64748B),
                  ),
                ),
              ],
            ),
          ),
        ],
      ),
    );
  }

  /// 3. Summary Metrics
  Widget _buildMetricsRow() {
    final busCount = _isLiveLoaded ? '${_routes.length}' : '4';
    final totalStudents = _isLiveLoaded
        ? '${_routes.fold<int>(0, (sum, r) => sum + r.studentCount)}'
        : '142';
    final metrics = [
      {'label': 'Total Buses', 'val': busCount, 'color': const Color(0xFF2563EB), 'bg': const Color(0xFFEFF6FF)},
      {'label': 'Active Routes', 'val': busCount, 'color': const Color(0xFF16A34A), 'bg': const Color(0xFFF0FDF4)},
      {'label': 'In Transit', 'val': totalStudents, 'color': const Color(0xFFD97706), 'bg': const Color(0xFFFFFBEB)},
      {'label': 'On-Time', 'val': '98%', 'color': const Color(0xFF7C3AED), 'bg': const Color(0xFFFAF5FF)},
    ];

    return Row(
      children: metrics.map((m) {
        return Expanded(
          child: Container(
            margin: EdgeInsets.symmetric(horizontal: 3.w),
            padding: EdgeInsets.symmetric(vertical: 10.h, horizontal: 4.w),
            decoration: BoxDecoration(
              color: m['bg'] as Color,
              borderRadius: BorderRadius.circular(14.r),
              border: Border.all(color: (m['color'] as Color).withValues(alpha: 0.2)),
            ),
            child: Column(
              children: [
                Text(
                  m['val'] as String,
                  style: GoogleFonts.inter(
                    fontSize: 16.sp,
                    fontWeight: FontWeight.w900,
                    color: m['color'] as Color,
                  ),
                ),
                SizedBox(height: 2.h),
                FittedBox(
                  fit: BoxFit.scaleDown,
                  child: Text(
                    m['label'] as String,
                    style: GoogleFonts.inter(
                      fontSize: 10.sp,
                      fontWeight: FontWeight.w700,
                      color: const Color(0xFF475569),
                    ),
                  ),
                ),
              ],
            ),
          ),
        );
      }).toList(),
    );
  }

  /// 4. Bus Route Card
  Widget _buildRouteCard(BusRouteInfo r, int index) {
    return Container(
      padding: EdgeInsets.all(14.w),
      decoration: BoxDecoration(
        color: Colors.white,
        borderRadius: BorderRadius.circular(20.r),
        border: Border.all(color: const Color(0xFFE2E8F0)),
        boxShadow: [
          BoxShadow(
            color: const Color(0xFF0F172A).withValues(alpha: 0.03),
            blurRadius: 10,
            offset: const Offset(0, 3),
          ),
        ],
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          // Header Row: Bus Tag + Status Pill
          Row(
            mainAxisAlignment: MainAxisAlignment.spaceBetween,
            children: [
              Container(
                padding: EdgeInsets.symmetric(horizontal: 10.w, vertical: 4.h),
                decoration: BoxDecoration(
                  color: const Color(0xFFEFF6FF),
                  borderRadius: BorderRadius.circular(8.r),
                ),
                child: Text(
                  r.busNo,
                  style: GoogleFonts.inter(
                    fontSize: 12.sp,
                    fontWeight: FontWeight.w800,
                    color: const Color(0xFF1D4ED8),
                  ),
                ),
              ),
              SizedBox(width: 8.w),
              Flexible(
                child: Container(
                  padding: EdgeInsets.symmetric(horizontal: 10.w, vertical: 4.h),
                  decoration: BoxDecoration(
                    color: r.statusColor.withValues(alpha: 0.12),
                    borderRadius: BorderRadius.circular(10.r),
                  ),
                  child: Row(
                    mainAxisSize: MainAxisSize.min,
                    children: [
                      Container(
                        width: 6.w,
                        height: 6.w,
                        decoration: BoxDecoration(
                          color: r.statusColor,
                          shape: BoxShape.circle,
                        ),
                      ),
                      SizedBox(width: 5.w),
                      Flexible(
                        child: Text(
                          r.status,
                          maxLines: 1,
                          overflow: TextOverflow.ellipsis,
                          style: GoogleFonts.inter(
                            fontSize: 11.sp,
                            fontWeight: FontWeight.w800,
                            color: r.statusColor,
                          ),
                        ),
                      ),
                    ],
                  ),
                ),
              ),
            ],
          ),

          SizedBox(height: 10.h),

          // Route Name
          Text(
            r.routeName,
            style: GoogleFonts.inter(
              fontSize: 15.sp,
              fontWeight: FontWeight.w800,
              color: const Color(0xFF0F172A),
            ),
          ),

          SizedBox(height: 6.h),

          // Vehicle & Timing
          FittedBox(
            fit: BoxFit.scaleDown,
            alignment: Alignment.centerLeft,
            child: Row(
              children: [
                Icon(Icons.directions_bus_outlined, size: 14.sp, color: const Color(0xFF64748B)),
                SizedBox(width: 4.w),
                Text(
                  r.vehicleNo,
                  style: GoogleFonts.inter(fontSize: 11.5.sp, color: const Color(0xFF475569), fontWeight: FontWeight.w600),
                ),
                SizedBox(width: 14.w),
                Icon(Icons.schedule_rounded, size: 14.sp, color: const Color(0xFF64748B)),
                SizedBox(width: 4.w),
                Text(
                  r.timing,
                  style: GoogleFonts.inter(fontSize: 11.5.sp, color: const Color(0xFF475569), fontWeight: FontWeight.w600),
                ),
              ],
            ),
          ),

          SizedBox(height: 10.h),
          const Divider(height: 1, color: Color(0xFFF1F5F9)),
          SizedBox(height: 10.h),

          // Driver & Call + Students Count
          Row(
            children: [
              CircleAvatar(
                radius: 14.r,
                backgroundColor: const Color(0xFFF1F5F9),
                child: Icon(Icons.person, size: 16.sp, color: const Color(0xFF475569)),
              ),
              SizedBox(width: 8.w),
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(
                      r.driverName,
                      maxLines: 1,
                      overflow: TextOverflow.ellipsis,
                      style: GoogleFonts.inter(fontSize: 12.5.sp, fontWeight: FontWeight.w700, color: const Color(0xFF1E293B)),
                    ),
                    Text(
                      'Driver',
                      style: GoogleFonts.inter(fontSize: 10.sp, color: const Color(0xFF64748B)),
                    ),
                  ],
                ),
              ),
              SizedBox(width: 8.w),
              Container(
                padding: EdgeInsets.symmetric(horizontal: 8.w, vertical: 4.h),
                decoration: BoxDecoration(
                  color: const Color(0xFFF8FAFC),
                  borderRadius: BorderRadius.circular(8.r),
                ),
                child: Text(
                  '${r.studentCount}/${r.capacity}',
                  style: GoogleFonts.inter(
                    fontSize: 11.sp,
                    fontWeight: FontWeight.w700,
                    color: const Color(0xFF334155),
                  ),
                ),
              ),
              SizedBox(width: 6.w),
              InkWell(
                onTap: () => _openRouteBarcodeSheet(r),
                borderRadius: BorderRadius.circular(10.r),
                child: Container(
                  padding: EdgeInsets.symmetric(horizontal: 10.w, vertical: 6.h),
                  decoration: BoxDecoration(
                    color: const Color(0xFFEEF2FF),
                    borderRadius: BorderRadius.circular(10.r),
                    border: Border.all(color: const Color(0xFFC7D2FE)),
                  ),
                  child: Row(
                    mainAxisSize: MainAxisSize.min,
                    children: [
                      Icon(Icons.qr_code_scanner_rounded, color: const Color(0xFF4338CA), size: 15.sp),
                      SizedBox(width: 4.w),
                      Text(
                        'Barcode',
                        style: GoogleFonts.inter(
                          fontSize: 10.5.sp,
                          fontWeight: FontWeight.w800,
                          color: const Color(0xFF4338CA),
                        ),
                      ),
                    ],
                  ),
                ),
              ),
              SizedBox(width: 6.w),
              IconButton(
                padding: EdgeInsets.zero,
                constraints: const BoxConstraints(),
                icon: Container(
                  padding: EdgeInsets.all(6.w),
                  decoration: const BoxDecoration(
                    color: Color(0xFFDCFCE7),
                    shape: BoxShape.circle,
                  ),
                  child: const Icon(Icons.call_rounded, color: Color(0xFF16A34A), size: 16),
                ),
                onPressed: () {
                  HapticFeedback.lightImpact();
                  ScaffoldMessenger.of(context).showSnackBar(
                    SnackBar(content: Text('Calling ${r.driverName} (${r.phone})...')),
                  );
                },
              ),
            ],
          ),

          SizedBox(height: 8.h),

          // Stops row
          Container(
            padding: EdgeInsets.all(8.w),
            decoration: BoxDecoration(
              color: const Color(0xFFF8FAFC),
              borderRadius: BorderRadius.circular(10.r),
            ),
            child: Row(
              children: [
                Icon(Icons.pin_drop_rounded, size: 14.sp, color: const Color(0xFF2563EB)),
                SizedBox(width: 6.w),
                Expanded(
                  child: Text(
                    r.stops.join(' ➔ '),
                    maxLines: 1,
                    overflow: TextOverflow.ellipsis,
                    style: GoogleFonts.inter(
                      fontSize: 11.sp,
                      color: const Color(0xFF475569),
                      fontWeight: FontWeight.w500,
                    ),
                  ),
                ),
              ],
            ),
          ),
        ],
      ),
    ).animate(delay: (index * 35).ms).fadeIn(duration: 250.ms);
  }

  Future<void> _submitVanBarcodeScan(String rawToken, {Map<String, dynamic>? studentAlloc}) async {
    final token = rawToken.trim();
    if (token.isEmpty) {
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(content: Text('Scan or enter a Van Barcode (e.g. VAN-1001).')),
      );
      return;
    }
    setState(() => _isScanningBarcode = true);
    final messenger = ScaffoldMessenger.of(context);
    final state = widget.state;
    final expectedStatus = _vanScanType == 'Drop' ? 'Dropped' : 'Boarded';

    if (state != null && state.hasApiSession) {
      try {
        final personId = studentAlloc != null
            ? (studentAlloc['studentId'] ?? studentAlloc['id'] ?? '').toString()
            : null;
        final res = await state.teacherService.scanQrOrBarcode(
          type: 'vanbus',
          date: _todayIso,
          personId: (personId != null && personId.isNotEmpty) ? personId : null,
          barcode: token,
          identifier: token,
          attendanceType: _vanScanType,
          attendanceMode: 'Barcode',
          status: expectedStatus,
          branchId: state.activeBranchId,
        );
        final rec = (res['record'] as Map<String, dynamic>?) ?? const {};
        if (!mounted) return;
        setState(() {
          _isScanningBarcode = false;
          _barcodeCtrl.clear();
          _recentBarcodeLogs.insert(0, {
            'name': (rec['name'] ?? studentAlloc?['studentName'] ?? token).toString(),
            'code': (rec['vanBarcode'] ?? token).toString(),
            'status': '${rec['status'] ?? expectedStatus} ($_vanScanType)',
            'time': (rec['scanTime'] ?? '').toString(),
          });
        });
        messenger.showSnackBar(
          SnackBar(
            backgroundColor: const Color(0xFF4338CA),
            content: Text('${rec['name'] ?? token} marked ${rec['status'] ?? expectedStatus} via Van Barcode'),
          ),
        );
        return;
      } catch (e) {
        if (!mounted) return;
        setState(() => _isScanningBarcode = false);
        messenger.showSnackBar(
          SnackBar(
            backgroundColor: const Color(0xFFB91C1C),
            content: Text(e.toString().replaceFirst(RegExp(r'^ApiException\(\d+\):\s*'), '')),
          ),
        );
        return;
      }
    }

    setState(() {
      _isScanningBarcode = false;
      _barcodeCtrl.clear();
      _recentBarcodeLogs.insert(0, {
        'name': (studentAlloc?['studentName'] ?? 'Van Pass ($token)').toString(),
        'code': token,
        'status': '$expectedStatus ($_vanScanType)',
        'time': TimeOfDay.now().format(context),
      });
    });
  }

  Widget _buildVanBarcodeScannerCard() {
    return Container(
      width: double.infinity,
      padding: EdgeInsets.all(14.w),
      decoration: BoxDecoration(
        color: Colors.white,
        borderRadius: BorderRadius.circular(20.r),
        border: Border.all(color: const Color(0xFFC7D2FE)),
        boxShadow: [
          BoxShadow(
            color: const Color(0xFF4338CA).withValues(alpha: 0.06),
            blurRadius: 12,
            offset: const Offset(0, 4),
          ),
        ],
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Row(
            children: [
              Container(
                padding: EdgeInsets.all(8.w),
                decoration: BoxDecoration(
                  color: const Color(0xFFEEF2FF),
                  borderRadius: BorderRadius.circular(12.r),
                ),
                child: Icon(Icons.qr_code_scanner_rounded, color: const Color(0xFF4338CA), size: 20.sp),
              ),
              SizedBox(width: 10.w),
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(
                      'Van Barcode Attendance',
                      style: GoogleFonts.inter(
                        fontSize: 14.sp,
                        fontWeight: FontWeight.w800,
                        color: const Color(0xFF0F172A),
                      ),
                    ),
                    Text(
                      'Scan 1D student van barcode pass for Pickup or Drop',
                      style: GoogleFonts.inter(
                        fontSize: 11.sp,
                        color: const Color(0xFF64748B),
                      ),
                    ),
                  ],
                ),
              ),
              Container(
                padding: EdgeInsets.symmetric(horizontal: 6.w, vertical: 3.h),
                decoration: BoxDecoration(
                  color: const Color(0xFFF1F5F9),
                  borderRadius: BorderRadius.circular(10.r),
                ),
                child: Row(
                  mainAxisSize: MainAxisSize.min,
                  children: ['Pickup', 'Drop'].map((t) {
                    final sel = _vanScanType == t;
                    return GestureDetector(
                      onTap: () => setState(() => _vanScanType = t),
                      child: Container(
                        padding: EdgeInsets.symmetric(horizontal: 8.w, vertical: 4.h),
                        decoration: BoxDecoration(
                          color: sel ? const Color(0xFF4338CA) : Colors.transparent,
                          borderRadius: BorderRadius.circular(8.r),
                        ),
                        child: Text(
                          t,
                          style: GoogleFonts.inter(
                            fontSize: 10.5.sp,
                            fontWeight: FontWeight.w700,
                            color: sel ? Colors.white : const Color(0xFF475569),
                          ),
                        ),
                      ),
                    );
                  }).toList(),
                ),
              ),
            ],
          ),
          SizedBox(height: 10.h),
          Row(
            children: [
              Expanded(
                child: TextField(
                  controller: _barcodeCtrl,
                  onSubmitted: (v) => _submitVanBarcodeScan(v),
                  style: GoogleFonts.inter(fontSize: 12.5.sp),
                  decoration: InputDecoration(
                    hintText: 'Scan Van Barcode (VAN-1001) or Adm No...',
                    isDense: true,
                    contentPadding: EdgeInsets.symmetric(horizontal: 12.w, vertical: 10.h),
                    border: OutlineInputBorder(
                      borderRadius: BorderRadius.circular(12.r),
                      borderSide: const BorderSide(color: Color(0xFFE2E8F0)),
                    ),
                  ),
                ),
              ),
              SizedBox(width: 8.w),
              ElevatedButton(
                onPressed: _isScanningBarcode ? null : () => _submitVanBarcodeScan(_barcodeCtrl.text),
                style: ElevatedButton.styleFrom(
                  backgroundColor: const Color(0xFF4338CA),
                  foregroundColor: Colors.white,
                  padding: EdgeInsets.symmetric(horizontal: 14.w, vertical: 11.h),
                  shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(12.r)),
                ),
                child: Text(
                  _isScanningBarcode ? '...' : 'Scan $_vanScanType',
                  style: GoogleFonts.inter(fontSize: 11.5.sp, fontWeight: FontWeight.w700),
                ),
              ),
            ],
          ),
          if (_recentBarcodeLogs.isNotEmpty) ...[
            SizedBox(height: 10.h),
            Wrap(
              spacing: 6.w,
              runSpacing: 6.h,
              children: _recentBarcodeLogs.take(3).map((log) {
                return Container(
                  padding: EdgeInsets.symmetric(horizontal: 8.w, vertical: 4.h),
                  decoration: BoxDecoration(
                    color: const Color(0xFFF8FAFC),
                    borderRadius: BorderRadius.circular(8.r),
                    border: Border.all(color: const Color(0xFFE2E8F0)),
                  ),
                  child: Text(
                    '${log['name']} • ${log['status']} ${log['time']}',
                    style: GoogleFonts.inter(
                      fontSize: 10.sp,
                      fontWeight: FontWeight.w600,
                      color: const Color(0xFF334155),
                    ),
                  ),
                );
              }).toList(),
            ),
          ],
        ],
      ),
    );
  }

  void _openRouteBarcodeSheet(BusRouteInfo route) {
    final routeStudents = _qrAllocations.where((a) {
      if (route.routeId == null) return true;
      return (a['routeId'] ?? '').toString() == route.routeId;
    }).toList();

    showModalBottomSheet(
      context: context,
      isScrollControlled: true,
      backgroundColor: Colors.white,
      shape: RoundedRectangleBorder(
        borderRadius: BorderRadius.vertical(top: Radius.circular(24.r)),
      ),
      builder: (ctx) => Padding(
        padding: EdgeInsets.fromLTRB(16.w, 16.h, 16.w, 24.h),
        child: Column(
          mainAxisSize: MainAxisSize.min,
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Text(
              '${route.busNo} • Van Barcode Passes',
              style: GoogleFonts.inter(fontSize: 16.sp, fontWeight: FontWeight.w800),
            ),
            SizedBox(height: 4.h),
            Text(
              '${route.routeName} (${route.vehicleNo})',
              style: GoogleFonts.inter(fontSize: 12.sp, color: const Color(0xFF64748B)),
            ),
            SizedBox(height: 12.h),
            if (routeStudents.isEmpty)
              Center(
                child: Padding(
                  padding: EdgeInsets.symmetric(vertical: 12.h),
                  child: Column(
                    children: [
                      const VanBarcodeWidget(code: 'VAN-1001', width: 200, height: 48, badgeLabel: 'SAMPLE VAN PASS'),
                      SizedBox(height: 8.h),
                      Text(
                        'Scan a student Van Barcode above to mark Pickup/Drop.',
                        style: GoogleFonts.inter(fontSize: 12.sp, color: const Color(0xFF64748B)),
                      ),
                    ],
                  ),
                ),
              )
            else
              SizedBox(
                height: 260.h,
                child: ListView.separated(
                  itemCount: routeStudents.length,
                  separatorBuilder: (_, _) => const Divider(height: 12),
                  itemBuilder: (_, idx) {
                    final alloc = routeStudents[idx];
                    final adm = (alloc['admissionNo'] ?? alloc['studentId'] ?? '').toString();
                    final bc = (alloc['vanBarcode'] ?? 'VAN-$adm').toString();
                    final name = (alloc['studentName'] ?? 'Student ${idx + 1}').toString();
                    return Row(
                      children: [
                        Expanded(
                          child: Column(
                            crossAxisAlignment: CrossAxisAlignment.start,
                            children: [
                              Text(name, style: GoogleFonts.inter(fontWeight: FontWeight.w700, fontSize: 13.sp)),
                              Text(bc, style: GoogleFonts.robotoMono(fontSize: 11.sp, color: const Color(0xFF4338CA))),
                            ],
                          ),
                        ),
                        ElevatedButton(
                          onPressed: () {
                            Navigator.of(ctx).pop();
                            _submitVanBarcodeScan(bc, studentAlloc: alloc);
                          },
                          style: ElevatedButton.styleFrom(
                            backgroundColor: const Color(0xFF4338CA),
                            foregroundColor: Colors.white,
                            padding: EdgeInsets.symmetric(horizontal: 12.w, vertical: 8.h),
                          ),
                          child: Text('Scan $_vanScanType', style: const TextStyle(fontSize: 11)),
                        ),
                      ],
                    );
                  },
                ),
              ),
          ],
        ),
      ),
    );
  }
}
