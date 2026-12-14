import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:flutter_screenutil/flutter_screenutil.dart';
import 'package:google_fonts/google_fonts.dart';
import 'package:jhschool_admin/models/models.dart';
import 'package:jhschool_admin/modules/admin/services/admin_service.dart';
import 'package:jhschool_admin/state/app_state.dart';
import 'package:jhschool_admin/widgets/bouncy_touch_card.dart';
import 'package:jhschool_admin/widgets/notification_sheet.dart';

class AdminFeesFinanceScreen extends StatefulWidget {
  final AppState state;

  const AdminFeesFinanceScreen({super.key, required this.state});

  @override
  State<AdminFeesFinanceScreen> createState() => _AdminFeesFinanceScreenState();
}

class _AdminFeesFinanceScreenState extends State<AdminFeesFinanceScreen> {
  int _activeTabIndex = 0; // 0: Class Dues, 1: Recent Transactions, 2: Expenses
  bool _isLoading = false;
  String? _loadError;
  String? _loadedBranchId;
  String _totalBudgetText = '₹ 20,28,000';
  String _collectedText = '₹ 10,14,000';
  String _pendingText = '₹ 10,14,000';
  int _collectedPct = 50;
  int _pendingPct = 50;

  @override
  void initState() {
    super.initState();
    widget.state.addListener(_onStateChange);
    if (widget.state.hasApiSession) {
      _totalBudgetText = '₹ 0';
      _collectedText = '₹ 0';
      _pendingText = '₹ 0';
      _collectedPct = 0;
      _pendingPct = 0;
      _classDues.clear();
      _transactions.clear();
      _expenses.clear();
      _loadFinanceData();
    }
  }

  @override
  void dispose() {
    widget.state.removeListener(_onStateChange);
    super.dispose();
  }

  void _onStateChange() {
    if (!mounted) return;
    if (widget.state.hasApiSession &&
        _loadedBranchId != widget.state.activeBranchId &&
        !_isLoading) {
      _loadFinanceData();
    }
  }

  Future<void> _loadFinanceData() async {
    final branchId = widget.state.activeBranchId;
    setState(() {
      _isLoading = true;
      _loadError = null;
      _loadedBranchId = branchId;
    });
    try {
      final data = await widget.state.adminService.fetchFinanceData(
        branchId: branchId,
      );
      if (!mounted) return;
      final sum = data.summary;
      final hasFees = sum.feeTarget > 0 || sum.feeCollected > 0 || sum.feeDue > 0;
      final pct = hasFees ? sum.feeRate.round().clamp(0, 100) : 0;
      setState(() {
        _isLoading = false;
        _totalBudgetText = '₹ ${formatIndianNumber(sum.feeTarget)}';
        _collectedText = '₹ ${formatIndianNumber(sum.feeCollected)}';
        _pendingText = '₹ ${formatIndianNumber(sum.feeDue)}';
        _collectedPct = pct;
        _pendingPct = hasFees ? (100 - pct).clamp(0, 100) : 0;

        _classDues
          ..clear()
          ..addAll(sum.feeRows.map((r) => {
                'class': r.className,
                'total': '₹ ${formatIndianNumber(r.target)}',
                'collected': '₹ ${formatIndianNumber(r.collected)}',
                'pending': '₹ ${formatIndianNumber(r.due)}',
                'rate': r.rate.round().clamp(0, 100),
                'pendingStudents': r.due > 0 ? r.students : 0,
              }));

        _transactions
          ..clear()
          ..addAll(data.offlinePayments.map((p) => {
                'name': (p['studentName'] ?? p['studentId'] ?? 'Student').toString(),
                'class': (p['class'] ?? p['feesGroupName'] ?? 'Fee Payment').toString(),
                'amount': '₹ ${formatIndianNumber((p['amount'] as num?) ?? 0)}',
                'mode': (p['paymentType'] ?? p['mode'] ?? 'Cash').toString(),
                'date': (p['paymentDate'] ?? p['date'] ?? '-').toString(),
                'receipt': (p['receiptNo'] ?? p['id'] ?? '-').toString(),
                'status': (p['status'] ?? 'Verified').toString(),
              }));

        final expensesOnly = data.officeTransactions
            .where((t) => (t['type'] ?? '').toString().toLowerCase() == 'expense')
            .toList();
        _expenses
          ..clear()
          ..addAll(expensesOnly.map((e) => {
                'title': (e['description'] ?? e['voucherHead'] ?? 'Office Expense').toString(),
                'amount': '₹ ${formatIndianNumber((e['amount'] as num?) ?? 0)}',
                'date': (e['date'] ?? '-').toString(),
                'category': (e['voucherHead'] ?? e['accountName'] ?? 'Office').toString(),
                'status': (e['status'] ?? 'Paid').toString(),
              }));
      });
    } catch (e) {
      if (!mounted) return;
      setState(() {
        _isLoading = false;
        _loadError = e.toString().replaceFirst(RegExp(r'^ApiException\(\d+\):\s*'), '');
      });
    }
  }

