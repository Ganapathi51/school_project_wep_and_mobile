import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:flutter_animate/flutter_animate.dart';
import 'package:flutter_screenutil/flutter_screenutil.dart';
import 'package:google_fonts/google_fonts.dart';
import 'package:jhschool/modules/admin/services/admin_service.dart';
import 'package:jhschool/state/app_state.dart';
import 'package:jhschool/widgets/notification_sheet.dart';

class StudentFeesScreen extends StatefulWidget {
  final AppState? state;

  const StudentFeesScreen({super.key, this.state});

  @override
  State<StudentFeesScreen> createState() => _StudentFeesScreenState();
}

class _StudentFeesScreenState extends State<StudentFeesScreen> {
  int _refreshKey = 0;

  // View state: 'list' (Screen 1: Fees overview) or 'detail' (Screen 2: Fee breakdown & status)
  String _currentView = 'list';
  String _activeFilter = 'All';

  // Selected fee item for detail view (defaulting to Term 2 Fees as shown in Screen 2 mockup)
  late Map<String, dynamic> _selectedFee;
  String _totalFeesLabel = '₹ 24,000';
  String _paidFeesLabel = '₹ 16,000';
  String _pendingFeesLabel = '₹ 8,000';
  Map<String, dynamic>? _transportAccess;

  // Fees List matching Screen 1 exactly
  final List<Map<String, dynamic>> _feesList = [
    {
      'id': 'term_1',
      'title': 'Term 1 Fees',
      'period': 'Apr 2025 - Jun 2025',
      'amount': '₹ 8,000',
      'amountNum': 8000,
      'status': 'Paid',
      'statusColor': const Color(0xFF16A34A),
      'statusBg': const Color(0xFFDCFCE7),
      'statusIcon': Icons.check_circle_rounded,
      'dueDate': '10 Apr 2025',
      'breakdown': [
        {'item': 'Tuition Fee', 'amount': '₹ 5,000'},
        {'item': 'Exam Fee', 'amount': '₹ 1,000'},
        {'item': 'Activity Fee', 'amount': '₹ 500'},
        {'item': 'Library Fee', 'amount': '₹ 500'},
        {'item': 'Transport Fee', 'amount': '₹ 1,000'},
      ],
      'receiptNo': 'RCP-2025-014',
      'paidDate': '05 Apr 2025',
      'paymentMode': 'School Office Cash',
    },
    {
      'id': 'term_2',
      'title': 'Term 2 Fees',
      'period': 'Jul 2025 - Sep 2025',
      'amount': '₹ 8,000',
      'amountNum': 8000,
      'status': 'Pending',
      'statusColor': const Color(0xFFD97706),
      'statusBg': const Color(0xFFFEF3C7),
      'statusIcon': Icons.access_time_filled_rounded,
      'dueDate': '10 Jul 2025',
      'breakdown': [
        {'item': 'Tuition Fee', 'amount': '₹ 5,000'},
        {'item': 'Exam Fee', 'amount': '₹ 1,000'},
        {'item': 'Activity Fee', 'amount': '₹ 500'},
        {'item': 'Library Fee', 'amount': '₹ 500'},
        {'item': 'Transport Fee', 'amount': '₹ 1,000'},
      ],
      'receiptNo': null,
      'paidDate': null,
      'paymentMode': null,
    },
    {
      'id': 'term_3',
      'title': 'Term 3 Fees',
      'period': 'Oct 2025 - Dec 2025',
      'amount': '₹ 8,000',
      'amountNum': 8000,
      'status': 'Not Due',
      'statusColor': const Color(0xFF64748B),
      'statusBg': const Color(0xFFF1F5F9),
      'statusIcon': Icons.hourglass_bottom_rounded,
      'dueDate': '10 Oct 2025',
      'breakdown': [
        {'item': 'Tuition Fee', 'amount': '₹ 5,000'},
        {'item': 'Exam Fee', 'amount': '₹ 1,000'},
        {'item': 'Activity Fee', 'amount': '₹ 500'},
        {'item': 'Library Fee', 'amount': '₹ 500'},
        {'item': 'Transport Fee', 'amount': '₹ 1,000'},
      ],
      'receiptNo': null,
      'paidDate': null,
      'paymentMode': null,
    },
    {
      'id': 'annual',
      'title': 'Annual Fees',
      'period': '2025 - 2026',
      'amount': '₹ 4,000',
      'amountNum': 4000,
      'status': 'Not Due',
      'statusColor': const Color(0xFF64748B),
      'statusBg': const Color(0xFFF1F5F9),
      'statusIcon': Icons.hourglass_bottom_rounded,
      'dueDate': '01 Jan 2026',
      'breakdown': [
        {'item': 'Books & Learning Kit', 'amount': '₹ 2,000'},
        {'item': 'Annual Sports & Activity', 'amount': '₹ 1,000'},
        {'item': 'School Development Fund', 'amount': '₹ 1,000'},
      ],
      'receiptNo': null,
      'paidDate': null,
      'paymentMode': null,
    },
  ];

  @override
  void initState() {
    super.initState();
    _selectedFee = _feesList[1]; // Term 2 Fees by default
    if (widget.state?.hasApiSession == true) {
      _loadFees();
    }
  }

