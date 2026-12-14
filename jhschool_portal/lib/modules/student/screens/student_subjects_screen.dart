import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:flutter_screenutil/flutter_screenutil.dart';
import 'package:google_fonts/google_fonts.dart';
import 'package:jhschool_portal/state/app_state.dart';
import 'package:jhschool_portal/widgets/notification_sheet.dart';

class StudentSubjectsScreen extends StatefulWidget {
  final AppState? state;

  const StudentSubjectsScreen({super.key, this.state});

  @override
  State<StudentSubjectsScreen> createState() => _StudentSubjectsScreenState();
}

class _StudentSubjectsScreenState extends State<StudentSubjectsScreen> {
  int _refreshKey = 0;
  String _currentView = 'list'; // 'list' or 'detail'
  String _activeSubjectFilter = 'All';
  String _activeMaterialFilter = 'All';
  int _selectedSubjectIndex = 0;

  final List<String> _subjectFilters = const ['All', 'Core', 'Language', 'Activity'];
  final List<String> _materialFilters = const ['All', 'Notes', 'Worksheets', 'Question Papers', 'Others'];

  List<Map<String, dynamic>> _subjects = List<Map<String, dynamic>>.from(_defaultSubjects);

  static const List<Map<String, dynamic>> _defaultSubjects = [
    {
      'id': 'maths',
      'name': 'Mathematics',
      'teacher': 'Mrs. Lakshmi',
      'category': 'Core',
      'color': Color(0xFF2563EB), // Blue
      'iconType': 'math',
      'materials': [
        {
          'title': 'Chapter 1 - Number System',
          'type': 'Notes',
          'size': '2.4 MB',
          'date': '12 Sep 2025',
          'totalPages': 24,
          'contentIntro': 'A number system is a way of representing numbers using symbols. It includes natural numbers, whole numbers, integers, rational numbers and real numbers.',
          'contentTypes': '• Natural Numbers: 1, 2, 3, 4, 5, ...\n• Whole Numbers: 0, 1, 2, 3, 4, ...\n• Integers: ... -3, -2, -1, 0, 1, 2, 3, ...\n• Rational Numbers: Fractions p/q where q ≠ 0',
        },
        {
          'title': 'Chapter 2 - Simple Equations',
          'type': 'Notes',
          'size': '1.8 MB',
          'date': '18 Sep 2025',
          'totalPages': 18,
          'contentIntro': 'An algebraic equation is an equality involving variables and constants. Solving an equation means finding the value that satisfies the equation.',
          'contentTypes': '• Linear equation in one variable: ax + b = c\n• Balancing method: Perform identical operations on both sides\n• Transposition method: Shift terms across the equals sign',
        },
        {
          'title': 'Chapter 3 - Algebra',
          'type': 'Notes',
          'size': '2.1 MB',
          'date': '25 Sep 2025',
          'totalPages': 20,
          'contentIntro': 'Algebra deals with symbols and the arithmetic rules for manipulating those symbols. These symbols represent varying quantities.',
          'contentTypes': '• Monomials, Binomials, and Polynomials\n• Addition and Subtraction of Algebraic Expressions\n• Like and Unlike terms',
        },
        {
          'title': 'Term 1 Important Questions',
          'type': 'Question Papers',
          'size': '1.5 MB',
          'date': '01 Oct 2025',
          'totalPages': 12,
          'contentIntro': 'Curated collection of most frequently evaluated problems for Term 1 examinations.',
          'contentTypes': '• Section A: 10 Objective MCQs (10 Marks)\n• Section B: 5 Short Answer Questions (10 Marks)\n• Section C: 4 Long Word Problems (20 Marks)',
        },
        {
          'title': 'Term 1 Syllabus',
          'type': 'Others',
          'size': '650 KB',
          'date': '01 Oct 2025',
          'totalPages': 4,
          'contentIntro': 'Official prescribed curriculum breakdown for Class III - B Term 1 academic cycle.',
          'contentTypes': '• Chapters 1 to 5 covered in full\n• Practical Geometry and Shapes introduction\n• Mental Maths assessment criteria',
        },
      ],
    },
    {
      'id': 'science',
      'name': 'Science',
      'teacher': 'Mr. Kumar',
      'category': 'Core',
      'color': Color(0xFF10B981), // Green
      'iconType': 'science',
      'materials': [
        {
          'title': 'Chapter 1 - Living and Non-Living',
          'type': 'Notes',
          'size': '2.1 MB',
          'date': '10 Sep 2025',
          'totalPages': 16,
          'contentIntro': 'Living things breathe, grow, reproduce, and need food. Non-living things do not exhibit these vital life processes.',
          'contentTypes': '• Characteristics of Plants and Animals\n• Natural vs Man-made non-living things',
        },
        {
          'title': 'Chapter 2 - Plants & Photosynthesis',
          'type': 'Worksheets',
          'size': '1.6 MB',
          'date': '20 Sep 2025',
          'totalPages': 14,
          'contentIntro': 'Plants produce their own food through photosynthesis using sunlight, chlorophyll, water, and carbon dioxide.',
          'contentTypes': '• Parts of a Leaf: Petiole, Lamina, Veins\n• Stomata and gas exchange mechanism',
        },
      ],
    },
    {
      'id': 'english',
      'name': 'English',
      'teacher': 'Mrs. Priya',
      'category': 'Language',
      'color': Color(0xFF8B5CF6), // Purple
      'iconType': 'english',
      'materials': [
        {
          'title': 'Grammar Unit 1 - Nouns & Pronouns',
          'type': 'Notes',
          'size': '1.9 MB',
          'date': '08 Sep 2025',
          'totalPages': 15,
          'contentIntro': 'A noun is a naming word for a person, place, animal, or thing. A pronoun is used in place of a noun.',
          'contentTypes': '• Proper, Common, Collective, and Abstract Nouns\n• Personal Pronouns and Subject-Verb Agreement',
        },
      ],
    },
    {
      'id': 'social',
      'name': 'Social Science',
      'teacher': 'Mr. Ramesh',
      'category': 'Core',
      'color': Color(0xFFF97316), // Orange
      'iconType': 'social',
      'materials': [
        {
          'title': 'Our Earth & Continents',
          'type': 'Notes',
          'size': '2.6 MB',
          'date': '15 Sep 2025',
          'totalPages': 22,
          'contentIntro': 'Earth is the third planet from the sun and the only known planet that supports life with oceans and landmasses.',
          'contentTypes': '• 7 Continents and 5 Oceans of the World\n• Latitudes, Longitudes, and Equator facts',
        },
      ],
    },
    {
      'id': 'tamil',
      'name': 'Tamil',
      'teacher': 'Mrs. Revathi',
      'category': 'Language',
      'color': Color(0xFFEC4899), // Pink
      'iconType': 'tamil',
      'materials': [
        {
          'title': 'பாடம் 1 - தமிழ் அமுது',
          'type': 'Notes',
          'size': '1.4 MB',
          'date': '12 Sep 2025',
          'totalPages': 12,
          'contentIntro': 'தமிழுக்கும் அமுதென்று பேர் - அந்தத் தமிழ் இன்பத் தமிழ் எங்கள் உயிருக்கு நேர்.',
          'contentTypes': '• செய்யுள் விளக்கம் மற்றும் சொற்பொருள்\n• வினா விடை குறிப்புகள்',
        },
      ],
    },
    {
      'id': 'hindi',
      'name': 'Hindi',
      'teacher': 'Mrs. Anjali',
      'category': 'Language',
      'color': Color(0xFFEAB308), // Yellow
      'iconType': 'hindi',
      'materials': [
        {
          'title': 'पाठ 1 - कक्कू (कविता)',
          'type': 'Notes',
          'size': '1.7 MB',
          'date': '14 Sep 2025',
          'totalPages': 10,
          'contentIntro': 'नाम है उसका कक्कू, कक्कू माने कोयल होता, लेकिन यह तो दिन भर रोता!',
          'contentTypes': '• कविता का भावार्थ और शब्दार्थ\n• अभ्यास प्रश्नोत्तर',
        },
      ],
    },
    {
      'id': 'computer',
      'name': 'Computer Science',
      'teacher': 'Mr. Aravind',
      'category': 'Activity',
      'color': Color(0xFF0284C7), // Sky Blue
      'iconType': 'computer',
      'materials': [
        {
          'title': 'Hardware & Software Basics',
          'type': 'Notes',
          'size': '2.2 MB',
          'date': '16 Sep 2025',
          'totalPages': 18,
          'contentIntro': 'Hardware refers to physical computer parts you can touch. Software consists of programs and operating instructions.',
          'contentTypes': '• Input Devices: Keyboard, Mouse, Scanner\n• Output Devices: Monitor, Printer, Speakers',
        },
      ],
    },
    {
      'id': 'pe',
      'name': 'Physical Education',
      'teacher': 'Mr. Suresh',
      'category': 'Activity',
      'color': Color(0xFFEF4444), // Red
      'iconType': 'pe',
      'materials': [
        {
          'title': 'Physical Fitness & Athletics Rules',
          'type': 'Others',
          'size': '1.1 MB',
          'date': '20 Sep 2025',
          'totalPages': 8,
          'contentIntro': 'Basic conditioning exercises, warming up routines, and safety guidelines for playground sports.',
          'contentTypes': '• Daily warm-up stretching routines\n• Track and field track lane protocols',
        },
      ],
    },
  ];

