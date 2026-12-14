import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:flutter_animate/flutter_animate.dart';
import 'package:flutter_screenutil/flutter_screenutil.dart';
import 'package:google_fonts/google_fonts.dart';
import 'package:jhschool/state/app_state.dart';
import 'package:jhschool/widgets/notification_sheet.dart';

class HomeworkScreen extends StatefulWidget {
  final AppState? state;

  const HomeworkScreen({super.key, this.state});

  @override
  State<HomeworkScreen> createState() => _HomeworkScreenState();
}

class _HomeworkScreenState extends State<HomeworkScreen> {
  int _refreshKey = 0;

  // View state: 'detail' (Screen 2: Subject detail) or 'list' (Screen 1: Subject overview)
  // Defaults to 'list' (Screen 1: Subject overview) so clicking homework opens the subject list first
  String _currentView = 'list';
  String _selectedSubject = 'Maths';
  String _activeFilter = 'All';

  bool _apiLoaded = false;
  List<Map<String, dynamic>> _apiAssignments = const [];

  // Interactive submission state
  final Set<String> _submittedHomeworks = {'hw-worksheet-2'};
  final Map<String, String> _uploadedFileNames = {};

  @override
  void initState() {
    super.initState();
    _loadLiveHomework();
  }

  Future<void> _loadLiveHomework() async {
    final state = widget.state;
    if (state == null || !state.hasApiSession) return;
    try {
      final data = await state.studentService.fetchMyHomework();
      if (!mounted) return;
      setState(() {
        _apiAssignments = data.assignments;
        _apiLoaded = true;
        if (data.assignments.isNotEmpty) {
          final hasSelected = data.assignments.any(
            (a) => (a['subject'] ?? '').toString() == _selectedSubject,
          );
          if (!hasSelected) {
            _selectedSubject =
                (data.assignments.first['subject'] ?? 'Maths').toString();
          }
        }
        for (final sub in data.submissions) {
          final hwId = (sub['homeworkId'] ?? '').toString();
          if (hwId.isNotEmpty) {
            _submittedHomeworks.add(hwId);
            final file = (sub['fileName'] ?? '').toString();
            if (file.isNotEmpty) {
              _uploadedFileNames[hwId] = file;
            }
          }
        }
      });
    } catch (_) {
      // Keep mock/fallback state if backend request fails.
    }
  }

  Future<void> _handleRefresh() async {
    if (widget.state?.hasApiSession == true) {
      await _loadLiveHomework();
    } else {
      await Future.delayed(const Duration(milliseconds: 600));
    }
    if (mounted) {
      setState(() {
        _refreshKey++;
      });
    }
  }

