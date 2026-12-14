import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:flutter_screenutil/flutter_screenutil.dart';
import 'package:google_fonts/google_fonts.dart';
import 'package:jhschool_admin/models/models.dart';
import 'package:jhschool_admin/data/mock_data.dart';
import 'package:jhschool_admin/state/app_state.dart';

class AdminProfileScreen extends StatelessWidget {
  final AppState state;

  const AdminProfileScreen({super.key, required this.state});

  @override
  Widget build(BuildContext context) {
    final admin = state.currentUser is AdminProfile
        ? state.currentUser as AdminProfile
        : mockAdminBasheer;

    return Scaffold(
      backgroundColor: const Color(0xFFF8FAFC),
      body: SafeArea(
        top: false,
        child: Column(
          children: [
            _buildHeader(context, admin),
            Expanded(
              child: SingleChildScrollView(
                physics: const BouncingScrollPhysics(),
                padding: EdgeInsets.symmetric(horizontal: 16.w, vertical: 14.h),
                child: Column(
                  children: [
                    _buildOverviewCard(admin),
                    SizedBox(height: 14.h),
                    _buildInfoSection(admin),
                    SizedBox(height: 14.h),
                    _buildQuickActionSettings(context),
                    SizedBox(height: 14.h),
                    _buildLogoutButton(context),
                    SizedBox(height: 24.h),
                  ],
                ),
              ),
            ),
          ],
        ),
      ),
    );
  }

  Widget _buildHeader(BuildContext context, AdminProfile admin) {
    return Container(
      width: double.infinity,
      padding: EdgeInsets.fromLTRB(16.w, 42.h, 16.w, 20.h),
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
      child: Column(
        children: [
          Row(
            mainAxisAlignment: MainAxisAlignment.spaceBetween,
            children: [
              IconButton(
                onPressed: () {
                  HapticFeedback.lightImpact();
                  state.navigate('dashboard');
                },
                icon: const Icon(Icons.arrow_back_ios_new_rounded, color: Colors.white, size: 20),
              ),
              Text(
                state.isBranchPrincipal ? 'Principal Profile' : 'Admin Profile',
                style: GoogleFonts.inter(fontSize: 18.sp, fontWeight: FontWeight.w800, color: Colors.white),
              ),
              IconButton(
                onPressed: () => state.navigate(
                  (!state.hasApiSession || state.isSuperAdmin) ? 'settings' : 'support',
                ),
                icon: Icon(
                  (!state.hasApiSession || state.isSuperAdmin)
                      ? Icons.settings_outlined
                      : Icons.support_agent_rounded,
                  color: Colors.white,
                  size: 22,
                ),
              ),
            ],
          ),
          SizedBox(height: 8.h),
          Container(
            padding: const EdgeInsets.all(3),
            decoration: BoxDecoration(
              shape: BoxShape.circle,
              border: Border.all(color: Colors.white, width: 2.5),
            ),
            child: CircleAvatar(
              radius: 36.r,
              backgroundImage: NetworkImage(admin.avatar),
              onBackgroundImageError: (exception, stackTrace) {},
              child: const Icon(Icons.person, color: Colors.blue, size: 36),
            ),
          ),
          SizedBox(height: 10.h),
          Text(
            admin.name,
            style: GoogleFonts.inter(fontSize: 18.sp, fontWeight: FontWeight.w900, color: Colors.white),
          ),
          SizedBox(height: 3.h),
          Row(
            mainAxisAlignment: MainAxisAlignment.center,
            children: [
              Container(
                padding: EdgeInsets.symmetric(horizontal: 10.w, vertical: 3.h),
                decoration: BoxDecoration(
                  color: Colors.white.withValues(alpha: 0.2),
                  borderRadius: BorderRadius.circular(20.r),
                ),
                child: Row(
                  children: [
                    const Icon(Icons.verified_user_rounded, color: Color(0xFF38BDF8), size: 14),
                    SizedBox(width: 4.w),
                    Text(
                      admin.roleTitle,
                      style: GoogleFonts.inter(fontSize: 11.sp, fontWeight: FontWeight.w800, color: Colors.white),
                    ),
                  ],
                ),
              ),
            ],
          ),
        ],
      ),
    );
  }

  Widget _buildOverviewCard(AdminProfile admin) {
    return Container(
      padding: EdgeInsets.all(14.w),
      decoration: BoxDecoration(
        color: Colors.white,
        borderRadius: BorderRadius.circular(18.r),
        border: Border.all(color: const Color(0xFFE2E8F0)),
        boxShadow: [
          BoxShadow(
            color: const Color(0xFF0F172A).withValues(alpha: 0.03),
            blurRadius: 8,
            offset: const Offset(0, 2),
          ),
        ],
      ),
      child: Row(
        mainAxisAlignment: MainAxisAlignment.spaceAround,
        children: [
          _overviewItem(
            state.isBranchPrincipal ? 'Assigned Branch' : 'Current Branch',
            state.selectedInstitution.name,
            Icons.account_balance_rounded,
            const Color(0xFF1D4ED8),
          ),
          Container(width: 1, height: 40.h, color: const Color(0xFFE2E8F0)),
          _overviewItem(
            'Privilege',
            state.isBranchPrincipal
                ? 'Branch Principal'
                : (state.isSuperAdmin ? 'School Owner' : 'Full Root Access'),
            Icons.shield_rounded,
            const Color(0xFF059669),
          ),
          Container(width: 1, height: 40.h, color: const Color(0xFFE2E8F0)),
          _overviewItem('Security', '2FA Active', Icons.lock_outline_rounded, const Color(0xFF7C3AED)),
        ],
      ),
    );
  }

