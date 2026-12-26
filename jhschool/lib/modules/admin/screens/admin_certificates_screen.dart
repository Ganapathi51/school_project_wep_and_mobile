import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:flutter_screenutil/flutter_screenutil.dart';
import 'package:google_fonts/google_fonts.dart';
import 'package:jhschool/state/app_state.dart';
import 'package:jhschool/widgets/qr_barcode_widgets.dart';

class AdminCertificatesScreen extends StatefulWidget {
  final AppState state;

  const AdminCertificatesScreen({super.key, required this.state});

  @override
  State<AdminCertificatesScreen> createState() => _AdminCertificatesScreenState();
}

class _AdminCertificatesScreenState extends State<AdminCertificatesScreen> {
  int _activeTab = 0; // 0: Templates, 1: Issue, 2: Issued History
  bool _loading = true;
  String? _error;

  List<Map<String, dynamic>> _templates = [];
  List<Map<String, dynamic>> _issued = [];
  List<Map<String, dynamic>> _students = [];
  List<Map<String, dynamic>> _employees = [];
  List<String> _certificateTypes = const [
    'Bonafide Certificate',
    'Transfer Certificate (TC)',
    'Character & Conduct Certificate',
    'Merit / Achievement Certificate',
    'Experience Certificate',
    'Custom Certificate',
  ];

  String? _selectedIssueTemplateId;
  final Set<String> _selectedHolderIds = <String>{};
  final TextEditingController _remarksCtrl = TextEditingController(
    text: 'Good & Exemplary Conduct',
  );
  bool _issuing = false;

  @override
  void initState() {
    super.initState();
    _loadData();
  }

  @override
  void dispose() {
    _remarksCtrl.dispose();
    super.dispose();
  }

