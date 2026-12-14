import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:flutter_screenutil/flutter_screenutil.dart';
import 'package:google_fonts/google_fonts.dart';
import 'package:jhschool_portal/state/app_state.dart';
import 'package:jhschool_portal/widgets/notification_sheet.dart';

class StudentGalleryScreen extends StatefulWidget {
  final AppState? state;

  const StudentGalleryScreen({super.key, this.state});

  @override
  State<StudentGalleryScreen> createState() => _StudentGalleryScreenState();
}

class _StudentGalleryScreenState extends State<StudentGalleryScreen> {
  int _refreshKey = 0;
  String _currentView = 'list'; // 'list' or 'detail'
  String _activeFilter = 'All';
  int _selectedAlbumIndex = 0;

  final List<String> _filters = const ['All', 'Academic', 'Events', 'Sports', 'Celebrations'];

  final List<Map<String, dynamic>> _albums = const [
    {
      'id': 'annual_day_2025',
      'title': 'Annual Day 2025',
      'description': 'Cultural programs and celebrations',
      'photosCount': '56 Photos',
      'date': '15 Apr 2025',
      'category': 'Events',
      'coverColor': Color(0xFFE0E7FF),
      'photos': [
        {'title': 'Solo Singing Performance', 'theme': 'Stage Speech', 'color': Color(0xFF6366F1)},
        {'title': 'Classical Group Dance', 'theme': 'Traditional Dance', 'color': Color(0xFFEC4899)},
        {'title': 'Choir Presentation', 'theme': 'School Choir', 'color': Color(0xFF3B82F6)},
        {'title': 'Drama & Skit Act', 'theme': 'Drama Team', 'color': Color(0xFF10B981)},
        {'title': 'National Flag March', 'theme': 'Flag Ceremony', 'color': Color(0xFFF97316)},
        {'title': 'Folk Dance Troupe', 'theme': 'Folk Dance', 'color': Color(0xFFEAB308)},
        {'title': 'Costume Fancy Dress', 'theme': 'Fancy Dress', 'color': Color(0xFF8B5CF6)},
        {'title': 'Student Speech', 'theme': 'Welcome Address', 'color': Color(0xFF14B8A6)},
        {'title': 'Music Band & Guitar', 'theme': 'Live Music', 'color': Color(0xFFF43F5E)},
        {'title': 'Award Ceremony', 'theme': 'Prize Winners', 'color': Color(0xFF06B6D4)},
        {'title': 'Group Finale Dance', 'theme': 'Grand Finale', 'color': Color(0xFF84CC16)},
        {'title': 'Principal Speech', 'theme': 'Annual Report', 'color': Color(0xFF6B7280)},
      ],
    },
    {
      'id': 'class_activities',
      'title': 'Class Activities',
      'description': 'Students learning and activities',
      'photosCount': '42 Photos',
      'date': '10 Apr 2025',
      'category': 'Academic',
      'coverColor': Color(0xFFDCFCE7),
      'photos': [
        {'title': 'Science Lab Experiment', 'theme': 'Lab Experiment', 'color': Color(0xFF10B981)},
        {'title': 'Maths Origami Session', 'theme': 'Maths Shapes', 'color': Color(0xFF3B82F6)},
        {'title': 'Reading Circle', 'theme': 'Library Hour', 'color': Color(0xFF8B5CF6)},
        {'title': 'Art & Craft Project', 'theme': 'Paper Art', 'color': Color(0xFFEC4899)},
        {'title': 'Quiz Competition', 'theme': 'Class Quiz', 'color': Color(0xFFF97316)},
        {'title': 'Robotics Demonstration', 'theme': 'STEM Lab', 'color': Color(0xFF06B6D4)},
      ],
    },
    {
      'id': 'sports_day_2025',
      'title': 'Sports Day 2025',
      'description': 'Inter-house sports competition',
      'photosCount': '38 Photos',
      'date': '05 Mar 2025',
      'category': 'Sports',
      'coverColor': Color(0xFFFEF3C7),
      'photos': [
        {'title': '100m Sprint Finish', 'theme': 'Athletics Sprint', 'color': Color(0xFFF59E0B)},
        {'title': 'Relay Race Baton Pass', 'theme': 'Relay Track', 'color': Color(0xFFEF4444)},
        {'title': 'March Past Salute', 'theme': 'House March', 'color': Color(0xFF3B82F6)},
        {'title': 'Tug of War Final', 'theme': 'Team Effort', 'color': Color(0xFF10B981)},
        {'title': 'Long Jump Contest', 'theme': 'Long Jump Pit', 'color': Color(0xFF8B5CF6)},
        {'title': 'Trophy Presentation', 'theme': 'House Trophy', 'color': Color(0xFFD97706)},
      ],
    },
    {
      'id': 'educational_trip',
      'title': 'Educational Trip',
      'description': 'Learning beyond classroom',
      'photosCount': '49 Photos',
      'date': '20 Feb 2025',
      'category': 'Academic',
      'coverColor': Color(0xFFFCE7F3),
      'photos': [
        {'title': 'Planetarium Visit', 'theme': 'Space Dome', 'color': Color(0xFF6366F1)},
        {'title': 'Heritage Museum Tour', 'theme': 'Museum Gallery', 'color': Color(0xFF8B5CF6)},
        {'title': 'Botanical Garden Walk', 'theme': 'Flora Species', 'color': Color(0xFF10B981)},
        {'title': 'Science Center Interactive', 'theme': 'Science Models', 'color': Color(0xFF3B82F6)},
        {'title': 'Class Group Photo', 'theme': 'Group Photo', 'color': Color(0xFFF97316)},
        {'title': 'Bus Journey Fun', 'theme': 'Bus Ride', 'color': Color(0xFFEC4899)},
      ],
    },
    {
      'id': 'festival_celebrations',
      'title': 'Festival Celebrations',
      'description': 'Diwali celebration at school',
      'photosCount': '31 Photos',
      'date': '12 Nov 2024',
      'category': 'Celebrations',
      'coverColor': Color(0xFFFEE2E2),
      'photos': [
        {'title': 'Diya Lighting Ceremony', 'theme': 'Diya Rangoli', 'color': Color(0xFFEF4444)},
        {'title': 'Traditional Attire Day', 'theme': 'Ethnic Wear', 'color': Color(0xFFF59E0B)},
        {'title': 'Sweets Distribution', 'theme': 'Sweet Treats', 'color': Color(0xFFEC4899)},
        {'title': 'Cultural Folk Songs', 'theme': 'Music Circle', 'color': Color(0xFF8B5CF6)},
        {'title': 'Rangoli Art Exhibition', 'theme': 'Floor Art', 'color': Color(0xFF10B981)},
        {'title': 'School Lighting View', 'theme': 'Campus Lights', 'color': Color(0xFF6366F1)},
      ],
    },
  ];

