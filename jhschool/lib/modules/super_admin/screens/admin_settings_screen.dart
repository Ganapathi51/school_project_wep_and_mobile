import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:flutter_screenutil/flutter_screenutil.dart';
import 'package:google_fonts/google_fonts.dart';
import 'package:jhschool/models/models.dart';
import 'package:jhschool/state/app_state.dart';
import 'package:jhschool/widgets/bouncy_touch_card.dart';
import 'package:jhschool/widgets/notification_sheet.dart';

class AdminSettingsScreen extends StatefulWidget {
  final AppState state;
  final bool isSupportView;

  const AdminSettingsScreen({
    super.key,
    required this.state,
    this.isSupportView = false,
  });

  @override
  State<AdminSettingsScreen> createState() => _AdminSettingsScreenState();
}

class _AdminSettingsScreenState extends State<AdminSettingsScreen> {
  bool _pushNotifications = true;
  bool _smsAlerts = true;
  bool _biometricLogin = false;
  bool _autoBackup = true;
  bool _staffDutiesEnabled = true;
  String _academicSession = '2026 – 2027';
  String _workingHours = '08:30 AM – 03:30 PM';

  @override
  void initState() {
    super.initState();
    _loadLiveSettings();
  }

  Future<void> _loadLiveSettings() async {
    if (!widget.state.hasApiSession || !widget.state.isSuperAdmin) return;
    try {
      final boot = await widget.state.adminService.fetchSettingsBootstrap();
      final dutiesBoot = await widget.state.adminService
          .fetchStaffDutiesBootstrap()
          .catchError((_) => <String, dynamic>{});
      if (!mounted) return;
      final col = (boot['collections'] as Map<String, dynamic>?) ?? boot;
      final sessions = (col['sessions'] as List?) ?? const [];
      final global = (col['globalSettings'] as Map<String, dynamic>?) ?? const {};
      setState(() {
        if (dutiesBoot.containsKey('enabled')) {
          _staffDutiesEnabled = dutiesBoot['enabled'] != false;
        }
        if (sessions.isNotEmpty) {
          final first = sessions.first;
          if (first is Map && (first['name'] ?? '').toString().isNotEmpty) {
            _academicSession = first['name'].toString();
          } else if (first is String && first.isNotEmpty) {
            _academicSession = first;
          }
        }
        if ((global['workingHours'] ?? '').toString().isNotEmpty) {
          _workingHours = global['workingHours'].toString();
        }
      });
    } catch (_) {}
  }

  @override
  Widget build(BuildContext context) {
    final inst = widget.state.selectedInstitution;

    return Scaffold(
      backgroundColor: const Color(0xFFF4F7FD),
      body: Column(
        children: [
          // Top Bar with back arrow
          Container(
            width: double.infinity,
            decoration: const BoxDecoration(
              gradient: LinearGradient(
                colors: [Color(0xFF0A4495), Color(0xFF0E5EBA), Color(0xFF1368CD), Color(0xFF1D4ED8)],
                begin: Alignment.topLeft,
                end: Alignment.bottomRight,
              ),
            ),
            padding: EdgeInsets.only(
              top: MediaQuery.of(context).padding.top + 8.h,
              left: 14.w,
              right: 14.w,
              bottom: 12.h,
            ),
            child: Row(
              children: [
                IconButton(
                  icon: const Icon(Icons.arrow_back_rounded, color: Colors.white),
                  onPressed: () {
                    HapticFeedback.lightImpact();
                    widget.state.navigate('dashboard');
                  },
                ),
                SizedBox(width: 6.w),
                Text(
                  widget.isSupportView ? 'Help & Support' : 'Settings',
                  style: GoogleFonts.inter(color: Colors.white, fontSize: 18.sp, fontWeight: FontWeight.w900),
                ),
              ],
            ),
          ),

          // Scrollable Settings Content
          Expanded(
            child: SingleChildScrollView(
              physics: const BouncingScrollPhysics(),
              padding: EdgeInsets.fromLTRB(16.w, 16.h, 16.w, 24.h),
              child: widget.isSupportView ? _buildSupportContent(context, inst) : _buildSettingsContent(context, inst),
            ),
          ),
        ],
      ),
    );
  }