  final List<Map<String, dynamic>> _classDues = [
    {'class': 'Class 10', 'total': '₹ 3,60,000', 'collected': '₹ 2,40,000', 'pending': '₹ 1,20,000', 'rate': 67, 'pendingStudents': 3},
    {'class': 'Class 9', 'total': '₹ 3,40,000', 'collected': '₹ 2,10,000', 'pending': '₹ 1,30,000', 'rate': 62, 'pendingStudents': 4},
    {'class': 'Class 8', 'total': '₹ 3,20,000', 'collected': '₹ 1,90,000', 'pending': '₹ 1,30,000', 'rate': 59, 'pendingStudents': 5},
    {'class': 'Class 7', 'total': '₹ 3,20,000', 'collected': '₹ 1,80,000', 'pending': '₹ 1,40,000', 'rate': 56, 'pendingStudents': 6},
    {'class': 'Class 6', 'total': '₹ 3,40,000', 'collected': '₹ 1,94,000', 'pending': '₹ 1,46,000', 'rate': 57, 'pendingStudents': 4},
    {'class': 'Primary Classes', 'total': '₹ 3,48,000', 'collected': '₹ 1,50,000', 'pending': '₹ 1,98,000', 'rate': 43, 'pendingStudents': 9},
  ];

  final List<Map<String, dynamic>> _transactions = [
    {'name': 'Arshad Ali', 'class': 'Class 6 – A', 'amount': '₹ 12,000', 'mode': 'UPI', 'date': 'Today, 08:32 AM', 'receipt': 'REC-2026-1042', 'status': 'Successful'},
    {'name': 'Aisha Fathima', 'class': 'Class 6 – A', 'amount': '₹ 18,000', 'mode': 'Cash', 'date': 'Yesterday, 02:15 PM', 'receipt': 'REC-2026-1041', 'status': 'Successful'},
    {'name': 'Mohamed Riyan', 'class': 'Class 7 – B', 'amount': '₹ 15,000', 'mode': 'Net Banking', 'date': '02 Nov, 11:20 AM', 'receipt': 'REC-2026-1040', 'status': 'Successful'},
    {'name': 'Sana Parveen', 'class': 'Class 9 – A', 'amount': '₹ 20,000', 'mode': 'UPI', 'date': '01 Nov, 04:45 PM', 'receipt': 'REC-2026-1039', 'status': 'Successful'},
    {'name': 'Zaid Khan', 'class': 'Class 10 – A', 'amount': '₹ 25,000', 'mode': 'Cheque', 'date': '31 Oct, 10:10 AM', 'receipt': 'REC-2026-1038', 'status': 'Successful'},
  ];

  final List<Map<String, dynamic>> _expenses = [
    {'title': 'Faculty & Staff Monthly Payroll', 'amount': '₹ 4,80,000', 'date': '25 Oct 2026', 'category': 'Payroll', 'status': 'Paid'},
    {'title': 'School Bus Fuel & Maintenance', 'amount': '₹ 45,000', 'date': '22 Oct 2026', 'category': 'Transport', 'status': 'Paid'},
    {'title': 'Electricity & Campus Utilities', 'amount': '₹ 28,500', 'date': '18 Oct 2026', 'category': 'Utilities', 'status': 'Paid'},
    {'title': 'Library New Books & Materials', 'amount': '₹ 32,000', 'date': '12 Oct 2026', 'category': 'Academic', 'status': 'Paid'},
  ];