  Widget _overviewItem(String label, String value, IconData icon, Color color) {
    return Column(
      children: [
        Icon(icon, color: color, size: 20.sp),
        SizedBox(height: 4.h),
        Text(
          value,
          style: GoogleFonts.inter(fontSize: 12.sp, fontWeight: FontWeight.w800, color: const Color(0xFF0F172A)),
        ),
        Text(
          label,
          style: GoogleFonts.inter(fontSize: 10.sp, color: const Color(0xFF64748B), fontWeight: FontWeight.w500),
        ),
      ],
    );
  }

  Widget _buildInfoSection(AdminProfile admin) {
    return Container(
      padding: EdgeInsets.all(16.w),
      decoration: BoxDecoration(
        color: Colors.white,
        borderRadius: BorderRadius.circular(18.r),
        border: Border.all(color: const Color(0xFFE2E8F0)),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Text(
            'Official Credentials',
            style: GoogleFonts.inter(fontSize: 14.5.sp, fontWeight: FontWeight.w800, color: const Color(0xFF0F172A)),
          ),
          SizedBox(height: 12.h),
          _infoRow(Icons.email_outlined, 'Email Address', admin.email),
          _infoRow(Icons.phone_outlined, 'Contact Mobile', admin.phone),
          _infoRow(
            Icons.badge_outlined,
            state.isBranchPrincipal ? 'Principal ID' : 'Administrator ID',
            state.isBranchPrincipal ? 'PRN-B${state.activeBranchId}' : 'ADM-ROOT-001',
          ),
          _infoRow(
            Icons.domain_rounded,
            state.isBranchPrincipal ? 'Branch Scope' : 'Institution Group',
            state.isBranchPrincipal ? state.selectedInstitution.name : 'JH Educational Trust (HQ)',
          ),
        ],
      ),
    );
  }

  Widget _infoRow(IconData icon, String label, String value) {
    return Padding(
      padding: EdgeInsets.only(bottom: 10.h),
      child: Row(
        children: [
          Icon(icon, color: const Color(0xFF64748B), size: 18.sp),
          SizedBox(width: 10.w),
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(label, style: GoogleFonts.inter(fontSize: 10.5.sp, color: const Color(0xFF64748B))),
                Text(value, style: GoogleFonts.inter(fontSize: 12.5.sp, fontWeight: FontWeight.w700, color: const Color(0xFF1E293B))),
              ],
            ),
          ),
        ],
      ),
    );
  }

  Widget _buildQuickActionSettings(BuildContext context) {
    return Container(
      decoration: BoxDecoration(
        color: Colors.white,
        borderRadius: BorderRadius.circular(18.r),
        border: Border.all(color: const Color(0xFFE2E8F0)),
      ),
      child: Column(
        children: [
          if (!state.hasApiSession || state.isSuperAdmin) ...[
            _menuTile(Icons.swap_horiz_rounded, 'Switch Institution Branch', () => state.navigate('institution-select')),
            const Divider(height: 1, color: Color(0xFFF1F5F9)),
          ],
          _menuTile(Icons.bar_chart_rounded, 'Reports & Analytics', () => state.navigate('reports')),
          const Divider(height: 1, color: Color(0xFFF1F5F9)),
          _menuTile(Icons.event_available_rounded, 'Attendance Overview', () => state.navigate('attendance')),
          const Divider(height: 1, color: Color(0xFFF1F5F9)),
          _menuTile(Icons.support_agent_rounded, 'Help & Support', () => state.navigate('support')),
        ],
      ),
    );
  }

  Widget _menuTile(IconData icon, String title, VoidCallback onTap) {
    return ListTile(
      leading: Icon(icon, color: const Color(0xFF1D4ED8), size: 20.sp),
      title: Text(title, style: GoogleFonts.inter(fontSize: 12.5.sp, fontWeight: FontWeight.w700, color: const Color(0xFF1E293B))),
      trailing: const Icon(Icons.chevron_right_rounded, color: Color(0xFF94A3B8), size: 20),
      onTap: () {
        HapticFeedback.lightImpact();
        onTap();
      },
    );
  }

  Widget _buildLogoutButton(BuildContext context) {
    return SizedBox(
      width: double.infinity,
      child: OutlinedButton.icon(
        style: OutlinedButton.styleFrom(
          padding: EdgeInsets.symmetric(vertical: 13.h),
          side: const BorderSide(color: Color(0xFFFCA5A5)),
          shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(14.r)),
        ),
        onPressed: () {
          HapticFeedback.lightImpact();
          state.logout();
        },
        icon: const Icon(Icons.logout_rounded, color: Color(0xFFDC2626), size: 20),
        label: Text('Sign Out from Admin Panel', style: GoogleFonts.inter(fontSize: 13.5.sp, fontWeight: FontWeight.w800, color: const Color(0xFFDC2626))),
      ),
    );
  }
}