  Widget _buildSettingsContent(BuildContext context, Institution inst) {
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        _sectionLabel('INSTITUTION CONFIGURATION'),
        _cardGroup([
          _tile(Icons.account_balance_rounded, 'Active Institution', inst.name, onTap: () => widget.state.switchInstitution()),
          _divider(),
          _tile(Icons.calendar_today_rounded, 'Academic Session', _academicSession),
          _divider(),
          _tile(Icons.access_time_rounded, 'School Working Hours', _workingHours),
        ]),

        SizedBox(height: 18.h),
        _sectionLabel('NOTIFICATIONS & ALERTS'),
        _cardGroup([
          _switchTile(Icons.notifications_active_rounded, 'Push Notifications', 'Receive instant attendance and fee updates', _pushNotifications, (v) => setState(() => _pushNotifications = v)),
          _divider(),
          ListenableBuilder(
            listenable: widget.state,
            builder: (_, _) => _tile(
              Icons.music_note_rounded,
              'Homework Notification Sound',
              'Active: ${widget.state.soundSettings.displayLabel}',
              onTap: () => showNotificationSoundPickerSheet(
                context,
                widget.state,
                allowGlobalDefaultOption: true,
              ),
            ),
          ),
          _divider(),
          _switchTile(Icons.sms_rounded, 'SMS Parent Alerts', 'Send automated absence notices to parents', _smsAlerts, (v) => setState(() => _smsAlerts = v)),
        ]),

        SizedBox(height: 18.h),
        _sectionLabel('SECURITY & STORAGE'),
        _cardGroup([
          if (widget.state.isSuperAdmin) ...[
            _switchTile(
              Icons.task_alt_rounded,
              'Staff Duties Feature',
              'Allow manual assignment of staff duties & tasks',
              _staffDutiesEnabled,
              (v) async {
                setState(() => _staffDutiesEnabled = v);
                if (widget.state.hasApiSession) {
                  try {
                    await widget.state.adminService.setStaffDutiesEnabled(v);
                  } catch (_) {}
                }
              },
            ),
            _divider(),
          ],
          _switchTile(Icons.fingerprint_rounded, 'Biometric Sign-in', 'Require fingerprint/Face ID for admin actions', _biometricLogin, (v) => setState(() => _biometricLogin = v)),
          _divider(),
          _switchTile(Icons.cloud_sync_rounded, 'Daily Cloud Backup', 'Automatically backup student and attendance records', _autoBackup, (v) => setState(() => _autoBackup = v)),
        ]),

        SizedBox(height: 24.h),
        Center(
          child: Text(
            'JH School Admin Panel v2.5.0 • Build 2026',
            style: GoogleFonts.inter(fontSize: 11.5.sp, color: const Color(0xFF94A3B8), fontWeight: FontWeight.w600),
          ),
        ),
      ],
    );
  }

  Widget _buildSupportContent(BuildContext context, Institution inst) {
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Container(
          width: double.infinity,
          padding: EdgeInsets.all(16.w),
          decoration: BoxDecoration(
            gradient: const LinearGradient(colors: [Color(0xFF0C56B8), Color(0xFF1D4ED8)], begin: Alignment.topLeft, end: Alignment.bottomRight),
            borderRadius: BorderRadius.circular(20.r),
          ),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Text('How can we assist you?', style: GoogleFonts.inter(fontSize: 18.sp, fontWeight: FontWeight.w900, color: Colors.white)),
              SizedBox(height: 4.h),
              Text('Contact the technical support team or consult the documentation.', style: GoogleFonts.inter(fontSize: 12.sp, color: const Color(0xFFE0F2FE))),
            ],
          ),
        ),
        SizedBox(height: 18.h),

        _sectionLabel('DIRECT CHANNELS'),
        _cardGroup([
          _tile(Icons.phone_rounded, 'Phone Support', '+91 4322 220011', onTap: () {}),
          _divider(),
          _tile(Icons.email_rounded, 'Email Desk', 'admin.support@jhschool.edu.in', onTap: () {}),
          _divider(),
          _tile(Icons.chat_rounded, 'WhatsApp Helpdesk', '+91 98765 43210', onTap: () {}),
        ]),

        SizedBox(height: 18.h),
        _sectionLabel('FREQUENTLY ASKED QUESTIONS'),
        _cardGroup([
          _tile(Icons.help_outline_rounded, 'How to add new students?', 'Go to Students tab > Tap + Add Student'),
          _divider(),
          _tile(Icons.help_outline_rounded, 'How to switch institutions?', 'Tap Switch Institution on the top dashboard'),
          _divider(),
          _tile(Icons.help_outline_rounded, 'How to generate Term results?', 'Go to Reports > Select Result Report'),
        ]),
      ],
    );
  }

  Widget _sectionLabel(String label) {
    return Padding(
      padding: EdgeInsets.only(left: 4.w, bottom: 8.h),
      child: Text(label, style: GoogleFonts.inter(fontSize: 11.sp, fontWeight: FontWeight.w800, color: const Color(0xFF64748B), letterSpacing: 0.5)),
    );
  }

  Widget _cardGroup(List<Widget> children) {
    return Container(
      decoration: BoxDecoration(
        color: Colors.white,
        borderRadius: BorderRadius.circular(18.r),
        border: Border.all(color: const Color(0xFFE2E8F0)),
        boxShadow: [
          BoxShadow(color: const Color(0xFF0F172A).withValues(alpha: 0.03), blurRadius: 8, offset: const Offset(0, 2)),
        ],
      ),
      child: Column(children: children),
    );
  }

  Widget _tile(IconData icon, String title, String subtitle, {VoidCallback? onTap}) {
    return BouncyTouchCard(
      onTap: onTap ?? () {},
      child: Padding(
        padding: EdgeInsets.symmetric(horizontal: 14.w, vertical: 12.h),
        child: Row(
          children: [
            Container(
              padding: EdgeInsets.all(8.w),
              decoration: BoxDecoration(color: const Color(0xFFEFF6FF), borderRadius: BorderRadius.circular(10.r)),
              child: Icon(icon, color: const Color(0xFF1D4ED8), size: 20.sp),
            ),
            SizedBox(width: 12.w),
            Expanded(
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text(title, style: GoogleFonts.inter(fontSize: 13.5.sp, fontWeight: FontWeight.w700, color: const Color(0xFF0F172A))),
                  SizedBox(height: 2.h),
                  Text(subtitle, style: GoogleFonts.inter(fontSize: 11.5.sp, color: const Color(0xFF64748B), fontWeight: FontWeight.w500)),
                ],
              ),
            ),
            Icon(Icons.chevron_right_rounded, color: const Color(0xFF94A3B8), size: 20.sp),
          ],
        ),
      ),
    );
  }

  Widget _switchTile(IconData icon, String title, String subtitle, bool value, ValueChanged<bool> onChanged) {
    return Padding(
      padding: EdgeInsets.symmetric(horizontal: 14.w, vertical: 8.h),
      child: Row(
        children: [
          Container(
            padding: EdgeInsets.all(8.w),
            decoration: BoxDecoration(color: const Color(0xFFEFF6FF), borderRadius: BorderRadius.circular(10.r)),
            child: Icon(icon, color: const Color(0xFF1D4ED8), size: 20.sp),
          ),
          SizedBox(width: 12.w),
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(title, style: GoogleFonts.inter(fontSize: 13.5.sp, fontWeight: FontWeight.w700, color: const Color(0xFF0F172A))),
                SizedBox(height: 2.h),
                Text(subtitle, style: GoogleFonts.inter(fontSize: 11.sp, color: const Color(0xFF64748B), fontWeight: FontWeight.w500)),
              ],
            ),
          ),
          Switch(
            value: value,
            activeTrackColor: const Color(0xFF1D4ED8),
            onChanged: onChanged,
          ),
        ],
      ),
    );
  }

  Widget _divider() {
    return Divider(height: 1, thickness: 0.8, color: const Color(0xFFF1F5F9), indent: 52.w);
  }
}

