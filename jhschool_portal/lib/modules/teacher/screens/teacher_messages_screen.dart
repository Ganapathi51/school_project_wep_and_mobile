import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:flutter_animate/flutter_animate.dart';
import 'package:flutter_screenutil/flutter_screenutil.dart';
import 'package:google_fonts/google_fonts.dart';
import 'package:jhschool_portal/state/app_state.dart';
import 'package:jhschool_portal/widgets/notification_sheet.dart';

class ChatMessage {
  final String text;
  final bool isMe;
  final String time;

  ChatMessage({
    required this.text,
    required this.isMe,
    required this.time,
  });
}

class ChatConversation {
  final String id;
  final String name;
  final String subtitle;
  final String category; // 'Parents', 'Students', 'Staff'
  final String lastMessage;
  final String time;
  final int unreadCount;
  final String avatarBg;
  final String initials;
  final List<ChatMessage> messages;

  ChatConversation({
    required this.id,
    required this.name,
    required this.subtitle,
    required this.category,
    required this.lastMessage,
    required this.time,
    required this.unreadCount,
    required this.avatarBg,
    required this.initials,
    required this.messages,
  });
}

class TeacherMessagesScreen extends StatefulWidget {
  final AppState? state;

  const TeacherMessagesScreen({super.key, this.state});

  @override
  State<TeacherMessagesScreen> createState() => _TeacherMessagesScreenState();
}

class _TeacherMessagesScreenState extends State<TeacherMessagesScreen> {
  String _selectedCategory = 'All';
  final TextEditingController _searchController = TextEditingController();
  String _searchQuery = '';

  late List<ChatConversation> _conversations;