  @override
  void initState() {
    super.initState();
    if (widget.state?.hasApiSession == true) {
      _subjects = [];
    }
    _loadLiveSubjects();
  }

  Future<void> _loadLiveSubjects() async {
    final state = widget.state;
    if (state == null || !state.hasApiSession) return;
    try {
      final acad = await state.studentService.fetchAcademicBootstrap();
      if (!mounted) return;
      final subjects = ((acad['subjects'] as List?) ?? const [])
          .whereType<Map<String, dynamic>>()
          .toList();
      final teachers = ((acad['teachers'] as List?) ?? const [])
          .whereType<Map<String, dynamic>>()
          .toList();
      final allocations = ((acad['teacherAllocations'] as List?) ?? const [])
          .whereType<Map<String, dynamic>>()
          .toList();
      if (subjects.isEmpty) {
        setState(() => _subjects = []);
        return;
      }

      final teacherMap = <String, String>{
        for (final t in teachers)
          (t['id'] ?? '').toString(): (t['name'] ?? 'Faculty').toString(),
      };
      const palette = [
        Color(0xFF2563EB),
        Color(0xFF10B981),
        Color(0xFF8B5CF6),
        Color(0xFFF59E0B),
        Color(0xFFEC4899),
        Color(0xFF0284C7),
      ];
      setState(() {
        _subjects = subjects.asMap().entries.map((entry) {
          final s = entry.value;
          final sid = (s['id'] ?? '').toString();
          final name = (s['name'] ?? 'Subject').toString();
          final type = (s['type'] ?? 'Theory').toString();
          final category = type == 'Language'
              ? 'Language'
              : type == 'Other'
                  ? 'Activity'
                  : 'Core';
          final alloc = allocations.firstWhere(
            (a) => (a['subjectId'] ?? '').toString() == sid,
            orElse: () => const {},
          );
          final teacherName = teacherMap[(alloc['teacherId'] ?? '').toString()] ?? 'Assigned Faculty';
          final lower = name.toLowerCase();
          final iconType = lower.contains('math')
              ? 'math'
              : lower.contains('science')
                  ? 'science'
                  : lower.contains('english')
                      ? 'english'
                      : lower.contains('computer')
                          ? 'computer'
                          : lower.contains('physical')
                              ? 'pe'
                              : 'social';
          final desc = (s['description'] ?? name).toString();
          final code = (s['code'] ?? sid).toString();
          return <String, dynamic>{
            'id': sid,
            'name': name,
            'teacher': teacherName,
            'category': category,
            'color': palette[entry.key % palette.length],
            'iconType': iconType,
            'materials': [
              {
                'title': '$code - $name Syllabus',
                'type': 'Notes',
                'size': '1.2 MB',
                'date': '2026-2027',
                'totalPages': 10,
                'contentIntro': desc,
                'contentTypes': '• Subject Code: $code\n• Category: $type\n• Faculty: $teacherName',
              },
            ],
          };
        }).toList();
      });
    } catch (_) {
      // Keep mock fallback on error.
    }
  }

