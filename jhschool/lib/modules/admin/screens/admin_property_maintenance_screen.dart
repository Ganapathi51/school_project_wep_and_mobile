import 'package:flutter/material.dart';
import 'package:flutter_screenutil/flutter_screenutil.dart';
import 'package:google_fonts/google_fonts.dart';
import 'package:jhschool/models/models.dart';
import 'package:jhschool/state/app_state.dart';

class AdminPropertyMaintenanceScreen extends StatefulWidget {
  final AppState? state;
  final Map<String, dynamic>? initialData;

  const AdminPropertyMaintenanceScreen({
    super.key,
    this.state,
    this.initialData,
  });

  @override
  State<AdminPropertyMaintenanceScreen> createState() =>
      _AdminPropertyMaintenanceScreenState();
}

class _AdminPropertyMaintenanceScreenState
    extends State<AdminPropertyMaintenanceScreen> {
  static const Map<String, List<String>> _nextStages = {
    'Reported': ['Approved', 'In Progress', 'Rejected'],
    'Approved': ['In Progress', 'Completed', 'Verified', 'Rejected'],
    'In Progress': ['Completed', 'Verified', 'Rejected'],
    'Completed': ['Verified', 'In Progress'],
    'Verified': ['Verified'],
    'Rejected': ['Reported', 'Approved'],
  };

  bool _loading = true;
  String? _error;
  List<Map<String, dynamic>> _records = const [];
  List<Map<String, dynamic>> _employees = const [];
  List<String> _categories = const [
    'Building & Civil',
    'Electrical',
    'Plumbing & Water',
    'Furniture & Classroom',
    'IT & Lab Equipment',
    'HVAC & Fans',
    'Playground & Safety',
    'Security & Gate',
    'Other',
  ];
  Map<String, dynamic> _summary = const {};
  bool _canReport = true;
  bool _canManage = false;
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
    _records = ((data['records'] as List?) ?? const [])
        .whereType<Map<String, dynamic>>()
        .toList();
    _employees = ((data['employees'] as List?) ?? const [])
        .whereType<Map<String, dynamic>>()
        .toList();
    final cats =
        ((data['categories'] as List?) ?? const []).map((e) => e.toString()).toList();
    if (cats.isNotEmpty) _categories = cats;
    _summary = (data['summary'] as Map<String, dynamic>?) ?? const {};
    final perms = (data['permissions'] as Map<String, dynamic>?) ?? const {};
    _canReport = perms['canReport'] != false;
    _canManage = perms['canManage'] == true ||
        widget.state?.currentRole == UserRole.admin;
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
          ? await st.teacherService.fetchPropertyMaintenanceBootstrap()
          : await st.adminService.fetchPropertyMaintenanceBootstrap(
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
    final propertyCtrl = TextEditingController();
    final locationCtrl = TextEditingController();
    final issueCtrl = TextEditingController();
    final estCostCtrl = TextEditingController();
    final descCtrl = TextEditingController();
    String category = _categories.first;
    String priority = 'Medium';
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
                  'Report Property Maintenance',
                  style: GoogleFonts.inter(
                    fontSize: 16.sp,
                    fontWeight: FontWeight.w800,
                    color: const Color(0xFF0F172A),
                  ),
                ),
                SizedBox(height: 4.h),
                Text(
                  'Submitted as Reported until Admin approves & assigns repair.',
                  style: GoogleFonts.inter(fontSize: 11.5.sp, color: const Color(0xFF64748B)),
                ),
                SizedBox(height: 12.h),
                TextField(
                  controller: propertyCtrl,
                  decoration: const InputDecoration(
                    labelText: 'Property / Asset Name *',
                    border: OutlineInputBorder(),
                    isDense: true,
                  ),
                ),
                SizedBox(height: 10.h),
                TextField(
                  controller: locationCtrl,
                  decoration: const InputDecoration(
                    labelText: 'Location / Room / Block',
                    border: OutlineInputBorder(),
                    isDense: true,
                  ),
                ),
                SizedBox(height: 10.h),
                TextField(
                  controller: issueCtrl,
                  decoration: const InputDecoration(
                    labelText: 'Issue Title *',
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
                        initialValue: priority,
                        decoration: const InputDecoration(
                          labelText: 'Priority',
                          border: OutlineInputBorder(),
                          isDense: true,
                        ),
                        items: const ['Low', 'Medium', 'High', 'Urgent']
                            .map((p) => DropdownMenuItem(value: p, child: Text(p)))
                            .toList(),
                        onChanged: (v) {
                          if (v != null) setSheet(() => priority = v);
                        },
                      ),
                    ),
                  ],
                ),
                SizedBox(height: 10.h),
                TextField(
                  controller: estCostCtrl,
                  keyboardType: const TextInputType.numberWithOptions(decimal: true),
                  decoration: const InputDecoration(
                    labelText: 'Estimated Cost (₹)',
                    border: OutlineInputBorder(),
                    isDense: true,
                  ),
                ),
                SizedBox(height: 10.h),
                TextField(
                  controller: descCtrl,
                  maxLines: 2,
                  decoration: const InputDecoration(
                    labelText: 'Description',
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
                    onPressed: saving
                        ? null
                        : () async {
                            if (propertyCtrl.text.trim().isEmpty ||
                                issueCtrl.text.trim().isEmpty) {
                              return;
                            }
                            setSheet(() => saving = true);
                            try {
                              final st = widget.state!;
                              final payload = {
                                'branchId': st.activeBranchId,
                                'propertyName': propertyCtrl.text.trim(),
                                'location': locationCtrl.text.trim(),
                                'issueTitle': issueCtrl.text.trim(),
                                'category': category,
                                'priority': priority,
                                'estimatedCost':
                                    double.tryParse(estCostCtrl.text.trim()) ?? 0,
                                'description': descCtrl.text.trim(),
                              };
                              if (st.currentRole == UserRole.teacher) {
                                await st.teacherService
                                    .createPropertyMaintenance(payload);
                              } else {
                                await st.adminService
                                    .createPropertyMaintenance(payload);
                              }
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
                    child: Text(saving ? 'Saving...' : 'Submit Maintenance Report'),
                  ),
                ),
              ],
            ),
          ),
        ),
      ),
    );
  }

  Future<void> _openManageDialog(Map<String, dynamic> rec) async {
    final currentStatus = (rec['status'] ?? 'Reported').toString();
    final nextOptions = _nextStages[currentStatus] ?? [currentStatus];
    String nextStatus = nextOptions.first;
    String empId = (rec['assignedToEmployeeId'] ?? '').toString();
    final vendorCtrl = TextEditingController(text: (rec['vendorName'] ?? '').toString());
    final actualCostCtrl = TextEditingController(text: '${rec['actualCost'] ?? 0}');
    final notesCtrl = TextEditingController(text: (rec['completionNotes'] ?? '').toString());
    bool updating = false;

    await showDialog<void>(
      context: context,
      builder: (ctx) => StatefulBuilder(
        builder: (ctx, setDlg) => AlertDialog(
          title: Text('Manage: ${rec['propertyName']}'),
          content: SingleChildScrollView(
            child: Column(
              mainAxisSize: MainAxisSize.min,
              children: [
                DropdownButtonFormField<String>(
                  initialValue: nextStatus,
                  decoration: const InputDecoration(
                    labelText: 'Next Stage / Status',
                    border: OutlineInputBorder(),
                    isDense: true,
                  ),
                  items: nextOptions
                      .map((s) => DropdownMenuItem(value: s, child: Text(s)))
                      .toList(),
                  onChanged: (v) {
                    if (v != null) setDlg(() => nextStatus = v);
                  },
                ),
                SizedBox(height: 10.h),
                DropdownButtonFormField<String>(
                  initialValue: _employees.any((e) => e['id'].toString() == empId) ? empId : '',
                  isExpanded: true,
                  decoration: const InputDecoration(
                    labelText: 'Assign Staff',
                    border: OutlineInputBorder(),
                    isDense: true,
                  ),
                  items: [
                    const DropdownMenuItem(value: '', child: Text('Unassigned / External Vendor')),
                    ..._employees.map((e) => DropdownMenuItem(
                          value: e['id'].toString(),
                          child: Text(e['name'].toString()),
                        )),
                  ],
                  onChanged: (v) {
                    if (v != null) setDlg(() => empId = v);
                  },
                ),
                SizedBox(height: 10.h),
                TextField(
                  controller: vendorCtrl,
                  decoration: const InputDecoration(
                    labelText: 'Vendor / Contractor',
                    border: OutlineInputBorder(),
                    isDense: true,
                  ),
                ),
                SizedBox(height: 10.h),
                TextField(
                  controller: actualCostCtrl,
                  keyboardType: const TextInputType.numberWithOptions(decimal: true),
                  decoration: const InputDecoration(
                    labelText: 'Actual Cost (₹)',
                    border: OutlineInputBorder(),
                    isDense: true,
                  ),
                ),
                SizedBox(height: 10.h),
                TextField(
                  controller: notesCtrl,
                  maxLines: 2,
                  decoration: const InputDecoration(
                    labelText: 'Completion / Verification Notes',
                    border: OutlineInputBorder(),
                    isDense: true,
                  ),
                ),
              ],
            ),
          ),
          actions: [
            TextButton(
              onPressed: updating ? null : () => Navigator.of(ctx).pop(),
              child: const Text('Cancel'),
            ),
            ElevatedButton(
              style: ElevatedButton.styleFrom(
                backgroundColor: const Color(0xFF0F3A78),
                foregroundColor: Colors.white,
              ),
              onPressed: updating
                  ? null
                  : () async {
                      setDlg(() => updating = true);
                      try {
                        final emp = _employees
                            .cast<Map<String, dynamic>?>()
                            .firstWhere((e) => e?['id'].toString() == empId, orElse: () => null);
                        await widget.state!.adminService.updatePropertyMaintenance(
                          (rec['id'] ?? '').toString(),
                          {
                            'status': nextStatus,
                            'assignedToEmployeeId': empId,
                            'assignedToName': emp?['name'] ?? '',
                            'vendorName': vendorCtrl.text.trim(),
                            'actualCost': double.tryParse(actualCostCtrl.text.trim()) ?? 0,
                            'completionNotes': notesCtrl.text.trim(),
                          },
                        );
                        if (ctx.mounted) Navigator.of(ctx).pop();
                        await _loadData();
                      } catch (err) {
                        setDlg(() => updating = false);
                        if (mounted) {
                          ScaffoldMessenger.of(context).showSnackBar(
                            SnackBar(content: Text(err.toString())),
                          );
                        }
                      }
                    },
              child: const Text('Update Workflow'),
            ),
          ],
        ),
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    final visibleList = _records.where((rec) {
      if (_statusFilter != 'All' && (rec['status'] ?? 'Reported') != _statusFilter) return false;
      return true;
    }).toList();

    return Scaffold(
      backgroundColor: const Color(0xFFF4F7FD),
      appBar: AppBar(
        title: Text(
          'School Property Maintenance',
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
      floatingActionButton: _canReport && widget.state?.hasApiSession == true
          ? FloatingActionButton.extended(
              backgroundColor: const Color(0xFF0F3A78),
              foregroundColor: Colors.white,
              onPressed: _openCreateSheet,
              icon: const Icon(Icons.build_rounded),
              label: const Text('Report Issue'),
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
                      style: GoogleFonts.inter(
                        color: const Color(0xFFDC2626),
                        fontWeight: FontWeight.w600,
                      ),
                    ),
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
                            _chip('Total: ${_summary['total'] ?? _records.length}', const Color(0xFFF1F5F9), const Color(0xFF0F172A)),
                            SizedBox(width: 8.w),
                            _chip('Reported: ${_summary['reported'] ?? 0}', const Color(0xFFFEF3C7), const Color(0xFF92400E)),
                            SizedBox(width: 8.w),
                            _chip('Active: ${_summary['activeRepairs'] ?? 0}', const Color(0xFFE0F2FE), const Color(0xFF0369A1)),
                            SizedBox(width: 8.w),
                            _chip('Completed: ${_summary['completed'] ?? 0}', const Color(0xFFDCFCE7), const Color(0xFF166534)),
                            SizedBox(width: 8.w),
                            _chip('Spend: ₹${_summary['totalSpend'] ?? 0}', const Color(0xFFF1F5F9), const Color(0xFF334155)),
                          ],
                        ),
                      ),
                    ),

                    SingleChildScrollView(
                      scrollDirection: Axis.horizontal,
                      padding: EdgeInsets.symmetric(horizontal: 16.w, vertical: 8.h),
                      child: Row(
                        children: ['All', 'Reported', 'Approved', 'In Progress', 'Completed', 'Verified']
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
                      child: visibleList.isEmpty
                          ? Center(
                              child: Text(
                                'No property maintenance records found.',
                                style: GoogleFonts.inter(fontSize: 13.sp, color: const Color(0xFF64748B)),
                              ),
                            )
                          : ListView.builder(
                              padding: EdgeInsets.fromLTRB(16.w, 4.h, 16.w, 84.h),
                              itemCount: visibleList.length,
                              itemBuilder: (context, index) {
                                final rec = visibleList[index];
                                final status = (rec['status'] ?? 'Reported').toString();
                                final priority = (rec['priority'] ?? 'Medium').toString();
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
                                              (rec['propertyName'] ?? '').toString(),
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
                                          _chip(
                                            status,
                                            status == 'Completed' || status == 'Verified'
                                                ? const Color(0xFFDCFCE7)
                                                : (status == 'Reported'
                                                    ? const Color(0xFFFEF3C7)
                                                    : const Color(0xFFE0F2FE)),
                                            status == 'Completed' || status == 'Verified'
                                                ? const Color(0xFF166534)
                                                : (status == 'Reported'
                                                    ? const Color(0xFF92400E)
                                                    : const Color(0xFF0369A1)),
                                          ),
                                        ],
                                      ),
                                      SizedBox(height: 4.h),
                                      Text(
                                        (rec['issueTitle'] ?? '').toString(),
                                        style: GoogleFonts.inter(
                                          fontSize: 12.5.sp,
                                          fontWeight: FontWeight.w700,
                                          color: const Color(0xFF1D4ED8),
                                        ),
                                      ),
                                      SizedBox(height: 4.h),
                                      Text(
                                        '${rec['category']} • ${rec['location'] ?? ''} • Priority: $priority',
                                        style: GoogleFonts.inter(fontSize: 11.5.sp, color: const Color(0xFF64748B)),
                                      ),
                                      SizedBox(height: 4.h),
                                      Text(
                                        'Assignee: ${rec['assignedToName']?.toString().isNotEmpty == true ? rec['assignedToName'] : (rec['vendorName']?.toString().isNotEmpty == true ? rec['vendorName'] : 'Unassigned')} • Cost: ₹${rec['actualCost'] ?? 0}',
                                        style: GoogleFonts.inter(fontSize: 11.5.sp, fontWeight: FontWeight.w600, color: const Color(0xFF334155)),
                                      ),
                                      if (_canManage && status != 'Verified') ...[
                                        SizedBox(height: 10.h),
                                        SizedBox(
                                          width: double.infinity,
                                          child: OutlinedButton.icon(
                                            onPressed: () => _openManageDialog(rec),
                                            icon: const Icon(Icons.tune_rounded, size: 16),
                                            label: const Text('Manage Workflow'),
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
