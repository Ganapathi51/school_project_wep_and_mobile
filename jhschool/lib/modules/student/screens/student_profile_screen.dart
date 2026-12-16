import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:flutter_animate/flutter_animate.dart';
import 'package:flutter_screenutil/flutter_screenutil.dart';
import 'package:google_fonts/google_fonts.dart';
import 'package:jhschool/models/models.dart';
import 'package:jhschool/state/app_state.dart';
import 'package:jhschool/widgets/notification_sheet.dart';
import 'package:jhschool/widgets/student_details_popup.dart';

class StudentProfileScreen extends StatefulWidget {
  final AppState? state;

  const StudentProfileScreen({super.key, this.state});

  @override
  State<StudentProfileScreen> createState() => _StudentProfileScreenState();
}

class _StudentProfileScreenState extends State<StudentProfileScreen> {
  String? _uploadedMarkSheet;
  String? _uploadedCertificate;
  StudentProfile? _liveProfile;

  @override
  void initState() {
    super.initState();
    if (widget.state?.hasApiSession == true &&
        widget.state?.currentRole == UserRole.student) {
      _loadProfile();
    }
  }

  Future<void> _loadProfile() async {
    final state = widget.state;
    if (state == null) return;
    try {
      final profile = await state.studentService.fetchMyProfile(
        state.authUser?.studentId,
      );
      if (profile != null && mounted) {
        setState(() => _liveProfile = profile);
      }
    } catch (_) {}
  }

