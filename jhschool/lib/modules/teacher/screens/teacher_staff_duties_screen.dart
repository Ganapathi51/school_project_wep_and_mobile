import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:flutter_screenutil/flutter_screenutil.dart';
import 'package:google_fonts/google_fonts.dart';
import 'package:jhschool/state/app_state.dart';
import 'package:jhschool/widgets/notification_sheet.dart';

class TeacherStaffDutiesScreen extends StatefulWidget {
  final AppState state;

  const TeacherStaffDutiesScreen({super.key, required this.state});

  @override
  State<TeacherStaffDutiesScreen> createState() =>
      _TeacherStaffDutiesScreenState();
}

class _TeacherStaffDutiesScreenState extends State<TeacherStaffDutiesScreen> {
  bool _loading = false;
  bool _enabled = true;
  int _tab = 0; // 0: My Tasks, 1: Campus Roster, 2: Daily Checklist
  bool _checkBusy = false;
  Map<String, dynamic> _workbook = const {};
  List<Map<String, dynamic>> _duties = [
    {
      'id': 'DUTY-SAMPLE-1',
      'title': 'Morning Assembly Discipline Duty',
      'dutyType': 'Morning Assembly',
      'priority': 'High',
      'dueDate': 'Today',
      'timeSlot': '08:15 AM - 08:45 AM',
      'description': 'Coordinate class line-up and attendance readiness at the assembly ground.',
      'status': 'Pending',
      'assignedBy': 'Super Admin',
    },
  ];

  @override
  void initState() {
    super.initState();
    _loadDuties();
  }

  Future<void> _loadDuties() async {
    if (!widget.state.hasApiSession) return;
    setState(() => _loading = true);
    try {
      final data = await widget.state.teacherService.fetchStaffDutiesBootstrap();
      if (!mounted) return;
      final list = ((data['duties'] as List?) ?? const [])
          .whereType<Map<String, dynamic>>()
          .toList();
      setState(() {
        _loading = false;
        _enabled = data['enabled'] != false;
        _duties = list;
        _workbook = (data['workbook'] as Map<String, dynamic>?) ?? const {};
      });
    } catch (_) {
      if (mounted) setState(() => _loading = false);
    }
  }

  Future<void> _updateChecklistStatus(String itemKey, String status) async {
    setState(() => _checkBusy = true);
    try {
      final branchId = (_workbook['branchId'] ?? widget.state.activeBranchId).toString();
      final res = await widget.state.teacherService.updateWorkbookDailyCheck({
        'branchId': branchId == 'all' ? '1' : branchId,
        'section': 'roster',
        'itemKey': itemKey,
        'status': status,
      });
      if (!mounted) return;
      setState(() {
        _workbook = {
          ..._workbook,
          'dailyLog': res['dailyLog'],
        };
        _checkBusy = false;
      });
    } catch (e) {
      if (!mounted) return;
      setState(() => _checkBusy = false);
      ScaffoldMessenger.of(context).showSnackBar(SnackBar(content: Text('Failed: $e')));
    }
  }

