import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:flutter_screenutil/flutter_screenutil.dart';
import 'package:google_fonts/google_fonts.dart';
import 'package:jhschool_admin/modules/admin/services/admin_service.dart';
import 'package:jhschool_admin/state/app_state.dart';

class AdminOfficeAccountingScreen extends StatefulWidget {
  final AppState state;

  const AdminOfficeAccountingScreen({super.key, required this.state});

  @override
  State<AdminOfficeAccountingScreen> createState() => _AdminOfficeAccountingScreenState();
}

class _AdminOfficeAccountingScreenState extends State<AdminOfficeAccountingScreen> {
  List<Map<String, dynamic>> _expenses = [
    {
      'title': 'Faculty & Staff Monthly Payroll',
      'category': 'Salaries',
      'amount': '₹ 4,80,000',
      'date': '02 May 2026',
      'paidTo': '78 Employees',
      'mode': 'Bank Transfer',
      'status': 'Paid',
      'color': const Color(0xFF1D4ED8),
    },
    {
      'title': 'School Bus Fleet Fuel & Maintenance',
      'category': 'Transport',
      'amount': '₹ 45,000',
      'date': '01 May 2026',
      'paidTo': 'Bharat Petroleum & Service Station',
      'mode': 'Cheque',
      'status': 'Paid',
      'color': const Color(0xFF059669),
    },
    {
      'title': 'Campus Electricity & TNEB Commercial Power',
      'category': 'Utilities',
      'amount': '₹ 28,500',
      'date': '28 Apr 2026',
      'paidTo': 'Tamil Nadu Electricity Board',
      'mode': 'Online NEFT',
      'status': 'Paid',
      'color': const Color(0xFF7C3AED),
    },
    {
      'title': 'Library New Textbooks & Notebooks Inventory',
      'category': 'Academic Supplies',
      'amount': '₹ 32,000',
      'date': '25 Apr 2026',
      'paidTo': 'Orient Blackswan Publications',
      'mode': 'Cheque',
      'status': 'Paid',
      'color': const Color(0xFFD97706),
    },
  ];

  @override
  void initState() {
    super.initState();
    if (widget.state.hasApiSession) {
      _expenses = [];
    }
    _loadLiveTransactions();
  }