  void _handleUpload(String type) {
    HapticFeedback.lightImpact();
    showModalBottomSheet(
      context: context,
      backgroundColor: Colors.white,
      shape: RoundedRectangleBorder(
        borderRadius: BorderRadius.vertical(top: Radius.circular(24.r)),
      ),
      builder: (ctx) => SafeArea(
        child: Padding(
          padding: EdgeInsets.symmetric(vertical: 16.h, horizontal: 20.w),
          child: Column(
            mainAxisSize: MainAxisSize.min,
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Center(
                child: Container(
                  width: 40.w,
                  height: 4.h,
                  decoration: BoxDecoration(
                    color: const Color(0xFFCBD5E1),
                    borderRadius: BorderRadius.circular(10.r),
                  ),
                ),
              ),
              SizedBox(height: 16.h),
              Text(
                'Upload $type',
                style: GoogleFonts.inter(
                  fontSize: 17.sp,
                  fontWeight: FontWeight.w800,
                  color: const Color(0xFF0F172A),
                ),
              ),
              SizedBox(height: 6.h),
              Text(
                'Select document format (PDF, JPG, PNG - Max 5 MB)',
                style: GoogleFonts.inter(
                  fontSize: 12.sp,
                  color: const Color(0xFF64748B),
                ),
              ),
              SizedBox(height: 16.h),
              ListTile(
                contentPadding: EdgeInsets.zero,
                leading: Container(
                  padding: EdgeInsets.all(8.w),
                  decoration: BoxDecoration(
                    color: const Color(0xFFFEE2E2),
                    borderRadius: BorderRadius.circular(10.r),
                  ),
                  child: Icon(Icons.picture_as_pdf_rounded,
                      color: const Color(0xFFEF4444), size: 20.sp),
                ),
                title: Text(
                  'Choose PDF Document',
                  style: GoogleFonts.inter(
                    fontSize: 14.5.sp,
                    fontWeight: FontWeight.w700,
                  ),
                ),
                subtitle: const Text('From internal storage or cloud'),
                onTap: () {
                  Navigator.pop(ctx);
                  setState(() {
                    if (type == 'Mark Sheet') {
                      _uploadedMarkSheet = 'marksheet_term2_fazullah.pdf';
                    } else {
                      _uploadedCertificate = 'sports_merit_cert.pdf';
                    }
                  });
                  _showSuccessSnackBar('$type uploaded successfully!');
                },
              ),
              ListTile(
                contentPadding: EdgeInsets.zero,
                leading: Container(
                  padding: EdgeInsets.all(8.w),
                  decoration: BoxDecoration(
                    color: const Color(0xFFDBEAFE),
                    borderRadius: BorderRadius.circular(10.r),
                  ),
                  child: Icon(Icons.image_rounded,
                      color: const Color(0xFF1D4ED8), size: 20.sp),
                ),
                title: Text(
                  'Choose from Gallery (JPG / PNG)',
                  style: GoogleFonts.inter(
                    fontSize: 14.5.sp,
                    fontWeight: FontWeight.w700,
                  ),
                ),
                subtitle: const Text('Select photo from gallery'),
                onTap: () {
                  Navigator.pop(ctx);
                  setState(() {
                    if (type == 'Mark Sheet') {
                      _uploadedMarkSheet = 'marksheet_scan.jpg';
                    } else {
                      _uploadedCertificate = 'award_scan.png';
                    }
                  });
                  _showSuccessSnackBar('$type image uploaded successfully!');
                },
              ),
              ListTile(
                contentPadding: EdgeInsets.zero,
                leading: Container(
                  padding: EdgeInsets.all(8.w),
                  decoration: BoxDecoration(
                    color: const Color(0xFFDCFCE7),
                    borderRadius: BorderRadius.circular(10.r),
                  ),
                  child: Icon(Icons.camera_alt_rounded,
                      color: const Color(0xFF16A34A), size: 20.sp),
                ),
                title: Text(
                  'Take Photo with Camera',
                  style: GoogleFonts.inter(
                    fontSize: 14.5.sp,
                    fontWeight: FontWeight.w700,
                  ),
                ),
                subtitle: const Text('Capture document directly'),
                onTap: () {
                  Navigator.pop(ctx);
                  setState(() {
                    if (type == 'Mark Sheet') {
                      _uploadedMarkSheet = 'camera_marksheet.jpg';
                    } else {
                      _uploadedCertificate = 'camera_certificate.jpg';
                    }
                  });
                  _showSuccessSnackBar('$type photo captured and attached!');
                },
              ),
            ],
          ),
        ),
      ),
    );
  }

  void _showSuccessSnackBar(String msg) {
    HapticFeedback.mediumImpact();
    ScaffoldMessenger.of(context).showSnackBar(
      SnackBar(
        content: Text(msg),
        behavior: SnackBarBehavior.floating,
        backgroundColor: const Color(0xFF16A34A),
      ),
    );
  }

  void _handleLogout() {
    showDialog(
      context: context,
      builder: (ctx) => AlertDialog(
        shape:
            RoundedRectangleBorder(borderRadius: BorderRadius.circular(20.r)),
        title: Text(
          'Confirm Logout',
          style: GoogleFonts.inter(
              fontWeight: FontWeight.w800, fontSize: 18.sp),
        ),
        content: Text(
          'Are you sure you want to sign out from Fazullah\'s profile?',
          style: GoogleFonts.inter(
              fontSize: 13.5.sp, color: const Color(0xFF64748B)),
        ),
        actions: [
          TextButton(
            onPressed: () => Navigator.of(ctx).pop(),
            child: Text(
              'Cancel',
              style: GoogleFonts.inter(
                fontWeight: FontWeight.w700,
                color: const Color(0xFF64748B),
              ),
            ),
          ),
          ElevatedButton(
            style: ElevatedButton.styleFrom(
              backgroundColor: const Color(0xFFEF4444),
              foregroundColor: Colors.white,
              shape: RoundedRectangleBorder(
                  borderRadius: BorderRadius.circular(12.r)),
              elevation: 0,
            ),
            onPressed: () {
              Navigator.of(ctx).pop();
              widget.state?.logout();
            },
            child: Text(
              'Logout',
              style: GoogleFonts.inter(fontWeight: FontWeight.w800),
            ),
          ),
        ],
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    return AnnotatedRegion<SystemUiOverlayStyle>(
      value: SystemUiOverlayStyle.light,
      child: Scaffold(
        backgroundColor: const Color(0xFFF1F5F9),
        body: Column(
          children: [
            // Top Royal Blue Wave Header
            _buildHeroHeader(),

            // Screen Content
            Expanded(
              child: ListView(
                padding: EdgeInsets.fromLTRB(16.w, 14.h, 16.w, 24.h),
                children: [
                  // 1. Student Profile Hero Card (Fazullah)
                  _buildProfileHeroCard(),

                  SizedBox(height: 16.h),

                  // 2. Subjects & Overall Progress Card
                  _buildSubjectsProgressCard(),

                  SizedBox(height: 16.h),

                  // 3. Homework Notification Sound Preference Card
                  if (widget.state != null) ...[
                    _buildNotificationSoundCard(),
                    SizedBox(height: 16.h),
                  ],

                  // 4. Mark Upload Card
                  _buildMarkUploadCard(),

                  SizedBox(height: 20.h),

                  // Logout / Sign Out Tile
                  Center(
                    child: Column(
                      mainAxisSize: MainAxisSize.min,
                      children: [
                        if (widget.state != null)
                          Padding(
                            padding: EdgeInsets.only(bottom: 10.h),
                            child: OutlinedButton.icon(
                              style: OutlinedButton.styleFrom(
                                side: const BorderSide(color: Color(0xFF1D4ED8)),
                                foregroundColor: const Color(0xFF1D4ED8),
                                padding: EdgeInsets.symmetric(horizontal: 18.w, vertical: 10.h),
                                shape: RoundedRectangleBorder(
                                  borderRadius: BorderRadius.circular(14.r),
                                ),
                              ),
                              onPressed: () {
                                final st = widget.state!;
                                final sid = _liveProfile?.id ?? st.authUser?.studentId ?? '';
                                showStudentDetailsPopup(
                                  context,
                                  initialName: _liveProfile?.name ?? 'Student Details',
                                  loadDetails: () => st.studentService.fetchStudentFullDetails(sid),
                                );
                              },
                              icon: const Icon(Icons.badge_outlined, size: 18),
                              label: Text(
                                'View Full Student Details Popup',
                                style: GoogleFonts.inter(
                                  fontSize: 13.sp,
                                  fontWeight: FontWeight.w700,
                                ),
                              ),
                            ),
                          ),
                        TextButton.icon(
                          style: TextButton.styleFrom(
                            foregroundColor: const Color(0xFFEF4444),
                            padding: EdgeInsets.symmetric(
                                horizontal: 20.w, vertical: 10.h),
                            shape: RoundedRectangleBorder(
                              borderRadius: BorderRadius.circular(14.r),
                            ),
                          ),
                          onPressed: _handleLogout,
                          icon: const Icon(Icons.logout_rounded, size: 18),
                          label: Text(
                            'Logout from Profile',
                            style: GoogleFonts.inter(
                              fontSize: 13.5.sp,
                              fontWeight: FontWeight.w700,
                            ),
                          ),
                        ),
                      ],
                    ),
                  ),
                ],
              ),
            ),
          ],
        ),
      ),
    );
  }

  // -------------------------------------------------------------
  // TOP ROYAL BLUE HEADER (JH SCHOOL)
  // -------------------------------------------------------------
  Widget _buildHeroHeader() {
    return Container(
      decoration: const BoxDecoration(
        gradient: LinearGradient(
          colors: [
            Color(0xFF0D5BB5),
            Color(0xFF1D4ED8),
            Color(0xFF2563EB),
          ],
          begin: Alignment.topLeft,
          end: Alignment.bottomRight,
        ),
      ),
      child: SafeArea(
        bottom: false,
        child: Padding(
          padding: EdgeInsets.fromLTRB(16.w, 8.h, 16.w, 14.h),
          child: Row(
            mainAxisAlignment: MainAxisAlignment.spaceBetween,
            children: [
              // Left: Hamburger Menu
              Material(
                color: Colors.transparent,
                child: InkWell(
                  onTap: () {
                    HapticFeedback.lightImpact();
                    Scaffold.of(context).openDrawer();
                  },
                  borderRadius: BorderRadius.circular(10.r),
                  child: Padding(
                    padding: EdgeInsets.all(4.w),
                    child: Icon(Icons.menu_rounded,
                        color: Colors.white, size: 26.sp),
                  ),
                ),
              ),

              // Center: School Crest & Name
              Row(
                mainAxisSize: MainAxisSize.min,
                children: [
                  ClipOval(
                    child: Image.asset(
                      'assets/images/logo.png',
                      width: 22.sp,
                      height: 22.sp,
                      fit: BoxFit.contain,
                      errorBuilder: (_, _, _) => Icon(
                        Icons.account_balance_rounded,
                        color: Colors.white,
                        size: 22.sp,
                      ),
                    ),
                  ),
                  SizedBox(width: 8.w),
                  Text(
                    widget.state?.selectedInstitution.name ?? 'JH SCHOOL',
                    style: GoogleFonts.inter(
                      color: Colors.white,
                      fontSize: 18.sp,
                      fontWeight: FontWeight.w900,
                      letterSpacing: 0.5,
                    ),
                  ),
                ],
              ),

              // Right: Notification Bell with Red Dot
              Material(
                color: Colors.transparent,
                child: InkWell(
                  onTap: () {
                    HapticFeedback.lightImpact();
                    if (widget.state != null) {
                      showModalBottomSheet(
                        context: context,
                        isScrollControlled: true,
                        backgroundColor: Colors.transparent,
                        builder: (ctx) =>
                            NotificationSheet(state: widget.state!),
                      );
                    }
                  },
                  borderRadius: BorderRadius.circular(10.r),
                  child: Padding(
                    padding: EdgeInsets.all(4.w),
                    child: Stack(
                      clipBehavior: Clip.none,
                      children: [
                        Icon(Icons.notifications_rounded,
                            color: Colors.white, size: 26.sp),
                        Positioned(
                          top: 1,
                          right: 1,
                          child: Container(
                            width: 9.w,
                            height: 9.w,
                            decoration: BoxDecoration(
                              color: const Color(0xFFEF4444),
                              shape: BoxShape.circle,
                              border:
                                  Border.all(color: Colors.white, width: 1.5),
                            ),
                          ),
                        ),
                      ],
                    ),
                  ),
                ),
              ),
            ],
          ),
        ),
      ),
    );
  }

  // -------------------------------------------------------------
  // 1. FAZULLAH PROFILE HERO CARD
  // -------------------------------------------------------------
  Widget _buildProfileHeroCard() {
    return Container(
      padding: EdgeInsets.all(16.w),
      decoration: BoxDecoration(
        color: Colors.white,
        borderRadius: BorderRadius.circular(24.r),
        border: Border.all(color: const Color(0xFFE2E8F0)),
        boxShadow: const [
          BoxShadow(
            color: Colors.black12,
            blurRadius: 6,
            offset: Offset(0, 2),
          ),
        ],
      ),
      child: Row(
        crossAxisAlignment: CrossAxisAlignment.center,
        children: [
          // Left: 3D Cute Boy Student Avatar (Fazullah)
          Container(
            width: 84.w,
            height: 84.w,
            decoration: BoxDecoration(
              shape: BoxShape.circle,
              color: const Color(0xFFDBEAFE),
              border: Border.all(color: Colors.white, width: 3),
              boxShadow: const [
                BoxShadow(
                  color: Colors.black12,
                  blurRadius: 8,
                  offset: Offset(0, 3),
                ),
              ],
            ),
            child: ClipOval(
              child: Image.asset(
                'assets/images/student_avatar.png',
                fit: BoxFit.cover,
                errorBuilder: (context, error, stackTrace) {
                  return Image.asset(
                    'assets/images/icons/student_avatar.png',
                    fit: BoxFit.cover,
                    errorBuilder: (ctx, err, st) {
                      return Icon(
                        Icons.face_rounded,
                        size: 54.sp,
                        color: const Color(0xFF1D4ED8),
                      );
                    },
                  );
                },
              ),
            ),
          ),

          SizedBox(width: 16.w),

          // Right: Info Column
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                // Name: Fazullah or live profile name
                Text(
                  _liveProfile?.name ??
                      (widget.state?.hasApiSession == true
                          ? widget.state?.authUser?.displayName ?? 'Fazullah'
                          : 'Fazullah'),
                  style: GoogleFonts.inter(
                    fontSize: 22.sp,
                    fontWeight: FontWeight.w900,
                    color: const Color(0xFF0F172A),
                    letterSpacing: 0.3,
                  ),
                ),

                SizedBox(height: 8.h),

                // Class & Section
                FittedBox(
                  fit: BoxFit.scaleDown,
                  alignment: Alignment.centerLeft,
                  child: Row(
                    children: [
                      Icon(Icons.school_rounded,
                          color: const Color(0xFF0F172A), size: 16.sp),
                      SizedBox(width: 8.w),
                      Text(
                        _liveProfile != null
                            ? '${_liveProfile!.className} - ${_liveProfile!.section}'
                            : 'UKG - ZAHRA',
                        style: GoogleFonts.inter(
                          fontSize: 13.5.sp,
                          fontWeight: FontWeight.w800,
                          color: const Color(0xFF0F172A),
                        ),
                      ),
                    ],
                  ),
                ),

                SizedBox(height: 5.h),

                // ID : 123456
                FittedBox(
                  fit: BoxFit.scaleDown,
                  alignment: Alignment.centerLeft,
                  child: Row(
                    children: [
                      Icon(Icons.badge_rounded,
                          color: const Color(0xFF0F172A), size: 16.sp),
                      SizedBox(width: 8.w),
                      Text(
                        _liveProfile != null
                            ? 'ID : ${_liveProfile!.registerNo}'
                            : 'ID : 123456',
                        style: GoogleFonts.inter(
                          fontSize: 13.5.sp,
                          fontWeight: FontWeight.w700,
                          color: const Color(0xFF0F172A),
                        ),
                      ),
                    ],
                  ),
                ),

                SizedBox(height: 5.h),

                // JH School
                FittedBox(
                  fit: BoxFit.scaleDown,
                  alignment: Alignment.centerLeft,
                  child: Row(
                    children: [
                      Icon(Icons.account_balance_rounded,
                          color: const Color(0xFF0F172A), size: 16.sp),
                      SizedBox(width: 8.w),
                      Text(
                        _liveProfile != null
                            ? _liveProfile!.branch
                            : 'JH School',
                        style: GoogleFonts.inter(
                          fontSize: 13.5.sp,
                          fontWeight: FontWeight.w700,
                          color: const Color(0xFF0F172A),
                        ),
                      ),
                    ],
                  ),
                ),
              ],
            ),
          ),
        ],
      ),
    ).animate().fadeIn(duration: 220.ms);
  }

  // -------------------------------------------------------------
  // 2. SUBJECTS & OVERALL PROGRESS CARD
  // -------------------------------------------------------------
  Widget _buildSubjectsProgressCard() {
    return Container(
      padding: EdgeInsets.all(16.w),
      decoration: BoxDecoration(
        color: Colors.white,
        borderRadius: BorderRadius.circular(24.r),
        border: Border.all(color: const Color(0xFFE2E8F0)),
        boxShadow: const [
          BoxShadow(
            color: Colors.black12,
            blurRadius: 6,
            offset: Offset(0, 2),
          ),
        ],
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          // Header: Subjects (Left) & Overall Progress (Right)
          FittedBox(
            fit: BoxFit.scaleDown,
            child: Row(
              mainAxisAlignment: MainAxisAlignment.spaceBetween,
              children: [
                Row(
                  children: [
                    Icon(Icons.menu_book_rounded,
                        color: const Color(0xFF1D4ED8), size: 22.sp),
                    SizedBox(width: 8.w),
                    Text(
                      'Subjects',
                      style: GoogleFonts.inter(
                        fontSize: 17.sp,
                        fontWeight: FontWeight.w800,
                        color: const Color(0xFF0F172A),
                      ),
                    ),
                  ],
                ),
                SizedBox(width: 32.w),
                Text(
                  'Overall Progress',
                  style: GoogleFonts.inter(
                    fontSize: 12.5.sp,
                    fontWeight: FontWeight.w500,
                    color: const Color(0xFF64748B),
                  ),
                ),
              ],
            ),
          ),

          SizedBox(height: 16.h),

          // Content Row: Circular Ring Progress (Left) & Subjects Bars (Right)
          Row(
            crossAxisAlignment: CrossAxisAlignment.center,
            children: [
              // Circular Donut Progress Ring (78% Average)
              SizedBox(
                width: 90.w,
                height: 90.w,
                child: Stack(
                  alignment: Alignment.center,
                  children: [
                    SizedBox(
                      width: 82.w,
                      height: 82.w,
                      child: CircularProgressIndicator(
                        value: 0.78,
                        strokeWidth: 8.w,
                        backgroundColor: const Color(0xFFE0F2FE),
                        valueColor: const AlwaysStoppedAnimation<Color>(
                          Color(0xFF0284C7),
                        ),
                        strokeCap: StrokeCap.round,
                      ),
                    ),
                    Column(
                      mainAxisSize: MainAxisSize.min,
                      children: [
                        Text(
                          '78%',
                          style: GoogleFonts.inter(
                            fontSize: 18.sp,
                            fontWeight: FontWeight.w900,
                            color: const Color(0xFF0F172A),
                          ),
                        ),
                        Text(
                          'Average',
                          style: GoogleFonts.inter(
                            fontSize: 10.5.sp,
                            fontWeight: FontWeight.w600,
                            color: const Color(0xFF64748B),
                          ),
                        ),
                      ],
                    ),
                  ],
                ),
              ),

              SizedBox(width: 16.w),

              // Subject Progress Bars (Arabic 82% & Islamic Studies 90%)
              Expanded(
                child: Column(
                  children: [
                    // Arabic 82%
                    _buildSubjectProgressBar(
                      icon: Icons.auto_stories_rounded,
                      iconColor: const Color(0xFFF59E0B),
                      subject: 'Arabic',
                      percentage: '82%',
                      progress: 0.82,
                    ),

                    SizedBox(height: 14.h),

                    // Islamic Studies 90%
                    _buildSubjectProgressBar(
                      icon: Icons.auto_stories_rounded,
                      iconColor: const Color(0xFF9333EA),
                      subject: 'Islamic Studies',
                      percentage: '90%',
                      progress: 0.90,
                    ),
                  ],
                ),
              ),
            ],
          ),
        ],
      ),
    ).animate().fadeIn(duration: 240.ms);
  }

  Widget _buildSubjectProgressBar({
    required IconData icon,
    required Color iconColor,
    required String subject,
    required String percentage,
    required double progress,
  }) {
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Row(
          children: [
            Icon(icon, color: iconColor, size: 16.sp),
            SizedBox(width: 6.w),
            Expanded(
              child: Text(
                subject,
                maxLines: 1,
                overflow: TextOverflow.ellipsis,
                style: GoogleFonts.inter(
                  fontSize: 13.sp,
                  fontWeight: FontWeight.w700,
                  color: const Color(0xFF0F172A),
                ),
              ),
            ),
          ],
        ),
        SizedBox(height: 6.h),
        Row(
          children: [
            Expanded(
              child: ClipRRect(
                borderRadius: BorderRadius.circular(10.r),
                child: LinearProgressIndicator(
                  value: progress,
                  minHeight: 7.h,
                  backgroundColor: const Color(0xFFE2E8F0),
                  valueColor: const AlwaysStoppedAnimation<Color>(
                    Color(0xFF0284C7),
                  ),
                ),
              ),
            ),
            SizedBox(width: 8.w),
            Text(
              percentage,
              style: GoogleFonts.inter(
                fontSize: 13.sp,
                fontWeight: FontWeight.w900,
                color: const Color(0xFF0F172A),
              ),
            ),
          ],
        ),
      ],
    );
  }

  // -------------------------------------------------------------
  // 3. MARK UPLOAD CARD
  // -------------------------------------------------------------
  Widget _buildMarkUploadCard() {
    return Container(
      padding: EdgeInsets.all(16.w),
      decoration: BoxDecoration(
        color: Colors.white,
        borderRadius: BorderRadius.circular(24.r),
        border: Border.all(color: const Color(0xFFE2E8F0)),
        boxShadow: const [
          BoxShadow(
            color: Colors.black12,
            blurRadius: 6,
            offset: Offset(0, 2),
          ),
        ],
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          // Header: Cloud Icon + "Mark Upload"
          Row(
            children: [
              Icon(Icons.cloud_upload_outlined,
                  color: const Color(0xFF1D4ED8), size: 24.sp),
              SizedBox(width: 8.w),
              Text(
                'Mark Upload',
                style: GoogleFonts.inter(
                  fontSize: 17.sp,
                  fontWeight: FontWeight.w800,
                  color: const Color(0xFF0F172A),
                ),
              ),
            ],
          ),
          SizedBox(height: 3.h),
          Text(
            'Upload your academic documents',
            style: GoogleFonts.inter(
              fontSize: 12.sp,
              fontWeight: FontWeight.w500,
              color: const Color(0xFF64748B),
            ),
          ),

          SizedBox(height: 14.h),

          // Upload Mark Sheet Row
          _buildUploadDocumentTile(
            icon: Icons.picture_as_pdf_rounded,
            iconColor: const Color(0xFFEF4444),
            iconBg: const Color(0xFFFEE2E2),
            title: 'Upload Mark Sheet',
            subtitle: 'PDF, JPG, PNG (Max 5 MB)',
            uploadedFile: _uploadedMarkSheet,
            onUpload: () => _handleUpload('Mark Sheet'),
          ),

          SizedBox(height: 12.h),

          // Upload Certificate Row
          _buildUploadDocumentTile(
            icon: Icons.workspace_premium_rounded,
            iconColor: const Color(0xFF10B981),
            iconBg: const Color(0xFFDCFCE7),
            title: 'Upload Certificate',
            subtitle: 'PDF, JPG, PNG (Max 5 MB)',
            uploadedFile: _uploadedCertificate,
            onUpload: () => _handleUpload('Certificate'),
          ),
        ],
      ),
    ).animate().fadeIn(duration: 260.ms);
  }

  Widget _buildNotificationSoundCard() {
    final appState = widget.state!;
    return ListenableBuilder(
      listenable: appState,
      builder: (_, _) => Container(
        padding: EdgeInsets.all(16.w),
        decoration: BoxDecoration(
          color: Colors.white,
          borderRadius: BorderRadius.circular(20.r),
          boxShadow: [
            BoxShadow(
              color: const Color(0xFF0F172A).withValues(alpha: 0.04),
              blurRadius: 6,
              offset: const Offset(0, 2),
            ),
          ],
        ),
        child: Row(
          children: [
            Container(
              width: 44.w,
              height: 44.w,
              decoration: BoxDecoration(
                color: const Color(0xFFEFF6FF),
                borderRadius: BorderRadius.circular(12.r),
              ),
              child: Icon(
                Icons.music_note_rounded,
                color: const Color(0xFF1D4ED8),
                size: 22.sp,
              ),
            ),
            SizedBox(width: 12.w),
            Expanded(
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text(
                    'Homework Alert Sound',
                    style: GoogleFonts.inter(
                      fontSize: 14.sp,
                      fontWeight: FontWeight.w800,
                      color: const Color(0xFF0F172A),
                    ),
                  ),
                  SizedBox(height: 2.h),
                  Text(
                    appState.soundSettings.displayLabel,
                    maxLines: 1,
                    overflow: TextOverflow.ellipsis,
                    style: GoogleFonts.inter(
                      fontSize: 12.sp,
                      fontWeight: FontWeight.w600,
                      color: const Color(0xFF64748B),
                    ),
                  ),
                ],
              ),
            ),
            TextButton(
              onPressed: () => appState.testNotificationSound(),
              child: Text(
                'Test',
                style: GoogleFonts.inter(fontSize: 12.sp, fontWeight: FontWeight.w700),
              ),
            ),
            OutlinedButton(
              onPressed: () => showNotificationSoundPickerSheet(context, appState),
              style: OutlinedButton.styleFrom(
                side: const BorderSide(color: Color(0xFF1D4ED8), width: 1.2),
                padding: EdgeInsets.symmetric(horizontal: 10.w, vertical: 6.h),
                shape: RoundedRectangleBorder(
                  borderRadius: BorderRadius.circular(16.r),
                ),
              ),
              child: Text(
                'Change',
                style: GoogleFonts.inter(
                  fontSize: 12.sp,
                  fontWeight: FontWeight.w800,
                  color: const Color(0xFF1D4ED8),
                ),
              ),
            ),
          ],
        ),
      ),
    );
  }

  Widget _buildUploadDocumentTile({
    required IconData icon,
    required Color iconColor,
    required Color iconBg,
    required String title,
    required String subtitle,
    required String? uploadedFile,
    required VoidCallback onUpload,
  }) {
    return Container(
      padding: EdgeInsets.symmetric(horizontal: 12.w, vertical: 12.h),
      decoration: BoxDecoration(
        color: Colors.white,
        borderRadius: BorderRadius.circular(16.r),
        border: Border.all(color: const Color(0xFFE2E8F0)),
      ),
      child: Row(
        children: [
          // Pastel Icon Box
          Container(
            width: 44.w,
            height: 44.w,
            decoration: BoxDecoration(
              color: iconBg,
              borderRadius: BorderRadius.circular(12.r),
            ),
            child: Icon(icon, color: iconColor, size: 22.sp),
          ),

          SizedBox(width: 12.w),

          // Title & Subtitle / Uploaded File
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(
                  title,
                  style: GoogleFonts.inter(
                    fontSize: 13.5.sp,
                    fontWeight: FontWeight.w800,
                    color: const Color(0xFF0F172A),
                  ),
                ),
                SizedBox(height: 2.h),
                Text(
                  uploadedFile ?? subtitle,
                  maxLines: 1,
                  overflow: TextOverflow.ellipsis,
                  style: GoogleFonts.inter(
                    fontSize: 11.5.sp,
                    fontWeight: uploadedFile != null
                        ? FontWeight.w700
                        : FontWeight.w500,
                    color: uploadedFile != null
                        ? const Color(0xFF1D4ED8)
                        : const Color(0xFF64748B),
                  ),
                ),
              ],
            ),
          ),

          SizedBox(width: 8.w),

          // Upload Button
          OutlinedButton.icon(
            style: OutlinedButton.styleFrom(
              backgroundColor: Colors.white,
              side: const BorderSide(color: Color(0xFF1D4ED8), width: 1.4),
              padding: EdgeInsets.symmetric(horizontal: 12.w, vertical: 8.h),
              shape: RoundedRectangleBorder(
                borderRadius: BorderRadius.circular(20.r),
              ),
            ),
            onPressed: onUpload,
            icon: Icon(Icons.upload_rounded,
                color: const Color(0xFF1D4ED8), size: 16.sp),
            label: FittedBox(
              fit: BoxFit.scaleDown,
              child: Text(
                'Upload',
                style: GoogleFonts.inter(
                  fontSize: 13.sp,
                  fontWeight: FontWeight.w800,
                  color: const Color(0xFF1D4ED8),
                ),
              ),
            ),
          ),
        ],
      ),
    );
  }
}