  List<Map<String, dynamic>> get _filteredAlbums {
    if (_activeFilter == 'All') return _albums;
    return _albums.where((a) => a['category'] == _activeFilter).toList();
  }

  Future<void> _handleRefresh() async {
    await Future.delayed(const Duration(milliseconds: 600));
    if (mounted) {
      setState(() {
        _refreshKey++;
      });
    }
  }

  void _openDetail(int index) {
    HapticFeedback.lightImpact();
    setState(() {
      _selectedAlbumIndex = index;
      _currentView = 'detail';
    });
  }

  void _returnToList() {
    HapticFeedback.lightImpact();
    setState(() {
      _currentView = 'list';
    });
  }

  void _showPhotoModal(Map<String, dynamic> photo) {
    HapticFeedback.lightImpact();
    showDialog(
      context: context,
      builder: (ctx) => Dialog(
        backgroundColor: Colors.transparent,
        insetPadding: EdgeInsets.symmetric(horizontal: 16.w),
        child: Container(
          decoration: BoxDecoration(
            color: const Color(0xFF0F172A),
            borderRadius: BorderRadius.circular(20.r),
          ),
          padding: EdgeInsets.all(16.w),
          child: Column(
            mainAxisSize: MainAxisSize.min,
            children: [
              Row(
                mainAxisAlignment: MainAxisAlignment.spaceBetween,
                children: [
                  Expanded(
                    child: Text(
                      photo['title'] as String,
                      style: GoogleFonts.outfit(
                        fontSize: 15.sp,
                        fontWeight: FontWeight.w800,
                        color: Colors.white,
                      ),
                    ),
                  ),
                  IconButton(
                    icon: const Icon(Icons.close_rounded, color: Colors.white),
                    onPressed: () => Navigator.of(ctx).pop(),
                  ),
                ],
              ),
              SizedBox(height: 10.h),
              ClipRRect(
                borderRadius: BorderRadius.circular(14.r),
                child: Container(
                  height: 240.h,
                  width: double.infinity,
                  color: photo['color'] as Color,
                  child: Center(
                    child: Column(
                      mainAxisAlignment: MainAxisAlignment.center,
                      children: [
                        Icon(Icons.photo_camera_rounded, color: Colors.white, size: 48.sp),
                        SizedBox(height: 8.h),
                        Text(
                          photo['theme'] as String,
                          style: GoogleFonts.outfit(
                            fontSize: 16.sp,
                            fontWeight: FontWeight.w700,
                            color: Colors.white,
                          ),
                        ),
                      ],
                    ),
                  ),
                ),
              ),
              SizedBox(height: 14.h),
              SizedBox(
                width: double.infinity,
                child: ElevatedButton.icon(
                  style: ElevatedButton.styleFrom(
                    backgroundColor: const Color(0xFF1D61E7),
                    foregroundColor: Colors.white,
                    shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(12.r)),
                  ),
                  onPressed: () {
                    Navigator.of(ctx).pop();
                    ScaffoldMessenger.of(context).showSnackBar(
                      SnackBar(
                        content: Text('Saved "${photo['title']}" to gallery!', style: GoogleFonts.outfit()),
                        backgroundColor: const Color(0xFF1D61E7),
                        behavior: SnackBarBehavior.floating,
                      ),
                    );
                  },
                  icon: const Icon(Icons.download_rounded),
                  label: const Text('Save Photo'),
                ),
              ),
            ],
          ),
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
              key: ValueKey('gallery_${_currentView}_$_refreshKey'),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  // Top Header
                  _buildTopHeader(context),

                  // Main Body
                  Padding(
                    padding: EdgeInsets.fromLTRB(16.w, 14.h, 16.w, 32.h),
                    child: AnimatedSwitcher(
                      duration: const Duration(milliseconds: 280),
                      switchInCurve: Curves.easeOutCubic,
                      switchOutCurve: Curves.easeInCubic,
                      child: _currentView == 'list'
                          ? _buildScreen1GalleryList()
                          : _buildScreen2AlbumDetail(),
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
  // --- SCREEN 1: GALLERY ALBUMS LIST ---
  // ============================================================================
  Widget _buildScreen1GalleryList() {
    final list = _filteredAlbums;

    return Column(
      key: const ValueKey('gallery_list_view'),
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        // Section Header: Gallery Icon, Title, Subtitle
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
                      Icons.photo_library_rounded,
                      color: Colors.white,
                      size: 22.sp,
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
                    'Gallery',
                    style: GoogleFonts.outfit(
                      fontSize: 22.sp,
                      fontWeight: FontWeight.w900,
                      color: const Color(0xFF0F172A),
                      letterSpacing: 0.3,
                    ),
                  ),
                  SizedBox(height: 2.h),
                  Text(
                    'Explore our school moments and memories.',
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

        // Filter Pills Row (All, Academic, Events, Sports, Celebrations)
        SingleChildScrollView(
          scrollDirection: Axis.horizontal,
          physics: const BouncingScrollPhysics(),
          child: Row(
            children: _filters.map((filter) {
              final isSelected = _activeFilter == filter;
              return Padding(
                padding: EdgeInsets.only(right: 8.w),
                child: _InteractiveCard(
                  onTap: () {
                    HapticFeedback.selectionClick();
                    setState(() => _activeFilter = filter);
                  },
                  child: AnimatedContainer(
                    duration: const Duration(milliseconds: 200),
                    padding: EdgeInsets.symmetric(horizontal: 16.w, vertical: 8.h),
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

        // Album Cards List
        for (int i = 0; i < list.length; i++) ...[
          _buildAlbumCard(list[i], i),
          SizedBox(height: 14.h),
        ],
      ],
    );
  }

  Widget _buildAlbumCard(Map<String, dynamic> item, int index) {
    final Color coverColor = item['coverColor'] as Color;

    return _InteractiveCard(
      onTap: () => _openDetail(index),
      child: Container(
        width: double.infinity,
        padding: EdgeInsets.all(12.w),
        decoration: BoxDecoration(
          color: Colors.white,
          borderRadius: BorderRadius.circular(18.r),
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
          children: [
            // Thumbnail Preview Container
            ClipRRect(
              borderRadius: BorderRadius.circular(14.r),
              child: Container(
                width: 90.w,
                height: 72.w,
                color: coverColor,
                child: Center(
                  child: Icon(
                    Icons.photo_camera_back_rounded,
                    color: const Color(0xFF1D61E7),
                    size: 32.sp,
                  ),
                ),
              ),
            ),

            SizedBox(width: 14.w),

            // Middle Information
            Expanded(
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text(
                    item['title'] as String,
                    maxLines: 1,
                    overflow: TextOverflow.ellipsis,
                    style: GoogleFonts.outfit(
                      fontSize: 16.sp,
                      fontWeight: FontWeight.w800,
                      color: const Color(0xFF0F172A),
                    ),
                  ),
                  SizedBox(height: 3.h),
                  Text(
                    item['description'] as String,
                    maxLines: 1,
                    overflow: TextOverflow.ellipsis,
                    style: GoogleFonts.outfit(
                      fontSize: 12.sp,
                      color: const Color(0xFF64748B),
                    ),
                  ),
                  SizedBox(height: 8.h),
                  Wrap(
                    crossAxisAlignment: WrapCrossAlignment.center,
                    spacing: 10.w,
                    children: [
                      Row(
                        mainAxisSize: MainAxisSize.min,
                        children: [
                          Icon(Icons.photo_library_outlined, size: 12.sp, color: const Color(0xFF64748B)),
                          SizedBox(width: 4.w),
                          Text(
                            item['photosCount'] as String,
                            style: GoogleFonts.outfit(
                              fontSize: 11.5.sp,
                              fontWeight: FontWeight.w600,
                              color: const Color(0xFF64748B),
                            ),
                          ),
                        ],
                      ),
                      Row(
                        mainAxisSize: MainAxisSize.min,
                        children: [
                          Icon(Icons.calendar_today_rounded, size: 12.sp, color: const Color(0xFF64748B)),
                          SizedBox(width: 4.w),
                          Text(
                            item['date'] as String,
                            style: GoogleFonts.outfit(
                              fontSize: 11.5.sp,
                              fontWeight: FontWeight.w600,
                              color: const Color(0xFF64748B),
                            ),
                          ),
                        ],
                      ),
                    ],
                  ),
                ],
              ),
            ),

            SizedBox(width: 6.w),

            // Chevron Arrow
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
  // --- SCREEN 2: ALBUM PHOTO GRID & DETAIL ---
  // ============================================================================
  Widget _buildScreen2AlbumDetail() {
    final album = _filteredAlbums.isNotEmpty && _selectedAlbumIndex < _filteredAlbums.length
        ? _filteredAlbums[_selectedAlbumIndex]
        : _albums[0];

    final List photos = album['photos'] as List? ?? [];
    final Color coverColor = album['coverColor'] as Color;

    return Column(
      key: const ValueKey('gallery_detail_view'),
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        // Album Header (Thumbnail + Title + Details)
        Row(
          children: [
            ClipRRect(
              borderRadius: BorderRadius.circular(14.r),
              child: Container(
                width: 68.w,
                height: 58.w,
                color: coverColor,
                child: Center(
                  child: Icon(
                    Icons.photo_camera_back_rounded,
                    color: const Color(0xFF1D61E7),
                    size: 28.sp,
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
                    album['title'] as String,
                    style: GoogleFonts.outfit(
                      fontSize: 19.sp,
                      fontWeight: FontWeight.w900,
                      color: const Color(0xFF0F172A),
                    ),
                  ),
                  SizedBox(height: 2.h),
                  Text(
                    album['description'] as String,
                    style: GoogleFonts.outfit(
                      fontSize: 12.5.sp,
                      fontWeight: FontWeight.w600,
                      color: const Color(0xFF64748B),
                    ),
                  ),
                  SizedBox(height: 4.h),
                  Wrap(
                    crossAxisAlignment: WrapCrossAlignment.center,
                    spacing: 10.w,
                    children: [
                      Row(
                        mainAxisSize: MainAxisSize.min,
                        children: [
                          Icon(Icons.photo_library_outlined, size: 12.sp, color: const Color(0xFF1D61E7)),
                          SizedBox(width: 4.w),
                          Text(
                            album['photosCount'] as String,
                            style: GoogleFonts.outfit(
                              fontSize: 11.5.sp,
                              fontWeight: FontWeight.w700,
                              color: const Color(0xFF1D61E7),
                            ),
                          ),
                        ],
                      ),
                      Row(
                        mainAxisSize: MainAxisSize.min,
                        children: [
                          Icon(Icons.calendar_today_rounded, size: 12.sp, color: const Color(0xFF64748B)),
                          SizedBox(width: 4.w),
                          Text(
                            album['date'] as String,
                            style: GoogleFonts.outfit(
                              fontSize: 11.5.sp,
                              fontWeight: FontWeight.w600,
                              color: const Color(0xFF64748B),
                            ),
                          ),
                        ],
                      ),
                    ],
                  ),
                ],
              ),
            ),
          ],
        ),

        SizedBox(height: 18.h),

        // 3-Column Photo Grid
        GridView.builder(
          shrinkWrap: true,
          physics: const NeverScrollableScrollPhysics(),
          itemCount: photos.length,
          gridDelegate: SliverGridDelegateWithFixedCrossAxisCount(
            crossAxisCount: 3,
            mainAxisSpacing: 10.w,
            crossAxisSpacing: 10.w,
            childAspectRatio: 0.95,
          ),
          itemBuilder: (context, index) {
            final photo = photos[index] as Map<String, dynamic>;
            final Color color = photo['color'] as Color;

            return _InteractiveCard(
              onTap: () => _showPhotoModal(photo),
              child: ClipRRect(
                borderRadius: BorderRadius.circular(14.r),
                child: Container(
                  decoration: BoxDecoration(
                    color: color.withValues(alpha: 0.85),
                    borderRadius: BorderRadius.circular(14.r),
                    boxShadow: [
                      BoxShadow(
                        color: Colors.black.withValues(alpha: 0.08),
                        blurRadius: 6,
                        offset: const Offset(0, 2),
                      ),
                    ],
                  ),
                  child: Stack(
                    children: [
                      Center(
                        child: Icon(
                          Icons.image_rounded,
                          color: Colors.white.withValues(alpha: 0.85),
                          size: 30.sp,
                        ),
                      ),
                      Positioned(
                        bottom: 0,
                        left: 0,
                        right: 0,
                        child: Container(
                          padding: EdgeInsets.symmetric(horizontal: 6.w, vertical: 4.h),
                          color: Colors.black.withValues(alpha: 0.4),
                          child: Text(
                            photo['theme'] as String,
                            maxLines: 1,
                            overflow: TextOverflow.ellipsis,
                            textAlign: TextAlign.center,
                            style: GoogleFonts.outfit(
                              fontSize: 9.5.sp,
                              fontWeight: FontWeight.w700,
                              color: Colors.white,
                            ),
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

        SizedBox(height: 22.h),

        // Full-Width Download All Photos Action Button
        SizedBox(
          width: double.infinity,
          height: 50.h,
          child: ElevatedButton.icon(
            style: ElevatedButton.styleFrom(
              backgroundColor: const Color(0xFF1D61E7),
              foregroundColor: Colors.white,
              elevation: 0,
              shape: RoundedRectangleBorder(
                borderRadius: BorderRadius.circular(14.r),
              ),
            ),
            onPressed: () {
              HapticFeedback.mediumImpact();
              ScaffoldMessenger.of(context).hideCurrentSnackBar();
              ScaffoldMessenger.of(context).showSnackBar(
                SnackBar(
                  content: Text(
                    'Downloading all ${album['photosCount']} from ${album['title']}...',
                    style: GoogleFonts.outfit(),
                  ),
                  backgroundColor: const Color(0xFF0F172A),
                  behavior: SnackBarBehavior.floating,
                  shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(10.r)),
                  duration: const Duration(seconds: 2),
                ),
              );
            },
            icon: Icon(Icons.file_download_outlined, size: 20.sp),
            label: Text(
              'Download All Photos',
              style: GoogleFonts.outfit(
                fontSize: 15.sp,
                fontWeight: FontWeight.w800,
                letterSpacing: 0.3,
              ),
            ),
          ),
        ),
      ],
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
