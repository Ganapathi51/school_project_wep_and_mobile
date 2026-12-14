import 'dart:math' as math;
import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:flutter_animate/flutter_animate.dart';
import 'package:flutter_screenutil/flutter_screenutil.dart';
import 'package:google_fonts/google_fonts.dart';
import '../../data/mock_data.dart';
import '../../models/models.dart';
import '../../state/app_state.dart';
import '../../widgets/bouncy_touch_card.dart';

class InstitutionSelectScreen extends StatefulWidget {
  final AppState state;

  const InstitutionSelectScreen({super.key, required this.state});

  @override
  State<InstitutionSelectScreen> createState() => _InstitutionSelectScreenState();
}

class _InstitutionSelectScreenState extends State<InstitutionSelectScreen> {
  late String _selectedId;

  @override
  void initState() {
    super.initState();
    _selectedId = widget.state.selectedInstitution.id;
  }

  void _onSelectInstitution(Institution institution) {
    HapticFeedback.selectionClick();
    setState(() {
      _selectedId = institution.id;
    });
  }

  void _handleContinue() {
    HapticFeedback.mediumImpact();
    final chosen = mockInstitutions.firstWhere(
      (inst) => inst.id == _selectedId,
      orElse: () => mockInstitutions[0],
    );

    widget.state.setSelectedInstitution(chosen);

    // If authenticated, navigate to dashboard according to role
    if (widget.state.isAuthenticated) {
      if (widget.state.currentRole == UserRole.teacher) {
        widget.state.navigate('overview');
      } else {
        widget.state.navigate('dashboard');
      }
    } else {
      // Direct transition to the Common Unified Login screen for this institution
      widget.state.navigate('login');
    }
  }