  Future<void> _cycleStatus(Map<String, dynamic> duty) async {
    final current = (duty['status'] ?? 'Pending').toString();
    final next = current == 'Pending'
        ? 'In Progress'
        : (current == 'In Progress' ? 'Completed' : 'Pending');

    if (widget.state.hasApiSession) {
      try {
        await widget.state.teacherService.updateMyDutyStatus(
          id: (duty['id'] ?? '').toString(),
          status: next,
        );
      } catch (e) {
        if (!mounted) return;
        ScaffoldMessenger.of(context).showSnackBar(
          SnackBar(content: Text('Failed to update duty: $e')),
        );
        return;
      }
    }
    if (!mounted) return;
    setState(() => duty['status'] = next);
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      backgroundColor: const Color(0xFFF4F7FD),
      body: SafeArea(
        top: false,
        child: Column(
          children: [
            _buildHeader(context),
            if (_loading)
              const LinearProgressIndicator(
                minHeight: 2.5,
                color: Color(0xFF1D4ED8),
                backgroundColor: Color(0xFFE2E8F0),
              ),
            Expanded(
              child: RefreshIndicator(
                onRefresh: _loadDuties,
                child: ListView(
                  padding: EdgeInsets.all(16.w),
                  children: [
                    if (!_enabled)
                      Container(
                        padding: EdgeInsets.all(20.w),
                        decoration: BoxDecoration(
                          color: Colors.white,
                          borderRadius: BorderRadius.circular(20.r),
                          border: Border.all(color: const Color(0xFFFECACA)),
                        ),
                        child: Column(
                          children: [
                            Icon(Icons.lock_outline_rounded, size: 36.sp, color: const Color(0xFFDC2626)),
                            SizedBox(height: 10.h),
                            Text(
                              'Staff Duties Feature Disabled',
                              style: GoogleFonts.inter(fontSize: 15.sp, fontWeight: FontWeight.w800, color: const Color(0xFF0F172A)),
                            ),
                            SizedBox(height: 4.h),
                            Text(
                              'The Super Admin decides when manual Staff Duties & Tasks are enabled.',
                              textAlign: TextAlign.center,
                              style: GoogleFonts.inter(fontSize: 12.sp, color: const Color(0xFF64748B)),
                            ),
                          ],
                        ),
                      )
                    else ...[
                      SingleChildScrollView(
                        scrollDirection: Axis.horizontal,
                        child: Row(
                          children: [
                            _tabChip(0, 'My Tasks (${_duties.length})'),
                            SizedBox(width: 8.w),
                            _tabChip(1, 'Campus Roster'),
                            SizedBox(width: 8.w),
                            _tabChip(2, 'Daily Checklist'),
                          ],
                        ),
                      ),
                      SizedBox(height: 12.h),
                      if (_tab == 0)
                        if (_duties.isEmpty)
                          Container(
                            padding: EdgeInsets.all(24.w),
                            decoration: BoxDecoration(
                              color: Colors.white,
                              borderRadius: BorderRadius.circular(18.r),
                              border: Border.all(color: const Color(0xFFE2E8F0)),
                            ),
                            child: Center(
                              child: Text(
                                'No staff duties assigned to you right now.',
                                style: GoogleFonts.inter(fontSize: 13.sp, color: const Color(0xFF64748B)),
                              ),
                            ),
                          )
                        else
                          ..._duties.map(_buildDutyCard)
                      else if (_tab == 1)
                        ..._buildRosterCards()
                      else
                        ..._buildChecklistCards(),
                    ],
                  ],
                ),
              ),
            ),
          ],
        ),
      ),
    );
  }

  Widget _tabChip(int idx, String label) {
    final active = _tab == idx;
    return GestureDetector(
      onTap: () => setState(() => _tab = idx),
      child: Container(
        padding: EdgeInsets.symmetric(horizontal: 12.w, vertical: 7.h),
        decoration: BoxDecoration(
          color: active ? const Color(0xFF1D4ED8) : Colors.white,
          borderRadius: BorderRadius.circular(18.r),
          border: Border.all(color: active ? const Color(0xFF1D4ED8) : const Color(0xFFCBD5E1)),
        ),
        child: Text(
          label,
          style: GoogleFonts.inter(
            fontSize: 11.5.sp,
            fontWeight: FontWeight.w700,
            color: active ? Colors.white : const Color(0xFF334155),
          ),
        ),
      ),
    );
  }

  List<Widget> _buildRosterCards() {
    final slots = ((_workbook['rosterSlots'] as List?) ?? const []).whereType<Map<String, dynamic>>().toList();
    if (slots.isEmpty) {
      return [
        Container(
          padding: EdgeInsets.all(22.w),
          decoration: BoxDecoration(
            color: Colors.white,
            borderRadius: BorderRadius.circular(18.r),
            border: Border.all(color: const Color(0xFFE2E8F0)),
          ),
          child: Center(
            child: Text(
              'No campus duty roster published for this branch yet.',
              style: GoogleFonts.inter(fontSize: 12.5.sp, color: const Color(0xFF64748B)),
            ),
          ),
        ),
      ];
    }
    return slots.map((slot) => Container(
          margin: EdgeInsets.only(bottom: 10.h),
          padding: EdgeInsets.all(13.w),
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
                  Text(
                    (slot['category'] ?? 'Duty').toString(),
                    style: GoogleFonts.inter(fontSize: 10.5.sp, fontWeight: FontWeight.w800, color: const Color(0xFF1D4ED8)),
                  ),
                  const Spacer(),
                  Text(
                    (slot['days'] ?? 'Daily').toString(),
                    style: GoogleFonts.inter(fontSize: 10.sp, color: const Color(0xFF64748B)),
                  ),
                ],
              ),
              SizedBox(height: 4.h),
              Text((slot['area'] ?? '').toString(), style: GoogleFonts.inter(fontSize: 13.5.sp, fontWeight: FontWeight.w800)),
              SizedBox(height: 2.h),
              Text('Incharge: ${slot['inchargeNames'] ?? '-'}', style: GoogleFonts.inter(fontSize: 11.5.sp, color: const Color(0xFF334155))),
              if ((slot['timeSlot'] ?? '').toString().isNotEmpty)
                Text('Timing: ${slot['timeSlot']}', style: GoogleFonts.inter(fontSize: 10.5.sp, color: const Color(0xFF64748B))),
            ],
          ),
        )).toList();
  }

  List<Widget> _buildChecklistCards() {
    final slots = ((_workbook['rosterSlots'] as List?) ?? const [])
        .whereType<Map<String, dynamic>>()
        .where((s) => s['includeInChecklist'] == true)
        .toList();
    if (slots.isEmpty) {
      return [
        Container(
          padding: EdgeInsets.all(22.w),
          decoration: BoxDecoration(
            color: Colors.white,
            borderRadius: BorderRadius.circular(18.r),
            border: Border.all(color: const Color(0xFFE2E8F0)),
          ),
          child: Center(
            child: Text(
              'No daily checklist items configured yet.',
              style: GoogleFonts.inter(fontSize: 12.5.sp, color: const Color(0xFF64748B)),
            ),
          ),
        ),
      ];
    }
    final dailyLog = (_workbook['dailyLog'] as Map<String, dynamic>?) ?? const {};
    final checks = (dailyLog['rosterChecks'] as Map<String, dynamic>?) ?? const {};
    return slots.map((slot) {
      final id = (slot['id'] ?? '').toString();
      final entry = (checks[id] as Map<String, dynamic>?) ?? const {};
      final status = (entry['status'] ?? 'Pending').toString();
      return Container(
        margin: EdgeInsets.only(bottom: 10.h),
        padding: EdgeInsets.all(13.w),
        decoration: BoxDecoration(
          color: Colors.white,
          borderRadius: BorderRadius.circular(16.r),
          border: Border.all(color: const Color(0xFFE2E8F0)),
        ),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Text((slot['area'] ?? '').toString(), style: GoogleFonts.inter(fontSize: 13.sp, fontWeight: FontWeight.w800)),
            Text('Incharge: ${slot['inchargeNames'] ?? '-'}', style: GoogleFonts.inter(fontSize: 11.sp, color: const Color(0xFF475569))),
            SizedBox(height: 8.h),
            Wrap(
              spacing: 6.w,
              children: ['Done', 'Not Done', 'Pending'].map((opt) {
                final sel = status == opt;
                return ChoiceChip(
                  label: Text(opt),
                  selected: sel,
                  onSelected: _checkBusy ? null : (_) => _updateChecklistStatus(id, opt),
                );
              }).toList(),
            ),
          ],
        ),
      );
    }).toList();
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
                widget.state.navigate('overview');
              }
            },
            icon: const Icon(Icons.arrow_back_ios_new_rounded, color: Colors.white, size: 20),
          ),
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(
                  'My Staff Duties',
                  style: GoogleFonts.inter(fontSize: 18.sp, fontWeight: FontWeight.w800, color: Colors.white),
                ),
                Text(
                  'Assigned campus tasks and schedules',
                  style: GoogleFonts.inter(fontSize: 11.5.sp, color: Colors.white.withValues(alpha: 0.85)),
                ),
              ],
            ),
          ),
          IconButton(
            onPressed: () {
              widget.state.refreshNotifications();
              showModalBottomSheet(
                context: context,
                isScrollControlled: true,
                backgroundColor: Colors.transparent,
                builder: (_) => NotificationSheet(state: widget.state),
              );
            },
            icon: const Icon(Icons.notifications_rounded, color: Colors.white),
          ),
        ],
      ),
    );
  }

  Widget _buildDutyCard(Map<String, dynamic> duty) {
    final status = (duty['status'] ?? 'Pending').toString();
    final priority = (duty['priority'] ?? 'Medium').toString();
    final isDone = status == 'Completed';
    final statusBg = isDone
        ? const Color(0xFFDCFCE7)
        : (status == 'In Progress' ? const Color(0xFFDBEAFE) : const Color(0xFFFEF3C7));
    final statusFg = isDone
        ? const Color(0xFF15803D)
        : (status == 'In Progress' ? const Color(0xFF1D4ED8) : const Color(0xFFB45309));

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
                child: Wrap(
                  spacing: 6.w,
                  runSpacing: 4.h,
                  children: [
                    Container(
                      padding: EdgeInsets.symmetric(horizontal: 8.w, vertical: 3.h),
                      decoration: BoxDecoration(
                        color: const Color(0xFFEFF6FF),
                        borderRadius: BorderRadius.circular(8.r),
                      ),
                      child: Text(
                        (duty['dutyType'] ?? 'Duty').toString(),
                        style: GoogleFonts.inter(fontSize: 10.5.sp, fontWeight: FontWeight.w700, color: const Color(0xFF1D4ED8)),
                      ),
                    ),
                    Container(
                      padding: EdgeInsets.symmetric(horizontal: 8.w, vertical: 3.h),
                      decoration: BoxDecoration(
                        color: const Color(0xFFFEE2E2),
                        borderRadius: BorderRadius.circular(8.r),
                      ),
                      child: Text(
                        priority,
                        style: GoogleFonts.inter(fontSize: 10.sp, fontWeight: FontWeight.w800, color: const Color(0xFFB91C1C)),
                      ),
                    ),
                  ],
                ),
              ),
              SizedBox(width: 8.w),
              InkWell(
                onTap: () => _cycleStatus(duty),
                borderRadius: BorderRadius.circular(8.r),
                child: Container(
                  padding: EdgeInsets.symmetric(horizontal: 9.w, vertical: 4.h),
                  decoration: BoxDecoration(color: statusBg, borderRadius: BorderRadius.circular(8.r)),
                  child: Text(status, style: GoogleFonts.inter(fontSize: 10.5.sp, fontWeight: FontWeight.w800, color: statusFg)),
                ),
              ),
            ],
          ),
          SizedBox(height: 10.h),
          Text(
            (duty['title'] ?? 'Staff Duty').toString(),
            style: GoogleFonts.inter(fontSize: 14.sp, fontWeight: FontWeight.w800, color: const Color(0xFF0F172A)),
          ),
          if ((duty['description'] ?? '').toString().isNotEmpty) ...[
            SizedBox(height: 4.h),
            Text(
              duty['description'].toString(),
              style: GoogleFonts.inter(fontSize: 12.sp, color: const Color(0xFF475569)),
            ),
          ],
          SizedBox(height: 8.h),
          Row(
            mainAxisAlignment: MainAxisAlignment.spaceBetween,
            children: [
              Expanded(
                child: Text(
                  'Assigned by: ${duty['assignedBy'] ?? 'Admin'}',
                  maxLines: 1,
                  overflow: TextOverflow.ellipsis,
                  style: GoogleFonts.inter(fontSize: 11.sp, fontWeight: FontWeight.w600, color: const Color(0xFF64748B)),
                ),
              ),
              SizedBox(width: 8.w),
              Flexible(
                child: Text(
                  '${duty['dueDate'] ?? ''}${(duty['timeSlot'] ?? '').toString().isNotEmpty ? ' • ${duty['timeSlot']}' : ''}',
                  maxLines: 1,
                  overflow: TextOverflow.ellipsis,
                  textAlign: TextAlign.right,
                  style: GoogleFonts.inter(fontSize: 11.sp, color: const Color(0xFF64748B)),
                ),
              ),
            ],
          ),
        ],
      ),
    );
  }
}