  @override
  void initState() {
    super.initState();
    if (widget.state?.hasApiSession == true) {
      _conversations = [];
      return;
    }
    _conversations = [
      ChatConversation(
        id: '1',
        name: 'Mr. Kabilan',
        subtitle: "Parent of Arun K (Class 10-A)",
        category: 'Parents',
        lastMessage: "Regarding Arun's science project submission for next week.",
        time: '10:45 AM',
        unreadCount: 2,
        avatarBg: '0xFFDBEAFE',
        initials: 'KB',
        messages: [
          ChatMessage(
            text: "Good morning Sir, Arun was asking about the science exhibition project guidelines.",
            isMe: false,
            time: '10:40 AM',
          ),
          ChatMessage(
            text: "Regarding Arun's science project submission for next week.",
            isMe: false,
            time: '10:45 AM',
          ),
        ],
      ),
      ChatConversation(
        id: '2',
        name: 'Mrs. Sudha',
        subtitle: "Parent of Priya S (Class 10-A)",
        category: 'Parents',
        lastMessage: "Thank you ma'am for the feedback on Priya's math test.",
        time: '09:30 AM',
        unreadCount: 0,
        avatarBg: '0xFFFCE7F3',
        initials: 'SD',
        messages: [
          ChatMessage(
            text: "Hello teacher, Priya received her test paper.",
            isMe: false,
            time: '09:15 AM',
          ),
          ChatMessage(
            text: "She did very well in algebra! Keep encouraging her.",
            isMe: true,
            time: '09:20 AM',
          ),
          ChatMessage(
            text: "Thank you ma'am for the feedback on Priya's math test.",
            isMe: false,
            time: '09:30 AM',
          ),
        ],
      ),
      ChatConversation(
        id: '3',
        name: 'Principal Office',
        subtitle: "Administration & Management",
        category: 'Staff',
        lastMessage: "Staff meeting scheduled at 3:30 PM today in the conference hall.",
        time: '08:15 AM',
        unreadCount: 1,
        avatarBg: '0xFFEDE9FE',
        initials: 'PO',
        messages: [
          ChatMessage(
            text: "Staff meeting scheduled at 3:30 PM today in the conference hall.",
            isMe: false,
            time: '08:15 AM',
          ),
        ],
      ),
      ChatConversation(
        id: '4',
        name: 'Fazullah M',
        subtitle: "Student (Roll No: 06, Class 10-A)",
        category: 'Students',
        lastMessage: "Sir, I have submitted the Islamic Studies homework online.",
        time: 'Yesterday',
        unreadCount: 0,
        avatarBg: '0xFFDCFCE7',
        initials: 'FZ',
        messages: [
          ChatMessage(
            text: "Sir, I have submitted the Islamic Studies homework online.",
            isMe: false,
            time: 'Yesterday 04:30 PM',
          ),
          ChatMessage(
            text: "Great Fazullah, I will review it today.",
            isMe: true,
            time: 'Yesterday 05:00 PM',
          ),
        ],
      ),
      ChatConversation(
        id: '5',
        name: 'Mr. Ramesh',
        subtitle: "Parent of Karthik R (Class 10-A)",
        category: 'Parents',
        lastMessage: "Leave application for Karthik due to mild fever.",
        time: 'Yesterday',
        unreadCount: 0,
        avatarBg: '0xFFFEF3C7',
        initials: 'RM',
        messages: [
          ChatMessage(
            text: "Leave application for Karthik due to mild fever.",
            isMe: false,
            time: 'Yesterday 02:10 PM',
          ),
          ChatMessage(
            text: "Noted Mr. Ramesh. Wishing him a speedy recovery.",
            isMe: true,
            time: 'Yesterday 02:30 PM',
          ),
        ],
      ),
      ChatConversation(
        id: '6',
        name: 'Ananya M',
        subtitle: "Student (Roll No: 04, Class 10-A)",
        category: 'Students',
        lastMessage: "Can we submit the Social Science chart paper tomorrow morning?",
        time: 'Nov 04',
        unreadCount: 0,
        avatarBg: '0xFFCFFAFE',
        initials: 'AN',
        messages: [
          ChatMessage(
            text: "Can we submit the Social Science chart paper tomorrow morning?",
            isMe: false,
            time: 'Nov 04 06:12 PM',
          ),
        ],
      ),
      ChatConversation(
        id: '7',
        name: 'Sports Department',
        subtitle: "Coach Rajesh (Physical Education)",
        category: 'Staff',
        lastMessage: "Inter-school sports day trials will commence from Friday.",
        time: 'Nov 03',
        unreadCount: 0,
        avatarBg: '0xFFFFEDD5',
        initials: 'SP',
        messages: [
          ChatMessage(
            text: "Inter-school sports day trials will commence from Friday.",
            isMe: false,
            time: 'Nov 03 11:00 AM',
          ),
        ],
      ),
      ChatConversation(
        id: '8',
        name: 'Mrs. Fatima',
        subtitle: "Parent of Aaliyah (Class 10-A)",
        category: 'Parents',
        lastMessage: "Kindly share the annual exam timetable PDF.",
        time: 'Nov 02',
        unreadCount: 0,
        avatarBg: '0xFFFCE7F3',
        initials: 'FT',
        messages: [
          ChatMessage(
            text: "Kindly share the annual exam timetable PDF.",
            isMe: false,
            time: 'Nov 02 03:45 PM',
          ),
        ],
      ),
    ];
  }

  @override
  void dispose() {
    _searchController.dispose();
    super.dispose();
  }

  List<ChatConversation> get _filteredConversations {
    return _conversations.where((conv) {
      final matchesCategory = _selectedCategory == 'All' || conv.category == _selectedCategory;
      final matchesSearch = _searchQuery.isEmpty ||
          conv.name.toLowerCase().contains(_searchQuery.toLowerCase()) ||
          conv.subtitle.toLowerCase().contains(_searchQuery.toLowerCase()) ||
          conv.lastMessage.toLowerCase().contains(_searchQuery.toLowerCase());
      return matchesCategory && matchesSearch;
    }).toList();
  }

