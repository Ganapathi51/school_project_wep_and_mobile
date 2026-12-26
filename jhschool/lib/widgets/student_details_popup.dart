import 'dart:convert';
import 'dart:typed_data';
import 'package:flutter/material.dart';
import 'package:flutter_screenutil/flutter_screenutil.dart';
import 'package:google_fonts/google_fonts.dart';

Future<void> showStudentDetailsPopup(
  BuildContext context, {
  required Future<Map<String, dynamic>> Function() loadDetails,
  String? initialName,
  String? initialSubtitle,
  Map<String, dynamic>? initialData,
}) {
  return showModalBottomSheet<void>(
    context: context,
    isScrollControlled: true,
    backgroundColor: Colors.transparent,
    builder: (ctx) => FractionallySizedBox(
      heightFactor: 0.9,
      child: StudentDetailsPopupSheet(
        loadDetails: loadDetails,
        initialName: initialName,
        initialSubtitle: initialSubtitle,
        initialData: initialData,
      ),
    ),
  );
}

class StudentDetailsPopupSheet extends StatefulWidget {
  final Future<Map<String, dynamic>> Function() loadDetails;
  final String? initialName;
  final String? initialSubtitle;
  final Map<String, dynamic>? initialData;

  const StudentDetailsPopupSheet({
    super.key,
    required this.loadDetails,
    this.initialName,
    this.initialSubtitle,
    this.initialData,
  });

  @override
  State<StudentDetailsPopupSheet> createState() => _StudentDetailsPopupSheetState();
}

class _StudentDetailsPopupSheetState extends State<StudentDetailsPopupSheet> {
  bool _loading = true;
  String? _error;
  Map<String, dynamic>? _data;
  String _activeTab = 'overview';

  static const Map<String, String> _roleLabels = {
    'super_admin': 'School Owner (Super Admin)',
    'admin': 'Branch Admin',
    'teacher': 'Teacher',
    'arabic_staff': 'Arabic Staff',
    'student': 'Student',
  };

  @override
  void initState() {
    super.initState();
    if (widget.initialData != null) {
      _data = widget.initialData;
      _loading = false;
    } else {
      _fetch();
    }
  }