  Future<void> _loadFees() async {
    final state = widget.state;
    if (state == null) return;
    try {
      final feesFuture = state.studentService.fetchMyFees();
      final transportFuture = state.studentService
          .fetchMyTransportStatus()
          .catchError((_) => <String, dynamic>{});
      final data = await feesFuture;
      final transportRes = await transportFuture;
      if (!mounted) return;
      final groupById = {
        for (final g in data.feesGroups) (g['id'] ?? '').toString(): g,
      };
      setState(() {
        _transportAccess = transportRes['access'] as Map<String, dynamic>?;
        _totalFeesLabel = '₹ ${formatIndianNumber(data.totalFees)}';
        _paidFeesLabel = '₹ ${formatIndianNumber(data.paidAmount)}';
        _pendingFeesLabel = '₹ ${formatIndianNumber(data.pendingAmount)}';
        if (data.allocations.isNotEmpty) {
          _feesList
            ..clear()
            ..addAll(data.allocations.map((a) {
              final net = ((a['totalFees'] as num?)?.toDouble() ?? 0) -
                  ((a['discount'] as num?)?.toDouble() ?? 0);
              final paid = (a['paidAmount'] as num?)?.toDouble() ?? 0;
              final due = (net - paid).clamp(0, double.infinity);
              final group = groupById[(a['feesGroupId'] ?? '').toString()];
              final status = due <= 0
                  ? 'Paid'
                  : (a['status']?.toString() == 'Overdue' ? 'Overdue' : 'Pending');
              return {
                'id': (a['id'] ?? '').toString(),
                'title': (group?['name'] ?? a['feesGroupId'] ?? 'School Fees').toString(),
                'period': (a['academicYear'] ?? '2026 - 2027').toString(),
                'amount': '₹ ${formatIndianNumber(net)}',
                'amountNum': net.round(),
                'status': status,
                'statusColor': status == 'Paid'
                    ? const Color(0xFF16A34A)
                    : (status == 'Overdue'
                        ? const Color(0xFFDC2626)
                        : const Color(0xFFD97706)),
                'statusBg': status == 'Paid'
                    ? const Color(0xFFDCFCE7)
                    : (status == 'Overdue'
                        ? const Color(0xFFFEE2E2)
                        : const Color(0xFFFEF3C7)),
                'statusIcon': status == 'Paid'
                    ? Icons.check_circle_rounded
                    : Icons.access_time_filled_rounded,
                'dueDate': (a['dueDate'] ?? '-').toString(),
                'breakdown': [
                  {'item': 'Allocated Fees', 'amount': '₹ ${formatIndianNumber(net)}'},
                  {'item': 'Paid Amount', 'amount': '₹ ${formatIndianNumber(paid)}'},
                  {'item': 'Balance Due', 'amount': '₹ ${formatIndianNumber(due)}'},
                ],
                'receiptNo': data.offlinePayments.isNotEmpty
                    ? data.offlinePayments.first['receiptNo']
                    : null,
                'paidDate': data.offlinePayments.isNotEmpty
                    ? data.offlinePayments.first['paymentDate']
                    : null,
                'paymentMode': data.offlinePayments.isNotEmpty
                    ? data.offlinePayments.first['paymentType']
                    : null,
              };
            }));
          _selectedFee = _feesList.first;
        }
      });
    } catch (_) {}
  }

  Future<void> _handleRefresh() async {
    if (widget.state?.hasApiSession == true) {
      await _loadFees();
    } else {
      await Future.delayed(const Duration(milliseconds: 600));
    }
    if (mounted) {
      setState(() {
        _refreshKey++;
      });
    }
  }

  void _openDetailView(Map<String, dynamic> fee) {
    HapticFeedback.lightImpact();
    setState(() {
      _selectedFee = fee;
      _currentView = 'detail';
    });
  }

  void _returnToList() {
    HapticFeedback.lightImpact();
    setState(() {
      _currentView = 'list';
    });
  }

  List<Map<String, dynamic>> get _filteredFees {
    if (_activeFilter == 'Paid') {
      return _feesList.where((f) => f['status'] == 'Paid').toList();
    } else if (_activeFilter == 'Pending') {
      return _feesList.where((f) => f['status'] == 'Pending').toList();
    } else if (_activeFilter == 'Overdue') {
      return _feesList.where((f) => f['status'] == 'Overdue').toList();
    }
    return _feesList;
  }

  @override
  Widget build(BuildContext context) {
    return PopScope(
      canPop: _currentView == 'list',
      onPopInvokedWithResult: (didPop, result) {
        if (didPop) return;
        if (_currentView == 'detail') {
          _returnToList();
        }
      },
      child: Scaffold(
        backgroundColor: const Color(0xFFF8FAFC),
        body: Column(
          children: [
            // Top Royal Blue Header (Pinned at top)
            _buildTopAppBar(context),

            // Scrollable Content
            Expanded(
              child: RefreshIndicator(
                color: const Color(0xFF1D61E7),
                backgroundColor: Colors.white,
                onRefresh: _handleRefresh,
                child: SingleChildScrollView(
                  physics: const AlwaysScrollableScrollPhysics(parent: BouncingScrollPhysics()),
                  key: ValueKey('fees_scroll_$_refreshKey'),
                  child: Padding(
                    padding: EdgeInsets.fromLTRB(16.w, 14.h, 16.w, 24.h),
                    child: AnimatedSwitcher(
                      duration: const Duration(milliseconds: 280),
                      switchInCurve: Curves.easeOutCubic,
                      switchOutCurve: Curves.easeInCubic,
                      transitionBuilder: (child, animation) {
                        return FadeTransition(
                          opacity: animation,
                          child: SlideTransition(
                            position: Tween<Offset>(
                              begin: const Offset(0.04, 0),
                              end: Offset.zero,
                            ).animate(animation),
                            child: child,
                          ),
                        );
                      },
                      child: _currentView == 'list'
                          ? _buildScreen1FeesList()
                          : _buildScreen2FeeDetail(),
                    ),
                  ),
                ),
              ),
            ),
          ],
        ),
      ),
    );
  }