  void _showCollectFeeModal() {
    final studentCtrl = TextEditingController();
    final amountCtrl = TextEditingController();
    String selectedMode = 'UPI';

    showModalBottomSheet(
      context: context,
      isScrollControlled: true,
      backgroundColor: Colors.transparent,
      builder: (ctx) {
        return StatefulBuilder(
          builder: (context, setModalState) {
            return Container(
              padding: EdgeInsets.fromLTRB(
                20.w,
                16.h,
                20.w,
                MediaQuery.of(context).viewInsets.bottom + 24.h,
              ),
              decoration: BoxDecoration(
                color: Colors.white,
                borderRadius: BorderRadius.vertical(top: Radius.circular(28.r)),
              ),
              child: Column(
                mainAxisSize: MainAxisSize.min,
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Center(
                    child: Container(
                      width: 44.w,
                      height: 5.h,
                      decoration: BoxDecoration(
                        color: const Color(0xFFCBD5E1),
                        borderRadius: BorderRadius.circular(10.r),
                      ),
                    ),
                  ),
                  SizedBox(height: 16.h),
                  Row(
                    mainAxisAlignment: MainAxisAlignment.spaceBetween,
                    children: [
                      Text(
                        'Collect Fee Payment',
                        style: GoogleFonts.inter(
                          fontSize: 18.sp,
                          fontWeight: FontWeight.w900,
                          color: const Color(0xFF0F172A),
                        ),
                      ),
                      IconButton(
                        icon: const Icon(Icons.close_rounded),
                        onPressed: () => Navigator.pop(ctx),
                      ),
                    ],
                  ),
                  SizedBox(height: 14.h),
                  _formInput('Student Name / Admission No', studentCtrl),
                  SizedBox(height: 12.h),
                  _formInput('Amount (₹)', amountCtrl, keyboardType: TextInputType.number),
                  SizedBox(height: 14.h),
                  Text(
                    'Payment Mode',
                    style: GoogleFonts.inter(
                      fontSize: 12.5.sp,
                      fontWeight: FontWeight.w700,
                      color: const Color(0xFF334155),
                    ),
                  ),
                  SizedBox(height: 8.h),
                  Row(
                    children: ['UPI', 'Cash', 'Card', 'Net Banking'].map((mode) {
                      final isSelected = selectedMode == mode;
                      return Expanded(
                        child: GestureDetector(
                          onTap: () => setModalState(() => selectedMode = mode),
                          child: Container(
                            margin: EdgeInsets.symmetric(horizontal: 3.w),
                            padding: EdgeInsets.symmetric(vertical: 8.h),
                            decoration: BoxDecoration(
                              color: isSelected ? const Color(0xFF1D4ED8) : const Color(0xFFF1F5F9),
                              borderRadius: BorderRadius.circular(10.r),
                            ),
                            child: Center(
                              child: Text(
                                mode,
                                style: GoogleFonts.inter(
                                  fontSize: 11.5.sp,
                                  fontWeight: FontWeight.w700,
                                  color: isSelected ? Colors.white : const Color(0xFF475569),
                                ),
                              ),
                            ),
                          ),
                        ),
                      );
                    }).toList(),
                  ),
                  SizedBox(height: 20.h),
                  SizedBox(
                    width: double.infinity,
                    height: 48.h,
                    child: ElevatedButton.icon(
                      style: ElevatedButton.styleFrom(
                        backgroundColor: const Color(0xFF1D4ED8),
                        foregroundColor: Colors.white,
                        shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(14.r)),
                      ),
                      onPressed: () {
                        setState(() {
                          _transactions.insert(0, {
                            'name': studentCtrl.text.split('(')[0].trim(),
                            'class': 'Class 6 – A',
                            'amount': '₹ ${amountCtrl.text.trim()}',
                            'mode': selectedMode,
                            'date': 'Just now',
                            'receipt': 'REC-2026-${1043 + _transactions.length}',
                            'status': 'Successful',
                          });
                        });
                        Navigator.pop(ctx);
                        ScaffoldMessenger.of(context).showSnackBar(
                          SnackBar(
                            content: Text('Payment of ₹ ${amountCtrl.text.trim()} recorded successfully!'),
                            backgroundColor: const Color(0xFF16A34A),
                            behavior: SnackBarBehavior.floating,
                          ),
                        );
                      },
                      icon: const Icon(Icons.receipt_long_rounded, size: 18),
                      label: Text(
                        'Record & Generate Receipt',
                        style: GoogleFonts.inter(fontSize: 14.sp, fontWeight: FontWeight.w800),
                      ),
                    ),
                  ),
                ],
              ),
            );
          },
        );
      },
    );
  }

  Widget _formInput(String label, TextEditingController ctrl, {TextInputType keyboardType = TextInputType.text}) {
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Text(
          label,
          style: GoogleFonts.inter(
            fontSize: 12.sp,
            fontWeight: FontWeight.w700,
            color: const Color(0xFF334155),
          ),
        ),
        SizedBox(height: 4.h),
        TextField(
          controller: ctrl,
          keyboardType: keyboardType,
          style: GoogleFonts.inter(fontSize: 13.5.sp, fontWeight: FontWeight.w700, color: const Color(0xFF0F172A)),
          decoration: InputDecoration(
            filled: true,
            fillColor: const Color(0xFFF8FAFC),
            contentPadding: EdgeInsets.symmetric(horizontal: 14.w, vertical: 10.h),
            border: OutlineInputBorder(borderRadius: BorderRadius.circular(12.r), borderSide: const BorderSide(color: Color(0xFFE2E8F0))),
            enabledBorder: OutlineInputBorder(borderRadius: BorderRadius.circular(12.r), borderSide: const BorderSide(color: Color(0xFFE2E8F0))),
            focusedBorder: OutlineInputBorder(borderRadius: BorderRadius.circular(12.r), borderSide: const BorderSide(color: Color(0xFF1D4ED8), width: 1.5)),
          ),
        ),
      ],
    );
  }

  @override
  Widget build(BuildContext context) {
    final inst = widget.state.selectedInstitution;

    return Scaffold(
      backgroundColor: const Color(0xFFF8FAFC),
      body: Column(
        children: [
          // 1. Royal Blue Header
          _buildTopAppBar(context, inst),
          if (_isLoading)
            const LinearProgressIndicator(
              minHeight: 2.5,
              color: Color(0xFF1D4ED8),
              backgroundColor: Color(0xFFE2E8F0),
            ),
          if (_loadError != null)
            Container(
              width: double.infinity,
              color: const Color(0xFFFEF2F2),
              padding: EdgeInsets.symmetric(horizontal: 16.w, vertical: 6.h),
              child: Row(
                children: [
                  const Icon(Icons.cloud_off_rounded, color: Color(0xFFDC2626), size: 16),
                  SizedBox(width: 8.w),
                  Expanded(
                    child: Text(
                      _loadError!,
                      maxLines: 1,
                      overflow: TextOverflow.ellipsis,
                      style: GoogleFonts.inter(fontSize: 11.5.sp, color: const Color(0xFFB91C1C), fontWeight: FontWeight.w600),
                    ),
                  ),
                  TextButton(onPressed: _loadFinanceData, child: const Text('Retry')),
                ],
              ),
            ),

          // 2. Main Scrollable Content
          Expanded(
            child: RefreshIndicator(
              onRefresh: widget.state.hasApiSession ? _loadFinanceData : () async {},
              child: SingleChildScrollView(
                physics: const AlwaysScrollableScrollPhysics(parent: BouncingScrollPhysics()),
              padding: EdgeInsets.fromLTRB(16.w, 14.h, 16.w, 20.h),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  // Financial Overview Hero Banner
                  _buildFinancialHeroBanner(context),
                  SizedBox(height: 14.h),

                  // 3 Quick Action Buttons
                  _buildActionButtons(),
                  SizedBox(height: 18.h),

                  // Tabs: Class Dues, Recent Transactions, Expenses
                  _buildTabs(),
                  SizedBox(height: 16.h),

                  // Active Tab Content
                  if (_activeTabIndex == 0) _buildClassDuesList(),
                  if (_activeTabIndex == 1) _buildTransactionsList(),
                  if (_activeTabIndex == 2) _buildExpensesList(),
                ],
              ),
            ),
            ),
          ),
        ],
      ),
    );
  }

  /// Royal Blue Top Header matching Admin Theme
  Widget _buildTopAppBar(BuildContext context, Institution inst) {
    return Container(
      width: double.infinity,
      decoration: const BoxDecoration(
        gradient: LinearGradient(
          colors: [
            Color(0xFF0A4495),
            Color(0xFF0E5EBA),
            Color(0xFF1368CD),
            Color(0xFF1D4ED8),
          ],
          begin: Alignment.topLeft,
          end: Alignment.bottomRight,
        ),
        boxShadow: [
          BoxShadow(
            color: Color(0x330B53A8),
            blurRadius: 14,
            offset: Offset(0, 4),
          ),
        ],
      ),
      padding: EdgeInsets.only(
        top: MediaQuery.of(context).padding.top + 8.h,
        left: 14.w,
        right: 14.w,
        bottom: 12.h,
      ),
      child: Row(
        children: [
          // Hamburger Menu Button
          Material(
            color: Colors.transparent,
            child: InkWell(
              onTap: () {
                HapticFeedback.lightImpact();
                Scaffold.of(context).openDrawer();
              },
              borderRadius: BorderRadius.circular(10.r),
              child: Container(
                padding: EdgeInsets.all(7.w),
                decoration: BoxDecoration(
                  color: Colors.white.withValues(alpha: 0.15),
                  borderRadius: BorderRadius.circular(10.r),
                ),
                child: const Icon(Icons.menu_rounded, color: Colors.white, size: 22),
              ),
            ),
          ),
          SizedBox(width: 10.w),

          // School Logo + Title
          Container(
            width: 32.w,
            height: 32.w,
            decoration: const BoxDecoration(
              color: Colors.white,
              shape: BoxShape.circle,
            ),
            child: Center(
              child: Icon(Icons.school_rounded, color: const Color(0xFF1565C0), size: 18.sp),
            ),
          ),
          SizedBox(width: 8.w),

          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              mainAxisSize: MainAxisSize.min,
              children: [
                Text(
                  inst.name,
                  style: GoogleFonts.inter(
                    color: Colors.white,
                    fontSize: 14.5.sp,
                    fontWeight: FontWeight.w900,
                    letterSpacing: 0.3,
                  ),
                ),
                Text(
                  'Fees & Finance Management',
                  style: GoogleFonts.inter(
                    color: const Color(0xFFBAE6FD),
                    fontSize: 10.5.sp,
                    fontWeight: FontWeight.w600,
                  ),
                ),
              ],
            ),
          ),

          // Notification Bell
          Material(
            color: Colors.transparent,
            child: InkWell(
              onTap: () {
                HapticFeedback.lightImpact();
                showModalBottomSheet(
                  context: context,
                  isScrollControlled: true,
                  backgroundColor: Colors.transparent,
                  builder: (_) => NotificationSheet(state: widget.state),
                );
              },
              borderRadius: BorderRadius.circular(10.r),
              child: Container(
                padding: EdgeInsets.all(7.w),
                decoration: BoxDecoration(
                  color: Colors.white.withValues(alpha: 0.15),
                  borderRadius: BorderRadius.circular(10.r),
                ),
                child: Stack(
                  clipBehavior: Clip.none,
                  children: [
                    const Icon(Icons.notifications_none_rounded, color: Colors.white, size: 20),
                    Positioned(
                      top: -2,
                      right: -2,
                      child: Container(
                        width: 8.w,
                        height: 8.w,
                        decoration: const BoxDecoration(
                          color: Color(0xFFEF4444),
                          shape: BoxShape.circle,
                        ),
                      ),
                    ),
                  ],
                ),
              ),
            ),
          ),
        ],
      ),
    );
  }

  /// Financial Hero Banner with Collection Stats
  Widget _buildFinancialHeroBanner(BuildContext context) {
    return Container(
      width: double.infinity,
      padding: EdgeInsets.all(18.w),
      decoration: BoxDecoration(
        gradient: const LinearGradient(
          colors: [Color(0xFF1E58D8), Color(0xFF2563EB), Color(0xFF0284C7)],
          begin: Alignment.topLeft,
          end: Alignment.bottomRight,
        ),
        borderRadius: BorderRadius.circular(22.r),
        boxShadow: [
          BoxShadow(
            color: const Color(0xFF1D4ED8).withValues(alpha: 0.28),
            blurRadius: 16,
            offset: const Offset(0, 6),
          ),
        ],
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Row(
            mainAxisAlignment: MainAxisAlignment.spaceBetween,
            children: [
              Flexible(
                child: Text(
                  'Total Fee Budget',
                  maxLines: 1,
                  overflow: TextOverflow.ellipsis,
                  style: GoogleFonts.inter(
                    color: const Color(0xFFDCEBFE),
                    fontSize: 13.sp,
                    fontWeight: FontWeight.w600,
                  ),
                ),
              ),
              SizedBox(width: 8.w),
              Container(
                padding: EdgeInsets.symmetric(horizontal: 10.w, vertical: 3.h),
                decoration: BoxDecoration(
                  color: Colors.white.withValues(alpha: 0.2),
                  borderRadius: BorderRadius.circular(12.r),
                ),
                child: Text(
                  'Academic 2026–27',
                  style: GoogleFonts.inter(
                    color: Colors.white,
                    fontSize: 11.sp,
                    fontWeight: FontWeight.w700,
                  ),
                ),
              ),
            ],
          ),
          SizedBox(height: 6.h),
          Text(
            _totalBudgetText,
            style: GoogleFonts.inter(
              color: Colors.white,
              fontSize: 28.sp,
              fontWeight: FontWeight.w900,
              letterSpacing: -0.5,
            ),
          ),
          SizedBox(height: 14.h),
          Row(
            children: [
              Expanded(
                child: Container(
                  padding: EdgeInsets.symmetric(horizontal: 10.w, vertical: 10.h),
                  decoration: BoxDecoration(
                    color: Colors.white.withValues(alpha: 0.15),
                    borderRadius: BorderRadius.circular(14.r),
                  ),
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      FittedBox(
                        fit: BoxFit.scaleDown,
                        alignment: Alignment.centerLeft,
                        child: Row(
                          children: [
                            Container(width: 7.w, height: 7.w, decoration: const BoxDecoration(color: Color(0xFF4ADE80), shape: BoxShape.circle)),
                            SizedBox(width: 5.w),
                            Text('Collected ($_collectedPct%)', style: GoogleFonts.inter(color: const Color(0xFFDCEBFE), fontSize: 11.sp, fontWeight: FontWeight.w600)),
                          ],
                        ),
                      ),
                      SizedBox(height: 4.h),
                      FittedBox(
                        fit: BoxFit.scaleDown,
                        alignment: Alignment.centerLeft,
                        child: Text(_collectedText, style: GoogleFonts.inter(color: Colors.white, fontSize: 16.sp, fontWeight: FontWeight.w900)),
                      ),
                    ],
                  ),
                ),
              ),
              SizedBox(width: 10.w),
              Expanded(
                child: Container(
                  padding: EdgeInsets.symmetric(horizontal: 10.w, vertical: 10.h),
                  decoration: BoxDecoration(
                    color: Colors.white.withValues(alpha: 0.15),
                    borderRadius: BorderRadius.circular(14.r),
                  ),
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      FittedBox(
                        fit: BoxFit.scaleDown,
                        alignment: Alignment.centerLeft,
                        child: Row(
                          children: [
                            Container(width: 7.w, height: 7.w, decoration: const BoxDecoration(color: Color(0xFFFBBF24), shape: BoxShape.circle)),
                            SizedBox(width: 5.w),
                            Text('Pending Dues ($_pendingPct%)', style: GoogleFonts.inter(color: const Color(0xFFDCEBFE), fontSize: 11.sp, fontWeight: FontWeight.w600)),
                          ],
                        ),
                      ),
                      SizedBox(height: 4.h),
                      FittedBox(
                        fit: BoxFit.scaleDown,
                        alignment: Alignment.centerLeft,
                        child: Text(_pendingText, style: GoogleFonts.inter(color: Colors.white, fontSize: 16.sp, fontWeight: FontWeight.w900)),
                      ),
                    ],
                  ),
                ),
              ),
            ],
          ),
        ],
      ),
    );
  }

  /// Action Buttons (Collect Fee & Report Download)
  Widget _buildActionButtons() {
    return Row(
      children: [
        Expanded(
          child: BouncyTouchCard(
            onTap: _showCollectFeeModal,
            child: Container(
              height: 46.h,
              decoration: BoxDecoration(
                gradient: const LinearGradient(
                  colors: [Color(0xFF1D4ED8), Color(0xFF2563EB)],
                ),
                borderRadius: BorderRadius.circular(14.r),
                boxShadow: [
                  BoxShadow(
                    color: const Color(0xFF1D4ED8).withValues(alpha: 0.28),
                    blurRadius: 8,
                    offset: const Offset(0, 3),
                  ),
                ],
              ),
              child: FittedBox(
                fit: BoxFit.scaleDown,
                child: Row(
                  mainAxisAlignment: MainAxisAlignment.center,
                  children: [
                    const Icon(Icons.add_circle_outline_rounded, color: Colors.white, size: 18),
                    SizedBox(width: 8.w),
                    Text(
                      'Collect Fee',
                      style: GoogleFonts.inter(
                        color: Colors.white,
                        fontSize: 13.5.sp,
                        fontWeight: FontWeight.w800,
                      ),
                    ),
                  ],
                ),
              ),
            ),
          ),
        ),
        SizedBox(width: 10.w),
        Expanded(
          child: BouncyTouchCard(
            onTap: () {
              ScaffoldMessenger.of(context).showSnackBar(
                const SnackBar(
                  content: Text('Downloading Fee Summary Statement (PDF)...'),
                  backgroundColor: Color(0xFF1D4ED8),
                  behavior: SnackBarBehavior.floating,
                ),
              );
            },
            child: Container(
              height: 46.h,
              decoration: BoxDecoration(
                color: Colors.white,
                borderRadius: BorderRadius.circular(14.r),
                border: Border.all(color: const Color(0xFF1D4ED8), width: 1.5),
              ),
              child: FittedBox(
                fit: BoxFit.scaleDown,
                child: Row(
                  mainAxisAlignment: MainAxisAlignment.center,
                  children: [
                    const Icon(Icons.download_rounded, color: Color(0xFF1D4ED8), size: 18),
                    SizedBox(width: 8.w),
                    Text(
                      'Dues Report',
                      style: GoogleFonts.inter(
                        color: const Color(0xFF1D4ED8),
                        fontSize: 13.5.sp,
                        fontWeight: FontWeight.w800,
                      ),
                    ),
                  ],
                ),
              ),
            ),
          ),
        ),
      ],
    );
  }

  /// Tab Selection Bar
  Widget _buildTabs() {
    final tabs = ['Class Dues', 'Recent Transactions', 'School Expenses'];

    return Container(
      padding: EdgeInsets.all(4.w),
      decoration: BoxDecoration(
        color: const Color(0xFFE2E8F0).withValues(alpha: 0.6),
        borderRadius: BorderRadius.circular(14.r),
      ),
      child: Row(
        children: tabs.asMap().entries.map((entry) {
          final isSelected = _activeTabIndex == entry.key;
          return Expanded(
            child: GestureDetector(
              onTap: () => setState(() => _activeTabIndex = entry.key),
              child: AnimatedContainer(
                duration: const Duration(milliseconds: 180),
                padding: EdgeInsets.symmetric(vertical: 9.h),
                decoration: BoxDecoration(
                  color: isSelected ? Colors.white : Colors.transparent,
                  borderRadius: BorderRadius.circular(10.r),
                  boxShadow: isSelected
                      ? [
                          BoxShadow(
                            color: const Color(0xFF0F172A).withValues(alpha: 0.08),
                            blurRadius: 6,
                            offset: const Offset(0, 2),
                          ),
                        ]
                      : null,
                ),
                child: Center(
                  child: Text(
                    entry.value,
                    style: GoogleFonts.inter(
                      fontSize: 11.5.sp,
                      fontWeight: isSelected ? FontWeight.w800 : FontWeight.w600,
                      color: isSelected ? const Color(0xFF1D4ED8) : const Color(0xFF64748B),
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

  /// Class Dues List View
  Widget _buildClassDuesList() {
    return Column(
      children: _classDues.map((c) {
        final rate = c['rate'] as int;

        return Container(
          margin: EdgeInsets.only(bottom: 10.h),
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
                  Container(
                    padding: EdgeInsets.symmetric(horizontal: 10.w, vertical: 6.h),
                    decoration: BoxDecoration(
                      color: const Color(0xFFEFF6FF),
                      borderRadius: BorderRadius.circular(10.r),
                    ),
                    child: Text(
                      c['class'] as String,
                      style: GoogleFonts.inter(
                        fontSize: 13.5.sp,
                        fontWeight: FontWeight.w800,
                        color: const Color(0xFF1D4ED8),
                      ),
                    ),
                  ),
                  const Spacer(),
                  Flexible(
                    child: FittedBox(
                      fit: BoxFit.scaleDown,
                      child: Row(
                        mainAxisSize: MainAxisSize.min,
                        children: [
                          Text(
                            'Collected: ${c['collected']}',
                            style: GoogleFonts.inter(
                              fontSize: 13.sp,
                              fontWeight: FontWeight.w800,
                              color: const Color(0xFF16A34A),
                            ),
                          ),
                          SizedBox(width: 6.w),
                          Text(
                            '/ ${c['total']}',
                            style: GoogleFonts.inter(
                              fontSize: 11.5.sp,
                              color: const Color(0xFF64748B),
                              fontWeight: FontWeight.w600,
                            ),
                          ),
                        ],
                      ),
                    ),
                  ),
                ],
              ),
              SizedBox(height: 10.h),
              ClipRRect(
                borderRadius: BorderRadius.circular(4.r),
                child: LinearProgressIndicator(
                  value: rate / 100.0,
                  backgroundColor: const Color(0xFFF1F5F9),
                  valueColor: const AlwaysStoppedAnimation<Color>(Color(0xFF1D4ED8)),
                  minHeight: 6.h,
                ),
              ),
              SizedBox(height: 8.h),
              Row(
                mainAxisAlignment: MainAxisAlignment.spaceBetween,
                children: [
                  Flexible(
                    child: Text(
                      '${c['pendingStudents']} students have pending dues',
                      maxLines: 1,
                      overflow: TextOverflow.ellipsis,
                      style: GoogleFonts.inter(
                        fontSize: 11.5.sp,
                        color: const Color(0xFFDC2626),
                        fontWeight: FontWeight.w600,
                      ),
                    ),
                  ),
                  SizedBox(width: 8.w),
                  Text(
                    'Pending: ${c['pending']}',
                    style: GoogleFonts.inter(
                      fontSize: 11.5.sp,
                      color: const Color(0xFF64748B),
                      fontWeight: FontWeight.w600,
                    ),
                  ),
                ],
              ),
            ],
          ),
        );
      }).toList(),
    );
  }

  /// Recent Transactions List View
  Widget _buildTransactionsList() {
    return Column(
      children: _transactions.map((t) {
        return Container(
          margin: EdgeInsets.only(bottom: 10.h),
          padding: EdgeInsets.all(14.w),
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
          child: Row(
            children: [
              Container(
                width: 42.w,
                height: 42.w,
                decoration: const BoxDecoration(
                  color: Color(0xFFECFDF5),
                  shape: BoxShape.circle,
                ),
                child: const Center(
                  child: Icon(Icons.arrow_downward_rounded, color: Color(0xFF16A34A), size: 20),
                ),
              ),
              SizedBox(width: 12.w),
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(
                      t['name'] as String,
                      style: GoogleFonts.inter(
                        fontSize: 14.sp,
                        fontWeight: FontWeight.w800,
                        color: const Color(0xFF0F172A),
                      ),
                    ),
                    SizedBox(height: 2.h),
                    Text(
                      '${t['class']} • ${t['mode']} • ${t['receipt']}',
                      style: GoogleFonts.inter(
                        fontSize: 11.sp,
                        color: const Color(0xFF64748B),
                        fontWeight: FontWeight.w500,
                      ),
                    ),
                  ],
                ),
              ),
              Column(
                crossAxisAlignment: CrossAxisAlignment.end,
                children: [
                  Text(
                    t['amount'] as String,
                    style: GoogleFonts.inter(
                      fontSize: 15.sp,
                      fontWeight: FontWeight.w900,
                      color: const Color(0xFF16A34A),
                    ),
                  ),
                  SizedBox(height: 2.h),
                  Text(
                    t['date'] as String,
                    style: GoogleFonts.inter(
                      fontSize: 10.sp,
                      color: const Color(0xFF94A3B8),
                      fontWeight: FontWeight.w600,
                    ),
                  ),
                ],
              ),
            ],
          ),
        );
      }).toList(),
    );
  }

  /// School Expenses List View
  Widget _buildExpensesList() {
    return Column(
      children: _expenses.map((e) {
        return Container(
          margin: EdgeInsets.only(bottom: 10.h),
          padding: EdgeInsets.all(14.w),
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
          child: Row(
            children: [
              Container(
                width: 42.w,
                height: 42.w,
                decoration: const BoxDecoration(
                  color: Color(0xFFFEF2F2),
                  shape: BoxShape.circle,
                ),
                child: const Center(
                  child: Icon(Icons.arrow_upward_rounded, color: Color(0xFFDC2626), size: 20),
                ),
              ),
              SizedBox(width: 12.w),
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(
                      e['title'] as String,
                      style: GoogleFonts.inter(
                        fontSize: 13.5.sp,
                        fontWeight: FontWeight.w800,
                        color: const Color(0xFF0F172A),
                      ),
                    ),
                    SizedBox(height: 2.h),
                    Text(
                      '${e['category']} • ${e['date']}',
                      style: GoogleFonts.inter(
                        fontSize: 11.sp,
                        color: const Color(0xFF64748B),
                        fontWeight: FontWeight.w500,
                      ),
                    ),
                  ],
                ),
              ),
              Text(
                e['amount'] as String,
                style: GoogleFonts.inter(
                  fontSize: 14.5.sp,
                  fontWeight: FontWeight.w900,
                  color: const Color(0xFFDC2626),
                ),
              ),
            ],
          ),
        );
      }).toList(),
    );
  }
}

