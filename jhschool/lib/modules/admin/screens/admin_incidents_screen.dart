import 'package:flutter/material.dart';
import 'package:flutter_screenutil/flutter_screenutil.dart';
import 'package:google_fonts/google_fonts.dart';
import 'package:jhschool/models/models.dart';
import 'package:jhschool/state/app_state.dart';

class AdminIncidentsScreen extends StatefulWidget {
  final AppState? state;
  final Map<String, dynamic>? initialData;

  const AdminIncidentsScreen({
    super.key,
    this.state,
    this.initialData,
  });

  @override
  State<AdminIncidentsScreen> createState() => _AdminIncidentsScreenState();
}

class _AdminIncidentsScreenState extends State<AdminIncidentsScreen> {
  static const Map<String, int> _defaultSeverityMarks = {
    'Low': 1,
    'Medium': 2,
    'High': 5,
  };

  bool _loading = true;
  String? _error;
  List<Map<String, dynamic>> _incidents = const [];
  List<Map<String, dynamic>> _students = const [];
  List<Map<String, dynamic>> _faExams = const [];
  List<String> _categories = const [
    'Behaviour',
    'Discipline',
    'Attendance / Tardiness',
    'Academic Integrity',
    'Property / Safety',
    'Uniform / Conduct',
    'Other',
  ];
  Map<String, dynamic> _summary = const {};
  bool _canCreate = true;
  bool _canApprove = false;
  String _statusFilter = 'All';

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
    _incidents = ((data['incidents'] as List?) ?? const [])
        .whereType<Map<String, dynamic>>()
        .toList();
    _students = ((data['students'] as List?) ?? const [])
        .whereType<Map<String, dynamic>>()
        .toList();
    _faExams = ((data['faExams'] as List?) ?? const [])
        .whereType<Map<String, dynamic>>()
        .toList();
    final cats = ((data['categories'] as List?) ?? const []).map((e) => e.toString()).toList();
    if (cats.isNotEmpty) _categories = cats;
    _summary = (data['summary'] as Map<String, dynamic>?) ?? const {};
    final perms = (data['permissions'] as Map<String, dynamic>?) ?? const {};
    final isAdminRole = widget.state?.currentRole == UserRole.admin;
    _canCreate = perms['canCreate'] == true || widget.state?.currentRole != UserRole.student;
    _canApprove = perms['canApprove'] == true || isAdminRole;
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
          ? await st.teacherService.fetchIncidentsBootstrap()
          : await st.adminService.fetchIncidentsBootstrap(
              branchId: st.activeBranchId,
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

  Future<void> _openReportDialog() async {
    if (_students.isEmpty) {
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(content: Text('No students loaded in current campus scope.')),
      );
      return;
    }
    String studentId = (_students.first['id'] ?? '').toString();
    String category = _categories.first;
    String severity = 'Low';
    String targetExamId = '';
    final titleCtrl = TextEditingController();
    final marksCtrl = TextEditingController(text: '${_defaultSeverityMarks['Low']}');
    final descCtrl = TextEditingController();
    bool submitting = false;

    await showModalBottomSheet<void>(
      context: context,
      isScrollControlled: true,
      backgroundColor: Colors.white,
      shape: RoundedRectangleBorder(
        borderRadius: BorderRadius.vertical(top: Radius.circular(24.r)),
      ),
      builder: (ctx) => StatefulBuilder(
        builder: (ctx, setSheet) => Padding(
          padding: EdgeInsets.fromLTRB(
            18.w,
            16.h,
            18.w,
            MediaQuery.of(ctx).viewInsets.bottom + 18.h,
          ),
          child: SingleChildScrollView(
            child: Column(
              mainAxisSize: MainAxisSize.min,
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(
                  'Report Student Incident / Behaviour',
                  style: GoogleFonts.inter(
                    fontSize: 16.sp,
                    fontWeight: FontWeight.w800,
                    color: const Color(0xFF0F172A),
                  ),
                ),
                SizedBox(height: 4.h),
                Text(
                  'Submitted reports remain Pending until an Admin approves and reduces FA marks.',
                  style: GoogleFonts.inter(fontSize: 11.5.sp, color: const Color(0xFF64748B)),
                ),
                SizedBox(height: 14.h),
                DropdownButtonFormField<String>(
                  initialValue: studentId,
                  isExpanded: true,
                  decoration: const InputDecoration(
                    labelText: 'Student',
                    border: OutlineInputBorder(),
                    isDense: true,
                  ),
                  items: _students
                      .map((s) => DropdownMenuItem(
                            value: (s['id'] ?? '').toString(),
                            child: Text('${s['name']} (${s['admissionNo'] ?? s['id']})'),
                          ))
                      .toList(),
                  onChanged: (v) {
                    if (v != null) setSheet(() => studentId = v);
                  },
                ),
                SizedBox(height: 10.h),
                TextField(
                  controller: titleCtrl,
                  decoration: const InputDecoration(
                    labelText: 'Incident Title *',
                    border: OutlineInputBorder(),
                    isDense: true,
                  ),
                ),
                SizedBox(height: 10.h),
                Row(
                  children: [
                    Expanded(
                      child: DropdownButtonFormField<String>(
                        initialValue: category,
                        isExpanded: true,
                        decoration: const InputDecoration(
                          labelText: 'Category',
                          border: OutlineInputBorder(),
                          isDense: true,
                        ),
                        items: _categories
                            .map((c) => DropdownMenuItem(value: c, child: Text(c)))
                            .toList(),
                        onChanged: (v) {
                          if (v != null) setSheet(() => category = v);
                        },
                      ),
                    ),
                    SizedBox(width: 8.w),
                    Expanded(
                      child: DropdownButtonFormField<String>(
                        initialValue: severity,
                        decoration: const InputDecoration(
                          labelText: 'Severity',
                          border: OutlineInputBorder(),
                          isDense: true,
                        ),
                        items: const [
                          DropdownMenuItem(value: 'Low', child: Text('Low (-1 FA)')),
                          DropdownMenuItem(value: 'Medium', child: Text('Medium (-2 FA)')),
                          DropdownMenuItem(value: 'High', child: Text('High (-5 FA)')),
                        ],
                        onChanged: (v) {
                          if (v != null) {
                            setSheet(() {
                              severity = v;
                              marksCtrl.text = '${_defaultSeverityMarks[v] ?? 1}';
                            });
                          }
                        },
                      ),
                    ),
                  ],
                ),
                SizedBox(height: 10.h),
                Row(
                  children: [
                    Expanded(
                      child: TextField(
                        controller: marksCtrl,
                        keyboardType: const TextInputType.numberWithOptions(decimal: true),
                        decoration: const InputDecoration(
                          labelText: 'FA Deduction Marks',
                          border: OutlineInputBorder(),
                          isDense: true,
                        ),
                      ),
                    ),
                    SizedBox(width: 8.w),
                    Expanded(
                      child: DropdownButtonFormField<String>(
                        initialValue: targetExamId,
                        isExpanded: true,
                        decoration: const InputDecoration(
                          labelText: 'Target FA Exam',
                          border: OutlineInputBorder(),
                          isDense: true,
                        ),
                        items: [
                          const DropdownMenuItem(value: '', child: Text('Auto-select FA')),
                          ..._faExams.map((ex) => DropdownMenuItem(
                                value: (ex['id'] ?? '').toString(),
                                child: Text((ex['examName'] ?? ex['id']).toString()),
                              )),
                        ],
                        onChanged: (v) {
                          if (v != null) setSheet(() => targetExamId = v);
                        },
                      ),
                    ),
                  ],
                ),
                SizedBox(height: 10.h),
                TextField(
                  controller: descCtrl,
                  maxLines: 2,
                  decoration: const InputDecoration(
                    labelText: 'Description / Notes',
                    border: OutlineInputBorder(),
                    isDense: true,
                  ),
                ),
                SizedBox(height: 14.h),
                SizedBox(
                  width: double.infinity,
                  child: ElevatedButton(
                    style: ElevatedButton.styleFrom(
                      backgroundColor: const Color(0xFF0F3A78),
                      foregroundColor: Colors.white,
                      padding: EdgeInsets.symmetric(vertical: 12.h),
                    ),
                    onPressed: submitting
                        ? null
                        : () async {
                            if (titleCtrl.text.trim().isEmpty) return;
                            setSheet(() => submitting = true);
                            try {
                              final payload = {
                                'studentId': studentId,
                                'title': titleCtrl.text.trim(),
                                'category': category,
                                'severity': severity,
                                'faDeductionMarks': double.tryParse(marksCtrl.text.trim()) ?? 1,
                                'targetExamId': targetExamId,
                                'description': descCtrl.text.trim(),
                              };
                              final st = widget.state!;
                              if (st.currentRole == UserRole.teacher) {
                                await st.teacherService.createIncident(payload);
                              } else {
                                await st.adminService.createIncident(payload);
                              }
                              if (ctx.mounted) Navigator.of(ctx).pop();
                              await _loadData();
                            } catch (err) {
                              setSheet(() => submitting = false);
                              if (mounted) {
                                ScaffoldMessenger.of(context).showSnackBar(
                                  SnackBar(content: Text(err.toString())),
                                );
                              }
                            }
                          },
                    child: Text(submitting ? 'Submitting...' : 'Submit Report (Pending)'),
                  ),
                ),
              ],
            ),
          ),
        ),
      ),
    );
  }

  Future<void> _openReviewDialog(Map<String, dynamic> inc, String action) async {
    final marksCtrl = TextEditingController(text: '${inc['faDeductionMarks'] ?? 1}');
    final remarksCtrl = TextEditingController();
    bool reviewing = false;

    await showDialog<void>(
      context: context,
      builder: (ctx) => StatefulBuilder(
        builder: (ctx, setDlg) => AlertDialog(
          title: Text(action == 'approve' ? 'Approve & Deduct FA Marks' : 'Reject Incident Report'),
          content: Column(
            mainAxisSize: MainAxisSize.min,
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Text(
                '${inc['studentName']} • ${inc['title']}',
                style: GoogleFonts.inter(fontSize: 12.5.sp, fontWeight: FontWeight.w700),
              ),
              if (action == 'approve') ...[
                SizedBox(height: 10.h),
                TextField(
                  controller: marksCtrl,
                  keyboardType: const TextInputType.numberWithOptions(decimal: true),
                  decoration: const InputDecoration(
                    labelText: 'FA Marks Deduction (min mark 0)',
                    border: OutlineInputBorder(),
                    isDense: true,
                  ),
                ),
              ],
              SizedBox(height: 10.h),
              TextField(
                controller: remarksCtrl,
                maxLines: 2,
                decoration: const InputDecoration(
                  labelText: 'Admin Review Remarks',
                  border: OutlineInputBorder(),
                  isDense: true,
                ),
              ),
            ],
          ),
          actions: [
            TextButton(
              onPressed: reviewing ? null : () => Navigator.of(ctx).pop(),
              child: const Text('Cancel'),
            ),
            ElevatedButton(
              style: ElevatedButton.styleFrom(
                backgroundColor: action == 'approve' ? const Color(0xFF047857) : const Color(0xFFDC2626),
                foregroundColor: Colors.white,
              ),
              onPressed: reviewing
                  ? null
                  : () async {
                      setDlg(() => reviewing = true);
                      try {
                        await widget.state!.adminService.reviewIncident(
                          (inc['id'] ?? '').toString(),
                          {
                            'action': action,
                            if (action == 'approve')
                              'faDeductionMarks': double.tryParse(marksCtrl.text.trim()) ?? 1,
                            'reviewRemarks': remarksCtrl.text.trim(),
                          },
                        );
                        if (ctx.mounted) Navigator.of(ctx).pop();
                        await _loadData();
                      } catch (err) {
                        setDlg(() => reviewing = false);
                        if (mounted) {
                          ScaffoldMessenger.of(context).showSnackBar(
                            SnackBar(content: Text(err.toString())),
                          );
                        }
                      }
                    },
              child: Text(action == 'approve' ? 'Approve & Deduct' : 'Confirm Reject'),
            ),
          ],
        ),
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    final visibleList = _incidents.where((inc) {
      if (_statusFilter != 'All' && (inc['status'] ?? 'Pending') != _statusFilter) return false;
      return true;
    }).toList();

    return Scaffold(
      backgroundColor: const Color(0xFFF4F7FD),
      appBar: AppBar(
        title: Text(
          'Incident & Behaviour Management',
          style: GoogleFonts.inter(fontSize: 16.sp, fontWeight: FontWeight.w800),
        ),
        backgroundColor: Colors.white,
        foregroundColor: const Color(0xFF0F172A),
        elevation: 0,
        actions: [
          IconButton(
            onPressed: _loadData,
            icon: const Icon(Icons.refresh_rounded),
          ),
        ],
      ),
      floatingActionButton: _canCreate && widget.state?.hasApiSession == true
          ? FloatingActionButton.extended(
              backgroundColor: const Color(0xFF0F3A78),
              foregroundColor: Colors.white,
              onPressed: _openReportDialog,
              icon: const Icon(Icons.add_alert_rounded),
              label: const Text('Report Incident'),
            )
          : null,
      body: _loading
          ? const Center(child: CircularProgressIndicator())
          : _error != null
              ? Center(
                  child: Padding(
                    padding: EdgeInsets.all(20.w),
                    child: Text(
                      _error!,
                      style: GoogleFonts.inter(color: const Color(0xFFDC2626), fontWeight: FontWeight.w600),
                    ),
                  ),
                )
              : Column(
                  children: [
                    // Summary Strip
                    Container(
                      width: double.infinity,
                      color: Colors.white,
                      padding: EdgeInsets.fromLTRB(16.w, 8.h, 16.w, 12.h),
                      child: SingleChildScrollView(
                        scrollDirection: Axis.horizontal,
                        child: Row(
                          children: [
                            _kpiChip('Total: ${_summary['total'] ?? _incidents.length}', const Color(0xFFF1F5F9), const Color(0xFF0F172A)),
                            SizedBox(width: 8.w),
                            _kpiChip('Pending: ${_summary['pending'] ?? 0}', const Color(0xFFFEF3C7), const Color(0xFF92400E)),
                            SizedBox(width: 8.w),
                            _kpiChip('Approved: ${_summary['approved'] ?? 0}', const Color(0xFFDCFCE7), const Color(0xFF166534)),
                            SizedBox(width: 8.w),
                            _kpiChip('FA Reduced: -${_summary['totalFaMarksReduced'] ?? 0}', const Color(0xFFFEE2E2), const Color(0xFF991B1B)),
                          ],
                        ),
                      ),
                    ),

                    // Filter Chips
                    Padding(
                      padding: EdgeInsets.symmetric(horizontal: 16.w, vertical: 8.h),
                      child: Row(
                        children: ['All', 'Pending', 'Approved', 'Rejected'].map((st) {
                          final active = _statusFilter == st;
                          return Padding(
                            padding: EdgeInsets.only(right: 6.w),
                            child: ChoiceChip(
                              label: Text(st),
                              selected: active,
                              onSelected: (_) => setState(() => _statusFilter = st),
                            ),
                          );
                        }).toList(),
                      ),
                    ),

                    Expanded(
                      child: visibleList.isEmpty
                          ? Center(
                              child: Text(
                                'No incident or behaviour reports found.',
                                style: GoogleFonts.inter(fontSize: 13.sp, color: const Color(0xFF64748B)),
                              ),
                            )
                          : ListView.builder(
                              padding: EdgeInsets.fromLTRB(16.w, 4.h, 16.w, 84.h),
                              itemCount: visibleList.length,
                              itemBuilder: (context, index) {
                                final inc = visibleList[index];
                                final status = (inc['status'] ?? 'Pending').toString();
                                final severity = (inc['severity'] ?? 'Low').toString();
                                final isPending = status == 'Pending';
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
                                              (inc['title'] ?? '').toString(),
                                              maxLines: 1,
                                              overflow: TextOverflow.ellipsis,
                                              style: GoogleFonts.inter(
                                                fontSize: 14.sp,
                                                fontWeight: FontWeight.w800,
                                                color: const Color(0xFF0F172A),
                                              ),
                                            ),
                                          ),
                                          SizedBox(width: 8.w),
                                          _kpiChip(
                                            status,
                                            status == 'Approved'
                                                ? const Color(0xFFDCFCE7)
                                                : (status == 'Rejected' ? const Color(0xFFF1F5F9) : const Color(0xFFFEF3C7)),
                                            status == 'Approved'
                                                ? const Color(0xFF166534)
                                                : (status == 'Rejected' ? const Color(0xFF475569) : const Color(0xFF92400E)),
                                          ),
                                        ],
                                      ),
                                      SizedBox(height: 4.h),
                                      Text(
                                        '${inc['studentName']} (${inc['admissionNo'] ?? ''}) • ${inc['className'] ?? ''} ${inc['section'] ?? ''}',
                                        style: GoogleFonts.inter(
                                          fontSize: 12.sp,
                                          fontWeight: FontWeight.w700,
                                          color: const Color(0xFF1D4ED8),
                                        ),
                                      ),
                                      SizedBox(height: 4.h),
                                      Text(
                                        '${inc['category']} • Severity: $severity • Reported by ${inc['reportedByName'] ?? 'Staff'}',
                                        style: GoogleFonts.inter(fontSize: 11.5.sp, color: const Color(0xFF64748B)),
                                      ),
                                      SizedBox(height: 6.h),
                                      if (status == 'Approved')
                                        Text(
                                          'FA Marks Reduced: -${inc['appliedReduction'] ?? inc['faDeductionMarks']} (${inc['marksBefore']} -> ${inc['marksAfter']} in ${inc['targetExamName'] ?? 'FA Exam'})',
                                          style: GoogleFonts.inter(
                                            fontSize: 11.5.sp,
                                            fontWeight: FontWeight.w700,
                                            color: const Color(0xFFDC2626),
                                          ),
                                        )
                                      else if (isPending)
                                        Text(
                                          'Planned FA Deduction upon Admin Approval: -${inc['faDeductionMarks']} marks',
                                          style: GoogleFonts.inter(
                                            fontSize: 11.5.sp,
                                            fontWeight: FontWeight.w700,
                                            color: const Color(0xFFD97706),
                                          ),
                                        ),
                                      if (_canApprove && isPending) ...[
                                        SizedBox(height: 10.h),
                                        Row(
                                          children: [
                                            Expanded(
                                              child: ElevatedButton.icon(
                                                style: ElevatedButton.styleFrom(
                                                  backgroundColor: const Color(0xFF047857),
                                                  foregroundColor: Colors.white,
                                                ),
                                                onPressed: () => _openReviewDialog(inc, 'approve'),
                                                icon: const Icon(Icons.check_circle_outline, size: 16),
                                                label: const Text('Approve & Deduct FA'),
                                              ),
                                            ),
                                            SizedBox(width: 8.w),
                                            Expanded(
                                              child: OutlinedButton.icon(
                                                style: OutlinedButton.styleFrom(
                                                  foregroundColor: const Color(0xFFDC2626),
                                                  side: const BorderSide(color: Color(0xFFFCA5A5)),
                                                ),
                                                onPressed: () => _openReviewDialog(inc, 'reject'),
                                                icon: const Icon(Icons.cancel_outlined, size: 16),
                                                label: const Text('Reject'),
                                              ),
                                            ),
                                          ],
                                        ),
                                      ],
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

  Widget _kpiChip(String text, Color bg, Color fg) {
    return Container(
      padding: EdgeInsets.symmetric(horizontal: 10.w, vertical: 4.h),
      decoration: BoxDecoration(
        color: bg,
        borderRadius: BorderRadius.circular(10.r),
      ),
      child: Text(
        text,
        style: GoogleFonts.inter(fontSize: 11.sp, fontWeight: FontWeight.w700, color: fg),
      ),
    );
  }
}