  // ============================================================================
  // --- TOP APP BAR (JH SCHOOL with Menu/Back and Notification Bell) ---
  // ============================================================================
  Widget _buildTopAppBar(BuildContext context) {
    return Container(
      width: double.infinity,
      color: const Color(0xFF0A65D8),
      child: SafeArea(
        bottom: false,
        child: Padding(
          padding: EdgeInsets.symmetric(horizontal: 14.w, vertical: 10.h),
          child: Row(
            children: [
              // Left action: Back button to return to List view or Dashboard
              IconButton(
                onPressed: () {
                  HapticFeedback.lightImpact();
                  if (_currentView == 'detail') {
                    _returnToList();
                  } else {
                    if (widget.state != null) {
                      widget.state!.navigate('dashboard');
                    } else {
                      Navigator.of(context).maybePop();
                    }
                  }
                },
                padding: EdgeInsets.zero,
                constraints: const BoxConstraints(),
                icon: Icon(
                  Icons.arrow_back_rounded,
                  color: Colors.white,
                  size: 26.sp,
                ),
              ),

              SizedBox(width: 14.w),

              // Title: JH SCHOOL
              Text(
                'JH SCHOOL',
                style: GoogleFonts.outfit(
                  color: Colors.white,
                  fontSize: 20.sp,
                  fontWeight: FontWeight.w900,
                  letterSpacing: 0.8,
                ),
              ),

              const Spacer(),

              // Notification Bell with Red Badge
              GestureDetector(
                onTap: () {
                  HapticFeedback.lightImpact();
                  if (widget.state != null) {
                    showModalBottomSheet(
                      context: context,
                      isScrollControlled: true,
                      backgroundColor: Colors.transparent,
                      builder: (_) => NotificationSheet(state: widget.state!),
                    );
                  }
                },
                child: Stack(
                  clipBehavior: Clip.none,
                  children: [
                    Container(
                      padding: EdgeInsets.all(6.w),
                      decoration: BoxDecoration(
                        color: Colors.white.withValues(alpha: 0.12),
                        shape: BoxShape.circle,
                      ),
                      child: Icon(
                        Icons.notifications_rounded,
                        color: Colors.white,
                        size: 23.sp,
                      ),
                    ),
                    Positioned(
                      top: 4.h,
                      right: 4.w,
                      child: Container(
                        width: 8.w,
                        height: 8.w,
                        decoration: BoxDecoration(
                          color: const Color(0xFFEF4444),
                          shape: BoxShape.circle,
                          border: Border.all(color: const Color(0xFF0A65D8), width: 1.5),
                        ),
                      ),
                    ),
                  ],
                ),
              ),
            ],
          ),
        ),
      ),
    );
  }

  // ============================================================================
  // --- SCREEN 1: FEES LIST OVERVIEW ---
  // ============================================================================
  Widget _buildScreen1FeesList() {
    return Column(
      key: const ValueKey('screen_1_list'),
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        // 1. Section Header (Circular Blue Wallet Badge, FEES, Class III - B)
        _buildFeesSectionHeader(),

        SizedBox(height: 16.h),

        // 2. Three Summary Cards (Total Fees | Paid | Pending)
        _buildThreeSummaryCards(),

        if (_transportAccess != null && (_transportAccess!['hasTransportAllocation'] == true || _transportAccess!['manualOverride'] != 'auto')) ...[
          SizedBox(height: 12.h),
          Container(
            width: double.infinity,
            padding: EdgeInsets.symmetric(horizontal: 14.w, vertical: 10.h),
            decoration: BoxDecoration(
              color: _transportAccess!['canUseTransport'] == true ? const Color(0xFFECFDF5) : const Color(0xFFFEF2F2),
              borderRadius: BorderRadius.circular(14.r),
              border: Border.all(
                color: _transportAccess!['canUseTransport'] == true ? const Color(0xFFA7F3D0) : const Color(0xFFFECACA),
              ),
            ),
            child: Row(
              children: [
                Icon(
                  Icons.directions_bus_rounded,
                  color: _transportAccess!['canUseTransport'] == true ? const Color(0xFF059669) : const Color(0xFFDC2626),
                  size: 20.sp,
                ),
                SizedBox(width: 10.w),
                Expanded(
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Text(
                        'School Bus Access: ${_transportAccess!['accessStatus'] ?? 'Allowed'}',
                        style: GoogleFonts.inter(
                          fontSize: 12.sp,
                          fontWeight: FontWeight.w800,
                          color: _transportAccess!['canUseTransport'] == true ? const Color(0xFF065F46) : const Color(0xFF991B1B),
                        ),
                      ),
                      if ((_transportAccess!['accessReason'] ?? '').toString().isNotEmpty)
                        Text(
                          _transportAccess!['accessReason'].toString(),
                          style: GoogleFonts.inter(fontSize: 11.sp, color: const Color(0xFF475569)),
                        ),
                    ],
                  ),
                ),
              ],
            ),
          ),
        ],

        SizedBox(height: 18.h),

        // 3. Filter Pills (All | Paid | Pending | Overdue)
        _buildFilterPills(),

        SizedBox(height: 16.h),

        // 4. List of Fees Cards
        if (_filteredFees.isEmpty)
          _buildEmptyFilterState()
        else
          for (final fee in _filteredFees) ...[
            _buildFeeCard(fee),
            SizedBox(height: 12.h),
          ],

        SizedBox(height: 6.h),