  @override
  Widget build(BuildContext context) {
    final bottomInset = MediaQuery.of(context).padding.bottom;

    return AnnotatedRegion<SystemUiOverlayStyle>(
      value: const SystemUiOverlayStyle(
        statusBarColor: Colors.transparent,
        statusBarIconBrightness: Brightness.light,
        statusBarBrightness: Brightness.dark,
        systemNavigationBarColor: Colors.white,
        systemNavigationBarDividerColor: Colors.transparent,
        systemNavigationBarIconBrightness: Brightness.dark,
        systemStatusBarContrastEnforced: false,
        systemNavigationBarContrastEnforced: false,
      ),
      child: Scaffold(
        backgroundColor: const Color(0xFF0F172A),
        body: LayoutBuilder(
          builder: (context, constraints) {
            return SingleChildScrollView(
              physics: const ClampingScrollPhysics(),
              child: ConstrainedBox(
                constraints: BoxConstraints(
                  minHeight: constraints.maxHeight,
                ),
                child: IntrinsicHeight(
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.stretch,
                    children: [
                      // 1. Executive Midnight Navy & Royal Sapphire Header
                      _buildHeader(context),

                      // 2. White Card Container with Institution Tiles
                      Expanded(
                        child: Container(
                          width: double.infinity,
                          decoration: const BoxDecoration(
                            color: Colors.white,
                            borderRadius: BorderRadius.only(
                              topLeft: Radius.circular(32),
                              topRight: Radius.circular(32),
                            ),
                            boxShadow: [
                              BoxShadow(
                                color: Color(0x1A0F172A),
                                blurRadius: 20,
                                offset: Offset(0, -6),
                              ),
                            ],
                          ),
                          padding: EdgeInsets.fromLTRB(
                            20.w,
                            24.h,
                            20.w,
                            math.max(24.h, bottomInset + 16.h),
                          ),
                          child: Column(
                            crossAxisAlignment: CrossAxisAlignment.start,
                            children: [
                              // Title & Subtitle
                              Text(
                                'Select Institution',
                                style: GoogleFonts.inter(
                                  fontSize: 22.sp,
                                  fontWeight: FontWeight.w900,
                                  color: const Color(0xFF0F172A),
                                  letterSpacing: -0.3,
                                ),
                              ).animate().fadeIn(duration: 350.ms).slideX(begin: -0.05, end: 0),
                              SizedBox(height: 4.h),
                              Text(
                                'Choose an institution to manage',
                                style: GoogleFonts.inter(
                                  fontSize: 13.5.sp,
                                  fontWeight: FontWeight.w500,
                                  color: const Color(0xFF64748B),
                                ),
                              ).animate().fadeIn(duration: 350.ms, delay: 50.ms),
                              SizedBox(height: 18.h),

                              // Institution 1: JH SCHOOL (CBSE & Matriculation)
                              _buildInstitutionTile(
                                institution: mockInstitutions[0],
                                badgeLabel: 'PRIMARY & CBSE',
                                themeColor: const Color(0xFF1D4ED8),
                                themeBg: const Color(0xFFEFF6FF),
                                fallbackIcon: Icons.account_balance_rounded,
                                index: 0,
                              ),
                              SizedBox(height: 12.h),

                              // Institution 2: IH INSTITUTION (Higher Secondary)
                              _buildInstitutionTile(
                                institution: mockInstitutions[1],
                                badgeLabel: 'HIGHER SECONDARY',
                                themeColor: const Color(0xFF059669),
                                themeBg: const Color(0xFFECFDF5),
                                fallbackIcon: Icons.business_rounded,
                                index: 1,
                              ),
                              SizedBox(height: 12.h),

                              // Institution 3: RAHA MADARASA (Islamic Academy)
                              _buildInstitutionTile(
                                institution: mockInstitutions[2],
                                badgeLabel: 'ISLAMIC ACADEMY',
                                themeColor: const Color(0xFF7C3AED),
                                themeBg: const Color(0xFFFAF5FF),
                                fallbackIcon: Icons.mosque_rounded,
                                index: 2,
                              ),

                              const Spacer(),
                              SizedBox(height: 20.h),

                              // Continue -> Full Width Luxury Royal Blue Button
                              BouncyTouchCard(
                                onTap: _handleContinue,
                                child: Container(
                                  width: double.infinity,
                                  height: 52.h,
                                  decoration: BoxDecoration(
                                    gradient: const LinearGradient(
                                      colors: [
                                        Color(0xFF0D5BB5),
                                        Color(0xFF1D4ED8),
                                        Color(0xFF2563EB),
                                      ],
                                      begin: Alignment.centerLeft,
                                      end: Alignment.centerRight,
                                    ),
                                    borderRadius: BorderRadius.circular(26.r),
                                    boxShadow: [
                                      BoxShadow(
                                        color: const Color(0xFF1D4ED8).withValues(alpha: 0.38),
                                        blurRadius: 16,
                                        offset: const Offset(0, 6),
                                      ),
                                    ],
                                  ),
                                  child: Center(
                                    child: Row(
                                      mainAxisAlignment: MainAxisAlignment.center,
                                      children: [
                                        Text(
                                          'Continue',
                                          style: GoogleFonts.inter(
                                            color: Colors.white,
                                            fontSize: 16.sp,
                                            fontWeight: FontWeight.w800,
                                            letterSpacing: 0.4,
                                          ),
                                        ),
                                        SizedBox(width: 8.w),
                                        const Icon(
                                          Icons.arrow_forward_rounded,
                                          color: Colors.white,
                                          size: 20,
                                        ),
                                      ],
                                    ),
                                  ),
                                ),
                              ).animate().fadeIn(duration: 400.ms, delay: 200.ms).scale(
                                    begin: const Offset(0.96, 0.96),
                                    end: const Offset(1, 1),
                                  ),
                            ],
                          ),
                        ),
                      ),
                    ],
                  ),
                ),
              ),
            );
          },
        ),
      ),
    );
  }

  /// Top Royal Blue Executive Header with Navigation & Campus Crest
  Widget _buildHeader(BuildContext context) {
    return Container(
      width: double.infinity,
      padding: EdgeInsets.fromLTRB(
        16.w,
        MediaQuery.of(context).padding.top + 8.h,
        16.w,
        24.h,
      ),
      decoration: const BoxDecoration(
        gradient: LinearGradient(
          colors: [
            Color(0xFF0F172A),
            Color(0xFF1E3A8A),
            Color(0xFF1D4ED8),
          ],
          begin: Alignment.topLeft,
          end: Alignment.bottomRight,
        ),
      ),
      child: Stack(
        clipBehavior: Clip.none,
        children: [
          // Ambient Twinkling Stars in header
          Positioned(
            top: 6.h,
            right: 20.w,
            child: Icon(Icons.auto_awesome, color: const Color(0xFFFDE047).withValues(alpha: 0.6), size: 14.sp)
                .animate(onPlay: (c) => c.repeat(reverse: true))
                .scale(begin: const Offset(0.7, 0.7), end: const Offset(1.2, 1.2), duration: 1800.ms),
          ),
          Positioned(
            bottom: 12.h,
            left: 20.w,
            child: Icon(Icons.star_rounded, color: const Color(0xFFBAE6FD).withValues(alpha: 0.5), size: 14.sp)
                .animate(onPlay: (c) => c.repeat(reverse: true))
                .fade(begin: 0.3, end: 0.9, duration: 1600.ms),
          ),

          Column(
            children: [
              // Top Navigation Row
              Row(
                mainAxisAlignment: MainAxisAlignment.spaceBetween,
                children: [
                  Flexible(
                    child: Material(
                      color: Colors.transparent,
                      child: InkWell(
                        onTap: () {
                          HapticFeedback.lightImpact();
                          widget.state.navigate('login');
                        },
                        borderRadius: BorderRadius.circular(20.r),
                        child: Container(
                          padding: EdgeInsets.symmetric(horizontal: 12.w, vertical: 6.h),
                          decoration: BoxDecoration(
                            color: Colors.white.withValues(alpha: 0.16),
                            borderRadius: BorderRadius.circular(20.r),
                            border: Border.all(
                              color: Colors.white.withValues(alpha: 0.3),
                              width: 1,
                            ),
                          ),
                          child: FittedBox(
                            fit: BoxFit.scaleDown,
                            child: Row(
                              mainAxisSize: MainAxisSize.min,
                              children: [
                                const Icon(Icons.arrow_back_ios_new_rounded, color: Colors.white, size: 13),
                                SizedBox(width: 6.w),
                                Text(
                                  'Back to Login',
                                  style: GoogleFonts.inter(
                                    color: Colors.white,
                                    fontSize: 12.sp,
                                    fontWeight: FontWeight.w700,
                                  ),
                                ),
                              ],
                            ),
                          ),
                        ),
                      ),
                    ),
                  ),
                  SizedBox(width: 8.w),
                  Container(
                    padding: EdgeInsets.symmetric(horizontal: 10.w, vertical: 5.h),
                    decoration: BoxDecoration(
                      color: Colors.white.withValues(alpha: 0.16),
                      borderRadius: BorderRadius.circular(12.r),
                      border: Border.all(color: Colors.white.withValues(alpha: 0.25)),
                    ),
                    child: Row(
                      mainAxisSize: MainAxisSize.min,
                      children: [
                        const Icon(Icons.hub_rounded, color: Color(0xFFBAE6FD), size: 14),
                        SizedBox(width: 5.w),
                        Text(
                          'Multi-Campus Hub',
                          style: GoogleFonts.inter(
                            color: Colors.white,
                            fontSize: 11.sp,
                            fontWeight: FontWeight.w700,
                          ),
                        ),
                      ],
                    ),
                  ),
                ],
              ),
              SizedBox(height: 16.h),

              // Centered Executive Campus Seal Icon with Glowing Halo
              Center(
                child: Container(
                  width: 70.w,
                  height: 70.w,
                  decoration: BoxDecoration(
                    color: Colors.white.withValues(alpha: 0.15),
                    shape: BoxShape.circle,
                    border: Border.all(
                      color: Colors.white.withValues(alpha: 0.35),
                      width: 2,
                    ),
                    boxShadow: [
                      BoxShadow(
                        color: Colors.black.withValues(alpha: 0.2),
                        blurRadius: 18,
                        offset: const Offset(0, 6),
                      ),
                      BoxShadow(
                        color: const Color(0xFF38BDF8).withValues(alpha: 0.35),
                        blurRadius: 14,
                        spreadRadius: 2,
                      ),
                    ],
                  ),
                  child: Center(
                    child: Icon(
                      Icons.account_balance_rounded,
                      color: Colors.white,
                      size: 34.sp,
                    ),
                  ),
                ).animate(onPlay: (c) => c.repeat(reverse: true)).moveY(
                      begin: -4,
                      end: 4,
                      duration: 2500.ms,
                      curve: Curves.easeInOut,
                    ),
              ),

              SizedBox(height: 10.h),

              // Header Branding
              Text(
                'Educational Group Portal',
                style: GoogleFonts.inter(
                  color: Colors.white,
                  fontSize: 17.5.sp,
                  fontWeight: FontWeight.w900,
                  letterSpacing: 0.4,
                ),
              ),
              SizedBox(height: 3.h),
              Text(
                'Select your academy to access ERP & academic portal',
                textAlign: TextAlign.center,
                style: GoogleFonts.inter(
                  color: const Color(0xFFBAE6FD),
                  fontSize: 11.5.sp,
                  fontWeight: FontWeight.w500,
                ),
              ),
            ],
          ),
        ],
      ),
    );
  }

  /// Individual Institution Card Tile with Checkmark Selection Badge & Professional ERP Styling
  Widget _buildInstitutionTile({
    required Institution institution,
    required String badgeLabel,
    required Color themeColor,
    required Color themeBg,
    required IconData fallbackIcon,
    int index = 0,
  }) {
    final isSelected = _selectedId == institution.id;
    final isJHSchool = institution.id == 'jh-school';

    return BouncyTouchCard(
      onTap: () => _onSelectInstitution(institution),
      child: AnimatedContainer(
        duration: const Duration(milliseconds: 240),
        curve: Curves.easeOutCubic,
        padding: EdgeInsets.symmetric(horizontal: 14.w, vertical: 12.h),
        decoration: BoxDecoration(
          color: isSelected ? themeBg : Colors.white,
          borderRadius: BorderRadius.circular(18.r),
          border: Border.all(
            color: isSelected ? themeColor : const Color(0xFFE2E8F0),
            width: isSelected ? 2.0 : 1.1,
          ),
          boxShadow: [
            BoxShadow(
              color: isSelected
                  ? themeColor.withValues(alpha: 0.18)
                  : const Color(0xFF0F172A).withValues(alpha: 0.04),
              blurRadius: isSelected ? 12 : 6,
              offset: isSelected ? const Offset(0, 4) : const Offset(0, 2),
            ),
          ],
        ),
        child: Row(
          children: [
            // Institution Logo Container
            Container(
              width: 50.w,
              height: 50.w,
              decoration: BoxDecoration(
                color: isJHSchool ? Colors.white : themeColor.withValues(alpha: 0.12),
                shape: BoxShape.circle,
                border: Border.all(
                  color: isSelected ? themeColor : const Color(0xFFE2E8F0),
                  width: 1.5,
                ),
                boxShadow: [
                  BoxShadow(
                    color: themeColor.withValues(alpha: isSelected ? 0.2 : 0.06),
                    blurRadius: 8,
                    offset: const Offset(0, 2),
                  ),
                ],
              ),
              child: Center(
                child: isJHSchool
                    ? ClipOval(
                        child: Padding(
                          padding: EdgeInsets.all(4.r),
                          child: Image.asset(
                            'assets/images/logo.png',
                            fit: BoxFit.contain,
                            errorBuilder: (ctx, err, stack) => Icon(
                              fallbackIcon,
                              color: themeColor,
                              size: 26.sp,
                            ),
                          ),
                        ),
                      )
                    : Icon(
                        fallbackIcon,
                        color: themeColor,
                        size: 24.sp,
                      ),
              ),
            ),
            SizedBox(width: 12.w),

            // Institution Details
            Expanded(
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Row(
                    children: [
                      Flexible(
                        child: Text(
                          institution.name,
                          style: GoogleFonts.inter(
                            fontSize: 15.5.sp,
                            fontWeight: FontWeight.w900,
                            color: isSelected ? const Color(0xFF0F172A) : const Color(0xFF1E293B),
                            letterSpacing: 0.2,
                          ),
                        ),
                      ),
                      SizedBox(width: 6.w),
                      Container(
                        padding: EdgeInsets.symmetric(horizontal: 6.w, vertical: 1.5.h),
                        decoration: BoxDecoration(
                          color: isSelected ? themeColor : const Color(0xFFF1F5F9),
                          borderRadius: BorderRadius.circular(6.r),
                        ),
                        child: Text(
                          badgeLabel,
                          style: GoogleFonts.inter(
                            color: isSelected ? Colors.white : const Color(0xFF64748B),
                            fontSize: 8.5.sp,
                            fontWeight: FontWeight.w800,
                            letterSpacing: 0.3,
                          ),
                        ),
                      ),
                    ],
                  ),
                  SizedBox(height: 3.h),
                  Text(
                    institution.subtitle,
                    maxLines: 1,
                    overflow: TextOverflow.ellipsis,
                    style: GoogleFonts.inter(
                      fontSize: 11.5.sp,
                      fontWeight: FontWeight.w600,
                      color: isSelected ? themeColor.withValues(alpha: 0.9) : const Color(0xFF64748B),
                    ),
                  ),
                  SizedBox(height: 2.h),
                  Row(
                    children: [
                      Icon(
                        Icons.location_on_outlined,
                        size: 12.sp,
                        color: const Color(0xFF94A3B8),
                      ),
                      SizedBox(width: 3.w),
                      Expanded(
                        child: Text(
                          institution.location,
                          maxLines: 1,
                          overflow: TextOverflow.ellipsis,
                          style: GoogleFonts.inter(
                            fontSize: 10.5.sp,
                            color: const Color(0xFF94A3B8),
                            fontWeight: FontWeight.w500,
                          ),
                        ),
                      ),
                    ],
                  ),
                ],
              ),
            ),

            SizedBox(width: 8.w),

            // Selection Radio / Checkmark Badge
            AnimatedContainer(
              duration: const Duration(milliseconds: 200),
              width: 24.w,
              height: 24.w,
              decoration: BoxDecoration(
                color: isSelected ? themeColor : Colors.white,
                shape: BoxShape.circle,
                border: Border.all(
                  color: isSelected ? themeColor : const Color(0xFFCBD5E1),
                  width: 2.0,
                ),
                boxShadow: isSelected
                    ? [
                        BoxShadow(
                          color: themeColor.withValues(alpha: 0.35),
                          blurRadius: 6,
                          offset: const Offset(0, 2),
                        ),
                      ]
                    : null,
              ),
              child: isSelected
                  ? const Center(
                      child: Icon(
                        Icons.check_rounded,
                        color: Colors.white,
                        size: 15,
                      ),
                    )
                  : null,
            ),
          ],
        ),
      ),
    ).animate().fadeIn(duration: 350.ms, delay: (80 * index).ms).slideY(
          begin: 0.08,
          end: 0,
          curve: Curves.easeOutCubic,
        );
  }
}