  Future<void> _loadData() async {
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
      final boot = await widget.state.adminService.fetchCertificateBootstrap(
        branchId: branch,
      );
      if (!mounted) return;
      final tpls = ((boot['templates'] as List?) ?? const [])
          .whereType<Map<String, dynamic>>()
          .toList();
      final types = ((boot['certificateTypes'] as List?) ?? const [])
          .map((e) => e.toString())
          .where((e) => e.isNotEmpty)
          .toList();
      setState(() {
        _templates = tpls;
        _issued = ((boot['issuedCertificates'] as List?) ?? const [])
            .whereType<Map<String, dynamic>>()
            .toList();
        _students = ((boot['students'] as List?) ?? const [])
            .whereType<Map<String, dynamic>>()
            .toList();
        _employees = ((boot['employees'] as List?) ?? const [])
            .whereType<Map<String, dynamic>>()
            .toList();
        if (types.isNotEmpty) _certificateTypes = types;
        _selectedIssueTemplateId ??=
            tpls.isNotEmpty ? tpls.first['id']?.toString() : null;
        _loading = false;
      });
    } catch (e) {
      if (!mounted) return;
      setState(() {
        _error = e.toString().replaceFirst(RegExp(r'^ApiException\(\d+\):\s*'), '');
        _loading = false;
      });
    }
  }

  Color _parseHex(String? hex, Color fallback) {
    final s = (hex ?? '').trim().replaceAll('#', '');
    if (s.length == 6) {
      final v = int.tryParse('FF$s', radix: 16);
      if (v != null) return Color(v);
    }
    return fallback;
  }

  String _interpolate(String text, Map<String, dynamic> holder) {
    final values = {
      'name': holder['name'] ?? 'Student Name',
      'admissionNo': holder['admissionNo'] ?? holder['employeeId'] ?? 'JH-2026-001',
      'class': holder['className'] ?? holder['role'] ?? 'Standard III',
      'section': holder['section'] ?? holder['department'] ?? 'A',
      'parentName': holder['parentName'] ?? 'Parent / Guardian',
      'dob': holder['dob'] ?? '2017-05-14',
      'academicYear': holder['academicYear'] ?? '2026-2027',
      'branchName': widget.state.selectedInstitution.name,
      'date': DateTime.now().toIso8601String().substring(0, 10),
      'certificateNo': holder['certificateNo'] ?? 'JH-CERT-1001',
      'remarks': _remarksCtrl.text.trim().isEmpty ? 'Good Conduct' : _remarksCtrl.text.trim(),
    };
    return text.replaceAllMapped(RegExp(r'\{\{\s*([a-zA-Z0-9_]+)\s*\}\}'), (m) {
      final k = m.group(1) ?? '';
      final val = values[k]?.toString() ?? '';
      return val.isNotEmpty ? val : '—';
    });
  }

  void _showPreviewDialog(Map<String, dynamic> tpl, {Map<String, dynamic>? issuedCert}) {
    final primary = _parseHex(tpl['primaryColor']?.toString(), const Color(0xFF0F3A78));
    final accent = _parseHex(tpl['accentColor']?.toString(), const Color(0xFFB45309));
    final bodyText = issuedCert?['renderedBody']?.toString() ??
        _interpolate(tpl['bodyTemplate']?.toString() ?? '', issuedCert ?? const {});
    final certNo = (issuedCert?['certificateNo'] ?? 'JH-CERT-1001').toString();

    showDialog<void>(
      context: context,
      builder: (ctx) => Dialog(
        insetPadding: EdgeInsets.all(14.w),
        shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(18.r)),
        child: Container(
          padding: EdgeInsets.all(16.w),
          decoration: BoxDecoration(
            color: Colors.white,
            borderRadius: BorderRadius.circular(18.r),
            border: Border.all(color: accent, width: 3),
          ),
          child: SingleChildScrollView(
            child: Column(
              mainAxisSize: MainAxisSize.min,
              children: [
                Row(
                  mainAxisAlignment: MainAxisAlignment.spaceBetween,
                  children: [
                    Text(
                      'No: $certNo',
                      style: GoogleFonts.robotoMono(fontSize: 10.sp, color: const Color(0xFF64748B)),
                    ),
                    Text(
                      (issuedCert?['issueDate'] ?? DateTime.now().toIso8601String().substring(0, 10)).toString(),
                      style: GoogleFonts.robotoMono(fontSize: 10.sp, color: const Color(0xFF64748B)),
                    ),
                  ],
                ),
                SizedBox(height: 10.h),
                CircleAvatar(
                  radius: 22.r,
                  backgroundColor: primary.withValues(alpha: 0.12),
                  child: Icon(Icons.workspace_premium_rounded, color: primary, size: 24.sp),
                ),
                SizedBox(height: 6.h),
                Text(
                  (tpl['headerTitle'] ?? 'JH SCHOOL').toString(),
                  style: GoogleFonts.inter(
                    fontSize: 16.sp,
                    fontWeight: FontWeight.w900,
                    color: primary,
                  ),
                ),
                SizedBox(height: 6.h),
                Container(
                  padding: EdgeInsets.symmetric(horizontal: 12.w, vertical: 4.h),
                  decoration: BoxDecoration(
                    color: accent,
                    borderRadius: BorderRadius.circular(999),
                  ),
                  child: Text(
                    (tpl['certificateHeading'] ?? tpl['certificateType'] ?? 'CERTIFICATE').toString(),
                    style: GoogleFonts.inter(
                      fontSize: 11.sp,
                      fontWeight: FontWeight.w800,
                      color: Colors.white,
                    ),
                  ),
                ),
                SizedBox(height: 14.h),
                Text(
                  bodyText,
                  textAlign: TextAlign.center,
                  style: GoogleFonts.inter(
                    fontSize: 12.sp,
                    height: 1.55,
                    color: const Color(0xFF1E293B),
                  ),
                ),
                SizedBox(height: 14.h),
                Row(
                  mainAxisAlignment: MainAxisAlignment.spaceBetween,
                  crossAxisAlignment: CrossAxisAlignment.end,
                  children: [
                    Column(
                      children: [
                        Container(width: 72.w, height: 1, color: const Color(0xFF94A3B8)),
                        SizedBox(height: 4.h),
                        Text(
                          (tpl['leftSignLabel'] ?? 'Class Teacher').toString(),
                          style: GoogleFonts.inter(fontSize: 9.5.sp, fontWeight: FontWeight.w700),
                        ),
                      ],
                    ),
                    if (tpl['showQrVerification'] != false)
                      SchoolQrPassWidget(
                        code: 'CERT:$certNo',
                        size: 46,
                        showCodeLabel: false,
                      ),
                    Column(
                      children: [
                        Container(width: 72.w, height: 1, color: const Color(0xFF94A3B8)),
                        SizedBox(height: 4.h),
                        Text(
                          (tpl['rightSignLabel'] ?? 'Principal').toString(),
                          style: GoogleFonts.inter(fontSize: 9.5.sp, fontWeight: FontWeight.w700),
                        ),
                      ],
                    ),
                  ],
                ),
                SizedBox(height: 12.h),
                TextButton(
                  onPressed: () => Navigator.of(ctx).pop(),
                  child: const Text('Close Preview'),
                ),
              ],
            ),
          ),
        ),
      ),
    );
  }

  Future<void> _openTemplateFormDialog({Map<String, dynamic>? editing}) async {
    final nameCtrl = TextEditingController(text: (editing?['name'] ?? '').toString());
    final headingCtrl = TextEditingController(
      text: (editing?['certificateHeading'] ?? 'BONAFIDE CERTIFICATE').toString(),
    );
    final bodyCtrl = TextEditingController(
      text: (editing?['bodyTemplate'] ??
              'This is to certify that {{name}}, Ward of {{parentName}}, bearing Admission No. {{admissionNo}}, is a bonafide student in {{class}} ({{section}}) for academic year {{academicYear}} at {{branchName}}.')
          .toString(),
    );
    String certType = (editing?['certificateType'] ?? _certificateTypes.first).toString();
    String applicableUser = (editing?['applicableUser'] ?? 'Student').toString();
    String orientation = (editing?['orientation'] ?? 'Portrait').toString();
    bool showQr = editing?['showQrVerification'] != false;
    bool showSeal = editing?['showSchoolSeal'] != false;

    await showDialog<void>(
      context: context,
      builder: (ctx) => StatefulBuilder(
        builder: (ctx, setDlg) => AlertDialog(
          title: Text(
            editing == null ? 'New Certificate Template' : 'Edit Certificate Template',
            style: GoogleFonts.inter(fontWeight: FontWeight.w800, fontSize: 15.5.sp),
          ),
          content: SingleChildScrollView(
            child: Column(
              mainAxisSize: MainAxisSize.min,
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                TextField(
                  controller: nameCtrl,
                  decoration: const InputDecoration(labelText: 'Template Name *'),
                ),
                SizedBox(height: 8.h),
                DropdownButtonFormField<String>(
                  initialValue: _certificateTypes.contains(certType) ? certType : _certificateTypes.first,
                  isExpanded: true,
                  decoration: const InputDecoration(labelText: 'Certificate Type'),
                  items: _certificateTypes
                      .map((t) => DropdownMenuItem(value: t, child: Text(t, overflow: TextOverflow.ellipsis)))
                      .toList(),
                  onChanged: (v) {
                    if (v == null) return;
                    setDlg(() {
                      certType = v;
                      if (editing == null) headingCtrl.text = v.toUpperCase();
                    });
                  },
                ),
                SizedBox(height: 8.h),
                Row(
                  children: [
                    Expanded(
                      child: DropdownButtonFormField<String>(
                        initialValue: applicableUser,
                        isExpanded: true,
                        decoration: const InputDecoration(labelText: 'Recipient'),
                        items: const [
                          DropdownMenuItem(value: 'Student', child: Text('Student')),
                          DropdownMenuItem(value: 'Employee', child: Text('Employee')),
                        ],
                        onChanged: (v) => setDlg(() => applicableUser = v ?? 'Student'),
                      ),
                    ),
                    SizedBox(width: 8.w),
                    Expanded(
                      child: DropdownButtonFormField<String>(
                        initialValue: orientation,
                        isExpanded: true,
                        decoration: const InputDecoration(labelText: 'Layout'),
                        items: const [
                          DropdownMenuItem(value: 'Portrait', child: Text('A4 Portrait')),
                          DropdownMenuItem(value: 'Landscape', child: Text('A4 Landscape')),
                        ],
                        onChanged: (v) => setDlg(() => orientation = v ?? 'Portrait'),
                      ),
                    ),
                  ],
                ),
                SizedBox(height: 8.h),
                TextField(
                  controller: headingCtrl,
                  decoration: const InputDecoration(labelText: 'Certificate Heading'),
                ),
                SizedBox(height: 8.h),
                Wrap(
                  spacing: 4,
                  runSpacing: 4,
                  children: ['{{name}}', '{{admissionNo}}', '{{class}}', '{{parentName}}', '{{date}}']
                      .map((tok) => ActionChip(
                            label: Text(tok, style: const TextStyle(fontSize: 10)),
                            onPressed: () {
                              bodyCtrl.text = '${bodyCtrl.text} $tok';
                            },
                          ))
                      .toList(),
                ),
                TextField(
                  controller: bodyCtrl,
                  maxLines: 4,
                  decoration: const InputDecoration(labelText: 'Body Content *'),
                ),
                SwitchListTile(
                  contentPadding: EdgeInsets.zero,
                  title: const Text('Include QR Verification', style: TextStyle(fontSize: 12)),
                  value: showQr,
                  onChanged: (v) => setDlg(() => showQr = v),
                ),
                SwitchListTile(
                  contentPadding: EdgeInsets.zero,
                  title: const Text('Show School Seal', style: TextStyle(fontSize: 12)),
                  value: showSeal,
                  onChanged: (v) => setDlg(() => showSeal = v),
                ),
              ],
            ),
          ),
          actions: [
            TextButton(onPressed: () => Navigator.of(ctx).pop(), child: const Text('Cancel')),
            ElevatedButton(
              onPressed: () async {
                final cleanName = nameCtrl.text.trim();
                final cleanBody = bodyCtrl.text.trim();
                if (cleanName.isEmpty || cleanBody.isEmpty) return;
                final payload = {
                  'name': cleanName,
                  'certificateType': certType,
                  'applicableUser': applicableUser,
                  'branchId': widget.state.isSuperAdmin ? '1' : widget.state.activeBranchId,
                  'orientation': orientation,
                  'headerTitle': widget.state.selectedInstitution.name,
                  'certificateHeading': headingCtrl.text.trim(),
                  'bodyTemplate': cleanBody,
                  'showQrVerification': showQr,
                  'showSchoolSeal': showSeal,
                  'showBorder': true,
                };
                try {
                  if (editing == null) {
                    await widget.state.adminService.createCertificateTemplate(payload);
                  } else {
                    await widget.state.adminService.updateCertificateTemplate(
                      editing['id'].toString(),
                      payload,
                    );
                  }
                  if (ctx.mounted) Navigator.of(ctx).pop();
                  await _loadData();
                } catch (e) {
                  if (mounted) {
                    ScaffoldMessenger.of(context).showSnackBar(
                      SnackBar(content: Text('Save failed: $e')),
                    );
                  }
                }
              },
              child: Text(editing == null ? 'Create' : 'Update'),
            ),
          ],
        ),
      ),
    );
  }

  Future<void> _issueSelectedCertificates() async {
    final tpl = _templates.cast<Map<String, dynamic>?>().firstWhere(
          (t) => t?['id']?.toString() == _selectedIssueTemplateId,
          orElse: () => null,
        );
    if (tpl == null || _selectedHolderIds.isEmpty) {
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(content: Text('Select a template and at least one recipient.')),
      );
      return;
    }
    setState(() => _issuing = true);
    try {
      final pool = tpl['applicableUser'] == 'Employee' ? _employees : _students;
      final holders = pool
          .where((p) => _selectedHolderIds.contains(p['id']?.toString()))
          .map((p) => {
                'holderId': p['id'],
                'holderName': p['name'],
                'admissionNo': p['admissionNo'] ?? p['employeeId'] ?? p['id'],
                'className': p['className'] ?? p['role'] ?? '',
                'section': p['section'] ?? p['department'] ?? '',
                'parentName': p['parentName'] ?? '',
                'dob': p['dob'] ?? '',
                'academicYear': p['academicYear'] ?? '2026-2027',
                'branchId': p['branchId'] ?? '1',
                'remarks': _remarksCtrl.text.trim(),
              })
          .toList();

      await widget.state.adminService.issueCertificates({
        'templateId': tpl['id'],
        'branchId': widget.state.isSuperAdmin ? (tpl['branchId'] ?? '1') : widget.state.activeBranchId,
        'remarks': _remarksCtrl.text.trim(),
        'holders': holders,
      });
      _selectedHolderIds.clear();
      await _loadData();
      if (!mounted) return;
      setState(() {
        _issuing = false;
        _activeTab = 2;
      });
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(content: Text('Issued ${holders.length} certificate(s)!')),
      );
    } catch (e) {
      if (!mounted) return;
      setState(() => _issuing = false);
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(content: Text('Issue failed: $e')),
      );
    }
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      backgroundColor: const Color(0xFFF8FAFC),
      floatingActionButton: FloatingActionButton.extended(
        onPressed: () => _openTemplateFormDialog(),
        backgroundColor: const Color(0xFF0F3A78),
        foregroundColor: Colors.white,
        icon: const Icon(Icons.add_rounded),
        label: const Text('New Template'),
      ),
      body: SafeArea(
        top: false,
        child: Column(
          children: [
            _buildHeader(context),
            _buildTabs(),
            Expanded(
              child: _loading
                  ? const Center(child: CircularProgressIndicator())
                  : _error != null
                      ? Center(child: Text(_error!, style: const TextStyle(color: Colors.red)))
                      : _activeTab == 0
                          ? _buildTemplatesTab()
                          : _activeTab == 1
                              ? _buildIssueTab()
                              : _buildIssuedTab(),
            ),
          ],
        ),
      ),
    );
  }

  Widget _buildHeader(BuildContext context) {
    return Container(
      width: double.infinity,
      padding: EdgeInsets.fromLTRB(16.w, 42.h, 16.w, 16.h),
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
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(
                  'Certificate Templates',
                  style: GoogleFonts.inter(fontSize: 18.sp, fontWeight: FontWeight.w800, color: Colors.white),
                ),
                Text(
                  'Bonafide, TC, Character, Merit & Experience Templates',
                  maxLines: 1,
                  overflow: TextOverflow.ellipsis,
                  style: GoogleFonts.inter(fontSize: 11.sp, color: Colors.white.withValues(alpha: 0.85)),
                ),
              ],
            ),
          ),
        ],
      ),
    );
  }

  Widget _buildTabs() {
    final labels = ['Templates (${_templates.length})', 'Issue', 'Issued (${_issued.length})'];
    return Container(
      margin: EdgeInsets.symmetric(horizontal: 16.w, vertical: 10.h),
      padding: EdgeInsets.all(4.w),
      decoration: BoxDecoration(
        color: Colors.white,
        borderRadius: BorderRadius.circular(14.r),
        border: Border.all(color: const Color(0xFFE2E8F0)),
      ),
      child: Row(
        children: List.generate(labels.length, (idx) {
          final sel = _activeTab == idx;
          return Expanded(
            child: GestureDetector(
              onTap: () => setState(() => _activeTab = idx),
              child: Container(
                padding: EdgeInsets.symmetric(vertical: 8.h),
                decoration: BoxDecoration(
                  color: sel ? const Color(0xFF0F3A78) : Colors.transparent,
                  borderRadius: BorderRadius.circular(10.r),
                ),
                child: Center(
                  child: Text(
                    labels[idx],
                    style: GoogleFonts.inter(
                      fontSize: 11.5.sp,
                      fontWeight: sel ? FontWeight.w800 : FontWeight.w600,
                      color: sel ? Colors.white : const Color(0xFF475569),
                    ),
                  ),
                ),
              ),
            ),
          );
        }),
      ),
    );
  }

  Widget _buildTemplatesTab() {
    if (_templates.isEmpty) {
      return const Center(child: Text('No certificate templates yet. Tap + New Template.'));
    }
    return ListView.separated(
      padding: EdgeInsets.fromLTRB(16.w, 6.h, 16.w, 84.h),
      itemCount: _templates.length,
      separatorBuilder: (_, _) => SizedBox(height: 10.h),
      itemBuilder: (_, idx) {
        final tpl = _templates[idx];
        final accent = _parseHex(tpl['accentColor']?.toString(), const Color(0xFFB45309));
        return Container(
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
                      (tpl['name'] ?? 'Template').toString(),
                      style: GoogleFonts.inter(fontSize: 14.sp, fontWeight: FontWeight.w800),
                    ),
                  ),
                  Container(
                    padding: EdgeInsets.symmetric(horizontal: 8.w, vertical: 3.h),
                    decoration: BoxDecoration(
                      color: accent.withValues(alpha: 0.12),
                      borderRadius: BorderRadius.circular(8.r),
                    ),
                    child: Text(
                      (tpl['applicableUser'] ?? 'Student').toString(),
                      style: GoogleFonts.inter(fontSize: 10.sp, fontWeight: FontWeight.w700, color: accent),
                    ),
                  ),
                ],
              ),
              SizedBox(height: 4.h),
              Text(
                '${tpl['certificateType']} • ${tpl['orientation'] ?? 'Portrait'} A4',
                style: GoogleFonts.inter(fontSize: 11.5.sp, color: const Color(0xFF64748B)),
              ),
              SizedBox(height: 8.h),
              Text(
                (tpl['bodyTemplate'] ?? '').toString(),
                maxLines: 2,
                overflow: TextOverflow.ellipsis,
                style: GoogleFonts.inter(fontSize: 11.sp, color: const Color(0xFF475569)),
              ),
              SizedBox(height: 10.h),
              Row(
                mainAxisAlignment: MainAxisAlignment.end,
                children: [
                  TextButton.icon(
                    onPressed: () => _showPreviewDialog(tpl),
                    icon: const Icon(Icons.visibility_rounded, size: 16),
                    label: const Text('Preview'),
                  ),
                  TextButton.icon(
                    onPressed: () => _openTemplateFormDialog(editing: tpl),
                    icon: const Icon(Icons.edit_rounded, size: 16),
                    label: const Text('Edit'),
                  ),
                  ElevatedButton(
                    onPressed: () {
                      setState(() {
                        _selectedIssueTemplateId = tpl['id']?.toString();
                        _selectedHolderIds.clear();
                        _activeTab = 1;
                      });
                    },
                    style: ElevatedButton.styleFrom(
                      backgroundColor: const Color(0xFF0F3A78),
                      foregroundColor: Colors.white,
                      padding: EdgeInsets.symmetric(horizontal: 12.w, vertical: 6.h),
                    ),
                    child: const Text('Issue'),
                  ),
                ],
              ),
            ],
          ),
        );
      },
    );
  }

  Widget _buildIssueTab() {
    final tpl = _templates.cast<Map<String, dynamic>?>().firstWhere(
          (t) => t?['id']?.toString() == _selectedIssueTemplateId,
          orElse: () => null,
        );
    final pool = tpl?['applicableUser'] == 'Employee' ? _employees : _students;
    return ListView(
      padding: EdgeInsets.fromLTRB(16.w, 6.h, 16.w, 84.h),
      children: [
        if (_templates.isNotEmpty)
          DropdownButtonFormField<String>(
            initialValue: _selectedIssueTemplateId,
            isExpanded: true,
            decoration: const InputDecoration(labelText: 'Certificate Template', filled: true, fillColor: Colors.white),
            items: _templates
                .map((t) => DropdownMenuItem(
                      value: t['id']?.toString(),
                      child: Text('${t['name']} (${t['applicableUser']})', overflow: TextOverflow.ellipsis),
                    ))
                .toList(),
            onChanged: (v) {
              setState(() {
                _selectedIssueTemplateId = v;
                _selectedHolderIds.clear();
              });
            },
          ),
        SizedBox(height: 10.h),
        TextField(
          controller: _remarksCtrl,
          decoration: const InputDecoration(labelText: 'Conduct / Remarks', filled: true, fillColor: Colors.white),
        ),
        SizedBox(height: 12.h),
        Text(
          'Select Recipients (${_selectedHolderIds.length} selected)',
          style: GoogleFonts.inter(fontSize: 13.sp, fontWeight: FontWeight.w800),
        ),
        SizedBox(height: 8.h),
        ...pool.map((p) {
          final id = (p['id'] ?? '').toString();
          final checked = _selectedHolderIds.contains(id);
          return CheckboxListTile(
            value: checked,
            title: Text((p['name'] ?? 'Recipient').toString(), style: const TextStyle(fontWeight: FontWeight.w700)),
            subtitle: Text('${p['admissionNo'] ?? p['employeeId'] ?? id} • ${p['className'] ?? p['role'] ?? ''}'),
            onChanged: (v) {
              setState(() {
                if (v == true) {
                  _selectedHolderIds.add(id);
                } else {
                  _selectedHolderIds.remove(id);
                }
              });
            },
          );
        }),
        SizedBox(height: 12.h),
        ElevatedButton.icon(
          onPressed: _issuing ? null : _issueSelectedCertificates,
          style: ElevatedButton.styleFrom(
            backgroundColor: const Color(0xFF15803D),
            foregroundColor: Colors.white,
            padding: EdgeInsets.symmetric(vertical: 12.h),
          ),
          icon: const Icon(Icons.verified_rounded),
          label: Text(_issuing ? 'Issuing...' : 'Issue Selected Certificates (${_selectedHolderIds.length})'),
        ),
      ],
    );
  }

  Widget _buildIssuedTab() {
    if (_issued.isEmpty) {
      return const Center(child: Text('No certificates issued yet.'));
    }
    return ListView.separated(
      padding: EdgeInsets.fromLTRB(16.w, 6.h, 16.w, 84.h),
      itemCount: _issued.length,
      separatorBuilder: (_, _) => SizedBox(height: 10.h),
      itemBuilder: (_, idx) {
        final cert = _issued[idx];
        final isRevoked = cert['status'] == 'Revoked';
        final tpl = _templates.cast<Map<String, dynamic>?>().firstWhere(
              (t) => t?['id']?.toString() == cert['templateId']?.toString(),
              orElse: () => cert,
            );
        return Container(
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
                    Text(
                      '${cert['certificateNo']} • ${cert['certificateType']}',
                      style: GoogleFonts.inter(fontSize: 12.5.sp, fontWeight: FontWeight.w800, color: const Color(0xFF0F3A78)),
                    ),
                    SizedBox(height: 2.h),
                    Text(
                      '${cert['holderName']} (${cert['admissionNo']})',
                      style: GoogleFonts.inter(fontSize: 12.sp, fontWeight: FontWeight.w700),
                    ),
                    Text(
                      'Issued ${cert['issueDate']} • ${cert['status']}',
                      style: GoogleFonts.inter(
                        fontSize: 11.sp,
                        color: isRevoked ? const Color(0xFFB91C1C) : const Color(0xFF15803D),
                        fontWeight: FontWeight.w600,
                      ),
                    ),
                  ],
                ),
              ),
              IconButton(
                onPressed: () => _showPreviewDialog(tpl ?? cert, issuedCert: cert),
                icon: const Icon(Icons.visibility_rounded, color: Color(0xFF1D4ED8)),
              ),
            ],
          ),
        );
      },
    );
  }
}
