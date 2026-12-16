import 'package:flutter/material.dart';
import 'package:flutter_screenutil/flutter_screenutil.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:jhschool/modules/admin/screens/admin_incidents_screen.dart';

Widget _wrap(Widget child) {
  return ScreenUtilInit(
    designSize: const Size(390, 844),
    builder: (context, _) => MaterialApp(home: child),
  );
}

Map<String, dynamic> _sampleBootstrap({required bool canApprove}) {
  return {
    'incidents': [
      {
        'id': 'INC-001',
        'studentId': 'JH-001',
        'studentName': 'Mohammed Zayan',
        'admissionNo': 'JH-2026-001',
        'className': 'Standard I',
        'section': 'A',
        'title': 'Uniform Violation',
        'category': 'Behaviour',
        'severity': 'Medium',
        'faDeductionMarks': 2,
        'status': 'Pending',
        'reportedByName': 'Amina Teacher',
      },
      {
        'id': 'INC-002',
        'studentId': 'JH-002',
        'studentName': 'Ayesha Fathima',
        'admissionNo': 'JH-2026-002',
        'className': 'LKG',
        'section': 'B',
        'title': 'Class Disruption',
        'category': 'Discipline',
        'severity': 'Low',
        'faDeductionMarks': 1,
        'appliedReduction': 1,
        'marksBefore': 19,
        'marksAfter': 18,
        'targetExamName': 'FA-1 Formative Assessment',
        'status': 'Approved',
        'reportedByName': 'Amina Teacher',
      },
    ],
    'summary': {
      'total': 2,
      'pending': 1,
      'approved': 1,
      'rejected': 0,
      'totalFaMarksReduced': 1,
    },
    'permissions': {
      'canCreate': true,
      'canApprove': canApprove,
    },
  };
}

void main() {
  testWidgets('Teacher view shows Pending & Approved FA adjustment without Approve action buttons', (tester) async {
    await tester.pumpWidget(_wrap(AdminIncidentsScreen(initialData: _sampleBootstrap(canApprove: false))));
    await tester.pumpAndSettle();

    expect(find.text('Uniform Violation'), findsOneWidget);
    expect(find.text('Class Disruption'), findsOneWidget);
    expect(find.text('FA Marks Reduced: -1 (19 -> 18 in FA-1 Formative Assessment)'), findsOneWidget);
    expect(find.text('Approve & Deduct FA'), findsNothing);
  });

  testWidgets('Admin view exposes Approve & Deduct FA and Reject buttons for Pending reports', (tester) async {
    await tester.pumpWidget(_wrap(AdminIncidentsScreen(initialData: _sampleBootstrap(canApprove: true))));
    await tester.pumpAndSettle();

    expect(find.text('Approve & Deduct FA'), findsOneWidget);
    expect(find.text('Reject'), findsOneWidget);
  });
}