        // 5. Note Card
        _buildNoteCard(),
      ],
    );
  }

  // --- 1. Section Header ---
  Widget _buildFeesSectionHeader() {
    return Row(
      children: [
        Container(
          width: 52.w,
          height: 52.w,
          decoration: const BoxDecoration(
            color: Color(0xFF1D61E7),
            shape: BoxShape.circle,
          ),
          child: Center(
            child: Icon(
              Icons.account_balance_wallet_rounded,
              color: Colors.white,
              size: 27.sp,
            ),
          ),
        ),
        SizedBox(width: 14.w),
        Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Text(
              'FEES',
              style: GoogleFonts.outfit(
                fontSize: 22.sp,
                fontWeight: FontWeight.w900,
                color: const Color(0xFF0F172A),
                letterSpacing: 0.5,
              ),
            ),
            SizedBox(height: 2.h),
            Text(
              'Class III - B',
              style: GoogleFonts.outfit(
                fontSize: 14.sp,
                fontWeight: FontWeight.w600,
                color: const Color(0xFF64748B),
              ),
            ),
          ],
        ),
      ],
    )
        .animate()
        .fadeIn(duration: 400.ms)
        .slideY(begin: -0.1, end: 0, curve: Curves.easeOutCubic);
  }

  // --- 2. Three Summary Cards (Total Fees | Paid | Pending) ---
  Widget _buildThreeSummaryCards() {
    return Row(
      children: [
        // Total Fees (Annual) Card
        Expanded(
          child: Container(
            padding: EdgeInsets.symmetric(horizontal: 10.w, vertical: 12.h),
            decoration: BoxDecoration(
              color: const Color(0xFFEFF6FF),
              borderRadius: BorderRadius.circular(16.r),
              border: Border.all(color: const Color(0xFFDBEAFE), width: 1.2),
            ),
            child: Row(
              children: [
                // Blue stacked coins icon
                Container(
                  padding: EdgeInsets.all(7.w),
                  decoration: BoxDecoration(
                    color: Colors.white,
                    borderRadius: BorderRadius.circular(10.r),
                    border: Border.all(color: const Color(0xFFBFDBFE)),
                  ),
                  child: Icon(
                    Icons.layers_rounded,
                    color: const Color(0xFF1D61E7),
                    size: 18.sp,
                  ),
                ),
                SizedBox(width: 8.w),
                Expanded(
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      FittedBox(
                        fit: BoxFit.scaleDown,
                        alignment: Alignment.centerLeft,
                        child: Text(
                          'Total Fees',
                          style: GoogleFonts.outfit(
                            fontSize: 11.5.sp,
                            fontWeight: FontWeight.w600,
                            color: const Color(0xFF64748B),
                            height: 1.1,
                          ),
                        ),
                      ),
                      FittedBox(
                        fit: BoxFit.scaleDown,
                        alignment: Alignment.centerLeft,
                        child: Text(
                          '(Annual)',
                          style: GoogleFonts.outfit(
                            fontSize: 10.sp,
                            fontWeight: FontWeight.w500,
                            color: const Color(0xFF94A3B8),
                            height: 1.1,
                          ),
                        ),
                      ),
                      SizedBox(height: 3.h),
                      FittedBox(
                        fit: BoxFit.scaleDown,
                        alignment: Alignment.centerLeft,
                        child: Text(
                          _totalFeesLabel,
                          style: GoogleFonts.outfit(
                            fontSize: 14.5.sp,
                            fontWeight: FontWeight.w900,
                            color: const Color(0xFF0F172A),
                          ),
                        ),
                      ),
                    ],
                  ),
                ),
              ],
            ),
          ),
        ),

        SizedBox(width: 8.w),

        // Paid Card
        Expanded(
          child: Container(
            padding: EdgeInsets.symmetric(horizontal: 10.w, vertical: 12.h),
            decoration: BoxDecoration(
              color: const Color(0xFFECFDF5),
              borderRadius: BorderRadius.circular(16.r),
              border: Border.all(color: const Color(0xFFA7F3D0), width: 1.2),
            ),
            child: Row(
              children: [
                Icon(
                  Icons.check_circle_rounded,
                  color: const Color(0xFF10B981),
                  size: 22.sp,
                ),
                SizedBox(width: 8.w),
                Expanded(
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      FittedBox(
                        fit: BoxFit.scaleDown,
                        alignment: Alignment.centerLeft,
                        child: Text(
                          'Paid',
                          style: GoogleFonts.outfit(
                            fontSize: 11.5.sp,
                            fontWeight: FontWeight.w700,
                            color: const Color(0xFF059669),
                          ),
                        ),
                      ),
                      SizedBox(height: 3.h),
                      FittedBox(
                        fit: BoxFit.scaleDown,
                        alignment: Alignment.centerLeft,
                        child: Text(
                          _paidFeesLabel,
                          style: GoogleFonts.outfit(
                            fontSize: 14.5.sp,
                            fontWeight: FontWeight.w900,
                            color: const Color(0xFF059669),
                          ),
                        ),
                      ),
                    ],
                  ),
                ),
              ],
            ),
          ),
        ),

        SizedBox(width: 8.w),

        // Pending Card
        Expanded(
          child: Container(
            padding: EdgeInsets.symmetric(horizontal: 10.w, vertical: 12.h),
            decoration: BoxDecoration(
              color: const Color(0xFFFEF2F2),
              borderRadius: BorderRadius.circular(16.r),
              border: Border.all(color: const Color(0xFFFECACA), width: 1.2),
            ),
            child: Row(
              children: [
                Icon(
                  Icons.access_time_filled_rounded,
                  color: const Color(0xFFEF4444),
                  size: 22.sp,
                ),
                SizedBox(width: 8.w),
                Expanded(
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      FittedBox(
                        fit: BoxFit.scaleDown,
                        alignment: Alignment.centerLeft,
                        child: Text(
                          'Pending',
                          style: GoogleFonts.outfit(
                            fontSize: 11.5.sp,
                            fontWeight: FontWeight.w700,
                            color: const Color(0xFFDC2626),
                          ),
                        ),
                      ),
                      SizedBox(height: 3.h),
                      FittedBox(
                        fit: BoxFit.scaleDown,
                        alignment: Alignment.centerLeft,
                        child: Text(
                          _pendingFeesLabel,
                          style: GoogleFonts.outfit(
                            fontSize: 14.5.sp,
                            fontWeight: FontWeight.w900,
                            color: const Color(0xFFDC2626),
                          ),
                        ),
                      ),
                    ],
                  ),
                ),
              ],
            ),
          ),
        ),
      ],
    )
        .animate()
        .fadeIn(duration: 450.ms, delay: 100.ms)
        .scale(begin: const Offset(0.97, 0.97), end: const Offset(1, 1), curve: Curves.easeOutCubic);
  }

  // --- 3. Filter Pills ---
  Widget _buildFilterPills() {
    final filters = ['All', 'Paid', 'Pending', 'Overdue'];

    return Container(
      decoration: BoxDecoration(
        color: const Color(0xFFF1F5F9),
        borderRadius: BorderRadius.circular(14.r),
      ),
      padding: EdgeInsets.all(3.w),
      child: Row(
        children: filters.map((filter) {
          final isSelected = _activeFilter == filter;
          return Expanded(
            child: GestureDetector(
              behavior: HitTestBehavior.opaque,
              onTap: () {
                HapticFeedback.selectionClick();
                setState(() {
                  _activeFilter = filter;
                });
              },
              child: AnimatedContainer(
                duration: const Duration(milliseconds: 220),
                curve: Curves.easeInOut,
                padding: EdgeInsets.symmetric(vertical: 8.h),
                decoration: BoxDecoration(
                  color: isSelected ? const Color(0xFF1D61E7) : Colors.transparent,
                  borderRadius: BorderRadius.circular(11.r),
                  boxShadow: isSelected
                      ? [
                          BoxShadow(
                            color: const Color(0xFF1D61E7).withValues(alpha: 0.3),
                            blurRadius: 8,
                            offset: const Offset(0, 3),
                          ),
                        ]
                      : null,
                ),
                child: Center(
                  child: Text(
                    filter,
                    style: GoogleFonts.outfit(
                      fontSize: 12.5.sp,
                      fontWeight: isSelected ? FontWeight.w800 : FontWeight.w600,
                      color: isSelected ? Colors.white : const Color(0xFF64748B),
                    ),
                  ),
                ),
              ),
            ),
          );
        }).toList(),
      ),
    );
  }

  // --- 4. Fee Card (Screen 1 Item) ---
  Widget _buildFeeCard(Map<String, dynamic> fee) {
    final title = fee['title'] as String;
    final period = fee['period'] as String;
    final amount = fee['amount'] as String;
    final status = fee['status'] as String;
    final statusColor = fee['statusColor'] as Color;
    final statusBg = fee['statusBg'] as Color;
    final statusIcon = fee['statusIcon'] as IconData;

    return _InteractiveCard(
      onTap: () => _openDetailView(fee),
      child: Container(
        padding: EdgeInsets.symmetric(horizontal: 14.w, vertical: 14.h),
        decoration: BoxDecoration(
          color: Colors.white,
          borderRadius: BorderRadius.circular(20.r),
          border: Border.all(color: const Color(0xFFE2E8F0), width: 1.2),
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
            // Blue Calendar Icon Badge
            Container(
              width: 44.w,
              height: 44.w,
              decoration: BoxDecoration(
                color: const Color(0xFFEFF6FF),
                borderRadius: BorderRadius.circular(14.r),
                border: Border.all(color: const Color(0xFFDBEAFE)),
              ),
              child: Center(
                child: Icon(
                  Icons.event_note_rounded,
                  color: const Color(0xFF1D61E7),
                  size: 24.sp,
                ),
              ),
            ),

            SizedBox(width: 12.w),

            // Fee Title & Period
            Expanded(
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text(
                    title,
                    style: GoogleFonts.outfit(
                      fontSize: 16.sp,
                      fontWeight: FontWeight.w800,
                      color: const Color(0xFF0F172A),
                    ),
                  ),
                  SizedBox(height: 3.h),
                  Text(
                    period,
                    style: GoogleFonts.outfit(
                      fontSize: 12.5.sp,
                      fontWeight: FontWeight.w600,
                      color: const Color(0xFF64748B),
                    ),
                  ),
                ],
              ),
            ),

            // Amount
            Text(
              amount,
              style: GoogleFonts.outfit(
                fontSize: 15.sp,
                fontWeight: FontWeight.w900,
                color: const Color(0xFF0F172A),
              ),
            ),

            SizedBox(width: 10.w),

            // Status Badge
            Container(
              padding: EdgeInsets.symmetric(horizontal: 9.w, vertical: 5.h),
              decoration: BoxDecoration(
                color: statusBg,
                borderRadius: BorderRadius.circular(10.r),
              ),
              child: Row(
                mainAxisSize: MainAxisSize.min,
                children: [
                  Icon(
                    statusIcon,
                    color: statusColor,
                    size: 13.sp,
                  ),
                  SizedBox(width: 4.w),
                  Text(
                    status,
                    style: GoogleFonts.outfit(
                      fontSize: 11.sp,
                      fontWeight: FontWeight.w800,
                      color: statusColor,
                    ),
                  ),
                ],
              ),
            ),

            SizedBox(width: 6.w),

            // Chevron Right
            Icon(
              Icons.chevron_right_rounded,
              color: const Color(0xFF94A3B8),
              size: 22.sp,
            ),
          ],
        ),
      ),
    )
        .animate()
        .fadeIn(duration: 400.ms)
        .slideY(begin: 0.05, end: 0, curve: Curves.easeOutCubic);
  }

  // --- Empty Filter State ---
  Widget _buildEmptyFilterState() {
    return Container(
      width: double.infinity,
      padding: EdgeInsets.symmetric(vertical: 36.h, horizontal: 20.w),
      decoration: BoxDecoration(
        color: Colors.white,
        borderRadius: BorderRadius.circular(18.r),
        border: Border.all(color: const Color(0xFFE2E8F0)),
      ),
      child: Column(
        children: [
          Icon(Icons.check_circle_outline_rounded, size: 48.sp, color: const Color(0xFF10B981)),
          SizedBox(height: 12.h),
          Text(
            'No $_activeFilter Fees Found',
            style: GoogleFonts.outfit(
              fontSize: 16.sp,
              fontWeight: FontWeight.w800,
              color: const Color(0xFF0F172A),
            ),
          ),
          SizedBox(height: 4.h),
          Text(
            'There are no fees currently under the "$_activeFilter" category.',
            textAlign: TextAlign.center,
            style: GoogleFonts.outfit(
              fontSize: 12.5.sp,
              color: const Color(0xFF64748B),
            ),
          ),
        ],
      ),
    );
  }

  // --- 5. Note Card ---
  Widget _buildNoteCard() {
    return Container(
      width: double.infinity,
      padding: EdgeInsets.all(14.w),
      decoration: BoxDecoration(
        color: const Color(0xFFEFF6FF),
        borderRadius: BorderRadius.circular(18.r),
        border: Border.all(color: const Color(0xFFDBEAFE), width: 1.2),
      ),
      child: Row(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          // Blue Circular Info Icon Badge
          Container(
            width: 34.w,
            height: 34.w,
            decoration: const BoxDecoration(
              color: Color(0xFF1D61E7),
              shape: BoxShape.circle,
            ),
            child: Center(
              child: Icon(
                Icons.info_rounded,
                color: Colors.white,
                size: 20.sp,
              ),
            ),
          ),
          SizedBox(width: 12.w),

          // Note Content
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(
                  'Note',
                  style: GoogleFonts.outfit(
                    fontSize: 15.sp,
                    fontWeight: FontWeight.w800,
                    color: const Color(0xFF1D61E7),
                  ),
                ),
                SizedBox(height: 4.h),
                Text(
                  'Fees should be paid at the school office.',
                  style: GoogleFonts.outfit(
                    fontSize: 12.5.sp,
                    fontWeight: FontWeight.w600,
                    color: const Color(0xFF1E293B),
                    height: 1.35,
                  ),
                ),
                SizedBox(height: 2.h),
                Text(
                  'Please contact the class teacher or office staff for payment.',
                  style: GoogleFonts.outfit(
                    fontSize: 12.sp,
                    color: const Color(0xFF64748B),
                    height: 1.35,
                  ),
                ),
              ],
            ),
          ),
        ],
      ),
    )
        .animate()
        .fadeIn(duration: 500.ms, delay: 200.ms)
        .slideY(begin: 0.08, end: 0, curve: Curves.easeOutCubic);
  }

  // ============================================================================
  // --- SCREEN 2: FEE BREAKDOWN & DETAILS ---
  // ============================================================================
  Widget _buildScreen2FeeDetail() {
    final title = _selectedFee['title'] as String;
    final period = _selectedFee['period'] as String;
    final amount = _selectedFee['amount'] as String;
    final status = _selectedFee['status'] as String;
    final statusColor = _selectedFee['statusColor'] as Color;
    final statusBg = _selectedFee['statusBg'] as Color;
    final statusIcon = _selectedFee['statusIcon'] as IconData;
    final dueDate = _selectedFee['dueDate'] as String;
    final breakdown = List<Map<String, String>>.from(_selectedFee['breakdown'] as List);

    return Column(
      key: const ValueKey('screen_2_detail'),
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        // 1. Fee Header (Calendar Icon, Term 2 Fees, Class III - B, Status Badge)
        Row(
          children: [
            Container(
              width: 48.w,
              height: 48.w,
              decoration: BoxDecoration(
                color: const Color(0xFFEFF6FF),
                borderRadius: BorderRadius.circular(16.r),
                border: Border.all(color: const Color(0xFFBFDBFE), width: 1.2),
              ),
              child: Center(
                child: Icon(
                  Icons.event_note_rounded,
                  color: const Color(0xFF1D61E7),
                  size: 26.sp,
                ),
              ),
            ),
            SizedBox(width: 12.w),
            Expanded(
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text(
                    title,
                    style: GoogleFonts.outfit(
                      fontSize: 20.sp,
                      fontWeight: FontWeight.w900,
                      color: const Color(0xFF0F172A),
                    ),
                  ),
                  SizedBox(height: 2.h),
                  Text(
                    'Class III - B',
                    style: GoogleFonts.outfit(
                      fontSize: 13.5.sp,
                      fontWeight: FontWeight.w600,
                      color: const Color(0xFF64748B),
                    ),
                  ),
                ],
              ),
            ),
            Container(
              padding: EdgeInsets.symmetric(horizontal: 10.w, vertical: 5.h),
              decoration: BoxDecoration(
                color: statusBg,
                borderRadius: BorderRadius.circular(12.r),
              ),
              child: Row(
                mainAxisSize: MainAxisSize.min,
                children: [
                  Icon(
                    statusIcon,
                    color: statusColor,
                    size: 14.sp,
                  ),
                  SizedBox(width: 4.w),
                  Text(
                    status,
                    style: GoogleFonts.outfit(
                      fontSize: 12.sp,
                      fontWeight: FontWeight.w800,
                      color: statusColor,
                    ),
                  ),
                ],
              ),
            ),
          ],
        )
            .animate()
            .fadeIn(duration: 400.ms)
            .slideY(begin: -0.08, end: 0, curve: Curves.easeOutCubic),

        SizedBox(height: 16.h),

        // 2. 3 Metrics Card (Fee Period | Total Amount | Due Date)
        _buildDetailMetricsCard(period: period, amount: amount, dueDate: dueDate),

        SizedBox(height: 20.h),

        // 3. Fee Breakdown Section
        Text(
          'Fee Breakdown',
          style: GoogleFonts.outfit(
            fontSize: 17.5.sp,
            fontWeight: FontWeight.w900,
            color: const Color(0xFF0F172A),
          ),
        ),

        SizedBox(height: 10.h),

        _buildFeeBreakdownCard(breakdown: breakdown, totalAmount: amount),

        SizedBox(height: 20.h),

        // 4. Payment Status Section
        Text(
          'Payment Status',
          style: GoogleFonts.outfit(
            fontSize: 17.5.sp,
            fontWeight: FontWeight.w900,
            color: const Color(0xFF0F172A),
          ),
        ),

        SizedBox(height: 10.h),

        _buildPaymentStatusAlertCard(status: status),

        SizedBox(height: 20.h),

        // 5. Payment History Section
        Text(
          'Payment History',
          style: GoogleFonts.outfit(
            fontSize: 17.5.sp,
            fontWeight: FontWeight.w900,
            color: const Color(0xFF0F172A),
          ),
        ),

        SizedBox(height: 10.h),

        _buildPaymentHistoryCard(fee: _selectedFee),
      ],
    );
  }

  // --- Detail 3-Metrics Card ---
  Widget _buildDetailMetricsCard({
    required String period,
    required String amount,
    required String dueDate,
  }) {
    return Container(
      width: double.infinity,
      padding: EdgeInsets.symmetric(horizontal: 10.w, vertical: 14.h),
      decoration: BoxDecoration(
        color: Colors.white,
        borderRadius: BorderRadius.circular(20.r),
        border: Border.all(color: const Color(0xFFE2E8F0), width: 1.2),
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
          // Fee Period
          Expanded(
            child: Column(
              children: [
                Icon(Icons.calendar_month_rounded, color: const Color(0xFF1D61E7), size: 20.sp),
                SizedBox(height: 4.h),
                Text(
                  'Fee Period',
                  style: GoogleFonts.outfit(
                    fontSize: 11.5.sp,
                    fontWeight: FontWeight.w600,
                    color: const Color(0xFF64748B),
                  ),
                ),
                SizedBox(height: 2.h),
                Text(
                  period,
                  textAlign: TextAlign.center,
                  maxLines: 1,
                  overflow: TextOverflow.ellipsis,
                  style: GoogleFonts.outfit(
                    fontSize: 12.sp,
                    fontWeight: FontWeight.w800,
                    color: const Color(0xFF0F172A),
                  ),
                ),
              ],
            ),
          ),

          // Vertical Divider 1
          Container(
            width: 1.0,
            height: 38.h,
            color: const Color(0xFFE2E8F0),
          ),

          // Total Amount
          Expanded(
            child: Column(
              children: [
                Icon(Icons.layers_rounded, color: const Color(0xFF1D61E7), size: 20.sp),
                SizedBox(height: 4.h),
                Text(
                  'Total Amount',
                  style: GoogleFonts.outfit(
                    fontSize: 11.5.sp,
                    fontWeight: FontWeight.w600,
                    color: const Color(0xFF64748B),
                  ),
                ),
                SizedBox(height: 2.h),
                Text(
                  amount,
                  style: GoogleFonts.outfit(
                    fontSize: 14.sp,
                    fontWeight: FontWeight.w900,
                    color: const Color(0xFF0F172A),
                  ),
                ),
              ],
            ),
          ),

          // Vertical Divider 2
          Container(
            width: 1.0,
            height: 38.h,
            color: const Color(0xFFE2E8F0),
          ),

          // Due Date
          Expanded(
            child: Column(
              children: [
                Icon(Icons.schedule_rounded, color: const Color(0xFF1D61E7), size: 20.sp),
                SizedBox(height: 4.h),
                Text(
                  'Due Date',
                  style: GoogleFonts.outfit(
                    fontSize: 11.5.sp,
                    fontWeight: FontWeight.w600,
                    color: const Color(0xFF64748B),
                  ),
                ),
                SizedBox(height: 2.h),
                Text(
                  dueDate,
                  textAlign: TextAlign.center,
                  style: GoogleFonts.outfit(
                    fontSize: 12.sp,
                    fontWeight: FontWeight.w800,
                    color: const Color(0xFF0F172A),
                  ),
                ),
              ],
            ),
          ),
        ],
      ),
    )
        .animate()
        .fadeIn(duration: 450.ms, delay: 100.ms)
        .scale(begin: const Offset(0.97, 0.97), end: const Offset(1, 1), curve: Curves.easeOutCubic);
  }

  // --- Fee Breakdown Card ---
  Widget _buildFeeBreakdownCard({
    required List<Map<String, String>> breakdown,
    required String totalAmount,
  }) {
    return Container(
      width: double.infinity,
      decoration: BoxDecoration(
        color: Colors.white,
        borderRadius: BorderRadius.circular(20.r),
        border: Border.all(color: const Color(0xFFE2E8F0), width: 1.2),
        boxShadow: [
          BoxShadow(
            color: const Color(0xFF0F172A).withValues(alpha: 0.04),
            blurRadius: 12,
            offset: const Offset(0, 4),
          ),
        ],
      ),
      child: Column(
        children: [
          // Breakdown Rows
          Padding(
            padding: EdgeInsets.symmetric(horizontal: 16.w, vertical: 12.h),
            child: Column(
              children: [
                for (int i = 0; i < breakdown.length; i++) ...[
                  Padding(
                    padding: EdgeInsets.symmetric(vertical: 6.h),
                    child: Row(
                      mainAxisAlignment: MainAxisAlignment.spaceBetween,
                      children: [
                        Text(
                          breakdown[i]['item']!,
                          style: GoogleFonts.outfit(
                            fontSize: 14.sp,
                            fontWeight: FontWeight.w600,
                            color: const Color(0xFF334155),
                          ),
                        ),
                        Text(
                          breakdown[i]['amount']!,
                          style: GoogleFonts.outfit(
                            fontSize: 14.sp,
                            fontWeight: FontWeight.w700,
                            color: const Color(0xFF0F172A),
                          ),
                        ),
                      ],
                    ),
                  ),
                  if (i < breakdown.length - 1)
                    Divider(color: const Color(0xFFF1F5F9), height: 1.h),
                ],
              ],
            ),
          ),

          // Total Row Highlighted Bar
          Container(
            padding: EdgeInsets.symmetric(horizontal: 16.w, vertical: 14.h),
            decoration: BoxDecoration(
              color: const Color(0xFFEFF6FF),
              borderRadius: BorderRadius.vertical(bottom: Radius.circular(19.r)),
              border: const Border(
                top: BorderSide(color: Color(0xFFDBEAFE), width: 1.2),
              ),
            ),
            child: Row(
              mainAxisAlignment: MainAxisAlignment.spaceBetween,
              children: [
                Text(
                  'Total Amount',
                  style: GoogleFonts.outfit(
                    fontSize: 15.5.sp,
                    fontWeight: FontWeight.w800,
                    color: const Color(0xFF0F172A),
                  ),
                ),
                Text(
                  totalAmount,
                  style: GoogleFonts.outfit(
                    fontSize: 17.sp,
                    fontWeight: FontWeight.w900,
                    color: const Color(0xFF1D61E7),
                  ),
                ),
              ],
            ),
          ),
        ],
      ),
    )
        .animate()
        .fadeIn(duration: 450.ms, delay: 150.ms)
        .slideY(begin: 0.05, end: 0, curve: Curves.easeOutCubic);
  }

  // --- Payment Status Alert Card ---
  Widget _buildPaymentStatusAlertCard({required String status}) {
    Color bg;
    Color border;
    Color iconColor;
    IconData icon;
    String mainText;
    String subText;

    if (status == 'Paid') {
      bg = const Color(0xFFECFDF5);
      border = const Color(0xFFA7F3D0);
      iconColor = const Color(0xFF10B981);
      icon = Icons.check_circle_rounded;
      mainText = 'This fee has been paid.';
      subText = 'Receipt generated and verified by school office.';
    } else if (status == 'Pending') {
      bg = const Color(0xFFFEF2F2);
      border = const Color(0xFFFECACA);
      iconColor = const Color(0xFFEF4444);
      icon = Icons.access_time_filled_rounded;
      mainText = 'This fee is pending.';
      subText = 'Please pay at the school office.';
    } else {
      bg = const Color(0xFFF8FAFC);
      border = const Color(0xFFE2E8F0);
      iconColor = const Color(0xFF64748B);
      icon = Icons.hourglass_bottom_rounded;
      mainText = 'This fee is not due yet.';
      subText = 'Payment window will open as scheduled.';
    }

    return Container(
      width: double.infinity,
      padding: EdgeInsets.symmetric(horizontal: 14.w, vertical: 14.h),
      decoration: BoxDecoration(
        color: bg,
        borderRadius: BorderRadius.circular(18.r),
        border: Border.all(color: border, width: 1.2),
      ),
      child: Row(
        children: [
          Container(
            padding: EdgeInsets.all(8.w),
            decoration: BoxDecoration(
              color: iconColor.withValues(alpha: 0.15),
              shape: BoxShape.circle,
            ),
            child: Icon(
              icon,
              color: iconColor,
              size: 22.sp,
            ),
          ),
          SizedBox(width: 12.w),
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(
                  mainText,
                  style: GoogleFonts.outfit(
                    fontSize: 14.sp,
                    fontWeight: FontWeight.w800,
                    color: status == 'Pending' ? const Color(0xFFDC2626) : const Color(0xFF0F172A),
                  ),
                ),
                SizedBox(height: 2.h),
                Text(
                  subText,
                  style: GoogleFonts.outfit(
                    fontSize: 12.sp,
                    color: const Color(0xFF64748B),
                    fontWeight: FontWeight.w500,
                  ),
                ),
              ],
            ),
          ),
        ],
      ),
    )
        .animate()
        .fadeIn(duration: 450.ms, delay: 200.ms)
        .slideY(begin: 0.05, end: 0, curve: Curves.easeOutCubic);
  }

  // --- Payment History Card ---
  Widget _buildPaymentHistoryCard({required Map<String, dynamic> fee}) {
    final status = fee['status'] as String;
    final receiptNo = fee['receiptNo'] as String?;
    final paidDate = fee['paidDate'] as String?;
    final paymentMode = fee['paymentMode'] as String?;

    if (status == 'Paid' && receiptNo != null) {
      return Container(
        width: double.infinity,
        padding: EdgeInsets.all(14.w),
        decoration: BoxDecoration(
          color: Colors.white,
          borderRadius: BorderRadius.circular(18.r),
          border: Border.all(color: const Color(0xFFE2E8F0), width: 1.2),
        ),
        child: Row(
          children: [
            Container(
              padding: EdgeInsets.all(10.w),
              decoration: const BoxDecoration(
                color: Color(0xFFEFF6FF),
                shape: BoxShape.circle,
              ),
              child: Icon(
                Icons.receipt_long_rounded,
                color: const Color(0xFF1D61E7),
                size: 22.sp,
              ),
            ),
            SizedBox(width: 12.w),
            Expanded(
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text(
                    'Receipt #$receiptNo',
                    style: GoogleFonts.outfit(
                      fontSize: 14.sp,
                      fontWeight: FontWeight.w800,
                      color: const Color(0xFF0F172A),
                    ),
                  ),
                  SizedBox(height: 2.h),
                  Text(
                    'Paid on $paidDate • $paymentMode',
                    style: GoogleFonts.outfit(
                      fontSize: 12.sp,
                      color: const Color(0xFF64748B),
                      fontWeight: FontWeight.w600,
                    ),
                  ),
                ],
              ),
            ),
            Container(
              padding: EdgeInsets.symmetric(horizontal: 10.w, vertical: 5.h),
              decoration: BoxDecoration(
                color: const Color(0xFFEFF6FF),
                borderRadius: BorderRadius.circular(10.r),
                border: Border.all(color: const Color(0xFFBFDBFE)),
              ),
              child: Text(
                'Receipt',
                style: GoogleFonts.outfit(
                  fontSize: 11.5.sp,
                  fontWeight: FontWeight.w800,
                  color: const Color(0xFF1D61E7),
                ),
              ),
            ),
          ],
        ),
      );
    }

    // Default No payment yet (matching Screen 2 mockup)
    return Container(
      width: double.infinity,
      padding: EdgeInsets.symmetric(horizontal: 14.w, vertical: 18.h),
      decoration: BoxDecoration(
        color: Colors.white,
        borderRadius: BorderRadius.circular(18.r),
        border: Border.all(color: const Color(0xFFE2E8F0), width: 1.2),
      ),
      child: Row(
        crossAxisAlignment: CrossAxisAlignment.center,
        children: [
          // Gray circular document badge
          Container(
            width: 44.w,
            height: 44.w,
            decoration: const BoxDecoration(
              color: Color(0xFFEFF6FF),
              shape: BoxShape.circle,
            ),
            child: Center(
              child: Icon(
                Icons.description_rounded,
                color: const Color(0xFF94A3B8),
                size: 24.sp,
              ),
            ),
          ),
          SizedBox(width: 14.w),

          // Text content
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(
                  'No payment yet.',
                  style: GoogleFonts.outfit(
                    fontSize: 14.sp,
                    fontWeight: FontWeight.w800,
                    color: const Color(0xFF1E293B),
                  ),
                ),
                SizedBox(height: 3.h),
                Text(
                  'Once you pay at the school office, the details will be updated here.',
                  style: GoogleFonts.outfit(
                    fontSize: 12.sp,
                    color: const Color(0xFF64748B),
                    height: 1.35,
                  ),
                ),
              ],
            ),
          ),
        ],
      ),
    )
        .animate()
        .fadeIn(duration: 450.ms, delay: 250.ms)
        .slideY(begin: 0.05, end: 0, curve: Curves.easeOutCubic);
  }
}

// ============================================================================
// --- TACTILE INTERACTIVE CARD HELPER ---
// ============================================================================
class _InteractiveCard extends StatelessWidget {
  final Widget child;
  final VoidCallback onTap;

  const _InteractiveCard({
    required this.child,
    required this.onTap,
  });

  @override
  Widget build(BuildContext context) {
    return Material(
      color: Colors.transparent,
      borderRadius: BorderRadius.circular(20.r),
      child: InkWell(
        onTap: () {
          HapticFeedback.lightImpact();
          onTap();
        },
        borderRadius: BorderRadius.circular(20.r),
        splashColor: const Color(0xFF1D61E7).withValues(alpha: 0.12),
        highlightColor: const Color(0xFF1D61E7).withValues(alpha: 0.05),
        child: child,
      ),
    );
  }
}
