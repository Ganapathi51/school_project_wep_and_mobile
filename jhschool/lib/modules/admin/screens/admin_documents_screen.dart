import 'package:flutter/material.dart';
import 'package:flutter_screenutil/flutter_screenutil.dart';
import 'package:google_fonts/google_fonts.dart';
import 'package:jhschool/models/models.dart';
import 'package:jhschool/state/app_state.dart';

class AdminDocumentsScreen extends StatefulWidget {
  final AppState state;

  const AdminDocumentsScreen({super.key, required this.state});

  @override
  State<AdminDocumentsScreen> createState() => _AdminDocumentsScreenState();
}

class _AdminDocumentsScreenState extends State<AdminDocumentsScreen> {
  int _activeTab = 0; // 0: School, 1: Student, 2: Employee, 3: Reminders
  bool _loading = true;
  String? _error;

  List<Map<String, dynamic>> _documents = [];
  List<Map<String, dynamic>> _reminders = [];
  List<Map<String, dynamic>> _students = [];
  List<Map<String, dynamic>> _employees = [];
  Map<String, dynamic> _summary = const {};

  @override
  void initState() {
    super.initState();
    _load();
  }

  Future<void> _load() async {
    if (!widget.state.hasApiSession) {
      setState(() => _loading = false);
      return;
    }
    setState(() {
      _loading = true;
      _error = null;
    });
    try {
      final branch = widget.state.isSuperAdmin ? 'all' : widget.state.activeBranchId;
      final data = await widget.state.adminService.fetchDocumentsBootstrap(branchId: branch);
      if (!mounted) return;
      setState(() {
        _documents = ((data['documents'] as List?) ?? const []).whereType<Map<String, dynamic>>().toList();
        _reminders = ((data['reminders'] as List?) ?? const []).whereType<Map<String, dynamic>>().toList();
        _students = ((data['students'] as List?) ?? const []).whereType<Map<String, dynamic>>().toList();
        _employees = ((data['employees'] as List?) ?? const []).whereType<Map<String, dynamic>>().toList();
        _summary = (data['summary'] as Map<String, dynamic>?) ?? const {};
        _loading = false;
      });
    } catch (e) {
      if (!mounted) return;
      setState(() {
        _error = e.toString();
        _loading = false;
      });
    }
  }

