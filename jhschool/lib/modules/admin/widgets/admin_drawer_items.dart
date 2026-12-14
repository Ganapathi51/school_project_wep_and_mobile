import 'package:flutter/material.dart';
import 'package:jhschool/state/app_state.dart';
import 'package:jhschool/widgets/drawer_components.dart';

/// Shared campus operational drawer items common to Branch Principal and School Owner.
List<Widget> buildCampusOperationsDrawerItems(AppState state) {
  return [
    PortalDrawerItem(
      state: state,
      icon: Icons.person_add_alt_1_rounded,
      title: 'Admission',
      screen: 'admission',
      matchScreens: const ['admission'],
    ),
    PortalDrawerItem(
      state: state,
      icon: Icons.people_alt_rounded,
      title: 'Student Details',
      screen: 'admin-students',
      matchScreens: const ['admin-students', 'students'],
    ),
    PortalDrawerItem(
      state: state,
      icon: Icons.school_rounded,
      title: 'Teachers',
      screen: 'teachers',
      matchScreens: const ['teachers', 'teacher'],
    ),
    PortalDrawerItem(
      state: state,
      icon: Icons.family_restroom_rounded,
      title: 'Parents',
      screen: 'parents',
      matchScreens: const ['parents'],
    ),
    PortalDrawerItem(
      state: state,
      icon: Icons.badge_rounded,
      title: 'Employee',
      screen: 'employee',
      matchScreens: const ['employee'],
    ),
    PortalDrawerItem(
      state: state,
      icon: Icons.credit_card_rounded,
      title: 'Card Management',
      screen: 'card-management',
      matchScreens: const ['card-management'],
    ),
    PortalDrawerItem(
      state: state,
      icon: Icons.menu_book_rounded,
      title: 'Academic',
      screen: 'academic',
      matchScreens: const ['academic', 'subjects'],
    ),
    PortalDrawerItem(
      state: state,
      icon: Icons.fact_check_rounded,
      title: 'Exam Master',
      screen: 'exam-master',
      matchScreens: const ['exam-master', 'exams'],
    ),
    PortalDrawerItem(
      state: state,
      icon: Icons.laptop_chromebook_rounded,
      title: 'Online Exam',
      screen: 'online-exam',
      matchScreens: const ['online-exam'],
    ),
    PortalDrawerItem(
      state: state,
      icon: Icons.security_rounded,
      title: 'Supervision',
      screen: 'supervision',
      matchScreens: const ['supervision'],
    ),
    PortalDrawerItem(
      state: state,
      icon: Icons.directions_bus_rounded,
      title: 'Transport',
      screen: 'transport',
      matchScreens: const ['transport'],
    ),
    PortalDrawerItem(
      state: state,
      icon: Icons.checklist_rtl_rounded,
      title: 'Daily Activities',
      screen: 'daily-activities',
      matchScreens: const ['daily-activities'],
    ),
    PortalDrawerItem(
      state: state,
      icon: Icons.event_available_rounded,
      title: 'Attendance',
      screen: 'attendance',
      matchScreens: const ['attendance'],
    ),
    PortalDrawerItem(
      state: state,
      icon: Icons.qr_code_scanner_rounded,
      title: 'Qr Code Attendance',
      screen: 'qr-attendance',
      matchScreens: const ['qr-attendance'],
    ),
    PortalDrawerItem(
      state: state,
      icon: Icons.event_rounded,
      title: 'Events',
      screen: 'events',
      matchScreens: const ['events'],
    ),
    PortalDrawerItem(
      state: state,
      icon: Icons.account_balance_wallet_rounded,
      title: 'Student Accounting',
      screen: 'student-accounting',
      matchScreens: const ['student-accounting', 'fees'],
    ),
    PortalDrawerItem(
      state: state,
      icon: Icons.receipt_long_rounded,
      title: 'Office Accounting',
      screen: 'office-accounting',
      matchScreens: const ['office-accounting', 'accounting'],
    ),
    PortalDrawerItem(
      state: state,
      icon: Icons.inventory_2_rounded,
      title: 'Inventory',
      screen: 'inventory',
      matchScreens: const ['inventory'],
    ),
    PortalDrawerItem(
      state: state,
      icon: Icons.bar_chart_rounded,
      title: 'Reports',
      screen: 'reports',
      matchScreens: const ['reports'],
    ),
    PortalDrawerItem(
      state: state,
      icon: Icons.folder_copy_rounded,
      title: 'Document Management',
      screen: 'documents',
      matchScreens: const ['documents'],
    ),
  ];
}
