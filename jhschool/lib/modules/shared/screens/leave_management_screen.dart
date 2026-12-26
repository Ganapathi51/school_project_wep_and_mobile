import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:flutter_screenutil/flutter_screenutil.dart';
import 'package:google_fonts/google_fonts.dart';
import 'package:intl/intl.dart';
import 'package:jhschool/services/leave_service.dart';
import 'package:jhschool/state/app_state.dart';

class LeaveManagementScreen extends StatefulWidget {
  final AppState? state;

  const LeaveManagementScreen({super.key, this.state});

  @override
  State<LeaveManagementScreen> createState() => _LeaveManagementScreenState();
}

class _LeaveManagementScreenState extends State<LeaveManagementScreen> {
  String _statusFilter = 'all';
  bool _loading = false;
  bool _canApprove = false;
  Map<String, dynamic> _counts = const {'total': 0, 'pending': 0, 'approved': 0, 'rejected': 0};
  List<Map<String, dynamic>> _requests = const [];
  List<String> _leaveTypes = const [
    'Casual Leave',
    'Medical / Sick Leave',
    'Earned Leave',
    'Personal / Family Leave',
    'Half Day',
    'On Duty / Academic Leave',
  ];
  List<Map<String, dynamic>> _students = const [];
  List<Map<String, dynamic>> _employees = const [];

  @override
  void initState() {
    super.initState();
    _loadData();
  }

  LeaveService? get _service {
    final st = widget.state;
    if (st == null || !st.hasApiSession) return null;
    return LeaveService(st.apiClient);
  }

