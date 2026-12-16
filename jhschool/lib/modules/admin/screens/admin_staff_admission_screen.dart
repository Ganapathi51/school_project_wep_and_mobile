import 'package:flutter/material.dart';
import 'package:flutter_screenutil/flutter_screenutil.dart';
import 'package:google_fonts/google_fonts.dart';
import 'package:jhschool/state/app_state.dart';

class AdminStaffAdmissionScreen extends StatefulWidget {
  final AppState? state;
  final Map<String, dynamic>? initialData;

  const AdminStaffAdmissionScreen({
    super.key,
    this.state,
    this.initialData,
  });

  @override
  State<AdminStaffAdmissionScreen> createState() =>
      _AdminStaffAdmissionScreenState();
}

class _AdminStaffAdmissionScreenState extends State<AdminStaffAdmissionScreen> {
  bool _loading = true;
  String? _error;
  List<Map<String, dynamic>> _admissions = const [];
  List<Map<String, dynamic>> _departments = const [];
  List<Map<String, dynamic>> _designations = const [];
  List<String> _roles = const ['Teacher', 'Principal', 'Branch Admin', 'Arabic Staff', 'Accountant', 'Driver'];
  List<String> _docTypes = const [
    'Aadhar / PAN Card',
    'Qualification Certificate',
    'Appointment Letter',
    'Driving Licence',
    'Police Verification Certificate',
    'Experience Certificate',
    'Medical Fitness Certificate',
  ];
  Map<String, dynamic> _summary = const {};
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
    _admissions = ((data['admissions'] as List?) ?? const [])
        .whereType<Map<String, dynamic>>()
        .toList();
    _departments = ((data['departments'] as List?) ?? const [])
        .whereType<Map<String, dynamic>>()
        .toList();
    _designations = ((data['designations'] as List?) ?? const [])
        .whereType<Map<String, dynamic>>()
        .toList();
    final rList = ((data['roles'] as List?) ?? const []).map((e) => e.toString()).toList();
    if (rList.isNotEmpty) _roles = rList;
    final dList = ((data['docTypes'] as List?) ?? const []).map((e) => e.toString()).toList();
    if (dList.isNotEmpty) _docTypes = dList;
    _summary = (data['summary'] as Map<String, dynamic>?) ?? const {};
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
      final data = await st.adminService.fetchStaffAdmissionsBootstrap(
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

  Future<void> _openCreateSheet() async {
    final nameCtrl = TextEditingController();
    final mobileCtrl = TextEditingController();
    final emailCtrl = TextEditingController();
    final qualCtrl = TextEditingController();
    final docNoCtrl = TextEditingController();
    String role = _roles.first;
    String deptId = _departments.isNotEmpty ? (_departments.first['id'] ?? '').toString() : '';
    String desigId = _designations.isNotEmpty ? (_designations.first['id'] ?? '').toString() : '';
    String selectedDocType = _docTypes.first;
    final List<Map<String, dynamic>> attachedDocs = [];
    bool saving = false;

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
                  'New Staff Admission & Docs',
                  style: GoogleFonts.inter(fontSize: 16.sp, fontWeight: FontWeight.w800),
                ),
                SizedBox(height: 10.h),
                TextField(
                  controller: nameCtrl,
                  decoration: const InputDecoration(
                    labelText: 'Full Name *',
                    border: OutlineInputBorder(),
                    isDense: true,
                  ),
                ),
                SizedBox(height: 8.h),
                Row(
                  children: [
                    Expanded(
                      child: TextField(
                        controller: mobileCtrl,
                        decoration: const InputDecoration(
                          labelText: 'Mobile *',
                          border: OutlineInputBorder(),
                          isDense: true,
                        ),
                      ),
                    ),
                    SizedBox(width: 8.w),
                    Expanded(
                      child: DropdownButtonFormField<String>(
                        initialValue: role,
                        isExpanded: true,
                        decoration: const InputDecoration(
                          labelText: 'Role',
                          border: OutlineInputBorder(),
                          isDense: true,
                        ),
                        items: _roles.map((r) => DropdownMenuItem(value: r, child: Text(r))).toList(),
                        onChanged: (v) {
                          if (v != null) setSheet(() => role = v);
                        },
                      ),
                    ),
                  ],
                ),
                SizedBox(height: 8.h),
                TextField(
                  controller: emailCtrl,
                  decoration: const InputDecoration(
                    labelText: 'Email (Optional)',
                    border: OutlineInputBorder(),
                    isDense: true,
                  ),
                ),
                SizedBox(height: 8.h),
                TextField(
                  controller: qualCtrl,
                  decoration: const InputDecoration(
                    labelText: 'Qualification',
                    border: OutlineInputBorder(),
                    isDense: true,
                  ),
                ),
                if (_departments.isNotEmpty && _designations.isNotEmpty) ...[
                  SizedBox(height: 8.h),
                  Row(
                    children: [
                      Expanded(
                        child: DropdownButtonFormField<String>(
                          initialValue: deptId,
                          isExpanded: true,
                          decoration: const InputDecoration(
                            labelText: 'Department',
                            border: OutlineInputBorder(),
                            isDense: true,
                          ),
                          items: _departments
                              .map((d) => DropdownMenuItem(
                                    value: (d['id'] ?? '').toString(),
                                    child: Text((d['name'] ?? '').toString()),
                                  ))
                              .toList(),
                          onChanged: (v) {
                            if (v != null) setSheet(() => deptId = v);
                          },
                        ),
                      ),
                      SizedBox(width: 8.w),
                      Expanded(
                        child: DropdownButtonFormField<String>(
                          initialValue: desigId,
                          isExpanded: true,
                          decoration: const InputDecoration(
                            labelText: 'Designation',
                            border: OutlineInputBorder(),
                            isDense: true,
                          ),
                          items: _designations
                              .map((d) => DropdownMenuItem(
                                    value: (d['id'] ?? '').toString(),
                                    child: Text((d['name'] ?? '').toString()),
                                  ))
                              .toList(),
                          onChanged: (v) {
                            if (v != null) setSheet(() => desigId = v);
                          },
                        ),
                      ),
                    ],
                  ),
                ],
                SizedBox(height: 12.h),
                Text(
                  'Record Staff Documents (Required: Aadhar/PAN, Qualification, Appointment Letter)',
                  style: GoogleFonts.inter(fontSize: 11.5.sp, fontWeight: FontWeight.w700),
                ),
                SizedBox(height: 6.h),
                Row(
                  children: [
                    Expanded(
                      child: DropdownButtonFormField<String>(
                        initialValue: selectedDocType,
                        isExpanded: true,
                        decoration: const InputDecoration(
                          labelText: 'Doc Type',
                          border: OutlineInputBorder(),
                          isDense: true,
                        ),
                        items: _docTypes
                            .map((t) => DropdownMenuItem(value: t, child: Text(t)))
                            .toList(),
                        onChanged: (v) {
                          if (v != null) setSheet(() => selectedDocType = v);
                        },
                      ),
                    ),
                    SizedBox(width: 8.w),
                    Expanded(
                      child: TextField(
                        controller: docNoCtrl,
                        decoration: const InputDecoration(
                          labelText: 'Doc Number',
                          border: OutlineInputBorder(),
                          isDense: true,
                        ),
                      ),
                    ),
                    IconButton(
                      onPressed: () {
                        setSheet(() {
                          attachedDocs.add({
                            'docType': selectedDocType,
                            'title': selectedDocType,
                            'documentNumber': docNoCtrl.text.trim().isEmpty
                                ? 'REC-${attachedDocs.length + 1}'
                                : docNoCtrl.text.trim(),
                          });
                          docNoCtrl.clear();
                        });
                      },
                      icon: const Icon(Icons.add_circle_rounded, color: Color(0xFF047857)),
                    ),
                  ],
                ),
                if (attachedDocs.isNotEmpty) ...[
                  SizedBox(height: 6.h),
                  Wrap(
                    spacing: 6.w,
                    runSpacing: 4.h,
                    children: attachedDocs
                        .map((d) => Chip(label: Text('${d['docType']} (${d['documentNumber']})')))
                        .toList(),
                  ),
                ],
                SizedBox(height: 14.h),
                SizedBox(
                  width: double.infinity,
                  child: ElevatedButton(
                    style: ElevatedButton.styleFrom(
                      backgroundColor: const Color(0xFF0F3A78),
                      foregroundColor: Colors.white,
                      padding: EdgeInsets.symmetric(vertical: 12.h),
                    ),
                    onPressed: saving
                        ? null
                        : () async {
                            if (nameCtrl.text.trim().isEmpty || mobileCtrl.text.trim().isEmpty) {
                              return;
                            }
                            setSheet(() => saving = true);
                            try {
                              final st = widget.state!;
                              await st.adminService.createStaffAdmission({
                                'branchId': st.activeBranchId == 'all' ? '1' : st.activeBranchId,
                                'name': nameCtrl.text.trim(),
                                'mobile': mobileCtrl.text.trim(),
                                'email': emailCtrl.text.trim(),
                                'role': role,
                                'departmentId': deptId,
                                'designationId': desigId,
                                'qualification': qualCtrl.text.trim(),
                                'documents': attachedDocs,
                              });
                              if (ctx.mounted) Navigator.of(ctx).pop();
                              await _loadData();
                            } catch (err) {
                              setSheet(() => saving = false);
                              if (mounted) {
                                ScaffoldMessenger.of(context).showSnackBar(
                                  SnackBar(content: Text(err.toString())),
                                );
                              }
                            }
                          },
                    child: Text(saving ? 'Submitting...' : 'Submit Staff Admission'),
                  ),
                ),
              ],
            ),
          ),
        ),
      ),
    );
  }

  Future<void> _openReviewDialog(Map<String, dynamic> adm) async {
    final checklist = (adm['checklist'] as Map<String, dynamic>?) ?? const {};
    final complete = checklist['isChecklistComplete'] == true;
    final missing = ((checklist['missingDocTypes'] as List?) ?? const []).join(', ');
    final remarksCtrl = TextEditingController();
    bool reviewing = false;

    await showDialog<void>(
      context: context,
      builder: (ctx) => StatefulBuilder(
        builder: (ctx, setDlg) => AlertDialog(
          title: Text('Review: ${adm['name']}'),
          content: Column(
            mainAxisSize: MainAxisSize.min,
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Text('${adm['applicationNo']} • ${adm['role']}'),
              SizedBox(height: 8.h),
              Text(
                complete
                    ? 'Checklist Complete: All required onboarding documents recorded.'
                    : 'Missing required docs: $missing',
                style: GoogleFonts.inter(
                  fontSize: 12.sp,
                  fontWeight: FontWeight.w700,
                  color: complete ? const Color(0xFF047857) : const Color(0xFFDC2626),
                ),
              ),
              SizedBox(height: 10.h),
              TextField(
                controller: remarksCtrl,
                maxLines: 2,
                decoration: const InputDecoration(
                  labelText: 'Review Remarks',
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
            OutlinedButton(
              onPressed: reviewing
                  ? null
                  : () async {
                      setDlg(() => reviewing = true);
                      try {
                        await widget.state!.adminService.reviewStaffAdmission(
                          (adm['id'] ?? '').toString(),
                          {'action': 'reject', 'reviewRemarks': remarksCtrl.text.trim()},
                        );
                        if (ctx.mounted) Navigator.of(ctx).pop();
                        await _loadData();
                      } catch (_) {
                        setDlg(() => reviewing = false);
                      }
                    },
              child: const Text('Reject'),
            ),
            ElevatedButton(
              style: ElevatedButton.styleFrom(
                backgroundColor: const Color(0xFF047857),
                foregroundColor: Colors.white,
              ),
              onPressed: reviewing || !complete
                  ? null
                  : () async {
                      setDlg(() => reviewing = true);
                      try {
                        await widget.state!.adminService.reviewStaffAdmission(
                          (adm['id'] ?? '').toString(),
                          {'action': 'approve', 'reviewRemarks': remarksCtrl.text.trim()},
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
              child: const Text('Approve & Onboard'),
            ),
          ],
        ),
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    final visible = _admissions.where((a) {
      if (_statusFilter != 'All' && (a['status'] ?? 'Pending Review') != _statusFilter) return false;
      return true;
    }).toList();

    return Scaffold(
      backgroundColor: const Color(0xFFF4F7FD),
      appBar: AppBar(
        title: Text(
          'Staff Admission & Documents',
          style: GoogleFonts.inter(fontSize: 16.sp, fontWeight: FontWeight.w800),
        ),
        backgroundColor: Colors.white,
        foregroundColor: const Color(0xFF0F172A),
        elevation: 0,
        actions: [
          IconButton(onPressed: _loadData, icon: const Icon(Icons.refresh_rounded)),
        ],
      ),
      floatingActionButton: widget.state?.hasApiSession == true
          ? FloatingActionButton.extended(
              backgroundColor: const Color(0xFF0F3A78),
              foregroundColor: Colors.white,
              onPressed: _openCreateSheet,
              icon: const Icon(Icons.person_add_alt_1_rounded),
              label: const Text('Admit Staff'),
            )
          : null,
      body: _loading
          ? const Center(child: CircularProgressIndicator())
          : _error != null
              ? Center(
                  child: Padding(
                    padding: EdgeInsets.all(20.w),
                    child: Text(_error!, style: const TextStyle(color: Color(0xFFDC2626))),
                  ),
                )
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
                            _chip('Total: ${_summary['total'] ?? _admissions.length}', const Color(0xFFF1F5F9), const Color(0xFF0F172A)),
                            SizedBox(width: 8.w),
                            _chip('Pending: ${_summary['pendingReview'] ?? 0}', const Color(0xFFFEF3C7), const Color(0xFF92400E)),
                            SizedBox(width: 8.w),
                            _chip('Approved: ${_summary['approved'] ?? 0}', const Color(0xFFDCFCE7), const Color(0xFF166534)),
                            SizedBox(width: 8.w),
                            _chip('Rejected: ${_summary['rejected'] ?? 0}', const Color(0xFFFEE2E2), const Color(0xFF991B1B)),
                          ],
                        ),
                      ),
                    ),

                    SingleChildScrollView(
                      scrollDirection: Axis.horizontal,
                      padding: EdgeInsets.symmetric(horizontal: 16.w, vertical: 8.h),
                      child: Row(
                        children: ['All', 'Pending Review', 'Approved', 'Rejected']
                            .map((st) => Padding(
                                  padding: EdgeInsets.only(right: 6.w),
                                  child: ChoiceChip(
                                    label: Text(st),
                                    selected: _statusFilter == st,
                                    onSelected: (_) => setState(() => _statusFilter = st),
                                  ),
                                ))
                            .toList(),
                      ),
                    ),

                    Expanded(
                      child: visible.isEmpty
                          ? Center(
                              child: Text(
                                'No staff admission applications found.',
                                style: GoogleFonts.inter(fontSize: 13.sp, color: const Color(0xFF64748B)),
                              ),
                            )
                          : ListView.builder(
                              padding: EdgeInsets.fromLTRB(16.w, 4.h, 16.w, 84.h),
                              itemCount: visible.length,
                              itemBuilder: (context, index) {
                                final adm = visible[index];
                                final status = (adm['status'] ?? 'Pending Review').toString();
                                final chk = (adm['checklist'] as Map<String, dynamic>?) ?? const {};
                                final complete = chk['isChecklistComplete'] == true;
                                final docs = (adm['documents'] as List?) ?? const [];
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
                                              (adm['name'] ?? '').toString(),
                                              maxLines: 1,
                                              overflow: TextOverflow.ellipsis,
                                              style: GoogleFonts.inter(fontSize: 14.sp, fontWeight: FontWeight.w800),
                                            ),
                                          ),
                                          SizedBox(width: 8.w),
                                          _chip(
                                            status,
                                            status == 'Approved'
                                                ? const Color(0xFFDCFCE7)
                                                : (status == 'Rejected' ? const Color(0xFFFEE2E2) : const Color(0xFFFEF3C7)),
                                            status == 'Approved'
                                                ? const Color(0xFF166534)
                                                : (status == 'Rejected' ? const Color(0xFF991B1B) : const Color(0xFF92400E)),
                                          ),
                                        ],
                                      ),
                                      SizedBox(height: 4.h),
                                      Text(
                                        '${adm['applicationNo']} • ${adm['role']} • ${adm['mobile']}',
                                        style: GoogleFonts.inter(fontSize: 12.sp, fontWeight: FontWeight.w700, color: const Color(0xFF1D4ED8)),
                                      ),
                                      SizedBox(height: 4.h),
                                      Text(
                                        complete
                                            ? 'Documents Complete (${docs.length} uploaded)'
                                            : 'Missing Required: ${((chk['missingDocTypes'] as List?) ?? const []).join(', ')}',
                                        style: GoogleFonts.inter(
                                          fontSize: 11.5.sp,
                                          fontWeight: FontWeight.w700,
                                          color: complete ? const Color(0xFF047857) : const Color(0xFFDC2626),
                                        ),
                                      ),
                                      if (status == 'Pending Review') ...[
                                        SizedBox(height: 10.h),
                                        SizedBox(
                                          width: double.infinity,
                                          child: OutlinedButton.icon(
                                            onPressed: () => _openReviewDialog(adm),
                                            icon: const Icon(Icons.fact_check_outlined, size: 16),
                                            label: const Text('Review & Approve Staff'),
                                          ),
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