  List<Map<String, dynamic>> get _filteredSubjects {
    if (_activeSubjectFilter == 'All') return _subjects;
    return _subjects.where((s) => s['category'] == _activeSubjectFilter).toList();
  }

  Future<void> _handleRefresh() async {
    if (widget.state?.hasApiSession == true) {
      await _loadLiveSubjects();
    } else {
      await Future.delayed(const Duration(milliseconds: 600));
    }
    if (mounted) {
      setState(() {
        _refreshKey++;
      });
    }
  }

  void _openSubjectDetail(int index) {
    HapticFeedback.lightImpact();
    setState(() {
      _selectedSubjectIndex = index;
      _activeMaterialFilter = 'All';
      _currentView = 'detail';
    });
  }

  void _returnToList() {
    HapticFeedback.lightImpact();
    setState(() {
      _currentView = 'list';
    });
  }

  void _openPdfReaderModal(Map<String, dynamic> material) {
    HapticFeedback.lightImpact();
    showModalBottomSheet(
      context: context,
      isScrollControlled: true,
      backgroundColor: Colors.transparent,
      builder: (ctx) => Container(
        height: MediaQuery.of(ctx).size.height * 0.88,
        decoration: BoxDecoration(
          color: const Color(0xFF1E293B),
          borderRadius: BorderRadius.vertical(top: Radius.circular(24.r)),
        ),
        child: Column(
          children: [
            // Dark PDF Reader Top Toolbar
            Container(
              padding: EdgeInsets.symmetric(horizontal: 14.w, vertical: 12.h),
              decoration: const BoxDecoration(
                color: Color(0xFF0F172A),
                borderRadius: BorderRadius.vertical(top: Radius.circular(24)),
              ),
              child: Row(
                children: [
                  IconButton(
                    icon: const Icon(Icons.arrow_back_rounded, color: Colors.white),
                    onPressed: () => Navigator.of(ctx).pop(),
                  ),
                  SizedBox(width: 4.w),
                  Expanded(
                    child: Text(
                      '${material['title']}.pdf',
                      maxLines: 1,
                      overflow: TextOverflow.ellipsis,
                      style: GoogleFonts.outfit(
                        fontSize: 14.5.sp,
                        fontWeight: FontWeight.w700,
                        color: Colors.white,
                      ),
                    ),
                  ),
                  Text(
                    '1 / ${material['totalPages'] ?? 24}',
                    style: GoogleFonts.outfit(fontSize: 12.sp, color: const Color(0xFF94A3B8)),
                  ),
                  SizedBox(width: 8.w),
                  Icon(Icons.remove_circle_outline_rounded, size: 18.sp, color: Colors.white70),
                  Padding(
                    padding: EdgeInsets.symmetric(horizontal: 6.w),
                    child: Text('100%', style: GoogleFonts.outfit(fontSize: 11.5.sp, color: Colors.white)),
                  ),
                  Icon(Icons.add_circle_outline_rounded, size: 18.sp, color: Colors.white70),
                  SizedBox(width: 6.w),
                  IconButton(
                    icon: const Icon(Icons.file_download_outlined, color: Colors.white),
                    onPressed: () {
                      ScaffoldMessenger.of(context).showSnackBar(
                        SnackBar(
                          content: Text('Downloading ${material['title']}...', style: GoogleFonts.outfit()),
                          backgroundColor: const Color(0xFF1D61E7),
                          behavior: SnackBarBehavior.floating,
                        ),
                      );
                    },
                  ),
                ],
              ),
            ),

            // Document Canvas Page
            Expanded(
              child: Container(
                margin: EdgeInsets.all(14.w),
                padding: EdgeInsets.all(18.w),
                decoration: BoxDecoration(
                  color: Colors.white,
                  borderRadius: BorderRadius.circular(16.r),
                  boxShadow: [
                    BoxShadow(
                      color: Colors.black.withValues(alpha: 0.25),
                      blurRadius: 16,
                      offset: const Offset(0, 4),
                    ),
                  ],
                ),
                child: SingleChildScrollView(
                  physics: const BouncingScrollPhysics(),
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      // Document Top Blue Header Wave
                      Container(
                        height: 6.h,
                        width: 80.w,
                        decoration: BoxDecoration(
                          color: const Color(0xFF1D61E7),
                          borderRadius: BorderRadius.circular(3.r),
                        ),
                      ),
                      SizedBox(height: 14.h),
                      Text(
                        material['title'] as String,
                        style: GoogleFonts.outfit(
                          fontSize: 22.sp,
                          fontWeight: FontWeight.w900,
                          color: const Color(0xFF0F172A),
                        ),
                      ),
                      SizedBox(height: 16.h),
                      Text(
                        '1.1 Introduction',
                        style: GoogleFonts.outfit(
                          fontSize: 15.sp,
                          fontWeight: FontWeight.w800,
                          color: const Color(0xFF1D61E7),
                        ),
                      ),
                      SizedBox(height: 6.h),
                      Text(
                        material['contentIntro'] as String? ??
                            'A number system is a way of representing numbers using symbols. It includes natural numbers, whole numbers, integers, rational numbers and real numbers.',
                        style: GoogleFonts.outfit(
                          fontSize: 13.sp,
                          color: const Color(0xFF334155),
                          height: 1.5,
                        ),
                      ),
                      SizedBox(height: 18.h),
                      Text(
                        '1.2 Key Concepts & Types',
                        style: GoogleFonts.outfit(
                          fontSize: 15.sp,
                          fontWeight: FontWeight.w800,
                          color: const Color(0xFF1D61E7),
                        ),
                      ),
                      SizedBox(height: 6.h),
                      Text(
                        material['contentTypes'] as String? ??
                            '• Natural Numbers: 1, 2, 3, 4, 5, ...\n• Whole Numbers: 0, 1, 2, 3, 4, ...',
                        style: GoogleFonts.outfit(
                          fontSize: 13.sp,
                          color: const Color(0xFF334155),
                          height: 1.5,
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
    );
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
      child: AnnotatedRegion<SystemUiOverlayStyle>(
        value: const SystemUiOverlayStyle(
          statusBarColor: Colors.transparent,
          statusBarIconBrightness: Brightness.light,
          statusBarBrightness: Brightness.dark,
        ),
        child: Scaffold(
          backgroundColor: const Color(0xFFF8FAFC),
          body: RefreshIndicator(
            color: const Color(0xFF1D61E7),
            backgroundColor: Colors.white,
            onRefresh: _handleRefresh,
            child: SingleChildScrollView(
              physics: const AlwaysScrollableScrollPhysics(parent: BouncingScrollPhysics()),
              key: ValueKey('subjects_${_currentView}_$_refreshKey'),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  // Top Royal Blue Header (JH SCHOOL with Back & Bell)
                  _buildTopHeader(context),

                  // Main Content Body (Screen 1: Subjects List OR Screen 2: Materials)
                  Padding(
                    padding: EdgeInsets.fromLTRB(16.w, 14.h, 16.w, 32.h),
                    child: AnimatedSwitcher(
                      duration: const Duration(milliseconds: 280),
                      switchInCurve: Curves.easeOutCubic,
                      switchOutCurve: Curves.easeInCubic,
                      child: _currentView == 'list'
                          ? _buildScreen1SubjectsList()
                          : _buildScreen2SubjectDetail(),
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

  // --- 1. Top Royal Blue Header ---
  Widget _buildTopHeader(BuildContext context) {
    final bool isDetail = _currentView == 'detail';

    return Container(
      width: double.infinity,
      color: const Color(0xFF0A65D8),
      child: SafeArea(
        bottom: false,
        child: Padding(
          padding: EdgeInsets.symmetric(horizontal: 14.w, vertical: 10.h),
          child: Row(
            children: [
              // Back Button
              _InteractiveCard(
                onTap: () {
                  HapticFeedback.lightImpact();
                  if (isDetail) {
                    _returnToList();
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
              ),

              SizedBox(width: 14.w),

              // Title "JH SCHOOL"
              Text(
                'JH SCHOOL',
                style: GoogleFonts.outfit(
                  fontSize: 20.sp,
                  fontWeight: FontWeight.w900,
                  color: Colors.white,
                  letterSpacing: 0.8,
                ),
              ),

              const Spacer(),

              // Notification Bell with Red Badge Dot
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
                child: Stack(
                  clipBehavior: Clip.none,
                  children: [
                    Padding(
                      padding: EdgeInsets.all(4.w),
                      child: Icon(
                        Icons.notifications_rounded,
                        color: Colors.white,
                        size: 26.sp,
                      ),
                    ),
                    Positioned(
                      top: 4.h,
                      right: 4.w,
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
  // --- SCREEN 1: SUBJECTS LIST ---
  // ============================================================================
  Widget _buildScreen1SubjectsList() {
    final list = _filteredSubjects;

    return Column(
      key: const ValueKey('subjects_list_view'),
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        // Section Header: Stacked Layers Icon, Subjects, Subtitle
        Row(
          children: [
            Container(
              width: 52.w,
              height: 52.w,
              decoration: const BoxDecoration(
                color: Color(0xFFEFF6FF),
                shape: BoxShape.circle,
              ),
              child: Center(
                child: Container(
                  width: 38.w,
                  height: 38.w,
                  decoration: BoxDecoration(
                    color: const Color(0xFF1D61E7),
                    borderRadius: BorderRadius.circular(10.r),
                  ),
                  child: Center(
                    child: Icon(
                      Icons.layers_rounded,
                      color: Colors.white,
                      size: 24.sp,
                    ),
                  ),
                ),
              ),
            ),
            SizedBox(width: 14.w),
            Expanded(
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text(
                    'Subjects',
                    style: GoogleFonts.outfit(
                      fontSize: 22.sp,
                      fontWeight: FontWeight.w900,
                      color: const Color(0xFF0F172A),
                      letterSpacing: 0.3,
                    ),
                  ),
                  SizedBox(height: 2.h),
                  Text(
                    'Access study materials provided by your teachers.',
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

        // Filter Pills Row (All, Core, Language, Activity)
        SingleChildScrollView(
          scrollDirection: Axis.horizontal,
          physics: const BouncingScrollPhysics(),
          child: Row(
            children: _subjectFilters.map((filter) {
              final isSelected = _activeSubjectFilter == filter;
              return Padding(
                padding: EdgeInsets.only(right: 8.w),
                child: _InteractiveCard(
                  onTap: () {
                    HapticFeedback.selectionClick();
                    setState(() => _activeSubjectFilter = filter);
                  },
                  child: AnimatedContainer(
                    duration: const Duration(milliseconds: 200),
                    padding: EdgeInsets.symmetric(horizontal: 18.w, vertical: 8.h),
                    decoration: BoxDecoration(
                      color: isSelected ? const Color(0xFF1D61E7) : Colors.white,
                      borderRadius: BorderRadius.circular(20.r),
                      border: Border.all(
                        color: isSelected ? const Color(0xFF1D61E7) : const Color(0xFFE2E8F0),
                        width: 1.2,
                      ),
                      boxShadow: isSelected
                          ? [
                              BoxShadow(
                                color: const Color(0xFF1D61E7).withValues(alpha: 0.25),
                                blurRadius: 8,
                                offset: const Offset(0, 3),
                              ),
                            ]
                          : null,
                    ),
                    child: Text(
                      filter,
                      style: GoogleFonts.outfit(
                        fontSize: 13.sp,
                        fontWeight: FontWeight.w700,
                        color: isSelected ? Colors.white : const Color(0xFF475569),
                      ),
                    ),
                  ),
                ),
              );
            }).toList(),
          ),
        ),

        SizedBox(height: 16.h),

        // 8 Subjects Cards List
        for (int i = 0; i < list.length; i++) ...[
          _buildSubjectCard(list[i], i),
          SizedBox(height: 12.h),
        ],
      ],
    );
  }

  Widget _buildSubjectCard(Map<String, dynamic> item, int index) {
    final Color color = item['color'] as Color;
    final String iconType = item['iconType'] as String;

    Widget iconWidget;
    switch (iconType) {
      case 'math':
        iconWidget = Icon(Icons.calculate_rounded, color: Colors.white, size: 24.sp);
        break;
      case 'science':
        iconWidget = Icon(Icons.science_rounded, color: Colors.white, size: 24.sp);
        break;
      case 'english':
        iconWidget = Icon(Icons.menu_book_rounded, color: Colors.white, size: 24.sp);
        break;
      case 'social':
        iconWidget = Icon(Icons.public_rounded, color: Colors.white, size: 24.sp);
        break;
      case 'tamil':
        iconWidget = Text(
          'அ',
          style: GoogleFonts.notoSansTamil(
            color: Colors.white,
            fontSize: 22.sp,
            fontWeight: FontWeight.w900,
          ),
        );
        break;
      case 'hindi':
        iconWidget = Text(
          'अ',
          style: GoogleFonts.rozhaOne(
            color: Colors.white,
            fontSize: 22.sp,
            fontWeight: FontWeight.w900,
          ),
        );
        break;
      case 'computer':
        iconWidget = Icon(Icons.computer_rounded, color: Colors.white, size: 24.sp);
        break;
      case 'pe':
        iconWidget = Icon(Icons.directions_run_rounded, color: Colors.white, size: 24.sp);
        break;
      default:
        iconWidget = Icon(Icons.book_rounded, color: Colors.white, size: 24.sp);
    }

    return _InteractiveCard(
      onTap: () => _openSubjectDetail(index),
      child: Container(
        width: double.infinity,
        padding: EdgeInsets.symmetric(horizontal: 14.w, vertical: 12.h),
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
            // Left Squircle Icon
            Container(
              width: 48.w,
              height: 48.w,
              decoration: BoxDecoration(
                color: color,
                borderRadius: BorderRadius.circular(14.r),
              ),
              child: Center(child: iconWidget),
            ),

            SizedBox(width: 14.w),

            // Middle Information
            Expanded(
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text(
                    item['name'] as String,
                    style: GoogleFonts.outfit(
                      fontSize: 16.sp,
                      fontWeight: FontWeight.w800,
                      color: const Color(0xFF0F172A),
                    ),
                  ),
                  SizedBox(height: 2.h),
                  Text(
                    'Teacher: ${item['teacher']}',
                    style: GoogleFonts.outfit(
                      fontSize: 12.5.sp,
                      fontWeight: FontWeight.w600,
                      color: const Color(0xFF64748B),
                    ),
                  ),
                ],
              ),
            ),

            // Chevron
            Icon(
              Icons.chevron_right_rounded,
              color: const Color(0xFF94A3B8),
              size: 22.sp,
            ),
          ],
        ),
      ),
    );
  }

  // ============================================================================
  // --- SCREEN 2: SUBJECT DETAIL & STUDY MATERIALS ---
  // ============================================================================
  Widget _buildScreen2SubjectDetail() {
    final subject = _filteredSubjects.isNotEmpty && _selectedSubjectIndex < _filteredSubjects.length
        ? _filteredSubjects[_selectedSubjectIndex]
        : _subjects[0];

    final Color color = subject['color'] as Color;
    final List materials = subject['materials'] as List? ?? [];

    final filteredMaterials = _activeMaterialFilter == 'All'
        ? materials
        : materials.where((m) => m['type'] == _activeMaterialFilter).toList();

    return Column(
      key: const ValueKey('subjects_detail_view'),
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        // Subject Header (Squircle icon + Name + Teacher)
        Row(
          children: [
            Container(
              width: 52.w,
              height: 52.w,
              decoration: BoxDecoration(
                color: color,
                borderRadius: BorderRadius.circular(16.r),
              ),
              child: Center(
                child: Icon(
                  Icons.calculate_rounded,
                  color: Colors.white,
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
                    subject['name'] as String,
                    style: GoogleFonts.outfit(
                      fontSize: 21.sp,
                      fontWeight: FontWeight.w900,
                      color: const Color(0xFF0F172A),
                    ),
                  ),
                  SizedBox(height: 2.h),
                  Text(
                    'Teacher: ${subject['teacher']}',
                    style: GoogleFonts.outfit(
                      fontSize: 13.5.sp,
                      fontWeight: FontWeight.w600,
                      color: const Color(0xFF64748B),
                    ),
                  ),
                ],
              ),
            ),
          ],
        ),

        SizedBox(height: 14.h),

        // Note Card
        Container(
          width: double.infinity,
          padding: EdgeInsets.symmetric(horizontal: 14.w, vertical: 12.h),
          decoration: BoxDecoration(
            color: const Color(0xFFF1F5F9),
            borderRadius: BorderRadius.circular(14.r),
            border: Border.all(color: const Color(0xFFE2E8F0)),
          ),
          child: Text(
            'Here you can find study materials, notes, worksheets and other resources provided by your teacher.',
            style: GoogleFonts.outfit(
              fontSize: 12.5.sp,
              color: const Color(0xFF475569),
              height: 1.4,
              fontWeight: FontWeight.w500,
            ),
          ),
        ),

        SizedBox(height: 16.h),

        // Materials Filter Pills Row (All, Notes, Worksheets, Question Papers, Others)
        SingleChildScrollView(
          scrollDirection: Axis.horizontal,
          physics: const BouncingScrollPhysics(),
          child: Row(
            children: _materialFilters.map((filter) {
              final isSelected = _activeMaterialFilter == filter;
              return Padding(
                padding: EdgeInsets.only(right: 8.w),
                child: _InteractiveCard(
                  onTap: () {
                    HapticFeedback.selectionClick();
                    setState(() => _activeMaterialFilter = filter);
                  },
                  child: AnimatedContainer(
                    duration: const Duration(milliseconds: 200),
                    padding: EdgeInsets.symmetric(horizontal: 16.w, vertical: 7.h),
                    decoration: BoxDecoration(
                      color: isSelected ? const Color(0xFF1D61E7) : Colors.white,
                      borderRadius: BorderRadius.circular(20.r),
                      border: Border.all(
                        color: isSelected ? const Color(0xFF1D61E7) : const Color(0xFFE2E8F0),
                        width: 1.2,
                      ),
                      boxShadow: isSelected
                          ? [
                              BoxShadow(
                                color: const Color(0xFF1D61E7).withValues(alpha: 0.25),
                                blurRadius: 8,
                                offset: const Offset(0, 3),
                              ),
                            ]
                          : null,
                    ),
                    child: Text(
                      filter,
                      style: GoogleFonts.outfit(
                        fontSize: 12.sp,
                        fontWeight: FontWeight.w700,
                        color: isSelected ? Colors.white : const Color(0xFF475569),
                      ),
                    ),
                  ),
                ),
              );
            }).toList(),
          ),
        ),

        SizedBox(height: 16.h),

        // Chapters & PDF Study Materials List
        for (final material in filteredMaterials) ...[
          _buildMaterialCard(material as Map<String, dynamic>),
          SizedBox(height: 10.h),
        ],
      ],
    );
  }

  Widget _buildMaterialCard(Map<String, dynamic> item) {
    return _InteractiveCard(
      onTap: () => _openPdfReaderModal(item),
      child: Container(
        width: double.infinity,
        padding: EdgeInsets.symmetric(horizontal: 14.w, vertical: 12.h),
        decoration: BoxDecoration(
          color: Colors.white,
          borderRadius: BorderRadius.circular(16.r),
          border: Border.all(color: const Color(0xFFE2E8F0), width: 1.2),
          boxShadow: [
            BoxShadow(
              color: const Color(0xFF0F172A).withValues(alpha: 0.04),
              blurRadius: 8,
              offset: const Offset(0, 2),
            ),
          ],
        ),
        child: Row(
          children: [
            // Red PDF Icon Badge
            Container(
              width: 40.w,
              height: 44.w,
              decoration: BoxDecoration(
                color: const Color(0xFFEF4444),
                borderRadius: BorderRadius.circular(10.r),
              ),
              child: Center(
                child: Text(
                  'PDF',
                  style: GoogleFonts.outfit(
                    fontSize: 12.sp,
                    fontWeight: FontWeight.w900,
                    color: Colors.white,
                  ),
                ),
              ),
            ),

            SizedBox(width: 14.w),

            // Title & Meta (PDF • 2.4 MB • 12 Sep 2025)
            Expanded(
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text(
                    item['title'] as String,
                    maxLines: 1,
                    overflow: TextOverflow.ellipsis,
                    style: GoogleFonts.outfit(
                      fontSize: 14.5.sp,
                      fontWeight: FontWeight.w800,
                      color: const Color(0xFF0F172A),
                    ),
                  ),
                  SizedBox(height: 3.h),
                  Text(
                    'PDF • ${item['size']} • ${item['date']}',
                    style: GoogleFonts.outfit(
                      fontSize: 11.5.sp,
                      fontWeight: FontWeight.w600,
                      color: const Color(0xFF64748B),
                    ),
                  ),
                ],
              ),
            ),

            // Chevron
            Icon(
              Icons.chevron_right_rounded,
              color: const Color(0xFF94A3B8),
              size: 22.sp,
            ),
          ],
        ),
      ),
    );
  }
}

// --- Tactile Interactive Card Helper ---
class _InteractiveCard extends StatefulWidget {
  final Widget child;
  final VoidCallback onTap;

  const _InteractiveCard({required this.child, required this.onTap});

  @override
  State<_InteractiveCard> createState() => _InteractiveCardState();
}

class _InteractiveCardState extends State<_InteractiveCard> {
  bool _isPressed = false;

  @override
  Widget build(BuildContext context) {
    return GestureDetector(
      onTapDown: (_) => setState(() => _isPressed = true),
      onTapUp: (_) => setState(() => _isPressed = false),
      onTapCancel: () => setState(() => _isPressed = false),
      onTap: widget.onTap,
      behavior: HitTestBehavior.opaque,
      child: AnimatedScale(
        scale: _isPressed ? 0.96 : 1.0,
        duration: const Duration(milliseconds: 120),
        curve: Curves.easeOutCubic,
        child: widget.child,
      ),
    );
  }
}