  Future<void> _loadData() async {
    final svc = _service;
    if (svc == null) return;
    setState(() => _loading = true);
    try {
      final data = await svc.fetchLeaveBootstrap(
        status: _statusFilter,
        branchId: widget.state?.activeBranchId ?? 'all',
      );
      if (!mounted) return;
      setState(() {
        _loading = false;
        _canApprove = data['canApprove'] == true;
        _counts = (data['counts'] as Map<String, dynamic>?) ??
            const {'total': 0, 'pending': 0, 'approved': 0, 'rejected': 0};
        _requests = ((data['requests'] as List?) ?? const [])
            .whereType<Map<String, dynamic>>()
            .toList();
        final types = ((data['leaveTypes'] as List?) ?? const [])
            .map((e) => e.toString())
            .toList();
        if (types.isNotEmpty) _leaveTypes = types;
        _students = ((data['students'] as List?) ?? const [])
            .whereType<Map<String, dynamic>>()
            .toList();
        _employees = ((data['employees'] as List?) ?? const [])
            .whereType<Map<String, dynamic>>()
            .toList();
      });
    } catch (e) {
      if (!mounted) return;
      setState(() => _loading = false);
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(content: Text('Could not load leave requests: $e')),
      );
    }
  }

  Future<void> _reviewRequest(Map<String, dynamic> reqItem, String action) async {
    final svc = _service;
    if (svc == null) return;
    final notesCtrl = TextEditingController();
    final confirmed = await showDialog<bool>(
      context: context,
      builder: (ctx) => AlertDialog(
        title: Text(
          action == 'approve' ? 'Approve Leave Request' : 'Reject Leave Request',
          style: GoogleFonts.inter(fontSize: 16.sp, fontWeight: FontWeight.w800),
        ),
        content: Column(
          mainAxisSize: MainAxisSize.min,
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Text(
              '${reqItem['personName']} • ${reqItem['leaveType']} (${reqItem['fromDate']} to ${reqItem['toDate']})',
              style: GoogleFonts.inter(fontSize: 12.5.sp, color: const Color(0xFF334155)),
            ),
            SizedBox(height: 12.h),
            TextField(
              controller: notesCtrl,
              maxLines: 2,
              decoration: const InputDecoration(
                labelText: 'Principal Remarks (Optional)',
                border: OutlineInputBorder(),
              ),
            ),
          ],
        ),
        actions: [
          TextButton(
            onPressed: () => Navigator.pop(ctx, false),
            child: const Text('Cancel'),
          ),
          ElevatedButton(
            style: ElevatedButton.styleFrom(
              backgroundColor: action == 'approve' ? const Color(0xFF059669) : const Color(0xFFDC2626),
              foregroundColor: Colors.white,
            ),
            onPressed: () => Navigator.pop(ctx, true),
            child: Text(action == 'approve' ? 'Approve' : 'Reject'),
          ),
        ],
      ),
    );
    if (confirmed != true) return;
    try {
      final res = await svc.reviewLeaveRequest(
        id: (reqItem['id'] ?? '').toString(),
        action: action,
        reviewRemarks: notesCtrl.text.trim(),
      );
      if (!mounted) return;
      await _loadData();
      if (!mounted) return;
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(
          content: Text((res['message'] ?? 'Leave updated.').toString()),
          behavior: SnackBarBehavior.floating,
          backgroundColor: action == 'approve' ? const Color(0xFF059669) : const Color(0xFFDC2626),
        ),
      );
    } catch (e) {
      if (!mounted) return;
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(content: Text('Review failed: $e'), behavior: SnackBarBehavior.floating),
      );
    }
  }

  Future<void> _deleteRequest(String id) async {
    final svc = _service;
    if (svc == null) return;
    try {
      await svc.deleteLeaveRequest(id);
      if (!mounted) return;
      await _loadData();
    } catch (e) {
      if (!mounted) return;
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(content: Text('Could not remove request: $e')),
      );
    }
  }

  void _showApplySheet() {
    final svc = _service;
    final role = (widget.state?.authUser?.role ?? '').toString().toLowerCase();
    final isStudent = role == 'student';
    String applicantMode = 'self';
    String? selectedPersonId;
    String selectedType = _leaveTypes.first;
    DateTime fromDate = DateTime.now();
    DateTime toDate = DateTime.now();
    final reasonCtrl = TextEditingController();
    bool saving = false;

    showModalBottomSheet(
      context: context,
      isScrollControlled: true,
      backgroundColor: Colors.transparent,
      builder: (ctx) => StatefulBuilder(
        builder: (ctx, setSheetState) => Container(
          padding: EdgeInsets.fromLTRB(20.w, 18.h, 20.w, 24.h + MediaQuery.of(ctx).viewInsets.bottom),
          decoration: BoxDecoration(
            color: Colors.white,
            borderRadius: BorderRadius.vertical(top: Radius.circular(24.r)),
          ),
          child: SingleChildScrollView(
            child: Column(
              mainAxisSize: MainAxisSize.min,
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(
                  'Apply for Leave',
                  style: GoogleFonts.inter(fontSize: 18.sp, fontWeight: FontWeight.w900, color: const Color(0xFF0F172A)),
                ),
                SizedBox(height: 4.h),
                Text(
                  'All leave applications are routed to the Principal for approval.',
                  style: GoogleFonts.inter(fontSize: 11.5.sp, color: const Color(0xFF64748B)),
                ),
                SizedBox(height: 14.h),
                if (!isStudent) ...[
                  DropdownButtonFormField<String>(
                    initialValue: applicantMode,
                    decoration: const InputDecoration(labelText: 'Applying For', border: OutlineInputBorder()),
                    items: [
                      const DropdownMenuItem(value: 'self', child: Text('Myself')),
                      if (_students.isNotEmpty) const DropdownMenuItem(value: 'student', child: Text('Student')),
                      if (_canApprove && _employees.isNotEmpty) const DropdownMenuItem(value: 'employee', child: Text('Staff / Teacher')),
                    ],
                    onChanged: (v) => setSheetState(() {
                      applicantMode = v ?? 'self';
                      selectedPersonId = null;
                    }),
                  ),
                  SizedBox(height: 10.h),
                ],
                if (applicantMode == 'student' && _students.isNotEmpty) ...[
                  DropdownButtonFormField<String>(
                    initialValue: selectedPersonId,
                    decoration: const InputDecoration(labelText: 'Select Student', border: OutlineInputBorder()),
                    items: _students
                        .map((s) => DropdownMenuItem(
                              value: (s['id'] ?? '').toString(),
                              child: Text('${s['name']} (${s['className'] ?? s['class'] ?? ''})'),
                            ))
                        .toList(),
                    onChanged: (v) => setSheetState(() => selectedPersonId = v),
                  ),
                  SizedBox(height: 10.h),
                ],
                if (applicantMode == 'employee' && _employees.isNotEmpty) ...[
                  DropdownButtonFormField<String>(
                    initialValue: selectedPersonId,
                    decoration: const InputDecoration(labelText: 'Select Staff', border: OutlineInputBorder()),
                    items: _employees
                        .map((e) => DropdownMenuItem(
                              value: (e['id'] ?? '').toString(),
                              child: Text('${e['name']} (${e['role']})'),
                            ))
                        .toList(),
                    onChanged: (v) => setSheetState(() => selectedPersonId = v),
                  ),
                  SizedBox(height: 10.h),
                ],
                DropdownButtonFormField<String>(
                  initialValue: selectedType,
                  decoration: const InputDecoration(labelText: 'Leave Type', border: OutlineInputBorder()),
                  items: _leaveTypes.map((t) => DropdownMenuItem(value: t, child: Text(t))).toList(),
                  onChanged: (v) => setSheetState(() => selectedType = v ?? _leaveTypes.first),
                ),
                SizedBox(height: 10.h),
                Row(
                  children: [
                    Expanded(
                      child: OutlinedButton.icon(
                        onPressed: () async {
                          final picked = await showDatePicker(
                            context: ctx,
                            initialDate: fromDate,
                            firstDate: DateTime(2025, 1, 1),
                            lastDate: DateTime(2028, 12, 31),
                          );
                          if (picked != null) {
                            setSheetState(() {
                              fromDate = picked;
                              if (toDate.isBefore(fromDate)) toDate = fromDate;
                            });
                          }
                        },
                        icon: const Icon(Icons.calendar_today_rounded, size: 15),
                        label: Text('From: ${DateFormat('yyyy-MM-dd').format(fromDate)}', style: GoogleFonts.inter(fontSize: 11.5.sp)),
                      ),
                    ),
                    SizedBox(width: 8.w),
                    Expanded(
                      child: OutlinedButton.icon(
                        onPressed: () async {
                          final picked = await showDatePicker(
                            context: ctx,
                            initialDate: toDate,
                            firstDate: fromDate,
                            lastDate: DateTime(2028, 12, 31),
                          );
                          if (picked != null) setSheetState(() => toDate = picked);
                        },
                        icon: const Icon(Icons.event_rounded, size: 15),
                        label: Text('To: ${DateFormat('yyyy-MM-dd').format(toDate)}', style: GoogleFonts.inter(fontSize: 11.5.sp)),
                      ),
                    ),
                  ],
                ),
                SizedBox(height: 10.h),
                TextField(
                  controller: reasonCtrl,
                  maxLines: 3,
                  decoration: const InputDecoration(
                    labelText: 'Reason',
                    hintText: 'Provide reason for leave...',
                    border: OutlineInputBorder(),
                  ),
                ),
                SizedBox(height: 16.h),
                SizedBox(
                  width: double.infinity,
                  child: ElevatedButton(
                    style: ElevatedButton.styleFrom(
                      backgroundColor: const Color(0xFF1D4ED8),
                      foregroundColor: Colors.white,
                      padding: EdgeInsets.symmetric(vertical: 13.h),
                      shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(14.r)),
                    ),
                    onPressed: saving
                        ? null
                        : () async {
                            if (reasonCtrl.text.trim().isEmpty) return;
                            if (svc == null) {
                              Navigator.pop(ctx);
                              return;
                            }
                            setSheetState(() => saving = true);
                            try {
                              final payload = <String, dynamic>{
                                'leaveType': selectedType,
                                'fromDate': DateFormat('yyyy-MM-dd').format(fromDate),
                                'toDate': DateFormat('yyyy-MM-dd').format(toDate),
                                'reason': reasonCtrl.text.trim(),
                              };
                              if (applicantMode == 'student' && selectedPersonId != null) {
                                payload['applicantRole'] = 'student';
                                payload['personId'] = selectedPersonId;
                              } else if (applicantMode == 'employee' && selectedPersonId != null) {
                                payload['applicantRole'] = 'teacher';
                                payload['personId'] = selectedPersonId;
                              }
                              final res = await svc.createLeaveRequest(payload);
                              if (!ctx.mounted) return;
                              Navigator.pop(ctx);
                              await _loadData();
                              if (!mounted) return;
                              ScaffoldMessenger.of(context).showSnackBar(
                                SnackBar(
                                  content: Text((res['message'] ?? 'Leave request submitted!').toString()),
                                  behavior: SnackBarBehavior.floating,
                                ),
                              );
                            } catch (e) {
                              setSheetState(() => saving = false);
                              if (mounted) {
                                ScaffoldMessenger.of(context).showSnackBar(
                                  SnackBar(content: Text('Failed: $e'), behavior: SnackBarBehavior.floating),
                                );
                              }
                            }
                          },
                    child: Text(
                      saving ? 'Submitting...' : 'Submit for Principal Approval',
                      style: GoogleFonts.inter(fontSize: 13.5.sp, fontWeight: FontWeight.w800),
                    ),
                  ),
                ),
              ],
            ),
          ),
        ),
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    final curUserId = widget.state?.authUser?.id;
    return Scaffold(
      backgroundColor: const Color(0xFFF8FAFC),
      floatingActionButton: FloatingActionButton.extended(
        onPressed: _showApplySheet,
        backgroundColor: const Color(0xFF1D4ED8),
        foregroundColor: Colors.white,
        icon: const Icon(Icons.add_rounded),
        label: Text('Apply Leave', style: GoogleFonts.inter(fontWeight: FontWeight.w800, fontSize: 13.sp)),
      ),
      body: SafeArea(
        top: false,
        child: Column(
          children: [
            _buildHeader(context),
            if (_loading)
              const LinearProgressIndicator(minHeight: 2.5, color: Color(0xFF1D4ED8)),
            Expanded(
              child: RefreshIndicator(
                onRefresh: _loadData,
                child: ListView(
                  padding: EdgeInsets.fromLTRB(16.w, 14.h, 16.w, 84.h),
                  children: [
                    _buildSummaryStrip(),
                    SizedBox(height: 12.h),
                    _buildFilterChips(),
                    SizedBox(height: 14.h),
                    if (_requests.isEmpty)
                      Container(
                        padding: EdgeInsets.all(24.w),
                        decoration: BoxDecoration(
                          color: Colors.white,
                          borderRadius: BorderRadius.circular(18.r),
                          border: Border.all(color: const Color(0xFFE2E8F0)),
                        ),
                        child: Column(
                          children: [
                            Icon(Icons.event_note_rounded, size: 36.sp, color: const Color(0xFF94A3B8)),
                            SizedBox(height: 8.h),
                            Text(
                              'No leave requests found',
                              style: GoogleFonts.inter(fontSize: 14.sp, fontWeight: FontWeight.w800, color: const Color(0xFF0F172A)),
                            ),
                            SizedBox(height: 4.h),
                            Text(
                              'Tap Apply Leave below to submit a request for Principal approval.',
                              textAlign: TextAlign.center,
                              style: GoogleFonts.inter(fontSize: 12.sp, color: const Color(0xFF64748B)),
                            ),
                          ],
                        ),
                      )
                    else
                      ..._requests.map((r) => _buildRequestCard(r, curUserId)),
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
                widget.state?.navigate('dashboard');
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
                  'Leave Management',
                  style: GoogleFonts.inter(fontSize: 18.sp, fontWeight: FontWeight.w800, color: Colors.white),
                ),
                Text(
                  _canApprove
                      ? 'Principal Leave Approval & Attendance Sync'
                      : 'Apply & Track Principal Leave Approval',
                  style: GoogleFonts.inter(fontSize: 11.5.sp, color: Colors.white.withValues(alpha: 0.85)),
                ),
              ],
            ),
          ),
          IconButton(
            onPressed: _loadData,
            icon: Container(
              padding: const EdgeInsets.all(7),
              decoration: BoxDecoration(color: Colors.white.withValues(alpha: 0.18), shape: BoxShape.circle),
              child: const Icon(Icons.refresh_rounded, color: Colors.white, size: 20),
            ),
          ),
        ],
      ),
    );
  }

  Widget _buildSummaryStrip() {
    return Row(
      children: [
        Expanded(child: _kpi('Pending', '${_counts['pending'] ?? 0}', const Color(0xFFD97706))),
        SizedBox(width: 8.w),
        Expanded(child: _kpi('Approved', '${_counts['approved'] ?? 0}', const Color(0xFF059669))),
        SizedBox(width: 8.w),
        Expanded(child: _kpi('Rejected', '${_counts['rejected'] ?? 0}', const Color(0xFFDC2626))),
      ],
    );
  }

  Widget _kpi(String label, String val, Color color) {
    return Container(
      padding: EdgeInsets.symmetric(horizontal: 10.w, vertical: 10.h),
      decoration: BoxDecoration(
        color: Colors.white,
        borderRadius: BorderRadius.circular(14.r),
        border: Border.all(color: const Color(0xFFE2E8F0)),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Text(val, style: GoogleFonts.inter(fontSize: 18.sp, fontWeight: FontWeight.w900, color: color)),
          Text(label, style: GoogleFonts.inter(fontSize: 10.5.sp, fontWeight: FontWeight.w600, color: const Color(0xFF64748B))),
        ],
      ),
    );
  }

  Widget _buildFilterChips() {
    const tabs = [
      {'id': 'all', 'label': 'All'},
      {'id': 'Pending', 'label': 'Pending'},
      {'id': 'Approved', 'label': 'Approved'},
      {'id': 'Rejected', 'label': 'Rejected'},
    ];
    return SingleChildScrollView(
      scrollDirection: Axis.horizontal,
      child: Row(
        children: tabs.map((t) {
          final sel = _statusFilter == t['id'];
          return Padding(
            padding: EdgeInsets.only(right: 8.w),
            child: ChoiceChip(
              label: Text(t['label']!),
              selected: sel,
              onSelected: (_) {
                setState(() => _statusFilter = t['id']!);
                _loadData();
              },
              selectedColor: const Color(0xFF1D4ED8),
              labelStyle: GoogleFonts.inter(
                fontSize: 11.5.sp,
                fontWeight: FontWeight.w700,
                color: sel ? Colors.white : const Color(0xFF334155),
              ),
            ),
          );
        }).toList(),
      ),
    );
  }

  Widget _buildRequestCard(Map<String, dynamic> r, int? curUserId) {
    final status = (r['status'] ?? 'Pending').toString();
    final isPending = status == 'Pending';
    final isOwnPending = isPending && curUserId != null && r['applicantUserId'] == curUserId;
    final badgeBg = status == 'Approved'
        ? const Color(0xFFDCFCE7)
        : (status == 'Rejected' ? const Color(0xFFFEE2E2) : const Color(0xFFFEF3C7));
    final badgeFg = status == 'Approved'
        ? const Color(0xFF15803D)
        : (status == 'Rejected' ? const Color(0xFFB91C1C) : const Color(0xFFB45309));

    return Container(
      margin: EdgeInsets.only(bottom: 12.h),
      padding: EdgeInsets.all(14.w),
      decoration: BoxDecoration(
        color: Colors.white,
        borderRadius: BorderRadius.circular(18.r),
        border: Border.all(color: const Color(0xFFE2E8F0)),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Row(
            children: [
              Expanded(
                child: Text(
                  (r['personName'] ?? 'Applicant').toString(),
                  style: GoogleFonts.inter(fontSize: 14.sp, fontWeight: FontWeight.w800, color: const Color(0xFF0F172A)),
                ),
              ),
              Container(
                padding: EdgeInsets.symmetric(horizontal: 8.w, vertical: 3.h),
                decoration: BoxDecoration(color: badgeBg, borderRadius: BorderRadius.circular(8.r)),
                child: Text(
                  isPending ? 'Pending Approval' : status,
                  style: GoogleFonts.inter(fontSize: 10.sp, fontWeight: FontWeight.w800, color: badgeFg),
                ),
              ),
            ],
          ),
          SizedBox(height: 4.h),
          Text(
            '${(r['applicantRole'] ?? '').toString().toUpperCase()} • ${r['leaveType']} • ${r['fromDate']} to ${r['toDate']} (${r['daysCount']}d)',
            style: GoogleFonts.inter(fontSize: 11.sp, fontWeight: FontWeight.w600, color: const Color(0xFF475569)),
          ),
          SizedBox(height: 6.h),
          Text(
            (r['reason'] ?? '').toString(),
            style: GoogleFonts.inter(fontSize: 12.sp, color: const Color(0xFF1E293B)),
          ),
          if ((r['reviewedByName'] ?? '').toString().isNotEmpty) ...[
            SizedBox(height: 6.h),
            Text(
              'Reviewed by ${r['reviewedByName']}${(r['reviewRemarks'] ?? '').toString().isNotEmpty ? ': ${r['reviewRemarks']}' : ''}',
              style: GoogleFonts.inter(fontSize: 10.5.sp, color: const Color(0xFF64748B)),
            ),
          ],
          if ((_canApprove && isPending) || isOwnPending) ...[
            SizedBox(height: 10.h),
            Wrap(
              alignment: WrapAlignment.end,
              spacing: 8.w,
              runSpacing: 6.h,
              children: [
                if (_canApprove && isPending) ...[
                  OutlinedButton(
                    onPressed: () => _reviewRequest(r, 'reject'),
                    style: OutlinedButton.styleFrom(
                      foregroundColor: const Color(0xFFDC2626),
                      side: const BorderSide(color: Color(0xFFFECACA)),
                      padding: EdgeInsets.symmetric(horizontal: 10.w, vertical: 4.h),
                      minimumSize: Size.zero,
                    ),
                    child: const Text('Reject'),
                  ),
                  ElevatedButton(
                    onPressed: () => _reviewRequest(r, 'approve'),
                    style: ElevatedButton.styleFrom(
                      backgroundColor: const Color(0xFF059669),
                      foregroundColor: Colors.white,
                      padding: EdgeInsets.symmetric(horizontal: 12.w, vertical: 4.h),
                      minimumSize: Size.zero,
                    ),
                    child: const Text('Approve'),
                  ),
                ],
                if (isOwnPending)
                  TextButton(
                    onPressed: () => _deleteRequest((r['id'] ?? '').toString()),
                    child: const Text('Cancel Request'),
                  ),
              ],
            ),
          ],
        ],
      ),
    );
  }
}