  @override
  Widget build(BuildContext context) {
    final filtered = _filteredConversations;
    final totalUnread = _conversations.fold<int>(0, (sum, c) => sum + c.unreadCount);

    return Scaffold(
      backgroundColor: const Color(0xFFF0F4FA),
      body: SafeArea(
        top: false,
        child: Column(
          children: [
            // 1. Top Header with Deep Blue Wave Gradient
            _buildTopHeader(context),

            // 2. Scrollable Body
            Expanded(
              child: SingleChildScrollView(
                physics: const BouncingScrollPhysics(),
                child: Padding(
                  padding: EdgeInsets.symmetric(horizontal: 14.w),
                  child: Column(
                    children: [
                      SizedBox(height: 12.h),

                      // Hero Banner
                      _buildHeroBanner(totalUnread),

                      SizedBox(height: 14.h),

                      // Search Bar
                      _buildSearchBar(),

                      SizedBox(height: 12.h),

                      // Category Filter Chips
                      _buildCategoryFilters(),

                      SizedBox(height: 14.h),

                      // Conversation Cards List
                      if (filtered.isEmpty)
                        _buildEmptyState()
                      else
                        ListView.separated(
                          shrinkWrap: true,
                          physics: const NeverScrollableScrollPhysics(),
                          itemCount: filtered.length,
                          separatorBuilder: (context, index) => SizedBox(height: 10.h),
                          itemBuilder: (context, index) {
                            return _buildConversationCard(filtered[index], index);
                          },
                        ),

                      SizedBox(height: 24.h),
                    ],
                  ),
                ),
              ),
            ),
          ],
        ),
      ),
      floatingActionButton: FloatingActionButton.extended(
        backgroundColor: const Color(0xFF1D4ED8),
        icon: const Icon(Icons.edit_note_rounded, color: Colors.white),
        label: Text(
          'New Message',
          style: GoogleFonts.inter(
            fontWeight: FontWeight.w800,
            color: Colors.white,
            fontSize: 13.5.sp,
          ),
        ),
        onPressed: () => _openNewMessageDialog(context),
      ),
    );
  }

  /// 1. Top Header with Wave & Hamburger Menu & Notification
  Widget _buildTopHeader(BuildContext context) {
    return Container(
      width: double.infinity,
      padding: EdgeInsets.fromLTRB(16.w, 42.h, 16.w, 16.h),
      decoration: const BoxDecoration(
        gradient: LinearGradient(
          colors: [
            Color(0xFF0A4FB2),
            Color(0xFF1263CB),
            Color(0xFF1D4ED8),
            Color(0xFF2563EB),
          ],
          begin: Alignment.topLeft,
          end: Alignment.bottomRight,
        ),
        borderRadius: BorderRadius.only(
          bottomLeft: Radius.circular(26),
          bottomRight: Radius.circular(26),
        ),
      ),
      child: Row(
        mainAxisAlignment: MainAxisAlignment.spaceBetween,
        children: [
          // Left: Back or Hamburger Menu Button
          Material(
            color: Colors.transparent,
            child: InkWell(
              onTap: () {
                HapticFeedback.lightImpact();
                if (widget.state != null) {
                  widget.state!.navigate('teacher-overview');
                } else {
                  Scaffold.of(context).openDrawer();
                }
              },
              borderRadius: BorderRadius.circular(12.r),
              child: Container(
                padding: EdgeInsets.all(6.w),
                decoration: BoxDecoration(
                  color: Colors.white.withValues(alpha: 0.15),
                  shape: BoxShape.circle,
                ),
                child: Icon(Icons.arrow_back_rounded, color: Colors.white, size: 22.sp),
              ),
            ),
          ),

          // Center: School Building Icon & Name + "Teacher Portal"
          Expanded(
            child: Row(
              mainAxisAlignment: MainAxisAlignment.center,
              children: [
                Icon(Icons.account_balance_rounded, color: Colors.white, size: 22.sp),
                SizedBox(width: 8.w),
                Column(
                  mainAxisSize: MainAxisSize.min,
                  children: [
                    Text(
                      widget.state?.selectedInstitution.name ?? 'JH SCHOOL',
                      style: GoogleFonts.inter(
                        color: Colors.white,
                        fontSize: 18.sp,
                        fontWeight: FontWeight.w900,
                        letterSpacing: 0.5,
                      ),
                    ),
                    Text(
                      'Teacher Portal',
                      style: GoogleFonts.inter(
                        color: Colors.white.withValues(alpha: 0.88),
                        fontSize: 11.5.sp,
                        fontWeight: FontWeight.w600,
                      ),
                    ),
                  ],
                ),
              ],
            ),
          ),

          // Right: Notification Bell with Red Badge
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
                    builder: (ctx) => NotificationSheet(state: widget.state!),
                  );
                }
              },
              borderRadius: BorderRadius.circular(12.r),
              child: Stack(
                clipBehavior: Clip.none,
                children: [
                  Padding(
                    padding: EdgeInsets.all(4.w),
                    child: Icon(Icons.notifications_rounded, color: Colors.white, size: 24.sp),
                  ),
                  Positioned(
                    top: 2,
                    right: 2,
                    child: Container(
                      width: 9.w,
                      height: 9.w,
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
          ),
        ],
      ),
    );
  }