  void _handleUpload(String hwId) {
    HapticFeedback.lightImpact();
    setState(() {
      _uploadedFileNames[hwId] = 'exercise4_1_solution.jpg';
    });

    ScaffoldMessenger.of(context).hideCurrentSnackBar();
    ScaffoldMessenger.of(context).showSnackBar(
      SnackBar(
        content: Row(
          children: [
            const Icon(Icons.check_circle_rounded, color: Color(0xFF22C55E)),
            SizedBox(width: 10.w),
            Expanded(
              child: Text(
                'photo "exercise4_1_solution.jpg" attached successfully!',
                style: GoogleFonts.outfit(fontWeight: FontWeight.w600),
              ),
            ),
          ],
        ),
        backgroundColor: const Color(0xFF0F172A),
        behavior: SnackBarBehavior.floating,
        shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(12.r)),
        duration: const Duration(seconds: 2),
      ),
    );
  }

  Future<void> _handleSubmit(String hwId, String hwTitle) async {
    HapticFeedback.mediumImpact();
    final state = widget.state;
    if (state != null && state.hasApiSession) {
      try {
        await state.studentService.submitHomework(
          homeworkId: hwId,
          fileName: _uploadedFileNames[hwId] ?? 'homework_submission.pdf',
          studentName: state.currentUser.name,
        );
      } catch (e) {
        if (!mounted) return;
        ScaffoldMessenger.of(context).showSnackBar(
          SnackBar(content: Text('Failed to submit: $e')),
        );
        return;
      }
    }
    if (!mounted) return;
    setState(() {
      _submittedHomeworks.add(hwId);
    });

    ScaffoldMessenger.of(context).hideCurrentSnackBar();
    ScaffoldMessenger.of(context).showSnackBar(
      SnackBar(
        content: Row(
          children: [
            const Icon(Icons.verified_rounded, color: Color(0xFF22C55E)),
            SizedBox(width: 10.w),
            Expanded(
              child: Text(
                '🎉 $hwTitle submitted successfully to Teacher Fazullah!',
                style: GoogleFonts.outfit(fontWeight: FontWeight.w700),
              ),
            ),
          ],
        ),
        backgroundColor: const Color(0xFF0F172A),
        behavior: SnackBarBehavior.floating,
        shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(14.r)),
        duration: const Duration(seconds: 3),
      ),
    );
  }

  void _showSubmissionModal({
    required String title,
    required String submittedDate,
    required String fileName,
  }) {
    HapticFeedback.lightImpact();
    showModalBottomSheet(
      context: context,
      isScrollControlled: true,
      backgroundColor: Colors.transparent,
      builder: (ctx) => Container(
        padding: EdgeInsets.fromLTRB(20.w, 16.h, 20.w, 32.h),
        decoration: BoxDecoration(
          color: Colors.white,
          borderRadius: BorderRadius.vertical(top: Radius.circular(28.r)),
        ),
        child: Column(
          mainAxisSize: MainAxisSize.min,
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Center(
              child: Container(
                width: 44.w,
                height: 4.h,
                decoration: BoxDecoration(
                  color: const Color(0xFFCBD5E1),
                  borderRadius: BorderRadius.circular(2.r),
                ),
              ),
            ),
            SizedBox(height: 18.h),

            // Modal Header
            Row(
              children: [
                _buildMathIconBadge(size: 38.w),
                SizedBox(width: 12.w),
                Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(
                      title,
                      style: GoogleFonts.outfit(
                        fontSize: 18.sp,
                        fontWeight: FontWeight.w900,
                        color: const Color(0xFF0F172A),
                      ),
                    ),
                    Text(
                      'Submitted on $submittedDate',
                      style: GoogleFonts.outfit(
                        fontSize: 12.sp,
                        color: const Color(0xFF64748B),
                        fontWeight: FontWeight.w600,
                      ),
                    ),
                  ],
                ),
                const Spacer(),
                Container(
                  padding: EdgeInsets.symmetric(horizontal: 10.w, vertical: 4.h),
                  decoration: BoxDecoration(
                    color: const Color(0xFFDCFCE7),
                    borderRadius: BorderRadius.circular(10.r),
                  ),
                  child: Text(
                    '✓ Verified',
                    style: GoogleFonts.outfit(
                      fontSize: 11.5.sp,
                      fontWeight: FontWeight.w800,
                      color: const Color(0xFF166534),
                    ),
                  ),
                ),
              ],
            ),

            SizedBox(height: 18.h),

            // Full Worksheet Preview Canvas
            Container(
              width: double.infinity,
              padding: EdgeInsets.all(16.w),
              decoration: BoxDecoration(
                color: const Color(0xFFF8FAFC),
                borderRadius: BorderRadius.circular(16.r),
                border: Border.all(color: const Color(0xFFE2E8F0)),
              ),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Row(
                    mainAxisAlignment: MainAxisAlignment.spaceBetween,
                    children: [
                      Text(
                        fileName,
                        style: GoogleFonts.outfit(
                          fontSize: 13.sp,
                          fontWeight: FontWeight.w800,
                          color: const Color(0xFF0F172A),
                        ),
                      ),
                      Text(
                        'Grade: A+ (10/10)',
                        style: GoogleFonts.outfit(
                          fontSize: 13.sp,
                          fontWeight: FontWeight.w900,
                          color: const Color(0xFF16A34A),
                        ),
                      ),
                    ],
                  ),
                  SizedBox(height: 12.h),

                  // Simulated Math Paper Note
                  Container(
                    width: double.infinity,
                    padding: EdgeInsets.all(14.w),
                    decoration: BoxDecoration(
                      color: Colors.white,
                      borderRadius: BorderRadius.circular(12.r),
                      border: Border.all(color: const Color(0xFFE2E8F0)),
                    ),
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Text(
                          '1.  24 + 6 = 30  ✓',
                          style: GoogleFonts.firaCode(
                            fontSize: 13.sp,
                            fontWeight: FontWeight.w700,
                            color: const Color(0xFF1E293B),
                          ),
                        ),
                        SizedBox(height: 6.h),
                        Text(
                          '2.  35 - 12 = 23  ✓',
                          style: GoogleFonts.firaCode(
                            fontSize: 13.sp,
                            fontWeight: FontWeight.w700,
                            color: const Color(0xFF1E293B),
                          ),
                        ),
                        SizedBox(height: 6.h),
                        Text(
                          '3.  17 + 9 = 26  ✓',
                          style: GoogleFonts.firaCode(
                            fontSize: 13.sp,
                            fontWeight: FontWeight.w700,
                            color: const Color(0xFF1E293B),
                          ),
                        ),
                      ],
                    ),
                  ),

                  SizedBox(height: 10.h),
                  Text(
                    'Teacher Remark: "Excellent neat handwriting and accurate solutions, Thalha! Keep it up."',
                    style: GoogleFonts.outfit(
                      fontSize: 12.sp,
                      fontStyle: FontStyle.italic,
                      color: const Color(0xFF475569),
                    ),
                  ),
                ],
              ),
            ),

            SizedBox(height: 20.h),

            // Close Button
            SizedBox(
              width: double.infinity,
              height: 48.h,
              child: ElevatedButton(
                style: ElevatedButton.styleFrom(
                  backgroundColor: const Color(0xFF1D61E7),
                  foregroundColor: Colors.white,
                  shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(14.r)),
                  elevation: 0,
                ),
                onPressed: () => Navigator.of(ctx).pop(),
                child: Text(
                  'Close Preview',
                  style: GoogleFonts.outfit(fontSize: 15.sp, fontWeight: FontWeight.w800),
                ),
              ),
            ),
          ],
        ),
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    return PopScope(
      canPop: _currentView == 'list',
      onPopInvokedWithResult: (didPop, result) {
        if (didPop) return;
        if (_currentView == 'detail') {
          setState(() => _currentView = 'list');
        }
      },
      child: AnnotatedRegion<SystemUiOverlayStyle>(
        value: const SystemUiOverlayStyle(
          statusBarColor: Colors.transparent,
          statusBarIconBrightness: Brightness.light,
          statusBarBrightness: Brightness.dark,
          systemNavigationBarColor: Colors.transparent,
          systemNavigationBarDividerColor: Colors.transparent,
        ),
        child: Scaffold(
          backgroundColor: const Color(0xFFF8FAFC),
          body: RefreshIndicator(
            color: const Color(0xFF1D61E7),
            backgroundColor: Colors.white,
            onRefresh: _handleRefresh,
            child: SingleChildScrollView(
              physics: const AlwaysScrollableScrollPhysics(parent: BouncingScrollPhysics()),
              key: ValueKey('${_currentView}_$_refreshKey'),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  // 1. Top Sky Header with Back / Menu, Center JH SCHOOL, Glass Notification Bell
                  _buildTopHeader(context),

                  // 2. Main Content Body
                  Padding(
                    padding: EdgeInsets.fromLTRB(16.w, 16.h, 16.w, 32.h),
                    child: AnimatedSwitcher(
                      duration: const Duration(milliseconds: 280),
                      switchInCurve: Curves.easeOutCubic,
                      switchOutCurve: Curves.easeInCubic,
                      transitionBuilder: (child, animation) {
                        return FadeTransition(
                          opacity: animation,
                          child: SlideTransition(
                            position: Tween<Offset>(
                              begin: const Offset(0.04, 0),
                              end: Offset.zero,
                            ).animate(animation),
                            child: child,
                          ),
                        );
                      },
                      child: _currentView == 'detail'
                          ? _buildSecondScreenSubjectDetail()
                          : _buildFirstScreenSubjectList(),
                    ),
                  ),
                ],
              ),
            ),
          ),
        ),
      ),
    );
  }

  // --- 1. Top Header with Back & JH SCHOOL Branding ---
  Widget _buildTopHeader(BuildContext context) {
    return Container(
      width: double.infinity,
      decoration: const BoxDecoration(
        color: Color(0xFF1D61E7),
        gradient: LinearGradient(
          colors: [
            Color(0xFF135ECC),
            Color(0xFF1D61E7),
            Color(0xFF2563EB),
          ],
          begin: Alignment.topCenter,
          end: Alignment.bottomCenter,
        ),
      ),
      child: SafeArea(
        bottom: false,
        child: Padding(
          padding: EdgeInsets.symmetric(horizontal: 16.w, vertical: 12.h),
          child: Row(
            mainAxisAlignment: MainAxisAlignment.spaceBetween,
            crossAxisAlignment: CrossAxisAlignment.center,
            children: [
              // Left Icon: Back Arrow to Previous Screen or Dashboard
              _InteractiveCard(
                onTap: () {
                  if (_currentView == 'detail') {
                    // Navigate to Subject List overview
                    setState(() => _currentView = 'list');
                  } else {
                    if (widget.state != null) {
                      widget.state!.navigate('dashboard');
                    } else {
                      Navigator.of(context).maybePop();
                    }
                  }
                },
                child: Padding(
                  padding: EdgeInsets.all(4.w),
                  child: Icon(
                    Icons.arrow_back_rounded,
                    color: Colors.white,
                    size: 26.sp,
                  ),
                ),
              )
                  .animate()
                  .fadeIn(duration: 400.ms, curve: Curves.easeOut)
                  .slideX(begin: -0.2, end: 0, curve: Curves.easeOutBack),

              // Centered "JH SCHOOL" Title
              Text(
                'JH SCHOOL',
                style: GoogleFonts.outfit(
                  fontSize: 22.sp,
                  fontWeight: FontWeight.w900,
                  color: Colors.white,
                  letterSpacing: 0.8,
                ),
              )
                  .animate()
                  .fadeIn(duration: 450.ms, delay: 60.ms)
                  .scale(begin: const Offset(0.95, 0.95), end: const Offset(1, 1), curve: Curves.easeOutBack),

              // Notification Bell with Pulsating Red Badge Dot
              _InteractiveCard(
                onTap: () {
                  if (widget.state != null) {
                    showModalBottomSheet(
                      context: context,
                      isScrollControlled: true,
                      backgroundColor: Colors.transparent,
                      builder: (_) => NotificationSheet(state: widget.state!),
                    );
                  }
                },
                child: Padding(
                  padding: EdgeInsets.all(4.w),
                  child: Stack(
                    clipBehavior: Clip.none,
                    children: [
                      Icon(
                        Icons.notifications_rounded,
                        color: Colors.white,
                        size: 27.sp,
                      ),
                      Positioned(
                        top: 1.h,
                        right: 2.w,
                        child: Container(
                          width: 9.5.w,
                          height: 9.5.w,
                          decoration: BoxDecoration(
                            color: const Color(0xFFEF4444),
                            shape: BoxShape.circle,
                            border: Border.all(color: const Color(0xFF1D61E7), width: 1.5),
                          ),
                        )
                            .animate(onPlay: (c) => c.repeat(reverse: true))
                            .scale(begin: const Offset(0.9, 0.9), end: const Offset(1.15, 1.15), duration: 1200.ms),
                      ),
                    ],
                  ),
                ),
              )
                  .animate()
                  .fadeIn(duration: 400.ms, curve: Curves.easeOut)
                  .slideX(begin: 0.2, end: 0, curve: Curves.easeOutBack),
            ],
          ),
        ),
      ),
    );
  }

  // ============================================================================
  // --- SECOND SCREEN: SUBJECT DETAIL HOMEWORK UI (AS SPECIFIED BY USER) ---
  // ============================================================================
  Widget _subjectIconFor(String subject, {double? mathSize}) {
    final s = subject.toLowerCase();
    if (s.contains('science') && s.contains('social')) {
      return _buildSubjectSquircleIcon(Icons.public_rounded, const Color(0xFFF97316));
    } else if (s.contains('science') || s.contains('evs')) {
      return _buildSubjectSquircleIcon(Icons.science_rounded, const Color(0xFF10B981));
    } else if (s.contains('english')) {
      return _buildSubjectSquircleIcon(Icons.menu_book_rounded, const Color(0xFF8B5CF6));
    } else if (s.contains('hindi') || s.contains('tamil') || s.contains('quran')) {
      return _buildSubjectSquircleIcon(Icons.translate_rounded, const Color(0xFFEC4899));
    }
    return _buildMathIconBadge(size: mathSize ?? 44.w);
  }

  Widget _buildSecondScreenSubjectDetail() {
    if (_apiLoaded && _apiAssignments.isNotEmpty) {
      final matching = _apiAssignments.where((hw) {
        if ((hw['subject'] ?? '').toString() != _selectedSubject) return false;
        final hwId = (hw['id'] ?? '').toString();
        final submitted = _submittedHomeworks.contains(hwId);
        if (_activeFilter == 'Pending') return !submitted;
        if (_activeFilter == 'Submitted') return submitted;
        return true;
      }).toList();

      return Column(
        key: ValueKey('hw_detail_$_selectedSubject'),
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          _buildSubjectDetailHeader(),
          SizedBox(height: 16.h),
          _buildFilterPillsRow(),
          SizedBox(height: 16.h),
          if (matching.isEmpty)
            Container(
              width: double.infinity,
              padding: EdgeInsets.all(20.w),
              decoration: BoxDecoration(
                color: Colors.white,
                borderRadius: BorderRadius.circular(18.r),
                border: Border.all(color: const Color(0xFFE2E8F0)),
              ),
              child: Text(
                'No $_activeFilter homework for $_selectedSubject.',
                style: GoogleFonts.outfit(
                  fontSize: 14.sp,
                  fontWeight: FontWeight.w600,
                  color: const Color(0xFF64748B),
                ),
              ),
            )
          else
            for (final hw in matching) ...[
              _buildLiveHomeworkCard(hw),
              SizedBox(height: 16.h),
            ],
        ],
      );
    }

    final bool isEx1Submitted = _submittedHomeworks.contains('hw-ex-4.1');
    final String? ex1UploadedFile = _uploadedFileNames['hw-ex-4.1'];

    return Column(
      key: ValueKey('hw_detail_$_selectedSubject'),
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        // 1. Subject Header: Maths Badge + Title + Class III - B
        _buildSubjectDetailHeader(),

        SizedBox(height: 16.h),

        // 2. Filter Pills Row: All | Pending | Submitted | Overdue
        _buildFilterPillsRow(),

        SizedBox(height: 16.h),

        // 3. Card 1: Exercise 4.1 (Pending / Can Upload and Submit)
        if (_activeFilter == 'All' || _activeFilter == 'Pending' || (_activeFilter == 'Submitted' && isEx1Submitted))
          _buildExercise41Card(isSubmitted: isEx1Submitted, uploadedFile: ex1UploadedFile),

        if (_activeFilter == 'All' || _activeFilter == 'Pending' || (_activeFilter == 'Submitted' && isEx1Submitted))
          SizedBox(height: 16.h),

        // 4. Card 2: Worksheet 2 (Submitted / View Submission)
        if (_activeFilter == 'All' || _activeFilter == 'Submitted')
          _buildWorksheet2Card(),
      ],
    );
  }

  Widget _buildLiveHomeworkCard(Map<String, dynamic> hw) {
    final hwId = (hw['id'] ?? '').toString();
    final title = (hw['title'] ?? 'Homework').toString();
    final description = (hw['description'] ?? '').toString();
    final deadline = (hw['submissionDeadline'] ?? hw['homeworkDate'] ?? '').toString();
    final teacherName = (hw['teacherName'] ?? 'Teacher').toString();
    final isSubmitted = _submittedHomeworks.contains(hwId);
    final uploadedFile = _uploadedFileNames[hwId];

    return Container(
      width: double.infinity,
      padding: EdgeInsets.all(16.w),
      decoration: BoxDecoration(
        color: Colors.white,
        borderRadius: BorderRadius.circular(20.r),
        border: Border.all(color: const Color(0xFFE2E8F0), width: 1.2),
        boxShadow: [
          BoxShadow(
            color: const Color(0xFF0F172A).withValues(alpha: 0.05),
            blurRadius: 16,
            offset: const Offset(0, 4),
          ),
        ],
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Row(
            mainAxisAlignment: MainAxisAlignment.spaceBetween,
            children: [
              Expanded(
                child: Text(
                  title,
                  maxLines: 2,
                  overflow: TextOverflow.ellipsis,
                  style: GoogleFonts.outfit(
                    fontSize: 17.sp,
                    fontWeight: FontWeight.w900,
                    color: const Color(0xFF0F172A),
                  ),
                ),
              ),
              SizedBox(width: 8.w),
              _buildStatusPill(
                text: isSubmitted ? 'Submitted' : 'Pending',
                type: isSubmitted ? 'submitted' : 'pending',
              ),
            ],
          ),
          if (description.isNotEmpty) ...[
            SizedBox(height: 8.h),
            Text(
              description,
              style: GoogleFonts.outfit(
                fontSize: 13.sp,
                color: const Color(0xFF475569),
                fontWeight: FontWeight.w500,
              ),
            ),
          ],
          SizedBox(height: 10.h),
          Text(
            'Due: $deadline  •  $teacherName',
            style: GoogleFonts.outfit(
              fontSize: 12.sp,
              fontWeight: FontWeight.w600,
              color: const Color(0xFF64748B),
            ),
          ),
          SizedBox(height: 12.h),
          GestureDetector(
            onTap: isSubmitted ? null : () => _handleUpload(hwId),
            child: Container(
              width: double.infinity,
              padding: EdgeInsets.symmetric(vertical: 12.h),
              decoration: BoxDecoration(
                color: const Color(0xFFF8FAFC),
                borderRadius: BorderRadius.circular(14.r),
                border: Border.all(color: const Color(0xFF93C5FD), width: 1.2),
              ),
              child: Row(
                mainAxisAlignment: MainAxisAlignment.center,
                children: [
                  Icon(
                    uploadedFile != null ? Icons.check_circle_rounded : Icons.camera_alt_rounded,
                    color: uploadedFile != null ? const Color(0xFF16A34A) : const Color(0xFF475569),
                    size: 20.sp,
                  ),
                  SizedBox(width: 8.w),
                  Text(
                    uploadedFile ?? 'Upload Photo / PDF',
                    style: GoogleFonts.outfit(
                      fontSize: 13.5.sp,
                      fontWeight: FontWeight.w700,
                      color: uploadedFile != null ? const Color(0xFF16A34A) : const Color(0xFF334155),
                    ),
                  ),
                ],
              ),
            ),
          ),
          SizedBox(height: 12.h),
          SizedBox(
            width: double.infinity,
            height: 46.h,
            child: ElevatedButton(
              style: ElevatedButton.styleFrom(
                backgroundColor: isSubmitted ? const Color(0xFF16A34A) : const Color(0xFF1D61E7),
                foregroundColor: Colors.white,
                shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(12.r)),
                elevation: 0,
              ),
              onPressed: isSubmitted
                  ? () => _showSubmissionModal(
                        title: title,
                        submittedDate: deadline.isNotEmpty ? deadline : 'Today',
                        fileName: uploadedFile ?? 'homework_submission.pdf',
                      )
                  : () => _handleSubmit(hwId, title),
              child: Text(
                isSubmitted ? 'View Submission' : 'Submit Homework',
                style: GoogleFonts.outfit(fontSize: 14.5.sp, fontWeight: FontWeight.w800),
              ),
            ),
          ),
        ],
      ),
    );
  }

  // --- Subject Detail Header (Subject Badge + Title + Subtitle) ---
  Widget _buildSubjectDetailHeader() {
    final Widget iconBadge = _subjectIconFor(_selectedSubject, mathSize: 46.w);
    final classLabel = (widget.state?.hasApiSession == true &&
            (widget.state?.currentUser.className.isNotEmpty ?? false))
        ? widget.state!.currentUser.className
        : 'Class III - B';

    return Row(
      children: [
        iconBadge
            .animate()
            .fadeIn(duration: 400.ms)
            .scale(begin: const Offset(0.8, 0.8), end: const Offset(1.0, 1.0), curve: Curves.easeOutBack),

        SizedBox(width: 14.w),

        // Title & Class
        Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Text(
              _selectedSubject,
              style: GoogleFonts.outfit(
                fontSize: 22.sp,
                fontWeight: FontWeight.w900,
                color: const Color(0xFF0F172A),
              ),
            ),
            SizedBox(height: 2.h),
            Text(
              classLabel,
              style: GoogleFonts.outfit(
                fontSize: 13.5.sp,
                fontWeight: FontWeight.w600,
                color: const Color(0xFF64748B),
              ),
            ),
          ],
        )
            .animate()
            .fadeIn(duration: 450.ms, delay: 80.ms)
            .slideX(begin: -0.1, end: 0, curve: Curves.easeOutCubic),
      ],
    );
  }

  // --- Filter Pills: All | Pending | Submitted | Overdue ---
  Widget _buildFilterPillsRow() {
    const filters = ['All', 'Pending', 'Submitted', 'Overdue'];

    return Row(
      children: filters.map((f) {
        final isSelected = _activeFilter == f;

        return Expanded(
          child: Padding(
            padding: EdgeInsets.symmetric(horizontal: 3.w),
            child: GestureDetector(
              onTap: () {
                setState(() => _activeFilter = f);
                HapticFeedback.selectionClick();
              },
              behavior: HitTestBehavior.opaque,
              child: AnimatedContainer(
                duration: const Duration(milliseconds: 220),
                padding: EdgeInsets.symmetric(vertical: 8.h),
                alignment: Alignment.center,
                decoration: BoxDecoration(
                  color: isSelected ? const Color(0xFF1D61E7) : const Color(0xFFEFF6FF),
                  borderRadius: BorderRadius.circular(12.r),
                  border: Border.all(
                    color: isSelected ? const Color(0xFF1D61E7) : const Color(0xFFDBEAFE),
                    width: 1.0,
                  ),
                  boxShadow: isSelected
                      ? [
                          BoxShadow(
                            color: const Color(0xFF1D61E7).withValues(alpha: 0.3),
                            blurRadius: 8,
                            offset: const Offset(0, 2),
                          ),
                        ]
                      : null,
                ),
                child: Text(
                  f,
                  style: GoogleFonts.outfit(
                    fontSize: 12.5.sp,
                    fontWeight: isSelected ? FontWeight.w800 : FontWeight.w700,
                    color: isSelected ? Colors.white : const Color(0xFF1E293B),
                  ),
                ),
              ),
            ),
          ),
        );
      }).toList(),
    );
  }

  // --- Card 1: Exercise 4.1 ---
  Widget _buildExercise41Card({required bool isSubmitted, required String? uploadedFile}) {
    return Container(
      width: double.infinity,
      padding: EdgeInsets.all(16.w),
      decoration: BoxDecoration(
        color: Colors.white,
        borderRadius: BorderRadius.circular(20.r),
        border: Border.all(color: const Color(0xFFE2E8F0), width: 1.2),
        boxShadow: [
          BoxShadow(
            color: const Color(0xFF0F172A).withValues(alpha: 0.05),
            blurRadius: 16,
            offset: const Offset(0, 4),
          ),
        ],
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          // Header Row: Exercise 4.1 + Pending / Submitted Tag
          Row(
            mainAxisAlignment: MainAxisAlignment.spaceBetween,
            children: [
              Expanded(
                child: Text(
                  'Exercise 4.1',
                  maxLines: 1,
                  overflow: TextOverflow.ellipsis,
                  style: GoogleFonts.outfit(
                    fontSize: 18.sp,
                    fontWeight: FontWeight.w900,
                    color: const Color(0xFF0F172A),
                  ),
                ),
              ),
              SizedBox(width: 8.w),
              Container(
                padding: EdgeInsets.symmetric(horizontal: 10.w, vertical: 4.h),
                decoration: BoxDecoration(
                  color: isSubmitted ? const Color(0xFFDCFCE7) : const Color(0xFFFEF3C7),
                  borderRadius: BorderRadius.circular(12.r),
                ),
                child: Row(
                  mainAxisSize: MainAxisSize.min,
                  children: [
                    Icon(
                      isSubmitted ? Icons.check_circle_rounded : Icons.schedule_rounded,
                      size: 14.sp,
                      color: isSubmitted ? const Color(0xFF16A34A) : const Color(0xFFD97706),
                    ),
                    SizedBox(width: 4.w),
                    Text(
                      isSubmitted ? 'Submitted' : 'Pending',
                      style: GoogleFonts.outfit(
                        fontSize: 12.sp,
                        fontWeight: FontWeight.w800,
                        color: isSubmitted ? const Color(0xFF15803D) : const Color(0xFFB45309),
                      ),
                    ),
                  ],
                ),
              ),
            ],
          ),

          SizedBox(height: 8.h),

          // Date Row
          Row(
            children: [
              Icon(Icons.calendar_month_rounded, size: 16.sp, color: const Color(0xFF64748B)),
              SizedBox(width: 6.w),
              Text(
                '20 May 2025',
                style: GoogleFonts.outfit(
                  fontSize: 13.sp,
                  fontWeight: FontWeight.w600,
                  color: const Color(0xFF475569),
                ),
              ),
            ],
          ),

          SizedBox(height: 12.h),

          // Details Subheading
          Text(
            'Homework Details',
            style: GoogleFonts.outfit(
              fontSize: 14.sp,
              fontWeight: FontWeight.w800,
              color: const Color(0xFF0F172A),
            ),
          ),
          SizedBox(height: 4.h),

          // Description Text
          Text(
            'Solve question 1 to 10 in notebook.\nTake a photo and upload.',
            style: GoogleFonts.outfit(
              fontSize: 13.sp,
              color: const Color(0xFF475569),
              height: 1.45,
              fontWeight: FontWeight.w500,
            ),
          ),

          SizedBox(height: 14.h),

          // Dotted Upload Box
          _InteractiveCard(
            onTap: () => _handleUpload('hw-ex-4.1'),
            child: Container(
              width: double.infinity,
              padding: EdgeInsets.symmetric(vertical: 14.h),
              decoration: BoxDecoration(
                color: const Color(0xFFF8FAFC),
                borderRadius: BorderRadius.circular(14.r),
                border: Border.all(
                  color: const Color(0xFF93C5FD),
                  width: 1.2,
                  style: BorderStyle.solid,
                ),
              ),
              child: Row(
                mainAxisAlignment: MainAxisAlignment.center,
                children: [
                  Icon(
                    uploadedFile != null ? Icons.check_circle_rounded : Icons.camera_alt_rounded,
                    color: uploadedFile != null ? const Color(0xFF16A34A) : const Color(0xFF475569),
                    size: 20.sp,
                  ),
                  SizedBox(width: 8.w),
                  Text(
                    uploadedFile ?? 'Upload Photo / PDF',
                    style: GoogleFonts.outfit(
                      fontSize: 13.5.sp,
                      fontWeight: FontWeight.w700,
                      color: uploadedFile != null ? const Color(0xFF16A34A) : const Color(0xFF334155),
                    ),
                  ),
                ],
              ),
            ),
          ),

          SizedBox(height: 14.h),

          // Action Button: Submit Homework
          SizedBox(
            width: double.infinity,
            height: 46.h,
            child: ElevatedButton(
              style: ElevatedButton.styleFrom(
                backgroundColor: isSubmitted ? const Color(0xFF16A34A) : const Color(0xFF1D61E7),
                foregroundColor: Colors.white,
                shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(12.r)),
                elevation: 0,
              ),
              onPressed: isSubmitted
                  ? () => _showSubmissionModal(
                        title: 'Exercise 4.1',
                        submittedDate: '20 May 2025',
                        fileName: uploadedFile ?? 'exercise4_1.jpg',
                      )
                  : () => _handleSubmit('hw-ex-4.1', 'Exercise 4.1'),
              child: Text(
                isSubmitted ? 'View Submission' : 'Submit Homework',
                style: GoogleFonts.outfit(fontSize: 14.5.sp, fontWeight: FontWeight.w800),
              ),
            ),
          ),
        ],
      ),
    )
        .animate()
        .fadeIn(duration: 500.ms, delay: 150.ms)
        .slideY(begin: 0.08, end: 0, curve: Curves.easeOutCubic);
  }

  // --- Card 2: Worksheet 2 ---
  Widget _buildWorksheet2Card() {
    return Container(
      width: double.infinity,
      padding: EdgeInsets.all(16.w),
      decoration: BoxDecoration(
        color: Colors.white,
        borderRadius: BorderRadius.circular(20.r),
        border: Border.all(color: const Color(0xFFE2E8F0), width: 1.2),
        boxShadow: [
          BoxShadow(
            color: const Color(0xFF0F172A).withValues(alpha: 0.05),
            blurRadius: 16,
            offset: const Offset(0, 4),
          ),
        ],
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          // Header Row: Worksheet 2 + Submitted Tag
          Row(
            mainAxisAlignment: MainAxisAlignment.spaceBetween,
            children: [
              Expanded(
                child: Text(
                  'Worksheet 2',
                  maxLines: 1,
                  overflow: TextOverflow.ellipsis,
                  style: GoogleFonts.outfit(
                    fontSize: 18.sp,
                    fontWeight: FontWeight.w900,
                    color: const Color(0xFF0F172A),
                  ),
                ),
              ),
              SizedBox(width: 8.w),
              Container(
                padding: EdgeInsets.symmetric(horizontal: 10.w, vertical: 4.h),
                decoration: BoxDecoration(
                  color: const Color(0xFFDCFCE7),
                  borderRadius: BorderRadius.circular(12.r),
                ),
                child: Row(
                  mainAxisSize: MainAxisSize.min,
                  children: [
                    Icon(Icons.check_circle_rounded, size: 14.sp, color: const Color(0xFF16A34A)),
                    SizedBox(width: 4.w),
                    Text(
                      'Submitted',
                      style: GoogleFonts.outfit(
                        fontSize: 12.sp,
                        fontWeight: FontWeight.w800,
                        color: const Color(0xFF15803D),
                      ),
                    ),
                  ],
                ),
              ),
            ],
          ),

          SizedBox(height: 8.h),

          // Date Row
          Row(
            children: [
              Icon(Icons.calendar_month_rounded, size: 16.sp, color: const Color(0xFF64748B)),
              SizedBox(width: 6.w),
              Text(
                '24 May 2025',
                style: GoogleFonts.outfit(
                  fontSize: 13.sp,
                  fontWeight: FontWeight.w600,
                  color: const Color(0xFF475569),
                ),
              ),
            ],
          ),

          SizedBox(height: 12.h),

          // Details Subheading
          Text(
            'Homework Details',
            style: GoogleFonts.outfit(
              fontSize: 14.sp,
              fontWeight: FontWeight.w800,
              color: const Color(0xFF0F172A),
            ),
          ),
          SizedBox(height: 4.h),

          // Description Text
          Text(
            'Do the sums and upload the worksheet photo.',
            style: GoogleFonts.outfit(
              fontSize: 13.sp,
              color: const Color(0xFF475569),
              height: 1.45,
              fontWeight: FontWeight.w500,
            ),
          ),

          SizedBox(height: 14.h),

          // Uploaded File Thumbnail & Name Card
          Container(
            width: double.infinity,
            padding: EdgeInsets.all(10.w),
            decoration: BoxDecoration(
              color: const Color(0xFFF8FAFC),
              borderRadius: BorderRadius.circular(14.r),
              border: Border.all(color: const Color(0xFFE2E8F0)),
            ),
            child: Row(
              children: [
                // Thumbnail Paper with Math Sums
                Container(
                  width: 90.w,
                  constraints: BoxConstraints(minHeight: 56.h),
                  padding: EdgeInsets.all(6.w),
                  decoration: BoxDecoration(
                    color: const Color(0xFFE2E8F0),
                    borderRadius: BorderRadius.circular(8.r),
                    border: Border.all(color: const Color(0xFFCBD5E1)),
                  ),
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    mainAxisAlignment: MainAxisAlignment.center,
                    children: [
                      Text(
                        '1.  24 + 6 =',
                        style: GoogleFonts.firaCode(
                          fontSize: 9.sp,
                          fontWeight: FontWeight.w700,
                          color: const Color(0xFF334155),
                        ),
                      ),
                      SizedBox(height: 2.h),
                      Text(
                        '2.  35 - 12 =',
                        style: GoogleFonts.firaCode(
                          fontSize: 9.sp,
                          fontWeight: FontWeight.w700,
                          color: const Color(0xFF334155),
                        ),
                      ),
                      SizedBox(height: 2.h),
                      Text(
                        '3.  17 + 9 =',
                        style: GoogleFonts.firaCode(
                          fontSize: 9.sp,
                          fontWeight: FontWeight.w700,
                          color: const Color(0xFF334155),
                        ),
                      ),
                    ],
                  ),
                ),

                SizedBox(width: 14.w),

                // File Details
                Expanded(
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Text(
                        'worksheet.jpg',
                        style: GoogleFonts.outfit(
                          fontSize: 14.sp,
                          fontWeight: FontWeight.w800,
                          color: const Color(0xFF0F172A),
                        ),
                      ),
                      SizedBox(height: 4.h),
                      Text(
                        'Uploaded on\n24 May 2025',
                        style: GoogleFonts.outfit(
                          fontSize: 11.5.sp,
                          color: const Color(0xFF64748B),
                          height: 1.3,
                          fontWeight: FontWeight.w500,
                        ),
                      ),
                    ],
                  ),
                ),
              ],
            ),
          ),

          SizedBox(height: 14.h),

          // Action Button: View Submission (Outline Style)
          SizedBox(
            width: double.infinity,
            height: 46.h,
            child: OutlinedButton(
              style: OutlinedButton.styleFrom(
                side: const BorderSide(color: Color(0xFF1D61E7), width: 1.5),
                shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(12.r)),
                backgroundColor: Colors.white,
              ),
              onPressed: () => _showSubmissionModal(
                title: 'Worksheet 2',
                submittedDate: '24 May 2025',
                fileName: 'worksheet.jpg',
              ),
              child: Text(
                'View Submission',
                style: GoogleFonts.outfit(
                  fontSize: 14.5.sp,
                  fontWeight: FontWeight.w800,
                  color: const Color(0xFF1D61E7),
                ),
              ),
            ),
          ),
        ],
      ),
    )
        .animate()
        .fadeIn(duration: 500.ms, delay: 250.ms)
        .slideY(begin: 0.08, end: 0, curve: Curves.easeOutCubic);
  }

  // ============================================================================
  // --- SCREEN 1: SUBJECT LIST OVERVIEW (CAN SWITCH BACK & FORTH) ---
  // ============================================================================
  Widget _buildFirstScreenSubjectList() {
    final classLabel = (widget.state?.hasApiSession == true &&
            (widget.state?.currentUser.className.isNotEmpty ?? false))
        ? widget.state!.currentUser.className
        : 'Class III - B';

    final List<Map<String, dynamic>> subjectCards;
    if (_apiLoaded && _apiAssignments.isNotEmpty) {
      final grouped = <String, List<Map<String, dynamic>>>{};
      for (final hw in _apiAssignments) {
        final subj = (hw['subject'] ?? 'General').toString();
        grouped.putIfAbsent(subj, () => []).add(hw);
      }
      subjectCards = grouped.entries.map((entry) {
        final total = entry.value.length;
        final submittedCount = entry.value
            .where((hw) => _submittedHomeworks.contains((hw['id'] ?? '').toString()))
            .length;
        final pendingCount = total - submittedCount;
        return {
          'subject': entry.key,
          'count': '$total Homework',
          'badgeText': pendingCount > 0 ? '$pendingCount Pending' : '$submittedCount Submitted',
          'badgeType': pendingCount > 0 ? 'pending' : 'submitted',
          'iconWidget': _subjectIconFor(entry.key, mathSize: 44.w),
        };
      }).toList();
    } else {
      subjectCards = [
        {
          'subject': 'Maths',
          'count': '2 Homework',
          'badgeText': '1 Pending',
          'badgeType': 'pending',
          'iconWidget': _buildMathIconBadge(size: 44.w),
        },
        {
          'subject': 'Science',
          'count': '1 Homework',
          'badgeText': '1 Submitted',
          'badgeType': 'submitted',
          'iconWidget': _buildSubjectSquircleIcon(Icons.science_rounded, const Color(0xFF10B981)),
        },
        {
          'subject': 'English',
          'count': '2 Homework',
          'badgeText': '1 Overdue',
          'badgeType': 'overdue',
          'iconWidget': _buildSubjectSquircleIcon(Icons.menu_book_rounded, const Color(0xFF8B5CF6)),
        },
        {
          'subject': 'Social Science',
          'count': '1 Homework',
          'badgeText': '1 Pending',
          'badgeType': 'pending',
          'iconWidget': _buildSubjectSquircleIcon(Icons.public_rounded, const Color(0xFFF97316)),
        },
        {
          'subject': 'Hindi',
          'count': '1 Homework',
          'badgeText': '1 Submitted',
          'badgeType': 'submitted',
          'iconWidget': _buildSubjectSquircleIcon(Icons.translate_rounded, const Color(0xFFEC4899)),
        },
      ];
    }

    return Column(
      key: const ValueKey('hw_subject_list'),
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        // HOMEWORK Header
        Row(
          children: [
            Container(
              width: 44.w,
              height: 44.w,
              decoration: BoxDecoration(
                color: const Color(0xFFDBEAFE),
                shape: BoxShape.circle,
                border: Border.all(color: const Color(0xFFBFDBFE), width: 1.2),
              ),
              child: Center(
                child: Icon(
                  Icons.menu_book_rounded,
                  color: const Color(0xFF1D61E7),
                  size: 24.sp,
                ),
              ),
            ),
            SizedBox(width: 12.w),
            Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(
                  'HOMEWORK',
                  style: GoogleFonts.outfit(
                    fontSize: 20.sp,
                    fontWeight: FontWeight.w900,
                    color: const Color(0xFF0F172A),
                    letterSpacing: 0.5,
                  ),
                ),
                SizedBox(height: 2.h),
                Text(
                  classLabel,
                  style: GoogleFonts.outfit(
                    fontSize: 13.5.sp,
                    fontWeight: FontWeight.w600,
                    color: const Color(0xFF64748B),
                  ),
                ),
              ],
            ),
          ],
        ),

        SizedBox(height: 16.h),

        // Month Dropdown Pill (May 2025)
        Container(
          padding: EdgeInsets.symmetric(horizontal: 14.w, vertical: 10.h),
          decoration: BoxDecoration(
            color: Colors.white,
            borderRadius: BorderRadius.circular(14.r),
            border: Border.all(color: const Color(0xFFE2E8F0)),
          ),
          child: Row(
            mainAxisAlignment: MainAxisAlignment.spaceBetween,
            children: [
              Row(
                children: [
                  Icon(Icons.calendar_month_rounded, color: const Color(0xFF1D61E7), size: 18.sp),
                  SizedBox(width: 8.w),
                  Text(
                    'May 2025',
                    style: GoogleFonts.outfit(
                      fontSize: 14.sp,
                      fontWeight: FontWeight.w700,
                      color: const Color(0xFF0F172A),
                    ),
                  ),
                ],
              ),
              Icon(Icons.keyboard_arrow_down_rounded, color: const Color(0xFF64748B), size: 20.sp),
            ],
          ),
        ),

        SizedBox(height: 16.h),

        // List of Subject Cards
        for (final item in subjectCards) ...[
          _InteractiveCard(
            onTap: () {
              setState(() {
                _selectedSubject = item['subject'] as String;
                _currentView = 'detail';
              });
            },
            child: Container(
              padding: EdgeInsets.symmetric(horizontal: 14.w, vertical: 14.h),
              decoration: BoxDecoration(
                color: Colors.white,
                borderRadius: BorderRadius.circular(18.r),
                border: Border.all(color: const Color(0xFFE2E8F0), width: 1.2),
                boxShadow: [
                  BoxShadow(
                    color: const Color(0xFF0F172A).withValues(alpha: 0.04),
                    blurRadius: 12,
                    offset: const Offset(0, 3),
                  ),
                ],
              ),
              child: Row(
                children: [
                  item['iconWidget'] as Widget,
                  SizedBox(width: 12.w),
                  Expanded(
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Text(
                          item['subject'] as String,
                          style: GoogleFonts.outfit(
                            fontSize: 16.sp,
                            fontWeight: FontWeight.w800,
                            color: const Color(0xFF0F172A),
                          ),
                        ),
                        SizedBox(height: 2.h),
                        Text(
                          item['count'] as String,
                          style: GoogleFonts.outfit(
                            fontSize: 12.sp,
                            fontWeight: FontWeight.w600,
                            color: const Color(0xFF64748B),
                          ),
                        ),
                      ],
                    ),
                  ),
                  _buildStatusPill(
                    text: item['badgeText'] as String,
                    type: item['badgeType'] as String,
                  ),
                  SizedBox(width: 8.w),
                  Icon(
                    Icons.chevron_right_rounded,
                    color: const Color(0xFF94A3B8),
                    size: 22.sp,
                  ),
                ],
              ),
            ),
          ),
          SizedBox(height: 12.h),
        ],
      ],
    );
  }

  Widget _buildStatusPill({required String text, required String type}) {
    Color bg = const Color(0xFFFEF3C7);
    Color fg = const Color(0xFFB45309);
    IconData icon = Icons.schedule_rounded;

    if (type == 'submitted') {
      bg = const Color(0xFFDCFCE7);
      fg = const Color(0xFF15803D);
      icon = Icons.check_circle_rounded;
    } else if (type == 'overdue') {
      bg = const Color(0xFFFFE4E6);
      fg = const Color(0xFFBE123C);
      icon = Icons.error_rounded;
    }

    return Container(
      padding: EdgeInsets.symmetric(horizontal: 10.w, vertical: 4.h),
      decoration: BoxDecoration(
        color: bg,
        borderRadius: BorderRadius.circular(12.r),
      ),
      child: Row(
        mainAxisSize: MainAxisSize.min,
        children: [
          Icon(icon, size: 13.sp, color: fg),
          SizedBox(width: 4.w),
          Text(
            text,
            style: GoogleFonts.outfit(
              fontSize: 11.5.sp,
              fontWeight: FontWeight.w800,
              color: fg,
            ),
          ),
        ],
      ),
    );
  }

  Widget _buildSubjectSquircleIcon(IconData icon, Color color) {
    return Container(
      width: 44.w,
      height: 44.w,
      decoration: BoxDecoration(
        color: color,
        borderRadius: BorderRadius.circular(14.r),
      ),
      child: Center(
        child: Icon(icon, color: Colors.white, size: 22.sp),
      ),
    );
  }

  // --- Specialized Math Squircle Icon (+ - / x =) ---
  Widget _buildMathIconBadge({required double size}) {
    return Container(
      width: size,
      height: size,
      decoration: BoxDecoration(
        gradient: const LinearGradient(
          colors: [
            Color(0xFFF87171),
            Color(0xFFEF4444),
            Color(0xFFDC2626),
          ],
          begin: Alignment.topLeft,
          end: Alignment.bottomRight,
        ),
        borderRadius: BorderRadius.circular(14.r),
        boxShadow: [
          BoxShadow(
            color: const Color(0xFFEF4444).withValues(alpha: 0.35),
            blurRadius: 10,
            offset: const Offset(0, 3),
          ),
        ],
      ),
      child: Center(
        child: Column(
          mainAxisSize: MainAxisSize.min,
          children: [
            Row(
              mainAxisSize: MainAxisSize.min,
              children: [
                Text(
                  '+',
                  style: GoogleFonts.outfit(
                    fontSize: (size * 0.32).sp,
                    fontWeight: FontWeight.w900,
                    color: Colors.white,
                    height: 1.0,
                  ),
                ),
                SizedBox(width: 4.w),
                Text(
                  '−',
                  style: GoogleFonts.outfit(
                    fontSize: (size * 0.32).sp,
                    fontWeight: FontWeight.w900,
                    color: Colors.white,
                    height: 1.0,
                  ),
                ),
              ],
            ),
            Row(
              mainAxisSize: MainAxisSize.min,
              children: [
                Text(
                  '×',
                  style: GoogleFonts.outfit(
                    fontSize: (size * 0.30).sp,
                    fontWeight: FontWeight.w900,
                    color: Colors.white,
                    height: 1.0,
                  ),
                ),
                SizedBox(width: 4.w),
                Text(
                  '=',
                  style: GoogleFonts.outfit(
                    fontSize: (size * 0.30).sp,
                    fontWeight: FontWeight.w900,
                    color: Colors.white,
                    height: 1.0,
                  ),
                ),
              ],
            ),
          ],
        ),
      ),
    );
  }
}

// ============================================================================
// --- TACTILE INTERACTIVE CARD HELPER ---
// ============================================================================
class _InteractiveCard extends StatefulWidget {
  final Widget child;
  final VoidCallback onTap;

  const _InteractiveCard({
    required this.child,
    required this.onTap,
  });

  @override
  State<_InteractiveCard> createState() => _InteractiveCardState();
}

class _InteractiveCardState extends State<_InteractiveCard> {
  bool _isPressed = false;

  @override
  Widget build(BuildContext context) {
    return GestureDetector(
      onTapDown: (_) {
        setState(() => _isPressed = true);
        HapticFeedback.lightImpact();
      },
      onTapUp: (_) {
        setState(() => _isPressed = false);
        widget.onTap();
      },
      onTapCancel: () => setState(() => _isPressed = false),
      behavior: HitTestBehavior.opaque,
      child: AnimatedScale(
        scale: _isPressed ? 0.96 : 1.0,
        duration: const Duration(milliseconds: 140),
        curve: Curves.easeOutCubic,
        child: widget.child,
      ),
    );
  }
}
