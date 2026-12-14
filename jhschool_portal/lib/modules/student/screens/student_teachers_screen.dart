import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:flutter_screenutil/flutter_screenutil.dart';
import 'package:google_fonts/google_fonts.dart';
import 'package:jhschool_portal/state/app_state.dart';
import 'package:jhschool_portal/widgets/notification_sheet.dart';

class StudentTeachersScreen extends StatefulWidget {
  final AppState? state;

  const StudentTeachersScreen({super.key, this.state});

  @override
  State<StudentTeachersScreen> createState() => _StudentTeachersScreenState();
}

class _StudentTeachersScreenState extends State<StudentTeachersScreen> {
  int _refreshKey = 0;

  // View state: 'list' (Screen 1: Teachers Directory) or 'detail' (Screen 2: Teacher Profile)
  String _currentView = 'list';
  String _activeFilter = 'All';
  String _searchQuery = '';
  final TextEditingController _searchController = TextEditingController();

  Map<String, dynamic>? _selectedTeacher;

  // 6 Teachers matching the mockup design exactly
  List<Map<String, dynamic>> _teachers = [
    {
      'id': 'lakshmi',
      'name': 'Mrs. Lakshmi',
      'subject': 'Mathematics',
      'subjectRole': 'Mathematics Teacher',
      'classesSummary': 'Class: 6 - 8',
      'classesList': '6th, 7th, 8th',
      'qualification': 'M.Sc., B.Ed.',
      'experience': '8+ Years Experience',
      'category': 'Middle',
      'allCategories': ['All', 'Middle', 'Higher Secondary'],
      'subjectBg': Color(0xFFEFF6FF),
      'subjectColor': Color(0xFF1D61E7),
      'avatarGradient': [Color(0xFFFEF3C7), Color(0xFFFDE68A)],
      'avatarTextColor': Color(0xFFB45309),
      'avatarIcon': Icons.person_rounded,
      'isFemale': true,
      'bio':
          'Mrs. Lakshmi is a dedicated and passionate Mathematics teacher with over 8 years of experience. She focuses on making learning simple, interactive and interesting for students.',
      'officeHours': 'Monday - Friday\n09:00 AM - 03:00 PM',
      'phoneExt': 'Ext: 204',
      'email': 'lakshmi.m@jhschool.edu',
    },
    {
      'id': 'kumar',
      'name': 'Mr. Kumar',
      'subject': 'Science',
      'subjectRole': 'Science Teacher',
      'classesSummary': 'Class: 6 - 8',
      'classesList': '6th, 7th, 8th',
      'qualification': 'M.Sc. (Physics), B.Ed.',
      'experience': '10+ Years Experience',
      'category': 'Middle',
      'allCategories': ['All', 'Middle', 'Higher Secondary'],
      'subjectBg': Color(0xFFDCFCE7),
      'subjectColor': Color(0xFF16A34A),
      'avatarGradient': [Color(0xFFE0E7FF), Color(0xFFC7D2FE)],
      'avatarTextColor': Color(0xFF4338CA),
      'avatarIcon': Icons.person_rounded,
      'isFemale': false,
      'bio':
          'Mr. Kumar brings science concepts to life with practical experiments and interactive demonstrations. Known for mentoring state-level science exhibition winners.',
      'officeHours': 'Monday - Friday\n09:30 AM - 03:30 PM',
      'phoneExt': 'Ext: 208',
      'email': 'kumar.s@jhschool.edu',
    },
    {
      'id': 'priya',
      'name': 'Mrs. Priya',
      'subject': 'English',
      'subjectRole': 'English Language Teacher',
      'classesSummary': 'Class: 1 - 5',
      'classesList': '1st, 2nd, 3rd, 4th, 5th',
      'qualification': 'M.A. (English), B.Ed.',
      'experience': '6+ Years Experience',
      'category': 'Primary',
      'allCategories': ['All', 'Primary'],
      'subjectBg': Color(0xFFF3E8FF),
      'subjectColor': Color(0xFF9333EA),
      'avatarGradient': [Color(0xFFFCE7F3), Color(0xFFFBCFE8)],
      'avatarTextColor': Color(0xFFBE185D),
      'avatarIcon': Icons.person_rounded,
      'isFemale': true,
      'bio':
          'Mrs. Priya specializes in primary phonetics, creative storytelling, and reading comprehension. She fosters a welcoming and vibrant language-learning classroom.',
      'officeHours': 'Monday - Friday\n08:30 AM - 02:30 PM',
      'phoneExt': 'Ext: 211',
      'email': 'priya.e@jhschool.edu',
    },
    {
      'id': 'ramesh',
      'name': 'Mr. Ramesh',
      'subject': 'Social Science',
      'subjectRole': 'Social Science Teacher',
      'classesSummary': 'Class: 6 - 10',
      'classesList': '6th, 7th, 8th, 9th, 10th',
      'qualification': 'M.A. (History), M.Ed.',
      'experience': '12+ Years Experience',
      'category': 'Middle',
      'allCategories': ['All', 'Middle', 'Higher Secondary'],
      'subjectBg': Color(0xFFFFEDD5),
      'subjectColor': Color(0xFFEA580C),
      'avatarGradient': [Color(0xFFE2E8F0), Color(0xFFCBD5E1)],
      'avatarTextColor': Color(0xFF334155),
      'avatarIcon': Icons.person_rounded,
      'isFemale': false,
      'bio':
          'Mr. Ramesh is passionate about Indian history, global geography, and civic awareness. He uses visual timelines and interactive quizzes to make social studies engaging.',
      'officeHours': 'Monday - Friday\n09:00 AM - 03:00 PM',
      'phoneExt': 'Ext: 215',
      'email': 'ramesh.ss@jhschool.edu',
    },
    {
      'id': 'revathi',
      'name': 'Mrs. Revathi',
      'subject': 'Tamil',
      'subjectRole': 'Tamil Language Teacher',
      'classesSummary': 'Class: 1 - 10',
      'classesList': '1st to 10th Standard',
      'qualification': 'M.A. (Tamil Literature), B.Ed.',
      'experience': '14+ Years Experience',
      'category': 'Primary',
      'allCategories': ['All', 'Primary', 'Middle', 'Higher Secondary'],
      'subjectBg': Color(0xFFFEE2E2),
      'subjectColor': Color(0xFFDC2626),
      'avatarGradient': [Color(0xFFD1FAE5), Color(0xFFA7F3D0)],
      'avatarTextColor': Color(0xFF047857),
      'avatarIcon': Icons.person_rounded,
      'isFemale': true,
      'bio':
          'Mrs. Revathi is a revered Tamil language scholar with 14 years of teaching excellence, instilling deep cultural appreciation and classical literary fluency.',
      'officeHours': 'Monday - Friday\n09:00 AM - 02:00 PM',
      'phoneExt': 'Ext: 219',
      'email': 'revathi.t@jhschool.edu',
    },
    {
      'id': 'aravind',
      'name': 'Mr. Aravind',
      'subject': 'Computer Science',
      'subjectRole': 'Computer Science Teacher',
      'classesSummary': 'Class: 6 - 10',
      'classesList': '6th, 7th, 8th, 9th, 10th',
      'qualification': 'M.C.A., B.Ed.',
      'experience': '7+ Years Experience',
      'category': 'Middle',
      'allCategories': ['All', 'Middle', 'Higher Secondary'],
      'subjectBg': Color(0xFFE0F2FE),
      'subjectColor': Color(0xFF0284C7),
      'avatarGradient': [Color(0xFFCFFAFE), Color(0xFFA5F3FC)],
      'avatarTextColor': Color(0xFF0E7490),
      'avatarIcon': Icons.person_rounded,
      'isFemale': false,
      'bio':
          'Mr. Aravind leads the school robotics and coding lab. He teaches algorithms, Python, and digital citizenship with hands-on projects.',
      'officeHours': 'Monday - Friday\n10:00 AM - 04:00 PM',
      'phoneExt': 'Ext: 224',
      'email': 'aravind.cs@jhschool.edu',
    },
  ];