  Future<void> _loadLiveTransactions() async {
    if (!widget.state.hasApiSession) return;
    try {
      final fin = await widget.state.adminService.fetchFinanceData(
        branchId: widget.state.activeBranchId,
      );
      if (!mounted) return;
      const palette = [
        Color(0xFF1D4ED8),
        Color(0xFF059669),
        Color(0xFF7C3AED),
        Color(0xFFD97706),
      ];
      setState(() {
        _expenses = fin.officeTransactions.asMap().entries.map((entry) {
          final t = entry.value;
          final amount = (t['amount'] as num?) ?? 0;
          return <String, dynamic>{
            'title': (t['description'] ?? t['title'] ?? 'Office Voucher').toString(),
            'category': (t['voucherHead'] ?? t['type'] ?? 'General').toString(),
            'amount': '₹ ${formatIndianNumber(amount)}',
            'date': (t['date'] ?? 'Recent').toString(),
            'paidTo': (t['payTo'] ?? t['type'] ?? 'Vendor').toString(),
            'mode': (t['paymentMode'] ?? 'Bank').toString(),
            'status': (t['status'] ?? 'Paid').toString(),
            'color': palette[entry.key % palette.length],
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
                            'Institutional Office Expenses',
                            style: GoogleFonts.inter(fontSize: 15.sp, fontWeight: FontWeight.w800, color: const Color(0xFF0F172A)),
                          ),
                        ),
                        Text('Fiscal Year 2026-27', style: GoogleFonts.inter(fontSize: 11.5.sp, fontWeight: FontWeight.w600, color: const Color(0xFF64748B))),
                      ],
                    ),
                    SizedBox(height: 12.h),
                    ..._expenses.map((ex) => _buildExpenseCard(ex)),
                    SizedBox(height: 24.h),
                  ],
                ),
              ),
            ),
          ],
        ),
      ),
      floatingActionButton: FloatingActionButton.extended(
        onPressed: () => _showAddExpenseModal(context),
        backgroundColor: const Color(0xFF1D4ED8),
        foregroundColor: Colors.white,
        icon: const Icon(Icons.add_card_rounded),
        label: Text('Record Expense', style: GoogleFonts.inter(fontWeight: FontWeight.w800, fontSize: 13.sp)),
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
                  'Office Accounting',
                  style: GoogleFonts.inter(fontSize: 18.sp, fontWeight: FontWeight.w800, color: Colors.white),
                ),
                Text(
                  'Expenses, Payroll, Utility Bills & Vendor Invoices',
                  style: GoogleFonts.inter(fontSize: 11.5.sp, color: Colors.white.withValues(alpha: 0.85)),
                ),
              ],
            ),
          ),
          IconButton(
            onPressed: () => _showAddExpenseModal(context),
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
        Expanded(child: _metricCard('Monthly Budget', '₹ 6.50 L', Icons.account_balance_wallet_rounded, const Color(0xFF1D4ED8))),
        SizedBox(width: 8.w),
        Expanded(child: _metricCard('Spent May', '₹ 5.85 L', Icons.receipt_long_rounded, const Color(0xFFDC2626))),
        SizedBox(width: 8.w),
        Expanded(child: _metricCard('Petty Cash', '₹ 64,500', Icons.savings_rounded, const Color(0xFF059669))),
        SizedBox(width: 8.w),
        Expanded(child: _metricCard('Pending Bills', '3', Icons.pending_actions_rounded, const Color(0xFFD97706))),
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

  Widget _buildExpenseCard(Map<String, dynamic> ex) {
    final color = ex['color'] as Color;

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
              Flexible(
                child: Container(
                  padding: EdgeInsets.symmetric(horizontal: 8.w, vertical: 3.h),
                  decoration: BoxDecoration(color: color.withValues(alpha: 0.12), borderRadius: BorderRadius.circular(8.r)),
                  child: Text(
                    ex['category'],
                    maxLines: 1,
                    overflow: TextOverflow.ellipsis,
                    style: GoogleFonts.inter(fontSize: 10.5.sp, fontWeight: FontWeight.w800, color: color),
                  ),
                ),
              ),
              SizedBox(width: 8.w),
              Text(
                ex['amount'],
                style: GoogleFonts.inter(fontSize: 16.sp, fontWeight: FontWeight.w900, color: const Color(0xFF0F172A)),
              ),
            ],
          ),
          SizedBox(height: 8.h),
          Text(ex['title'], style: GoogleFonts.inter(fontSize: 14.5.sp, fontWeight: FontWeight.w800, color: const Color(0xFF0F172A))),
          SizedBox(height: 6.h),
          Container(
            padding: EdgeInsets.symmetric(horizontal: 10.w, vertical: 8.h),
            decoration: BoxDecoration(color: const Color(0xFFF8FAFC), borderRadius: BorderRadius.circular(10.r)),
            child: Row(
              mainAxisAlignment: MainAxisAlignment.spaceBetween,
              children: [
                Expanded(
                  child: Row(
                    children: [
                      Icon(Icons.business_rounded, size: 13.sp, color: const Color(0xFF64748B)),
                      SizedBox(width: 4.w),
                      Flexible(
                        child: Text(
                          ex['paidTo'],
                          maxLines: 1,
                          overflow: TextOverflow.ellipsis,
                          style: GoogleFonts.inter(fontSize: 11.sp, color: const Color(0xFF334155), fontWeight: FontWeight.w600),
                        ),
                      ),
                    ],
                  ),
                ),
                SizedBox(width: 8.w),
                Text(ex['mode'], style: GoogleFonts.inter(fontSize: 10.5.sp, fontWeight: FontWeight.w700, color: const Color(0xFF1D4ED8))),
              ],
            ),
          ),
          SizedBox(height: 8.h),
          Row(
            mainAxisAlignment: MainAxisAlignment.spaceBetween,
            children: [
              Text('Date: ${ex['date']}', style: GoogleFonts.inter(fontSize: 11.sp, color: const Color(0xFF64748B))),
              Container(
                padding: EdgeInsets.symmetric(horizontal: 8.w, vertical: 2.h),
                decoration: BoxDecoration(color: const Color(0xFFDCFCE7), borderRadius: BorderRadius.circular(6.r)),
                child: Text('Settled', style: GoogleFonts.inter(fontSize: 10.sp, fontWeight: FontWeight.w800, color: const Color(0xFF15803D))),
              ),
            ],
          ),
        ],
      ),
    );
  }

  void _showAddExpenseModal(BuildContext context) {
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
              Text('Record Office Expense', style: GoogleFonts.inter(fontSize: 18.sp, fontWeight: FontWeight.w900, color: const Color(0xFF0F172A))),
              SizedBox(height: 16.h),
              _field('Expense Title / Reason', 'e.g. Science Lab Chemical Reagents'),
              SizedBox(height: 10.h),
              _field('Category (Salaries / Utilities / Maintenance)', 'e.g. Academic Supplies'),
              SizedBox(height: 10.h),
              _field('Amount (₹)', 'e.g. 15,400'),
              SizedBox(height: 10.h),
              _field('Vendor / Paid To', 'e.g. Premier Scientific Supplies'),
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
                      const SnackBar(content: Text('Expense logged to accounting ledger!'), behavior: SnackBarBehavior.floating),
                    );
                  },
                  child: Text('Record Voucher', style: GoogleFonts.inter(fontSize: 14.sp, fontWeight: FontWeight.w800)),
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

