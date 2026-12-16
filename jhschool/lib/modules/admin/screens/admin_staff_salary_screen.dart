import 'package:flutter/material.dart';
import 'package:flutter_screenutil/flutter_screenutil.dart';
import 'package:google_fonts/google_fonts.dart';
import 'package:jhschool/models/models.dart';
import 'package:jhschool/state/app_state.dart';

class AdminStaffSalaryScreen extends StatefulWidget {
  final AppState? state;
  final Map<String, dynamic>? initialData;

  const AdminStaffSalaryScreen({
    super.key,
    this.state,
    this.initialData,
  });

  @override
  State<AdminStaffSalaryScreen> createState() => _AdminStaffSalaryScreenState();
}

class _AdminStaffSalaryScreenState extends State<AdminStaffSalaryScreen> {
  bool _loading = true;
  String? _error;
  String _month = DateTime.now().toIso8601String().substring(0, 7);
  int _tabIndex = 0; // 0 = Monthly Payslips, 1 = Salary Structures
  List<Map<String, dynamic>> _employees = const [];
  List<Map<String, dynamic>> _payslips = const [];
  Map<String, dynamic> _summary = const {};
  bool _canManage = false;

  @override
  void initState() {
    super.initState();
    if (widget.initialData != null) {
      _applyData(widget.initialData!);
      _loading = false;
    } else {
      _loadData();
    }
  }

  void _applyData(Map<String, dynamic> data) {
    _employees = ((data['employees'] as List?) ?? const [])
        .whereType<Map<String, dynamic>>()
        .toList();
    _payslips = ((data['payslips'] as List?) ?? const [])
        .whereType<Map<String, dynamic>>()
        .toList();
    _summary = (data['summary'] as Map<String, dynamic>?) ?? const {};
    final perms = (data['permissions'] as Map<String, dynamic>?) ?? const {};
    _canManage = perms['canManage'] == true ||
        widget.state?.currentRole == UserRole.admin;
    if ((data['month'] ?? '').toString().isNotEmpty) {
      _month = data['month'].toString();
    }
  }

  Future<void> _loadData() async {
    final st = widget.state;
    if (st == null || !st.hasApiSession) {
      setState(() => _loading = false);
      return;
    }
    setState(() {
      _loading = true;
      _error = null;
    });
    try {
      final data = st.currentRole == UserRole.teacher
          ? await st.teacherService.fetchMySalaryBootstrap(month: _month)
          : await st.adminService.fetchSalaryBootstrap(
              branchId: st.activeBranchId,
              month: _month,
            );
      if (!mounted) return;
      setState(() {
        _applyData(data);
        _loading = false;
      });
    } catch (err) {
      if (!mounted) return;
      setState(() {
        _error = err.toString().replaceFirst('Exception: ', '');
        _loading = false;
      });
    }
  }