  @override
  void initState() {
    super.initState();
    if (widget.state?.hasApiSession == true) {
      _teachers = [];
      _selectedTeacher = null;
    } else {
      _selectedTeacher = _teachers.isNotEmpty ? _teachers[0] : null;
    }
    _loadLiveTeachers();
  }

  Future<void> _loadLiveTeachers() async {
    final state = widget.state;
    if (state == null || !state.hasApiSession) return;
    try {
      final acad = await state.studentService.fetchAcademicBootstrap();
      if (!mounted) return;
      final teachers = ((acad['teachers'] as List?) ?? const [])
          .whereType<Map<String, dynamic>>()
          .toList();
      if (teachers.isEmpty) {
        setState(() {
          _teachers = [];
          _selectedTeacher = null;
        });
        return;
      }

      const palette = [
        [Color(0xFFEFF6FF), Color(0xFF1D61E7), Color(0xFFFEF3C7), Color(0xFFFDE68A), Color(0xFFB45309)],
        [Color(0xFFDCFCE7), Color(0xFF16A34A), Color(0xFFE0E7FF), Color(0xFFC7D2FE), Color(0xFF4338CA)],
        [Color(0xFFF3E8FF), Color(0xFF9333EA), Color(0xFFFCE7F3), Color(0xFFFBCFE8), Color(0xFFBE185D)],
        [Color(0xFFE0F2FE), Color(0xFF0284C7), Color(0xFFCFFAFE), Color(0xFFA5F3FC), Color(0xFF0E7490)],
      ];
      setState(() {
        _teachers = teachers.asMap().entries.map((entry) {
          final t = entry.value;
          final c = palette[entry.key % palette.length];
          final name = (t['name'] ?? 'Teacher').toString();
          final desig = (t['designation'] ?? 'Faculty').toString();
          final empId = (t['employeeId'] ?? t['id'] ?? '').toString();
          return <String, dynamic>{
            'id': (t['id'] ?? empId).toString(),
            'name': name,
            'subject': desig,
            'subjectRole': desig,
            'classesSummary': 'Staff ID: $empId',
            'classesList': 'Primary & Middle',
            'qualification': desig,
            'experience': 'JH School Faculty',
            'category': 'Primary',
            'allCategories': ['All', 'Primary', 'Middle', 'Higher Secondary'],
            'subjectBg': c[0],
            'subjectColor': c[1],
            'avatarGradient': [c[2], c[3]],
            'avatarTextColor': c[4],
            'avatarIcon': Icons.person_rounded,
            'isFemale': name.startsWith('Mrs.') || name.startsWith('Ms.'),
            'bio': '$name serves as $desig at ${state.selectedInstitution.name}.',
            'officeHours': 'Monday - Friday\n09:00 AM - 03:30 PM',
            'phoneExt': empId,
            'email': '${empId.toLowerCase()}@jhschool.edu',
          };
        }).toList();
        _selectedTeacher = _teachers.isNotEmpty ? _teachers.first : null;
      });
    } catch (_) {
      // Keep mock fallback on error.
    }
  }