  Future<void> _checkReminders() async {
    try {
      final branch = widget.state.isSuperAdmin ? 'all' : widget.state.activeBranchId;
      final res = await widget.state.adminService.runDocumentReminders(branchId: branch);
      await _load();
      if (!mounted) return;
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(content: Text('Dispatched ${res['dispatchedCount'] ?? 0} due renewal reminder(s).')),
      );
    } catch (e) {
      if (!mounted) return;
      ScaffoldMessenger.of(context).showSnackBar(SnackBar(content: Text('Error: $e')));
    }
  }

  Future<void> _showAddDialog() async {
    final category = _activeTab == 1
        ? 'student'
        : _activeTab == 2
            ? 'employee'
            : 'school';
    final titleCtrl = TextEditingController();
    final typeCtrl = TextEditingController(
      text: category == 'school'
          ? 'School Recognition Certificate'
          : category == 'student'
              ? 'Birth Certificate'
              : 'Appointment Letter',
    );
    final numberCtrl = TextEditingController();
    final expiryCtrl = TextEditingController();
    String? selectedOwnerId = category == 'student'
        ? (_students.isNotEmpty ? _students.first['id']?.toString() : null)
        : category == 'employee'
            ? (_employees.isNotEmpty ? _employees.first['id']?.toString() : null)
            : null;

    await showDialog<void>(
      context: context,
      builder: (ctx) => StatefulBuilder(
        builder: (ctx, setDialogState) => AlertDialog(
          title: Text(
            'Add ${category[0].toUpperCase()}${category.substring(1)} Document',
            style: GoogleFonts.inter(fontWeight: FontWeight.w800, fontSize: 16.sp),
          ),
          content: SingleChildScrollView(
            child: Column(
              mainAxisSize: MainAxisSize.min,
              children: [
                if (category == 'student')
                  DropdownButtonFormField<String>(
                    initialValue: selectedOwnerId,
                    decoration: const InputDecoration(labelText: 'Student'),
                    items: _students
                        .map((s) => DropdownMenuItem(
                              value: s['id']?.toString(),
                              child: Text('${s['admissionNo']} - ${s['name']}', overflow: TextOverflow.ellipsis),
                            ))
                        .toList(),
                    onChanged: (v) => setDialogState(() => selectedOwnerId = v),
                  ),
                if (category == 'employee')
                  DropdownButtonFormField<String>(
                    initialValue: selectedOwnerId,
                    decoration: const InputDecoration(labelText: 'Employee'),
                    items: _employees
                        .map((e) => DropdownMenuItem(
                              value: e['id']?.toString(),
                              child: Text('${e['employeeId']} - ${e['name']}', overflow: TextOverflow.ellipsis),
                            ))
                        .toList(),
                    onChanged: (v) => setDialogState(() => selectedOwnerId = v),
                  ),
                TextField(controller: titleCtrl, decoration: const InputDecoration(labelText: 'Document Title *')),
                TextField(controller: typeCtrl, decoration: const InputDecoration(labelText: 'Document Type *')),
                TextField(controller: numberCtrl, decoration: const InputDecoration(labelText: 'Document Number')),
                TextField(
                  controller: expiryCtrl,
                  readOnly: true,
                  decoration: InputDecoration(
                    labelText: category == 'school' ? 'Expiry Date (YYYY-MM-DD) *' : 'Expiry Date (Optional)',
                    suffixIcon: const Icon(Icons.calendar_today_rounded),
                  ),
                  onTap: () async {
                    final picked = await showDatePicker(
                      context: ctx,
                      initialDate: DateTime.now().add(const Duration(days: 30)),
                      firstDate: DateTime(2020),
                      lastDate: DateTime(2040),
                    );
                    if (picked != null) {
                      expiryCtrl.text = picked.toIso8601String().slice(0, 10);
                    }
                  },
                ),
              ],
            ),
          ),
          actions: [
            TextButton(onPressed: () => Navigator.pop(ctx), child: const Text('Cancel')),
            ElevatedButton(
              onPressed: () async {
                if (titleCtrl.text.trim().isEmpty) return;
                if (category == 'school' && expiryCtrl.text.trim().isEmpty) return;
                try {
                  await widget.state.adminService.createDocument({
                    'category': category,
                    'branchId': widget.state.activeBranchId == 'all' ? '1' : widget.state.activeBranchId,
                    'ownerId': selectedOwnerId ?? '',
                    'docType': typeCtrl.text.trim(),
                    'title': titleCtrl.text.trim(),
                    'documentNumber': numberCtrl.text.trim(),
                    'issueDate': DateTime.now().toIso8601String().slice(0, 10),
                    'expiryDate': expiryCtrl.text.trim(),
                  });
                  if (ctx.mounted) Navigator.pop(ctx);
                  await _load();
                } catch (e) {
                  if (ctx.mounted) {
                    ScaffoldMessenger.of(ctx).showSnackBar(SnackBar(content: Text('Failed: $e')));
                  }
                }
              },
              child: const Text('Save'),
            ),
          ],
        ),
      ),
    );
  }

  Future<void> _showRenewDialog(Map<String, dynamic> doc) async {
    final expiryCtrl = TextEditingController();
    final notesCtrl = TextEditingController(text: 'Renewed');
    await showDialog<void>(
      context: context,
      builder: (ctx) => AlertDialog(
        title: Text('Renew School Document', style: GoogleFonts.inter(fontWeight: FontWeight.w800, fontSize: 16.sp)),
        content: Column(
          mainAxisSize: MainAxisSize.min,
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Text('${doc['title']} (Prev expiry: ${doc['expiryDate']})', style: GoogleFonts.inter(fontSize: 12.sp)),
            SizedBox(height: 10.h),
            TextField(
              controller: expiryCtrl,
              readOnly: true,
              decoration: const InputDecoration(
                labelText: 'New Expiry Date (YYYY-MM-DD) *',
                suffixIcon: Icon(Icons.calendar_today_rounded),
              ),
              onTap: () async {
                final picked = await showDatePicker(
                  context: ctx,
                  initialDate: DateTime.now().add(const Duration(days: 365)),
                  firstDate: DateTime.now(),
                  lastDate: DateTime(2045),
                );
                if (picked != null) {
                  expiryCtrl.text = picked.toIso8601String().slice(0, 10);
                }
              },
            ),
            TextField(controller: notesCtrl, decoration: const InputDecoration(labelText: 'Renewal Notes')),
          ],
        ),
        actions: [
          TextButton(onPressed: () => Navigator.pop(ctx), child: const Text('Cancel')),
          ElevatedButton(
            onPressed: () async {
              if (expiryCtrl.text.trim().isEmpty) return;
              try {
                await widget.state.adminService.renewDocument(doc['id'].toString(), {
                  'issueDate': DateTime.now().toIso8601String().slice(0, 10),
                  'expiryDate': expiryCtrl.text.trim(),
                  'notes': notesCtrl.text.trim(),
                });
                if (ctx.mounted) Navigator.pop(ctx);
                await _load();
                if (mounted) {
                  ScaffoldMessenger.of(context).showSnackBar(
                    const SnackBar(content: Text('School document renewed cleanly.')),
                  );
                }
              } catch (e) {
                if (ctx.mounted) {
                  ScaffoldMessenger.of(ctx).showSnackBar(SnackBar(content: Text('Renew failed: $e')));
                }
              }
            },
            child: const Text('Confirm Renewal'),
          ),
        ],
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    if (widget.state.currentRole != UserRole.admin) {
      return Scaffold(
        appBar: AppBar(title: const Text('Document Management')),
        body: Center(
          child: Text(
            'Only Admin and Branch Admin can access Document Management.',
            style: GoogleFonts.inter(fontSize: 14.sp, fontWeight: FontWeight.w700, color: const Color(0xFFB91C1C)),
          ),
        ),
      );
    }

    final expiredCount = (_summary['expiredSchoolDocuments'] as num?)?.toInt() ?? 0;
    final categoryKey = _activeTab == 0
        ? 'school'
        : _activeTab == 1
            ? 'student'
            : 'employee';
    final docs = _documents.where((d) => (d['category'] ?? '') == categoryKey).toList();

    return Scaffold(
      backgroundColor: const Color(0xFFF1F5F9),
      appBar: AppBar(
        backgroundColor: const Color(0xFF0F3A78),
        foregroundColor: Colors.white,
        title: Text('Document Management', style: GoogleFonts.inter(fontWeight: FontWeight.w800, fontSize: 17.sp)),
        actions: [
          IconButton(icon: const Icon(Icons.notifications_active_rounded), tooltip: 'Check Expiry Reminders', onPressed: _checkReminders),
          IconButton(icon: const Icon(Icons.add_circle_outline_rounded), tooltip: 'Upload Document', onPressed: _showAddDialog),
        ],
      ),
      body: Column(
        children: [
          if (expiredCount > 0)
            Container(
              width: double.infinity,
              color: const Color(0xFFFEE2E2),
              padding: EdgeInsets.symmetric(horizontal: 14.w, vertical: 10.h),
              child: Text(
                '$expiredCount expired school document(s) must be renewed immediately.',
                style: GoogleFonts.inter(fontSize: 12.sp, fontWeight: FontWeight.w800, color: const Color(0xFF991B1B)),
              ),
            ),
          Container(
            color: Colors.white,
            padding: EdgeInsets.symmetric(horizontal: 12.w, vertical: 8.h),
            child: SingleChildScrollView(
              scrollDirection: Axis.horizontal,
              child: Row(
                children: [
                  for (final entry in const [
                    [0, 'School Docs'],
                    [1, 'Student Docs'],
                    [2, 'Employee Docs'],
                    [3, 'Reminders'],
                  ])
                    Padding(
                      padding: EdgeInsets.only(right: 8.w),
                      child: ChoiceChip(
                        label: Text(entry[1] as String, style: GoogleFonts.inter(fontSize: 11.5.sp, fontWeight: FontWeight.w700)),
                        selected: _activeTab == entry[0],
                        onSelected: (_) => setState(() => _activeTab = entry[0] as int),
                      ),
                    ),
                ],
              ),
            ),
          ),
          Expanded(
            child: _loading
                ? const Center(child: CircularProgressIndicator())
                : _error != null
                    ? Center(child: Text(_error!, style: const TextStyle(color: Colors.red)))
                    : RefreshIndicator(
                        onRefresh: _load,
                        child: _activeTab == 3
                            ? ListView.builder(
                                padding: EdgeInsets.all(14.w),
                                itemCount: _reminders.length,
                                itemBuilder: (_, i) {
                                  final r = _reminders[i];
                                  return Card(
                                    margin: EdgeInsets.only(bottom: 10.h),
                                    child: ListTile(
                                      title: Text((r['title'] ?? '').toString(), style: GoogleFonts.inter(fontWeight: FontWeight.w700, fontSize: 13.sp)),
                                      subtitle: Text('${r['message'] ?? ''}\nExpiry: ${r['expiryDate'] ?? '-'} • By ${r['sentBy'] ?? 'System'}', style: GoogleFonts.inter(fontSize: 11.sp)),
                                      trailing: Chip(label: Text((r['milestone'] ?? '').toString().toUpperCase())),
                                    ),
                                  );
                                },
                              )
                            : docs.isEmpty
                                ? ListView(children: [SizedBox(height: 120.h), Center(child: Text('No documents yet.', style: GoogleFonts.inter(color: Colors.grey)))])
                                : ListView.builder(
                                    padding: EdgeInsets.all(14.w),
                                    itemCount: docs.length,
                                    itemBuilder: (_, i) {
                                      final d = docs[i];
                                      final expiryStatus = (d['expiryStatus'] ?? 'Active').toString();
                                      final isExpired = expiryStatus == 'Expired';
                                      return Card(
                                        margin: EdgeInsets.only(bottom: 10.h),
                                        shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(14.r)),
                                        child: Padding(
                                          padding: EdgeInsets.all(12.w),
                                          child: Column(
                                            crossAxisAlignment: CrossAxisAlignment.start,
                                            children: [
                                              Row(
                                                children: [
                                                  Expanded(
                                                    child: Text((d['title'] ?? '').toString(), style: GoogleFonts.inter(fontSize: 14.sp, fontWeight: FontWeight.w800)),
                                                  ),
                                                  Container(
                                                    padding: EdgeInsets.symmetric(horizontal: 8.w, vertical: 3.h),
                                                    decoration: BoxDecoration(
                                                      color: isExpired ? const Color(0xFFFEE2E2) : const Color(0xFFE0F2FE),
                                                      borderRadius: BorderRadius.circular(8.r),
                                                    ),
                                                    child: Text(
                                                      isExpired ? 'Expired — Renew' : expiryStatus,
                                                      style: GoogleFonts.inter(fontSize: 10.sp, fontWeight: FontWeight.w800, color: isExpired ? const Color(0xFF991B1B) : const Color(0xFF0369A1)),
                                                    ),
                                                  ),
                                                ],
                                              ),
                                              SizedBox(height: 4.h),
                                              Text(
                                                '${d['docType'] ?? ''} ${(d['ownerName'] ?? '').toString().isNotEmpty && _activeTab != 0 ? '• ${d['ownerName']}' : ''}',
                                                style: GoogleFonts.inter(fontSize: 11.5.sp, color: const Color(0xFF475569)),
                                              ),
                                              if ((d['expiryDate'] ?? '').toString().isNotEmpty)
                                                Text('Expiry: ${d['expiryDate']}', style: GoogleFonts.inter(fontSize: 11.sp, fontWeight: FontWeight.w600)),
                                              if (_activeTab == 0) ...[
                                                SizedBox(height: 8.h),
                                                Row(
                                                  children: [
                                                    ElevatedButton.icon(
                                                      onPressed: () => _showRenewDialog(d),
                                                      icon: const Icon(Icons.refresh_rounded, size: 16),
                                                      label: const Text('Renew'),
                                                      style: ElevatedButton.styleFrom(
                                                        backgroundColor: isExpired ? const Color(0xFFB91C1C) : const Color(0xFF15803D),
                                                        foregroundColor: Colors.white,
                                                      ),
                                                    ),
                                                    SizedBox(width: 8.w),
                                                    OutlinedButton.icon(
                                                      onPressed: () async {
                                                        final messenger = ScaffoldMessenger.of(context);
                                                        await widget.state.adminService.sendDocumentReminder(d['id'].toString());
                                                        await _load();
                                                        if (mounted) {
                                                          messenger.showSnackBar(const SnackBar(content: Text('Renewal reminder sent.')));
                                                        }
                                                      },
                                                      icon: const Icon(Icons.notifications_none_rounded, size: 16),
                                                      label: const Text('Remind'),
                                                    ),
                                                  ],
                                                ),
                                              ],
                                            ],
                                          ),
                                        ),
                                      );
                                    },
                                  ),
                      ),
          ),
        ],
      ),
    );
  }
}

extension _StrSlice on String {
  String slice(int start, int end) => length >= end ? substring(start, end) : this;
}