  Future<void> _openStructureDialog(Map<String, dynamic> emp) async {
    final s = (emp['structure'] as Map<String, dynamic>?) ?? const {};
    final basicCtrl = TextEditingController(text: '${s['basicSalary'] ?? 0}');
    final hraCtrl = TextEditingController(text: '${s['hra'] ?? 0}');
    final daCtrl = TextEditingController(text: '${s['daTa'] ?? 0}');
    final specialCtrl = TextEditingController(text: '${s['specialAllowance'] ?? 0}');
    final pfCtrl = TextEditingController(text: '${s['pfDeduction'] ?? 0}');
    final ptCtrl = TextEditingController(text: '${s['professionalTax'] ?? 0}');
    final leaveCtrl = TextEditingController(text: '${s['paidLeaveAllowance'] ?? 1}');
    bool saving = false;

    await showDialog<void>(
      context: context,
      builder: (ctx) => StatefulBuilder(
        builder: (ctx, setDlg) => AlertDialog(
          title: Text('Salary Structure: ${emp['name']}'),
          content: SingleChildScrollView(
            child: Column(
              mainAxisSize: MainAxisSize.min,
              children: [
                TextField(controller: basicCtrl, keyboardType: TextInputType.number, decoration: const InputDecoration(labelText: 'Basic Salary (₹)', isDense: true)),
                TextField(controller: hraCtrl, keyboardType: TextInputType.number, decoration: const InputDecoration(labelText: 'HRA (₹)', isDense: true)),
                TextField(controller: daCtrl, keyboardType: TextInputType.number, decoration: const InputDecoration(labelText: 'DA / TA (₹)', isDense: true)),
                TextField(controller: specialCtrl, keyboardType: TextInputType.number, decoration: const InputDecoration(labelText: 'Special Allowance (₹)', isDense: true)),
                TextField(controller: pfCtrl, keyboardType: TextInputType.number, decoration: const InputDecoration(labelText: 'PF Deduction (₹)', isDense: true)),
                TextField(controller: ptCtrl, keyboardType: TextInputType.number, decoration: const InputDecoration(labelText: 'Prof. Tax (₹)', isDense: true)),
                TextField(controller: leaveCtrl, keyboardType: TextInputType.number, decoration: const InputDecoration(labelText: 'Paid Leaves / Month', isDense: true)),
              ],
            ),
          ),
          actions: [
            TextButton(onPressed: saving ? null : () => Navigator.of(ctx).pop(), child: const Text('Cancel')),
            ElevatedButton(
              onPressed: saving
                  ? null
                  : () async {
                      setDlg(() => saving = true);
                      try {
                        await widget.state!.adminService.upsertSalaryStructure(
                          emp['id'].toString(),
                          {
                            'basicSalary': double.tryParse(basicCtrl.text) ?? 0,
                            'hra': double.tryParse(hraCtrl.text) ?? 0,
                            'daTa': double.tryParse(daCtrl.text) ?? 0,
                            'specialAllowance': double.tryParse(specialCtrl.text) ?? 0,
                            'pfDeduction': double.tryParse(pfCtrl.text) ?? 0,
                            'professionalTax': double.tryParse(ptCtrl.text) ?? 0,
                            'paidLeaveAllowance': double.tryParse(leaveCtrl.text) ?? 1,
                          },
                        );
                        if (ctx.mounted) Navigator.of(ctx).pop();
                        await _loadData();
                      } catch (_) {
                        setDlg(() => saving = false);
                      }
                    },
              child: const Text('Save Structure'),
            ),
          ],
        ),
      ),
    );
  }

  Future<void> _openAdjustDialog(Map<String, dynamic> p) async {
    final bonusCtrl = TextEditingController(text: '${p['bonus'] ?? 0}');
    final loanCtrl = TextEditingController(text: '${p['loanAdvance'] ?? 0}');
    final lopCtrl = TextEditingController(text: '${p['lopDays'] ?? 0}');
    String status = (p['status'] == 'Draft') ? 'Approved' : 'Paid';
    bool saving = false;

    await showDialog<void>(
      context: context,
      builder: (ctx) => StatefulBuilder(
        builder: (ctx, setDlg) => AlertDialog(
          title: Text('Payslip: ${p['employeeName']}'),
          content: Column(
            mainAxisSize: MainAxisSize.min,
            children: [
              TextField(controller: bonusCtrl, keyboardType: TextInputType.number, decoration: const InputDecoration(labelText: 'Bonus / OT (₹)', isDense: true)),
              TextField(controller: loanCtrl, keyboardType: TextInputType.number, decoration: const InputDecoration(labelText: 'Loan / Advance (₹)', isDense: true)),
              TextField(controller: lopCtrl, keyboardType: TextInputType.number, decoration: const InputDecoration(labelText: 'LOP Days Override', isDense: true)),
              SizedBox(height: 8.h),
              DropdownButtonFormField<String>(
                initialValue: status,
                decoration: const InputDecoration(labelText: 'Status', isDense: true),
                items: const ['Draft', 'Approved', 'Paid']
                    .map((s) => DropdownMenuItem(value: s, child: Text(s)))
                    .toList(),
                onChanged: (v) {
                  if (v != null) setDlg(() => status = v);
                },
              ),
            ],
          ),
          actions: [
            TextButton(onPressed: saving ? null : () => Navigator.of(ctx).pop(), child: const Text('Cancel')),
            ElevatedButton(
              onPressed: saving
                  ? null
                  : () async {
                      setDlg(() => saving = true);
                      try {
                        await widget.state!.adminService.updatePayslip(
                          p['id'].toString(),
                          {
                            'bonus': double.tryParse(bonusCtrl.text) ?? 0,
                            'loanAdvance': double.tryParse(loanCtrl.text) ?? 0,
                            'lopDays': double.tryParse(lopCtrl.text) ?? 0,
                            'status': status,
                          },
                        );
                        if (ctx.mounted) Navigator.of(ctx).pop();
                        await _loadData();
                      } catch (_) {
                        setDlg(() => saving = false);
                      }
                    },
              child: const Text('Update & Recalc'),
            ),
          ],
        ),
      ),
    );
  }