  @override
  void dispose() {
    _searchController.dispose();
    super.dispose();
  }

  Future<void> _handleRefresh() async {
    if (widget.state?.hasApiSession == true) {
      await _loadLiveTeachers();
    } else {
      await Future.delayed(const Duration(milliseconds: 500));
    }
    if (mounted) {
      setState(() => _refreshKey++);
    }
  }

  void _openDetail(Map<String, dynamic> teacher) {
    HapticFeedback.lightImpact();
    setState(() {
      _selectedTeacher = teacher;
      _currentView = 'detail';
    });
  }

  void _returnToList() {
    HapticFeedback.lightImpact();
    setState(() => _currentView = 'list');
  }

  List<Map<String, dynamic>> get _filteredTeachers {
    return _teachers.where((t) {
      final matchesFilter = _activeFilter == 'All' ||
          (t['allCategories'] as List).contains(_activeFilter);
      final query = _searchQuery.trim().toLowerCase();
      final matchesQuery = query.isEmpty ||
          (t['name'] as String).toLowerCase().contains(query) ||
          (t['subject'] as String).toLowerCase().contains(query);
      return matchesFilter && matchesQuery;
    }).toList();
  }

  @override
  Widget build(BuildContext context) {
    return PopScope(
      canPop: _currentView == 'list',
      onPopInvokedWithResult: (didPop, result) {
        if (didPop) return;
        if (_currentView == 'detail') {
          _returnToList();
        }
      },
      child: Scaffold(
        backgroundColor: const Color(0xFFF8FAFC),
        body: Column(
          children: [
            // Top App Bar with Royal Blue Header (Pinned at top)
            _buildTopAppBar(context),

            // Scrollable Directory & Profile Content
            Expanded(
              child: RefreshIndicator(
                color: const Color(0xFF0A65D8),
                backgroundColor: Colors.white,
                onRefresh: _handleRefresh,
                child: SingleChildScrollView(
                  physics: const AlwaysScrollableScrollPhysics(parent: BouncingScrollPhysics()),
                  key: ValueKey('teachers_scroll_${_currentView}_$_refreshKey'),
                  child: Padding(
                    padding: EdgeInsets.fromLTRB(16.w, 14.h, 16.w, 24.h),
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
                      child: _currentView == 'list'
                          ? _buildScreen1TeachersList()
                          : _buildScreen2TeacherDetail(),
                    ),
                  ),
                ),
              ),
            ),
          ],
        ),
      ),
    );
  }

  // --- Top App Bar ---
  Widget _buildTopAppBar(BuildContext context) {
    return Container(
      width: double.infinity,
      color: const Color(0xFF0A65D8),
      child: SafeArea(
        bottom: false,
        child: Padding(
          padding: EdgeInsets.symmetric(horizontal: 14.w, vertical: 10.h),
          child: Row(
            children: [
              IconButton(
                onPressed: () {
                  HapticFeedback.lightImpact();
                  if (_currentView == 'detail') {
                    _returnToList();
                  } else {
                    if (widget.state != null) {
                      widget.state!.navigate('dashboard');
                    } else {
                      Navigator.of(context).maybePop();
                    }
                  }
                },
                padding: EdgeInsets.zero,
                constraints: const BoxConstraints(),
                icon: Icon(
                  Icons.arrow_back_rounded,
                  color: Colors.white,
                  size: 26.sp,
                ),
              ),
              Expanded(
                child: Center(
                  child: Text(
                    'JH SCHOOL',
                    style: GoogleFonts.outfit(
                      fontSize: 20.sp,
                      fontWeight: FontWeight.w900,
                      color: Colors.white,
                      letterSpacing: 0.8,
                    ),
                  ),
                ),
              ),
              GestureDetector(
                onTap: () {
                  showModalBottomSheet(
                    context: context,
                    isScrollControlled: true,
                    backgroundColor: Colors.transparent,
                    builder: (_) => NotificationSheet(state: widget.state ?? AppState()),
                  );
                },
                child: Stack(
                  clipBehavior: Clip.none,
                  children: [
                    Icon(
                      Icons.notifications_rounded,
                      color: Colors.white,
                      size: 24.sp,
                    ),
                    Positioned(
                      right: 1,
                      top: 1,
                      child: Container(
                        width: 8.w,
                        height: 8.w,
                        decoration: BoxDecoration(
                          color: const Color(0xFFEF4444),
                          shape: BoxShape.circle,
                          border: Border.all(color: Colors.white, width: 1.5),
                        ),
                      ),
                    ),
                  ],
                ),
              ),
            ],
          ),
        ),
      ),
    );
  }

  // ============================================================================
  // --- SCREEN 1: TEACHERS LIST DIRECTORY ---
  // ============================================================================
  Widget _buildScreen1TeachersList() {
    final list = _filteredTeachers;

    return Column(
      key: const ValueKey('screen_1_teachers_list'),
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        // Header Row: Group circular icon + Teachers title
        Row(
          children: [
            Container(
              width: 50.w,
              height: 50.w,
              decoration: const BoxDecoration(
                color: Color(0xFFEFF6FF),
                shape: BoxShape.circle,
              ),
              child: Center(
                child: Icon(
                  Icons.groups_rounded,
                  color: const Color(0xFF1D61E7),
                  size: 28.sp,
                ),
              ),
            ),
            SizedBox(width: 14.w),
            Expanded(
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text(
                    'Teachers',
                    style: GoogleFonts.outfit(
                      fontSize: 22.sp,
                      fontWeight: FontWeight.w900,
                      color: const Color(0xFF0F172A),
                    ),
                  ),
                  SizedBox(height: 2.h),
                  Text(
                    'Meet our dedicated and experienced teachers.',
                    style: GoogleFonts.outfit(
                      fontSize: 12.5.sp,
                      fontWeight: FontWeight.w500,
                      color: const Color(0xFF64748B),
                    ),
                  ),
                ],
              ),
            ),
          ],
        ),

        SizedBox(height: 16.h),

        // Search Bar
        Container(
          decoration: BoxDecoration(
            color: const Color(0xFFF1F5F9),
            borderRadius: BorderRadius.circular(16.r),
          ),
          child: TextField(
            controller: _searchController,
            onChanged: (val) {
              setState(() => _searchQuery = val);
            },
            style: GoogleFonts.outfit(
              fontSize: 13.5.sp,
              color: const Color(0xFF0F172A),
              fontWeight: FontWeight.w600,
            ),
            decoration: InputDecoration(
              hintText: 'Search teacher name or subject...',
              hintStyle: GoogleFonts.outfit(
                fontSize: 13.sp,
                color: const Color(0xFF94A3B8),
              ),
              prefixIcon: Icon(
                Icons.search_rounded,
                color: const Color(0xFF64748B),
                size: 22.sp,
              ),
              suffixIcon: _searchQuery.isNotEmpty
                  ? IconButton(
                      icon: Icon(Icons.clear_rounded, size: 18.sp, color: const Color(0xFF64748B)),
                      onPressed: () {
                        _searchController.clear();
                        setState(() => _searchQuery = '');
                      },
                    )
                  : null,
              border: InputBorder.none,
              contentPadding: EdgeInsets.symmetric(horizontal: 14.w, vertical: 12.h),
            ),
          ),
        ),

        SizedBox(height: 14.h),

        // Category Filter Pills
        _buildFilterPills(),

        SizedBox(height: 16.h),

        // Teachers Cards List
        if (list.isEmpty)
          _buildEmptySearchResult()
        else
          for (final t in list) ...[
            _buildTeacherCard(t),
            SizedBox(height: 12.h),
          ],
      ],
    );
  }

  // --- Category Filter Pills ---
  Widget _buildFilterPills() {
    final filters = ['All', 'Primary', 'Middle', 'Higher Secondary'];

    return SingleChildScrollView(
      scrollDirection: Axis.horizontal,
      physics: const BouncingScrollPhysics(),
      child: Row(
        children: filters.map((filter) {
          final isSelected = _activeFilter == filter;
          return Padding(
            padding: EdgeInsets.only(right: 8.w),
            child: GestureDetector(
              behavior: HitTestBehavior.opaque,
              onTap: () {
                HapticFeedback.selectionClick();
                setState(() => _activeFilter = filter);
              },
              child: AnimatedContainer(
                duration: const Duration(milliseconds: 200),
                padding: EdgeInsets.symmetric(horizontal: 16.w, vertical: 8.h),
                decoration: BoxDecoration(
                  color: isSelected ? const Color(0xFF0A65D8) : const Color(0xFFF1F5F9),
                  borderRadius: BorderRadius.circular(14.r),
                ),
                child: Text(
                  filter,
                  style: GoogleFonts.outfit(
                    fontSize: 12.5.sp,
                    fontWeight: isSelected ? FontWeight.w800 : FontWeight.w600,
                    color: isSelected ? Colors.white : const Color(0xFF64748B),
                  ),
                ),
              ),
            ),
          );
        }).toList(),
      ),
    );
  }

  // --- Teacher Card ---
  Widget _buildTeacherCard(Map<String, dynamic> t) {
    return Material(
      color: Colors.transparent,
      borderRadius: BorderRadius.circular(18.r),
      child: InkWell(
        onTap: () => _openDetail(t),
        borderRadius: BorderRadius.circular(18.r),
        splashColor: const Color(0xFF0A65D8).withValues(alpha: 0.1),
        highlightColor: const Color(0xFF0A65D8).withValues(alpha: 0.05),
        child: Container(
          padding: EdgeInsets.all(12.w),
          decoration: BoxDecoration(
            color: Colors.white,
            borderRadius: BorderRadius.circular(18.r),
            border: Border.all(color: const Color(0xFFE2E8F0), width: 1.2),
            boxShadow: [
              BoxShadow(
                color: const Color(0xFF0F172A).withValues(alpha: 0.04),
                blurRadius: 10,
                offset: const Offset(0, 3),
              ),
            ],
          ),
          child: Row(
            children: [
              // Teacher Avatar / Portrait
              _buildTeacherAvatar(t, size: 68.w),

              SizedBox(width: 14.w),

              // Middle Information
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(
                      t['name'] as String,
                      maxLines: 1,
                      overflow: TextOverflow.ellipsis,
                      style: GoogleFonts.outfit(
                        fontSize: 16.sp,
                        fontWeight: FontWeight.w800,
                        color: const Color(0xFF0F172A),
                      ),
                    ),
                    SizedBox(height: 5.h),
                    Container(
                      padding: EdgeInsets.symmetric(horizontal: 10.w, vertical: 3.h),
                      decoration: BoxDecoration(
                        color: t['subjectBg'] as Color,
                        borderRadius: BorderRadius.circular(8.r),
                      ),
                      child: Text(
                        t['subject'] as String,
                        style: GoogleFonts.outfit(
                          fontSize: 11.5.sp,
                          fontWeight: FontWeight.w700,
                          color: t['subjectColor'] as Color,
                        ),
                      ),
                    ),
                    SizedBox(height: 4.h),
                    Text(
                      t['classesSummary'] as String,
                      style: GoogleFonts.outfit(
                        fontSize: 12.sp,
                        fontWeight: FontWeight.w500,
                        color: const Color(0xFF64748B),
                      ),
                    ),
                  ],
                ),
              ),

              // Chevron Right
              Icon(
                Icons.chevron_right_rounded,
                color: const Color(0xFF0F172A),
                size: 24.sp,
              ),
            ],
          ),
        ),
      ),
    );
  }

  // --- Avatar / Portrait Generator ---
  Widget _buildTeacherAvatar(Map<String, dynamic> t, {required double size}) {
    final List<Color> gradient = List<Color>.from(t['avatarGradient'] as List);
    final Color textColor = t['avatarTextColor'] as Color;
    final String name = t['name'] as String;
    final String initial = name.replaceAll('Mrs. ', '').replaceAll('Mr. ', '').trim().substring(0, 1);
    final bool isFemale = t['isFemale'] as bool? ?? false;

    return Container(
      width: size,
      height: size,
      decoration: BoxDecoration(
        gradient: LinearGradient(
          colors: gradient,
          begin: Alignment.topLeft,
          end: Alignment.bottomRight,
        ),
        borderRadius: BorderRadius.circular(16.r),
        border: Border.all(color: Colors.white, width: 2.0),
        boxShadow: [
          BoxShadow(
            color: gradient[1].withValues(alpha: 0.35),
            blurRadius: 8,
            offset: const Offset(0, 3),
          ),
        ],
      ),
      child: Stack(
        alignment: Alignment.center,
        children: [
          // Background subtle motif
          Positioned(
            right: -6,
            bottom: -6,
            child: Icon(
              isFemale ? Icons.face_3_rounded : Icons.face_6_rounded,
              color: textColor.withValues(alpha: 0.15),
              size: size * 0.7,
            ),
          ),
          Center(
            child: Column(
              mainAxisSize: MainAxisSize.min,
              children: [
                Icon(
                  isFemale ? Icons.face_3_rounded : Icons.face_6_rounded,
                  color: textColor,
                  size: size * 0.45,
                ),
                Text(
                  initial,
                  style: GoogleFonts.outfit(
                    fontSize: (size * 0.22).sp,
                    fontWeight: FontWeight.w900,
                    color: textColor,
                    height: 1.0,
                  ),
                ),
              ],
            ),
          ),
        ],
      ),
    );
  }

  // --- Empty State ---
  Widget _buildEmptySearchResult() {
    return Container(
      width: double.infinity,
      padding: EdgeInsets.symmetric(vertical: 36.h, horizontal: 20.w),
      decoration: BoxDecoration(
        color: Colors.white,
        borderRadius: BorderRadius.circular(18.r),
        border: Border.all(color: const Color(0xFFE2E8F0)),
      ),
      child: Column(
        children: [
          Icon(Icons.search_off_rounded, size: 48.sp, color: const Color(0xFF94A3B8)),
          SizedBox(height: 12.h),
          Text(
            'No Teachers Found',
            style: GoogleFonts.outfit(
              fontSize: 16.sp,
              fontWeight: FontWeight.w800,
              color: const Color(0xFF0F172A),
            ),
          ),
          SizedBox(height: 4.h),
          Text(
            'No teachers match your search query or selected filter.',
            textAlign: TextAlign.center,
            style: GoogleFonts.outfit(
              fontSize: 12.5.sp,
              color: const Color(0xFF64748B),
            ),
          ),
        ],
      ),
    );
  }

  // ============================================================================
  // --- SCREEN 2: TEACHER PROFILE DETAIL ---
  // ============================================================================
  Widget _buildScreen2TeacherDetail() {
    final t = _selectedTeacher;
    if (t == null) return const SizedBox.shrink();

    return Column(
      key: const ValueKey('screen_2_teacher_detail'),
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        // 1. Top Profile Header Card
        _buildTeacherHeaderCard(t),

        SizedBox(height: 18.h),

        // 2. Four Quick Action Buttons (Message | Call | Schedule | Class Materials)
        _buildActionButtonsRow(t),

        SizedBox(height: 22.h),

        // 3. About Teacher Section
        _buildSectionHeader(icon: Icons.person_rounded, title: 'About Teacher'),
        SizedBox(height: 8.h),
        Container(
          width: double.infinity,
          padding: EdgeInsets.all(14.w),
          decoration: BoxDecoration(
            color: const Color(0xFFF8FAFC),
            borderRadius: BorderRadius.circular(16.r),
            border: Border.all(color: const Color(0xFFE2E8F0)),
          ),
          child: Text(
            t['bio'] as String,
            style: GoogleFonts.outfit(
              fontSize: 13.sp,
              color: const Color(0xFF334155),
              height: 1.5,
              fontWeight: FontWeight.w500,
            ),
          ),
        ),

        SizedBox(height: 18.h),

        // 4. Subjects Handled Section
        _buildSectionHeader(icon: Icons.menu_book_rounded, title: 'Subjects Handled'),
        SizedBox(height: 8.h),
        Container(
          padding: EdgeInsets.symmetric(horizontal: 14.w, vertical: 8.h),
          decoration: BoxDecoration(
            color: t['subjectBg'] as Color,
            borderRadius: BorderRadius.circular(12.r),
          ),
          child: Text(
            t['subject'] as String,
            style: GoogleFonts.outfit(
              fontSize: 13.5.sp,
              fontWeight: FontWeight.w700,
              color: t['subjectColor'] as Color,
            ),
          ),
        ),

        SizedBox(height: 18.h),

        // 5. Classes Section
        _buildSectionHeader(icon: Icons.groups_rounded, title: 'Classes'),
        SizedBox(height: 8.h),
        Container(
          width: double.infinity,
          padding: EdgeInsets.symmetric(horizontal: 14.w, vertical: 12.h),
          decoration: BoxDecoration(
            color: const Color(0xFFF8FAFC),
            borderRadius: BorderRadius.circular(14.r),
            border: Border.all(color: const Color(0xFFE2E8F0)),
          ),
          child: Text(
            t['classesList'] as String,
            style: GoogleFonts.outfit(
              fontSize: 13.5.sp,
              fontWeight: FontWeight.w600,
              color: const Color(0xFF334155),
            ),
          ),
        ),

        SizedBox(height: 18.h),

        // 6. Office Hours Section
        _buildSectionHeader(icon: Icons.access_time_filled_rounded, title: 'Office Hours'),
        SizedBox(height: 8.h),
        Container(
          width: double.infinity,
          padding: EdgeInsets.symmetric(horizontal: 14.w, vertical: 12.h),
          decoration: BoxDecoration(
            color: const Color(0xFFF8FAFC),
            borderRadius: BorderRadius.circular(14.r),
            border: Border.all(color: const Color(0xFFE2E8F0)),
          ),
          child: Text(
            t['officeHours'] as String,
            style: GoogleFonts.outfit(
              fontSize: 13.sp,
              fontWeight: FontWeight.w600,
              color: const Color(0xFF334155),
              height: 1.4,
            ),
          ),
        ),
      ],
    );
  }

  // --- Profile Header Card ---
  Widget _buildTeacherHeaderCard(Map<String, dynamic> t) {
    return Container(
      width: double.infinity,
      padding: EdgeInsets.all(14.w),
      decoration: BoxDecoration(
        color: Colors.white,
        borderRadius: BorderRadius.circular(20.r),
        border: Border.all(color: const Color(0xFFE2E8F0), width: 1.2),
        boxShadow: [
          BoxShadow(
            color: const Color(0xFF0F172A).withValues(alpha: 0.04),
            blurRadius: 12,
            offset: const Offset(0, 4),
          ),
        ],
      ),
      child: Row(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          // Left Portrait
          _buildTeacherAvatar(t, size: 90.w),

          SizedBox(width: 14.w),

          // Right Details
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(
                  t['name'] as String,
                  style: GoogleFonts.outfit(
                    fontSize: 20.sp,
                    fontWeight: FontWeight.w900,
                    color: const Color(0xFF0F172A),
                  ),
                ),
                SizedBox(height: 4.h),
                Container(
                  padding: EdgeInsets.symmetric(horizontal: 10.w, vertical: 3.h),
                  decoration: BoxDecoration(
                    color: t['subjectBg'] as Color,
                    borderRadius: BorderRadius.circular(8.r),
                  ),
                  child: Text(
                    t['subjectRole'] as String,
                    style: GoogleFonts.outfit(
                      fontSize: 11.5.sp,
                      fontWeight: FontWeight.w700,
                      color: t['subjectColor'] as Color,
                    ),
                  ),
                ),
                SizedBox(height: 8.h),
                _detailMetaRow(Icons.school_rounded, t['qualification'] as String),
                SizedBox(height: 4.h),
                _detailMetaRow(Icons.work_rounded, t['experience'] as String),
                SizedBox(height: 4.h),
                _detailMetaRow(Icons.groups_rounded, 'Classes: ${t['classesList']}'),
              ],
            ),
          ),
        ],
      ),
    );
  }

  Widget _detailMetaRow(IconData icon, String label) {
    return Row(
      children: [
        Icon(icon, size: 14.sp, color: const Color(0xFF1D61E7)),
        SizedBox(width: 6.w),
        Expanded(
          child: Text(
            label,
            maxLines: 1,
            overflow: TextOverflow.ellipsis,
            style: GoogleFonts.outfit(
              fontSize: 12.sp,
              fontWeight: FontWeight.w600,
              color: const Color(0xFF475569),
            ),
          ),
        ),
      ],
    );
  }

  // --- Four Quick Action Buttons ---
  Widget _buildActionButtonsRow(Map<String, dynamic> t) {
    return Row(
      mainAxisAlignment: MainAxisAlignment.spaceAround,
      children: [
        _actionItem(
          icon: Icons.mail_rounded,
          label: 'Message',
          bg: const Color(0xFFEFF6FF),
          iconColor: const Color(0xFF1D61E7),
          onTap: () => _showMessageModal(t),
        ),
        _actionItem(
          icon: Icons.call_rounded,
          label: 'Call',
          bg: const Color(0xFFDCFCE7),
          iconColor: const Color(0xFF16A34A),
          onTap: () => _showCallModal(t),
        ),
        _actionItem(
          icon: Icons.calendar_month_rounded,
          label: 'Schedule',
          bg: const Color(0xFFF3E8FF),
          iconColor: const Color(0xFF9333EA),
          onTap: () => _showScheduleModal(t),
        ),
        _actionItem(
          icon: Icons.description_rounded,
          label: 'Class Materials',
          bg: const Color(0xFFFFEDD5),
          iconColor: const Color(0xFFEA580C),
          onTap: () {
            if (widget.state != null) {
              widget.state!.navigate('subject');
            } else {
              ScaffoldMessenger.of(context).showSnackBar(
                SnackBar(content: Text('Opening ${t['subject']} study materials...')),
              );
            }
          },
        ),
      ],
    );
  }

  Widget _actionItem({
    required IconData icon,
    required String label,
    required Color bg,
    required Color iconColor,
    required VoidCallback onTap,
  }) {
    return Expanded(
      child: GestureDetector(
        onTap: () {
          HapticFeedback.lightImpact();
          onTap();
        },
        behavior: HitTestBehavior.opaque,
        child: Column(
          mainAxisSize: MainAxisSize.min,
          children: [
            Container(
              width: 48.w,
              height: 48.w,
              decoration: BoxDecoration(
                color: bg,
                shape: BoxShape.circle,
              ),
              child: Center(
                child: Icon(icon, color: iconColor, size: 23.sp),
              ),
            ),
            SizedBox(height: 6.h),
            FittedBox(
              fit: BoxFit.scaleDown,
              child: Text(
                label,
                textAlign: TextAlign.center,
                style: GoogleFonts.outfit(
                  fontSize: 11.sp,
                  fontWeight: FontWeight.w700,
                  color: const Color(0xFF0F172A),
                ),
              ),
            ),
          ],
        ),
      ),
    );
  }

  Widget _buildSectionHeader({required IconData icon, required String title}) {
    return Row(
      children: [
        Icon(icon, size: 18.sp, color: const Color(0xFF1D61E7)),
        SizedBox(width: 8.w),
        Text(
          title,
          style: GoogleFonts.outfit(
            fontSize: 16.sp,
            fontWeight: FontWeight.w800,
            color: const Color(0xFF0F172A),
          ),
        ),
      ],
    );
  }

  // --- Modals for Interactive Quick Actions ---
  void _showMessageModal(Map<String, dynamic> t) {
    final textCtrl = TextEditingController();
    showModalBottomSheet(
      context: context,
      isScrollControlled: true,
      backgroundColor: Colors.transparent,
      builder: (ctx) => Padding(
        padding: EdgeInsets.only(bottom: MediaQuery.of(ctx).viewInsets.bottom),
        child: Container(
          padding: EdgeInsets.fromLTRB(20.w, 16.h, 20.w, 24.h),
          decoration: BoxDecoration(
            color: Colors.white,
            borderRadius: BorderRadius.vertical(top: Radius.circular(24.r)),
          ),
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
                    borderRadius: BorderRadius.circular(2.r),
                  ),
                ),
              ),
              SizedBox(height: 14.h),
              Text(
                'Message ${t['name']}',
                style: GoogleFonts.outfit(
                  fontSize: 18.sp,
                  fontWeight: FontWeight.w900,
                  color: const Color(0xFF0F172A),
                ),
              ),
              SizedBox(height: 4.h),
              Text(
                'Subject: ${t['subject']}',
                style: GoogleFonts.outfit(fontSize: 12.5.sp, color: const Color(0xFF64748B)),
              ),
              SizedBox(height: 12.h),
              TextField(
                controller: textCtrl,
                maxLines: 4,
                decoration: InputDecoration(
                  hintText: 'Type your message or doubt here...',
                  filled: true,
                  fillColor: const Color(0xFFF8FAFC),
                  border: OutlineInputBorder(
                    borderRadius: BorderRadius.circular(14.r),
                    borderSide: const BorderSide(color: Color(0xFFE2E8F0)),
                  ),
                ),
              ),
              SizedBox(height: 16.h),
              SizedBox(
                width: double.infinity,
                height: 46.h,
                child: ElevatedButton(
                  style: ElevatedButton.styleFrom(
                    backgroundColor: const Color(0xFF0A65D8),
                    foregroundColor: Colors.white,
                    shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(12.r)),
                  ),
                  onPressed: () {
                    Navigator.of(ctx).pop();
                    ScaffoldMessenger.of(context).showSnackBar(
                      SnackBar(
                        content: Text('Message sent to ${t['name']} successfully!'),
                        backgroundColor: const Color(0xFF16A34A),
                      ),
                    );
                  },
                  child: Text('Send Message', style: GoogleFonts.outfit(fontWeight: FontWeight.w700)),
                ),
              ),
            ],
          ),
        ),
      ),
    );
  }

  void _showCallModal(Map<String, dynamic> t) {
    showModalBottomSheet(
      context: context,
      backgroundColor: Colors.transparent,
      builder: (ctx) => Container(
        padding: EdgeInsets.fromLTRB(20.w, 16.h, 20.w, 24.h),
        decoration: BoxDecoration(
          color: Colors.white,
          borderRadius: BorderRadius.vertical(top: Radius.circular(24.r)),
        ),
        child: Column(
          mainAxisSize: MainAxisSize.min,
          children: [
            Container(
              width: 54.w,
              height: 54.w,
              decoration: const BoxDecoration(
                color: Color(0xFFDCFCE7),
                shape: BoxShape.circle,
              ),
              child: Center(
                child: Icon(Icons.call_rounded, color: const Color(0xFF16A34A), size: 28.sp),
              ),
            ),
            SizedBox(height: 12.h),
            Text(
              'Call ${t['name']}',
              style: GoogleFonts.outfit(fontSize: 18.sp, fontWeight: FontWeight.w900),
            ),
            SizedBox(height: 6.h),
            Text(
              'JH School Intercom: ${t['phoneExt']}\nSchool Office: +91 44 2847 1234',
              textAlign: TextAlign.center,
              style: GoogleFonts.outfit(fontSize: 13.sp, color: const Color(0xFF64748B), height: 1.4),
            ),
            SizedBox(height: 18.h),
            SizedBox(
              width: double.infinity,
              height: 46.h,
              child: ElevatedButton(
                style: ElevatedButton.styleFrom(
                  backgroundColor: const Color(0xFF16A34A),
                  foregroundColor: Colors.white,
                  shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(12.r)),
                ),
                onPressed: () {
                  Navigator.of(ctx).pop();
                  ScaffoldMessenger.of(context).showSnackBar(
                    SnackBar(content: Text('Connecting to ${t['phoneExt']}...')),
                  );
                },
                child: Text('Call Now', style: GoogleFonts.outfit(fontWeight: FontWeight.w700)),
              ),
            ),
          ],
        ),
      ),
    );
  }

  void _showScheduleModal(Map<String, dynamic> t) {
    showModalBottomSheet(
      context: context,
      backgroundColor: Colors.transparent,
      builder: (ctx) => Container(
        padding: EdgeInsets.fromLTRB(20.w, 16.h, 20.w, 24.h),
        decoration: BoxDecoration(
          color: Colors.white,
          borderRadius: BorderRadius.vertical(top: Radius.circular(24.r)),
        ),
        child: Column(
          mainAxisSize: MainAxisSize.min,
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Text(
              'Schedule Appointment with ${t['name']}',
              style: GoogleFonts.outfit(fontSize: 17.sp, fontWeight: FontWeight.w900),
            ),
            SizedBox(height: 6.h),
            Text(
              'Available during office hours: ${t['officeHours'].toString().replaceAll('\n', ' ')}',
              style: GoogleFonts.outfit(fontSize: 12.5.sp, color: const Color(0xFF64748B)),
            ),
            SizedBox(height: 16.h),
            Wrap(
              spacing: 8.w,
              children: ['Today 02:00 PM', 'Tomorrow 10:30 AM', 'Tomorrow 02:30 PM'].map((slot) {
                return Chip(
                  label: Text(slot, style: GoogleFonts.outfit(fontSize: 12.sp, fontWeight: FontWeight.w600)),
                  backgroundColor: const Color(0xFFEFF6FF),
                );
              }).toList(),
            ),
            SizedBox(height: 16.h),
            SizedBox(
              width: double.infinity,
              height: 46.h,
              child: ElevatedButton(
                style: ElevatedButton.styleFrom(
                  backgroundColor: const Color(0xFF9333EA),
                  foregroundColor: Colors.white,
                  shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(12.r)),
                ),
                onPressed: () {
                  Navigator.of(ctx).pop();
                  ScaffoldMessenger.of(context).showSnackBar(
                    SnackBar(
                      content: Text('Meeting request sent to ${t['name']}!'),
                      backgroundColor: const Color(0xFF9333EA),
                    ),
                  );
                },
                child: Text('Confirm Slot', style: GoogleFonts.outfit(fontWeight: FontWeight.w700)),
              ),
            ),
          ],
        ),
      ),
    );
  }
}