  Future<void> _fetch() async {
    setState(() {
      _loading = true;
      _error = null;
    });
    try {
      final result = await widget.loadDetails();
      if (!mounted) return;
      setState(() {
        _data = result;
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

  bool _isVisible(String key) {
    final vis = (_data?['visibility'] as Map<String, dynamic>?) ?? const {};
    return vis[key] == true;
  }

  Map<String, dynamic> get _student =>
      (_data?['student'] as Map<String, dynamic>?) ?? const {};

  Map<String, dynamic> get _sections =>
      (_data?['sections'] as Map<String, dynamic>?) ?? const {};

  List<({String id, String label, IconData icon})> _buildTabs() {
    final tabs = <({String id, String label, IconData icon})>[
      (id: 'overview', label: 'Overview', icon: Icons.person_outline_rounded),
    ];
    if (_isVisible('guardians') && _sections['guardians'] is Map) {
      tabs.add((id: 'guardians', label: 'Parents', icon: Icons.groups_outlined));
    }
    if ((_isVisible('academics') && _sections['academics'] is Map) ||
        (_isVisible('arabic') && _sections['arabic'] is Map)) {
      tabs.add((id: 'academics', label: 'Academics', icon: Icons.school_outlined));
    }
    if ((_isVisible('attendance') && _sections['attendance'] is Map) ||
        (_isVisible('dailyActivities') && _sections['dailyActivities'] is Map)) {
      tabs.add((id: 'attendance', label: 'Attendance', icon: Icons.event_available_outlined));
    }
    if ((_isVisible('homework') && _sections['homework'] is Map) ||
        (_isVisible('exams') && _sections['exams'] is Map)) {
      tabs.add((id: 'learning', label: 'Homework & Exams', icon: Icons.menu_book_outlined));
    }
    if (_isVisible('transport') && _sections['transport'] is Map) {
      tabs.add((id: 'transport', label: 'Transport', icon: Icons.directions_bus_outlined));
    }
    if (_isVisible('fees') && _sections['fees'] is Map) {
      tabs.add((id: 'fees', label: 'Fees', icon: Icons.account_balance_wallet_outlined));
    }
    if (_isVisible('documents') && _sections['documents'] is Map) {
      tabs.add((id: 'documents', label: 'Documents', icon: Icons.folder_copy_outlined));
    }
    if (_isVisible('idCard')) {
      tabs.add((id: 'idcard', label: 'ID Card', icon: Icons.badge_outlined));
    }
    return tabs;
  }

  Widget _buildAvatar(String name, String photo) {
    if (photo.startsWith('http://') || photo.startsWith('https://')) {
      return ClipRRect(
        borderRadius: BorderRadius.circular(14.r),
        child: Image.network(
          photo,
          width: 48.w,
          height: 48.w,
          fit: BoxFit.cover,
          errorBuilder: (context, error, stackTrace) => _initialAvatar(name),
        ),
      );
    }
    if (photo.startsWith('data:image/') && photo.contains(';base64,')) {
      try {
        final b64 = photo.split(';base64,').last;
        final Uint8List bytes = base64Decode(b64);
        return ClipRRect(
          borderRadius: BorderRadius.circular(14.r),
          child: Image.memory(
            bytes,
            width: 48.w,
            height: 48.w,
            fit: BoxFit.cover,
          ),
        );
      } catch (_) {}
    }
    return _initialAvatar(name);
  }

  Widget _initialAvatar(String name) {
    final initial = name.trim().isNotEmpty ? name.trim()[0].toUpperCase() : 'S';
    return Container(
      width: 48.w,
      height: 48.w,
      decoration: BoxDecoration(
        color: const Color(0xFF0F3A78),
        borderRadius: BorderRadius.circular(14.r),
      ),
      child: Center(
        child: Text(
          initial,
          style: GoogleFonts.inter(
            fontSize: 18.sp,
            fontWeight: FontWeight.w800,
            color: Colors.white,
          ),
        ),
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    final studentName = (_student['name'] ?? widget.initialName ?? 'Student Details').toString();
    final photo = (_student['studentPhoto'] ?? '').toString();
    final admissionNo = (_student['admissionNo'] ?? '').toString();
    final rollNo = (_student['rollNo'] ?? '').toString();
    final cls = (_student['class'] ?? '').toString();
    final sec = (_student['section'] ?? '').toString();
    final branchName = (_student['branchName'] ?? '').toString();
    final viewerRole = (_data?['viewerRole'] ?? '').toString();
    final roleLabel = _roleLabels[viewerRole] ?? viewerRole;
    final subtitle = widget.initialSubtitle ??
        [
          if (admissionNo.isNotEmpty) admissionNo,
          if (rollNo.isNotEmpty) 'Roll: $rollNo',
          if (cls.isNotEmpty) '$cls${sec.isNotEmpty ? ' ($sec)' : ''}',
        ].join(' • ');

    final tabs = _loading || _error != null ? const [] : _buildTabs();
    final currentTab = tabs.any((t) => t.id == _activeTab) ? _activeTab : 'overview';

    return Container(
      decoration: BoxDecoration(
        color: const Color(0xFFF8FAFC),
        borderRadius: BorderRadius.vertical(top: Radius.circular(24.r)),
      ),
      child: Column(
        children: [
          // Drag handle + Header
          Container(
            padding: EdgeInsets.fromLTRB(18.w, 10.h, 12.w, 14.h),
            decoration: BoxDecoration(
              color: Colors.white,
              borderRadius: BorderRadius.vertical(top: Radius.circular(24.r)),
              border: const Border(bottom: BorderSide(color: Color(0xFFE2E8F0))),
            ),
            child: Column(
              children: [
                Container(
                  width: 40.w,
                  height: 4.h,
                  margin: EdgeInsets.only(bottom: 12.h),
                  decoration: BoxDecoration(
                    color: const Color(0xFFCBD5E1),
                    borderRadius: BorderRadius.circular(10.r),
                  ),
                ),
                Row(
                  children: [
                    _buildAvatar(studentName, photo),
                    SizedBox(width: 12.w),
                    Expanded(
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Text(
                            studentName,
                            maxLines: 1,
                            overflow: TextOverflow.ellipsis,
                            style: GoogleFonts.inter(
                              fontSize: 16.sp,
                              fontWeight: FontWeight.w800,
                              color: const Color(0xFF0F172A),
                            ),
                          ),
                          if (subtitle.isNotEmpty) ...[
                            SizedBox(height: 2.h),
                            Text(
                              subtitle,
                              maxLines: 1,
                              overflow: TextOverflow.ellipsis,
                              style: GoogleFonts.inter(
                                fontSize: 11.5.sp,
                                fontWeight: FontWeight.w600,
                                color: const Color(0xFF047857),
                              ),
                            ),
                          ],
                          if (branchName.isNotEmpty || roleLabel.isNotEmpty) ...[
                            SizedBox(height: 4.h),
                            Wrap(
                              spacing: 6.w,
                              runSpacing: 4.h,
                              children: [
                                if (branchName.isNotEmpty)
                                  _chip(branchName, const Color(0xFFF1F5F9), const Color(0xFF334155)),
                                if (roleLabel.isNotEmpty)
                                  _chip('Role: $roleLabel', const Color(0xFFE0F2FE), const Color(0xFF0369A1)),
                              ],
                            ),
                          ],
                        ],
                      ),
                    ),
                    IconButton(
                      onPressed: () => Navigator.of(context).pop(),
                      icon: const Icon(Icons.close_rounded, color: Color(0xFF64748B)),
                    ),
                  ],
                ),
              ],
            ),
          ),

          // Tabs
          if (!_loading && _error == null && tabs.length > 1)
            Container(
              width: double.infinity,
              color: Colors.white,
              padding: EdgeInsets.symmetric(horizontal: 16.w, vertical: 7.h),
              child: SingleChildScrollView(
                scrollDirection: Axis.horizontal,
                child: Row(
                  children: [
                    for (var i = 0; i < tabs.length; i++) ...[
                      if (i > 0) SizedBox(width: 8.w),
                      Builder(builder: (_) {
                        final tab = tabs[i];
                        final selected = currentTab == tab.id;
                        return InkWell(
                          borderRadius: BorderRadius.circular(12.r),
                          onTap: () => setState(() => _activeTab = tab.id),
                          child: Container(
                            padding: EdgeInsets.symmetric(horizontal: 12.w, vertical: 7.h),
                            decoration: BoxDecoration(
                              color: selected ? const Color(0xFF0F3A78) : const Color(0xFFF1F5F9),
                              borderRadius: BorderRadius.circular(12.r),
                            ),
                            child: Row(
                              mainAxisSize: MainAxisSize.min,
                              children: [
                                Icon(
                                  tab.icon,
                                  size: 14.sp,
                                  color: selected ? Colors.white : const Color(0xFF475569),
                                ),
                                SizedBox(width: 5.w),
                                Text(
                                  tab.label,
                                  style: GoogleFonts.inter(
                                    fontSize: 11.5.sp,
                                    fontWeight: FontWeight.w700,
                                    color: selected ? Colors.white : const Color(0xFF475569),
                                  ),
                                ),
                              ],
                            ),
                          ),
                        );
                      }),
                    ],
                  ],
                ),
              ),
            ),

          // Content
          Expanded(
            child: _loading
                ? const Center(child: CircularProgressIndicator())
                : _error != null
                    ? Center(
                        child: Padding(
                          padding: EdgeInsets.all(24.w),
                          child: Column(
                            mainAxisSize: MainAxisSize.min,
                            children: [
                              Icon(Icons.lock_outline_rounded, size: 36.sp, color: const Color(0xFFDC2626)),
                              SizedBox(height: 10.h),
                              Text(
                                _error!,
                                textAlign: TextAlign.center,
                                style: GoogleFonts.inter(
                                  fontSize: 13.sp,
                                  fontWeight: FontWeight.w600,
                                  color: const Color(0xFF991B1B),
                                ),
                              ),
                            ],
                          ),
                        ),
                      )
                    : SingleChildScrollView(
                        padding: EdgeInsets.all(16.w),
                        child: _buildTabBody(currentTab),
                      ),
          ),
        ],
      ),
    );
  }

  Widget _chip(String label, Color bg, Color fg) {
    return Container(
      padding: EdgeInsets.symmetric(horizontal: 8.w, vertical: 2.h),
      decoration: BoxDecoration(
        color: bg,
        borderRadius: BorderRadius.circular(8.r),
      ),
      child: Text(
        label,
        style: GoogleFonts.inter(
          fontSize: 10.sp,
          fontWeight: FontWeight.w700,
          color: fg,
        ),
      ),
    );
  }

  Widget _sectionCard(String title, List<Widget> children, {String? badge}) {
    final visibleChildren = children.where((w) => w is! SizedBox).toList();
    return Container(
      width: double.infinity,
      margin: EdgeInsets.only(bottom: 12.h),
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
                  title,
                  maxLines: 1,
                  overflow: TextOverflow.ellipsis,
                  style: GoogleFonts.inter(
                    fontSize: 13.sp,
                    fontWeight: FontWeight.w800,
                    color: const Color(0xFF0F172A),
                  ),
                ),
              ),
              if (badge != null && badge.isNotEmpty) ...[
                SizedBox(width: 8.w),
                _chip(badge, const Color(0xFFECFDF5), const Color(0xFF047857)),
              ],
            ],
          ),
          SizedBox(height: 10.h),
          ...visibleChildren,
        ],
      ),
    );
  }

  Widget _kv(String label, dynamic rawValue, {Color? valueColor}) {
    final val = (rawValue ?? '').toString().trim();
    if (val.isEmpty) return const SizedBox.shrink();
    return Padding(
      padding: EdgeInsets.symmetric(vertical: 5.h),
      child: Row(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          SizedBox(
            width: 118.w,
            child: Text(
              label,
              style: GoogleFonts.inter(
                fontSize: 11.5.sp,
                fontWeight: FontWeight.w600,
                color: const Color(0xFF64748B),
              ),
            ),
          ),
          Expanded(
            child: Text(
              val,
              style: GoogleFonts.inter(
                fontSize: 12.sp,
                fontWeight: FontWeight.w700,
                color: valueColor ?? const Color(0xFF0F172A),
              ),
            ),
          ),
        ],
      ),
    );
  }

  Widget _buildTabBody(String tab) {
    switch (tab) {
      case 'overview':
        return Column(
          children: [
            _sectionCard(
              'Personal & Admission Profile',
              [
                _kv('Full Name', _student['name']),
                _kv('Admission No', _student['admissionNo']),
                _kv('Roll No', _student['rollNo']),
                _kv('Class & Section', '${_student['class'] ?? ''} ${_student['section'] ?? ''}'.trim()),
                _kv('Gender', _student['gender']),
                _kv('Date of Birth', _student['dob']),
                _kv('Blood Group', _student['bloodGroup']),
                _kv('Religion', _student['religion']),
                _kv('Caste', _student['caste']),
                _kv('Mother Tongue', _student['motherTongue']),
                _kv('Mobile', _student['contact']),
                _kv('Email', _student['email']),
                _kv('Present Address', _student['presentAddress']),
                _kv('Permanent Address', _student['permanentAddress']),
                _kv('Previous School', _student['previousSchool']),
                _kv('Hostel', _student['hostelName']),
                _kv('Branch', _student['branchName']),
                if (_isVisible('adminMeta'))
                  _kv('Portal Account', _student['accountStatus']),
              ],
              badge: (_student['status'] ?? '').toString(),
            ),
            if (_isVisible('attendance') && _sections['attendance'] is Map)
              _sectionCard(
                'Attendance Snapshot',
                [
                  _kv('Attendance %', '${_sections['attendance']['percentage'] ?? 0}%'),
                  _kv('Present / Total', '${_sections['attendance']['daysPresent'] ?? 0} / ${_sections['attendance']['totalWorkingDays'] ?? 0} days'),
                ],
              ),
            if (_isVisible('fees') && _sections['fees'] is Map)
              _sectionCard(
                'Fee Snapshot',
                [
                  _kv('Status', _sections['fees']['feeStatus']),
                  _kv('Pending Balance', '₹${_sections['fees']['pendingAmount'] ?? 0}'),
                ],
              ),
          ],
        );

      case 'guardians':
        final g = (_sections['guardians'] as Map<String, dynamic>?) ?? const {};
        final linked = ((g['linkedParents'] as List?) ?? const []).whereType<Map<String, dynamic>>().toList();
        return Column(
          children: [
            _sectionCard('Parents & Guardian Contact', [
              _kv('Father Name', g['fatherName']),
              _kv('Mother Name', g['motherName']),
              _kv('Primary Guardian', g['primaryGuardian']),
              _kv('Relation', g['guardianRelation']),
              _kv('Emergency Phone', g['emergencyPhone']),
              _kv('Email', g['guardianEmail']),
              _kv('Occupation', g['occupation']),
              _kv('Address', g['guardianAddress']),
            ]),
            for (final p in linked)
              _sectionCard('${p['name'] ?? 'Parent'}', [
                _kv('Relation', p['relation']),
                _kv('Phone', p['phone']),
                _kv('Email', p['email']),
                _kv('Occupation', p['occupation']),
                _kv('Address', p['address']),
              ]),
          ],
        );

      case 'academics':
        final ac = (_sections['academics'] as Map<String, dynamic>?) ?? const {};
        final ar = (_sections['arabic'] as Map<String, dynamic>?) ?? const {};
        final subs = ((ac['subjects'] as List?) ?? const []).whereType<Map<String, dynamic>>().toList();
        final arAl = ((ar['allocations'] as List?) ?? const []).whereType<Map<String, dynamic>>().toList();
        return Column(
          children: [
            if (_sections['academics'] is Map)
              _sectionCard('Academic Details', [
                _kv('Academic Year', ac['academicYear']),
                _kv('Class', ac['className']),
                _kv('Section', ac['section']),
                _kv('Roll No', ac['rollNo']),
                _kv('Class Teacher', ac['classTeacherName']),
                if (subs.isNotEmpty)
                  _kv('Subjects', subs.map((s) => s['name']).join(', ')),
              ]),
            if (_sections['arabic'] is Map)
              _sectionCard(
                'Arabic Studies',
                arAl.isEmpty
                    ? [_kv('Status', 'Not allocated')]
                    : arAl
                        .map((a) => _kv('${a['arabicClassName']}', '${a['arabicSectionName']} (${a['academicYear']})'))
                        .toList(),
              ),
          ],
        );

      case 'attendance':
        final att = (_sections['attendance'] as Map<String, dynamic>?) ?? const {};
        final daily = (_sections['dailyActivities'] as Map<String, dynamic>?) ?? const {};
        final logs = ((att['recentRecords'] as List?) ?? const []).whereType<Map<String, dynamic>>().toList();
        final acts = ((daily['recentActivities'] as List?) ?? const []).whereType<Map<String, dynamic>>().toList();
        return Column(
          children: [
            if (_sections['attendance'] is Map)
              _sectionCard(
                'Attendance Summary',
                [
                  _kv('Total Working Days', '${att['totalWorkingDays'] ?? 0}'),
                  _kv('Present Days', '${att['daysPresent'] ?? 0}', valueColor: const Color(0xFF15803D)),
                  _kv('Absent Days', '${att['daysAbsent'] ?? 0}', valueColor: const Color(0xFFDC2626)),
                  _kv('Leave Days', '${att['leaveDays'] ?? 0}'),
                  for (final r in logs) _kv('${r['date']}', '${r['status']} (${r['source']})'),
                ],
                badge: '${att['percentage'] ?? 0}%',
              ),
            if (_sections['dailyActivities'] is Map)
              _sectionCard(
                'Daily Activities',
                acts.isEmpty
                    ? [_kv('Activities', 'No recent daily activities')]
                    : acts.map((a) => _kv('${a['date'] ?? ''}', '${a['title']} • ${a['status']}')).toList(),
              ),
          ],
        );

      case 'learning':
        final hw = (_sections['homework'] as Map<String, dynamic>?) ?? const {};
        final ex = (_sections['exams'] as Map<String, dynamic>?) ?? const {};
        final hwItems = ((hw['recentItems'] as List?) ?? const []).whereType<Map<String, dynamic>>().toList();
        final marks = ((ex['marks'] as List?) ?? const []).whereType<Map<String, dynamic>>().toList();
        return Column(
          children: [
            if (_sections['homework'] is Map)
              _sectionCard(
                'Homework Summary',
                [
                  _kv('Assigned', '${hw['totalAssigned'] ?? 0}'),
                  _kv('Submitted', '${hw['submittedCount'] ?? 0}'),
                  _kv('Pending', '${hw['pendingCount'] ?? 0}'),
                  for (final item in hwItems)
                    _kv('${item['subject'] ?? 'Homework'}', '${item['title']} • ${item['submissionStatus']}'),
                ],
              ),
            if (_sections['exams'] is Map)
              _sectionCard(
                'Examination Results',
                [
                  if (ex['latestExam'] is Map)
                    _kv(
                      'Latest vs Previous',
                      ex['previousExam'] is Map
                          ? '${ex['latestExam']['examName']}: ${ex['latestExam']['percentage']}%  |  Prev (${ex['previousExam']['examName']}): ${ex['previousExam']['percentage']}%'
                          : '${ex['latestExam']['examName']}: ${ex['latestExam']['percentage']}% (First exam)',
                    ),
                  if (marks.isEmpty)
                    _kv('Marks', 'No exam scores recorded yet')
                  else
                    ...marks.map((m) {
                      final maxM = (m['maxMarks'] as num?)?.toDouble() ?? 100.0;
                      final obt = (m['obtainedMarks'] as num?)?.toDouble() ?? 0.0;
                      final pct = (m['percentage'] as num?)?.toDouble() ??
                          (maxM > 0 ? (obt * 100 / maxM) : 0.0);
                      final prevPct = (m['previousPercentage'] as num?)?.toDouble();
                      final delta = (m['percentageDelta'] as num?)?.toDouble();
                      final prevText = prevPct != null
                          ? ' | Prev (${m['previousExamName'] ?? ''}): ${prevPct.toStringAsFixed(1)}%${delta != null ? ' (${delta >= 0 ? '+' : ''}${delta.toStringAsFixed(1)}%)' : ''}'
                          : '';
                      return _kv(
                        '${m['subjectName']}',
                        '${pct.toStringAsFixed(1)}% (${m['obtainedMarks']}/${m['maxMarks']} • ${m['examName']})$prevText',
                      );
                    }),
                ],
                badge: 'Avg ${ex['averagePercentage'] ?? 0}%',
              ),
          ],
        );

      case 'transport':
        final tr = (_sections['transport'] as Map<String, dynamic>?) ?? const {};
        return _sectionCard(
          'Transport & Pickup Status',
          [
            _kv(
              'Bus Pickup',
              tr['accessStatus'],
              valueColor: tr['canUseTransport'] == true ? const Color(0xFF15803D) : const Color(0xFFDC2626),
            ),
            _kv('Route', tr['routeName']),
            _kv('Vehicle No', tr['vehicleNumber']),
            _kv('Stoppage', tr['stoppageName']),
            _kv('Driver', tr['driverName']),
            if (tr['tripNumber'] != null) _kv('Trip', 'Trip ${tr['tripNumber']}'),
            if (_isVisible('transportFinance')) ...[
              _kv('Admin Override', tr['manualOverride']),
              _kv('Override Reason', tr['overrideReason']),
              _kv('Transport Dues', '₹${tr['transportPending'] ?? 0}'),
            ],
          ],
        );

      case 'fees':
        final fees = (_sections['fees'] as Map<String, dynamic>?) ?? const {};
        final allocs = ((fees['allocations'] as List?) ?? const []).whereType<Map<String, dynamic>>().toList();
        return _sectionCard(
          'Fee Ledger',
          [
            _kv('Fee Status', fees['feeStatus']),
            _kv('Total Allocated', '₹${fees['totalFees'] ?? 0}'),
            _kv('Discount', '₹${fees['totalDiscount'] ?? 0}'),
            _kv('Amount Paid', '₹${fees['paidAmount'] ?? 0}', valueColor: const Color(0xFF15803D)),
            _kv('Pending Balance', '₹${fees['pendingAmount'] ?? 0}', valueColor: const Color(0xFFDC2626)),
            for (final al in allocs)
              _kv('${al['feesGroupName']}', 'Paid ₹${al['paidAmount']} / ₹${al['totalFees']} (${al['status']})'),
          ],
          badge: (fees['feeStatus'] ?? '').toString(),
        );

      case 'documents':
        final docs = (_sections['documents'] as Map<String, dynamic>?) ?? const {};
        final items = ((docs['items'] as List?) ?? const []).whereType<Map<String, dynamic>>().toList();
        return _sectionCard(
          'Student Documents',
          items.isEmpty
              ? [_kv('Documents', 'No documents uploaded for this student')]
              : items
                  .map((d) => _kv('${d['docType']}', '${d['title']} (${d['status']})'))
                  .toList(),
          badge: '${docs['totalDocuments'] ?? 0} File(s)',
        );

      case 'idcard':
        return _sectionCard('JH School Official ID Card', [
          _kv('Name', _student['name']),
          _kv('Admission ID', _student['admissionNo']),
          _kv('Class & Section', '${_student['class'] ?? ''} (${_student['section'] ?? ''})'),
          _kv('Roll No', _student['rollNo']),
          _kv('Campus', _student['branchName']),
        ]);

      default:
        return const SizedBox.shrink();
    }
  }
}