  /// 2. Hero Banner: "Messages" - "Communications with parents, students and staff"
  Widget _buildHeroBanner(int unreadCount) {
    return Container(
      width: double.infinity,
      padding: EdgeInsets.symmetric(horizontal: 16.w, vertical: 14.h),
      decoration: BoxDecoration(
        color: Colors.white,
        borderRadius: BorderRadius.circular(22.r),
        border: Border.all(color: const Color(0xFFE2E8F0)),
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
          // 3D Chat Icon Box
          Container(
            width: 52.w,
            height: 52.w,
            decoration: BoxDecoration(
              gradient: const LinearGradient(
                colors: [Color(0xFF3B82F6), Color(0xFF1D4ED8)],
                begin: Alignment.topLeft,
                end: Alignment.bottomRight,
              ),
              borderRadius: BorderRadius.circular(16.r),
              boxShadow: [
                BoxShadow(
                  color: const Color(0xFF1D4ED8).withValues(alpha: 0.28),
                  blurRadius: 10,
                  offset: const Offset(0, 4),
                ),
              ],
            ),
            child: Center(
              child: Icon(Icons.mark_chat_unread_rounded, color: Colors.white, size: 28.sp),
            ),
          ),

          SizedBox(width: 14.w),

          // Title & Subtitle
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Row(
                  children: [
                    Text(
                      'Messages',
                      style: GoogleFonts.inter(
                        fontSize: 18.sp,
                        fontWeight: FontWeight.w900,
                        color: const Color(0xFF0F172A),
                      ),
                    ),
                    if (unreadCount > 0) ...[
                      SizedBox(width: 8.w),
                      Container(
                        padding: EdgeInsets.symmetric(horizontal: 7.w, vertical: 2.h),
                        decoration: BoxDecoration(
                          color: const Color(0xFFEF4444),
                          borderRadius: BorderRadius.circular(10.r),
                        ),
                        child: Text(
                          '$unreadCount New',
                          style: GoogleFonts.inter(
                            fontSize: 10.sp,
                            fontWeight: FontWeight.w800,
                            color: Colors.white,
                          ),
                        ),
                      ),
                    ],
                  ],
                ),
                SizedBox(height: 3.h),
                Text(
                  'Communications with parents, students and staff',
                  style: GoogleFonts.inter(
                    fontSize: 12.sp,
                    fontWeight: FontWeight.w500,
                    color: const Color(0xFF64748B),
                  ),
                ),
              ],
            ),
          ),
        ],
      ),
    );
  }

  /// 3. Search Bar
  Widget _buildSearchBar() {
    return Container(
      decoration: BoxDecoration(
        color: Colors.white,
        borderRadius: BorderRadius.circular(16.r),
        border: Border.all(color: const Color(0xFFE2E8F0)),
        boxShadow: [
          BoxShadow(
            color: const Color(0xFF0F172A).withValues(alpha: 0.03),
            blurRadius: 8,
            offset: const Offset(0, 3),
          ),
        ],
      ),
      child: TextField(
        controller: _searchController,
        onChanged: (val) => setState(() => _searchQuery = val),
        style: GoogleFonts.inter(
          fontSize: 14.sp,
          fontWeight: FontWeight.w600,
          color: const Color(0xFF0F172A),
        ),
        decoration: InputDecoration(
          hintText: 'Search conversations or parents...',
          hintStyle: GoogleFonts.inter(
            fontSize: 13.5.sp,
            color: const Color(0xFF94A3B8),
            fontWeight: FontWeight.w500,
          ),
          prefixIcon: const Icon(Icons.search_rounded, color: Color(0xFF64748B)),
          suffixIcon: _searchQuery.isNotEmpty
              ? IconButton(
                  icon: const Icon(Icons.close_rounded, color: Color(0xFF64748B)),
                  onPressed: () {
                    _searchController.clear();
                    setState(() => _searchQuery = '');
                  },
                )
              : null,
          border: InputBorder.none,
          contentPadding: EdgeInsets.symmetric(horizontal: 14.w, vertical: 14.h),
        ),
      ),
    );
  }

  /// 4. Category Filter Chips: All, Parents, Students, Staff
  Widget _buildCategoryFilters() {
    final categories = ['All', 'Parents', 'Students', 'Staff'];

    return SingleChildScrollView(
      scrollDirection: Axis.horizontal,
      physics: const BouncingScrollPhysics(),
      child: Row(
        children: categories.map((cat) {
          final isSelected = _selectedCategory == cat;
          final count = cat == 'All'
              ? _conversations.length
              : _conversations.where((c) => c.category == cat).length;

          return Padding(
            padding: EdgeInsets.only(right: 8.w),
            child: ChoiceChip(
              label: Text('$cat ($count)'),
              selected: isSelected,
              onSelected: (val) {
                if (val) {
                  HapticFeedback.selectionClick();
                  setState(() => _selectedCategory = cat);
                }
              },
              labelStyle: GoogleFonts.inter(
                fontSize: 12.sp,
                fontWeight: isSelected ? FontWeight.w800 : FontWeight.w600,
                color: isSelected ? Colors.white : const Color(0xFF475569),
              ),
              selectedColor: const Color(0xFF1D4ED8),
              backgroundColor: Colors.white,
              elevation: isSelected ? 2 : 0,
              side: BorderSide(
                color: isSelected ? const Color(0xFF1D4ED8) : const Color(0xFFE2E8F0),
              ),
              shape: RoundedRectangleBorder(
                borderRadius: BorderRadius.circular(20.r),
              ),
            ),
          );
        }).toList(),
      ),
    );
  }

  /// 5. Individual Conversation Card
  Widget _buildConversationCard(ChatConversation conv, int index) {
    final colorVal = int.parse(conv.avatarBg);
    final avatarColor = Color(colorVal);
    final isUnread = conv.unreadCount > 0;

    return GestureDetector(
      onTap: () {
        HapticFeedback.lightImpact();
        setState(() {
          // mark conversation as read
          final idx = _conversations.indexWhere((c) => c.id == conv.id);
          if (idx != -1) {
            _conversations[idx] = ChatConversation(
              id: conv.id,
              name: conv.name,
              subtitle: conv.subtitle,
              category: conv.category,
              lastMessage: conv.lastMessage,
              time: conv.time,
              unreadCount: 0,
              avatarBg: conv.avatarBg,
              initials: conv.initials,
              messages: conv.messages,
            );
          }
        });
        _openChatView(context, conv);
      },
      child: Container(
        padding: EdgeInsets.all(12.w),
        decoration: BoxDecoration(
          color: Colors.white,
          borderRadius: BorderRadius.circular(18.r),
          border: Border.all(
            color: isUnread ? const Color(0xFF93C5FD) : const Color(0xFFE2E8F0),
            width: isUnread ? 1.5 : 1.0,
          ),
          boxShadow: [
            BoxShadow(
              color: isUnread
                  ? const Color(0xFF1D4ED8).withValues(alpha: 0.08)
                  : const Color(0xFF0F172A).withValues(alpha: 0.03),
              blurRadius: 10,
              offset: const Offset(0, 3),
            ),
          ],
        ),
        child: Row(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            // Avatar with initials
            Container(
              width: 46.w,
              height: 46.w,
              decoration: BoxDecoration(
                color: avatarColor,
                shape: BoxShape.circle,
              ),
              child: Center(
                child: Text(
                  conv.initials,
                  style: GoogleFonts.inter(
                    fontSize: 15.sp,
                    fontWeight: FontWeight.w900,
                    color: const Color(0xFF1E293B),
                  ),
                ),
              ),
            ),

            SizedBox(width: 12.w),

            // Conversation Details
            Expanded(
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  // Top Row: Name + Time
                  Row(
                    mainAxisAlignment: MainAxisAlignment.spaceBetween,
                    children: [
                      Expanded(
                        child: Text(
                          conv.name,
                          maxLines: 1,
                          overflow: TextOverflow.ellipsis,
                          style: GoogleFonts.inter(
                            fontSize: 14.5.sp,
                            fontWeight: FontWeight.w800,
                            color: const Color(0xFF0F172A),
                          ),
                        ),
                      ),
                      SizedBox(width: 8.w),
                      Text(
                        conv.time,
                        style: GoogleFonts.inter(
                          fontSize: 11.sp,
                          fontWeight: isUnread ? FontWeight.w700 : FontWeight.w500,
                          color: isUnread ? const Color(0xFF1D4ED8) : const Color(0xFF94A3B8),
                        ),
                      ),
                    ],
                  ),

                  SizedBox(height: 2.h),

                  // Subtitle (Role / Relation)
                  Text(
                    conv.subtitle,
                    maxLines: 1,
                    overflow: TextOverflow.ellipsis,
                    style: GoogleFonts.inter(
                      fontSize: 11.5.sp,
                      fontWeight: FontWeight.w600,
                      color: const Color(0xFF64748B),
                    ),
                  ),

                  SizedBox(height: 5.h),

                  // Bottom Row: Last message preview + Unread badge
                  Row(
                    children: [
                      Expanded(
                        child: Text(
                          conv.lastMessage,
                          maxLines: 1,
                          overflow: TextOverflow.ellipsis,
                          style: GoogleFonts.inter(
                            fontSize: 12.5.sp,
                            fontWeight: isUnread ? FontWeight.w700 : FontWeight.w500,
                            color: isUnread ? const Color(0xFF1E293B) : const Color(0xFF64748B),
                          ),
                        ),
                      ),
                      if (isUnread) ...[
                        SizedBox(width: 8.w),
                        Container(
                          padding: EdgeInsets.symmetric(horizontal: 7.w, vertical: 2.h),
                          decoration: const BoxDecoration(
                            color: Color(0xFF2563EB),
                            shape: BoxShape.circle,
                          ),
                          child: Text(
                            '${conv.unreadCount}',
                            style: GoogleFonts.inter(
                              color: Colors.white,
                              fontSize: 10.sp,
                              fontWeight: FontWeight.w900,
                            ),
                          ),
                        ),
                      ],
                    ],
                  ),
                ],
              ),
            ),
          ],
        ),
      ),
    ).animate(delay: (index * 30).ms).fadeIn(duration: 250.ms).slideY(begin: 0.05, end: 0);
  }

  /// Empty search state
  Widget _buildEmptyState() {
    return Container(
      width: double.infinity,
      padding: EdgeInsets.symmetric(vertical: 40.h, horizontal: 20.w),
      decoration: BoxDecoration(
        color: Colors.white,
        borderRadius: BorderRadius.circular(20.r),
        border: Border.all(color: const Color(0xFFE2E8F0)),
      ),
      child: Column(
        children: [
          Icon(Icons.search_off_rounded, size: 48.sp, color: const Color(0xFF94A3B8)),
          SizedBox(height: 10.h),
          Text(
            'No conversations found',
            style: GoogleFonts.inter(
              fontSize: 15.sp,
              fontWeight: FontWeight.w800,
              color: const Color(0xFF1E293B),
            ),
          ),
          SizedBox(height: 4.h),
          Text(
            'Try searching with a different name or category filter.',
            textAlign: TextAlign.center,
            style: GoogleFonts.inter(
              fontSize: 12.sp,
              color: const Color(0xFF64748B),
            ),
          ),
        ],
      ),
    );
  }

  /// Interactive Chat View Modal Dialog
  void _openChatView(BuildContext context, ChatConversation conv) {
    final TextEditingController replyController = TextEditingController();

    showModalBottomSheet(
      context: context,
      isScrollControlled: true,
      backgroundColor: Colors.transparent,
      builder: (bottomCtx) {
        return StatefulBuilder(
          builder: (modalCtx, setModalState) {
            return Container(
              height: MediaQuery.of(bottomCtx).size.height * 0.88,
              decoration: const BoxDecoration(
                color: Color(0xFFF8FAFC),
                borderRadius: BorderRadius.only(
                  topLeft: Radius.circular(26),
                  topRight: Radius.circular(26),
                ),
              ),
              child: Column(
                children: [
                  // Modal Header
                  Container(
                    padding: EdgeInsets.symmetric(horizontal: 16.w, vertical: 14.h),
                    decoration: const BoxDecoration(
                      color: Colors.white,
                      borderRadius: BorderRadius.only(
                        topLeft: Radius.circular(26),
                        topRight: Radius.circular(26),
                      ),
                      border: Border(bottom: BorderSide(color: Color(0xFFE2E8F0))),
                    ),
                    child: Row(
                      children: [
                        Container(
                          width: 40.w,
                          height: 40.w,
                          decoration: BoxDecoration(
                            color: Color(int.parse(conv.avatarBg)),
                            shape: BoxShape.circle,
                          ),
                          child: Center(
                            child: Text(
                              conv.initials,
                              style: GoogleFonts.inter(
                                fontSize: 13.5.sp,
                                fontWeight: FontWeight.w900,
                                color: const Color(0xFF1E293B),
                              ),
                            ),
                          ),
                        ),
                        SizedBox(width: 10.w),
                        Expanded(
                          child: Column(
                            crossAxisAlignment: CrossAxisAlignment.start,
                            children: [
                              Text(
                                conv.name,
                                maxLines: 1,
                                overflow: TextOverflow.ellipsis,
                                style: GoogleFonts.inter(
                                  fontSize: 15.sp,
                                  fontWeight: FontWeight.w800,
                                  color: const Color(0xFF0F172A),
                                ),
                              ),
                              Text(
                                conv.subtitle,
                                maxLines: 1,
                                overflow: TextOverflow.ellipsis,
                                style: GoogleFonts.inter(
                                  fontSize: 11.5.sp,
                                  fontWeight: FontWeight.w600,
                                  color: const Color(0xFF16A34A),
                                ),
                              ),
                            ],
                          ),
                        ),
                        IconButton(
                          icon: const Icon(Icons.close_rounded, color: Color(0xFF64748B)),
                          onPressed: () => Navigator.of(bottomCtx).pop(),
                        ),
                      ],
                    ),
                  ),

                  // Messages List
                  Expanded(
                    child: ListView.builder(
                      padding: EdgeInsets.symmetric(horizontal: 14.w, vertical: 12.h),
                      itemCount: conv.messages.length,
                      itemBuilder: (ctx, idx) {
                        final msg = conv.messages[idx];
                        return Align(
                          alignment: msg.isMe ? Alignment.centerRight : Alignment.centerLeft,
                          child: Container(
                            margin: EdgeInsets.only(bottom: 10.h),
                            constraints: BoxConstraints(
                              maxWidth: MediaQuery.of(bottomCtx).size.width * 0.76,
                            ),
                            padding: EdgeInsets.symmetric(horizontal: 14.w, vertical: 10.h),
                            decoration: BoxDecoration(
                              color: msg.isMe ? const Color(0xFF1D4ED8) : Colors.white,
                              borderRadius: BorderRadius.only(
                                topLeft: Radius.circular(16.r),
                                topRight: Radius.circular(16.r),
                                bottomLeft: Radius.circular(msg.isMe ? 16.r : 2.r),
                                bottomRight: Radius.circular(msg.isMe ? 2.r : 16.r),
                              ),
                              boxShadow: [
                                BoxShadow(
                                  color: const Color(0xFF0F172A).withValues(alpha: 0.04),
                                  blurRadius: 6,
                                  offset: const Offset(0, 2),
                                ),
                              ],
                            ),
                            child: Column(
                              crossAxisAlignment:
                                  msg.isMe ? CrossAxisAlignment.end : CrossAxisAlignment.start,
                              children: [
                                Text(
                                  msg.text,
                                  style: GoogleFonts.inter(
                                    fontSize: 13.5.sp,
                                    fontWeight: FontWeight.w500,
                                    color: msg.isMe ? Colors.white : const Color(0xFF0F172A),
                                    height: 1.35,
                                  ),
                                ),
                                SizedBox(height: 4.h),
                                Text(
                                  msg.time,
                                  style: GoogleFonts.inter(
                                    fontSize: 10.sp,
                                    color: msg.isMe
                                        ? Colors.white.withValues(alpha: 0.75)
                                        : const Color(0xFF94A3B8),
                                  ),
                                ),
                              ],
                            ),
                          ),
                        );
                      },
                    ),
                  ),

                  // Message Input Bar
                  Container(
                    padding: EdgeInsets.fromLTRB(12.w, 10.h, 12.w, 12.h + MediaQuery.of(bottomCtx).viewInsets.bottom),
                    decoration: const BoxDecoration(
                      color: Colors.white,
                      border: Border(top: BorderSide(color: Color(0xFFE2E8F0))),
                    ),
                    child: Row(
                      children: [
                        IconButton(
                          icon: const Icon(Icons.attach_file_rounded, color: Color(0xFF64748B)),
                          onPressed: () {
                            ScaffoldMessenger.of(context).showSnackBar(
                              const SnackBar(
                                content: Text('Attachment picker opened (PDF / Image)'),
                                duration: Duration(seconds: 1),
                              ),
                            );
                          },
                        ),
                        Expanded(
                          child: TextField(
                            controller: replyController,
                            style: GoogleFonts.inter(fontSize: 14.sp),
                            decoration: InputDecoration(
                              hintText: 'Type a message...',
                              hintStyle: GoogleFonts.inter(
                                fontSize: 13.sp,
                                color: const Color(0xFF94A3B8),
                              ),
                              border: OutlineInputBorder(
                                borderRadius: BorderRadius.circular(22.r),
                                borderSide: const BorderSide(color: Color(0xFFE2E8F0)),
                              ),
                              contentPadding: EdgeInsets.symmetric(horizontal: 14.w, vertical: 10.h),
                            ),
                          ),
                        ),
                        SizedBox(width: 8.w),
                        Container(
                          decoration: const BoxDecoration(
                            gradient: LinearGradient(
                              colors: [Color(0xFF2563EB), Color(0xFF1D4ED8)],
                            ),
                            shape: BoxShape.circle,
                          ),
                          child: IconButton(
                            icon: const Icon(Icons.send_rounded, color: Colors.white, size: 20),
                            onPressed: () {
                              final text = replyController.text.trim();
                              if (text.isEmpty) return;
                              HapticFeedback.lightImpact();
                              setModalState(() {
                                conv.messages.add(
                                  ChatMessage(
                                    text: text,
                                    isMe: true,
                                    time: 'Just now',
                                  ),
                                );
                              });
                              setState(() {});
                              replyController.clear();
                            },
                          ),
                        ),
                      ],
                    ),
                  ),
                ],
              ),
            );
          },
        );
      },
    );
  }

  /// New Message Dialog
  void _openNewMessageDialog(BuildContext context) {
    showDialog(
      context: context,
      builder: (dialogCtx) => AlertDialog(
        shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(20.r)),
        title: Text(
          'Compose New Message',
          style: GoogleFonts.inter(fontWeight: FontWeight.w800, fontSize: 17.sp),
        ),
        content: Column(
          mainAxisSize: MainAxisSize.min,
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Text('Recipient:', style: GoogleFonts.inter(fontWeight: FontWeight.w700, fontSize: 13.sp)),
            SizedBox(height: 6.h),
            Container(
              padding: EdgeInsets.symmetric(horizontal: 12.w),
              decoration: BoxDecoration(
                border: Border.all(color: const Color(0xFFCBD5E1)),
                borderRadius: BorderRadius.circular(10.r),
              ),
              child: DropdownButtonHideUnderline(
                child: DropdownButton<String>(
                  isExpanded: true,
                  value: 'Class 10-A Parents',
                  items: const [
                    DropdownMenuItem(value: 'Class 10-A Parents', child: Text('Class 10-A Parents (Broadcast)')),
                    DropdownMenuItem(value: 'Mr. Kabilan', child: Text('Mr. Kabilan (Arun K)')),
                    DropdownMenuItem(value: 'Mrs. Sudha', child: Text('Mrs. Sudha (Priya S)')),
                    DropdownMenuItem(value: 'Principal Office', child: Text('Principal Office')),
                  ],
                  onChanged: (_) {},
                ),
              ),
            ),
            SizedBox(height: 12.h),
            Text('Message:', style: GoogleFonts.inter(fontWeight: FontWeight.w700, fontSize: 13.sp)),
            SizedBox(height: 6.h),
            TextField(
              maxLines: 3,
              decoration: InputDecoration(
                hintText: 'Enter your message details...',
                border: OutlineInputBorder(borderRadius: BorderRadius.circular(10.r)),
              ),
            ),
          ],
        ),
        actions: [
          TextButton(
            onPressed: () => Navigator.of(dialogCtx).pop(),
            child: Text('Cancel', style: GoogleFonts.inter(color: const Color(0xFF64748B))),
          ),
          ElevatedButton(
            style: ElevatedButton.styleFrom(
              backgroundColor: const Color(0xFF1D4ED8),
              shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(10.r)),
            ),
            onPressed: () {
              Navigator.of(dialogCtx).pop();
              ScaffoldMessenger.of(context).showSnackBar(
                const SnackBar(
                  content: Text('Message sent successfully!'),
                  backgroundColor: Color(0xFF16A34A),
                ),
              );
            },
            child: Text('Send', style: GoogleFonts.inter(color: Colors.white, fontWeight: FontWeight.w700)),
          ),
        ],
      ),
    );
  }
}