  Future<void> _generateMonthly() async {
    try {
      await widget.state!.adminService.generateMonthlyPayroll({
        'month': _month,
        'branchId': widget.state!.activeBranchId,
        'workingDays': 26,
        'latePenaltyEnabled': true,
      });
      await _loadData();
    } catch (err) {
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
          SnackBar(content: Text(err.toString())),
        );
      }
    }
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      backgroundColor: const Color(0xFFF4F7FD),
      appBar: AppBar(
        title: Text(
          _canManage ? 'Staff Salary Calculation' : 'My Salary & Payslips',
          style: GoogleFonts.inter(fontSize: 16.sp, fontWeight: FontWeight.w800),
        ),
        backgroundColor: Colors.white,
        foregroundColor: const Color(0xFF0F172A),
        elevation: 0,
        actions: [
          IconButton(onPressed: _loadData, icon: const Icon(Icons.refresh_rounded)),
        ],
      ),
      floatingActionButton: _canManage && widget.state?.hasApiSession == true
          ? FloatingActionButton.extended(
              backgroundColor: const Color(0xFF047857),
              foregroundColor: Colors.white,
              onPressed: _generateMonthly,
              icon: const Icon(Icons.calculate_rounded),
              label: Text('Run $_month'),
            )
          : null,
      body: _loading
          ? const Center(child: CircularProgressIndicator())
          : _error != null
              ? Center(child: Text(_error!, style: const TextStyle(color: Color(0xFFDC2626))))
              : Column(
                  children: [
                    Container(
                      width: double.infinity,
                      color: Colors.white,
                      padding: EdgeInsets.fromLTRB(16.w, 8.h, 16.w, 12.h),
                      child: SingleChildScrollView(
                        scrollDirection: Axis.horizontal,
                        child: Row(
                          children: [
                            _chip('Month: $_month', const Color(0xFFF1F5F9), const Color(0xFF0F172A)),
                            SizedBox(width: 8.w),
                            _chip('Gross: ₹${_summary['totalGross'] ?? 0}', const Color(0xFFE0F2FE), const Color(0xFF0369A1)),
                            SizedBox(width: 8.w),
                            _chip('Ded: -₹${_summary['totalDeductions'] ?? 0}', const Color(0xFFFEE2E2), const Color(0xFF991B1B)),
                            SizedBox(width: 8.w),
                            _chip('Net: ₹${_summary['totalNetPayable'] ?? 0}', const Color(0xFFDCFCE7), const Color(0xFF166534)),
                          ],
                        ),
                      ),
                    ),

                    if (_canManage)
                      Padding(
                        padding: EdgeInsets.symmetric(horizontal: 16.w, vertical: 8.h),
                        child: Row(
                          children: [
                            ChoiceChip(
                              label: Text('Payslips (${_payslips.length})'),
                              selected: _tabIndex == 0,
                              onSelected: (_) => setState(() => _tabIndex = 0),
                            ),
                            SizedBox(width: 8.w),
                            ChoiceChip(
                              label: Text('Structures (${_employees.length})'),
                              selected: _tabIndex == 1,
                              onSelected: (_) => setState(() => _tabIndex = 1),
                            ),
                          ],
                        ),
                      ),

                    Expanded(
                      child: _tabIndex == 0
                          ? (_payslips.isEmpty
                              ? Center(
                                  child: Text(
                                    'No payslips calculated for $_month.',
                                    style: GoogleFonts.inter(fontSize: 13.sp, color: const Color(0xFF64748B)),
                                  ),
                                )
                              : ListView.builder(
                                  padding: EdgeInsets.fromLTRB(16.w, 4.h, 16.w, 84.h),
                                  itemCount: _payslips.length,
                                  itemBuilder: (context, i) {
                                    final p = _payslips[i];
                                    final status = (p['status'] ?? 'Draft').toString();
                                    return Container(
                                      margin: EdgeInsets.only(bottom: 10.h),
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
                                            children: [
                                              Expanded(
                                                child: Text(
                                                  (p['employeeName'] ?? '').toString(),
                                                  style: GoogleFonts.inter(fontSize: 14.sp, fontWeight: FontWeight.w800),
                                                ),
                                              ),
                                              _chip(
                                                status,
                                                status == 'Paid'
                                                    ? const Color(0xFFDCFCE7)
                                                    : (status == 'Approved' ? const Color(0xFFE0F2FE) : const Color(0xFFFEF3C7)),
                                                status == 'Paid'
                                                    ? const Color(0xFF166534)
                                                    : (status == 'Approved' ? const Color(0xFF0369A1) : const Color(0xFF92400E)),
                                              ),
                                            ],
                                          ),
                                          SizedBox(height: 4.h),
                                          Text(
                                            'Net Payable: ₹${p['netPayable']} (Gross ₹${p['grossSalary']} - Ded ₹${p['totalDeductions']})',
                                            style: GoogleFonts.inter(fontSize: 12.5.sp, fontWeight: FontWeight.w800, color: const Color(0xFF047857)),
                                          ),
                                          SizedBox(height: 4.h),
                                          Text(
                                            'Attendance P:${p['presentDays']} A:${p['absentDays']} L:${p['leaveDays']} Late:${p['lateDays']} • LOP: ${p['lopDays']}d (-₹${p['lopDeduction']})',
                                            style: GoogleFonts.inter(fontSize: 11.5.sp, color: const Color(0xFF64748B)),
                                          ),
                                          if (_canManage && status != 'Paid') ...[
                                            SizedBox(height: 8.h),
                                            OutlinedButton(
                                              onPressed: () => _openAdjustDialog(p),
                                              child: const Text('Adjust / Approve / Pay'),
                                            ),
                                          ],
                                        ],
                                      ),
                                    );
                                  },
                                ))
                          : ListView.builder(
                              padding: EdgeInsets.fromLTRB(16.w, 4.h, 16.w, 84.h),
                              itemCount: _employees.length,
                              itemBuilder: (context, i) {
                                final emp = _employees[i];
                                final st = emp['structure'] as Map<String, dynamic>?;
                                return Container(
                                  margin: EdgeInsets.only(bottom: 10.h),
                                  padding: EdgeInsets.all(14.w),
                                  decoration: BoxDecoration(
                                    color: Colors.white,
                                    borderRadius: BorderRadius.circular(16.r),
                                    border: Border.all(color: const Color(0xFFE2E8F0)),
                                  ),
                                  child: Row(
                                    children: [
                                      Expanded(
                                        child: Column(
                                          crossAxisAlignment: CrossAxisAlignment.start,
                                          children: [
                                            Text((emp['name'] ?? '').toString(), style: GoogleFonts.inter(fontSize: 14.sp, fontWeight: FontWeight.w800)),
                                            Text(
                                              st != null ? 'Monthly Gross: ₹${st['grossSalary']}' : 'Structure not configured',
                                              style: GoogleFonts.inter(fontSize: 12.sp, color: const Color(0xFF1D4ED8)),
                                            ),
                                          ],
                                        ),
                                      ),
                                      TextButton(
                                        onPressed: () => _openStructureDialog(emp),
                                        child: const Text('Configure'),
                                      ),
                                    ],
                                  ),
                                );
                              },
                            ),
                    ),
                  ],
                ),
    );
  }

  Widget _chip(String text, Color bg, Color fg) {
    return Container(
      padding: EdgeInsets.symmetric(horizontal: 10.w, vertical: 4.h),
      decoration: BoxDecoration(color: bg, borderRadius: BorderRadius.circular(10.r)),
      child: Text(
        text,
        style: GoogleFonts.inter(fontSize: 11.sp, fontWeight: FontWeight.w700, color: fg),
      ),
    );
  }
}
